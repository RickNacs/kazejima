'use strict';
/* Das ist neu: geht nach einem Update einmal auf. Bei jeder neuen Version oben einen Eintrag mit kurzen Sätzen ergänzen. */
const NEUES = [
  { v: 11, punkte: ['Die Straßen haben jetzt richtige Kreuzungen.', 'An Rampen und Brücken wirst du nicht mehr hochgeschleudert.', 'Springen geht nur noch mit Anlauf über die Rampe.', 'Unter der großen Brücke kannst du durchfahren.', 'Alle Autos sind repariert: Kotflügel, Spiegel, Heck und Rücklichter.'] },
  { v: 10, punkte: ['In der Stadt sind jetzt Leute unterwegs.', 'Sie gehen über Zebrastreifen, und der Verkehr hält für sie an.', 'Kommst du zu nah, springen sie zur Seite.', 'Hupst du langsam neben ihnen, winken sie dir zu.'] },
  { v: 9, punkte: ['Nach jedem Update siehst du hier, was neu ist.', 'Hast du schon die neueste Version, zeigt der Knopf „Aktualisieren“ dir alle Neuigkeiten.'] },
  { v: 8, punkte: ['Updates kommen jetzt über das Internet.', 'Auch deine Freunde bekommen sie über den Knopf „Aktualisieren“.'] },
  { v: 7, punkte: ['Das Spiel heißt jetzt Kazejima.', 'Der neue Name steht auch am Berg und auf den Schildern.', 'Es läuft als App im eigenen Fenster.'] },
  { v: 6, punkte: ['Der Leuchtturm hat echtes Licht.', 'Sein Strahl beleuchtet nachts die Insel.'] }
];
const Neues = (() => {
  const KEY = 'kazejima-neues', jetzt = NEUES[0].v; let alt = jetzt, box;
  // Beim allerersten Spielen gibt es nichts Neues. Wer schon einen Spielstand hat, hat zuletzt Version 8 gespielt.
  try { alt = +localStorage.getItem(KEY) || (localStorage.getItem('vollgas-insel-v1') ? 8 : jetzt); } catch (e) { }
  const el = (t, text, cls) => { const e = document.createElement(t); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  function zeig(liste, titel) {
    if (!box) {
      box = el('dialog', '', 'panel'); box.id = 'neues'; box.setAttribute('aria-labelledby', 'neuesTitel'); document.body.append(box);
      for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => e.stopPropagation()); // Tasten sollen dahinter nichts auslösen
    }
    const kopf = el('header'), h = el('h2', titel), ja = el('i', '新着', 'ja'), inhalt = el('div', '', 'liste'), ok = el('button', 'Alles klar', 'haupt'); h.id = 'neuesTitel'; ja.lang = 'ja'; ja.setAttribute('aria-hidden', 'true'); kopf.append(h, ja);
    for (const n of liste) { const u = el('ul'); for (const p of n.punkte) u.append(el('li', p)); inhalt.append(el('h3', 'Version ' + n.v), u); }
    inhalt.tabIndex = 0; ok.addEventListener('click', zu); box.replaceChildren(kopf, inhalt, ok); if (!box.open) box.showModal(); ok.focus(); inhalt.scrollTop = 0;
  }
  function zu() { if (box && box.open) box.close(); }
  return {
    nachUpdate() { try { localStorage.setItem(KEY, jetzt); } catch (e) { } const l = NEUES.filter(n => n.v > alt); alt = jetzt; if (!l.length) return; const t = document.getElementById('neuDa'); if (t) t.hidden = true; zeig(l, 'Das ist neu'); },
    alle() { zeig(NEUES, 'Alle Neuigkeiten'); }, zu, get offen() { return !!(box && box.open); }
  };
})();
