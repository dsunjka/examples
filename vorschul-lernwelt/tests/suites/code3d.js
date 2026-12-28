/* ==========================================================================
   Code-Labor in 3D (three.js, echtes WebGL – im Test SwiftShader): js/games/klasse4/code-3d.js
   Teil der Suite „3d“ (Job „code3d“): node tests/smoke.js --suite=3d --job=code3d

   Mit ?test ist 3D aus (Spiele laufen flach); hier mit &3d=1: Darstellung ist 3D, wenige Zeichenaufrufe, Pixelverhältnis begrenzt, Bild nicht leer,
   Level gewinnbar mit echter Animation, sauberes Aufräumen (Kontext freigegeben, keine Leinwand übrig), Größenänderung, Kontextverlust → flache Ansicht
   (weiter spielbar), Pause bei verstecktem Tab. Ein echtes iPhone/iPad-Safari ist damit NICHT geprüft (nur SwiftShader in Chromium).
   ========================================================================== */
const { res, kid } = require('./profiles-lib');
const drei = require('../lib/drei');

const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };

module.exports = async function code3d(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Code-Labor 3D: ' + name, ok, reason));
  const SLOW = { timeout: 90000 };
  const ctx = await env.newContext({ viewport: { width: 844, height: 390 } });
  const page = await ctx.newPage();
  env.watch(page);
  const errs = [];
  page.on('pageerror', (e) => errs.push(String((e && e.message) || e)));
  await page.addInitScript((p) => { try { if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1'); sessionStorage.setItem('lt-picked', '1'); localStorage.setItem('lernwelt-test.profile', JSON.stringify(p)); } catch (e) { /* egal */ } }, kid(5, { name: 'Lea', settings: SETTINGS_K4 }));
  await page.goto(env.url('/index.html?test&3d=1&unlock=real'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await page.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
  const started = await drei.start(page); // die Welt dahinter grob; das Zeichenfeld des Code-Labors hat seine eigene Leinwand in voller Auflösung
  add('3D startet (W.start() true, three geladen)', started === true, String(started));
  if (!started) { await ctx.close(); return out; }
  await page.evaluate(() => { const cd = LT.k4.code.codeOf(LT.progress.profile.k4 || (LT.progress.profile.k4 = { v: 1, skills: {} }), true); cd.hi = 35; LT.k4codeUI = () => LT.k4.codeUI.cur; });

  const start = async (id) => {
    await page.evaluate(() => { LT.app.screen = null; LT.app.startGame('code-labor', { from: 'area' }); });
    await page.waitForSelector('.cl-map', SLOW);
    if (id) { await page.click(`.cl-tile[data-id="${id}"]`); await page.waitForSelector('.cl-play', SLOW); }
  };
  const stats = () => page.evaluate(() => { const v = LT.k4codeUI().view; return { kind: v.kind, s: v.kind === '3d' ? v.v.stats : null }; });
  /** Bildpunkte des Zeichenfelds aus einer Bildschirmaufnahme: Anzahl verschiedener Farben und Anteil des häufigsten */
  const pixels = async () => {
    const buf = await page.locator('.cl-view').screenshot();
    return page.evaluate(async (b64) => {
      const img = new Image();
      await new Promise((r) => { img.onload = r; img.src = 'data:image/png;base64,' + b64; });
      const c = document.createElement('canvas'); c.width = Math.min(img.width, 200); c.height = Math.min(img.height, 120);
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const m = new Map();
      for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4); m.set(k, (m.get(k) || 0) + 1); }
      let top = 0; m.forEach((v) => { if (v > top) top = v; });
      return { colors: m.size, top: top / (d.length / 4) };
    }, buf.toString('base64'));
  };

  await start('1-1');
  await page.waitForFunction(() => { const v = LT.k4codeUI() && LT.k4codeUI().view; return v && v.kind === '3d'; }, null, SLOW);
  // das erste Bild braucht mit SwiftShader Sekunden
  await page.waitForFunction(() => { const v = LT.k4codeUI().view; return v.kind === '3d' && v.v.stats.calls > 0; }, null, SLOW);
  const s1 = await stats();
  const dom = await page.evaluate(() => ({ view: document.querySelector('.cl-view').dataset.view, canvases: document.querySelectorAll('.cl-view canvas').length, svg: !!document.querySelector('.cl-view svg') }));
  add('Darstellung ist 3D (ein Zeichenfeld im Level, keine flache Karte), Wiederholung im Level ohne Fehler', s1.kind === '3d' && dom.view === '3d' && dom.canvases === 1 && !dom.svg, JSON.stringify([s1, dom]));
  add('Wenige Zeichenaufrufe (≤ 30) und Dreiecke (< 20000), wenige Geometrien (≤ 25), Pixelverhältnis ≤ 2, Kontext nicht verloren', s1.s.calls > 0 && s1.s.calls <= 30 && s1.s.triangles > 100 && s1.s.triangles < 20000 && s1.s.geometries <= 25 && s1.s.dpr <= 2 && !s1.s.lost, JSON.stringify(s1.s));
  await page.waitForTimeout(400);
  const px = await pixels();
  add('Bild ist nicht leer (mindestens 8 Farbstufen, keine einfarbige Fläche)', px.colors >= 8 && px.top < 0.92, JSON.stringify(px));

  // Größenänderung / Drehen
  const before = (await stats()).s.size;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction((w) => LT.k4codeUI().view.v.stats.size.w !== w, before.w, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(500);
  const aft = await page.evaluate(() => { const v = LT.k4codeUI().view.v; const h = document.querySelector('.cl-view'); const c = h.querySelector('canvas'); const r = h.getBoundingClientRect(); const cr = c.getBoundingClientRect(); return { size: v.stats.size, host: [Math.round(r.width), Math.round(r.height)], canvas: [Math.round(cr.width), Math.round(cr.height)], dpr: v.stats.dpr, calls: v.stats.calls }; });
  add('Hochkant/quer: Zeichenfeld passt sich an (Größe ändert sich, Feld füllt die Welt, kein seitliches Scrollen)', aft.size.w !== before.w && Math.abs(aft.canvas[0] - aft.host[0]) <= 2 && aft.canvas[1] <= aft.host[1] + 2 && aft.calls <= 30 && (await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)), JSON.stringify([before, aft]));
  const px2 = await pixels();
  add('Nach dem Drehen ist das Bild nicht leer', px2.colors >= 8, JSON.stringify(px2));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(500);

  // Level gewinnen (echte Animation)
  await page.evaluate(() => { window.__cv = document.querySelector('.cl-view canvas'); });
  await page.evaluate(() => { const ui = LT.k4codeUI(); ui.loadSolution(); ui.run(false); });
  await page.waitForSelector('.cl-win', { timeout: 60000 });
  const w = await page.evaluate(() => ({ st: LT.progress.profile.k4.code.st['1-1'], stats: LT.k4codeUI().view.v.stats }));
  add('Level in 3D gewonnen (Lauf mit Animation, Jubel, Sterne gespeichert)', w.st === 3 && w.stats.geometries <= 25, JSON.stringify(w));
  await page.click('.cl-continue');
  await page.waitForSelector('.cl-map', SLOW);
  const gone = await page.evaluate(() => { const c = window.__cv; let lost = null; try { const gl = c.getContext('webgl2') || c.getContext('webgl'); lost = gl ? gl.isContextLost() : 'kein Kontext'; } catch (e) { lost = 'Fehler ' + e.message; } return { inDom: document.body.contains(c), lost, canvases: document.querySelectorAll('.cl-view canvas').length }; });
  const ext = await page.evaluate(() => { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); return !!(gl && gl.getExtension('WEBGL_lose_context')); });
  add(`Aufräumen: nach dem Level ist das Zeichenfeld entfernt und der GL-Kontext freigegeben${ext ? '' : ' (hier ohne Prüfung des Kontexts: SwiftShader bietet WEBGL_lose_context nicht an)'}`, !gone.inDom && gone.canvases === 0 && (!ext || gone.lost === true || gone.lost === 'kein Kontext'), JSON.stringify([gone, ext]));
  // viele Level nacheinander: keine Zunahme (Leck)
  const counts = [];
  for (const id of ['1-2', '2-1', '1-3', '1-2']) {
    await page.click(`.cl-tile[data-id="${id}"]`);
    await page.waitForSelector('.cl-play', SLOW);
    await page.waitForFunction(() => { const v = LT.k4codeUI().view; return v.kind !== '3d' || v.v.stats.calls > 0; }, null, SLOW);
    counts.push(await page.evaluate(() => ({ canvases: document.querySelectorAll('canvas').length, geo: LT.k4codeUI().view.kind === '3d' ? LT.k4codeUI().view.v.stats.geometries : -1, kind: LT.k4codeUI().view.kind })));
    await page.click('.cl-mapbtn');
    await page.waitForSelector('.cl-map', SLOW);
  }
  add('Vier Level hintereinander (Karte ↔ Level): Zeichenfelder und Geometrien wachsen nicht, immer 3D', counts.every((c) => c.kind === '3d') && counts.every((c) => c.canvases === counts[0].canvases) && counts.every((c) => c.geo <= 25), JSON.stringify(counts));

  // Halt mitten im Lauf (Befund „Roboter läuft nach dem Halt weiter“): nach Halt steht der Roboter am Start und bleibt dort (kein später Schritt, kein Jubel)
  {
    const lid = '1-5'; // 10 Befehle, zwei Kristalle: der erste Kristall meldet die Zelle mitten im Lauf, das Ende erst nach mehreren Sekunden
    await page.click(`.cl-tile[data-id="${lid}"]`);
    await page.waitForSelector('.cl-play', SLOW);
    await page.waitForFunction(() => { const v = LT.k4codeUI().view; return v.kind === '3d' && v.v.stats.calls > 0; }, null, SLOW);
    const pos = () => page.evaluate(() => { const h = document.querySelector('.cl-view'); return h.dataset.rx + ',' + h.dataset.ry; });
    const st0 = await page.evaluate((id) => { const C = LT.k4.code; const L = C.parse(C.CAMPAIGN.find((d) => d.id === id)); return L.start.x + ',' + L.start.y; }, lid);
    await page.evaluate(() => { const ui = LT.k4codeUI(); ui.loadSolution(); ui.run(false); });
    await page.waitForFunction((s) => { const h = document.querySelector('.cl-view'); return h.dataset.rx + ',' + h.dataset.ry !== s; }, st0, { timeout: 20000 });
    await page.waitForTimeout(500);
    await page.click('.cl-run'); // Halt
    await page.waitForTimeout(250);
    const p1 = await pos();
    await page.waitForTimeout(8000); // länger als der Rest des Laufs (≈ 5 s), damit ein weiterlaufender Lauf sich verraten würde
    const p2 = await pos();
    const after = await page.evaluate(() => ({ lbl: document.querySelector('.cl-run .cl-lbl').textContent, win: !!document.querySelector('.cl-win') }));
    add('Halt mitten im Lauf: der Roboter steht am Start und bewegt sich nicht mehr weiter (nach 0,25 s und nach 8 s dieselbe Zelle; der Rest des Laufs dauerte ≈ 5 s), kein Sieg-Fenster, Taste zeigt „Los!“', p1 === st0 && p2 === st0 && after.lbl === 'Los!' && !after.win, JSON.stringify([st0, p1, p2, after, lid]));
    await page.click('.cl-mapbtn');
    await page.waitForSelector('.cl-map', SLOW);
  }

  // Kontextverlust → flache Ansicht, weiter spielbar
  await page.click('.cl-tile[data-id="1-2"]');
  await page.waitForSelector('.cl-play', SLOW);
  await page.waitForFunction(() => { const v = LT.k4codeUI().view; return v.kind === '3d' && v.v.stats.calls > 0; }, null, SLOW);
  await page.evaluate(() => { const c = document.querySelector('.cl-view canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); else c.dispatchEvent(new Event('webglcontextlost', { cancelable: true })); });
  await page.waitForFunction(() => document.querySelector('.cl-view').dataset.view === '2d', null, { timeout: 15000 }).catch(() => {});
  const lost = await page.evaluate(() => ({ view: document.querySelector('.cl-view').dataset.view, kind: LT.k4codeUI().view.kind, svg: !!document.querySelector('.cl-view svg'), canvases: document.querySelectorAll('.cl-view canvas').length }));
  add('Kontextverlust (WEBGL_lose_context): sofort die flache Ansicht, ohne Absturz', lost.view === '2d' && lost.kind === '2d' && lost.svg && lost.canvases === 0, JSON.stringify(lost));
  await page.evaluate(() => { const ui = LT.k4codeUI(); ui.loadSolution(); ui.run(false); });
  await page.waitForSelector('.cl-win', { timeout: 60000 }).catch(() => {});
  add('Nach dem Kontextverlust ist das Level weiter spielbar (gewinnt in der flachen Ansicht)', await page.isVisible('.cl-win'), '');
  await page.click('.cl-continue');
  await page.waitForSelector('.cl-map', SLOW);

  // Pause bei verstecktem Tab
  await page.click('.cl-tile[data-id="2-1"]');
  await page.waitForSelector('.cl-play', SLOW);
  await page.waitForFunction(() => { const v = LT.k4codeUI().view; return v.kind === '3d' && v.v.stats.calls > 0; }, null, SLOW);
  const hid = await page.evaluate(async () => {
    const v = LT.k4codeUI().view.v, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(300);
    const a = v.stats;
    const t0 = v.stats.calls;
    await wait(500);
    const paused = !a.raf && a.hidden;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(1500);
    const b = v.stats;
    return { paused, hiddenAfter: b.hidden, rafAfter: b.raf, calls: [t0, b.calls] };
  });
  add('Versteckter Tab: keine Bilder mehr (kein Animationsrahmen), danach läuft es weiter', hid.paused && !hid.hiddenAfter, JSON.stringify(hid));

  // Pixelverhältnis auf dem Telefon begrenzt (iPhone ≤ 1.5): neuer Kontext mit hoher Dichte
  await page.click('.cl-mapbtn');
  await page.waitForSelector('.cl-map', SLOW);
  await ctx.close();
  const ph = await env.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p2 = await ph.newPage();
  env.watch(p2);
  await p2.addInitScript((p) => { try { if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1'); sessionStorage.setItem('lt-picked', '1'); localStorage.setItem('lernwelt-test.profile', JSON.stringify(p)); } catch (e) { /* egal */ } }, kid(5, { name: 'Lea', settings: SETTINGS_K4 }));
  await p2.goto(env.url('/index.html?test&3d=1&unlock=real'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await p2.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
  await drei.start(p2);
  await p2.evaluate(() => { LT.k4codeUI = () => LT.k4.codeUI.cur; LT.app.screen = null; LT.app.startGame('code-labor', { from: 'area' }); });
  await p2.waitForSelector('.cl-map', SLOW);
  await p2.click('.cl-tile[data-id="1-1"]');
  await p2.waitForSelector('.cl-play', SLOW);
  await p2.waitForFunction(() => { const v = LT.k4codeUI().view; return v.kind === '3d' && v.v.stats.calls > 0; }, null, SLOW);
  const dp = await p2.evaluate(() => ({ dpr: LT.k4codeUI().view.v.stats.dpr, device: window.devicePixelRatio, screenMin: Math.min(screen.width, screen.height) }));
  add('Telefon (Gerätedichte 3): Pixelverhältnis höchstens 1,5', dp.device === 3 && dp.dpr <= 1.5, JSON.stringify(dp));
  await ph.close();
  add('Keine Seitenfehler', errs.length === 0, errs.join(' | '));
  return out;
};
