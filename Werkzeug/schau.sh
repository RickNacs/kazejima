# bauen, einbauen, alle Autos in der Werkstatt knipsen: bash schau.sh [nur] (nur = ohne Bau)   KIT=1 für Anbauteile
cd /d/KazejimaUnreal; rm -f Werkzeug/schau.txt Saved/Bilder/w_s_*.png; if [ "$1" != nur ]; then bash Werkzeug/bau.sh; grep -q "Result: Succeeded" Werkzeug/bau.log || { echo ENDE Baufehler; exit 1; }; bash Werkzeug/einbau.sh -KzAutos autos | grep -a EINGEBAUT; fi
ZEIT=400 bash Werkzeug/werk.sh -KzSchau -KzKit=${KIT:-0} > Werkzeug/schau.txt 2>&1; grep -vE "BILD|LogConfig" Werkzeug/schau.txt; echo ENDE
