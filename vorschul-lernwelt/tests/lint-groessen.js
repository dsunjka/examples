/* Eigenständige Prüfung der Größen-Markt-Aufgaben (ohne die ganze Suite):  node tests/lint-groessen.js [Aufgaben je Stufe, Standard 300]
   Läuft in Playwright (Chromium) gegen den lokalen Server. Ausgabe: Tabelle je Fertigkeit und Stufe, Fehler; Rückgabewert 1 bei Fehlern. */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const N = Math.max(20, Number(process.argv[2] || 300));
let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/opt/node-tools/node_modules/playwright').chromium; }
const serve = require('./lib/server');
const props = require('./lib/groessen-props');
(async () => {
  const { server, port } = await serve(ROOT);
  const browser = await chromium.launch();
  let code = 0;
  try {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/index.html?test`);
    await page.waitForFunction(() => window.LT && window.LT.k4 && window.LT.k4.gr);
    const r = await page.evaluate(`(${props})(${N})`);
    console.log('Fertigkeit  Stufe  verschieden  Schwierigkeitsmaß (Mittel)  Arten');
    r.rows.forEach(([id, lv, d, m, k]) => console.log(`${id.padEnd(11)} ${String(lv).padStart(5)} ${String(d).padStart(12)} ${String(m).padStart(27)}  ${k}`));
    r.mono.forEach((m) => { console.log(`${m.id}: Spearman ${m.rho}, größter Rückgang ${m.drop}, Spanne ${m.span}`); if (m.rho < 0.75 || m.drop > 1 || m.span < 3) { r.bad.push(`${m.id}: Schwierigkeit steigt nicht gleichmäßig (${JSON.stringify(m)})`); } });
    console.log(`Aufgaben je Fertigkeit: ${JSON.stringify(r.total)}; Schätzaufgaben ${JSON.stringify(r.extra.estPerDim)}; Rundreisen Schreibweise ⇔ Lesen: ${r.trips}`);
    r.hand.forEach((v) => r.bad.push('von Hand gerechnet: ' + v));
    r.rejected.forEach((v) => r.bad.push('nicht abgelehnt: ' + v));
    r.trip.forEach((v) => r.bad.push('Rundreise: ' + v));
    r.estBad.forEach((v) => r.bad.push('Schätzliste: ' + v));
    if (errs.length) { console.log('Seitenfehler:', errs.slice(0, 3).join(' | ')); code = 1; }
    if (r.bad.length) { console.log(`\n${r.bad.length} Fehler:`); r.bad.slice(0, 30).forEach((b) => console.log('  ✗ ' + b)); code = 1; }
    else console.log('\nIn Ordnung.');
  } catch (e) { console.error(e); code = 1; } finally { await browser.close(); server.close(); }
  process.exit(code);
})();
