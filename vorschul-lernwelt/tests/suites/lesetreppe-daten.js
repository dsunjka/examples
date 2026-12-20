/* ==========================================================================
   Lese-Treppe: Struktur und Zusammenhang der Daten (js/data/lesen-daten.js, AP1) ohne Browser.
   Die Wortregeln (Lauttreue, Graphem-Sätze, Mindestmengen …) prüft der unabhängige Lint (lesetreppe-lint.js);
   hier: Aufbau, Stufenfolge, Teilmengen, Schlüssel, Aufnahme-Zuordnung, Sätze, Elternhinweise.
   Aufruf: node tests/smoke.js --suite=data --job=lesetreppe-daten
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

function load() {
  const win = { LT: {} };
  win.window = win;
  const ctx = vm.createContext({ window: win, LT: win.LT, console });
  const f = path.join(__dirname, '..', '..', 'js', 'data', 'lesen-daten.js');
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: 'js/data/lesen-daten.js' });
  return win.LT.lesenDaten;
}

module.exports = async function lesetreppeDaten() {
  const out = [];
  const add = (n, ok, r) => out.push(res('Lese-Treppe Daten: ' + n, ok, r));
  const D = load();
  const ST = ['1', '2', '3', '4a', '4b', '5a', '5b', '6', '7a', '7b', '8a', '8b', '9', '10'];

  add('bisheriger Inhalt (guide, limits, ask, cards) bleibt erhalten', D.guide && D.limits && D.ask && D.cards);
  add('Stufenfolge STUFEN (14 Stufen) und STUFEN_INFO je Stufe', JSON.stringify(D.STUFEN) === JSON.stringify(ST) && ST.every((s) => D.STUFEN_INFO[s] && D.STUFEN_INFO[s].id === s));
  add('Graphem-Gruppen G1 bis G9 mit Reihenfolge', D.GRUPPEN.map((g) => g.id).join(',') === 'G1,G2,G3,G4,G5,G6,G7,G8,G9');
  const wo = D.woerter, si = D.silben, qu = D.quatschwoerter, sa = D.saetze;

  // Schlüssel
  const eindeutig = (liste, f) => { const s = new Set(); const d = []; liste.forEach((x) => { const k = f(x); if (s.has(k)) d.push(k); s.add(k); }); return d; };
  add('Wörter: Schlüssel je Stufe eindeutig', !eindeutig(wo, (w) => w.key + '@' + w.stufe).length, eindeutig(wo, (w) => w.key + '@' + w.stufe).join(' '));
  add('Silben: jede Silbe genau einmal (Heimatstufe, keine Kopien)', !eindeutig(si, (s) => s.key).length, eindeutig(si, (s) => s.key).join(' '));
  add('Material der Stufe 3 enthält ma mo la lo (aus Stufe 2), ohne dass sie doppelt in D.silben stehen', ['ma', 'mo', 'la', 'lo'].every((t) => D.helfer.material('3').silben.some((s) => s.text === t)));
  add('Quatschwörter: Schlüssel eindeutig, kein echtes Wort der Liste', !eindeutig(qu, (q) => q.key).length && !qu.some((q) => wo.some((w) => w.text.toLowerCase() === q.text.toLowerCase())));
  add('Sätze: Nummern fortlaufend, Schlüssel z:<nr>', sa.every((s, i) => s.nr === i + 1 && s.key === 'z:' + (i + 1)));
  add('Schlüsselformen g:/s:/w:/q:/z:', D.laute.every((x) => /^g:/.test(x.key)) && si.every((x) => /^s:/.test(x.key)) && wo.every((x) => /^w:/.test(x.key)) && qu.every((x) => /^q:/.test(x.key)));

  // Stufen: Material und Graphem-Gruppen
  const bad = [];
  ST.forEach((s) => {
    const i = D.STUFEN_INFO[s];
    if (!i.items || !i.erlaubt || !Array.isArray(i.gruppen)) bad.push(s + ' unvollständig');
  });
  add('Stufen-Info: items, erlaubt, gruppen vorhanden', !bad.length, bad.join(', '));
  add('Stufe 1b (Laut-Roboter) ausserhalb STUFEN, ≥ 15 Wörter', D.PODEST_1B && !D.STUFEN.includes('1b') && D.bild1b.length >= 15);
  add('Stufe 4b: 20 VK-Silben, davon 9 mit vorhandener Aufnahme', (() => { const v = si.filter((s) => s.stufe === '4b'); return v.length === 20 && v.filter((s) => !s.nurTandem).length === 9; })(), '');
  add('Stufe 4a: alle 20 KV-Silben im Material', D.STUFEN_INFO['4a'].items.silben.length === 20);

  // Teilmengen
  const tb = [];
  ST.forEach((s) => {
    const t = D.teilmengen[s], k = D.T1T2Keys[s];
    if (!t || !t.T1.length || t.T2.length <= t.T1.length) { tb.push(s + ': T1/T2'); return; }
    if (!t.T1.every((x) => t.T2.includes(x))) tb.push(s + ': T1 nicht in T2');
    if (!k || k.T1.length !== t.T1.length || k.T2.length !== t.T2.length) tb.push(s + ': Schlüssel ungleich');
  });
  add('Teilmengen T1 ⊂ T2 je Stufe (Texte und Schlüssel)', !tb.length, tb.join(', '));

  // Nachbesserung: schwere Wörter, Quatschsätze, nicht lauttreue Wörter
  const spaet = wo.filter((w) => w.spaet);
  add('Schwere Wörter (spaet) stehen zuletzt im Podest und nie in T1/T2', spaet.length >= 6 && ['7a', '7b'].every((st) => { const m = D.helfer.material(st).woerter; const i = m.findIndex((w) => w.spaet); return i < 0 || m.slice(i).every((w) => w.spaet); })
    && ST.every((st) => ['T1', 'T2'].every((k) => !D.teilmengen[st][k].some((t) => spaet.some((w) => w.stufe === st && w.text === t)))), spaet.map((w) => w.text).join(' '));
  add('Quatschsätze sind keine gewerteten Sätze', !D.quatschsaetze.some((q) => sa.some((s) => s.text.toLowerCase() === q.text.toLowerCase())));
  add('Stufe 6 ohne Mais und Marius, keine Namen mit abweichender Aussprache (Rene, Gina, Sam, Ramon), kein Delfin, Stuhl, Puzzle', !wo.some((w) => /^(Mais|Marius|Rene|Gina|Sam|Ramon|Delfin|Stuhl|Puzzle)$/.test(w.text)));
  add('Ananas ist auf der ersten Silbe betont', (wo.find((w) => w.text === 'Ananas') || {}).betonung === 0);

  // Sätze: nur bekannte Wörter
  const bekannt = new Set([].concat(wo.map((w) => w.text.toLowerCase()), D.blitz.map((b) => b.text.toLowerCase()), D.satzwoerter.map((w) => w.text.toLowerCase())));
  const unbekannt = [];
  sa.forEach((s) => s.woerter.forEach((w) => { if (!bekannt.has(w.toLowerCase())) unbekannt.push(s.nr + ':' + w); }));
  add('Sätze: alle Wörter sind lauttreu (Wortliste/Satzwörter) oder Blitzwörter', !unbekannt.length, unbekannt.slice(0, 6).join(' '));
  add('Sätze: 2 bis 5 Wörter, Punkt am Ende', sa.every((s) => s.anzahl >= 2 && s.anzahl <= 5 && /[.?!]$/.test(s.text)));
  add('Ja/Nein-Quatschsätze (Wahrheit gekennzeichnet)', D.quatschsaetze.length >= 8 && D.quatschsaetze.every((q) => typeof q.wahr === 'boolean'));

  // Aufnahmen
  add('Aufnahme-Tabelle D.audio vorhanden', D.audio && Object.keys(D.audio).length > 100);
  add('keine Geräte-Stimme: Silben/Wörter tragen nurTandem als Wahrheitswert', si.concat(wo, qu).every((x) => typeof x.nurTandem === 'boolean'));

  // Eltern- und Kernlogik-Daten
  add('Fehlerarten V K D E A T R S mit Elternhinweis', ['V', 'K', 'D', 'E', 'A', 'T', 'R', 'S'].every((a) => D.FEHLERARTEN[a] && D.FEHLERARTEN[a].hinweis));
  add('Coaching-Sätze (allgemein und je Art), SCHWELLEN, ABLENKER, SPERRLISTE', D.COACHING && D.COACHING.allgemein && D.COACHING.allgemein.length > 3 && D.SCHWELLEN && D.ABLENKER && D.SPERRLISTE && D.SPERRLISTE.woerter.length > 10);
  add('Bayern/Dialekt-Paare b|p d|t g|k ohne Fehlermeldung', ['b|p', 'd|t', 'g|k'].every((p) => D.FEHLERARTEN.dialektPaare && D.FEHLERARTEN.dialektPaare[p] && D.FEHLERARTEN.dialektPaare[p].meldung === false));
  add('keine Modellnamen in den Daten', !/claude|sonnet|opus|haiku/i.test(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'data', 'lesen-daten.js'), 'utf8')));
  return out;
};
