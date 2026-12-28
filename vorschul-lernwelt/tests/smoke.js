#!/usr/bin/env node
/* ==========================================================================
   Automatische Tests der Lernwelt.

   Aufruf (im Ordner vorschul-lernwelt):
     node tests/smoke.js                      # alles (parallel)
     node tests/smoke.js --suite=games,data   # nur bestimmte Suiten
     node tests/smoke.js --game=zaehlen,reime # nur diese Spiele
     node tests/smoke.js --level=1            # nur Stufe 1
     node tests/smoke.js --suite=storage --job=profiles  # nur eine Prüfung einer Suite (Name wie im Bericht)
     node tests/smoke.js --repeat=3           # jede Stufe mehrfach (Zufallsdaten!)
                                              # (auch der Name einer Gruppe: --job=code startet code-…; mehrere mit Komma)
     node tests/smoke.js --geaendert          # nur Prüfungen, die zu den geänderten Dateien gehören (Arbeitsstand gegen HEAD);
                                              # --geaendert=master vergleicht mit einem anderen Git-Stand. Was ausgelassen wird, steht dabei
     node tests/smoke.js --frisch             # auch unveränderte Eigenschaftstests neu rechnen (siehe tests/lib/gemerkt.js)
     node tests/smoke.js --workers=4          # Anzahl paralleler Arbeiter (je ein eigener Prozess mit eigenem Browser; Standard: einer je Kern)
     node tests/smoke.js --quiet --verbose    # nur Fehler, dazu Sekunden je Prüfung und am Ende die zehn langsamsten
     node tests/smoke.js --real               # echte Mausklicks statt Klicks im Seitenkontext (langsamer)
     node tests/smoke.js --shots=/tmp/shots   # Screenshots je Spiel/Stufe (setzt --real)
     node tests/smoke.js --json=ergebnis.json # Ergebnisse als JSON
     node tests/smoke.js --tempo=1            # ohne Zeitraffer (Standard: 6-fach, siehe tests/lib/tempo.js)
     node tests/smoke.js --zeiten             # Laufzeiten je Prüfung in tests/lib/zeiten.json festhalten (lange zuerst)

   Zeitraffer: Die meiste Zeit warten die Prüfungen auf Animationen und Rückmeldungen. Deshalb läuft die Uhr der App im Test
   schneller; Reihenfolge und Verhältnis der Zeiten bleiben gleich. Prüfungen, die echte Zeit brauchen, tragen `tempo: 1`.
   Zweiter Versuch: Was scheitert, läuft am Ende noch einmal allein und in echter Zeit. Nur wenn es wieder scheitert, zählt es als
   Fehler; sonst steht es unter „Erst im zweiten Versuch bestanden“ (abschalten mit --kein-zweiter).

   Arbeiter: Diese Datei verteilt die Prüfungen auf mehrere Node-Prozesse. So hält eine lange Rechnung (Eigenschaftstests ohne
   Browser) nicht die Zeitgrenzen der anderen Prüfungen auf. Der Testserver läuft im Hauptprozess (tests/lib/server.js).
   Angaben am Job in tests/suites/checks.js: gruppe (gemeinsamer Name geteilter Prüfungen), tempo (Zeitraffer drosseln),
   stimmen: true (echte Aufnahmen), dateien: 'einzeln' (index.html unverändert ausliefern, jede Datei einzeln), malen: true (Seite wirklich
   malen, für Bildschirmfotos).

   Suiten: games (jedes Spiel auf jeder Stufe), app (Menüs, Reise, Kino,
   Forscherbuch, Elternbereich), data, unit, storage, klasse4 (Lesekind: Lernstufe,
   Passwort, Zeit, Dojo, Sammeln, Malen, Code-Labor, Zahlen-Zeppelin, Fehlerfahnder,
   Zeitreise der Verben, Forscherwelt, Größen-Markt, Spaltenrechner, Bruch-Bäckerei, Rechen-Reporter, Knobel-Labor, Satz-Werkstatt, Lese-Labor, Kartenmeister, Fahrrad-Profi, English Corner, Layout iPad/iPhone; die Jobs der Spiele einzeln:
   --suite=klasse4 --job=zeppelin-logik,fehler-spielen,zeit-layout …; Inseln und Wahrzeichen der Spiele: mathe4-welt, k4-welt), embed, layout, voice,
   3d (3D-Welt mit ?test&3d=1, siehe tests/suites/checks.js), gym (Stationsrahmen Klasse 5 bis 7: Eingabe, Aufgabentypen, Runde, Layout;
   Jobs gym-logik, gym-spielen, gym-layout, siehe tests/suites/gym.js; dazu die Stationen der Klasse 5: gym-zahlen-…,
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
const cp = require('child_process');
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
// Ein Arbeiter (Node + Browser) lastet auf ruhiger Maschine gemessen etwa 1,1 Kerne aus: einer je Kern genügt, mehr machen nur die Zeitgrenzen eng
const WORKERS = Math.max(1, Number(args.workers || Math.min(12, Math.max(2, os.cpus().length))));
// Bilder zum Ansehen (--shots, …_SHOTS=<Ordner>) oder echte Klicks: Seite wirklich malen, sonst spart sich der Browser das (tests/lib/tempo.js)
const MALEN = REAL || Object.keys(process.env).some((k) => /_SHOTS$/.test(k));
const VIEW = { width: Number(args.w || 1180), height: Number(args.h || 820) };

const TEMPO = Math.max(1, Number(args.tempo || 6));
const ZEITEN = path.join(__dirname, 'lib', 'zeiten.json');
const zeiten = (() => { try { return JSON.parse(fs.readFileSync(ZEITEN, 'utf8')); } catch (e) { return {}; } })();
const dauer = {}; // gemessene Sekunden je Prüfung

const t00 = Date.now();
const fmt = (ms) => (ms / 1000).toFixed(1) + ' s';
// WebGL per Software (SwiftShader) – für die Suite 3d; schadet den anderen Suiten nicht
const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const key = (j) => j.suite + ':' + j.name;
const label = (j) => (j.kind === 'game' ? j.id + ' Stufe ' + j.level : j.name);

/** Verbrauchte Prozessorsekunden dieses Prozesses samt allen Kindern (Browser); nur unter Linux, sonst 0. Fast alles ist Warten: Diese
    Zahl und nicht die Laufzeit sagt, was eine Prüfung die Maschine kostet. */
function cpuZeit() {
  try {
    const alle = {};
    for (const p of fs.readdirSync('/proc')) {
      if (!/^\d+$/.test(p)) continue;
      try { const t = fs.readFileSync(`/proc/${p}/stat`, 'utf8'), f = t.slice(t.lastIndexOf(')') + 2).split(' '); alle[p] = { eltern: f[1], t: (Number(f[11]) + Number(f[12]) + Number(f[13]) + Number(f[14])) / 100 }; } catch (e) { /* gerade beendet */ }
    }
    let summe = 0;
    for (const p of Object.keys(alle)) for (let q = p, i = 0; q && alle[q] && i < 20; q = alle[q].eltern, i++) if (Number(q) === process.pid) { summe += alle[p].t; break; }
    return summe;
  } catch (e) { return 0; }
}

/* ------------------------------------------------------------------ Arbeiter (eigener Prozess, eigener Browser) */
async function arbeiter(port) {
  const url = (p, host = 'localhost') => `http://${host}:${port}${p}`;
  const URL = url('/index.html?test');
  const jobs = new Map(checks.jobs(ALL_SUITES).map((j) => [key(j), j]));
  let browser = null; // erst starten, wenn eine Prüfung ihn braucht
  const auf = async () => { if (!browser || !browser.isConnected()) browser = await launch(); return browser; };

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
              if (idle > 300) return { ok: false, steps, reason: 'Keine Markierung/kein Löser gefunden (Spiel hängt?)' };
              await sleep(40);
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

  let spielSeite = null; // die Spiele teilen sich eine Seite
  const frisch = async (T) => {
    if (spielSeite) await spielSeite.ctx.close().catch(() => {});
    const ctx = await tempo.context(await (await auf()).newContext({ viewport: VIEW }), T);
    if (!MALEN && T > 1) await ctx.addInitScript(tempo.unsichtbar);
    const s = { ctx, T, page: await ctx.newPage(), errors: [] };
    watch(s.page, s.errors);
    await s.page.goto(URL);
    await s.page.waitForFunction(() => window.LT && window.LT.test);
    spielSeite = s;
  };

  async function pruefe(j, zweiter) {
    const T = zweiter ? 1 : TEMPO;
    if (j.kind === 'game') {
      if (!spielSeite || spielSeite.T !== T) await frisch(T);
      const r = await playGame(spielSeite.page, spielSeite.errors, j);
      if (!r.ok) { await spielSeite.ctx.close().catch(() => {}); spielSeite = null; } // für den nächsten Test sauber neu laden
      return [r];
    }
    // Prüfungen: eigene, frische Kontexte
    const job = j.suite === 'app' ? j : jobs.get(key(j));
    const contexts = [], checkErrors = [], out = [], beginn = Date.now();
    const kopf = {};
    if (job.stimmen) kopf['x-stimmen'] = 'echt';
    if (job.dateien === 'einzeln' || j.suite === 'app' || zweiter) kopf['x-dateien'] = 'einzeln';
    const env = {
      root: ROOT, port, url,
      newContext: async (opts = {}) => {
        const c = await tempo.context(await (await auf()).newContext(Object.assign({ viewport: VIEW, extraHTTPHeaders: kopf }, opts)), Math.min(T, job.tempo || T), beginn);
        if (!MALEN && !job.malen && !zweiter) await c.addInitScript(tempo.unsichtbar);
        contexts.push(c);
        return c;
      },
      newPage: async (opts = {}) => { const c = await env.newContext(opts.viewport ? { viewport: opts.viewport } : {}); const p = await c.newPage(); watch(p, checkErrors); return p; },
      watch: (p) => watch(p, checkErrors),
    };
    const push = (r) => out.push(Object.assign({ kind: 'check', suite: j.suite }, r));
    try {
      if (j.suite === 'app') {
        const p = await env.newPage();
        await appSuite({ page: p, errors: checkErrors, URL, args, TIMEOUT });
        const errs = relevant(checkErrors);
        push({ name: 'App-Bildschirme (Start, Inseln, Flos Reise Teil 1 und 2, Kino, Forscherbuch, Album, Elternbereich)', ok: !errs.length, reason: errs.length ? 'Fehler in der Konsole' : '', errors: errs });
      } else {
        const liste = await job.run(env);
        if (!liste || !liste.length) push({ name: job.name, ok: false, reason: 'keine einzige Prüfung (Teil unbekannt?)' });
        for (const r of liste || []) push(r);
        const errs = relevant(checkErrors);
        push({ name: `${job.name}: keine Fehler in der Konsole`, ok: !errs.length, reason: errs.length ? errs.length + ' Fehler' : '', errors: errs });
      }
    } catch (e) {
      push({ name: j.name, ok: false, reason: String(e && e.message ? e.message : e).split('\n')[0] });
    }
    for (const c of contexts) await c.close().catch(() => {});
    return out;
  }

  process.on('message', async (m) => {
    if (m.ende) { if (browser) await browser.close().catch(() => {}); process.exit(0); }
    const t0 = Date.now(), c0 = args.verbose ? cpuZeit() : 0;
    let results;
    try { results = await pruefe(m.job, m.zweiter); } catch (e) { results = [Object.assign({}, m.job, { ok: false, steps: 0, ms: Date.now() - t0, reason: String(e && e.message ? e.message : e).split('\n')[0] })]; }
    process.send({ results, ms: Date.now() - t0, cpu: args.verbose ? Math.max(0, cpuZeit() - c0) : 0 });
  });
  process.on('disconnect', () => process.exit(1));
  process.send({ bereit: true });
}

/* ------------------------------------------------------------------ Hauptprozess: verteilen, sammeln, berichten */
async function haupt() {
  const { server, port } = await serve(ROOT, { '/__host.html': () => checks.hostPage(port) });

  /* Aufgabenliste */
  let queue = [];
  if (suites.includes('app')) queue.push({ kind: 'check', suite: 'app', name: 'app' });
  // --game und --level allein: nur die Spiele, nicht die übrigen Prüfungen der Suite games
  let alle = (args.game || args.level) && !args.suite && !args.job ? [] : checks.jobs(suites);
  if (args.job) {
    const gesucht = String(args.job).split(','), passt = new Set();
    for (const w of gesucht) {
      let t = alle.filter((j) => j.name === w || j.gruppe === w);
      // alte und gekürzte Namen: „code“ startet code-…, „atlas-layout3“ das zusammengelegte „atlas-layout“
      if (!t.length) t = alle.filter((j) => (j.name.startsWith(w) && /^[-\d]/.test(j.name.slice(w.length))) || j.name === w.replace(/\d+$/, ''));
      if (!t.length) console.log('⚠️  Keine Prüfung mit dem Namen:', w);
      t.forEach((j) => passt.add(j));
    }
    alle = alle.filter((j) => passt.has(j));
  }
  for (const j of alle) queue.push({ kind: 'check', suite: j.suite, name: j.name });

  if (suites.includes('games') && !(args.job && !args.game)) {
    const b = await launch(), p = await b.newPage();
    await p.goto(`http://localhost:${port}/index.html?test`);
    await p.waitForFunction(() => window.LT && window.LT.test && window.LT.games);
    const all = await p.evaluate(() => window.LT.gameOrder.map((id) => ({ id, levels: window.LT.games[id].levels })));
    await b.close();
    const wanted = args.game ? String(args.game).split(',') : null;
    const games = wanted ? all.filter((g) => wanted.includes(g.id)) : all;
    if (wanted) {
      const missing = wanted.filter((w) => !all.find((g) => g.id === w));
      if (missing.length) console.log('⚠️  Nicht registriert:', missing.join(', '));
    }
    const repeat = Number(args.repeat || 1);
    for (const g of games) {
      const levels = args.level ? [Number(args.level)].filter((l) => l <= g.levels) : Array.from({ length: g.levels }, (_, i) => i + 1);
      for (const level of levels) for (let r = 0; r < repeat; r++) queue.push({ kind: 'game', id: g.id, level });
    }
  }
  let auswahl = null;
  if (args.geaendert) {
    auswahl = require('./lib/geaendert')({ root: ROOT, stand: args.geaendert === true ? 'HEAD' : String(args.geaendert), queue, jobs: checks.jobs(ALL_SUITES) });
    queue = auswahl.queue;
    console.log(auswahl.bericht);
  }
  if (!queue.length && !auswahl) { console.log('Nichts ausgewählt: Suite, Prüfung oder Spiel gibt es so nicht.'); server.close(); process.exit(2); }
  if (args.shots) fs.mkdirSync(args.shots, { recursive: true });

  // Lange Prüfungen zuerst (Zeiten vom letzten Lauf mit --zeiten), damit am Ende keine allein übrig bleibt; Unbekanntes vorn, Spiele hinten
  const schaetz = (j) => (j.kind === 'game' ? 0 : zeiten[key(j)] == null ? 1e9 : zeiten[key(j)]);
  queue = queue.map((j, i) => [j, i]).sort((a, b) => schaetz(b[0]) - schaetz(a[0]) || a[1] - b[1]).map((x) => x[0]);

  const results = [];
  const print = (r) => {
    const mark = r.ok ? '✅' : '❌';
    if (r.kind === 'game') console.log(`${mark} ${r.id.padEnd(18)} Stufe ${r.level}  ${String(r.ms).padStart(6)} ms  ${r.steps} Schritte ${r.reason ? '– ' + r.reason : ''}`);
    else console.log(`${mark} [${r.suite}] ${r.name}${r.reason ? ' – ' + r.reason : ''}`);
    (r.errors || []).slice(0, 5).forEach((e) => console.log('     ↳', e.type, e.text.split('\n').slice(0, 3).join(' | ')));
  };

  const nochmal = [], langsam = [], cpu = {}; // cpu: Prozessorsekunden je Suite
  const fertig = (job, m, zweiter) => {
    const s = job.kind === 'game' ? 'games (Spiele)' : job.suite;
    cpu[s] = (cpu[s] || 0) + (m.cpu || 0);
    if (job.kind === 'check') {
      if (!zweiter && !m.results.some((r) => r.gemerkt)) dauer[key(job)] = Math.round(m.ms / 100) / 10;
      langsam.push([m.ms, label(job) + (zweiter ? ' (zweiter Versuch)' : '')]);
      if (args.verbose) console.log(`   (${job.name}: ${fmt(m.ms)}, Prozessor ${fmt((m.cpu || 0) * 1000)}, ${m.results.length} Prüfungen${m.results.some((r) => !r.ok) ? ', FEHLER' : ''})`);
    }
    const fehl = m.results.filter((r) => !r.ok);
    if (fehl.length && !zweiter && !args['kein-zweiter']) { nochmal.push({ job, erst: fehl }); return; } // zählt erst nach dem zweiten Versuch
    m.results.forEach((r) => { r.job = label(job); if (zweiter) r.zweiter = true; results.push(r); if (!args.quiet || !r.ok) print(r); });
  };

  /* Ein Arbeiterprozess, der die Schlange abarbeitet; stirbt er oder hängt er, zählt die Prüfung als gescheitert und ein neuer macht weiter */
  const GRENZE = Number(args.grenze || 900) * 1000;
  const laufen = (schlange, zweiter) => new Promise((resolve) => {
    let kind = null, job = null, uhr = null;
    const weiter = () => {
      job = schlange.shift();
      if (!job) { if (kind) kind.send({ ende: true }); else resolve(); return; }
      if (!kind) { starte(); return; }
      kind.send({ job, zweiter: !!zweiter });
      uhr = setTimeout(() => { if (kind) kind.kill('SIGKILL'); }, GRENZE);
    };
    const starte = () => {
      const k = kind = cp.fork(__filename, process.argv.slice(2), { env: Object.assign({}, process.env, { LERNWELT_ARBEITER: String(port) }) });
      k.on('message', (m) => {
        if (m.bereit) { if (job) { schlange.unshift(job); job = null; } weiter(); return; }
        clearTimeout(uhr);
        const j = job; job = null;
        fertig(j, m, zweiter);
        weiter();
      });
      k.on('exit', () => {
        clearTimeout(uhr);
        kind = null;
        if (job) { const j = job; job = null; fertig(j, { ms: 0, results: [Object.assign({}, j, { ok: false, ms: 0, steps: 0, reason: 'Arbeiter abgebrochen (Absturz oder länger als ' + GRENZE / 1000 + ' s)' })] }, zweiter); }
        weiter();
      });
    };
    weiter();
  });

  await Promise.all(Array.from({ length: Math.min(WORKERS, queue.length) }, () => laufen(queue)));
  if (nochmal.length) {
    console.log(`\nZweiter Versuch, allein und in echter Zeit: ${nochmal.map((x) => label(x.job)).join(', ')}`);
    nochmal.forEach((x) => x.erst.forEach((f) => console.log('   beim ersten Mal:', f.name || f.id, '–', f.reason)));
    await laufen(nochmal.map((x) => x.job), true);
  }
  server.close();

  const failed = results.filter((r) => !r.ok);
  const bySuite = {};
  results.forEach((r) => { const s = r.kind === 'game' ? 'games' : r.suite; bySuite[s] = bySuite[s] || [0, 0]; bySuite[s][0]++; if (!r.ok) bySuite[s][1]++; });
  console.log('\n' + Object.entries(bySuite).map(([s, [n, f]]) => `${s}: ${n - f}/${n}`).join(' · '));
  if (nochmal.length) console.log('Erst im zweiten Versuch bestanden: ' + (nochmal.map((x) => label(x.job)).filter((n) => !failed.some((f) => f.job === n)).join(', ') || 'keine'));
  const alt = results.filter((r) => r.gemerkt).length;
  if (alt) console.log(`${alt} Rechnungen aus dem letzten Lauf übernommen, weil keine ihrer Dateien geändert ist (neu rechnen: --frisch).`);
  if (args.verbose) console.log('Prozessorzeit: ' + Object.entries(cpu).map(([s, c]) => `${s} ${Math.round(c)} s`).join(' · '));
  if (args.verbose && langsam.length) console.log('Am langsamsten: ' + langsam.sort((a, b) => b[0] - a[0]).slice(0, 10).map(([ms, n]) => `${n} ${fmt(ms)}`).join(' · '));
  if (failed.length) { console.log('\nFehlgeschlagen:'); failed.forEach(print); }
  if (auswahl) console.log('\n' + auswahl.kurz);
  console.log(`\n${results.length - failed.length}/${results.length} bestanden in ${fmt(Date.now() - t00)} (${WORKERS} parallel).`);
  if (args.json) fs.writeFileSync(args.json, JSON.stringify(results, null, 2));
  if (args.zeiten) {
    // nur Prüfungen, die es noch gibt
    const da = new Set(checks.jobs(ALL_SUITES).map(key).concat('app:app'));
    fs.writeFileSync(ZEITEN, JSON.stringify(Object.fromEntries(Object.entries(Object.assign({}, zeiten, dauer)).filter(([k]) => da.has(k)).sort()), null, 1) + '\n');
  }
  process.exit(failed.length ? 1 : 0);
}

(process.env.LERNWELT_ARBEITER ? arbeiter(Number(process.env.LERNWELT_ARBEITER)) : haupt()).catch((e) => {
  console.error(e);
  process.exit(2);
});
