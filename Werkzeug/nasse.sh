# Nass-Fahrten beider Karten nebeneinander, dazu nasse Rennen
cd D:/KazejimaUnreal; bash Werkzeug/vgl.sh "-KzSechs" vs1 >/dev/null & bash Werkzeug/vgl.sh "-KzSechs -KzMiami" vs2 >/dev/null & bash Werkzeug/vgl.sh "-KzMiami -KzNassR" vs3 >/dev/null & wait; grep -ahoE "(WEGE|NAVI|WETTER|NASS|RENNEN|DRIFT|FAHRHILFE).{0,150}" Werkzeug/vs[123].log
