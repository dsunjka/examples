#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Wortarten und Fälle“ (Klasse 4) ohne Browser:
     node tests/lint-wort4.js [--n=1000] [--zeigen=6] [--skill=k4-wort-faelle] [--lv=4] [--ab=20] [--zaehlen=3000] [--woerter]
   --n        Aufgaben je Fertigkeit und Stufe (Standard 60)
   --zeigen=K Beispielaufgaben zum Gegenlesen    --zaehlen=N verschiedene Aufgaben je Fertigkeit und Stufe unter N erzeugten
   --woerter  alle Wörter der Datendatei, eines je Zeile (zum Gegenprüfen mit einer Rechtschreibprüfung)
   Code 1 bei Fehlern. Was geprüft wird: tests/lib/wort4-props.js.
   ========================================================================== */
const props = require('./lib/wort4-props');

const text = (name) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : null; };
const arg = (name, def) => (text(name) ? Number(text(name)) : def);
const show = arg('zeigen', 0);
if (process.argv.includes('--woerter')) console.log(props.woerter().join('\n'));
else if (show) {
  const { G, def } = props.load(), ein = (s) => String(s).replace(/\n/g, ' | ');
  def.skills.filter((s) => !text('skill') || s.id === text('skill')).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      if (arg('lv', lv) !== lv) continue;
      console.log(`\n=== ${s.title}, Stufe ${lv}: ${s.levels[lv - 1]}`);
      for (let i = 0; i < show; i++) {
        const t = G.build(def, s.id, lv, (i + 1 + arg('ab', 0)) * 7919 + lv);
        if (!t) continue;
        const wrong = G.types[t.type].wrong(t), wahl = (t.options || t.koerbe || t.bank || t.items || []).join(' ; ');
        const mitte = [t.satz || t.text || t.muster, t.tokens && t.tokens.map((x) => x.w + (x.p || '')).join(t.art === 'karten' ? ' ; ' : ' '), t.worte && t.worte.map((x) => x.text).join(' ; '), t.slots && t.slots.map((x) => x.label + ': ' + x.opts.join('/')).join(' ; '), t.gaps && t.gaps.map((x) => (x.options || [t.bank ? 'Speicher' : 'schreiben']).join('/')).join(' ; '), wahl && `(${wahl})`].filter(Boolean).map(ein).join('\n     ');
        console.log(`[${t.k}] ${ein(t.q)}\n     ${mitte}\n   L ${ein(G.types[t.type].solutionText(t))}\n   T ${t.tip}\n   W ${ein(t.sol)}\n   F ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else if (arg('zaehlen', 0)) props.zaehlen(arg('zaehlen', 0)).forEach((r) => console.log(r.join('  ')));
else {
  const t0 = Date.now(), r = props(arg('n', 60));
  console.log(`${r.bad.length ? '✗' : '✓'} k4-wort: ${r.count} Aufgaben unabhängig nachgeprüft (dazu ${r.lintCount} durch LT.gym.lint), ${r.beispiele} Beispiele aus dem Konzept, ${r.nulls} ohne Ergebnis, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  console.log('  Aufgabenarten: ' + r.arten.join(', '));
  r.bad.forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
