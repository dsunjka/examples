/* ==========================================================================
   Klasse 4 – Spaltenrechner (js/games/klasse4/spalten-tasks.js, spaltenrechner.js, css/k4-spalten.css, js/world3d/islands/rechenmaschine.js).
   Teil der Suite „klasse4“ (Jobs „spalten-logik“, „spalten-spielen“, „spalten-welt“, „spalten-layout0“ … „spalten-layout6“):
   node tests/smoke.js --suite=klasse4 --job=spalten-logik

   - Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), Einbindung in index.html
   - Anmeldung (Bereich, Stufe, Lernstufen-Filter, Art, Fertigkeiten im gemeinsamen Verzeichnis, Elterntext, Stufentexte, Abzeichen)
   - Eigenschaftstests (tests/lib/spalten-props.js, auch tests/lint-spalten.js): je Fertigkeit und Stufe 140 Aufgaben (8 × 140 = 1120 je Fertigkeit):
     Lint, genau eine richtige Antwort, UNABHÄNGIGER Löser (BigInt) = Lösung, zweiter Ziffernketten-Prüfer (Überträge, Entbündeln, Reste),
     Wiederaufbau, falsche Antworten abgelehnt, verfälschte Lösung erkannt, Lücken genau eine Lösung (eigene Aufzählung), Teiler nur 2 bis 10,
     Zahlenraum bis eine Million, Schwierigkeit steigt (Spearman ≥ 0,75), von Hand gerechnete Aufgaben, abgelehnte Unsinnsaufgaben
   - Spielen durch Antippen (Ziffernblock, Zellen, Auswahl): richtig, falsch mit Tipp („Stelle prüfen“), Lösung + „Weiter“, Merkzeile wird nie
     bewertet, Fehler fließen ins Können, Wiederholung von gestern, Runde bis zum Ende (acht Zahnräder), Zeitlimit wie in Stufe A
   - Layout in sieben Größen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   - 3D: Rechenmaschine auf der Insel der Mathe-Arena
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/spalten-props');

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['spadd', 'spsub', 'spmal', 'spgeteilt', 'spfehler', 'spluecke', 'spschaetz'];

/** Läuft im Browser: erzwingt Aufgaben einer Art (und Stufe); wählt unter mehreren die mit dem größten Raster / längsten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const S = LT.k4.sp, g = S.__gen || (S.__gen = S.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__sp = null;
  S.gen = (id, lv) => {
    if (!f) { const t = g(id, lv); window.__sp = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      if (f.nmin && (!t.grid || t.grid.n < f.nmin)) continue;
      const sc = (t.grid ? t.grid.n * 100 + t.grid.rows.length * 40 : 0) + JSON.stringify([t.q, t.opts, t.note]).length;
      if (sc > score) { best = t; score = sc; }
    }
    window.__sp = best || g(f.skill, f.lv);
    return window.__sp;
  };
}

/** FORCE erzeugt vor jeder Aufgabe bis zu 400 Stück am Stück (die Ergänz-Division je ~20 ms) – so lange steht die Seite im Test still. Das Spiel selbst erzeugt nur eine. */
const GEN_WAIT = 60000;

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt' (3D), 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function spalten(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Spaltenrechner: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-spalten.css', 'js/games/klasse4/spaltenrechner.js', 'js/games/klasse4/spalten-tasks.js', 'js/world3d/islands/rechenmaschine.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Maerz|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf|dreissig|Dreissig|Groessen|Woerter|Raetsel|Uebertrag|Uebertraege|Buendel\w*|Entbuendel\w*)\b/);
      if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal (ältere Safari-Versionen)');
    }
    const idx = read('index.html');
    const a = idx.indexOf('js/games/klasse4/spalten-tasks.js'), b = idx.indexOf('js/games/klasse4/spaltenrechner.js'), k = idx.indexOf('js/games/klasse4/_k4.js');
    if (!(k > 0 && a > k && b > a)) bad.push('index.html: Reihenfolge _k4 → Aufgaben → Oberfläche');
    if (!/<script charset="utf-8" src="js\/games\/klasse4\/spalten-tasks\.js">/.test(idx) || !/<script charset="utf-8" src="js\/games\/klasse4\/spaltenrechner\.js">/.test(idx)) bad.push('index.html: charset');
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/rechenmaschine\.js">/.test(idx) || idx.indexOf('islands/rechenmaschine.js') < idx.indexOf('islands/mathe4.js')) bad.push('index.html: 3D-Rechenmaschine nach mathe4.js');
    if (!/<link rel="stylesheet" href="css\/k4-spalten\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt-Literal, in index.html eingebunden (Reihenfolge, charset)', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const g = LT.games.spaltenrechner, K = LT.k4, S = K.sp, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((s) => s.length > 60)], title: g.title } : null;
      o.shown4 = LT.gameShown('spaltenrechner'); o.shown1 = LT.gameShown('spaltenrechner', 'klasse1');
      o.area = LT.shownGamesOfArea('mathe4').map((x) => x.id);
      o.info = S.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = S.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      o.clash = S.ids.filter((id) => (K.dojo && K.dojo.ids.includes(id)) || (K.zep && K.zep.ids.includes(id)) || (K.gr && K.gr.ids.includes(id)));
      o.badge = !!(LT.k4s && LT.k4s.badges && LT.k4s.badges.list.some((b) => (b.id || b[0]) === 'spalten'));
      o.bigint = typeof BigInt === 'function';
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Mathe-Arena, Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sieben Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'mathe4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4] && R.shown4 && !R.shown1 && R.area.includes('spaltenrechner') && R.area.includes('kopfrechen-dojo'),
      JSON.stringify(R));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol für Elternbereich, Missionen, Sammelkarten) und in der Lernrunden-Auswahl, keine Schlüssel doppelt; Abzeichen „Rechenmeister“ vorhanden',
      R.info.every((x) => x[1] && x[2]) && R.learn.includes('spadd') && R.learn.includes('mal') && R.lintSkill.length === 0 && R.clash.length === 0 && R.badge && R.bigint, JSON.stringify([R.info, R.learn, R.lintSkill, R.clash, R.badge]));
    const P = await page.evaluate(`(${props})(140)`);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 1000);
    add(`Eigenschaftstests: je Fertigkeit ≥ 1000 Aufgaben (${JSON.stringify(P.total)}), Lint, genau eine richtige Antwort, unabhängiger Löser (BigInt) stimmt, zweiter Ziffernketten-Prüfer (Überträge, Entbündeln, Reste), Wiederaufbau, falsche Antworten abgelehnt, verfälschte Lösung erkannt, Lücken genau eine Lösung, Teiler nur 2 bis 10, Zahlenraum bis eine Million`,
      lowN.length === 0 && P.bad.length === 0, P.bad.slice(0, 5).join(' | ') + JSON.stringify(lowN));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 3);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 3): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt: je Stufe mindestens 15 verschiedene Aufgaben, jede Stufe liefert verlässlich; alle Aufgabenarten kommen vor (Addieren, Subtrahieren, mal einstellig und zweistellig, Dividieren, Fehler finden je Rechenart, Ziffern ergänzen je Rechenart, Überschlag, Probe)',
      !P.bad.some((b) => /verschiedene|Lücke:/.test(b)) && ['add', 'sub', 'mal1', 'mal2', 'div', 'fadd', 'fsub', 'fmal1', 'fmal2', 'fdiv', 'gadd', 'gsub', 'gmal1', 'gdiv', 'est', 'probe'].every((k) => P.extra.kinds[k] > 20),
      JSON.stringify(P.extra.kinds) + P.bad.filter((b) => /verschiedene|Lücke:/.test(b)).join(' | '));
    add('Unabhängiger Löser: von Hand gerechnete Aufgaben (Addition, Subtraktion mit Entbündeln, mal einstellig, Division mit Rest, Lücken, Überschlag, Probe, Fehler finden) stimmen', P.hand.length === 0, P.hand.slice(0, 5).join(' | '));
    add('Unabhängiger Löser rät nie: unsinnige Aufgaben (Zahl im Raster weicht ab, mehrdeutige Lücke, Lücke ohne Lösung, Überschlag mit zwei oder ohne passende Antwort, zwei Proben, Rechnung ohne Fehler) werden abgelehnt', P.rejected.length === 0, P.rejected.slice(0, 5).join(' | '));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('spaltenrechner'); });
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'spadd');
    await page.waitForSelector('.sp-q');
    await page.waitForTimeout(250);
  };
  /** Richtige oder falsche Eingabe durch Antippen der Oberfläche. col/gap: Ziffern am Ziffernblock; find: Zelle antippen; choice: Antwort antippen. which: 0 oder 1 (zwei verschiedene falsche). */
  const ANSWER = (page, right, which) => page.evaluate(async ([rightAns, w]) => {
    const t = window.__sp, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    if (t.ui === 'col' || t.ui === 'gap') {
      if (rightAns) t.a.forEach((d) => click($('.sp-key[data-key="' + d + '"]')));
      else click($('.sp-key[data-key="' + String((Number(t.a[0]) + 1 + (w || 0)) % 10) + '"]'));
    } else if (t.ui === 'find') {
      if (rightAns) click($('.sp-c.is-tap[data-test-correct]'));
      else click($$('.sp-c.is-tap:not([data-test-correct]):not(.is-out)')[w || 0]);
    } else {
      const o = rightAns ? t.a : t.opts.filter((x) => x !== t.a && !$$('.sp-opt.is-out').some((b) => b.dataset.opt === x))[0];
      click($('.sp-opt[data-opt="' + o.replace(/"/g, '\\"') + '"]'));
    }
    return t.ui;
  }, [right, which]);
  const KINDS = [['spadd', 'add', 3], ['spadd', 'add', 8], ['spsub', 'sub', 4], ['spsub', 'sub', 7], ['spmal', 'mal1', 3], ['spmal', 'mal2', 6], ['spgeteilt', 'div', 3], ['spgeteilt', 'div', 7],
    ['spfehler', 'fadd', 2], ['spfehler', 'fsub', 3], ['spfehler', 'fmal1', 4], ['spfehler', 'fmal2', 7], ['spfehler', 'fdiv', 8], ['spluecke', 'gadd', 2], ['spluecke', 'gsub', 4], ['spluecke', 'gmal1', 5], ['spluecke', 'gdiv', 8],
    ['spschaetz', 'est', 3], ['spschaetz', 'probe', 4]];
  /* [Beruhigungszeit] Nach dem Aufbau einer Aufgabe nimmt der Eingabebereich kurz keine Berührung an (Doppeltippen auf die Vorgängerantwort), danach schon */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'spadd', kind: 'add', lv: 3, pool: 60 });
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.sp-in'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.sp-in'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st1 || st1.cls || st1.pe === 'none') bad.push('Eingabebereich bleibt nach der Beruhigungszeit gesperrt: ' + JSON.stringify(st1));
    add('Beruhigungszeit: direkt nach dem Aufbau einer Aufgabe nimmt der Eingabebereich keine Berührung an (Doppeltippen), nach 0,7 s schon', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Spielen', async () => {
    const bad = [], seen = {};
    for (const [skill, kind, lv] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      try {
        await START(page, { skill, kind, lv, pool: 400 });
        const t1 = await page.evaluate(() => ({ ui: window.__sp.ui, k: window.__sp.k }));
        seen[skill + '/' + kind] = t1.ui;
        if (t1.k !== kind) bad.push(skill + kind + ' erzwungene Art ' + t1.k);
        await ANSWER(page, true);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: GEN_WAIT });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(skill + kind + ' richtig: ' + JSON.stringify(r1));
        await page.waitForFunction(() => document.querySelector('.sp-q') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: GEN_WAIT });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__sp.tip, a: window.__sp.a, show: window.__sp.show, q: window.__sp.q, ui: window.__sp.ui }));
        await ANSWER(page, false, 0);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht/.test(tip) || !tip.includes(t2.tip.slice(0, 20))) bad.push(skill + kind + ' Tipp fehlt/abweichend: ' + tip.slice(0, 60));
        if (/\d/.test(tip)) bad.push(skill + kind + ' Tipp enthält Ziffern: ' + tip.slice(0, 80));
        if (await page.$('.k4-next')) bad.push(skill + kind + ' „Weiter“ schon nach dem ersten Fehler');
        if (t2.ui === 'col' || t2.ui === 'gap') {
          const cells = await page.evaluate(() => ({ bad: document.querySelectorAll('.sp-c.is-bad').length, ok: document.querySelectorAll('.sp-c.is-ok').length }));
          if (cells.bad !== 1) bad.push(skill + kind + ' falsche Stelle nicht markiert: ' + JSON.stringify(cells));
          // „Stelle prüfen“: zweiter Fehler → noch kein „Weiter“, dritter → Lösung
          await page.waitForTimeout(900);
          await ANSWER(page, false, 0);
          await page.waitForTimeout(900);
          if (await page.$('.k4-next')) bad.push(skill + kind + ' „Weiter“ schon nach dem zweiten Fehler');
          if (!(await page.$('.k4-fb.is-tip'))) bad.push(skill + kind + ' Hinweis „Stelle prüfen“ fehlt');
          await ANSWER(page, false, 0);
        } else {
          await page.waitForTimeout(800);
          await ANSWER(page, false, 1);
        }
        await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
        const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next') }));
        if (!/Lösung/.test(miss.fb) || !miss.next) bad.push(skill + kind + ' Lösung/Weiter fehlt: ' + miss.fb.slice(0, 60));
        if (!miss.fb.includes(t2.show.slice(0, 12))) bad.push(skill + kind + ' Lösungstext fehlt „' + t2.show.slice(0, 20) + '“ ' + miss.fb.slice(0, 80));
        await page.click('.k4-next');
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: GEN_WAIT });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(skill + kind + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(skill + kind + lv + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Durchspielen je Art (' + KINDS.length + ' Arten: Addieren, Subtrahieren, mal einstellig/zweistellig, Dividieren, Fehler finden je Rechenart, Ziffern ergänzen je Rechenart, Überschlag, Probe): richtig zählt auf Anhieb; falsch → Tipp + „Stelle prüfen“ (ohne Ziffern) ohne „Weiter“; Rechnen/Ergänzen: dritter Fehler, Fehler finden/Auswahl: zweiter Fehler → Lösung + „Weiter“; Fehler ist je Fertigkeit gezählt und für morgen vorgemerkt',
      bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  /* Merkzeile: freie Notiz, wird nie bewertet; Zelle antippen setzt die Eingabestelle; richtige Ziffer wird nicht „verraten“ */
  if (only('spielen')) await guard('Merkzeile und Zellen', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
    await START(page, { skill: 'spadd', kind: 'add', lv: 3, pool: 200 });
    const bad = [];
    const R = await page.evaluate(async () => {
      const t = window.__sp, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const key = (d) => click($('.sp-key[data-key="' + d + '"]'));
      const o = { notes: $$('.sp-c.is-note').length, ans: $$('.sp-c.is-ans').length, want: t.a.length };
      // Merkzeile: drei Ziffern (auch „falsche“) eintragen: nichts wird bewertet
      const nc = $$('.sp-c.is-note');
      click(nc[nc.length - 2]); key('7'); await wait(50);
      click(nc[nc.length - 3]); key('9'); await wait(50);
      o.noteText = nc.map((n) => n.textContent).join('');
      o.bad = $$('.sp-c.is-bad').length; o.fb = $('.k4-fb').textContent;
      // die vorderste Zelle antippen (bei einer Ergebniszeile zuletzt in der Reihenfolge): sie wird zur Eingabestelle, Reihenfolge ist frei
      const ans = $$('.sp-c.is-ans');
      const first = ans[0];
      click(first); await wait(30);
      o.activeIsFirst = first.classList.contains('is-active');
      key(t.a[t.a.length - 1]); await wait(50); // Zelle ganz links = letzte in der Füllreihenfolge
      o.okAfterFirst = $$('.sp-c.is-ok').length;
      return o;
    });
    if (R.notes < 3 || R.ans !== R.want) bad.push('Zellen: ' + JSON.stringify(R));
    if (!/7/.test(R.noteText) || !/9/.test(R.noteText)) bad.push('Notiz nicht eingetragen: ' + R.noteText);
    if (R.bad !== 0 || R.fb.trim() !== '') bad.push('Merkzeile wurde bewertet: ' + JSON.stringify(R));
    if (!R.activeIsFirst || R.okAfterFirst !== 1) bad.push('freie Reihenfolge: ' + JSON.stringify(R));
    // jetzt die übrigen Ziffern richtig → auf Anhieb richtig trotz Notizen
    await page.evaluate(() => { const t = window.__sp; const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true })); const ans = [...document.querySelectorAll('.sp-c.is-ans')]; ans.forEach((cell, j) => { if (cell.classList.contains('is-ok')) return; click(cell); click(document.querySelector('.sp-key[data-key="' + t.a[ans.length - 1 - j] + '"]')); }); });
    await page.waitForFunction(() => { const x = LT.progress.profile.k4.skills.spadd; return x && x.n === 1; }, null, { timeout: 6000 }).catch(() => bad.push('Aufgabe nicht abgeschlossen'));
    const sk = await page.evaluate(() => { const x = LT.progress.profile.k4.skills.spadd || {}; return { n: x.n, ok: x.ok }; });
    if (sk.ok !== 1) bad.push('Notizen zählen als Fehler: ' + JSON.stringify(sk));
    add('Merkzeile (Überträge): freie Notiz, wird nie bewertet (kein Fehler, kein Hinweis), Zellen lassen sich in freier Reihenfolge antippen, die Aufgabe zählt trotz Notizen auf Anhieb', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* Fehler finden: Stellenverschiebung (ganze Zeile antippen) und Ziffer in der Zeile (jede Zelle der Zeile gilt nur, wenn es die Stelle ist) */
  /* [Doppeltipp] Ein versehentliches zweites Antippen derselben Taste kurz nach einer richtigen Ziffer ist kein Fehler (kein Tipp, keine rote Zelle);
     dieselbe falsche Ziffer später (nach der Schutzzeit) zählt dagegen als Fehler. */
  if (only('spielen')) await guard('Doppeltipp', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
    await START(page, { skill: 'spadd', kind: 'add', lv: 4, pool: 200 });
    const bad = [];
    const o = await page.evaluate(async () => {
      const t = window.__sp, $ = (x) => document.querySelector(x), $$ = (x) => [...document.querySelectorAll(x)], wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const key = (d) => click($('.sp-key[data-key="' + d + '"]'));
      let i = 0; while (i < t.a.length - 1 && t.a[i] === t.a[i + 1]) i++;
      if (i >= t.a.length - 1) return { skip: true };
      for (let k = 0; k <= i; k++) key(t.a[k]); // richtig und schnell hintereinander (auch gleiche Ziffern) ist erlaubt
      const okAfter = $$('.sp-c.is-ok').length;
      key(t.a[i]); // Doppeltipp: wäre in der nächsten Stelle falsch
      await wait(120);
      const quick = { bad: $$('.sp-c.is-bad').length, tip: !!$('.k4-fb.is-tip'), ok: $$('.sp-c.is-ok').length };
      await wait(450);
      key(t.a[i]); // dieselbe falsche Ziffer nach der Schutzzeit: echter Fehler
      await wait(200);
      const late = { bad: $$('.sp-c.is-bad').length, tip: !!$('.k4-fb.is-tip') };
      return { i, okAfter, quick, late };
    });
    if (o.skip) bad.push('Aufgabe ohne zwei verschiedene Ziffern nacheinander');
    else {
      if (o.okAfter !== o.i + 1) bad.push('schnell eingegebene richtige Ziffern nicht alle angenommen: ' + JSON.stringify(o));
      if (o.quick.bad !== 0 || o.quick.tip || o.quick.ok !== o.i + 1) bad.push('Doppeltipp zählt als Fehler: ' + JSON.stringify(o.quick));
      if (o.late.bad !== 1 || !o.late.tip) bad.push('falsche Ziffer nach der Schutzzeit wird nicht als Fehler gezählt: ' + JSON.stringify(o.late));
    }
    add('Doppeltipp: dieselbe Taste kurz nach einer richtigen Ziffer ist kein Fehler (kein Tipp), schnell eingegebene richtige Ziffern gelten, dieselbe falsche Ziffer nach der Schutzzeit zählt als Fehler', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Fehler finden: Zeile', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(`(${FORCE})(null)`);
    const found = await page.evaluate(() => { const S = LT.k4.sp; for (let i = 0; i < 600; i++) { const t = S.genRaw('spfehler', 7); if (t.a.c === null) return { ok: true, q: t.q, a: t.a }; } return { ok: false }; });
    const bad = [];
    if (!found.ok) bad.push('keine Stellenverschiebung erzeugt');
    else {
      const r = await page.evaluate(() => { const S = LT.k4.sp; for (let i = 0; i < 600; i++) { const t = S.genRaw('spfehler', 7); if (t.a.c === null) { const row = t.grid.rows[t.a.r]; const cs = row.cells.map((v, c) => c).filter((c) => /^[0-9]$/.test(row.cells[c])); return cs.every((c) => S.check(t, { r: t.a.r, c })) && !S.check(t, { r: t.a.r - 1, c: cs[0] }) && !S.check(t, { r: 0, c: 0 }); } } return false; });
      if (!r) bad.push('Stellenverschiebung: nicht jede Zelle der Zeile gilt oder andere Zeile gilt');
    }
    add('Fehler finden: bei einer falsch eingerückten Zeile gilt jede Ziffer dieser Zeile, aber keine andere Zeile', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const S = LT.k4.sp, t = S.gen('spgeteilt', 4);
      const sk = LT.progress.profile.k4.skills;
      sk.spgeteilt = { lv: 4, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 4 };
      window.__rt = t;
    });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('spaltenrechner'); });
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="spgeteilt"]');
    await page.waitForSelector('.sp-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.sp-q').textContent.replace(/\u00a0/g, ' '), want: window.__rt.q, same: JSON.stringify(window.__sp.grid) === JSON.stringify(window.__rt.grid) && JSON.stringify(window.__sp.a) === JSON.stringify(window.__rt.a) }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“, Aufgabe unverändert)', r.review && r.q === r.want && r.same, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('spaltenrechner'); });
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'), small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: sieben Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 7 && pick.mix && pick.small >= 44 && pick.names.join() === 'Addieren,Subtrahieren,Multiplizieren,Dividieren,Fehler finden,Ziffern ergänzen,Überschlag und Probe', JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.sp-q');
    const pos = []; let maxDone = 0; const uis = new Set();
    for (let i = 0; i < 100; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.sp-leg') || {}).textContent || '', done: document.querySelectorAll('.sp-gear.is-done').length, gears: document.querySelectorAll('.sp-gear').length, ui: window.__sp && window.__sp.ui }));
      if (s.st.ended) break;
      if (s.leg) pos.push(s.leg);
      if (s.ui) uis.add(s.ui);
      maxDone = Math.max(maxDone, s.done);
      if (s.gears !== 8 && s.leg) pos.push('ZAHNRÄDER ' + s.gears);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('spaltenrechner'), items: Object.keys((LT.progress.profile.items || {}).spaltenrechner || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    const legs = Array.from(new Set(pos));
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Aufgaben, die Maschine zählt die Zahnräder (1 bis 8 von 8, immer 8 Zahnräder, sie drehen sich der Reihe nach), Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.length >= 6 && !legs.some((l) => /ZAHNRÄDER/.test(l)) && maxDone >= 6 && end.items.length >= 1 && end.items.every((k) => IDS.includes(k)) && end.skills.every((k) => IDS.includes(k)), JSON.stringify([legs, maxDone, [...uis], end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('spaltenrechner', { from: 'area' }); });
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.sp-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.sp-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame('spaltenrechner', { from: 'area' }); });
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

  /* ======================= 3D: Rechenmaschine auf der Insel ======================= */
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
      const isl = LT.w3d.islands.mathe4, names = []; let tris = 0;
      const root = isl && (isl.group || isl);
      if (root && root.traverse) root.traverse((o) => { if (o.name) names.push(o.name); if (o.name === 'rechenmaschine' && o.geometry) tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      return { has: !!isl, maschine: names.filter((n) => n === 'rechenmaschine').length, stand: names.includes('markt-stand'), zeppelin: names.includes('zeppelin'), tris: Math.round(tris), frames: LT.w3d.stats.frames };
    });
    add('3D-Insel „Mathe-Arena“: die Rechenmaschine steht auf der Insel (ein einziges Mesh, Marktstand und Luftschiff bleiben), Bilder laufen, keine Fehler', started === true && R.has && R.maschine === 1 && R.stand && R.zeppelin && R.frames > f0 && R.tris < 3000 && errs.length === 0, JSON.stringify([started, R, f0]) + errs.join(' | '));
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
    /* Bedienelement: groß genug und bei ganz oben oder ganz unten gescrollter Bühne (oder in der Mitte) vollständig im Bild und nicht unter Flo */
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
    /* Ausgangsstellung ohne Scrollen des Prüfers: jede Taste des Ziffernblocks liegt im Bild und ist wirklich getroffen (nicht von Flo oder dem Rand verdeckt) */
    const padFree = async (label) => {
      for (let i = 0; i < 40 && document.querySelector('.k4-settling'); i++) await wait(50); // in der Beruhigungszeit (700 ms) sind die Tasten absichtlich nicht antippbar: elementFromPoint sähe sie nicht
      if (W >= H) return; // Querformat: der Block steht in der Spalte rechts und darf scrollen (wird von reachable() geprüft)
      const sb = R(stage());
      $$('.sp-key').forEach((k) => {
        if (!(k.offsetWidth > 0)) return;
        const r = R(k), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const top = document.elementFromPoint(x, y);
        chk(r.top >= sb.top - 1 && r.bottom <= sb.bottom + 1 && r.left >= -1 && r.right <= W + 1, label + ' [Taste verdeckt] Taste ' + k.dataset.key + ' liegt nicht im Bild ' + box(k) + ' Bühne ' + Math.round(sb.top) + '-' + Math.round(sb.bottom));
        chk(top === k || k.contains(top), label + ' [Taste verdeckt] Taste ' + k.dataset.key + ' wird in der Ausgangsstellung von ' + (top ? (top.className && top.className.baseVal !== undefined ? 'svg' : top.className) || top.tagName : '?') + ' überdeckt');
      });
    };
    const part = (sel, label) => { $$(sel).forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' ' + i); }); };
    const inBox = (sel, label) => $$(sel).forEach((n, i) => chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + i + ' Text ragt heraus ' + n.scrollWidth + '>' + n.clientWidth));
    const check = async (label) => {
      stage().scrollTop = 0; await wait(60);
      const q = $('.sp-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.sp-key, .sp-c.is-ans, .sp-c.is-note, .sp-c.is-tap, .sp-opt, .k4-next', label);
      inBox('.sp-opt, .sp-lab, .sp-hc, .sp-c, .sp-key', label);
      noHScroll(label); infinite($('.sp-wrap'), label);
      $$('.sp-main > *, .sp-in > *').forEach((n, i) => { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': Teil ' + i + ' ragt seitlich ' + box(n)); });
      const calc = $('.sp-calc'); if (calc) { const r = R(calc); chk(r.left >= -1 && r.right <= W + 1 && calc.scrollWidth <= calc.clientWidth + 1, label + ': Rechnung ragt heraus ' + box(calc) + ' ' + calc.scrollWidth + '>' + calc.clientWidth); $$('.sp-c, .sp-lab').forEach((c, i) => { const cr = R(c); if (c.offsetWidth && cr.right > r.right + 1) bad.push(label + ': Zelle ' + i + ' ragt aus der Rechnung ' + box(c)); }); }
      const m = $('.sp-machine'); if (m && m.offsetWidth > 0) { const a = R(m); $$('.sp-gear').forEach((c, i) => { const r = R(c); chk(r.left >= a.left - 1 && r.right <= a.right + 1 && r.top >= a.top - 1 && r.bottom <= a.bottom + 1, label + ': Zahnrad ' + i + ' nicht in der Maschine'); }); chk($$('.sp-gear').length === 8, label + ': Zahnräder ' + $$('.sp-gear').length); }
      stage().scrollTop = 0;
    };
  `;
  const SCEN = [['spadd', 'add', 8], ['spadd', 'add', 3], ['spsub', 'sub', 8], ['spmal', 'mal1', 5], ['spmal', 'mal2', 8], ['spgeteilt', 'div', 8], ['spgeteilt', 'div', 3], ['spfehler', 'fadd', 6], ['spfehler', 'fmal2', 7], ['spfehler', 'fdiv', 8],
    ['spluecke', 'gadd', 6], ['spluecke', 'gdiv', 8], ['spluecke', 'gmal1', 8], ['spschaetz', 'est', 7], ['spschaetz', 'probe', 8]];
  const WITH_HINT = ['spadd/add', 'spsub/sub', 'spmal/mal2', 'spgeteilt/div', 'spfehler/fmal2', 'spluecke/gdiv', 'spschaetz/probe'];
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('spaltenrechner'); });
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(300); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
      // [Auswahl gescrollt] Ist die Fertigkeits-Auswahl nach unten gescrollt, darf die neue Aufgabe nicht mitscrollen: die Frage steht oben im Bild
      await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; [...document.querySelectorAll('.k4-skill')].pop().click(); });
      await page.waitForSelector('.sp-q');
      await page.waitForTimeout(300);
      await run('Auswahl gescrollt', `const qn = $('.sp-q'); chk(R(qn).top >= R(stage()).top - 1, '[Auswahl gescrollt] Frage oben abgeschnitten ' + box(qn) + ' Bühne ' + Math.round(R(stage()).top) + ' scrollTop ' + stage().scrollTop);`);
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('spaltenrechner'); });
      await page.waitForSelector('.k4-skill');
      for (const [skill, kind, lv] of SCEN) {
        const label = `${skill}/${kind}${lv}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, pool: 120 })})`);
          await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('spaltenrechner'); });
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.sp-q');
          await page.waitForTimeout(250);
          await run(label + ' Ausgangsstellung', `await padFree('${label}');`);
          await run(label, `await check('${label}');`);
          if (WITH_HINT.includes(`${skill}/${kind}`)) {
            await ANSWER(page, false, 0);
            await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 });
            await run(label + ' nach Tipp', `await wait(900); await padFree('${label} Tipp'); await check('${label} Tipp'); const fb = $('.k4-fb'); stage().scrollTop = 0; chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb));`);
            const ui = await page.evaluate(() => window.__sp.ui);
            if (ui === 'col' || ui === 'gap') { await page.waitForTimeout(700); await ANSWER(page, false, 0); await page.waitForTimeout(900); await ANSWER(page, false, 0); } else { await page.waitForTimeout(700); await ANSWER(page, false, 1); }
            await page.waitForSelector('.k4-fb.is-miss', { timeout: 5000 });
            await run(label + ' nach Lösung', `await wait(900); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          }
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Spaltenrechner (Auswahl; Addieren bis sechs Spalten, Subtrahieren, mal zweistellig, Dividieren, Fehler finden, Ziffern ergänzen, Überschlag, Probe; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
