/* ==========================================================================
   Station „Größen-Markt 5“ (js/games/gym/m5-groessen*.js, css/gym-m5-groessen.css). Teile: logik, spielen, layout.
   - logik: Quelltext, Eigenschaftstests über viele Aufgaben in Node (tests/lib/m5-groessen-props.js, mit dem unabhängigen Löser),
     im Browser noch einmal LT.gym.lint und die Zeichnungen (alle Schriften innerhalb des Bildes).
   - spielen: jede Fertigkeit, jede Stufe einmal durch echte Klicks; eingegeben wird, was der unabhängige Löser errechnet.
     Dazu die Tabelle: nur falsche Felder werden geleert, andere Zwischenzeile gilt, Lösung wird eingetragen.
   - layout: sieben Größen, jede Aufgabenart jeder Stufe (je die längste aus 120 Startwerten), vor und nach dem Fehler.
   Ist die Station noch nicht in index.html eingebunden, lädt die Prüfung ihre Dateien selbst nach.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const S = require('../lib/gym-spiel');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/m5-groessen-props');

const ROOT = path.resolve(__dirname, '..', '..');
const ID = 'm5-groessen';
const SETTINGS = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const profile = () => kid(5, { name: 'Lea', settings: SETTINGS });
const APP = ['js/games/gym/m5-groessen-ui.js', 'js/games/gym/m5-groessen.js'];
const CSS = 'css/gym-m5-groessen.css';

async function openStation(env, viewport) {
  const page = await open(env, { picked: true, viewport, local: { profile: profile() } });
  if (!(await page.evaluate((id) => !!LT.gym.stations[id], ID))) {
    await page.evaluate(() => { if (!LT.areaDefs.mathe5) LT.areaDefs.mathe5 = Object.assign({}, LT.areaDefs.mathe4, { id: 'mathe5', grade: 5, stages: ['klasse5'], title: 'Mathe 5' }); });
    await page.addStyleTag({ path: path.join(ROOT, CSS) });
    for (const f of APP) await page.addScriptTag({ path: path.join(ROOT, f) });
  }
  await page.addScriptTag({ path: path.join(ROOT, 'tests/lib/m5-groessen-loeser.js') });
  // Stufe und Startwert von außen festlegen (window.__lv, window.__seed)
  await page.evaluate((id) => {
    LT.gym.stations[id].skills.forEach((s) => { const g = s.gen; s.gen = (lv, R, fix) => g(window.__lv || lv, window.__seed ? LT.gym.rng(window.__seed) : R, fix); });
  }, ID);
  return S.einbauen(page, { konstanten: { ID }, funktionen: { start, go, task, clicks } });
}
async function start(page, skill, lv, seed) {
  await page.evaluate(([id, l, s]) => { window.__lv = l; window.__seed = s; LT.gym.now = null; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id); }, [ID, lv, seed || 0]);
  await page.waitForSelector('.gy-pick');
  await page.click(`.k4-skill[data-skill="${skill}"]`);
  await page.waitForSelector('.gy-card');
}
const go = async (page) => { await page.click('.gy-card [data-act="start"]'); await page.waitForSelector('.gy-wrap'); };
/** Aufgabe mit der Lösung des unabhängigen Lösers (solved) und einer falschen Antwort */
const task = (page) => page.evaluate((id) => {
  const t = LT.gym.now.task, s = LT.gym.stations[id].skills.find((x) => x.id === t.skill);
  const solved = s.solve(t);
  // bei Zahlen eine Antwort, die sich tippen lässt (kein Bruch) und sicher falsch ist
  const off = t.fields ? solved.map(() => '99999') : '999999' + (t.units ? ' ' + t.units[0] : '');
  return { type: t.type, q: t.q, k: t.k, solved, solution: LT.gym.types[t.type].solution(t), wrong: t.type === 'input' ? off : LT.gym.types[t.type].wrong(t), multi: Array.isArray(t.a) };
}, ID);

async function clicks(page, t, given) {
  const q = (s) => String(s).replace(/(["\\])/g, '\\$1');
  const done = () => page.click('.gy-wrap [data-act="done"]');
  const typeField = async (field, text) => {
    await page.click(field);
    while (await page.$(field + '.filled')) await page.click('.gy-key[data-key="back"]');
    const [num, unit] = String(text).split(/ (?=[A-Za-z€])/);
    for (const c of num) await page.click(`.gy-key[data-key="${c === ',' ? 'comma' : c}"]`);
    if (unit) await page.click(`.gy-unit[data-unit="${q(unit)}"]`);
  };
  if (t.type === 'choice') {
    if (Array.isArray(given)) {
      const on = await page.$$eval('.gy-wrap .gy-opt', (l) => l.map((n) => [n.dataset.v, n.classList.contains('is-sel')]));
      const want = given.map(String);
      for (const [v, is] of on) if (is !== want.includes(v)) await page.click(`.gy-opt[data-v="${q(v)}"]`);
      await done();
    } else await page.click(`.gy-opt[data-v="${q(given)}"]`);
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
  } else if (t.type === 'cloze') {
    for (let i = 0; i < given.length; i++) { await page.click(`.gy-gap[data-gap="${i}"]`); await page.click(`.gy-chipbtn[data-v="${q(given[i])}"]`); }
    await done();
  } else if (t.type === 'input' || t.type === 'gm5-tabelle') {
    const list = [].concat(given);
    for (let i = 0; i < list.length; i++) await typeField(`.gy-field[data-field="${i}"]`, list[i]);
    await page.click('.gy-key[data-key="ok"]');
  } else throw new Error('Typ ' + t.type);
}
const answer = S.antworten(clicks); // je Aufgabentyp zuerst echte Klicks, danach im Browser

module.exports = (part) => async function gymGroessen(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Größen-Markt 5: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 4).join(' ')); } };
  answer.neu();
  const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

  if (part === 'logik') await guard('Quelltext', async () => {
    const css = read(CSS);
    add('CSS: kein :hover, keine endlose Animation', !/:hover/.test(css) && !/infinite/.test(css));
    const js = APP.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/ .*$/gm, '$1');
    const bad = [];
    if (/\(\?<[=!]/.test(js)) bad.push('Lookbehind');
    if (/\b\d+n\b/.test(js.replace(/'[^'\n]*'/g, ''))) bad.push('BigInt-Literal');
    if (/\b(confirm|alert|prompt)\(/.test(js)) bad.push('Dialog');
    if (/parseFloat|Math\.random|toFixed|new Date|Date\.now/.test(js)) bad.push('parseFloat/Math.random/toFixed/Date');
    if (/\bLT\.(voice|audio)\b|speech\.say/.test(js)) bad.push('eigene Sprachausgabe');
    add('Quelltext: kein Lookbehind, keine BigInt-Literale, keine Dialoge, kein eigener Zufall, keine eigene Sprachausgabe', !bad.length, bad.join(', '));
    const html = read('index.html'), sw = read('sw.js');
    const refs = [CSS, ...APP].filter((f) => html.includes(`"${f}"`));
    const at = APP.map((f) => html.indexOf(`<script charset="utf-8" src="${f}"></script>`));
    add('Einbindung: entweder noch gar nicht oder vollständig (CSS, beide Dateien nach _rahmen.js, alle drei in sw.js)',
      !refs.length || (refs.length === 3 && at[0] > html.indexOf('js/games/gym/_rahmen.js') && at[1] > at[0] && [CSS, ...APP].every((f) => sw.includes(f))), JSON.stringify([refs, at]));
  });

  if (part === 'logik') await guard('Eigenschaften', async () => {
    const r = props.run({ n: 400 });
    add(`${r.checked} Aufgaben (7 Fertigkeiten × 8 Stufen): gültig, wiederholbar, der unabhängige Löser kommt auf eine angenommene Antwort, ${r.traps} falsche Antworten abgelehnt und erklärt`, !r.bad.length && r.checked === 7 * 8 * 400, r.bad.slice(0, 4).join(' | '));
  });

  if (part === 'logik') await guard('Browser', async () => {
    const page = await openStation(env);
    const r = await page.evaluate((id) => {
      const G = LT.gym, def = G.stations[id];
      const lint = G.lint(id, { n: 30 });
      const info = def.skills.map((s) => { const i = LT.k4.skillInfo(s.id); return !!i && i.game === id; });
      // Zeichnungen: jede Schrift liegt im Bild, keine zwei Schriften übereinander
      const host = document.createElement('div');
      host.style.cssText = 'position:absolute;left:0;top:0;width:360px';
      document.body.appendChild(host);
      const bad = [];
      let pics = 0;
      def.skills.forEach((s) => {
        for (let lv = 1; lv <= 8; lv++) {
          for (let i = 0; i < 60; i++) {
            const t = G.build(def, s.id, lv, 11 + i * 977 + lv);
            if (!t || !t.pic) continue;
            pics++;
            host.innerHTML = t.pic;
            const svg = host.querySelector('svg'), vb = svg.viewBox.baseVal;
            const boxes = Array.from(svg.querySelectorAll('text')).map((n) => { const b = n.getBBox(); return { x: b.x, y: b.y, r: b.x + b.width, b: b.y + b.height, s: n.textContent }; });
            boxes.forEach((b, k) => {
              if (b.x < -1 || b.y < -3 || b.r > vb.width + 1 || b.b > vb.height + 3) bad.push(`${s.id} ${lv}: „${b.s}“ ragt aus dem Bild`);
              boxes.slice(k + 1).forEach((c) => { if (Math.min(b.r, c.r) - Math.max(b.x, c.x) > 2 && Math.min(b.b, c.b) - Math.max(b.y, c.y) > 4) bad.push(`${s.id} ${lv}: „${b.s}“ und „${c.s}“ überlappen`); });
            });
          }
        }
      });
      host.remove();
      return { lint: lint.bad.slice(0, 4), count: lint.count, game: LT.games[id] && [LT.games[id].rounds, LT.games[id].geraeteStimme, LT.games[id].area], info, pics, bad: Array.from(new Set(bad)).slice(0, 6) };
    }, ID);
    add('im Browser: LT.gym.lint mit dem unabhängigen Löser ohne Befund', !r.lint.length && r.count >= 7 * 8 * 30, JSON.stringify([r.count, r.lint]));
    add('angemeldet in mathe5 mit sieben Fertigkeiten, acht Aufgaben je Runde, Gerätestimme', JSON.stringify(r.game) === JSON.stringify([8, true, 'mathe5']) && r.info.length === 7 && r.info.every(Boolean), JSON.stringify([r.game, r.info]));
    add(`Zeichnungen (${r.pics}): Schrift im Bild, nichts übereinander`, r.pics > 100 && !r.bad.length, r.bad.join(' | '));
    await page.context().close();
  });

  if (part === 'spielen') await guard('Spielen', async () => {
    const page = await openStation(env, { width: 390, height: 844 });
    const skills = await page.evaluate((id) => LT.gym.stations[id].skills.map((s) => s.id), ID);
    for (const skill of skills) {
      const bad = [];
      for (let lv = 1; lv <= 8; lv++) {
        try {
          await S.ruf(page, 'start', skill, lv);
          await S.ruf(page, 'go');
          const t = await task(page);
          await answer(page, t, t.solved);
          const fb = await S.urteil(page);
          if (!/is-ok/.test(fb)) bad.push(`${lv} „${t.q}“ ${JSON.stringify(t.solved)} → ${fb}`);
        } catch (e) { bad.push(lv + ': ' + String(e.message || e).split('\n')[0]); }
      }
      add(`${skill.slice(ID.length + 1)}: Stufe 1 bis 8 durch Antippen mit der Antwort des unabhängigen Lösers richtig`, !bad.length, bad.slice(0, 3).join(' | '));
    }

    // Tabelle: Fehler in einem Feld → nur dieses wird geleert; dann Lösung mit „Weiter“
    const skill = ID + '-dreisatz';
    await start(page, skill, 4, 4711);
    await go(page);
    const t = await task(page);
    const wrong = t.solution.slice(); wrong[wrong.length - 1] = String(Number(wrong[wrong.length - 1]) + 1);
    await page.waitForTimeout(350);
    await answer(page, t, wrong);
    await page.waitForSelector('.gy-fb.is-tip');
    const filled = await page.$$eval('.gm5-tab .gy-field', (l) => l.map((n) => n.classList.contains('filled')));
    await S.zweiterVersuch(page);
    await answer(page, t, wrong);
    await page.waitForSelector('.gy-fb.is-miss');
    const sol = await page.evaluate(() => ({ fields: [...document.querySelectorAll('.gm5-tab .gy-field-val')].map((n) => n.textContent.replace(/\./g, '')), marked: !!document.querySelector('.gm5-tab.is-solution'), pad: getComputedStyle(document.querySelector('.gy-pad')).display, next: !!document.querySelector('.gy-wrap [data-act="next"]') }));
    add('Tabelle: nach einem Fehler bleiben die richtigen Felder stehen; beim zweiten steht die Lösung in der Tabelle, „Weiter“ erscheint',
      filled.filter((x) => !x).length === 1 && !filled[filled.length - 1] && JSON.stringify(sol.fields) === JSON.stringify(t.solution) && sol.marked && sol.pad === 'none' && sol.next, JSON.stringify([filled, sol, t.solution]));
    // freie Zwischenzeile: eine andere gültige Zahl als die hinterlegte wird angenommen
    const found = await page.evaluate((id) => {
      window.__lv = 0; window.__seed = 0;
      const def = LT.gym.stations[id], sk = def.skills.find((k) => k.id === id + '-dreisatz');
      for (let s = 1; s < 400; s++) { const x = LT.gym.build(def, id + '-dreisatz', 5, s); if (JSON.stringify(sk.solve(x)) !== JSON.stringify(LT.gym.types[x.type].solution(x))) return s; }
      return null;
    }, ID);
    let other = 'keine Aufgabe gefunden';
    if (found) {
      await start(page, skill, 5, found);
      await go(page);
      const u = await task(page);
      await page.waitForTimeout(350);
      await answer(page, u, u.solved);
      other = await S.urteil(page);
    }
    add('freie Zwischenzeile: auch eine andere passende Zahl gilt', /is-ok/.test(other), other);

    // wie die Suite „games“ spielt: ganze Runden je Stufe mit markiertem Knopf oder Löser (w.auto, auch die Tabelle)
    const auto = await page.evaluate(async (id) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const res = [];
      window.__seed = 0;
      for (let lv = 1; lv <= 8; lv++) {
        window.__lv = lv;
        LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id, lv);
        const t0 = Date.now(), seen = new Set();
        while (Date.now() - t0 < 40000 * (window.__tempo || 1) && !LT.test.state().ended) {
          const st = LT.test.state();
          const n = st.hasMark && document.querySelector('[data-test-correct]');
          if (n) n.click(); else if (st.hasSolver) LT.test.solve();
          if (LT.gym.now && LT.gym.now.task && document.querySelector('.gy-wrap')) seen.add(LT.gym.now.task.type);
          await sleep(25);
        }
        res.push([LT.test.state().ended, Array.from(seen).join(' ')]);
      }
      return res;
    }, ID);
    add('Testmodus wie bei den anderen Spielen: je Stufe eine ganze Runde bis zum Ende, auch mit Tabellen', auto.every((x) => x[0]) && auto.some((x) => x[1].includes('gm5-tabelle')), JSON.stringify(auto));
    await page.context().close();
  });

  if (part === 'layout') await guard('Layout', async () => {
    const page = await openStation(env, S.VIEWS[0][1]);
    // je Fertigkeit, Stufe und Art die „größte“ Aufgabe aus 120 Startwerten
    const list = await page.evaluate((id) => {
      const def = LT.gym.stations[id], best = {};
      const size = (t) => t.q.length + JSON.stringify([t.options, t.items, t.left, t.rows, t.head, t.text] || '').length + (t.fields ? 50 : 0);
      def.skills.forEach((s) => {
        for (let lv = 1; lv <= 8; lv++) {
          for (let i = 1; i <= 120; i++) {
            const seed = i * 7919 + lv;
            const t = LT.gym.build(def, s.id, lv, seed);
            const key = s.id + '|' + lv + '|' + t.type + ':' + t.k;
            if (!best[key] || size(t) > best[key].size) best[key] = { skill: s.id, lv, seed, kind: t.k, size: size(t) };
          }
        }
      });
      return Object.values(best);
    }, ID);
    const karten = new Set();
    const stellen = list.map((e) => { const karte = e.lv === 1 && !karten.has(e.skill); if (karte) karten.add(e.skill); return { label: `${e.skill.slice(ID.length + 1)}${e.lv} ${e.kind}`, start: [e.skill, e.lv, e.seed], karte }; });
    await S.layout(page, {
      id: ID, stellen, fehler: () => true,
      mass: {
        css: CSS, malen: !!env.shots, endlos: true, nurSichtbar: true,
        knoepfe: '.stage button, .stage input',
        ueberlauf: '.gy-opt, .gy-tile, .gy-slot, .gy-row, .gy-key, .gy-chipbtn, .gy-field, .gy-field-row, .gy-gap, .gy-card, .gy-cloze, .gy-fb, .k4-chip, .gy-q, .k4-skill, .gm5-tab th, .gm5-tab td',
        extra: ({ $$, R, chk, box, W }) => $$('.gm5-tabwrap, .gm5-tab').forEach((n) => chk(R(n).left >= -1 && R(n).right <= W + 1, 'Tabelle seitlich abgeschnitten ' + box(n))),
      },
    }, (groesse, ok, grund) => add(`Layout ${groesse}: Auswahl, Karten, ${list.length} Aufgabenarten (vor und nach dem Fehler, mit Lösung): erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo`, ok, grund));
    await page.context().close();
  });

  return out;
};
