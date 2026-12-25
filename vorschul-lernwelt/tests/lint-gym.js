#!/usr/bin/env node
/* ==========================================================================
   Prüfung der Stationen auf dem Stationsrahmen (js/games/gym/), ohne den ganzen Testlauf:
     node tests/lint-gym.js                                   # alle angemeldeten Stationen
     node tests/lint-gym.js --station=m5-zahlen [--n=200]     # eine Station, n Aufgaben je Fertigkeit und Stufe (Standard 100)
     node tests/lint-gym.js --datei=js/games/gym/m5-x.js      # Datei zusätzlich laden (noch nicht in index.html); mehrere mit Komma
     node tests/lint-gym.js --beispiel                        # die Beispiel-Station tests/lib/gym-beispiel.js
   Prüft je Aufgabe (LT.gym.lint): Form, gleicher Startwert = gleiche Aufgabe, eigene Lösung wird angenommen, der Löser (solve) der
   Station stimmt zu, eine falsche Antwort wird abgelehnt und hat eine Erklärung, je Stufe genug verschiedene Aufgaben. Code 1 bei Fehlern.
   Ob Fragen, Tipps und Lösungswege fachlich stimmen, prüft das NICHT: das muss ein Mensch lesen.
   ========================================================================== */
const path = require('path');
const { chromium } = require('playwright');
const serve = require('./lib/server');

const arg = (name, def) => { const a = process.argv.find((x) => x === '--' + name || x.startsWith('--' + name + '=')); return !a ? def : a.includes('=') ? a.slice(a.indexOf('=') + 1) : true; };
const ROOT = path.resolve(__dirname, '..');

(async () => {
  const { server, port } = await serve(ROOT);
  const browser = await chromium.launch();
  let code = 0;
  try {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/index.html?test`);
    await page.waitForFunction(() => window.LT && window.LT.gym && window.LT.gym.station);
    const files = String(arg('datei', '')).split(',').filter(Boolean);
    if (arg('beispiel', false)) files.push('tests/lib/gym-beispiel.js');
    for (const f of files) await page.addScriptTag({ path: path.resolve(ROOT, f) });
    const wanted = arg('station', '');
    const r = await page.evaluate(({ wanted, n }) => {
      const G = window.LT.gym;
      const ids = wanted ? String(wanted).split(',') : Object.keys(G.stations);
      return ids.map((id) => Object.assign({ id }, G.lint(id, { n })));
    }, { wanted, n: Number(arg('n', 100)) || 100 });
    if (!r.length) console.log('Keine Station angemeldet (mit --datei=… oder --beispiel laden).');
    r.forEach((s) => {
      console.log(`${s.bad.length ? '✗' : '✓'} ${s.id}: ${s.count} Aufgaben, verschiedene je Fertigkeit und Stufe: ${s.rows.map((x) => `${x[0]}/${x[1]}=${x[2]}`).join(' ')}`);
      if (s.bad.length) { code = 1; console.log(`  ${s.bad.length} Fehler:`); s.bad.slice(0, 30).forEach((b) => console.log('  - ' + b)); }
    });
    if (errs.length) { console.log('Seitenfehler:', errs.slice(0, 5).join(' | ')); code = 1; }
  } catch (e) {
    console.error(e);
    code = 1;
  } finally {
    await browser.close();
    server.close();
  }
  process.exit(code);
})();
