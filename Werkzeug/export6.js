/* Drei Töne fürs Rennen: Ampel, Start, verloren */
(async () => {
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await new Promise(r => setTimeout(r, 200));
  let t = await (await fetch('js/fx.js')).text(); t = t.slice(t.indexOf('const Snd = (() => {')); const er = (a, b) => { if (t.split(a).length < 2) throw 'fehlt ' + a; t = t.replace(a, b); };
  er('ac = new X()', 'ac = window.OFF'); er("ac.state !== 'running'", 'false'); er('setInterval(seq, 90)', '0'); er('while (seqT < ac.currentTime + .4)', 'while (seqT < 0)'); er(', out); mus = G(0, out)', ', ac.destination); mus = G(0, ac.destination)'); t = t.replace('const Snd =', 'return'); const bauen = new Function(t), o = {};
  for (const [n, d, fn] of [['beep', .4, S => S.play.beep()], ['go', .8, S => S.play.go()], ['lose', 1.6, S => S.play.lose()]]) { window.OFF = new OfflineAudioContext(1, Math.ceil(d * 32000), 32000); const S = bauen(); S.init(); S.setMusic(false); fn(S); const f = (await OFF.startRendering()).getChannelData(0); let mx = 0; for (const v of f) mx = Math.max(mx, Math.abs(v)); o[n] = { vol: mx, rest: Math.abs(f[f.length - 1]), d: Array.from(f, v => Math.round(v / mx * 32000)) }; }
  await fetch('/tonsechs', { method: 'POST', body: JSON.stringify(o) }); return JSON.stringify(Object.entries(o).map(([k, v]) => [k, v.vol, v.rest]));
})().catch(e => 'FEHLER ' + (e && e.stack || e))
