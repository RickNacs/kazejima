cd /d/KazejimaUnreal/Testen28; Z() { powershell.exe -NoProfile -Command "Get-Process Kazejima* | ? Path -like 'D:\KazejimaUnreal\Testen28\*' | % { \$null=\$_.CloseMainWindow(); if(-not \$_.WaitForExit(8000)){Stop-Process -Id \$_.Id; 'hart'} }"; }
W() { for i in $(seq 1 40); do sleep 1.5; [ "$(head -1 Probe/unreal/spiel/paket.txt 2>/dev/null | tr -d '\r')" = "version $1" ] && break; done; sleep 14; head -1 Probe/unreal/spiel/paket.txt; }
(cd ../Starter; timeout 170 node netz.js Bau/netz 160 > Bau/netz28c.txt 2>&1 &); sleep 1; powershell.exe -NoProfile -Command "Start-Process 'D:\KazejimaUnreal\Testen28\Kazejima.exe'"; W 27; Z; cp Probe/unreal/Saved/Spielstand.json vorher.json; ls Probe/unreal
A=$(grep -c "200 /daten" ../Starter/Bau/netz28c.txt); cp ../Starter/Bau/probe/Kazejima.exe ../Starter/Bau/fertig/version.json ../Starter/Bau/netz/main/; printf '{\n  "version": 28,\n  "sha256": "%s"\n}\n' $(sha256sum ../Starter/Bau/probe/Kazejima.exe | cut -c1-64) > ../Starter/Bau/netz/main/exe.json
powershell.exe -NoProfile -Command "Start-Process 'D:\KazejimaUnreal\Testen28\Kazejima.exe' '--aktualisieren'"; W 28
echo "Stuecke neu: $(( $(grep -c '200 /daten' ../Starter/Bau/netz28c.txt) - A )), 404: $(grep -c ^404 ../Starter/Bau/netz28c.txt)"; cmp Kazejima.exe ../Starter/Bau/probe/Kazejima.exe && echo "EXE neu"; echo "starter: $(cat Probe/unreal/starter.txt)"; powershell.exe -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name like 'Kazejima%'\" | % CommandLine"; Z
python - <<'P'
import json; a=json.load(open('vorher.json',encoding='utf-8')); b=json.load(open('Probe/unreal/Saved/Spielstand.json',encoding='utf-8')); print('anders:',[(k,a.get(k),b[k]) for k in b if b[k]!=a.get(k)], len(b))
P
