// Kazejima.exe: die eine Datei zum Spielen und Verschicken. Sie holt das Spiel beim ersten Start aus dem Internet,
// übernimmt den alten Spielstand, startet das Spiel und erneuert sich auf Knopfdruck.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
[assembly: AssemblyTitle("Kazejima")] [assembly: AssemblyProduct("Kazejima")]

static class Start {
#if PROBE // nur zum Prüfen auf diesem Computer: eigener Ordner, eigene Quelle, der echte Spielstand bleibt unberührt
  public static readonly string Daten = Path.Combine(Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location), "Probe");
  const string BASIS = "http://127.0.0.1:47899/main/", TEILE = "http://127.0.0.1:47899/daten/", SPERRE = "Local\\KazejimaProbe", PRUEF = " -KzNetz=" + BASIS;
#else
  public static readonly string Daten = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Kazejima");
  const string BASIS = "https://raw.githubusercontent.com/RickNacs/kazejima/main/", TEILE = "https://raw.githubusercontent.com/RickNacs/kazejima/daten/", SPERRE = "Local\\Kazejima", PRUEF = "";
#endif
  static readonly string Unreal = Path.Combine(Daten, "unreal"), Spiel = Path.Combine(Unreal, "spiel"), Update = Path.Combine(Daten, "update"), Eigene = Assembly.GetExecutingAssembly().Location;
  public static readonly string Saved = Path.Combine(Unreal, "Saved"); public static readonly string Hilfe = Path.Combine(Unreal, "umzug"); const string PROGRAMM = "Kazejima\\Binaries\\Win64\\Kazejima-Win64-Shipping.exe";

  [STAThread] static int Main(string[] arg) {
    AppDomain.CurrentDomain.AssemblyResolve += (o, e) => { var n = new AssemblyName(e.Name).Name + ".dll"; if (!n.StartsWith("Microsoft.Web.WebView2")) return null; var b = Eingebaut(n); return b == null ? null : Assembly.Load(b); };
    Application.EnableVisualStyles();
    if (arg.Length == 3 && arg[0] == "--ersetzen") return Ersetzen(arg[1], arg[2], "");
    if (arg.Length == 2 && arg[0] == "--nach") { int nr; if (int.TryParse(arg[1], out nr)) try { Process.GetProcessById(nr).WaitForExit(10000); } catch { } arg = new string[0]; } // das Spiel wurde direkt geöffnet und ruft den Starter
    bool neu = Array.IndexOf(arg, "--neu") >= 0, holen = Array.IndexOf(arg, "--aktualisieren") >= 0, allein;
    if (arg.Length == 0) { int u = Uebernehmen(); if (u >= 0) return u; } else if (arg.Length == 3 && arg[1] == "--weg") Wegraeumen(arg[2]);
    try {
      ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12; ServicePointManager.DefaultConnectionLimit = 8;
      using (var sperre = new Mutex(true, SPERRE, out allein)) {
        if (!allein && !(neu && sperre.WaitOne(15000))) { Hervorholen(); return 0; }
        Process l = Laufend(); if (l != null) { if (!neu && !holen) { Nach_vorn(l); return 0; } try { l.WaitForExit(20000); } catch { } }
        Directory.CreateDirectory(Unreal); Retten(); if (neu) Aufraeumen(); try { if (Directory.Exists(Hilfe)) Directory.Delete(Hilfe, true); } catch { }
        string alt = Umzug.Noetig() ? "ja" : ""; if (!holen && alt == "" && Fertig()) Los(); else using (var f = new Lader(holen)) { Application.Run(f); if (f.Danach != null) f.Danach(); }
        sperre.ReleaseMutex();
      }
      return 0;
    } catch (Exception e) { Meldung("Das Spiel konnte nicht starten.\n\n" + e.Message); return 1; }
  }
  public static void Meldung(string s) { MessageBox.Show(s, "Kazejima", MessageBoxButtons.OK, MessageBoxIcon.Information); }

  /* ---------- Versionen ---------- */
  static int Nummer(string json) { var m = Regex.Match(json, "\"version\"\\s*:\\s*(\\d+)"); return m.Success ? int.Parse(m.Groups[1].Value) : 0; }
  public static byte[] Eingebaut(string name) { using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) { if (s == null) return null; var m = new MemoryStream(); s.CopyTo(m); return m.ToArray(); } }
  static int Ich() { return Nummer(Encoding.UTF8.GetString(Eingebaut("version.json"))); }
  static string Summe(byte[] b) { using (var h = System.Security.Cryptography.SHA256.Create()) return Hex(h.ComputeHash(b)); }
  static string SummeVon(string p) { using (var h = System.Security.Cryptography.SHA256.Create()) using (var s = new FileStream(p, FileMode.Open, FileAccess.Read, FileShare.Read, 1 << 20)) return Hex(h.ComputeHash(s)); }
  static string Hex(byte[] b) { return BitConverter.ToString(b).Replace("-", "").ToLowerInvariant(); }

  /* ---------- die Spieldateien ---------- */
  class Datei { public string Pfad, Summe; public long Gross; public List<Datei> Teile = new List<Datei>(); }
  static string Liste() { return Encoding.UTF8.GetString(Eingebaut("paket.txt")); }
  static List<Datei> Lesen(string t) {
    var r = new List<Datei>(); foreach (var z in t.Split('\n')) {
      var m = Regex.Match(z.Trim(), "^([dt]) (\\d+) ([0-9a-f]{64}) (.+)$"); if (!m.Success) continue; var d = new Datei { Gross = long.Parse(m.Groups[2].Value), Summe = m.Groups[3].Value, Pfad = m.Groups[4].Value.Replace('/', '\\') };
      if (d.Pfad.Contains("..") || d.Pfad.Contains(":") || d.Pfad.StartsWith("\\")) throw new Exception("Die Dateiliste ist beschädigt."); if (m.Groups[1].Value == "d") r.Add(d); else r[r.Count - 1].Teile.Add(d);
    } return r;
  }
  // liegt genau das Spiel auf der Platte, das zu dieser EXE gehört?
  static bool Fertig() {
    if (Neueres()) return true; // eine alte Kazejima.exe setzt ein neueres Spiel nicht zurück
    try { string p = Path.Combine(Spiel, "paket.txt"); if (!File.Exists(p) || File.ReadAllText(p, Encoding.UTF8) != Liste()) return false; return Lesen(Liste()).All(d => { var f = new FileInfo(Path.Combine(Spiel, d.Pfad)); return f.Exists && f.Length == d.Gross; }); } catch { return false; }
  }
  static bool Neueres() { try { var m = Regex.Match(File.ReadAllText(Path.Combine(Spiel, "paket.txt"), Encoding.UTF8), "^version (\\d+)"); return m.Success && int.Parse(m.Groups[1].Value) > Ich() && AltesDa(); } catch { return false; } }
  // ein vollständiges älteres Spiel: spielbar, wenn das neue gerade nicht geladen werden kann
  public static bool AltesDa() { try { string p = Path.Combine(Spiel, "paket.txt"); if (!File.Exists(p)) return false; var l = Lesen(File.ReadAllText(p, Encoding.UTF8)); return l.Count > 0 && l.All(d => { var f = new FileInfo(Path.Combine(Spiel, d.Pfad)); return f.Exists && f.Length == d.Gross; }); } catch { return false; } }
  // wurde genau beim Tauschen abgebrochen, kommt das vorige Spiel zurück an seinen Platz
  static void Retten() { try { if (!Directory.Exists(Spiel) && Directory.Exists(Spiel + ".alt")) Directory.Move(Spiel + ".alt", Spiel); } catch { } }
  public static volatile bool Tauscht; static void Legen(string von, string nach) { for (int i = 0; ; i++) try { Directory.Move(von, nach); return; } catch { if (i >= 20) throw; Thread.Sleep(250); } } // ein Virenscanner hält frische Dateien kurz fest
  static byte[] Netz(string url, int ms, long max, Action<long> dazu) {
    var r = (HttpWebRequest)WebRequest.Create(url); r.Timeout = r.ReadWriteTimeout = ms; r.UserAgent = "Kazejima"; r.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
    using (var a = r.GetResponse()) using (var e = a.GetResponseStream()) { var m = new MemoryStream(); var b = new byte[1 << 16]; int n; while ((n = e.Read(b, 0, b.Length)) > 0) { m.Write(b, 0, n); if (dazu != null) dazu(n); if (m.Length > max) throw new IOException("zu groß"); } return m.ToArray(); }
  }
  // Jedes Stück muss zu seiner Prüfsumme passen. Erst wenn alles da ist, wird getauscht: eine halbe Version gibt es nicht
  public static void Holen(Action<string, double> sag) {
    Retten(); var liste = Lesen(Liste()); string neu = Spiel + ".neu", alt = Spiel + ".alt", ablage = Path.Combine(Unreal, "teile"); if (Directory.Exists(neu)) Directory.Delete(neu, true); Directory.CreateDirectory(neu); Directory.CreateDirectory(ablage);
    sag("Spiel wird vorbereitet", 0); var da = new HashSet<Datei>(); // was sich nicht geändert hat, muss nicht noch einmal geladen werden
    foreach (var d in liste) { string v = Path.Combine(Spiel, d.Pfad); if (File.Exists(v) && new FileInfo(v).Length == d.Gross && SummeVon(v) == d.Summe) { string z = Path.Combine(neu, d.Pfad); Directory.CreateDirectory(Path.GetDirectoryName(z)); File.Copy(v, z); da.Add(d); } }
    var los = liste.Where(d => !da.Contains(d)).SelectMany(d => d.Teile).GroupBy(t => t.Pfad).Select(g => g.First()).ToList(); long alles = los.Sum(t => t.Gross), ist = 0; object schloss = new object(); Exception fehler = null; var uhr = Stopwatch.StartNew(); long frei = new DriveInfo(Path.GetPathRoot(Unreal)).AvailableFreeSpace, noetig = los.Where(t => { var q = new FileInfo(Path.Combine(ablage, t.Pfad)); return !q.Exists || q.Length != t.Gross; }).Sum(t => t.Gross) + liste.Where(d => !da.Contains(d)).Sum(d => d.Gross) + (200L << 20); if (frei < noetig) throw new Platz((noetig - frei) / (1 << 20) + 1);
    Action zeig = () => sag("Spiel wird geladen: " + (ist >> 20) + " von " + Math.Max(1, alles >> 20) + " MB", alles == 0 ? .9 : .9 * ist / alles); var schlange = new Queue<Datei>(los); var faeden = new List<Thread>();
    for (int k = 0; k < 3; k++) { var t = new Thread(() => {
      while (true) { Datei q; lock (schloss) { if (fehler != null || schlange.Count == 0) return; q = schlange.Dequeue(); } string p = Path.Combine(ablage, q.Pfad);
        try { if (File.Exists(p) && new FileInfo(p).Length == q.Gross && SummeVon(p) == q.Summe) { lock (schloss) { ist += q.Gross; zeig(); } continue; }
          for (int v = 0; ; v++) { long hier = 0; try { var b = Netz(TEILE + q.Pfad, 30000, q.Gross + 1024, n => { lock (schloss) { hier += n; ist += n; zeig(); } }); if (Summe(b) != q.Summe) throw new IOException("Ein Stück kam beschädigt an."); File.WriteAllBytes(p + ".tmp", b); if (File.Exists(p)) File.Delete(p); File.Move(p + ".tmp", p); break; } catch (Exception e) { lock (schloss) ist -= hier; var w = e as WebException; if (v >= 3 || w != null && w.Response is HttpWebResponse && ((HttpWebResponse)w.Response).StatusCode == HttpStatusCode.NotFound) throw; Thread.Sleep(800 * (v + 1)); } }
        } catch (Exception e) { lock (schloss) if (fehler == null) fehler = e; return; } } }); t.IsBackground = true; t.Start(); faeden.Add(t); }
    foreach (var t in faeden) t.Join(); if (fehler != null) throw fehler;
    long aus = 0, ganz = Math.Max(1, liste.Where(d => !da.Contains(d)).Sum(d => d.Gross)); foreach (var d in liste.Where(d => !da.Contains(d))) {
      string z = Path.Combine(neu, d.Pfad); Directory.CreateDirectory(Path.GetDirectoryName(z)); using (var s = new FileStream(z, FileMode.Create, FileAccess.Write, FileShare.None, 1 << 20)) foreach (var t in d.Teile) using (var e = new GZipStream(File.OpenRead(Path.Combine(ablage, t.Pfad)), CompressionMode.Decompress)) { var b = new byte[1 << 20]; int n; while ((n = e.Read(b, 0, b.Length)) > 0) { s.Write(b, 0, n); aus += n; sag("Spiel wird ausgepackt", .9 + .09 * aus / ganz); } }
      if (SummeVon(z) != d.Summe) throw new IOException("Eine Datei kam beschädigt an."); }
    File.WriteAllText(Path.Combine(neu, "paket.txt"), Liste(), new UTF8Encoding(false)); if (Directory.Exists(alt)) Directory.Delete(alt, true); Tauscht = true; try { if (Directory.Exists(Spiel)) Legen(Spiel, alt); try { Legen(neu, Spiel); } catch { if (Directory.Exists(alt)) Legen(alt, Spiel); throw; } } finally { Tauscht = false; }
    try { if (Directory.Exists(alt)) Directory.Delete(alt, true); Directory.Delete(ablage, true); } catch { } sag("Los geht’s", 1);
  }
  public class Platz : Exception { public Platz(long mb) : base("Auf der Festplatte fehlen noch " + mb + " MB freier Platz.") { } }
  public static bool IstFertig() { return Fertig(); }

  /* ---------- Spiel starten ---------- */
  // sagt dem Spiel, wo der Starter liegt, falls es einmal direkt geöffnet wird
  static void Merken() { if (Eigene.StartsWith(Update, StringComparison.OrdinalIgnoreCase)) return; try { File.WriteAllText(Path.Combine(Unreal, "starter.txt"), Eigene, new UTF8Encoding(false)); } catch { } }
  public static Process Los() { Merken(); string p = Path.Combine(Spiel, PROGRAMM); return Process.Start(new ProcessStartInfo(p, "-userdir=\"" + Unreal.Replace('\\', '/') + "/\" -nosplash -KzStarter=\"" + Eigene + "\"" + PRUEF) { UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(p) }); }
  static Process Laufend() { foreach (var p in Process.GetProcessesByName(Path.GetFileNameWithoutExtension(PROGRAMM))) try { if (p.MainModule.FileName.StartsWith(Spiel, StringComparison.OrdinalIgnoreCase)) return p; } catch { } return null; }
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  static void Nach_vorn(Process p) { if (p.MainWindowHandle == IntPtr.Zero) return; if (IsIconic(p.MainWindowHandle)) ShowWindow(p.MainWindowHandle, 9); SetForegroundWindow(p.MainWindowHandle); }
  static void Hervorholen() { int ich = Process.GetCurrentProcess().Id; foreach (var p in Process.GetProcessesByName(Process.GetCurrentProcess().ProcessName)) if (p.Id != ich && p.MainWindowHandle != IntPtr.Zero) { Nach_vorn(p); return; } }

  /* ---------- die EXE selbst erneuern, nur auf Knopfdruck ---------- */
  // Antwort: null = es gibt nichts Neues, sonst der Weg zur neuen EXE
  public static string NeueExe(Action<string, double> sag) {
    sag("Neue Version wird gesucht", 0); string v = Encoding.UTF8.GetString(Netz(BASIS + "exe.json?t=" + DateTime.UtcNow.Ticks, 10000, 1 << 20, null)); int n = Nummer(v); var m = Regex.Match(v, "\"sha256\"\\s*:\\s*\"([0-9a-f]{64})\""); if (!m.Success) throw new IOException("Die Antwort war unvollständig."); if (n <= Ich()) return null;
    long da = 0; var b = Netz(BASIS + "Kazejima.exe?v=" + n, 60000, 64 << 20, k => { da += k; sag("Neue Version wird geholt", Math.Min(.95, da / 5e6)); }); if (Summe(b) != m.Groups[1].Value) throw new IOException("Die neue Datei kam nicht vollständig an.");
    try { foreach (var o in Directory.GetDirectories(Update)) try { Directory.Delete(o, true); } catch { } } catch { } /* läuft diese EXE selbst von dort, bleibt ihr Ordner */ string ort = Path.Combine(Update, n + "-" + DateTime.UtcNow.Ticks); Directory.CreateDirectory(ort); string p = Path.Combine(ort, "Kazejima.exe"); File.WriteAllBytes(p, b); return p;
  }
  public static void Uebergeben(string exe) { Oeffnen(exe, "--ersetzen \"" + Eigene + "\" " + Process.GetCurrentProcess().Id); }
  static void Oeffnen(string exe, string a) { Process.Start(new ProcessStartInfo(exe, a) { UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(exe) }); }
  static void Aufraeumen() { if (Eigene.StartsWith(Update, StringComparison.OrdinalIgnoreCase)) return; for (int i = 0; i < 20 && Directory.Exists(Update); i++) try { Directory.Delete(Update, true); } catch { Thread.Sleep(150); } }
  // Diese EXE wurde frisch geöffnet, während noch eine ältere läuft: die ältere schließen, sich an ihren Platz legen und von dort starten
  static int Uebernehmen() {
    int ich = Ich(); foreach (var p in Process.GetProcesses()) {
      string pfad; try { if (!p.ProcessName.StartsWith("Kazejima", StringComparison.OrdinalIgnoreCase) || p.Id == Process.GetCurrentProcess().Id || p.MainWindowHandle == IntPtr.Zero) continue; pfad = p.MainModule.FileName; } catch { continue; }
#if PROBE
      if (!pfad.StartsWith("D:\\KazejimaUnreal\\", StringComparison.OrdinalIgnoreCase)) continue;
#endif
      if (string.Equals(pfad, Eigene, StringComparison.OrdinalIgnoreCase)) continue; int v = VersionVon(pfad); if (v <= 0 || v >= ich) continue;
      p.CloseMainWindow(); if (!p.WaitForExit(15000)) { Meldung("Das alte Spiel ist noch offen.\n\nSchließe es und öffne diese Datei dann noch einmal."); return 1; }
      Thread.Sleep(2000); return Ersetzen(pfad, "", " --weg \"" + Eigene + "\"");
    } return -1;
  }
  static int VersionVon(string exe) { try { if (new FileInfo(exe).Length > 64 << 20) return 0; using (var s = Assembly.ReflectionOnlyLoad(File.ReadAllBytes(exe)).GetManifestResourceStream("version.json")) using (var r = new StreamReader(s, Encoding.UTF8)) return Nummer(r.ReadToEnd()); } catch { return 0; } }
  static void Wegraeumen(string p) { if (string.Equals(p, Eigene, StringComparison.OrdinalIgnoreCase) || VersionVon(p) != Ich()) return; for (int i = 0; i < 20; i++) try { Frei(p); File.Delete(p); return; } catch { Thread.Sleep(150); } }
  static void Frei(string p) { if (File.Exists(p)) File.SetAttributes(p, FileAttributes.Normal); }
  // läuft in der neuen EXE: warten, bis die alte zu ist, sich an ihren Platz legen und von dort starten
  static int Ersetzen(string ziel, string alt, string dazu) {
    int id; if (int.TryParse(alt, out id)) try { Process.GetProcessById(id).WaitForExit(20000); } catch { }
    string neu = ziel + ".neu"; Exception f = null; for (int i = 0; i < 24; i++) try { Frei(neu); Frei(ziel); File.Copy(Eigene, neu, true); if (File.Exists(ziel)) File.Replace(neu, ziel, null); else File.Move(neu, ziel); f = null; break; } catch (Exception e) { f = e; Thread.Sleep(250); }
    if (f != null) { try { Frei(neu); File.Delete(neu); } catch { } Meldung("Die neue Datei konnte nicht an den Platz der alten gelegt werden. Du spielst trotzdem schon die neue Version.\n\n" + f.Message); ziel = Eigene; dazu = ""; }
    try { Oeffnen(ziel, "--neu" + dazu); return 0; } catch (Exception e) { Meldung("Die neue Version liegt bereit, konnte aber nicht starten. Öffne Kazejima bitte selbst.\n\n" + e.Message); return 1; }
  }
}
