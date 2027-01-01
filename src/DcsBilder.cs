// Zeigt Bilder aus der DCS-Installation dieses PCs an (Menuebilder, Enzyklopaedie, Zeichnungen der Beladungsseite).
// Sie werden nur gelesen und verkleinert angezeigt, nie kopiert oder weitergegeben. Ohne DCS nimmt die Oberflaeche ihre eigenen Bilder.

using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.Win32;

static class DcsBilder
{
    // Nur Bilddateien aus diesen Ordnern der Installation
    static readonly Regex Allowed = new Regex(@"^(CoreMods|Mods|DemoMods|MissionEditor|Scripts)/[^:*?""<>|]+\.(png|jpg)$", RegexOptions.IgnoreCase);
    static readonly object gate = new object();
    static readonly Dictionary<string, KeyValuePair<int, byte[]>> cache = new Dictionary<string, KeyValuePair<int, byte[]>>();
    static string[] roots;

    static string Value(string key, string name)
    {
        try { return Registry.GetValue(@"HKEY_CURRENT_USER\Software\" + key, name, null) as string; }
        catch (Exception) { return null; }
    }

    static string[] Roots()
    {
        if (roots != null) return roots;
        var list = new List<string> { Value(@"Eagle Dynamics\DCS World", "Path"), Value(@"Eagle Dynamics\DCS World OpenBeta", "Path") };
        string steam = Value(@"Valve\Steam", "SteamPath");
        if (steam != null)
        {
            list.Add(Path.Combine(steam, @"steamapps\common\DCSWorld"));
            try
            {
                string text = File.ReadAllText(Path.Combine(steam, @"steamapps\libraryfolders.vdf"));
                foreach (Match m in Regex.Matches(text, "\"path\"\\s+\"([^\"]+)\"")) list.Add(Path.Combine(m.Groups[1].Value.Replace(@"\\", @"\"), @"steamapps\common\DCSWorld"));
            }
            catch (Exception) { /* keine weiteren Steam-Ordner */ }
        }
        foreach (DriveInfo d in DriveInfo.GetDrives().Where(x => x.DriveType == DriveType.Fixed))
            foreach (string f in new[] { "DCS World", @"Program Files\Eagle Dynamics\DCS World", @"Games\DCS World" }) list.Add(d.Name + f);
        roots = list.Where(x => !string.IsNullOrEmpty(x)).Select(x => x.Replace('/', '\\').TrimEnd('\\')).Distinct(StringComparer.OrdinalIgnoreCase).Where(Directory.Exists).ToArray();
        return roots;
    }

    /// <summary>Erstes vorhandenes Bild aus der Liste "pfad@x,y,b,h|pfad|..." (Ausschnitt als Anteil), auf die Breite verkleinert. Null, wenn keins da ist.</summary>
    public static byte[] Get(string list, int width, out int index)
    {
        index = -1;
        if (string.IsNullOrEmpty(list)) return null;
        width = Math.Max(64, Math.Min(width, 2400));
        string key = width + "|" + list;
        lock (gate)
        {
            KeyValuePair<int, byte[]> hit;
            if (cache.TryGetValue(key, out hit)) { index = hit.Key; return hit.Value; }
            string[] items = list.Split('|');
            byte[] data = null;
            for (int i = 0; i < items.Length && data == null; i++)
            {
                string[] part = items[i].Split('@');
                if (!Allowed.IsMatch(part[0]) || part[0].Contains("..")) continue;
                foreach (string root in Roots())
                {
                    string file = Path.Combine(root, part[0].Replace('/', '\\'));
                    if (!File.Exists(file)) continue;
                    try { data = Scale(file, part.Length > 1 ? part[1] : null, width); index = i; break; }
                    catch (Exception) { data = null; }   // unlesbares Bild: naechstes versuchen
                }
            }
            if (cache.Count > 150) cache.Clear();
            cache[key] = new KeyValuePair<int, byte[]>(index, data);
            return data;
        }
    }

    static byte[] Scale(string file, string crop, int width)
    {
        using (var stream = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
        using (Image img = Image.FromStream(stream, false, false))
        {
            var src = new RectangleF(0, 0, img.Width, img.Height);
            if (crop != null)
            {
                float[] c = crop.Split(',').Select(x => float.Parse(x, CultureInfo.InvariantCulture)).ToArray();
                src = new RectangleF(c[0] * img.Width, c[1] * img.Height, c[2] * img.Width, c[3] * img.Height);
                src.Intersect(new RectangleF(0, 0, img.Width, img.Height));
            }
            int w = Math.Min(width, (int)src.Width), h = Math.Max(1, (int)Math.Round(w * src.Height / src.Width));
            using (var bmp = new Bitmap(w, h, PixelFormat.Format24bppRgb))
            using (Graphics g = Graphics.FromImage(bmp))
            using (var sky = new LinearGradientBrush(new Rectangle(0, 0, w, h + 1), Color.FromArgb(74, 100, 124), Color.FromArgb(170, 186, 194), 90f))
            using (var attr = new ImageAttributes())
            {
                g.FillRectangle(sky, 0, 0, w, h);   // Himmel hinter freigestellten Flugzeugen
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                attr.SetWrapMode(WrapMode.TileFlipXY);
                g.DrawImage(img, new[] { new PointF(0, 0), new PointF(w, 0), new PointF(0, h) }, src, GraphicsUnit.Pixel, attr);
                using (var ms = new MemoryStream())
                using (var opt = new EncoderParameters(1))
                {
                    opt.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 90L);
                    bmp.Save(ms, ImageCodecInfo.GetImageEncoders().First(x => x.MimeType == "image/jpeg"), opt);
                    return ms.ToArray();
                }
            }
        }
    }
}