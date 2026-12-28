/* ==========================================================================
   Station „Grammar Workshop“ (E5.2): js/games/gym/e5-grammar-daten.js, -daten2.js, -kern.js, -tasks.js, -tasks2.js, e5-grammar.js, css/gym-e5-grammar.css.
   Teile (Jobs der Suite „gym“): logik, spielen, layout0 … layout6.

   - logik: Quelltext (kein :hover, keine endlose Animation), Eigenschaftsprüfung in Node (tests/lib/e5-grammar-props.js, auch
     node tests/lint-e5-grammar.js) und LT.gym.lint im Browser
   - spielen: durch Antippen und Tippen auf der Tastatur: Bausteine, Schreiben, Lücken, Fehler, Stelle; Vorlesen und Anhören; je Fertigkeit
     eine Runde; falsch → Tipp → Lösung
   - layout: sieben Größen, alle Fertigkeiten, Stufen und Aufgabentypen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen,
     nichts unter Flo

   Solange die Station nicht in index.html steht, lädt die Prüfung die Skripte und das CSS selbst in die Seite; ebenso die Insel englisch5,
   solange sie in js/core/areas.js fehlt.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'e5-grammar';
const NAMES = ['nomen', 'genitiv', 'pron', 'menge', 'verben', 'satzbau', 'nein', 'fragen'];
const SKILLS = NAMES.map((n) => `${ID}-${n}`);
const JS = ['daten', 'daten2', 'kern', 'tasks', 'tasks2'].map((n) => `js/games/gym/e5-grammar-${n}.js`).concat('js/games/gym/e5-grammar.js');
const CSS = 'css/gym-e5-grammar.css';
const SETTINGS = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS }) } });
  await page.evaluate(() => { if (!LT.areaById('englisch5')) { const a = Object.assign({}, LT.areaById('mathe5') || LT.areaById('englisch4'), { id: 'englisch5', title: 'Englisch', games: [] }); LT.areas.push(a); } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) for (const f of JS) await page.addScriptTag({ path: path.join(ROOT, f) });
  if (!(await page.$(`link[href="${CSS}"]`))) await page.addStyleTag({ path: path.join(ROOT, CSS) });
  // Stufe festlegen (window.__lv), bei Bedarf eine Aufgabenart (window.__k) und die längste von n Aufgaben (window.__lang)
  await page.evaluate((id) => {
    LT.gym.stations[id].skills.forEach((s) => {
      const g = s.gen;
      const eine = (lv, R, fix) => { for (let i = 0; i < 60; i++) { const t = g(lv, R, fix); if (t && (!window.__k || t.k === window.__k)) return t; } return null; };
      const laenge = (t) => JSON.stringify([t.q, t.satz, t.text, t.options, t.worte, t.steine, t.left, t.oben, t.de, t.loesung]).length;
      // ohne Vorgabe unverändert: null heißt für den Rahmen „neuer Startwert“
      s.gen = (lv, R, fix) => { if (!window.__k && !window.__lang) return g(window.__lv || lv, R, fix); let t = eine(window.__lv || lv, R, fix); for (let i = 1; i < (window.__lang || 1); i++) { const x = eine(window.__lv || lv, R, fix); if (x && (!t || laenge(x) > laenge(t))) t = x; } return t; };
    });
  }, ID);
  return page;
}
async function start(page, skill, lv, k) {
  await page.evaluate(([l, kind, id]) => { window.__lv = l; window.__k = kind; LT.gym.now = null; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id); }, [lv || 0, k || null, ID]);
  await page.waitForSelector('.gy-pick');
  if (skill) await page.click(`.k4-skill[data-skill="${skill}"]`); else await page.click('.k4-mix');
}
/** Bis zur Aufgabe (Erklärkarte antippen). */
async function play(page, skill, lv, k) {
  await start(page, skill, lv, k);
  await page.click('.gy-card [data-act="start"]');
  await page.waitForSelector('.gy-wrap');
}
const task = (page) => page.evaluate(() => {
  const t = LT.gym.now.task, ty = LT.gym.types[t.type];
  return { type: t.type, k: t.k, q: t.q, lv: t.lv, a: t.a, i: t.i, auch: t.auch, tippen: t.tippen, loesung: t.loesung, gaps: t.gaps, steine: t.steine, solution: ty.solution(t), wrong: ty.wrong(t) };
});
const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
const einfach = (t) => /^(choice|e5-grammar-wahl)$/.test(t.type);

/** Antwort mit echten Klicks und echter Tastatur eingeben. */
async function clicks(page, t, given) {
  const done = () => page.click('.gy-wrap [data-act="done"]');
  if (einfach(t)) await page.click(`.gy-opt[data-v="${q(given)}"]`);
  else if (t.type === 'e5-grammar-bauen') {
    while (await page.$('.e5-grammar-stein.is-drin')) await page.click('.e5-grammar-stein.is-drin >> nth=0');
    for (const i of given) await page.click(`.e5-grammar-pool [data-i="${i}"]`);
    await done();
  } else if (t.type === 'e5-grammar-tippen') { await page.fill('.e5-grammar-gross', given); await done(); }
  else if (t.type === 'e5-grammar-luecken') { for (let i = 0; i < given.length; i++) await page.fill(`[data-gap="${i}"]`, given[i]); await done(); }
  else if (t.type === 'e5-grammar-fehler') {
    if (!(await page.$(`.e5-grammar-wort.is-sel[data-i="${given[0]}"]`))) await page.click(`.e5-grammar-wort[data-i="${given[0]}"]`);
    if (t.tippen) await page.fill('.e5-grammar-seite .e5-grammar-feld', given[1]);
    await done();
  } else if (t.type === 'e5-grammar-stelle') { await page.click(`.e5-grammar-ort[data-i="${given}"]`); await done(); }
  else if (t.type === 'match') {
    for (const k of Object.keys(given)) {
      const row = `.gy-row[data-left="${q(k)}"]`;
      if (await page.$(`${row} .gy-mslot.is-filled`)) await page.click(row);
      await page.click(row);
      await page.click(`.gy-chipbtn[data-v="${q(given[k])}"]`);
    }
    await done();
  } else throw new Error('unbekannter Typ ' + t.type);
}
async function answer(page, t, given) {
  try { await clicks(page, t, given); } catch (e) {
    throw new Error(`Eingabe ${t.type} „${t.q}“ → ${JSON.stringify(given)}: ${String(e.message || e).split('\n')[0]}`);
  }
}
const nextTask = (page) => page.waitForFunction(() => document.querySelector('[data-test="round-end"]') || (LT.gym.now && LT.gym.now.task !== window.__prev && document.querySelector('.gy-wrap')), null, { timeout: 20000 });
const mark = (page) => page.evaluate(() => { window.__prev = LT.gym.now && LT.gym.now.task; });
const feedback = (page) => page.$eval('.gy-fb', (n) => n.textContent);

/** falsch → Erklärung und Tipp → wieder falsch → Lösung mit „Weiter“. Gibt Funde zurück. */
/** Zweite falsche Antwort: gesperrte Auswahl, Wörter und Stellen auslassen */
const nochmal = async (page, t) => {
  if (einfach(t)) return page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution);
  if (t.type === 'e5-grammar-stelle') return page.$$eval('.e5-grammar-ort:not([disabled])', (l, a) => l.map((n) => n.dataset.i).find((v) => !a.includes(v)), [t.solution].concat((t.auch || []).map(String)));
  if (t.type === 'e5-grammar-fehler' && !t.tippen) return page.$$eval('.e5-grammar-wort:not([disabled])', (l, a) => l.map((n) => n.dataset.i).filter((v) => v !== a).slice(0, 1), t.solution[0]);
  return t.wrong;
};
async function wrongTwice(page, t, label) {
  const bad = [];
  await answer(page, t, t.wrong);
  await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
  if (await page.$('.gy-fb.is-tip')) {
    const tip = await feedback(page);
    if (!/^Noch nicht\. .{5,}Tipp: .{8,}/.test(tip)) bad.push(label + ' Tipp: ' + tip);
    await page.waitForTimeout(700);
    const again = await nochmal(page, t);
    await answer(page, t, again === undefined ? t.solution : again);
    await page.waitForSelector('.gy-fb.is-miss, .gy-fb.is-ok');
  }
  if (await page.$('.gy-fb.is-miss')) {
    const fb = await feedback(page);
    if (!/Die Lösung: /.test(fb) || !(await page.$('.gy-wrap [data-act="next"]'))) bad.push(label + ' Lösung: ' + fb);
  }
  return bad;
}

module.exports = (part) => async function e5grammar(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Grammar Workshop: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };

  /* ======================= Logik ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation, nur eigene Klassen', !/:hover/.test(css) && !/infinite/.test(css) && !(css.match(/^\s*\.[a-z0-9-]+(\.is-[a-z0-9-]+)?/gm) || []).some((x) => !/^\s*\.(e5-grammar-|gy-wrap\.is-(e5-grammar-|miss))/.test(x)));
    const js = JS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed|new Date|Date\.now/.test(js)) bad.push('parseFloat/Math.random/toFixed/Date');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Dialoge, kein Math.random', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = require('../lib/e5-grammar-props')(400);
    add(`Eigenschaftsprüfung (${r.count} Aufgaben, ${r.fehler} nachgestellte Fehler): eigene Grammatikregeln, alle Auswahlen und Baustein-Folgen, Schreibvarianten; Erklärungen; Datenregeln`, !r.bad.length && r.count > 24000, r.bad.slice(0, 4).join(' | '));
    const page = await openStation(env);
    const b = await page.evaluate((id) => {
      const lint = LT.gym.lint(id, { n: 150 });
      const game = LT.games[id];
      return { bad: lint.bad.slice(0, 5), count: lint.count, game: game && [game.adaptive, game.rounds, game.noDemo, game.geraeteStimme, game.area, game.parent.levels.length], skills: LT.gym.stations[id].skills.map((s) => s.id) };
    }, ID);
    add('im Browser: LT.gym.lint ohne Funde; angemeldet als adaptives Spiel mit acht Fertigkeiten', !b.bad.length && b.count > 2000 && JSON.stringify(b.game) === JSON.stringify(['k4', 8, true, true, 'englisch5', 8]) && JSON.stringify(b.skills) === JSON.stringify(SKILLS), JSON.stringify([b.bad, b.count, b.game, b.skills]));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  const richtig = async (page) => { try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 20000 }); return true; } catch (e) { return false; } };
  const oeffne = async (page, name, lv, k) => { await play(page, `${ID}-${name}`, lv, k); const t = await task(page); await page.waitForTimeout(500); return t; };

  if (part === 'spielen') await guard('Bausteine', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    let t = await oeffne(page, 'satzbau', 2);
    const zu = await page.$eval('.gy-go', (n) => n.disabled);
    // alle bis auf einen legen, den ersten wieder wegnehmen, dann den richtigen Satz bauen
    for (const i of t.solution.slice(0, -1)) await page.click(`.e5-grammar-pool [data-i="${i}"]`);
    const halb = await page.evaluate(() => [document.querySelectorAll('.e5-grammar-stein.is-drin').length, document.querySelector('.gy-go').disabled, document.querySelector('.e5-grammar-zahl').textContent]);
    await page.click('.e5-grammar-stein.is-drin >> nth=0');
    const raus = await page.$$eval('.e5-grammar-stein.is-drin', (l) => l.length);
    await answer(page, t, t.solution);
    const zeile = await page.$$eval('.e5-grammar-stein.is-drin', (l) => l.map((n) => n.textContent).join(' '));
    add('Bausteine: ohne Satz gesperrt, einer fehlt → gesperrt mit Hinweis, wegnehmen, richtig gebaut mit großem Anfang', zu && halb[0] === t.solution.length - 1 && halb[1] && /Noch 1 Baustein/.test(halb[2]) && raus === halb[0] - 1 && (await richtig(page)) && /^[A-Z]/.test(zeile), JSON.stringify([zu, halb, raus, zeile, t.solution]));

    t = await oeffne(page, 'satzbau', 2);
    const falsch = t.solution.slice(0, -2).concat(t.solution[t.solution.length - 1], t.solution[t.solution.length - 2]);
    await answer(page, t, falsch);
    await page.waitForSelector('.gy-fb.is-tip');
    const rest = await page.$$eval('.e5-grammar-stein.is-drin.is-gut', (l) => l.length);
    await page.waitForTimeout(700);
    await answer(page, t, falsch);
    await page.waitForSelector('.gy-fb.is-miss');
    const loesung = await page.$$eval('.e5-grammar-stein.is-drin.is-right', (l) => l.map((n) => n.textContent).join(' '));
    add('Bausteine falsch: der richtige Anfang bleibt grün liegen, danach steht die Lösung da', rest === t.solution.length - 2 && loesung.replace(/’/g, "'") === t.loesung.replace(/[.?!]$/, ''), JSON.stringify([rest, loesung, t.loesung]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Schreiben', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    let t = await oeffne(page, 'nein', 8, 'satz-verneinen');
    const attr = await page.$eval('.e5-grammar-gross', (n) => ['autocomplete', 'autocorrect', 'autocapitalize', 'spellcheck', 'lang'].map((a) => n.getAttribute(a)).join());
    const zu = await page.$eval('.gy-go', (n) => n.disabled);
    // typografischer Apostroph, klein geschrieben, ohne Punkt, mit der Eingabetaste abgegeben
    await page.fill('.e5-grammar-gross', t.loesung.toLowerCase().replace(/'/g, '’').replace(/\.$/, ''));
    await page.press('.e5-grammar-gross', 'Enter');
    add('Satz schreiben: Gerätehilfen aus, leer gesperrt; typografischer Apostroph, Kleinschreibung und Eingabetaste gelten', attr === 'off,off,none,false,en' && zu && (await richtig(page)), JSON.stringify([attr, zu, t.loesung]));
    t = await oeffne(page, 'nein', 8, 'satz-verneinen');
    const ohne = t.loesung.replace(/'/g, '');
    let fb = 'n’t';
    if (ohne !== t.loesung) { await answer(page, t, ohne); await page.waitForSelector('.gy-fb.is-tip'); fb = await feedback(page); }
    add('Apostroph vergessen: die Erklärung sagt genau das', ohne === t.loesung || /Apostroph/.test(fb), fb);
    t = await oeffne(page, 'genitiv', 6, 'genitiv-tippen');
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const bad = await page.$$eval('.e5-grammar-feld.is-bad', (l) => l.length);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    add('Lücke: falsches Feld markiert, danach richtig', bad >= 1 && (await richtig(page)), String(bad));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Fehler und Stelle', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    let t = await oeffne(page, 'nomen', 7, 'plural-fehler');
    const anderes = String(t.i ? 0 : 1);
    await answer(page, t, [anderes, 'xyz']);
    await page.waitForSelector('.gy-fb.is-tip');
    const nach = await page.evaluate((i) => [document.querySelector(`.e5-grammar-wort[data-i="${i}"]`).disabled, document.querySelector('.gy-go').disabled, document.querySelector('.e5-grammar-label').textContent], anderes);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    add('Fehler finden: falsches Wort fällt weg, danach das richtige Wort antippen und verbessern', nach[0] && nach[1] && /Tippe zuerst/.test(nach[2]) && (await richtig(page)), JSON.stringify(nach));
    const bad = [];
    for (const [name, lv, k] of [['satzbau', 4, 'haeufigkeit'], ['verben', 7, 'to-zuviel'], ['menge', 1, 'zaehlbar'], ['fragen', 1, 'kurzantwort'], ['fragen', 8, 'w-frage-tippen'], ['pron', 6, 'pronomen-text'], ['pron', 7, 'pronomen-fehler']]) {
      t = await oeffne(page, name, lv, k);
      (await wrongTwice(page, t, k)).forEach((x) => bad.push(x));
    }
    add('Stelle, überflüssiges Wort, Zuordnung, Kurzantwort, Frage, Lücken: falsch → Tipp → Lösung', !bad.length, bad.join(' | '));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Stimme', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    // ohne englische Stimme: kein Knopf „Anhören“; mit Stimme: nur auf Antippen und nur englisch; „Vorlesen“ liest nur Deutsch
    await page.evaluate(() => { window.__en = []; window.__de = []; LT.speech.sayEn = (t) => { window.__en.push(t); return Promise.resolve(); }; ['say', 'speak', 'read', 'readAloud'].forEach((f) => { const alt = LT.speech[f]; if (typeof alt === 'function') LT.speech[f] = (...a) => { window.__de.push(String(a[0])); return alt.apply(LT.speech, a); }; }); LT.speech.hasEnglish = () => false; });
    let t = await oeffne(page, 'satzbau', 7, 'langer-satz');
    await answer(page, t, t.solution);
    const ohne = (await richtig(page)) && !(await page.$('[data-act="en"]'));
    await page.evaluate(() => { LT.speech.hasEnglish = () => true; });
    t = await oeffne(page, 'nein', 8, 'satz-verneinen');
    const vor = await page.evaluate(() => [document.querySelectorAll('[data-act="en"]').length, window.__en.length]);
    if (vor[0]) await page.click('[data-act="en"]');
    const n1 = await page.evaluate(() => window.__en.slice());
    await answer(page, t, 'Me banana'); await page.waitForSelector('.gy-fb.is-tip'); await page.waitForTimeout(700);
    await answer(page, t, 'Me banana'); await page.waitForSelector('.gy-fb.is-miss');
    await page.click('[data-act="en"]');
    const n2 = await page.evaluate(() => window.__en.slice());
    const norm = (s) => String(s).replace(/’/g, "'");
    add('Anhören: ohne englische Stimme kein Knopf und alles lösbar; mit Stimme nur auf Antippen, nach der Auflösung der richtige Satz', ohne && vor[1] === 0 && n1.length === vor[0] && norm(n2[n2.length - 1]) === norm(t.loesung), JSON.stringify([ohne, vor, n1, n2, t.loesung]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Runden', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    const types = new Set(), bad = [];
    for (const name of NAMES) {
      await page.evaluate(() => { window.__k = null; });
      await play(page, `${ID}-${name}`, 1);
      for (let i = 1; i <= 8; i++) {
        const t = await task(page);
        types.add(t.type);
        await mark(page);
        await page.evaluate((l) => { window.__lv = l; }, Math.min(8, i + 1));
        await page.waitForTimeout(450);
        await answer(page, t, t.solution);
        try { await nextTask(page); } catch (e) { bad.push(`${name} „${t.q}“ → ${JSON.stringify(t.solution)}: ${await feedback(page)}`); break; }
      }
      if (!(await page.$('[data-test="round-end"]'))) bad.push(name + ': kein Rundenende');
    }
    add('je Fertigkeit eine Runde (Stufen 1 bis 8) richtig gelöst bis zum Ende', !bad.length && ['wahl', 'bauen', 'tippen', 'luecken', 'fehler', 'stelle'].every((x) => types.has('e5-grammar-' + x)), JSON.stringify([bad.slice(0, 4), Array.from(types)]));

    const auto = await page.evaluate(async ([id, skills]) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const list = [];
      window.__lv = 0; window.__k = null;
      for (let round = 0; round < 6; round++) {
        skills.forEach((s, i) => { LT.k4.skills()[s] = { lv: 1 + ((round + i) % 8), n: 9, ok: 9, streak: 0, t: 0 }; });
        LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id);
        const t0 = Date.now();
        while (Date.now() - t0 < 40000 && !LT.test.state().ended) {
          const st = LT.test.state();
          const n = st.hasMark && document.querySelector('[data-test-correct]');
          if (n) n.click(); else if (st.hasSolver) LT.test.solve();
          await sleep(25);
        }
        list.push(LT.test.state().ended);
      }
      return list;
    }, [ID, SKILLS]);
    add('Testmodus wie bei den anderen Spielen: sechs Runden laufen mit Markierung und Löser bis zum Ende', auto.every(Boolean), JSON.stringify(auto));
    await page.context().close();
  });

  /* ======================= Layout in sieben Größen ======================= */
  const LIB = `
    const W = innerWidth, H = innerHeight, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const R = (n) => n.getBoundingClientRect();
    const bad = [];
    const chk = (c, m) => { if (!c) bad.push(m); };
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => [...document.querySelectorAll(sel)];
    const box = (n) => { const r = R(n); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); };
    const inV = (r) => r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1;
    const floHit = (n) => { const m = LT.ui.mascot && LT.ui.mascot(); if (!m || !n) return false; const mr = R(m), fr = { left: mr.left + mr.width * 0.08, right: mr.right - mr.width * 0.12, top: mr.top + mr.height * 0.04, bottom: mr.bottom }, r = R(n); return Math.min(r.right, fr.right) - Math.max(r.left, fr.left) > 2 && Math.min(r.bottom, fr.bottom, H) - Math.max(r.top, fr.top) > 2; };
    const stage = () => $('.stage');
    const reachable = (n, label) => {
      const s = R(n);
      chk(s.width >= 43.5 && s.height >= 43.5, label + ' zu klein ' + Math.round(s.width) + 'x' + Math.round(s.height));
      const st = stage(); let okPos = false, last = '';
      const sb = R(st);
      for (const y of [0, st.scrollHeight, -1]) {
        if (y < 0) { st.scrollTop = 0; const r0 = R(n); st.scrollTop = Math.max(0, Math.round(r0.top + r0.height / 2 - (sb.top + sb.height / 2))); } else st.scrollTop = y;
        const r = R(n); if (inV(r) && r.top >= sb.top - 1 && r.bottom <= sb.bottom + 1 && !floHit(n)) { okPos = true; break; } last = (inV(r) ? 'unter Flo oder aus der Bühne ' : 'nicht im Bild ') + box(n);
      }
      st.scrollTop = 0;
      chk(okPos, label + ' ' + last);
    };
    const check = async (label) => {
      for (let i = 0; i < 40 && $('.k4-settling'); i++) await wait(50);
      // Einblenden des Bildschirms abwarten (base.css screen-in, 12 px Versatz): sonst wird mitten in der Bewegung gemessen
      await Promise.all(document.getAnimations().filter((a) => a.animationName === 'screen-in').map((a) => a.finished.catch(() => {})));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      stage().scrollTop = 0; await wait(40);
      const sb = R(stage());
      const top = $('.gy-q') || $('.gy-card-title') || $('.k4-pick-title');
      chk(top && R(top).left >= -1 && R(top).right <= W + 1 && R(top).top >= sb.top - 1, label + ': Überschrift/Frage abgeschnitten ' + (top && box(top)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1 && stage().scrollWidth <= stage().clientWidth + 1, label + ' scrollt seitlich');
      $$('.stage button, .stage input, .stage [data-hit]').forEach((n) => { if (R(n).width > 0 && getComputedStyle(n).visibility !== 'hidden') reachable(n, label + ' ' + (n.getAttribute('class') || n.getAttribute('data-hit') || n.tagName)); });
      $$('.gy-opt, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .gy-gap, .gy-cloze, .e5-grammar-satz, .e5-grammar-stein, .e5-grammar-zeile, .e5-grammar-pool, .e5-grammar-wort, .e5-grammar-worte, .e5-grammar-ort, .e5-grammar-feld, .e5-grammar-gap, .e5-grammar-de, .e5-grammar-antwort, .e5-grammar-neu').forEach((n) => { chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
      stage().scrollTop = 0;
    };
  `;
  const vi = /^layout(\d)$/.test(part) ? Number(part.slice(6)) : -1;
  if (vi >= 0) await guard('Layout ' + VIEWS[vi][0], async () => {
    const [vname, vp] = VIEWS[vi];
    const page = await openStation(env, vp);
    const bad = [];
    const run = async (label) => { (await page.evaluate(`(async () => { ${LIB}\n await check(${JSON.stringify(label)}); return bad; })()`)).forEach((m) => bad.push(m)); };
    const fbSeen = async (label) => {
      await page.waitForTimeout(100);
      const fb = await page.evaluate(() => { const f = document.querySelector('.gy-fb').getBoundingClientRect(), s = document.querySelector('.stage').getBoundingClientRect(); return f.top >= s.top - 2 && (f.bottom <= s.bottom + 2 || f.top <= s.top + 24 || f.height > s.height - 24) ? '' : [f.top, f.bottom, s.top, s.bottom].map(Math.round).join(','); });
      if (fb) bad.push(label + ': Rückmeldung nach dem Fehler nicht im Bild ' + fb);
    };
    await start(page, null, 0);
    await page.evaluate(() => { window.__lv = 0; LT.ui.gateReset(); LT.app.screen = null; LT.test.start('e5-grammar'); });
    await page.waitForSelector('.gy-pick');
    await run('Auswahl');
    // je Fertigkeit und Stufe jede Art der Darstellung einmal, dabei unter 25 Aufgaben die mit dem längsten Inhalt; der Fehlerweg je Fertigkeit und Typ
    const done = new Set();
    for (const name of NAMES) {
      for (let lv = 1; lv <= 8; lv++) {
        const arten = await page.evaluate(([id, l]) => { window.__lv = 0; window.__k = null; window.__lang = 0; const s = {}; for (let i = 1; i < 90; i++) { const t = LT.gym.build('e5-grammar', id, l, i * 613); if (t) s[t.type + (t.type === 'match' ? '' : t.k)] = t.k; } return Object.values(s); }, [`${ID}-${name}`, lv]);
        for (const k of arten) {
          const label = `${name}${lv}/${k}`;
          try {
            await page.evaluate(() => { window.__lang = 25; });
            await start(page, `${ID}-${name}`, lv, k);
            await page.waitForSelector('.gy-card');
            if (lv === 1) await run(label + ' Karte');
            await page.click('.gy-card [data-act="start"]');
            await page.waitForSelector('.gy-wrap');
            await page.waitForTimeout(80);
            const t = await task(page);
            await run(label);
            if (t.type === 'e5-grammar-bauen') { // alle Bausteine liegen im Satz: der höchste Fall
              for (const i of t.solution) await page.click(`.e5-grammar-pool [data-i="${i}"]`);
              await run(label + ' ganzer Satz');
            }
            const key = `${name} ${t.type}`;
            if (done.has(key) && !(lv >= 7 && /^e5-grammar/.test(t.type))) continue;
            done.add(key);
            await answer(page, t, t.wrong);
            await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
            await fbSeen(label);
            await run(`${label} nach Fehler`);
            if (await page.$('.gy-fb.is-tip')) {
              await page.waitForTimeout(700);
              const again = await nochmal(page, t);
              await answer(page, t, again);
              await page.waitForSelector('.gy-fb.is-miss');
              await fbSeen(label + ' Lösung');
              await run(`${label} Lösung`);
            }
          } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n').slice(0, 3).join(' ')); }
        }
      }
    }
    add(`Layout ${vname}: Auswahl, Karte, alle Fertigkeiten und Stufen (vor und nach dem Fehler, mit Lösung): alles erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo`,
      !bad.length, bad.length + ' Funde: ' + Array.from(new Set(bad)).slice(0, 8).join(' | '));
    if (bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(bad)).join('\n'));
    if (env.shots) await page.screenshot({ path: path.join(env.shots, `e5-grammar-${vi}.png`) });
    await page.context().close();
  });

  return out;
};
