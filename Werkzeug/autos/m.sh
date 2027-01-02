# bash m.sh skyline vorn,heck : Vorschaubilder
cd /d/KazejimaUnreal/Werkzeug/autos; "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P muster.py -- "$1" "$2" 2>&1 | grep -vE "^$|Fra:|Saved|^Time|Blender" | tail -${3:-25}
