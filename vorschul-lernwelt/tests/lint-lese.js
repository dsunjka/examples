/* Prüfung der Aufgaben des „Lese-Labors“ ohne Browser:  node tests/lint-lese.js [Aufgaben je Frage, Standard 6]
   Lädt Texte und Aufgabenlogik in einer Node-vm, baut je Frage mehrere Aufgaben und prüft sie mit dem UNABHÄNGIGEN Prüfer aus
   tests/lib/lese-regeln.js (eigene Zerlegung, eigene Schlüsselwort-Tests, eigene Textsorten-Merkmale, Reime, Wortliste, Lesbarkeit):
   Belegstellen eindeutig, richtige Antwort durch die Belegstelle gedeckt, falsche Antworten nach dem Text nicht möglich, genau eine richtige Antwort,
   Antwortstellen und -längen gleichmäßig, Lesezeit unter 2,5 Minuten, Lesbarkeit steigt mit der Stufe (Spearman ≥ 0,75, Rückgang ≤ 1),
   Faktenblatt-Kennungen der Sachtexte im README. Mit --stat entfällt der Wortlisten-Test. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const props = require('./lib/lese-props');
const P = require('./lib/lese-regeln');

function load() {
  const util = {
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    chance: (p) => Math.random() < p,
    shuffle: (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  };
  const win = { LT: { util, k4: { MAX_LEVEL: 8 } } };
  const ctx = vm.createContext({ window: win, console });
  ['js/games/klasse4/lese-texte.js', 'js/games/klasse4/lese-expedition-daten.js', 'js/games/klasse4/lese-tasks.js'].forEach((f) => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  });
  return { G: win.LT.k4.lese, LD: win.LT.k4.ld };
}
/** Datenprüfung inkl. Wortliste und Faktenblatt (README) */
function dataCheck(LD, G) {
  const bad = P.checkData(LD, { known: P.loadKnown(), sorteUsed: new Set(G.TEXTS.filter((t) => G.sorteOk(t)).map((t) => t.id)) });
  let readme = '';
  try { readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8'); } catch (e) { readme = ''; }
  LD.TEXTS.filter((t) => t.sorte === 'sach').forEach((t) => { if (readme.indexOf('| ' + t.fakt + ' |') < 0) bad.push(`${t.id}: Faktenblatt ${t.fakt} fehlt im README`); });
  const used = G.TEXTS.filter((t) => G.sorteOk(t)).length;
  if (used < 40) bad.push(`nur ${used} Texte für Textsorten-Aufgaben geeignet`);
  G.TEXTS.forEach((t) => { if (!G.sorteOk(t) && !t.src.lang && !['sach-draisine', 'sach-kartoffel', 'sach-notruf'].includes(t.id)) bad.push(`${t.id}: für Textsorten-Aufgaben nicht eindeutig genug (Merkmale nicht erkannt)`); });
  return bad;
}
if (require.main === module) {
  const args = process.argv.slice(2);
  const N = Math.max(2, Number(args.find((a) => /^\d+$/.test(a)) || 6));
  const { G, LD } = load();
  const col = props.collect(G, N);
  const res = props.analyse(col, LD);
  dataCheck(LD, G).forEach((b) => res.bad.push('Daten: ' + b));
  console.log('Fertigkeit  Stufe  Fragen  Lesbarkeit(eigen)  Maß(Erzeuger)  Fenster');
  res.rows.forEach(([id, lv, d, m, mg, w]) => console.log(`${id.padEnd(10)} ${String(lv).padStart(5)} ${String(d).padStart(7)} ${String(m).padStart(18)} ${String(mg).padStart(14)} ${String(w).padStart(8)}`));
  res.mono.forEach((m) => console.log(`${m.id}: Spearman ${m.rho}, größter Rückgang ${m.drop}, Spanne ${m.span}`));
  console.log(`Aufgaben je Fertigkeit: ${JSON.stringify(res.total)}; Texte ${LD.TEXTS.length}, Fragen ${LD.TEXTS.reduce((a, t) => a + t.q.length, 0)} (von Hand) / ${G.items.length} (mit erzeugten); mittlere Abweichung Schätzung/Stufe ${res.dev}`);
  if (res.bad.length) { console.log(`\n${res.bad.length} Fehler:`); res.bad.slice(0, 60).forEach((b) => console.log('  ✗ ' + b)); process.exit(1); }
  console.log('\nIn Ordnung.');
}
module.exports = { load, dataCheck };
