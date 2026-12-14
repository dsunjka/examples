/* ==========================================================================
   Klasse 4 – Rechen-Reporter (js/games/klasse4/text-szenen.js, text-tasks.js, textaufgaben.js, css/k4-text.css, js/world3d/islands/reporter.js).
   Teil der Suite „klasse4“ (Jobs „text-logik“, „text-spielen“, „text-welt“, „text-layout0“ … „text-layout6“):
   node tests/smoke.js --suite=klasse4 --job=text-logik

   - Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt-Literal,
     Einbindung in index.html (Reihenfolge, charset, Stylesheet, 3D nach mathe4.js), sw.js liest index.html (CACHE-Muster)
   - Anmeldung (Bereich, Stufe, Lernstufen-Filter, Art, sechs Fertigkeiten im gemeinsamen Verzeichnis, Elterntext, Stufentexte, Abzeichen)
   - Eigenschaftstests (tests/lib/text-props.js, auch tests/lint-text.js): je Fertigkeit und Stufe 140 Aufgaben (8 × 140 = 1120 je Fertigkeit): Lint, genau eine
     richtige Antwort, Löser (aus dem Text) = Lösung, zweiter unabhängiger Weg (Szenendaten + Zahlen der Sätze, eigener BigInt-Auswerter), Wiederaufbau,
     falsche Antworten abgelehnt, Schwierigkeit steigt (Spearman ≥ 0,75, kein Rückgang > 1), Lücken, Szenen und Daten, Zeichnungen geometrisch zurückgelesen,
     von Hand gerechnete Aufgaben, abgelehnte Unsinnstexte, Rechtschreibung
   - Spielen durch Antippen (Zahlenblock, Auswahl, Diagramme, Preisliste, Tabelle, Rechenwege, Schätzen, Fragen/Angaben): richtig, falsch mit Tipp, Lösung + „Weiter“,
     Fehler fließen ins Können, Wiederholung von gestern, Runde bis zum Ende (acht Meldungen), Zeitlimit wie in Stufe A
   - Layout in sieben Größen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   - 3D: Zeitungskiosk auf der Insel der Mathe-Arena
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open, seedScript } = require('./profiles-lib');
const props = require('../lib/text-props');

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['txfrage', 'txrechnung', 'txangabe', 'txdiagramm', 'txschritt', 'txmehr'];
const GAME = 'rechen-reporter';

/** Läuft im Browser: erzwingt Aufgaben einer Art (und Stufe); wählt unter mehreren die mit dem längsten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const X = LT.k4.tx, g = X.__gen || (X.__gen = X.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__zt = null;
  X.gen = (id, lv) => {
    if (!f) { const t = g(id, lv); window.__zt = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      const sc = JSON.stringify([t.q, t.opts, t.fig, t.way]).length;
      if (sc > score) { best = t; score = sc; }
    }
    window.__zt = best || g(f.skill, f.lv);
    return window.__zt;
  };
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt' (3D), 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function text(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Rechen-Reporter: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-text.css', 'js/games/klasse4/textaufgaben.js', 'js/games/klasse4/text-tasks.js', 'js/games/klasse4/text-szenen.js', 'js/world3d/islands/reporter.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      // „ueber“ steht als Art-Name im Quelltext (Fertigkeit „Angaben prüfen“); die sichtbaren Texte prüft der Eigenschaftstest
      const m = s.match(/\b(fuer|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Maerz|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf|dreissig|Dreissig|Groessen|Woerter|Raetsel)\b/);
      if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal (ältere Safari-Versionen)');
    }
    const idx = read('index.html');
    const s1 = idx.indexOf('js/games/klasse4/text-szenen.js'), s2 = idx.indexOf('js/games/klasse4/text-tasks.js'), s3 = idx.indexOf('js/games/klasse4/textaufgaben.js'), k = idx.indexOf('js/games/klasse4/_k4.js');
    if (!(k > 0 && s1 > k && s2 > s1 && s3 > s2)) bad.push('index.html: Reihenfolge _k4 → Szenen → Aufgaben → Oberfläche');
    for (const f of ['text-szenen', 'text-tasks', 'textaufgaben']) if (!new RegExp('<script charset="utf-8" src="js\\/games\\/klasse4\\/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/reporter\.js">/.test(idx) || idx.indexOf('islands/reporter.js') < idx.indexOf('islands/mathe4.js')) bad.push('index.html: 3D-Kiosk nach mathe4.js');
    if (!/<link rel="stylesheet" href="css\/k4-text\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    if (!/index\.html/.test(sw) || !/\bfetch\(new Request\('\.\/index\.html'/.test(sw)) bad.push('sw.js: liest index.html nicht (neue Dateien würden nicht gespeichert)');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt-Literal, in index.html eingebunden (Reihenfolge, charset, Stylesheet, 3D nach mathe4.js); sw.js speichert alles aus index.html', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const g = LT.games['rechen-reporter'], K = LT.k4, T = K.tx, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((s) => s.length > 40)], icon: g.icon, title: g.title } : null;
      o.shown4 = LT.gameShown('rechen-reporter'); o.shown1 = LT.gameShown('rechen-reporter', 'klasse1');
      o.area = LT.shownGamesOfArea('mathe4').map((x) => x.id);
      o.info = T.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = T.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      o.clash = T.ids.filter((id) => ['dojo', 'zep', 'gr', 'sp', 'br', 'zeit', 'fo'].some((m) => K[m] && K[m].ids && K[m].ids.includes(id)));
      o.badge = !!(LT.k4s && LT.k4s.badges && LT.k4s.badges.list.some((b) => (b.id || b[0]) === 'reporter'));
      o.scenes = T.SCENES.length; o.facts = T.SCENES.map((s) => Object.keys(s.F).length + Object.keys(s.D).length);
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Mathe-Arena, Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sechs Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'mathe4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true && d.title === 'Rechen-Reporter' && d.icon === '📰'
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4] && R.shown4 && !R.shown1 && R.area.includes('rechen-reporter') && R.area.includes('kopfrechen-dojo'),
      JSON.stringify(R));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol für Elternbereich, Missionen, Sammelkarten) und in der Lernrunden-Auswahl, keine Schlüssel doppelt; Abzeichen „Reporter“ vorhanden; mindestens 8 Szenen mit je mindestens 6 Angaben',
      R.info.every((x) => x[1] && x[2]) && R.learn.includes('txfrage') && R.learn.includes('mal') && R.lintSkill.length === 0 && R.clash.length === 0 && R.badge && R.scenes >= 8 && R.facts.every((n) => n >= 6), JSON.stringify([R.info, R.learn, R.lintSkill, R.clash, R.badge, R.scenes, R.facts]));
    const P = await page.evaluate(`(${props})(140)`);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 1000);
    add(`Eigenschaftstests: je Fertigkeit ≥ 1000 Aufgaben (${JSON.stringify(P.total)}), Lint, genau eine richtige Antwort, Löser stimmt, zweiter unabhängiger Weg (Szenendaten + Zahlen der Sätze, eigener BigInt-Auswerter) stimmt, Wiederaufbau, falsche Antworten abgelehnt, Tipps ohne Ziffern und ohne die Lösung, Lesezeit ≤ 30 s`,
      lowN.length === 0 && P.bad.length === 0, P.bad.slice(0, 5).join(' | ') + JSON.stringify(lowN));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 1.2);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 1,2): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt und Lücken: je Stufe mindestens 15 verschiedene Aufgaben, jede Aufgabenart jeder Stufe liefert verlässlich', !P.bad.some((b) => /verschiedene|Lücke/.test(b)) && P.gaps.length === 0, P.bad.filter((b) => /verschiedene|Lücke/.test(b)).join(' | '));
    add('Szenen und Daten: jeder Satz hat genau eine Zahl (= Zahl der Daten), alle Rechenwege eines Ziels ergeben dasselbe (eigener Auswerter = Erzeuger), Fragen und Kurznamen eindeutig, Nicht-Fragen sind keine Fragen, Diagramm-, Preis- und Tabellenthemen in Ordnung', P.scn.length === 0, P.scn.slice(0, 5).join(' | '));
    add(`Zeichnungen: ${P.extra.figs} Säulen, Balken, Strichlisten, Bilddiagramme, Preislisten und Tabellen geometrisch zurückgelesen (Gitterlinien, Balkenenden, Striche je Zeile, Bildchen × Legende, Zellen) = Daten, alles im Zeichenbereich`, P.rnd.length === 0 && P.extra.figs > 300 && Object.keys(P.extra.figForm).length === 6, P.rnd.slice(0, 5).join(' | ') + JSON.stringify(P.extra.figForm));
    add('Von Hand gerechnete Aufgaben (Zahl eintragen mit Rest und Aufrunden, Tausenderpunkt, Rechnung wählen, Schätzen, Rechenwege, Säulen, Preisliste, Tabelle, Frage/Überflüssiges/Fehlendes) stimmen', P.hand.length === 0, P.hand.slice(0, 5).join(' | '));
    add('Löser rät nie: Unsinnstexte (zwei passende Rechnungen, unbekannte Beschriftung, Gleichstand, mehrdeutige Frage, ungenutzte Zahl, zwei fehlende Angaben, unbekannte Ware …) und schlechte Aufgaben (Tipp mit Ziffer, zu lang, Zahl 1 im Satz …) werden abgelehnt', P.rejected.length === 0, P.rejected.slice(0, 5).join(' | '));
    add(`Rechtschreibung: ${P.extra.corpus} Texte ohne Umschreibungen (ue/oe), gerade Anführungszeichen, Bindestrich statt Minus, falsche Satzzeichen`, P.spell.length === 0, P.spell.slice(0, 5).join(' | '));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'txfrage');
    await page.waitForSelector('.tx-q');
    await page.waitForTimeout(250);
  };
  /** Richtige oder falsche Antwort durch Antippen (Zahlenblock oder Auswahl) geben. which: 0 oder 1 (zwei verschiedene falsche). */
  const ANSWER = (page, right, which) => page.evaluate(async ([rightAns, w]) => {
    const t = window.__zt, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    if (t.ui === 'pad') {
      const a = t.a[0].split('');
      if (!rightAns) { const l = Number(a[a.length - 1]); a[a.length - 1] = String((l + 1 + (w || 0)) % 10); if (a.join('') === t.a[0]) a[a.length - 1] = String((l + 2) % 10); }
      a.forEach((c) => click($('.k4-key[data-key="' + c + '"]')));
      click($('.k4-ok'));
    } else {
      const o = rightAns ? t.a : t.opts.filter((x) => x !== t.a && !$$('.tx-opt.is-out').some((b) => b.dataset.opt === x))[0];
      click($('.tx-opt[data-opt="' + o.replace(/"/g, '\\"') + '"]'));
    }
    return t.ui;
  }, [right, which]);
  const KINDS = [['txfrage', 'frage', 3], ['txfrage', 'frage', 8], ['txrechnung', 'rech', 3], ['txrechnung', 'weg', 6], ['txrechnung', 'est', 7], ['txangabe', 'abl', 6], ['txangabe', 'ueber', 3], ['txangabe', 'fehlt', 4],
    ['txdiagramm', 'dgs', 3], ['txdiagramm', 'dgb', 5], ['txdiagramm', 'dgt', 2], ['txdiagramm', 'dgp', 3], ['txdiagramm', 'dgl', 6], ['txdiagramm', 'dgz', 7], ['txschritt', 'sch', 4], ['txmehr', 'meh', 6]];
  /* [Doppeltippen] Ein zweiter Tipp (echte Mausereignisse an der Stelle) kurz nach dem Aufbau der nächsten Aufgabe zählt dort nicht als Fehler;
     nach der Beruhigungszeit zählt dieselbe Eingabe normal. */
  if (only('spielen')) await guard('Doppeltippen', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'txfrage', kind: 'frage', lv: 3, pool: 200 });
    const bad = [];
    const center = (sel) => page.evaluate((s) => { const n = document.querySelector(s); if (!n) return null; n.scrollIntoView({ block: 'center' }); const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    await page.evaluate(() => { window.__w0 = document.querySelector('.tx-wrap'); });
    await page.waitForTimeout(800); // Beruhigungszeit der ersten Aufgabe vorbei
    const c1 = await center('.tx-opt[data-test-correct]');
    await page.mouse.click(c1.x, c1.y);
    await page.waitForFunction(() => { const w = document.querySelector('.tx-wrap'); return w && w !== window.__w0 && document.querySelector('.tx-opt'); }, null, { timeout: 8000 });
    const c2 = await center('.tx-opt:not([data-test-correct])');
    await page.mouse.click(c2.x, c2.y); // „zweiter Tipp“ unmittelbar nach dem Aufbau
    await page.waitForTimeout(150);
    const early = await page.evaluate(() => ({ out: document.querySelectorAll('.tx-opt.is-out').length, tip: !!document.querySelector('.k4-fb.is-tip') }));
    if (early.out !== 0 || early.tip) bad.push('Tipp direkt nach dem Aufbau der neuen Aufgabe zählte als Fehler: ' + JSON.stringify(early));
    await page.waitForTimeout(900);
    const c3 = await center('.tx-opt:not([data-test-correct])');
    await page.mouse.click(c3.x, c3.y);
    await page.waitForSelector('.tx-opt.is-out', { timeout: 3000 }).catch(() => bad.push('Eingabe nach der Beruhigungszeit wird nicht gewertet'));
    add('Doppeltippen: ein Tipp unmittelbar nach dem Aufbau der nächsten Aufgabe geht ins Leere (kein Fehler, kein Tipp); nach der Beruhigungszeit zählt dieselbe Eingabe', bad.length === 0, bad.join(' | '));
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
        await page.waitForFunction(() => document.querySelector('.tx-q') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: 6000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__zt.tip, a: window.__zt.a, show: window.__zt.show, q: window.__zt.q, ui: window.__zt.ui, way: window.__zt.way }));
        await ANSWER(page, false, 0);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht/.test(tip) || !tip.includes(t2.tip.slice(0, 20))) bad.push(skill + kind + ' Tipp fehlt/abweichend: ' + tip.slice(0, 60));
        if (await page.$('.k4-next')) bad.push(skill + kind + ' „Weiter“ schon nach dem ersten Fehler');
        await page.waitForTimeout(700);
        await ANSWER(page, false, 1);
        await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
        const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), solve: document.querySelectorAll('.tx-solve li').length, right: document.querySelectorAll('.tx-opt.is-right').length }));
        if (!/Lösung/.test(miss.fb) || !miss.next) bad.push(skill + kind + ' Lösung/Weiter fehlt: ' + miss.fb.slice(0, 60));
        if (!miss.fb.includes(t2.show)) bad.push(skill + kind + ' Lösung nicht im Text „' + t2.show + '“ ' + miss.fb.slice(0, 80));
        if (t2.way && t2.way.length && miss.solve !== t2.way.length) bad.push(skill + kind + ' Rechenweg: ' + miss.solve + ' Zeilen statt ' + t2.way.length);
        if (t2.ui === 'choice' && miss.right !== 1) bad.push(skill + kind + ' richtige Antwort nicht markiert');
        await page.click('.k4-next');
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 6000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(skill + kind + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(skill + kind + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Durchspielen je Art (' + KINDS.length + ' Arten: Frage wählen, Rechnung wählen, Rechenwege, Schätzen, Überflüssiges, Fehlendes, Säulen, Balken, Strichliste, Bilddiagramm, Preisliste, Tabelle, Zwei Schritte, Mehrere Schritte): richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“; nochmal falsch → Lösung (mit Rechenweg) + „Weiter“; Fehler ist je Fertigkeit gezählt und für morgen vorgemerkt',
      bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  if (only('spielen')) await guard('Eingaben und Darstellung', async () => {
    const bad = [];
    // (1) Zahlenblock: keine Komma-Taste, nur ganze Zahlen; eine führende Null ist kein Fehler
    const p1 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p1, { skill: 'txschritt', kind: 'sch', lv: 3, pool: 50 });
    const t1 = await p1.evaluate(() => window.__zt);
    if (await p1.evaluate(() => !!document.querySelector('.k4-key[data-key="comma"]'))) bad.push('Komma-Taste bei ganzer Zahl: ' + t1.q);
    if (await p1.evaluate(() => document.querySelectorAll('.k4-field').length) !== 1) bad.push('ein Feld erwartet');
    await p1.evaluate((a) => { const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true })); ['0'].concat(a.split('')).forEach((c) => click(document.querySelector('.k4-key[data-key="' + c + '"]'))); click(document.querySelector('.k4-ok')); }, t1.a[0]);
    await p1.waitForSelector('.k4-fb.is-ok', { timeout: 5000 }).catch(() => bad.push('„0' + t1.a[0] + '“ statt „' + t1.a[0] + '“ wird nicht als richtig gewertet'));
    await p1.context().close();
    // (2) Auswahl: Doppeltippen auf eine falsche Antwort zählt einmal (erst Tipp), die falsche Antwort wird durchgestrichen und ist gesperrt
    const p2 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p2, { skill: 'txrechnung', kind: 'rech', lv: 4, pool: 50 });
    const r2 = await p2.evaluate(async () => {
      const t = window.__zt, w = [...document.querySelectorAll('.tx-opt')].find((b) => b.dataset.opt !== t.a);
      w.click(); w.click(); w.click();
      await new Promise((r) => setTimeout(r, 200));
      return { tip: !!document.querySelector('.k4-fb.is-tip'), miss: !!document.querySelector('.k4-fb.is-miss'), out: w.classList.contains('is-out'), dis: w.disabled, wrong: LT.test.state && 1 };
    });
    if (!r2.tip || r2.miss || !r2.out || !r2.dis) bad.push('Doppeltippen: ' + JSON.stringify(r2));
    await p2.context().close();
    // (3) Rechenwege: zwei Wege A und B nebeneinander, vier feste Antworten
    const p3 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
    await START(p3, { skill: 'txrechnung', kind: 'weg', lv: 6, pool: 50 });
    const r3 = await p3.evaluate(() => ({ ways: [...document.querySelectorAll('.tx-way .tx-expr')].map((e) => e.textContent), want: window.__zt.ways, opts: [...document.querySelectorAll('.tx-opt')].map((b) => b.dataset.opt).sort().join('|') }));
    if (r3.ways.join('|') !== r3.want.join('|') || r3.ways.length !== 2 || r3.opts !== 'Beide Wege|Kein Weg|Nur Weg A|Nur Weg B') bad.push('Rechenwege: ' + JSON.stringify(r3));
    await p3.context().close();
    // (4) Diagramme: Säulen, Balken, Strichliste, Bilddiagramm, Preisliste und Tabelle sind sichtbar und passen zu den Daten
    for (const form of ['dgs', 'dgb', 'dgt', 'dgp', 'dgl', 'dgz']) {
      const p4 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
      await START(p4, { skill: 'txdiagramm', kind: form, lv: form === 'dgt' ? 4 : 5, pool: 50 });
      const r4 = await p4.evaluate(() => {
        const f = window.__zt.fig, fg = document.querySelector('.tx-fig'), svg = fg && fg.querySelector('svg'), R = (n) => n.getBoundingClientRect();
        return { t: f.t, cap: (fg.querySelector('.tx-cap, caption') || {}).textContent === f.head, vis: !!fg && R(fg).width > 200 && R(fg).height > 60, svgW: svg ? Math.round(R(svg).width) : 0,
          bars: fg.querySelectorAll('rect.tx-bar').length, rows: fg.querySelectorAll('g.tx-row').length, tr: fg.querySelectorAll('tbody tr').length, n: (f.vals || f.items || []).length, leg: !!fg.querySelector('.tx-dleg') };
      });
      const okForm = form === 'dgs' || form === 'dgb' ? r4.bars === r4.n : form === 'dgt' || form === 'dgp' ? r4.rows === r4.n && r4.leg : r4.tr === r4.n;
      if (!r4.cap || !r4.vis || !okForm || ((form === 'dgs' || form === 'dgb' || form === 'dgt' || form === 'dgp') && r4.svgW < 220)) bad.push('Zeichnung ' + form + ': ' + JSON.stringify(r4));
      await p4.context().close();
    }
    add('Eingaben und Darstellung: Zahlenblock ohne Komma (führende Null gilt), Doppeltippen auf eine falsche Antwort zählt einmal, Rechenwege A und B mit vier festen Antworten, alle sechs Zeichnungsarten sichtbar, mit Überschrift und passend zu den Daten', bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const X = LT.k4.tx, t = X.gen('txschritt', 3);
      const sk = LT.progress.profile.k4.skills;
      sk.txschritt = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 3 };
      window.__rt = t;
    });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="txschritt"]');
    await page.waitForSelector('.tx-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), lines: [...document.querySelectorAll('.tx-facts li')].map((l) => l.textContent), intro: (document.querySelector('.tx-intro') || {}).textContent, q: document.querySelector('.tx-q').textContent, want: { lines: window.__rt.lines, intro: window.__rt.intro, ask: window.__rt.ask } }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“, Text unverändert)', r.review && r.lines.join('|') === r.want.lines.join('|') && r.intro === r.want.intro && r.q === r.want.ask, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'), small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: sechs Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 6 && pick.mix && pick.small >= 44 && pick.names.join() === 'Fragen finden,Rechnung wählen,Angaben prüfen,Diagramme lesen,Zwei Schritte,Mehrere Schritte', JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.tx-q');
    const pos = []; let maxFull = 0;
    for (let i = 0; i < 80; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.tx-leg') || {}).textContent || '', full: document.querySelectorAll('.tx-slip.is-full').length, slips: document.querySelectorAll('.tx-slip').length }));
      if (s.st.ended) break;
      if (s.leg) pos.push(s.leg);
      maxFull = Math.max(maxFull, s.full);
      if (s.slips !== 8 && s.leg) pos.push('MELDUNGEN ' + s.slips);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate((g) => ({ ended: LT.test.state().ended, rec: LT.progress.game(g), items: Object.keys((LT.progress.profile.items || {})[g] || {}), skills: Object.keys(LT.progress.profile.k4.skills) }), GAME);
    const legs = Array.from(new Set(pos));
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Aufgaben, der Zeitungskopf zählt die Meldungen (1 bis 8 von 8, immer 8 Felder, Felder füllen sich), Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.length >= 6 && !legs.some((l) => /MELDUNGEN/.test(l)) && maxFull >= 6 && end.items.length >= 1 && end.items.every((k) => IDS.includes(k)) && end.skills.every((k) => IDS.includes(k)), JSON.stringify([legs, maxFull, end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate((g) => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.tx-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.tx-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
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

  /* ======================= 3D: Zeitungskiosk auf der Insel ======================= */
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
      if (root && root.traverse) root.traverse((o) => { if (o.name) { names.push(o.name); if (/-stand$|-kiosk$|^zeppelin$|baeckerei|rechenmaschine/.test(o.name)) pos[o.name] = [Math.round(o.position.x * 10) / 10, Math.round(o.position.z * 10) / 10]; } });
      return { has: !!isl, kiosk: names.filter((n) => n === 'reporter-kiosk').length, markt: names.includes('markt-stand'), zeppelin: names.includes('zeppelin'), pos, frames: LT.w3d.stats.frames };
    });
    const near = Object.entries(R.pos).filter(([n]) => n !== 'reporter-kiosk' && n !== 'zeppelin').filter(([, p]) => R.pos['reporter-kiosk'] && Math.hypot(p[0] - R.pos['reporter-kiosk'][0], p[1] - R.pos['reporter-kiosk'][1]) < 1.6);
    add('3D-Insel „Mathe-Arena“: der Zeitungskiosk steht auf der Insel (ein einziges Wahrzeichen, Marktstand und Luftschiff bleiben, kein anderes Wahrzeichen näher als 1,6), Bilder laufen, keine Fehler', started === true && R.has && R.kiosk === 1 && R.markt && R.zeppelin && near.length === 0 && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0, near]) + errs.join(' | '));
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
      const q = $('.tx-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1 || (q && stage().scrollHeight > stage().clientHeight + 1 && getComputedStyle(q).order < 0), label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.tx-opt, .k4-key, .k4-ok, .k4-field, .k4-next', label);
      inBox('.tx-opt, .tx-way, .tx-expr, .tx-q, .tx-intro, .tx-facts li, .tx-hint, .tx-tab th, .tx-tab td, .k4-field, .tx-cap, .tx-dleg', label);
      noHScroll(label); infinite($('.tx-wrap'), label);
      $$('.tx-main > *').forEach((n, i) => { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': Teil ' + i + ' ragt seitlich ' + box(n)); });
      const fg = $('.tx-fig');
      if (fg) {
        const a = R(fg); chk(a.left >= -1 && a.right <= W + 1 && a.width > 185, label + ': Zeichnung ' + box(fg));
        const sv = fg.querySelector('svg'); if (sv) { const s = R(sv); chk(s.left >= a.left - 1 && s.right <= a.right + 1 && s.width > 150, label + ': Grafik ' + box(sv)); }
        // [Diagrammschrift] jede Beschriftung im Diagramm ist auf dem Bildschirm mindestens 10 px hoch (Schriftgröße mal Maßstab der Zeichnung)
        if (sv) { const vb = sv.viewBox.baseVal, sc = vb && vb.width ? R(sv).width / vb.width : 1; let mn = 99; sv.querySelectorAll('text').forEach((t0) => { const fs = parseFloat(getComputedStyle(t0).fontSize) * sc; if (t0.textContent.trim() && fs < mn) mn = fs; }); chk(mn >= 9.95, label + ': [Diagrammschrift] kleinste Beschriftung ' + mn.toFixed(1) + ' px (Maßstab ' + sc.toFixed(2) + ')'); }
        const tb = fg.querySelector('table'); if (tb) { const s = R(tb); chk(s.left >= a.left - 1 && s.right <= a.right + 1, label + ': Tabelle ' + box(tb)); }
      }
      const pr = $('.tx-press');
      if (pr && pr.offsetWidth > 0) { const a = R(pr); $$('.tx-slip').forEach((c, i) => { const r = R(c); chk(r.left >= a.left - 1 && r.right <= a.right + 1 && r.top >= a.top - 6 && r.bottom <= a.bottom + 1, label + ': Meldung ' + i + ' nicht im Kopf'); }); chk($$('.tx-slip').length === 8, label + ': Meldungen ' + $$('.tx-slip').length); }
      stage().scrollTop = 0;
    };
  `;
  const SCEN = [['txfrage', 'frage', 4], ['txfrage', 'frage', 8], ['txrechnung', 'rech', 8], ['txrechnung', 'weg', 8], ['txrechnung', 'est', 8], ['txangabe', 'abl', 8], ['txangabe', 'ueber', 4], ['txangabe', 'fehlt', 8],
    ['txdiagramm', 'dgs', 5], ['txdiagramm', 'dgb', 7], ['txdiagramm', 'dgt', 4], ['txdiagramm', 'dgp', 5], ['txdiagramm', 'dgl', 8], ['txdiagramm', 'dgz', 8], ['txschritt', 'sch', 8], ['txmehr', 'meh', 8]];
  const TIPFLOW = ['txfrage/frage', 'txrechnung/weg', 'txangabe/abl', 'txdiagramm/dgs', 'txdiagramm/dgz', 'txmehr/meh', 'txschritt/sch'];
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
      await page.waitForSelector('.tx-q');
      await page.waitForTimeout(300);
      await run('Auswahl gescrollt', `const qn = $('.tx-q'); chk(R(qn).top >= R(stage()).top - 1, '[Auswahl gescrollt] Frage oben abgeschnitten ' + box(qn) + ' Bühne ' + Math.round(R(stage()).top) + ' scrollTop ' + stage().scrollTop);`);
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('rechen-reporter'); });
      await page.waitForSelector('.k4-skill');
      for (const [skill, kind, lv] of SCEN) {
        const label = `${skill}/${kind}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, pool: 120 })})`);
          await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.tx-q');
          await page.waitForTimeout(250);
          const got = await page.evaluate(() => window.__zt.k);
          if (got !== kind) bad.push(label + ' erzwungene Art ' + got);
          await run(label, `await check('${label}');`);
          if (TIPFLOW.includes(label)) {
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
      add(`Layout ${vname}: Rechen-Reporter (Auswahl; Frage wählen, Rechnung, Rechenwege, Schätzen, Angaben, Diagramme, Preisliste, Tabelle, Zahlen eintragen; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
