# blender -b -P packen.py : alle Autos in eine Datei für den Einbau, dazu Maße ins Spiel (Content/Daten/autos.json)
import json, numpy as np, os
H='D:/KazejimaUnreal/Werkzeug/autos/'; U='D:/KazejimaUnreal/'; S=json.load(open(H+'specs.json',encoding='utf-8')); D=json.load(open(U+'Werkzeug/stand_sicher/Quelle_vor_f24/autos.json',encoding='utf-8')); k2=json.load(open(U+'Export/kopf2.json',encoding='utf-8'))
FALSCH={}; B=bytearray(); N=[]; A={}
for id in S:
    z=np.load(H+f'roh/{id}.npz'); I=json.load(open(H+f'roh/{id}.json')); A[id]={}
    for n,t in I['netze'].items():
        o=dict(v=len(z[n+'.p']),i=len(z[n+'.ix']),teil=t)
        q={k:z[n+'.'+k] for k in('p','n','c','u','ix','u2') if n+'.'+k in z}; x=q['ix'].reshape(-1,3); p,nn=q['p'],q['n']; f=(np.cross(p[x[:,1]]-p[x[:,0]],p[x[:,2]]-p[x[:,0]])*nn[x].sum(1)).sum(1)<0
        if n[0]=='f': x=x.copy(); x[f]=x[f][:,[0,2,1]]; q['ix']=x.reshape(-1).astype(np.uint32)  # Drehsinn nach den Normalen
        elif f.mean()>.02: FALSCH[n.split('.',1)[1]]=max(FALSCH.get(n.split('.',1)[1],0),round(float(f.mean()),3))
        q['c']=(np.clip(q['c'],0,1)**2.2).astype(np.float32)  # Unreal speichert Eckfarben selbst schon gebogen
        for k in q: o[k]=len(B); B+=q[k].tobytes()
        A[id][n]=len(N); N.append(dict(o,name=f'{id}_{n.replace(".","_")}'))
    for a in D['autos']:
        if a['id']==id: a['kits']=I['kits']
ho=lambda id,n: A[id].get(n,-1)
aus=[]
for a in D['autos']:
    i=a['id']; aus.append(dict(id=i,kit=[ho(i,f'k{k}.{t}') for k in range(3) for t in('lack','zweit','teil','licht','heck','ap0.teil','ap1.teil','ap2.teil')],spoiler=[ho(i,f'sp{k}.{t}') for k in range(6) for t in('lack','teil')],felgen=[ho(i,f'f{k}') for k in range(6)]))
    for n in A[i]:
        if n.startswith('sp') and n.split('.')[1] not in('lack','teil'): print('Spoiler mit',i,n)
v=[]
for q in k2['autos']:
    i=q['id']; f=[k2['mats'][t['mat']]['farbe'] for t in q['teile']]; zw=f[1] if f[1]!=[1,1,1] and abs(f[1][2]-.9215818562755338)>1e-6 else f[0]; w=S[i].get('felge') or dict(c=[.09,.095,.1] if S[i].get('clad') else [.5,.52,.55]); r=json.load(open(H+f'roh/{i}.json'))['kits'][0]['rad']
    v.append(dict(id=i,lack=f[0],zweit=zw,felge=w['c'],lippe=w.get('lippe') or w['c'],teile=[ho(i,'k0.'+t) for t in('lack','zweit','teil','licht','heck','ap0.teil')]+[ho(i,'sp0.lack'),ho(i,'sp0.teil')],rad=ho(i,'f0'),x=r,rw=S[i]['rw'],zf=S[i]['zf'],zr=S[i]['zr'],sturz=S[i].get('sturz',0)))
def parken(ort):  # geparkte Autos der Karte: sechs Teile hintereinander (Lack, Zweitlack, Teile, Licht, Heck, Räder); welches Auto es ist, sagt der Radstand
    d=json.load(open(U+f'Export/{ort}kopf.json',encoding='utf-8')); T=d['teile']; b=np.memmap(U+f'Export/{ort}daten.bin',np.uint8,'r'); M=lambda t,k: np.frombuffer(b[int(t['x'])+64*k:int(t['x'])+64*k+64].tobytes(),np.float32).reshape(4,4).T; L=[]
    for i in range(len(T)-5):
        n=T[i].get('n'); 
        if not n or [t.get('n') for t in T[i:i+6]]!=[n]*5+[4*n] or T[i]['mat']!=T[i+1]['mat'] or not T[i]['ic']: continue
        A0=np.linalg.inv(M(T[i],0)); z=[(A0@M(T[i+5],k))[2,3] for k in(0,2)]; q=[x for x in S if abs(S[x]['zf']-z[0])<.004 and abs(S[x]['zr']-z[1])<.004]; assert len(q)==1,(i,z,q); w=S[q[0]].get('felge') or dict(c=[.09,.095,.1] if S[q[0]].get('clad') else [.5,.52,.55]); r=json.load(open(H+f'roh/{q[0]}.json'))['kits'][0]['rad']
        L.append(dict(i=i,n=n,id=q[0],teile=[ho(q[0],'k0.'+t) for t in('lack','zweit','teil','licht','heck')]+[ho(q[0],'f0')],felge=w['c'],lippe=w.get('lippe') or w['c'],x=r,rw=S[q[0]]['rw'],zf=S[q[0]]['zf'],zr=S[q[0]]['zr']))
    print('parken',ort,len(L),sum(l['n'] for l in L),sorted({l['id'] for l in L})); return L
json.dump(dict(netze=N,autos=aus,verkehr=v,parken=[parken(''),parken('miami/')]),open(U+'Export/autos.json','w')); open(U+'Export/autos.bin','wb').write(B); json.dump(D,open(U+'Content/Daten/autos.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':')); print('falsch herum',FALSCH); print('GEPACKT',len(N),'Netze',round(len(B)/1e6,1),'MB Dreiecke',sum(n['i'] for n in N)//3)
