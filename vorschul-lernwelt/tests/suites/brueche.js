/* ==========================================================================
   Klasse 4 – Bruch-Bäckerei (js/games/klasse4/brueche-svg.js, brueche-tasks.js, bruch-baeckerei.js, css/k4-brueche.css, js/world3d/islands/baeckerei.js).
   Teil der Suite „klasse4“ (Jobs „brueche-logik“, „brueche-spielen“, „brueche-welt“, „brueche-layout0“ … „brueche-layout6“):
   node tests/smoke.js --suite=klasse4 --job=brueche-logik

   - Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt-Literal,
     Einbindung in index.html (Reihenfolge, charset, Stylesheet, 3D-Datei nach mathe4.js)
   - Anmeldung (Bereich, Stufe, Lernstufen-Filter, Art, Fertigkeiten im gemeinsamen Verzeichnis, Elterntext mit Lehrplan-Kern und Vorgriff, Stufentexte, Abzeichen)
   - Eigenschaftstests (tests/lib/brueche-props.js, auch tests/lint-brueche.js): je Fertigkeit und Stufe 140 Aufgaben (8 × 140 = 1120 je Fertigkeit):
     Lint, genau eine richtige Antwort, UNABHÄNGIGER Löser (BigInt-Brüche mit ggT, liest Text, Auswahl und die Zeichenkette der Bilder) = Lösung, Wiederaufbau,
     falsche Antworten abgelehnt, Geometrie der Bilder aus der Zeichenkette (exakt gleiche Teile), Bruchstrahl, keine gleichwertigen Antworten,
     Tipps verraten nichts, Rechtschreibung, Schwierigkeit steigt (Spearman ≥ 0,75, Rückgang ≤ 1), Lücken, von Hand gerechnete Aufgaben, abgelehnte Unsinnstexte
   - Spielen durch Antippen (Auswahl, Zahlenblock, Vergleichen, Ordnen, Teile färben, Marke auf dem Bruchstrahl): richtig, falsch mit Tipp, Lösung + „Weiter“,
     Fehler fließen ins Können, Wiederholung von gestern, Runde bis zum Ende (acht Bleche), Zeitlimit wie in Stufe A
   - Layout in sieben Größen: nichts abgeschnitten, Ziele ≥ 44 px (auch Kuchenstücke zum Färben), kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   - 3D: Backstube auf der Insel der Mathe-Arena
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/brueche-props');

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['brsehen', 'brfaerben', 'brvergl', 'brmenge', 'brganz', 'brstrahl'];

/** Läuft im Browser: erzwingt Aufgaben einer Art (und Stufe); wählt unter mehreren die mit dem größten Inhalt (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const B = LT.k4.br, g = B.__gen || (B.__gen = B.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__zt = null;
  B.gen = (id, lv) => {
    if (!f) { const t = g(id, lv); window.__zt = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      if (f.shape && !(t.pics && t.pics[0] && t.pics[0].s === f.shape && (!f.n || (t.pics[0].n || t.pics[0].rows * t.pics[0].cols) === f.n))) continue;
      if (f.lock && !(t.pics && t.pics[0] && t.pics[0].lock && t.pics[0].lock.length)) continue;
      if (f.menge && !(t.pics && t.pics[0] && t.pics[0].s === 'menge')) continue;
      if (f.pics && !(t.pics && t.pics.length >= f.pics)) continue;
      if (f.two && !(t.a.length === 2 && Number(t.a[0]) > 0)) continue;
      const sc = JSON.stringify([t.q, t.opts, t.items, t.cmp, t.note, t.pics, t.line]).length;
      if (sc > score) { best = t; score = sc; }
    }
    window.__zt = best || g(f.skill, f.lv);
    return window.__zt;
  };
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt' (3D), 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function brueche(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Bruch-Bäckerei: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-brueche.css', 'js/games/klasse4/bruch-baeckerei.js', 'js/games/klasse4/brueche-tasks.js', 'js/games/klasse4/brueche-svg.js', 'js/world3d/islands/baeckerei.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Haelfte|Haelften|Broetchen|Baeckerei|Baecker|Stueck|Stuecke|gefaerbt|Faerbe|Gruesse|Fuenf|zwoelf|fuenf|dreissig|Groessen|Woerter|Raetsel|Aufgaben-Zaehler)\b/);
      if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal (ältere Safari-Versionen)');
    }
    const idx = read('index.html');
    const k = idx.indexOf('js/games/klasse4/_k4.js'), a = idx.indexOf('js/games/klasse4/brueche-svg.js'), b = idx.indexOf('js/games/klasse4/brueche-tasks.js'), c = idx.indexOf('js/games/klasse4/bruch-baeckerei.js');
    if (!(k > 0 && a > k && b > a && c > b)) bad.push('index.html: Reihenfolge _k4 → Bilder → Aufgaben → Oberfläche');
    ['brueche-svg', 'brueche-tasks', 'bruch-baeckerei'].forEach((n) => { if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + n + '\\.js">').test(idx)) bad.push('index.html: charset bei ' + n); });
    const w = idx.indexOf('islands/baeckerei.js');
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/baeckerei\.js">/.test(idx) || w < idx.indexOf('islands/mathe4.js') || w < idx.indexOf('islands/rechenmaschine.js') || w < idx.indexOf('islands/markt.js')) bad.push('index.html: 3D-Backstube nach mathe4.js, markt.js und rechenmaschine.js');
    if (!/<link rel="stylesheet" href="css\/k4-brueche\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt-Literal, in index.html eingebunden (Reihenfolge, charset)', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const g = LT.games['bruch-baeckerei'], K = LT.k4, B = K.br, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((s) => s.length > 60)], title: g.title } : null;
      o.shown4 = LT.gameShown('bruch-baeckerei'); o.shown1 = LT.gameShown('bruch-baeckerei', 'klasse1');
      o.area = LT.shownGamesOfArea('mathe4').map((x) => x.id);
      o.info = B.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.dojoInfo = K.skillInfo('mal') && K.skillInfo('mal').title;
      o.lintSkill = B.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      o.clash = B.ids.filter((id) => (K.dojo && K.dojo.ids.includes(id)) || (K.zep && K.zep.ids.includes(id)) || (K.gr && K.gr.ids.includes(id)) || (K.sp && K.sp.ids.includes(id)));
      o.badge = !!(LT.k4s && LT.k4s.badges && LT.k4s.badges.list.some((b) => (b.id || b[0]) === 'baecker'));
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Mathe-Arena, Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sechs Fertigkeiten, Elterntext (mit Lehrplan-Kern und Vorgriff) und 8 Stufentexte',
      R.def && d.area === 'mathe4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && /Vorgriff/.test(d.parent[1]) && /LehrplanPLUS/.test(d.parent[1]) && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && R.area.includes('bruch-baeckerei') && R.area.includes('kopfrechen-dojo'),
      JSON.stringify(R));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol für Elternbereich, Missionen, Sammelkarten) und in der Lernrunden-Auswahl, keine Schlüssel doppelt; Abzeichen „Bäckermeister“ vorhanden',
      R.info.every((x) => x[1] && x[2]) && R.learn.includes('brsehen') && R.learn.includes('brstrahl') && R.learn.includes('mal') && R.dojoInfo && R.lintSkill.length === 0 && R.clash.length === 0 && R.badge, JSON.stringify([R.info, R.learn, R.lintSkill, R.clash, R.badge]));
    const P = await page.evaluate(`(${props})(140)`);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 1000);
    add(`Eigenschaftstests: je Fertigkeit ≥ 1000 Aufgaben (${JSON.stringify(P.total)}), Lint, genau eine richtige Antwort, unabhängiger Löser (BigInt-Brüche, liest Text, Auswahl und Bild-Zeichenkette) stimmt, Wiederaufbau, falsche Antworten abgelehnt, keine gleichwertigen Antworten, Tipps verraten nichts, Rechtschreibung`,
      lowN.length === 0 && P.bad.length === 0, P.bad.slice(0, 5).join(' | ') + JSON.stringify(lowN));
    add('Bilder: Geometrie aus der Zeichenkette gelesen (Kuchenstücke exakt 360°/n und lückenlos, Streifen gleich breit und lückenlos, Tafel und Brötchen im Raster); ungleiche Teile nur bei „Gleich groß?“ mit Antwort „Nein“; Bruchstrahl: gleich weite Teilstriche, Beschriftung, Pfeil und Ziel auf dem Strich',
      !P.bad.some((b) => /Bild \d|Sektor|Streifen|Feld|Brötchen \d|Teilstrich|Beschriftung|Pfeil|ungleiche|Rahmen|Gewichte/.test(b)), P.bad.filter((b) => /Bild \d|Sektor|Streifen|Feld|Brötchen \d|Teilstrich|Beschriftung|Pfeil|ungleiche|Rahmen|Gewichte/.test(b)).slice(0, 4).join(' | '));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 1.2);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 1,2): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt und Lücken: je Stufe mindestens 15 verschiedene Aufgaben, jede Aufgabenart jeder Stufe liefert verlässlich', !P.bad.some((b) => /verschiedene|Lücke/.test(b)), P.bad.filter((b) => /verschiedene|Lücke/.test(b)).join(' | '));
    add(`Unabhängiger Löser: ${P.extra.hand} von Hand gerechnete Aufgaben (Namen, Zähler und Nenner, Färben, Vergleichen, Ordnen, ½ l = 500 ml, ¾ von 20, Rest, das Ganze, Ganze und Teile, Bruchstrahl) stimmen`, P.hand.length === 0, P.hand.slice(0, 5).join(' | '));
    add(`Unabhängiger Löser rät nie: ${P.extra.rej} unsinnige oder zweideutige Aufgaben (falsche Einheit, geht nicht auf, zwei gleichwertige Antworten, Bild zeigt einen anderen Bruch, ungleiche Teile, Teilstrich fehlt …) werden abgelehnt`, P.rejected.length === 0, P.rejected.slice(0, 5).join(' | '));
    add(`Bruchnamen (Hälfte … Zehntel) und Sprechweise (${P.extra.say} von Hand: ein halb, drei Viertel, fünf Achtel …) stimmen`, P.facts.length === 0, P.facts.join(' | '));
    await page.context().close();
  });

  /* [Vorlesetext] Fragezeichen am Satzende bleibt; nur das Antwortfeld wird zu „wie viel/wie viele“; Einheiten als Wörter; Zeitbrüche als Zeitwörter */
  if (only('logik')) await guard('Vorlesetext', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const V = [
      ['Wie viele Hälften sind 1 Ganzes? Antwort: ? Hälften', 'Wie viele Hälften sind 1 Ganzes? Antwort: wie viele Hälften'],
      ['Welcher Bruchteil der Pizza ist gefärbt?', 'Welcher Bruchteil der Pizza ist gefärbt?'],
      ['In der Backstube stehen 32 kg Butter. {1/8} davon verbraucht die Bäckerin heute. Wie viel Butter ist das? Antwort: ? kg', 'In der Backstube stehen 32 Kilogramm Butter. ein Achtel davon verbraucht die Bäckerin heute. Wie viel Butter ist das? Antwort: wie viel Kilogramm'],
      ['Wandle um: {1/2} h = ? min', 'Wandle um: eine halbe Stunde gleich wie viel Minuten'],
      ['Wandle um: {1/4} h = ? min', 'Wandle um: eine Viertelstunde gleich wie viel Minuten'],
      ['Wandle um: {3/4} h = ? min', 'Wandle um: eine Dreiviertelstunde gleich wie viel Minuten'],
      ['Berechne: {1/2} von 10 € = ? €', 'Berechne: ein halb von 10 Euro gleich wie viel Euro'],
      ['{9/4} sind ? Ganze und ? Viertel.', 'neun Viertel sind wie viele Ganze und wie viele Viertel.'],
      ['Berechne: {2/5} von 10 Muffins = ? Muffins', 'Berechne: zwei Fünftel von 10 Muffins gleich wie viele Muffins'],
    ];
    const got = await page.evaluate((v) => v.map(([q]) => LT.k4.brui.spoken(q)), V);
    const bad = [];
    V.forEach(([q, want], i) => { if (got[i] !== want) bad.push(`„${q}“ → „${got[i]}“ statt „${want}“`); });
    // jede erzeugte Frage: kein „wie viel“ mitten im Satz hinter einem Wort + Fragezeichen, keine Einheitenkürzel, kein „?“ im Antwortfeld
    const all = await page.evaluate(() => { const B = LT.k4.br, out = []; for (const s of B.SKILLS) for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < 25; i++) { const t = B.gen(s.id, lv); out.push([t.q, LT.k4.brui.spoken(t.q)]); } return out; });
    all.forEach(([q, sp]) => {
      if (/(^|\s)\?(\s|$|[.,])/.test(sp)) bad.push(`Antwortfeld „?“ nicht gesprochen: ${sp}`);
      if (/[A-Za-zÄÖÜäöüß]\s+wie viele?\s*(Antwort|$)/.test(sp) && !/(Antwort: |gleich |sind |und )wie viele?/.test(sp)) bad.push(`„wie viel“ mitten im Satz statt Fragezeichen: ${sp}`);
      if (/\d\s?(kg|km|ml|cm|min)\b/.test(sp) || /wie viele? (kg|km|ml|cm|min|ct|€|l|m|g)\b/.test(sp)) bad.push(`Einheitenkürzel nicht ausgesprochen: ${sp}`);
    });
    add('Vorlesetext der Bruch-Bäckerei: Fragezeichen am Satzende bleibt, das Antwortfeld heißt „wie viel/wie viele“, Einheiten als Wörter, „eine halbe Stunde“, „eine Viertelstunde“, „eine Dreiviertelstunde“ (' + V.length + ' Beispiele, ' + all.length + ' erzeugte Fragen)', bad.length === 0, bad.slice(0, 5).join(' | '));
    await page.context().close();
  });

  /* [Startstufe Lehrplan] Ein neues Kind beginnt jede Fertigkeit der Bruch-Bäckerei auf Stufe 2 (noch Hälfte, Viertel, Dreiviertel), auch mit 9 bis 12 Jahren;
     [Strahl-Nenner] gleichwertige Brüche am Strahl (anderer Nenner als die Teilstriche) nur mit Nennern 2, 4 und 8. */
  if (only('logik')) await guard('Startstufe und Strahl', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const K = LT.k4, B = K.br, o = { start: [], dens: {}, n: 0, ages: [] };
      B.ids.forEach((id) => o.start.push([id, K.level(id)]));
      for (let i = 0; i < 500; i++) {
        for (let lv = 4; lv <= 8; lv++) {
          const t = B.genRaw ? B.genRaw('brstrahl', lv) : B.gen('brstrahl', lv);
          if (t.k !== 'setze' || !/andere Teilstriche/.test(t.tip)) continue;
          const m = t.q.match(/\{(\d+)\/(\d+)\}/); o.n++; o.dens[m[2]] = (o.dens[m[2]] || 0) + 1;
        }
      }
      o.tipBad = [];
      for (let i = 0; i < 600; i++) {
        for (let lv = 1; lv <= 8; lv++) {
          let t = B.genRaw ? B.genRaw('brsehen', lv) : B.gen('brsehen', lv);
          if (t.k === 'wort' && t.a === 'die Hälfte' && /Zahlwort: Bei/.test(t.tip) && !/Nur ein Name ist anders/.test(t.tip)) o.tipBad.push('wort/Hälfte: ' + t.tip);
          t = B.genRaw ? B.genRaw('brvergl', lv) : B.gen('brvergl', lv);
          if (t.k === 'chalf' && t.a === '=' && !/gleich/.test(t.tip)) o.tipBad.push('chalf/=: ' + t.tip);
        }
      }
      o.real = [];
      for (let i = 0; i < 400; i++) for (let lv = 4; lv <= 8; lv++) {
        const t = B.genRaw ? B.genRaw('brmenge', lv) : B.gen('brmenge', lv);
        let m = t.q.match(/Torte kostet (\d+) €/); if (m && Number(m[1]) > 48) o.real.push(t.q);
        m = t.q.match(/stehen (\d+) (kg|l) /); if (m && Number(m[1]) > 60) o.real.push(t.q);
      }
      return o;
    });
    const bad = [];
    R.real.slice(0, 3).forEach((q) => bad.push('[Mengen glaubwürdig] ' + q));
    R.tipBad.slice(0, 3).forEach((q) => bad.push('[Tipp passt zur Antwort] ' + q));
    R.start.forEach(([id, lv]) => { if (lv !== 2) bad.push(`${id} startet auf Stufe ${lv} statt 2`); });
    if (R.n < 20) bad.push('zu wenige gleichwertige Strahl-Aufgaben geprüft: ' + R.n);
    Object.keys(R.dens).forEach((d) => { if (!['2', '4', '8'].includes(d)) bad.push(`Strahl-Aufgabe mit Nenner ${d} (${R.dens[d]}x)`); });
    add(`Startstufe der Bruch-Bäckerei: alle ${R.start.length} Fertigkeiten beginnen auf Stufe 2 (Lehrplan: Hälfte, Viertel, Dreiviertel); gleichwertige Brüche am Strahl nur mit Nennern 2, 4, 8 (${R.n} Aufgaben geprüft)`, bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('bruch-baeckerei'); });
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'brsehen');
    await page.waitForSelector('.bb-q');
    await page.waitForTimeout(250);
  };
  /** Richtige oder falsche Antwort durch Antippen der Oberfläche geben. which: 0 oder 1 (zwei verschiedene falsche). */
  const ANSWER = (page, right, which) => page.evaluate(async ([rightAns, w]) => {
    const t = window.__zt, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const esc = (s) => s.replace(/"/g, '\\"');
    if (t.ui === 'pad') {
      const a = t.a.slice();
      if (!rightAns) { const l = a[a.length - 1]; a[a.length - 1] = l.slice(0, -1) + String((Number(l.slice(-1)) + 1 + (w || 0)) % 10); }
      a.forEach((v) => { String(v).split('').forEach((c) => click($('.k4-key[data-key="' + c + '"]'))); click($('.k4-ok')); });
    } else if (t.ui === 'choice') {
      const o = rightAns ? t.a : t.opts.filter((x) => x !== t.a && !$$('.bb-opt.is-out').some((b) => b.dataset.opt === x))[0];
      click($('.bb-opt[data-opt="' + esc(o) + '"]'));
    } else if (t.ui === 'sort') {
      const order = rightAns ? t.a : t.a.slice().reverse();
      $$('.bb-slot.is-filled').forEach(click);
      order.forEach((v) => click($('.bb-tile[data-v="' + esc(v) + '"]')));
      await wait(30);
      click($('[data-act="done"]'));
    } else if (t.ui === 'cmp') {
      const s = rightAns ? t.a : ['<', '=', '>'].filter((x) => x !== t.a && !$('.bb-sign[data-sign="' + x + '"]').disabled)[0];
      click($('.bb-sign[data-sign="' + s + '"]'));
    } else if (t.ui === 'paint') {
      const pic = t.pics[0], N = pic.rows ? pic.rows * pic.cols : pic.n, lock = pic.lock || [], c = Number(t.a[0]);
      let want = c;
      if (!rightAns) { want = w ? (c - 1 >= lock.length + 1 ? c - 1 : c + 1) : (c + 1 <= N ? c + 1 : c - 1); }
      const free = Array.from({ length: N }, (_, i) => i).filter((i) => !lock.includes(i)).slice(0, want - lock.length);
      free.forEach((i) => click($('.bb-paint .bf-part[data-part="' + i + '"]')));
      await wait(30);
      click($('[data-act="done"]'));
    } else if (t.ui === 'mark') {
      const N = t.line.span * t.line.n, i = Number(t.a[0]);
      const target = rightAns ? i : (w ? (i + 1 <= N - 1 ? i + 1 : i - 1) : (i - 1 >= 1 ? i - 1 : i + 1));
      const right = $('.bb-nudge[data-act="right"]');
      for (let k = 0; k <= target; k++) click(right);
      await wait(30);
      click($('[data-act="done"]'));
    }
    return t.ui;
  }, [right, which]);
  const KINDS = [['brsehen', 'name', 2, {}], ['brsehen', 'nameimp', 6, {}], ['brsehen', 'wort', 2, {}], ['brsehen', 'tw', 3, {}], ['brsehen', 'tz', 4, {}], ['brsehen', 'ts', 5, {}], ['brsehen', 'gleich', 4, {}],
    ['brfaerben', 'faerb', 3, {}], ['brfaerben', 'faerb', 8, { lock: 1 }], ['brvergl', 'cn', 2, {}], ['brvergl', 'cz', 4, {}], ['brvergl', 'chalf', 2, {}], ['brvergl', 'cg', 6, {}], ['brvergl', 'ord', 5, {}],
    ['brmenge', 'gr', 2, {}], ['brmenge', 'an', 1, { menge: 1 }], ['brmenge', 'anw', 3, {}], ['brmenge', 'restm', 6, {}], ['brmenge', 'gesamt', 7, {}],
    ['brganz', 'gzv', 2, {}], ['brganz', 'gganz', 3, {}], ['brganz', 'gmix', 6, { two: 1 }], ['brganz', 'gback', 5, {}], ['brganz', 'rg', 2, {}],
    ['brstrahl', 'lies', 2, {}], ['brstrahl', 'setze', 3, {}], ['brstrahl', 'setze', 8, {}]];
  /* [Beruhigungszeit] Nach dem Aufbau einer Aufgabe nimmt der Eingabebereich kurz keine Berührung an (Doppeltippen auf die Vorgängerantwort), danach schon */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'brsehen', kind: 'name', lv: 2, pool: 60 });
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.bb-in'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.bb-in'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st1 || st1.cls || st1.pe === 'none') bad.push('Eingabebereich bleibt nach der Beruhigungszeit gesperrt: ' + JSON.stringify(st1));
    add('Beruhigungszeit: direkt nach dem Aufbau einer Aufgabe nimmt der Eingabebereich keine Berührung an (Doppeltippen), nach 0,7 s schon', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Spielen', async () => {
    const bad = [], seen = {};
    for (const [skill, kind, lv, extra] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      try {
        await START(page, Object.assign({ skill, kind, lv, pool: 500 }, extra));
        const t1 = await page.evaluate(() => ({ ui: window.__zt.ui, k: window.__zt.k }));
        seen[skill + '/' + kind] = t1.ui;
        if (t1.k !== kind) bad.push(skill + kind + ' erzwungene Art ' + t1.k);
        await ANSWER(page, true);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 6000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(skill + kind + ' richtig: ' + JSON.stringify(r1));
        await page.waitForFunction(() => document.querySelector('.bb-q') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: 6000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__zt.tip, a: window.__zt.a, show: window.__zt.show, q: window.__zt.q, ui: window.__zt.ui, cmp: window.__zt.cmp, asc: window.__zt.asc }));
        await ANSWER(page, false, 0);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        const plainTip = t2.tip.replace(/\{(\d+)\/(\d+)\}/g, '$1$2');
        if (!/So geht/.test(tip) || !tip.includes(plainTip.slice(0, 20))) bad.push(skill + kind + ' Tipp fehlt/abweichend: ' + tip.slice(0, 60));
        if (await page.$('.k4-next')) bad.push(skill + kind + ' „Weiter“ schon nach dem ersten Fehler');
        await page.waitForTimeout(700);
        await ANSWER(page, false, 1);
        await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
        const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, sol: (document.querySelector('.k4-fb .bb-sol') || {}).textContent, next: !!document.querySelector('.k4-next') }));
        if (!/Lösung/.test(miss.fb) || !miss.next) bad.push(skill + kind + ' Lösung/Weiter fehlt: ' + miss.fb.slice(0, 60));
        const plain = (s) => s.replace(/\{(\d+)\/(\d+)\}/g, '$1$2');
        const want = t2.ui === 'pad' || t2.ui === 'paint' || t2.ui === 'mark' ? plain(t2.show) : t2.ui === 'choice' ? plain(t2.a) : t2.ui === 'cmp' ? plain(`${t2.cmp[0]} ${t2.a} ${t2.cmp[1]}`) : plain(t2.a.join(t2.asc ? ' < ' : ' > '));
        if (miss.sol !== want) bad.push(skill + kind + ' Lösung im Text „' + miss.sol + '“ statt „' + want + '“');
        await page.click('.k4-next');
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 6000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(skill + kind + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(skill + kind + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    const uis = Array.from(new Set(Object.values(seen)));
    add('Durchspielen je Art (' + KINDS.length + ' Durchläufe, 25 Arten, in allen Eingabeformen ' + uis.sort().join(', ') + '): richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“; nochmal falsch → Lösung (im Text, Brüche gestapelt) + „Weiter“; Fehler ist je Fertigkeit gezählt und für morgen vorgemerkt',
      bad.length === 0 && uis.length === 6, bad.slice(0, 4).join(' | ') + JSON.stringify(uis));
  });

  /* ---- Teile färben: Antippen, gesperrte Teile, Fertig-Taste ---- */
  if (only('spielen')) await guard('Färben', async () => {
    const bad = [];
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'brfaerben', kind: 'faerb', lv: 8, pool: 800, lock: 1 });
    const r = await page.evaluate(async () => {
      const t = window.__zt, lock = t.pics[0].lock, o = {};
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const parts = [...document.querySelectorAll('.bb-paint .bf-part')];
      const done = document.querySelector('[data-act="done"]');
      o.lockOn = lock.every((i) => parts[i].classList.contains('on') && parts[i].classList.contains('lock'));
      o.doneOff0 = done.disabled;
      click(parts[lock[0]]); o.lockStays = parts[lock[0]].classList.contains('on'); o.doneOff1 = done.disabled;
      const free = parts.findIndex((p, i) => !lock.includes(i));
      click(parts[free]); o.on1 = parts[free].classList.contains('on'); o.doneOn = !done.disabled;
      click(parts[free]); o.off = !parts[free].classList.contains('on') && parts[free].classList.contains('off'); o.doneOff2 = done.disabled;
      o.n = parts.length; o.target = Number(t.a[0]); o.nLock = lock.length;
      return o;
    });
    if (!r.lockOn) bad.push('vorgefärbte Teile sind nicht gesperrt gefärbt');
    if (!r.doneOff0 || !r.doneOff1) bad.push('„Fertig“ ist ohne eigenes Teil aktiv');
    if (!r.lockStays) bad.push('ein gesperrtes Teil ließ sich abwählen');
    if (!r.on1 || !r.doneOn) bad.push('Teil antippen färbt nicht / Fertig bleibt aus');
    if (!r.off || !r.doneOff2) bad.push('Teil nochmal antippen nimmt die Farbe nicht weg');
    // zu wenig und zu viel gefärbt gelten nicht (siehe auch Durchspielen), das richtige Ergebnis zählt, egal welche freien Teile
    await ANSWER(page, true);
    await page.waitForSelector('.k4-fb.is-ok', { timeout: 5000 }).catch(() => bad.push('richtige Anzahl wird nicht gewertet'));
    add('Teile färben: gesperrte Teile bleiben gefärbt, „Fertig“ erst mit eigenem Teil, nochmaliges Antippen nimmt die Farbe weg, die richtige Anzahl zählt', bad.length === 0, bad.slice(0, 4).join(' | ') + JSON.stringify(r));
    await page.context().close();
  });

  /* ---- Bruchstrahl: echtes Tippen, Einrasten, Ziehen, Wischen, Pfeiltasten ---- */
  if (only('spielen')) await guard('Bruchstrahl', async () => {
    const bad = [];
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'brstrahl', kind: 'setze', lv: 3, pool: 300 });
    const geo = await page.evaluate(() => {
      const t = window.__zt, box = document.querySelector('.bb-linebox.is-pos'), svg = box.querySelector('svg'), r = svg.getBoundingClientRect();
      const N = t.line.span * t.line.n, ticks = [...svg.querySelectorAll('.bf-tick')].map((e) => { const b = e.getBoundingClientRect(); return b.left + b.width / 2; });
      return { N, ticks, top: r.top + r.height / 2, w: r.width, a: Number(t.a[0]), done: document.querySelector('[data-act="done"]').disabled };
    });
    if (!geo.done) bad.push('„Hier!“ ist aktiv, bevor eine Marke gesetzt ist');
    const idxNow = () => page.evaluate(() => { const b = document.querySelector('.bb-linebox.is-pos'); return b.getAttribute('aria-valuenow'); });
    // (1) Tippen genau auf einen Teilstrich
    const k = geo.a;
    await page.mouse.click(geo.ticks[k], geo.top);
    if (await idxNow() !== String(k)) bad.push('Tippen auf Teilstrich ' + k + ' setzt ' + (await idxNow()));
    // (2) Tippen zwischen zwei Strichen rastet auf den nächsten ein (knapp links der Mitte → linker Strich)
    const mid = (geo.ticks[k] + geo.ticks[k + 1]) / 2;
    await page.mouse.click(mid - 2, geo.top);
    if (await idxNow() !== String(k)) bad.push('knapp links der Mitte: ' + (await idxNow()) + ' statt ' + k);
    await page.mouse.click(mid + 2, geo.top);
    if (await idxNow() !== String(k + 1)) bad.push('knapp rechts der Mitte: ' + (await idxNow()) + ' statt ' + (k + 1));
    // (3) Ziehen bewegt die Marke
    await page.mouse.move(geo.ticks[1], geo.top); await page.mouse.down(); await page.mouse.move(geo.ticks[2] + 3, geo.top, { steps: 4 }); await page.mouse.up();
    if (await idxNow() !== '2') bad.push('Ziehen setzt ' + (await idxNow()) + ' statt 2');
    // (4) Pfeiltasten: ◀ ▶ rücken um einen Strich, stoßen am Rand an
    await page.click('.bb-nudge[data-act="right"]');
    if (await idxNow() !== '3') bad.push('▶ setzt ' + (await idxNow()));
    for (let i = 0; i < geo.N + 2; i++) await page.click('.bb-nudge[data-act="right"]');
    if (await idxNow() !== String(geo.N)) bad.push('▶ am Rand: ' + (await idxNow()));
    for (let i = 0; i < geo.N + 2; i++) await page.click('.bb-nudge[data-act="left"]');
    if (await idxNow() !== '0') bad.push('◀ am Rand: ' + (await idxNow()));
    // (5) Tastatur
    await page.focus('.bb-linebox.is-pos'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    if (await idxNow() !== '2') bad.push('Pfeiltaste → setzt ' + (await idxNow()));
    // (6) „Hier!“ mit dem falschen Strich → Tipp; Marke ist danach weg
    await page.evaluate((a) => { const b = document.querySelector('.bb-linebox.is-pos'); b.focus(); }, k);
    const wrongIdx = k === 1 ? 2 : 1;
    await page.evaluate(([w, N]) => { const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true })); for (let i = 0; i < N + 2; i++) click(document.querySelector('.bb-nudge[data-act="left"]')); for (let i = 0; i < w; i++) click(document.querySelector('.bb-nudge[data-act="right"]')); }, [wrongIdx, geo.N]); // von 0 aus w mal ▶ = Strich w (war w + 1: bei Lösung 2 war der „falsche“ Strich richtig und die nächste Aufgabe begann)
    await page.click('[data-act="done"]');
    await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 }).catch(() => bad.push('falscher Teilstrich gibt keinen Tipp'));
    await page.waitForTimeout(700);
    const after = await page.evaluate(() => ({ pin: document.querySelector('.bf-mark').getAttribute('visibility'), done: document.querySelector('[data-act="done"]').disabled }));
    if (after.pin !== 'hidden' || !after.done) bad.push('nach dem Tipp ist die Marke noch da: ' + JSON.stringify(after));
    // (7) die Lösung zeigt die Marke (grün) auf dem richtigen Strich
    await ANSWER(page, false, 1);
    await page.waitForSelector('.k4-fb.is-miss', { timeout: 5000 });
    const sol = await page.evaluate(() => ({ cls: document.querySelector('.bf-mark').getAttribute('class'), v: document.querySelector('.bb-linebox.is-pos').getAttribute('aria-valuenow') }));
    if (!/is-solution/.test(sol.cls) || sol.v !== String(k)) bad.push('Lösung zeigt nicht den richtigen Strich: ' + JSON.stringify(sol));
    // (8) senkrechtes Wischen setzt keine Marke (gehört dem Scrollen)
    const p2 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
    await START(p2, { skill: 'brstrahl', kind: 'setze', lv: 3, pool: 300 });
    const g2 = await p2.evaluate(() => { const r = document.querySelector('.bb-linebox.is-pos svg').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, touch: getComputedStyle(document.querySelector('.bb-linebox.is-pos')).touchAction }; });
    if (!/pan-y/.test(g2.touch)) bad.push('touch-action ist ' + g2.touch + ' (pan-y erwartet: senkrechtes Wischen scrollt)');
    await p2.evaluate(([x, y]) => { const b = document.querySelector('.bb-linebox.is-pos'); const ev = (type, dy) => b.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, clientX: x, clientY: y + dy, button: 0, isPrimary: true })); ev('pointerdown', 0); ev('pointermove', 14); ev('pointerup', 28); }, [g2.x, g2.y]);
    if ((await p2.evaluate(() => document.querySelector('.bb-linebox.is-pos').getAttribute('aria-valuenow'))) !== null) bad.push('senkrechtes Wischen hat eine Marke gesetzt');
    await p2.context().close();
    add('Bruchstrahl (echtes Tippen mit der Maus): Teilstrich treffen, zwischen zwei Strichen auf den nächsten einrasten, Ziehen, ◀ ▶ mit Anschlag, Pfeiltasten, „Hier!“ erst mit Marke, nach Tipp ist die Marke weg, Lösung zeigt den richtigen Strich, senkrechtes Wischen setzt nichts (touch-action: pan-y)', bad.length === 0, bad.slice(0, 5).join(' | '));
    await page.context().close();
  });

  /* ---- Brüche gestapelt und Vergleichen mit Bildern nebeneinander ---- */
  if (only('spielen')) await guard('Darstellung', async () => {
    const bad = [];
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'brvergl', kind: 'cg', lv: 6, pool: 300 });
    const r = await page.evaluate(() => {
      const t = window.__zt, terms = [...document.querySelectorAll('.bb-term')];
      return { frac: terms.map((x) => { const f = x.querySelector('.bb-frac'); return f && [f.querySelector('.bb-num').textContent, f.querySelector('.bb-den').textContent, !!f.querySelector('.bb-bar'), f.getAttribute('aria-label')]; }), cmp: t.cmp, pics: document.querySelectorAll('.bb-cmpbox .bb-pic').length, cols: document.querySelectorAll('.bb-cmpbox .bb-col').length,
        svgParts: [...document.querySelectorAll('.bb-cmpbox .bb-pic svg')].map((s) => s.querySelectorAll('.bf-part').length), q: document.querySelector('.bb-q').textContent };
    });
    const want = r.cmp.map((c) => /\{(\d+)\/(\d+)\}/.exec(c).slice(1, 3));
    r.frac.forEach((f, i) => { if (!f || f[0] !== want[i][0] || f[1] !== want[i][1] || !f[2] || !/ /.test(f[3] || '')) bad.push('Bruch ' + i + ' nicht gestapelt/beschriftet: ' + JSON.stringify(f)); });
    if (r.pics !== 2 || r.cols !== 2) bad.push('zwei Bilder nebeneinander fehlen: ' + JSON.stringify(r));
    if (/\{|\}/.test(r.q)) bad.push('Klammern im Fragetext');
    add('Darstellung: Brüche gestapelt (Zähler, Bruchstrich, Nenner; für Vorleser als Wort beschriftet), beim Vergleichen je Bruch sein Bild, keine rohen Klammern', bad.length === 0, bad.join(' | ') + JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zahlenblock', async () => {
    const bad = [];
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'brganz', kind: 'gmix', lv: 6, pool: 600, two: 1 });
    const t = await page.evaluate(() => window.__zt);
    const note = await page.evaluate(() => (document.querySelector('.bb-note') || {}).textContent || '');
    const nn = /weniger als (\d+) stehen/.exec(note);
    if (!nn) bad.push('Hinweis zur Normalform fehlt: ' + note);
    if (await page.evaluate(() => !!document.querySelector('.k4-key[data-key="comma"]'))) bad.push('Komma-Taste, obwohl es keine Dezimalzahlen gibt');
    const typeIn = (vals) => page.evaluate((vs) => { const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true })); vs.forEach((v) => { String(v).split('').forEach((c) => click(document.querySelector('.k4-key[data-key="' + c + '"]'))); click(document.querySelector('.k4-ok')); }); }, vals);
    if (nn) await typeIn([String(Number(t.a[0]) - 1), String(Number(t.a[1]) + Number(nn[1]))]); // 1 Ganzes weniger, dafür n Teile mehr: nicht normiert
    await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 }).catch(() => bad.push('nicht normierte Eingabe wird nicht als falsch gewertet: ' + t.q + ' ' + JSON.stringify(t.a)));
    add('Zahlenblock: bei zwei Feldern (Ganze und Teile) steht der Hinweis zur Normalform da, eine nicht normierte Eingabe gilt nicht; keine Komma-Taste', bad.length === 0, bad.slice(0, 4).join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const B = LT.k4.br, t = B.gen('brvergl', 3);
      const sk = LT.progress.profile.k4.skills;
      sk.brvergl = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 3 };
      window.__rt = t;
    });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('bruch-baeckerei'); });
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="brvergl"]');
    await page.waitForSelector('.bb-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.bb-q').textContent + ' ' + ((document.querySelector('.bb-ans') || {}).textContent || ''), want: window.__rt.q.replace(/\{(\d+)\/(\d+)\}/g, '$1$2'), cmp: window.__rt.cmp, terms: [...document.querySelectorAll('.bb-term')].map((x) => x.textContent), items: window.__rt.items }));
    const sameTerms = r.cmp ? r.cmp.map((c) => c.replace(/\{(\d+)\/(\d+)\}/g, '$1$2')).join() === r.terms.join() : true;
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“, Frage und Brüche unverändert)', r.review && r.q.replace(/\s+/g, ' ').trim() === r.want.replace(/\s+/g, ' ').trim() && sameTerms, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('bruch-baeckerei'); });
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'), small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: sechs Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 6 && pick.mix && pick.small >= 44 && pick.names.join() === 'Bruch sehen,Bruch färben,Brüche vergleichen,Bruchteile von Größen,Ganze und Teile,Bruchstrahl', JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.bb-q');
    const pos = []; let maxFull = 0; const seenUi = new Set();
    for (let i = 0; i < 80; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.bb-leg') || {}).textContent || '', full: document.querySelectorAll('.bb-tray.is-full').length, trays: document.querySelectorAll('.bb-tray').length, ui: (document.querySelector('.bb-wrap') || { className: '' }).className.match(/is-(choice|pad|cmp|sort|paint|mark)/) }));
      if (s.st.ended) break;
      if (s.ui) seenUi.add(s.ui[1]);
      if (s.leg) pos.push(s.leg);
      maxFull = Math.max(maxFull, s.full);
      if (s.trays !== 8 && s.leg) pos.push('BLECHE ' + s.trays);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('bruch-baeckerei'), items: Object.keys((LT.progress.profile.items || {})['bruch-baeckerei'] || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    const legs = Array.from(new Set(pos));
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Aufgaben, die Backstube zählt die Bleche (1 bis 8 von 8, immer 8 Bleche, Bleche füllen sich), Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.length >= 6 && !legs.some((l) => /BLECHE/.test(l)) && maxFull >= 6 && end.items.length >= 1 && end.items.every((k) => IDS.includes(k)) && end.skills.every((k) => IDS.includes(k)), JSON.stringify([legs, maxFull, end, Array.from(seenUi)]));
    await page.context().close();
  });

  /* ---- jede Fertigkeit und Stufe mit dem Test-Löser (zeigt: die Oberfläche kann jede erzeugte Aufgabe lösen) ---- */
  if (only('spielen')) await guard('Alle Stufen', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    const bad = [];
    for (const skill of IDS) {
      for (const lv of [1, 4, 8]) {
        try {
          await START(page, { skill, lv, pool: 1 });
          for (let i = 0; i < 3; i++) {
            const st = await page.evaluate(() => ({ s: LT.test.state(), q: !!document.querySelector('.bb-q'), kind: window.__zt && window.__zt.k }));
            if (!st.q) { bad.push(skill + lv + ' keine Frage'); break; }
            await page.evaluate(() => LT.test.solve());
            await page.waitForFunction(() => !document.querySelector('.k4-fb.is-ok'), null, { timeout: 5000 }).catch(() => {});
            await page.waitForTimeout(120);
          }
        } catch (e) { bad.push(skill + lv + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      }
    }
    add('Test-Löser der Oberfläche löst je Fertigkeit auf den Stufen 1, 4 und 8 jeweils drei Aufgaben hintereinander ohne Fehler', bad.length === 0, bad.slice(0, 4).join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('bruch-baeckerei', { from: 'area' }); });
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.bb-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.bb-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame('bruch-baeckerei', { from: 'area' }); });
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

  /* ======================= 3D: Backstube auf der Insel ======================= */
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
      if (root && root.traverse) root.traverse((o) => { if (o.name) { names.push(o.name); if (['baeckerei', 'markt-stand', 'rechenmaschine'].includes(o.name)) pos[o.name] = [o.position.x, o.position.z]; } });
      return { has: !!isl, baeckerei: names.filter((n) => n === 'baeckerei').length, zeppelin: names.includes('zeppelin'), pos, frames: LT.w3d.stats.frames, calls: LT.w3d.stats.calls || 0 };
    });
    const far = (a, b) => !a || !b || Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.5;
    add('3D-Insel „Mathe-Arena“: die Backstube steht auf der Insel (ein einziges, kleines Wahrzeichen, Luftschiff bleibt, überlappt Marktstand und Rechenmaschine nicht), Bilder laufen, keine Fehler',
      started === true && R.has && R.baeckerei === 1 && R.zeppelin && far(R.pos.baeckerei, R.pos['markt-stand']) && far(R.pos.baeckerei, R.pos.rechenmaschine) && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0]) + errs.join(' | '));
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
    /* Bedienelement: bei ganz oben oder ganz unten gescrollter Bühne vollständig im Bild und nicht unter Flo (wie es das Kind beim Scrollen erreicht); minSize: Mindestgröße prüfen */
    const reachable = (n, label, minSize) => {
      if (!n) { bad.push(label + ' fehlt'); return; }
      if (minSize !== false) chk(n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5, label + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight);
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
      const q = $('.bb-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.bb-opt, .bb-sign, .bb-tile, .bb-slot, .bb-go, .bb-nudge, .k4-key, .k4-ok, .k4-field, .k4-next, .bb-linebox.is-pos', label);
      inBox('.bb-opt, .bb-tile, .bb-slot, .bb-term, .bb-sign, .k4-field, .bb-ans, .bb-note', label);
      noHScroll(label); infinite($('.bb-wrap'), label);
      $$('.bb-main > *').forEach((n, i) => { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': Teil ' + i + ' ragt seitlich ' + box(n)); });
      // Bilder: im Bild, nicht zusammengedrückt
      $$('.bb-pic svg, .bb-paint svg, .bb-linebox svg').forEach((s, i) => { const r = R(s); if (!r.width) return; chk(r.left >= -1 && r.right <= W + 1, label + ': Bild ' + i + ' seitlich ' + box(s)); chk(r.width >= 56 && r.height >= 30, label + ': Bild ' + i + ' zu klein ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
      // Brüche: nichts ragt aus seinem Kasten, Zähler über dem Nenner
      $$('.bb-frac').forEach((f, i) => { const r = R(f), n1 = R(f.querySelector('.bb-num')), d1 = R(f.querySelector('.bb-den')); chk(r.width > 0 && n1.bottom <= d1.top + 1, label + ': Bruch ' + i + ' nicht gestapelt'); const host = f.closest('.bb-opt, .bb-tile, .bb-slot, .bb-term, .bb-q, .bb-ans, .k4-fb'); if (host) { const h = R(host); chk(r.left >= h.left - 1 && r.right <= h.right + 1, label + ': Bruch ' + i + ' ragt aus ' + host.className); } });
      // Kuchenstücke und Felder zum Färben: groß genug zum Antippen (Rundung: Bogenlänge am Rand, Rechtecke: Breite und Höhe)
      const pn = $('.bb-paint');
      if (pn && pn.offsetWidth > 0) {
        reachable(pn, label + ' Färbebild', false);
        const svg = pn.querySelector('svg'), sr = R(svg), parts = $$('.bb-paint .bf-part');
        if (pn.classList.contains('is-kreis')) { const rpx = (Math.min(sr.width, sr.height) / 120) * 54, sn = Math.sin(Math.PI / parts.length), chord = 2 * rpx * sn, inner = 2 * rpx * sn / (1 + sn); chk(chord >= 43.5 || parts.length <= 2, label + ': Kuchenstück zu schmal ' + Math.round(chord) + ' px (' + parts.length + ' Stücke)'); chk(inner >= 43.5, label + ': [Kuchenstück Tippfläche] größter Kreis im Stück nur ' + Math.round(inner) + ' px (' + parts.length + ' Stücke)'); }
        else parts.forEach((p, i) => { const r = R(p); chk(r.width >= 43.5 && r.height >= 43.5, label + ': Feld ' + i + ' zu klein ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
      }
      // Bruchstrahl: Beschriftungen überlappen sich nicht; Teilstriche ≥ 6 px auseinander
      const labs = $$('.bb-linebox .bf-lab').map((l) => R(l)).sort((a, b) => a.left - b.left); labs.forEach((r, i) => { if (i) chk(r.left >= labs[i - 1].right + 2, label + ': Beschriftung überlappt'); });
      const ticks = $$('.bb-linebox .bf-tick').map((l) => R(l)).sort((a, b) => a.left - b.left); ticks.forEach((r, i) => { if (i) chk(r.left - ticks[i - 1].left >= 6, label + ': Teilstriche zu eng ' + Math.round(r.left - ticks[i - 1].left)); });
      const stl = $('.bb-stall'); if (stl && stl.offsetWidth > 0) { const a = R(stl); $$('.bb-tray').forEach((c, i) => { const r = R(c); chk(r.left >= a.left - 1 && r.right <= a.right + 1 && r.top >= a.top - 1 && r.bottom <= a.bottom + 1, label + ': Blech ' + i + ' nicht in der Backstube'); }); chk($$('.bb-tray').length === 8, label + ': Bleche ' + $$('.bb-tray').length); }
      stage().scrollTop = 0;
    };
  `;
  const SCEN = [['brsehen', 'name', 6, {}], ['brsehen', 'name', 4, { menge: 1 }], ['brsehen', 'nameimp', 8, {}], ['brsehen', 'ts', 7, {}], ['brsehen', 'gleich', 5, {}], ['brsehen', 'tw', 3, {}],
    ['brfaerben', 'faerb', 4, {}], ['brfaerben', 'faerb', 8, { lock: 1 }], ['brfaerben', 'faerb', 6, {}], ['brfaerben', 'faerb', 5, { shape: 'kreis', n: 8 }], ['brfaerben', 'faerb', 3, { shape: 'streifen', n: 6 }], ['brfaerben', 'faerb', 4, { shape: 'tafel', n: 8 }],
    ['brvergl', 'cn', 2, { pics: 2 }], ['brvergl', 'cg', 8, {}], ['brvergl', 'ord', 8, {}], ['brvergl', 'cz', 6, {}], ['brvergl', 'chalf', 7, {}],
    ['brmenge', 'an', 1, { menge: 1 }], ['brmenge', 'anw', 8, {}], ['brmenge', 'gesamt', 8, {}], ['brmenge', 'restm', 7, {}], ['brmenge', 'gr', 4, {}],
    ['brganz', 'gmix', 7, { pics: 2 }], ['brganz', 'gback', 8, {}], ['brganz', 'rg', 3, {}], ['brganz', 'gzv', 5, {}],
    ['brstrahl', 'lies', 8, {}], ['brstrahl', 'setze', 7, {}], ['brstrahl', 'setze', 8, {}], ['brstrahl', 'setze', 5, {}]];
  const AFTER = ['brfaerben/faerb', 'brvergl/cg', 'brvergl/ord', 'brmenge/anw', 'brganz/gmix', 'brstrahl/setze', 'brsehen/nameimp'];
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('bruch-baeckerei'); });
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(300); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
      // [Auswahl gescrollt] Ist die Fertigkeits-Auswahl nach unten gescrollt, darf die neue Aufgabe nicht mitscrollen: die Frage steht oben im Bild
      await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; [...document.querySelectorAll('.k4-skill')].pop().click(); });
      await page.waitForSelector('.bb-q');
      await page.waitForTimeout(300);
      await run('Auswahl gescrollt', `const qn = $('.bb-q'); chk(R(qn).top >= R(stage()).top - 1, '[Auswahl gescrollt] Frage oben abgeschnitten ' + box(qn) + ' Bühne ' + Math.round(R(stage()).top) + ' scrollTop ' + stage().scrollTop);`);
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('bruch-baeckerei'); });
      await page.waitForSelector('.k4-skill');
      for (const [skill, kind, lv, extra] of SCEN) {
        const label = `${skill}/${kind}${lv}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify(Object.assign({ skill, kind, lv, pool: 120 }, extra))})`);
          await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('bruch-baeckerei'); });
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.bb-q');
          await page.waitForTimeout(250);
          await run(label, `await check('${label}');`);
          if (AFTER.includes(skill + '/' + kind)) {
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
      add(`Layout ${vname}: Bruch-Bäckerei (Auswahl; Auswahl mit Bildern, Färben, Vergleichen mit zwei Bildern, Ordnen, Zahlenblock, Bruchstrahl; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px (auch Kuchenstücke), Brüche gestapelt und im Kasten, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
