# Development-Paket bauen und alle Prüfläufe nacheinander; Kurzfassung in gesamt.txt
cd D:/KazejimaUnreal/Werkzeug; mkdir -p lauf; bash paket_neu.sh > lauf/paket.txt 2>&1; cat lauf/paket.txt > gesamt.txt; grep -q "SUCCESSFUL" lauf/paket.txt || { echo "Paket fehlgeschlagen" >> gesamt.txt; exit 1; }
for t in 4 5 6 7 8 9 10 12 13 14 15 16 17; do z=""; [ $t = 12 ] && z=-KzStart; bash weltfertig.sh $t $z > lauf/i$t.txt; done
for t in 4 5 6 7 8 9 10 12 14 15 16 17; do z=-KzMiami; [ $t = 12 ] && z="-KzMiami -KzStart"; bash weltfertig.sh $t $z > lauf/m$t.txt; done
for t in 1 2 3 4; do bash rennfertig.sh $t > lauf/r$t.txt; done; for t in 1 2 3; do bash brisafertig.sh $t > lauf/b$t.txt; done; bash werk.sh > lauf/w.txt 2>&1
for f in lauf/*.txt; do echo "== $f"; grep -hE "FPS |Code [^0]|Error|Fatal|nicht fertig|fehlt" $f | cut -c1-170; grep -q "Prueflauf fertig\|pruefung fertig" $f || [ $f = lauf/paket.txt ] || echo "kein sauberes Ende"; done >> gesamt.txt
S=../Fertig/Windows/Kazejima/Saved; cmp $S/Spielstand.json stand_sicher/Spielstand.json && echo "Spielstand unveraendert" >> gesamt.txt
cp stand_sicher/GameUserSettings.ini $S/Config/Windows/GameUserSettings.ini # der Reglertest verstellt die Lautstärke
