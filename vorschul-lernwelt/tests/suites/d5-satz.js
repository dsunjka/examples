/* ==========================================================================
   Station „Satzglied-Werkstatt“ (D5.2): js/games/gym/d5-satz-daten.js, d5-satz-tasks.js, d5-satz.js, css/gym-d5-satz.css.
   Teile (Jobs der Suite „gym“): logik, spielen, layout0 … layout6.

   - logik: Quelltext (kein :hover, keine endlose Animation), Eigenschaftsprüfung in Node (tests/lib/d5-satz-props.js, auch
     node tests/lint-d5-satz.js) und LT.gym.lint im Browser
   - spielen: durch Antippen und Ziehen: Wörter, Schnitte, Umstellen (Tasten und Ziehen, andere gültige Reihenfolge, ungewohnte
     Reihenfolge nur Hinweis), Benennen; falsch → Tipp → Lösung; je Fertigkeit eine ganze Runde
   - layout: sieben Größen, alle Fertigkeiten und Stufen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo

   Solange die Station nicht in index.html steht, lädt die Prüfung die Skripte und das CSS selbst in die Seite.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'd5-satz';
const NAMES = ['umstellen', 'praedikat', 'subjekt', 'objekt', 'adverbiale', 'bestimmen', 'satzart', 'nebensatz'];
const SKILLS = NAMES.map((n) => `${ID}-${n}`);
const JS = ['js/games/gym/d5-satz-daten.js', 'js/games/gym/d5-satz-tasks.js', 'js/games/gym/d5-satz.js'];
const CSS = 'css/gym-d5-satz.css';
const SETTINGS = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: kid(5, { name: 'Lea', settings: SETTINGS }) } });
  // ohne Einbindung fehlt auch die Insel „deutsch5“ (js/core/areas.js): für die Prüfung eine einfache anmelden
  await page.evaluate(() => { if (!LT.areaById('deutsch5') && !(LT.areaDefs || {}).deutsch5) LT.areaDefs.deutsch5 = Object.assign({}, LT.areaDefs.mathe5, { id: 'deutsch5', title: 'Deutsch', games: [] }); });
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
  return { type: t.type, k: t.k, q: t.q, lv: t.lv, a: t.a, start: t.start, blocks: t.blocks, units: t.units, glieder: t.glieder, solution: ty.solution(t), wrong: ty.wrong(t), text: ty.solutionText(t) };
});
const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
const reihe = (page) => page.$$eval('.d5-satz-b', (l) => l.map((n) => n.dataset.v));

/** Antwort mit echten Klicks eingeben. */
async function clicks(page, t, given) {
  const done = () => page.click('.gy-wrap [data-act="done"]');
  if (t.type === 'd5-satz-woerter' || t.type === 'd5-satz-schnitt') {
    const on = await page.$$eval('.d5-satz-w', (l, schnitt) => l.map((n) => (schnitt ? !!(n.parentNode.querySelector('.d5-satz-cut.on')) : n.classList.contains('is-sel'))), t.type === 'd5-satz-schnitt');
    const want = given.map(Number);
    // bei „genau ein Wort“ ersetzt das neue Wort das alte
    for (let i = 0; i < on.length; i++) if (on[i] !== want.includes(i) && !(t.k === 'subjunktion' || t.k === 'ns-verb')) await page.click(`.d5-satz-w[data-i="${i}"]`);
    if (t.k === 'subjunktion' || t.k === 'ns-verb') if (!on[want[0]]) await page.click(`.d5-satz-w[data-i="${want[0]}"]`);
    await done();
  } else if (t.type === 'd5-satz-umstellen') {
    if ((await reihe(page)).join() === given.join() && (await page.$('.gy-wrap [data-act="done"][disabled]'))) {
      await page.click(`.d5-satz-b[data-v="${given[0]}"]`);
      await page.click('.d5-satz-pfeil[data-dir="1"]');
      await page.click('.d5-satz-pfeil[data-dir="-1"]');
    }
    for (let i = 0; i < given.length; i++) {
      const at = (await reihe(page)).indexOf(given[i]);
      if (at === i) continue;
      const b = `.d5-satz-b[data-v="${given[i]}"]`;
      if (!(await page.$(b + '.is-cur'))) await page.click(b);
      for (let k = at; k > i; k--) await page.click('.d5-satz-pfeil[data-dir="-1"]');
    }
    await done();
  } else if (t.type === 'd5-satz-namen') {
    for (const v of Object.keys(given)) { await page.click(`.d5-satz-g[data-v="${v}"]`); await page.click(`.d5-satz-n[data-n="${given[v]}"]`); }
    await done();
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
  } else throw new Error('unbekannter Typ ' + t.type);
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

/** Block mit dem Finger/der Maus auf den Platz eines anderen ziehen */
async function ziehe(page, v, auf) {
  // erst messen, wenn das Einblenden des Bildschirms vorbei ist
  await page.waitForFunction(() => { const y = document.querySelector('.d5-satz-b').getBoundingClientRect().top, alt = window.__y; window.__y = y; return alt === y && !document.querySelector('.k4-settling'); }, null, { polling: 120, timeout: 8000 });
  const r = await page.evaluate(([a, b]) => [a, b].map((x) => { const y = document.querySelector(`.d5-satz-b[data-v="${x}"]`).getBoundingClientRect(); return [y.left + y.width / 2, y.top + y.height / 2, y.width]; }), [v, auf]);
  await page.mouse.move(r[0][0], r[0][1]);
  await page.mouse.down();
  await page.mouse.move((r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2, { steps: 6 });
  await page.mouse.move(r[1][0] - r[1][2] / 2 + 4, r[1][1], { steps: 8 });
  // stehen die Blöcke in mehreren Zeilen, rückt die Zeile beim Ziehen neu zusammen: wie ein Kind dem Zielblock hinterherziehen, bis der Block davor liegt
  for (let i = 0; i < 3; i++) {
    const z = await page.evaluate(([x, y]) => { const l = [...document.querySelectorAll('.d5-satz-b')], n = l.find((k) => k.dataset.v === y), g = n.getBoundingClientRect(); return l.findIndex((k) => k.dataset.v === x) < l.indexOf(n) ? null : [g.left + 4, g.top + g.height / 2]; }, [v, auf]);
    if (!z) break;
    await page.mouse.move(z[0], z[1], { steps: 6 });
  }
  await page.mouse.up();
  await page.waitForTimeout(60);
}

module.exports = (part) => async function d5satz(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Satzglied-Werkstatt: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };
  const okay = async (page) => { try { await page.waitForSelector('.gy-fb.is-ok', { timeout: 6000 }); return ''; } catch (e) { return await feedback(page); } };

  /* ======================= Logik ======================= */
  if (part === 'logik') await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation, nur eigene Klassen neben denen des Rahmens', !/:hover/.test(css) && !/infinite/.test(css) && (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/\.[a-z][\w-]*/g) || []).every((c) => /^\.(d5-satz-|gy-|is-|on$|game-d5-satz$|game-screen$|stage$)/.test(c)));
    const js = JS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind (ältere iPads)');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed|new Date|Date\.now/.test(js)) bad.push('parseFloat/Math.random/toFixed/Date');
    if (/\.at\(|replaceAll|structuredClone|Object\.groupBy|\.toSorted/.test(js)) bad.push('neue Sprachmittel (ältere iPads)');
    add('Quelltext: kein Lookbehind, keine Dialoge, kein Math.random, keine Uhr, keine neuen Sprachmittel', !bad.length, bad.join(', '));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = require('../lib/d5-satz-props')(600);
    add(`Eigenschaftsprüfung (${r.saetze} mögliche Sätze, ${r.count} Aufgaben, ${r.folgen} Reihenfolgen): eigener Satzprüfer, Erklärungen je Fehlerart, Stufenregeln, Vielfalt`, !r.bad.length && r.count > 35000 && r.saetze > 7000, r.bad.slice(0, 4).join(' | '));
    const page = await openStation(env);
    const b = await page.evaluate((id) => {
      const lint = LT.gym.lint(id, { n: 60 });
      const game = LT.games[id];
      return { bad: lint.bad.slice(0, 5), count: lint.count, game: game && [game.adaptive, game.rounds, game.noDemo, game.geraeteStimme, game.parent.levels.length], skills: LT.gym.stations[id].skills.map((s) => s.id) };
    }, ID);
    add('im Browser: LT.gym.lint ohne Funde; angemeldet als adaptives Spiel mit acht Fertigkeiten', !b.bad.length && b.count > 3000 && JSON.stringify(b.game) === JSON.stringify(['k4', 8, true, true, 8]) && JSON.stringify(b.skills) === JSON.stringify(SKILLS), JSON.stringify([b.bad, b.count, b.game, b.skills]));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (part === 'spielen' && (!process.env.TEIL || process.env.TEIL.includes('W'))) await guard('Wörter', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-praedikat', 3);
    let t = await task(page);
    await page.waitForTimeout(500);
    const gesperrt = !!(await page.$('[data-act="done"][disabled]'));
    // nur die gebeugte Verbform: Erklärung zum zweiten Teil
    await page.click(`.d5-satz-w[data-i="${t.a[0]}"]`);
    await page.click('[data-act="done"]');
    await page.waitForSelector('.gy-fb.is-tip');
    const fb = await feedback(page);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    const r1 = await okay(page);
    add('Prädikat: „Fertig“ erst nach dem Antippen; ein Teil allein → Hinweis auf das mehrteilige Prädikat; dann richtig', gesperrt && /mehrteilig/.test(fb) && !r1, JSON.stringify([gesperrt, fb, r1]));
    await play(page, ID + '-subjekt', 5);
    t = await task(page);
    await page.waitForTimeout(500);
    const w = await wrongTwice(page, t, 'Subjekt');
    const gruen = await page.$$eval('.d5-satz-w.is-right', (l) => l.map((n) => Number(n.dataset.i)));
    const weg = await page.$$eval('.gy-wrap .gy-go', (l) => l.every((n) => !n.getClientRects().length));
    add('Subjekt falsch: Tipp, dann Lösung im Satz markiert, „Fertig“ weg, „Weiter“', !w.length && gruen.join() === t.a.join() && weg, JSON.stringify([w, gruen, t.a, weg]));
    await page.context().close();
  });

  if (part === 'spielen' && (!process.env.TEIL || process.env.TEIL.includes('S'))) await guard('Schneiden', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-umstellen', 7);
    const t = await task(page);
    await page.waitForTimeout(500);
    // Schnitt setzen und wieder wegnehmen, dann alle löschen
    await page.click('.d5-satz-w[data-i="1"]');
    const an = await page.$$eval('.d5-satz-cut.on', (l) => l.length);
    await page.click('.d5-satz-w[data-i="1"]');
    const aus = await page.$$eval('.d5-satz-cut.on', (l) => l.length);
    await page.click('.d5-satz-w[data-i="0"]');
    const hinweis = await page.evaluate(() => [document.querySelector('.gy-fb').textContent, document.querySelectorAll('.d5-satz-cut.on').length]);
    await page.click('.d5-satz-w[data-i="2"]');
    await page.click('[data-act="leer"]');
    const leer = await page.$$eval('.d5-satz-cut.on', (l) => l.length);
    await answer(page, t, t.solution.slice(1));
    await page.waitForSelector('.gy-fb.is-tip');
    const fb = await feedback(page), bleibt = await page.$$eval('.d5-satz-cut.on', (l) => l.length);
    await page.waitForTimeout(700);
    await answer(page, t, t.solution);
    const r = await okay(page);
    add('Zerschneiden: Schnitt an/aus, vor dem ersten Wort nur Hinweis, alle weg; fehlender Schnitt erklärt, Schnitte bleiben stehen, dann richtig',
      an === 1 && aus === 0 && /ersten Wort/.test(hinweis[0]) && hinweis[1] === 0 && leer === 0 && /fehlt/.test(fb) && bleibt === t.solution.length - 1 && !r, JSON.stringify([an, aus, hinweis, leer, fb, bleibt, r]));
    await page.context().close();
  });

  if (part === 'spielen' && (!process.env.TEIL || process.env.TEIL.includes('U'))) await guard('Umstellen', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    const bad = [];
    for (const lv of [2, 4, 6, 8]) {
      await play(page, ID + '-umstellen', lv);
      const t = await task(page);
      await page.waitForTimeout(500);
      if (!(await page.$('[data-act="done"][disabled]'))) bad.push(`Stufe ${lv}: „Fertig“ vor dem ersten Schieben nicht gesperrt`);
      await answer(page, t, t.solution);
      const r = await okay(page);
      if (r) bad.push(`Stufe ${lv} „${t.text}“: ${r}`);
    }
    add('Umstellen: Stufen 2, 4, 6, 8 mit Antippen und Pfeilen richtig gelöst', !bad.length, bad.join(' | '));

    // jede zulässige Reihenfolge gilt; ungewohnte erst Hinweis, beim zweiten „Fertig“ angenommen
    let wahl = {};
    for (let i = 0; i < 20 && !wahl.komisch; i++) {
      await play(page, ID + '-umstellen', 6);
      wahl = await page.evaluate(() => {
        const t = LT.gym.now.task, S = LT.gym.d5satz, ids = t.blocks.map((b) => b.v), o = { gut: null, komisch: null };
        const rec = (l, rest) => { if (!rest.length) { if (S.pruefeFolge(t, l).ok) { if (S.ungewohnt(t, l)) o.komisch = o.komisch || l; else if (l.join() !== t.a.join()) o.gut = o.gut || l; } return; } rest.forEach((x) => rec(l.concat(x), rest.filter((y) => y !== x))); };
        rec([], ids);
        return o;
      });
    }
    const t = await task(page);
    await page.waitForTimeout(500);
    if (wahl.komisch) {
      await answer(page, t, wahl.komisch);
      const h = await page.evaluate(() => [document.querySelector('.gy-fb').textContent, !!document.querySelector('.gy-wrap.is-miss')]);
      await page.click('[data-act="done"]');
      const r = await okay(page);
      add('Umstellen: mögliche, aber ungewohnte Reihenfolge bekommt erst einen Hinweis und wird dann angenommen', /ungewohnt/.test(h[0]) && !h[1] && !r, JSON.stringify([wahl.komisch, h, r]));
    } else add('Umstellen: mögliche, aber ungewohnte Reihenfolge gefunden', false, t.text);
    let gefunden = false;
    for (let i = 0; i < 12 && !gefunden; i++) {
      await play(page, ID + '-umstellen', 6);
      const gut = await page.evaluate(() => { const x = LT.gym.now.task, S = LT.gym.d5satz; let g = null; const rec = (l, rest) => { if (g) return; if (!rest.length) { if (l.join() !== x.a.join() && S.pruefeFolge(x, l).ok && !S.ungewohnt(x, l)) g = l; return; } rest.forEach((y) => rec(l.concat(y), rest.filter((z) => z !== y))); }; rec([], x.blocks.map((b) => b.v)); return g; });
      if (!gut) continue;
      gefunden = true;
      const x = await task(page);
      await page.waitForTimeout(500);
      await answer(page, x, gut);
      const r = await okay(page);
      add('Umstellen: eine andere richtige Reihenfolge als die gespeicherte gilt sofort', !r, JSON.stringify([x.a, gut, r]));
    }
    if (!gefunden) add('Umstellen: andere richtige Reihenfolge gefunden', false);

    // Partizip vorn: „Vergessen hatte Nora die Noten.“ ist möglich
    const vf = await page.evaluate(() => {
      const S = LT.gym.d5satz, t = { form: 'aussage', nichtVorn: 'a', blocks: [['a', 'Nora', 'S'], ['b', 'hatte', 'P'], ['c', 'die Noten', 'A'], ['d', 'vergessen', 'Q']].map(([v, text, r]) => ({ v, text, r })) };
      const u = { form: 'aussage', blocks: [['a', 'der Lehrer', 'S'], ['b', 'sammelt', 'P'], ['c', 'die Hefte', 'A'], ['d', 'ein', 'Q']].map(([v, text, r]) => ({ v, text, r })) };
      return [S.pruefeFolge(t, ['d', 'b', 'a', 'c']).ok, !!S.ungewohnt(t, ['d', 'b', 'a', 'c']), S.pruefeFolge(u, ['d', 'b', 'a', 'c']).ok];
    });
    add('Umstellen: Partizip am Satzanfang gilt (nach dem Hinweis), eine abgetrennte Vorsilbe nicht', vf.join() === 'true,true,false', vf.join());

    // Ziehen: Block an den Anfang
    await play(page, ID + '-umstellen', 2, 'vorn');
    const z = await task(page), v = z.solution[0];
    await page.waitForTimeout(500);
    await ziehe(page, v, z.start[0]);
    const nach = await reihe(page);
    const satz = await page.$eval('.d5-satz-satz', (n) => n.textContent);
    await page.click('[data-act="done"]');
    await page.waitForSelector('.gy-fb.is-tip');
    const fb = await feedback(page);
    await page.waitForTimeout(700);
    await answer(page, z, z.solution);
    const r = await okay(page);
    add('Umstellen: mit dem Finger ziehen; steht das Verb dann an dritter Stelle, kommt genau diese Erklärung', nach[0] === v && satz[0] === satz[0].toUpperCase() && /Satzglieder/.test(fb) && /gebeugte Verbform/.test(fb) && !r, JSON.stringify([v, nach, satz, fb, r]));
    await page.context().close();
  });

  if (part === 'spielen' && (!process.env.TEIL || process.env.TEIL.includes('F'))) await guard('Finger', async () => {
    // echte Berührung (nicht die Maus): der Browser darf das Ziehen nicht als Scrollen abbrechen
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-umstellen', 2, 'vorn');
    const t = await task(page), v = t.solution[0];
    await page.waitForFunction(() => { const y = document.querySelector('.d5-satz-b').getBoundingClientRect().top, alt = window.__y; window.__y = y; return alt === y && !document.querySelector('.k4-settling'); }, null, { polling: 120, timeout: 8000 });
    const r = await page.evaluate(([a, b]) => [a, b].map((x) => { const y = document.querySelector(`.d5-satz-b[data-v="${x}"]`).getBoundingClientRect(); return [y.left + y.width / 2, y.top + y.height / 2, y.width]; }), [v, t.start[0]]);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const zx = r[1][0] - r[1][2] / 2 + 4, zy = r[1][1];
    await touch('touchStart', r[0][0], r[0][1]);
    for (let i = 1; i <= 12; i++) await touch('touchMove', r[0][0] + ((zx - r[0][0]) * i) / 12, r[0][1] + ((zy - r[0][1]) * i) / 12);
    await touch('touchEnd');
    await page.waitForTimeout(100);
    const nach = await reihe(page);
    const css = await page.$eval('.d5-satz-b', (n) => getComputedStyle(n).touchAction);
    add('Umstellen: Ziehen mit einer echten Berührung schiebt das Satzglied an den Anfang', nach[0] === v && css === 'none', JSON.stringify([v, t.start, nach, css]));
    await page.context().close();
  });

  if (part === 'spielen' && (!process.env.TEIL || process.env.TEIL.includes('B'))) await guard('Benennen', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    await play(page, ID + '-bestimmen', 6);
    const t = await task(page);
    await page.waitForTimeout(500);
    const w = await wrongTwice(page, t, 'Benennen');
    const sol = await page.evaluate(() => { const x = LT.gym.now.task; return [...document.querySelectorAll('.d5-satz-g[data-v]')].every((n) => n.classList.contains('d5-satz-r' + x.a[n.dataset.v]) && n.querySelector('.d5-satz-name').textContent === x.namen.find((y) => y.v === x.a[n.dataset.v]).text); });
    add('Benennen falsch: Tipp, dann alle Namen und Farben der Lösung', !w.length && sol, JSON.stringify([w, sol]));
    await page.context().close();
  });

  if (part === 'spielen' && (!process.env.TEIL || process.env.TEIL.includes('R'))) await guard('Runden', async () => {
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
        try { await nextTask(page); } catch (e) { bad.push(`${name} „${t.q}“ → ${JSON.stringify(t.solution)}: ${await feedback(page)}`); break; }
      }
      if (!(await page.$('[data-test="round-end"]'))) bad.push(name + ': kein Rundenende');
    }
    add('je Fertigkeit eine Runde (Stufen 1 bis 8) durch Antippen richtig: alle Aufgabentypen', !bad.length && ['choice', 'match', 'd5-satz-woerter', 'd5-satz-schnitt', 'd5-satz-umstellen', 'd5-satz-namen'].every((x) => types.has(x)), JSON.stringify([bad.slice(0, 4), Array.from(types)]));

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
    // auf Handys blendet css/gym.css Flo während der Aufgaben aus: dann kann er nichts verdecken
    const floHit = (n) => { const m = LT.ui.mascot && LT.ui.mascot(); if (!m || !n || getComputedStyle(m).visibility === 'hidden') return false; const mr = R(m), fr = { left: mr.left + mr.width * 0.08, right: mr.right - mr.width * 0.12, top: mr.top + mr.height * 0.04, bottom: mr.bottom }, r = R(n); return Math.min(r.right, fr.right) - Math.max(r.left, fr.left) > 2 && Math.min(r.bottom, fr.bottom, H) - Math.max(r.top, fr.top) > 2; };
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
      $$('.gy-opt, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-card, .gy-fb, .k4-chip, .gy-q, .k4-skill, .d5-satz-text, .d5-satz-w, .d5-satz-row, .d5-satz-b, .d5-satz-satz, .d5-satz-gl, .d5-satz-g, .d5-satz-pal, .d5-satz-n').forEach((n) => { chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + n.className + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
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
    await page.evaluate(() => { window.__lv = 0; LT.ui.gateReset(); LT.app.screen = null; LT.test.start('d5-satz'); });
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
          if (done.has(key) && !(lv === 8 && /^d5-satz/.test(t.type))) continue;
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
    add(`Layout ${vname}: Auswahl, Karte, alle Fertigkeiten und Stufen (vor und nach dem Fehler, mit Lösung): alles erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo`,
      !bad.length, bad.length + ' Funde: ' + Array.from(new Set(bad)).slice(0, 8).join(' | '));
    if (bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(bad)).join('\n'));
    if (env.shots) await page.screenshot({ path: path.join(env.shots, `d5-satz-${vi}.png`) });
    await page.context().close();
  });

  return out;
};
