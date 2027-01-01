// Installer fuer DCS Career: eine einzelne EXE, die alle Programmdateien enthaelt.
// Installiert nur fuer den angemeldeten Benutzer (keine Administratorrechte) nach
//   %LOCALAPPDATA%\Programs\DCS-Career
// Bis Version 1 hiess das Programm DCS-Logbuch. Eine solche Installation wird an ihrem Platz aktualisiert.
// Der Ordner "Daten" wird nie ueberschrieben und beim Entfernen nur auf ausdruecklichen Wunsch geloescht.
//
// Aus derselben Quelle entsteht der Deinstaller (Deinstallieren.exe, Schalter ENTFERNEN). Er enthaelt nur die Liste
// der Dateien. Weil ein laufendes Programm sich nicht selbst loeschen kann, arbeitet er von einer Kopie im Temp-Ordner.
// Das Fenster des Installers steht in Fenster.cs, der Deinstaller fragt mit den Dialogen von Windows nach.
//
// Nur fuer Tests: --silent  --lang de|en  --target <Ordner>  --saved-games <Ordner>  --links <Ordner>

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

#if ENTFERNEN
[assembly: AssemblyTitle("DCS Career Uninstaller")]
[assembly: AssemblyDescription("Removes DCS Career from this PC")]
#else
[assembly: AssemblyTitle("DCS Career Setup")]
[assembly: AssemblyDescription("Installs DCS Career, a pilot logbook for DCS World")]
#endif

public static class Setup
{
    public const string Title = "DCS Career";
    const string App = "DCS-Career", OldApp = "DCS-Logbuch";
#if ENTFERNEN
    static readonly bool Remove = true;
#else
    static readonly bool Remove = false;
#endif
    static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    static readonly string OldTarget = Path.Combine(Local, @"Programs\" + OldApp);
    static readonly string DefaultTarget = Directory.Exists(OldTarget) ? OldTarget : Path.Combine(Local, @"Programs\" + App);
    static readonly string Stage = Path.Combine(Path.GetTempPath(), App + "-Deinstallation");

    public static string Target = DefaultTarget;
    static string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
    static string startMenu = Environment.GetFolderPath(Environment.SpecialFolder.Programs);

    public static string Exe { get { return Path.Combine(Target, App + ".exe"); } }
    static string OldExe { get { return Path.Combine(Target, OldApp + ".exe"); } }
    public static bool Installed { get { return File.Exists(Exe) || File.Exists(OldExe); } }
    static string Uninstaller { get { return Path.Combine(Target, "Deinstallieren.exe"); } }
    /// Eintrag in der Liste der installierten Apps
    static string RegistryKey(string app)
    {
        bool standard = string.Equals(Target, DefaultTarget, StringComparison.OrdinalIgnoreCase);
        return @"Software\Microsoft\Windows\CurrentVersion\Uninstall\" + app + (standard ? "" : "-" + Path.GetFileName(Target));
    }

    [STAThread]
    static int Main(string[] args)
    {
        bool silent = false;
        string lang = null, from = null;
        int parent = 0;
        if (Remove) Target = Path.GetDirectoryName(Application.ExecutablePath);
        for (int i = 0; i < args.Length; i++)
        {
            if (args[i] == "--silent") silent = true;
            else if (i + 1 == args.Length) break;
            else if (args[i] == "--lang") lang = args[++i];
            else if (args[i] == "--target" && !Remove) Target = Path.GetFullPath(args[++i]);
            else if (args[i] == "--from" && Remove) Target = from = Path.GetFullPath(args[++i]);
            else if (args[i] == "--after" && Remove) int.TryParse(args[++i], out parent);
            else if (args[i] == "--saved-games") Dcs.SavedGames = Path.GetFullPath(args[++i]);
            else if (args[i] == "--links") desktop = startMenu = Path.GetFullPath(args[++i]);
        }
        Sprache.Load(Target);
        Sprache.Set(lang);

        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
#if ENTFERNEN
            return from == null ? StartFromTemp(args) : RunUninstall(silent, parent);
#else
            if (silent) { string note = Install(true, true, delegate { }); if (note != null) Console.Error.WriteLine(note); }
            else Application.Run(new SetupForm());
            return 0;
#endif
        }
        catch (Exception e)
        {
            if (!silent) MessageBox.Show(e.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

#if !ENTFERNEN
    // ---------------------------------------------------------------- Installieren

    public static string Version { get { return Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyInformationalVersionAttribute>().InformationalVersion; } }
    public static bool OnDesktop { get { return Links(desktop).Any(); } }

    /// Eingebettete Programmdatei, Name mit Schraegstrichen
    public static Stream Resource(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream("datei/" + name); }

    /// Platzbedarf aller Programmdateien in Byte
    public static long Size() { return Files().Sum(f => { using (Stream s = Resource(f.Replace('\\', '/'))) return s.Length; }); }

    /// Gibt einen Hinweis zurueck, wenn das Programm steht, die DCS-Uebernahme aber nicht eingerichtet werden konnte.
    /// progress bekommt den Fortschritt in Prozent.
    public static string Install(bool desktopLink, bool dcs, Action<int> progress)
    {
        CheckClosed();
        bool update = Installed;
        string[] files = Files();
        for (int i = 0; i < files.Length; i++)
        {
            Unpack(Resource(files[i].Replace('\\', '/')), Path.Combine(Target, files[i]));
            progress((i + 1) * 100 / files.Length);
        }
        Unpack(Assembly.GetExecutingAssembly().GetManifestResourceStream("Deinstallieren.exe"), Uninstaller);
        Delete(OldExe);
        Sprache.Save(Target);
        try { if (Directory.Exists(Stage)) Directory.Delete(Stage, true); } catch (Exception) { /* Rest einer frueheren Deinstallation; unwichtig */ }

        Unlink();
        Link(startMenu);
        if (desktopLink) Link(desktop);
        Registry.CurrentUser.DeleteSubKeyTree(RegistryKey(OldApp), false);
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RegistryKey(App)))
        {
            FileVersionInfo info = FileVersionInfo.GetVersionInfo(Exe);
            k.SetValue("DisplayName", Title);
            k.SetValue("DisplayVersion", info.ProductVersion);
            k.SetValue("Publisher", info.CompanyName);
            k.SetValue("DisplayIcon", Exe);
            k.SetValue("InstallLocation", Target);
            k.SetValue("InstallDate", DateTime.Now.ToString("yyyyMMdd", CultureInfo.InvariantCulture));
            k.SetValue("UninstallString", "\"" + Uninstaller + "\"");
            k.SetValue("EstimatedSize", (int)(Size() / 1024), RegistryValueKind.DWord);
            k.SetValue("NoModify", 1, RegistryValueKind.DWord);
            k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
        }

        try
        {
            Dcs.HookSource = Path.Combine(Target, @"dcs\DCS-Logbuch.lua");
            if (dcs) Dcs.Install();
            else if (update) Dcs.Uninstall();      // bei der Aktualisierung abgewaehlt
            return null;
        }
        catch (Exception e) { return e.Message; }
    }

    static void Unpack(Stream from, string path)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        Stream to = null;
        Retry(() => to = File.Create(path));
        using (from)
        using (to) from.CopyTo(to);
    }

    static void Link(string folder)
    {
        Directory.CreateDirectory(folder);
        var link = (IShellLinkW)new ShellLink();
        link.SetPath(Exe);
        link.SetWorkingDirectory(Target);
        link.SetDescription(Sprache.T("Pilotenlogbuch für DCS World", "Pilot logbook for DCS World"));
        ((IPersistFile)link).Save(Path.Combine(folder, Title + ".lnk"), true);
        Marshal.ReleaseComObject(link);
    }
#else
    // ---------------------------------------------------------------- Entfernen

    static int StartFromTemp(string[] args)
    {
        CheckClosed();
        string copy = Path.Combine(Stage, "Deinstallieren.exe");
        Retry(() => { Directory.CreateDirectory(Stage); File.Copy(Application.ExecutablePath, copy, true); });
        var info = new ProcessStartInfo(copy, "--from \"" + Target + "\" --after " + Process.GetCurrentProcess().Id + string.Concat(args.Select(a => " \"" + a + "\"")));
        info.UseShellExecute = false;
        info.WorkingDirectory = Stage;
        Process.Start(info);
        return 0;
    }

    static int RunUninstall(bool silent, int parent)
    {
        string data = Path.Combine(Target, "Daten");
        bool deleteData = false;
        if (!silent)
        {
            if (MessageBox.Show(Sprache.T("DCS Career von diesem PC entfernen?\n\nDas Aufzeichnungsskript wird auch aus DCS entfernt.",
                                          "Remove DCS Career from this PC?\n\nThe recording script is removed from DCS as well."),
                Title, MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return 0;
            if (Directory.Exists(data))
                deleteData = MessageBox.Show(Sprache.T("Sollen auch deine Piloten, Flüge und Bilder gelöscht werden?\n\nSonst bleiben sie hier liegen:\n",
                                                       "Do you also want to delete your pilots, flights and images?\n\nOtherwise they stay here:\n") + data,
                    Title, MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) == DialogResult.Yes;
        }
        // Windows vergibt Nummern beendeter Prozesse neu: nur warten, wenn es wirklich noch der erste ist.
        try { using (Process first = Process.GetProcessById(parent)) if (first.ProcessName == "Deinstallieren") first.WaitForExit(10000); } catch (Exception) { /* schon beendet */ }
        CheckClosed();

        try { Dcs.Uninstall(); } catch (Exception) { /* DCS-Ordner nicht erreichbar: das Programm trotzdem entfernen */ }
        Unlink();
        Registry.CurrentUser.DeleteSubKeyTree(RegistryKey(App), false);

        // Nur eigene Dateien loeschen, danach Ordner, die dadurch leer geworden sind.
        foreach (string f in Files().Concat(new[] { Sprache.FileName, "Deinstallieren.exe" })) Delete(Path.Combine(Target, f));
        foreach (string dir in Files().Select(Path.GetDirectoryName).Where(d => d != "").Distinct().OrderByDescending(d => d.Length)) RemoveEmpty(dir);
        if (deleteData) Retry(() => { if (Directory.Exists(data)) Directory.Delete(data, true); });
        if (Directory.Exists(Target) && !Directory.EnumerateFileSystemEntries(Target).Any()) Directory.Delete(Target);
        if (string.Equals(Target, DefaultTarget, StringComparison.OrdinalIgnoreCase))
            try { Directory.Delete(Path.Combine(Local, OldApp), true); } catch (Exception) { /* Fensterprofil, siehe Program.cs; unwichtig */ }

        if (!silent) MessageBox.Show(Sprache.T("DCS Career wurde entfernt.", "DCS Career has been removed.") +
            (Directory.Exists(data) ? Sprache.T("\n\nDeine Daten liegen noch hier:\n", "\n\nYour data is still here:\n") + data : ""), Title);
        return 0;
    }

    static void RemoveEmpty(string relative)
    {
        for (string d = relative; !string.IsNullOrEmpty(d); d = Path.GetDirectoryName(d))
        {
            string full = Path.Combine(Target, d);
            if (Directory.Exists(full) && !Directory.EnumerateFileSystemEntries(full).Any()) Directory.Delete(full);
        }
    }
#endif

    // ---------------------------------------------------------------- Dateien und Verknuepfungen

    /// Alle Programmdateien, relativ zum Zielordner (dateien.txt entsteht beim Bauen)
    static string[] Files()
    {
        using (var r = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("dateien.txt"), Encoding.UTF8))
            return r.ReadToEnd().Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
    }

    static void CheckClosed()
    {
        try
        {
            foreach (string file in new[] { Exe, OldExe }.Where(File.Exists))
                using (File.Open(file, FileMode.Open, FileAccess.ReadWrite, FileShare.None)) { }
        }
        catch (IOException)
        {
            throw new InvalidOperationException(Sprache.T("Das Logbuch ist noch geöffnet. Bitte schließen, kurz warten und noch einmal versuchen.",
                                                          "The logbook is still open. Please close it, wait a moment and try again."));
        }
    }

    /// Versucht es bis zu vier Sekunden lang: Virenscanner und gerade beendete Programme geben eine Datei manchmal erst nach einem Moment frei.
    static void Retry(Action work)
    {
        for (int i = 0; ; i++)
        {
            try { work(); return; }
            catch (UnauthorizedAccessException) { if (i == 20) throw; }
            catch (IOException) { if (i == 20) throw; }
            Thread.Sleep(200);
        }
    }

    static void Delete(string path) { Retry(() => { if (File.Exists(path)) File.Delete(path); }); }

    static void Unlink()
    {
        foreach (string file in new[] { desktop, startMenu }.Distinct().SelectMany(Links)) Delete(file);
    }

    /// Verknuepfungen im Ordner, die auf dieses Logbuch zeigen, auch solche mit dem frueheren Namen
    static string[] Links(string folder)
    {
        return new[] { Title, OldApp }.Select(n => Path.Combine(folder, n + ".lnk")).Where(File.Exists).Where(file =>
        {
            var to = new StringBuilder(1024);
            var link = (IShellLinkW)new ShellLink();
            try { ((IPersistFile)link).Load(file, 0); link.GetPath(to, to.Capacity, IntPtr.Zero, 4); }
            catch (Exception) { return false; }      // beschaedigt
            finally { Marshal.ReleaseComObject(link); }
            return new[] { Exe, OldExe }.Contains(to.ToString(), StringComparer.OrdinalIgnoreCase);
        }).ToArray();
    }

    [ComImport, Guid("00021401-0000-0000-C000-000000000046")] class ShellLink { }

    [ComImport, Guid("000214F9-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellLinkW
    {
        void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder file, int size, IntPtr data, uint flags);
        void GetIDList(out IntPtr list);
        void SetIDList(IntPtr list);
        void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder text, int size);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string text);
        void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder folder, int size);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string folder);
        void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder text, int size);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string text);
        void GetHotkey(out short key);
        void SetHotkey(short key);
        void GetShowCmd(out int show);
        void SetShowCmd(int show);
        void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder file, int size, out int index);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string file, int index);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string path, uint reserved);
        void Resolve(IntPtr window, uint flags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)] string file);
    }
}
