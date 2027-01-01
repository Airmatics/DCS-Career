// Fenster des Installers. Es sieht aus wie das Programm: links der Einband aus gruenem Leinen, rechts eine Seite im Dienstbuch.
// Dunkelgruen ist Vordruck, Blau ist mit Tinte eingetragen. Die Farben stehen auch in app\css\dienstbuch.css.
//
// Alle Masse gelten fuer 100 Prozent, P() rechnet sie auf die Skalierung von Windows um.
// einband-de.png, einband-en.png und leinen.jpg sind Bilder aus app\look, umgewandelt, weil .NET kein WebP lesen kann.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.Globalization;
using System.Linq;
using System.Threading;
using System.Windows.Forms;

public class SetupForm : Form
{
    const int PageWidth = 760, PageHeight = 484, Cover = 256, X0 = 302, X1 = 724, RowHeight = 49;

    static readonly Color Print = Hex("#2b3a2b"), Ink = Hex("#1b221b"), Soft = Hex("#434e3d"), Blue = Hex("#1e3f80"), Green = Hex("#2b6637"), Rule = Hex("#63735b"),
                          Paper = Hex("#dbe0ce"), Sheet = Hex("#e7ebdd"), White = Hex("#f1f4ea"), Hover = Hex("#c4ccb2"), Red = Hex("#c0675a"), Light = Hex("#eef0e2"), Pale = Hex("#cdd4bf");

    static float zoom;             // 1 = 100 Prozent. Nur Tests geben den Wert vor.
    static bool din = new Font("Bahnschrift SemiBold", 9).Name == "Bahnschrift SemiBold";      // gehoert seit 2017 zu Windows, sonst Segoe UI

    readonly Words title, text, note, about, fan, language;
    readonly Words[] folder, version, size, removal;
    readonly Choice de, en;
    readonly Tick link, dcs;
    readonly Knob go, close;
    readonly Meter meter;
    readonly bool update = Setup.Installed, hasDcs = Dcs.Folders().Length > 0;
    readonly string space = Math.Ceiling(Setup.Size() / 1048576.0) + " MB";
    Bitmap page;
    bool busy, done;
    string problem;                // Hinweis, wenn nur die DCS-Uebernahme nicht geklappt hat

    static Color Hex(string s) { return ColorTranslator.FromHtml(s); }
    static int P(double v) { return (int)Math.Round(v * zoom); }
    static int Thin(double v) { return Math.Max(1, (int)(v * zoom)); }
    static Font Type(double size, bool strong) { return new Font((din ? "Bahnschrift" : "Segoe UI") + (strong ? din ? " SemiBold" : " Semibold" : ""), (float)size * zoom, FontStyle.Regular, GraphicsUnit.Pixel); }

    public SetupForm()
    {
        Rectangle screen = Screen.PrimaryScreen.WorkingArea;       // auf kleinen Bildschirmen bleibt das Fenster kleiner als die Skalierung verlangt
        if (zoom == 0) using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) zoom = Math.Min(g.DpiX / 96, Math.Min(screen.Width / 790f, screen.Height / 530f));
        SuspendLayout();
        AutoScaleMode = AutoScaleMode.None;
        Icon = new Icon(Setup.Resource("src/icon.ico"));
        FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(P(PageWidth), P(PageHeight));
        BackColor = Paper; ForeColor = Ink; DoubleBuffered = true;

        language = Write(X0, 0, 200, 13, false, Soft);
        de = Add(new Choice { Text = "Deutsch" }, X1 - 171, 20, 86, 30);
        en = Add(new Choice { Text = "English" }, X1 - 86, 20, 86, 30);
        (Sprache.English ? en : de).Checked = true;
        de.CheckedChanged += delegate { Sprache.English = en.Checked; Render(); };

        title = Write(X0, 66, X1 - X0, 25, true, Ink);
        text = Write(X0, 0, X1 - X0, 15, false, Soft);
        folder = Entry(X0, X1); version = Entry(X0, X0 + 76); size = Entry(X0 + 76, X0 + 186); removal = Entry(X0 + 186, X1);
        folder[1].OneLine = true; folder[1].Width -= P(10);
        // Bei einer Aktualisierung ist angekreuzt, was schon eingerichtet ist
        link = Add(new Tick { Checked = !update || Setup.OnDesktop }, X0, 0, X1 - X0, 26);
        dcs = Add(new Tick { Checked = hasDcs && (!update || Dcs.IsSetUp()), Visible = hasDcs }, X0, 0, X1 - X0, 26);
        note = Write(X0, 0, X1 - X0, 14, false, Soft);
        fan = Write(24, 0, Cover - 48, 14, true, Light);
        about = Write(24, 0, Cover - 48, 13, false, Pale);

        go = Add(new Knob { Main = true }, X1 - 180, PageHeight - 66, 180, 42);
        close = Add(new Knob(), X1 - 180 - 112, PageHeight - 66, 104, 42);
        meter = Add(new Meter { Visible = false }, X0, PageHeight - 50, X1 - X0 - 180 - 20, 10);
        foreach (Control c in new Control[] { link, dcs, go, close, de, en }) c.Font = Type(15, c is Knob);
        var tip = new ToolTip();
        tip.SetToolTip(folder[1], Setup.Target);
        tip.SetToolTip(dcs, string.Join("\n", Dcs.Folders().Select(f => f + @"\Scripts\Hooks")));

        go.Click += Clicked;
        close.Click += delegate { Close(); };
        FormClosing += delegate(object sender, FormClosingEventArgs e) { e.Cancel = busy; };
        AcceptButton = go; CancelButton = close; ActiveControl = go;
        Render();
        ResumeLayout(false);
    }

    T Add<T>(T c, int x, int y, int w, int h) where T : Control
    {
        c.SetBounds(P(x), P(y), P(x + w) - P(x), P(h));
        c.BackColor = Color.Transparent;
        Controls.Add(c);
        return c;
    }

    Words Write(int x, int y, int w, double size, bool strong, Color color)
    {
        return Add(new Words { Font = Type(size, strong), ForeColor = color }, x, y, w, 20);
    }

    /// Feld im Vordruck: oben klein die Bezeichnung, darunter die Eintragung
    Words[] Entry(int from, int to)
    {
        return new[] { Write(from + 13, 0, to - from - 16, 13, false, Soft), Write(from + 13, 0, to - from - 16, 14, true, Blue) };
    }

    // ---------------------------------------------------------------- Texte und Aufteilung

    /// Schreibt die Seite neu: nach jedem Wechsel der Sprache und nach dem Installieren
    void Render()
    {
        Text = title.Text = done ? update ? Sprache.T("DCS Career ist aktualisiert", "DCS Career is up to date") : Sprache.T("DCS Career ist installiert", "DCS Career is installed")
                                 : update ? Sprache.T("DCS Career aktualisieren", "Update DCS Career") : Sprache.T("DCS Career installieren", "Install DCS Career");
        language.Text = "Sprache / Language";
        text.Text = done ? link.Checked ? Sprache.T("Du findest das Logbuch auf dem Desktop und im Startmenü.", "The logbook is on your desktop and in the Start menu.")
                                        : Sprache.T("Du findest das Logbuch im Startmenü.", "The logbook is in the Start menu.")
                  : update ? Sprache.T("Das Logbuch ist schon installiert und wird aktualisiert. Deine Piloten und Flüge bleiben erhalten.",
                                       "The logbook is already installed and will be updated. Your pilots and flights are kept.")
                           : Sprache.T("Dein Pilotenlogbuch für DCS World. Es wird nur für dich installiert, ohne Administratorrechte.",
                                       "Your pilot logbook for DCS World. It is installed just for you, without administrator rights.");
        folder[0].Text = Sprache.T("Ordner", "Folder"); folder[1].Text = Setup.Target;
        version[0].Text = "Version"; version[1].Text = Setup.Version;
        size[0].Text = Sprache.T("Speicherplatz", "Disk space"); size[1].Text = space;
        removal[0].Text = Sprache.T("Entfernen", "To remove"); removal[1].Text = Sprache.T("Windows-Einstellungen > Apps", "Windows Settings > Apps");
        link.Text = Sprache.T("Verknüpfung auf dem Desktop", "Desktop shortcut");
        dcs.Text = Sprache.T("Flüge automatisch aus DCS übernehmen", "Import flights from DCS automatically");
        note.Text = done ? problem != null ? Sprache.T("Die DCS-Übernahme hat nicht geklappt:\n", "The DCS import could not be set up:\n") + problem +
                                             Sprache.T("\nDu kannst sie im Logbuch unter „DCS-Übernahme“ einrichten.", "\nYou can set it up in the logbook under “DCS import”.")
                         : dcs.Checked ? Sprache.T("Falls DCS gerade läuft, starte es einmal neu. Danach stehen deine Flüge nach jeder Mission im Logbuch.",
                                                   "If DCS is running, restart it once. After that, your flights appear in the logbook after every mission.") : ""
                  : hasDcs ? Sprache.T("Legt ein kleines Skript in deinen DCS-Ordner. Es schreibt nur deine Flüge mit und lässt sich im Logbuch entfernen.",
                                       "Puts a small script into your DCS folder. It only records your flights and can be removed in the logbook.")
                           : Sprache.T("Kein DCS-Ordner gefunden. Starte DCS einmal und richte die Übernahme danach im Logbuch unter „DCS-Übernahme“ ein.",
                                       "No DCS folder found. Start DCS once, then set up the import in the logbook under “DCS import”.");
        fan.Text = Sprache.T("Inoffizielles Fanprojekt", "Unofficial fan project");
        about.Text = Sprache.T("Nicht mit Eagle Dynamics verbunden. Läuft ohne Internet und ohne Konto.",
                               "Not affiliated with Eagle Dynamics. Works without internet and without an account.");
        go.Text = done ? Sprache.T("Logbuch starten", "Start logbook") : busy ? Sprache.T("Wird installiert …", "Installing …")
                : update ? Sprache.T("Aktualisieren", "Update") : Sprache.T("Installieren", "Install");
        close.Text = done ? Sprache.T("Schließen", "Close") : Sprache.T("Abbrechen", "Cancel");

        // Von oben nach unten: Jeder Text bekommt die Hoehe, die er in dieser Sprache braucht.
        language.Width = language.LineWidth; language.Fit();
        language.Location = new Point(de.Left - P(12) - language.Width, de.Top + (de.Height - language.Height) / 2);
        text.Top = title.Fit() + P(6);
        int table = text.Fit() + P(15), row = P(RowHeight);
        foreach (Words[] e in new[] { folder, version, size, removal })
        {
            e[0].Top = table + (e == folder ? 0 : row) + P(6);
            e[1].Top = e[0].Fit() + P(1);
            e[1].Fit();
        }
        int y = table + 2 * row + P(done ? 20 : 16);
        if (!done) { link.Top = y; y = link.Bottom + P(5); }
        if (!done && hasDcs) { dcs.Top = y; y = dcs.Bottom; }
        note.Left = P(done || !hasDcs ? X0 : X0 + Tick.Indent);
        note.Width = P(X1) - note.Left - (done && problem == null ? P(168) : 0);      // rechts daneben kommt der Stempel
        note.Top = y + (done || hasDcs ? 0 : P(8));
        note.Fit();
        about.Fit(); about.Top = P(PageHeight - 26) - about.Height;
        fan.Fit(); fan.Top = about.Top - P(4) - fan.Height;

        if (page != null) page.Dispose();
        page = Draw(table, row, y);
        Invalidate(true);
    }

    // ---------------------------------------------------------------- Installieren

    void Clicked(object sender, EventArgs e)
    {
        if (done)
        {
            try { Process.Start(new ProcessStartInfo(Setup.Exe) { WorkingDirectory = Setup.Target }); Close(); }
            catch (Exception x) { Warn(x); }
            return;
        }
        bool desktop = link.Checked, record = dcs.Checked;
        Busy(true);
        var work = new Thread(delegate()
        {
            Exception error = null;
            try { problem = Setup.Install(desktop, record, delegate(int percent) { BeginInvoke((Action)delegate { meter.Value = percent; }); }); }
            catch (Exception x) { error = x; }
            BeginInvoke((Action)delegate { done = error == null; Busy(false); if (!done) Warn(error); });
        });
        work.SetApartmentState(ApartmentState.STA);     // fuer die Verknuepfungen
        work.Start();
    }

    void Busy(bool on)
    {
        busy = on;
        meter.Value = 0; meter.Visible = on;
        close.Visible = go.Enabled = link.Enabled = dcs.Enabled = de.Enabled = en.Enabled = !on;
        if (done) link.Visible = dcs.Visible = de.Visible = en.Visible = language.Visible = false;
        Render();
        if (!on) go.Focus();
    }

    void Warn(Exception x) { MessageBox.Show(this, x.Message, Setup.Title, MessageBoxButtons.OK, MessageBoxIcon.Warning); }

    // ---------------------------------------------------------------- Zeichnen

    /// Zeichnet Fenster und Felder in einem Zug, sonst flackert es beim Wechsel der Sprache
    protected override CreateParams CreateParams { get { CreateParams p = base.CreateParams; p.ExStyle |= 0x02000000; return p; } }

    protected override void OnPaintBackground(PaintEventArgs e) { e.Graphics.DrawImage(page, 0, 0, page.Width, page.Height); }

    /// Einband, Papier und Vordruck. Die Texte liegen als eigene Felder darauf.
    Bitmap Draw(int table, int row, int below)
    {
        int w = ClientSize.Width, h = ClientSize.Height, c = P(Cover), x0 = P(X0), x1 = P(X1);
        var bmp = new Bitmap(w, h);
        using (Graphics g = Graphics.FromImage(bmp))
        {
            using (Bitmap tile = Picture("leinen.jpg", 144, 144))
            using (var cloth = new TextureBrush(tile)) g.FillRectangle(cloth, 0, 0, c, h);
            Shade(g, 0, P(14), 85, 0);
            Shade(g, c - P(10), P(10), 0, 102);
            using (Bitmap foil = Picture("einband-" + Sprache.Code + ".png", 232, 134)) g.DrawImage(foil, P(12), P(20), foil.Width, foil.Height);
            Fill(g, Color.FromArgb(60, Light), P(24), fan.Top - P(13), P(Cover - 48), Thin(1));

            using (TextureBrush paper = Texture(r => { int d = r.Next(-3, 4); return Color.FromArgb(Paper.R + d, Paper.G + d, Paper.B + d); })) g.FillRectangle(paper, c, 0, w - c, h);
            Shade(g, c, P(13), 61, 0);
            Fill(g, Hex("#161c11"), c - Thin(1), 0, Thin(1), h);
            Fill(g, Red, c + P(19), 0, Thin(1), h); Fill(g, Red, c + P(22), 0, Thin(1), h);          // Randlinie
            for (int i = 1; i <= 3; i++) Fill(g, Hex("#8d987d"), w - P(3 * i), 0, Thin(1), h);     // Kanten der Seiten darunter

            Fill(g, Sheet, x0, table, x1 - x0, 2 * row);
            Fill(g, Rule, x0, table + row, x1 - x0, Thin(1));
            foreach (Words[] e in new[] { size, removal }) Fill(g, Rule, e[0].Left - P(13), table + row, Thin(1), row);
            Frame(g, new Rectangle(x0, table, x1 - x0, 2 * row), Print, Thin(1));
            Fill(g, Print, x0, table, x1 - x0, P(2)); Fill(g, Print, x0, table + 2 * row - P(2), x1 - x0, P(2));

            if (done && problem == null) Stamp(g, x1 - P(76), below + P(40));
        }
        return bmp;
    }

    static void Fill(Graphics g, Color c, int x, int y, int w, int h) { using (var b = new SolidBrush(c)) g.FillRectangle(b, x, y, w, h); }

    static void Frame(Graphics g, Rectangle r, Color c, int t)
    {
        Fill(g, c, r.X, r.Y, r.Width, t); Fill(g, c, r.X, r.Bottom - t, r.Width, t);
        Fill(g, c, r.X, r.Y, t, r.Height); Fill(g, c, r.Right - t, r.Y, t, r.Height);
    }

    /// Schatten an einer senkrechten Kante, Deckkraft links und rechts
    void Shade(Graphics g, int x, int w, int left, int right)
    {
        using (var b = new LinearGradientBrush(new Rectangle(x - 1, 0, w + 2, 1), Color.FromArgb(left, 0, 0, 0), Color.FromArgb(right, 0, 0, 0), 0f)) g.FillRectangle(b, x, 0, w, ClientSize.Height);
    }

    /// Kleine Kachel mit Koernung, fuer Papier und Stempelfarbe
    static TextureBrush Texture(Func<Random, Color> dot)
    {
        var random = new Random(5);
        using (var tile = new Bitmap(128, 128))
        {
            for (int i = 0; i < 128 * 128; i++) tile.SetPixel(i % 128, i / 128, dot(random));
            return new TextureBrush(tile);
        }
    }

    static Bitmap Picture(string name, int w, int h)
    {
        var small = new Bitmap(P(w), P(h));
        using (Image img = Image.FromStream(Setup.Resource("src/setup/" + name)))
        using (Graphics g = Graphics.FromImage(small))
        using (var tile = new ImageAttributes())
        {
            tile.SetWrapMode(WrapMode.Tile);       // sonst bekaeme das Leinen an den Kachelraendern helle Linien
            g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.DrawImage(img, new Rectangle(0, 0, small.Width, small.Height), 0, 0, img.Width, img.Height, GraphicsUnit.Pixel, tile);
        }
        return small;
    }

    /// Stempel mit Datum, wie im Programm bei erfuellten Auftraegen
    void Stamp(Graphics g, int x, int y)
    {
        string what = (update ? Sprache.T("Aktualisiert", "Updated") : Sprache.T("Installiert", "Installed")).ToUpperInvariant();
        string day = DateTime.Now.ToString(Sprache.T("dd.MM.yyyy", "d MMM yyyy"), CultureInfo.InvariantCulture);
        g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = TextRenderingHint.AntiAlias;
        g.TranslateTransform(x, y); g.RotateTransform(-6);
        using (TextureBrush ink = Texture(r => Color.FromArgb(r.Next(150, 256), Green)))
        using (var pen = new Pen(ink, P(2)))
        using (Font big = Type(18, true), small = Type(13, true))
        using (var middle = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center })
        {
            float w = g.MeasureString(what, big).Width + P(14), h = P(46);
            g.DrawRectangle(pen, -w / 2, -h / 2, w, h);
            g.DrawString(what, big, ink, 0, -P(6), middle);
            g.DrawString(day, small, ink, 0, P(12.5), middle);
        }
        g.ResetTransform();
    }

    // ---------------------------------------------------------------- Bedienteile

    /// Text mit eigenem Zeilenabstand. Windows liesse je nach Schriftgroesse links verschieden viel Platz, hier steht alles buendig.
    class Words : Label
    {
        const TextFormatFlags Flags = TextFormatFlags.NoPadding | TextFormatFlags.NoPrefix | TextFormatFlags.SingleLine;
        public bool OneLine;       // langer Ordnername: in der Mitte gekuerzt

        int Measure(string s) { return TextRenderer.MeasureText(s, Font, new Size(int.MaxValue, 100), Flags).Width; }
        public int LineWidth { get { return Measure(Text); } }
        int Pitch { get { return (int)(Font.Size * 1.4); } }

        List<string> Lines()
        {
            var lines = new List<string>();
            if (OneLine) { lines.Add(Text); return lines; }
            foreach (string part in Text.Split('\n'))
            {
                string line = "";
                foreach (string next in part.Split(' '))
                {
                    string word = next;
                    if (line != "" && Measure(line + " " + word) > Width) { lines.Add(line); line = ""; }
                    while (Measure(word) > Width && word.Length > 1)       // Pfade ohne Leerzeichen
                    {
                        int n = word.Length - 1;
                        while (n > 1 && Measure(word.Substring(0, n)) > Width) n--;
                        lines.Add(word.Substring(0, n)); word = word.Substring(n);
                    }
                    line = line == "" ? word : line + " " + word;
                }
                lines.Add(line);
            }
            return lines;
        }

        /// Passt die Hoehe an den Text an und gibt die Unterkante zurueck
        public int Fit() { Height = Lines().Count * Pitch; return Bottom; }

        protected override void OnPaint(PaintEventArgs e)
        {
            int y = 0;
            foreach (string line in Lines())
            {
                TextRenderer.DrawText(e.Graphics, line, Font, new Rectangle(0, y, Width, Pitch), ForeColor, Flags | TextFormatFlags.VerticalCenter | (OneLine ? TextFormatFlags.PathEllipsis : 0));
                y += Pitch;
            }
        }
    }

    static bool Hot(Control c) { return c.Enabled && c.ClientRectangle.Contains(c.PointToClient(MousePosition)); }

    static void Face(Graphics g, ButtonBase b, Color fill, Color line, Color ink, bool focus)
    {
        Fill(g, fill, 0, 0, b.Width, b.Height);
        Frame(g, b.ClientRectangle, line, Thin(1));
        if (focus) Frame(g, Rectangle.Inflate(b.ClientRectangle, -P(4), -P(4)), ink, Thin(1));
        TextRenderer.DrawText(g, b.Text, b.Font, b.ClientRectangle, ink, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPadding);
    }

    /// Schaltflaeche: die wichtigste ist gefuellt, die andere nur Schrift
    class Knob : Button
    {
        public bool Main;
        protected override void OnPaint(PaintEventArgs e)
        {
            OnPaintBackground(e);
            if (Main) Face(e.Graphics, this, !Enabled ? Rule : Hot(this) ? Blue : Print, Ink, Light, Focused && ShowFocusCues);
            else Face(e.Graphics, this, Hot(this) ? Hover : Color.Transparent, Color.Transparent, Ink, Focused && ShowFocusCues);
        }
    }

    /// Sprachwahl: Die gewaehlte Sprache ist gefuellt
    class Choice : RadioButton
    {
        protected override void OnPaint(PaintEventArgs e)
        {
            Face(e.Graphics, this, Checked ? Print : Hot(this) ? Hover : Sheet, Print, Checked ? Light : Ink, Focused && ShowFocusCues);
        }
    }

    /// Ankreuzfeld wie auf dem Vordruck, angekreuzt wird mit Tinte
    class Tick : CheckBox
    {
        public const int Indent = 27;
        protected override void OnPaint(PaintEventArgs e)
        {
            OnPaintBackground(e);
            Graphics g = e.Graphics;
            int s = P(16), y = (Height - s) / 2;
            float a = s * .24f, b = s - a;
            Fill(g, White, 0, y, s, s);
            Frame(g, new Rectangle(0, y, s, s), Print, Thin(1.4));
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.PixelOffsetMode = PixelOffsetMode.Half;
            if (Checked) using (var pen = new Pen(Blue, 2 * zoom)) { g.DrawLine(pen, a, y + a, b, y + b); g.DrawLine(pen, b, y + a, a, y + b); }
            var words = new Rectangle(P(Indent), 0, Width - P(Indent), Height);
            TextRenderer.DrawText(g, Text, Font, words, ForeColor, TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPadding);
            if (Focused && ShowFocusCues) Frame(g, new Rectangle(words.X - P(4), 0, TextRenderer.MeasureText(Text, Font).Width + P(4), Height), Blue, Thin(1));
        }
    }

    /// Fortschritt mit Teilstrichen, wie die Balken im Programm
    class Meter : Control
    {
        int percent;
        public int Value { set { percent = value; Invalidate(); } }
        public Meter() { DoubleBuffered = true; SetStyle(ControlStyles.SupportsTransparentBackColor, true); }
        protected override void OnPaint(PaintEventArgs e)
        {
            Fill(e.Graphics, White, 0, 0, Width, Height);
            Fill(e.Graphics, Blue, 0, 0, Width * percent / 100, Height);
            for (int i = 1; i < 10; i++) Fill(e.Graphics, Rule, Width * i / 10, 0, Thin(1), Height);
            Frame(e.Graphics, ClientRectangle, Print, Thin(1));
        }
    }
}
