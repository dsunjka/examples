/* Eigenständige Prüfung der Knobel-Labor-Aufgaben (ohne die ganze Suite):  node tests/lint-knobel.js [Aufgaben je Stufe, Standard 300]
   Läuft in Playwright (Chromium) gegen den lokalen Server. Ausgabe: Tabelle je Fertigkeit und Stufe, Fehler; Rückgabewert 1 bei Fehlern.
   Geprüft wird: genau eine Lösung (zweiter, unabhängiger Löser), Schwierigkeit steigt mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1), Lücken, Doppelte,
   Zeichnungen im Zeichenbereich, von Hand gerechnete Aufgaben, abgelehnte Unsinnsaufgaben, Rechtschreibung und Grammatik (siehe tests/lib/knobel-props.js). */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const N = Math.max(20, Number(process.argv[2] || 300));
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/opt/node-tools/node_modules/playwright').chromium; }
const serve = require('./lib/server');
const props = require('./lib/knobel-props');
const words = require('./lib/knobel-words');
(async () => {
  const { server, port } = await serve(ROOT);
  const browser = await chromium.launch();
  let code = 0;
  try {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/index.html?test`);
    await page.waitForFunction(() => window.LT && window.LT.k4 && window.LT.k4.kn && window.LT.k4.kn.SKILLS);
    const r = await page.evaluate(`(${props})(${N})`);
    console.log('Fertigkeit    Stufe  verschieden  Schwierigkeitsmaß (Mittel)  Arten');
    r.rows.forEach(([id, lv, d, m, k]) => console.log(`${id.padEnd(12)} ${String(lv).padStart(5)} ${String(d).padStart(12)} ${String(m).padStart(27)}  ${k}`));
    const bad = r.bad.slice();
    r.mono.forEach((m) => { console.log(`${m.id}: Spearman ${m.rho}, größter Rückgang ${m.drop}, Spanne ${m.span}`); if (m.rho < 0.75 || m.drop > 1 || m.span < 1.2) bad.push(`${m.id}: Schwierigkeit steigt nicht gleichmäßig (${JSON.stringify(m)})`); });
    console.log(`Aufgaben je Fertigkeit: ${JSON.stringify(r.total)}; Arten: ${JSON.stringify(r.extra.kinds)}; längste Lesezeit ${r.extra.readMax} s; Zeichnungen geprüft: ${r.extra.figs} ${JSON.stringify(r.extra.figForm)}; Texte geprüft: ${r.extra.corpus}`);
    const unknown = words.unknown(r.extra.vocab);
    if (unknown.length) bad.push('unbekannte Wörter (Rechtschreibung prüfen und in tests/lib/knobel-words.js aufnehmen): ' + unknown.join(', '));
    r.hand.forEach((v) => bad.push('von Hand gerechnet: ' + v));
    r.rejected.forEach((v) => bad.push('nicht abgelehnt: ' + v));
    r.rnd.forEach((v) => bad.push('Zeichnung: ' + v));
    r.spell.forEach((v) => bad.push('Schreibweise: ' + v));
    r.gaps.forEach((v) => bad.push('Lücke: ' + v));
    if (errs.length) { console.log('Seitenfehler:', errs.slice(0, 3).join(' | ')); code = 1; }
    if (bad.length) { console.log(`\n${bad.length} Fehler:`); 
      const grp = {}; bad.forEach((b) => { const k = b.replace(/\d+/g, '#').slice(0, 110); (grp[k] = grp[k] || []).push(b); });
      Object.keys(grp).slice(0, Number(process.env.KN_GROUPS || 30)).forEach((k) => console.log(`  ✗ (${grp[k].length}x) ${grp[k][0].slice(0, 300)}`)); code = 1; }
    else console.log('\nIn Ordnung.');
  } catch (e) { console.error(e); code = 1; } finally { await browser.close(); server.close(); }
  process.exit(code);
})();
