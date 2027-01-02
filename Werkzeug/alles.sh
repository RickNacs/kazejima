# Editor bauen, Insel neu einbauen, Anwendung bauen
cd D:/KazejimaUnreal; date +%T; bash Werkzeug/bau.sh; grep -aq 'Result: Succeeded' Werkzeug/bau.log || exit 1; date +%T; bash Werkzeug/befehl.sh KzEinbau; date +%T; bash Werkzeug/paket.sh; date +%T
