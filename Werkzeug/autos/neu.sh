# bash neu.sh <autos> : gewählte Autos neu bauen (je drei gleichzeitig), packen, in Unreal einbauen
cd /d/KazejimaUnreal/Werkzeug/autos; B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; [ -n "$1" ] && echo $1 | tr ',' '\n' | xargs -P 5 -I{} sh -c "'$B' -b --factory-startup -P raus.py -- {} > r_{}.txt 2>&1; grep -hE 'FERTIG|Error|File|Loeser' r_{}.txt | cut -c1-90"
"$B" -b --factory-startup -P packen.py 2>&1 | grep -E "GEPACKT|Error|File|Spoiler"; [ -n "$OHNE" ] || bash ../einbau.sh -KzAutos autos
