'use strict';
/**
 * Kinderwechsel ohne Neuladen mit 3D-Welt: nach jedem Wechsel (Kind, Lernstufe, Anlage eines älteren Kindes) stehen genau die
 * Inseln des spielenden Kindes, jede offene mit Schild; der Grafikspeicher wächst nicht; die Seite lädt nie neu.
 */
const res = (name, ok, reason) => ({ name, ok: !!ok, reason: ok ? '' : reason || '' });
const drei = require('../lib/drei');
const SLOW = { timeout: 90000 };
const kid = (stars, extra) => Object.assign({ version: 1, name: '', createdAt: 1, stars, stickers: [], bonusStickers: 0, freshStickers: [], daily: {}, games: {}, savedAt: 1000 }, extra);

module.exports = async function wechsel3d(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Wechsel 3D: ' + name, ok, reason));
  const start = async (local, extra = '') => {
    const page = await env.newPage({ viewport: { width: 390, height: 664 } });
    await page.addInitScript((o) => { for (const k of Object.keys(o)) if (localStorage.getItem('lernwelt-test.' + k) === null) localStorage.setItem('lernwelt-test.' + k, JSON.stringify(o[k])); if (o.profiles) sessionStorage.setItem('lt-picked', '1'); }, local);
    await drei.blind(page); // geprüft werden Inselliste, Schilder und Speicher
    await page.goto(env.url('/index.html?test&3d=1' + extra), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
    await page.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
    await page.evaluate(() => { window.__seite = 1; });
    await drei.start(page);
    return page;
  };
  /** Stand nach dem nächsten fertigen Bild der Karte */
  const lies = async (page) => {
    await page.waitForFunction(() => LT.app.screen === 'home' && LT.w3d.inselnPassen() && !LT.w3d.compiling && document.querySelector('.w3d-map.is-ready'), null, SLOW);
    await page.evaluate(() => new Promise((r) => { const W = LT.w3d, f = W.stats.frames, t = performance.now(); (function p() { W.wake(); if (W.stats.frames > f + 1 || performance.now() - t > 20000) r(); else setTimeout(p, 40); })(); }));
    return page.evaluate(() => {
      // Der Renderer lädt eine Textur erst, wenn die Kamera sie zeigt; wie weit deren Fahrt ist, hängt vom Tempo ab.
      // Also vor dem Zählen einmal alles zeichnen, auch was gerade außerhalb des Bildes oder ausgeblendet ist
      const W = LT.w3d, vorher = [];
      W.scene.traverse((o) => { vorher.push([o, o.frustumCulled, o.visible]); o.frustumCulled = false; o.visible = true; });
      W.renderer.render(W.scene, W.camera);
      vorher.forEach(([o, f, v]) => { o.frustumCulled = f; o.visible = v; });
      const karten = [...document.querySelectorAll('.w3d-map .area-card[data-area]')];
      const inseln = Object.keys(LT.w3d.islands).filter((x) => x !== 'hub').sort();
      const soll = LT.orderedAreas().filter((a) => LT.areaShown(a) && (LT.gamesOfArea(a.id).length || a.id === 'kino')).map((a) => a.id).sort();
      return { pid: LT.store.profile(), stufe: LT.progress.stage(), inseln: inseln.join(), soll: soll.join(), karten: karten.length, ohne: karten.filter((c) => !c.closest('.w3d-label')).map((c) => c.dataset.area).join(), tex: LT.w3d.renderer.info.memory.textures, geo: LT.w3d.renderer.info.memory.geometries, seite: window.__seite };
    });
  };
  const gut = (r, stufe) => r.stufe === stufe && r.inseln === r.soll && r.karten > 0 && !r.ohne && r.seite === 1;

  {
    const page = await start({
      profile: kid(5, { name: 'Mia' }), 'p:pk1:profile': kid(9, { name: 'Ben', settings: { stage: 'klasse4', speechMode: 'tap', showText: true } }),
      profiles: { v: 1, list: [{ id: 'p1', name: 'Mia', avatar: '🦊', created: 0, u: 1 }, { id: 'pk1', name: 'Ben', avatar: '🐼', created: 2, u: 2 }], tombs: {}, purged: {}, cpurged: {}, savedAt: 1 } });
    const fehler = [];
    page.on('pageerror', (e) => fehler.push(e.message));
    const runden = [];
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => LT.profiles.switchTo('pk1'));
      const b = await lies(page);
      await page.evaluate(() => LT.profiles.switchTo('p1'));
      const m = await lies(page);
      runden.push([b, m]);
    }
    const [b1, m1] = runden[0], [, m3] = runden[2];
    add('Vorschulkind → Klasse-4-Kind: seine Inseln stehen, jede Karte hängt an ihrem Schild, ohne Neuladen', gut(b1, 'klasse4') && b1.pid === 'pk1', JSON.stringify(b1));
    add('… und zurück', gut(m1, 'vorschule') && m1.pid === 'p1', JSON.stringify(m1));
    add('dreimal hin und her: Grafikspeicher wächst nicht (Texturen und Geometrien)', m3.tex <= m1.tex + 3 && m3.geo <= m1.geo + 6, JSON.stringify(runden.map((r) => r.map((x) => [x.tex, x.geo]))));
    // Lernstufe im Elternbereich umstellen und sofort zur Karte: die Schilder warten auf die neuen Inseln
    await page.evaluate(() => { LT.progress.setSetting('stage', 'klasse4'); LT.app.weltAngleichen(); LT.app.showHome(); });
    const s = await lies(page);
    add('Lernstufe umgestellt und sofort zurück zur Karte: alle Schilder da', gut(s, 'klasse4'), JSON.stringify(s));
    add('keine Seitenfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
    await page.close();
  }
  {
    const page = await start({}, '&picker=1');
    await page.waitForFunction(() => LT.w3d.started, null, SLOW);
    await page.evaluate(() => LT.profilesUI.showWho(() => LT.app.showHome(true)));
    await page.waitForSelector('.newkid', SLOW);
    await page.fill('[data-new-kid=name]', 'Zoe');
    await page.click('[data-age="10"]');
    await page.click('[data-new-kid=done]');
    const r = await lies(page);
    add('Erststart, Kind mit 10 Jahren angelegt: gleich die Inseln der Klasse 4 (nicht die der Vorschule)', gut(r, 'klasse4'), JSON.stringify(r));
    await page.close();
  }
  return out;
};
