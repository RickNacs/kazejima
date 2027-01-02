// Kleiner Testserver nur auf diesem Computer: node netz.js <Ordner> [MB je Sekunde]
const http = require('http'), fs = require('fs'), path = require('path'), o = path.resolve(process.argv[2]), mb = +process.argv[3] || 0;
http.createServer((q, a) => { const w = decodeURIComponent(q.url.split('?')[0]), p = path.join(o, w); if (!p.startsWith(o) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { a.writeHead(404); a.end(); console.log('404', w); return; }
  const b = fs.readFileSync(p); console.log('200', w, b.length); a.writeHead(200, { 'Content-Length': b.length }); if (!mb) return a.end(b); let i = 0; const s = () => { if (i >= b.length) return a.end(); a.write(b.subarray(i, i += mb * 52428)); setTimeout(s, 50); }; s(); }).listen(47899, '127.0.0.1', () => console.log('bereit'));
