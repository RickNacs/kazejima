/* Restliche Werte: Neonröhren, Oni-Kennung, Scheunen */
(async () => {
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await new Promise(r => setTimeout(r, 200));
  const o = {}; for (const id of Cars.ORDER) { const m = Cars.build(id, '#ffffff', { neon: '#ffffff' }), S = Cars.SPECS[id], t = m.body.children.filter(q => q.geometry && q.geometry.type === 'BoxGeometry' && Math.abs(q.scale.x - .03) < 1e-6)[0]; o[id] = { rohr: [t.position.x, t.position.y, t.position.z, t.scale.z], quer: S.quer ? 1 : 0, arten: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, typeof v])) }; m.dispose(); }
  const s = JSON.stringify(o); await fetch('/restvier', { method: 'POST', body: s }); return s.slice(0, 900);
})().catch(e => 'FEHLER ' + (e && e.stack || e))
