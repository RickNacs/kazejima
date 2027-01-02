# Asphaltflächen dort, wo die Ringstraße schräg auf einen Stadtplatz trifft -> Content/Daten/miami/flicken.json (gleiches Format wie "trichter")
import json,math,struct
D='D:/KazejimaUnreal/Content/Daten/miami/'; w=json.load(open(D+'welt.json',encoding='utf-8'))['welt']; N,C,HA=w['N'],w['CELL'],w['HALF']; H=struct.unpack('<%df'%(N*N),open(D+'hoehe.bin','rb').read())
def boden(x,z):
    gx,gz=(x+HA)/C,(z+HA)/C; i,j=int(gx),int(gz); u,v=gx-i,gz-j; k=j*N+i; a,b,c,d=H[k],H[k+1],H[k+N],H[k+N+1]
    return a+(b-a)*u+(c-a)*v if u+v<1 else d+(c-d)*(1-u)+(b-d)*(1-v)
R=next(r for r in w['roads'] if r['name']=='ring'); A={a['id']:a for a in w['AREAS']}; out=[]
def drin(a,x,z): return abs(x-a['x'])<a['hw'] and abs(z-a['z'])<a['hd']
sm=lambda t:t*t*(3-2*t)
for name,s,von,ri in (('beach',-1,436,-1),('beach',-1,779,1),('downtown',1,172,1)):
    a=A[name]; rows=[]; i=von
    while True:
        i0=math.floor(i); f=i-i0; V=lambda k:R[k][i0]*(1-f)+R[k][i0+1]*f; y=V('y'); nx,nz=V('tz')*s,-V('tx')*s; l=math.hypot(nx,nz); nx/=l; nz/=l; e=R['w']/2-.03; x0,z0=V('x')+nx*e,V('z')+nz*e
        g=0
        while not drin(a,x0+nx*g,z0+nz*g) and g<30: g+=.05
        if g>(.5 if von==779 else 2.6): break
        L=g+1.2+3.2*max(0,y-a['h'])
        while L<g+7 and any(boden(x0+nx*(L+q*.5),z0+nz*(L+q*.5))>a['h']-.03 for q in range(0,4)): L+=.25
        rows.append((i,x0,z0,nx,nz,y+.062,g,L)); i=round((i+ri/3)*3)/3
        if len(rows)>150: break
    # Anfang wegschneiden, solange nichts übersteht; Breite glätten
    print(name,von,'->',i,'Reihen',len(rows),'Breite',[round(r[7],1) for r in rows[::4]],'Hoehe',[round(r[5]-a['h'],2) for r in rows[::4]],'Luecke',[round(r[6],1) for r in rows[::4]])
    Ls=[r[7] for r in rows]
    for _ in range(6): Ls=[max(Ls[k],sum(Ls[max(0,k-1):k+2])/len(Ls[max(0,k-1):k+2])) for k in range(len(Ls))]
    NB=24; G=[]
    for r,L in zip(rows,Ls): G.append([[r[1]+r[3]*L*b/NB,r[5]+(a['h']+.015-r[5])*sm(b/NB),r[2]+r[4]*L*b/NB] for b in range(NB+1)])
    NA=len(G)-1
    for it in range(30):
        for p in range(NA+1):
            for b in range(1,NB+1):
                q=G[p][b]; q[1]=max(q[1],boden(q[0],q[2])+.07 if b<NB else a['h']+.005)
        if it<29:
            T=[[v[1] for v in z] for z in G]
            for p in range(NA+1):
                for b in range(1,NB):
                    o=[T[p][b-1],T[p][b+1]]+([T[p-1][b]] if p else [])+([T[p+1][b]] if p<NA else []); G[p][b][1]=(T[p][b]+sum(o)/len(o))/2
    al=[v for z in G for v in z]; cx=sum(v[0] for v in al)/len(al); cz=sum(v[2] for v in al)/len(al); n=math.ceil(a['hw']/75); m=math.ceil(a['hd']/75)
    st=max(abs(G[p][b+1][1]-G[p][b][1])/(Ls[p]/NB) for p in range(NA+1) for b in range(NB) if Ls[p]>2.5); print('  steilste Stelle %.2f'%st, 'nach', round(cx),round(cz))
    out.append({'x':cx,'z':cz,'R':max(math.hypot(v[0]-cx,v[2]-cz) for v in al),'NA':NA,'NB':NB,'u0':a['hw']/n,'v0':a['hd']/m,'g':[round(c,4) for v in al for c in v]})
json.dump({'flicken':out},open(D+'flicken.json','w'),separators=(',',':'))
