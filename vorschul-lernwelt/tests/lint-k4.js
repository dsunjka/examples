#!/usr/bin/env node
/* ==========================================================================
   Lint der Kopfrechen-Dojo-Aufgaben (js/games/klasse4/dojo-tasks.js), ohne den ganzen Testlauf:
     node tests/lint-k4.js [--n=300]      # Aufgaben je Fertigkeit und Stufe (Standard 300)
   Prüft je Fertigkeit und Stufe: Schema (LT.k4.lint.task), Lösung unabhängig nachgerechnet gleich der erzeugten,
   Wiederaufbau aus Art + Parametern, keine gleiche Frage direkt hintereinander, genug verschiedene Aufgaben (≥ 25),
   Beschreibung der acht Stufen. Beendet mit Code 1 bei Fehlern.
   ========================================================================== */
const path = require('path');
const { chromium } = require('playwright');
const serve = require('./lib/server');

const N = Number((process.argv.find((a) => a.startsWith('--n=')) || '--n=300').slice(4)) || 300;

(async () => {
  const { server, port } = await serve(path.resolve(__dirname, '..'));
  const browser = await chromium.launch();
  let code = 0;
  try {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/index.html?test`);
    await page.waitForFunction(() => window.LT && window.LT.k4 && window.LT.k4.dojo);
    const r = await page.evaluate((n) => {
      const K = window.LT.k4, D = K.dojo, rows = [], bad = [];
      for (const s of D.SKILLS) {
        const sk = K.lint.skill(s);
        if (sk.length) bad.push(`${s.id}: ${sk.join()}`);
        for (let lv = 1; lv <= 8; lv++) {
          const list = [], recent = [], seen = new Set();
          let small = 0;
          for (let i = 0; i < n; i++) {
            const t = K.fresh(() => D.gen(s.id, lv), recent, 3);
            list.push(t); seen.add(t.q);
            // [Einmaleins] ab Stufe 3 keine Faktoren 1, 2 und 10 (Stoff der 2. Klasse)
            if ((s.id === 'mal' || s.id === 'geteilt') && (lv === 3 || lv === 4)) {
              const f = s.id === 'mal' ? (t.k === 'gap' ? [t.p.a, t.p.c / t.p.a] : [t.p.a, t.p.b]) : [t.p.b, t.p.a / t.p.b / (lv === 4 ? 10 : 1)];
              if (f.some((x) => x < 3 || x > 9)) bad.push(`${s.id} Stufe ${lv}: [Einmaleins] Faktor nicht zwischen 3 und 9 – ${t.q}`);
              if (f.every((x) => x < 6)) small++;
            }
            const l = K.lint.task(t);
            if (l.length) { bad.push(`${s.id} Stufe ${lv}: ${l.join()} – ${t.q}`); continue; }
            const sol = D.solve(t);
            if (JSON.stringify(sol) !== JSON.stringify(t.a)) bad.push(`${s.id} Stufe ${lv}: Lösung ${JSON.stringify(t.a)} ≠ ${JSON.stringify(sol)} – ${t.q}`);
            const b = D.build(s.id, t.k, t.p);
            if (b.q !== t.q) bad.push(`${s.id} Stufe ${lv}: Wiederaufbau weicht ab – ${t.q}`);
          }
          const rep = K.lint.repeats(list);
          if (rep.length) bad.push(`${s.id} Stufe ${lv}: gleiche Frage direkt hintereinander (${rep.length}×)`);
          if ((s.id === 'mal' || s.id === 'geteilt') && (lv === 3 || lv === 4) && !small) bad.push(`${s.id} Stufe ${lv}: [Einmaleins] Aufgaben wie 4 · 4 kommen nicht mehr vor`);
          if (seen.size < 25) bad.push(`${s.id} Stufe ${lv}: nur ${seen.size} verschiedene Aufgaben`);
          rows.push([s.id, lv, seen.size, Math.round(list.reduce((a, t) => a + D.metric(t), 0) / list.length * 10) / 10]);
        }
      }
      return { rows, bad };
    }, N);
    console.log('Fertigkeit  Stufe  verschieden  Schwierigkeitsmaß (Mittel)');
    r.rows.forEach(([id, lv, d, m]) => console.log(`${id.padEnd(11)} ${String(lv).padStart(5)} ${String(d).padStart(12)} ${String(m).padStart(18)}`));
    if (errs.length) { console.log('Seitenfehler:', errs.slice(0, 3).join(' | ')); code = 1; }
    if (r.bad.length) { console.log(`\n${r.bad.length} Fehler:`); r.bad.slice(0, 30).forEach((b) => console.log('  ✗ ' + b)); code = 1; }
    else console.log(`\nIn Ordnung: ${r.rows.length * N} Aufgaben geprüft.`);
  } catch (e) {
    console.error(e);
    code = 1;
  } finally {
    await browser.close();
    server.close();
  }
  process.exit(code);
})();
