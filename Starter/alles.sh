# Macht aus FertigShip die Dateien zum Hochladen (Bau/fertig) und die Prüf-Fassung (Bau/probe): bash alles.sh
set -e; cd D:/KazejimaUnreal/Starter; rm -f Bau/fertig/Kazejima.exe Bau/probe/Kazejima.exe; [ -n "$(find ../FertigShip/Windows/Kazejima/Content/Paks -newer ../Content/Daten/neues.json -type f)" ] || { echo "FertigShip ist älter als neues.json"; exit 1; }; export PYTHONUTF8=1; F=Bau/fertig; python ../Werkzeug/teilen.py ../FertigShip/Windows $F || exit 1
python - <<'P'
import json; n=json.load(open('D:/KazejimaUnreal/Content/Daten/neues.json',encoding='utf-8'))[0]; json.dump({'version':n['v'],'neu':n['n']+': '+n.get('titel','Neu gebaut mit der Unreal Engine')},open('D:/KazejimaUnreal/Starter/Bau/fertig/version.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
P
B='D:\KazejimaUnreal\Starter\Bau'; pwsh -NoProfile -File bauen.ps1 -Ziel "$B\\fertig\\Kazejima.exe" -Paket "$B\\fertig\\paket.txt" -Version "$B\\fertig\\version.json"
mkdir -p Bau/probe; pwsh -NoProfile -File bauen.ps1 -Ziel "$B\\probe\\Kazejima.exe" -Paket "$B\\fertig\\paket.txt" -Version "$B\\fertig\\version.json" -Probe
V=$(grep -o '"version": [0-9]*' $F/version.json | grep -o '[0-9]*'); printf '{\n  "version": %s,\n  "sha256": "%s"\n}\n' $V $(sha256sum $F/Kazejima.exe | cut -c1-64) > $F/exe.json; cat $F/version.json $F/exe.json; cat $F/Kazejima.exe ../FertigShip/Windows/Kazejima/Binaries/Win64/*.exe ../FertigShip/Windows/Kazejima/Content/Paks/* | tr -d '\0' | grep -aiE "(^|[^a-z])$USERNAME" > /dev/null && echo "ACHTUNG: Benutzername gefunden" || echo "kein Benutzername in den Dateien"
