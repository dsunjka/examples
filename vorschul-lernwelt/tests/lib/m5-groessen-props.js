/* ==========================================================================
   Größen-Markt 5: Eigenschaftstests über sehr viele erzeugte Aufgaben, ohne Browser (Node, vm). Nicht Teil der App.
   Lädt die echten Dateien des Stationsrahmens und der Station mit einem kleinen Ersatz für LT.util/LT.k4; im Erzeuger sind
   Math.random und Date gesperrt. Prüft:
     1. LT.gym.lint (Form, gleicher Startwert = gleiche Aufgabe, eigene Lösung angenommen, falsche abgelehnt und erklärt, Vielfalt),
        dabei rechnet der unabhängige Löser (m5-groessen-loeser.js, sieht nur das Sichtbare) jede Aufgabe nach.
     2. Jeder hinterlegte typische Fehler wird abgelehnt und bekommt genau seine Erklärung.
     3. Weitere falsche Antworten (Faktor 10, um 1 daneben, falsche Einheitenart) bekommen eine saubere Erklärung.
     4. Gleichwertige Angaben in anderer Einheit gelten, wenn die Einheit wählbar ist.
     5. Didaktik: keine Kommazahlen bei der Zeit, gemischte Angaben nur aus benachbarten Einheiten, der Lösungsweg nennt das Ergebnis.
   run({ n }) → { bad: [Text], count, rows, traps, solved, kinds }
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const L = require('./m5-groessen-loeser');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js', 'js/games/gym/m5-groessen-ui.js', 'js/games/gym/m5-groessen.js'];

function load() {
  const window = {};
  const sandbox = { window, console, BigInt, Intl };
  vm.createContext(sandbox);
  vm.runInContext('Math.random = () => { throw new Error("Math.random im Erzeuger"); }; Date = undefined;', sandbox);
  window.LT = {
    util: { el: () => { throw new Error('kein DOM'); }, rand: () => 1 },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f }));
  return window.LT.gym;
}

const NEIGHBOURS = ['km m', 'm cm', 'm dm', 'dm cm', 'cm mm', 'm mm', 'dm mm', 't kg', 'kg g', 'g mg', 'h min', 'min s', 'Tage h', 'Tag h', '€ ct'];

function run(o = {}) {
  const G = load(), n = o.n || 200;
  const Z = G.zahl;
  const def = G.stations['m5-groessen'];
  L.attach(G);
  const r = G.lint('m5-groessen', { n });
  const bad = r.bad.slice(0, 40);
  const kinds = {};
  let traps = 0, checked = 0;
  const fail = (t, at, msg) => { if (bad.length < 60) bad.push(`${at}: ${msg} – ${t.q}`); };
  const textOk = (s) => typeof s === 'string' && s.length >= 3 && s.length <= 500 && !/undefined|NaN|null|\[object|Infinity/.test(s);
  const fac = (u) => Z.unit(u).f;
  /** Antwort zu einem Wert (kleinste Einheit) in der Form, die das Feld annimmt; null, wenn nicht darstellbar */
  const givenFor = (t, v, unit) => {
    const g = t.gm;
    if (g.kind === 'zahl') return String(v);
    if (g.kind === 'uhr') return [String(Math.floor(v / 60)), String(v % 60)];
    if (t.fields) { const hi = Math.floor(v / g.weights[0]); const lo = (v - hi * g.weights[0]) / g.weights[1]; return Number.isInteger(lo) ? [String(hi), String(lo)] : null; }
    const u = unit || t.unit, d = Z.dec(Z.q(v, fac(u)));
    if (d === null || (g.kind === 'zeit' && d.includes(','))) return null;
    return d.replace(/\./g, '') + (t.units ? ' ' + u : '');
  };

  for (const s of def.skills) {
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < n; i++) {
        const seed = lv * 100003 + i * 7919 + 1, at = `${s.id} Stufe ${lv} Startwert ${seed}`;
        let t;
        try { t = G.build(def, s.id, lv, seed); } catch (e) { bad.push(at + ': ' + e.message); continue; }
        if (!t) continue;
        checked++;
        kinds[s.id + '/' + lv] = kinds[s.id + '/' + lv] || new Set();
        kinds[s.id + '/' + lv].add(t.type + ':' + t.k);
        const type = G.types[t.type];
        const wrongGiven = (given, want, label) => {
          const res = type.check(t, given);
          if (res.ok) { fail(t, at, `${label} wird angenommen: ${JSON.stringify(given)}`); return null; }
          const why = G.explain(t, res, given);
          if (!textOk(why)) fail(t, at, `${label}: Erklärung kaputt „${why}“`);
          if (want && why !== want) fail(t, at, `${label} ${JSON.stringify(given)}: erwartet „${want}“, bekommt „${why}“`);
          return why;
        };
        try {
          const texts = [t.q, t.tip, t.sol].concat(...(t.options || []).map((x) => (typeof x === 'object' ? [x.text, x.why || ''] : [x])));
          texts.forEach((x) => { if (/undefined|NaN|\[object|Infinity/.test(x)) fail(t, at, 'kaputter Text ' + x); });
          texts.forEach((x) => { if (/\d,\d+ (h|min|s|Tage?)\b/.test(x)) fail(t, at, 'Kommazahl bei der Zeit: ' + x); });
          // gemischte Angaben nur aus benachbarten Einheiten
          const all = texts.concat((t.items || []).map((x) => x.text), (t.left || []).map((x) => (x && x.text) || x), (t.right || []).map((x) => (x && x.text) || x));
          all.forEach((x) => {
            Array.from(String(x).matchAll(/\d (km|mm|cm|dm|mg|kg|ct|€|min|Tage|Tag|m|g|t|h|s) \d+(?:\.\d{3})* (km|mm|cm|dm|mg|kg|ct|€|min|m|g|t|h|s)(?![A-Za-zäöü])/g)).forEach((m) => {
              if (!NEIGHBOURS.includes(m[1] + ' ' + m[2])) fail(t, at, `keine sinnvolle gemischte Angabe „${m[0]}“`);
            });
          });

          if (t.type === 'input' && t.gm && t.gm.traps) {
            const g = t.gm;
            for (const [v, why] of g.traps) {
              const given = givenFor(t, v);
              if (given === null) continue;
              // bei zwei Feldern zählt zuerst die Summe: passt sie, ist es der richtige Wert
              traps++;
              wrongGiven(given, why, 'typischer Fehler');
            }
            // Faktor 10 und um eins daneben
            const base = t.fields ? 1 : g.kind === 'zahl' ? 1 : fac(t.unit);
            for (const v of [g.v * 10, g.v + base, g.v - base]) {
              if (v < 0 || v === g.v || !Number.isSafeInteger(v)) continue;
              const given = givenFor(t, v);
              if (given !== null) wrongGiven(given, null, 'falscher Wert');
            }
            if (t.units) {
              // jede gleichwertige Angabe gilt
              for (const u of t.units) {
                const same = givenFor(t, g.v, u);
                if (same !== null && same.replace(/\D/g, '').length <= 15 && !type.check(t, same).ok) fail(t, at, 'gleichwertige Angabe abgelehnt: ' + same);
              }
              const foreign = g.kind === 'laenge' ? 'kg' : 'm';
              wrongGiven('1 ' + foreign, null, 'falsche Einheitenart');
            }
            // der Lösungsweg nennt das Ergebnis
            if (g.kind === 'zahl') { if (!t.sol.replace(/\./g, '').includes(String(g.v))) fail(t, at, 'Lösungsweg ohne Ergebnis: ' + t.sol); }
            else if (g.kind === 'uhr') { if (!t.sol.includes(Math.floor(g.v / 60) + ':' + String(g.v % 60).padStart(2, '0'))) fail(t, at, 'Lösungsweg ohne Uhrzeit: ' + t.sol); }
            else if (!L.quantities(t.sol).some((x) => x.v === g.v)) fail(t, at, 'Lösungsweg ohne Ergebnis: ' + t.sol);
          }
          if (t.type === 'choice') {
            const a = [].concat(t.a).map(String);
            (t.options || []).forEach((x) => {
              if (a.includes(String(x.v))) return;
              traps++;
              wrongGiven(Array.isArray(t.a) ? [x.v] : x.v, x.why || null, 'falsche Auswahl');
              if (!x.why) fail(t, at, 'Auswahl ohne Erklärung: ' + x.text);
            });
          }
          if (t.type === 'match') {
            const right = type.wrong(t);
            traps++;
            const why = wrongGiven(right, null, 'falsche Zuordnung');
            if (why && !Object.values(t.why || {}).includes(why)) fail(t, at, 'Zuordnung ohne eigene Erklärung: ' + why);
          }
          if (t.type === 'order') {
            const g = [].concat(t.a).reverse();
            traps++;
            wrongGiven(g, null, 'umgekehrte Reihenfolge');
          }
          if (t.type === 'cloze') {
            t.gaps.forEach((gap, k) => gap.options.forEach((w) => {
              if (w === gap.a) return;
              const g = type.solution(t);
              g[k] = w;
              traps++;
              wrongGiven(g, gap.why, 'falsches Wort');
            }));
          }
          if (t.type === 'gm5-tabelle') {
            const right = type.solution(t);
            t.sol.length; // Pflichtfeld, Form prüft lint
            (t.gm && t.gm.traps ? t.gm.traps : []).forEach((list, k) => list.forEach(([v]) => {
              if (!Number.isSafeInteger(v) || v < 0 || String(v) === right[k]) return;
              const g = right.slice();
              g[k] = String(v);
              traps++;
              wrongGiven(g, null, 'typischer Tabellenfehler');
            }));
            for (let k = 0; k < right.length; k++) {
              const g = right.slice();
              g[k] = String(Number(right[k]) * 10 + 1);
              wrongGiven(g, null, 'falsches Tabellenfeld');
            }
          }
        } catch (e) { fail(t, at, e.message); }
      }
    }
  }
  // abgelöste Arten (Schätzen 5 bis 8 vor dem Rechenweg) bauen gespeicherte Fehlaufgaben weiter auf und bleiben lösbar
  const est = def.skills.find((s) => s.id === 'm5-groessen-schaetzen');
  ['zuordnen', 'einheit', 'rechnen', 'pruefen'].forEach((k, j) => {
    for (let i = 1; i <= 60; i++) {
      const at = `früher/${k} Startwert ${i * 7907}`;
      try {
        const t = G.build(def, est.id, 5 + j, i * 7907, { k }), again = G.build(def, est.id, 5 + j, i * 7907, Object.assign({ k }, t.p));
        if (t.k !== k) bad.push(`${at}: baut ${t.k}`);
        if (G.lintTask(t).length) fail(t, at, G.lintTask(t).join(', '));
        if (JSON.stringify(t) !== JSON.stringify(again)) fail(t, at, 'nicht wiederholbar');
        if (!G.check(t, L.solve(t)).ok) fail(t, at, 'Löser widerspricht');
      } catch (e) { bad.push(at + ': ' + e.message); }
    }
  });
  // Schätzen ab Stufe 5 verlangt eine Rechnung: keine Frage nach der Größe eines einzelnen Dings mehr
  [5, 6, 7, 8].forEach((lv) => {
    const old = (kinds[est.id + '/' + lv] ? Array.from(kinds[est.id + '/' + lv]) : []).filter((x) => /:(schaetzen|zuordnen|einheit|rechnen|pruefen)$/.test(x));
    if (old.length) bad.push(`Schätzen Stufe ${lv} zieht wieder ${old.join(', ')}`);
  });
  return { bad, count: r.count, checked, rows: r.rows, traps, kinds: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, Array.from(v)])) };
}

module.exports = { run, load };
