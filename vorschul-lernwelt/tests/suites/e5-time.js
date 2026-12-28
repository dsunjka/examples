/* ==========================================================================
   Station „Time Machine 5“ (E5.3): js/games/gym/e5-time-daten.js, e5-time-saetze.js, e5-time-formen.js, e5-time-tasks.js, e5-time.js,
   css/gym-e5-time.css. Teile (Jobs der Suite „gym“): logik, spielen, layout.

   - logik: Quelltext (kein :hover, keine endlose Animation), Eigenschaftsprüfung in Node (tests/lib/e5-time-props.js, auch
     node tests/lint-e5-time.js) und LT.gym.lint im Browser
   - spielen: durch Antippen und Tippen: Satz mit Lücke, Form bauen, Satz und Wort legen, Lücken, ganzer Satz, Fehler finden, Zeitleiste,
     Paare, Verben-Album, Anhören nur mit englischer Stimme; je Fertigkeit eine Runde; falsch → Tipp → Lösung
   - layout: sieben Größen, alle Fertigkeiten, Stufen und Aufgabenarten: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen,
     nichts unter Flo

   Solange die Station nicht in index.html steht, lädt die Prüfung die Skripte und das CSS selbst in die Seite; ebenso die Insel englisch5,
   solange sie in js/core/areas.js fehlt.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const S = require('../lib/gym-spiel');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'e5-time';
const NAMES = ['present', 'now', 'compare', 'past', 'irregular', 'did', 'mix'];
const SKILLS = NAMES.map((n) => `${ID}-${n}`);
const JS = ['daten', 'saetze', 'formen', 'tasks'].map((n) => `js/games/gym/e5-time-${n}.js`).concat('js/games/gym/e5-time.js');
const CSS = 'css/gym-e5-time.css';
const WARTEN = { timeout: 20000 };
const SETTINGS = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS }) } });
  page.setDefaultTimeout(20000);
  await page.evaluate(() => { if (!LT.areaById('englisch5')) { const a = Object.assign({}, LT.areaById('mathe5') || LT.areaById('englisch4'), { id: 'englisch5', title: 'Englisch', games: [] }); LT.areas.push(a); } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) for (const f of JS) await page.addScriptTag({ path: path.join(ROOT, f) });
  if (!(await page.$(`link[href="${CSS}"], style[data-href="${CSS}"]`))) await page.addStyleTag({ path: path.join(ROOT, CSS) });
  // Stufe festlegen (window.__lv), bei Bedarf eine Aufgabenart (window.__k) und die längste von n Aufgaben (window.__lang)
  await page.evaluate((id) => {
    LT.gym.stations[id].skills.forEach((s) => {
      const g = s.gen;
      const eine = (lv, R, fix) => { for (let i = 0; i < 200; i++) { const t = g(lv, R, fix); if (t && (!window.__k || t.k === window.__k)) return t; } return null; };
      const laenge = (t) => JSON.stringify([t.q, t.satz, t.text, t.options, t.saetze, t.slots, t.left, t.tiles, t.karten, t.items, t.wort]).length;
      // ohne Vorgabe unverändert: null heißt für den Rahmen „neuer Startwert“
      s.gen = (lv, R, fix) => { if (!window.__k && !window.__lang) return g(window.__lv || lv, R, fix); let t = eine(window.__lv || lv, R, fix); for (let i = 1; i < (window.__lang || 1); i++) { const x = eine(window.__lv || lv, R, fix); if (x && (!t || laenge(x) > laenge(t))) t = x; } return t; };
    });
  }, ID);
  return S.einbauen(page, { konstanten: { ID }, funktionen: { q, einfach, start, play, task, legen, clicks } });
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
  await page.waitForTimeout(500);
  return task(page);
}
const task = (page) => page.evaluate(() => {
  const t = LT.gym.now.task, ty = LT.gym.types[t.type];
  return { type: t.type, k: t.k, q: t.q, lv: t.lv, a: t.a, satz: t.satz, text: t.text, album: t.album, zonen: (t.zonen || []).map((z) => z.v), karten: (t.karten || []).map((x) => x.v), options: t.options, solution: ty.solution(t), text2: ty.solutionText(t), wrong: ty.wrong(t) };
});
const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
const einfach = (t) => /^(choice|e5-time-wahl)$/.test(t.type);

/** Kärtchen einzeln auf die Zeitleiste oder in die Körbe legen (erst Liegendes herausnehmen) */
async function legen(page, given) {
  while (await page.$('.e5-time-drin')) await page.click('.e5-time-drin >> nth=0');
  for (const v of Object.keys(given)) { // auf schmalen Bildschirmen ist nur der Satz sichtbar, der gerade dran ist
    const karte = `.e5-time-karte[data-w="${q(v)}"]`;
    if (await page.isVisible(karte)) await page.click(karte);
    const cur = await page.$eval('.e5-time-karte.is-cur', (n) => n.dataset.w);
    await page.click(`.e5-time-kopf[data-zone="${q(given[cur])}"]`);
  }
}
/** Antwort mit echten Klicks und Eingaben geben. */
async function clicks(page, t, given) {
  const done = () => page.click('.gy-wrap [data-act="done"]');
  if (einfach(t)) return page.click(`.gy-opt[data-v="${q(given)}"]`);
  if (t.type === 'e5-time-teile') { for (let i = 0; i < given.length; i++) await page.click(`.e5-time-teil[data-slot="${i}"][data-o="${q(given[i])}"]`); } else if (t.type === 'e5-time-legen') {
    while (await page.$('.e5-time-platz.is-filled')) await page.click('.e5-time-platz.is-filled >> nth=0');
    for (const v of given) await page.click(`.e5-time-karte[data-t="${q(v)}"]`);
  } else if (t.type === 'e5-time-text') { for (let i = 0; i < given.length; i++) await page.fill(`.e5-time-input[data-gap="${i}"]`, given[i]); } else if (t.type === 'e5-time-fehler') { await page.click(`.e5-time-chip[data-i="${given.i}"]`); await page.fill('#e5-time-besser', given.w); } else if (t.type === 'e5-time-linie') await legen(page, given);
  else if (t.type === 'match' || t.type === 'e5-time-paare') {
    for (const k of Object.keys(given)) {
      const row = `.gy-row[data-left="${q(k)}"]`;
      if (await page.$(`${row} .gy-mslot.is-filled`)) await page.click(row);
      await page.click(row);
      await page.click(`.gy-chipbtn[data-v="${q(given[k])}"]`);
    }
  } else if (t.type === 'order') {
    while (await page.$('.gy-slot.is-filled')) await page.click('.gy-slot.is-filled >> nth=0');
    for (const v of given) await page.click(`.gy-tile[data-v="${q(v)}"]`);
  } else throw new Error('unbekannter Typ ' + t.type);
  return done();
}
const answer = S.antworten(clicks); // je Aufgabentyp zuerst echte Klicks, danach im Browser
const nextTask = (page) => page.waitForFunction(() => document.querySelector('[data-test="round-end"]') || (LT.gym.now && LT.gym.now.task !== window.__prev && document.querySelector('.gy-wrap')), null, WARTEN);
const mark = (page) => page.evaluate(() => { window.__prev = LT.gym.now && LT.gym.now.task; });
const feedback = (page) => page.$eval('.gy-fb', (n) => n.textContent);
const richtig = async (page) => !!(await S.rueckmeldung(page, 'ok'));
/** Wie richtig(), gibt aber den Text eines Teils im selben Augenblick zurück (danach kommt schon die nächste Aufgabe). */
const richtigText = async (page, sel) => ((await richtig(page)) ? (await S.damals(page, sel))[0] || '' : '');
const nochmal = async (page, t) => (einfach(t) ? page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong);

/** falsch → Erklärung und Tipp → wieder falsch → Lösung mit „Weiter“. Gibt Funde zurück. */
async function wrongTwice(page, t, label) {
  const bad = [];
  await answer(page, t, t.wrong);
  await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
  if (await page.$('.gy-fb.is-tip')) {
    const tip = await feedback(page);
    if (!/^Noch nicht\. .{5,}Tipp: .{8,}/.test(tip)) bad.push(label + ' Tipp: ' + tip);
    await S.zweiterVersuch(page);
    const again = await nochmal(page, t);
    await answer(page, t, again === undefined ? t.solution : again);
    if (!(await S.rueckmeldung(page, ['miss', 'ok']))) throw new Error(label + ': keine Rückmeldung auf die zweite Antwort');
  }
  if (await page.$('.gy-fb.is-miss')) {
    const fb = await feedback(page);
    if (!/Die Lösung: /.test(fb) || !(await page.$('.gy-wrap [data-act="next"]'))) bad.push(label + ' Lösung: ' + fb);
  }
  return bad;
}

module.exports = (part) => async function e5time(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Time Machine 5: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); await seite.weg(); } };
  const seite = S.eineSeite(() => openStation(env, { width: 390, height: 844 })); // eine Seite für die Abschnitte von „spielen“
  const start = (page, ...a) => S.ruf(page, 'start', ...a), play = (page, ...a) => S.ruf(page, 'play', ...a); // im Browser; echte Klicks prüft gym.js
  answer.neu();
  const J = JSON.stringify;

  /* ======================= Logik ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation, nur eigene Klassen', !/:hover/.test(css) && !/infinite/.test(css) && !(css.match(/^[.#a-z][^{\n]*/gm) || []).some((x) => !/e5-time/.test(x)));
    const js = JS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed/.test(js)) bad.push('parseFloat/Math.random/toFixed');
    if (/speech\.say\(|speechSynthesis/.test(js)) bad.push('Englisch darf nur über LT.speech.sayEn gesprochen werden');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Dialoge, kein Math.random, Englisch nur über sayEn', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = require('../lib/e5-time-props')(700);
    add(`Eigenschaftsprüfung (${r.count} Aufgaben, ${r.ziele} Verbformen mit typischen Fehlern, ${r.fehler} erklärte falsche Antworten): eigene Formtabelle, Person, Signalwörter, Fragen; Erklärungen; Datenregeln`, !r.bad.length && r.count > 38000 && r.ziele > 3000 && r.codes.length >= 30, r.bad.slice(0, 4).join(' | '));
    const z = require('../lib/e5-time-props').zaehlen(600), wenig = z.filter((l) => l.slice(1).some((n) => n < 40));
    add('Vielfalt: in jeder Fertigkeit und Stufe mindestens 40 verschiedene Aufgaben', !wenig.length, J(wenig));
    const page = await openStation(env);
    const b = await page.evaluate((id) => {
      const lint = LT.gym.lint(id, { n: 40 });
      const game = LT.games[id];
      return { bad: lint.bad.slice(0, 5), count: lint.count, game: game && [game.adaptive, game.rounds, game.noDemo, game.geraeteStimme, game.area, game.parent.levels.length], skills: LT.gym.stations[id].skills.map((s) => s.id), titel: new Set(LT.gym.stations[id].skills.map((s) => s.title)).size };
    }, ID);
    add('im Browser: LT.gym.lint ohne Funde; angemeldet als adaptives Spiel mit sieben Fertigkeiten', !b.bad.length && b.count > 1800 && J(b.game) === J(['k4', 8, true, true, 'englisch5', 8]) && J(b.skills) === J(SKILLS) && b.titel === 7, J([b.bad, b.count, b.game, b.skills, b.titel]));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (part === 'spielen') await guard('Wählen, Bauen, Legen', async () => {
    const page = await seite.holen();
    let t = await play(page, ID + '-present', 1, 'pres-wahl');
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const offen = await page.evaluate(() => !!document.querySelector('.e5-time-luecke'));
    await S.zweiterVersuch(page);
    await answer(page, t, t.solution);
    let ok, s = await richtigText(page, '.e5-time-satz');
    add('Satz mit Lücke: nach dem Fehler bleibt die Lücke, richtig gelöst steht der ganze Satz da', offen && s === t.satz.replace('___', t.a).replace(/'/g, '’'), J([offen, s, t.satz, t.a]));

    t = await play(page, ID + '-now', 3, 'prog-bauen');
    const zu = await page.$eval('.gy-go', (n) => n.disabled);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const weg = await page.evaluate(() => [document.querySelectorAll('.e5-time-stueck.is-offen.is-bad').length, document.querySelector('.gy-go').disabled]);
    await S.zweiterVersuch(page);
    await answer(page, t, t.solution);
    s = await richtigText(page, '.e5-time-vorschau');
    add('Form bauen: nur falsche Teile werden frei, die Vorschau zeigt den ganzen Satz', zu && weg[0] >= 1 && weg[1] && s.length > 8 && !s.includes('…'), J([zu, weg, s]));

    for (const [skill, lv, k] of [['present', 5, 'frage-legen-pres'], ['irregular', 4, 'unreg-buchstaben']]) {
      t = await play(page, `${ID}-${skill}`, lv, k);
      await answer(page, t, t.wrong);
      await page.waitForSelector('.gy-fb.is-tip');
      const da = await page.evaluate(() => [document.querySelectorAll('.e5-time-platz.is-filled').length, document.querySelectorAll('.e5-time-platz').length]);
      await S.zweiterVersuch(page);
      await answer(page, t, t.solution);
      ok = await richtig(page);
      add(`Legen (${t.k}): Falschliegendes kommt zurück, danach richtig`, t.type === 'e5-time-legen' && da[0] < da[1] && ok, J([t.type, da, ok, t.solution]));
    }
  });

  if (part === 'spielen') await guard('Tippen', async () => {
    const page = await seite.holen();
    let t = await play(page, ID + '-present', 6, 'pres-tippen-nicht');
    const attr = await page.$eval('.e5-time-input', (n) => ['autocomplete', 'autocorrect', 'autocapitalize', 'spellcheck'].map((a) => n.getAttribute(a)));
    // Apostroph über die eigene Taste, Rest über die Tastatur; Großschreibung und typografischer Apostroph sind egal
    const [vor, nach] = t.solution[0].split("'");
    await page.click('.e5-time-input');
    await page.keyboard.type(vor.toUpperCase());
    await page.click('.e5-time-key[data-key="apostroph"]');
    await page.keyboard.type(nach || '');
    const wert = await page.$eval('.e5-time-input', (n) => [n.value, document.activeElement === n]);
    await page.keyboard.press('Enter');
    let ok = await richtig(page);
    add('Lücke tippen: Hilfen des Geräts aus, Apostroph-Taste schreibt ins Feld, Enter gibt ab, Großbuchstaben und ’ zählen', J(attr) === J(['off', 'off', 'off', 'false']) && wert[0].includes('’') && wert[1] && ok, J([attr, wert, ok, t.solution]));

    const bad = [];
    for (const [skill, lv, k] of [['past', 6, 'past-tippen'], ['irregular', 7, 'unreg-tabelle'], ['did', 8, 'did-satz-frage'], ['did', 8, 'did-satz-nicht'], ['mix', 8, 'drei-text'], ['mix', 8, 'drei-person'], ['past', 8, 'past-nachrichten']]) {
      t = await play(page, `${ID}-${skill}`, lv, k);
      if (t.type !== 'e5-time-text' || t.k !== k) { bad.push(`${k}: ${t.type}/${t.k}`); continue; }
      (await wrongTwice(page, t, k)).forEach((x) => bad.push(x));
      const w = await page.$$eval('.e5-time-input', (l) => l.map((n) => [n.value, n.classList.contains('is-right'), n.disabled]));
      if (!w.every((x) => x[0] && x[1] && x[2])) bad.push(k + ' Lösung nicht eingetragen ' + J(w));
    }
    add('Lücken, Tabelle, ganzer Satz, Text: falsch → Tipp → Lösung in den Feldern', !bad.length, bad.join(' | '));

    t = await play(page, ID + '-did', 8, 'did-satz-nicht');
    await page.fill('.e5-time-input', t.solution[0].replace("didn't", 'did not').toLowerCase());
    await page.click('.gy-wrap [data-act="done"]');
    ok = await richtig(page);
    add('Ganzer Satz: Langform und Kleinschreibung werden angenommen', ok, J([t.solution, await feedback(page)]));

    t = await play(page, ID + '-past', 7);
    await page.click(`.e5-time-chip[data-i="${t.a.i}"]`);
    const frage = await page.$eval('.e5-time-besser .e5-time-label', (n) => n.textContent);
    await page.fill('#e5-time-besser', 'xqz');
    await page.click('.gy-wrap [data-act="done"]');
    await page.waitForSelector('.gy-fb.is-tip');
    const fb = await feedback(page), noch = await page.evaluate(() => document.querySelector('.e5-time-chip.is-sel') && document.querySelector('.e5-time-input.is-bad') && !document.querySelector('#e5-time-besser').disabled);
    await S.zweiterVersuch(page);
    await page.fill('#e5-time-besser', t.a.w.replace(/'/g, '’'));
    await page.click('.gy-wrap [data-act="done"]');
    ok = await richtig(page);
    add('Fehler finden: richtige Stelle bleibt gewählt, nur die Form wird neu geschrieben', /^Schreibe statt „.+“:$/.test(frage) && !!noch && ok, J([frage, fb, !!noch, ok]));
    t = await play(page, ID + '-mix', 7);
    const w = await wrongTwice(page, t, 'Fehler');
    const chip = await page.$eval('.e5-time-chip.is-right', (n) => [n.dataset.i, n.textContent.toLowerCase()]);
    add('Fehler finden: nach zwei Versuchen steht das richtige Verb im Satz', !w.length && J(chip) === J([t.a.i, t.a.w.replace(/'/g, '’').toLowerCase()]), J([w, chip, t.a]));
  });

  if (part === 'spielen') await guard('Zeitleiste, Album, Stimme', async () => {
    const page = await seite.holen();
    let t = await play(page, ID + '-mix', 2, 'leiste-3');
    // das nächste Kärtchen ist schon gewählt: nur die Zone antippen; dann eines herausnehmen und neu legen
    for (const v of t.karten) await page.click(`.e5-time-kopf[data-zone="${t.solution[v]}"]`);
    const voll = await page.evaluate(() => [document.querySelectorAll('.e5-time-drin').length, document.querySelector('.gy-go').disabled]);
    await page.click('.e5-time-drin >> nth=0');
    const raus = await page.evaluate(() => [document.querySelectorAll('.e5-time-drin').length, document.querySelector('.gy-go').disabled, (document.querySelector('.e5-time-karte.is-cur') || { dataset: {} }).dataset.w]);
    await page.click(`.e5-time-kopf[data-zone="${t.solution[raus[2]]}"]`);
    await page.click('.gy-wrap [data-act="done"]');
    let ok = await richtig(page);
    add('Zeitleiste: ein Tipp je Satz, herausnehmen und neu legen, richtig gelöst', voll[0] === t.karten.length && !voll[1] && raus[0] === voll[0] - 1 && raus[1] && ok, J([voll, raus, ok]));
    t = await play(page, ID + '-mix', 2, 'leiste-3');
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const rest = await page.$$eval('.e5-time-drin', (l) => l.length), falsch = t.karten.filter((v) => t.wrong[v] !== t.solution[v]).length;
    await S.zweiterVersuch(page);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-miss');
    const sol = await page.evaluate((a) => { const l = [...document.querySelectorAll('.e5-time-drin.is-right')]; return l.every((n) => n.closest('.e5-time-zone').querySelector('.e5-time-kopf').dataset.zone === a[n.dataset.drin]) && l.length; }, t.solution);
    add('Zeitleiste falsch: nur Falsches kommt zurück; danach Lösung auf der Leiste', rest === t.karten.length - falsch && sol === t.karten.length, J([rest, falsch, sol]));

    // Album: zweimal richtig = gesammelt; Verb, das beim ersten Versuch falsch war, zählt nicht
    await page.evaluate(() => { const p = LT.progress.profile; p.items = Object.assign({}, p.items, { 'e5-time': {} }); });
    t = await play(page, ID + '-irregular', 2, 'unreg-wahl');
    const verb = t.album[0], stand = () => page.evaluate((v) => { const x = (LT.progress.profile.items['e5-time'] || {})[v]; return x ? x.b : null; }, verb);
    const vorher = await page.$eval('[data-act="album"]', (n) => n.textContent);
    await answer(page, t, t.solution);
    await richtig(page);
    await page.waitForFunction((v) => (LT.progress.profile.items['e5-time'] || {})[v], verb, WARTEN).catch(() => {}); // gemerkt wird am Ende der Aufgabe
    const einmal = await stand();
    await page.evaluate((v) => { LT.progress.profile.items['e5-time'][v].b = 4; }, verb);
    await play(page, ID + '-irregular', 2, 'unreg-wahl');
    await page.click('[data-act="album"]');
    const alb = await page.evaluate(() => ({ text: document.querySelector('[data-act="album"]').textContent, n: document.querySelectorAll('.e5-time-sticker').length, stern: [...document.querySelectorAll('.e5-time-sticker.is-stern')].map((n) => n.textContent), sichtbar: document.querySelector('.e5-time-albumseite').getBoundingClientRect().height > 100, breit: document.documentElement.scrollWidth <= innerWidth }));
    add('Verben-Album: leer am Anfang, richtig gelöstes Verb wird gemerkt, Stern bei sicherem Verb, 72 Verben', /0 von 72/.test(vorher) && einmal >= 1 && /1 von 72/.test(alb.text) && alb.n === 72 && J(alb.stern) === J([verb + ' ★']) && alb.sichtbar && alb.breit, J([vorher, einmal, alb]));

    // Anhören: ohne englische Stimme kein Knopf, mit Stimme nur auf Antippen und nur englischer Text
    const da = async () => page.evaluate(() => !!document.querySelector('.gy-wrap [data-act="en"]'));
    await page.evaluate(() => { LT.speech._altHas = LT.speech.hasEnglish; LT.speech.hasEnglish = () => false; });
    const ohne = [];
    for (const [sk, lv] of [['present', 1], ['now', 3], ['present', 5], ['past', 6], ['mix', 7], ['mix', 2]]) { await play(page, `${ID}-${sk}`, lv); ohne.push(await da()); }
    await page.evaluate(() => { LT.speech.hasEnglish = () => true; window.__en = []; LT.speech._altSay = LT.speech.sayEn; LT.speech.sayEn = (x) => { window.__en.push(x); }; });
    const mit = [], texte = [];
    for (const [sk, lv] of [['present', 1], ['now', 3], ['present', 5], ['past', 6], ['mix', 7], ['mix', 2], ['irregular', 1], ['did', 8]]) {
      await play(page, `${ID}-${sk}`, lv);
      const vorTipp = await page.evaluate(() => window.__en.length);
      if (await da()) await page.click('.gy-wrap [data-act="en"]');
      const x = await page.evaluate(() => window.__en.slice());
      mit.push(x.length === vorTipp + 1);
      texte.push(x[x.length - 1]);
    }
    await page.evaluate(() => { LT.speech.hasEnglish = LT.speech._altHas; LT.speech.sayEn = LT.speech._altSay; });
    add('Anhören: ohne englische Stimme kein Knopf, sonst nur auf Antippen und ohne Zeichenreste', !ohne.some(Boolean) && mit.every(Boolean) && texte.every((x) => x && !/[[\]{}_→|()“”]|undefined|[äöüß]/.test(x)), J([ohne, mit, texte]));
  });

  if (part === 'spielen') await guard('Runden', async () => {
    const page = await seite.holen();
    const types = new Set(), bad = [];
    for (const name of NAMES) {
      await page.evaluate(() => { window.__k = null; });
      await play(page, `${ID}-${name}`, 1);
      for (let i = 1; i <= 8; i++) {
        const t = await task(page);
        types.add(t.type);
        await mark(page);
        await page.evaluate((l) => { window.__lv = l; }, Math.min(8, i + 1));
        await answer(page, t, t.solution);
        try { await nextTask(page); } catch (e) { bad.push(`${name} „${t.q}“ → ${J(t.solution)}: ${await feedback(page)}`); break; }
      }
      if (!(await page.$('[data-test="round-end"]'))) bad.push(name + ': kein Rundenende');
    }
    add('je Fertigkeit eine Runde (Stufen 1 bis 8) richtig gelöst bis zum Ende', !bad.length && ['wahl', 'teile', 'legen', 'text', 'fehler', 'linie', 'paare'].every((x) => types.has('e5-time-' + x)) && types.has('match'), J([bad.slice(0, 4), Array.from(types)]));

    const auto = await page.evaluate(async ([id, skills]) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const list = [];
      window.__lv = 0; window.__k = null;
      for (let round = 0; round < 7; round++) {
        skills.forEach((s, i) => { LT.k4.skills()[s] = { lv: 1 + ((round + i) % 8), n: 9, ok: 9, streak: 0, t: 0 }; });
        LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id);
        const t0 = Date.now();
        while (Date.now() - t0 < 40000 * (window.__tempo || 1) && !LT.test.state().ended) {
          const st = LT.test.state();
          const n = st.hasMark && document.querySelector('[data-test-correct]');
          if (n) n.click(); else if (st.hasSolver) LT.test.solve();
          await sleep(25);
        }
        list.push(LT.test.state().ended);
      }
      return list;
    }, [ID, SKILLS]);
    add('Testmodus wie bei den anderen Spielen: sieben Runden laufen mit Markierung und Löser bis zum Ende', auto.every(Boolean), J(auto));
  });

  /* ======================= Layout in sieben Größen ======================= */
  if (part === 'layout') await guard('Layout', async () => {
    const page = await openStation(env, S.VIEWS[0][1]);
    // je Fertigkeit und Stufe jede Art der Darstellung einmal, dabei unter 25 Aufgaben die mit dem längsten Inhalt; der Fehlerweg je Fertigkeit und Typ
    const stellen = await page.evaluate(([id, names]) => {
      Object.assign(window, { __lv: 0, __k: null, __lang: 0 });
      const out = [];
      for (const name of names) for (let lv = 1; lv <= 8; lv++) {
        const s = {};
        for (let i = 1; i < 90; i++) { const t = LT.gym.build(id, `${id}-${name}`, lv, i * 613); if (t) s[t.k.replace(/^(\w+-fehler).*/, '$1')] = t.k; }
        Object.values(s).forEach((k) => out.push({ label: `${name}${lv}/${k}`, name, lv, start: [`${id}-${name}`, lv, k], karte: lv === 1, setze: { __lang: 25 } }));
      }
      return out;
    }, [ID, NAMES]);
    const done = new Set(), albumGesehen = new Set();
    await S.layout(page, {
      id: ID, stellen, nochmal,
      mass: {
        css: CSS, malen: !!env.shots,
        knoepfe: '.stage button, .stage input, .stage [data-hit]',
        ueberlauf: '.gy-opt, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .gy-gap, .gy-cloze, .gy-tile, .gy-slot, .e5-time-satz, .e5-time-zeile, .e5-time-text, .e5-time-gap, .e5-time-teil, .e5-time-platz, .e5-time-legelinie, .e5-time-chip, .e5-time-chipzeile, .e5-time-karte, .e5-time-zone, .e5-time-kopf, .e5-time-drin, .e5-time-wort, .e5-time-titel, .e5-time-zelle, .e5-time-hinweis, .e5-time-albumseite, .e5-time-sticker',
      },
      zusatz: async (t, s, M) => {
        if (t.type === 'e5-time-linie') { // alles in einen Korb: der höchste Fall
          await S.ruf(page, 'legen', Object.fromEntries(t.karten.map((v) => [v, t.zonen[0]])));
          await M.run(s.label + ' volle Zone');
        }
        if (s.name === 'irregular' && !albumGesehen.has(t.type)) {
          albumGesehen.add(t.type);
          await S.ruf(page, 'klick', '[data-act="album"]');
          await M.run(s.label + ' Album offen');
          await S.ruf(page, 'klick', '[data-act="album"]');
        }
      },
      fehler: (t, s) => { const key = `${s.name} ${t.type}${t.k === 'unreg-tabelle' || /satz/.test(t.k) ? t.k : ''}`; if (done.has(key) && s.lv !== 8) return false; done.add(key); return true; },
    }, (groesse, ok, grund) => add(`Layout ${groesse}: Auswahl, Karte, alle Fertigkeiten und Stufen (vor und nach dem Fehler, mit Lösung): alles erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo`, ok, grund));
    if (env.shots) await page.screenshot({ path: path.join(env.shots, 'e5-time.png') });
    await page.context().close();
  });

  return out;
};
