/* ==========================================================================
   Station „Plus und Minus“ (M5.2): js/games/gym/m5-strich-tasks.js, m5-strich.js, css/gym-m5-strich.css.
   Teile (Jobs der Suite „gym“): logik, spielen, layout0 … layout6.

   - logik: Quelltext (kein :hover, keine endlose Animation), Eigenschaftsprüfung in Node (tests/lib/m5-strich-props.js, auch
     node tests/lint-m5-strich.js) und LT.gym.lint im Browser
   - spielen: durch Antippen: Spaltenrechnen, Sprünge auf der Rechenstrecke, Paare; die übrigen Aufgabentypen; falsch → Tipp → Lösung
   - layout: sieben Größen, alle Fertigkeiten und Stufen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo

   Solange die Station nicht in index.html steht, lädt die Prüfung die Skripte und das CSS selbst in die Seite.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'm5-strich';
const NAMES = ['strecke', 'spalten', 'vorzeichen', 'terme', 'gleichung', 'vorteil', 'ueberschlag', 'fehler'];
const SKILLS = NAMES.map((n) => `${ID}-${n}`);
const JS = ['js/games/gym/m5-strich-tasks.js', 'js/games/gym/m5-strich.js'];
const CSS = 'css/gym-m5-strich.css';
const SETTINGS = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS }) } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) for (const f of JS) await page.addScriptTag({ path: path.join(ROOT, f) });
  if (!(await page.$(`link[href="${CSS}"]`))) await page.addStyleTag({ path: path.join(ROOT, CSS) });
  // Stufe festlegen (window.__lv) und bei Bedarf eine bestimmte Aufgabenart (window.__k): sonst zählt der gespeicherte Stand
  await page.evaluate((id) => {
    LT.gym.stations[id].skills.forEach((s) => {
      const g = s.gen;
      s.gen = (lv, R, fix) => {
        const t = g(window.__lv || lv, R, fix);
        return window.__k && t && t.k !== window.__k ? null : t;
      };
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
  return { type: t.type, k: t.k, q: t.q, lv: t.lv, a: t.a, steps: t.steps, start: t.start, terms: t.terms, op: t.op, solution: ty.solution(t), wrong: ty.wrong(t) };
});
const q = (s) => String(s).replace(/(["\\])/g, '\\$1');

/** Antwort mit echten Klicks eingeben. */
async function clicks(page, t, given) {
  const done = () => page.click('.gy-wrap [data-act="done"]');
  if (t.type === 'strich-spalten') {
    const s = String(given);
    const n = await page.$$eval('.gs-c.is-ans', (l) => l.length);
    for (let c = 0; c < n; c++) {
      const ch = s[s.length - 1 - c] || ' ';
      const cell = `.gs-c.is-ans[data-col="${c}"]`;
      const filled = await page.$eval(cell, (x) => !!x.textContent);
      if (ch === ' ' && !filled) continue;
      await page.click(cell);
      await page.click(`.gs-pad [data-key="${ch === ' ' ? 'back' : ch}"]`);
    }
    await page.click('.gs-pad [data-key="ok"]');
  } else if (t.type === 'strich-sprung') {
    while (await page.$('[data-act="back"]:not([disabled])')) await page.click('[data-act="back"]');
    for (const j of given) await page.click(`[data-jump="${j}"]`);
    await done();
  } else if (t.type === 'strich-paare') {
    while (await page.$('.gs-pair')) await page.click('.gs-pair >> nth=0');
    for (const p of given.pairs) for (const i of p) await page.click(`.gs-chips [data-i="${i}"]`);
    await typeNumber(page, 0, given.sum);
    await page.click('.gy-key[data-key="ok"]');
  } else if (t.type === 'input') {
    const list = [].concat(given);
    for (let i = 0; i < list.length; i++) {
      if (list.length > 1) await page.click(`.gy-field[data-field="${i}"]`);
      await typeNumber(page, i, list[i]);
    }
    await page.click('.gy-key[data-key="ok"]');
  } else if (t.type === 'choice') {
    if (Array.isArray(given)) {
      const on = await page.$$eval('.gy-wrap .gy-opt', (l) => l.map((n) => [n.dataset.v, n.classList.contains('is-sel')]));
      for (const [v, is] of on) if (is !== given.map(String).includes(v)) await page.click(`.gy-opt[data-v="${q(v)}"]`);
      await done();
    } else await page.click(`.gy-opt[data-v="${q(given)}"]`);
  } else if (t.type === 'match') {
    for (const k of Object.keys(given)) {
      const row = `.gy-row[data-left="${q(k)}"]`;
      if (await page.$(`${row} .gy-mslot.is-filled`)) await page.click(row);
      await page.click(row);
      await page.click(`.gy-chipbtn[data-v="${q(given[k])}"]`);
    }
    await done();
  } else if (t.type === 'tap') {
    await page.click(`.gy-tap [data-hit="${q(given)}"]`);
    await done();
  } else throw new Error('unbekannter Typ ' + t.type);
}
async function typeNumber(page, i, value) {
  const filled = () => page.evaluate((j) => document.querySelectorAll('.gy-field')[j].classList.contains('filled'), i);
  while (await filled()) await page.click('.gy-key[data-key="back"]');
  const s = String(value);
  for (const c of s.replace(/^-/, '')) await page.click(`.gy-key[data-key="${c}"]`);
  if (s[0] === '-') await page.click('.gy-key[data-key="sign"]');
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
    const again = t.type === 'choice' && !Array.isArray(t.solution) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
    await answer(page, t, again === undefined ? t.solution : again);
    await page.waitForSelector('.gy-fb.is-miss, .gy-fb.is-ok');
  }
  if (await page.$('.gy-fb.is-miss')) {
    const fb = await feedback(page);
    if (!/Die Lösung: /.test(fb) || !(await page.$('.gy-wrap [data-act="next"]'))) bad.push(label + ' Lösung: ' + fb);
  }
  return bad;
}

module.exports = (part) => async function m5strich(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Plus und Minus: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };

  /* ======================= Logik ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation', !/:hover/.test(css) && !/infinite/.test(css));
    const js = JS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed/.test(js)) bad.push('parseFloat/Math.random/toFixed');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Dialoge, kein Math.random', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = require('../lib/m5-strich-props')(600);
    add(`Eigenschaftsprüfung (${r.count} Aufgaben): unabhängig nachgerechnet, Erklärungen je Fehlerart, Stufenregeln, Vielfalt`, !r.bad.length && r.count > 30000, r.bad.slice(0, 4).join(' | '));
    const page = await openStation(env);
    const b = await page.evaluate((id) => {
      const lint = LT.gym.lint(id, { n: 40 });
      const game = LT.games[id];
      return { bad: lint.bad.slice(0, 5), count: lint.count, game: game && [game.adaptive, game.rounds, game.noDemo, game.geraeteStimme, game.parent.levels.length], skills: LT.gym.stations[id].skills.map((s) => s.id) };
    }, ID);
    add('im Browser: LT.gym.lint ohne Funde; angemeldet als adaptives Spiel mit acht Fertigkeiten', !b.bad.length && b.count > 2000 && JSON.stringify(b.game) === JSON.stringify(['k4', 8, true, true, 8]) && JSON.stringify(b.skills) === JSON.stringify(SKILLS), JSON.stringify([b.bad, b.count, b.game, b.skills]));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (part === 'spielen') await guard('Spalten', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    // jede Stufe einmal richtig
    const bad = [];
    for (let lv = 1; lv <= 8; lv++) {
      await play(page, ID + '-spalten', lv);
      const t = await task(page);
      await answer(page, t, t.solution);
      try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 4000 }); } catch (e) { bad.push(`Stufe ${lv} „${t.q}“ → ${t.solution}: ${await feedback(page)}`); }
    }
    add('Spalten: Stufen 1 bis 8 durch Antippen richtig gelöst', !bad.length, bad.join(' | '));

    await play(page, ID + '-spalten', 4);
    const t = await task(page);
    await page.waitForTimeout(500);
    const s = String(t.a);
    // von rechts mit der Tastatur; eine Lücke ist nur ein Hinweis, kein Fehler
    await page.keyboard.press(s[s.length - 1]);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press(s[s.length - 3]);
    await page.keyboard.press('Enter');
    const gap = await page.evaluate(() => [document.querySelector('.gy-fb').textContent, LT.gym.now.task.tries, !!document.querySelector('.gy-wrap.is-miss, .gy-wrap.is-hint')]);
    await page.click('.gs-pad [data-key="note"]');
    const note = await page.$$eval('.gs-c.is-note', (l) => l.map((n) => n.textContent).join(''));
    add('Spalten: Tastatur füllt von rechts; Lücke gibt nur einen Hinweis; Merkzahl als Notiz', gap[0].length > 5 && !gap[2] && note === '1', JSON.stringify([gap, note]));
    await page.click('.gs-pad [data-key="note"]');
    await mark(page);
    const w = await wrongTwice(page, t, 'Spalten');
    const shown = await page.evaluate(() => [...document.querySelectorAll('.gs-c.is-ans')].map((n) => n.textContent).join(''));
    const off = await page.$$eval('.gs-pad', (l) => l.every((n) => getComputedStyle(n).display === 'none'));
    add('Spalten falsch: Tipp, dann Lösung in den Kästchen, Tasten weg, „Weiter“', !w.length && shown === s && off, JSON.stringify([w, shown, s, off]));
    await page.waitForTimeout(150);
    await page.click('.gy-wrap [data-act="next"]');
    await nextTask(page);
    await page.context().close();
  });

  if (part === 'spielen') await guard('Rechenstrecke', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    const bad = [];
    for (const lv of [2, 5]) {
      await play(page, ID + '-strecke', lv);
      const t = await task(page);
      await page.waitForTimeout(500);
      if (!(await page.$('[data-act="done"][disabled]'))) bad.push('„Fertig“ ohne Sprung nicht gesperrt');
      // falscher Sprung, zurück, dann der Weg in umgekehrter Reihenfolge (jeder richtige Weg gilt)
      await page.click(`[data-jump="${t.wrong[0]}"]`);
      await page.click('[data-act="back"]');
      const way = t.solution.slice().reverse();
      for (const j of way) await page.click(`[data-jump="${j}"]`);
      const line = await page.evaluate(() => ({ hops: document.querySelectorAll('.gs-hop').length, back: document.querySelector('.gs-line').classList.contains('is-back'), last: [...document.querySelectorAll('.gs-stop')].pop().textContent }));
      const want = await page.evaluate((a) => LT.gym.zahl.fmt(a), t.a);
      if (line.hops !== way.length + 1 || line.back !== way[0] < 0 || line.last !== want) bad.push('Strecke: ' + JSON.stringify([line, way, want]));
      await page.click('[data-act="done"]');
      try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 4000 }); } catch (e) { bad.push(`„${t.q}“: ${await feedback(page)}`); }
    }
    add('Rechenstrecke: Sprünge antippen, „Zurück“, anderer Weg gilt, Halte werden angezeigt', !bad.length, bad.join(' | '));
    await play(page, ID + '-strecke', 2);
    const t = await task(page);
    await page.waitForTimeout(500);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const fb = await feedback(page);
    const empty = await page.$$eval('.gs-hop', (l) => l.length);
    await page.waitForTimeout(700);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-miss');
    const sol = await page.evaluate(() => ({ last: [...document.querySelectorAll('.gs-stop')].pop().textContent, a: LT.gym.zahl.fmt(LT.gym.now.task.a), shown: !!document.querySelector('.gs-line.is-solution') }));
    add('Rechenstrecke falsche Richtung: eigene Erklärung, Sprünge geleert; danach Lösung auf der Strecke', /Falsche Richtung/.test(fb) && empty === 1 && sol.shown && sol.last === sol.a, JSON.stringify([fb, empty, sol]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Paare', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    const bad = [];
    for (const lv of [2, 4, 6, 8]) {
      await play(page, ID + '-vorteil', lv);
      const t = await task(page);
      await page.waitForTimeout(500);
      // Paare in anderer Reihenfolge antippen, eins wieder auflösen
      const pairs = t.solution.pairs.slice().reverse().map((p) => p.slice().reverse());
      for (const i of pairs[0]) await page.click(`.gs-chips [data-i="${i}"]`);
      await page.click('.gs-pair >> nth=0');
      await typeNumber(page, 0, t.solution.sum);
      await page.click('.gy-key[data-key="ok"]');
      if (!/Paare/.test(await feedback(page)) || (await page.$('.gy-wrap.is-hint'))) bad.push(`Stufe ${lv}: ohne Paare kein bloßer Hinweis`);
      await answer(page, t, { pairs, sum: t.solution.sum });
      try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 4000 }); } catch (e) { bad.push(`„${t.q}“: ${await feedback(page)}`); }
    }
    add('Paare: antippen, auflösen, ohne alle Paare nur Hinweis, richtige Antwort in beliebiger Reihenfolge', !bad.length, bad.join(' | '));
    await play(page, ID + '-vorteil', 6);
    const t = await task(page);
    await page.waitForTimeout(500);
    const w = await wrongTwice(page, t, 'Paare');
    const sol = await page.evaluate(() => [document.querySelectorAll('.gs-pair').length, !!document.querySelector('.gs-pairs.is-solution')]);
    add('Paare falsch: Tipp, dann Lösung mit Paaren', !w.length && sol[0] === t.terms.length / 2 && sol[1], JSON.stringify([w, sol]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Runden', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    const types = new Set(), bad = [];
    for (const name of NAMES) {
      await play(page, `${ID}-${name}`, 3);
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
    add('je Fertigkeit eine Runde (Stufen 2 bis 8) durch Antippen richtig: alle Aufgabentypen', !bad.length && ['choice', 'input', 'match', 'tap', 'strich-spalten', 'strich-sprung', 'strich-paare'].every((x) => types.has(x)), JSON.stringify([bad.slice(0, 4), Array.from(types)]));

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
      // Kästchen der Spaltenrechnung sind schmaler als 44 px (bis zu zehn Spalten); dafür gibt es die Pfeiltasten ← →
      $$('.stage button, .stage input, .stage [data-hit]').forEach((n) => { if (R(n).width > 0 && getComputedStyle(n).visibility !== 'hidden') reachable(n, label + ' ' + (n.getAttribute('class') || n.getAttribute('data-hit') || n.tagName)); });
      $$('.gy-opt, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .gs-calc, .gs-line, .gs-pair, .gs-pairs, .gs-c, .gs-stop').forEach((n) => { chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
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
    await page.evaluate(() => { window.__lv = 0; LT.ui.gateReset(); LT.app.screen = null; LT.test.start('m5-strich'); });
    await page.waitForSelector('.gy-pick');
    await run('Auswahl');
    const done = new Set();
    for (const name of NAMES) {
      for (let lv = 1; lv <= 8; lv++) {
        const label = name + lv;
        try {
          await start(page, `${ID}-${name}`, lv);
          await page.waitForSelector('.gy-card');
          if (lv === 1) await run(label + ' Karte');
          await page.click('.gy-card [data-act="start"]');
          await page.waitForSelector('.gy-wrap');
          await page.waitForTimeout(80);
          const t = await task(page);
          await run(`${label} ${t.type}`);
          // falsch bis zur Lösung: je Fertigkeit und Typ einmal, eigene Typen auch auf der höchsten Stufe
          const key = `${name} ${t.type}`;
          if (done.has(key) && !(lv === 8 && /^strich/.test(t.type))) continue;
          done.add(key);
          await answer(page, t, t.wrong);
          await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
          await fbSeen(label);
          await run(`${label} ${t.type} nach Fehler`);
          if (await page.$('.gy-fb.is-tip')) {
            await page.waitForTimeout(700);
            const again = t.type === 'choice' && !Array.isArray(t.solution) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
            await answer(page, t, again);
            await page.waitForSelector('.gy-fb.is-miss');
            await fbSeen(label + ' Lösung');
            await run(`${label} ${t.type} Lösung`);
          }
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n').slice(0, 3).join(' ')); }
      }
    }
    // längste Kette auf der Rechenstrecke: 30 Sprünge
    await play(page, ID + '-strecke', 5);
    await page.waitForTimeout(500);
    for (let i = 0; i < 30; i++) await page.click('.gs-jump.is-right >> nth=0');
    await run('30 Sprünge');
    add(`Layout ${vname}: Auswahl, Karte, alle Fertigkeiten und Stufen (vor und nach dem Fehler, mit Lösung): alles erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo`,
      !bad.length, bad.length + ' Funde: ' + Array.from(new Set(bad)).slice(0, 8).join(' | '));
    if (bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(bad)).join('\n'));
    if (env.shots) await page.screenshot({ path: path.join(env.shots, `m5-strich-${vi}.png`) });
    await page.context().close();
  });

  return out;
};
