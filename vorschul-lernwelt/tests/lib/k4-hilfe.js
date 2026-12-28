/* Gemeinsame Helfer der Klasse-4-Prüfungen (zeppelin, groessen, spalten, brueche, text, knobel, fehler, zeit):
   - seiten():  eine Seite für viele Abschnitte. Ein Seitenaufruf kostet etwa zwei Sekunden Rechenzeit; hol() stellt stattdessen den Stand wie frisch
                geladen wieder her (Profil, Zeiten, erzwungene Aufgaben, laufendes Spiel).
   - lauer():   merkt im Browser, wann etwas erscheint, und liest es sofort aus. Kurze Rückmeldungen (.is-ok) und „Weiter“ mit Lesezeit sind im
                Zeitraffer schon wieder weg, bevor Playwright von außen nachsehen kann.
   - runde():   Runde mit dem Test-Löser im Browser spielen und vor jedem Schritt etwas ablesen.
   - insel3d(): eine 3D-Insel für mehrere Prüfungen desselben Jobs.
   - layout():  Station einmal spielen und an jeder Stelle alle Bildschirmgrößen messen (tests/lib/groessen.js). */
const groessen = require('./groessen');

/** Läuft im Browser: alles zurück auf den Stand direkt nach dem Laden. Beim ersten Aufruf wird dieser Stand gemerkt. */
function FRISCH() {
  const p = LT.progress.profile;
  if (!window.__frisch) {
    window.__frisch = { profil: JSON.stringify(p), speed: LT.config.speed, grace: LT.app.graceSeconds };
    return;
  }
  LT.engine.stop();
  Object.values(LT.k4 || {}).forEach((m) => { if (m && m.__gen) { m.gen = m.__gen; delete m.__gen; } }); // erzwungene Aufgaben (FORCE) abschalten
  Object.keys(p).forEach((k) => { delete p[k]; });
  Object.assign(p, JSON.parse(window.__frisch.profil));
  LT.config.speed = window.__frisch.speed;
  LT.app.graceSeconds = window.__frisch.grace;
  ['__zt', '__sp', '__ft', '__rt', '__w0'].forEach((k) => { delete window[k]; });
  LT.ui.gateReset();
  LT.app.screen = null;
  LT.app.showHome(true);
}

/** oeffnen(viewport) lädt die Seite; hol(viewport) gibt sie frisch zurück (nur beim ersten Mal wird geladen). */
function seiten(oeffnen) {
  let page = null;
  return {
    async hol(viewport) {
      if (!page) { page = await oeffnen(viewport); await page.evaluate(FRISCH); return page; }
      await page.setViewportSize(viewport);
      await page.evaluate(FRISCH);
      return page;
    },
    async zu() { if (page) await page.context().close(); page = null; },
  };
}

let nr = 0;
/** Vor der Aktion aufrufen: const warte = await lauer(page, '.k4-next', { lies: '() => …', klick: true }); dann handeln; dann const gelesen = await warte();
    Gewartet wird auf das NEUE Erscheinen (steht es schon da, muss es erst verschwinden). lies wird im selben Augenblick ausgeführt, klick tippt es danach an. */
async function lauer(page, sel, { lies = '() => true', klick = false } = {}) {
  const id = 'l' + (++nr);
  await page.evaluate(`(() => {
    const sel = ${JSON.stringify(sel)}, lies = ${lies};
    let scharf = !document.querySelector(sel);
    (window.__lauer = window.__lauer || {})[${JSON.stringify(id)}] = new Promise((res) => {
      const mo = new MutationObserver(() => {
        const n = document.querySelector(sel);
        if (!n) { scharf = true; return; }
        if (!scharf) return;
        mo.disconnect();
        const r = lies(n);
        if (${klick}) n.click();
        res({ r });
      });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    });
  })()`);
  return async (timeout = 8000) => {
    const r = await page.evaluate(([i, ms]) => Promise.race([window.__lauer[i], new Promise((x) => setTimeout(() => x(null), ms * (window.__tempo || 1)))]), [id, timeout]);
    if (!r) throw new Error(sel + ' ist nicht erschienen (' + timeout + ' ms)');
    return r.r;
  };
}

/** Spielt mit dem Test-Löser bis zum Rundenende; lies: Quelltext einer Funktion, deren Ergebnis vor jedem Schritt gesammelt wird. */
const runde = (page, lies = '() => 0', { schritte = 100, pause = 150 } = {}) => page.evaluate(`(async () => {
  const lies = ${lies}, out = [];
  for (let i = 0; i < ${schritte}; i++) {
    const st = LT.test.state();
    if (st.ended) break;
    out.push(lies());
    if (st.hasSolver) LT.test.solve();
    await new Promise((r) => setTimeout(r, ${pause}));
  }
  return out;
})()`);

/** Beruhigungszeit: Fertigkeit antippen, den Eingabebereich im Augenblick des Erscheinens und 0,9 s später ansehen (im Browser: von außen wäre die Sperre schon vorbei). */
const beruhigung = (page, skill, sel) => page.evaluate(async ([id, s]) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const lies = () => { const n = document.querySelector(s); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; };
  document.querySelector('.k4-skill[data-skill="' + id + '"]').click();
  for (let i = 0; i < 2000 && !document.querySelector(s); i++) await wait(5);
  await wait(30);
  const st0 = lies();
  await wait(900);
  return [st0, lies()];
}, [skill, sel]);

/** Zahl der Aufgaben je Größe usw.: siehe Aufrufer. o = { page, views, LIB, game, frage, auswahlWarten, gescrollt }
    Liefert { G, run }: run(bezeichnung, prüftext) misst die gerade gezeigte Stelle in allen Größen. */
async function layout(o) {
  const { page, views, LIB, game, frage } = o;
  const G = groessen(page, views);
  const code = (label, body) => `(async () => { ${LIB}\n${body}\n return bad.map((m) => ${JSON.stringify(label + ': ')} + m); })()`;
  const run = async (label, body) => { try { await G.jede(label, code(label, body)); } catch (e) { G.bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
  const start = async () => {
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, game);
    await page.waitForSelector('.k4-skill');
  };
  // Auswahl: in jeder Größe frisch aufgebaut
  for (const [vname] of views) {
    const hier = async (label, body) => { try { (await page.evaluate(code(label, body))).forEach((m) => G.bad.push(vname + ' ' + m)); } catch (e) { G.bad.push(vname + ' ' + label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
    await G.naechste();
    await start();
    await hier('Auswahl', `await wait(${o.auswahlWarten || 300}); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
    if (!o.gescrollt) continue;
    // [Auswahl gescrollt] Ist die Fertigkeits-Auswahl nach unten gescrollt, darf die neue Aufgabe nicht mitscrollen: die Frage steht oben im Bild
    await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; [...document.querySelectorAll('.k4-skill')].pop().click(); });
    await page.waitForSelector(frage);
    await page.waitForTimeout(300);
    await hier('Auswahl gescrollt', `const qn = $('${frage}'); chk(R(qn).top >= R(stage()).top - 1, '[Auswahl gescrollt] Frage oben abgeschnitten ' + box(qn) + ' Bühne ' + Math.round(R(stage()).top) + ' scrollTop ' + stage().scrollTop);`);
  }
  return {
    G, run,
    /** Nächste Aufgabe in der nächsten Größe aufbauen (danach misst run in allen); FORCE muss schon gesetzt sein. */
    async aufgabe(skill) {
      await G.naechste();
      await start();
      await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
      await page.waitForSelector(frage);
      await page.waitForTimeout(250);
    },
  };
}

const inseln = new WeakMap();
/** 3D-Insel aufbauen und einige Bilder laufen lassen. Laufen mehrere Prüfungen derselben Insel im selben Job (gleiches env), sehen sie dieselbe Insel an:
    Der Aufbau ohne Grafikkarte ist der teure Teil. errs sammelt Fehler von Anfang an. */
function insel3d(env, oeffnen, gebiet) {
  const alle = inseln.get(env) || inseln.set(env, {}).get(env);
  return alle[gebiet] || (alle[gebiet] = (async () => {
    const page = await oeffnen();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const SLOW = { timeout: 90000 };
    await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
    const started = await require('./drei').start(page);
    await page.waitForFunction(() => LT.w3d.stats.frames >= 2, null, SLOW).catch(() => {});
    await page.evaluate((g) => { LT.app.screen = null; LT.app.showArea(g); }, gebiet);
    await require('./drei').sehend(page); // die Insel selbst wird gezeichnet
    await page.waitForSelector('.game-card');
    const f0 = await page.evaluate(() => LT.w3d.stats.frames);
    await page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW).catch(() => {});
    return { page, errs, started, f0 };
  })());
}

module.exports = { insel3d, seiten, lauer, runde, beruhigung, layout, groessen };
