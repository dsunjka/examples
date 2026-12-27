/* ==========================================================================
   Station „Rechtschreib-Detektiv 5“ (D5.3): js/games/gym/d5-recht-daten.js, -texte.js, -tasks.js, d5-recht.js, css/gym-d5-recht.css.
   Teile (Jobs der Suite „gym“): logik, spielen, layout0 … layout6.

   - logik: Quelltext (kein :hover, keine endlose Animation, Autokorrektur aus), Eigenschaftsprüfung in Node (tests/lib/d5-recht-props.js, auch
     node tests/lint-d5-recht.js) und LT.gym.lint im Browser
   - spielen: durch Antippen: Text überarbeiten, groß/klein umschalten, Strategie und Schreiben, Trennstriche, Diktat mit und ohne Gerätestimme;
     falsch → Tipp → Lösung; je Fertigkeit eine Runde; Testmodus
   - layout: sieben Größen, alle Fertigkeiten und Stufen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo

   Solange die Station (oder ihre Insel) nicht eingebunden ist, lädt die Prüfung Skripte und CSS selbst in die Seite.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'd5-recht';
const NAMES = ['dehnung', 'schaerfung', 'slaute', 'gross', 'klang', 'silben', 'detektiv', 'diktat'];
const SKILLS = NAMES.map((n) => `${ID}-${n}`);
const JS = ['daten', 'texte', 'tasks'].map((n) => `js/games/gym/d5-recht-${n}.js`).concat('js/games/gym/d5-recht.js');
const CSS = 'css/gym-d5-recht.css';
const SETTINGS = { stage: 'klasse4', jahrgang: 5, speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS }) } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) {
    await page.evaluate(() => { if (!LT.areaDefs.deutsch5) LT.areaDefs.deutsch5 = Object.assign({}, LT.areaDefs.mathe5, { id: 'deutsch5', title: 'Deutsch 5', games: [] }); });
    for (const f of JS) await page.addScriptTag({ path: path.join(ROOT, f) });
  }
  if (!(await page.$(`link[href="${CSS}"]`))) await page.addStyleTag({ path: path.join(ROOT, CSS) });
  // Stufe festlegen (window.__lv) und bei Bedarf eine bestimmte Aufgabenart (window.__k): sonst zählt der gespeicherte Stand.
  // window.__ton: Gerätestimme vorhanden (true) oder nicht (false); gesprochene Texte landen in window.__say.
  await page.evaluate((id) => {
    LT.gym.stations[id].skills.forEach((s) => {
      const g = s.gen;
      s.gen = (lv, R, fix) => {
        const t = g(window.__lv || lv, R, fix);
        return window.__k && t && t.k !== window.__k ? null : t;
      };
    });
    window.__say = [];
    LT.gym.d5recht.stimme = () => !!window.__ton;
    const say = LT.speech.say;
    LT.speech.say = function (text, o) { window.__say.push([text, Object.assign({}, o)]); return say.apply(this, arguments); };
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
  return { type: t.type, k: t.k, q: t.q, lv: t.lv, a: t.a, modus: t.modus, tokens: t.tokens, at: t.at, falsch: t.falsch, wahl: t.wahl, w: t.w, fugen: t.fugen, platz: t.platz, saetze: t.saetze, luecken: t.luecken, solution: ty.solution(t), wrong: ty.wrong(t) };
});
const q = (s) => String(s).replace(/(["\\])/g, '\\$1');

/** Antwort mit echten Klicks eingeben. */
async function clicks(page, t, given) {
  const done = () => page.click('.gy-wrap [data-act="done"]');
  if (t.type === 'd5-recht-text') {
    for (let i = 0; i < t.tokens.length; i++) {
      const wort = `.d5-recht-wort[data-i="${i}"]`, soll = given[i];
      const [steht, neu] = await page.$eval(wort, (n) => [n.textContent, n.classList.contains('is-neu')]);
      if (t.modus !== 'schreiben') { if (neu !== (soll !== undefined)) await page.click(wort); continue; }
      const ziel = soll === undefined ? t.tokens[i].w : soll;
      if (steht === ziel) continue;
      await page.click(wort);
      await page.fill('.d5-recht-panel .d5-recht-input', ziel);
      await page.click('.d5-recht-panel [data-act="take"]');
    }
    await done();
  } else if (t.type === 'd5-recht-schreib') {
    for (const k of ['strategie', 'beweis']) if (given[k]) await page.click(`.d5-recht-chip[data-teil="${k}"][data-v="${q(given[k])}"]`);
    if (t.wahl) await page.click(`.d5-recht-chip[data-teil="w"][data-v="${q(given.w)}"]`); else await page.fill('.gy-wrap .d5-recht-input', given.w);
    await done();
  } else if (t.type === 'd5-recht-trenn') {
    const an = await page.$$eval('.d5-recht-buchstabe', (l) => l.map((n, i) => (n.classList.contains('is-strich') ? i : -1)).filter((i) => i >= 0));
    for (let p = 1; p < t.w.length; p++) if (an.includes(p) !== given.includes(p) && (t.modus === 'alle' || given.includes(p))) await tippeFuge(page, p);
    await done();
  } else if (t.type === 'd5-recht-diktat') {
    if (await page.$('[data-act="hide"]')) await page.click('[data-act="hide"]');
    for (let i = 0; i < given.length; i++) await page.fill(`.gy-wrap [data-feld="${i}"]`, given[i]);
    await done();
  } else if (t.type === 'd5-recht-wahl') await page.click(`.gy-opt[data-v="${q(given)}"]`);
  else if (t.type === 'match') {
    for (const k of Object.keys(given)) {
      const row = `.gy-row[data-left="${q(k)}"]`;
      if (await page.$(`${row} .gy-mslot.is-filled`)) await page.click(row);
      await page.click(row);
      await page.click(`.gy-chipbtn[data-v="${q(given[k])}"]`);
    }
    await done();
  } else if (t.type === 'cloze') {
    for (let i = 0; i < given.length; i++) { await page.click(`.gy-gap[data-gap="${i}"]`); await page.click(`.gy-chipbtn[data-v="${q(given[i])}"]`); }
    await done();
  } else throw new Error('unbekannter Typ ' + t.type);
}
/** zwischen Buchstabe p-1 und p tippen (wie ein Finger: auf den Streifen, nicht auf einen Knopf) */
async function tippeFuge(page, p) {
  await page.waitForFunction(() => !document.querySelector('.k4-settling')); // Beruhigungszeit nach dem Aufbau der Aufgabe
  await page.locator('.d5-recht-streifen').scrollIntoViewIfNeeded();
  const xy = await page.evaluate((i) => { const r = document.querySelectorAll('.d5-recht-buchstabe')[i].getBoundingClientRect(); return [r.left + 1, r.top + r.height / 2]; }, p);
  await page.mouse.click(xy[0], xy[1]);
}
async function answer(page, t, given) {
  try { await clicks(page, t, given); } catch (e) {
    throw new Error(`Eingabe ${t.type} „${t.q}“ → ${JSON.stringify(given)}: ${String(e.message || e).split('\n')[0]}`);
  }
}
const nextTask = (page) => page.waitForFunction(() => document.querySelector('[data-test="round-end"]') || (LT.gym.now && LT.gym.now.task !== window.__prev && document.querySelector('.gy-wrap')), null, { timeout: 15000 });
const mark = (page) => page.evaluate(() => { window.__prev = LT.gym.now && LT.gym.now.task; });
const feedback = (page) => page.$eval('.gy-fb', (n) => n.textContent);
const istOk = async (page) => { try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 4000 }); return ''; } catch (e) { return (await feedback(page)) || 'keine Rückmeldung'; } };
/** Beim zweiten Versuch: noch wählbare falsche Antwort (Auswahl) oder dieselbe falsche */
const nochmalFalsch = async (page, t) => (t.type === 'd5-recht-wahl' ? page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong);

/** falsch → Erklärung und Tipp → wieder falsch → Lösung mit „Weiter“. Gibt Funde zurück. */
async function wrongTwice(page, t, label) {
  const bad = [];
  await answer(page, t, t.wrong);
  await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
  if (await page.$('.gy-fb.is-tip')) {
    const tip = await feedback(page);
    if (!/^Noch nicht\. .{5,}Tipp: .{8,}/.test(tip)) bad.push(label + ' Tipp: ' + tip);
    await page.waitForTimeout(700);
    await answer(page, t, await nochmalFalsch(page, t));
    await page.waitForSelector('.gy-fb.is-miss');
  }
  const fb = await feedback(page);
  if (!/Die Lösung: /.test(fb) || !(await page.$('.gy-wrap [data-act="next"]'))) bad.push(label + ' Lösung: ' + fb);
  return bad;
}

module.exports = (part) => async function d5recht(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Rechtschreib-Detektiv 5: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };
  const HOCH = { width: 390, height: 844 };

  /* ======================= Logik ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation, nur eigene Klassen', !/:hover/.test(css) && !/infinite/.test(css) && (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/\.[a-z][\w-]*/g) || []).every((c) => /^\.(d5-recht-|is-|gy-(wrap|main|side|opts?)$)/.test(c)));
    const js = JS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed|setInterval/.test(js)) bad.push('parseFloat/Math.random/toFixed/setInterval');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Dialoge, kein Math.random, keine Uhr', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = require('../lib/d5-recht-props')(400);
    add(`Eigenschaftsprüfung (${r.count} Aufgaben): Wortliste, Fehlerart, genau eine Lösung, Erklärungen, Vielfalt`, !r.bad.length && r.count > 20000, r.bad.slice(0, 4).join(' | '));
    const page = await openStation(env);
    const b = await page.evaluate((id) => {
      const lint = LT.gym.lint(id, { n: 120 });
      const game = LT.games[id];
      return { bad: lint.bad.slice(0, 5), count: lint.count, game: game && [game.adaptive, game.rounds, game.noDemo, game.geraeteStimme, game.parent.levels.length], skills: LT.gym.stations[id].skills.map((s) => s.id) };
    }, ID);
    add('im Browser: LT.gym.lint ohne Funde; angemeldet als adaptives Spiel mit acht Fertigkeiten', !b.bad.length && b.count > 1500 && JSON.stringify(b.game) === JSON.stringify(['k4', 8, true, true, 8]) && JSON.stringify(b.skills) === JSON.stringify(SKILLS), JSON.stringify([b.bad, b.count, b.game, b.skills]));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (part === 'spielen') await guard('Text', async () => {
    const page = await openStation(env, HOCH);
    await play(page, ID + '-detektiv', 7);
    let t = await task(page);
    await page.waitForTimeout(500);
    const i = Number(Object.keys(t.solution)[0]), richtig = t.solution[i], heil = t.tokens.findIndex((x) => !x.c && x.w.length > 3);
    const go0 = await page.$eval('[data-act="done"]', (n) => n.disabled);
    await page.click(`.d5-recht-wort[data-i="${i}"]`);
    const feld = await page.$eval('.d5-recht-panel .d5-recht-input', (n) => ({ wert: n.value, attr: ['autocomplete', 'autocorrect', 'autocapitalize', 'spellcheck', 'writingsuggestions'].map((a) => n.getAttribute(a)).join(), fokus: document.activeElement === n, px: parseFloat(getComputedStyle(n).fontSize) }));
    add('Text: Wort antippen öffnet das Feld mit dem Wort; Autokorrektur, Vorschläge und Großschreibung des Geräts sind aus', go0 && feld.wert === t.tokens[i].w && feld.attr === 'off,off,off,false,false' && feld.fokus && feld.px >= 16, JSON.stringify([go0, feld]));
    // Umlauttaste schreibt an der Schreibmarke, Eingabetaste übernimmt, Zurücksetzen stellt das alte Wort her
    await page.fill('.d5-recht-panel .d5-recht-input', 'Bume');
    await page.evaluate(() => document.querySelector('.d5-recht-panel .d5-recht-input').setSelectionRange(1, 1));
    await page.click('.d5-recht-key[data-key="ä"]');
    await page.keyboard.press('Enter');
    const nach = await page.$eval(`.d5-recht-wort[data-i="${i}"]`, (n) => [n.textContent, n.classList.contains('is-neu'), !!document.querySelector('.d5-recht-panel')]);
    await page.click(`.d5-recht-wort[data-i="${i}"]`);
    await page.click('.d5-recht-panel [data-act="undo"]');
    const alt = await page.$eval(`.d5-recht-wort[data-i="${i}"]`, (n) => [n.textContent, n.classList.contains('is-neu')]);
    add('Text: Umlauttaste schreibt an der Schreibmarke, Eingabetaste übernimmt, „Zurücksetzen“ stellt das Wort wieder her', JSON.stringify(nach) === '["Bäume",true,false]' && alt[0] === t.tokens[i].w && !alt[1], JSON.stringify([nach, alt]));
    // ein richtiges Wort verschlimmbessert: Hinweis, das Wort bekommt seine Schreibung zurück, die richtige Verbesserung bleibt
    await page.waitForTimeout(100);
    await answer(page, t, { [i]: richtig, [heil]: t.tokens[heil].w + 'e' });
    await page.waitForSelector('.gy-fb.is-tip');
    const fb = await feedback(page);
    const stand = await page.evaluate(([a, b]) => [a, b].map((x) => document.querySelector(`.d5-recht-wort[data-i="${x}"]`).textContent), [i, heil]);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    const ok = await istOk(page);
    add('Text: verschlimmbessertes Wort wird erklärt und zurückgesetzt, richtige Verbesserungen bleiben, danach gelöst', fb.includes(`„${t.tokens[heil].w}“ war schon richtig`) && stand[0] === richtig && stand[1] === t.tokens[heil].w && !ok, JSON.stringify([fb, stand, ok]));
    // Lösung nach zwei Fehlern: alle Fehlerwörter richtig und markiert
    await play(page, ID + '-detektiv', 8);
    t = await task(page);
    await page.waitForTimeout(500);
    const w = await wrongTwice(page, t, 'Text');
    const gezeigt = await page.$$eval('.d5-recht-wort.is-right', (l) => l.map((n) => n.textContent));
    add('Text falsch: Tipp, dann Lösung im Text markiert, „Weiter“', !w.length && JSON.stringify(gezeigt) === JSON.stringify(Object.keys(t.solution).map((x) => t.solution[x])), JSON.stringify([w, gezeigt]));
    // groß/klein: Antippen schaltet um und zurück
    await play(page, ID + '-gross', 6);
    t = await task(page);
    await page.waitForTimeout(500);
    const wort = () => page.$eval('.d5-recht-wort[data-i="1"]', (n) => n.textContent);
    const a0 = await wort(); await page.click('.d5-recht-wort[data-i="1"]'); const a1 = await wort(); await page.click('.d5-recht-wort[data-i="1"]'); const a2 = await wort();
    await answer(page, t, t.solution);
    add('Groß und klein: Antippen schaltet den Anfangsbuchstaben um und zurück', a0 === a2 && a0 !== a1 && a0.toLowerCase() === a1.toLowerCase() && !(await istOk(page)), JSON.stringify([a0, a1, a2]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Strategie und Trennung', async () => {
    const page = await openStation(env, HOCH);
    await play(page, ID + '-detektiv', 5);
    let t = await task(page);
    await page.waitForTimeout(500);
    const zu = await page.evaluate(() => [document.querySelector('.gy-wrap .d5-recht-input').disabled, [...document.querySelectorAll('[data-teil="beweis"]')].every((n) => n.disabled)]);
    const andere = ['ableiten', 'verlaengern', 'artikel'].find((s) => s !== t.solution.strategie);
    await answer(page, t, Object.assign({}, t.solution, { strategie: andere }));
    await page.waitForSelector('.gy-fb.is-tip');
    const fb = await feedback(page);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    add('Strategie: erst Strategie, dann Beweiswort, dann schreiben; falsche Strategie wird erklärt; danach gelöst', zu[0] && zu[1] && /hilft bei/.test(fb) && !(await istOk(page)), JSON.stringify([zu, fb]));

    await play(page, ID + '-silben', 5);
    t = await task(page);
    await page.waitForTimeout(500);
    const start0 = await page.evaluate(() => [document.querySelectorAll('.d5-recht-buchstabe.is-cur, .d5-recht-buchstabe.is-strich').length, document.querySelector('[data-act="dash"]').disabled]);
    add('Trennen: am Anfang ist keine Stelle markiert (kein scheinbarer Vorschlag), „Strich setzen“ wartet auf eine Wahl', start0[0] === 0 && start0[1], JSON.stringify(start0));
    await tippeFuge(page, t.fugen[0]);
    const an = await page.$eval('.d5-recht-ergebnis', (n) => n.textContent);
    await tippeFuge(page, t.fugen[0]);
    const aus = await page.$eval('.d5-recht-ergebnis', (n) => n.textContent);
    // ohne genaues Zielen: Pfeile und „Strich setzen“
    for (let i = 0; i < t.w.length; i++) await page.click('[data-act="left"]');
    for (let i = 1; i < t.fugen[0]; i++) await page.click('[data-act="right"]');
    await page.click('[data-act="dash"]');
    const taste = await page.$eval('.d5-recht-ergebnis', (n) => n.textContent);
    const soll = t.w.slice(0, t.fugen[0]) + '-' + t.w.slice(t.fugen[0]);
    add('Trennen: Tippen zwischen die Buchstaben setzt und löscht den Strich, ebenso Pfeile und „Strich setzen“', an === soll && aus === t.w && taste === soll, JSON.stringify([an, aus, taste, soll]));
    const w = await wrongTwice(page, t, 'Trennen');
    const zeigt = await page.$eval('.d5-recht-ergebnis', (n) => n.textContent);
    add('Trennen falsch: Tipp, dann Lösung mit allen Strichen', !w.length && zeigt.split('-').length === t.fugen.length + 1, JSON.stringify([w, zeigt]));

    await play(page, ID + '-silben', 6);
    t = await task(page);
    await page.waitForTimeout(500);
    await answer(page, t, t.solution);
    add('Zeilenende: ein Strich, möglichst viel in der Zeile', !(await istOk(page)), JSON.stringify([t.w, t.platz, t.solution]));
    await page.context().close();
  });

  // Bildschirmtastatur (nachgestellt: sie verkleinert nur visualViewport): das Feld muss darüber zu sehen sein, danach ist der Platz wieder weg
  if (part === 'spielen') await guard('Tastatur', async () => {
    for (const [vp, tastatur, name, lv] of [[{ width: 375, height: 667 }, 260, 'detektiv', 5], [{ width: 375, height: 667 }, 260, 'dehnung', 4], [{ width: 375, height: 667 }, 260, 'diktat', 1], [{ width: 375, height: 667 }, 260, 'diktat', 5], [{ width: 844, height: 390 }, 200, 'detektiv', 5], [{ width: 844, height: 390 }, 200, 'dehnung', 4]]) {
      const page = await openStation(env, vp);
      await play(page, `${ID}-${name}`, lv);
      const t = await task(page);
      await page.waitForTimeout(500);
      const wo = `${name}/${lv} (${t.type}) bei ${vp.width}x${vp.height}`;
      if (t.type === 'd5-recht-text') await page.click(`.d5-recht-wort[data-i="${Object.keys(t.solution)[0]}"]`);
      if (t.solution.strategie) await page.click(`[data-teil="strategie"][data-v="${q(t.solution.strategie)}"]`);
      if (t.solution.beweis) await page.click(`[data-teil="beweis"][data-v="${q(t.solution.beweis)}"]`);
      if (await page.$('[data-act="hide"]')) await page.click('[data-act="hide"]');
      const r = await page.evaluate(async (hoch) => {
        const vv = new EventTarget();
        Object.assign(vv, { offsetTop: 0, offsetLeft: 0, scale: 1, width: innerWidth, height: innerHeight });
        Object.defineProperty(window, 'visualViewport', { configurable: true, get: () => vv });
        const felder = [...document.querySelectorAll('.gy-wrap .d5-recht-input, .gy-wrap textarea')].filter((n) => !n.disabled && n.offsetParent);
        const f = felder[felder.length - 1];
        if (!f) return null;
        if (document.activeElement) document.activeElement.blur();
        const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
        await warte(500);
        f.focus({ preventScroll: true });
        vv.height = innerHeight - hoch;
        vv.dispatchEvent(new Event('resize'));
        await warte(500);
        const a = f.getBoundingClientRect(), wrap = f.closest('.gy-wrap'), platz = wrap.style.paddingBottom;
        vv.height = innerHeight;
        f.blur();
        await warte(600);
        return { oben: Math.round(a.top), unten: Math.round(a.bottom), frei: innerHeight - hoch, platz, danach: wrap.style.paddingBottom };
      }, tastatur);
      add(`Tastatur offen: Eingabefeld bleibt sichtbar, danach kein leerer Platz – ${wo}`, !!r && r.oben >= 0 && r.unten <= r.frei && r.platz !== '' && r.danach === '', JSON.stringify(r));
      await page.context().close();
    }
  });

  if (part === 'spielen') await guard('Diktat', async () => {
    const page = await openStation(env, HOCH);
    // ohne Stimme: ansehen, verdecken, schreiben
    await play(page, ID + '-diktat', 5);
    let t = await task(page);
    await page.waitForTimeout(500);
    const vor = await page.evaluate(() => ({ satz: (document.querySelector('.d5-recht-satz.is-vorlage') || {}).textContent, heft: document.querySelector('.d5-recht-heft').getBoundingClientRect().height, ton: !!document.querySelector('[data-act="hear"]'), fertig: document.querySelector('[data-act="done"]').disabled }));
    await page.click('[data-act="hide"]');
    const weg = await page.evaluate((s) => ({ satz: document.querySelector('.stage').textContent.includes(s), heft: document.querySelector('.d5-recht-heft').getBoundingClientRect().height, attr: ['autocomplete', 'autocorrect', 'autocapitalize', 'spellcheck'].map((a) => document.querySelector('.d5-recht-heft').getAttribute(a)).join() }), t.saetze[0]);
    await page.click('[data-act="look"]');
    const wieder = await page.$eval('.d5-recht-satz.is-vorlage', (n) => n.textContent);
    add('Diktat ohne Stimme: Satz ansehen, verdecken, schreiben; Vorlage ist beim Schreiben weg und kann wieder angesehen werden', vor.satz === t.saetze[0] && !vor.heft && !vor.ton && vor.fertig && !weg.satz && weg.heft > 60 && weg.attr === 'off,off,off,false' && wieder === t.saetze[0], JSON.stringify([vor, weg, wieder]));
    const worte = t.saetze[0].split(' ');
    worte[1] = worte[1] + 'q';
    await answer(page, t, [worte.join(' ')]);
    await page.waitForSelector('.gy-fb.is-tip');
    const marke = await page.$$eval('.d5-recht-eigene .d5-recht-marke', (l) => l.map((n) => n.textContent));
    await page.waitForTimeout(700);
    await answer(page, t, [t.saetze[0].replace(/[.,?]/g, '')]); // Satzzeichen zählen nicht
    add('Diktat: falsches Wort wird im eigenen Satz markiert; ohne Satzzeichen gilt als richtig', JSON.stringify(marke) === JSON.stringify([worte[1].replace(/[.,]/g, '')]) && !(await istOk(page)), JSON.stringify([marke, worte[1]]));

    // mit Stimme: nichts spricht von selbst, Anhören und langsam, Umschalten auf „Ohne Ton“
    await page.evaluate(() => { window.__ton = true; window.__say = []; });
    await play(page, ID + '-diktat', 6);
    t = await task(page);
    await page.waitForTimeout(900);
    const still = await page.evaluate((s) => window.__say.filter((x) => s.some((y) => x[0].includes(y))).length, t.saetze);
    const sicht = await page.evaluate((s) => document.querySelector('.stage').textContent.includes(s), t.saetze[0]);
    await page.click('[data-act="hear"][data-satz="0"]');
    await page.click('[data-act="slow"][data-satz="1"]');
    const say = (await page.evaluate(() => window.__say)).slice(-2);
    add('Diktat mit Stimme: der Text ist nicht zu sehen, nichts spricht von selbst; Anhören und langsam lesen je einen ganzen Satz mit der Gerätestimme', !still && !sicht && say[0][0] === t.saetze[0] && say[1][0] === t.saetze[1] && say.every((x) => x[1].device && x[1].force) && say[1][1].rate < say[0][1].rate, JSON.stringify([still, sicht, say]));
    await page.click('[data-act="mute"]');
    const ohne = await page.$eval('.d5-recht-satz.is-vorlage', (n) => n.textContent);
    await page.click('[data-act="sound"]');
    await answer(page, t, t.solution);
    add('Diktat mit Stimme: „Ohne Ton üben“ und zurück; danach gelöst', ohne === t.saetze.join(' ') && !(await istOk(page)), ohne);
    await play(page, ID + '-diktat', 2);
    t = await task(page);
    await page.waitForTimeout(500);
    const w = await wrongTwice(page, t, 'Diktat');
    const sol = await page.$$eval('.gy-wrap [data-feld]', (l) => l.map((n) => n.value));
    add('Diktat mit Lücken falsch: Tipp, dann Lösung in den Lücken', !w.length && JSON.stringify(sol) === JSON.stringify(t.solution), JSON.stringify([w, sol]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Runden', async () => {
    const page = await openStation(env, HOCH);
    const types = new Set(), bad = [];
    for (const name of NAMES) {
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
    add('je Fertigkeit eine Runde (Stufen 1 bis 8) durch Antippen richtig: alle Aufgabentypen', !bad.length && ['d5-recht-wahl', 'match', 'cloze', 'd5-recht-text', 'd5-recht-schreib', 'd5-recht-trenn', 'd5-recht-diktat'].every((x) => types.has(x)), JSON.stringify([bad.slice(0, 4), Array.from(types)]));

    const auto = await page.evaluate(async ([id, skills]) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const list = [];
      window.__lv = 0; window.__k = null;
      for (let round = 0; round < 6; round++) {
        skills.forEach((s, i) => { LT.k4.skills()[s] = { lv: 1 + ((round + i) % 8), n: 9, ok: 9, streak: 0, t: 0 }; });
        LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id);
        const t0 = Date.now();
        while (Date.now() - t0 < 30000 && !LT.test.state().ended) {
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
      $$('.stage button, .stage input, .stage textarea, .stage .d5-recht-streifen').forEach((n) => { if (R(n).width > 0 && getComputedStyle(n).visibility !== 'hidden') reachable(n, label + ' ' + (n.getAttribute('class') || n.getAttribute('data-hit') || n.tagName)); });
      $$('.gy-opt, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .gy-gap, .gy-cloze, .d5-recht-text, .d5-recht-wort, .d5-recht-panel, .d5-recht-satz, .d5-recht-streifen, .d5-recht-ergebnis, .d5-recht-chip, .d5-recht-lueckentext, .d5-recht-eigene, .d5-recht-schritt').forEach((n) => { if (R(n).width > 0) chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
      stage().scrollTop = 0;
    };
  `;
  const vi = /^layout(\d)$/.test(part) ? Number(part.slice(6)) : -1;
  if (vi >= 0) await guard('Layout ' + VIEWS[vi][0], async () => {
    const [vname, vp] = VIEWS[vi];
    const page = await openStation(env, vp);
    const bad = [], bilder = env.shots;
    const foto = async (n) => { if (bilder) { await page.evaluate(() => { document.querySelector('.stage').scrollTop = 0; }); await page.screenshot({ path: path.join(bilder, `d5-recht-${vi}-${n}.png`) }); } };
    const run = async (label) => { (await page.evaluate(`(async () => { ${LIB}\n await check(${JSON.stringify(label)}); return bad; })()`)).forEach((m) => bad.push(m)); };
    const fbSeen = async (label) => {
      await page.waitForTimeout(100);
      const fb = await page.evaluate(() => { const f = document.querySelector('.gy-fb').getBoundingClientRect(), s = document.querySelector('.stage').getBoundingClientRect(); return f.top >= s.top - 2 && (f.bottom <= s.bottom + 2 || f.top <= s.top + 24 || f.height > s.height - 24) ? '' : [f.top, f.bottom, s.top, s.bottom].map(Math.round).join(','); });
      if (fb) bad.push(label + ': Rückmeldung nach dem Fehler nicht im Bild ' + fb);
    };
    await page.evaluate((id) => { window.__lv = 0; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id); }, ID);
    await page.waitForSelector('.gy-pick');
    await run('Auswahl');
    await foto('auswahl');
    const done = new Set();
    for (const name of NAMES) {
      for (let lv = 1; lv <= 8; lv++) {
        const label = name + lv;
        try {
          await page.evaluate((v) => { window.__ton = v; }, lv % 2 === 0); // Diktat abwechselnd mit und ohne Stimme
          await start(page, `${ID}-${name}`, lv);
          await page.waitForSelector('.gy-card');
          if (lv === 1) await run(label + ' Karte');
          await page.click('.gy-card [data-act="start"]');
          await page.waitForSelector('.gy-wrap');
          await page.waitForTimeout(80);
          const t = await task(page);
          await run(`${label} ${t.type}`);
          if (/^(gross|detektiv|silben|diktat)$/.test(name)) await foto(label);
          if (t.type === 'd5-recht-text' && t.modus === 'schreiben') {
            // Feld am ersten und am letzten Wort offen: im Bild, nichts verdeckt
            for (const i of [0, t.tokens.length - 1]) {
              await page.click(`.d5-recht-wort[data-i="${i}"]`);
              const p = await page.evaluate(() => { const r = document.querySelector('.d5-recht-panel').getBoundingClientRect(), s = document.querySelector('.stage').getBoundingClientRect(); return r.top >= s.top - 2 && r.bottom <= s.bottom + 2 ? '' : [r.top, r.bottom, s.top, s.bottom].map(Math.round).join(); });
              if (p && !(await page.evaluate(() => document.querySelector('.d5-recht-panel').getBoundingClientRect().height > document.querySelector('.stage').clientHeight - 60))) bad.push(`${label} Eingabefeld nicht im Bild ${p}`);
              if (i) await run(`${label} Feld offen`);
              if (i && lv === 8) await foto(label + '-feld');
              await page.click(`.d5-recht-wort[data-i="${i}"]`);
            }
          }
          if (t.type === 'd5-recht-diktat' && (await page.$('[data-act="hide"]'))) { await page.click('[data-act="hide"]'); await run(`${label} verdeckt`); await foto(label + '-verdeckt'); }
          // falsch bis zur Lösung: je Fertigkeit und Typ einmal, eigene Typen auch auf der höchsten Stufe
          const key = `${name} ${t.type}`;
          if (done.has(key) && !(lv === 8 && /^d5-recht/.test(t.type))) continue;
          done.add(key);
          await answer(page, t, t.wrong);
          await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
          await fbSeen(label);
          await run(`${label} ${t.type} nach Fehler`);
          if (await page.$('.gy-fb.is-tip')) {
            await page.waitForTimeout(700);
            await answer(page, t, await nochmalFalsch(page, t));
            await page.waitForSelector('.gy-fb.is-miss');
            await fbSeen(label + ' Lösung');
            await run(`${label} ${t.type} Lösung`);
            if (lv === 8 || t.type === 'd5-recht-schreib' || t.type === 'd5-recht-trenn') await foto(label + '-loesung');
          }
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n').slice(0, 3).join(' ')); }
      }
    }
    add(`Layout ${vname}: Auswahl, Karte, alle Fertigkeiten und Stufen (vor und nach dem Fehler, mit Lösung, Eingabefeld offen, Diktat verdeckt): alles erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo`,
      !bad.length, bad.length + ' Funde: ' + Array.from(new Set(bad)).slice(0, 8).join(' | '));
    if (bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(bad)).join('\n'));
    await page.context().close();
  });

  return out;
};
module.exports.helfer = { openStation, start, play, task, tippeFuge, answer };
