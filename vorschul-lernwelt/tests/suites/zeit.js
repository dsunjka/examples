/* ==========================================================================
   Klasse 4 – Zeitreise der Verben (js/games/klasse4/verben-daten.js, zeit-tasks.js, zeitreise.js, css/k4-zeit.css).
   Teil der Suite „klasse4“ (Jobs „zeit-…“): node tests/smoke.js --suite=klasse4 --job=zeit-logik

   - Quelltext: kein Hover, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen (ae/oe/ue), Einbindung in index.html
   - Anmeldung (Bereich, Stufe, Lernstufen-Filter, Art, Fertigkeiten im gemeinsamen Verzeichnis, Elterntext, Stufentexte)
   - Daten (tests/lint-verben.js: Regelkonjugator + zweite Liste + Wiktionary-Abgleich + Satzrahmen) und Eigenschaftstests (tests/lib/zeit-props.js,
     tests/lib/zeit-pruefung.js): die Aufgaben werden im Browser erzeugt, der UNABHÄNGIGE Löser in Node prüft jede mögliche Antwort; Schwierigkeit steigt
   - Spielen durch Antippen (Zeittafel, Form wählen, Stammformen, Satzklammer): richtig, falsch mit Tipp, Lösung + „Weiter“, Fehler fließen ins Können,
     Wiederholung von gestern, Runde bis zum Ende, Zeitlimit
   - Layout in sieben Größen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/zeit-props');
const altstaende = require('../lib/deutsch4-altstaende');
const lintVerben = require('../lint-verben');
const lintZeit = require('../lint-zeit');
const checker = require('../lib/zeit-pruefung');

const ROOT = path.resolve(__dirname, '..', '..');
/** „Weiter“ antippen. Im Testlauf (Zeitraffer, Last) kann die Aufgabe schon von selbst weitergegangen sein; dann ist nichts mehr zu tippen. */
const tapNext = (page) => page.evaluate(() => { const b = document.querySelector('.k4-next'); if (b) b.click(); });
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['zeit', 'bild', 'stamm', 'hilf', 'trenn', 'reise'];

/** Läuft im Browser: erzwingt Aufgaben einer Fertigkeit, Art, Oberfläche (und Stufe); wählt unter mehreren die mit dem meisten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const Z = LT.k4.zeit, g = Z.__gen || (Z.__gen = Z.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__ft = null;
  Z.gen = (id, lv) => {
    if (!f) { const t = g(id, lv); window.__ft = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      if (f.ui && t.ui !== f.ui) continue;
      if (f.tense && t.tense !== f.tense) continue;
      const sc = JSON.stringify([t.q, t.opts, t.seg, t.src, t.tip, t.rule]).length;
      if (sc > score) { best = t; score = sc; }
    }
    window.__ft = best || g(f.skill, f.lv);
    return window.__ft;
  };
}

/** Teile (damit die Läufe parallel laufen): 'logik' (Quelltext, Anmeldung, Daten, Eigenschaftstests), 'spielen' (Durchspielen, Satzklammer, Wiederholung, Runde, Zeitlimit),
    'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function zeit(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Zeitreise: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-zeit.css', 'js/games/klasse4/zeitreise.js', 'js/games/klasse4/zeit-tasks.js', 'js/games/klasse4/verben-daten.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      if (/^js\/games/.test(f)) {
        const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf)\b/);
        if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      }
    }
    const idx = read('index.html');
    const pos = (p) => idx.indexOf(p);
    const order = ['js/games/klasse4/_k4.js', 'js/games/klasse4/verben-daten.js', 'js/games/klasse4/zeit-tasks.js', 'js/games/klasse4/zeitreise.js'].map(pos);
    if (!order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))) bad.push('index.html: Reihenfolge _k4 → Verbtabelle → Aufgaben → Oberfläche');
    for (const f of ['verben-daten', 'zeit-tasks', 'zeitreise']) if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<link rel="stylesheet" href="css\/k4-zeit\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (/zeitreise|zeit-tasks|verben-daten/.test(sw)) bad.push('sw.js: Dateiliste von Hand (sie kommt aus index.html)');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), in index.html eingebunden (Reihenfolge, charset), Dienstarbeiter liest die Liste aus index.html', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung, Daten und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Daten', async () => {
    const r = lintVerben.run();
    add(`Verbtabelle (${r.info.verbs} Verben, ${r.info.pre} trennbar): alle zwölf Formen, Partizip II, Typ und Hilfsverb stimmen mit dem unabhängigen Regelkonjugator und der zweiten, getrennt getippten Liste starker Verben überein; ${r.info.onlineChecked} Verben stimmen mit dem Wiktionary-Datensatz überein; Satzrahmen (keine Zeitwörter/Besitzwörter, Richtungsangabe bei Verben mit zwei Hilfsverben, mindestens zwei Rahmen je Verb)`,
      r.bad.length === 0 && r.info.verbs >= 120 && r.info.verbs <= 160 && r.info.onlineChecked >= 60, r.bad.slice(0, 4).join(' | '));
  });
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const g = LT.games.zeitreise, K = LT.k4, Z = K.zeit, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys,
        parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((s) => s.length > 20)] } : null;
      o.shown4 = LT.gameShown('zeitreise'); o.shown1 = LT.gameShown('zeitreise', 'klasse1');
      o.area = LT.shownGamesOfArea('deutsch4').map((x) => x.id);
      o.info = Z.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = Z.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      o.table = JSON.stringify(K.vd.VERBS.map((v) => [v.inf, v.typ, v.aux, v.pr, v.pt, v.pii, v.pre || '', v.kind || '']));
      o.levelTexts = Z.SKILLS.map((s) => s.levels.length + ':' + s.levels.every((x) => x.length > 25));
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Deutsch-Insel (deutsch4), Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sechs Fertigkeiten, Elterntext und 8 Stufentexte (je Fertigkeit ebenfalls 8)',
      R.def && d.area === 'deutsch4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && R.area.includes('zeitreise') && R.levelTexts.every((x) => x === '8:true'),
      JSON.stringify(R).slice(0, 400));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol, Missionen, Sammelkarten, Elternbereich) und in der Lernrunden-Auswahl; Mathe-Fertigkeiten unverändert',
      R.info.every((x) => x[1] && x[2]) && IDS.every((k) => R.learn.includes(k)) && R.learn.includes('mal') && R.lintSkill.length === 0, JSON.stringify([R.info, R.learn, R.lintSkill]));
    // dieselbe Tabelle im Browser wie in Node (nichts wird zur Laufzeit verändert)
    const nodeZ = lintZeit.load();
    const win = {}; // Tabelle aus der Node-Ladung
    void win;
    const vd = lintVerben.load();
    const nodeTable = JSON.stringify(vd.VERBS.map((v) => [v.inf, v.typ, v.aux, v.pr, v.pt, v.pii, v.pre || '', v.kind || '']));
    add('Die Verbtabelle im Browser ist dieselbe wie die geprüfte (kein Laufzeit-Unterschied)', R.table === nodeTable && !!nodeZ, '');
    const alte = await altstaende.check(page, 'zeit');
    add(`Gespeicherte Fehlaufgaben früherer Fassungen (${alte.n}) lassen sich weiter aufbauen und haben dieselbe Antwort`, alte.n >= 150 && alte.bad.length === 0, alte.bad.slice(0, 3).join(' | '));
    // Aufgaben im Browser erzeugen, unabhängig in Node lösen
    const raw = await page.evaluate(`(${props.collect})(LT.k4.zeit, 130)`);
    const P = props.analyse(raw, 130);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 1000);
    const fail = P.bad.filter((b) => !/Schwierigkeit|verschiedene/.test(b));
    add(`Eigenschaftstests: je Fertigkeit ≥ 1000 Aufgaben (${JSON.stringify(P.total)}), Lint, Wiederaufbau aus p, jede andere Antwort (und jedes andere Paar) wird abgelehnt, UNABHÄNGIGER Löser (eigener Konjugator, eigene Satzanalyse, jede mögliche Antwort eingesetzt): genau eine gültige Antwort = gespeicherte, Zeitangabe passt zur Zeit, Subjekt passt zur Verbform, Hilfsverb eindeutig`,
      lowN.length === 0 && fail.length === 0, JSON.stringify(lowN) + fail.slice(0, 3).join(' | '));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 2.5);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 2,5): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt: je Stufe mindestens 15 verschiedene Aufgaben', !P.bad.some((b) => /verschiedene/.test(b)), P.bad.filter((b) => /verschiedene/.test(b)).slice(0, 3).join(' | '));
    // Prüfbefunde: Tipp zum Hilfsverb (sein/bleiben sind Ausnahmen, keine „Veränderung“), keine doppelten Klammern in Fragen, Satzrahmen, genug Verben bei „Welches Verb ist trennbar?“
    const tips = new Set(); raw.tasks.filter((t) => t.skill === 'hilf').forEach((t) => tips.add(t.tip));
    const wrongTip = Array.from(tips).filter((x) => /Veränderung[^.]*\bbleiben\b/.test(x));
    const exTip = Array.from(tips).filter((x) => /„sein“ und „bleiben“/.test(x));
    const nested = raw.tasks.filter((t) => /\([^()]*\(/.test(t.q)).map((t) => t.q);
    const sepVerbs = new Set(raw.tasks.filter((t) => t.skill === 'trenn' && t.lv === 1).map((t) => t.verb || t.p.v));
    const fr = await page.evaluate(() => LT.k4.vd.FRAMES.filter((f) => (f.inf === 'kommen' && /zu uns/.test(f.rest)) || (f.inf === 'abholen' && /die Kinder/.test(f.rest))).map((f) => f.inf + ' ' + f.rest));
    add('Hilfsverb-Tipp: „bleiben“ steht nicht unter „Veränderung“ (Ausnahme wie „sein“), Fragen ohne doppelte Klammern („(Gegenwart (Präsens))“), Satzrahmen ohne „zu uns“ / „die Kinder holen die Kinder ab“, ≥ 10 verschiedene Verben bei „Welches Verb ist trennbar?“ auf Stufe 1',
      wrongTip.length === 0 && exTip.length > 0 && nested.length === 0 && fr.length === 0 && sepVerbs.size >= 10, JSON.stringify({ wrongTip, exTip: exTip.length, nested: nested.slice(0, 2), fr, sepVerbs: sepVerbs.size }));
    // Der Löser hat Zähne: vertauschte Antworten werden gefunden, ein erfundener Satz mit falscher Zeitangabe wird abgelehnt
    let caught = 0, tried = 0;
    raw.tasks.filter((t, i) => i % 7 === 0).forEach((t) => {
      const other = t.opts.filter((x) => (Array.isArray(t.a) ? !t.a.includes(x) : x !== t.a));
      if (!other.length) return;
      const m = JSON.parse(JSON.stringify(t));
      if (Array.isArray(m.a)) m.a = [m.a[0], other[0]]; else m.a = other[0];
      tried++;
      if (checker.check(m).length) caught++;
    });
    const probes = [['Morgen gehe ich nach Hause.', 'gehen', 'pres'], ['Gestern hat Tom nach Hause gelaufen.', 'laufen', 'perf'], ['Tom ist im Garten gelaufen.', 'laufen', 'perf'], ['Du isst Brot.', 'essen', 'praet']];
    const probeOk = probes.every(([s, v, t]) => !checker.valid(s, v, t)) && checker.valid('Wir sahen einen Film.', 'sehen', 'praet') && checker.valid('Du isst Brot.', 'essen', 'pres');
    add(`Der unabhängige Löser erkennt Fehler (${caught} von ${tried} vertauschten Antworten; „Morgen gehe ich“ ist kein Präsens, „laufen“ ohne Richtung hat kein eindeutiges Hilfsverb)`, tried > 500 && caught === tried && probeOk, `${caught}/${tried} ${probeOk}`);
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate(() => {
      window.__snd = [];
      if (!LT.sfx.__spy) { const p = LT.sfx.play; LT.sfx.__spy = true; LT.sfx.play = function (n) { window.__snd.push(n); return p.apply(this, arguments); }; }
      LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zeitreise');
    });
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'zeit');
    await page.waitForSelector('.zt-q');
    await page.waitForTimeout(250);
    await page.evaluate(() => { window.__snd.length = 0; }); // der Klang der Auswahl gehört nicht zur Aufgabe
  };
  if (only('spielen')) await guard('Reise-Beschriftung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 768, height: 1024 } });
    await START(page, { skill: 'reise', kind: 'reise', lv: 6, ui: 'slots' });
    const lab = await page.evaluate(() => ({ l: document.querySelector('.zt-src-l').textContent, s: document.querySelector('.zt-src-s').textContent, tn: LT.k4.zeit.TN[window.__ft.srcTense] }));
    add('Sätze umformen: der Ausgangssatz trägt die richtige Zeit („Der Satz steht in der vollendeten Gegenwart (Perfekt):“), nicht „Jetzt (Perfekt)“; beide Begriffe stehen da',
      /^Der Satz steht in der /.test(lab.l) && lab.l.includes(lab.tn.name) && lab.l.includes(lab.tn.term) && !/^Jetzt/.test(lab.l) && lab.s.length > 10, JSON.stringify(lab));
    await page.context().close();
  });

  /** Richtige oder falsche Antwort durch Antippen der Oberfläche geben (Satzklammer: Bausteine setzen und „Prüfen“). */
  const ANSWER = (page, right) => page.evaluate(async (ok) => {
    const t = window.__ft, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    if (t.ui === 'slots') {
      $$('.zt-slot.is-filled').forEach(click); // erst leeren
      const pair = ok ? t.a : [t.a[1], t.a[0]]; // vertauscht ist immer falsch
      pair.forEach((p) => click($('.zt-piece[data-piece="' + esc(p) + '"]:not(.is-used)')));
      await new Promise((r) => setTimeout(r, 30));
      click($('[data-act="done"]'));
    } else {
      const sel = t.ui === 'plaque' ? '.zt-plaque' : '.zt-opt';
      const o = ok ? t.a : t.opts.filter((x) => x !== t.a && !$$(sel + '.is-out').some((b) => b.dataset.opt === x))[0];
      if (o === undefined) return 'keine falsche Antwort mehr'; // bei zwei Antworten bleibt nach dem ersten Fehler nur die richtige
      click($(sel + '[data-opt="' + esc(o) + '"]'));
    }
    return t.ui;
  }, right);
  const KINDS = [['zeit', 'zeit', 4], ['bild', 'pers', 2], ['bild', 'prat', 4], ['bild', 'pii', 4], ['bild', 'vokal', 6], ['bild', 'futinf', 6], ['stamm', 'prat', 2], ['stamm', 'pii', 2],
    ['stamm', 'inf', 4], ['stamm', 'reihe', 6], ['hilf', 'aux', 2], ['hilf', 'aux', 5], ['hilf', 'konj', 5], ['hilf', 'fut', 6], ['hilf', 'vaux', 6], ['trenn', 'wahl', 1], ['trenn', 'klam', 3],
    ['trenn', 'ptz', 4], ['reise', 'reise', 1, 'pick'], ['reise', 'reise', 3, 'slots'], ['reise', 'reise', 6, 'slots']];
  if (only('spielen')) await guard('Spielen', async () => {
    const bad = [];
    for (const [skill, kind, lv, ui] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      const nm = `${skill}/${kind}${lv}${ui ? '/' + ui : ''}`;
      try {
        // Fall 1: gleich richtig
        await START(page, { skill, kind, lv, ui });
        const t1 = await page.evaluate(() => ({ ui: window.__ft.ui, k: window.__ft.k }));
        if (t1.k !== kind || (ui && t1.ui !== ui)) bad.push(nm + ' erzwungene Art ' + JSON.stringify(t1));
        await ANSWER(page, true);
        await page.waitForSelector('.k4-next', { timeout: 8000 });
        const fb1 = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/Richtig/.test(fb1)) bad.push(nm + ' keine Bestätigung ' + fb1.slice(0, 50));
        await tapNext(page);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 8000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(nm + ' richtig: ' + JSON.stringify(r1));
        // Fall 2: falsch → Tipp (ohne „Weiter“), nochmal falsch → Lösung + „Weiter“, Fehler gemerkt
        await page.waitForFunction(() => document.querySelector('.zt-q') && !document.querySelector('.k4-fb.is-ok') && !document.querySelector('.k4-next'), null, { timeout: 8000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__ft.tip, a: window.__ft.a, ui: window.__ft.ui, full: window.__ft.full }));
        await ANSWER(page, false);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht/.test(tip) || !tip.includes(t2.tip.slice(0, 20))) bad.push(nm + ' Tipp fehlt/abweichend: ' + tip.slice(0, 60));
        if (tip.includes(String(t2.full || t2.a).slice(0, 40)) && String(t2.full || '').length > 3 && t2.ui !== 'plaque') bad.push(nm + ' Tipp verrät die Lösung');
        if (await page.$('.k4-next')) bad.push(nm + ' „Weiter“ schon nach dem ersten Fehler');
        if (t2.ui === 'slots') {
          const cl = await page.evaluate(() => [...document.querySelectorAll('.zt-slot')].every((s) => !s.classList.contains('is-filled')) && !document.querySelector('.zt-piece.is-used'));
          if (!cl) bad.push(nm + ' Lücken nach dem Fehler nicht geleert');
        }
        await page.waitForTimeout(200);
        const second = await ANSWER(page, false);
        if (second === 'keine falsche Antwort mehr') {
          await ANSWER(page, true);
          await page.waitForSelector('.k4-next', { timeout: 8000 });
        } else {
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'),
            right: !!document.querySelector('.zt-opt.is-right, .zt-plaque.is-right, .zt-slot.is-right') }));
          if (!/Die Lösung/.test(miss.fb) || !miss.next || !miss.right) bad.push(nm + ' Lösung/Weiter fehlt: ' + JSON.stringify(miss).slice(0, 100));
        }
        await page.waitForSelector('.k4-next', { timeout: 8000 });
        await tapNext(page);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 8000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(nm + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(nm + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Durchspielen je Art (' + KINDS.length + ' Fälle: Zeittafeln, Form für die Lücke, Stammformen-Zeile, Grundform, Zeile wählen, Hilfsverb, Satzklammer mit Bausteinen): richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“ (verrät die Lösung nicht); nochmal falsch → Lösung + „Weiter“; Fehler ist gezählt und für morgen vorgemerkt',
      bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  if (only('spielen')) await guard('Satzklammer', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'hilf', kind: 'aux', lv: 5 }); // Auswahl aus drei Antworten
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zeitreise'); });
    await page.waitForSelector('.k4-skill');
    await page.evaluate(`(${FORCE})(${JSON.stringify({ skill: 'trenn', kind: 'klam', lv: 3, ui: 'slots', pool: 30 })})`);
    await page.evaluate(() => document.querySelector('.k4-skill[data-skill="trenn"]').click());
    await page.waitForSelector('.zt-slot');
    await page.waitForTimeout(250);
    const bad = [];
    const S = () => page.evaluate(() => ({ slots: [...document.querySelectorAll('.zt-slot')].map((s) => s.textContent), used: [...document.querySelectorAll('.zt-piece.is-used')].map((p) => p.dataset.piece),
      go: document.querySelector('[data-act="done"]').disabled, next: [...document.querySelectorAll('.zt-slot')].findIndex((s) => s.classList.contains('is-next')),
      pieces: [...document.querySelectorAll('.zt-piece')].map((p) => p.dataset.piece), a: window.__ft.a }));
    const s0 = await S();
    if (s0.slots.join('') !== '' || !s0.go || s0.next !== 0 || s0.pieces.length < 3) bad.push('Anfang ' + JSON.stringify(s0));
    // erster Baustein füllt die erste Lücke, zweiter die zweite; „Prüfen“ erst, wenn beide voll sind
    await page.click('.zt-piece[data-piece="' + s0.a[1] + '"]');
    const s1 = await S();
    if (s1.slots[0] !== s0.a[1] || s1.slots[1] !== '' || !s1.go || s1.next !== 1 || !s1.used.includes(s0.a[1])) bad.push('erster Baustein ' + JSON.stringify(s1));
    // ein schon gesetzter Baustein ist gesperrt (kein doppeltes Setzen)
    const dup = await page.evaluate((p) => document.querySelector('.zt-piece[data-piece="' + p + '"]').disabled, s0.a[1]);
    if (!dup) bad.push('gesetzter Baustein nicht gesperrt');
    // Lücke antippen: Baustein geht zurück
    await page.click('.zt-slot[data-slot="0"]');
    const s2 = await S();
    if (s2.slots[0] !== '' || s2.used.length || s2.next !== 0) bad.push('Lücke leeren ' + JSON.stringify(s2));
    await page.click('.zt-piece[data-piece="' + s0.a[0] + '"]');
    await page.click('.zt-piece[data-piece="' + s0.a[1] + '"]');
    const s3 = await S();
    if (s3.slots.join('|') !== s0.a.join('|') || s3.go || s3.next !== -1) bad.push('beide gesetzt ' + JSON.stringify(s3));
    // weitere Bausteine tun nichts mehr
    const extra = s3.pieces.find((p) => !s0.a.includes(p));
    await page.evaluate((p) => document.querySelector('.zt-piece[data-piece="' + p + '"]').dispatchEvent(new MouseEvent('click', { bubbles: true })), extra);
    const s4 = await S();
    if (s4.slots.join('|') !== s0.a.join('|')) bad.push('dritter Baustein verändert die Lücken ' + JSON.stringify(s4));
    await page.click('[data-act="done"]');
    await page.waitForSelector('.k4-next', { timeout: 8000 });
    const done = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, right: document.querySelectorAll('.zt-slot.is-right').length, go: document.querySelector('[data-act="done"]').hidden }));
    if (!/Richtig/.test(done.fb) || done.right !== 2 || !done.go) bad.push('nach richtiger Antwort ' + JSON.stringify(done));
    add('Satzklammer: Bausteine füllen die Lücken der Reihe nach, gesetzte Bausteine sind gesperrt, Antippen einer Lücke gibt den Baustein zurück, „Prüfen“ erst bei zwei gefüllten Lücken, ein dritter Baustein ändert nichts, richtig → beide Lücken grün',
      bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    // Fehlaufgabe von gestern: kommt zuerst wieder, mit Hinweis
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const Z = LT.k4.zeit, t = Z.gen('hilf', 4);
      LT.progress.profile.k4.skills.hilf = { lv: 4, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 4 };
      window.__rt = t;
    });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zeitreise'); });
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="hilf"]');
    await page.waitForSelector('.zt-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.zt-q').textContent, want: window.__rt.q,
      opts: [...document.querySelectorAll('.zt-opt')].map((b) => b.dataset.opt).sort().join('|'), wantOpts: window.__rt.opts.slice().sort().join('|'),
      line: document.querySelector('.zt-sentence').textContent.replace(/\s+/g, ' ').trim(), wantLine: window.__rt.seg.map((x) => (x.gap !== undefined ? '＿＿' : x.s)).join(' ') }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“), mit demselben Satz und denselben Antworten', r.review && r.q === r.want && r.opts === r.wantOpts && r.line === r.wantLine, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zeitreise'); });
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'),
      small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: sechs Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 6 && pick.mix && pick.small >= 44
      && pick.names.join() === 'Zeit erkennen,Zeiten bilden,Stammformen,Hilfsverben,Trennbare Verben,Sätze umformen', JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.zt-q');
    const legs = new Set();
    for (let i = 0; i < 90; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.zt-trip-name') || {}).textContent || '' }));
      if (s.st.ended) break;
      if (s.leg) legs.add(s.leg);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('zeitreise'), items: Object.keys((LT.progress.profile.items || {}).zeitreise || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    const ids = ['zeit', 'bild', 'stamm', 'hilf', 'trenn', 'reise'];
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Reisen, der Streifen zählt „Reise 1 bis 8 von 8“, Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.size >= 7 && end.items.length >= 1 && end.items.every((k) => ids.includes(k)) && end.skills.filter((k) => !['mal', 'geteilt', 'rest', 'gesetze', 'runden', 'stellen', 'million', 'plusminus'].includes(k)).every((k) => ids.includes(k)), JSON.stringify([[...legs], end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('zeitreise', { from: 'area' }); });
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.zt-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.zt-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame('zeitreise', { from: 'area' }); });
    await page.waitForSelector('.k4-mix');
    for (let i = 0; i < 90; i++) {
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
    /* Bedienelement: groß genug und bei ganz oben, ganz unten oder in der Mitte gescrollter Bühne vollständig im Bild und nicht unter Flo (wie es das Kind beim Scrollen erreicht) */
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
      const q = $('.zt-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.zt-opt, .zt-plaque, .zt-piece, .zt-slot, .zt-go, .k4-next', label);
      inBox('.zt-opt, .zt-plaque, .zt-piece, .zt-slot, .zt-gap, .zt-sentence, .zt-stamm, .zt-src', label);
      $$('.zt-card, .zt-opts, .zt-plaques, .zt-bank, .k4-fb').forEach((n, i) => { if (n.offsetWidth > 0) { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': ' + n.className + ' ' + i + ' seitlich ' + box(n)); } });
      noHScroll(label); infinite($('.zt-wrap'), label);
      stage().scrollTop = 0;
    };
  `;
  const SCEN = [['zeit', 'zeit', 8], ['zeit', 'zeit', 3], ['bild', 'pers', 2], ['bild', 'vokal', 8], ['bild', 'futinf', 8], ['stamm', 'reihe', 8], ['stamm', 'inf', 8], ['hilf', 'aux', 8],
    ['hilf', 'vaux', 8], ['trenn', 'wahl', 8], ['trenn', 'ptz', 8], ['trenn', 'klam', 8, 'slots'], ['reise', 'reise', 8, 'slots'], ['reise', 'reise', 8, 'pick'], ['reise', 'reise', 3, 'slots']];
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      // Auswahl
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zeitreise'); });
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(500); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
      for (const [skill, kind, lv, ui] of SCEN) {
        const label = `${skill}/${kind}${lv}${ui ? '/' + ui : ''}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, ui, pool: 60 })})`);
          await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zeitreise'); });
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.zt-q');
          await page.waitForTimeout(300);
          await run(label, `await check('${label}');`);
          if ((ui || '') === 'slots') {
            // eine Lücke gefüllt, dann beide
            await page.evaluate(() => { const t = window.__ft; document.querySelector('.zt-piece[data-piece="' + t.a[0].replace(/"/g, '\\"') + '"]').click(); });
            await run(label + ' halb gefüllt', `await check('${label} halb'); chk($$('.zt-slot.is-filled').length === 1, 'eine Lücke gefüllt');`);
            await page.evaluate(() => { const t = window.__ft; document.querySelector('.zt-piece[data-piece="' + t.a[1].replace(/"/g, '\\"') + '"]').click(); });
            await run(label + ' gefüllt', `await check('${label} gefüllt'); chk(!$('[data-act="done"]').disabled, 'Prüfen nicht freigegeben'); reachable($('[data-act="done"]'), 'Prüfen');`);
          }
          // falsch → Tipp → Lösung
          await ANSWER(page, false);
          await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
          await run(label + ' nach Tipp', `await wait(600); await check('${label} Tipp'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); reachable($('.zt-opt, .zt-plaque, .zt-piece'), 'Bedienung nach Tipp'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb)); stage().scrollTop = 0;`);
          await page.waitForTimeout(250);
          const second = await ANSWER(page, false);
          let auto = false;
          if (second === 'keine falsche Antwort mehr') {
            // richtig nach dem Tipp: „Weiter“ geht nach der Lesezeit von selbst weiter; im Testmodus laufen die Zeiten im Zeitraffer, hier in Echtzeit
            auto = true;
            await page.evaluate(() => { LT.config.speed = 1; });
            await ANSWER(page, true);
            await page.waitForSelector('.k4-next', { timeout: 8000 });
          } else await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          await run(label + ' nach Lösung', `await wait(${auto ? 100 : 700}); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          if (auto) await page.evaluate(() => { LT.config.speed = 0.02; });
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Zeitreise der Verben (Auswahl; Zeittafeln, Form wählen, Stammformen, Grundform, Zeile wählen, Hilfsverben, trennbar/Partizip, Satzklammer halb und ganz gefüllt, Sätze umformen; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
