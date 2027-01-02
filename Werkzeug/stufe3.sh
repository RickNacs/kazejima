cd D:/KazejimaUnreal/Werkzeug; until ! tasklist | grep -qi UnrealEditor; do sleep 1; done
bash bau.sh | tail -6; grep -q "Result: Succeeded" bau.log || { echo BAUFEHLER; exit 1; }
bash welt.sh 12 -KzStart > w12.txt; cat w12.txt
