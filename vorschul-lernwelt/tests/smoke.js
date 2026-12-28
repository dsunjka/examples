#!/usr/bin/env node
/* ==========================================================================
   Automatische Tests der Lernwelt.

   Aufruf (im Ordner vorschul-lernwelt):
     node tests/smoke.js                      # alles (parallel)
     node tests/smoke.js --suite=games,data   # nur bestimmte Suiten
     node tests/smoke.js --game=zaehlen,reime # nur bestimmte Spiele (Suite games)
     node tests/smoke.js --level=1            # nur Stufe 1
     node tests/smoke.js --suite=storage --job=profiles  # nur eine Prüfung einer Suite (Name wie im Bericht)
     node tests/smoke.js --repeat=3           # jede Stufe mehrfach (Zufallsdaten!)
     node tests/smoke.js --workers=6          # Anzahl paralleler Browser-Seiten
     node tests/smoke.js --real               # echte Mausklicks statt Klicks im Seitenkontext (langsamer)
     node tests/smoke.js --shots=/tmp/shots   # Screenshots je Spiel/Stufe (setzt --real)
     node tests/smoke.js --json=ergebnis.json # Ergebnisse als JSON
     node tests/smoke.js --tempo=1            # ohne Zeitraffer (Standard: 6-fach, siehe tests/lib/tempo.js)
     node tests/smoke.js --zeiten             # Laufzeiten je Prüfung in tests/lib/zeiten.json festhalten (lange zuerst)

   Zeitraffer: Die meiste Zeit warten die Prüfungen auf Animationen und Rückmeldungen. Deshalb läuft die Uhr der App im Test
   schneller; Reihenfolge und Verhältnis der Zeiten bleiben gleich. Prüfungen, die echte Zeit brauchen, tragen `tempo: 1`.
   Zweiter Versuch: Was scheitert, läuft am Ende noch einmal allein und in echter Zeit. Nur wenn es wieder scheitert, zählt es als
   Fehler; sonst steht es unter „Erst im zweiten Versuch bestanden“ (abschalten mit --kein-zweiter).

   Suiten: games (jedes Spiel auf jeder Stufe), app (Menüs, Reise, Kino,
   Forscherbuch, Elternbereich), data, unit, storage, klasse4 (Lesekind: Lernstufe,
   Passwort, Zeit, Dojo, Sammeln, Malen, Code-Labor, Zahlen-Zeppelin, Fehlerfahnder,
   Zeitreise der Verben, Forscherwelt, Größen-Markt, Spaltenrechner, Bruch-Bäckerei, Rechen-Reporter, Knobel-Labor, Satz-Werkstatt, Lese-Labor, Kartenmeister, Fahrrad-Profi, English Corner, Layout iPad/iPhone; die Jobs der Spiele einzeln:
   --suite=klasse4 --job=zeppelin-logik,fehler-spielen,zeit-layout2,forscher-welt,groessen-logik,spalten-logik,brueche-logik,text-logik,knobel-logik,lese-logik,atlas-logik,rad-spielen,english-welt …), embed, layout, voice,
   3d (3D-Welt mit ?test&3d=1, siehe tests/suites/checks.js), gym (Stationsrahmen Klasse 5 bis 7: Eingabe, Aufgabentypen, Runde, Layout;
   Jobs gym-logik, gym-spielen, gym-layout0 … 6, siehe tests/suites/gym.js; dazu die Stationen der Klasse 5: gym-zahlen-…,
   m5-strich-…, gym-m5-groessen-…, d5-wort-…, d5-satz-…, d5-recht-…, d5-zeichen-…,
   e5-words-…, e5-grammar-…, e5-time-… mit denselben Teilen). Die Einbindung der Klasse 5 (Insel, Auswahl, Elternschalter) prüft
   --suite=unit --job=klasse5 (tests/suites/klasse5.js).
   --app wird noch akzeptiert (alter Aufruf).

   Chromium läuft mit SwiftShader (WebGL ohne Grafikkarte), damit die
   3D-Welt auch auf Servern ohne GPU geprüft werden kann.

   Funktionsweise: Die App läuft mit ?test. Dann markiert ctx.choices die
   richtige Kachel mit [data-test-correct]; Spiele mit eigener Bedienung
   markieren selbst oder registrieren einen Auto-Löser (ctx.testSolve).
   ========================================================================== */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require('playwright');
const serve = require('./lib/server');
const tempo = require('./lib/tempo');
const checks = require('./suites/checks');
const appSuite = require('./suites/app');

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v === undefined ? true : v];
  })
);
const ROOT = path.resolve(__dirname, '..');
const TIMEOUT = Number(args.timeout || 45000);
const ALL_SUITES = ['games', 'app', 'data', 'unit', 'storage', 'klasse4', 'gym', 'embed', 'layout', 'voice', '3d', 'schrift'];
const suites = args.suite ? String(args.suite).split(',') : args.game || args.level ? ['games'].concat(args.app ? ['app'] : []) : ALL_SUITES;
const REAL = !!(args.real || args.shots);
const WORKERS = Math.max(1, Number(args.workers || Math.min(6, Math.max(2, os.cpus().length))));
const VIEW = { width: Number(args.w || 1180), height: Number(args.h || 820) };

const TEMPO = Math.max(1, Number(args.tempo || 6));
const ZEITEN = path.join(__dirname, 'lib', 'zeiten.json');
const zeiten = (() => { try { return JSON.parse(fs.readFileSync(ZEITEN, 'utf8')); } catch (e) { return {}; } })();
const dauer = {}; // gemessene Sekunden je Prüfung

const t00 = Date.now();
const fmt = (ms) => (ms / 1000).toFixed(1) + ' s';

(async () => {
  const { server, port } = await serve(ROOT, { '/__host.html': () => checks.hostPage(port) });
  const url = (p, host = 'localhost') => `http://${host}:${port}${p}`;
  const URL = url('/index.html?test');
  // WebGL per Software (SwiftShader) – für die Suite 3d; schadet den anderen Suiten nicht
  const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const browser = await launch(); // je Arbeiter ein eigener Browser: Der Grafikprozess ist einfädig und würde sonst alle aufhalten

  /* Fehler pro Seite sammeln */
  const watch = (page, errors) => {
    page.on('pageerror', (e) => errors.push({ type: 'pageerror', text: String(e && e.stack ? e.stack : e) }));
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') errors.push({ type: 'console.' + m.type(), text: m.text() });
    });
    page.on('requestfailed', (r) => { if (!/\.mp4($|\?)/.test(r.url())) errors.push({ type: 'requestfailed', text: r.url() + ' ' + ((r.failure() && r.failure().errorText) || '') }); });
    page.on('response', (r) => { if (r.status() >= 400 && !/favicon|sw\.js/.test(r.url())) errors.push({ type: 'http ' + r.status(), text: r.url() }); });
  };
  // Leistungshinweise des Software-Grafiktreibers (z. B. „GPU stall due to ReadPixels“) sind keine App-Fehler
  const relevant = (errs) => errs.filter((e) => !/favicon|sw\.js|ERR_ABORTED/.test(e.text) && !/GL Driver Message \(OpenGL, Performance/.test(e.text));

  /* Spiele ermitteln */
  let games = [];
  if (suites.includes('games')) {
    const ctx = await browser.newContext({ viewport: VIEW });
    const p = await ctx.newPage();
    await p.goto(URL);
    await p.waitForFunction(() => window.LT && window.LT.test && window.LT.games);
    const all = await p.evaluate(() => window.LT.gameOrder.map((id) => ({ id, levels: window.LT.games[id].levels })));
    await ctx.close();
    const wanted = args.game ? String(args.game).split(',') : null;
    games = wanted ? all.filter((g) => wanted.includes(g.id)) : all;
    if (wanted) {
      const missing = wanted.filter((w) => !all.find((g) => g.id === w));
      if (missing.length) console.log('⚠️  Nicht registriert:', missing.join(', '));
    }
  }
  if (args.shots) fs.mkdirSync(args.shots, { recursive: true });

  /* Aufgabenliste: lange Prüfungen zuerst, dann die Spiele (gleichmäßig verteilt) */
  const queue = [];
  if (suites.includes('app')) queue.push({ kind: 'check', suite: 'app', name: 'app', run: null });
  for (const j of checks.jobs(suites)) if (!args.job || String(args.job).split(',').includes(j.name)) queue.push(Object.assign({ kind: 'check' }, j));
  // Lange Prüfungen zuerst (Zeiten vom letzten Lauf mit --zeiten), damit am Ende keine allein übrig bleibt; Unbekanntes vorn
  const key = (j) => j.suite + ':' + j.name;
  queue.sort((a, b) => (zeiten[key(b)] == null ? 1e9 : zeiten[key(b)]) - (zeiten[key(a)] == null ? 1e9 : zeiten[key(a)]));
  const repeat = Number(args.repeat || 1);
  for (const g of games) {
    const levels = args.level ? [Number(args.level)].filter((l) => l <= g.levels) : Array.from({ length: g.levels }, (_, i) => i + 1);
    for (const level of levels) for (let r = 0; r < repeat; r++) queue.push({ kind: 'game', id: g.id, level });
  }

  const results = [];
  const print = (r) => {
    const mark = r.ok ? '✅' : '❌';
    if (r.kind === 'game') console.log(`${mark} ${r.id.padEnd(18)} Stufe ${r.level}  ${String(r.ms).padStart(6)} ms  ${r.steps} Schritte ${r.reason ? '– ' + r.reason : ''}`);
    else console.log(`${mark} [${r.suite}] ${r.name}${r.reason ? ' – ' + r.reason : ''}`);
    (r.errors || []).slice(0, 5).forEach((e) => console.log('     ↳', e.type, e.text.split('\n').slice(0, 3).join(' | ')));
  };
  const pushAll = (r) => { results.push(r); if (!args.quiet || !r.ok) print(r); };

  /* Ein Spiel durchspielen – schnell im Seitenkontext oder mit echten Klicks */
  async function playGame(page, errors, job) {
    const errStart = errors.length;
    const t0 = Date.now();
    let ok = false, reason = '', steps = 0;
    try {
      const started = await page.evaluate(([id, lv]) => window.LT.test.start(id, lv), [job.id, job.level]);
      if (!started) throw new Error('start() fehlgeschlagen');
      if (!REAL) {
        const r = await page.evaluate(async (timeout) => {
          const t0 = performance.now();
          const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
          let steps = 0, idle = 0;
          while (performance.now() - t0 < timeout) {
            const st = window.LT.test.state();
            if (st.ended) return { ok: true, steps };
            if (st.hasMark) {
              const n = document.querySelector('[data-test-correct]');
              if (n) {
                // wie ein echter Finger: pointerdown/-up, dann click
                const o = { bubbles: true, cancelable: true, composed: true };
                n.dispatchEvent(new PointerEvent('pointerdown', o));
                n.dispatchEvent(new PointerEvent('pointerup', o));
                n.dispatchEvent(new MouseEvent('click', o));
              }
              steps++; idle = 0;
              await sleep(25);
            } else if (st.hasSolver) {
              window.LT.test.solve();
              steps++; idle = 0;
              await sleep(25);
            } else {
              idle++;
              if (idle > 1200) return { ok: false, steps, reason: 'Keine Markierung/kein Löser gefunden (Spiel hängt?)' };
              await sleep(10);
            }
          }
          return { ok: false, steps, reason: 'Zeitüberschreitung' };
        }, TIMEOUT);
        ok = r.ok; steps = r.steps; reason = r.reason || '';
      } else {
        let idle = 0, shot = false;
        while (Date.now() - t0 < TIMEOUT) {
          const st = await page.evaluate(() => window.LT.test.state());
          if (st.ended) { ok = true; break; }
          if (args.shots && !shot && steps === 1) {
            await page.waitForTimeout(150);
            await page.screenshot({ path: path.join(args.shots, `${job.id}-L${job.level}.png`) });
            shot = true;
          }
          if (st.hasMark) {
            try {
              await page.locator('[data-test-correct]').first().click({ timeout: 1500 });
            } catch (e) {
              await page.evaluate(() => { const n = document.querySelector('[data-test-correct]'); if (n) n.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
            }
            steps++; idle = 0;
          } else if (st.hasSolver) {
            await page.evaluate(() => window.LT.test.solve());
            steps++; idle = 0;
          } else idle++;
          await page.waitForTimeout(st.hasMark || st.hasSolver ? 60 : 40);
          if (idle > 400) { reason = 'Keine Markierung/kein Löser gefunden (Spiel hängt?)'; break; }
        }
        if (!ok && !reason) reason = 'Zeitüberschreitung';
      }
    } catch (e) {
      reason = String(e.message || e);
    }
    const errs = relevant(errors.slice(errStart));
    if (errs.length && ok) { ok = false; reason = 'Fehler in der Konsole'; }
    await page.evaluate(() => window.LT.engine.stop()).catch(() => {});
    return { kind: 'game', id: job.id, level: job.level, ok, reason, ms: Date.now() - t0, steps, errors: errs };
  }

  /* Worker: je eigener Browser-Kontext, holt sich Aufgaben aus der Schlange */
  const nochmal = [];
  async function worker(queue, zweiter) {
    const push = (r) => { if (r.ok || zweiter || args['kein-zweiter']) { if (zweiter) r.zweiter = true; pushAll(r); } else fehl.push(r); };
    let fehl = [];
    const T = zweiter ? 1 : TEMPO;
    let ctx = null, page = null, errors = [];
    const browser = await launch();
    const fresh = async () => {
      if (ctx) await ctx.close().catch(() => {});
      ctx = await tempo.context(await browser.newContext({ viewport: VIEW }), T);
      page = await ctx.newPage();
      errors = [];
      watch(page, errors);
      await page.goto(URL);
      await page.waitForFunction(() => window.LT && window.LT.test);
    };
    for (let job = queue.shift(); job; job = queue.shift()) {
      if (fehl.length) { nochmal.push({ job: fehl.job, erst: fehl }); }
      fehl = []; fehl.job = job;
      if (job.kind === 'game') {
        if (!page) await fresh();
        const r = await playGame(page, errors, job);
        push(r);
        if (!r.ok) await fresh(); // für den nächsten Test sauber neu laden
        continue;
      }
      // Prüfungen: eigene, frische Kontexte
      const t0 = Date.now();
      const contexts = [];
      const checkErrors = [];
      const env = {
        root: ROOT, port, url,
        newContext: async (opts = {}) => { const c = await tempo.context(await browser.newContext(Object.assign({ viewport: VIEW }, job.stimmen ? { extraHTTPHeaders: { 'x-stimmen': 'echt' } } : {}, opts)), Math.min(T, job.tempo || T)); contexts.push(c); return c; },
        newPage: async (opts = {}) => { const c = await env.newContext(opts.viewport ? { viewport: opts.viewport } : {}); const p = await c.newPage(); watch(p, checkErrors); return p; },
        watch: (p) => watch(p, checkErrors),
      };
      try {
        if (job.suite === 'app') {
          const p = await env.newPage();
          await appSuite({ page: p, errors: checkErrors, URL, args, TIMEOUT });
          const errs = relevant(checkErrors);
          push({ kind: 'check', suite: 'app', name: 'App-Bildschirme (Start, Inseln, Flos Reise Teil 1 und 2, Kino, Forscherbuch, Album, Elternbereich)', ok: !errs.length, reason: errs.length ? 'Fehler in der Konsole' : '', errors: errs });
        } else {
          const list = await job.run(env);
          for (const r of list) push(Object.assign({ kind: 'check', suite: job.suite, job }, r));
          const errs = relevant(checkErrors);
          push({ kind: 'check', suite: job.suite, job, name: `${job.name}: keine Fehler in der Konsole`, ok: !errs.length, reason: errs.length ? errs.length + ' Fehler' : '', errors: errs });
        }
      } catch (e) {
        push({ kind: 'check', suite: job.suite, job, name: job.name, ok: false, reason: String(e && e.message ? e.message : e).split('\n')[0] });
      }
      for (const c of contexts) await c.close().catch(() => {});
      if (!zweiter) dauer[job.suite + ':' + job.name] = Math.round((Date.now() - t0) / 100) / 10;
      if (args.verbose) console.log(`   (${job.name}: ${fmt(Date.now() - t0)})`);
    }
    if (fehl.length) nochmal.push({ job: fehl.job, erst: fehl });
    if (ctx) await ctx.close().catch(() => {});
    await browser.close().catch(() => {});
  }

  await Promise.all(Array.from({ length: WORKERS }, () => worker(queue)));
  const erste = nochmal.slice();
  if (erste.length) {
    console.log(`\nZweiter Versuch, allein und in echter Zeit: ${erste.map((x) => x.job.name || x.job.id + ' Stufe ' + x.job.level).join(', ')}`);
    erste.forEach((x) => x.erst.forEach((f) => console.log('   beim ersten Mal:', f.name || f.id, '–', f.reason)));
    // Ergebnisse des ersten Versuchs dieser Prüfungen verwerfen (die bestandenen Teile laufen noch einmal mit)
    const namen = new Set(erste.map((x) => x.job.run && x.job));
    for (let i = results.length - 1; i >= 0; i--) if (namen.has(results[i].job)) results.splice(i, 1);
    await worker(erste.map((x) => x.job), true);
  }
  await browser.close();
  server.close();

  const failed = results.filter((r) => !r.ok);
  const bySuite = {};
  results.forEach((r) => { const s = r.kind === 'game' ? 'games' : r.suite; bySuite[s] = bySuite[s] || [0, 0]; bySuite[s][0]++; if (!r.ok) bySuite[s][1]++; });
  console.log('\n' + Object.entries(bySuite).map(([s, [n, f]]) => `${s}: ${n - f}/${n}`).join(' · '));
  if (erste.length) console.log('Erst im zweiten Versuch bestanden: ' + (erste.filter((x) => !failed.some((f) => f.job === x.job || (f.kind === 'game' && f.id === x.job.id && f.level === x.job.level))).map((x) => x.job.name || x.job.id + ' Stufe ' + x.job.level).join(', ') || 'keine'));
  if (failed.length) { console.log('\nFehlgeschlagen:'); failed.forEach(print); }
  console.log(`\n${results.length - failed.length}/${results.length} bestanden in ${fmt(Date.now() - t00)} (${WORKERS} parallel).`);
  if (args.json) fs.writeFileSync(args.json, JSON.stringify(results.map((r) => Object.assign({}, r, { job: undefined })), null, 2));
  if (args.zeiten) fs.writeFileSync(ZEITEN, JSON.stringify(Object.fromEntries(Object.entries(Object.assign({}, zeiten, dauer)).sort()), null, 1) + '\n');
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
