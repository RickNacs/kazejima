# Wartet, bis seit einer Minute kein Spiel des Nutzers mehr läuft, und misst dann die FPS. Kommt das Spiel zurück, hört die Messung nach dem laufenden Teil auf und wartet wieder
cd D:/KazejimaUnreal/Werkzeug
spielt() { tasklist //FI "IMAGENAME eq FortniteClient-Win64-Shipping.exe" 2>/dev/null | grep -qi fortnite; }
warte() { n=0; while [ $n -lt 4 ]; do if spielt; then n=0; else n=$((n+1)); fi; sleep 15; done; }
mess() { while :; do warte; "${@:2}" > lauf/$1.txt; spielt || break; done; }
mess i4 bash weltfertig.sh 4; mess i9 bash weltfertig.sh 9; mess m4 bash weltfertig.sh 4 -KzMiami; mess r1 bash rennfertig.sh 1
for f in i4 i9 m4 r1; do echo "== $f neu | alt"; paste -d'|' <(grep -h "FPS " lauf/$f.txt | sed 's/.*FPS //') <(grep -h "FPS " lauf/alt23/$f.txt | sed 's/.*FPS //'); done; echo ENDE
