/* Menümusik „Sakura“: zwei ruhige Takte, danach 16 Takte Schleife mit Taiko. Gerechnet mit dem alten Klangbaukasten */
(async () => {
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await new Promise(r => setTimeout(r, 200));
  let t = await (await fetch('js/fx.js')).text(); t = t.slice(t.indexOf('const Snd = (() => {')); const er = (a, b) => { if (t.split(a).length < 2) throw 'fehlt ' + a; t = t.replace(a, b); };
  er('ac = new X()', 'ac = window.OFF'); er("ac.state !== 'running'", 'false'); er('setInterval(seq, 90)', '0'); er('while (seqT < ac.currentTime + .4)', 'while (seqT < window.DAUER)'); er(', out); mus = G(0, out)', ', ac.destination); mus = G(0, ac.destination)'); er('  return {\n    club(v)', '  return {\n    seq, ab(s, t) { step = s; seqT = t; }, club(v)');
  t = t.replace('const Snd =', 'return'); const bauen = new Function(t), sr = 32000, takt = 16 * 60 / 80 / 4, V = 2 * takt * sr, N = 18 * takt * sr, m = new Float32Array(N);
  const eins = async (von, n) => { window.DAUER = 1 + n * takt - .001; window.OFF = new OfflineAudioContext(1, Math.ceil((1 + n * takt + 4) * sr), sr); const S = bauen(); S.init(); S.ab(von * 16, 1); S.seq(); const f = (await OFF.startRendering()).getChannelData(0), a = Math.round((von * takt - 1) * sr); for (let i = 0; i < f.length; i++) { let k = a + i; if (k < 0) continue; if (von === 0) { if (k < V) m[k] += f[i]; } else { if (k >= N) k -= N - V; m[k] += f[i]; } } };
  for (const [a, n] of [[0, 2], [2, 4], [6, 4], [10, 4], [14, 4]]) await eins(a, n);
  let mx = 0; for (const v of m) mx = Math.max(mx, Math.abs(v)); await fetch('/tonsakura', { method: 'POST', body: JSON.stringify({ sakura: { vol: mx, schleife: V, d: Array.from(m, v => Math.round(v / mx * 32000)) } }) }); return JSON.stringify([mx, N, V]);
})().catch(e => 'FEHLER ' + (e && e.stack || e))
