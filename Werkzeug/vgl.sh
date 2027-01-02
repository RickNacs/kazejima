# bash vgl.sh <Zusatz> <Logname>: Vergleich mit dem alten Spiel
cd D:/KazejimaUnreal; "D:/games/UE_5.9/Engine/Binaries/Win64/UnrealEditor-Cmd.exe" D:/KazejimaUnreal/Kazejima.uproject -run=KzVergleich $1 -unattended -nopause -nosplash -abslog=D:/KazejimaUnreal/Werkzeug/$2.log >/dev/null 2>&1; echo "Code $?"; grep -aE 'LogKz|Error:|Fatal' Werkzeug/$2.log | cut -c49-260 | head -100
