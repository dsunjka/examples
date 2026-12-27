#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Wortarten-Sortierer“ ohne Browser:
     node tests/lint-d5-wort.js [--n=1000] [--zeigen=3] [--skill=d5-wort-verben] [--lv=8] [--zaehlen=4000] [--woerter]
   --n        Aufgaben je Fertigkeit und Stufe (Standard 400)
   --zeigen=K Beispielaufgaben zum Gegenlesen    --zaehlen=N verschiedene Aufgaben je Fertigkeit und Stufe unter N erzeugten
   --woerter  alle Wörter der Datendateien ausgeben, eines je Zeile (zum Gegenprüfen mit einer Rechtschreibprüfung)
   Code 1 bei Fehlern. Was geprüft wird: tests/lib/d5-wort-props.js.
   ========================================================================== */
const props = require('./lib/d5-wort-props');

const text = (name) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : null; };
const arg = (name, def) => (text(name) ? Number(text(name)) : def);
const show = arg('zeigen', 0);
if (process.argv.includes('--woerter')) console.log(props.woerter().join('\n'));
else if (show) {
  const { G } = props.load();
  const def = G.stations['d5-wort'];
  def.skills.filter((s) => !text('skill') || s.id === text('skill')).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      if (arg('lv', lv) !== lv) continue;
      for (let i = 0; i < show; i++) {
        const t = G.build(def, s.id, lv, (i + 1 + arg('ab', 0)) * 7919 + lv);
        if (!t) continue;
        const wrong = G.types[t.type].wrong(t);
        const wahl = (t.options || t.right || t.koerbe || t.bank || []).map((o) => o.text || o).join(' ; ');
        console.log(`\n[${s.id} ${lv}] ${t.type}/${t.k}\n  Frage: ${t.q.replace(/\n/g, ' | ')}` + (t.satz || t.text || t.muster ? `\n  Satz:  ${(t.satz || t.text || t.muster).replace(/\n/g, ' | ')}` : '')
          + (t.tokens ? '\n  Wörter: ' + t.tokens.map((x) => x.w + (x.p || '')).join(' ') : '') + (t.slots ? '\n  Teile: ' + t.slots.map((x) => x.label + ' ' + x.opts.join('/')).join(' ; ') : '')
          + (t.gaps && t.gaps[0].options ? '\n  Lücken: ' + t.gaps.map((x) => (x.options || []).join('/')).join(' ; ') : '') + (wahl ? '\n  Wahl:  ' + wahl : '')
          + `\n  Lösung: ${G.types[t.type].solutionText(t).replace(/\n/g, ' | ')}\n  Tipp:  ${t.tip}\n  Weg:   ${t.sol}\n  Fehler ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else if (arg('zaehlen', 0)) {
  props.zaehlen(arg('zaehlen', 0)).forEach((r) => console.log(r.join('  ')));
} else {
  const t0 = Date.now();
  const r = props(arg('n', 400));
  console.log(`${r.bad.length ? '✗' : '✓'} d5-wort: ${r.count} Aufgaben unabhängig nachgeprüft (dazu ${r.lintCount} durch LT.gym.lint), ${r.fehler} nachgestellte Fehler erklärt, ${r.nulls} ohne Ergebnis, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('  Aufgabenarten: ' + r.kinds.join(', '));
  r.bad.forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
