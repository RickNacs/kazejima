# wartet auf den Einbau, baut, vergleicht die bewegten Teile und macht den Prüflauf 11 auf beiden Karten
cd D:/KazejimaUnreal/Werkzeug; until ! tasklist | grep -qi UnrealEditor; do sleep 2; done
bash bau.sh | tail -4; grep -q "Result: Succeeded" bau.log || { echo BAUFEHLER; exit 1; }
(bash vgl.sh "-KzBewegt" vg_i > vg_i.txt & bash vgl.sh "-KzBewegt -KzMiami" vg_m > vg_m.txt & wait); tail -n 25 vg_i.txt vg_m.txt
bash welt.sh 11 > w11.txt; bash welt.sh 11 -KzMiami > w11m.txt; tail -n 45 w11.txt w11m.txt
