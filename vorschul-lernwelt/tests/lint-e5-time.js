#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Time Machine 5“ ohne Browser:
     node tests/lint-e5-time.js [--n=1000] [--zeigen=3] [--skill=e5-time-past] [--lv=8] [--zaehlen=4000] [--woerter]
   --n        Aufgaben je Fertigkeit und Stufe (Standard 400)
   --zeigen=K Beispielaufgaben zum Gegenlesen (--ab=N überspringt die ersten N)    --zaehlen=N verschiedene Aufgaben je Fertigkeit und Stufe unter N erzeugten
   --woerter  alle englischen Wörter der Datendateien, eines je Zeile (zum Gegenprüfen mit einer Rechtschreibprüfung)
   Code 1 bei Fehlern. Was geprüft wird: tests/lib/e5-time-props.js.
   ========================================================================== */
const props = require('./lib/e5-time-props');

const text = (name) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : null; };
const arg = (name, def) => (text(name) ? Number(text(name)) : def);
const show = arg('zeigen', 0);
if (process.argv.includes('--woerter')) console.log(props.woerter().join('\n'));
else if (show) {
  const { G } = props.load(), def = G.stations['e5-time'];
  def.skills.filter((s) => !text('skill') || s.id === text('skill')).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      if (arg('lv', lv) !== lv) continue;
      for (let i = 0; i < show; i++) {
        const t = G.build(def, s.id, lv, (i + 1 + arg('ab', 0)) * 7919 + lv);
        if (!t) continue;
        const ty = G.types[t.type], wrong = ty.wrong(t), zeile = (x) => String(x).replace(/\n/g, ' | ');
        const satz = t.saetze ? t.saetze.map((x) => x.map((c) => (c.falsch ? `*${c.w}*` : c.w) + c.p).join(' ')).join(' | ') : t.text || t.satz || '';
        console.log(`\n[${s.id} ${lv}] ${t.type}/${t.k}\n  Frage: ${zeile(t.q)}` + (t.vorher ? `\n  Vorher: ${t.vorher}` : '') + (satz ? `\n  Satz:  ${zeile(satz)}` : '') + (t.options ? '\n  Wahl:  ' + t.options.join(' ; ') : '') + (t.slots ? '\n  Teile: ' + t.slots.map((x) => x.opts.join('/')).join(' ; ') : '')
          + (t.tiles ? '\n  Karten: ' + t.tiles.map((x) => x.text).join(' ; ') : '') + `\n  Lösung: ${zeile(ty.solutionText(t))}\n  Tipp:  ${t.tip}\n  Weg:   ${t.sol}` + (t.wort ? `\n  Wort:  ${t.wort}` : '') + `\n  Fehler ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else if (arg('zaehlen', 0)) props.zaehlen(arg('zaehlen', 0)).forEach((r) => console.log(r.join('  ')));
else {
  const t0 = Date.now(), r = props(arg('n', 400));
  console.log(`${r.bad.length ? '✗' : '✓'} e5-time: ${r.count} Aufgaben unabhängig nachgeprüft (dazu ${r.lintCount} durch LT.gym.lint), ${r.fehler} falsche Antworten erklärt, ${r.ziele} verschiedene Verbformen mit typischen Fehlern, ${r.nulls} ohne Ergebnis, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('  Fehlerarten: ' + r.codes.join(', '));
  console.log('  Aufgabenarten: ' + r.kinds.join(', '));
  r.bad.slice(0, 200).forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
