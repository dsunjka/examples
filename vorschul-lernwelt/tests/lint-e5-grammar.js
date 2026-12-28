#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Grammar Workshop“ ohne Browser:
     node tests/lint-e5-grammar.js [--n=1000] [--zeigen=3] [--skill=e5-grammar-verben] [--lv=8] [--zaehlen=4000] [--woerter [--sprache=de]]
   --n        Aufgaben je Fertigkeit und Stufe (Standard 400)
   --zeigen=K Beispielaufgaben zum Gegenlesen    --zaehlen=N verschiedene Aufgaben je Fertigkeit und Stufe unter N erzeugten
   --woerter  alle englischen (oder deutschen) Wörter der Datendateien ausgeben, eines je Zeile (zum Gegenprüfen mit einer Rechtschreibprüfung)
   Code 1 bei Fehlern. Was geprüft wird: tests/lib/e5-grammar-props.js.
   ========================================================================== */
const props = require('./lib/e5-grammar-props');

const text = (name) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : null; };
const arg = (name, def) => (text(name) ? Number(text(name)) : def);
const show = arg('zeigen', 0);
if (process.argv.includes('--woerter')) { const w = props.woerter(); console.log((text('sprache') === 'de' ? w.de : w.en).join('\n')); }
else if (show) {
  const { G } = props.load();
  const def = G.stations['e5-grammar'];
  def.skills.filter((s) => !text('skill') || s.id === text('skill')).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      if (arg('lv', lv) !== lv) continue;
      for (let i = 0; i < show; i++) {
        const t = G.build(def, s.id, lv, (i + 1 + arg('ab', 0)) * 7919 + lv);
        if (!t) continue;
        const wrong = G.types[t.type].wrong(t);
        const wahl = (t.options || t.steine || t.worte || t.right || []).map((o) => o.text || o).join(' ; ');
        console.log(`\n[${s.id} ${lv}] ${t.type}/${t.k} (${t.id || ''})\n  Frage: ${t.q.replace(/\n/g, ' | ')}` + (t.satz || t.text || t.muster ? `\n  Satz:  ${(t.satz || t.text || t.muster).replace(/\n/g, ' | ')}` : '')
          + (t.oben ? '\n  Oben:  ' + t.oben : '') + (t.de ? '\n  Deutsch: ' + t.de : '') + (t.bezug ? '\n  Bezug: ' + t.bezug : '') + (t.antwort ? '\n  Antwort: ' + t.antwort : '') + (t.neu ? '\n  Neu:   ' + t.neu : '') + (t.left ? '\n  Links: ' + t.left.join(' ; ') : '')
          + (t.gaps ? '\n  Lücken: ' + t.gaps.map((x) => `(${x.hint || ''}) ${x.a.join(' / ')}`).join(' ; ') : '') + (t.acc && t.acc.length > 1 ? '\n  Auch:  ' + t.acc.slice(0, 12).join(' ; ') : '') + (wahl ? '\n  Wahl:  ' + wahl : '')
          + `\n  Lösung: ${G.types[t.type].solutionText(t).replace(/\n/g, ' | ')}\n  Tipp:  ${t.tip}\n  Weg:   ${t.sol}\n  Fehler ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else if (arg('zaehlen', 0)) {
  props.zaehlen(arg('zaehlen', 0)).forEach((r) => console.log(r.join('  ')));
} else {
  const t0 = Date.now();
  const r = props(arg('n', 400));
  console.log(`${r.bad.length ? '✗' : '✓'} e5-grammar: ${r.count} Aufgaben unabhängig nachgeprüft (dazu ${r.lintCount} durch LT.gym.lint), ${r.fehler} nachgestellte Fehler erklärt, ${r.nulls} ohne Ergebnis, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('  Aufgabenarten: ' + r.kinds.join(', '));
  r.bad.forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
