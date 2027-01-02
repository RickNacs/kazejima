# Legt Rennstrecken und die drei Renntöne für das fertige Spiel ab
import json, os, array, sys
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); KA='/miami' if 'miami' in sys.argv else ''; Z=W+'/Content/Daten'+KA+'/'; k=json.load(open(W+'/Export'+KA+'/kopf5.json',encoding='utf-8'))
json.dump({'strecken':k['strecken'],'drift':k['drift'],'col':[[c['g'],*c['o']] for c in k['gcol']]},open(Z+'strecken.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
if KA: sys.exit(print(len(k['strecken']),len(k['gcol'])))
t=json.load(open(W+'/Export/ton.json',encoding='utf-8')); b=bytearray(open(W+'/Export/ton.bin','rb').read())
for n,q in {**json.load(open(W+'/Export/ton6.json')),**json.load(open(W+'/Export/ton7.json')),**json.load(open(W+'/Export/ton9.json')),**json.load(open(W+'/Export/ton10.json'))}.items():
    t[n]={'off':len(b),'n':len(q['d']),'sr':32000,'vol':q['vol'],**({'schleife':q.get('schleife',0)} if n in('klub','sakura') else {})}; b+=array.array('h',q['d']).tobytes()
json.dump(t,open(Z+'ton.json','w'),separators=(',',':')); open(Z+'ton.bin','wb').write(b); print(len(k['strecken']),len(k['gcol']),list(t)[-3:],len(b))
