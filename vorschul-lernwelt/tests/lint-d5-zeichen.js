#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Zeichen-Setzer“ ohne Browser:
     node tests/lint-d5-zeichen.js [--n=1000] [--zeigen=3] [--fertigkeit=rede]   # n Aufgaben je Fertigkeit und Stufe (Standard 300)
   --zeigen=K gibt je Fertigkeit und Stufe K Beispielaufgaben zum Gegenlesen aus. Code 1 bei Fehlern.
   Was geprüft wird: tests/lib/d5-zeichen-props.js, der unabhängige Nachlöser: tests/lib/d5-zeichen-regeln.js.
   ========================================================================== */
const props = require('./lib/d5-zeichen-props');

const text = (name) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : ''; };
const show = Number(text('zeigen') || 0);
if (show) {
  const { G } = props.load();
  G.stations['d5-zeichen'].skills.filter((s) => s.id.includes(text('fertigkeit'))).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < show; i++) {
        const t = G.build('d5-zeichen', s.id, lv, (i + 1) * 7919 + lv);
        const ty = G.types[t.type], wrong = ty.wrong(t);
        console.log(`\n[${s.id} ${lv}] ${t.k} ${t.id}\n  Frage:  ${t.q.replace(/\n/g, ' | ')}` + (t.options ? '\n  Wahl:   ' + t.options.map((o) => o.text).join(' ; ') : '\n  Wörter: ' + t.words.join(' '))
          + `\n  Lösung: ${ty.solutionText(t).replace(/\n/g, ' | ')}\n  Tipp:   ${t.tip}\n  Weg:    ${t.sol}\n  Fehler ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else {
  const t0 = Date.now();
  const r = props(Number(text('n') || 300));
  console.log(`${r.bad.length ? '✗' : '✓'} d5-zeichen: ${r.daten} Dateneinträge und ${r.count} erzeugte Aufgaben nachgerechnet (dazu ${r.lintCount} durch LT.gym.lint), ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('  Aufgabenarten: ' + r.kinds.join(', '));
  console.log('  nachgestellte Fehlerarten: ' + Object.entries(r.seen).map(([k, v]) => `${k} ${v}`).join(', '));
  Array.from(new Set(r.rows.map((x) => x[0]))).forEach((s) => console.log(`  verschiedene Aufgaben ${s} (Stufe 1–8): ` + r.rows.filter((x) => x[0] === s).map((x) => x[2]).join(' ')));
  r.bad.forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
