#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Words“ ohne Browser:
     node tests/lint-e5-words.js [--n=1000] [--zeigen=3 [--ab=50]] [--skill=e5-words-paare] [--lv=8] [--zaehlen=4000] [--woerter [--sprache=de]]
   --n        Aufgaben je Fertigkeit und Stufe (Standard 400)
   --zeigen=K Beispielaufgaben zum Gegenlesen    --zaehlen=N verschiedene Aufgaben je Fertigkeit und Stufe unter N erzeugten
   --woerter  alle Wörter der Datendateien ausgeben, eines je Zeile (zum Gegenprüfen mit einer Rechtschreibprüfung)
   Code 1 bei Fehlern. Was geprüft wird: tests/lib/e5-words-props.js.
   ========================================================================== */
const props = require('./lib/e5-words-props');

const text = (name) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : null; };
const arg = (name, def) => (text(name) ? Number(text(name)) : def);
const show = arg('zeigen', 0);
if (process.argv.includes('--woerter')) { const w = props.woerter(); console.log(w[text('sprache') || 'en'].join('\n')); }
else if (show) {
  const { G } = props.load();
  const def = G.stations['e5-words'];
  def.skills.filter((s) => !text('skill') || s.id === text('skill')).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      if (arg('lv', lv) !== lv) continue;
      for (let i = 0; i < show; i++) {
        const t = G.build(def, s.id, lv, (i + 1 + arg('ab', 0)) * 7919 + lv);
        if (!t) continue;
        const wrong = G.types[t.type].wrong(t);
        const wahl = (t.options || t.right || t.kacheln || t.worte || t.items || t.bank || []).map((o) => o.text || o.v || o).join(' ; ');
        console.log(`\n[${s.id} ${lv}] ${t.k}: ${t.q}` + (t.pic ? ' (Bild)' : '') + (t.zeig || []).map((z) => `\n  ${z.s}: ${z.t}`).join('') + (t.mitte ? `\n  Mitte: ${t.mitte}` : '') + (t.muster ? `\n  Satz: ${t.titel ? t.titel + ' | ' : ''}${t.muster}` : '')
          + (wahl ? '\n  Wahl: ' + wahl : '') + (t.bank ? '\n  Hilfe: ' + t.bank.join(' ; ') : '')
          + `\n  Lösung: ${G.types[t.type].solutionText(t).replace(/\n/g, ' | ')}` + (t.felder || [t.feld]).filter((f) => f && f.auch && f.auch.length).map((f) => '\n  auch: ' + f.auch.join(' ; ')).join('')
          + `\n  Tipp: ${t.tip}\n  Weg: ${t.sol}\n  Fehler ${JSON.stringify(wrong)}: ${G.explain(t, G.check(t, wrong), wrong)}`);
      }
    }
  });
} else if (arg('zaehlen', 0)) {
  props.zaehlen(arg('zaehlen', 0)).forEach((r) => console.log(r.join('  ')));
} else {
  const t0 = Date.now();
  const r = props(arg('n', 400));
  console.log(`${r.bad.length ? '✗' : '✓'} e5-words: ${r.count} Aufgaben unabhängig nachgeprüft (dazu ${r.lintCount} durch LT.gym.lint), ${r.fehler} nachgestellte Fehler erklärt, ${r.nulls} ohne Ergebnis, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('  Aufgabenarten: ' + r.kinds.join(', '));
  r.bad.forEach((b) => console.log('  - ' + b));
  process.exitCode = r.bad.length ? 1 : 0;
}
