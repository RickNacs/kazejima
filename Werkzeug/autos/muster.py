import sys, time; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug/autos'); sys.dont_write_bytecode=True; import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from fertig import *; from licht import bild; mats(); a=sys.argv[sys.argv.index('--')+1:]
try: from rad import rad_schau
except ImportError: rad_schau=None
for w in a[0].split(','):
    id,_,kit=w.partition(':'); t=time.time(); s=karosserie(id,int(kit or 0)); o=zeigen(s); R=rad_schau(s) if rad_schau else []; [weg(x[0]) for x in s.teile]; weg(s.ref); print('ZEIT',id,round(time.time()-t,1)); bild([o,*R],f'D:/KazejimaUnreal/Werkzeug/autos/bilder/{id}{kit}',a[1].split(',')); [weg(x) for x in [o,*R]]
