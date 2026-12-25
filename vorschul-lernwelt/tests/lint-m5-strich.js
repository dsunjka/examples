#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Plus und Minus“ ohne Browser:
     node tests/lint-m5-strich.js [--n=1000] [--zeigen=3]     # n Aufgaben je Fertigkeit und Stufe (Standard 500)
   --zeigen=K gibt je Fertigkeit und Stufe K Beispielaufgaben zum Gegenlesen aus. Code 1 bei Fehlern.
   Was geprüft wird: tests/lib/m5-strich-props.js.
   ========================================================================== */
const props = require('./lib/m5-strich-props');

const arg = (name, def) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? Number(a.slice(a.indexOf('=') + 1)) : def; };
const show = arg('zeigen', 0);
if (show) {
  const { G } = props.load();
  const def = G.stations['m5-strich'];
  def.skills.forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < show; i++) {
        const t = G.build(def, s.id, lv, (i + 1) * 7919 + lv);
        if (!t) continue;
        const wrong = G.types[t.type].wrong(t);
        console.log(`\n[${s.id} ${lv}] ${t.type}/${t.k}\n  Frage: ${t.q.replace(/\n/g, ' | ')}`
          + (t.options ? '\n  Wahl:  ' + t.options.map((o) => o.text).join(' ; ') : '')
          + `\n  Lösung: ${G.types[t.type].solutionText(t).replace(/\n/g, ' | ')}\n  Tipp:  ${t.tip}\n  Weg:   ${t.sol}\n  Fehler ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else {
  const t0 = Date.now();
  const r = props(arg('n', 500));
  console.log(`${r.bad.length ? '✗' : '✓'} m5-strich: ${r.count} Aufgaben nachgerechnet (dazu ${r.lintCount} durch LT.gym.lint), ${r.nulls} ohne Ergebnis, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('  Aufgabenarten: ' + r.kinds.join(', '));
  console.log('  nachgestellte Fehlerarten: ' + Object.entries(r.seen).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('  kleinste Vielfalt je Stufe (verschiedene Fragen): ' + Math.min(...r.rows.map((x) => x[2])));
  r.bad.forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
