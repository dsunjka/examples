'use strict';
/**
 * 3D-Reise (js/world3d/reise): alle Kapitel haben eine 3D-Welt, bauen ohne Fehler und bleiben
 * im Budget; Ladebild nicht antippbar; Kopfzeile flach; Speicher wird beim Verlassen frei;
 * Schatzkiste öffnet; geht etwas schief, kommt die flache Ansicht.
 * SwiftShader rendert auf der CPU – kleines Fenster, je Kapitel ein Bild, wenige Bildpunkte (tests/lib/drei.js).
 *   node tests/smoke.js --suite=3d --job=reise3d            alle Teile
 *   node tests/smoke.js --suite=3d --job=reise3d-befunde    ein Teil (siehe TEILE)
 */
const res = (name, ok, reason) => ({ name, ok: !!ok, reason: ok ? '' : reason || '' });
const teile = require('../lib/teile');
const drei = require('../lib/drei');
const SLOW = { timeout: 90000 };
const KAPITEL = {
  reise: ['wald', 'hof', 'meer', 'berge', 'wueste', 'eis', 'weltall', 'schloss'],
  schule: ['start', 'klasse', 'buecherei', 'markt', 'labor', 'garten', 'ausflug', 'fest'],
};

const TEILE = {
  kapitel: ['kapitel'],
  schatten: ['schatten'],
  kopf: ['kopf', 'knopf'], // teilen sich eine Seite
  befunde: ['befunde'],
  fehler: ['feier', 'rueckfall'],
};

module.exports = (teil) => async function reise3d(env) {
  const gehoert = teile(TEILE, teil);
  const out = [];
  const add = (name, ok, reason) => out.push(res('3D-Reise: ' + name, ok, reason));
  /** sehen: false, wo es nur um Knöpfe, Texte und Orte geht (drei.blind) */
  const start = async (viewport, extra = '', sehen = false) => {
    const page = await env.newPage({ viewport });
    if (!sehen) await drei.blind(page);
    // neben anderen Jobs lädt die Seite mit SwiftShader langsam
    await page.goto(env.url('/index.html?test&3d=1' + extra), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
    await page.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
    await drei.start(page);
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

  if (gehoert('kapitel') || gehoert('schatten')) {
  /* jedes Kapitel: 3D steht, Budget eingehalten, keine Fehler */
  const page = await start({ width: 760, height: 528 }, '', true);
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'warning' && /3D-Reise|Reise:/.test(m.text())) fehler.push(m.text()); });
  if (gehoert('kapitel')) {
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
  }

  if (gehoert('schatten')) {
  await page.evaluate(() => window.__sparsam(false)); // hier geht es um jedes einzelne Bild
  /* Speicher: im Spiel keine Schattenkarte mehr */
  await zeige(page, 'reise', 'wald', false);
  await bereit(page, 'wald');
  await page.evaluate(() => {
    document.querySelectorAll('.overlay').forEach((o) => o.remove());
    LT.w3d.reise.einfrieren({ qualitaet: 'high' });
    LT.w3d.renderer.shadowMap.needsUpdate = true; // die Welt hat die Selbst-Erneuerung abgeschaltet
  });
  await bilder(page, 2);
  const mem = await page.evaluate(async () => {
    const vorher = !!LT.w3d.reise.szene().sonne.shadow.map;
    LT.w3d.reise.einfrieren(null);
    LT.app.startGame('zaehlen', { level: 1, from: 'reise' });
    await new Promise((r) => setTimeout(r, 300));
    const s = LT.w3d.reise.szene();
    const danach = !!(s && s.sonne.shadow.map);
    LT.engine.stop();
    LT.app.showHome();
    return { vorher, danach };
  });
  add('Schattenkarte wird fürs Spiel freigegeben', mem.vorher && !mem.danach, JSON.stringify(mem));

  /* Echte Schatten: werden wirklich gezeichnet (im Budget), ohne 3D-Welt zu verstellen */
  await zeige(page, 'reise', 'wald', false);
  await bereit(page, 'wald');
  const stufe = async (qualitaet) => {
    await page.evaluate((q) => {
      document.querySelectorAll('.overlay').forEach((o) => o.remove());
      LT.w3d.reise.einfrieren({ t: 6, qualitaet: q });
    }, qualitaet);
    await bilder(page, 2);
    return page.evaluate(() => {
      const d = LT.w3d.reise.debug(), S = LT.w3d.reise.szene(), R = LT.w3d.renderer;
      return Object.assign({ calls: d.calls, tri: d.triangles, karte: !!S.sonne.shadow.map, selbst: R.shadowMap.autoUpdate, fehler: R.getContext().getError() }, d.schatten);
    });
  };
  const hoch = await stufe('high');
  add(`Schatten: Figuren, Bauten und Bäume werfen sie (${hoch.aufrufe} Draw-Calls, ${hoch.dreiecke} Dreiecke Schatten-Durchgang)`,
    hoch.an && hoch.karte && hoch.werfer > 3 && hoch.aufrufe > 0 && hoch.dreiecke > 0 && hoch.calls <= 250 && hoch.tri <= 350000 && !hoch.fehler, JSON.stringify(hoch));
  /* Funken und Staub ändern das Bild, aber nicht, wer Schatten wirft (sonst flackert es) */
  await page.evaluate(() => {
    const S = LT.w3d.reise.szene(), p = S.flo.figur.root.position.clone();
    p.y += 2;
    for (let i = 0; i < 3; i++) S.funken(p, ['#fff3a0'], 12);
  });
  const funkig = await stufe('high');
  add('Schatten: fliegende Funken ändern nichts an den Werfern (1 Draw-Call)',
    hoch.aufrufe === 1 && funkig.aufrufe === 1 && funkig.dreiecke === hoch.dreiecke && funkig.werfer === hoch.werfer && funkig.baeume === hoch.baeume && funkig.calls <= 250, JSON.stringify({ hoch, funkig }));
  const niedrig = await stufe('low');
  add('Schatten: auf der niedrigen Stufe aus', !niedrig.an && !niedrig.aufrufe, JSON.stringify(niedrig));
  const waisen = await page.evaluate(() => {
    const S = LT.w3d.reise.szene();
    const f = S.scene.getObjectByName('kontaktschatten'), da = new Set();
    const a = f.instanceMatrix.array, ort = (x, z) => Math.round(x * 100) + ':' + Math.round(z * 100);
    for (let i = 0; i < f.count; i++) if (a[i * 16 + 5]) da.add(ort(a[i * 16 + 12], a[i * 16 + 14]));
    let weg = 0, verwaist = 0;
    S.scene.traverse((o) => {
      const l = o.isInstancedMesh && o.userData.orig;
      if (!l) return;
      for (let i = o.userData.anzahl; i < o.userData.voll; i++) { weg++; if (da.has(ort(l[i * 16 + 12], l[i * 16 + 14]))) verwaist++; }
    });
    return { weg, verwaist };
  });
  add(`Kontaktschatten: keiner unter weggelassenen Pflanzen (${waisen.weg} weggelassen)`, waisen.weg > 50 && !waisen.verwaist, JSON.stringify(waisen));
  await stufe('high');
  const lahm = await page.evaluate(() => {
    const S = LT.w3d.reise.szene();
    for (let i = 0; i < 100; i++) S.glanz.messe(100);
    return S.glanz.info();
  });
  const ohneS = await stufe('high');
  add('Schatten: bricht die Bildrate ein, läuft die Szene ohne weiter', !lahm.an && lahm.grund === 'Bildrate' && !ohneS.an && !ohneS.karte && ohneS.calls > 40, JSON.stringify({ lahm, ohneS }));
  /* meldet WebGL beim ersten Schattenbild einen Fehler: gleich noch einmal ohne zeichnen */
  await page.evaluate(() => {
    LT.w3d.reise.einfrieren({ t: 6, qualitaet: 'high' }); // sonst wählt SwiftShader „low“ (ohne Schatten)
    LT.w3d.reiseGlanz.zuruecksetzen();
    const gl = LT.w3d.renderer.getContext(), echt = gl.getError.bind(gl);
    let einmal = true;
    gl.getError = () => { const e = echt(); if (einmal && LT.w3d.reise.szene()?.sonne.castShadow) { einmal = false; return gl.INVALID_OPERATION; } return e; };
  });
  await zeige(page, 'reise', 'hof', false);
  await bereit(page, 'hof');
  await bilder(page, 2);
  const krank = await page.evaluate(() => {
    delete LT.w3d.renderer.getContext().getError;
    const d = LT.w3d.reise.debug();
    const r = { calls: d.calls, grund: d.schatten.grund, an: d.schatten.an, da: !!document.querySelector('.reise-screen.reise3d') };
    LT.w3d.reiseGlanz.zuruecksetzen();
    LT.w3d.reise.einfrieren(null);
    return r;
  });
  add('Schatten: WebGL-Fehler → ohne Schatten, die Reise bleibt in 3D', !krank.an && /^WebGL-Fehler/.test(krank.grund) && krank.da && krank.calls > 40, JSON.stringify(krank));
  /* beim Verlassen gehört der gemeinsame Renderer wieder ganz der Welt */
  const zurueck = await page.evaluate(async () => {
    const R = LT.w3d.renderer;
    LT.app.showHome();
    await new Promise((r) => setTimeout(r, 600));
    return { selbst: R.shadowMap.autoUpdate, karte: R.shadowMap.enabled, ton: R.toneMapping, buehne: !!LT.w3d.reise.debug().bereit };
  });
  add('Schatten: nach der Reise ist der Renderer wie vorher (Welt erneuert ihre Schatten selbst)', zurueck.selbst === false && !zurueck.buehne, JSON.stringify(zurueck));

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
  }
  await page.close();
  }

  /* Kopfzeile: flach, auch auf kleinen Telefonen */
  const kleine = gehoert('kopf') ? await start({ width: 390, height: 844 }) : null; // eine Seite für alle Größen: Der Start kostet am meisten
  if (kleine) for (const [w, h, max1] of [[390, 844, 0.18], [667, 375, 0.2], [320, 568, 0.25]]) {
    const p = kleine;
    await p.setViewportSize({ width: w, height: h });
    await zeige(p, 'reise', 'wald', false);
    await bereit(p, 'wald');
    const unten = await p.evaluate(() => Math.round(document.querySelector('.reise3d-kopf').getBoundingClientRect().bottom));
    add(`Kopfzeile ${w}×${h}: ${unten} px (höchstens ${Math.round(max1 * 100)} %)`, unten <= h * max1, String(unten));
  }

  /* Befunde aus der Prüfung: Fortschritt, Sterne, Ziel, Schloss, Besuch, gemerkter Ort, Feier */
  if (gehoert('befunde')) {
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
  if (gehoert('feier')) for (const [name, stoeren] of [
    ['Zeichenfehler während der Feier', () => { LT.w3d.reise.szene().anim.push(() => { throw new Error('Probe'); }); }],
    ['Feier kommt nicht zu Ende', () => {}],
  ]) {
    const ctx = await env.newContext({ viewport: { width: 760, height: 528 } });
    const q = await ctx.newPage(); // eigener Kontext: die Warnung in der Konsole ist hier gewollt
    await drei.blind(q);
    await q.goto(env.url('/index.html?test&3d=1'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
    await q.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
    await drei.start(q);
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
  if (gehoert('knopf')) {
    const q = kleine; // steht noch auf 320×568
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
  if (gehoert('rueckfall')) {
  const ctx = await env.newContext({});
  const p = await ctx.newPage();
  await p.route('**/reise/themen/wald.js', (r) => r.fulfill({
    contentType: 'text/javascript',
    body: "LT.w3d.register('reiseThema', 'wald', function () { return { bauen() { throw new Error('Probe'); } }; });",
  }));
  await drei.blind(p);
  await p.goto(env.url('/index.html?test&3d=1'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await p.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
  await drei.start(p);
  await p.evaluate(() => LT.reise.show({ chapter: 'wald' }));
  const flach = await p.waitForFunction(() => document.querySelector('.reise-map') && !document.querySelector('.reise-screen.reise3d'), null, SLOW).then(() => true, () => false);
  add('Fehler im Thema → flache Karte', flach, 'keine flache Ansicht');
  await ctx.close();
  }
  return out;
};

/* ------------------------------------------------------------------ Spielinseln */
/**
 * Spielinseln als 3D-Wanderung (js/core/insel3d.js), Vorschule, Klasse 4 und Klasse 5: jede Insel erscheint in 3D
 * ohne Kartenraster, bleibt im Budget, jede Station ist über die Pfeile erreichbar und startet nach
 * zweimal Tippen ihr Spiel – auch von weiter weg, zweimal auf dieselbe Stelle; zurück steht Flo
 * dort. Der 👆 kommt erst, wenn das Schild zu sehen ist. Ohne 3D (auch: WebGL-Kontext weg) gilt
 * das Kartenraster.
 */
const SCHIEF_MAX = 0.25; // so viele Sekunden der Szene darf Flos Schild nach der Ankunft höchstens noch versetzt hängen (gemessen: 0 bis 0,06)
const WEGE = 4; // so viele Teile teilen sich die Inseln (nach Zahl der Spiele ausgewogen)
const INSEL_TEILE = {
  weg1: ['weg1'], weg2: ['weg2'], weg3: ['weg3'], weg4: ['weg4'],
  stelle: ['stelle'],
  wechsel: ['wechsel', 'hand', 'kontext'],
  rueckfall: ['leer', 'rueckfall', 'ohne3d'],
};
module.exports.inseln = (teil) => async function inseln3d(env) {
  const gehoert = teile(INSEL_TEILE, teil);
  const wege = [1, 2, 3, 4].filter((n) => gehoert('weg' + n));
  const out = [];
  const add = (name, ok, reason) => out.push(res('3D-Inseln: ' + name, ok, reason));
  const URL = '/index.html?test&3d=1&preview=1';
  const oeffneSeite = async (page, url = URL) => {
    await drei.blind(page); // die Weltkarte davor sieht niemand an
    await page.goto(env.url(url), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
    await page.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
    await page.evaluate(() => {
      // zwischen den beiden Tippern wartet die Prüfung auf echte Bilder: die Frist fürs zweite Tippen läuft deshalb in echter Zeit
      LT.ui.ARM_MS *= window.__tempo || 1;
      // mitschreiben, was Flo sagt
      window.__gesagt = [];
      const say = LT.speech.say;
      LT.speech.say = function (t) { window.__gesagt.push(t); return say.apply(this, arguments); };
    });
    return page;
  };
  const bereit = (page, id) => page.waitForFunction((id) => {
    const d = LT.w3d.reise.debug();
    return d.bereit && d.kapitel === 'insel-' + id && !document.querySelector('.reise3d-warten') && !!d.stationen;
  }, id, SLOW);
  const bilder = (page, n) => page.evaluate((n) => new Promise((res) => {
    const W = LT.w3d, f = W.stats.frames, t0 = performance.now();
    (function p() { if (W.stats.frames >= f + n || performance.now() - t0 > 60000) res(); else setTimeout(p, 30); })();
  }), n);
  const zeige = (page, id) => page.evaluate((id) => {
    document.querySelectorAll('.overlay').forEach((o) => o.remove());
    LT.app.showHome();
    LT.app.showArea(id);
  }, id);
  /** Wartet, bis die Kamera an Station i steht und deren Schild zu sehen ist */
  const anStation = (page, i) => page.waitForFunction((i) => {
    const s = LT.w3d.reise.szene(), d = LT.w3d.reise.debug();
    return !!(d.stationen && d.stationen[i].bild) && Math.abs(d.sicht - (s.stationen[i].s + 0.7)) < 0.6 && !d.flo.laeuft;
  }, i, SLOW).then(() => true, () => false);
  /** echtes Tippen auf das Schild (nur, wenn dort nichts davor liegt) */
  const tippe = async (page, id) => {
    const p = await page.evaluate((id) => {
      const k = document.querySelector(`.insel3d-schild[data-game="${id}"] .game-card`);
      const r = k && k.getBoundingClientRect();
      if (!r) return null;
      const x = r.left + r.width / 2, y = r.top + r.height / 2, da = document.elementFromPoint(x, y);
      return { x, y, frei: k.contains(da), davor: da ? da.className || da.tagName : '' };
    }, id);
    if (p && p.frei) await page.mouse.click(p.x, p.y);
    return p;
  };

  if (wege.length || gehoert('stelle') || gehoert('wechsel')) {
  const page = await env.newPage({ viewport: { width: 390, height: 750 } });
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'warning' && /3D-Reise|Reise:/.test(m.text())) fehler.push(m.text()); });
  // Schilder der Welt sind gezeichnet (Canvas), das Stylesheet erreicht sie nicht: mitschreiben, was dort ankommt
  if (gehoert('wechsel')) await page.addInitScript(() => {
    window.__gemalt = new Set();
    const P = CanvasRenderingContext2D.prototype;
    ['fillText', 'strokeText'].forEach((m) => { const o = P[m]; P[m] = function (t, ...rest) { window.__gemalt.add(String(t)); return o.call(this, t, ...rest); }; });
  });
  await oeffneSeite(page);
  await drei.start(page);

  if (wege.length) {
  const gesehen = new Set(), ohne = [], raster = [], zuViel = [], fehlt = [], falsch = [], zurueck = [], kopf = [], geschenk = [], schief = [];
  const jede = []; // [{ stufe, id }] für das Budget im großen Bild
  let max = [0, 0], spieleZahl = 0;
  // alle Inseln der drei Lernstufen sammeln und auf die Teile verteilen (die größten zuerst, immer in den leersten Teil)
  const alle = [];
  for (const stufe of ['vorschule', 'klasse4', 'klasse5']) {
    const inseln = await page.evaluate((stufe) => {
      LT.progress.settings().stage = stufe;
      return LT.areas.filter((a) => a.id !== 'kino' && LT.areaShown(a.id)).map((a) => ({ id: a.id, spiele: LT.shownGamesOfArea(a.id).map((g) => g.id) }));
    }, stufe);
    for (const { id, spiele } of inseln) {
      // Inseln, die es in mehreren Stufen mit denselben Spielen gibt, nur einmal
      const schluessel = id + ':' + spiele.join(',');
      if (gesehen.has(schluessel)) continue;
      gesehen.add(schluessel);
      alle.push({ stufe, id, spiele });
    }
  }
  const last = Array(WEGE).fill(0);
  alle.slice().sort((a, b) => b.spiele.length - a.spiele.length).forEach((x) => { const t = last.indexOf(Math.min(...last)); last[t] += x.spiele.length + 2; x.weg = t + 1; });
  {
    for (const { stufe, id, spiele } of alle.filter((x) => wege.includes(x.weg))) {
      await page.evaluate((stufe) => { LT.progress.settings().stage = stufe; }, stufe);
      jede.push({ stufe, id });
      await drei.sehend(page); // jede Insel wird wirklich gezeichnet: am Anfang und in der Wegmitte
      await zeige(page, id);
      if (!(await bereit(page, id).then(() => true, () => false))) { ohne.push(id); continue; }
      const da = await page.evaluate(() => {
        const d = LT.w3d.reise.debug(), s = document.querySelector('.area-screen');
        return {
          keys: d.stationen.map((x) => x.key).sort().join(), schilder: s.querySelectorAll('.insel3d-schild .game-card').length,
          raster: s.querySelectorAll('.grid').length, kiste: d.truhe, tor: d.tor,
          maskottchen: !LT.ui.mascot().classList.contains('hidden'),
          knoepfe: ['.topbar [aria-label="Zurück"]', '.topbar .title', '.topbar .star-counter'].filter((q) => !s.querySelector(q)),
          buch: !!s.querySelector('.area-book-row .btn'),
        };
      });
      if (da.keys !== spiele.slice().sort().join() || da.schilder !== spiele.length) fehlt.push(`${id}: ${da.keys} statt ${spiele}`);
      if (da.raster || da.kiste !== null || da.tor || da.maskottchen) raster.push(`${id} ${JSON.stringify(da)}`);
      if (da.knoepfe.length || da.buch !== (id === 'wissen')) kopf.push(`${id} ${JSON.stringify(da)}`);
      // jede Station trägt ihren eigenen Gegenstand, nicht das Ersatzbild (Geschenk)
      const ersatz = await page.evaluate(() => {
        const bekannt = LT.w3d.reise.szene().zeichen;
        return LT.w3d.reise.szene().stationen.filter((o) => !bekannt.includes(o.info.icon)).map((o) => o.info.game);
      });
      if (ersatz.length) geschenk.push(id + ': ' + ersatz);
      // Budget: am Anfang und in der Wegmitte
      for (const sicht of [null, 9 + Math.floor(spiele.length / 2) * 9.6]) {
        await page.evaluate((sicht) => LT.w3d.reise.einfrieren({ t: 6, qualitaet: 'high', sicht }), sicht);
        await bilder(page, 1);
        const d = await page.evaluate(() => LT.w3d.reise.debug());
        max = [Math.max(max[0], d.calls), Math.max(max[1], d.triangles)];
        if (d.calls > 250 || d.triangles > 350000) zuViel.push(`${id} ${d.calls}/${d.triangles}`);
        await page.evaluate(() => LT.w3d.reise.einfrieren(null));
      }
      // jede Station: mit den Pfeilen hin, zweimal tippen, zurück (dabei geht es um Weg, Schild und Spiel)
      await drei.sehend(page, false);
      const ids = await page.evaluate(() => LT.w3d.reise.debug().stationen.map((x) => x.key));
      for (let i = 0; i < ids.length; i++) {
        spieleZahl++;
        await page.evaluate((i) => {
          const R = LT.w3d.reise;
          for (let n = 0; n < 40 && R.fokus() !== i; n++) document.querySelector(R.fokus() < i ? '.insel3d-pfeil.is-weiter' : '.insel3d-pfeil.is-zurueck').click();
          /* Bild für Bild mitschreiben, wie lange Flos Schild nach der Ankunft (wie anStation) noch versetzt hängt, in Sekunden der Szene
             (sie rechnet je Bild höchstens 0,05 s): So zählt weder, wie schnell der Rechner ist, noch, wann die Prüfung nachsieht. */
          const S = R.szene(), el = document.querySelectorAll('.insel3d-schild')[i], o = (window.__lage = { da: false, schief: 0, fertig: false });
          let bild = LT.w3d.stats.frames, zeit = performance.now(), ruhig = 0;
          (function schau() {
            if (window.__lage !== o || R.szene() !== S) return;
            const n = LT.w3d.stats.frames - bild, dt = Math.min(n * 0.05, (performance.now() - zeit) / 1000);
            if (n) {
              bild += n; zeit = performance.now();
              if (o.da) { if (el.classList.contains('insel-versetzt')) { o.schief += dt; ruhig = 0; } else if (++ruhig === 2) { o.fertig = true; return; } }
              else o.da = !el.classList.contains('reise3d-weg') && Math.abs(S.sicht - (S.stationen[i].s + 0.7)) < 0.6 && !S.flo.weg;
            }
            requestAnimationFrame(schau);
          })();
        }, i);
        if (!(await anStation(page, i))) {
          const lage = await page.evaluate((i) => { const d = LT.w3d.reise.debug(); return { sicht: d.sicht, soll: LT.w3d.reise.szene().stationen[i].s + 0.7, fokus: LT.w3d.reise.fokus(), schild: !!d.stationen[i].bild, flo: d.flo, screen: LT.app.screen }; }, i);
          fehlt.push(`${id}/${ids[i]}: nicht erreichbar ${JSON.stringify(lage)}`);
          continue;
        }
        await bilder(page, 2);
        // Flos Schild hängt über seinem Gegenstand (kein vom Weg her gemerkter Ausweichplatz), und zwar von der Ankunft an
        await page.waitForFunction(() => window.__lage.fertig, null, { timeout: 3000 }).catch(() => {});
        const lage = await page.evaluate(() => window.__lage);
        if (!lage.fertig || lage.schief > SCHIEF_MAX) schief.push(`${id}/${ids[i]} ${lage.schief.toFixed(2)} s`);
        const eins = await tippe(page, ids[i]);
        const scharf = await page.evaluate(() => ({ screen: LT.app.screen, armed: [...document.querySelectorAll('.insel3d-schild .is-armed')].map((k) => k.parentElement.dataset.game).join() }));
        if (!eins || !eins.frei || scharf.screen !== 'area' || scharf.armed !== ids[i]) { falsch.push(`${id}/${ids[i]} 1. Tippen: ${JSON.stringify([eins, scharf])}`); continue; }
        await anStation(page, i);
        await bilder(page, 2);
        const zwei = await tippe(page, ids[i]);
        const spiel = await page.evaluate(() => ({ screen: LT.app.screen, game: LT.engine.current && LT.engine.current.id }));
        if (spiel.screen !== 'game' || spiel.game !== ids[i]) { falsch.push(`${id}/${ids[i]} 2. Tippen: ${JSON.stringify([zwei, spiel])}`); if (spiel.screen !== 'game') continue; }
        await page.evaluate(() => { document.querySelectorAll('.overlay').forEach((o) => o.remove()); window.__gesagt.length = 0; document.querySelector('.topbar [aria-label="Zurück"]').click(); });
        const wieder = await bereit(page, id).then(() => true, () => false);
        const stand = wieder && await page.evaluate((i) => Math.abs(LT.w3d.reise.debug().flo.s - (LT.w3d.reise.szene().stationen[i].s - 0.9)) < 0.1, i);
        if (!stand) zurueck.push(`${id}/${ids[i]}`);
      }
    }
  }
  const wo = wege.length < WEGE ? `Teil ${wege}: ${jede.map((x) => x.id).join(', ')}` : 'alle';
  add(`jede Insel der drei Lernstufen erscheint in 3D (${gesehen.size}; ${wo})`, !ohne.length && gesehen.size >= 18 && jede.length > 0, 'ohne 3D: ' + ohne.join(', '));
  add('je Spiel eine Station mit seiner Karte als Schild', !fehlt.length, fehlt.slice(0, 5).join(' | '));
  add('jedes Spiel hat seinen eigenen Gegenstand am Weg', !geschenk.length, geschenk.join(' | '));
  add('kein Kartenraster, keine Kiste, kein Tor, Flo nur in der Szene', !raster.length, raster.slice(0, 3).join(' | '));
  add('Kopfzeile: Zurück, Inselname, Sterne; Forscherbuch nur auf der Forscherinsel', !kopf.length, kopf.slice(0, 3).join(' | '));
  add(`Budget je Insel (höchstens ${max[0]} von 250 Draw-Calls, ${max[1]} von 350000 Dreiecken)`, !zuViel.length, zuViel.join(', '));
  add(`alle ${spieleZahl} Stationen: 1. Tippen stellt vor, 2. startet das richtige Spiel`, !falsch.length, falsch.slice(0, 4).join(' | '));
  add('zurück aus dem Spiel: Flo steht an der gespielten Station', !zurueck.length, zurueck.slice(0, 5).join(', '));
  add('Flos Schild steht über seinem Gegenstand', !schief.length, schief.slice(0, 8).join(', '));

  /* Budget im großen Querformat: dort ist am meisten im Bild */
  await page.setViewportSize({ width: 1180, height: 820 });
  let gross = { calls: 0, triangles: 0, wo: '' };
  const teuer = [];
  for (const { stufe, id } of jede.filter((x) => !ohne.includes(x.id))) {
    await page.evaluate((stufe) => { LT.progress.settings().stage = stufe; }, stufe);
    await zeige(page, id);
    await bereit(page, id);
    for (const sicht of [5.5, 17, 34, 52]) {
      await page.evaluate((sicht) => LT.w3d.reise.einfrieren({ t: 6, qualitaet: 'high', sicht }), sicht);
      await bilder(page, 1);
      const d = await page.evaluate(() => LT.w3d.reise.debug());
      if (d.calls > gross.calls) gross = { calls: d.calls, triangles: Math.max(gross.triangles, d.triangles), wo: id };
      gross.triangles = Math.max(gross.triangles, d.triangles);
      if (d.calls > 250 || d.triangles > 350000) teuer.push(`${id}@${sicht} ${d.calls}/${d.triangles}`);
      await page.evaluate(() => LT.w3d.reise.einfrieren(null));
    }
  }
  add(`Budget 1180×820 (höchstens ${gross.calls} von 250 Draw-Calls [${gross.wo}], ${gross.triangles} von 350000 Dreiecken)`, !teuer.length, teuer.join(', '));
  add('keine Fehler', !fehler.length, fehler.slice(0, 4).join(' | '));
  await page.setViewportSize({ width: 390, height: 750 });
  }

  if (gehoert('stelle')) {
  /* Zweimal auf dieselbe Stelle: das angetippte Schild läuft nicht davon, auch wenn Flo losgeht */
  const davon = [];
  let doppelt = 0;
  for (const id of ['zahlen', 'sprache', 'mathe1']) {
    await page.evaluate(() => { LT.progress.settings().stage = 'vorschule'; });
    // Flo wieder an den Anfang: von dort sind mehrere Schilder abseits zu sehen
    const frisch = async () => {
      await page.evaluate((id) => { LT.app.showHome(); LT.insel3d.merke(id, LT.shownGamesOfArea(id)[0].id); }, id);
      await zeige(page, id);
      await bereit(page, id);
      await bilder(page, 4);
    };
    await frisch();
    const andere = await page.evaluate(() => [...document.querySelectorAll('.insel3d-schild:not(.reise3d-weg):not(.insel-hier)')].map((h) => h.dataset.game));
    for (const g of andere) {
      await frisch();
      const eins = await tippe(page, g);
      if (!eins || !eins.frei) continue;
      doppelt++;
      await page.waitForFunction(() => !LT.w3d.reise.debug().flo.laeuft, null, SLOW);
      await bilder(page, 6);
      await page.mouse.click(eins.x, eins.y);
      const spiel = await page.waitForFunction((g) => LT.app.screen === 'game' && LT.engine.current && LT.engine.current.id === g, g, { timeout: 5000 }).then(() => true, () => false);
      if (!spiel) davon.push(`${id}/${g} bei ${Math.round(eins.x)},${Math.round(eins.y)}`);
    }
  }
  add(`zweimal auf dieselbe Stelle startet das Spiel (${doppelt} Schilder abseits von Flo)`, !davon.length && doppelt >= 6, davon.join(', '));

  add('keine Fehler', !fehler.length, fehler.slice(0, 4).join(' | '));
  }

  if (gehoert('wechsel')) {
  /* Flos Station ist golden gerahmt, das kleine Schild (nur Symbol) rund */
  await zeige(page, 'zahlen');
  await bereit(page, 'zahlen');
  await bilder(page, 2);
  const stil = await page.evaluate(() => {
    const hier = document.querySelector('.insel3d-schild.insel-hier');
    const gold = getComputedStyle(hier.querySelector('.game-card')).boxShadow;
    const klein = document.querySelector('.insel3d-schild:not(.insel-hier)');
    const war = klein.classList.contains('insel-klein');
    klein.classList.add('insel-klein');
    const c = getComputedStyle(klein.querySelector('.game-card')), rund = c.borderTopLeftRadius + ' ' + c.paddingTop;
    klein.classList.toggle('insel-klein', war);
    return { gold, rund };
  });
  add('Flos Schild golden gerahmt, Symbolschild rund', stil.gold.includes('rgb(255, 197, 51)') && stil.rund === '50% 0px', JSON.stringify(stil));
  add('keine Fehler', !fehler.length, fehler.slice(0, 4).join(' | '));

  /* Forscherbuch, Inselname, Flo, Kino, Wechsel zwischen Inseln */
  await page.evaluate(() => { LT.progress.settings().stage = 'vorschule'; });
  await zeige(page, 'wissen');
  await bereit(page, 'wissen');
  const sagt = await page.evaluate(() => {
    const G = window.__gesagt, o = {};
    G.length = 0; document.querySelector('.topbar .title').click(); o.titel = G.join(' ');
    G.length = 0; LT.w3d.reise.szene().klicks.forEach((k) => { if (k.objekt === LT.w3d.reise.szene().flo.figur.root) k.fn(); }); o.flo = G.join(' ');
    o.name = LT.areaById('wissen').title; o.hallo = LT.areaById('wissen').hello;
    return o;
  });
  add('Inselname und Flo antippen: Flo sagt, wo man ist', sagt.titel.includes(sagt.name) && sagt.flo.includes(sagt.hallo), JSON.stringify(sagt));
  // hin und her: nach derselben Insel liegen wieder gleich viele Geometrien im Speicher
  const speicher = async (id) => {
    await zeige(page, id);
    await bereit(page, id);
    await page.evaluate(() => LT.w3d.reise.einfrieren({ t: 6, qualitaet: 'high' }));
    await bilder(page, 3);
    const n = await page.evaluate(() => LT.w3d.renderer.info.memory.geometries);
    await page.evaluate(() => LT.w3d.reise.einfrieren(null));
    return n;
  };
  const wechsel = [];
  for (const id of ['wissen', 'formen', 'wissen', 'formen', 'wissen']) wechsel.push(await speicher(id));
  add('andere Insel: alte Szene entsorgt', wechsel[4] <= wechsel[2] + 3 && wechsel[3] <= wechsel[1] + 3, 'Geometrien wissen/formen im Wechsel: ' + wechsel.join(', '));
  await page.evaluate(() => LT.app.showHome());
  const frei = await page.evaluate(() => ({ szene: !!LT.w3d.reise.szene(), maskottchen: !LT.ui.mascot().classList.contains('hidden') }));
  add('Weltkarte: Inselszene freigegeben, Flo wieder in der Ecke', !frei.szene && frei.maskottchen, JSON.stringify(frei));
  await zeige(page, 'kino');
  const kino = await page.evaluate(() => ({ insel3d: !!document.querySelector('.insel3d'), filme: document.querySelectorAll('.area-screen .kino-ticket').length, hero: !!document.querySelector('.area-hero') }));
  const schrift = await page.evaluate(() => ({ gross: LT.schrift.nurGross(), klein: [...window.__gemalt].filter((t) => /[a-zäöüß]/.test(t)), woerter: [...window.__gemalt].filter((t) => /[A-ZÄÖÜ]{3}/.test(t)) }));
  add(`Vorschule: alles Gezeichnete der 3D-Welt steht in Großbuchstaben (${schrift.woerter.length} Wörter)`, schrift.gross && !schrift.klein.length && schrift.woerter.length > 0, JSON.stringify(schrift));
  add('Kino-Insel bleibt, wie sie ist', !kino.insel3d && kino.filme > 0 && kino.hero, JSON.stringify(kino));

  }
  await page.close();
  }

  /* 👆 auf das neue Spiel: erst, wenn Flo dort ist und das Schild zu sehen (echtes Freischalten) */
  if (gehoert('hand')) {
    const ctx = await env.newContext({ viewport: { width: 390, height: 750 } });
    const p = await ctx.newPage();
    await oeffneSeite(p, URL + '&unlock=real');
    await drei.start(p);
    const neu = await p.evaluate(() => {
      LT.config.test = false; // Flo läuft wirklich
      LT.unlock.ensure();
      const P = LT.progress.profile, ids = LT.shownGamesOfArea('zahlen').map((g) => g.id);
      P.unlocked.islands.zahlen = Date.now();
      ids.forEach((id) => { P.unlocked.games[id] = Date.now(); });
      ids.slice(0, -1).forEach((id) => LT.unlock.markSeen('game', id));
      P.unlockQueue = [];
      LT.insel3d.merke('zahlen', ids[0]);
      // Augenblick festhalten, in dem der Finger erscheint
      window.__hand = null;
      new MutationObserver((_, mo) => {
        const h = document.querySelector('.tap-hint');
        if (!h) return;
        mo.disconnect();
        const c = document.querySelector(`.insel3d-schild[data-game="${ids[ids.length - 1]}"]`), r = c.getBoundingClientRect();
        const x = parseFloat(h.style.left), y = parseFloat(h.style.top);
        window.__hand = { x, y, zu: !c.classList.contains('reise3d-weg'), drauf: x >= r.left && x <= r.right && y >= r.top && y <= r.bottom };
      }).observe(document.body, { childList: true });
      LT.app.showArea('zahlen');
      return ids[ids.length - 1];
    });
    await p.waitForFunction(() => !!window.__hand, null, SLOW).catch(() => {});
    const hand = await p.evaluate(() => window.__hand);
    add('👆 zeigt erst auf das sichtbare Schild des neuen Spiels', !!hand && hand.zu && hand.drauf, neu + ' ' + JSON.stringify(hand));
    await ctx.close();
  }

  /* WebGL-Kontext geht auf der offenen Insel verloren und kommt nicht wieder → Karten */
  if (gehoert('kontext')) {
    const ctx = await env.newContext({ viewport: { width: 390, height: 750 } });
    const p = await ctx.newPage();
    await oeffneSeite(p);
    await drei.start(p);
    await zeige(p, 'zahlen');
    await bereit(p, 'zahlen');
    await p.evaluate(() => LT.w3d.renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
    const da = await p.waitForSelector('.area-screen:not(.insel3d) .grid > .game-card', { timeout: 20000 }).then(() => true, () => false);
    const r = await p.evaluate(() => {
      const s = document.querySelector('.area-screen');
      return { karten: s.querySelectorAll('.grid > .game-card').length, soll: LT.shownGamesOfArea('zahlen').length, reste: s.querySelectorAll('.insel3d-schilder, .insel3d-pfeile, .insel3d-punkte, .reise3d-feld').length };
    });
    add('WebGL-Kontext weg → Kartenraster', da && r.karten === r.soll && !r.reste, JSON.stringify(r));
    await ctx.close();
  }

  const rasterDa = (p) => p.waitForSelector('.area-screen:not(.insel3d) .grid > .game-card', SLOW).then(() => true, () => false);
  /* Die Szene kommt nicht auf die Leinwand (so auf dem iPhone mit Leuchtschein): statt blauer
     Fläche mit Schildern die Karten bzw. die flache Reise-Karte */
  if (gehoert('leer')) {
    const ctx = await env.newContext({ viewport: { width: 390, height: 750 } });
    const p = await ctx.newPage();
    await oeffneSeite(p);
    await drei.start(p);
    await drei.sehend(p);
    await p.evaluate(() => {
      const r = LT.w3d.renderer, echt = r.render.bind(r);
      r.render = (szene, kamera) => {
        if (szene === LT.w3d.scene) { echt(szene, kamera); return; }
        const gl = r.getContext();
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      };
    });
    await zeige(p, 'zahlen');
    const da = await rasterDa(p);
    const reste = await p.evaluate(() => document.querySelectorAll('.insel3d-schilder, .insel3d-pfeile, .reise3d-feld').length);
    add('leere Leinwand → Kartenraster', da && !reste, JSON.stringify({ da, reste }));
    await p.evaluate(() => { document.querySelectorAll('.overlay').forEach((o) => o.remove()); LT.app.showHome(); LT.reise.show({ chapter: 'wald' }); });
    const flachDa = await p.waitForFunction(() => document.querySelector('.reise-map') && !document.querySelector('.reise-screen.reise3d'), null, SLOW).then(() => true, () => false);
    add('leere Leinwand → flache Reise-Karte', flachDa, 'keine flache Ansicht');
    await ctx.close();
  }

  /* Rückfall: Fehler im Thema, hängendes Laden, 3D in den Einstellungen aus, ohne 3D */
  const karten = (p) => p.evaluate(() => {
    const s = document.querySelector('.area-screen'), k = [...s.querySelectorAll('.grid > .game-card')];
    return {
      n: k.length, soll: LT.shownGamesOfArea('zahlen').length,
      reste: s.querySelectorAll('.insel3d-schilder, .insel3d-pfeile, .reise3d-feld, .reise3d-laden, .reise3d-zurueck').length + (s.matches('.insel3d, .reise3d-warten') ? 1 : 0),
      maskottchen: !LT.ui.mascot().classList.contains('hidden'),
      hallo: window.__gesagt.filter((t) => t.includes(LT.areaById('zahlen').hello)).length,
      sichtbar: k.length ? k[0].getBoundingClientRect().height > 40 : false,
    };
  });
  const flach = (r) => r.n === r.soll && r.n > 0 && !r.reste && r.maskottchen && r.hallo === 1 && r.sichtbar;
  if (gehoert('rueckfall')) for (const [name, datei, stoeren] of [
    ['Fehler im Thema', 'hof', null],
    ['hängendes Laden', null, () => { LT.w3d.reise.ladeGrenze = 700; LT.w3d.ready = new Promise(() => {}); }],
    ['3D-Welt in den Einstellungen aus', null, () => { LT.progress.settings().graphics = 'off'; LT.w3d.enabled = false; }],
  ]) {
    const ctx = await env.newContext({ viewport: { width: 390, height: 750 } });
    const p = await ctx.newPage(); // eigener Kontext: eine Warnung in der Konsole ist hier gewollt
    if (datei) {
      await p.route(`**/reise/themen/${datei}.js`, (r) => r.fulfill({
        contentType: 'text/javascript',
        body: `LT.w3d.register('reiseThema', '${datei}', function () { return { bauen() { throw new Error('Probe'); } }; });`,
      }));
    }
    await oeffneSeite(p);
    await drei.start(p);
    if (stoeren) await p.evaluate(stoeren);
    await zeige(p, 'zahlen');
    const da = await rasterDa(p);
    const r = da ? await karten(p) : {};
    add(name + ' → Kartenraster wie bisher', da && flach(r), JSON.stringify(r));
    await ctx.close();
  }
  if (gehoert('ohne3d')) {
    const ctx = await env.newContext({ viewport: { width: 390, height: 750 } });
    const p = await ctx.newPage();
    await oeffneSeite(p, '/index.html?test&preview=1');
    await zeige(p, 'zahlen');
    const da = await rasterDa(p);
    const r = da ? await karten(p) : {};
    add('ohne 3D → Kartenraster wie bisher', da && flach(r), JSON.stringify(r));
    await ctx.close();
  }
  return out;
};
