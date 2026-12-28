/* ==========================================================================
   Station M5.1 „Zahlen und Zahlenstrahl“ (js/games/gym/zahlen*.js, css/gym-zahlen.css). Gehört zur Suite „gym“:
   node tests/smoke.js --suite=gym --job=gym-zahlen-logik,gym-zahlen-spielen,gym-zahlen-layout0 …
   - logik: Quelltext, Eigenschaftstests mit unabhängigem Löser (tests/lib/gym-zahlen-props.js) und Prüfung des Rahmens
   - spielen (390×844): jede Aufgabenart durch echtes Antippen richtig; Strahl, Lupe, Ziehen, Tasten, Tafel und Einteilung mit Fehlern
   - layout: sieben Größen, jede Aufgabenart vor und nach dem Fehler
   Ist die Station noch nicht in index.html eingebunden, lädt die Prüfung sie selbst in die Testseite. Gespielt wird mit einem
   Klasse-4-Kind (Insel und Lernstufe der Station werden dafür in der Testseite umgesetzt).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const groessen = require('../lib/groessen');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const FILES = ['js/games/gym/zahlen-strahl.js', 'js/games/gym/zahlen.js'];
const CSS = 'css/gym-zahlen.css';
const ID = 'm5-zahlen';

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS_K4 }) } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) {
    await page.addStyleTag({ path: path.join(ROOT, CSS) });
    for (const f of FILES) await page.addScriptTag({ path: path.join(ROOT, f) });
  }
  await page.addScriptTag({ path: path.join(ROOT, 'tests/lib/gym-zahlen-props.js') });
  await page.evaluate((id) => {
    Object.assign(LT.games[id], { area: 'mathe4', stages: ['klasse4'] });
    // window.__f = { lv, seed } legt die nächste Aufgabe fest
    LT.gym.stations[id].skills.forEach((s) => { const g = s.gen; s.gen = (lv, R, fix) => (window.__f ? g(window.__f.lv, LT.gym.rng(window.__f.seed), fix) : g(lv, R, fix)); });
  }, ID);
  return page;
}
/** Je (Fertigkeit, Stufe, Art) die Aufgabe mit dem längsten Inhalt aus den ersten n Startwerten */
const kinds = (page, n) => page.evaluate(([id, count]) => {
  const def = LT.gym.stations[id], out = [];
  window.__f = null;
  def.skills.forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      const best = {};
      for (let seed = 1; seed <= count; seed++) {
        const t = LT.gym.build(def, s.id, lv, seed);
        if (!t) continue;
        const size = JSON.stringify(t).length + t.q.length * 3;
        if (!best[t.k] || size > best[t.k].size) best[t.k] = { skill: s.id, lv, seed, k: t.k, type: t.type, size };
      }
      out.push(...Object.values(best));
    }
  });
  return out;
}, [ID, n]);
const force = (page, e) => page.evaluate((x) => { window.__f = x && { lv: x.lv, seed: x.seed }; }, e);
async function start(page, skill) {
  await page.evaluate((id) => { LT.gym.now = null; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id); }, ID);
  await page.waitForSelector('.gy-pick');
  if (skill) await page.click(`.k4-skill[data-skill="${skill}"]`); else await page.click('.k4-mix');
}
async function toTask(page) {
  await page.waitForSelector('.gy-wrap, .gy-card');
  if (await page.$('.gy-card')) { await page.waitForTimeout(420); await page.click('.gy-card [data-act="start"]'); }
  await page.waitForSelector('.gy-wrap');
}
const task = (page) => page.evaluate(() => {
  const t = LT.gym.now.task, ty = LT.gym.types[t.type];
  return { type: t.type, q: t.q, k: t.k, a: t.a, zoom: t.zoom || 0, solution: ty.solution(t), wrong: ty.wrong(t) };
});

/* ---------------- Antworten durch Antippen ---------------- */
/** Lage der Zahl v auf dem gezeichneten Strahl (aus den Beschriftungen), relativ zum Innenrand der Antippfläche */
const spot = (page, v) => page.evaluate((value) => {
  const box = document.querySelector('.gy-wrap .m5z-line'), svg = box.querySelector('svg');
  const labs = [...svg.querySelectorAll('.m5z-lab')].map((e) => [Number(e.getAttribute('data-x')), Number(e.textContent.replace(/\./g, '').replace('−', '-'))]);
  const a = labs[0], b = labs[labs.length - 1];
  const p = svg.createSVGPoint();
  p.x = a[0] + ((value - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
  p.y = 52;
  const c = p.matrixTransform(svg.getScreenCTM()), r = box.getBoundingClientRect();
  return { x: c.x - r.left - box.clientLeft, y: c.y - r.top - box.clientTop };
}, v);
/** Linker Rand und Abstand des gerade gezeigten Ausschnitts */
const shown = (page) => page.evaluate(() => {
  const svg = document.querySelector('.gy-wrap .m5z-line svg');
  const labs = [...svg.querySelectorAll('.m5z-lab')].map((e) => [Number(e.getAttribute('data-x')), Number(e.textContent.replace(/\./g, '').replace('−', '-'))]);
  const ticks = [...svg.querySelectorAll('.m5z-tick')].map((e) => Number(e.getAttribute('x1'))).sort((x, y) => x - y);
  const a = labs[0], b = labs[labs.length - 1], val = (x) => a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
  return { lo: Math.round(val(ticks[0])), step: Math.round(val(ticks[1]) - val(ticks[0])) };
});
const tapLine = async (page, v) => page.click('.gy-wrap .m5z-line', { position: await spot(page, v) });
async function setOnLine(page, t, value) {
  const v = Number(value);
  while (await page.$('.gy-wrap [data-act="zoom-out"]:not([disabled])')) await page.click('.gy-wrap [data-act="zoom-out"]');
  for (let z = 0; z < t.zoom; z++) {
    const s = await shown(page);
    if ((v - s.lo) % s.step === 0) break;
    await tapLine(page, s.lo + Math.floor((v - s.lo) / s.step) * s.step);
    await page.click('.gy-wrap [data-act="zoom-in"]');
  }
  await tapLine(page, v);
}
async function typeNumber(page, text) {
  while (await page.evaluate(() => document.querySelector('.gy-field').classList.contains('filled'))) await page.click('.gy-key[data-key="back"]');
  for (const c of String(text).replace(/^-/, '')) await page.click(`.gy-key[data-key="${c}"]`);
  if (String(text)[0] === '-') await page.click('.gy-key[data-key="sign"]');
}
async function clicks(page, t, given) {
  const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
  const done = () => page.click('.gy-wrap [data-act="done"]');
  const toggle = async (sel, attr) => {
    const on = await page.$$eval(sel, (list, a) => list.map((n) => [n.getAttribute(a), n.classList.contains('is-sel')]), attr);
    const want = [].concat(given).map(String);
    for (const [v, is] of on) if (is !== want.includes(v)) await page.click(`${sel}[${attr}="${q(v)}"]`);
  };
  if (t.type === 'choice') {
    if (Array.isArray(given)) { await toggle('.gy-wrap .gy-opt', 'data-v'); await done(); } else await page.click(`.gy-opt[data-v="${q(given)}"]`);
  } else if (t.type === 'order') {
    while (await page.$('.gy-slot.is-filled')) await page.click('.gy-slot.is-filled >> nth=0');
    for (const v of given) await page.click(`.gy-tile[data-v="${q(v)}"]`);
    await done();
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
  } else if (t.type === 'input') {
    const list = [].concat(given);
    for (let i = 0; i < list.length; i++) {
      if (list.length > 1) await page.click(`.gy-field[data-field="${i}"]`);
      while (await page.evaluate((j) => document.querySelectorAll('.gy-field')[j].classList.contains('filled'), i)) await page.click('.gy-key[data-key="back"]');
      for (const c of String(list[i]).replace(/^-/, '')) await page.click(`.gy-key[data-key="${c}"]`);
      if (String(list[i])[0] === '-') await page.click('.gy-key[data-key="sign"]');
    }
    await page.click('.gy-key[data-key="ok"]');
  } else if (t.type === 'm5z-strahl') {
    await setOnLine(page, t, given);
    await done();
  } else if (t.type === 'm5z-ablesen') {
    for (let z = 0; z < t.zoom; z++) if (await page.$('.gy-wrap [data-act="zoom-in"]:not([disabled])')) await page.click('.gy-wrap [data-act="zoom-in"]');
    await typeNumber(page, given);
    await page.click('.gy-key[data-key="ok"]');
  } else if (t.type === 'm5z-tafel') {
    const cells = String(given).split('');
    for (let i = 0; i < cells.length; i++) {
      const have = await page.$eval(`.m5z-cell[data-cell="${i}"] .m5z-d`, (n) => n.textContent);
      if (cells[i] === ' ') {
        if (have) { await page.click(`.m5z-cell[data-cell="${i}"]`); await page.click('.m5z-digits [data-act="back"]'); }
      } else if (have !== cells[i]) { await page.click(`.m5z-cell[data-cell="${i}"]`); await page.click(`.m5z-digits [data-digit="${cells[i]}"]`); }
    }
    await done();
  } else if (t.type === 'm5z-teilung') {
    await page.click(`.m5z-step[data-step="${given.step}"]`);
    await tapLine(page, Number(given.at));
    await done();
  } else throw new Error('unbekannter Typ ' + t.type);
}
async function answer(page, t, given) {
  try { await clicks(page, t, given); } catch (e) { throw new Error(`${t.k} ${t.type} „${t.q}“ → ${JSON.stringify(given)}: ${String(e.message || e).split('\n')[0]}`); }
}
const nextTask = (page) => page.waitForFunction(() => document.querySelector('[data-test="round-end"]') || (LT.gym.now && LT.gym.now.task !== window.__prev && document.querySelector('.gy-wrap')), null, { timeout: 15000 });
const mark = (page) => page.evaluate(() => { window.__prev = LT.gym.now && LT.gym.now.task; });

/* ---------------- Prüfungen im Browser für das Layout ---------------- */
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
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    stage().scrollTop = 0; await wait(40);
    const sb = R(stage());
    const top = $('.gy-q') || $('.gy-card-title') || $('.k4-pick-title');
    chk(top && R(top).left >= -1 && R(top).right <= W + 1 && R(top).top >= sb.top - 1, label + ': Überschrift/Frage abgeschnitten ' + (top && box(top)));
    if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
    chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1 && stage().scrollWidth <= stage().clientWidth + 1, label + ' scrollt seitlich');
    $$('.stage button, .stage input, .stage [data-hit], .stage .m5z-line').forEach((n) => { if (R(n).width > 0 && getComputedStyle(n).visibility !== 'hidden') reachable(n, label + ' ' + (n.getAttribute('class') || n.getAttribute('data-hit') || n.tagName)); });
    $$('.gy-opt, .gy-tile, .gy-slot, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .m5z-btn, .m5z-step, .m5z-cell, .m5z-group').forEach((n) => chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth));
    /* Schrift in den Zeichnungen: mindestens 10 px auf dem Schirm, nichts überdeckt sich, nichts ragt aus der Zeichnung */
    $$('.stage svg').filter((s) => R(s).width > 0 && s.querySelector('text')).forEach((s) => {
      const texts = [...s.querySelectorAll('text')], sr = R(s);
      texts.forEach((t) => { const px = Number(t.getAttribute('font-size') || 16) * t.getScreenCTM().a; chk(px >= 9.9, label + ' Schrift in Zeichnung zu klein ' + px.toFixed(1) + ' ' + t.textContent); const r = R(t); chk(r.left >= sr.left - 1 && r.right <= sr.right + 1, label + ' Schrift ragt aus der Zeichnung ' + t.textContent); });
      texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => { const x = R(a), y = R(b); chk(!(Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3), label + ' Beschriftungen überdecken sich ' + a.textContent + ' / ' + b.textContent); }));
    });
    $$('.stage *').forEach((e) => { const c = getComputedStyle(e); if (c.animationName !== 'none' && c.animationIterationCount.split(',').includes('infinite')) bad.push(label + ' endlose Animation ' + e.getAttribute('class')); });
    stage().scrollTop = 0;
  };
`;

module.exports = (part) => async function gymZahlen(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Zahlen und Zahlenstrahl: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };

  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const js = FILES.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed|Date\.|new Date/.test(js)) bad.push('parseFloat/Math.random/toFixed/Date');
    if (/speech\.|\.sayEn|LT\.voice/.test(js)) bad.push('eigene Sprachausgabe');
    const css = read(CSS);
    if (/:hover|infinite|:has\(/.test(css)) bad.push('CSS: :hover, :has oder endlose Animation');
    add('Quelltext: kein Zufall außer R, keine Uhr, keine Gleitkomma-Umwandlung, kein Vorlesen von selbst; CSS ohne :hover', !bad.length, bad.join(', '));
    const html = read('index.html');
    if (html.includes(FILES[1])) {
      const at = ['js/games/gym/_rahmen.js'].concat(FILES).map((f) => html.indexOf(`<script charset="utf-8" src="${f}"></script>`));
      const c = html.indexOf(`href="${CSS}"`);
      add('Einbindung: beide Skripte nach _rahmen.js, CSS nach css/gym.css', at.every((x, i) => x > 0 && (!i || x > at[i - 1])) && c > html.indexOf('href="css/gym.css"'), at.join() + ' ' + c);
    }
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const page = await openStation(env);
    const r = await page.evaluate((id) => {
      window.__f = null;
      const p = window.GymZahlenProps.run(800, 1), q = window.GymZahlenProps.run(200, 900001);
      const lint = LT.gym.lint(id, { n: 100 });
      const def = LT.gym.stations[id];
      // Gegenprobe: eine absichtlich falsche Lösung in den Daten muss auffallen
      const g = def.skills[2].gen;
      def.skills[2].gen = (lv, R, fix) => { const t = g(lv, R, fix); if (lv === 3) t.a += 1000000; return t; };
      const broken = window.GymZahlenProps.run(3, 1).bad.length;
      def.skills[2].gen = g;
      return { count: p.count + q.count, wrong: p.checkedWrong + q.checkedWrong, bad: p.bad.concat(q.bad).slice(0, 4), kinds: Object.keys(p.kinds).length, lint: lint.bad.slice(0, 4), lintCount: lint.count, broken,
        meta: [def.skills.map((s) => s.id), def.grade, LT.games[id].rounds, LT.games[id].geraeteStimme] };
    }, ID);
    add(`unabhängiger Löser stimmt bei ${r.count} Aufgaben zu; ${r.wrong} falsche Antworten werden abgelehnt und erklärt, ohne die Lösung zu verraten`, r.count >= 40000 && r.wrong > 100000 && !r.bad.length, JSON.stringify(r.bad));
    add('Gegenprobe: eine falsche Lösung wird vom Löser gemeldet', r.broken >= 3, String(r.broken));
    add('Prüfung des Rahmens (Form, gleicher Startwert = gleiche Aufgabe, Vielfalt je Stufe)', !r.lint.length && r.lintCount >= 3900, JSON.stringify([r.lintCount, r.lint]));
    add('fünf Fertigkeiten mit Präfix m5-zahlen, Klasse 5, mindestens 60 Aufgabenarten', r.meta[0].length === 5 && r.meta[0].every((x) => x.startsWith('m5-zahlen-')) && r.meta[1] === 5 && r.kinds >= 60, JSON.stringify([r.meta, r.kinds]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Jede Art', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    const list = await kinds(page, 60);
    const bad = [];
    let played = 0, skill = null, inRound = 0;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      try {
        if (e.skill !== skill || inRound === 8) { skill = e.skill; inRound = 0; await force(page, e); await start(page, skill); await toTask(page); }
        const t = await task(page);
        if (t.k !== e.k) { bad.push(`erwartet ${e.k}, gezeigt ${t.k}`); skill = null; continue; }
        await mark(page);
        if (list[i + 1]) await force(page, list[i + 1]);
        await page.waitForTimeout(380);
        await answer(page, t, t.solution);
        await page.waitForSelector('.gy-fb.is-ok', { timeout: 4000 });
        played++; inRound++;
        if (list[i + 1] && list[i + 1].skill === skill) await nextTask(page);
      } catch (err) { bad.push(`${e.skill}/${e.lv}/${e.k}: ${String(err.message || err).split('\n')[0]}`); skill = null; }
    }
    add(`jede der ${list.length} Aufgabenarten durch Antippen (auch Strahl, Lupe, Tafel, Einteilung) richtig gelöst`, !bad.length && played === list.length, bad.slice(0, 4).join(' | '));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Bedienung', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    const list = await kinds(page, 60);
    const open1 = async (k, lv) => {
      const e = list.find((x) => x.k === k && (!lv || x.lv === lv));
      await force(page, e); await start(page, e.skill); await toTask(page); await page.waitForTimeout(400);
      return task(page);
    };
    const fbText = () => page.$eval('.gy-fb', (n) => n.textContent);

    // ---- Punkt setzen: ohne Marke kein „Fertig“, Antippen rastet ein, Pfeiltasten, Ziehen, Fehler mit Erklärung
    let t = await open1('setzen', 4);
    const disabled = await page.$eval('.gy-wrap [data-act="done"]', (n) => n.disabled);
    const pinAt = () => page.evaluate(() => { const p = document.querySelector('.m5z-line .m5z-pin'); return p ? Number(p.getAttribute('data-pin')) : null; });
    const sp = await shown(page);
    const near = await spot(page, sp.lo + 3 * sp.step);
    await page.click('.m5z-line', { position: { x: near.x + 9, y: near.y } }); // knapp daneben getippt: rastet auf den Teilstrich
    const snapped = await pinAt();
    await page.click('[data-act="right"]');
    const right1 = await pinAt();
    await page.focus('.m5z-line');
    await page.keyboard.press('ArrowLeft');
    const left1 = await pinAt();
    const b = await page.$eval('.m5z-line', (n) => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top }; });
    const from = await spot(page, sp.lo + sp.step), to = await spot(page, sp.lo + 8 * sp.step);
    await page.mouse.move(b.x + from.x, b.y + from.y); await page.mouse.down(); await page.mouse.move(b.x + to.x, b.y + to.y, { steps: 6 }); await page.mouse.up();
    const dragged = await pinAt();
    add('Zahlenstrahl: „Fertig“ erst mit Marke; Antippen rastet auf den Teilstrich ein; ▶, Pfeiltaste und Ziehen verschieben sie', disabled && snapped !== null && right1 > snapped && left1 === snapped && dragged > snapped, JSON.stringify([disabled, snapped, right1, left1, dragged]));
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const tip = await fbText();
    const redPin = await page.$('.m5z-pin.is-bad');
    add('falsche Marke: rot markiert, Erklärung nennt den Wert eines Abstands', !!redPin && /Abstand/.test(tip) && /Tipp: /.test(tip), tip);
    await page.waitForTimeout(800);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-miss');
    const rev = await page.evaluate(() => { const g = document.querySelector('.m5z-pin.is-right'), s = document.querySelector('.m5z-sol'); return [!!g, s && s.textContent]; });
    const want = await page.evaluate((v) => LT.gym.zahl.fmt(Number(v)), t.a);
    add('zweiter Fehler: die richtige Stelle erscheint grün mit Zahl', rev[0] && rev[1] === want, JSON.stringify([rev, want]));
    await mark(page);
    await page.waitForTimeout(150);
    await page.click('.gy-wrap [data-act="next"]'); // erst damit ist die Aufgabe gewertet und für morgen gemerkt
    await nextTask(page);

    // ---- Lupe: erst mit Marke, vergrößert den Abschnitt rechts der Marke, „Zurück“, Lösung nur mit Lupe erreichbar
    t = await open1('lupe-setzen', 7);
    const z0 = await page.$eval('[data-act="zoom-in"]', (n) => n.disabled);
    const s0 = await shown(page);
    await tapLine(page, s0.lo + 4 * s0.step);
    await page.click('[data-act="zoom-in"]');
    const s1 = await shown(page);
    await page.click('[data-act="zoom-out"]');
    const s2 = await shown(page);
    add('Lupe: erst mit Marke, zeigt den Abschnitt rechts davon in zehn Teilen, „Zurück“ zeigt wieder den ganzen Strahl', z0 && s1.lo === s0.lo + 4 * s0.step && s1.step === s0.step / 10 && s2.lo === s0.lo && s2.step === s0.step, JSON.stringify([z0, s0, s1, s2]));

    // ---- Ablesen mit Lupe: der gezeichnete Pfeil steht in jeder Vergrößerung auf der gesuchten Zahl
    const reads = [];
    for (const e of list.filter((x) => x.type === 'm5z-ablesen')) {
      t = await open1(e.k, e.lv);
      for (let z = 0; z <= t.zoom; z++) {
        const v = await page.evaluate((a) => {
          const svg = document.querySelector('.m5z-line svg'), arrow = svg.querySelector('.m5z-arrow');
          const labs = [...svg.querySelectorAll('.m5z-lab')].map((n) => [Number(n.getAttribute('data-x')), Number(n.textContent.replace(/\./g, '').replace('−', '-'))]);
          const p = labs[0], q = labs[labs.length - 1];
          return arrow ? Math.abs(p[1] + ((Number(arrow.getAttribute('data-arrow')) - p[0]) * (q[1] - p[1])) / (q[0] - p[0]) - a) : 1e99;
        }, Number(t.a));
        const s = await shown(page);
        reads.push(v <= s.step * 0.02 ? '' : `${e.k} Lupe ${z}: ${v}`);
        if (z < t.zoom && (await page.$('[data-act="zoom-in"]:not([disabled])'))) await page.click('[data-act="zoom-in"]');
      }
    }
    add('Ablesen: der Pfeil steht vor und nach der Lupe an der Stelle der gesuchten Zahl', reads.length >= 4 && !reads.filter(Boolean).length, reads.filter(Boolean).join(' | ') || String(reads.length));

    // ---- Stellenwerttafel: Lücke = unvollständig (zählt nicht), falsche Stelle wird markiert
    t = await open1('wort-tafel', 3);
    await page.click('.m5z-cell[data-cell="0"]');
    await page.click('.m5z-digits [data-digit="4"]');
    await page.click('.gy-wrap [data-act="done"]');
    const hint = await fbText();
    const wrongs = await page.evaluate(() => (LT.k4.get('m5-zahlen-stellen').n));
    await page.click('.m5z-cell[data-cell="0"]');
    await page.click('.m5z-digits [data-act="back"]');
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const badCells = await page.$$eval('.m5z-cell.is-bad', (l) => l.map((n) => n.dataset.cell));
    const fbT = await fbText();
    add('Tafel: unvollständig gibt nur einen Hinweis; eine falsche Stelle wird rot, die Erklärung nennt sie', /noch nicht fertig/.test(hint) && badCells.join() === '8' && /Einern/.test(fbT), JSON.stringify([hint, wrongs, badCells, fbT]));
    await page.waitForTimeout(800);
    await answer(page, t, t.solution);
    await page.waitForSelector('.gy-fb.is-ok');

    // ---- Einteilung: falscher Abstand wird erklärt, jede passende Einteilung gilt
    t = await open1('einteilung', 6);
    await answer(page, t, t.wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const why = await fbText();
    add('Einteilung: unpassender Abstand wird rot und mit Grund erklärt (reicht nicht, zwischen den Strichen, zu gedrängt)', !!(await page.$('.m5z-step.is-bad')) && /(reicht der Strahl|zwischen zwei Teilstrichen|drängen sich)/.test(why), why);
    await page.waitForTimeout(800);
    const goods = await page.evaluate(() => { const x = LT.gym.now.task; return x.steps.filter((s) => !LT.gym.m5z.stepProblem(x, s)); });
    await answer(page, t, { step: String(goods[goods.length - 1]), at: t.solution.at });
    await page.waitForSelector('.gy-fb.is-ok');
    add('Einteilung: auch eine andere passende Einteilung gilt', true);

    // ---- Wiederholung: eine falsch gelöste Aufgabe lässt sich aus Stufe und Startwert wieder aufbauen
    const again = await page.evaluate((id) => {
      window.__f = null;
      const k = LT.k4.get('m5-zahlen-strahl'), e = (k.rep || [])[0];
      if (!e) return null;
      const x = LT.gym.build(id, 'm5-zahlen-strahl', e.p.lv, e.p.s), y = LT.gym.build(id, 'm5-zahlen-strahl', e.p.lv, e.p.s);
      return [JSON.stringify(x) === JSON.stringify(y), e.p.lv];
    }, ID);
    add('Fehlaufgabe ist für den Folgetag gemerkt und wieder aufbaubar', !!again && again[0], JSON.stringify(again));

    // ---- Vorlesen nur auf Antippen und nur mit der Gerätestimme
    await page.evaluate(() => { window.__said = []; const say = LT.speech.say.bind(LT.speech); LT.speech.say = (text, o) => { window.__said.push([String(text), !!(o && o.device)]); return say(text, o); }; });
    t = await open1('zahlwort-gross', 5);
    const before = await page.evaluate(() => window.__said.filter(([x]) => /Schreibe mit/.test(x)).length);
    await page.click('.gy-wrap [data-act="say"]');
    const said = await page.evaluate(() => window.__said.filter(([x]) => /Schreibe mit/.test(x)));
    add('Vorlesen: nur auf Antippen, nur Gerätestimme, Zahlwörter ohne Trennzeichen', before === 0 && said.length === 1 && said[0][1] && !/\u00AD/.test(said[0][0]), JSON.stringify([before, said]));

    // ---- Testmodus: drei Runden „Gemischt“ mit dem Löser der Typen
    const auto = await page.evaluate(async (id) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__f = null;
      const out2 = [];
      for (let round = 0; round < 6; round++) {
        LT.gym.stations[id].skills.forEach((s) => { LT.k4.skills()[s.id] = { lv: 1 + ((round * 3 + s.id.length) % 8), n: 9, ok: 9, streak: 0, t: 0 }; });
        LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id);
        const t0 = Date.now();
        while (Date.now() - t0 < 30000 && !LT.test.state().ended) {
          const st = LT.test.state();
          const n = st.hasMark && document.querySelector('[data-test-correct]');
          if (n) n.click(); else if (st.hasSolver) LT.test.solve();
          await sleep(25);
        }
        out2.push(LT.test.state().ended);
      }
      return out2;
    }, ID);
    add('Testmodus: sechs Runden „Gemischt“ auf wechselnden Stufen laufen bis zum Ende', auto.every(Boolean), JSON.stringify(auto));
    await page.context().close();
  });

  if (part === 'layout') await guard('Layout', async () => {
    const page = await openStation(env, VIEWS[0][1]);
    const list = await kinds(page, 80);
    const G = groessen(page, VIEWS);
    const bad = G.bad;
    const run = (label) => G.jede(label, `(async () => { ${LIB}\n await check(LABEL); return bad; })()`);
    await page.evaluate((id) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id); }, ID);
    await page.waitForSelector('.gy-pick');
    await run('Auswahl');
    const cards = new Set();
    for (const e of list) {
      const label = `${e.skill.replace('m5-zahlen-', '')}${e.lv} ${e.k}`;
      try {
        await G.naechste(); // jede Aufgabe beginnt in einer anderen Größe, danach werden alle gemessen
        await force(page, e);
        await page.evaluate(() => { LT.progress.profile.k4.skills = {}; }); // keine Wiederholungen aus früheren Fehlern
        await start(page, e.skill);
        await page.waitForSelector('.gy-card');
        if (!cards.has(e.skill)) { cards.add(e.skill); await run(e.skill + ' Karte'); }
        await toTask(page);
        await page.waitForTimeout(400);
        const t = await task(page);
        await run(label);
        await answer(page, t, t.wrong);
        await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
        await page.waitForTimeout(100);
        await run(label + ' nach Fehler');
        if (await page.$('.gy-fb.is-tip')) {
          await page.waitForTimeout(800);
          const other = t.type === 'choice' && !Array.isArray(t.solution) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
          await answer(page, t, other);
          await page.waitForSelector('.gy-fb.is-miss');
          await run(label + ' Lösung');
        }
        if (env.shots) { await page.evaluate(() => { document.querySelector('.stage').scrollTop = 0; }); await page.screenshot({ path: path.join(env.shots, `zahlen-${e.lv}-${e.k}.png`) }); }
      } catch (err) { bad.push(label + ' abgebrochen: ' + String(err.message || err).split('\n').slice(0, 3).join(' ')); }
    }
    G.ergebnis((vname, b) => add(`Layout ${vname}: Karten und alle ${list.length} Aufgabenarten (vor und nach dem Fehler, mit Lösung): alles erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, Schrift in Zeichnungen ≥ 10 px`,
      !b.length, b.length + ' Funde: ' + Array.from(new Set(b)).slice(0, 8).join(' | ')));
    if (bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(bad)).join('\n'));
    await page.context().close();
  });

  return out;
};
