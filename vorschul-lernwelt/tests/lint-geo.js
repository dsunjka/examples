#!/usr/bin/env node
/* ==========================================================================
   Eigenschaftsprüfung der Station „Geometrie“ (Klasse 4) ohne Browser:
     node tests/lint-geo.js [--n=300]                        # n Aufgaben je Fertigkeit und Stufe (Standard 60)
     node tests/lint-geo.js --zeigen=3 [--nur=geobau]        # Beispielaufgaben zum Gegenlesen, Zeichnungen als Text
   Code 1 bei Fehlern. Was geprüft wird: tests/lib/geo-props.js; unabhängiger Prüfer: tests/lib/geo-regeln.js.
   ========================================================================== */
'use strict';
const props = require('./lib/geo-props');
const X = require('./lib/geo-regeln');

const arg = (name, def) => { const a = process.argv.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(a.indexOf('=') + 1) : def; };
/** Zeichnung als kurzer Text */
function bild(svg) {
  if (!svg) return '';
  if (/data-seite/.test(svg)) return 'Würfel ' + JSON.stringify(X.wuerfel(svg));
  if (/geo-oben/.test(svg)) return 'Bau ' + X.bau(svg).map((z) => z.join('')).join('/');
  if (/geo-zahl/.test(svg)) return 'Plan ' + X.plan(svg).map((z) => z.join('')).join('/');
  if (/geo-von-/.test(svg)) return 'zwei Ansichten';
  if (/geo-saeule/.test(svg)) return 'Ansicht ' + X.saeulen(svg).join('');
  const f = X.felder(svg), v = X.vielecke(svg), l = X.linien(svg, 'geo-(?:vorgabe|gerade|achse)');
  if (f.length && f.every((p) => p.every(Number.isInteger))) {
    const t = X.feldTexte(svg), b = Math.max(...f.map((p) => p[0])) + 1, h = Math.max(...f.map((p) => p[1])) + 1;
    return Array.from({ length: h }, (_, y) => Array.from({ length: b }, (__, x) => { const i = f.findIndex((p) => p[0] === x && p[1] === y); return i < 0 ? '.' : t[i] || '#'; }).join('')).join('/');
  }
  return (v.map((P) => 'Vieleck ' + P.map((p) => p.join(',')).join(' ')).concat(l.map((s) => 'Linie ' + s.map((p) => p.map((x) => (x / 40).toFixed(1)).join(',')).join(' '))).join(' | ')) || 'Zeichnung';
}

const show = Number(arg('zeigen', 0));
if (show) {
  const { G, def } = props.load(), nur = arg('nur', '');
  def.skills.filter((s) => !nur || nur.split(',').includes(s.id)).forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < show; i++) {
      const t = G.build(def, s.id, lv, (i + 1) * 7919 + lv), T = G.types[t.type], falsch = T.wrong(t), gitter = {};
      ['spalten', 'zeilen', 'fest', 'achse', 'achsen', 'vorgabe', 'geraden', 'punkte', 'start', 'regel'].forEach((k) => { if (t[k] !== undefined) gitter[k] = t[k]; });
      console.log(`\n[${s.id} ${lv}] ${t.type}/${t.k}\n  Frage:  ${t.q.replace(/\n/g, ' | ')}`
        + (t.pic ? '\n  Bild:   ' + bild(t.pic) : '') + (t.svg ? '\n  Tippen: ' + bild(t.svg) : '') + (t.regel ? '\n  Gitter: ' + JSON.stringify(gitter) : '')
        + (t.options || []).map((o) => `\n  ${[].concat(t.a).includes(o.v) ? '+' : '-'} ${o.svg ? o.v + ': ' + bild(o.svg) : o.text}${o.why ? '   (' + o.why + ')' : ''}`).join('')
        + `\n  Lösung: ${t.regel ? JSON.stringify(t.solution) : T.solutionText(t)}\n  Tipp:   ${t.tip}\n  Weg:    ${t.sol}\n  Fehler ${JSON.stringify(falsch)}: ${G.explain(t, G.check(t, falsch), falsch)}`);
    }
  });
} else {
  const t0 = Date.now(), n = Number(arg('n', 60)), r = props(n), kleinste = r.zeilen.length ? Math.min(...r.zeilen.map((z) => z[2])) : 0;
  console.log(`${r.bad.length ? '✗' : '✓'} geo: ${r.count} Aufgaben und ${r.eingaben} veränderte Eingaben nachgerechnet, ${r.beispiele} feste Beispiele, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log(`  Kern: ${r.zahl.sechslinge} Sechslinge (${r.zahl.netze} Netze) in ${r.zahl.lagen} Lagen, ${r.zahl.bilder} Schrägbilder, ${r.zahl.achsen} Zufallsvielecke`);
  console.log(`  Aufgabenarten (${Object.keys(r.arten).length}): ` + Object.keys(r.arten).join(', '));
  console.log(`  verschiedene Aufgaben je Fertigkeit und Stufe: mindestens ${kleinste}`);
  r.bad.slice(0, 60).forEach((b) => console.log('  - ' + b));
  if (r.bad.length > 60) console.log(`  … und ${r.bad.length - 60} weitere`);
  process.exitCode = r.bad.length ? 1 : 0;
}
