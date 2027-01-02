cd D:/KazejimaUnreal/Werkzeug; until ! tasklist | grep -qi UnrealEditor; do sleep 2; done
bash bau.sh | tail -4; grep -q "Result: Succeeded" bau.log || { echo BAUFEHLER; exit 1; }
cp ../Fertig/Windows/Kazejima/Saved/Config/Windows/GameUserSettings.ini stand_sicher/; time bash paket_neu.sh; diff -rq ../Fertig/Windows/Kazejima/Saved/Geister stand_sicher/Geister && echo "Geister noch da"; ls -la ../Fertig/Windows/Kazejima/Binaries/Win64/Kazejima.exe
