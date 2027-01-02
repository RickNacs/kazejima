def er(d,*L):
    import sys; p='D:/KazejimaUnreal/'+d; t=open(p,encoding='utf-8-sig',newline='').read(); bom=open(p,'rb').read(3)==b'\xef\xbb\xbf'; c='\r\n' in t; t=t.replace('\r\n','\n')
    for i,(a,b) in enumerate(L):
        if t.count(a)!=1: sys.exit(f'{d} Stelle {i}: {t.count(a)} mal: {a[:80]}')
        t=t.replace(a,b)
    open(p,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(t.replace('\n','\r\n') if c else t); print(d,'ok')
er('Source/Kazejima/KzWerkstatt.cpp',('Feld == 3 ? W->Stand.SchildText(W->Spec()) : FString(); }','Feld == 3 && !bLeer ? W->Stand.SchildText(W->Spec()) : FString(); }'),
 ('const FString T = Al == N && N == 3 && bLeer ? FString() : FeldText(); Feld = Al;','const bool bMerk = bLeer; if (Al != N) bLeer = false; const FString T = FeldText(); Feld = Al; bLeer = bMerk;'))
er('Starter/Start.cs',
 ('Directory.CreateDirectory(Unreal); if (neu)','Directory.CreateDirectory(Unreal); Retten(); if (neu)'),
 ('  static byte[] Netz(','''  // ein vollständiges älteres Spiel: spielbar, wenn das neue gerade nicht geladen werden kann
  public static bool AltesDa() { try { string p = Path.Combine(Spiel, "paket.txt"); if (!File.Exists(p)) return false; var l = Lesen(File.ReadAllText(p, Encoding.UTF8)); return l.Count > 0 && l.All(d => { var f = new FileInfo(Path.Combine(Spiel, d.Pfad)); return f.Exists && f.Length == d.Gross; }); } catch { return false; } }
  // wurde genau beim Tauschen abgebrochen, kommt das vorige Spiel zurück an seinen Platz
  static void Retten() { try { if (!Directory.Exists(Spiel) && Directory.Exists(Spiel + ".alt")) Directory.Move(Spiel + ".alt", Spiel); } catch { } }
  public static volatile bool Tauscht; static void Legen(string von, string nach) { for (int i = 0; ; i++) try { Directory.Move(von, nach); return; } catch { if (i >= 20) throw; Thread.Sleep(250); } } // ein Virenscanner hält frische Dateien kurz fest
  static byte[] Netz('''),
 ('var liste = Lesen(Liste()); string neu =','Retten(); var liste = Lesen(Liste()); string neu ='),
 ('noetig = alles + liste.Sum(d => d.Gross) + (200L << 20);','noetig = los.Where(t => { var q = new FileInfo(Path.Combine(ablage, t.Pfad)); return !q.Exists || q.Length != t.Gross; }).Sum(t => t.Gross) + liste.Where(d => !da.Contains(d)).Sum(d => d.Gross) + (200L << 20);'),
 ('if (Directory.Exists(alt)) Directory.Delete(alt, true); if (Directory.Exists(Spiel)) Directory.Move(Spiel, alt); try { Directory.Move(neu, Spiel); } catch { if (Directory.Exists(alt)) Directory.Move(alt, Spiel); throw; }','if (Directory.Exists(alt)) Directory.Delete(alt, true); Tauscht = true; try { if (Directory.Exists(Spiel)) Legen(Spiel, alt); try { Legen(neu, Spiel); } catch { if (Directory.Exists(alt)) Legen(alt, Spiel); throw; } } finally { Tauscht = false; }'),
 ('-KzStarter=\\"" + Eigene + "\\"")','-KzStarter=\\"" + Eigene + "\\"" + PRUEF)'),
 ('SPERRE = "Local\\\\KazejimaProbe";','SPERRE = "Local\\\\KazejimaProbe", PRUEF = " -KzNetz=" + BASIS;'),('SPERRE = "Local\\\\Kazejima";','SPERRE = "Local\\\\Kazejima", PRUEF = "";'),
 ('if (Directory.Exists(Update)) Directory.Delete(Update, true); Directory.CreateDirectory(Update); string p = Path.Combine(Update, "Kazejima.exe");','try { foreach (var o in Directory.GetDirectories(Update)) try { Directory.Delete(o, true); } catch { } } catch { } /* läuft diese EXE selbst von dort, bleibt ihr Ordner */ string ort = Path.Combine(Update, n + "-" + DateTime.UtcNow.Ticks); Directory.CreateDirectory(ort); string p = Path.Combine(ort, "Kazejima.exe");'))
er('Starter/Umzug.cs',
 ('static string Quelle() { return Directory.Exists(Alt) ? Alt : Directory.Exists(Sehr) ? Sehr : null; }','static readonly string Chronon = Path.Combine(Path.GetDirectoryName(Start.Daten), "ChrononInsel"); // so hieß das Spiel ganz am Anfang\n  static string Quelle() { foreach (var q in new[] { Alt, Sehr, Path.Combine(Chronon, "app\\\\EBWebView\\\\Default\\\\Local Storage\\\\leveldb"), Path.Combine(Chronon, "fenster\\\\Default\\\\Local Storage\\\\leveldb") }) if (Directory.Exists(q)) return q; return null; }'),
 ('Schreiben(j); return "";','return Schreiben(j) ? "" : "Darin ließ sich nichts lesen. Schließe das alte Spiel und versuche es noch einmal.";'),
 ('public static void Schreiben(string json) {','public static bool Schreiben(string json) { // false = kein lesbarer Stand: dann wird nichts geschrieben'),
 ('var s = Lies(a, "vollgas-insel-v1") ?? new Dictionary<string, object>();','var s = a == null ? null : Lies(a, "vollgas-insel-v1"); if (s == null || s.Count == 0) return false;'),
 ('Datei(Stand, Json().Serialize(s)); // zuletzt: erst damit gilt der Umzug als fertig','Datei(Stand, Json().Serialize(s)); return true; // zuletzt: erst damit gilt der Umzug als fertig'))
er('Starter/Lader.cs',
 ('Danach = () => Start.Uebergeben(neu); Close(); return; } }\n    Spiel();','Danach = () => Start.Uebergeben(neu); Close(); return; } Fehler("Die neue Version ist noch unterwegs. Versuche es in fünf Minuten noch einmal.", new[] { K("Weiterspielen", Spiel), K("Nochmal versuchen", Los) }); return; }\n    Spiel();'),
 ('K("Nochmal versuchen", Spiel), K("Aktualisieren", Erneuern), K("Schließen", Close) }); return; }','K("Nochmal versuchen", Spiel), K("Aktualisieren", Erneuern), Start.AltesDa() ? K("Alte Version spielen", Oeffnen) : K("Schließen", Close) }); return; }'),
 ('K("Ohne ihn spielen", Oeffnen)','K("Ohne ihn spielen", Ohne)'),
 ('  void Oeffnen() {','  void Ohne() { Fehler("Dann fängst du bei null an. Dein alter Spielstand bleibt auf dem Computer, wird später aber nicht mehr übernommen.", new[] { K("Zurück", Alt), K("Bei null anfangen", Oeffnen) }); }\n  protected override void OnFormClosing(FormClosingEventArgs e) { if (Start.Tauscht && e.CloseReason == CloseReason.UserClosing) e.Cancel = true; base.OnFormClosing(e); } // nicht mitten im Tauschen\n  void Oeffnen() {'))
er('Starter/hochladen.ps1',
 ('$d = "$Fertig\\daten"; if','''# passen EXE, Liste, Version und Prüfsumme zusammen?
$e = Get-Content "$Fertig\\exe.json" -Raw | ConvertFrom-Json; if ($e.version -ne $v.version -or (Get-FileHash "$Fertig\\Kazejima.exe").Hash -ne $e.sha256) { throw 'exe.json passt nicht zur Kazejima.exe' }
$as = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes("$Fertig\\Kazejima.exe")); foreach ($n in 'paket.txt', 'version.json') { $r = [IO.StreamReader]::new($as.GetManifestResourceStream($n), [Text.Encoding]::UTF8).ReadToEnd(); if ($r -ne [IO.File]::ReadAllText("$Fertig\\$n")) { throw "$n in der Kazejima.exe ist veraltet" } }
Run -C $Git fetch -q origin main; Run -C $Git merge-base --is-ancestor origin/main HEAD
$d = "$Fertig\\daten"; if'''),
 ("Run -C $Git add -A; Run -C $Git commit -q -m \"Version $($v.neu)\" -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'; Run","Run -C $Git add -A; git -C $Git diff --cached --quiet; if ($LASTEXITCODE) { Run -C $Git commit -q -m \"Version $($v.neu)\" -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>' }; Run"),
 ('origin main; "Hochgeladen','origin main; Copy-Item "$Fertig\\paket.txt" "$Fertig\\paket_hochgeladen.txt"; "Hochgeladen'))
er('Werkzeug/teilen.py',('for n in os.listdir(d):\n',"vor = os.path.join(z, 'paket_hochgeladen.txt'); behalten = {x.split()[3] for x in open(vor, encoding='utf-8') if x.startswith('t ')} if os.path.exists(vor) else set() # vorige Fassung bleibt noch ein Mal ladbar\nfor n in os.listdir(d):\n"),("if n not in da and n.endswith('.kz')","if n not in da and n not in behalten and n.endswith('.kz')"))
er('Starter/alles.sh',('cd D:/KazejimaUnreal/Starter; export','set -e; cd D:/KazejimaUnreal/Starter; rm -f Bau/fertig/Kazejima.exe Bau/probe/Kazejima.exe; cmp ../Content/Daten/neues.json ../FertigShip/Windows/Kazejima/Content/Daten/neues.json; export'))
