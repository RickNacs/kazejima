# Bauen, Kennzeichen/Rennen prüfen, Vergleich bewegte Teile, dann Fassung zum Verteilen samt Probe-EXE
cd D:/KazejimaUnreal/Werkzeug; bash bau.sh | tail -2; grep -q "Result: Succeeded" bau.log || { grep error bau.log | sort -u | head; exit 1; }
bash welt.sh 14 | grep -E "KENNZ|RENNEN in|DATEI|Error|Code"; for z in "-KzBewegt" "-KzBewegt -KzMiami"; do echo "== $z"; bash vgl.sh "$z" vgl_bewegt | tail -12; done
time bash paket_ship.sh; grep -q "BUILD SUCCESSFUL" paket_ship.log || exit 1; bash ../Starter/alles.sh
