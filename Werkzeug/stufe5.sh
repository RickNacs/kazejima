cd D:/KazejimaUnreal/Werkzeug; bash bau.sh | tail -4; grep -q "Result: Succeeded" bau.log || { grep -E "error" bau.log | head; exit 1; }; bash welt.sh 14
