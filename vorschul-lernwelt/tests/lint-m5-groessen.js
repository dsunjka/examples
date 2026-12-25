#!/usr/bin/env node
/* Eigenschaftstests der Station Größen-Markt 5 ohne Browser:  node tests/lint-m5-groessen.js [--n=1000] [--arten]
   n = Aufgaben je Fertigkeit und Stufe (Standard 500). Was geprüft wird, steht in tests/lib/m5-groessen-props.js.
   Ob Fragen, Tipps und Lösungswege fachlich und sprachlich stimmen, prüft das NICHT. Code 1 bei Fehlern. */
const { run } = require('./lib/m5-groessen-props');

const arg = (name, def) => { const a = process.argv.find((x) => x === '--' + name || x.startsWith('--' + name + '=')); return !a ? def : a.includes('=') ? a.slice(a.indexOf('=') + 1) : true; };
const t0 = Date.now();
const r = run({ n: Number(arg('n', 500)) || 500 });
if (arg('arten', false)) Object.entries(r.kinds).forEach(([k, v]) => console.log(k.padEnd(28), v.join(' ')));
console.log(`${r.bad.length ? '✗' : '✓'} m5-groessen: ${r.checked} Aufgaben geprüft, ${r.traps} falsche Antworten mit Erklärung, kleinste Vielfalt je Stufe ${Math.min(...r.rows.map((x) => x[2]))} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
if (r.bad.length) { r.bad.slice(0, 60).forEach((b) => console.log('  - ' + b)); process.exit(1); }
