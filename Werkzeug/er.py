# Hilfe: er(datei, (alt, neu), ...) ersetzt genau eine Stelle, sonst Abbruch
import sys
def er(d,*L):
    p='D:/KazejimaUnreal/Source/'+d; t=open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in t; t=t.replace('\r\n','\n')
    for i,(a,b) in enumerate(L):
        n=t.count(a)
        if n!=1: sys.exit(f'{d} Stelle {i}: {n} mal gefunden: {a[:90]}')
        t=t.replace(a,b)
    open(p,'w',encoding='utf-8',newline='').write(t.replace('\n','\r\n') if crlf else t); print(d,'ok',len(L))
