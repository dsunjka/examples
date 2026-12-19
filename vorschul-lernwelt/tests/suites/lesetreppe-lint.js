/* ==========================================================================
   Lese-Treppe: Prüfung der Wortlisten (docs/LESEN-LERNEN-KONZEPT.md 4.10, 6.5, AP1) ohne Browser.
   Job (in checks.js eingetragen, Suite data):
     lesetreppe-lint   Selbsttest der unabhängigen Regeln (Positiv-/Negativbeispiele, Mutationsprobe) und Lint der Daten
                       aus js/data/lesen-daten.js (tests/lint-lesetreppe.js, tests/lib/lesetreppe-regeln.js)
   Aufruf: node tests/smoke.js --suite=data --job=lesetreppe-lint
   ========================================================================== */
const lint = require('../lint-lesetreppe');

const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

module.exports = async function lesetreppeLint() {
  const out = [];
  const bad = lint.selbsttest();
  out.push(res(`Lese-Treppe Lint: Selbsttest der Regeln (${lint.POSITIV.length} Positiv-, ${lint.NEGATIV.length} Negativbeispiele, Zerlegung, Klang, Ablenker, Sätze, Listenregeln)`, bad.length === 0, bad.slice(0, 5).join(' | ')));
  const r = await lint.lint(lint.load(), { streng: true });
  const n = r.stat && r.stat.anzahl;
  out.push(res(r.leer
    ? 'Lese-Treppe Lint: Wortlisten (noch keine Wortlisten in LT.lesenDaten, übersprungen)'
    : `Lese-Treppe Lint: ${n} Items der Wortlisten (Graphem-Sätze, Lauttreue, Silbenstruktur, Länge, e/r/b-d-g-Regeln, Sperrliste, Mindestmengen, Ablenker, Sätze, Aufnahme-Zuordnung)`,
  r.bad.length === 0, r.bad.slice(0, 5).join(' | ') + (r.bad.length > 5 ? ` … (${r.bad.length} Fehler)` : '')));
  // Prüfungen, die ins Leere laufen, sind selbst ein Fehler (Adapter liest Zerlegung, Betonung, Aufnahmen, Material der Daten wirklich)
  const g = r.geprueft || {};
  out.push(res(`Lese-Treppe Lint: nichts läuft ins Leere (Zerlegung ${g.zerlegung || 0}, Betonung ${g.betonung || 0}, Aufnahmen ${g.aufnahmen || 0} Items verglichen/geprüft)`,
    g.zerlegung > 200 && g.betonung > 50 && g.aufnahmen > 200, JSON.stringify(g)));
  return out;
};
