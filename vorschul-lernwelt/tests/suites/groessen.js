/* ==========================================================================
   Klasse 4 – Größen-Markt (js/games/klasse4/groessen-tasks.js, groessen-markt.js, css/k4-groessen.css, js/world3d/islands/markt.js).
   Teil der Suite „klasse4“ (Jobs „groessen-logik“, „groessen-spielen“, „groessen-welt“, „groessen-layout0“ … „groessen-layout6“):
   node tests/smoke.js --suite=klasse4 --job=groessen-logik

   - Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), Einbindung in index.html
   - Anmeldung (Bereich, Stufe, Lernstufen-Filter, Art, Fertigkeiten im gemeinsamen Verzeichnis, Elterntext, Stufentexte)
   - Eigenschaftstests (tests/lib/groessen-props.js, auch tests/lint-groessen.js): je Fertigkeit und Stufe 140 Aufgaben (8 × 140 = 1120 je Fertigkeit):
     Lint, genau eine richtige Antwort, UNABHÄNGIGER Löser (BigInt, nur aus dem Text) = Lösung, Wiederaufbau, falsche Antworten abgelehnt,
     Kommaschreibweise (2,5 = 2,50), Normalform bei zwei Feldern, Zeit ohne Dezimalzahlen, Schwierigkeit steigt (Spearman ≥ 0,75),
     Lücken, von Hand gerechnete Aufgaben, abgelehnte Unsinnstexte, Rundreise Schreibweise ⇔ Lesen, Schätzliste
   - Spielen durch Antippen (Zahlenblock mit Komma, Auswahl, Vergleichen, Ordnen, Fahrplan): richtig, falsch mit Tipp, Lösung + „Weiter“,
     Fehler fließen ins Können, Wiederholung von gestern, Runde bis zum Ende (acht Kisten), Zeitlimit wie in Stufe A
   - Layout in sieben Größen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   - 3D: Marktstand auf der Insel der Mathe-Arena
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open, seedScript } = require('./profiles-lib');
const props = require('../lib/groessen-props');

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['grgeld', 'grlaenge', 'grgewicht', 'grhohl', 'grzeit', 'grsach'];

/** Läuft im Browser: erzwingt Aufgaben einer Art (und Stufe); wählt unter mehreren die mit dem längsten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const G = LT.k4.gr, g = G.__gen || (G.__gen = G.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__zt = null;
  G.gen = (id, lv) => {
    if (!f) { const t = g(id, lv); window.__zt = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      if (f.comma === true && t.comma !== true) continue;
      if (f.comma === false && (t.ui !== 'pad' || t.comma !== false)) continue;
      if (f.two && !(t.a.length === 2 && Number(t.a[0]) > 0 && t.fields[0] !== 'Stunde')) continue;
      const sc = JSON.stringify([t.q, t.opts, t.items, t.cmp, t.table, t.note]).length;
      if (sc > score) { best = t; score = sc; }
    }
    window.__zt = best || g(f.skill, f.lv);
    return window.__zt;
  };
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt' (3D), 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function groessen(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Größen-Markt: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-groessen.css', 'js/games/klasse4/groessen-markt.js', 'js/games/klasse4/groessen-tasks.js', 'js/world3d/islands/markt.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Maerz|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf|dreissig|Dreissig|Groessen|Gewichte|Woerter|Raetsel)\b/);
      if (m && m[1] !== 'Gewichte') bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal (ältere Safari-Versionen)');
    }
    const idx = read('index.html');
    const a = idx.indexOf('js/games/klasse4/groessen-tasks.js'), b = idx.indexOf('js/games/klasse4/groessen-markt.js'), k = idx.indexOf('js/games/klasse4/_k4.js');
    if (!(k > 0 && a > k && b > a)) bad.push('index.html: Reihenfolge _k4 → Aufgaben → Oberfläche');
    if (!/<script charset="utf-8" src="js\/games\/klasse4\/groessen-tasks\.js">/.test(idx) || !/<script charset="utf-8" src="js\/games\/klasse4\/groessen-markt\.js">/.test(idx)) bad.push('index.html: charset');
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/markt\.js">/.test(idx) || idx.indexOf('islands/markt.js') < idx.indexOf('islands/mathe4.js')) bad.push('index.html: 3D-Marktstand nach mathe4.js');
    if (!/<link rel="stylesheet" href="css\/k4-groessen\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt-Literal, in index.html eingebunden (Reihenfolge, charset)', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const g = LT.games['groessen-markt'], K = LT.k4, G = K.gr, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((s) => s.length > 60)], title: g.title } : null;
      o.shown4 = LT.gameShown('groessen-markt'); o.shown1 = LT.gameShown('groessen-markt', 'klasse1');
      o.area = LT.shownGamesOfArea('mathe4').map((x) => x.id);
      o.info = G.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.dojoInfo = K.skillInfo('mal') && K.skillInfo('mal').title;
      o.lintSkill = G.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      o.clash = G.ids.filter((id) => (K.dojo && K.dojo.ids.includes(id)) || (K.zep && K.zep.ids.includes(id)));
      o.badge = !!(LT.k4s && LT.k4s.badges && LT.k4s.badges.list.some((b) => (b.id || b[0]) === 'markt'));
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Mathe-Arena, Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sechs Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'mathe4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4] && R.shown4 && !R.shown1 && R.area.includes('groessen-markt') && R.area.includes('kopfrechen-dojo'),
      JSON.stringify(R));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol für Elternbereich, Missionen, Sammelkarten) und in der Lernrunden-Auswahl, keine Schlüssel doppelt; Abzeichen „Markthändler“ vorhanden',
      R.info.every((x) => x[1] && x[2]) && R.learn.includes('grgeld') && R.learn.includes('mal') && R.dojoInfo && R.lintSkill.length === 0 && R.clash.length === 0 && R.badge, JSON.stringify([R.info, R.learn, R.lintSkill, R.clash, R.badge]));
    const P = await page.evaluate(`(${props})(140)`);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 1000);
    add(`Eigenschaftstests: je Fertigkeit ≥ 1000 Aufgaben (${JSON.stringify(P.total)}), Lint, genau eine richtige Antwort, unabhängiger Löser (BigInt, nur aus dem Text) stimmt, Wiederaufbau, falsche Antworten abgelehnt, Kommaschreibweise (2,5 = 2,50), Normalform bei zwei Feldern, Zeit ohne Dezimalzahlen`,
      lowN.length === 0 && P.bad.length === 0, P.bad.slice(0, 5).join(' | ') + JSON.stringify(lowN));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 3);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 3): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt und Lücken: je Stufe mindestens 15 verschiedene Aufgaben, jede Aufgabenart jeder Stufe liefert verlässlich', !P.bad.some((b) => /verschiedene|Lücke/.test(b)), P.bad.filter((b) => /verschiedene|Lücke/.test(b)).join(' | '));
    add('Unabhängiger Löser: von Hand gerechnete Aufgaben (Umwandeln, Komma, Rechnen, Uhrzeiten, Zeitspannen über Mitternacht, Monate, Einkauf, Rückgeld …) stimmen', P.hand.length === 0, P.hand.slice(0, 5).join(' | '));
    add('Unabhängiger Löser rät nie: unsinnige Texte (falsche Größe, Rest passt nicht, negatives Ergebnis, Mitternacht ohne Hinweis, Division geht nicht auf …) werden abgelehnt', P.rejected.length === 0, P.rejected.slice(0, 5).join(' | '));
    add(`Schreibweise ⇔ Lesen: ${P.trips} Rundreisen (gemischt, Komma, ganze Zahl, kanonische Antwort) über alle benachbarten Einheitenpaare`, P.trip.length === 0 && P.trips > 3000, P.trip.slice(0, 5).join(' | '));
    add(`Einheit zuordnen: ${P.extra.estCount} Schätzaufgaben (${JSON.stringify(P.extra.estPerDim)}), genau eine Angabe im Bereich, Bereich höchstens 6-mal so breit wie sein Anfang, falsche Angaben mindestens 5-mal außerhalb`, P.estBad.length === 0, P.estBad.slice(0, 5).join(' | '));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('groessen-markt'); });
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'grgeld');
    await page.waitForSelector('.gm-q');
    await page.waitForTimeout(250);
  };
  /** Richtige oder falsche Antwort durch Antippen der Oberfläche geben (Zahlenblock mit Komma-Taste). which: 0 oder 1 (zwei verschiedene falsche). */
  const ANSWER = (page, right, which) => page.evaluate(async ([rightAns, w]) => {
    const t = window.__zt, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const typed = (vals) => { vals.forEach((v) => { String(v).split('').forEach((c) => click($('.k4-key[data-key="' + (c === ',' ? 'comma' : c) + '"]'))); click($('.k4-ok')); }); };
    if (t.ui === 'pad') {
      const a = t.a.slice();
      if (!rightAns) { const l = a[a.length - 1]; a[a.length - 1] = l.slice(0, -1) + String((Number(l.slice(-1)) + 1 + (w || 0)) % 10); }
      typed(a);
    } else if (t.ui === 'choice') {
      const o = rightAns ? t.a : t.opts.filter((x) => x !== t.a && !$$('.gm-opt.is-out').some((b) => b.dataset.opt === x))[0];
      click($('.gm-opt[data-opt="' + o.replace(/"/g, '\\"') + '"]'));
    } else if (t.ui === 'sort') {
      const order = rightAns ? t.a : t.a.slice().reverse();
      $$('.gm-slot.is-filled').forEach(click);
      order.forEach((v) => click($('.gm-tile[data-v="' + v.replace(/"/g, '\\"') + '"]')));
      await wait(30);
      click($('[data-act="done"]'));
    } else if (t.ui === 'cmp') {
      const s = rightAns ? t.a : ['<', '=', '>'].filter((x) => x !== t.a && !$('.gm-sign[data-sign="' + x + '"]').disabled)[0];
      click($('.gm-sign[data-sign="' + s + '"]'));
    }
    return t.ui;
  }, [right, which]);
  const KINDS = [['grgeld', 'rx', 2], ['grgeld', 'coins', 1], ['grgeld', 'cmp', 2], ['grgeld', 'sort', 4], ['grgeld', 's:markt0', 4], ['grlaenge', 'est', 1], ['grlaenge', 'rx', 3], ['grgewicht', 'rx', 3], ['grhohl', 'cnt', 6], ['grzeit', 'z24', 2], ['grzeit', 'z12', 5],
    ['grzeit', 'zfp1', 6], ['grzeit', 'zsp', 4], ['grzeit', 'zwd', 3], ['grsach', 's:vergleich', 7], ['grsach', 's:laster', 2]];
  /* [Beruhigungszeit] Nach dem Aufbau einer Aufgabe nimmt der Eingabebereich kurz keine Berührung an (Doppeltippen auf die Vorgängerantwort), danach schon */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'grgeld', kind: 'rx', lv: 2, pool: 60 });
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.gm-in'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.gm-in'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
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
        const t1 = await page.evaluate(() => ({ ui: window.__zt.ui, k: window.__zt.k }));
        seen[skill + '/' + kind] = t1.ui;
        if (t1.k !== kind) bad.push(skill + kind + ' erzwungene Art ' + t1.k);
        await ANSWER(page, true);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 6000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(skill + kind + ' richtig: ' + JSON.stringify(r1));
        await page.waitForFunction(() => document.querySelector('.gm-q') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: 6000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__zt.tip, a: window.__zt.a, show: window.__zt.show, q: window.__zt.q, ui: window.__zt.ui }));
        await ANSWER(page, false, 0);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht/.test(tip) || !tip.includes(t2.tip.slice(0, 20))) bad.push(skill + kind + ' Tipp fehlt/abweichend: ' + tip.slice(0, 60));
        if (await page.$('.k4-next')) bad.push(skill + kind + ' „Weiter“ schon nach dem ersten Fehler');
        await page.waitForTimeout(700);
        await ANSWER(page, false, 1);
        await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
        const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next') }));
        if (!/Lösung/.test(miss.fb) || !miss.next) bad.push(skill + kind + ' Lösung/Weiter fehlt: ' + miss.fb.slice(0, 60));
        const want = t2.ui === 'pad' ? t2.show : t2.ui === 'choice' ? t2.a : t2.ui === 'cmp' ? t2.a : t2.a[0];
        if (!miss.fb.includes(want)) bad.push(skill + kind + ' Lösung nicht im Text „' + want + '“ ' + miss.fb.slice(0, 80));
        await page.click('.k4-next');
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 6000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(skill + kind + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(skill + kind + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Durchspielen je Art (' + KINDS.length + ' Arten: Umwandeln mit/ohne Komma, Münzen, Vergleichen, Ordnen, Einkauf, Einheit zuordnen, Zählen, Uhrzeiten, Fahrplan, Zeitspanne, Wochentag, Vergleich, Lastwagen): richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“; nochmal falsch → Lösung + „Weiter“; Fehler ist je Fertigkeit gezählt und für morgen vorgemerkt',
      bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  if (only('spielen')) await guard('Eingabeformate', async () => {
    const bad = [];
    const click = `(n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }))`;
    const typeIn = (page, vals) => page.evaluate(`((vals) => { const click = ${click}; vals.forEach((v) => { String(v).split('').forEach((c) => click(document.querySelector('.k4-key[data-key="' + (c === ',' ? 'comma' : c) + '"]'))); click(document.querySelector('.k4-ok')); }); })(${JSON.stringify(vals)})`);
    // (1) Kommazahl: 2,5 und 2,50 zählen gleich; die Komma-Taste ist da
    const p1 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p1, { skill: 'grlaenge', kind: 'rx', lv: 3, pool: 600, comma: true });
    const t1 = await p1.evaluate(() => window.__zt);
    if (t1.comma !== true || !/mit Komma/.test(t1.q)) bad.push('erzwungene Kommaaufgabe fehlt ' + t1.q);
    if (!(await p1.evaluate(() => !!document.querySelector('.k4-key[data-key="comma"]')))) bad.push('Komma-Taste fehlt bei ' + t1.q);
    await typeIn(p1, [t1.a[0] + (/,/.test(t1.a[0]) ? '0' : ',0')]); // eine Null zu viel: gleicher Wert
    await p1.waitForSelector('.k4-fb.is-ok', { timeout: 5000 }).catch(() => bad.push('„' + t1.a[0] + '0“ statt „' + t1.a[0] + '“ wird nicht als richtig gewertet: ' + t1.q));
    await p1.context().close();
    // (2) ganze Zahl: keine Komma-Taste
    const p2 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p2, { skill: 'grlaenge', kind: 'rx', lv: 2, pool: 600, comma: false });
    const t2 = await p2.evaluate(() => window.__zt);
    if (await p2.evaluate(() => !!document.querySelector('.k4-key[data-key="comma"]'))) bad.push('Komma-Taste bei ganzer Zahl: ' + t2.q);
    await p2.context().close();
    // (3) zwei Felder: Hinweis zur Normalform; nicht normierte Eingabe (3 € 125 ct statt 4 € 25 ct) gilt nicht
    const p3 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p3, { skill: 'grgeld', kind: 'rx', lv: 2, pool: 600, two: true });
    const t3 = await p3.evaluate(() => window.__zt);
    const note = await p3.evaluate(() => (document.querySelector('.gm-note') || {}).textContent || '');
    if (!/weniger als 100 stehen/.test(note)) bad.push('Hinweis zur Normalform fehlt: ' + note);
    await typeIn(p3, [String(Number(t3.a[0]) - 1), String(Number(t3.a[1]) + 100)]);
    await p3.waitForSelector('.k4-fb.is-tip', { timeout: 5000 }).catch(() => bad.push('nicht normierte Eingabe wird nicht als falsch gewertet: ' + t3.q + ' ' + JSON.stringify(t3.a)));
    await p3.context().close();
    add('Eingabeformate: 2,5 und 2,50 zählen gleich (Komma-Taste nur bei „mit Komma“), bei zwei Feldern steht der Hinweis zur Normalform da und eine nicht normierte Eingabe (3 € 125 ct statt 4 € 25 ct) gilt nicht', bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  if (only('spielen')) await guard('Fahrplan', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
    await START(page, { skill: 'grzeit', kind: 'zfp1', lv: 6, pool: 400 });
    const r = await page.evaluate(() => ({ rows: document.querySelectorAll('.gm-trow').length, head: [...document.querySelectorAll('.gm-trow.is-head .gm-tcell')].map((c) => c.textContent), t: window.__zt.table.rows.length }));
    add('Fahrplan: Tabelle mit Kopfzeile und allen Haltestellen sichtbar', r.rows === r.t + 1 && r.head.join() === 'Haltestelle,Zug A,Zug B,Zug C', JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const G = LT.k4.gr, t = G.gen('grlaenge', 3);
      const sk = LT.progress.profile.k4.skills;
      sk.grlaenge = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 3 };
      window.__rt = t;
    });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('groessen-markt'); });
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="grlaenge"]');
    await page.waitForSelector('.gm-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.gm-q').textContent + ' ' + ((document.querySelector('.gm-ans') || {}).textContent || ''), want: window.__rt.q }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“, Text unverändert)', r.review && r.q.replace(/\s+/g, ' ').trim().replace(/^Welches Zeichen passt\?.*$/, '') === r.want.replace(/\s+/g, ' ').trim().replace(/^Welches Zeichen passt\?.*$/, ''), JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('groessen-markt'); });
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'), small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: sechs Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 6 && pick.mix && pick.small >= 44 && pick.names.join() === 'Geld,Längen,Gewichte,Hohlmaße,Zeit,Sachaufgaben', JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.gm-q');
    const pos = []; let maxFull = 0;
    for (let i = 0; i < 80; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.gm-leg') || {}).textContent || '', full: document.querySelectorAll('.gm-crate.is-full').length, crates: document.querySelectorAll('.gm-crate').length }));
      if (s.st.ended) break;
      if (s.leg) pos.push(s.leg);
      maxFull = Math.max(maxFull, s.full);
      if (s.crates !== 8 && s.leg) pos.push('KISTEN ' + s.crates);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('groessen-markt'), items: Object.keys((LT.progress.profile.items || {})['groessen-markt'] || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    const legs = Array.from(new Set(pos));
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Aufgaben, der Marktstand zählt die Kisten (1 bis 8 von 8, immer 8 Kisten, Kisten füllen sich), Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.length >= 6 && !legs.some((l) => /KISTEN/.test(l)) && maxFull >= 6 && end.items.length >= 1 && end.items.every((k) => IDS.includes(k)) && end.skills.every((k) => IDS.includes(k)), JSON.stringify([legs, maxFull, end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('groessen-markt', { from: 'area' }); });
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.gm-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.gm-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame('groessen-markt', { from: 'area' }); });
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

  /* ======================= 3D: Marktstand auf der Insel ======================= */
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
      const isl = LT.w3d.islands.mathe4, names = [];
      const root = isl && (isl.group || isl);
      if (root && root.traverse) root.traverse((o) => { if (o.name) names.push(o.name); });
      return { has: !!isl, stand: names.filter((n) => n === 'markt-stand').length, zeppelin: names.includes('zeppelin'), place: JSON.stringify(LT.w3d.place), frames: LT.w3d.stats.frames, calls: LT.w3d.stats.calls || 0 };
    });
    /* [Marktstand frei] Kein Wahrzeichen der Insel (Rechenschule, Rakete, Zehnerfeld …) wird vom Marktstand überdeckt: die Grundflächen (x, z) dürfen sich nicht schneiden */
    const O = await page.evaluate(() => {
      const isl = LT.w3d.islands.mathe4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE, rows = [];
      if (!root || !root.children || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      root.children.forEach((c, i) => { const b = new THREE.Box3().setFromObject(c); if (b.isEmpty()) return; const sz = b.getSize(new THREE.Vector3()); rows.push({ n: c.name || ('#' + i), x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: b.min.y, y1: b.max.y, w: sz.x, d: sz.z }); });
      return { rows };
    });
    const ms = O.rows && O.rows.find((r) => r.n === 'markt-stand');
    const hits = ms ? O.rows.filter((r) => r !== ms && !['zeppelin-bahn', 'zeppelin', 'wiese', 'beschriftung', 'merged', 'beweglich'].includes(r.n) && r.x0 < ms.x1 - 0.05 && r.x1 > ms.x0 + 0.05 && r.z0 < ms.z1 - 0.05 && r.z1 > ms.z0 + 0.05 && r.y0 < ms.y1 && r.y1 > ms.y0).map((r) => r.n + ' ' + [r.x0, r.x1, r.z0, r.z1].map((v) => v.toFixed(1)).join('/')) : ['kein Marktstand ' + JSON.stringify(O).slice(0, 300)];
    add('3D-Insel „Mathe-Arena“: der Marktstand überdeckt kein anderes Wahrzeichen (Grundflächen frei)', hits.length === 0, hits.join('; ') + ' || Stand ' + (ms ? [ms.x0, ms.x1, ms.z0, ms.z1].map((v) => v.toFixed(1)).join('/') : '?') + ' alle: ' + (O.rows || []).map((r) => r.n + ':' + [r.x0, r.x1, r.z0, r.z1].map((v) => Math.round(v)).join('/')).join(' '));
    add('3D-Insel „Mathe-Arena“: der Marktstand steht auf der Insel (ein einziges Wahrzeichen, das Luftschiff bleibt), Bilder laufen, keine Fehler', started === true && R.has && R.stand === 1 && R.zeppelin && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0]) + errs.join(' | '));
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
      const q = $('.gm-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.gm-opt, .gm-sign, .gm-tile, .gm-slot, .gm-go, .k4-key, .k4-ok, .k4-field, .k4-next', label);
      inBox('.gm-opt, .gm-tile, .gm-slot, .gm-term, .gm-sign, .gm-tcell, .k4-field, .gm-ans, .gm-note', label);
      /* Korrektur M5: im flachen Querformat (iPhone quer, Höhe ≤ 360) stehen Frage und Bedienung nebeneinander – beides zugleich im Bild, ohne zu wischen */
      if (W > H && H <= 360 && !$('.gm-table') && !$('.gm-sort')) {
        chk(q && R(q).bottom <= sb.bottom + 2, label + ': [flach] Frage nicht ganz im Bild ' + (q && box(q)) + ' Bühne unten ' + Math.round(sb.bottom));
        const longOpts = !!$('.gm-wrap.is-longopts'); // vier lange Münz-Angaben passen im flachen Querformat nicht alle ins Bild (dort wird gescrollt)
        $$('.k4-ok, .gm-opt, .gm-sign').filter((n) => n.offsetWidth > 0).forEach((n, i) => { if (!longOpts || i === 0) chk(R(n).bottom <= sb.bottom + 2 && R(n).top >= sb.top - 1, label + ': [flach] Bedienung ' + i + ' nicht im Bild ' + box(n) + ' Bühne unten ' + Math.round(sb.bottom)); });
        const gi = $('.gm-in'); chk(!gi || R(gi).left > R(q).right - 4, label + ': [flach] Bedienung nicht neben der Frage');
      }
      noHScroll(label); infinite($('.gm-wrap'), label);
      $$('.gm-main > *').forEach((n, i) => { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': Teil ' + i + ' ragt seitlich ' + box(n)); });
      const tb = $('.gm-table'); if (tb) { const r = R(tb); chk(r.left >= -1 && r.right <= W + 1 && r.width > 185, label + ': Fahrplan ' + box(tb)); $$('.gm-tcell').forEach((c, i) => chk(c.scrollWidth <= c.clientWidth + 1, label + ': Fahrplanzelle ' + i + ' ragt heraus')); }
      const stl = $('.gm-stall'); if (stl && stl.offsetWidth > 0) { const a = R(stl); $$('.gm-crate').forEach((c, i) => { const r = R(c); chk(r.left >= a.left - 1 && r.right <= a.right + 1 && r.top >= a.top - 1 && r.bottom <= a.bottom + 1, label + ': Kiste ' + i + ' nicht im Stand'); }); chk($$('.gm-crate').length === 8, label + ': Kisten ' + $$('.gm-crate').length); }
      stage().scrollTop = 0;
    };
  `;
  const SCEN = [['grgeld', 'rx', 3], ['grgeld', 'coins', 3], ['grgeld', 'cmp', 3], ['grgeld', 'sort', 5], ['grgeld', 's:markt1', 7], ['grlaenge', 'est', 1], ['grlaenge', 'rx', 6], ['grlaenge', 'cmp', 5], ['grlaenge', 's:etappe', 7],
    ['grgewicht', 's:laster', 7], ['grhohl', 's:gefaess', 8], ['grzeit', 'z12', 5], ['grzeit', 'zfp3', 8], ['grzeit', 'zfp2', 7], ['grzeit', 'zsp', 8], ['grsach', 's:markt3', 8], ['grsach', 's:vergleich', 8], ['grsach', 's:ausflug', 8]];
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('groessen-markt'); });
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(300); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
      // [Auswahl gescrollt] Ist die Fertigkeits-Auswahl nach unten gescrollt, darf die neue Aufgabe nicht mitscrollen: die Frage steht oben im Bild
      await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; [...document.querySelectorAll('.k4-skill')].pop().click(); });
      await page.waitForSelector('.gm-q');
      await page.waitForTimeout(300);
      await run('Auswahl gescrollt', `const qn = $('.gm-q'); chk(R(qn).top >= R(stage()).top - 1, '[Auswahl gescrollt] Frage oben abgeschnitten ' + box(qn) + ' Bühne ' + Math.round(R(stage()).top) + ' scrollTop ' + stage().scrollTop);`);
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('groessen-markt'); });
      await page.waitForSelector('.k4-skill');
      for (const [skill, kind, lv] of SCEN) {
        const label = `${skill}/${kind}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, pool: 120 })})`);
          await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('groessen-markt'); });
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.gm-q');
          await page.waitForTimeout(250);
          await run(label, `await check('${label}');`);
          if (['grgeld/rx', 'grgeld/coins', 'grgeld/sort', 'grlaenge/rx', 'grzeit/zfp3', 'grsach/s:markt3', 'grsach/s:vergleich', 'grgeld/cmp'].includes(label)) {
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
      add(`Layout ${vname}: Größen-Markt (Auswahl; Umwandeln mit Zahlenblock und Komma, Münzen, Vergleichen, Ordnen, Sachaufgaben, Fahrplan; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
