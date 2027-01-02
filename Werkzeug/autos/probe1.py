import sys, time; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug/autos'); import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from kern import *; mats(); t=time.time(); a=Auto('skyline'); print('ZEIT',time.time()-t, len(a.ref.data.polygons), a.radx, a.vorn(0,.5), a.seite(0,.6), a.oben(0,1.5))
bpy.context.scene.collection.objects; from licht import *; bild(a.ref,'D:/KazejimaUnreal/Werkzeug/autos/bilder/haut')
