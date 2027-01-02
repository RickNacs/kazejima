# Prüft den Starter mit kaputten und fehlenden Stücken (Testserver netz.js muss laufen)
$pr = 'D:\KazejimaUnreal\Starter\Probe'; Add-Type -AssemblyName System.Drawing
Add-Type 'using System;using System.Runtime.InteropServices;public class WinK{[DllImport("user32.dll")]public static extern bool PrintWindow(IntPtr h,IntPtr d,uint f);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out R r);public struct R{public int L,T,Re,B;}}'
function Save-Fenster($p, $n) { $p.Refresh(); if ($p.HasExited -or $p.MainWindowHandle -eq 0) { "kein Fenster $n"; return }; $r = New-Object WinK+R; $null = [WinK]::GetWindowRect($p.MainWindowHandle, [ref]$r); $bmp = [Drawing.Bitmap]::new($r.Re - $r.L, $r.B - $r.T); $gr = [Drawing.Graphics]::FromImage($bmp); $dc = $gr.GetHdc(); $null = [WinK]::PrintWindow($p.MainWindowHandle, $dc, 2); $gr.ReleaseHdc($dc); $bmp.Save("$pr\$n.png"); "$n ok" }
function Close-Starter($p) { if (-not $p.HasExited) { $null = $p.CloseMainWindow(); if (-not $p.WaitForExit(4000)) { Stop-Process -Id $p.Id } } }
$stueck = "$pr\netz\daten\385c3139a502d78de6411565.kz"; $heil = "$pr\heil.kz"
$daten = [IO.File]::ReadAllBytes($heil); $daten[5000] = $daten[5000] -bxor 255; [IO.File]::WriteAllBytes($stueck, $daten)
Copy-Item "$pr\netz\main\Kazejima.exe" "$pr\ort3\Kazejima.exe"
$p = Start-Process "$pr\ort3\Kazejima.exe" -PassThru; Start-Sleep 15; Save-Fenster $p 'f_kaputt'; "Spiel angelegt: $(Test-Path "$pr\ort3\Probe\unreal\spiel")"; Close-Starter $p
Remove-Item $stueck; $p = Start-Process "$pr\ort3\Kazejima.exe" -PassThru; Start-Sleep 4; Save-Fenster $p 'f_fehlt'; Close-Starter $p
Move-Item $heil $stueck; $p = Start-Process "$pr\ort3\Kazejima.exe" -PassThru; $null = $p.WaitForExit(20000); Start-Sleep 1; "gestartet: $(Test-Path "$pr\ort3\Probe\unreal\start.txt")"
