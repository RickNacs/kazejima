# Legt Autowerte, Schriften und das leere Kennzeichen für das fertige Spiel ab
import json, os
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); k=json.load(open(W+'/Export/kopf3.json',encoding='utf-8')); r=json.load(open(W+'/Export/rest4.json',encoding='utf-8')); b=open(W+'/Export/daten3.bin','rb'); Z=W+'/Content/Daten/'
A=[]
for a in k['autos']:
    q={n:a[n] for n in ('id','name','kanji','info','stats','fund','streif','panda','P','haube','felge','lippe')}; q['P']['quer']=r[a['id']]['quer']; q['rohr']=r[a['id']]['rohr']; q['kits']=[{n:t[n] for n in ('rad','schildV','schildH','rx','kF')} for t in a['kits']]; A.append(q)
json.dump({'autos':A,'tore':[[{n:t[n] for n in 'xyzs'} for t in h] for h in k['tore']]},open(Z+'autos.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
o=open(Z+'schrift.bin','wb'); z=[]; p=0
for q in k['zeichen']:
    q=list(q); n=q[4]*q[5]
    if n: b.seek(q[3]); o.write(b.read(n)); q[3]=p; p+=n
    z.append(q)
json.dump({'z':z},open(Z+'schrift.json','w'),separators=(',',':'))
t=k['tex'][k['kenn'][0]]; b.seek(t['off']); open(Z+'schild.bin','wb').write(b.read(t['w']*t['h']*4)); print(len(A),len(z),p)
