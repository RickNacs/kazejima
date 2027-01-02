# Wartet auf laufende Prüfläufe, sichert den Spielstand und baut die Anwendung neu
cd D:/KazejimaUnreal/Werkzeug; until [ "$(powershell.exe -NoProfile -Command "@(Get-Process Kazejima*,UnrealEditor* -EA 0 | ? { \$_.Path -like 'D:\\KazejimaUnreal\\*' -or \$_.Path -like '*UE_5.9*' }).Count" | tr -d '\r')" = 0 ]; do sleep 3; done # das Spiel des Nutzers in AppData stört nicht
S=../Fertig/Windows/Kazejima/Saved; cp $S/Spielstand.json stand_sicher/ && cp -r $S/Geister stand_sicher/ || exit 1
bash paket.sh | grep -aE "Code|BUILD|rror" | cut -c1-250; diff -q $S/Spielstand.json stand_sicher/Spielstand.json && echo "Spielstand noch da"
