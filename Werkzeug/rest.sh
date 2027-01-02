# vier Autos neu bauen, einbauen und knipsen
cd /d/KazejimaUnreal/Werkzeug/autos; until grep -q ENDE ../schau_lauf.txt; do sleep 3; done; OHNE=1 bash neu.sh $1; cd ..; KIT=${KIT:-0} bash schau.sh > schau_lauf2.txt 2>&1; cat schau_lauf2.txt
