# Prüft mit der Probe-Fassung (Testen26): direkt geöffnetes Spiel findet Starter und Spielstand. Teil: neu | direkt | ohne
param([string]$Teil)
$T='D:\KazejimaUnreal\Testen26'; $U="$T\Probe\unreal"; $S="$U\spiel\Kazejima\Binaries\Win64\Kazejima-Win64-Shipping.exe"; $echt="$env:LOCALAPPDATA\Kazejima\Saved\Spielstand.json"
function Lauf { Get-CimInstance Win32_Process -Filter "Name like 'Kazejima%'" | Where-Object { $_.ExecutablePath -like "$T\*" } }
if (Lauf) { 'noch offen'; exit 1 }; $vor=(Get-FileHash "$U\Saved\Spielstand.json").Hash; $e0=(Get-Item $echt).LastWriteTime
if ($Teil -eq 'neu') { Start-Process "$T\Kazejima.exe"; foreach($i in 1..25){ Start-Sleep 1; if((Get-Content "$U\spiel\paket.txt" -TotalCount 1) -eq 'version 28' -and $i -gt 4 -and (Lauf | Where-Object Name -like '*Shipping*')){break} } }
elseif ($Teil -eq 'ohne') { Rename-Item "$U\starter.txt" starter.weg; Start-Process $S } else { Start-Process $S }
Start-Sleep 11; (Get-Content "$U\spiel\paket.txt" -TotalCount 1); "starter.txt: $(Get-Content "$U\starter.txt" -Raw -EA 0)"; $l=@(Lauf); foreach($p in $l){ "PID $($p.ProcessId): $($p.CommandLine)" }
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Lst {
 [StructLayout(LayoutKind.Sequential)] public struct K { public Guid g; public uint n; } [StructLayout(LayoutKind.Sequential)] public struct V { public ushort t,a,b,c; public IntPtr p,q; }
 [ComImport,Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface IP { void Cnt(out uint c); void At(uint i,out K k); void Get(ref K k,out V v); void Set(ref K k,ref V v); void Com(); }
 [DllImport("shell32.dll",PreserveSig=false)] static extern void SHGetPropertyStoreForWindow(IntPtr h,ref Guid i,[MarshalAs(UnmanagedType.Interface)] out IP p);
 public static string Les(IntPtr h){ var i=new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"); IP p; SHGetPropertyStoreForWindow(h,ref i,out p); string r=""; foreach(uint n in new uint[]{2,3,4,5}){ var k=new K{g=new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"),n=n}; V v; p.Get(ref k,out v); r+=n+"="+(v.t==31?Marshal.PtrToStringUni(v.p):"leer")+"  "; } return r; } }
'@
foreach($p in $l){ $q=Get-Process -Id $p.ProcessId -EA 0; if($q.MainWindowHandle -ne 0){ "Fenster: $([Lst]::Les($q.MainWindowHandle))"; pwsh -NoProfile -File D:\KazejimaUnreal\Werkzeug\fenster.ps1 $q.Id "D:\KazejimaUnreal\Saved\Bilder\leiste_$Teil.jpg"; $null=$q.CloseMainWindow(); if(-not $q.WaitForExit(8000)){ Stop-Process -Id $q.Id; 'hart' } } }
if ($Teil -eq 'ohne') { Rename-Item "$U\starter.weg" starter.txt }
$j=Get-Content "$U\Saved\Spielstand.json" -Raw | ConvertFrom-Json; "Probe-Stand: gleich $((Get-FileHash "$U\Saved\Spielstand.json").Hash -eq $vor), Felder $(@($j.psobject.Properties).Count), Level $($j.level)"; "zweiter Stand unberuehrt: $((Get-Item $echt).LastWriteTime -eq $e0)"
