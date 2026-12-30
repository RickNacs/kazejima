'use strict';
/* Fehler & Kritik: Fehler, Kritik, Ideen und Lob aufschreiben. Das Spiel verschickt selbst nichts:
   Der Spieler kopiert den Bericht (zum Beispiel für Discord) oder öffnet ihn fertig ausgefüllt auf GitHub. */
const Bericht = (() => {
  const SEITE = 'https://github.com/RickNacs/kazejima/issues', KEY = 'kazejima-berichte', MAX = 1000, LANG = 1900, ARTEN = [['fehler', 'Fehler', 'Was ist kaputt? Was hast du davor gemacht?'], ['kritik', 'Kritik', 'Was gefällt dir nicht? Wie wäre es besser?'], ['idee', 'Idee', 'Was fehlt dir im Spiel?'], ['lob', 'Lob', 'Was gefällt dir richtig gut?']];
  let A, box = null, art = 'fehler', seite = 'neu', feld, info, liste, kopf, neu, alt, senden, kopie, meldung, mT; let alte = []; try { const q = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(q)) alte = q.filter(b => b && typeof b.text === 'string' && typeof b.lage === 'string').slice(0, 20); } catch (e) { }
  const el = (t, text, k) => { const e = document.createElement(t); if (text) e.textContent = text; if (k) e.className = k; if (t === 'button') e.type = 'button'; return e; }, von = id => (ARTEN.find(a => a[0] === id) || ARTEN[0]);
  const kannOeffnen = () => !window.SpielApp || window.SpielExe >= 4; // ältere EXE-Dateien öffnen keine Internetseiten
  const ganz = b => `**${von(b.art)[1]}**\n${b.text}\n\n${b.lage}`;
  async function kopieren(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { const f = el('textarea'); f.value = t; f.style.cssText = 'position:fixed;opacity:0'; box.append(f); f.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (g) { } f.remove(); return ok; }
  }
  function sag(t) { meldung.textContent = t; clearTimeout(mT); mT = setTimeout(() => { meldung.textContent = ''; }, 7000); }
  function fertig() { const text = feld.value.trim(); if (text.length < 5) { sag('Schreib erst kurz auf, was los ist.'); feld.focus(); return null; } return { art, text, lage: A.lage(), t: Date.now() }; }
  function merken(b) { if (alte[0] && alte[0].text === b.text && alte[0].art === b.art) alte.shift(); alte.unshift(b); alte.length = Math.min(20, alte.length); speichern(); }
  const speichern = () => { try { localStorage.setItem(KEY, JSON.stringify(alte)); } catch (e) { } zeigReiter(); };
  function adresse(b, text) { const z = b.text.split('\n')[0]; return `${SEITE}/new?title=${encodeURIComponent(`${von(b.art)[1]}: ${z.length > 60 ? [...z].slice(0, 57).join('') + '…' : z}`)}&body=${encodeURIComponent(text)}`; }
  async function kopiert(b, neuer) { const ok = await kopieren(ganz(b)); if (!ok) return sag('Kopieren geht hier nicht. Markiere den Text und drück Strg + C.'); if (neuer) { merken(b); feld.value = ''; zaehlen(); } sag('Kopiert! Jetzt in Discord mit Strg + V einfügen.'); }
  async function github(b, neuer) { // sehr lange Adressen schneidet Windows ab, dann kommt der Text über die Zwischenablage mit
    let u = adresse(b, ganz(b)), extra = ''; if (u.length > LANG) { if (!await kopieren(ganz(b))) return sag('Der Text ist zu lang dafür. Bitte kürze ihn etwas.'); u = adresse(b, 'Bitte hier mit Strg + V einfügen.'); extra = ' Füge dort den Text mit Strg + V ein.'; }
    window.open(u, '_blank', 'noopener'); if (neuer) { merken(b); feld.value = ''; zaehlen(); } sag('GitHub geht im Browser auf.' + (extra || ' Drück dort auf den grünen Knopf.'));
  }
  const zaehlen = () => { info.textContent = `${feld.value.length} von ${MAX}`; };
  function zeigArt() { for (const b of kopf.children) b.setAttribute('aria-checked', b.dataset.v === art); feld.placeholder = von(art)[2]; }
  function zeigReiter() {
    for (const b of box.querySelector('#berReiter').children) b.setAttribute('aria-checked', b.dataset.v === seite); neu.hidden = seite !== 'neu'; alt.hidden = seite !== 'alt'; box.querySelector('#berReiter [data-v=alt]').textContent = `Schon geschrieben (${alte.length})`; liste.replaceChildren();
    if (!alte.length) liste.append(el('p', 'Hier steht später alles, was du geschrieben hast. Es bleibt auf diesem Computer.'));
    for (const b of alte) { const z = el('article'), h = el('header'), k = el('button', 'Kopieren', 'chip'), g = el('button', 'GitHub', 'chip'), w = el('button', 'Löschen', 'chip'), r = el('div', '', 'knoepfe'); h.append(el('b', von(b.art)[1], 'art ' + von(b.art)[0]), el('span', new Date(b.t || 0).toLocaleDateString('de-DE'))); k.addEventListener('click', () => kopiert(b)); g.addEventListener('click', () => github(b)); w.addEventListener('click', () => { alte = alte.filter(q => q !== b); speichern(); }); r.append(k); if (kannOeffnen()) r.append(g); r.append(w); z.append(h, el('p', b.text), r); liste.append(z); }
  }
  function wahl(id, name, L, fn) { const d = el('div', '', 'seg'); d.id = id; d.setAttribute('role', 'radiogroup'); d.setAttribute('aria-label', name); for (const [v, t] of L) { const b = el('button', t); b.dataset.v = v; b.setAttribute('role', 'radio'); b.addEventListener('click', () => fn(v)); d.append(b); } return d; }
  function bauen() {
    box = el('dialog', '', 'panel'); box.id = 'bericht'; box.setAttribute('aria-labelledby', 'berTitel'); const h = el('header'), t = el('h2', 'Fehler & Kritik schreiben'), ja = el('i', '意見箱', 'ja'), zuK = el('button', 'Schließen', 'weiss'); t.id = 'berTitel'; ja.lang = 'ja'; ja.setAttribute('aria-hidden', 'true'); h.append(t, ja);
    neu = el('div', '', 'seite'); alt = el('div', '', 'seite'); liste = alt; liste.id = 'berListe'; kopf = wahl('berArt', 'Art', ARTEN, v => { art = v; zeigArt(); }); feld = el('textarea'); feld.id = 'berText'; feld.maxLength = MAX; feld.setAttribute('aria-label', 'Dein Text'); feld.addEventListener('input', zaehlen); info = el('span', '', 'zaehler');
    const l = el('p', '', 'lage'); l.id = 'berLage'; kopie = el('button', 'Kopieren für Discord', 'haupt'); senden = el('button', 'Auf GitHub melden', 'blau2'); kopie.addEventListener('click', () => { const b = fertig(); if (b) kopiert(b, true); }); senden.addEventListener('click', () => { const b = fertig(); if (b) github(b, true); });
    const r = el('div', '', 'knopf'); r.append(kopie, senden); const hin = el('p', kannOeffnen() ? 'Für GitHub brauchst du ein Konto. Dort kann jeder deinen Text lesen, schreib also nichts Privates rein.' : 'Kopiere den Text und schick ihn uns auf Discord.', 'klein'); senden.hidden = !kannOeffnen(); neu.append(kopf, feld, info, l, r, hin); meldung = el('p', '', 'sag'); meldung.setAttribute('role', 'status');
    zuK.addEventListener('click', zu); box.append(h, wahl('berReiter', 'Bereich', [['neu', 'Schreiben'], ['alt', 'Schon geschrieben']], v => { seite = v; meldung.textContent = ''; zeigReiter(); }), neu, alt, meldung, zuK); for (const n of ['keydown', 'keyup']) box.addEventListener(n, e => e.stopPropagation()); document.body.append(box);
  }
  function auf() { if (!box) bauen(); seite = 'neu'; meldung.textContent = ''; zeigArt(); zeigReiter(); zaehlen(); box.querySelector('#berLage').textContent = A.lage(); if (!box.open) box.showModal(); feld.focus(); }
  function zu() { if (box && box.open) box.close(); }
  return { init(a) { A = a; }, auf, zu, adresse, get offen() { return !!(box && box.open); } };
})();
