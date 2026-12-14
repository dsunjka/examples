/* Eigenständige Prüfung der Rechen-Reporter-Aufgaben (ohne die ganze Suite):  node tests/lint-text.js [Aufgaben je Stufe, Standard 300]
   Läuft in Playwright (Chromium) gegen den lokalen Server. Ausgabe: Tabelle je Fertigkeit und Stufe, Fehler; Rückgabewert 1 bei Fehlern. */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const N = Math.max(20, Number(process.argv[2] || 300));
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/opt/node-tools/node_modules/playwright').chromium; }
const serve = require('./lib/server');
const props = require('./lib/text-props');
(async () => {
  const { server, port } = await serve(ROOT);
  const browser = await chromium.launch();
  let code = 0;
  try {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/index.html?test`);
    await page.waitForFunction(() => window.LT && window.LT.k4 && window.LT.k4.tx && window.LT.k4.tx.SKILLS);
    const r = await page.evaluate(`(${props})(${N})`);
    console.log('Fertigkeit    Stufe  verschieden  Schwierigkeitsmaß (Mittel)  Arten');
    r.rows.forEach(([id, lv, d, m, k]) => console.log(`${id.padEnd(12)} ${String(lv).padStart(5)} ${String(d).padStart(12)} ${String(m).padStart(27)}  ${k}`));
    const bad = r.bad.slice();
    r.mono.forEach((m) => { console.log(`${m.id}: Spearman ${m.rho}, größter Rückgang ${m.drop}, Spanne ${m.span}`); if (m.rho < 0.75 || m.drop > 1 || m.span < 1.2) bad.push(`${m.id}: Schwierigkeit steigt nicht gleichmäßig (${JSON.stringify(m)})`); });
    console.log(`Aufgaben je Fertigkeit: ${JSON.stringify(r.total)}; Arten: ${JSON.stringify(r.extra.kinds)}; längste Lesezeit ${r.extra.readMax} s; Zeichnungen zurückgelesen: ${r.extra.figs} ${JSON.stringify(r.extra.figForm)}; Texte geprüft: ${r.extra.corpus}`);
    r.hand.forEach((v) => bad.push('von Hand gerechnet: ' + v));
    r.rejected.forEach((v) => bad.push('nicht abgelehnt: ' + v));
    r.scn.forEach((v) => bad.push('Szene/Daten: ' + v));
    r.rnd.forEach((v) => bad.push('Zeichnung: ' + v));
    r.spell.forEach((v) => bad.push('Schreibweise: ' + v));
    if (errs.length) { console.log('Seitenfehler:', errs.slice(0, 3).join(' | ')); code = 1; }
    if (bad.length) { console.log(`\n${bad.length} Fehler:`); bad.slice(0, 30).forEach((b) => console.log('  ✗ ' + b)); code = 1; }
    else console.log('\nIn Ordnung.');
  } catch (e) { console.error(e); code = 1; } finally { await browser.close(); server.close(); }
  process.exit(code);
})();
