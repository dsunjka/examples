/* Prüfung der Aufgaben der „Zeitreise der Verben“ ohne Browser:  node tests/lint-zeit.js [Aufgaben je Stufe, Standard 300]
   Lädt Verbtabelle und Aufgabenlogik in einer Node-vm (kein Browser nötig), erzeugt je Fertigkeit und Stufe Aufgaben und prüft sie mit dem
   UNABHÄNGIGEN Löser aus tests/lib/zeit-pruefung.js (eigener Konjugator, eigene Satzanalyse): jede mögliche Antwort wird eingesetzt, es muss genau
   eine gültig sein. Außerdem: Lint, Wiederaufbau aus p, verschiedene Aufgaben je Stufe, Schwierigkeit steigt (Spearman ≥ 0,75, Rückgang ≤ 1, Spanne ≥ 2,5 – eigene Skala).
   Die Verbtabelle selbst prüft tests/lint-verben.js. Rückgabe 0 bei Erfolg, 1 bei Fehlern. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const props = require('./lib/zeit-props');

function load() {
  /* Zufallshelfer wie LT.util (js/core/util.js hängt am Browser und wird hier nicht geladen) */
  const util = {
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    chance: (p) => Math.random() < p,
    shuffle: (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  };
  const win = { LT: { util, k4: { MAX_LEVEL: 8 } } };
  const ctx = vm.createContext({ window: win, console });
  ['js/games/klasse4/verben-daten.js', 'js/games/klasse4/zeit-tasks.js'].forEach((f) => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  });
  return win.LT.k4.zeit;
}
if (require.main === module) {
  const N = Math.max(20, Number(process.argv[2] || 300));
  const Z = load();
  const res = props.analyse(props.collect(Z, N), N);
  console.log('Fertigkeit  Stufe  verschieden  Schwierigkeitsmaß (Mittel)  Arten');
  res.rows.forEach(([id, lv, d, m, k]) => console.log(`${id.padEnd(11)} ${String(lv).padStart(5)} ${String(d).padStart(12)} ${String(m).padStart(27)}  ${k}`));
  res.mono.forEach((m) => console.log(`${m.id}: Spearman ${m.rho}, größter Rückgang ${m.drop}, Spanne ${m.span}`));
  console.log(`Aufgaben je Fertigkeit: ${JSON.stringify(res.total)}`);
  if (res.bad.length) { console.log(`\n${res.bad.length} Fehler:`); res.bad.slice(0, 40).forEach((b) => console.log('  ✗ ' + b)); process.exit(1); }
  console.log('\nIn Ordnung.');
}
module.exports = { load };
