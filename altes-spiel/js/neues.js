'use strict';
/* Das ist neu: geht nach einem Update einmal auf. Bei jeder neuen Version oben einen Eintrag mit kurzen Sätzen ergänzen.
   n = Nummer, die man sieht (1.0.0, 1.1.0 …). v = laufende Zahl aus version.json, nur damit vergleicht die App, was neuer ist */
const NEUES = [
  { v: 24, n: '1.6.0', punkte: ['Es gibt jetzt eine große Karte mit Navi. Du öffnest sie mit K.', 'Klick auf die Karte, dann zeigen dir Pfeile auf der Straße den Weg zum Ziel.', 'Teleportieren geht nicht mehr. Klickst du auf einen Ort, stellt sich das Navi ein.', 'Nach der Werkstatt stehst du wieder da, wo du vorher warst.', 'Unter Fehler & Kritik schreiben kannst du uns sagen, was kaputt ist oder was dir fehlt.'] },
  { v: 23, n: '1.5.1', punkte: ['Das erste Auto heißt jetzt Sora. Dein Tuning und deine Farbe bleiben.', 'Beim Hako sitzt das Kennzeichen hinten jetzt über der Stoßstange.', 'Beim Flamingo steckt das Kennzeichen vorn nicht mehr in der Stoßstange.', 'Beim Kabuto sind die blauen Ecken im Lack weg.'] },
  { v: 22, n: '1.5.0', punkte: ['Es kann jetzt regnen. Dann sind Straßen und Gras nass und rutschig.', 'Beim Fahren wird es langsam Abend, Nacht und wieder Tag.', 'Die Autos kommen jetzt viel besser um schnelle Kurven.', 'Nachts gibt es ein Autotreffen mit Neonlicht und Musik.', 'Auf der Insel gibt es eine neue, enge Bergstrecke: den Momiji-Pass.', 'Der Oni ist ein neues Auto und geht besonders leicht quer.', 'Vier alte Autos sind in Scheunen und Garagen versteckt. Finde sie, dann kannst du sie fahren.', 'In jedem Rennen fährst du gegen deinen eigenen Geist.', 'In der Werkstatt gibt es Aufkleber: Muster, Nummern, Schriftzüge oder selbst gemalt.', 'Der Reifenrauch kann pink, blau oder grün sein. Teste ihn in der Werkstatt mit einem Burnout.', 'Mit B öffnest du den Fotomodus und speicherst Bilder.', 'Beim Laden siehst du jetzt beide Karten von oben.'] },
  { v: 21, n: '1.4.3', punkte: ['Das ist noch ein kleines Test-Update.', 'Am Spiel selbst ändert sich nichts.'] },
  { v: 20, n: '1.4.2', punkte: ['Beim Aktualisieren wird jetzt auch die EXE zuverlässig erneuert.', 'Ist deine EXE einmal zurückgeblieben, holt der Knopf Aktualisieren die neue nach.'] },
  { v: 19, n: '1.4.1', punkte: ['Das ist ein kleines Test-Update.', 'Siehst du diesen Text, hat das neue Aktualisieren geklappt.'] },
  { v: 18, n: '1.4.0', punkte: ['Rund um ganz Costa Brisa führt jetzt eine 13 Kilometer lange Driftstrecke.', 'Auf der Drift-Runde sammelst du Punkte für Bronze, Silber und Gold.', 'Drifte abwechselnd links und rechts, dann zählen die Punkte bis zu fünfmal so viel.', 'Du startest im Menü unter Rennen oder im pinken Kreis am Start mit E.', 'Beim Aktualisieren schließt sich das Spiel und öffnet sich mit der neuen EXE.'] },
  { v: 17, n: '1.3.1', punkte: ['Miami heißt jetzt Costa Brisa.', 'Am Strand stehen die riesigen Buchstaben mit dem neuen Namen.', 'Auch das Tor auf der Brücke, die Schilder und die Menüs zeigen den neuen Namen.', 'Deine Sterne und dein Spielstand bleiben erhalten.'] },
  { v: 16, n: '1.3.0', punkte: ['Eine über 4 Kilometer lange Brücke verbindet jetzt die Insel mit Miami.', 'Fahr durch das große Tor in der Mitte, dann geht es auf der anderen Karte weiter.', 'Auf der Insel sind die Türme rot, in Miami weiß mit pinkem Neon.', 'In der Pause gibt es die neuen Ziele Nach Miami und Zur Insel.', 'Auch auf der Brücke fahren andere Autos.', 'Unter niedrigen Brücken wächst kein Gras mehr durch die Straße.'] },
  { v: 15, n: '1.2.0', punkte: ['Es gibt eine zweite Karte: Miami. Sie ist dreimal so groß wie die Insel.', 'Im Hauptmenü und in der Pause wechselst du zwischen Insel und Miami.', 'Fahr am Ocean Drive entlang, durch Downtown, zum Hafen, zum Flughafen und in die Everglades.', 'Drei neue Rennstrecken: Palmenring, Miami-Runde und Ocean Drive.', 'In Miami sind 30 neue Sterne versteckt, und es gibt dort eigene Aufträge.', 'Jede Karte merkt sich, wo du zuletzt warst.'] },
  { v: 14, n: '1.1.0', punkte: ['Auf dem Gipfel steht jetzt ein großer goldener Windtempel.', 'Daneben findest du zwei Pagoden, steinerne Löwen und Kirschbäume.', 'Halte im goldenen Kreis und drück E, dann läutet die große Glocke.', 'Danach steigen Himmelslaternen auf. Nachts sieht das am schönsten aus.'] },
  { v: 13, n: '1.0.1', punkte: ['In jedem Kreis hältst du an und drückst E. Aufträge brichst du jetzt mit X ab.', 'Auf dem Kennzeichen steht jetzt der Name vom Auto. Du kannst es weiter selbst ändern.', 'In der Pause stehen jetzt die Tasten W A S D.', 'Auf allen Schildern steht jetzt Kazejima.'] },
  { v: 12, n: '1.0.0', punkte: ['Burnouts: Drück im Stand Gas und Bremse zusammen. Mit Lenken drehst du Kreise.', 'In der Stadt geben dir Leute Aufträge. Halte im gelben Kreis an.', 'Es gibt Fahrgäste, Pakete, heiße Suppe, Burnout-Shows und Blitzerfotos.', 'Nach zehn Aufträgen bekommst du den Lack Rosé-Gold.', 'Am Flugplatz steht ein neues Flugzeug.', 'Die Holzrampen sind nicht mehr von Gras bedeckt.', 'Die Pfeile auf den Rampen stehen nicht mehr über.', 'Versionen heißen jetzt 1.0.0, 1.1.0 und so weiter.'] },
  { v: 11, n: '0.11.0', punkte: ['Die Straßen haben jetzt richtige Kreuzungen.', 'An Rampen und Brücken wirst du nicht mehr hochgeschleudert.', 'Springen geht nur noch mit Anlauf über die Rampe.', 'Unter der großen Brücke kannst du durchfahren.', 'Alle Autos sind repariert: Kotflügel, Spiegel, Heck und Rücklichter.'] },
  { v: 10, n: '0.10.0', punkte: ['In der Stadt sind jetzt Leute unterwegs.', 'Sie gehen über Zebrastreifen, und der Verkehr hält für sie an.', 'Kommst du zu nah, springen sie zur Seite.', 'Hupst du langsam neben ihnen, winken sie dir zu.'] },
  { v: 9, n: '0.9.0', punkte: ['Nach jedem Update siehst du hier, was neu ist.', 'Hast du schon die neueste Version, zeigt der Knopf „Aktualisieren“ dir alle Neuigkeiten.'] },
  { v: 8, n: '0.8.0', punkte: ['Updates kommen jetzt über das Internet.', 'Auch deine Freunde bekommen sie über den Knopf „Aktualisieren“.'] },
  { v: 7, n: '0.7.0', punkte: ['Das Spiel heißt jetzt Kazejima.', 'Der neue Name steht auch am Berg und auf den Schildern.', 'Es läuft als App im eigenen Fenster.'] },
  { v: 6, n: '0.6.0', punkte: ['Der Leuchtturm hat echtes Licht.', 'Sein Strahl beleuchtet nachts die Insel.'] }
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
    for (const n of liste) { const u = el('ul'); for (const p of n.punkte) u.append(el('li', p)); inhalt.append(el('h3', 'Version ' + n.n), u); }
    if (window.SpielApp && !window.SpielExe) inhalt.prepend(...alteExe());
    inhalt.tabIndex = 0; ok.addEventListener('click', zu); box.replaceChildren(kopf, inhalt, ok); if (!box.open) box.showModal(); ok.focus(); inhalt.scrollTop = 0;
  }
  /* Bis 1.3.1 konnte die EXE sich nicht selbst erneuern. Einmal die neue herunterladen und öffnen, sie ersetzt die alte dann von allein */
  const LINK = 'https://github.com/RickNacs/kazejima/raw/main/Kazejima.exe';
  function alteExe() {
    const k = el('button', 'Link kopieren', 'chip'), t = el('p', 'Deine Kazejima.exe ist noch die alte. Kopiere den Link, füge ihn im Browser ein und öffne die geladene Datei. Lass das Spiel dabei offen: Die neue EXE ersetzt die alte von selbst.'), l = el('p', LINK); k.type = 'button'; l.style.cssText = 'user-select:text;-webkit-user-select:text;overflow-wrap:anywhere;font-weight:600';
    k.addEventListener('click', async () => { try { await navigator.clipboard.writeText(LINK); k.textContent = 'Kopiert!'; } catch (e) { getSelection().selectAllChildren(l); let ok = false; try { ok = document.execCommand('copy'); } catch (f) { } k.textContent = ok ? 'Kopiert!' : 'Bitte abschreiben'; } setTimeout(() => { k.textContent = 'Link kopieren'; }, 3000); });
    return [el('h3', 'Einmal neu herunterladen'), t, l, k];
  }
  function zu() { if (box && box.open) box.close(); }
  // Die App meldet nach dem Update die laufende Zahl, hier kommt die richtige Nummer hin
  document.addEventListener('DOMContentLoaded', () => { const t = document.getElementById('neuDa'); if (t) t.textContent = 'Aktualisiert auf Version ' + NEUES[0].n; });
  return {
    name: NEUES[0].n, nachUpdate() { try { localStorage.setItem(KEY, jetzt); } catch (e) { } const l = NEUES.filter(n => n.v > alt); alt = jetzt; if (!l.length) return; const t = document.getElementById('neuDa'); if (t) t.hidden = true; zeig(l, 'Das ist neu'); },
    alle() { zeig(NEUES, 'Alle Neuigkeiten'); }, zu, get offen() { return !!(box && box.open); }
  };
})();
