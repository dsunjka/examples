#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Satzglied-Werkstatt“ ohne Browser:
     node tests/lint-d5-satz.js [--n=1000] [--zeigen=3] [--nur=objekt]   # n Aufgaben je Fertigkeit und Stufe (Standard 300)
   --zeigen=K gibt je Fertigkeit und Stufe K Beispielaufgaben zum Gegenlesen aus. Code 1 bei Fehlern.
   Was geprüft wird: tests/lib/d5-satz-props.js, der eigene Satzprüfer: tests/lib/d5-satz-regeln.js.
   ========================================================================== */
const props = require('./lib/d5-satz-props');

const raw = (name) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : null; };
const show = Number(raw('zeigen') || 0), nur = raw('nur');
if (show) {
  const { G } = props.load();
  const def = G.stations['d5-satz'];
  def.skills.filter((s) => !nur || s.id.includes(nur)).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < show; i++) {
        const t = G.build(def, s.id, lv, (i + 1) * 7919 + lv);
        if (!t) continue;
        const wrong = G.types[t.type].wrong(t);
        console.log(`\n[${s.id} ${lv}] ${t.k}\n  Frage: ${t.q.replace(/\n/g, ' | ')}`
          + (t.units ? '\n  Satz:  ' + t.units.map((w, j) => w + ((t.komma || []).includes(j) ? ',' : '')).join(' ') + t.end : '')
          + (t.blocks ? '\n  Teile: ' + (t.start || t.blocks.map((b) => b.v)).map((v) => t.blocks.find((b) => b.v === v).text).join(' / ') : '')
          + (t.options ? '\n  Wahl:  ' + t.options.map((o) => o.text).join(' ; ') : '')
          + `\n  Lösung: ${G.types[t.type].solutionText(t).replace(/\n/g, ' | ')}\n  Tipp:  ${t.tip}\n  Weg:   ${t.sol}\n  Fehler ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else {
  const t0 = Date.now();
  const r = props(Number(raw('n') || 300));
  console.log(`${r.bad.length ? '✗' : '✓'} d5-satz: ${r.saetze} mögliche Sätze zerlegt, ${r.count} Aufgaben nachgerechnet (dazu ${r.lintCount} durch LT.gym.lint), ${r.folgen} Reihenfolgen geprüft (${r.gueltig} richtige), ${r.nulls} ohne Ergebnis, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('  Aufgabenarten: ' + r.kinds.join(', '));
  console.log('  nachgestellte Fehlerarten: ' + Object.entries(r.seen).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('  verschiedene Aufgaben (Datensätze) je Stufe 1 bis 8:');
  const by = {};
  r.rows.forEach(([s, , v, ids]) => { (by[s] = by[s] || []).push(`${v} (${ids})`); });
  Object.entries(by).forEach(([s, l]) => console.log(`    ${s}: ${l.join(', ')}`));
  r.bad.forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
