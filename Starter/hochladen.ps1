# Lädt die neue Version nach GitHub. NUR nach ausdrücklicher Zustimmung ausführen!
# Erst die Spielstücke (Zweig daten, immer nur der neueste Stand), dann die Kazejima.exe samt Version (Zweig main)
param([Parameter(Mandatory)][string]$Git, [string]$Fertig = "$PSScriptRoot\Bau\fertig") # Git = Ordner exe\github vom bisherigen Spiel
$ErrorActionPreference = 'Stop'; $url = 'https://github.com/RickNacs/kazejima.git'; $v = Get-Content "$Fertig\version.json" -Raw | ConvertFrom-Json
function Run { & git @args; if ($LASTEXITCODE) { throw "git $($args[2]) ist fehlgeschlagen" } }
foreach ($z in Get-Content "$Fertig\paket.txt") { if ($z -match '^t (\d+) ([0-9a-f]{64}) (.+)$') { $n = $Matches[3]; $s = $Matches[2]; if ((Get-FileHash "$Fertig\daten\$n").Hash -ne $s) { throw "$n passt nicht zur Liste" } } }
# passen EXE, Liste, Version und Prüfsumme zusammen?
$e = Get-Content "$Fertig\exe.json" -Raw | ConvertFrom-Json; if ($e.version -ne $v.version -or (Get-FileHash "$Fertig\Kazejima.exe").Hash -ne $e.sha256) { throw 'exe.json passt nicht zur Kazejima.exe' }
$as = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes("$Fertig\Kazejima.exe")); foreach ($n in 'paket.txt', 'version.json') { $r = [IO.StreamReader]::new($as.GetManifestResourceStream($n), [Text.Encoding]::UTF8).ReadToEnd(); if ($r -ne [IO.File]::ReadAllText("$Fertig\$n")) { throw "$n in der Kazejima.exe ist veraltet" } }
Run -C $Git fetch -q origin main; Run -C $Git merge-base --is-ancestor origin/main HEAD
$oben = git -C $Git show origin/main:exe.json 2>$null; if ($oben) { $o = $oben | Out-String | ConvertFrom-Json; if ($o.version -gt $v.version -or ($o.version -eq $v.version -and $o.sha256 -ne $e.sha256)) { throw "Version $($o.version) ist schon auf GitHub. Erst eine höhere Nummer vergeben." } }
$d = "$Fertig\daten"; if (-not (Test-Path "$d\.git")) { Run -C $d init -q -b daten; Run -C $d remote add origin $url; Run -C $d config user.name RickNacs; Run -C $d config user.email RickNacs@users.noreply.github.com; Run -C $d config core.autocrlf false; Run -C $d config core.compression 0; Run -C $d config http.postBuffer 200000000 }
Run -C $d add -A; $baum = (git -C $d write-tree).Trim(); $c = (git -C $d commit-tree $baum -m "Spieldaten $($v.neu)" -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>').Trim(); Run -C $d update-ref refs/heads/daten $c
Run -C $d -c credential.helper= -c credential.helper=manager push -q --force origin refs/heads/daten:refs/heads/daten
foreach ($f in 'Kazejima.exe', 'version.json', 'exe.json') { Copy-Item "$Fertig\$f" "$Git\$f" }; if (Test-Path "$Fertig\README.md") { Copy-Item "$Fertig\README.md" "$Git\README.md" }
foreach ($f in 'index.html', 'css', 'js', 'bilder') { if (Test-Path "$Git\$f") { Run -C $Git rm -r -q $f } } # das alte Browser-Spiel, bleibt in der Geschichte erhalten
Run -C $Git add -A; git -C $Git diff --cached --quiet; if ($LASTEXITCODE) { Run -C $Git commit -q -m "Version $($v.neu)" -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>' }; Run -C $Git -c credential.helper= -c credential.helper=manager push -q origin main; Copy-Item "$Fertig\paket.txt" "$Fertig\paket_hochgeladen.txt"; "Hochgeladen: Version $($v.neu)"
