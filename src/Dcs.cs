// Verbindung zu DCS World: richtet das Aufzeichnungsskript ein und stellt die Aufzeichnungen bereit.
// Ausgewertet werden sie in app\js\dcs.js.
//
// Geschrieben wird im DCS-Ordner nur:  Scripts\Hooks\DCS-Logbuch.lua  und  Logbuch\*.debrief.log

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;

static class Dcs
{
    const string HookName = "DCS-Logbuch.lua";
    static readonly Regex SessionName = new Regex(@"^\d{8}-\d{6}$");
    static readonly object gate = new object();
    static readonly HashSet<string> ready = new HashSet<string>();   // fertige Aufzeichnungen aendern sich nicht mehr

    public static string SavedGames;    // nur fuer Tests gesetzt
    public static string HookSource = null;    // dcs\DCS-Logbuch.lua neben der EXE; der Deinstaller braucht es nicht

    [DllImport("shell32.dll")]
    static extern int SHGetKnownFolderPath([MarshalAs(UnmanagedType.LPStruct)] Guid id, uint flags, IntPtr token, out IntPtr path);

    static string SavedGamesFolder()
    {
        if (SavedGames != null) return SavedGames;
        IntPtr p;
        string found = null;
        if (SHGetKnownFolderPath(new Guid("4C5C32FF-BB9D-43B0-B5B4-2D72E54EAAA4"), 0, IntPtr.Zero, out p) == 0)
        {
            found = Marshal.PtrToStringUni(p);
            Marshal.FreeCoTaskMem(p);
        }
        return SavedGames = found ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Saved Games");
    }

    // DCS, DCS.openbeta, DCS.server ... Manche Module legen eigene "DCS_..."-Ordner an, die keine sind.
    public static string[] Folders()
    {
        string sg = SavedGamesFolder();
        if (!Directory.Exists(sg)) return new string[0];
        return Directory.GetDirectories(sg, "DCS*").Where(d => File.Exists(Path.Combine(d, @"Config\options.lua"))).ToArray();
    }
    static string Hook(string folder) { return Path.Combine(folder, @"Scripts\Hooks\" + HookName); }
    static string Records(string folder) { return Path.Combine(folder, "Logbuch"); }

    // ---------------------------------------------------------------- Einrichten

    public static void Install()
    {
        string[] folders = Folders();
        if (folders.Length == 0) throw new InvalidOperationException(Sprache.T("Kein DCS-Ordner gefunden in: ", "No DCS folder found in: ") + SavedGamesFolder() + Sprache.T("\nBitte DCS einmal starten.", "\nPlease start DCS once."));
        foreach (string f in folders)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(Hook(f)));
            File.Copy(HookSource, Hook(f), true);
        }
    }

    public static bool IsSetUp() { return Folders().Any(f => File.Exists(Hook(f))); }

    public static void Uninstall()
    {
        foreach (string f in Folders().Where(f => File.Exists(Hook(f)))) File.Delete(Hook(f));
    }

    // Nach einem Update des Logbuchs das eigene, schon eingerichtete Skript auffrischen.
    public static void RefreshHook()
    {
        try
        {
            foreach (string f in Folders())
                if (File.Exists(Hook(f)) && !File.ReadAllBytes(Hook(f)).SequenceEqual(File.ReadAllBytes(HookSource)))
                    File.Copy(HookSource, Hook(f), true);
        }
        catch (Exception) { /* DCS laeuft evtl. gerade; beim naechsten Start erneut */ }
    }

    // ---------------------------------------------------------------- Aufzeichnungen

    public static object Status()
    {
        lock (gate)
        {
            bool running = Process.GetProcessesByName("DCS").Length > 0;
            var folders = new List<object>();
            var sessions = new List<object>();
            foreach (string f in Folders())
            {
                string name = Path.GetFileName(f);
                folders.Add(new Dictionary<string, object> { { "name", name }, { "path", f }, { "installed", File.Exists(Hook(f)) } });
                if (!Directory.Exists(Records(f))) continue;
                string[] files = Directory.GetFiles(Records(f), "*.jsonl").OrderBy(x => x, StringComparer.Ordinal)
                    .Where(x => SessionName.IsMatch(Path.GetFileNameWithoutExtension(x))).ToArray();
                for (int i = 0; i < files.Length; i++)
                {
                    string id = name + "/" + Path.GetFileNameWithoutExtension(files[i]);
                    if (!ready.Contains(id) && IsReady(f, files[i], i < files.Length - 1, running)) ready.Add(id);
                    sessions.Add(new Dictionary<string, object> { { "id", id }, { "ready", ready.Contains(id) } });
                }
            }
            return new Dictionary<string, object> { { "running", running }, { "folders", folders }, { "sessions", sessions } };
        }
    }

    static bool IsReady(string folder, string file, bool newerExists, bool dcsRunning)
    {
        DateTime written = File.GetLastWriteTimeUtc(file);
        bool stopped = Tail(file).Contains("\"e\":\"stop\"");
        // Ohne "stop" wurde DCS hart beendet: fertig, sobald DCS nicht mehr laeuft oder die naechste Mission begonnen hat.
        if (!stopped && !newerExists && (dcsRunning || (DateTime.UtcNow - written).TotalSeconds < 60)) return false;
        string copy = Path.ChangeExtension(file, ".debrief.log");
        if (File.Exists(copy)) return true;
        if (TakeDebrief(folder, copy, written)) return true;
        // DCS schreibt die Auswertung kurz nach dem Missionsende: einen Moment darauf warten.
        return (DateTime.UtcNow - written).TotalSeconds > 20;
    }

    static bool TakeDebrief(string folder, string copy, DateTime ended)
    {
        string log = Path.Combine(folder, @"Logs\debrief.log");
        if (!File.Exists(log)) return false;
        double after = (File.GetLastWriteTimeUtc(log) - ended).TotalSeconds;
        if (after < -5 || after > 180) return false;
        string text;
        try { text = ReadShared(log); } catch (IOException) { return false; }   // wird gerade geschrieben
        int from = text.IndexOf("\nevents", StringComparison.Ordinal);
        if (from < 0 || !text.TrimEnd().EndsWith("end of events", StringComparison.Ordinal) && (DateTime.UtcNow - File.GetLastWriteTimeUtc(log)).TotalSeconds < 5) return false;
        File.WriteAllText(copy, text.Substring(from + 1), new UTF8Encoding(false));
        return true;
    }

    public static object Session(string id)
    {
        string[] parts = (id ?? "").Split('/');
        string folder = parts.Length == 2 && SessionName.IsMatch(parts[1]) ? Folders().FirstOrDefault(f => Path.GetFileName(f) == parts[0]) : null;
        string file = folder == null ? null : Path.Combine(Records(folder), parts[1] + ".jsonl");
        if (file == null || !File.Exists(file)) return null;
        string debrief = Path.ChangeExtension(file, ".debrief.log"), types = Path.Combine(Records(folder), "typen.json");
        return new Dictionary<string, object> {
            { "record", ReadShared(file) },
            { "debrief", File.Exists(debrief) ? ReadShared(debrief) : "" },
            { "types", File.Exists(types) ? ReadShared(types) : "{}" } };
    }

    static string ReadShared(string file)
    {
        using (var fs = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
        using (var r = new StreamReader(fs, Encoding.UTF8)) return r.ReadToEnd();
    }

    static string Tail(string file)
    {
        using (var fs = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
        {
            fs.Seek(-Math.Min(200, fs.Length), SeekOrigin.End);
            using (var r = new StreamReader(fs, Encoding.UTF8)) return r.ReadToEnd();
        }
    }
}
