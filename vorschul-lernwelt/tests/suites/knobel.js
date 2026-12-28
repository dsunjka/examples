/* ==========================================================================
   Klasse 4 – Knobel-Labor (js/games/klasse4/knobel-svg.js, knobel-tasks.js, knobel-labor.js, css/k4-knobel.css, js/world3d/islands/knobel.js).
   Teil der Suite „klasse4“ (Jobs „knobel-logik“, „knobel-spielen“, „knobel-welt“, „knobel-layout0“ … „knobel-layout6“):
   node tests/smoke.js --suite=klasse4 --job=knobel-logik

   - Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt-Literal,
     Einbindung in index.html (Reihenfolge, charset, Stylesheet, 3D nach mathe4.js), sw.js liest index.html (CACHE-Muster)
   - Anmeldung (Bereich, Stufe, Lernstufen-Filter, Art, sechs Fertigkeiten im gemeinsamen Verzeichnis, Elterntext, Stufentexte, Abzeichen)
   - Eigenschaftstests (tests/lib/knobel-props.js, auch tests/lint-knobel.js): je Fertigkeit und Stufe 140 Aufgaben (8 × 140 = 1120 je Fertigkeit): Lint, genau eine
     richtige Antwort, Löser (aus dem Text und der Zeichnung) = Lösung, zweiter unabhängiger Weg (eigene Satzdeutung, exakte Brüche, eigene Regelmenge, andere Schleifen),
     Wiederaufbau, falsche Antworten abgelehnt, Schwierigkeit steigt (Spearman ≥ 0,75, kein Rückgang > 1), Lücken, Zeichnungen geometrisch zurückgelesen,
     von Hand gerechnete Aufgaben, abgelehnte Unsinnsaufgaben, Rechtschreibung (Wortliste)
   - Spielen durch Antippen (Zahlenblock, Auswahl mit und ohne Bilder, Zuordnungstabelle): richtig, falsch mit Tipp (bei Logikrätseln wird ein Hinweis markiert),
     Lösung + „Weiter“, Fehler fließen ins Können, Wiederholung von gestern, Runde bis zum Ende (acht Reagenzgläser), Zeitlimit wie in Stufe A
   - Layout in sieben Größen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   - 3D: Labortisch auf der Insel der Mathe-Arena
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const { belegt } = require('../lib/k4-station');
const props = require('../lib/knobel-props');

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['knkombi', 'knzufall', 'knmuster', 'knlogik', 'knwaage', 'knzahl'];
const TITLES = ['Möglichkeiten zählen', 'Zufall und Chance', 'Muster und Folgen', 'Logikrätsel', 'Waagenrätsel', 'Zahlenrätsel'];
const GAME = 'knobel-labor';

/** Läuft im Browser: erzwingt Aufgaben einer Art (und Stufe); wählt unter mehreren die mit dem längsten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const X = LT.k4.kn, g = X.__gen || (X.__gen = X.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__zt = null;
  X.gen = (id, lv, o) => {
    if (!f) { const t = g(id, lv, o); window.__zt = t; return t; }
    const opt = f.kind ? { kind: f.kind } : undefined;
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 25); i++) {
      const t = g(f.skill, f.lv, opt);
      if (f.ui && t.ui !== f.ui) continue;
      const sc = JSON.stringify([t.intro, t.lines, t.ask, t.opts, t.fig, t.optFigs, t.way, t.cats, t.hints]).length;
      if (sc > score) { best = t; score = sc; }
    }
    window.__zt = best || g(f.skill, f.lv, opt);
    return window.__zt;
  };
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt' (3D), 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function knobel(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Knobel-Labor: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-knobel.css', 'js/games/klasse4/knobel-labor.js', 'js/games/klasse4/knobel-tasks.js', 'js/games/klasse4/knobel-svg.js', 'js/world3d/islands/knobel.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = s.match(/\b(fuer|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Maerz|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf|dreissig|Dreissig|Groessen|Woerter|Raetsel|Kaestchen|Moeglichkeit)\b/);
      if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal (ältere Safari-Versionen)');
    }
    const idx = read('index.html');
    const s1 = idx.indexOf('js/games/klasse4/knobel-svg.js'), s2 = idx.indexOf('js/games/klasse4/knobel-tasks.js'), s3 = idx.indexOf('js/games/klasse4/knobel-labor.js'), k = idx.indexOf('js/games/klasse4/_k4.js');
    if (!(k > 0 && s1 > k && s2 > s1 && s3 > s2)) bad.push('index.html: Reihenfolge _k4 → Zeichnungen → Aufgaben → Oberfläche');
    for (const f of ['knobel-svg', 'knobel-tasks', 'knobel-labor']) if (!new RegExp('<script charset="utf-8" src="js\\/games\\/klasse4\\/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/knobel\.js">/.test(idx) || idx.indexOf('islands/knobel.js') < idx.indexOf('islands/mathe4.js')) bad.push('index.html: 3D-Labortisch nach mathe4.js');
    if (!/<link rel="stylesheet" href="css\/k4-knobel\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    if (!/index\.html/.test(sw) || !/\bfetch\(new Request\('\.\/index\.html'/.test(sw)) bad.push('sw.js: liest index.html nicht (neue Dateien würden nicht gespeichert)');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt-Literal, in index.html eingebunden (Reihenfolge, charset, Stylesheet, 3D nach mathe4.js); sw.js speichert alles, was index.html nennt', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const g = LT.games['knobel-labor'], K = LT.k4, T = K.kn, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, title: g.title, icon: g.icon,
        parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((l) => l.length > 40)] } : null;
      o.shown4 = LT.gameShown('knobel-labor'); o.shown1 = LT.gameShown('knobel-labor', 'klasse1');
      o.area = LT.shownGamesOfArea('mathe4').map((x) => x.id);
      o.info = T.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = T.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      o.clash = T.ids.filter((id) => ['dojo', 'zep', 'gr', 'sp', 'br', 'zeit', 'fo', 'tx'].some((m) => K[m] && K[m].ids && K[m].ids.includes(id)));
      o.badge = !!(LT.k4s && LT.k4s.badges && LT.k4s.badges.list.some((b) => (b.id || b[0]) === 'knobler'));
      o.levels = T.SKILLS.map((s) => (s.levels || []).length);
      o.titles = T.SKILLS.map((s) => s.title);
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Mathe-Arena, Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sechs Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'mathe4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true && d.title === 'Knobel-Labor' && d.icon === '🧪'
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4] && R.shown4 && !R.shown1 && R.area.includes('knobel-labor') && R.area.includes('kopfrechen-dojo'),
      JSON.stringify(R));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol für Elternbereich, Missionen, Sammelkarten) und in der Lernrunden-Auswahl, keine Schlüssel doppelt; Abzeichen „Knobel-Profi“ vorhanden; je Fertigkeit 8 Stufentexte',
      R.info.every((x) => x[1] && x[2]) && R.learn.includes('knkombi') && R.learn.includes('knzahl') && R.learn.includes('mal') && R.lintSkill.length === 0 && R.clash.length === 0 && R.badge && R.levels.every((n) => n === 8) && R.titles.join() === TITLES.join(),
      JSON.stringify([R.info, R.learn, R.lintSkill, R.clash, R.badge, R.levels, R.titles]));
    const P = await page.evaluate(`(${props})(140)`);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 1000);
    add(`Eigenschaftstests: je Fertigkeit ≥ 1000 Aufgaben (${JSON.stringify(P.total)}), Lint, genau eine richtige Antwort, Löser stimmt (aus Text und Zeichnung), zweiter unabhängiger Weg (eigene Satzdeutung, exakte Brüche, eigene Regelmenge) stimmt, Wiederaufbau, falsche Antworten und Zahlen ohne führende Null abgelehnt bzw. gewertet, Tipp ohne Lösung`,
      lowN.length === 0 && P.bad.length === 0, P.bad.slice(0, 5).join(' | ') + JSON.stringify(lowN));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 1.2);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 1,2): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt und Lücken: je Stufe mindestens 15 verschiedene Aufgaben, jede Aufgabenart jeder Stufe liefert verlässlich', !P.bad.some((b) => /verschiedene|Lücke/.test(b)) && P.gaps.length === 0, P.bad.filter((b) => /verschiedene|Lücke/.test(b)).join(' | ') + P.gaps.join(' | '));
    add(`Zeichnungen: ${P.extra.figs} Urnen, Glücksräder, Säulen, Strichlisten, Bäume, Figuren, Muster, Waagen, Mauern und Quadrate geometrisch zurückgelesen = Daten, alles im Zeichenbereich`, P.rnd.length === 0, P.rnd.slice(0, 5).join(' | '));
    add('Von Hand gerechnete Aufgaben (Möglichkeiten, Würfel, Mindestens-Ziehen, Zahlenfolgen, gedachte Zahl, Ziffernkarten, Ziffernrechnung, …) stimmen', P.hand.length === 0, P.hand.slice(0, 5).join(' | '));
    add('Löser rät nie: Unsinnsaufgaben (mehrdeutige Folge, Gleichstand, fehlende Waage, zu wenige Zahlen in der Mauer, zu viele Lösungen in der Ziffernrechnung, schlechte Texte, Tipp mit Lösung) werden abgelehnt', P.rejected.length === 0, P.rejected.slice(0, 5).join(' | '));
    add(`Rechtschreibung: ${P.extra.corpus} Texte ohne Umschreibungen (ue/oe), gerade Anführungszeichen, Bindestrich statt Minus, doppelte Wörter; ${P.extra.vocabN || Object.keys(P.extra.vocab || {}).length} Wörter alle in der durchgesehenen Wortliste`, P.spell.length === 0 && !P.bad.some((b) => /unbekannte Wörter/.test(b)), P.spell.slice(0, 5).join(' | '));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'knkombi');
    await page.waitForSelector('.kn-ask');
    await page.waitForTimeout(250);
  };
  /** Richtige oder falsche Antwort durch Antippen (Zahlenblock, Auswahl oder Zuordnungstabelle). which: 0 oder 1 (zwei verschiedene falsche Auswahlen). */
  const ANSWER = (page, right, which) => page.evaluate(async ([rightAns, w]) => {
    const t = window.__zt, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const wrong = LT.k4.kn.wrongAnswer(t);
    if (t.ui === 'pad') {
      const a = rightAns ? t.a : wrong;
      a.forEach((x) => { String(x).split('').forEach((c) => click($('.k4-key[data-key="' + c + '"]'))); click($('.k4-ok')); });
    } else if (t.ui === 'choice') {
      const o = rightAns ? t.a : t.opts.filter((x) => x !== t.a && !$$('.kn-opt.is-out').some((b) => b.dataset.opt === x))[0];
      click($('.kn-opt[data-opt="' + o.replace(/"/g, '\\"') + '"]'));
    } else {
      const sol = rightAns ? t.a : wrong;
      $$('.kn-cell').forEach((b) => { const c = +b.dataset.c, p = +b.dataset.p, x = +b.dataset.x, want = sol[c][p] === x ? '2' : '0'; let g = 0; while (b.dataset.s !== want && g++ < 4) click(b); });
      click($('.kn-check'));
    }
    return t.ui;
  }, [right, which]);
  /* [Fertigkeit, Art, Stufe, Oberfläche (nur wenn die Art mehrere hat)] */
  const KINDS = [['knkombi', 'prod2', 2], ['knkombi', 'prod3', 5], ['knkombi', 'schloss', 4], ['knkombi', 'ziff', 6], ['knkombi', 'baum', 3], ['knkombi', 'baumz', 5], ['knkombi', 'paar', 6], ['knkombi', 'reihe', 7], ['knkombi', 'verbot', 8],
    ['knzufall', 'smu', 2], ['knzufall', 'meist', 4], ['knzufall', 'vergl2', 5], ['knzufall', 'wuerfel1', 3], ['knzufall', 'wuerfel2', 6], ['knzufall', 'wuerfelmax', 8], ['knzufall', 'ausw', 4, 'pad'], ['knzufall', 'ausw', 5, 'choice'], ['knzufall', 'schub', 7],
    ['knmuster', 'num', 2, 'pad'], ['knmuster', 'num', 5, 'choice'], ['knmuster', 'fig', 3, 'choice'], ['knmuster', 'fig', 7, 'pad'], ['knmuster', 'per', 4],
    ['knlogik', 'logik', 1], ['knlogik', 'logik', 4], ['knlogik', 'logik', 8],
    ['knwaage', 'waage', 2, 'pad'], ['knwaage', 'waage', 5, 'choice'], ['knwaage', 'waage', 7, 'pad'],
    ['knzahl', 'gesucht', 3], ['knzahl', 'denk', 2], ['knzahl', 'sd', 5], ['knzahl', 'ziffkarte', 3], ['knzahl', 'ziffrech', 6], ['knzahl', 'mauer', 4], ['knzahl', 'magic', 6]];
  /* [Rechenzeit] Eine neue Aufgabe darf die Oberfläche nie lange blockieren (die Erzeugung läuft im Haupt-Thread): Zahlenmauer Stufe 8 und Waage Stufe 8 */
  if (only('logik')) await guard('Rechenzeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const N = LT.k4.kn, out = {};
      [['knzahl', 8, 'mauer', 500], ['knwaage', 8, null, 200]].forEach(([sk, lv, kind, n]) => {
        const ts = [];
        for (let i = 0; i < n; i++) { const t0 = performance.now(); N.gen(sk, lv, kind ? { kind } : undefined); ts.push(performance.now() - t0); }
        ts.sort((a, b) => a - b);
        out[sk] = { n, p99: Math.round(ts[Math.floor(n * 0.99)]), max: Math.round(ts[n - 1]) };
      });
      return out;
    });
    const bad = [];
    if (R.knzahl.max > 1000) bad.push('Zahlenmauer Stufe 8: längste Erzeugung ' + R.knzahl.max + ' ms (Grenze 1000 ms), 99 % ' + R.knzahl.p99 + ' ms');
    if (R.knwaage.max > 1000) bad.push('Waage Stufe 8: längste Erzeugung ' + R.knwaage.max + ' ms (Grenze 1000 ms)');
    add('Rechenzeit: eine neue Aufgabe braucht nie über 1 s (Zahlenmauer Stufe 8: 500 Aufgaben, längste ' + R.knzahl.max + ' ms; Waage Stufe 8: 200 Aufgaben, längste ' + R.knwaage.max + ' ms)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Beruhigungszeit] Nach dem Aufbau einer Aufgabe nimmt der Eingabebereich kurz keine Berührung an (Doppeltippen auf die Vorgängerantwort), danach schon */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'knkombi', kind: 'prod2', lv: 2, pool: 60 });
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.kn-in'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.kn-in'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st1 || st1.cls || st1.pe === 'none') bad.push('Eingabebereich bleibt nach der Beruhigungszeit gesperrt: ' + JSON.stringify(st1));
    add('Beruhigungszeit: direkt nach dem Aufbau einer Aufgabe nimmt der Eingabebereich keine Berührung an (Doppeltippen), nach 0,7 s schon', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Spielen', async () => {
    const bad = [], seen = {};
    for (const [skill, kind, lv, ui] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      const label = skill + '/' + kind + (ui ? '/' + ui : '') + ' Stufe ' + lv;
      try {
        await START(page, { skill, kind, lv, ui, pool: 6 });
        const t1 = await page.evaluate(() => ({ ui: window.__zt.ui, k: window.__zt.k }));
        seen[skill + '/' + kind] = (seen[skill + '/' + kind] || '') + t1.ui[0];
        if (t1.k !== kind) bad.push(label + ' erzwungene Art ' + t1.k);
        await ANSWER(page, true);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 8000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(label + ' richtig: ' + JSON.stringify(r1));
        await page.waitForFunction(() => document.querySelector('.kn-ask') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: 8000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__zt.tip, a: window.__zt.a, show: window.__zt.show, ui: window.__zt.ui, way: window.__zt.way, hl: window.__zt.hl, names: window.__zt.names, cats: window.__zt.cats }));
        await ANSWER(page, false, 0);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 8000 });
        const tip = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, hl: document.querySelectorAll('.kn-hints li.is-hl').length, next: !!document.querySelector('.k4-next') }));
        if (!/So geht/.test(tip.fb) || !tip.fb.includes(t2.tip.slice(0, 20))) bad.push(label + ' Tipp fehlt/abweichend: ' + tip.fb.slice(0, 60));
        if (tip.next) bad.push(label + ' „Weiter“ schon nach dem ersten Fehler');
        if (t2.ui === 'grid' && typeof t2.hl === 'number' && tip.hl !== 1) bad.push(label + ' Hinweis nicht markiert (' + tip.hl + ')');
        if (t2.ui !== 'grid' && tip.hl) bad.push(label + ' Hinweis markiert, obwohl kein Logikrätsel');
        await page.waitForTimeout(700);
        await ANSWER(page, false, 1);
        await page.waitForSelector('.k4-fb.is-miss', { timeout: 8000 });
        const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), solve: document.querySelectorAll('.kn-solve li').length,
          right: document.querySelectorAll('.kn-opt.is-right').length, cells: document.querySelectorAll('.kn-cell.is-right').length }));
        if (!/Lösung/.test(miss.fb) || !miss.next) bad.push(label + ' Lösung/Weiter fehlt: ' + miss.fb.slice(0, 60));
        if (!miss.fb.includes(t2.show)) bad.push(label + ' Lösung nicht im Text „' + t2.show + '“ ' + miss.fb.slice(0, 80));
        if (t2.way && t2.way.length && miss.solve !== t2.way.length) bad.push(label + ' Rechenweg: ' + miss.solve + ' Zeilen statt ' + t2.way.length);
        if (t2.ui === 'choice' && miss.right !== 1) bad.push(label + ' richtige Antwort nicht markiert');
        if (t2.ui === 'grid' && miss.cells !== t2.names.length * t2.cats.length) bad.push(label + ' Lösung in der Tabelle nicht markiert: ' + miss.cells);
        await page.click('.k4-next');
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 8000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(label + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    const uis = Object.values(seen).join('');
    add('Durchspielen je Art (' + KINDS.length + ' Fälle in allen Arten, mit Zahlenblock, Auswahl, Bildauswahl und Zuordnungstabelle): richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“ (Logikrätsel: ein Hinweis wird markiert); nochmal falsch → Lösung (mit Rechenweg bzw. markierter Lösung) + „Weiter“; der Fehler ist je Fertigkeit gezählt und für morgen vorgemerkt',
      bad.length === 0 && /p/.test(uis) && /c/.test(uis) && /g/.test(uis), bad.slice(0, 4).join(' | ') + JSON.stringify(seen));
  });

  if (only('spielen')) await guard('Eingaben und Darstellung', async () => {
    const bad = [];
    // (1) Zahlenblock: keine Komma-Taste, nur ganze Zahlen; eine führende Null ist kein Fehler; mehrere Felder nacheinander
    const p1 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p1, { skill: 'knzahl', kind: 'sd', lv: 3, pool: 20, ui: 'pad' });
    const t1 = await p1.evaluate(() => window.__zt);
    if (await p1.evaluate(() => !!document.querySelector('.k4-key[data-key="comma"]'))) bad.push('Komma-Taste bei ganzer Zahl: ' + t1.ask);
    if (await p1.evaluate(() => document.querySelectorAll('.k4-field').length) !== t1.a.length) bad.push('Felderzahl ' + t1.a.length + ' erwartet');
    await p1.evaluate((a) => { const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true })); a.forEach((x, i) => { (i === 0 ? ['0'] : []).concat(x.split('')).forEach((c) => click(document.querySelector('.k4-key[data-key="' + c + '"]'))); click(document.querySelector('.k4-ok')); }); }, t1.a);
    await p1.waitForSelector('.k4-fb.is-ok', { timeout: 5000 }).catch(() => bad.push('„0' + t1.a[0] + '“ statt „' + t1.a[0] + '“ wird nicht als richtig gewertet'));
    await p1.context().close();
    const p1b = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p1b, { skill: 'knzahl', kind: 'mauer', lv: 8, pool: 20 });
    const t1b = await p1b.evaluate(() => window.__zt);
    if (t1b.a.length < 2 || await p1b.evaluate(() => document.querySelectorAll('.k4-field').length) !== t1b.a.length) bad.push('Mauer mit zwei Feldern erwartet: ' + t1b.a.length);
    await ANSWER(p1b, true);
    await p1b.waitForSelector('.k4-fb.is-ok', { timeout: 5000 }).catch(() => bad.push('zwei Felder nacheinander ausgefüllt wird nicht als richtig gewertet'));
    await p1b.context().close();
    // (2) Auswahl: Doppeltippen auf eine falsche Antwort zählt einmal (erst Tipp), die falsche Antwort wird durchgestrichen und ist gesperrt
    const p2 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p2, { skill: 'knzufall', kind: 'smu', lv: 4, pool: 20 });
    const r2 = await p2.evaluate(async () => {
      const t = window.__zt, w = [...document.querySelectorAll('.kn-opt')].find((b) => b.dataset.opt !== t.a);
      w.click(); w.click(); w.click();
      await new Promise((r) => setTimeout(r, 200));
      return { tip: !!document.querySelector('.k4-fb.is-tip'), miss: !!document.querySelector('.k4-fb.is-miss'), out: w.classList.contains('is-out'), dis: w.disabled };
    });
    if (!r2.tip || r2.miss || !r2.out || !r2.dis) bad.push('Doppeltippen: ' + JSON.stringify(r2));
    await p2.context().close();
    // (3) Auswahl mit Bildern: vier Bilder A bis D, jedes mit Zeichnung
    const p3 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
    await START(p3, { skill: 'knmuster', kind: 'per', lv: 6, pool: 20 });
    const r3 = await p3.evaluate(() => ({ opts: [...document.querySelectorAll('.kn-opt')].map((b) => [b.dataset.opt, !!b.querySelector('.kn-opt-fig svg'), Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]), want: window.__zt.opts }));
    if (r3.opts.map((o) => o[0]).join() !== r3.want.join() || r3.opts.some((o) => !o[1] || o[2] < 44 || o[3] < 44)) bad.push('Bildauswahl: ' + JSON.stringify(r3));
    await p3.context().close();
    // (4) Zuordnungstabelle: Antippen schaltet leer → ✕ → ● → leer; „Prüfen“ erst bei vollständiger Belegung; Zeilen und Spalten beschriftet
    const p4 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p4, { skill: 'knlogik', kind: 'logik', lv: 6, pool: 10 });
    const r4 = await p4.evaluate(async () => {
      const t = window.__zt, cells = [...document.querySelectorAll('.kn-cell')], o = {};
      o.cells = cells.length; o.want = t.names.length * t.names.length * t.cats.length; o.whoWant = t.names.length * t.cats.length;
      o.who = document.querySelectorAll('.kn-who').length; o.items = document.querySelectorAll('.kn-item').length;
      o.dis0 = document.querySelector('.kn-check').disabled;
      const c = cells[0], seq = [c.dataset.s]; c.click(); seq.push(c.dataset.s); c.click(); seq.push(c.dataset.s); c.click(); seq.push(c.dataset.s);
      o.seq = seq.join('');
      o.sym = []; c.click(); o.sym.push(c.textContent); c.click(); o.sym.push(c.textContent); c.click();
      return o;
    });
    await p4.evaluate(() => { const t = window.__zt, click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true })); const cs = [...document.querySelectorAll('.kn-cell')]; cs.forEach((b) => { const c = +b.dataset.c, p = +b.dataset.p, x = +b.dataset.x; if (t.a[c][p] === x && c === 0) { click(b); click(b); } }); });
    const dis1 = await p4.evaluate(() => document.querySelector('.kn-check').disabled);
    await p4.evaluate(() => { const t = window.__zt, click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true })); [...document.querySelectorAll('.kn-cell')].forEach((b) => { const c = +b.dataset.c, p = +b.dataset.p, x = +b.dataset.x; if (t.a[c][p] === x && c > 0) { click(b); click(b); } }); });
    const dis2 = await p4.evaluate(() => document.querySelector('.kn-check').disabled);
    if (r4.cells !== r4.want || r4.who !== r4.whoWant || r4.items !== r4.whoWant || r4.seq !== '0120' || r4.sym.join('|') !== '✕|●' || !r4.dis0 || !dis1 || dis2) bad.push('Zuordnungstabelle: ' + JSON.stringify([r4, dis1, dis2]));
    await p4.context().close();
    // (5) Zeichnungen: sichtbar, im Bild und nicht zu klein
    for (const [skill, kind, lv] of [['knkombi', 'baum', 4], ['knzufall', 'smu', 4], ['knzufall', 'ausw', 5], ['knmuster', 'fig', 5], ['knwaage', 'waage', 6], ['knzahl', 'mauer', 6], ['knzahl', 'magic', 6]]) {
      const p5 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
      await START(p5, { skill, kind, lv, pool: 10 });
      const r5 = await p5.evaluate(() => { const fg = document.querySelector('.kn-figbox'), sv = fg && fg.querySelector('svg'), R = (n) => n.getBoundingClientRect(); return { fig: !!fg, w: sv ? Math.round(R(sv).width) : 0, h: sv ? Math.round(R(sv).height) : 0, label: sv ? sv.getAttribute('aria-label') || '' : '' }; });
      if (!r5.fig || r5.w < 150 || r5.h < 36 || !r5.label) bad.push('Zeichnung ' + skill + '/' + kind + ': ' + JSON.stringify(r5));
      await p5.context().close();
    }
    add('Eingaben und Darstellung: Zahlenblock ohne Komma (führende Null gilt, mehrere Felder nacheinander), Doppeltippen auf eine falsche Antwort zählt einmal, Bildauswahl A bis D, Zuordnungstabelle (✕/●, „Prüfen“ erst bei vollständiger Belegung), alle Zeichnungsarten sichtbar und beschriftet', bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const X = LT.k4.kn, t = X.gen('knkombi', 3, { kind: 'prod2' });
      const sk = LT.progress.profile.k4.skills;
      sk.knkombi = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 3 };
      window.__rt = t;
    });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="knkombi"]');
    await page.waitForSelector('.kn-ask');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), intro: (document.querySelector('.kn-intro') || {}).textContent, q: document.querySelector('.kn-ask').textContent, want: { intro: window.__rt.intro, ask: window.__rt.ask } }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“, Text unverändert)', r.review && r.intro === r.want.intro && r.q === r.want.ask, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'), small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: sechs Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 6 && pick.mix && pick.small >= 44 && pick.names.join() === TITLES.join(), JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.kn-ask');
    const pos = []; let maxFull = 0, tubes = 0; const seenSkills = new Set();
    for (let i = 0; i < 80; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.kn-leg') || {}).textContent || '', full: document.querySelectorAll('.kn-tube.is-full').length, n: document.querySelectorAll('.kn-tube').length,
        chip: (document.querySelector('.k4-chip-name') || {}).textContent || '' }));
      if (s.st.ended) break;
      if (s.leg) pos.push(s.leg);
      if (s.chip) seenSkills.add(s.chip);
      maxFull = Math.max(maxFull, s.full); tubes = Math.max(tubes, s.n);
      if (s.n && s.n !== 8) pos.push('GLAESER ' + s.n);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate((g) => ({ ended: LT.test.state().ended, rec: LT.progress.game(g), items: Object.keys((LT.progress.profile.items || {})[g] || {}), skills: Object.keys(LT.progress.profile.k4.skills) }), GAME);
    const legs = Array.from(new Set(pos));
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Aufgaben, die Labor-Leiste zählt die Rätsel (1 bis 8 von 8, immer 8 Reagenzgläser, Gläser füllen sich), Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.length >= 6 && !legs.some((l) => /GLAESER/.test(l)) && maxFull >= 6 && tubes === 8 && end.items.length >= 1 && end.items.every((k) => IDS.includes(k)) && end.skills.every((k) => IDS.includes(k)), JSON.stringify([legs, maxFull, tubes, [...seenSkills], end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate((g) => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.kn-ask');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.kn-ask'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await page.waitForSelector('.k4-mix');
    for (let i = 0; i < 100; i++) {
      const st = await page.evaluate(() => LT.test.state());
      if (st.ended) break;
      if (st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; LT.progress.save(true); });
    await page.click('.round-again');
    await page.waitForSelector('.limit-screen', { timeout: 5000 }).catch(() => {});
    const lim = await page.evaluate(() => ({ limit: !!document.querySelector('.limit-screen'), game: LT.engine.current && LT.engine.current.id, screen: LT.app.screen }));
    add('Zeitlimit: „Nochmal“ nach Ende der Zeit führt zum Limit-Bildschirm (keine neue Runde)', lim.limit && !lim.game && lim.screen === 'limit', JSON.stringify(lim));
    await page.context().close();
  });

  /* ======================= 3D: Labortisch auf der Insel ======================= */
  if (only('welt')) await guard('Insel 3D', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real&3d=1', viewport: { width: 1024, height: 768 } });
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const SLOW = { timeout: 90000 };
    await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
    const started = await page.evaluate(() => LT.w3d.start());
    await page.waitForFunction(() => LT.w3d.stats.frames >= 2, null, SLOW).catch(() => {});
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('mathe4'); });
    await page.waitForSelector('.game-card');
    const f0 = await page.evaluate(() => LT.w3d.stats.frames);
    await page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW).catch(() => {});
    const R = await page.evaluate(() => {
      const isl = LT.w3d.islands.mathe4, names = [], pos = {};
      const root = isl && (isl.group || isl);
      if (root && root.traverse) root.traverse((o) => { if (o.name) { names.push(o.name); if (/^(markt-stand|reporter-kiosk|knobel-labor|baeckerei|rechenmaschine|zeppelin)$/.test(o.name)) pos[o.name] = [Math.round(o.position.x * 10) / 10, Math.round(o.position.z * 10) / 10]; } });
      return { has: !!isl, lab: names.filter((n) => n === 'knobel-labor').length, markt: names.includes('markt-stand'), zeppelin: names.includes('zeppelin'), pos, frames: LT.w3d.stats.frames };
    });
    const me = R.pos['knobel-labor'];
    const near = Object.entries(R.pos).filter(([n]) => n !== 'knobel-labor' && n !== 'zeppelin').filter(([, p]) => me && Math.hypot(p[0] - me[0], p[1] - me[1]) < 1.6);
    add('3D-Insel „Mathe-Arena“: der Labortisch steht auf der Insel (ein einziges Wahrzeichen, Marktstand und Luftschiff bleiben, kein anderes Wahrzeichen näher als 1,6), Bilder laufen, keine Fehler', started === true && R.has && R.lab === 1 && R.markt && R.zeppelin && near.length === 0 && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0, near]) + errs.join(' | '));
    const tisch = await belegt(page, 'mathe4', 'geometrie');
    add('3D-Insel „Mathe-Arena“: der Zeichentisch der Station „Geometrie“ steht einmal da und frei', !tisch.length, tisch.join('; '));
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
    const noHScroll = (label) => chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1, label + ' scrollt seitlich ' + document.documentElement.scrollWidth);
    const infinite = (root, label) => { if (!root) return; const b2 = [...root.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' && c.animationIterationCount.split(',').indexOf('infinite') >= 0; }); chk(!b2.length, label + ' endlose Animation: ' + b2.slice(0, 2).map((e) => e.className)); };
    const stage = () => $('.stage');
    /* Bedienelement: groß genug und bei ganz oben oder ganz unten gescrollter Bühne vollständig im Bild und nicht unter Flo (wie es das Kind beim Scrollen erreicht) */
    const reachable = (n, label) => {
      if (!n) { bad.push(label + ' fehlt'); return; }
      chk(n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5, label + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight);
      const st = stage(); let okPos = false, last = '';
      const sb = R(st);
      for (const y of [0, st.scrollHeight, -1]) {
        if (y < 0) { st.scrollTop = 0; const r0 = R(n); st.scrollTop = Math.max(0, Math.round(r0.top + r0.height / 2 - (sb.top + sb.height / 2))); } else st.scrollTop = y;
        const r = R(n); if (inV(r) && r.top >= sb.top - 1 && r.bottom <= sb.bottom + 1 && !floHit(n)) { okPos = true; break; } last = (inV(r) ? 'unter Flo oder aus der Bühne ' : 'nicht im Bild ') + box(n);
      }
      st.scrollTop = 0;
      chk(okPos, label + ' ' + last);
    };
    const part = (sel, label) => { $$(sel).forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' ' + i); }); };
    const inBox = (sel, label) => $$(sel).forEach((n, i) => chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + i + ' Text ragt heraus ' + n.scrollWidth + '>' + n.clientWidth));
    const check = async (label) => {
      stage().scrollTop = 0; await wait(60);
      const q = $('.kn-ask'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1 || (q && stage().scrollHeight > stage().clientHeight + 1 && getComputedStyle(q).order < 0), label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.kn-opt, .k4-key, .k4-ok, .k4-field, .k4-next, .kn-cell, .kn-check', label);
      inBox('.kn-opt, .kn-ask, .kn-intro, .kn-facts li, .kn-hints li, .kn-eq, .kn-note, .kn-who, .k4-field, .kn-chipnum', label);
      noHScroll(label); infinite($('.kn-wrap'), label);
      $$('.kn-main > *').forEach((n, i) => { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': Teil ' + i + ' ragt seitlich ' + box(n)); });
      const fg = $('.kn-figbox');
      if (fg) {
        const a = R(fg); chk(a.left >= -1 && a.right <= W + 1 && a.width > 150, label + ': Zeichnung ' + box(fg));
        const sv = fg.querySelector('svg'); if (sv) { const s = R(sv); chk(s.left >= a.left - 1 && s.right <= a.right + 1 && s.width > 120 && s.height > 36, label + ': Grafik ' + box(sv)); }
      }
      const gw = $('.kn-gridwrap');
      if (gw) { const a = R(gw); chk(a.left >= -1 && a.right <= W + 1, label + ': Tabellen seitlich ' + box(gw)); $$('.kn-tab').forEach((tb, i) => { const r = R(tb); chk(r.left >= a.left - 1 && r.right <= a.right + 1, label + ': Tabelle ' + i + ' ragt heraus ' + box(tb)); }); }
      const lb = $('.kn-labbar');
      if (lb && lb.offsetWidth > 0) { const a = R(lb); $$('.kn-tube').forEach((c, i) => { const r = R(c); chk(r.left >= a.left - 1 && r.right <= a.right + 1 && r.top >= a.top - 6 && r.bottom <= a.bottom + 1, label + ': Reagenzglas ' + i + ' nicht in der Leiste'); }); chk($$('.kn-tube').length === 8, label + ': Reagenzgläser ' + $$('.kn-tube').length); }
      stage().scrollTop = 0;
    };
  `;
  /* [Fertigkeit, Art, Stufe, Oberfläche] – jeweils der ungünstigste Fall (längster Text) aus mehreren erzeugten Aufgaben */
  const SCEN = [['knkombi', 'prod2', 4], ['knkombi', 'prod3', 8], ['knkombi', 'schloss', 8], ['knkombi', 'ziff', 8], ['knkombi', 'baum', 8], ['knkombi', 'baumz', 8], ['knkombi', 'paar', 8], ['knkombi', 'reihe', 8], ['knkombi', 'verbot', 8],
    ['knzufall', 'smu', 8], ['knzufall', 'meist', 8], ['knzufall', 'vergl2', 8], ['knzufall', 'wuerfel1', 8], ['knzufall', 'wuerfel2', 8], ['knzufall', 'wuerfelmax', 8], ['knzufall', 'ausw', 8, 'pad'], ['knzufall', 'ausw', 8, 'choice'], ['knzufall', 'schub', 8],
    ['knmuster', 'num', 8, 'pad'], ['knmuster', 'num', 8, 'choice'], ['knmuster', 'fig', 8, 'choice'], ['knmuster', 'fig', 8, 'pad'], ['knmuster', 'per', 8],
    ['knlogik', 'logik', 3], ['knlogik', 'logik', 6], ['knlogik', 'logik', 8],
    ['knwaage', 'waage', 8, 'pad'], ['knwaage', 'waage', 5, 'choice'], ['knwaage', 'waage', 3, 'pad'],
    ['knzahl', 'gesucht', 8], ['knzahl', 'denk', 8], ['knzahl', 'sd', 8], ['knzahl', 'ziffkarte', 5], ['knzahl', 'ziffrech', 8], ['knzahl', 'mauer', 8], ['knzahl', 'magic', 8]];
  const TIPFLOW = ['knkombi/ziff', 'knkombi/baum', 'knzufall/ausw/choice', 'knmuster/num/pad', 'knmuster/fig/choice', 'knmuster/per', 'knlogik/logik/8', 'knlogik/logik/3', 'knwaage/waage/pad', 'knzahl/mauer', 'knzahl/magic', 'knzahl/ziffrech'];
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(300); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
      // [Auswahl gescrollt] Ist die Fertigkeits-Auswahl nach unten gescrollt, darf die neue Aufgabe nicht mitscrollen: die Frage steht oben im Bild
      await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; [...document.querySelectorAll('.k4-skill')].pop().click(); });
      await page.waitForSelector('.kn-ask');
      await page.waitForTimeout(300);
      await run('Auswahl gescrollt', `const qn = $('.kn-ask'); chk(R(qn).top >= R(stage()).top - 1, '[Auswahl gescrollt] Frage oben abgeschnitten ' + box(qn) + ' Bühne ' + Math.round(R(stage()).top) + ' scrollTop ' + stage().scrollTop);`);
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('knobel-labor'); });
      await page.waitForSelector('.k4-skill');
      for (const [skill, kind, lv, ui] of SCEN) {
        const label = `${skill}/${kind}` + (ui ? '/' + ui : '') + (skill === 'knlogik' ? '/' + lv : '');
        const flowLabel = TIPFLOW.find((x) => x === label || x === `${skill}/${kind}`);
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, ui, pool: 20 })})`);
          await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.kn-ask');
          await page.waitForTimeout(250);
          const got = await page.evaluate(() => window.__zt.k);
          if (got !== kind) bad.push(label + ' erzwungene Art ' + got);
          await run(label, `await check('${label}');`);
          if (flowLabel) {
            await ANSWER(page, false, 0);
            await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 });
            await run(label + ' nach Tipp', `await wait(900); await check('${label} Tipp'); const fb = $('.k4-fb'); stage().scrollTop = 0; chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb));`);
            await page.waitForTimeout(700);
            await ANSWER(page, false, 1);
            await page.waitForSelector('.k4-fb.is-miss', { timeout: 5000 });
            await run(label + ' nach Lösung', `await wait(900); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          }
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Knobel-Labor (Auswahl; alle Aufgabenarten mit Zahlenblock, Auswahl, Bildauswahl, Zuordnungstabelle; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
