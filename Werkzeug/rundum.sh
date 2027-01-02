# Rundum-Prüfung der fertigen Anwendung, nacheinander (FPS gilt nur ohne andere Arbeit): bash rundum.sh "<Teile Insel>" "<Teile Costa Brisa>"
cd D:/KazejimaUnreal/Werkzeug; for t in $1; do z=""; [ $t = 12 ] && z=-KzStart; bash weltfertig.sh $t $z > rf$t.txt; done; for t in $2; do z=-KzMiami; [ $t = 12 ] && z="-KzMiami -KzStart"; bash weltfertig.sh $t $z > rf${t}m.txt; done
grep -hE "FPS |Code|Error|Fatal|nicht fertig|VORGELADEN|KARTE" $(for t in $1; do echo rf$t.txt; done; for t in $2; do echo rf${t}m.txt; done) | cut -c1-230
