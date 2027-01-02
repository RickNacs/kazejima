# blender -b -P raus.py -- skyline,kitsune : baut alle Kits, Auspuffe, Flügel, Felgen und legt Zahlenfelder ab (roh/<id>.npz, roh/<id>.json)
import sys, time; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug/autos'); sys.dont_write_bytecode=True; import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from fertig import *; from rad import rad, RAD; mats(); import os; os.makedirs(HIER+'roh',exist_ok=True)
GL={'glas':.72,'klar':.10,'rotglas':.42}; TEILUNG={'lack':'lack','lack2':'lack','zweit':'zweit','licht':'licht','heck':'heck'}
TAB=np.array([[*ST[n][0],ST[n][1],ST[n][2]] for n in NAMEN])
def paket(P,N,C,U,U2=None,teil=0):
    """gleiche Ecken zusammenlegen"""
    D=[P,N,C,U]+([U2] if U2 is not None else []); A=np.concatenate([d.reshape(len(P),-1) for d in D],1).astype(np.float32); K=np.round(A*np.array([2e4]*3+[500]*3+[1000]*(A.shape[1]-6))).astype(np.int64); _,i,v=np.unique(K,axis=0,return_index=True,return_inverse=True); v=v.reshape(-1); A=A[i]; r=dict(p=A[:,:3],n=A[:,3:6],c=A[:,6:9],u=A[:,9:11],ix=v.astype(np.uint32)); 
    if U2 is not None: r['u2']=A[:,11:13]
    return r,teil
def folie(s,P,N,kF):
    """Bildkoordinaten für Aufkleber: Seiten von der Seite, der Rest von oben; Dachpfosten ohne Folie"""
    z0,z1,y1=kF['z0'],kF['z1'],kF['y1']; kH=y1-kF['y0']; kG=2*kH+kF['W']; c=P.mean(1); n=N.mean(1); be=s.belt(c[:,2]); yt=s.top(c[:,2]); cab=yt-be; seite=(c[:,1]<be-.004)&(np.abs(n[:,0])>.3)|(c[:,1]<be-.05); oben=~seite&((cab<.16)|(n[:,1]>.72)|(np.abs(c[:,0])<.3)); sg=np.where(c[:,0]>0,1.,-1.)[:,None]; x,y,z=P[...,0],P[...,1],P[...,2]
    u=np.where(seite[:,None]&(sg<0),(z-z0)/(z1-z0),(z1-z)/(z1-z0)); vs=(np.where(sg>0,0,kH)+y1-np.clip(y,kF['y0'],y1))/kG; vo=(2*kH+kF['W']/2+x)/kG; U=np.stack([np.clip(u,0,1),np.where(seite[:,None],vs,vo)],2); U[~(seite|oben)]=-1; return U
def zerlegen(s,g,G,kF=None,licht=None):
    """eine Gruppe in Netze je Stoffart"""
    R={}
    if g not in G: return R
    P,N,M=G[g]; n=np.array([TEILUNG.get(NAMEN[m],'teil') for m in M])
    for k in ('lack','zweit','teil','licht','heck'):
        w=n==k
        if not w.any(): continue
        p,q,m=P[w],N[w],M[w]; t=TAB[m]; gl=np.isin(m,[mi(a) for a in GL])
        if k=='teil': o=np.argsort(gl,kind='stable'); p,q,m,t,gl=p[o],q[o],m[o],t[o],gl[o]
        C=np.clip(t[:,:3],0,1)**(1/2.2); U=t[:,3:5].copy()
        if k in('lack','zweit'): C=np.ones_like(C); U=np.stack([np.where(m==mi('lack2'),2.,1.),np.zeros(len(m))],1)
        if k in('licht','heck'): C=np.ones_like(C)
        if k=='teil': U[gl]=np.array([[GL.get(NAMEN[a],1),0] for a in m[gl]]).reshape(-1,2)
        rep=lambda a: np.repeat(a,3,0); U2=(folie(s,p,q,kF) if kF else np.full((len(p),3,2),-1.)).reshape(-1,2) if k in('lack','zweit') else None
        R[k]=paket(p.reshape(-1,3),q.reshape(-1,3),rep(C),rep(U),U2,int((~gl).sum()*3) if k=='teil' and gl.any() else 0)
    return R
def kmass(s):
    S=s.S; v=s.rv; Z=np.linspace(v[:,2].min()+.02,v[:,2].max()-.02,70); r=S['arch']
    def unten(z): 
        y=float(s.bot(np.clip(z,s.z0,s.z1)))
        for a in(S['zf'],S['zr']):
            if abs(z-a)<r: y=max(y,S['rw']+math.sqrt(r*r-(z-a)**2))
        return y
    U=[[round(float(z),4),round(unten(z),4),round(float(s.belt(np.clip(z,s.z0,s.z1))),4)] for z in Z]; z0,z1=float(v[:,2].min()),float(v[:,2].max()); rz=S['rwz']; t=(S['side'][0]+S['side'][1])/2
    return dict(z0=z0,z1=z1,y0=min(u[1] for u in U),y1=max(u[2] for u in U),W=2*float(np.abs(v[:,0]).max())+.02,zf=S['zf'],zr=S['zr'],arch=r,tuer=t,haube=[z1,max(S['ws'])],dach=[min(S['ws']),max(rz) if rz[0] or rz[1] else z0],unten=unten(t),oben=float(s.belt(t)),umriss=U)
for id in sys.argv[sys.argv.index('--')+1].split(','):
    t0=time.time(); S=SPECS[id]; verkehr=bool(S.get('traffic')); D={}; info=dict(kits=[],netze={}); leg=lambda name,r: (D.update({f'{name}.{k}':v for k,v in r[0].items()}),info['netze'].__setitem__(name,r[1]))
    for k in range(1 if verkehr else 3):
        s=karosserie(id,k); kF=kmass(s); G=alles(s)
        for a,r in zerlegen(s,'teil',G,kF).items(): leg(f'k{k}.{a}',r)
        for x in range(3):
            for a,r in zerlegen(s,f'ap{x}',G).items(): leg(f'k{k}.ap{x}.{a}',r)
        if k==0:
            for x in range(6):
                R=zerlegen(s,f'sp{x}',G)
                for a,r in R.items(): leg(f'sp{x}.{a}',r)
        v,h,rx=s.schild; info['kits'].append(dict(rad=s.radx,schildV=[float(q) for q in v],schildH=[float(q) for q in h],rx=rx,kF=kF)); [weg(x[0]) for x in s.teile]; weg(s.ref)
    for f in range(1 if verkehr else 6): P,N,C,U,U2=rad(id,f); leg(f'f{f}',paket(P,N,np.where(U[:,:1]<.5,np.clip(C,0,1)**(1/2.2),1),U,U2))
    np.savez(HIER+f'roh/{id}.npz',**D); json.dump(info,open(HIER+f'roh/{id}.json','w')); print('FERTIG',id,round(time.time()-t0,1),{n:len(D[n+'.ix'])//3 for n in info['netze'] if n.startswith(('k0','sp','f0'))})
