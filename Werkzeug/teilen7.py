# Legt Straßennetz, Haltestellen, Orte und Blitzer für Navi und Aufträge ab
import json, os, sys
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for KA in ('','/miami'):
    k=json.load(open(W+'/Export'+KA+'/kopf7.json',encoding='utf-8')); json.dump(k,open(W+'/Content/Daten'+KA+'/auftrag.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    print(KA,{q:(len(v) if hasattr(v,'__len__') else v) for q,v in k.items()},len(k['netz']['x']),k['ziele'][:2] if isinstance(k['ziele'],list) else list(k['ziele'].items())[:2],k['orte'][:2])
