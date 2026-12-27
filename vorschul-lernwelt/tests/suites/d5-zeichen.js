/* ==========================================================================
   Station „Zeichen-Setzer“ (D5.4): js/games/gym/d5-zeichen-daten.js, d5-zeichen-tasks.js, d5-zeichen.js, css/gym-d5-zeichen.css.
   Teile (Jobs der Suite „gym“): logik, spielen, layout0 … layout6.

   - logik: Quelltext (kein :hover, keine endlose Animation), Eigenschaftsprüfung in Node (tests/lib/d5-zeichen-props.js mit dem unabhängigen
     Nachlöser d5-zeichen-regeln.js, auch node tests/lint-d5-zeichen.js) und LT.gym.lint im Browser
   - spielen: durch Antippen und mit der Tastatur: Kommas, wörtliche Rede, Satzgrenzen, Verbessern; falsch → Tipp → Lösung; ganze Runden
   - layout: sieben Größen (Teil 0 zusätzlich 320×568, Teil 4 zusätzlich 568×320), je Fertigkeit und Stufe die Aufgabe mit dem längsten Text: nichts abgeschnitten,
     Ziele ≥ 44 px (an den Rändern der Lücken mit elementFromPoint), kein seitliches Scrollen, nichts unter Flo oder unter den Tasten

   Solange die Station nicht in index.html steht, lädt die Prüfung die Skripte und das CSS selbst in die Seite.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'd5-zeichen';
const NAMES = ['schluss', 'rede', 'aufzaehlung', 'nebensatz', 'sinn', 'gemischt'];
const SKILLS = NAMES.map((n) => `${ID}-${n}`);
const JS = ['js/games/gym/d5-zeichen-daten.js', 'js/games/gym/d5-zeichen-tasks.js', 'js/games/gym/d5-zeichen.js'];
const CSS = 'css/gym-d5-zeichen.css';
const SETTINGS = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS }) } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) for (const f of JS) await page.addScriptTag({ path: path.join(ROOT, f) });
  if (!(await page.$(`link[href="${CSS}"]`))) await page.addStyleTag({ path: path.join(ROOT, CSS) });
  // Stufe (window.__lv) und bei Bedarf einen bestimmten Bauplan (window.__id) festlegen: sonst zählt der gespeicherte Stand
  await page.evaluate((id) => {
    LT.gym.stations[id].skills.forEach((s) => {
      const g = s.gen;
      s.gen = (lv, R, fix) => g(window.__lv || lv, R, window.__id ? { id: window.__id } : fix);
    });
  }, ID);
  return page;
}
async function start(page, skill, lv, id) {
  await page.evaluate(([l, plan, st]) => { window.__lv = l; window.__id = plan; LT.gym.now = null; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(st); }, [lv || 0, id || null, ID]);
  await page.waitForSelector('.gy-pick');
  if (skill) await page.click(`.k4-skill[data-skill="${skill}"]`); else await page.click('.k4-mix');
}
/** Bis zur Aufgabe (Erklärkarte antippen). */
async function play(page, skill, lv, id) {
  await start(page, skill, lv, id);
  await page.click('.gy-card [data-act="start"]');
  await page.waitForSelector('.gy-wrap');
  await page.waitForTimeout(500);
}
const task = (page) => page.evaluate(() => {
  const t = LT.gym.now.task, ty = LT.gym.types[t.type];
  return { type: t.type, k: t.k, id: t.id, q: t.q, a: t.a, offen: t.offen, marks: t.marks, max: t.max, start: t.start, words: t.words, solution: ty.solution(t), wrong: ty.wrong(t) };
});
const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
const gapText = (page) => page.$$eval('.d5-zeichen-luecke', (l) => { const o = {}; l.forEach((n) => { if (n.textContent) o[n.dataset.gap] = n.textContent; }); return o; });
const satzText = (page) => page.$eval('.d5-zeichen-text', (n) => n.textContent);
const key = (page, k) => page.click(`.gy-key[data-key="${q(k)}"]`);
const gap = (page, i) => page.click(`.d5-zeichen-luecke[data-gap="${i}"]`);

/** Antwort mit echten Klicks eingeben. */
async function clicks(page, t, given) {
  if (t.type === 'choice') { await page.click(`.gy-opt[data-v="${q(given)}"]`); return; }
  if (t.type !== 'd5-zeichen-setzen') throw new Error('unbekannter Typ ' + t.type);
  const now = await gapText(page);
  for (const i of t.offen) {
    const ist = now[i] || '', soll = given[i] || '';
    if (ist === soll) continue;
    await gap(page, i);
    if (t.marks.length === 1) continue; // Antippen schaltet das Komma um
    if (t.max > 1 || !soll) for (let k = 0; k < ist.length; k++) await key(page, 'back');
    for (const c of soll) await key(page, c);
  }
  await key(page, 'ok');
}
async function answer(page, t, given) {
  try { await clicks(page, t, given); } catch (e) {
    throw new Error(`Eingabe ${t.id} „${t.q}“ → ${JSON.stringify(given)}: ${String(e.message || e).split('\n')[0]}`);
  }
}
const nextTask = (page) => page.waitForFunction(() => document.querySelector('[data-test="round-end"]') || (LT.gym.now && LT.gym.now.task !== window.__prev && document.querySelector('.gy-wrap')), null, { timeout: 15000 });
const mark = (page) => page.evaluate(() => { window.__prev = LT.gym.now && LT.gym.now.task; });
const feedback = (page) => page.$eval('.gy-fb', (n) => n.textContent);
const hinweis = (page) => page.evaluate(() => [document.querySelector('.gy-fb').textContent, !!document.querySelector('.gy-wrap.is-miss, .gy-wrap.is-hint')]);

/** falsch → Erklärung und Tipp → wieder falsch → Lösung mit „Weiter“. Gibt Funde zurück. */
async function wrongTwice(page, t, label) {
  const bad = [];
  await answer(page, t, t.wrong);
  await page.waitForSelector('.gy-fb.is-tip, .gy-fb.is-miss');
  if (await page.$('.gy-fb.is-tip')) {
    const tip = await feedback(page);
    if (!/^Noch nicht\. .{12,}Tipp: .{8,}/.test(tip)) bad.push(label + ' Tipp: ' + tip);
    await page.waitForTimeout(700);
    const again = t.type === 'choice' ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
    await answer(page, t, again);
    await page.waitForSelector('.gy-fb.is-miss');
  }
  const fb = await feedback(page);
  if (!/Die Lösung: /.test(fb) || !(await page.$('.gy-wrap [data-act="next"]'))) bad.push(label + ' Lösung: ' + fb);
  return bad;
}
/** je Fertigkeit und Stufe der Bauplan mit dem längsten Text (aus 250 Aufgaben) */
function laengste() {
  const { G } = require('../lib/d5-zeichen-props').load(), out = {};
  G.stations[ID].skills.forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      let best = null, max = -1;
      for (let i = 0; i < 250; i++) {
        const t = G.build(ID, s.id, lv, lv * 31 + i * 7919 + 1), len = (t.words || []).join(' ').length + t.q.length + (t.options || []).reduce((n, o) => n + o.text.length, 0);
        if (len > max) { max = len; best = t.id; }
      }
      out[s.id + lv] = best;
    }
  });
  return out;
}

module.exports = (part) => async function d5zeichen(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Zeichen-Setzer: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };

  /* ======================= Logik ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation, nur eigene Klassen', !/:hover/.test(css) && !/infinite/.test(css) && !(css.replace(/\/\*[\s\S]*?\*\//g, '').match(/\.[a-z][\w-]*(?=[^;{}]*\{)/g) || []).some((c) => !/^\.(d5-zeichen|gy-|is-|stage$)/.test(c)));
    const js = JS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed/.test(js)) bad.push('parseFloat/Math.random/toFixed');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Dialoge, kein Math.random', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = require('../lib/d5-zeichen-props')(700);
    add(`Eigenschaftsprüfung (${r.daten} Dateneinträge, ${r.count} Aufgaben): unabhängig nachgerechnet, Erklärungen je Fehlerart, Stufenregeln, Vielfalt`, !r.bad.length && r.count > 30000 && r.daten > 1900, r.bad.slice(0, 4).join(' | '));
    const page = await openStation(env);
    const b = await page.evaluate((id) => {
      const lint = LT.gym.lint(id, { n: 40 });
      const game = LT.games[id];
      return { bad: lint.bad.slice(0, 5), count: lint.count, game: game && [game.adaptive, game.rounds, game.noDemo, game.geraeteStimme, game.parent.levels.length], skills: LT.gym.stations[id].skills.map((s) => s.id) };
    }, ID);
    add('im Browser: LT.gym.lint ohne Funde; angemeldet als adaptives Spiel mit sechs Fertigkeiten', !b.bad.length && b.count >= 1900 && JSON.stringify(b.game) === JSON.stringify(['k4', 8, true, true, 8]) && JSON.stringify(b.skills) === JSON.stringify(SKILLS), JSON.stringify([b.bad, b.count, b.game, b.skills]));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (part === 'spielen') await guard('Kommas', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-nebensatz', 5, 'k:mitte:35:n');
    const t = await task(page);
    await key(page, 'ok');
    const leer = await hinweis(page);
    const falsch = t.offen.find((i) => !t.a[i]);
    await gap(page, falsch);
    const an = await gapText(page);
    await gap(page, falsch);
    const aus = await gapText(page);
    add('Kommas: ohne Zeichen nur ein Hinweis; Antippen setzt das Komma, noch einmal Antippen löscht es', /Setze zuerst/.test(leer[0]) && !leer[1] && an[falsch] === ',' && !Object.keys(aus).length, JSON.stringify([leer, an, aus]));
    const w = await wrongTwice(page, t, 'Kommas');
    const sol = await page.evaluate(() => ({ satz: document.querySelector('.d5-zeichen-text').textContent, zeigt: !!document.querySelector('.d5-zeichen-text.is-solution'), zu: [...document.querySelectorAll('.d5-zeichen-luecke')].every((n) => n.disabled), tasten: getComputedStyle(document.querySelector('.d5-zeichen-tasten')).display }));
    const want = await page.evaluate(() => { const x = LT.gym.now.task; return LT.gym.types[x.type].solutionText(x).replace(/\s/g, ''); });
    add('Kommas falsch: Erklärung und Tipp, dann die Lösung im Satz, Tasten weg, „Weiter“', !w.length && sol.zeigt && sol.zu && sol.tasten === 'none' && sol.satz.replace(/\s/g, '') === want, JSON.stringify([w, sol, want]));
    await mark(page);
    await page.waitForTimeout(150);
    await page.click('.gy-wrap [data-act="next"]');
    await nextTask(page);

    // nur ein Teil der Kommas: eigene Erklärung, die gesetzten bleiben stehen
    await play(page, ID + '-nebensatz', 5, 'k:mitte:35:n');
    const [k1, k2] = Object.keys(t.a).map(Number).sort((a, b) => a - b);
    await answer(page, t, { [k1]: ',' });
    await page.waitForSelector('.gy-fb.is-tip');
    const teil = [await feedback(page), await gapText(page)];
    await page.waitForTimeout(700);
    await gap(page, k2);
    await key(page, 'ok');
    let ok = true;
    try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 20000 }); } catch (e) { ok = false; }
    add('Kommas: eins von zweien gesetzt → „braucht zwei Kommas“, das richtige bleibt stehen, Ergänzen genügt', /zwei Kommas/.test(teil[0]) && teil[1][k1] === ',' && ok, JSON.stringify([teil, ok]));

    // „kein Komma“ ist eine Antwort
    await play(page, ID + '-aufzaehlung', 4, 'k:ohne:12:x');
    await key(page, 'ok');
    ok = true;
    try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 20000 }); } catch (e) { ok = false; }
    add('Satz ohne Komma: gleich „Fertig“ ist richtig', ok, await feedback(page).catch(() => ''));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Wörtliche Rede', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-rede', 5, 'r:h:60:x'); // „Wie … schmeckt!“, schwärmt …
    const t = await task(page);
    const ks = Object.keys(t.a).map(Number).sort((a, b) => a - b), ende = ks[1];
    await key(page, '„');
    const ohne = await hinweis(page);
    await gap(page, ks[0]);
    await key(page, '„');
    await gap(page, ende);
    for (const c of '“!,') await key(page, c); // Ausrufezeichen hinter den Anführungszeichen
    await key(page, '.');
    const voll = await hinweis(page);
    await gap(page, ks[2]);
    await key(page, '.');
    await key(page, 'ok');
    await page.waitForSelector('.gy-fb.is-tip b');
    const fb = await feedback(page), stand = await gapText(page);
    const rot = await page.$$eval('.d5-zeichen-luecke.is-bad', (l) => l.map((n) => Number(n.dataset.gap)));
    add('Rede: Zeichen ohne Lücke und ein viertes Zeichen geben nur Hinweise; „!“ außerhalb wird erklärt, nur diese Lücke ist markiert', /Lücke/.test(ohne[0]) && !ohne[1] && /drei Zeichen/.test(voll[0]) && !voll[1] && /gehört zur Rede/.test(fb) && stand[ende] === '“!,' && JSON.stringify(rot) === JSON.stringify([ende]), JSON.stringify([ohne, voll, fb, stand, rot]));
    await page.waitForTimeout(700);
    // die falsche Lücke ist schon gewählt: löschen und neu setzen
    for (let i = 0; i < 3; i++) await key(page, 'back');
    for (const c of '!“,') await key(page, c);
    await key(page, 'ok');
    let ok = true;
    try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 20000 }); } catch (e) { ok = false; }
    add('Rede: mit ⌫ verbessert, dann richtig', ok, await feedback(page).catch(() => ''));

    // Tastatur: gerade Anführungszeichen werden zu „ und “
    await play(page, ID + '-rede', 3, 'r:v:0:x');
    const v = await task(page), kv = Object.keys(v.a).map(Number).sort((a, b) => a - b);
    await gap(page, kv[0]);
    await page.keyboard.press(':');
    await page.keyboard.press('"');
    await gap(page, kv[1]);
    await page.keyboard.press(v.a[kv[1]][0]);
    await page.keyboard.press('"');
    const getippt = await gapText(page);
    await page.keyboard.press('ArrowLeft');
    const links = await page.$eval('.d5-zeichen-luecke.is-cur', (n) => Number(n.dataset.gap));
    await key(page, 'ok');
    ok = true;
    try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 20000 }); } catch (e) { ok = false; }
    add('Rede mit der Tastatur: " wird je nach Stelle „ oder “, Pfeiltasten wechseln die Lücke', ok && getippt[kv[0]] === ':„' && getippt[kv[1]] === v.a[kv[1]] && links === v.offen[v.offen.indexOf(kv[1]) - 1], JSON.stringify([getippt, v.a, links, v.offen, ok, await feedback(page).catch(() => '')]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Satzgrenzen', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-schluss', 6, 't:16:0:3:k');
    const t = await task(page), e1 = Object.keys(t.a).map(Number).sort((a, b) => a - b)[0];
    const wort = () => page.evaluate((i) => document.querySelectorAll('.d5-zeichen-wort')[i].textContent, e1);
    const vorher = await wort();
    await gap(page, e1);
    await key(page, '.');
    const nachher = await wort();
    await key(page, 'back');
    const zurueck = await wort();
    add('Satzgrenzen: nach dem Schlusszeichen wird das nächste Wort groß, nach dem Löschen wieder klein', /^[a-zäöü]/.test(vorher) && /^[A-ZÄÖÜ]/.test(nachher) && zurueck === vorher, [vorher, nachher, zurueck].join(' '));
    // Liste: nach jedem Zeichen springt die Auswahl zur nächsten leeren Lücke; unvollständig ist nur ein Hinweis
    await play(page, ID + '-schluss', 2, 's:a12,w10,r8:x');
    const l = await task(page);
    await key(page, l.a[l.offen[0]]);
    await key(page, 'ok');
    const halb = await hinweis(page);
    await key(page, l.a[l.offen[1]]);
    await key(page, l.a[l.offen[2]]);
    await key(page, 'ok');
    let ok = true;
    try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 20000 }); } catch (e) { ok = false; }
    add('Satzliste: Auswahl springt weiter, eine leere Lücke gibt nur einen Hinweis', ok && /noch leer/.test(halb[0]) && !halb[1], JSON.stringify([halb, ok]));

    // Verbessern: die unveränderte Vorgabe wird nicht als Fehler gewertet
    await play(page, ID + '-schluss', 8, 't:22:0:5:g:f991.392');
    const f = await task(page);
    const da = await gapText(page);
    await key(page, 'ok');
    const unver = await hinweis(page);
    await answer(page, f, f.solution);
    ok = true;
    try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 20000 }); } catch (e) { ok = false; }
    add('Verbessern: die Vorgabe steht in den Lücken, unverändert gibt es nur einen Hinweis, verbessert ist es richtig', JSON.stringify(da) === JSON.stringify(f.start) && /Verbessere/.test(unver[0]) && !unver[1] && ok, JSON.stringify([da, unver, ok]));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Runden', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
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
        try { await nextTask(page); } catch (e) { bad.push(`${name} ${t.id} → ${JSON.stringify(t.solution)}: ${await feedback(page)}`); break; }
      }
      if (!(await page.$('[data-test="round-end"]'))) bad.push(name + ': kein Rundenende');
    }
    add('je Fertigkeit eine Runde (Stufen 1 bis 8) durch Antippen richtig', !bad.length && types.has('choice') && types.has('d5-zeichen-setzen'), JSON.stringify([bad.slice(0, 4), Array.from(types)]));

    const auto = await page.evaluate(async ([id, skills]) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const list = [];
      window.__lv = 0; window.__id = null;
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
    const floHit = (n) => { const m = LT.ui.mascot && LT.ui.mascot(); if (!m || !n || getComputedStyle(m).visibility === 'hidden') return false; /* auf Handys blendet css/gym.css Flo aus */ const mr = R(m), fr = { left: mr.left + mr.width * 0.08, right: mr.right - mr.width * 0.12, top: mr.top + mr.height * 0.04, bottom: mr.bottom }, r = R(n); return Math.min(r.right, fr.right) - Math.max(r.left, fr.left) > 2 && Math.min(r.bottom, fr.bottom, H) - Math.max(r.top, fr.top) > 2; };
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
      $$('.gy-opt, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .d5-zeichen-text, .d5-zeichen-luecke, .d5-zeichen-tasten').forEach((n) => { chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
      // jedes Stück Text (Wort mit Lücke) liegt ganz im Kasten
      $$('.d5-zeichen-teil, .d5-zeichen-luecke').forEach((n) => { const r = R(n), k = R($('.d5-zeichen-text')); chk(!r.width || (r.left >= k.left - 0.5 && r.right <= k.right + 0.5), label + ' Text ragt aus dem Kasten ' + n.textContent); });
      // Tippflächen der Lücken wirklich 44 px breit: auch an den Rändern trifft der Finger die Lücke und nicht das Nachbarwort oder die Tasten
      $$('.d5-zeichen-luecke').forEach((n) => {
        if (!R(n).width) return;
        const st = stage(), sb2 = R(st), r0 = R(n);
        st.scrollTop = Math.max(0, st.scrollTop + r0.top + r0.height / 2 - (sb2.top + sb2.height * 0.35));
        const r = R(n), y = r.top + r.height / 2;
        [[r.left + 1.5, y], [r.right - 1.5, y], [r.left + r.width / 2, r.top + 1.5], [r.left + r.width / 2, r.bottom - 1.5]].forEach(([px, py]) => {
          const hit = document.elementFromPoint(px, py);
          chk(hit === n, label + ' Lücke ' + n.dataset.gap + ' am Rand verdeckt von ' + (hit && (hit.getAttribute('class') || hit.tagName)));
        });
      });
      stage().scrollTop = 0;
    };
  `;
  const vi = /^layout(\d)$/.test(part) ? Number(part.slice(6)) : -1;
  const layout = async (vname, vp, shot) => {
    const page = await openStation(env, vp);
    const bad = [], lang = laengste();
    const run = async (label) => { (await page.evaluate(`(async () => { ${LIB}\n await check(${JSON.stringify(label)}); return bad; })()`)).forEach((m) => bad.push(m)); };
    /* Rückmeldung im Bild und nicht von den klebenden Tasten verdeckt */
    const fbSeen = async (label) => {
      await page.waitForTimeout(120);
      const fb = await page.evaluate(() => {
        const n = document.querySelector('.gy-fb'), f = n.getBoundingClientRect(), s = document.querySelector('.stage').getBoundingClientRect();
        if (!(f.top >= s.top - 2 && (f.bottom <= s.bottom + 2 || f.top <= s.top + 24 || f.height > s.height - 24))) return [f.top, f.bottom, s.top, s.bottom].map(Math.round).join(',');
        const y = [f.top + 6, Math.min(f.bottom, s.bottom - 70) - 6].filter((v) => v > f.top && v < f.bottom);
        const hit = y.map((v) => document.elementFromPoint(f.left + f.width / 2, v)).find((h) => h && !n.contains(h) && h !== n && !h.closest('.gy-foot'));
        return hit ? 'verdeckt von ' + (hit.getAttribute('class') || hit.tagName) : '';
      });
      if (fb) bad.push(label + ': Rückmeldung nach dem Fehler nicht im Bild ' + fb);
    };
    await page.evaluate((id) => { window.__lv = 0; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id); }, ID);
    await page.waitForSelector('.gy-pick');
    await run('Auswahl');
    const done = new Set();
    for (const name of NAMES) {
      for (let lv = 1; lv <= 8; lv++) {
        const label = name + lv;
        try {
          await start(page, `${ID}-${name}`, lv, lang[`${ID}-${name}${lv}`]);
          await page.waitForSelector('.gy-card');
          if (lv === 1) await run(label + ' Karte');
          await page.click('.gy-card [data-act="start"]');
          await page.waitForSelector('.gy-wrap');
          await page.waitForTimeout(80);
          const t = await task(page);
          await run(`${label} ${t.k}`);
          // falsch bis zur Lösung: je Fertigkeit und Aufgabenart einmal, dazu immer die höchste Stufe
          const once = `${name} ${t.type} ${t.max} ${(t.marks || []).length}`;
          if (done.has(once) && lv !== 8) continue;
          done.add(once);
          await page.waitForTimeout(450);
          await answer(page, t, t.wrong);
          await page.waitForSelector('.gy-fb.is-tip b, .gy-fb.is-miss');
          await fbSeen(label);
          await run(`${label} ${t.k} nach Fehler`);
          if (await page.$('.gy-fb.is-tip')) {
            await page.waitForTimeout(700);
            const again = t.type === 'choice' ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong;
            await answer(page, t, again);
            await page.waitForSelector('.gy-fb.is-miss');
            await fbSeen(label + ' Lösung');
            await run(`${label} ${t.k} Lösung`);
          }
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n').slice(0, 3).join(' ')); }
      }
    }
    add(`Layout ${vname}: Auswahl, Karte, alle Fertigkeiten und Stufen mit dem längsten Text (vor und nach dem Fehler, mit Lösung): alles erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo oder den Tasten`,
      !bad.length, bad.length + ' Funde: ' + Array.from(new Set(bad)).slice(0, 8).join(' | '));
    if (bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(bad)).join('\n'));
    if (env.shots) await page.screenshot({ path: path.join(env.shots, `d5-zeichen-${shot}.png`) });
    await page.context().close();
  };
  if (vi >= 0) await guard('Layout ' + VIEWS[vi][0], () => layout(VIEWS[vi][0], VIEWS[vi][1], vi));
  if (vi === 0) await guard('Layout 320×568', () => layout('320×568', { width: 320, height: 568 }, '320'));
  if (vi === 4) await guard('Layout 568×320', () => layout('568×320', { width: 568, height: 320 }, '568'));

  return out;
};
