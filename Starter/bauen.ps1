# Baut die eine Kazejima.exe (klein, holt das Spiel selbst). -Probe: Prüf-Fassung mit eigener Quelle und eigenem Ordner
param([Parameter(Mandatory)][string]$Ziel, [Parameter(Mandatory)][string]$Paket, [Parameter(Mandatory)][string]$Version, [switch]$Probe)
$ErrorActionPreference = 'Stop'; $w = "$PSScriptRoot\webview2"
$a = @('/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/codepage:65001', "/win32icon:$PSScriptRoot\icon.ico", "/win32manifest:$PSScriptRoot\app.manifest", "/out:$Ziel", '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', '/r:System.Web.Extensions.dll', "/resource:$PSScriptRoot\icon.ico,icon.ico", "/resource:$PSScriptRoot\bild.jpg,bild.jpg", "/resource:$Paket,paket.txt", "/resource:$Version,version.json", "/resource:$w\WebView2Loader.dll,WebView2Loader.dll", "/resource:$w\LICENSE.txt,LICENSE.txt")
foreach ($d in 'Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll') { $a += "/r:$w\$d", "/resource:$w\$d,$d" }
if ($Probe) { $a += '/define:PROBE' }
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @a "$PSScriptRoot\Start.cs" "$PSScriptRoot\Lader.cs" "$PSScriptRoot\Umzug.cs"; if ($LASTEXITCODE) { throw 'Bauen fehlgeschlagen' }; "Gebaut: $Ziel, $([math]::Round((Get-Item $Ziel).Length / 1MB, 1)) MB"
