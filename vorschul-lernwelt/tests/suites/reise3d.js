'use strict';
/**
 * 3D-Reise (js/world3d/reise): alle Kapitel haben eine 3D-Welt, bauen ohne Fehler und bleiben
 * im Budget; Ladebild nicht antippbar; Kopfzeile flach; Speicher wird beim Verlassen frei;
 * Schatzkiste öffnet; geht etwas schief, kommt die flache Ansicht.
 * SwiftShader rendert auf der CPU – kleines Fenster, je Kapitel ein Bild.
 */
const res = (name, ok, reason) => ({ name, ok: !!ok, reason: ok ? '' : reason || '' });
const SLOW = { timeout: 90000 };
const KAPITEL = {
  reise: ['wald', 'hof', 'meer', 'berge', 'wueste', 'eis', 'weltall', 'schloss'],
  schule: ['start', 'klasse', 'buecherei', 'markt', 'labor', 'garten', 'ausflug', 'fest'],
};

module.exports = async function reise3d(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('3D-Reise: ' + name, ok, reason));
  const start = async (viewport, extra = '') => {
    const page = await env.newPage({ viewport });
    // neben anderen Jobs lädt die Seite mit SwiftShader langsam
    await page.goto(env.url('/index.html?test&3d=1' + extra), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
    await page.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
    await page.evaluate(() => LT.w3d.start());
    return page;
  };
  const bilder = (page, n) => page.evaluate((n) => new Promise((res) => {
    const W = LT.w3d, f = W.stats.frames, t0 = performance.now();
    (function p() { if (W.stats.frames >= f + n || performance.now() - t0 > 60000) res(); else setTimeout(p, 30); })();
  }), n);
  const bereit = (page, id) => page.waitForFunction((id) => {
    const d = LT.w3d.reise.debug();
    return d.bereit && (!id || d.kapitel === id) && !document.querySelector('.reise3d-warten');
  }, id, SLOW);
  /** Kapitel id zeigen; fertig = alle Stationen davor (und in ihm) geschafft */
  const zeige = (page, weg, id, fertig) => page.evaluate(([weg, id, fertig]) => {
    document.querySelectorAll('.overlay').forEach((o) => o.remove());
    const R = LT.reise;
    if (weg === 'schule') R.test.completePart1();
    const chs = R.test.chapters(weg), st = R.test.state(weg), k = chs.findIndex((c) => c.id === id);
    chs.forEach((c, i) => {
      // nur bis zu diesem Kapitel „erreicht“, spätere bleiben verschlossen
      if (i <= k) st.intros[c.id] = true; else delete st.intros[c.id];
      c.stations.forEach((s) => { if (i < k || (i === k && fertig)) st.done[s.key] = 'pass'; else delete st.done[s.key]; });
      if (i < k) st.chests[c.id] = true; else delete st.chests[c.id];
    });
    LT.app.showHome();
    R.show({ journey: weg, chapter: id });
  }, [weg, id, fertig]);

  /* jedes Kapitel: 3D steht, Budget eingehalten, keine Fehler */
  const page = await start({ width: 760, height: 528 });
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'warning' && /3D-Reise|Reise:/.test(m.text())) fehler.push(m.text()); });
  const zuViel = [], ohne = [];
  let max = [0, 0];
  for (const [weg, ids] of Object.entries(KAPITEL)) {
    for (const id of ids) {
      await zeige(page, weg, id, true);
      const ok = await bereit(page, id).then(() => true, () => false);
      if (!ok) { ohne.push(id); continue; }
      await page.evaluate(() => {
        document.querySelectorAll('.overlay').forEach((o) => o.remove());
        LT.w3d.reise.einfrieren({ t: 6, qualitaet: 'high', sicht: 12 });
      });
      await bilder(page, 1);
      const d = await page.evaluate(() => LT.w3d.reise.debug());
      max = [Math.max(max[0], d.calls), Math.max(max[1], d.triangles)];
      if (d.calls > 250 || d.triangles > 350000) zuViel.push(`${id} ${d.calls}/${d.triangles}`);
      await page.evaluate(() => LT.w3d.reise.einfrieren(null));
    }
  }
  add('alle 16 Kapitel erscheinen in 3D', !ohne.length, 'ohne 3D: ' + ohne.join(', '));
  add(`Budget je Kapitel (höchstens ${max[0]} von 250 Draw-Calls, ${max[1]} von 350000 Dreiecken)`, !zuViel.length, zuViel.join(', '));
  add('keine Fehler beim Aufbauen', !fehler.length, fehler.slice(0, 4).join(' | '));

  /* Speicher: im Spiel kein Leuchtschein-Puffer mehr */
  await zeige(page, 'reise', 'wald', false);
  await bereit(page, 'wald');
  await page.evaluate(() => { document.querySelectorAll('.overlay').forEach((o) => o.remove()); LT.w3d.reise.einfrieren({ qualitaet: 'high' }); });
  await bilder(page, 2);
  const mem = await page.evaluate(async () => {
    const vorher = !!LT.w3d.renderer.properties.get(LT.w3d.reise.szene().composer.readBuffer).__webglFramebuffer;
    LT.w3d.reise.einfrieren(null);
    LT.app.startGame('zaehlen', { level: 1, from: 'reise' });
    await new Promise((r) => setTimeout(r, 300));
    const s = LT.w3d.reise.szene();
    // der Composer bleibt als Objekt, seine Bildspeicher müssen weg sein
    const puffer = (c) => !!(c && LT.w3d.renderer.properties.get(c.readBuffer).__webglFramebuffer);
    const im = { puffer: puffer(s && s.composer), schatten: !!(s && s.sonne.shadow.map) };
    LT.engine.stop();
    LT.app.showHome();
    return { vorher, im };
  });
  add('Leuchtschein und Schattenkarte werden fürs Spiel freigegeben', mem.vorher && !mem.im.puffer && !mem.im.schatten, JSON.stringify(mem));

  /* Ladebild: Schilder weder sichtbar noch antippbar */
  await zeige(page, 'reise', 'wald', false);
  await bereit(page, 'wald');
  const laden = await page.evaluate(async () => {
    document.querySelectorAll('.overlay').forEach((o) => o.remove());
    const s = document.querySelector('.reise-screen.reise3d');
    s.classList.add('reise3d-warten');
    await new Promise((r) => setTimeout(r, 600)); // Überblendung abwarten
    const stile = [...s.querySelectorAll('.reise3d-schild')].map((e) => getComputedStyle(e));
    const r = { n: stile.length, tippbar: stile.filter((c) => c.pointerEvents !== 'none').length, sichtbar: stile.filter((c) => +c.opacity > 0).length };
    s.classList.remove('reise3d-warten');
    return r;
  });
  add('Ladebild: keine unsichtbar antippbaren Stationen', laden.n > 0 && !laden.tippbar && !laden.sichtbar, JSON.stringify(laden));

  /* Schatzkiste: öffnet sich, danach Karte unten */
  await zeige(page, 'reise', 'wald', true);
  await bereit(page, 'wald');
  await page.evaluate(() => { document.querySelectorAll('.overlay').forEach((o) => o.remove()); });
  await bilder(page, 2);
  await page.evaluate(() => document.querySelector('.reise-chest').click());
  const karte = await page.waitForSelector('.reise-chest-overlay.reise-unten', SLOW).then(() => true, () => false);
  add('Schatzkiste: Belohnungskarte unten über der 3D-Welt', karte, 'keine Karte');
  await page.close();

  /* Kopfzeile: flach, auch auf kleinen Telefonen */
  for (const [w, h, max1] of [[390, 844, 0.18], [667, 375, 0.2], [320, 568, 0.25]]) {
    const p = await start({ width: w, height: h });
    await zeige(p, 'reise', 'wald', false);
    await bereit(p, 'wald');
    const unten = await p.evaluate(() => Math.round(document.querySelector('.reise3d-kopf').getBoundingClientRect().bottom));
    add(`Kopfzeile ${w}×${h}: ${unten} px (höchstens ${Math.round(max1 * 100)} %)`, unten <= h * max1, String(unten));
    await p.close();
  }

  /* Befunde aus der Prüfung: Fortschritt, Sterne, Ziel, Schloss, Besuch, gemerkter Ort, Feier */
  {
    // unlock=real: wie beim Kind sind spätere Orte noch verschlossen (der Testmodus öffnet sonst alles)
    const q = await start({ width: 760, height: 528 }, '&unlock=real');
    const mitschrift = () => q.evaluate(() => {
      window.__gesagt = [];
      const say = LT.speech.say;
      LT.speech.say = function (t) { window.__gesagt.push(t); return say.apply(this, arguments); };
    });
    const ohneKarten = () => q.evaluate(() => document.querySelectorAll('.overlay').forEach((o) => o.remove()));
    const stand = () => q.evaluate(() => {
      const S = LT.w3d.reise.szene(), d = LT.w3d.reise.debug();
      return { kapitel: d.kapitel, flo: d.flo.s, orte: S.stationen.map((o) => o.s), sichtbar: d.stationen.filter((x) => x.bild).length, schloss: S.tor.schloss.visible };
    });
    await mitschrift();

    await zeige(q, 'reise', 'wald', false);
    await bereit(q, 'wald');
    await ohneKarten();
    await bilder(q, 2);
    const kopf = await q.evaluate(() => {
      const sichtbar = (s) => { const e = document.querySelector(s); return !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const knopf = document.querySelector('.reise3d-mehr');
      if (knopf) knopf.click();
      return { orte: document.querySelectorAll('.reise3d-ort:not(.verborgen)').length, sterne: sichtbar('.reise3d .star-counter'), fortschritt: sichtbar('.reise3d-lade .reise-progress'), balken: sichtbar('.reise3d-lade .reise-meter') };
    });
    add('nur ein Ort offen: der Kompass zeigt den Gesamt-Fortschritt', kopf.orte === 0 && kopf.fortschritt && kopf.balken, JSON.stringify(kopf));
    add('Sternezähler steht in der 3D-Reise', kopf.sterne, JSON.stringify(kopf));
    add('Kiste verschlossen: Schloss am Tor', (await stand()).schloss, 'kein Schloss');

    await zeige(q, 'reise', 'wald', true);
    await bereit(q, 'wald');
    await ohneKarten();
    add('Kiste bereit: kein Schloss vor der Kiste', !(await stand()).schloss, 'Schloss sichtbar');

    await zeige(q, 'reise', 'schloss', true);
    await bereit(q, 'schloss');
    await ohneKarten();
    const ziel = await q.evaluate(() => {
      window.__gesagt.length = 0;
      const z = document.querySelector('.reise3d-ziel');
      if (z) z.click();
      return { da: !!z, gesagt: window.__gesagt.join(' '), schloss: LT.w3d.reise.szene().tor.schloss.visible };
    });
    add('letzter Ort: Ziel-Knopf statt verschlossenem Tor', ziel.da && !ziel.schloss && /Schatz/.test(ziel.gesagt), JSON.stringify(ziel));

    /* Hof ist aktuell, Zauberwald besuchen */
    await zeige(q, 'reise', 'hof', false);
    await bereit(q, 'hof');
    await ohneKarten();
    await q.evaluate(() => LT.reise.show({ journey: 'reise', chapter: 'wald' }));
    await bereit(q, 'wald');
    await bilder(q, 2);
    const besuch = await stand();
    add('Besuch eines fertigen Ortes: Flo steht an der ersten Station, Stationen sichtbar', Math.abs(besuch.flo - besuch.orte[0]) < 1.5 && besuch.sichtbar > 0, JSON.stringify(besuch));
    await q.evaluate(() => {
      document.querySelectorAll('.reise3d-schilder .reise-station')[4].click(); // wiederholen …
      LT.reise.onGameExit(); // … und zurück aus dem Spiel
    });
    await bereit(q, 'wald');
    await bilder(q, 2);
    const nach = await stand();
    add('nach dem Wiederholen: derselbe Ort, Flo an der gespielten Station', nach.kapitel === 'wald' && Math.abs(nach.flo - nach.orte[4]) < 1.5, JSON.stringify(nach));
    await q.evaluate(() => {
      document.querySelectorAll('.reise3d-schilder .reise-station')[1].click(); // antippen, aber …
      LT.reise.show({ journey: 'reise' }); // … noch während der Ansage woanders hin
      LT.reise.onGameExit(); // später kommt ein anderes Spiel zurück
    });
    await bereit(q, 'hof');
    add('abgebrochenes Wiederholen wird vergessen', (await stand()).kapitel === 'hof', JSON.stringify(await stand()));
    await ohneKarten();
    await q.evaluate(() => { LT.unlock.all = () => true; LT.reise.show({ journey: 'reise', chapter: 'wald' }); });
    await bereit(q, 'wald');
    await q.evaluate(() => document.querySelector('.reise-part[data-journey="schule"]').click());
    await q.waitForFunction(() => document.querySelector('.reise-screen[data-journey="schule"]'), null, SLOW);
    await q.evaluate(() => document.querySelector('.reise-part[data-journey="reise"]').click());
    await bereit(q, 'hof').catch(() => {});
    const teil = await q.evaluate(() => LT.w3d.reise.debug().kapitel);
    add('Teil wechseln und zurück: wieder der aktuelle Ort', teil === 'hof', String(teil));
    await q.evaluate(() => {
      document.querySelectorAll('.overlay').forEach((o) => o.remove());
      LT.reise.test.completePart1();
      window.__gesagt.length = 0;
      LT.reise.show({ journey: 'reise', chapter: 'wald' });
    });
    const fertig = await q.evaluate(() => window.__gesagt.join(' '));
    add('Reise geschafft: ein Ortswechsel nennt den Ort', /Zauberwald/.test(fertig), fertig);
    await q.close();
  }

  /* Schatzkisten-Feier: Zeichenfehler bzw. ausbleibende Bilder sperren den Bildschirm nicht */
  for (const [name, stoeren] of [
    ['Zeichenfehler während der Feier', () => { LT.w3d.reise.szene().anim.push(() => { throw new Error('Probe'); }); }],
    ['Feier kommt nicht zu Ende', () => {}],
  ]) {
    const ctx = await env.newContext({ viewport: { width: 760, height: 528 } });
    const q = await ctx.newPage(); // eigener Kontext: die Warnung in der Konsole ist hier gewollt
    await q.goto(env.url('/index.html?test&3d=1'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
    await q.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
    await q.evaluate(() => LT.w3d.start());
    await zeige(q, 'reise', 'wald', true);
    await bereit(q, 'wald');
    await q.evaluate(() => document.querySelectorAll('.overlay').forEach((o) => o.remove()));
    await bilder(q, 2);
    await q.evaluate((stoeren) => {
      LT.w3d.reise.feierGrenze = 4000;
      document.querySelector('.reise-chest').click();
      LT.w3d.reise.szene().kino.dauer = 1e6;
      new Function('return ' + stoeren)()();
    }, String(stoeren));
    const frei = await q.waitForFunction(() => document.querySelector('.reise-chest-overlay') && !document.querySelector('.reise3d-sperre') && !document.querySelector('.reise3d-feier'), null, SLOW).then(() => true, () => false);
    add(name + ': Sperre weg, Belohnungskarte da', frei, 'Bildschirm bleibt gesperrt');
    await ctx.close();
  }

  /* kleines Handy: der Knopf der Karte ist auch bei langem Text ganz zu sehen */
  {
    const q = await start({ width: 320, height: 568 });
    await zeige(q, 'reise', 'wald', true);
    await bereit(q, 'wald');
    await q.evaluate(() => document.querySelectorAll('.overlay').forEach((o) => o.remove()));
    await bilder(q, 2);
    await q.evaluate(() => document.querySelector('.reise-chest').click());
    await q.waitForSelector('.reise-chest-overlay.reise-unten .actions button', SLOW);
    await q.waitForTimeout(900);
    const knopf = await q.evaluate(() => {
      const R = LT.reise.test;
      const texte = R.chapters('reise').concat(R.chapters('schule')).flatMap((c) => [c.story, c.intro]).filter(Boolean);
      document.querySelector('.overlay.reise-unten .reise-story').textContent = texte.sort((a, b) => b.length - a.length)[0];
      const b = document.querySelector('.overlay.reise-unten .actions button'), r = b.getBoundingClientRect();
      const trifft = (y) => b.contains(document.elementFromPoint(r.left + r.width / 2, y));
      return { oben: trifft(r.top + 4), unten: trifft(r.bottom - 4), y: Math.round(r.bottom), h: window.innerHeight };
    });
    add('320×568: Knopf der Schatzkisten-Karte ganz sichtbar', knopf.oben && knopf.unten && knopf.y <= knopf.h, JSON.stringify(knopf));
    await q.close();
  }

  /* Rückfall: ein Fehler im Thema zeigt die flache Ansicht
     (eigener Kontext: die Warnung in der Konsole ist hier gewollt) */
  const ctx = await env.newContext({});
  const p = await ctx.newPage();
  await p.route('**/reise/themen/wald.js', (r) => r.fulfill({
    contentType: 'text/javascript',
    body: "LT.w3d.register('reiseThema', 'wald', function () { return { bauen() { throw new Error('Probe'); } }; });",
  }));
  await p.goto(env.url('/index.html?test&3d=1'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await p.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
  await p.evaluate(() => LT.w3d.start());
  await p.evaluate(() => LT.reise.show({ chapter: 'wald' }));
  const flach = await p.waitForFunction(() => document.querySelector('.reise-map') && !document.querySelector('.reise-screen.reise3d'), null, SLOW).then(() => true, () => false);
  add('Fehler im Thema → flache Karte', flach, 'keine flache Ansicht');
  await ctx.close();
  return out;
};
