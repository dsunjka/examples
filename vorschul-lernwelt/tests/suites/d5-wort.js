/* ==========================================================================
   Station „Wortarten-Sortierer“ (D5.1): js/games/gym/d5-wort-daten.js, d5-wort-daten2.js, d5-wort-tasks.js, d5-wort.js, css/gym-d5-wort.css.
   Teile (Jobs der Suite „gym“): logik, spielen, layout0 … layout6.

   - logik: Quelltext (kein :hover, keine endlose Animation), Eigenschaftsprüfung in Node (tests/lib/d5-wort-props.js, auch
     node tests/lint-d5-wort.js) und LT.gym.lint im Browser
   - spielen: durch Antippen: Wörter im Satz, Körbe, Formen bauen, Wortfamilien-Baum; je Fertigkeit eine Runde; falsch → Tipp → Lösung
   - layout: sieben Größen, alle Fertigkeiten, Stufen und Aufgabentypen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen,
     nichts unter Flo

   Solange die Station nicht in index.html steht, lädt die Prüfung die Skripte und das CSS selbst in die Seite; ebenso die Insel deutsch5,
   solange sie in js/core/areas.js fehlt.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'd5-wort';
const NAMES = ['arten', 'formen', 'verben', 'binde', 'bau', 'sinn'];
const SKILLS = NAMES.map((n) => `${ID}-${n}`);
const JS = ['js/games/gym/d5-wort-daten.js', 'js/games/gym/d5-wort-daten2.js', 'js/games/gym/d5-wort-tasks.js', 'js/games/gym/d5-wort.js'];
const CSS = 'css/gym-d5-wort.css';
const SETTINGS = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS }) } });
  await page.evaluate(() => { if (!LT.areaById('deutsch5')) { const a = Object.assign({}, LT.areaById('mathe5') || LT.areaById('deutsch4'), { id: 'deutsch5', title: 'Deutsch', games: [] }); LT.areas.push(a); } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) for (const f of JS) await page.addScriptTag({ path: path.join(ROOT, f) });
  if (!(await page.$(`link[href="${CSS}"]`))) await page.addStyleTag({ path: path.join(ROOT, CSS) });
  // Stufe festlegen (window.__lv), bei Bedarf eine Aufgabenart (window.__k) und die längste von n Aufgaben (window.__lang)
  await page.evaluate((id) => {
    LT.gym.stations[id].skills.forEach((s) => {
      const g = s.gen;
      const eine = (lv, R, fix) => { for (let i = 0; i < 60; i++) { const t = g(lv, R, fix); if (t && (!window.__k || t.k === window.__k)) return t; } return null; };
      const laenge = (t) => JSON.stringify([t.q, t.satz, t.text, t.options, t.tokens, t.worte, t.slots, t.left, t.bank, t.items]).length;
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
  return { type: t.type, k: t.k, q: t.q, lv: t.lv, a: t.a, koerbe: t.koerbe, worte: (t.worte || []).map((x) => x.v), gaps: t.gaps, bank: t.bank, solution: ty.solution(t), wrong: ty.wrong(t) };
});
const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
const einfach = (t) => /^(choice|d5-wort-wahl)$/.test(t.type);

/** Wörter einzeln in Körbe legen (erst Falschliegendes herausnehmen) */
async function legen(page, given) {
  while (await page.$('.d5-wort-drin')) await page.click('.d5-wort-drin >> nth=0');
  for (const v of Object.keys(given)) {
    await page.click(`.d5-wort-wort[data-w="${q(v)}"]`);
    await page.click(`.d5-wort-korbkopf[data-korb="${q(given[v])}"]`);
  }
}
/** Antwort mit echten Klicks eingeben. */
async function clicks(page, t, given) {
  const done = () => page.click('.gy-wrap [data-act="done"]');
  if (einfach(t)) await page.click(`.gy-opt[data-v="${q(given)}"]`);
  else if (t.type === 'd5-wort-tippen') {
    const on = await page.$$eval('.d5-wort-token', (l) => l.map((n) => [n.dataset.i, n.classList.contains('is-sel')]));
    for (const [i, is] of on) if (is !== given.includes(i)) await page.click(`.d5-wort-token[data-i="${i}"]`);
    await done();
  } else if (t.type === 'd5-wort-koerbe') { await legen(page, given); await done(); }
  else if (t.type === 'd5-wort-teile') { for (let i = 0; i < given.length; i++) await page.click(`.d5-wort-teil[data-slot="${i}"][data-o="${q(given[i])}"]`); await done(); }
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
  } else if (t.type === 'cloze') await page.evaluate((g) => LT.gym.now.widget.auto(g), given); // Bedienung prüft die Suite des Rahmens
  else throw new Error('unbekannter Typ ' + t.type);
}
async function answer(page, t, given) {
  try { await clicks(page, t, given); } catch (e) {
    throw new Error(`Eingabe ${t.type} „${t.q}“ → ${JSON.stringify(given)}: ${String(e.message || e).split('\n')[0]}`);
  }
}
const nextTask = (page) => page.waitForFunction(() => document.querySelector('[data-test="round-end"]') || (LT.gym.now && LT.gym.now.task !== window.__prev && document.querySelector('.gy-wrap')), null, { timeout: 15000 });
const mark = (page) => page.evaluate(() => { window.__prev = LT.gym.now && LT.gym.now.task; });
const feedback = (page) => page.$eval('.gy-fb', (n) => n.textContent);

/** falsch → Erklärung und Tipp → wieder falsch → Lösung mit „Weiter“. Gibt Funde zurück. */
async function wrongTwice(page, t, label) {
  const bad = [];
  await answer(page, t, t.wrong);
  await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
  if (await page.$('.gy-fb.is-tip')) {
    const tip = await feedback(page);
    if (!/^Noch nicht\. .{5,}Tipp: .{8,}/.test(tip)) bad.push(label + ' Tipp: ' + tip);
    await page.waitForTimeout(700);
    const again = einfach(t) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
    await answer(page, t, again === undefined ? t.solution : again);
    await page.waitForSelector('.gy-fb.is-miss, .gy-fb.is-ok');
  }
  if (await page.$('.gy-fb.is-miss')) {
    const fb = await feedback(page);
    if (!/Die Lösung: /.test(fb) || !(await page.$('.gy-wrap [data-act="next"]'))) bad.push(label + ' Lösung: ' + fb);
  }
  return bad;
}

module.exports = (part) => async function d5wort(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Wortarten-Sortierer: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };

  /* ======================= Logik ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation, nur eigene Klassen', !/:hover/.test(css) && !/infinite/.test(css) && !(css.match(/^\.[a-z0-9-]+/gm) || []).some((x) => !/^\.d5-wort-/.test(x)));
    const js = JS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed/.test(js)) bad.push('parseFloat/Math.random/toFixed');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Dialoge, kein Math.random', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = require('../lib/d5-wort-props')(700);
    add(`Eigenschaftsprüfung (${r.count} Aufgaben, ${r.fehler} nachgestellte Fehler): zweite Bestimmung der Wortarten, eigene Deklination, Steigerung, Verbformen, Wortstellung; Erklärungen; Datenregeln`, !r.bad.length && r.count > 28000, r.bad.slice(0, 4).join(' | '));
    const page = await openStation(env);
    const b = await page.evaluate((id) => {
      const lint = LT.gym.lint(id, { n: 40 });
      const game = LT.games[id];
      return { bad: lint.bad.slice(0, 5), count: lint.count, game: game && [game.adaptive, game.rounds, game.noDemo, game.geraeteStimme, game.area, game.parent.levels.length], skills: LT.gym.stations[id].skills.map((s) => s.id) };
    }, ID);
    add('im Browser: LT.gym.lint ohne Funde; angemeldet als adaptives Spiel mit sechs Fertigkeiten', !b.bad.length && b.count > 1500 && JSON.stringify(b.game) === JSON.stringify(['k4', 8, true, true, 'deutsch5', 8]) && JSON.stringify(b.skills) === JSON.stringify(SKILLS), JSON.stringify([b.bad, b.count, b.game, b.skills]));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (part === 'spielen') await guard('Antippen', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-arten', 7, 'satz-V');
    let t = await task(page);
    await page.waitForTimeout(500);
    const vorher = await page.evaluate(() => document.querySelector('.gy-go').disabled);
    // richtiges und falsches Wort: das falsche wird markiert und abgewählt, das richtige bleibt
    await answer(page, t, t.solution.concat(t.wrong));
    await page.waitForSelector('.gy-fb.is-tip');
    const nach = await page.evaluate((w) => ({ bad: [...document.querySelectorAll('.d5-wort-token.is-bad')].map((n) => n.dataset.i), sel: [...document.querySelectorAll('.d5-wort-token.is-sel')].map((n) => n.dataset.i), fb: document.querySelector('.gy-fb').textContent, w }), t.wrong);
    await page.waitForTimeout(700);
    await mark(page);
    await page.click('.gy-wrap [data-act="done"]');
    let ok = true; try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 4000 }); } catch (e) { ok = false; }
    add('Satz antippen: ohne Wahl gesperrt; falsches Wort markiert und erklärt, richtige bleiben gewählt; danach richtig', vorher && JSON.stringify(nach.bad) === JSON.stringify(t.wrong) && JSON.stringify(nach.sel) === JSON.stringify(t.solution) && /ist ein/.test(nach.fb) && ok, JSON.stringify([vorher, nach, t.solution, ok]));

    const bad = [];
    for (const [skill, lv, k] of [['bau', 6, 'baum-falle'], ['bau', 4, 'bausteine-1'], ['sinn', 3, 'wortfeld']]) {
      await play(page, `${ID}-${skill}`, lv, k);
      t = await task(page);
      await page.waitForTimeout(500);
      (await wrongTwice(page, t, k)).forEach((x) => bad.push(x));
      const r = await page.$$eval('.d5-wort-token.is-right', (l) => l.map((n) => n.dataset.i));
      if (JSON.stringify(r) !== JSON.stringify(t.solution)) bad.push(k + ' Lösung nicht markiert ' + r);
    }
    add('Baum, Bausteine, Wortfeld: falsch → Tipp → Lösung mit markierten Wörtern', !bad.length, bad.join(' | '));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Körbe und Teile', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-arten', 1, 'korb-NVA');
    let t = await task(page);
    await page.waitForTimeout(500);
    // das nächste Wort ist schon gewählt: nur Körbe antippen; dann ein Wort herausnehmen und neu legen
    for (const v of t.worte) await page.click(`.d5-wort-korbkopf[data-korb="${t.solution[v]}"]`);
    const voll = await page.evaluate(() => [document.querySelectorAll('.d5-wort-drin').length, document.querySelector('.gy-go').disabled]);
    await page.click('.d5-wort-drin >> nth=0');
    const raus = await page.evaluate(() => [document.querySelectorAll('.d5-wort-drin').length, document.querySelector('.gy-go').disabled, (document.querySelector('.d5-wort-wort.is-cur') || { dataset: {} }).dataset.w]);
    await page.click(`.d5-wort-korbkopf[data-korb="${t.solution[raus[2]]}"]`);
    await mark(page);
    await page.click('.gy-wrap [data-act="done"]');
    let ok = true; try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 4000 }); } catch (e) { ok = false; }
    add('Körbe: ein Tipp je Wort, herausnehmen und neu legen, richtig gelöst', voll[0] === 6 && !voll[1] && raus[0] === 5 && raus[1] && ok, JSON.stringify([voll, raus, ok]));
    await play(page, ID + '-arten', 1, 'korb-NVA');
    t = await task(page);
    await page.waitForTimeout(500);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const rest = await page.$$eval('.d5-wort-drin', (l) => l.length);
    await page.waitForTimeout(700);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-miss');
    const sol = await page.evaluate((a) => [...document.querySelectorAll('.d5-wort-drin.is-right')].every((n) => n.closest('.d5-wort-korb').querySelector('.d5-wort-korbkopf').dataset.korb === a[n.dataset.drin]) && document.querySelectorAll('.d5-wort-drin.is-right').length, t.solution);
    add('Körbe falsch: nur das falsche Wort kommt zurück; danach Lösung in den Körben', rest === 5 && sol === 6, JSON.stringify([rest, sol]));

    await play(page, ID + '-formen', 7, 'bauen-praep');
    t = await task(page);
    await page.waitForTimeout(500);
    await answer(page, t, t.solution);
    let vor = await page.$eval('.d5-wort-vorschau', (n) => n.textContent);
    try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 4000 }); ok = true; } catch (e) { ok = false; }
    add('Formen bauen: die Vorschau zeigt den ganzen Satz, richtig gelöst', ok && vor.includes(t.solution.join(' ')), JSON.stringify([vor, t.solution, ok]));
    await play(page, ID + '-formen', 7, 'bauen-praep');
    t = await task(page);
    await page.waitForTimeout(500);
    const w = await wrongTwice(page, t, 'Teile');
    vor = await page.$eval('.d5-wort-vorschau', (n) => n.textContent);
    add('Formen bauen falsch: Tipp, dann Lösung im Satz', !w.length && vor.includes(t.solution.join(' ')), JSON.stringify([w, vor]));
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
    add('je Fertigkeit eine Runde (Stufen 1 bis 8) richtig gelöst bis zum Ende', !bad.length && ['cloze', 'd5-wort-tippen', 'd5-wort-koerbe', 'd5-wort-teile', 'd5-wort-wahl'].every((x) => types.has(x)), JSON.stringify([bad.slice(0, 4), Array.from(types)]));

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
      $$('.stage button, .stage input, .stage [data-hit]').forEach((n) => { if (R(n).width > 0 && getComputedStyle(n).visibility !== 'hidden') reachable(n, label + ' ' + (n.getAttribute('class') || n.getAttribute('data-hit') || n.tagName)); });
      $$('.gy-opt, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .gy-gap, .gy-cloze, .d5-wort-token, .d5-wort-tokens, .d5-wort-gruppe, .d5-wort-korb, .d5-wort-korbkopf, .d5-wort-drin, .d5-wort-satz, .d5-wort-teil, .d5-wort-stamm, .d5-wort-stammwort').forEach((n) => { chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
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
    await page.evaluate(() => { window.__lv = 0; LT.ui.gateReset(); LT.app.screen = null; LT.test.start('d5-wort'); });
    await page.waitForSelector('.gy-pick');
    await run('Auswahl');
    // je Fertigkeit und Stufe jede Art der Darstellung einmal, dabei unter 25 Aufgaben die mit dem längsten Inhalt; der Fehlerweg je Fertigkeit und Typ
    const done = new Set();
    for (const name of NAMES) {
      for (let lv = 1; lv <= 8; lv++) {
        const arten = await page.evaluate(([id, l]) => { window.__lv = 0; window.__k = null; window.__lang = 0; const s = {}; for (let i = 1; i < 90; i++) { const t = LT.gym.build('d5-wort', id, l, i * 613); if (t) s[t.type + (t.art || '') + t.k.split('-')[0]] = t.k; } return Object.values(s); }, [`${ID}-${name}`, lv]);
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
            if (/koerbe/.test(t.type)) { // alles in einen Korb: der höchste Fall
              await legen(page, Object.fromEntries(t.worte.map((v) => [v, t.koerbe[0]])));
              await run(label + ' voller Korb');
            }
            const key = `${name} ${t.type}`;
            if (done.has(key) && !(lv === 8 && /^d5-wort/.test(t.type))) continue;
            done.add(key);
            await answer(page, t, t.wrong);
            await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
            await fbSeen(label);
            await run(`${label} nach Fehler`);
            if (await page.$('.gy-fb.is-tip')) {
              await page.waitForTimeout(700);
              const again = einfach(t) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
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
    if (env.shots) await page.screenshot({ path: path.join(env.shots, `d5-wort-${vi}.png`) });
    await page.context().close();
  });

  return out;
};
