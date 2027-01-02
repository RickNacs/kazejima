# bash befehl.sh KzVergleich|KzEinbau
cd D:/KazejimaUnreal; "D:/games/UE_5.9/Engine/Binaries/Win64/UnrealEditor-Cmd.exe" D:/KazejimaUnreal/Kazejima.uproject -run=$1 $2 -unattended -nopause -nosplash -abslog=D:/KazejimaUnreal/Werkzeug/$1.log > /dev/null 2>&1; echo "Code $?"; grep -aE 'LogKz|Error:|Fatal|Ensure' Werkzeug/$1.log | cut -c1-260 | head -60
