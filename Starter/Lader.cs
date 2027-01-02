// Das kleine Fenster mit Balken: Spiel laden, alten Spielstand übernehmen, aktualisieren
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

class Lader : Form {
  readonly bool holen; readonly Image bild = Image.FromStream(new MemoryStream(Start.Eingebaut("bild.jpg"))); string text = "Einen Moment", fehler = ""; double anteil, gezeigt; readonly System.Windows.Forms.Timer takt = new System.Windows.Forms.Timer { Interval = 30 };
  public Action Danach; Process spiel; DateTime seit; readonly List<Tuple<string, Action, RectangleF>> knoepfe = new List<Tuple<string, Action, RectangleF>>(); Point griff;
  float S { get { return ClientSize.Width / 960f; } }
  public Lader(bool holen) {
    this.holen = holen; Text = "Kazejima"; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.CenterScreen; BackColor = Color.FromArgb(12, 26, 36); DoubleBuffered = true; Icon = new Icon(new MemoryStream(Start.Eingebaut("icon.ico")));
    float q; using (var g = Graphics.FromHwnd(IntPtr.Zero)) q = g.DpiX / 96f; ClientSize = new Size((int)(960 * q), (int)(540 * q)); takt.Tick += (o, e) => { gezeigt += (anteil - gezeigt) * .18; Warte(); Invalidate(); }; takt.Start(); Shown += (o, e) => Los();
  }
  void Sag(string t, double a) { text = t; anteil = a; }
  void Weiter(Action a) { if (!IsDisposed) BeginInvoke(a); }
  async void Los() {
    fehler = ""; knoepfe.Clear();
    if (holen) { string neu = null; try { neu = await System.Threading.Tasks.Task.Run(() => Start.NeueExe(Sag)); } catch (Exception e) { Fehler("Die neue Version ließ sich nicht laden. " + Grund(e), new[] { K("Nochmal versuchen", Los), K("Weiterspielen", Spiel) }); return; } if (neu != null) { Danach = () => Start.Uebergeben(neu); Close(); return; } if (!Start.IstFertig()) { Spiel(); return; } Fehler("Die neue Version ist noch unterwegs. Versuche es in fünf Minuten noch einmal.", new[] { K("Weiterspielen", Spiel), K("Nochmal versuchen", Los) }); return; }
    Spiel();
  }
  async void Spiel() {
    fehler = ""; knoepfe.Clear();
    if (!Start.IstFertig()) try { await System.Threading.Tasks.Task.Run(() => Start.Holen(Sag)); } catch (Exception e) { Fehler(Grund(e), new[] { K("Nochmal versuchen", Spiel), K("Aktualisieren", Erneuern), Start.AltesDa() ? K("Alte Version spielen", Alt) : K("Schließen", Close) }); return; }
    Alt();
  }
  async void Alt() {
    fehler = ""; knoepfe.Clear(); if (Umzug.Noetig()) { Sag("Dein alter Spielstand wird übernommen", 1); string f = await Umzug.Machen(this); if (f != "") { Fehler("Dein alter Spielstand konnte noch nicht übernommen werden. " + f, new[] { K("Nochmal versuchen", Alt), K("Ohne ihn spielen", Ohne), K("Schließen", Close) }); return; } }
    Oeffnen();
  }
  void Ohne() { Fehler("Dann fängst du bei null an. Dein alter Spielstand bleibt auf dem Computer, wird später aber nicht mehr übernommen.", new[] { K("Zurück", Alt), K("Bei null anfangen", Oeffnen) }); }
  protected override void OnFormClosing(FormClosingEventArgs e) { if (Start.Tauscht && e.CloseReason == CloseReason.UserClosing) e.Cancel = true; base.OnFormClosing(e); } // nicht mitten im Tauschen
  void Oeffnen() { fehler = ""; knoepfe.Clear(); Sag("Los geht’s", 1); try { spiel = Start.Los(); seit = DateTime.UtcNow; } catch (Exception e) { Fehler("Das Spiel konnte nicht starten. " + e.Message, new[] { K("Nochmal versuchen", Oeffnen), K("Schließen", Close) }); } }
  void Warte() { if (spiel == null) return; try { spiel.Refresh(); if (spiel.HasExited) { int c = spiel.ExitCode; spiel = null; if (c == 0) Close(); else Fehler("Das Spiel ging gleich wieder zu. Es braucht Windows 10 oder 11 und eine Grafikkarte mit DirectX 12.", new[] { K("Nochmal versuchen", Oeffnen), K("Schließen", Close) }); return; } if (spiel.MainWindowHandle != IntPtr.Zero && (DateTime.UtcNow - seit).TotalSeconds > 1 || (DateTime.UtcNow - seit).TotalSeconds > 60) Close(); } catch { Close(); } }
  void Erneuern() { Weiter(async () => { fehler = ""; knoepfe.Clear(); try { string n = await System.Threading.Tasks.Task.Run(() => Start.NeueExe(Sag)); if (n == null) { Fehler("Du hast schon die neueste Version. Versuche es gleich noch einmal.", new[] { K("Nochmal versuchen", Spiel), K("Schließen", Close) }); return; } Danach = () => Start.Uebergeben(n); Close(); } catch (Exception e) { Fehler(Grund(e), new[] { K("Nochmal versuchen", Spiel), K("Schließen", Close) }); } }); }
  static string Grund(Exception e) {
    var w = e as WebException; if (w != null) { var r = w.Response as HttpWebResponse; if (r == null) return "Dafür braucht Kazejima kurz Internet. Prüfe deine Verbindung."; if (r.StatusCode == HttpStatusCode.NotFound) return "Diese Kazejima.exe ist zu alt. Klicke auf Aktualisieren."; return "Der Server antwortet gerade nicht. Versuche es in ein paar Minuten noch einmal."; }
    return e is Start.Platz ? e.Message : e is IOException || e is UnauthorizedAccessException ? "Das hat nicht geklappt: " + e.Message : e.Message;
  }
  static Tuple<string, Action> K(string n, Action a) { return Tuple.Create(n, a); }
  void Fehler(string t, Tuple<string, Action>[] k) { fehler = t; anteil = gezeigt = 0; knoepfe.Clear(); foreach (var q in k) knoepfe.Add(Tuple.Create(q.Item1, q.Item2, RectangleF.Empty)); Invalidate(); }

  /* ---------- malen: wie das Spiel, cremefarbene Schilder mit dunklem Rand ---------- */
  static readonly Color Dunkel = Color.FromArgb(26, 21, 18), Creme = Color.FromArgb(251, 244, 228), Gelb = Color.FromArgb(255, 200, 40);
  static GraphicsPath Rund(RectangleF r, float k) { var p = new GraphicsPath(); k *= 2; p.AddArc(r.X, r.Y, k, k, 180, 90); p.AddArc(r.Right - k, r.Y, k, k, 270, 90); p.AddArc(r.Right - k, r.Bottom - k, k, k, 0, 90); p.AddArc(r.X, r.Bottom - k, k, k, 90, 90); p.CloseFigure(); return p; }
  static void Schild(Graphics g, RectangleF r, Color f, float k) { using (var p = Rund(r, k)) using (var b = new SolidBrush(f)) using (var s = new Pen(Dunkel, 3)) { g.FillPath(b, p); g.DrawPath(s, p); } }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; float s = S; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit; g.InterpolationMode = InterpolationMode.HighQualityBilinear; float w = ClientSize.Width, h = ClientSize.Height; float q = Math.Max(w / bild.Width, h / bild.Height); g.DrawImage(bild, (w - bild.Width * q) / 2, (h - bild.Height * q) / 2, bild.Width * q, bild.Height * q); g.ScaleTransform(s, s);
    using (var b = new LinearGradientBrush(new RectangleF(0, 250, 960, 292), Color.FromArgb(0, 8, 18, 28), Color.FromArgb(225, 8, 18, 28), 90f)) g.FillRectangle(b, 0, 251, 960, 290);
    using (var gr = new Font("Segoe UI Black", 62, FontStyle.Italic, GraphicsUnit.Pixel)) using (var p = new GraphicsPath()) { p.AddString("KAZEJIMA", gr.FontFamily, (int)FontStyle.Italic, 78, new PointF(44, 24), StringFormat.GenericTypographic); using (var st = new Pen(Dunkel, 12) { LineJoin = LineJoin.Round }) g.DrawPath(st, p); g.FillPath(Brushes.White, p); }
    using (var f = new Font("Segoe UI Semibold", 23, GraphicsUnit.Pixel)) {
      if (fehler == "") { g.DrawString(text, f, Brushes.White, 46, 408); var r = new RectangleF(48, 452, 864, 30); Schild(g, r, Creme, 15); if (gezeigt > .005) using (var p = Rund(new RectangleF(52, 456, Math.Max(22, (float)(856 * Math.Min(1, gezeigt))), 22), 11)) using (var b = new SolidBrush(Gelb)) g.FillPath(b, p); }
      else { Schild(g, new RectangleF(48, 318, 864, 176), Creme, 16); using (var b = new SolidBrush(Dunkel)) g.DrawString(fehler, f, b, new RectangleF(72, 336, 816, 84)); float x = 72; for (int i = 0; i < knoepfe.Count; i++) { float br = g.MeasureString(knoepfe[i].Item1, f).Width + 44; var r = new RectangleF(x, 430, br, 48); Schild(g, r, i == 0 ? Gelb : Color.White, 12); using (var b = new SolidBrush(Dunkel)) g.DrawString(knoepfe[i].Item1, f, b, x + 22, 437); knoepfe[i] = Tuple.Create(knoepfe[i].Item1, knoepfe[i].Item2, new RectangleF(x * s, 430 * s, br * s, 48 * s)); x += br + 14; } }
      using (var p = new Pen(Color.White, 3)) { g.DrawLine(p, 916, 24, 934, 42); g.DrawLine(p, 934, 24, 916, 42); }
    }
  }
  protected override void OnMouseDown(MouseEventArgs e) { griff = e.Location; foreach (var k in knoepfe.ToArray()) if (k.Item3.Contains(e.Location)) { k.Item2(); return; } if (e.X > 900 * S && e.Y < 60 * S) Close(); }
  protected override void OnMouseMove(MouseEventArgs e) { if (e.Button == MouseButtons.Left) Location = new Point(Left + e.X - griff.X, Top + e.Y - griff.Y); }
  protected override CreateParams CreateParams { get { var p = base.CreateParams; p.ClassStyle |= 0x20000; return p; } } // Schatten
}
