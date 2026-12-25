/* ==========================================================================
   Stationsrahmen Klasse 5 bis 7 (js/games/gym/*.js, css/gym.css). Suite „gym“:
   node tests/smoke.js --suite=gym            Jobs gym-logik, gym-spielen, gym-layout0 … gym-layout6

   Geprüft wird der Rahmen mit der Beispiel-Station tests/lib/gym-beispiel.js (alle sechs Aufgabentypen); die echten Stationen
   haben eigene Teile (gym-zahlen.js, m5-strich.js, gym-m5-groessen.js).
   - logik: Quelltext (Einbindung, kein :hover, keine endlose Animation, keine Gleitkommazahlen-Fallen), exaktes Rechnen und Prüfen der
     Eingaben (in Node), Aufgabentypen, Ablehnen kaputter Stationen/Aufgaben, Eigenschaftsprüfung der Beispiel-Station (auch node tests/lint-gym.js)
   - spielen: durch Antippen: Auswahl der Fertigkeit, Erklärkarte, alle Typen richtig; falsch → Tipp → Lösung → „Weiter“; Zahlenfeld mit
     Minus, Komma, Bruch, gemischter Zahl, Einheit; Wiederholung am Folgetag; Vorlesen nur auf Antippen mit der Gerätestimme
   - layout: sieben Größen, jede Aufgabenart: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const Z = require('../../js/games/gym/_zahl');

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = () => kid(5, { name: 'Lea', settings: SETTINGS_K4 });
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const DEMO = 'm5-beispiel';
const SKILLS = ['m5-beispiel-zahlen', 'm5-beispiel-teiler'];
const FILES = ['js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js'];

async function openDemo(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: k4kid() } });
  await page.addScriptTag({ path: path.join(ROOT, 'tests/lib/gym-beispiel.js') });
  return page;
}
/** Die Aufgaben der Beispiel-Station auf eine Stufe (= einen Aufgabentyp) festlegen: window.__lv. */
const forceLevels = (page) => page.evaluate((ids) => {
  LT.gym.stations['m5-beispiel'].skills.filter((s) => ids.includes(s.id)).forEach((s) => { const g = s.gen; s.gen = (lv, R, fix) => g(window.__lv || lv, R, fix); });
}, SKILLS);
async function start(page, skill, lv) {
  await page.evaluate(([l]) => { window.__lv = l; LT.gym.now = null; LT.ui.gateReset(); LT.app.screen = null; LT.test.start('m5-beispiel'); }, [lv || 0]);
  await page.waitForSelector('.gy-pick');
  if (skill) await page.click(`.k4-skill[data-skill="${skill}"]`); else await page.click('.k4-mix');
}
const task = (page) => page.evaluate(() => { const t = LT.gym.now.task; return { type: t.type, q: t.q, k: t.k, skill: t.skill, lv: t.lv, p: t.p, a: t.a, tries: t.tries, review: !!t.review, solution: LT.gym.types[t.type].solution(t), wrong: LT.gym.types[t.type].wrong(t), fields: t.fields ? t.fields.length : 0 }; });
/** Antwort mit echten Klicks eingeben (Playwright prüft dabei, dass das Ziel sichtbar und nicht verdeckt ist). */
async function answer(page, t, given) {
  try { await clicks(page, t, given); } catch (e) {
    const dom = await page.evaluate(() => (document.querySelector('.gy-wrap') || document.body).textContent.slice(0, 200));
    throw new Error(`Eingabe ${t.type} „${t.q}“ → ${JSON.stringify(given)} (${dom}): ${String(e.message || e).split('\n')[0]}`);
  }
}
async function clicks(page, t, given) {
  const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
  const done = () => page.click('.gy-wrap [data-act="done"]');
  /* Mehrfachwahl: Gewähltes bleibt nach einem Fehler stehen – nur umschalten, was noch nicht passt */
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
    if (Array.isArray(given)) await toggle('.gy-tap [data-hit]', 'data-hit'); else await page.click(`.gy-tap [data-hit="${q(given)}"]`);
    await done();
  } else if (t.type === 'input') {
    const list = [].concat(given);
    for (let i = 0; i < list.length; i++) {
      if (list.length > 1) await page.click(`.gy-field[data-field="${i}"]`);
      while (await page.evaluate((j) => document.querySelectorAll('.gy-field')[j].classList.contains('filled'), i)) await page.click('.gy-key[data-key="back"]');
      const [num, unit] = String(list[i]).split(/ (?=[A-Za-z€°%])/);
      const whole = num.includes(' ');
      for (const c of num.replace(/^-/, '')) await page.click(`.gy-key[data-key="${/\d/.test(c) ? c : c === ',' ? 'comma' : c === '/' ? 'frac' : whole ? 'mixed' : '?'}"]`);
      if (num[0] === '-') await page.click('.gy-key[data-key="sign"]');
      if (unit) await page.click(`.gy-unit[data-unit="${q(unit)}"]`);
    }
    await page.click('.gy-key[data-key="ok"]');
  } else if (t.type === 'cloze') {
    for (let i = 0; i < given.length; i++) {
      const gap = `.gy-gap[data-gap="${i}"]`;
      if ((await page.$eval(gap, (n) => n.tagName)) === 'INPUT') await page.fill(gap, String(given[i]));
      else { await page.click(gap); await page.click(`.gy-chipbtn[data-v="${q(given[i])}"]`); }
    }
    await done();
  }
}
/** Warten, bis die nächste Aufgabe (anderes Objekt) oder das Rundenende da ist. */
const nextTask = (page) => page.waitForFunction(() => document.querySelector('[data-test="round-end"]') || (LT.gym.now && LT.gym.now.task !== window.__prev && document.querySelector('.gy-wrap')), null, { timeout: 15000 });
const mark = (page) => page.evaluate(() => { window.__prev = LT.gym.now && LT.gym.now.task; });

module.exports = (part) => async function gym(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Stationsrahmen: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };

  /* ======================= Quelltext und Rechnen (Node) ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const html = read('index.html');
    const at = FILES.map((f) => html.indexOf(`<script charset="utf-8" src="${f}"></script>`));
    add('Einbindung: css/gym.css und die vier Dateien in index.html, in dieser Reihenfolge, nach LT.k4', html.includes('href="css/gym.css"') && at.every((x, i) => x > 0 && (!i || x > at[i - 1])) && at[0] > html.indexOf('js/games/klasse4/_k4.js'), at.join());
    const css = read('css/gym.css');
    add('css/gym.css: kein :hover, keine endlose Animation', !/:hover/.test(css) && !/infinite/.test(css));
    const js = FILES.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1'); // ohne Kommentare
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed/.test(js)) bad.push('parseFloat/Math.random/toFixed');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Browser-Dialoge, keine Gleitkomma-Umwandlung', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Rechnen', async () => {
    const bad = [];
    const eq = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`); };
    const throws = (name, fn) => { try { fn(); bad.push(name + ': kein Fehler'); } catch (e) { /* erwartet */ } };
    eq('0,1 + 0,2 = 0,3', Z.eq(Z.add('0,1', '0,2'), '0,3'), true);
    eq('1/3 · 3', String(Z.mul('1/3', 3)), '1');
    eq('große Zahlen', String(Z.mul('123456789012', '987654321098')), String(BigInt('123456789012') * BigInt('987654321098')));
    eq('round', [Z.round('2,5'), Z.round('-2,5'), Z.round('0,125', '0,01'), Z.round('1449', 100)].map(String), ['3', '-3', '13/100', '1400']);
    eq('floor', String(Z.floor('-1,5')), '-2');
    eq('fmt', [Z.fmt(-1234567), Z.fmt('-7/4', { as: 'mixed' }), Z.fmt('5/2', { as: 'dec', unit: 'm' }), Z.fmt('1/3', { as: 'dec' })], ['−1.234.567', '−1 {3/4}', '2,5 m', '{1/3}']);
    eq('dec periodisch', Z.dec('1/3'), null);
    throws('Gleitkommazahl verboten', () => Z.q(1.5));
    throws('Nenner 0', () => Z.q('1/0'));
    throws('Einheitenarten', () => Z.convert(1, 'm', 'kg'));
    eq('convert', [String(Z.convert('1,5', 'h', 'min')), String(Z.convert(250, 'cm²', 'dm²')), String(Z.convert(1, 'l', 'cm³'))], ['90', '5/2', '1000']);
    const p = (s) => { const r = Z.parse(s); return r.ok ? [r.kind, String(r.q), r.unit] : r.code; };
    eq('parse', ['−3', '1.000.000', '2,50', '-3/4', '1 3/4', '-1 1/2 m', '12,5€', '4 cm²'].map(p), [['int', '-3', ''], ['int', '1000000', ''], ['dec', '5/2', ''], ['frac', '-3/4', ''], ['mixed', '7/4', ''], ['mixed', '-3/2', 'm'], ['dec', '25/2', '€'], ['int', '4', 'cm²']]);
    eq('parse Fehler', ['', '-', '3,', '3/', '1 3', '1/0', '1,2,3', '1.00', 'abc', '--3'].map(p), ['leer', 'leer', 'unvollstaendig', 'unvollstaendig', 'unvollstaendig', 'nenner0', 'format', 'format', 'leer', 'format']);
    const c = (spec, s) => Z.check(spec, s).code;
    const T = [
      [{ a: '1/2' }, '2/4', 'ok'], [{ a: '1/2' }, '0,5', 'ok'], [{ a: '1/2', reduced: true }, '2/4', 'unkuerzt'], [{ a: '1/2', reduced: true }, '0,5', 'ok'],
      [{ a: '1/2', form: 'frac' }, '0,5', 'form'], [{ a: '0,5', form: 'dec' }, '1/2', 'form'], [{ a: 3, form: 'int' }, '3,0', 'form'], [{ a: 3, form: 'int' }, '3', 'ok'],
      [{ a: '7/4', form: 'mixed' }, '1 3/4', 'ok'], [{ a: '7/4', form: 'mixed' }, '7/4', 'form'], [{ a: '5/2', form: 'mixed' }, '1 3/2', 'form'], [{ a: '-7/4', form: 'mixed', reduced: true }, '-1 6/8', 'unkuerzt'], [{ a: 2, form: 'mixed' }, '2', 'ok'], [{ a: '3/4', form: 'mixed' }, '3/4', 'ok'],
      [{ a: -4 }, '4', 'vorzeichen'], [{ a: '2/3' }, '3/2', 'kehrwert'], [{ a: '2,5' }, '25', 'stelle'], [{ a: 40 }, '4000', 'stelle'], [{ a: 40 }, '41', 'wert'], [{ a: 1 }, '1.000', 'stelle'],
      [{ a: 5, unit: 'm' }, '5', 'ok'], [{ a: 5, unit: 'm' }, '5 m', 'ok'], [{ a: 5, unit: 'm' }, '5 cm', 'einheit'],
      [{ a: 1500, unit: 'm', units: ['m', 'km'] }, '1,5 km', 'ok'], [{ a: 1500, unit: 'm', units: ['m', 'km'] }, '1500', 'einheit-fehlt'], [{ a: 1500, unit: 'm', units: ['m', 'km'] }, '1500 km', 'umrechnung'], [{ a: 1500, unit: 'm', units: ['m', 'km'] }, '150 m', 'umrechnung'],
      [{ a: 1500, unit: 'm', units: ['m', 'km'] }, '1500 kg', 'einheit'], [{ a: 1500, unit: 'm', units: ['m', 'km'], exactUnit: true }, '1,5 km', 'einheit-vorgabe'],
      [{ a: '3,7', tol: '0,05' }, '3,72', 'ok'], [{ a: '3,7', tol: '0,05' }, '3,76', 'wert'],
      [{ a: '1,5', accept: (v) => Z.cmp(v, 1) > 0 && Z.cmp(v, 2) < 0 }, '1,9', 'ok'], [{ a: '1,5', accept: (v) => Z.cmp(v, 1) > 0 && Z.cmp(v, 2) < 0 }, '2', 'wert'],
    ];
    T.forEach(([spec, s, want]) => { const got = c(spec, s); if (got !== want) bad.push(`check ${JSON.stringify(spec)} „${s}“: ${got} statt ${want}`); });
    eq('toInput', [Z.toInput({ a: '1 3/4' }), Z.toInput({ a: '7/4', form: 'mixed' }), Z.toInput({ a: '7/4', form: 'dec' }), Z.toInput({ a: '-2/6', reduced: true }), Z.toInput({ a: 1500, unit: 'm', units: ['m'] })], ['1 3/4', '1 3/4', '1,75', '-1/3', '1500 m']);
    eq('answerText', [Z.answerText({ a: -12500 }), Z.answerText({ a: '-3/4', unit: 'l' })], ['−12.500', '−{3/4} l']);
    // Zufallsproben: jede Zahl in jeder Schreibweise wird wiedererkannt
    let x = 7; const rnd = (n) => { x = (x * 48271) % 2147483647; return x % n; };
    for (let i = 0; i < 3000 && bad.length < 8; i++) {
      const v = Z.q(rnd(4001) - 2000, rnd(2) ? [1, 2, 4, 5, 8, 10, 100][rnd(7)] : 1 + rnd(30));
      for (const form of ['any', 'frac', 'mixed', 'dec']) {
        if (form === 'dec' && Z.dec(v) === null) continue;
        const spec = { a: v, form, reduced: true };
        const s = Z.toInput(spec);
        if (c(spec, s) !== 'ok') bad.push(`Rundweg ${v} ${form} „${s}“ → ${c(spec, s)}`);
        if (c(spec, Z.toInput({ a: Z.add(v, '1/7'), form: 'any' })) === 'ok') bad.push(`falsch angenommen bei ${v}`);
      }
    }
    add('exaktes Rechnen (Brüche aus BigInt), Lesen und Prüfen der Eingaben: Festfälle und 3000 Zufallszahlen in jeder Schreibweise', !bad.length, bad.slice(0, 5).join(' | '));
  });

  /* ======================= Rahmen, Typen, Beispiel-Station (Browser) ======================= */
  if (part === 'logik') await guard('Browser', async () => {
    const page = await openDemo(env);
    const r = await page.evaluate((demo) => {
      const G = LT.gym, o = {};
      const lint = G.lint(demo, { n: 60 });
      o.lint = lint.bad.slice(0, 5); o.count = lint.count;
      o.game = LT.games[demo] && [LT.games[demo].adaptive, LT.games[demo].rounds, LT.games[demo].noDemo, LT.games[demo].geraeteStimme, LT.games[demo].parent.levels.length];
      o.skills = LT.gym.stations[demo].skills.map((s) => [LT.k4.skillInfo(s.id) && LT.k4.skillInfo(s.id).game, LT.k4.level(s.id)]);
      // kaputte Stationen werden abgelehnt
      const good = () => ({ id: 'x-test', title: 'T', icon: 'x', grade: 5, parent: { skill: 'a', goal: 'b', tip: 'c' }, card: { title: 'T', text: ['Text der Karte'] }, skills: [{ id: 'x-test-a', title: 'A', icon: 'x', levels: Array(8).fill('s'), gen: () => null }] });
      o.stationOk = G.lintStation(good());
      o.stationBad = [(d) => { d.grade = 4; }, (d) => { delete d.card; }, (d) => { d.skills[0].levels = ['a']; }, (d) => { delete d.skills[0].gen; }, (d) => { d.skills[0].id = 'm5-beispiel-zahlen'; }, (d) => { d.parent = {}; }, (d) => { d.skills = []; }]
        .map((f) => { const d = good(); f(d); return G.lintStation(d).length > 0; });
      // kaputte Aufgaben werden abgelehnt
      const base = { k: 'k', q: 'Frage?', tip: 'Ein Tipp dazu.', sol: 'So geht der Weg.' };
      const T = (x) => G.lintTask(Object.assign({}, base, x)).length > 0;
      const svg = '<svg viewBox="0 0 10 10"><g data-hit="a"></g><g data-hit="b"></g></svg>';
      o.taskBad = [
        T({ type: 'nix' }), T({ type: 'choice', options: ['a', 'b'], a: 'c' }), T({ type: 'choice', options: ['a', 'a'], a: 'a' }), T({ type: 'choice', options: ['a', 'b'], a: 'a', tip: '' }),
        T({ type: 'order', items: ['1', '2', '3'], a: ['1', '2'] }), T({ type: 'match', left: ['a', 'b'], right: ['1', '2'], a: { a: '1' } }),
        T({ type: 'tap', svg, a: 'c', labels: { a: 'A', b: 'B' } }), T({ type: 'tap', svg: svg.replace('<g', '<script></script><g'), a: 'a', labels: { a: 'A', b: 'B' } }),
        T({ type: 'input', a: '1/3', form: 'dec' }), T({ type: 'input', a: -3, keys: [] }), T({ type: 'input', a: 2, unit: 'm', units: ['kg', 'm'] }),
        T({ type: 'cloze', text: 'a [[0]] b [[1]]', gaps: [{ a: 'x' }] }), T({ type: 'cloze', text: '[[0]]', gaps: [{ a: 'x' }], bank: ['y', 'z'] }),
        T({ type: 'choice', options: ['a', 'b'], a: 'a', q: 'Was ist undefined?' }),
      ];
      // Typen: Sonderfälle
      const ty = G.types;
      const ord = { type: 'order', items: ['1', '2', '3'], a: ['1', '2', '3'], alt: [['3', '2', '1']] };
      const cl = { type: 'cloze', text: '[[0]]', gaps: [{ a: ["don't", 'do not'] }] };
      o.types = [
        ty.order.check(ord, ['3', '2', '1']).ok, !ty.order.check(ord, ['2', '1', '3']).ok,
        ty.order.check({ items: ['1', '2', '3'], a: ['1', '2', '3'], accept: (g) => g[0] === '2' }, ['2', '3', '1']).ok,
        ty.cloze.check(cl, ['  Don’t ']).ok, ty.cloze.check(cl, ['do  not']).ok, !ty.cloze.check(cl, ['dont']).ok,
        !ty.cloze.check({ gaps: [{ a: 'Haus', caseSensitive: true }] }, ['haus']).ok,
        !ty.choice.check({ options: ['a', 'b', 'c'], a: ['a', 'b'] }, ['a']).ok,
        !ty.input.check({ fields: [{ a: 1 }, { a: 2 }] }, ['1', '3']).ok, ty.input.check({ fields: [{ a: 1 }, { a: 2 }], accept: (v) => G.zahl.eq(G.zahl.add(v[0], v[1]), 3) }, ['0', '3']).ok,
      ];
      o.rng = JSON.stringify([1, 2, 3].map(() => { const R = G.rng(42); return [R.int(1, 100), R.shuffle([1, 2, 3, 4, 5]), R.pick('abc'), R.sample([1, 2, 3], 2)]; }));
      const R = G.rng(5), seen = new Set(); for (let i = 0; i < 2000; i++) seen.add(R.int(3, 8));
      o.range = Array.from(seen).sort().join();
      o.spoken = G.spoken('Rechne {3/4} · 1.000 − 2 : 1');
      return o;
    }, DEMO);
    add('Beispiel-Station: jede Aufgabe gültig, wiederholbar, Lösung angenommen, falsche abgelehnt und erklärt, genug Vielfalt', !r.lint.length && r.count > 1000, JSON.stringify([r.count, r.lint]));
    add('Anmeldung: adaptives Lernspiel mit acht Aufgaben, ohne Vormachen, Gerätestimme, acht Stufentexte; Fertigkeiten im Verzeichnis, Start Stufe 2', JSON.stringify(r.game) === JSON.stringify(['k4', 8, true, true, 8]) && r.skills.every((s) => s[0] === DEMO && s[1] === 2), JSON.stringify([r.game, r.skills]));
    add('kaputte Stationen und Aufgaben werden abgelehnt (mit Grund)', !r.stationOk.length && r.stationBad.every(Boolean) && r.taskBad.every(Boolean), JSON.stringify([r.stationOk, r.stationBad, r.taskBad]));
    add('Aufgabentypen: weitere Reihenfolgen, Eigenschaftsprüfung, Schreibvarianten im Lückentext, Mehrfachauswahl, mehrere Felder', r.types.every(Boolean), JSON.stringify(r.types));
    const runs = JSON.parse(r.rng);
    add('Zufall mit Startwert: gleiche Folge, Grenzen eingeschlossen; Vorlesetext ohne Zeichen', runs.every((x) => JSON.stringify(x) === JSON.stringify(runs[0])) && r.range === '3,4,5,6,7,8' && r.spoken === 'Rechne 3 Viertel mal 1000 minus 2 geteilt durch 1', JSON.stringify([r.range, r.spoken]));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (part === 'spielen') await guard('Spielen', async () => {
    const page = await openDemo(env, { width: 390, height: 844 });
    await forceLevels(page);
    await page.evaluate(() => { window.__said = []; const say = LT.speech.say.bind(LT.speech); LT.speech.say = (text, o) => { window.__said.push([String(text), o || null]); return say(text, o); }; });

    // ---- Runde 1: Karte, dann alle sechs Typen richtig durch Antippen
    await start(page, SKILLS[0], 1);
    await page.waitForSelector('.gy-card');
    const card = await page.evaluate(() => ({ title: document.querySelector('.gy-card-title').textContent, frac: document.querySelectorAll('.gy-card .gy-frac').length, go: document.querySelector('.gy-card [data-act="start"]').textContent, noTask: !document.querySelector('.gy-wrap') }));
    add('nach der Auswahl: Erklärkarte mit Beispiel (Brüche gestapelt) und Vorlesen-Knopf, noch keine Aufgabe', card.title === 'Zahlen auf dem Strahl' && card.frac === 2 && card.go === 'Los geht’s' && card.noTask, JSON.stringify(card));
    await page.click('.gy-card [data-act="start"]');
    await page.waitForSelector('.gy-wrap');
    const types = [];
    for (let i = 1; i <= 8; i++) {
      const t = await task(page);
      types.push(t.type);
      await mark(page);
      await page.evaluate((l) => { window.__lv = l; }, Math.min(8, i + 1));
      await answer(page, t, t.solution);
      await nextTask(page);
    }
    const r1 = await page.evaluate((id) => { const k = LT.k4.get(id); return { end: !!document.querySelector('[data-test="round-end"]'), n: k.n, ok: k.ok, lv: k.lv, rep: (k.rep || []).length }; }, SKILLS[0]);
    add('Runde 1: acht Aufgaben (Auswahl, Ordnen, Eingabe, Antippen, Zuordnen, Lückentext) durch Antippen richtig, Rundenende, Stufe steigt, nichts zu wiederholen', r1.end && r1.n === 8 && r1.ok === 8 && r1.lv > 2 && r1.rep === 0 && ['choice', 'order', 'input', 'tap', 'match', 'cloze'].every((x) => types.includes(x)), JSON.stringify([r1, types]));
    const noSay = await page.evaluate(() => window.__said.filter(([t]) => /Zahl|Strahl|Ordne|Lücke|Kürze/.test(t)).length);
    add('nichts wird von selbst vorgelesen', noSay === 0, String(noSay));

    // ---- Runde 2: falsch → Tipp → richtig bzw. Lösung → Weiter
    await start(page, SKILLS[1], 1);
    await page.waitForSelector('.gy-card');
    await page.click('.gy-card [data-act="start"]');
    await page.waitForSelector('.gy-wrap');
    const bad = [];
    const missed = [];
    for (let i = 1; i <= 8; i++) {
      const t = await task(page);
      await mark(page);
      await page.evaluate((l) => { window.__lv = l; }, Math.min(8, i + 1));
      await answer(page, t, t.wrong);
      const two = i !== 1; // Stufe 1: nur „Ja/Nein“, Lösung sofort
      await page.waitForSelector(two ? '.gy-fb.is-tip' : '.gy-fb.is-miss');
      if (two) {
        const fb = await page.$eval('.gy-fb', (n) => n.textContent);
        if (!/^Noch nicht\. .{5,}Tipp: .{8,}/.test(fb)) bad.push(i + ' Tipp: ' + fb);
        if (await page.$('.gy-wrap [data-act="next"]')) bad.push(i + ' „Weiter“ schon beim ersten Fehler');
        await page.waitForTimeout(800);
        if (i % 2) { await answer(page, t, t.solution); await nextTask(page); missed.push(t); continue; }
        await answer(page, t, t.wrong);
        await page.waitForSelector('.gy-fb.is-miss');
      }
      const miss = await page.evaluate(() => ({ fb: document.querySelector('.gy-fb').textContent, next: !!document.querySelector('.gy-wrap [data-act="next"]'), open: [...document.querySelectorAll('.gy-wrap .gy-opt, .gy-wrap .gy-tile, .gy-wrap .gy-chipbtn, .gy-wrap .gy-row, .gy-wrap input.gy-gap:not([readonly])')].filter((n) => !n.disabled).length }));
      if (!/Die Lösung: /.test(miss.fb) || !miss.next || miss.open) bad.push(i + ' Lösung: ' + JSON.stringify(miss));
      missed.push(t);
      await page.waitForTimeout(150);
      await page.click('.gy-wrap [data-act="next"]');
      await nextTask(page);
    }
    add('falsch: erst Erklärung und Tipp (zweiter Versuch), dann Lösung mit Weg und „Weiter“, Antworten gesperrt; bei Ja/Nein sofort die Lösung', !bad.length, bad.slice(0, 4).join(' | '));
    const r2 = await page.evaluate((id) => { const k = LT.k4.get(id); return { end: !!document.querySelector('[data-test="round-end"]'), n: k.n, ok: k.ok, lv: k.lv, rep: k.rep, due: k.due, now: Date.now() }; }, SKILLS[1]);
    add('Fehlaufgaben werden für den Folgetag gemerkt (höchstens drei, mit Stufe und Startwert)', r2.end && r2.n === 8 && r2.ok === 0 && r2.rep.length === 3 && r2.due > r2.now && r2.rep.every((e) => Number.isInteger(e.p.lv) && Number.isFinite(e.p.s)), JSON.stringify(r2));

    // ---- Wiederholung am nächsten Tag
    const first = await page.evaluate((id) => { window.__lv = 0; const k = LT.k4.skills()[id]; k.due = 1; const e = k.rep[0]; // skills() ist der Speicher, get() nur eine Kopie
      return { p: e.p, q: LT.gym.build('m5-beispiel', id, e.p.lv, e.p.s).q }; }, SKILLS[1]);
    await start(page, SKILLS[1], 0);
    await page.evaluate(() => { window.__lv = 0; });
    await page.click('.gy-card [data-act="start"]');
    await page.waitForSelector('.gy-wrap');
    const rep = await task(page);
    const chip = await page.$eval('.gy-head', (n) => n.textContent);
    await mark(page);
    await answer(page, rep, rep.solution);
    await nextTask(page);
    const left = await page.evaluate((id) => (LT.k4.get(id).rep || []).map((e) => e.p.s), SKILLS[1]);
    add('am nächsten Tag kommt dieselbe Aufgabe als „Wiederholung“; richtig gelöst, ist sie erledigt', rep.review && rep.q === first.q && rep.p.s === first.p.s && /Wiederholung/.test(chip) && !left.includes(first.p.s) && left.length === 2, JSON.stringify([rep.q, first.q, left, chip]));

    // ---- unbrauchbar gewordene Wiederholung: wird vergessen, die Runde läuft weiter
    await page.evaluate((id) => { const k = LT.k4.skills()[id]; k.rep = [{ k: 'x', p: { lv: 99, s: 1 } }]; k.due = 1; }, SKILLS[1]);
    await start(page, SKILLS[1], 2);
    await page.click('.gy-card [data-act="start"]');
    await page.waitForSelector('.gy-wrap');
    const gone = await page.evaluate((id) => [(LT.k4.get(id).rep || []).length, !!LT.gym.now.task.review], SKILLS[1]);
    add('nicht mehr aufbaubare Wiederholung wird vergessen', gone[0] === 0 && !gone[1], JSON.stringify(gone));

    // ---- Erklärung mitten in der Aufgabe, Vorlesen nur auf Antippen
    const before = await task(page);
    await page.waitForTimeout(750);
    await page.evaluate(() => { window.__said.length = 0; });
    await page.click('.gy-wrap [data-act="say"]');
    await page.click('.replay').catch(() => {});
    const said = await page.evaluate(() => window.__said.map(([t, o]) => [t, !!(o && o.device)]));
    add('„Vorlesen“ und 🔊 lesen die Frage nur mit der Gerätestimme', said.length >= 1 && said.every((x) => x[1]) && said[0][0].length > 5, JSON.stringify(said));
    await page.click('.gy-wrap [data-act="card"]');
    await page.waitForSelector('.gy-card');
    const hidden = await page.evaluate(() => getComputedStyle(document.querySelector('.gy-wrap')).display);
    await page.waitForTimeout(450);
    await page.click('.gy-card [data-act="start"]');
    const after = await task(page);
    add('„Erklärung“ öffnet die Karte über der Aufgabe und führt zu derselben Aufgabe zurück', hidden === 'none' && after.q === before.q && !(await page.$('.gy-card')), JSON.stringify([hidden, after.q]));
    await mark(page);
    await answer(page, after, after.solution);
    await nextTask(page);

    // ---- Zahlenfeld: Tastatur, unvollständige Eingabe zählt nicht; Minus, Komma, Bruch, gemischte Zahl, Einheit
    const pad = await page.evaluate(() => {
      const G = LT.gym, got = [], hints = [];
      const p = G.eingabe({ fields: [{ unit: 'm', units: ['cm', 'm'] }], onSubmit: (v) => got.push(v[0]), onHint: (h) => hints.push(h) });
      document.querySelector('#app').appendChild(p.el);
      const key = (k) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      key('Enter'); key('1'); key(' '); key('3'); key('/'); key('Enter'); key('4'); key('Enter');
      const hintsUnit = hints.slice();
      p.el.querySelector('[data-unit="cm"]').click();
      key('-'); key('Enter');
      key('Backspace'); key('Backspace'); key('Backspace'); key('Backspace'); key(','); key('5'); key('Enter');
      p.lock(true); key('7'); const locked = p.values()[0]; p.lock(false); p.clear();
      const out = { got, hintsUnit, locked, cleared: p.values()[0], keys: [...p.el.querySelectorAll('.gy-key[data-key]')].map((b) => b.dataset.key).join(' ') };
      p.el.remove(); p.destroy();
      const n = G.eingabe({ fields: [{ keys: G.keysFor('int') }] });
      out.int = [...n.el.querySelectorAll('.gy-key[data-key]')].map((b) => b.dataset.key).join(' ');
      n.destroy();
      return out;
    });
    add('Zahlenfeld mit Tastatur: gemischte Zahl, Einheit, Minus, Komma; unvollständig oder ohne Einheit gibt nur einen Hinweis',
      JSON.stringify(pad.got) === JSON.stringify(['-1 3/4 cm', '-1,5 cm']) && pad.hintsUnit.length === 3 && /Einheit/.test(pad.hintsUnit[2]) && pad.locked === '-1,5 cm' && pad.cleared === '' && pad.int === '7 8 9 back 4 5 6 sign 1 2 3 0 ok', JSON.stringify(pad));

    // ---- wie die Suite „games“ spielt: markierten Knopf antippen oder den Löser rufen (so laufen angemeldete Stationen dort mit)
    const auto = await page.evaluate(async (skills) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const res = [];
      for (let round = 0; round < 3; round++) {
        window.__lv = 0;
        LT.gym.stations['m5-beispiel'].skills.filter((s) => skills.includes(s.id)).forEach((s) => { LT.k4.skills()[s.id] = { lv: 1 + Math.floor(Math.random() * 8), n: 9, ok: 9, streak: 0, t: 0 }; });
        LT.ui.gateReset(); LT.app.screen = null; LT.test.start('m5-beispiel');
        const t0 = Date.now();
        let steps = 0;
        while (Date.now() - t0 < 30000 && !LT.test.state().ended) {
          const st = LT.test.state();
          const n = st.hasMark && document.querySelector('[data-test-correct]');
          if (n) n.click(); else if (st.hasSolver) LT.test.solve();
          steps++;
          await sleep(25);
        }
        res.push([LT.test.state().ended, steps]);
      }
      return res;
    }, SKILLS);
    add('Testmodus wie bei den anderen Spielen: drei Runden „Gemischt“ laufen mit Markierung und Löser bis zum Ende', auto.every((x) => x[0]), JSON.stringify(auto));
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
    /* Bedienelement: groß genug und bei ganz oben, ganz unten oder mittig gescrollter Bühne vollständig im Bild und nicht unter Flo */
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
      // erst zwei Bilder abwarten: der Rahmen holt die Rückmeldung im nächsten Bild in die Ansicht (unter Last verspätet), danach erst nach oben
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      stage().scrollTop = 0; await wait(40);
      const sb = R(stage());
      const top = $('.gy-q') || $('.gy-card-title') || $('.k4-pick-title');
      chk(top && R(top).left >= -1 && R(top).right <= W + 1 && R(top).top >= sb.top - 1, label + ': Überschrift/Frage abgeschnitten ' + (top && box(top)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1 && stage().scrollWidth <= stage().clientWidth + 1, label + ' scrollt seitlich');
      $$('.stage button, .stage input, .stage [data-hit]').forEach((n) => { if (R(n).width > 0 && getComputedStyle(n).visibility !== 'hidden') reachable(n, label + ' ' + (n.getAttribute('class') || n.getAttribute('data-hit') || n.tagName)); });
      $$('.gy-opt, .gy-tile, .gy-slot, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-gap, .gy-card, .gy-cloze, .gy-fb, .k4-chip, .gy-q, .k4-skill').forEach((n) => { if (n.tagName !== 'INPUT') chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
      $$('.stage *').forEach((e) => { const c = getComputedStyle(e); if (c.animationName !== 'none' && c.animationIterationCount.split(',').includes('infinite')) bad.push(label + ' endlose Animation ' + e.getAttribute('class')); });
      stage().scrollTop = 0;
    };
  `;
  const vi = /^layout(\d)$/.test(part) ? Number(part.slice(6)) : -1;
  if (vi >= 0) await guard('Layout ' + VIEWS[vi][0], async () => {
    const [vname, vp] = VIEWS[vi];
    const page = await openDemo(env, vp);
    await forceLevels(page);
    const bad = [];
    const run = async (label) => { (await page.evaluate(`(async () => { ${LIB}\n await check(${JSON.stringify(label)}); return bad; })()`)).forEach((m) => bad.push(m)); };
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('m5-beispiel'); });
    await page.waitForSelector('.gy-pick');
    await run('Auswahl');
    for (const skill of SKILLS) {
      for (let lv = 1; lv <= 8; lv++) {
        const label = skill.replace('m5-beispiel-', '') + lv;
        try {
          await start(page, skill, lv);
          await page.waitForSelector('.gy-card');
          if (lv === 1) await run(label + ' Karte');
          await page.click('.gy-card [data-act="start"]');
          await page.waitForSelector('.gy-wrap');
          await page.waitForTimeout(100);
          const t = await task(page);
          await run(`${label} ${t.type}`);
          await answer(page, t, t.wrong);
          await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
          await page.waitForTimeout(100);
          const fb = await page.evaluate(() => { const f = document.querySelector('.gy-fb').getBoundingClientRect(), s = document.querySelector('.stage').getBoundingClientRect(); return f.top >= s.top - 2 && (f.bottom <= s.bottom + 2 || f.top <= s.top + 24 || f.height > s.height - 24) ? '' : [f.top, f.bottom, s.top, s.bottom].map(Math.round).join(','); });
          if (fb) bad.push(label + ': Rückmeldung nach dem Fehler nicht im Bild (oben, unten, Bühne) ' + fb);
          await run(`${label} ${t.type} nach Fehler`);
          if (await page.$('.gy-fb.is-tip')) {
            await page.waitForTimeout(800);
            // bei „eine Antwort“ ist die erste falsche jetzt durchgestrichen: eine andere nehmen
            const again = t.type === 'choice' && !Array.isArray(t.solution) ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
            await answer(page, t, again);
            await page.waitForSelector('.gy-fb.is-miss');
            await run(`${label} ${t.type} Lösung`);
          }
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n').slice(0, 3).join(' ')); }
      }
    }
    add(`Layout ${vname}: Auswahl, Karte, alle Aufgabenarten (vor und nach dem Fehler, mit Lösung): alles im Bild oder per Scrollen erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, Rückmeldung sichtbar`,
      !bad.length, bad.length + ' Funde: ' + Array.from(new Set(bad)).slice(0, 8).join(' | '));
    if (bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(bad)).join('\n'));
    if (env.shots) await page.screenshot({ path: path.join(env.shots, `gym-${vi}.png`) });
    await page.context().close();
  });

  return out;
};
