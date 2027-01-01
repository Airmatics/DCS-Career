// DCS Career - lokaler Server + App-Fenster. Bis Version 1 hiess das Programm DCS-Logbuch, einige Dateien und Ordner heissen weiter so.
// Benoetigt nur das in Windows enthaltene .NET Framework 4.x (C# 5, siehe build.cmd).
//
// Aufgaben:
//   * liefert die Oberflaeche aus  app\   aus
//   * speichert alles in           Daten\ (data.json, bilder\, sicherungen\)
//   * uebernimmt Fluege aus DCS (siehe Dcs.cs)
//   * tauscht Pilotendateien mit Freunden aus (siehe Staffel.cs)
//   * merkt sich die Sprache (siehe Sprache.cs)
//   * oeffnet ein eigenes App-Fenster (Edge/Chrome im App-Modus) und beendet sich mit ihm
//
// Der Server ist ausschliesslich ueber http://localhost erreichbar.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: AssemblyTitle("DCS Career")]
[assembly: AssemblyDescription("Pilot logbook for DCS World")]

static class Program
{
    const int FirstPort = 47810;
    const int MaxDataBytes = 100 * 1024 * 1024;
    const int MaxImageBytes = 25 * 1024 * 1024;
    const int BackupsToKeep = 40;
    const string EmptyData = "{\"version\":1,\"activePilotId\":null,\"pilots\":[],\"awards\":{}}";

    static string root, appDir, dataDir, dataFile, imageDir, backupDir;
    static readonly object fileLock = new object();
    static long revision = DateTime.UtcNow.Ticks;
    static long lastContact = DateTime.UtcNow.Ticks;
    static int closing;

    [STAThread]
    static int Main(string[] args)
    {
        root = AppDomain.CurrentDomain.BaseDirectory;
        Sprache.Load(root);
        appDir = Path.Combine(root, "app");
        dataDir = Path.Combine(root, "Daten");
        bool window = true;
        for (int i = 0; i < args.Length; i++)
        {
            if (args[i] == "--no-window") window = false;                              // nur fuer Tests
            else if (args[i] == "--data" && i + 1 < args.Length) dataDir = Path.GetFullPath(args[++i]);
            else if (args[i] == "--saved-games" && i + 1 < args.Length) Dcs.SavedGames = Path.GetFullPath(args[++i]);
            else if (args[i] == "--squad" && i + 1 < args.Length) Staffel.TestFolder = Path.GetFullPath(args[++i]);   // nur fuer Tests
        }
        Dcs.HookSource = Path.Combine(root, @"dcs\DCS-Logbuch.lua");
        Staffel.DataDir = dataDir;
        dataFile = Path.Combine(dataDir, "data.json");
        imageDir = Path.Combine(dataDir, "bilder");
        backupDir = Path.Combine(dataDir, "sicherungen");
        string portFile = Path.Combine(dataDir, ".port");

        if (!File.Exists(Path.Combine(appDir, "index.html")))
            return Fail(Sprache.T("Der Ordner \"app\" fehlt neben der DCS-Career.exe.\n\nBitte den kompletten Ordner zusammen lassen.", "The folder \"app\" is missing next to DCS-Career.exe.\n\nPlease keep the whole folder together."));

        try
        {
            Directory.CreateDirectory(imageDir);
            Directory.CreateDirectory(backupDir);
        }
        catch (Exception e)
        {
            return Fail(Sprache.T("Der Datenordner kann nicht angelegt werden:\n", "The data folder cannot be created:\n") + dataDir + "\n\n" + e.Message +
                        Sprache.T("\n\nLege den Programmordner z. B. unter \"Dokumente\" ab, nicht unter \"Programme\".", "\n\nPlease move the program folder to \"Documents\", for example, not to \"Program Files\"."));
        }

        bool first;
        string mutexName = "DCSLogbuch_" + StableHash(dataDir.ToLowerInvariant());
        using (var mutex = new Mutex(true, mutexName, out first))
        {
            // Laeuft schon ein Logbuch, nur ein weiteres Fenster darauf oeffnen. Antwortet es nicht,
            // beendet es sich gerade: dann warten und selbst uebernehmen.
            for (int attempt = 0; !first; attempt++)
            {
                int running;
                if (TryReadPort(portFile, out running) && IsAlive(running))
                {
                    if (window) OpenWindow(Url(running));
                    return 0;
                }
                if (attempt == 30) return Fail(Sprache.T("DCS Career läuft bereits, antwortet aber nicht. Bitte den PC neu starten.", "DCS Career is already running but does not respond. Please restart the PC."));
                try { first = mutex.WaitOne(500); }
                catch (AbandonedMutexException) { first = true; }
            }

            RemoveUnusedImages();
            Dcs.RefreshHook();

            int port;
            HttpListener listener = Listen(out port);
            if (listener == null) return Fail(Sprache.T("Es konnte kein lokaler Port geöffnet werden.", "No local port could be opened."));
            File.WriteAllText(portFile, port.ToString());

            var loop = new Thread(delegate() { Accept(listener); });
            loop.IsBackground = true;
            loop.Start();

            if (window)
            {
                Process browser = OpenWindow(Url(port));
                if (browser == null)
                {
                    Process.Start(Url(port));
                    MessageBox.Show(Sprache.T("Das Logbuch ist jetzt im Browser geöffnet.\n\nMit OK wird das Programm beendet.", "The logbook is now open in your browser.\n\nClick OK to quit the program."), "DCS Career");
                }
                else
                {
                    var open = Stopwatch.StartNew();
                    browser.WaitForExit();
                    // Endet Edge schon nach kurzer Zeit, hat es das Fenster vielleicht an einen laufenden Edge-Prozess
                    // uebergeben. Die Seite meldet sich dann weiter: erst beenden, wenn niemand mehr da ist.
                    int patience = open.Elapsed.TotalSeconds < 20 ? 90 : 4;
                    while (SecondsSinceContact() < (Thread.VolatileRead(ref closing) == 1 ? 4 : patience)) Thread.Sleep(500);
                }
            }
            else Thread.Sleep(Timeout.Infinite);

            lock (fileLock) { listener.Close(); }
            try { File.Delete(portFile); } catch (IOException) { }
            GC.KeepAlive(mutex);
        }
        return 0;
    }

    // ---------------------------------------------------------------- Fenster

    static string Url(int port) { return "http://localhost:" + port + "/"; }

    static Process OpenWindow(string url)
    {
        string pf = Environment.GetEnvironmentVariable("ProgramFiles") ?? "";
        string pf86 = Environment.GetEnvironmentVariable("ProgramFiles(x86)") ?? "";
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string[] candidates =
        {
            Path.Combine(pf86, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(local, @"Google\Chrome\Application\chrome.exe")
        };
        // Eigenes, leeres Browserprofil: keine Erweiterungen, kein Verlauf, keine Vermischung.
        string profile = Path.Combine(local, @"DCS-Logbuch\fenster");
        bool firstStart = !Directory.Exists(profile);
        foreach (string exe in candidates.Where(File.Exists))
        {
            try
            {
                Directory.CreateDirectory(profile);
                string a = "--app=" + url + " --user-data-dir=\"" + profile + "\"" +
                           " --no-first-run --no-default-browser-check --disable-background-mode --disable-sync --disable-extensions";
                if (firstStart) a += " --window-size=1440,940";
                var info = new ProcessStartInfo(exe, a);
                info.UseShellExecute = false;
                return Process.Start(info);
            }
            catch (Exception) { /* naechsten Browser versuchen */ }
        }
        return null;
    }

    static bool TryReadPort(string file, out int port)
    {
        port = 0;
        try { return File.Exists(file) && int.TryParse(File.ReadAllText(file), out port); }
        catch (IOException) { return false; }
    }

    // Die Anfrage zaehlt beim laufenden Programm als Lebenszeichen: es wartet danach wieder
    // 90 Sekunden und beendet sich nicht, waehrend das neue Fenster noch laedt.
    static bool IsAlive(int port)
    {
        try
        {
            var req = (HttpWebRequest)WebRequest.Create(Url(port) + "api/ping");
            req.Timeout = 2000;
            req.Proxy = null;
            using (var res = (HttpWebResponse)req.GetResponse()) return res.StatusCode == HttpStatusCode.OK;
        }
        catch (WebException) { return false; }
    }

    static int Fail(string message)
    {
        MessageBox.Show(message, "DCS Career", MessageBoxButtons.OK, MessageBoxIcon.Error);
        return 1;
    }

    static double SecondsSinceContact()
    {
        return TimeSpan.FromTicks(DateTime.UtcNow.Ticks - Interlocked.Read(ref lastContact)).TotalSeconds;
    }

    static string StableHash(string s)
    {
        uint h = 2166136261;
        foreach (char c in s) { h = (h ^ c) * 16777619; }
        return h.ToString("x8");
    }

    // ---------------------------------------------------------------- HTTP

    static HttpListener Listen(out int port)
    {
        for (port = FirstPort; port < FirstPort + 50; port++)
        {
            var l = new HttpListener();
            l.Prefixes.Add(Url(port));
            try { l.Start(); return l; }
            catch (HttpListenerException) { l.Close(); }
        }
        return null;
    }

    static void Accept(HttpListener listener)
    {
        while (true)
        {
            HttpListenerContext ctx;
            try { ctx = listener.GetContext(); }
            catch (Exception) { return; }   // Listener wurde geschlossen
            ThreadPool.QueueUserWorkItem(delegate { Handle(ctx); });
        }
    }

    // Antworten gibt es nur fuer das eigene Fenster: nicht fuer andere Geraete im Netz (Windows nimmt deren Anfragen an,
    // sobald sie sich an "localhost" richten) und nicht fuer fremde Webseiten, die gleichzeitig im Browser offen sind.
    static bool IsOwnWindow(HttpListenerRequest req)
    {
        string site = req.Headers["Sec-Fetch-Site"];
        return req.RemoteEndPoint != null && IPAddress.IsLoopback(req.RemoteEndPoint.Address) && (site == null || site == "none" || site == "same-origin");
    }

    static void Handle(HttpListenerContext ctx)
    {
        try
        {
            if (!IsOwnWindow(ctx.Request)) { Error(ctx, 403, Sprache.T("Nicht erlaubt.", "Not allowed.")); return; }

            string path = ctx.Request.Url.AbsolutePath;
            string method = ctx.Request.HttpMethod;

            if (path == "/api/bye")
            {
                Interlocked.Exchange(ref lastContact, DateTime.UtcNow.Ticks);
                Thread.VolatileWrite(ref closing, 1);
                Reply(ctx, 204, null, new byte[0]);
                return;
            }
            Interlocked.Exchange(ref lastContact, DateTime.UtcNow.Ticks);
            // Den Abschied nimmt nur eine neue Seite oder ein Lebenszeichen zurueck, nicht ein Bild, das noch unterwegs war.
            if (path == "/" || path == "/api/ping") Thread.VolatileWrite(ref closing, 0);

            if (method == "GET" || method == "HEAD")
            {
                if (path == "/api/ping") Json(ctx, 200, "{\"ok\":true}");
                else if (path == "/api/data") GetData(ctx);
                else if (path == "/api/lang") Json(ctx, 200, "{\"lang\":\"" + Sprache.Code + "\"}");
                else if (path == "/api/dcs") Json(ctx, 200, Serialize(Dcs.Status()));
                else if (path == "/api/dcs/session")
                {
                    object session = Dcs.Session(ctx.Request.QueryString["id"]);
                    if (session == null) Error(ctx, 404, Sprache.T("Diese Aufzeichnung gibt es nicht mehr.", "This recording no longer exists."));
                    else Json(ctx, 200, Serialize(session));
                }
                else if (path == "/api/squad") Json(ctx, 200, Serialize(Staffel.List(ctx.Request.QueryString["known"])));
                else if (path == "/dcs-bild") DcsImage(ctx);
                else if (path.StartsWith("/bilder/")) SendFile(ctx, imageDir, path.Substring(8), true);
                else SendFile(ctx, appDir, path == "/" ? "index.html" : path.Substring(1), false);
                return;
            }

            // Schreibzugriffe nur von der eigenen Seite: fremde Webseiten koennen diesen Header nicht setzen.
            if (ctx.Request.Headers["X-Logbuch"] != "1") { Error(ctx, 403, Sprache.T("Nicht erlaubt.", "Not allowed.")); return; }

            if (method == "PUT" && path == "/api/data") PutData(ctx);
            else if (method == "PUT" && path == "/api/lang") PutLanguage(ctx);
            else if (method == "POST" && path == "/api/image") PostImage(ctx);
            else if (method == "POST" && path == "/api/dcs/install") { Dcs.Install(); Json(ctx, 200, "{\"ok\":true}"); }
            else if (method == "POST" && path == "/api/dcs/uninstall") { Dcs.Uninstall(); Json(ctx, 200, "{\"ok\":true}"); }
            else if (method == "POST" && path == "/api/squad/choose") Json(ctx, 200, Serialize(new Dictionary<string, string> { { "folder", Staffel.Choose() } }));
            else if (method == "POST" && path == "/api/squad/leave") { Staffel.Leave(); Json(ctx, 200, "{\"ok\":true}"); }
            else if (method == "PUT" && path == "/api/squad/file") PutPilotFile(ctx);
            else if (method == "DELETE" && path == "/api/squad/file")
            {
                Staffel.Delete(ctx.Request.QueryString["name"], ctx.Request.QueryString["where"]);
                Json(ctx, 200, "{\"ok\":true}");
            }
            else if (method == "POST" && path == "/api/open-folder")
            {
                Process.Start("explorer.exe", "\"" + dataDir + "\"");
                Json(ctx, 200, "{\"ok\":true}");
            }
            else Error(ctx, 404, Sprache.T("Unbekannte Anfrage.", "Unknown request."));
        }
        catch (Exception e)
        {
            try { Error(ctx, 500, e.Message); } catch (Exception) { }
        }
    }

    static void PutLanguage(HttpListenerContext ctx)
    {
        byte[] body = ReadBody(ctx, 8);
        if (body == null || !Sprache.Set(Encoding.UTF8.GetString(body))) { Error(ctx, 400, Sprache.T("Diese Sprache gibt es nicht.", "This language does not exist.")); return; }
        Sprache.Save(root);
        Json(ctx, 200, "{\"ok\":true}");
    }

    // Bild aus der DCS-Installation dieses PCs. 204, wenn es keins gibt: dann zeigt die Oberflaeche ihr eigenes.
    static void DcsImage(HttpListenerContext ctx)
    {
        int width, index;
        if (!int.TryParse(ctx.Request.QueryString["b"], out width)) width = 960;
        byte[] data = DcsBilder.Get(ctx.Request.QueryString["p"], width, out index);
        if (data == null)
        {
            ctx.Response.Headers["Cache-Control"] = "no-store";
            Reply(ctx, 204, null, new byte[0]);
            return;
        }
        ctx.Response.Headers["X-Bild"] = index.ToString();
        ctx.Response.Headers["Cache-Control"] = "private, max-age=3600";
        Reply(ctx, 200, "image/jpeg", data);
    }

    static void PutPilotFile(HttpListenerContext ctx)
    {
        byte[] body = ReadBody(ctx, Staffel.MaxFileBytes);
        if (body == null) { Error(ctx, 413, Sprache.T("Die Pilotendatei ist zu groß.", "The pilot file is too large.")); return; }
        if (!Staffel.IsPilotFile(body)) { Error(ctx, 400, Sprache.T("Das ist keine Pilotendatei.", "This is not a pilot file.")); return; }
        Staffel.Save(ctx.Request.QueryString["name"], ctx.Request.QueryString["where"], body);
        Json(ctx, 200, "{\"ok\":true}");
    }

    static void GetData(HttpListenerContext ctx)
    {
        string text, rev;
        lock (fileLock)
        {
            text = File.Exists(dataFile) ? File.ReadAllText(dataFile, Encoding.UTF8) : EmptyData;
            rev = revision.ToString();
        }
        if (!IsJsonObject(text))
        {
            Error(ctx, 500, Sprache.T("Die Datei data.json ist beschädigt. Im Ordner \"sicherungen\" liegen ältere Stände: die neueste Datei nach \"Daten\" kopieren und in data.json umbenennen.",
                                      "The file data.json is damaged. The folder \"sicherungen\" holds older versions: copy the newest file to \"Daten\" and rename it to data.json."));
            return;
        }
        ctx.Response.Headers["X-Rev"] = rev;
        ctx.Response.Headers["X-Data-Dir"] = Uri.EscapeDataString(dataDir);
        ctx.Response.Headers["X-Version"] = Application.ProductVersion;
        Json(ctx, 200, text);
    }

    static void PutData(HttpListenerContext ctx)
    {
        byte[] body = ReadBody(ctx, MaxDataBytes);
        if (body == null) { Error(ctx, 413, Sprache.T("Die Daten sind zu groß.", "The data is too large.")); return; }
        string text = Encoding.UTF8.GetString(body);
        if (!IsJsonObject(text)) { Error(ctx, 400, Sprache.T("Ungültige Daten.", "Invalid data.")); return; }

        lock (fileLock)
        {
            if (ctx.Request.Headers["X-Rev"] != revision.ToString())
            {
                Error(ctx, 409, Sprache.T("Die Daten wurden in einem anderen Fenster geändert.", "The data was changed in another window."));
                return;
            }
            Backup(ctx.Request.Headers["X-Backup"] == "1");

            // Erst vollstaendig schreiben, dann austauschen: ein Absturz hinterlaesst nie eine halbe Datei.
            string tmp = dataFile + ".tmp";
            using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write))
            {
                fs.Write(body, 0, body.Length);
                fs.Flush(true);
            }
            if (File.Exists(dataFile)) File.Replace(tmp, dataFile, null);
            else File.Move(tmp, dataFile);
            revision++;
            ctx.Response.Headers["X-Rev"] = revision.ToString();
        }
        Json(ctx, 200, "{\"ok\":true}");
    }

    static void Backup(bool force)
    {
        if (!File.Exists(dataFile)) return;
        DateTime now = DateTime.Now;
        string daily = Path.Combine(backupDir, "data-" + now.ToString("yyyy-MM-dd") + ".json");
        if (!File.Exists(daily)) File.Copy(dataFile, daily);
        else if (force) File.Copy(dataFile, Path.Combine(backupDir, "data-" + now.ToString("yyyy-MM-dd_HHmmss") + ".json"), true);

        foreach (string old in Directory.GetFiles(backupDir, "data-*.json").OrderByDescending(f => f).Skip(BackupsToKeep))
            File.Delete(old);
    }

    static void PostImage(HttpListenerContext ctx)
    {
        byte[] body = ReadBody(ctx, MaxImageBytes);
        if (body == null) { Error(ctx, 413, Sprache.T("Das Bild ist zu groß (höchstens 25 MB).", "The image is too large (25 MB at most).")); return; }
        string ext = ImageType(body);
        if (ext == null) { Error(ctx, 415, Sprache.T("Nur PNG, JPG, WebP oder GIF.", "Only PNG, JPG, WebP or GIF.")); return; }
        string name = Guid.NewGuid().ToString("N") + ext;
        File.WriteAllBytes(Path.Combine(imageDir, name), body);
        Json(ctx, 200, "{\"name\":\"" + name + "\"}");
    }

    static string ImageType(byte[] b)
    {
        if (b.Length < 12) return null;
        if (b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47) return ".png";
        if (b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return ".jpg";
        if (b[0] == 0x47 && b[1] == 0x49 && b[2] == 0x46) return ".gif";
        if (Encoding.ASCII.GetString(b, 0, 4) == "RIFF" && Encoding.ASCII.GetString(b, 8, 4) == "WEBP") return ".webp";
        return null;
    }

    // Loescht beim Start Bilder, die weder im aktuellen Stand noch in einer Sicherung vorkommen.
    static void RemoveUnusedImages()
    {
        try
        {
            if (!File.Exists(dataFile)) return;
            var used = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var rx = new Regex(@"[0-9a-f]{32}\.(png|jpg|gif|webp)");
            var sources = new List<string>(Directory.GetFiles(backupDir, "*.json"));
            sources.Add(dataFile);
            foreach (string f in sources)
                foreach (Match m in rx.Matches(File.ReadAllText(f, Encoding.UTF8))) used.Add(m.Value);
            foreach (string img in Directory.GetFiles(imageDir))
                if (rx.IsMatch(Path.GetFileName(img)) && !used.Contains(Path.GetFileName(img))) File.Delete(img);
        }
        catch (Exception) { /* Aufraeumen ist nie wichtig genug, um den Start zu verhindern */ }
    }

    static bool IsJsonObject(string text)
    {
        try
        {
            var js = new JavaScriptSerializer();
            js.MaxJsonLength = int.MaxValue;
            var o = js.DeserializeObject(text) as Dictionary<string, object>;
            return o != null && o.ContainsKey("pilots");
        }
        catch (Exception) { return false; }
    }

    static string Serialize(object o)
    {
        var js = new JavaScriptSerializer();
        js.MaxJsonLength = int.MaxValue;
        return js.Serialize(o);
    }

    static byte[] ReadBody(HttpListenerContext ctx, int max)
    {
        using (var ms = new MemoryStream())
        {
            var buf = new byte[81920];
            int n;
            while ((n = ctx.Request.InputStream.Read(buf, 0, buf.Length)) > 0)
            {
                if (ms.Length + n > max) return null;
                ms.Write(buf, 0, n);
            }
            return ms.ToArray();
        }
    }

    static void SendFile(HttpListenerContext ctx, string baseDir, string relative, bool cache)
    {
        string full;
        try { full = Path.GetFullPath(Path.Combine(baseDir, Uri.UnescapeDataString(relative).Replace('/', '\\'))); }
        catch (ArgumentException) { Error(ctx, 400, Sprache.T("Ungültiger Pfad.", "Invalid path.")); return; }
        catch (NotSupportedException) { Error(ctx, 400, Sprache.T("Ungültiger Pfad.", "Invalid path.")); return; }
        if (!full.StartsWith(Path.GetFullPath(baseDir).TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase) || !File.Exists(full))
        {
            Error(ctx, 404, Sprache.T("Nicht gefunden.", "Not found."));
            return;
        }
        ctx.Response.Headers["Cache-Control"] = cache ? "private, max-age=31536000, immutable" : "no-cache";
        Reply(ctx, 200, Mime(Path.GetExtension(full).ToLowerInvariant()), File.ReadAllBytes(full));
    }

    static string Mime(string ext)
    {
        switch (ext)
        {
            case ".html": return "text/html; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".js": return "text/javascript; charset=utf-8";
            case ".svg": return "image/svg+xml";
            case ".png": return "image/png";
            case ".jpg": return "image/jpeg";
            case ".gif": return "image/gif";
            case ".webp": return "image/webp";
            default: return "application/octet-stream";
        }
    }

    static void Json(HttpListenerContext ctx, int status, string json)
    {
        ctx.Response.Headers["Cache-Control"] = "no-store";
        Reply(ctx, status, "application/json; charset=utf-8", Encoding.UTF8.GetBytes(json));
    }

    static void Error(HttpListenerContext ctx, int status, string message)
    {
        Json(ctx, status, new JavaScriptSerializer().Serialize(new Dictionary<string, string> { { "error", message } }));
    }

    static void Reply(HttpListenerContext ctx, int status, string mime, byte[] body)
    {
        ctx.Response.StatusCode = status;
        ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
        if (mime != null) ctx.Response.ContentType = mime;
        ctx.Response.ContentLength64 = body.Length;
        if (ctx.Request.HttpMethod != "HEAD" && body.Length > 0) ctx.Response.OutputStream.Write(body, 0, body.Length);
        ctx.Response.Close();
    }
}
