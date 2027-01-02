# Zerlegt das fertige Spiel in gepackte Stücke unter 45 MB und schreibt die Liste paket.txt für die Kazejima.exe
# python teilen.py <Ordner Fertig/Windows> <Ziel>   (Ziel/daten = Stücke, Ziel/paket.txt)
import sys, os, gzip, hashlib
from concurrent.futures import ThreadPoolExecutor
q, z = sys.argv[1:3]; d = os.path.join(z, 'daten'); os.makedirs(d, exist_ok=True); STUECK = 40 << 20
weg = lambda p: p != 'NOTICES.txt' and (p.endswith(('.pdb', '.txt')) or p.startswith('Kazejima/Saved') or '/' not in p or os.path.basename(p).startswith('VkLayer') or 'UEPrereq' in p)
alle = sorted(os.path.relpath(os.path.join(o, f), q).replace('\\', '/') for o, _, fs in os.walk(q) for f in fs); alle = [p for p in alle if not weg(p)]
def packen(b):
    g = gzip.compress(b, 9, mtime=0); h = hashlib.sha256(g).hexdigest(); n = h[:24] + '.kz'; p = os.path.join(d, n)
    if not os.path.exists(p): open(p, 'wb').write(g)
    return 't %d %s %s' % (len(g), h, n), len(g), n
zeilen = ['version ' + str(__import__('json').load(open(os.path.join(os.path.dirname(__file__), '../Content/Daten/neues.json'), encoding='utf-8'))[0]['v'])]; summe = roh = 0; da = set()
with ThreadPoolExecutor(6) as ex:
    for p in alle:
        b = open(os.path.join(q, p), 'rb').read(); roh += len(b); zeilen.append('d %d %s %s' % (len(b), hashlib.sha256(b).hexdigest(), p))
        for t, n, name in ex.map(packen, [b[i:i + STUECK] for i in range(0, len(b), STUECK)]): zeilen.append(t); summe += n; da.add(name)
vor = os.path.join(z, 'paket_hochgeladen.txt'); behalten = {x.split()[3] for x in open(vor, encoding='utf-8') if x.startswith('t ')} if os.path.exists(vor) else set() # vorige Fassung bleibt noch ein Mal ladbar
for n in os.listdir(d):
    if n not in da and n not in behalten and n.endswith('.kz'): os.remove(os.path.join(d, n)) # Stücke einer früheren Fassung
open(os.path.join(z, 'paket.txt'), 'w', encoding='utf-8', newline='\n').write('\n'.join(zeilen) + '\n'); print(len(alle), 'Dateien,', roh >> 20, 'MB, gepackt', summe >> 20, 'MB in', len(da), 'Stücken, größtes', max(os.path.getsize(os.path.join(d, n)) for n in da) >> 20, 'MB')
