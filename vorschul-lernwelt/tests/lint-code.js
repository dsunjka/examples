#!/usr/bin/env node
/* Code-Labor: Level-Lint und Eigenschaftstests der Spiellogik (ohne Browser).
   Aufruf: node tests/lint-code.js [--n=1000] [--quick]
   Läuft je Stufe in einem eigenen Kindprozess (die schweren Stufen brauchen etwa 1–3 Minuten). Ausgabe: Zeile je Prüfung; Ende ≠ 0 bei Fehlern. */
'use strict';
const { fork } = require('child_process');
const path = require('path');

const args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find((x) => x.indexOf('--' + k + '=') === 0); return a ? a.split('=')[1] : d; };
const N = Number(opt('n', 1000));
const QUICK = args.includes('--quick');

/** Eine Gruppe von Prüfungen (Name, Argumente) im Kindprozess ausführen. */
function jobs() {
  const J = [['campaign'], ['editModel'], ['mergeLaws'], ['progress']];
  for (let s = 1; s <= 8; s++) J.push(['gen', s, QUICK ? Math.min(N, 200) : N], ['sim', s, QUICK ? 20 : 50]);
  return J;
}

if (process.argv[2] === '--child') {
  const P = require('./lib/code-props');
  const [which, a, b] = JSON.parse(process.argv[3]);
  const out = which === 'gen' ? P.generated(a, b) : which === 'sim' ? P.simulator(a, b) : P[which]();
  process.send(out.map((r) => ({ name: r.name, ok: r.ok, reason: r.reason })));
  process.exit(0);
}

/** Alle Gruppen abarbeiten (höchstens `par` gleichzeitig). → Promise<Ergebnisse[]> */
function runAll(par) {
  const queue = jobs().map((j, i) => ({ j, i }));
  const results = [];
  let running = 0;
  return new Promise((resolve) => {
    const next = () => {
      if (!queue.length && !running) return resolve([].concat(...results));
      while (running < par && queue.length) {
        const { j, i } = queue.shift();
        running++;
        const c = fork(__filename, ['--child', JSON.stringify(j)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
        let got = null;
        c.on('message', (m) => { got = m; });
        c.on('exit', (code) => {
          running--;
          results[i] = got || [{ name: 'Gruppe ' + JSON.stringify(j), ok: false, reason: 'Kindprozess endete mit Code ' + code }];
          next();
        });
      }
    };
    next();
  });
}
module.exports = { runAll, jobs };

if (require.main === module) {
  const t0 = Date.now();
  runAll(Math.max(1, Number(opt('par', 3)))).then((all) => {
    let bad = 0;
    all.forEach((r) => { if (!r.ok) bad++; console.log((r.ok ? 'ok   ' : 'FAIL ') + r.name + (r.ok ? '' : '\n     ' + r.reason)); });
    console.log(`\n${all.length - bad}/${all.length} Prüfungen bestanden (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    process.exit(bad ? 1 : 0);
  });
}
