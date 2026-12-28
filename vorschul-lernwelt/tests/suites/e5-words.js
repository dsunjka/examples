/* ==========================================================================
   Station „Words“ (E5.1): js/games/gym/e5-words*.js, css/gym-e5-words.css.
   Teile (Jobs der Suite „gym“): logik, spielen, layout0 … layout6.

   - logik: Quelltext (kein :hover, keine endlose Animation), Eigenschaftsprüfung in Node (tests/lib/e5-words-props.js, auch
     node tests/lint-e5-words.js), LT.gym.lint im Browser und zweite Lösungswege (Tests der Eingabeprüfung)
   - spielen: durch Antippen und Tippen: Wortnetz, Äste, Buchstaben legen, Schreiben, Fehler finden, Bilder, „Anhören“; je Fertigkeit eine Runde
   - layout: sieben Größen, alle Fertigkeiten, Stufen und Aufgabentypen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen,
     nichts unter Flo. Dabei wird eine englische Stimme vorgetäuscht, damit der Knopf „Anhören“ mitgemessen wird.

   Solange die Station nicht in index.html steht, lädt die Prüfung die Skripte und das CSS selbst in die Seite; ebenso die Insel englisch5,
   solange sie in js/core/areas.js fehlt.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'e5-words';
const NAMES = ['zahlen', 'zeit', 'menschen', 'haus', 'schule', 'welt', 'paare', 'fallen'];
const SKILLS = NAMES.map((n) => `${ID}-${n}`);
const JS = ['daten', 'daten2', 'daten3', 'bilder', 'pruefen', 'tasks'].map((x) => `js/games/gym/e5-words-${x}.js`).concat('js/games/gym/e5-words.js');
const CSS = 'css/gym-e5-words.css';
const T = { timeout: 20000 };
const SETTINGS = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

async function openStation(env, viewport, stimme) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS }) } });
  await page.evaluate(() => { if (!LT.areaById('englisch5')) { const a = Object.assign({}, LT.areaById('mathe5') || LT.areaById('englisch4'), { id: 'englisch5', title: 'Englisch', games: [] }); LT.areas.push(a); } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) for (const f of JS) await page.addScriptTag({ path: path.join(ROOT, f) });
  // hinter css/gym.css einhängen, wie später in index.html (addStyleTag käme davor, dann gewänne gym.css)
  if (!(await page.$(`link[href="${CSS}"]`))) await page.evaluate((href) => new Promise((ok, no) => { const l = document.createElement('link'), alle = [...document.querySelectorAll('link[rel="stylesheet"]')]; l.rel = 'stylesheet'; l.href = href; l.onload = ok; l.onerror = no; alle[alle.length - 1].after(l); }), CSS);
  // „Anhören“: mit vorgetäuschter englischer Stimme (stimme) oder sicher ohne; gesprochene Texte landen in window.__gesagt
  await page.evaluate((an) => { window.__gesagt = []; LT.speech.hasEnglish = () => an; LT.speech.sayEn = (x) => { window.__gesagt.push(x); return Promise.resolve(); }; }, !!stimme);
  // Stufe festlegen (window.__lv), bei Bedarf eine Aufgabenart (window.__k) und die längste von n Aufgaben (window.__lang)
  await page.evaluate((id) => {
    LT.gym.stations[id].skills.forEach((s) => {
      const g = s.gen;
      const eine = (lv, R, fix) => { for (let i = 0; i < 60; i++) { const t = g(lv, R, fix); if (t && (!window.__k || t.k === window.__k)) return t; } return null; };
      const laenge = (t) => JSON.stringify([t.q, t.zeig, t.muster, t.options, t.worte, t.kacheln, t.left, t.right, t.bank, t.items, t.mitte]).length;
      // ohne Vorgabe unverändert: null heißt für den Rahmen „neuer Startwert“
      s.gen = (lv, R, fix) => { if (!window.__k && !window.__lang) return g(window.__lv || lv, R, fix); let t = eine(window.__lv || lv, R, fix); for (let i = 1; i < (window.__lang || 1); i++) { const x = eine(window.__lv || lv, R, fix); if (x && (!t || laenge(x) > laenge(t))) t = x; } return t; };
    });
  }, ID);
  return page;
}
async function start(page, skill, lv, k) {
  await page.evaluate(([l, kind, id]) => { window.__lv = l; window.__k = kind; LT.gym.now = null; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id); }, [lv || 0, k || null, ID]);
  await page.waitForSelector('.gy-pick', T);
  if (skill) await page.click(`.k4-skill[data-skill="${skill}"]`); else await page.click('.k4-mix');
}
/** Bis zur Aufgabe (Erklärkarte antippen). */
async function play(page, skill, lv, k) {
  await start(page, skill, lv, k);
  await page.click('.gy-card [data-act="start"]');
  await page.waitForSelector('.gy-wrap', T);
}
const task = (page) => page.evaluate(() => {
  const t = LT.gym.now.task, ty = LT.gym.types[t.type];
  return { type: t.type, k: t.k, q: t.q, lv: t.lv, a: t.a, art: t.art, tip: t.tip, tonSol: t.tonSol, worte: t.worte, aeste: t.aeste && t.aeste.map((x) => x.v), kacheln: t.kacheln, felder: t.felder, feld: t.feld, solution: ty.solution(t), wrong: ty.wrong(t) };
});
const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
const einfach = (t) => /^(choice|e5-words-wahl)$/.test(t.type);

/** Wörter einzeln an Äste hängen (erst alles herausnehmen) */
async function haengen(page, given) {
  while (await page.$('.e5-words-drin')) await page.click('.e5-words-drin >> nth=0');
  for (const v of Object.keys(given)) {
    await page.click(`.e5-words-wort[data-w="${q(v)}"]`);
    await page.click(`.e5-words-astkopf[data-ast="${q(given[v])}"]`);
  }
}
/** Buchstaben oder Wörter der Reihe nach antippen */
async function kacheln(page, t, given) {
  if (!(await page.$eval('.e5-words-tasten [data-act="clear"]', (n) => n.disabled))) await page.click('.e5-words-tasten [data-act="clear"]');
  const teile = t.art === 'worte' ? given.split(/[ -]/) : given.split('').filter((c) => /[A-Za-z]/.test(c)), weg = new Set();
  for (const c of teile) {
    const i = t.kacheln.findIndex((x, j) => x === c && !weg.has(j));
    if (i < 0) throw new Error('Kachel fehlt: ' + c);
    weg.add(i);
    await page.click(`.e5-words-kachel[data-k="${i}"]`);
  }
}
/** Antwort mit echten Klicks und Tastendrücken eingeben. */
async function clicks(page, t, given) {
  const done = () => page.click('.gy-wrap [data-act="done"]');
  if (einfach(t)) await page.click(`.gy-opt[data-v="${q(given)}"]`);
  else if (t.type === 'e5-words-netz') {
    const on = await page.$$eval('.e5-words-knoten', (l) => l.map((n) => [n.dataset.w, n.classList.contains('is-sel')]));
    for (const [w, is] of on) if (is !== given.includes(w)) await page.click(`.e5-words-knoten[data-w="${q(w)}"]`);
    await done();
  } else if (t.type === 'e5-words-aeste') { await haengen(page, given); await done(); }
  else if (t.type === 'e5-words-legen') { await kacheln(page, t, given); await done(); }
  else if (t.type === 'e5-words-tippen') { for (let i = 0; i < given.length; i++) await page.fill(`.e5-words-feld[data-feld="${i}"]`, given[i]); await done(); }
  else if (t.type === 'e5-words-fehler') { await page.click(`.e5-words-token[data-i="${given.i}"]`); await page.fill('.e5-words-feld', given.t); await done(); }
  else if (t.type === 'match') {
    for (const k of Object.keys(given)) {
      const row = `.gy-row[data-left="${q(k)}"]`;
      if (await page.$(`${row} .gy-mslot.is-filled`)) await page.click(row);
      await page.click(row);
      await page.click(`.gy-chipbtn[data-v="${q(given[k])}"]`);
    }
    await done();
  } else if (t.type === 'order') {
    while (await page.$('.gy-slot.is-filled')) await page.click('.gy-slot.is-filled >> nth=0');
    for (const v of given) await page.click(`.gy-tile[data-v="${q(v)}"]`);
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
async function wrongTwice(page, t, label) {
  const bad = [];
  await answer(page, t, t.wrong);
  await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss', T);
  if (await page.$('.gy-fb.is-tip')) {
    const tip = await feedback(page);
    if (!/^Noch nicht\. .{5,}Tipp: .{8,}/.test(tip)) bad.push(label + ' Tipp: ' + tip);
    await page.waitForTimeout(700);
    const again = einfach(t) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
    await answer(page, t, again === undefined ? t.solution : again);
    await page.waitForSelector('.gy-fb.is-miss, .gy-fb.is-ok', T);
  }
  if (await page.$('.gy-fb.is-miss')) {
    const fb = await feedback(page);
    if (!/Die Lösung: /.test(fb) || !(await page.$('.gy-wrap [data-act="next"]'))) bad.push(label + ' Lösung: ' + fb);
  }
  return bad;
}

module.exports = (part) => async function e5words(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Words: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };
  const richtig = async (page) => { try { await page.waitForSelector('.gy-fb.is-ok', T); return true; } catch (e) { return false; } };

  /* ======================= Logik ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation, nur eigene Klassen', !/:hover/.test(css) && !/infinite/.test(css) && !(css.match(/^\.[a-z0-9-]+/gm) || []).some((x) => !/^\.e5-words-/.test(x)));
    const js = JS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed/.test(js)) bad.push('parseFloat/Math.random/toFixed');
    if (/setTimeout|setInterval|Date\.now/.test(js)) bad.push('Uhr oder Zeitgeber');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Dialoge, kein Math.random, keine Uhr', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = require('../lib/e5-words-props')(500);
    add(`Eigenschaftsprüfung (${r.count} Aufgaben, ${r.fehler} nachgestellte Fehler): Zahlen, Uhrzeit, Datum, Rechen- und Zeitaufgaben nachgerechnet, Mehrzahl, Verbformen, Wendungen; Erklärungen; Datenregeln`, !r.bad.length && r.count === 32000, r.bad.slice(0, 4).join(' | '));
    const page = await openStation(env);
    const b = await page.evaluate((id) => {
      const lint = LT.gym.lint(id, { n: 40 }), game = LT.games[id];
      return { bad: lint.bad.slice(0, 5), count: lint.count, game: game && [game.adaptive, game.rounds, game.noDemo, game.geraeteStimme, game.area, game.parent.levels.length], skills: LT.gym.stations[id].skills.map((s) => s.id) };
    }, ID);
    add('im Browser: LT.gym.lint ohne Funde; angemeldet als adaptives Spiel mit acht Fertigkeiten', !b.bad.length && b.count > 2000 && JSON.stringify(b.game) === JSON.stringify(['k4', 8, true, true, 'englisch5', 8]) && JSON.stringify(b.skills) === JSON.stringify(SKILLS), JSON.stringify([b.bad, b.count, b.game, b.skills]));
    await page.context().close();
  });

  if (part === 'logik') await guard('Eingaben', async () => {
    const { W, D } = require('../lib/e5-words-props').load(), wort = (en, x) => { const w = D.woerter.find((y) => y.en === en); return W.pruefe({ sorte: 'wort', a: w.en, auch: (w.auch || []).concat(w.nur || []), art: w.art, de: [w.de].concat(w.de2 || []), falsch: w.falsch || {}, gross: !!w.gross }, x).ok; };
    const uhr = (min, x) => W.pruefe({ sorte: 'uhr', a: W.uhr(min), wert: min }, x).ok, zahl = (n, x) => W.pruefe({ sorte: 'zahl', a: W.zahl(n), wert: n }, x).ok, datum = (x) => W.pruefe({ sorte: 'datum', a: 'the third of May', wert: [3, 'May'] }, x).ok;
    const ja = [wort('jacket', 'a jacket'), wort('jacket', ' The Jacket. '), wort('umbrella', 'an umbrella'), wort('trousers', 'some trousers'), wort('trousers', 'pants'), wort('neighbour', 'neighbor'), wort('biscuit', 'cookie'), wort('schoolbag', 'a rucksack'), wort('Monday', 'Monday'), wort('New Year’s Eve', "New Year's Eve"), wort('New Year’s Eve', 'New Year‘s Eve'), wort('bike', 'bicycle'), wort('the Netherlands', 'Netherlands'),
      uhr(390, 'half past six'), uhr(390, 'six thirty'), uhr(405, 'a quarter to seven'), uhr(405, 'six forty-five'), uhr(405, 'It’s quarter to seven.'), uhr(375, 'quarter after six'), uhr(360, 'six'), uhr(360, "six o'clock"), uhr(365, 'five minutes past six'), uhr(365, 'six oh five'),
      zahl(42, 'forty two'), zahl(42, 'Forty-Two'), zahl(342, 'three hundred forty-two'), zahl(100, 'a hundred'), datum('the third of May'), datum('May third'), datum('May the third'), datum('Third of May')];
    const nein = [wort('jacket', 'an jacket'), wort('trousers', 'a trousers'), wort('Monday', 'monday'), wort('jacket', 'jackets'), wort('jacket', 'jaket'), uhr(390, 'half past seven'), uhr(405, 'quarter past seven'), zahl(42, 'fourty-two'), zahl(42, 'twenty-four'), zahl(42, 'fortytwo teen'), datum('the three of May'), datum('the third of may')];
    add('Eingaben: übliche Schreibweisen werden angenommen (Artikel, britisch und amerikanisch, Apostrophe, Uhrzeit, Datum), falsche nicht', ja.every(Boolean) && !nein.some(Boolean), JSON.stringify([ja.map((x, i) => (x ? null : i)).filter((x) => x !== null), nein.map((x, i) => (x ? i : null)).filter((x) => x !== null)]));
  });

  /* ======================= Spielen ======================= */
  if (part === 'spielen') await guard('Netz und Äste', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-haus', 2, 'netz');
    let t = await task(page);
    await page.waitForTimeout(500);
    const vorher = await page.$eval('.gy-go', (n) => n.disabled);
    const falsch = t.worte.find((x) => !t.solution.includes(x));
    await answer(page, t, t.solution.concat(falsch));
    await page.waitForSelector('.gy-fb.is-tip', T);
    const nach = await page.evaluate(() => ({ bad: [...document.querySelectorAll('.e5-words-knoten.is-bad')].map((n) => n.dataset.w), sel: [...document.querySelectorAll('.e5-words-knoten.is-sel')].map((n) => n.dataset.w).sort(), fb: document.querySelector('.gy-fb').textContent }));
    await page.waitForTimeout(700);
    await page.click('.gy-wrap [data-act="done"]');
    const ok = await richtig(page);
    add('Wortnetz: ohne Wahl gesperrt; falsches Wort markiert und erklärt, richtige bleiben gewählt; danach richtig', vorher && JSON.stringify(nach.bad) === JSON.stringify([falsch]) && JSON.stringify(nach.sel) === JSON.stringify(t.solution.slice().sort()) && nach.fb.includes(`„${falsch}“ heißt`) && ok, JSON.stringify([vorher, nach, t.solution, ok]));

    await play(page, ID + '-paare', 4, 'aeste');
    t = await task(page);
    await page.waitForTimeout(500);
    // das nächste Wort ist schon gewählt: nur Äste antippen; dann ein Wort herausnehmen und neu hängen
    for (const v of t.worte) await page.click(`.e5-words-astkopf[data-ast="${q(t.solution[v])}"]`);
    const zahl = () => page.evaluate(() => [document.querySelectorAll('.e5-words-drin').length, document.querySelector('.gy-go').disabled, (document.querySelector('.e5-words-wort.is-cur') || { dataset: {} }).dataset.w]);
    const voll = await zahl();
    await page.click('.e5-words-drin >> nth=0');
    const raus = await zahl();
    await page.click(`.e5-words-astkopf[data-ast="${q(t.solution[raus[2]])}"]`);
    await page.click('.gy-wrap [data-act="done"]');
    const ok2 = await richtig(page);
    add('Äste: ein Tipp je Wort, herausnehmen und neu hängen, richtig gelöst', voll[0] === 9 && !voll[1] && raus[0] === 8 && raus[1] && ok2, JSON.stringify([voll, raus, ok2]));
    await play(page, ID + '-fallen', 4, 'mehrzahl-aeste');
    t = await task(page);
    await page.waitForTimeout(500);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip', T);
    const rest = await page.$$eval('.e5-words-drin', (l) => l.length);
    await page.waitForTimeout(700);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-miss', T);
    const sol = await page.evaluate((a) => [...document.querySelectorAll('.e5-words-drin.is-right')].every((n) => n.closest('.e5-words-ast').querySelector('.e5-words-astkopf').dataset.ast === a[n.dataset.drin]) && document.querySelectorAll('.e5-words-drin.is-right').length, t.solution);
    add('Äste falsch: nur das falsche Wort kommt zurück; danach Lösung an den Ästen', rest === 6 && sol === 7, JSON.stringify([rest, sol]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Legen', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-schule', 4, 'legen');
    let t = await task(page);
    await page.waitForTimeout(500);
    const reihe = () => page.evaluate(() => [[...document.querySelectorAll('.e5-words-platz')].map((n) => n.textContent.trim()).join(''), document.querySelector('.gy-go').disabled]);
    const leer = await reihe();
    // ersten Buchstaben richtig, dann einen falschen: „Zurück“ nimmt nur den letzten weg
    const l = t.solution.replace(/[^A-Za-z]/g, '').split('');
    await page.click(`.e5-words-kachel[data-k="${t.kacheln.indexOf(l[0])}"]`);
    await page.click('.e5-words-kachel:not([disabled]) >> nth=0');
    await page.click('.e5-words-tasten [data-act="back"]');
    const eins = await reihe();
    // Fehler in der Mitte: der richtige Anfang bleibt liegen
    const i = l.findIndex((c, j) => j > 1 && c !== l[j - 1]), x = l.slice(); [x[i], x[i - 1]] = [x[i - 1], x[i]];
    await kacheln(page, t, x.join(''));
    await page.click('.gy-wrap [data-act="done"]');
    await page.waitForSelector('.gy-fb.is-tip', T);
    const nach = await reihe(), fb = await feedback(page);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    const ok = await richtig(page);
    add('Buchstaben legen: Zurück, richtiger Anfang bleibt nach dem Fehler liegen, dann richtig', leer[0] === '' && leer[1] && eins[0] === l[0] && nach[0] === l.slice(0, i - 1).join('') && fb.includes(`Bis „${l.slice(0, i - 1).join('')}`) && ok, JSON.stringify([leer, eins, nach, l.join(''), i, fb, ok]));
    const bad = [];
    for (const [s, lv, k] of [['zeit', 4, 'uhr-worte'], ['paare', 4, 'wendung-legen'], ['zahlen', 4, 'zahl-worte'], ['fallen', 3, 'mehrzahl-legen']]) {
      await play(page, `${ID}-${s}`, lv, k);
      t = await task(page);
      await page.waitForTimeout(500);
      (await wrongTwice(page, t, k)).forEach((y) => bad.push(y));
      const r = await page.evaluate(() => { const p = document.querySelectorAll('.e5-words-platz.is-right'); return p.length ? [...p].map((n) => n.textContent).join('') : [...document.querySelectorAll('.e5-words-stueck.is-right')].map((n) => n.textContent).join(' '); });
      if (r.replace(/ /g, '') !== t.solution.replace(/ /g, '')) bad.push(`${k} Lösung nicht gezeigt: ${r}`);
    }
    add('Uhrzeit, Wendung, Zahl und Mehrzahl legen: falsch → Tipp → Lösung', !bad.length, bad.join(' | '));
    await page.context().close();
  });

  // jedes Legewort des Bestands in drei Größen: ein Wort (oder Teil bis zum Bindestrich) steht in einer Zeile und ragt nicht heraus
  if (part === 'spielen') await guard('Legeplätze', async () => {
    const bad = [];
    let zahl = 0;
    for (const [w, h] of [[320, 568], [375, 667], [844, 390]]) {
      const page = await openStation(env, { width: w, height: h });
      await play(page, ID + '-schule', 4, 'legen');
      const r = await page.evaluate((id) => {
        window.__k = null; window.__lv = null; window.__lang = null;
        const main = document.querySelector('.gy-main'), seen = new Set(), out = [];
        LT.gym.stations[id].skills.forEach((s) => { for (let lv = 1; lv <= 8; lv++) for (let i = 1; i < 400; i++) {
          const t = LT.gym.build(id, s.id, lv, i * 7);
          if (!t || t.type !== 'e5-words-legen' || t.art !== 'buchstaben' || seen.has(t.feld.a)) continue;
          seen.add(t.feld.a);
          const x = LT.gym.types[t.type].widget(t, { submit() {}, hint() {} });
          main.appendChild(x.view); x.reveal();
          const re = x.view.querySelector('.e5-words-reihe');
          if (re.scrollWidth > re.clientWidth + 1) out.push('ragt heraus: ' + t.feld.a);
          x.view.querySelectorAll('.e5-words-wortgruppe').forEach((g) => { if (new Set([...g.querySelectorAll('.e5-words-platz')].map((p) => Math.round(p.getBoundingClientRect().top))).size > 1) out.push('zerrissen: ' + g.textContent); });
          x.view.remove();
        } });
        return [seen.size, out];
      }, ID);
      zahl = Math.max(zahl, r[0]);
      r[1].forEach((x) => bad.push(`${w}×${h} ${x}`));
      await page.context().close();
    }
    add('Legeplätze: kein Wort wird mitten im Wort umgebrochen (320 × 568, 375 × 667, 844 × 390)', !bad.length && zahl > 300, JSON.stringify([zahl, bad.slice(0, 6)]));
  });

  if (part === 'spielen') await guard('Schreiben', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-menschen', 6, 'tippen');
    let t = await task(page);
    await page.waitForTimeout(500);
    const attr = await page.$eval('.e5-words-feld', (n) => ['autocomplete', 'autocorrect', 'autocapitalize', 'spellcheck', 'lang'].map((a) => n.getAttribute(a)).concat(document.activeElement === n, getComputedStyle(n).fontSize));
    const gesperrt = await page.$eval('.gy-go', (n) => n.disabled);
    await page.press('.e5-words-feld', 'Enter');
    const hinweis = await page.evaluate(() => [document.querySelector('.gy-fb').textContent, /Noch nicht/.test(document.querySelector('.gy-fb').textContent)]);
    await page.fill('.e5-words-feld', ' ' + t.solution[0].toUpperCase().replace(/’/g, "'") + ' ');
    await page.press('.e5-words-feld', 'Enter');
    const ok = await richtig(page);
    add('Schreiben: Hilfen des Geräts aus, kein Autofokus, Schrift ≥ 16 px; leer ist „Fertig“ gesperrt und kein Fehlversuch; Großbuchstaben, Leerzeichen und Eingabetaste gehen', JSON.stringify(attr.slice(0, 6)) === JSON.stringify(['off', 'off', 'off', 'false', 'en', false]) && parseInt(attr[6], 10) >= 16 && gesperrt && /Tippe erst/.test(hinweis[0]) && !hinweis[1] && ok, JSON.stringify([attr, gesperrt, hinweis, ok]));
    await play(page, ID + '-welt', 8, 'text');
    t = await task(page);
    await page.waitForTimeout(500);
    await answer(page, t, [t.solution[0], 'Friday', t.solution[2]]);
    await page.waitForSelector('.gy-fb.is-tip', T);
    const l = await page.evaluate(() => [[...document.querySelectorAll('.e5-words-feld')].map((n) => n.classList.contains('is-bad')), document.querySelector('.gy-fb').textContent, [...document.querySelectorAll('.e5-words-feld')].map((n) => n.value)]);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    const ok2 = await richtig(page);
    add('Text mit drei Lücken: nur die falsche Lücke markiert und mit Nummer erklärt, die anderen bleiben stehen', JSON.stringify(l[0]) === '[false,true,false]' && /Lücke 2: „Friday“ heißt „Freitag“/.test(l[1]) && l[2][0] === t.solution[0] && ok2, JSON.stringify([l, ok2]));
    const bad = [];
    for (const [s, lv, k] of [['zahlen', 8, 'sach'], ['zeit', 8, 'zeit-raetsel'], ['paare', 8, 'wendung-satz'], ['paare', 7, 'verb-satz'], ['fallen', 7, 'freund-tippen']]) {
      await play(page, `${ID}-${s}`, lv, k);
      t = await task(page);
      await page.waitForTimeout(500);
      (await wrongTwice(page, t, k)).forEach((y) => bad.push(y));
      const v = await page.$eval('.e5-words-feld', (n) => [n.value, n.readOnly]);
      if (v[0] !== t.solution[0] || !v[1]) bad.push(`${k} Lösung nicht im Feld: ${v}`);
    }
    add('Rechen- und Zeitaufgabe, Wendung, Verbform, falscher Freund: falsch → Tipp → Lösung im Feld', !bad.length, bad.join(' | '));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Fehler finden, Bilder, Anhören', async () => {
    const page = await openStation(env, { width: 390, height: 844 }, true);
    await play(page, ID + '-fallen', 8, 'fehler');
    let t = await task(page);
    await page.waitForTimeout(500);
    const zu = await page.$eval('.gy-go', (n) => n.disabled);
    await page.press('.e5-words-feld', 'Enter');
    const h1 = await feedback(page);
    const andere = t.a ? 0 : 1;
    await answer(page, t, { i: andere, t: 'xyz' });
    await page.waitForSelector('.gy-fb.is-tip', T);
    const fb = await feedback(page), frei = await page.evaluate(() => [!document.querySelector('.e5-words-token.is-sel'), document.querySelectorAll('.e5-words-token.is-bad').length]);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    const ok = await richtig(page);
    add('Fehler finden: erst Wort, dann Verbesserung; ein richtiges Wort wird als richtig benannt', zu && /Tippe erst das falsche Wort/.test(h1) && /ist hier richtig/.test(fb) && frei[0] && frei[1] === 1 && ok, JSON.stringify([zu, h1, fb, frei, ok]));

    await play(page, ID + '-welt', 1, 'wort-bild');
    t = await task(page);
    await page.waitForTimeout(500);
    const bilder = await page.$$eval('.gy-opt', (l) => l.map((n) => [!!n.querySelector('svg'), n.getAttribute('aria-label')]));
    await page.click('.e5-words-ton');
    const gesagt = await page.evaluate(() => window.__gesagt.slice());
    await answer(page, t, t.solution);
    const ok2 = await richtig(page);
    add('Bilder: vier Bilder ohne verratende Beschriftung; „Anhören“ spricht das englische Wort', bilder.length === 4 && bilder.every((b, i) => b[0] && b[1] === 'Bild ' + (i + 1)) && gesagt.length === 1 && gesagt[0] === t.solution && ok2, JSON.stringify([bilder, gesagt, ok2]));

    await play(page, ID + '-schule', 6, 'tippen');
    t = await task(page);
    await page.waitForTimeout(500);
    const vor = await page.$('.e5-words-ton');
    await wrongTwice(page, t, 'Anhören');
    await page.click('.e5-words-ton');
    const satz = await page.evaluate(() => window.__gesagt.slice(-1)[0]);
    await page.evaluate(() => { LT.speech.hasEnglish = () => false; });
    await play(page, ID + '-welt', 1, 'wort-bild');
    add('„Anhören“ erscheint erst mit der Lösung, wenn es sie verraten würde, und fehlt ganz ohne englische Stimme', !vor && satz === t.tonSol && !(await page.$('.e5-words-ton')), JSON.stringify([!!vor, satz, t.tonSol]));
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
    add('je Fertigkeit eine Runde (Stufen 1 bis 8) richtig gelöst bis zum Ende', !bad.length && types.has('e5-words-wahl') && types.has('e5-words-legen') && types.has('e5-words-tippen'), JSON.stringify([bad.slice(0, 4), Array.from(types)]));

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
      $$('.gy-opt, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .gy-gap, .gy-cloze, .e5-words-zeile, .e5-words-netz, .e5-words-mitte, .e5-words-ast, .e5-words-astkopf, .e5-words-drin, .e5-words-stamm, .e5-words-reihe, .e5-words-wortgruppe, .e5-words-stueck, .e5-words-kachel, .e5-words-bank, .e5-words-hilfe, .e5-words-fehlersatz, .e5-words-token, .e5-words-feldmit').forEach((n) => { chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
      // kein Wort bricht mitten im Wort um (nur an Leerzeichen und Bindestrich)
      $$('.e5-words-knoten, .e5-words-mitte, .e5-words-stamm, .e5-words-wort, .e5-words-drin, .e5-words-astkopf, .e5-words-kachel, .e5-words-stueck, .e5-words-token, .e5-words-hilfe, .e5-words-zeile, .gy-opt, .gy-tile, .gy-row, .gy-chipbtn').forEach((n) => {
        const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), r = document.createRange();
        for (let x = w.nextNode(); x; x = w.nextNode()) {
          const re = /[^ -]+-?/g;
          for (let m = re.exec(x.data); m; m = re.exec(x.data)) {
            r.setStart(x, m.index); r.setEnd(x, m.index + m[0].length);
            const zeilen = new Set([...r.getClientRects()].filter((c) => c.width > 0).map((c) => Math.round(c.top)));
            chk(zeilen.size < 2, label + ' ' + n.className + ' Wort zerrissen: ' + m[0]);
          }
        }
      });
      // gelegte Buchstaben: ein Wort (oder Teil bis zum Bindestrich) steht in einer Zeile
      $$('.e5-words-wortgruppe').forEach((n) => { chk(new Set([...n.querySelectorAll('.e5-words-platz')].map((x) => Math.round(R(x).top))).size < 2, label + ' Legeplätze zerrissen: ' + n.textContent); });
      stage().scrollTop = 0;
    };
  `;
  const vi = /^layout(\d)$/.test(part) ? Number(part.slice(6)) : -1;
  if (vi >= 0) await guard('Layout ' + VIEWS[vi][0], async () => {
    const [vname, vp] = VIEWS[vi];
    const page = await openStation(env, vp, true);
    const bad = [];
    const run = async (label) => { (await page.evaluate(`(async () => { ${LIB}\n await check(${JSON.stringify(label)}); return bad; })()`)).forEach((m) => bad.push(m)); };
    const fbSeen = async (label) => {
      await page.waitForTimeout(100);
      const fb = await page.evaluate(() => { const f = document.querySelector('.gy-fb').getBoundingClientRect(), s = document.querySelector('.stage').getBoundingClientRect(); return f.top >= s.top - 2 && (f.bottom <= s.bottom + 2 || f.top <= s.top + 24 || f.height > s.height - 24) ? '' : [f.top, f.bottom, s.top, s.bottom].map(Math.round).join(','); });
      if (fb) bad.push(label + ': Rückmeldung nach dem Fehler nicht im Bild ' + fb);
    };
    await start(page, null, 0);
    await page.evaluate(() => { window.__lv = 0; LT.ui.gateReset(); LT.app.screen = null; LT.test.start('e5-words'); });
    await page.waitForSelector('.gy-pick', T);
    await run('Auswahl');
    // je Fertigkeit und Stufe jede Art der Darstellung einmal, dabei unter 25 Aufgaben die mit dem längsten Inhalt; der Fehlerweg je Fertigkeit und Typ
    const done = new Set();
    for (const name of NAMES) {
      for (let lv = 1; lv <= 8; lv++) {
        const arten = await page.evaluate(([id, l]) => { window.__lv = 0; window.__k = null; window.__lang = 0; const s = {}; for (let i = 1; i < 90; i++) { const t = LT.gym.build('e5-words', id, l, i * 613); if (t) s[t.type + t.k] = t.k; } return Object.values(s); }, [`${ID}-${name}`, lv]);
        for (const k of arten) {
          const label = `${name}${lv}/${k}`;
          try {
            await page.evaluate(() => { window.__lang = 25; });
            await start(page, `${ID}-${name}`, lv, k);
            await page.waitForSelector('.gy-card', T);
            if (lv === 1) await run(label + ' Karte');
            await page.click('.gy-card [data-act="start"]');
            await page.waitForSelector('.gy-wrap', T);
            await page.waitForTimeout(80);
            const t = await task(page);
            await run(label);
            if (/aeste/.test(t.type)) { // alles an einen Ast: der höchste Fall
              await haengen(page, Object.fromEntries(t.worte.map((v) => [v, t.aeste[0]])));
              await run(label + ' voller Ast');
            }
            if (/legen/.test(t.type)) { await kacheln(page, t, t.solution); await run(label + ' gelegt'); }
            const key = `${name} ${t.type}`;
            if (done.has(key) && !(lv === 8 && /^e5-words/.test(t.type))) continue;
            done.add(key);
            await answer(page, t, t.wrong);
            await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss', T);
            await fbSeen(label);
            await run(`${label} nach Fehler`);
            if (await page.$('.gy-fb.is-tip')) {
              await page.waitForTimeout(700);
              const again = einfach(t) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
              await answer(page, t, again);
              await page.waitForSelector('.gy-fb.is-miss', T);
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
    if (env.shots) await page.screenshot({ path: path.join(env.shots, `e5-words-${vi}.png`) });
    await page.context().close();
  });

  return out;
};
