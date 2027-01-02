# Böschung dort, wo die Ringstraße schräg auf einen Stadtplatz trifft: Asphalt auf dem Platz, Gras daneben -> Content/Daten/miami/flicken.json
import json,math,struct
D='D:/KazejimaUnreal/Content/Daten/miami/'; w=json.load(open(D+'welt.json',encoding='utf-8'))['welt']; N,C,HA=w['N'],w['CELL'],w['HALF']; H=struct.unpack('<%df'%(N*N),open(D+'hoehe.bin','rb').read()); FA=json.load(open('D:/KazejimaUnreal/Werkzeug/grasfarben.json'))
def ecken(x,z):
    gx,gz=(x+HA)/C,(z+HA)/C; i,j=int(gx),int(gz); u,v=gx-i,gz-j
    return [((i,j),1-u-v),((i+1,j),u),((i,j+1),v)] if u+v<1 else [((i+1,j+1),u+v-1),((i,j+1),1-u),((i+1,j),1-v)]
boden=lambda x,z: sum(H[q[1]*N+q[0]]*t for q,t in ecken(x,z))
farbe=lambda x,z: [round(sum(FA['%d,%d'%q][c]*t for q,t in ecken(x,z)),4) for c in range(3)]
R=next(r for r in w['roads'] if r['name']=='ring'); A={a['id']:a for a in w['AREAS']}; out=[]; NB=24
drin=lambda a,x,z: abs(x-a['x'])<a['hw'] and abs(z-a['z'])<a['hd']; sm=lambda t:(lambda q:q*q*(3-2*q))(min(1,max(0,t)))
for name,s,von,ri in (('beach',-1,436,-1),('beach',-1,779,1),('downtown',1,172,1)):
    a=A[name]; rows=[]; i=von; rest=None
    while len(rows)<110:
        i0=math.floor(i); f=i-i0; V=lambda k:R[k][i0]*(1-f)+R[k][i0+1]*f; y=V('y'); nx,nz=V('tz')*s,-V('tx')*s; l=math.hypot(nx,nz); nx/=l; nz/=l; e=R['w']/2-.03; x0,z0=V('x')+nx*e,V('z')+nz*e; g=0
        while not drin(a,x0+nx*g,z0+nz*g) and g<30: g+=.02
        fak=3.2-1.0*sm(g/1.5); L=1.2
        for _ in range(12):
            t=sm((g-L+.5)); base=(a['h']+.015)*(1-t)+(boden(x0+nx*L,z0+nz*L)-.04)*t; L=.5*L+.5*(1.2+fak*max(0,y-base))
        rows.append(dict(x=x0,z=z0,nx=nx,nz=nz,y=y,g=g,L=L,base=base,i=i,frei=y-max(boden(x0+nx*q,z0+nz*q) for q in(.75,))))
        if rest is None and g>L and rows[-1]['frei']<.36: rest=5
        elif rest is not None:
            rest-=1
            if rest==0: break
        i=round((i+ri/3)*3)/3
    n=len(rows); print(name,'%d Reihen bis %.1f'%(n,rows[-1]['i']),[(round(r['y']-a['h'],2),round(r['g'],1),round(r['L'],1),round(r['frei'],2)) for r in rows[20::5]])
    def hoehe(k,d):
        r=rows[k]; t=sm(1-(n-1-k)/5); c=.062-.08*min(1,r['g']); h=r['y']+c-.42*t; h+=(r['base']-h)*sm(d/r['L']); x,z=r['x']+r['nx']*d,r['z']+r['nz']*d
        if r['g']>d: h=max(h,boden(x,z)+(.04-.14*t)*(1-sm((d-r['L']+.6)/.6)*(1 if r['g']>r['L'] else 0)))
        elif d<r['L']-.01: h=max(h,boden(x,z)+.05)
        return [x,h,z]
    k0=max(k for k in range(n) if rows[k]['g']==0); k1=next(k for k in range(n) if rows[k]['g']>=rows[k]['L'])
    for gras in (0,1):
        G=[]
        for k in (range(k0,n) if gras else range(0,k1+1)):
            r=rows[k]; m=min(r['g'],r['L']); p,q=(0,m) if gras else (m,r['L']); G.append([hoehe(k,p+(q-p)*b/NB) for b in range(NB+1)])
        if gras:
            for k,z in zip(range(k0,n),G):
                if rows[k]['g']>0 and rows[k]['g']<rows[k]['L']: z[-1]=hoehe(k,rows[k]['g']+1e-6)
        al=[v for z in G for v in z]; cx=sum(v[0] for v in al)/len(al); cz=sum(v[2] for v in al)/len(al); nn=math.ceil(a['hw']/75); m=math.ceil(a['hd']/75)
        o={'x':cx,'z':cz,'R':max(math.hypot(v[0]-cx,v[2]-cz) for v in al),'NA':len(G)-1,'NB':NB,'u0':a['hw']/nn,'v0':a['hd']/m,'gras':gras,'g':[round(c,4) for v in al for c in v]}
        if gras: o['c']=[c for v in al for c in farbe(v[0],v[2])]
        out.append(o)
json.dump({'flicken':out},open(D+'flicken.json','w'),separators=(',',':'))
