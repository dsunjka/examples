/* Prüfung der Aufgaben der „Satz-Werkstatt“ ohne Browser:  node tests/lint-satz.js [Aufgaben je Stufe, Standard 300]
   Lädt Verbtabelle, Satzbausteine und Aufgabenlogik in einer Node-vm, erzeugt je Fertigkeit und Stufe Aufgaben und prüft sie mit dem
   UNABHÄNGIGEN Prüfer aus tests/lib/satz-regeln.js (eigene Wortliste, eigene Beugung, eigene Satzanalyse): jede Antwort wird aus dem fertigen Satz
   neu bestimmt und muss die einzige gültige sein. Außerdem: Lint, Wiederaufbau aus p, verschiedene Aufgaben je Stufe, Schwierigkeit steigt
   (Spearman ≥ 0,75, Rückgang ≤ 1, Spanne ≥ 2,5 – eigene Skala). Rückgang 0 bei Erfolg, 1 bei Fehlern.
   Mit dem Parameter --stat nur die Statistik ohne den unabhängigen Prüfer. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const props = require('./lib/satz-props');

function load() {
  const util = {
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    chance: (p) => Math.random() < p,
    shuffle: (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  };
  const win = { LT: { util, k4: { MAX_LEVEL: 8 } } };
  const ctx = vm.createContext({ window: win, console });
  ['js/games/klasse4/verben-daten.js', 'js/games/klasse4/satz-daten.js', 'js/games/klasse4/satz-tasks.js'].forEach((f) => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  });
  return win.LT.k4.satz;
}
/** Dazu die Bausteine und die Verbtabelle (für die Datenprüfung) */
function loadAll() {
  const G = load();
  return { G, SD: G.SD, VD: G.VD };
}
if (require.main === module) {
  const args = process.argv.slice(2);
  const stat = args.includes('--stat');
  const N = Math.max(20, Number(args.find((a) => /^\d+$/.test(a)) || 300));
  const G = load();
  const dataBad = require('./lib/satz-regeln').checkData(G.SD, G.VD);
  const col = props.collect(G, N);
  let res;
  if (stat) {
    const Module = require('module');
    const orig = Module._load;
    Module._load = function (req, ...r) { return /satz-regeln$/.test(req) ? { check: () => [] } : orig.call(this, req, ...r); };
    res = props.analyse(col, N);
  } else res = props.analyse(col, N);
  console.log('Fertigkeit  Stufe  verschieden  Schwierigkeitsmaß (Mittel)  Arten');
  res.rows.forEach(([id, lv, d, m, k]) => console.log(`${id.padEnd(11)} ${String(lv).padStart(5)} ${String(d).padStart(12)} ${String(m).padStart(27)}  ${k}`));
  res.mono.forEach((m) => console.log(`${m.id}: Spearman ${m.rho}, größter Rückgang ${m.drop}, Spanne ${m.span}`));
  console.log(`Aufgaben je Fertigkeit: ${JSON.stringify(res.total)}`);
  dataBad.forEach((b) => res.bad.push('Daten: ' + b));
  if (res.bad.length) { console.log(`\n${res.bad.length} Fehler:`); res.bad.slice(0, 40).forEach((b) => console.log('  ✗ ' + b)); process.exit(1); }
  console.log('\nIn Ordnung.');
}
module.exports = { load, loadAll };
