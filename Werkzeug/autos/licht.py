# Vorschaubilder in Blender. Spielachsen (x,y hoch,z vorn) werden beim Rendern gedreht
import bpy, math
from mathutils import Matrix, Vector
def szene():
    s=bpy.context.scene; s.render.engine='BLENDER_EEVEE'; s.render.resolution_x, s.render.resolution_y = 1100, 620; s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=88; s.view_settings.view_transform='AgX'
    try: s.eevee.taa_render_samples=24; s.eevee.use_raytracing=True
    except Exception as e: print(e)
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); g=nt.nodes.new('ShaderNodeTexGradient'); g.gradient_type='EASING'; c=nt.nodes.new('ShaderNodeTexCoord'); m=nt.nodes.new('ShaderNodeMapping'); r=nt.nodes.new('ShaderNodeValToRGB')
    sep=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(c.outputs['Generated'],sep.inputs[0]); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1; nt.links.new(sep.outputs['Z'],mr.inputs['Value']); nt.links.new(mr.outputs['Result'],r.inputs['Fac']); nt.links.new(r.outputs['Color'],bg.inputs['Color'])
    e=r.color_ramp.elements; e[0].position=.0; e[0].color=(.06,.06,.065,1); e[1].position=1; e[1].color=(.22,.42,.85,1)
    for p,co in ((.49,(.10,.10,.10,1)),(.505,(.85,.88,.9,1)),(.62,(.5,.68,.95,1))): q=e.new(p); q.color=co
    l=bpy.data.lights.new('so','SUN'); l.energy=3.2; l.angle=.03; o=bpy.data.objects.new('so',l); o.rotation_euler=(.75,.2,.9); s.collection.objects.link(o)
    me=bpy.data.meshes.new('bo'); me.from_pydata([(-40,-40,0),(40,-40,0),(40,40,0),(-40,40,0)],[],[(0,1,2,3)]); m=bpy.data.materials.new('bo'); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.13,.13,.135,1); b.inputs['Roughness'].default_value=.85; me.materials.append(m); s.collection.objects.link(bpy.data.objects.new('bo',me))
    c=bpy.data.cameras.new('k'); k=bpy.data.objects.new('k',c); s.collection.objects.link(k); s.camera=k; return k
# Blick: Kameraort im Spiel (x,y,z), Ziel, Brennweite
BL={'vorn':((3.6,1.5,5.2),(0,.55,.25),50),'heck':((3.7,1.7,-5.0),(0,.55,-.25),50),'seite':((8.5,.9,0),(0,.62,0),60),'nahv':((1.3,1.0,3.9),(.25,.55,2.0),50),'nahh':((1.3,1.0,-3.9),(.25,.6,-2.0),50),'front':((0,.9,8),(0,.6,0),80),'oben':((2.2,4.5,2.5),(0,.5,0),45),'hint':((0,.95,-8),(0,.6,0),80),'rad':((2.4,.6,2.3),(.75,.35,1.35),60)}
def bild(objs, name, blicke=('vorn','heck','seite')):
    objs=objs if isinstance(objs,(list,tuple)) else [objs]; R=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))  # y hoch -> z hoch (x bleibt, Spiegelung: z vorn -> -y)
    k=bpy.data.objects.get('k') or szene()
    for o in objs: o.matrix_world=R@o.matrix_world
    bpy.context.view_layer.update()
    for b in blicke:
        p,t,f=BL[b]; P,T=R.to_3x3()@Vector(p),R.to_3x3()@Vector(t); k.location=P; k.rotation_euler=(T-P).to_track_quat('-Z','Y').to_euler(); k.data.lens=f; bpy.context.scene.render.filepath=name+'_'+b+'.jpg'; bpy.ops.render.render(write_still=True)
    for o in objs: o.matrix_world=R.inverted()@o.matrix_world
