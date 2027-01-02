# Legt Gras, Verkehr, Fußgänger und Ton für das fertige Spiel ab
import json, os, shutil, sys
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); KA='/miami' if 'miami' in sys.argv else ''; k=json.load(open(W+'/Export'+KA+'/kopf2.json',encoding='utf-8')); D=W+'/Content/Daten'+KA+'/'; b=open(W+'/Export'+KA+'/daten2.bin','rb')
g=k['gras']; b.seek(g['d']); open(D+'gras.bin','wb').write(b.read(g['n']*24))
json.dump({'gras':{q:g[q] for q in ('CS','felder','farben')},'karte':k['karte'],'leute':{**{q:v for q,v in k['leute'].items() if q!='arten'},'farben':[a['f'] for a in k['leute']['arten']]},'spuren':k['spuren'],'autos':[{q:a[q] for q in ('id','k','p','S','tief','ton')} for a in k['autos']] or json.load(open(W+'/Content/Daten/leben.json',encoding='utf-8'))['autos']},open(D+'leben.json','w',encoding='utf-8'),separators=(',',':'))
if not KA:
  for n in ('ton.json','ton.bin'): shutil.copy(W+'/Export/'+n,D+n)
print({n:os.path.getsize(D+n) for n in os.listdir(D)}); [print(i,m['art'],[round(x,2) for x in m['farbe']],m['rau'],m['met'],m['vc'],m['tex']) for i,m in enumerate(k['mats'])]
