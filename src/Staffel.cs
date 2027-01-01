// Staffel: tauscht Pilotendateien (*.dcspilot) mit Freunden aus.
//   * gemeinsamer Ordner (z. B. Dropbox): jeder legt dort nur seine eigenen Dateien ab und liest die der anderen
//   * Daten\freunde\: Dateien, die von Hand geoeffnet wurden
// Der Ordner kommt ausschliesslich aus dem Windows-Auswahldialog und steht in Daten\staffel.json.
// Inhalte werden hier nicht gedeutet; die Pruefung fremder Daten macht app\js\squad.js.

using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

static class Staffel
{
    public const int MaxFileBytes = 12 * 1024 * 1024;
    const int MaxFiles = 60;
    const string Ext = ".dcspilot";

    public static string DataDir;
    public static string TestFolder;              // nur fuer Tests (--squad)
    static readonly object gate = new object();
    static int dialogOpen;

    static string ConfigFile() { return Path.Combine(DataDir, "staffel.json"); }
    static string FriendDir() { return Path.Combine(DataDir, "freunde"); }

    static string Folder()
    {
        if (TestFolder != null) return TestFolder;
        try
        {
            if (!File.Exists(ConfigFile())) return null;
            var o = new JavaScriptSerializer().DeserializeObject(File.ReadAllText(ConfigFile(), Encoding.UTF8)) as Dictionary<string, object>;
            object f;
            return o != null && o.TryGetValue("folder", out f) ? f as string : null;
        }
        catch (Exception) { return null; }
    }

    static void SetFolder(string folder)
    {
        lock (gate)
        {
            TestFolder = null;
            if (folder == null) { File.Delete(ConfigFile()); return; }
            File.WriteAllText(ConfigFile(), new JavaScriptSerializer().Serialize(new Dictionary<string, string> { { "folder", folder } }), new UTF8Encoding(false));
        }
    }

    public static void Leave() { SetFolder(null); }

    // ---------------------------------------------------------------- Lesen

    /// Alle Pilotendateien. Hat sich seit dem letzten Mal (known) nichts geaendert, nur { same: true }.
    public static object List(string known)
    {
        string folder = Folder();
        bool ok = folder != null && Directory.Exists(folder);
        var files = new List<KeyValuePair<string, FileInfo>>();
        if (ok) files.AddRange(Find(folder, "folder"));
        files.AddRange(Find(FriendDir(), "own"));

        var sig = new StringBuilder(folder).Append('|').Append(ok);
        foreach (var f in files) sig.Append('|').Append(f.Key).Append(f.Value.Name).Append(f.Value.Length).Append('.').Append(f.Value.LastWriteTimeUtc.Ticks);
        string now = Hash(sig.ToString());
        var result = new Dictionary<string, object>();
        if (now == known) { result["same"] = true; return result; }

        var list = new List<object>();
        bool complete = true;
        foreach (var f in files)
        {
            string text = null;
            if (f.Value.Length <= MaxFileBytes) try { text = Read(f.Value.FullName); } catch (Exception) { complete = false; }   // wird gerade abgeglichen
            list.Add(new Dictionary<string, object> { { "name", Path.GetFileNameWithoutExtension(f.Value.Name) }, { "where", f.Key }, { "text", text } });
        }
        result["folder"] = folder;
        result["ok"] = ok;
        result["sig"] = complete ? now : "";      // unvollstaendig: beim naechsten Mal noch einmal lesen
        result["files"] = list;
        return result;
    }

    static IEnumerable<KeyValuePair<string, FileInfo>> Find(string dir, string where)
    {
        try
        {
            return new DirectoryInfo(dir).GetFiles("*" + Ext).Where(f => f.Extension.Equals(Ext, StringComparison.OrdinalIgnoreCase))
                .OrderByDescending(f => f.LastWriteTimeUtc).ThenBy(f => f.Name, StringComparer.Ordinal).Take(MaxFiles)
                .Select(f => new KeyValuePair<string, FileInfo>(where, f)).ToList();
        }
        catch (Exception) { return new KeyValuePair<string, FileInfo>[0]; }
    }

    static string Read(string file)
    {
        using (var fs = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
        using (var r = new StreamReader(fs, Encoding.UTF8)) return r.ReadToEnd();
    }

    static string Hash(string s)
    {
        ulong h = 14695981039346656037;
        foreach (char c in s) { h = (h ^ c) * 1099511628211; }
        return h.ToString("x16");
    }

    // ---------------------------------------------------------------- Schreiben

    static string PathFor(string name, string where)
    {
        if (name == null || !Regex.IsMatch(name, @"^[A-Za-z0-9_\-]{1,80}$")) throw new InvalidOperationException(Sprache.T("Ungültiger Dateiname.", "Invalid file name."));
        if (where == "own") { Directory.CreateDirectory(FriendDir()); return Path.Combine(FriendDir(), name + Ext); }
        string folder = Folder();
        if (where != "folder" || folder == null || !Directory.Exists(folder)) throw new InvalidOperationException(Sprache.T("Der gemeinsame Ordner ist gerade nicht erreichbar.", "The shared folder cannot be reached right now."));
        return Path.Combine(folder, name + Ext);
    }

    public static bool IsPilotFile(byte[] body)
    {
        try
        {
            var js = new JavaScriptSerializer();
            js.MaxJsonLength = int.MaxValue;
            var o = js.DeserializeObject(Encoding.UTF8.GetString(body)) as Dictionary<string, object>;
            object f;
            return o != null && o.TryGetValue("format", out f) && (f as string) == "dcs-logbuch-pilot" && o.ContainsKey("pilot");
        }
        catch (Exception) { return false; }
    }

    public static void Save(string name, string where, byte[] body)
    {
        lock (gate)
        {
            string file = PathFor(name, where), tmp = file + ".tmp";
            File.WriteAllBytes(tmp, body);
            try
            {
                if (File.Exists(file)) File.Replace(tmp, file, null); else File.Move(tmp, file);
            }
            catch (Exception)
            {
                // Manche Cloud-Laufwerke koennen nicht austauschen
                File.Copy(tmp, file, true);
                File.Delete(tmp);
            }
        }
    }

    public static void Delete(string name, string where)
    {
        lock (gate) { File.Delete(PathFor(name, where)); }
    }

    // ---------------------------------------------------------------- Ordner waehlen

    /// Zeigt den Windows-Dialog vor dem Logbuch-Fenster. null = abgebrochen.
    public static string Choose()
    {
        if (Interlocked.Exchange(ref dialogOpen, 1) == 1) throw new InvalidOperationException(Sprache.T("Der Auswahldialog ist schon offen.", "The folder dialog is already open."));
        try
        {
            string picked = null;
            Exception error = null;
            var done = new ManualResetEvent(false);
            var t = new Thread(delegate()
            {
                // Eigenes, unsichtbares Fenster als Besitzer: so liegt der Dialog vorn, ohne ein fremdes Fenster zu sperren
                try
                {
                    using (var owner = new Form { TopMost = true, ShowInTaskbar = false, Opacity = 0, FormBorderStyle = FormBorderStyle.None, StartPosition = FormStartPosition.CenterScreen, Width = 900, Height = 560 })
                    {
                        owner.Show(); owner.Activate();
                        picked = Pick(owner.Handle);
                    }
                }
                catch (Exception e) { error = e; }
                finally { done.Set(); }
            });
            t.SetApartmentState(ApartmentState.STA);
            t.IsBackground = true;
            t.Start();
            done.WaitOne();       // auf das Ergebnis warten, nicht auf das Ende des Threads: dessen Abbau kann in Windows haengen
            if (error != null) throw new InvalidOperationException(Sprache.T("Der Auswahldialog lässt sich nicht öffnen: ", "The folder dialog cannot be opened: ") + error.Message);
            if (picked == null) return null;
            string probe = Path.Combine(picked, "." + Guid.NewGuid().ToString("N") + ".tmp");
            try { File.WriteAllText(probe, ""); File.Delete(probe); }
            catch (Exception) { throw new InvalidOperationException(Sprache.T("In diesem Ordner darf das Logbuch nicht schreiben. Bitte einen anderen wählen oder die Freigabe auf \"Kann bearbeiten\" stellen.", "The logbook may not write to this folder. Please choose another one or set the sharing permission to \"Can edit\".")); }
            SetFolder(picked);
            return picked;
        }
        finally { Interlocked.Exchange(ref dialogOpen, 0); }
    }

    static string Pick(IntPtr owner)
    {
        var dialog = (IFileDialog)new FileOpenDialog();
        try
        {
            uint options;
            dialog.GetOptions(out options);
            dialog.SetOptions(options | 0x20 | 0x40 | 0x800);           // Ordner waehlen, nur Dateisystem, muss vorhanden sein
            dialog.SetTitle(Sprache.T("Gemeinsamen Ordner der Staffel auswählen", "Choose the squadron's shared folder"));
            dialog.SetOkButtonLabel(Sprache.T("Diesen Ordner nehmen", "Use this folder"));
            string start = Folder() ?? FirstCloudFolder();
            if (start != null && Directory.Exists(start))
            {
                IShellItem item;
                Guid iid = typeof(IShellItem).GUID;
                if (SHCreateItemFromParsingName(start, IntPtr.Zero, ref iid, out item) == 0) dialog.SetFolder(item);
            }
            if (dialog.Show(owner) != 0) return null;
            IShellItem result;
            dialog.GetResult(out result);
            IntPtr p;
            result.GetDisplayName(0x80058000, out p);                    // Pfad im Dateisystem
            try { return Marshal.PtrToStringUni(p); } finally { Marshal.FreeCoTaskMem(p); }
        }
        finally { Marshal.ReleaseComObject(dialog); }
    }

    static string FirstCloudFolder()
    {
        string home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        return new[] { Path.Combine(home, "Dropbox"), Environment.GetEnvironmentVariable("OneDrive"), home }.FirstOrDefault(d => !string.IsNullOrEmpty(d) && Directory.Exists(d));
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    static extern int SHCreateItemFromParsingName(string path, IntPtr ctx, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IShellItem item);

    [ComImport, Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")] class FileOpenDialog { }

    [ComImport, Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellItem
    {
        void BindToHandler(IntPtr ctx, ref Guid handler, ref Guid iid, out IntPtr result);
        void GetParent(out IShellItem parent);
        void GetDisplayName(uint kind, out IntPtr name);
        void GetAttributes(uint mask, out uint attributes);
        void Compare(IShellItem other, uint hint, out int order);
    }

    [ComImport, Guid("42F85136-DB7E-439C-85F1-E4075D135FC8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IFileDialog
    {
        [PreserveSig] int Show(IntPtr owner);
        void SetFileTypes(uint count, IntPtr types);
        void SetFileTypeIndex(uint index);
        void GetFileTypeIndex(out uint index);
        void Advise(IntPtr events, out uint cookie);
        void Unadvise(uint cookie);
        void SetOptions(uint options);
        void GetOptions(out uint options);
        void SetDefaultFolder(IShellItem item);
        void SetFolder(IShellItem item);
        void GetFolder(out IShellItem item);
        void GetCurrentSelection(out IShellItem item);
        void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string name);
        void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string name);
        void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string title);
        void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string text);
        void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string text);
        void GetResult(out IShellItem item);
    }
}
