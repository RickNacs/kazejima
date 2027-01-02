// Einmalig: Spielstand, Geister und Aufgeschriebenes aus dem bisherigen Spiel holen. Der alte Stand wird nur kopiert und bleibt, wie er ist
using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

static class Umzug {
  const string SEITE = "http://127.0.0.1:47831/"; static readonly string Alt = Path.Combine(Start.Daten, "app\\EBWebView\\Default\\Local Storage\\leveldb"), Sehr = Path.Combine(Start.Daten, "fenster\\Default\\Local Storage\\leveldb"), Stand = Path.Combine(Start.Saved, "Spielstand.json");
  static readonly string Chronon = Path.Combine(Path.GetDirectoryName(Start.Daten), "ChrononInsel"); // so hieß das Spiel ganz am Anfang
  static string Quelle() { foreach (var q in new[] { Alt, Sehr, Path.Combine(Chronon, "app\\EBWebView\\Default\\Local Storage\\leveldb"), Path.Combine(Chronon, "fenster\\Default\\Local Storage\\leveldb") }) if (Directory.Exists(q)) return q; return null; }
  public static bool Noetig() { return !File.Exists(Stand) && !File.Exists(Stand + ".alt") && Quelle() != null; }
  // Antwort: leer = geklappt, sonst was los war
  public static async Task<string> Machen(Form f) {
    string tmp = Path.Combine(Path.GetTempPath(), "kazejima-" + Guid.NewGuid().ToString("N")), r = await Versuch(f, tmp); await Weg(tmp); return r;
  }
  static async Task<string> Versuch(Form f, string tmp) {
    try {
      string nach = Path.Combine(tmp, "EBWebView\\Default\\Local Storage\\leveldb"); Directory.CreateDirectory(nach);
      foreach (var d in Directory.GetFiles(Quelle())) { var n = Path.GetFileName(d); if (n == "LOCK" || n.StartsWith("LOG")) continue; using (var a = new FileStream(d, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)) using (var z = File.Create(Path.Combine(nach, n))) a.CopyTo(z); }
      string j = await Lesen(f, tmp); if (j == null) return "Schließe das alte Spiel und versuche es noch einmal."; return Schreiben(j) ? "" : "Darin ließ sich nichts lesen. Schließe das alte Spiel und versuche es noch einmal.";
    } catch (WebView2RuntimeNotFoundException) { return "Dafür fehlt ein Baustein von Windows, die WebView2 Runtime von Microsoft."; } catch (Exception e) { return e.Message; }
  }
  static async Task Weg(string tmp) { for (int i = 0; i < 20 && Directory.Exists(tmp); i++) { try { Directory.Delete(tmp, true); return; } catch { } await Task.Delay(250); } }
  [MethodImpl(MethodImplOptions.NoInlining)] static async Task<string> Lesen(Form f, string tmp) {
    Directory.CreateDirectory(Start.Hilfe); string lader = Path.Combine(Start.Hilfe, "WebView2Loader.dll"); if (!File.Exists(lader)) File.WriteAllBytes(lader, Start.Eingebaut("WebView2Loader.dll")); CoreWebView2Environment.SetLoaderDllFolderPath(Start.Hilfe); // wird beim nächsten Start weggeräumt
    using (var w = new WebView2 { Size = new System.Drawing.Size(4, 4), Location = new System.Drawing.Point(-20, -20) }) {
      f.Controls.Add(w); var um = await CoreWebView2Environment.CreateAsync(null, tmp); await w.EnsureCoreWebView2Async(um); var c = w.CoreWebView2; c.AddWebResourceRequestedFilter(SEITE + "*", CoreWebView2WebResourceContext.All);
      c.WebResourceRequested += (o, e) => { e.Response = um.CreateWebResourceResponse(new MemoryStream(Encoding.ASCII.GetBytes("<!doctype html><title>x</title>")), 200, "OK", "Content-Type: text/html"); };
      var da = new TaskCompletionSource<bool>(); c.NavigationCompleted += (o, e) => da.TrySetResult(e.IsSuccess); c.Navigate(SEITE); if (await Task.WhenAny(da.Task, Task.Delay(15000)) != da.Task || !da.Task.Result) return null;
      string r = await c.ExecuteScriptAsync("JSON.stringify(Object.assign({},localStorage))"); int id = (int)c.BrowserProcessId; f.Controls.Remove(w); w.Dispose(); try { var p = System.Diagnostics.Process.GetProcessById(id); await Task.Run(() => p.WaitForExit(5000)); } catch { }
      return Json().Deserialize<string>(r);
    }
  }
  static JavaScriptSerializer Json() { return new JavaScriptSerializer { MaxJsonLength = int.MaxValue, RecursionLimit = 200 }; }
  static Dictionary<string, object> Lies(Dictionary<string, object> a, string k) { object o; if (!a.TryGetValue(k, out o) || !(o is string)) return null; try { return Json().DeserializeObject((string)o) as Dictionary<string, object>; } catch { return null; } }
  static double Zahl(Dictionary<string, object> o, string k, double sonst) { object v; if (!o.TryGetValue(k, out v) || v == null || v is string || v is bool) return sonst; try { double d = Convert.ToDouble(v); return double.IsNaN(d) || double.IsInfinity(d) ? sonst : d; } catch { return sonst; } }
  static void Datei(string p, string t) { Directory.CreateDirectory(Path.GetDirectoryName(p)); File.WriteAllText(p + ".tmp", t, new UTF8Encoding(false)); if (File.Exists(p)) File.Delete(p); File.Move(p + ".tmp", p); }
  public static bool Schreiben(string json) { // false = kein lesbarer Stand: dann wird nichts geschrieben
    var a = Json().DeserializeObject(json) as Dictionary<string, object>; var s = a == null ? null : Lies(a, "vollgas-insel-v1"); if (s == null || s.Count == 0) return false; double st = Zahl(s, "stand", 0);
    if (s.Count > 0) { // ganz alte Stände wie im bisherigen Spiel anpassen
      if (st < 2) { s["car"] = "skyline"; s["plate"] = ""; } if (st < 3 && (s.ContainsKey("plate") ? s["plate"] as string : "") == "RickNacs") s["plate"] = ""; if (st < 4) { string z = s.ContainsKey("zeit") ? s["zeit"] as string : ""; s["uhr"] = z == "abend" ? 17 : z == "nacht" ? 21 : 10; s["zeit"] = "wechsel"; }
      foreach (var k in new[] { "lautT", "lautM" }) { double v = Zahl(s, k, 70); if (v < 5 || v > 100) v = 70; object an; if (s.TryGetValue(k == "lautT" ? "sound" : "music", out an) && an is bool && !(bool)an) v = 0; s[k] = v; }
    }
    foreach (var m in new[] { "", "-miami" }) { var o = Lies(a, "kazejima-fahrt" + m); object ich; if (o != null && (o.ContainsKey("art") ? o["art"] as string : "") == "frei" && o.TryGetValue("ich", out ich) && ich is Dictionary<string, object>) { var q = (Dictionary<string, object>)ich; double x = Zahl(q, "x", 1e9), z = Zahl(q, "z", 1e9), y = Zahl(q, "yaw", 0); if (x < 1e8 && z < 1e8) s[m == "" ? "ort" : "ortM"] = new object[] { x, z, y, 9999 }; } } // 9999 = Höhe nimmt das Spiel vom Boden
    object ka; if (a.TryGetValue("kazejima-karte", out ka) && ka is string) s["karte"] = (string)ka == "miami" ? "miami" : "insel"; s["umzug"] = 1;
    foreach (var k in a) { var m = Regex.Match(k.Key, "^kazejima-geist-([a-z]+)-(\\d)$"); if (m.Success && m.Groups[1].Value != "lauf" && Lies(a, k.Key) != null) Datei(Path.Combine(Start.Saved, "Geister", m.Groups[1].Value + "-" + m.Groups[2].Value + ".json"), (string)k.Value); }
    object be; if (a.TryGetValue("kazejima-berichte", out be) && be is string) try { var l = new List<object>(); foreach (var q in (object[])Json().DeserializeObject((string)be)) { var b = q as Dictionary<string, object>; if (b == null) continue; var d = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc).AddMilliseconds(Zahl(b, "t", 0)).ToLocalTime(); l.Add(new Dictionary<string, object> { { "art", Math.Max(0, Array.IndexOf(new[] { "fehler", "kritik", "idee", "lob" }, b.ContainsKey("art") ? b["art"] as string : "")) }, { "text", b.ContainsKey("text") ? b["text"] : "" }, { "lage", b.ContainsKey("lage") ? b["lage"] : "" }, { "tag", d.ToString("d.M.yyyy") } }); } if (l.Count > 0) Datei(Path.Combine(Start.Saved, "Geschrieben.json"), Json().Serialize(l)); } catch { }
    Datei(Stand, Json().Serialize(s)); return true; // zuletzt: erst damit gilt der Umzug als fertig
  }
}
