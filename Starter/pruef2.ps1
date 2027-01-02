# Prüft Umzug (gut, leer, Chronon), fehlendes Stück bei vorhandenem altem Spiel und Abbruch beim Tauschen. Testserver netz.js muss laufen
$pr = 'D:\KazejimaUnreal\Starter\Probe'; $bau = 'D:\KazejimaUnreal\Starter\Bau\t'; Add-Type -AssemblyName System.Drawing
Add-Type 'using System;using System.Runtime.InteropServices;public class WinK{[DllImport("user32.dll")]public static extern bool PrintWindow(IntPtr h,IntPtr d,uint f);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out R r);public struct R{public int L,T,Re,B;}}'
function Save-Fenster($p, $n) { $p.Refresh(); if ($p.HasExited -or $p.MainWindowHandle -eq 0) { "kein Fenster $n"; return }; $r = New-Object WinK+R; $null = [WinK]::GetWindowRect($p.MainWindowHandle, [ref]$r); $bmp = [Drawing.Bitmap]::new($r.Re - $r.L, $r.B - $r.T); $gr = [Drawing.Graphics]::FromImage($bmp); $dc = $gr.GetHdc(); $null = [WinK]::PrintWindow($p.MainWindowHandle, $dc, 2); $gr.ReleaseHdc($dc); $bmp.Save("$pr\$n.png"); "Bild $n" }
function Close-Starter($p) { if (-not $p.HasExited) { $null = $p.CloseMainWindow(); if (-not $p.WaitForExit(4000)) { Stop-Process -Id $p.Id } } }
function Start-Ort($o, $exe) { $null = New-Item -ItemType Directory -Force "$pr\$o"; Copy-Item "$bau\$exe" "$pr\$o\Kazejima.exe" -Force; Start-Process "$pr\$o\Kazejima.exe" -PassThru }
function Show-Ort($o) { $q = "$pr\$o\Probe\unreal"; "$o Stand: $(Test-Path "$q\Saved\Spielstand.json") $((Get-Item "$q\Saved\Spielstand.json" -EA 0).Length), gestartet: $(Test-Path "$q\start.txt"), Programm: $(Test-Path "$q\spiel\paket.txt")" }
$alt = "$pr\ort\Probe\app"
foreach ($o in 'n_gut', 'n_leer', 'n_chronon') { if (Test-Path "$pr\$o") { throw "$o gibt es schon" } }
$null = New-Item -ItemType Directory -Force "$pr\n_gut\Probe"; Copy-Item $alt "$pr\n_gut\Probe\app" -Recurse
$null = New-Item -ItemType Directory -Force "$pr\n_leer\Probe\app\EBWebView\Default\Local Storage\leveldb"
$null = New-Item -ItemType Directory -Force "$pr\n_chronon\ChrononInsel"; Copy-Item $alt "$pr\n_chronon\ChrononInsel\app" -Recurse
foreach ($o in 'n_gut', 'n_chronon') { $p = Start-Ort $o 'p25.exe'; $null = $p.WaitForExit(20000); Start-Sleep 7; Show-Ort $o; Close-Starter $p }
$p = Start-Ort 'n_leer' 'p25.exe'; Start-Sleep 9; Save-Fenster $p 'n_leer'; Close-Starter $p; Show-Ort 'n_leer'
# neue EXE, altes Spiel da, Stück fehlt auf dem Server
$neu = (Get-ChildItem "$pr\p2\daten" -File | Where-Object { -not (Test-Path "$pr\p1\daten\$($_.Name)") })[0].Name; Move-Item "$pr\netz\daten\$neu" "$pr\weg.kz"
try { $p = Start-Ort 'n_gut' 'p26.exe'; Start-Sleep 5; Save-Fenster $p 'n_alte'; Close-Starter $p } finally { Move-Item "$pr\weg.kz" "$pr\netz\daten\$neu" }
# Abbruch zwischen den beiden Umbenennungen
Rename-Item "$pr\n_gut\Probe\unreal\spiel" 'spiel.alt'; $p = Start-Ort 'n_gut' 'p26.exe'; $null = $p.WaitForExit(20000); Start-Sleep 7; Show-Ort 'n_gut'; Get-ChildItem "$pr\n_gut\Probe\unreal" | ForEach-Object Name; Get-Content "$pr\n_gut\Probe\unreal\start.txt"
