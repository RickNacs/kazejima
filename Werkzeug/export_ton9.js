/* Klubmusik vom Autotreffen, Auslöser der Kamera, Zeigen. Rechnet Musik, Motoren und Geräusche mit dem alten Klangbaukasten in Tondaten um */
(async () => {
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await new Promise(r => setTimeout(r, 200));
  let t = await (await fetch('js/fx.js')).text(); t = t.slice(t.indexOf('const Snd = (() => {')); const er = (a, b) => { if (t.split(a).length < 2) throw 'fehlt ' + a; t = t.replace(a, b); };
  er('ac = new X()', 'ac = window.OFF'); er("ac.state !== 'running'", 'false'); er('setInterval(seq, 90)', '0'); er('while (seqT < ac.currentTime + .4)', 'while (seqT < window.DAUER)'); er('mood = 0, want = 0;', 'mood = 0, want = 2;'); er(', out); mus = G(0, out)', ', ac.destination); mus = G(0, ac.destination)'); er('  return {\n    club(v)', '  return {\n    seq, engineBuf, ab(s, t) { step = s; seqT = t; }, club(v)'); if (!t.includes('seq, engineBuf')) throw 'return';
  t = t.replace('const Snd =', 'return'); const bauen = new Function(t); window.DAUER = 0;
  const o = {}, ab = (n, f) => { let mx = 0; for (const v of f) mx = Math.max(mx, Math.abs(v)); o[n] = { vol: mx, d: Array.from(f, v => Math.round(v / mx * 32000)) }; }, rendern = async (dauer, sr, fn) => { window.OFF = new OfflineAudioContext(1, Math.ceil(dauer * sr), sr); const S = bauen(); S.init(); fn(S); return (await OFF.startRendering()).getChannelData(0); };
  ab('knips', await rendern(.4, 32000, S => { S.setMusic(false); S.play.knips(); }));
  ab('goal', await rendern(2, 32000, S => { S.setMusic(false); S.play.goal(); }));
  // 32 Takte in Stücken zu 4 Takten, danach geht es von vorn los
  const sr = 32000, takt = 16 * 60 / 126 / 4, m = new Float32Array(Math.round(32 * takt * sr)), nr = Array.from({ length: 8 }, (_, i) => i), eins = async g => { window.DAUER = 1 + 4 * takt - .001; const f = await rendern(1 + 4 * takt + 3, sr, S => { S.ab(g * 64, 1); S.seq(); }), a = Math.round((g * 4 * takt - 1) * sr); for (let i = 0; i < f.length; i++) m[((a + i) % m.length + m.length) % m.length] += f[i]; };
  await Promise.all([0, 1, 2, 3].map(async () => { while (nr.length) await eins(nr.shift()); })); ab('klub', m);
  await fetch('/tonneun', { method: 'POST', body: JSON.stringify(o) }); return JSON.stringify(Object.entries(o).map(([k, v]) => [k, v.vol, v.d.length]));
})().catch(e => 'FEHLER ' + (e && e.stack || e))
