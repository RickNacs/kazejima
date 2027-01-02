# Stoffe allein neu einbauen: wartet, bis der laufende Prüflauf-Auftrag ganz durch ist (w8.txt fertig)
cd D:/KazejimaUnreal/Werkzeug; until [ w8.txt -nt w9m.txt ] && grep -aq "^Code\|fertig" w8.txt && [ "$(tasklist | grep -ci UnrealEditor)" = 0 ]; do sleep 3; done
bash einbau.sh -KzWege en0; grep -aE "Success -|Failure -|Error saving" en0.log | cut -c1-200
