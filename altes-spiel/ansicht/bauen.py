# Legt die neuen Automodelle aus dem Unreal-Spiel neben die 3D-Autos-Ansicht (ansicht/autos/<id>.json und <id>_t.json mit Bodykit).
# Aufruf: blender -b --factory-startup -P ansicht/bauen.py   (vorher Werkzeug/autos/neu.sh, das schreibt Export/autos.json und autos.bin)
import json, base64, os, numpy as np
U='D:/KazejimaUnreal/'; Z=os.path.dirname(os.path.abspath(__file__))+'/autos/'; os.makedirs(Z,exist_ok=True)
D=json.load(open(U+'Export/autos.json')); B=np.memmap(U+'Export/autos.bin',np.uint8,'r'); K={a['id']:a for a in json.load(open(U+'Content/Daten/autos.json',encoding='utf-8'))['autos']}
TEILE=('lack','zweit','teil','licht','heck','teil')
def netz(nr,art,B2):
    o=D['netze'][nr]; v,n=o['v'],o['i']; hol=lambda k,b,t=np.float32: np.array(B[o[k]:o[k]+v*b*4].tobytes() and np.frombuffer(B[o[k]:o[k]+v*b*4].tobytes(),t)).reshape(v,b)
    p,q,c,u=hol('p',3),hol('n',3),hol('c',3),hol('u',2); ix=np.frombuffer(B[o['ix']:o['ix']+n*4].tobytes(),np.uint32).reshape(-1,3).copy()
    f=(np.cross(p[ix[:,1]]-p[ix[:,0]],p[ix[:,2]]-p[ix[:,0]])*q[ix].sum(1)).sum(1)<0
    if art!='rad' and f.mean()>.5: ix=ix[:,[0,2,1]]
    lo,hi=p.min(0),p.max(0); m=(hi-lo).max(); r=dict(art=art,v=v,i=n,glas=o['teil'],lo=[round(float(x),5) for x in lo],m=round(float(m),5),ab=len(B2))
    def dazu(a):
        while len(B2)%4: B2.append(0)
        r.setdefault('o',[]).append(len(B2)); B2.extend(a.tobytes())
    dazu(np.round((p-lo)/m*65535).astype(np.uint16)); dazu(np.round(np.clip(q,-1,1)*127).astype(np.int8)); dazu(np.round(np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8)); dazu(np.round(np.clip(u,0,2)*127).astype(np.uint8))
    if 'u2' in o:
        w=hol('u2',2); dazu(np.round(np.clip(w,-1,1)*32767).astype(np.int16))
    dazu(ix.reshape(-1).astype(np.uint32 if v>65535 else np.uint16)); return r
for a in D['autos']:
    i=a['id']; k=K[i]
    for t,(kit,sp,fe) in {'':(0,0,0),'_t':(2,4,2)}.items():
        b=bytearray(); L=[netz(n,art,b) for n,art in zip(a['kit'][kit*8:kit*8+6],TEILE) if n>=0]+[netz(n,art,b) for n,art in zip(a['spoiler'][sp*2:sp*2+2],('lack','teil')) if n>=0]+[netz(a['felgen'][fe],'rad',b)]; q=k['kits'][kit]; P=k['P']
        json.dump(dict(id=i,netze=L,rad=q['rad'],rw=P['rw'],zf=P['zf'],zr=P['zr'],sturz=P.get('sturz') or 0,schildV=q['schildV'],schildH=q['schildH'],rx=q['rx'],kF=q['kF'],felge=k['felge'],lippe=k['lippe'],daten=base64.b64encode(b).decode()),open(Z+i+t+'.json','w'),separators=(',',':')); print(i+t,len(L),sum(n['i'] for n in L)//3,round(os.path.getsize(Z+i+t+'.json')/1e6,2),'MB')
