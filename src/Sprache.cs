// Sprache von Programm und Installer. Die Wahl steht als "de" oder "en" in sprache.txt neben der DCS-Career.exe.
// Ohne diese Datei gilt die Sprache von Windows: Deutsch bei deutschem Windows, sonst Englisch.

using System;
using System.Globalization;
using System.IO;

static class Sprache
{
    public const string FileName = "sprache.txt";
    public static bool English = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "de";

    public static string Code { get { return English ? "en" : "de"; } }

    /// Der Text in der gewaehlten Sprache
    public static string T(string de, string en) { return English ? en : de; }

    public static bool Set(string code)
    {
        if (code != "de" && code != "en") return false;
        English = code == "en";
        return true;
    }

    public static void Load(string folder)
    {
        try
        {
            string file = Path.Combine(folder, FileName);
            if (File.Exists(file)) Set(File.ReadAllText(file).Trim());
        }
        catch (Exception) { /* dann bleibt es bei der Sprache von Windows */ }
    }

    public static void Save(string folder) { File.WriteAllText(Path.Combine(folder, FileName), Code); }
}
