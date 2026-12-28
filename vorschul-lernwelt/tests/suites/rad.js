/* ==========================================================================
   Klasse 4 – Fahrrad-Profi (js/games/klasse4/rad-daten.js, rad-solver.js, rad-svg.js, rad-tasks.js, fahrrad-profi.js, css/k4-rad.css, 3D-Radweg-Schild in js/world3d/islands/sach4.js).
   Teil der Suite „klasse4“ (Jobs „rad-…“): node tests/smoke.js --suite=klasse4 --job=rad-logik

   - logik:   Quelltext (kein Hover, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen, keine Bilddateien, index.html, Dienstarbeiter), Anmeldung (Bereich,
              Stufe, Fertigkeiten, keine Schlüssel doppelt, Abzeichen, Missionen, „Lernrunde starten“, Elterntext), Eigenschaftstests (tests/lib/rad-props.js: der UNABHÄNGIGE
              Prüfer mit Zellenmodell der Kreuzung, eigener Vorrangtabelle, eigenen Tabellen für Zeichen und Handaufgaben bestimmt jede Antwort neu), bekannte Kreuzungsfälle gegen den
              Löser, Gegenproben (eingebaute Fehler in Daten, Löser, Erzeuger und Bildern werden gefunden)
   - spielen: Auswahl, jede Aufgabenart durch Antippen (richtig, falsch mit Tipp, Lösung + „Weiter“), echtes Antippen der Fahrzeuge im Bild, Beruhigungszeit gegen Doppeltippen,
              Bühne oben nach dem Aufgabenwechsel, Wiederholung von gestern, Runde „Gemischt“, Zeitlimit
   - welt:    2D-Insel und 3D-Radweg-Schild (Grundfläche frei, wie bei den anderen Wahrzeichen)
   - layout0 … layout6: sieben Bildschirmgrößen: nichts abgeschnitten, Knöpfe ≥ 44 px (Tippflächen im Bild: siehe Ersatzregel Buchstabenknöpfe), kein seitliches Scrollen,
              nichts unter Flo, keine endlosen Animationen
   Bilder zum Ansehen: Umgebungsvariable RAD_SHOTS=<Ordner> (nur in den Layout-Teilen, sonst wird nichts geschrieben).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/rad-props');

const ROOT = path.resolve(__dirname, '..', '..');
const tapNext = (page) => page.evaluate(() => { const b = document.querySelector('.k4-next'); if (b) b.click(); });
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['frzeichen', 'frvorfahrt', 'frabbiegen', 'frrad', 'frregeln', 'frszene'];
const TITLES = ['Verkehrszeichen', 'Vorfahrt', 'Abbiegen', 'Verkehrssicheres Rad', 'Regeln', 'Fahrradprüfung'];
const GAME = 'fahrrad-profi';

/** Läuft im Browser: erzwingt Aufgaben einer Fertigkeit und Art (und Stufe); wählt unter mehreren die mit dem meisten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const A = LT.k4.rad, g = A.__gen || (A.__gen = A.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__ft = null; window.__gens = 0; window.__used = [];
  A.gen = (id, lv) => {
    window.__gens++; window.__used = [];
    if (!f) { const t = g(id, lv); window.__ft = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 30); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind === 'hand' ? t.k.indexOf('h:') !== 0 : f.kind && t.k !== f.kind) continue;
      if (f.ui && t.ui !== f.ui) continue;
      const sc = JSON.stringify([t.q, t.opts, t.tip, t.why]).length + (t.fig && t.fig.k === 'scene' ? 300 : 0);
      if (sc > score) { best = t; score = sc; }
    }
    window.__ft = best || g(f.skill, f.lv);
    return window.__ft;
  };
}
/** Läuft im Browser: eine Antwort durch Antippen der Oberfläche (Auswahlknopf oder Buchstabenknopf zum Fahrzeug). right: richtig oder falsch. */
function ANSWER(right) {
  const t = window.__ft, $$ = (s) => [...document.querySelectorAll(s)];
  if (!document.querySelector('.fr-wrap')) return 'keine Aufgabe';
  if (t.ui === 'choice') {
    const opts = $$('.fr-opt');
    const o = right ? opts.find((x) => x.dataset.testCorrect === '1') : opts.find((x) => x.dataset.testCorrect !== '1' && !x.disabled && !x.classList.contains('is-out'));
    if (!o) return 'keine falsche Antwort mehr';
    o.click();
    return 'choice';
  }
  const btns = $$('.fr-letterbtn');
  const b = right ? btns.find((x) => x.dataset.testCorrect === '1')
    : btns.find((x) => x.dataset.testCorrect !== '1' && !x.disabled && !x.classList.contains('is-out') && !x.classList.contains('is-picked') && (t.ui === 'order' || window.__used.indexOf(x.dataset.pick) < 0));
  if (!b) return 'keine falsche Antwort mehr';
  if (!right) window.__used.push(b.dataset.pick);
  b.click();
  return 'scene';
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt', 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function rad(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Fahrrad-Profi: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };
  const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

  /** Alle Aufgabenarten (Fertigkeit, Art, Stufe = höchste Stufe, auf der die Art vorkommt) – aus der Stufentabelle des Spiels. */
  let KINDS = [];
  const loadKinds = async (page) => {
    KINDS = await page.evaluate(() => { const A = LT.k4.rad, o = []; A.ids.forEach((id) => { const seen = {}; A.LV[id].forEach((row, i) => row.forEach((e) => { seen[e[0]] = i + 1; })); Object.keys(seen).forEach((k) => o.push([id, k === 'hand' ? 'hand' : k, seen[k]])); }); return o; });
  };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const files = ['css/k4-rad.css', 'js/games/klasse4/fahrrad-profi.js', 'js/games/klasse4/rad-tasks.js', 'js/games/klasse4/rad-daten.js', 'js/games/klasse4/rad-solver.js', 'js/games/klasse4/rad-svg.js', 'js/world3d/islands/sach4.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/^.*BAD_TRANSLIT = .*$/gm, '');
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(code) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = code.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Gruesse|Fuenf|fuenf|Maedchen|Schueler|Kueche|waehrend|Strasse|Spass|Fussgaenger|Ruecklicht)\b/);
      if (m && !/sach4/.test(f)) bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(code.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal');
      if (/\.at\(|replaceAll\(|structuredClone|\?\?=|\|\|=/.test(code)) bad.push(f + ' neue Sprachmittel (.at, replaceAll, structuredClone, ??=): ältere Safari-Versionen');
      if (/<image\b|xlink:href|data:image|url\(\s*['"]?https?:/i.test(code) && /rad-svg|k4-rad/.test(f)) bad.push(f + ' Bilddatei oder fremde Adresse in den Zeichnungen (alle Zeichen sind selbst gezeichnet)');
    }
    const css = read('css/k4-rad.css');
    if (/touch-action\s*:\s*(none|pinch-zoom)/.test(css)) bad.push('css: touch-action none/pinch-zoom (Scrollen und Zoom der Seite dürfen nicht blockiert werden)');
    const idx = read('index.html');
    const pos = (p) => idx.indexOf(p);
    const order = ['js/games/klasse4/_k4.js', 'js/games/klasse4/rad-daten.js', 'js/games/klasse4/rad-solver.js', 'js/games/klasse4/rad-svg.js', 'js/games/klasse4/rad-tasks.js', 'js/games/klasse4/fahrrad-profi.js'].map(pos);
    if (!order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))) bad.push('index.html: Reihenfolge _k4 → Daten → Löser → Bilder → Aufgaben → Oberfläche');
    for (const f of ['rad-daten', 'rad-solver', 'rad-svg', 'rad-tasks', 'fahrrad-profi']) if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<link rel="stylesheet" href="css\/k4-rad\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    if (/fahrrad-profi|k4-rad|rad-svg|rad-daten/.test(sw)) bad.push('sw.js: Dateiliste von Hand (sie kommt aus index.html)');
    const dat = read('js/games/klasse4/rad-daten.js');
    for (const need of ['StVO', 'StVZO', 'ADAC', 'Verkehrswacht', 'Polizei']) if (dat.indexOf(need) < 0) bad.push('rad-daten.js: Quellenhinweis „' + need + '“ fehlt');
    if (!/Fahrrad-Profi/.test(read('README.md')) || !/Quellen/.test(read('README.md'))) bad.push('README: Abschnitt Fahrrad-Profi mit Quellen fehlt');
    add('Quelltext: kein :hover, keine endlose Animation, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt, keine neuen Sprachmittel, keine Bilddateien in den Zeichnungen, keine Sperre von Zoom/Scrollen, in index.html eingebunden (Reihenfolge, charset, Stylesheet), Dienstarbeiter ohne Handliste, Quellen im Code, README-Abschnitt',
      bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate((game) => {
      const g = LT.games[game], K = LT.k4, T = K.rad, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, title: g.title, icon: g.icon,
        parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((l) => l.length > 40)] } : null;
      o.shown4 = LT.gameShown(game); o.shown1 = LT.gameShown(game, 'klasse1');
      o.area = LT.shownGamesOfArea('sach4').map((x) => x.id);
      o.info = T.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = T.SKILLS.map((s) => [s.id, (K.lint && K.lint.skill ? K.lint.skill(s).filter((x) => x !== 'gen/solve') : []).join()]).filter((x) => x[1]);
      const others = [];
      Object.keys(K).forEach((m) => { if (m !== 'rad' && K[m] && Array.isArray(K[m].ids)) others.push([m, K[m].ids]); });
      o.clash = T.ids.filter((id) => others.some(([, ids]) => ids.includes(id)));
      o.metaGames = T.ids.map((id) => K.skillMeta[id] && K.skillMeta[id].game);
      o.metaClash = Object.keys(K.skillMeta).filter((id) => K.skillMeta[id].game !== game && T.ids.includes(id));
      o.dojoClash = (K.dojo && K.dojo.ids ? K.dojo.ids : []).filter((id) => T.ids.includes(id));
      const S = LT.k4s;
      o.badge = !!(S && S.badges && S.badges.list.some((b) => (b.id || b[0]) === 'radprofi'));
      o.levels = T.SKILLS.map((s) => (s.levels || []).length);
      o.titles = T.SKILLS.map((s) => s.title);
      o.levelTexts = T.SKILLS.every((s) => s.levels.every((x) => x.length >= 8) && s.goal.length > 60);
      const sk = LT.progress.profile.k4.skills;
      sk.frabbiegen = { lv: 1, n: 5, ok: 2, streak: 0, t: 1 };
      o.weakest = S.missions.weakest();
      o.stark = S.missions.describe({ t: 'skill', k: 'frabbiegen', n: 6 }).title + '|' + S.missions.describe({ t: 'skill', k: 'frabbiegen', n: 6 }).desc;
      delete sk.frabbiegen;
      const t0 = T.build('frrad', 'fehlt1', { s: 5, lv: 3 });
      sk.frrad = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t0.k, p: t0.p }], mx: 3 };
      o.learnGame = LT.k4s.ui ? LT.k4s.ui.learnGame() : null;
      delete sk.frrad;
      return o;
    }, GAME);
    const d = R.def || {};
    add('Anmeldung: Forscher-Labor (sach4), Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sechs Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'sach4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true && d.title === 'Fahrrad-Profi'
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && R.area.includes('fahrrad-profi'),
      JSON.stringify(R).slice(0, 500));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis und in der Lernrunden-Auswahl; Schlüssel kollidieren mit keinem anderen Lernspiel, dem Dojo oder dem Verzeichnis (K.lint.skill ohne Befund); Abzeichen vorhanden; 8 Stufen mit Texten',
      R.info.every((x) => x[1] && x[2]) && IDS.every((k) => R.learn.includes(k)) && R.learn.includes('mal') && R.lintSkill.length === 0 && R.clash.length === 0 && R.metaClash.length === 0 && R.dojoClash.length === 0
        && R.metaGames.every((x) => x === GAME) && R.badge && R.levels.every((n) => n === 8) && R.titles.join() === TITLES.join() && R.levelTexts,
      JSON.stringify([R.metaGames.join(), IDS.every((k) => R.learn.includes(k)), R.learn.includes('mal'), R.badge, R.levelTexts, R.lintSkill, R.clash, R.metaClash, R.dojoClash]));
    add('Missionen und „Lernrunde starten“ kennen das Spiel: „Stärken“ nennt die schwächste Fertigkeit mit Namen („Abbiegen“), „Lernrunde starten“ wählt den Fahrrad-Profi, wenn dort Wiederholungen fällig sind',
      R.weakest === 'frabbiegen' && /Abbiegen/.test(R.stark) && R.learnGame === GAME, JSON.stringify([R.weakest, R.stark, R.learnGame]));

    // Aufgaben im Browser erzeugen und unabhängig prüfen
    const P = await page.evaluate(`(${props})(120)`);
    const tot = Object.values(P.total);
    add(`Eigenschaftstests: je Fertigkeit ${tot[0]} Aufgaben (${JSON.stringify(P.total)}), ${P.stats.checked} Aufgaben (${P.stats.scenes} Kreuzungsszenen) vom UNABHÄNGIGEN Prüfer (Zellenmodell der Kreuzung, eigene Vorrangtabelle, eigene Tabellen für Zeichen und Handaufgaben, Bildprüfung per Markup): Antwort neu bestimmt, genau eine Antwort wahr, Wiederaufbau gleich, falsche Antworten abgelehnt, Tipp verrät nichts, Helm „keine Pflicht“, zwei Quellen je Regel, ${P.stats.kinds} Aufgabenarten, ${P.stats.hand} Handaufgaben gezogen`,
      P.bad.filter((b) => !/Schwierigkeit|verschiedene/.test(b)).length === 0 && tot.every((n) => n >= 900) && P.stats.checked >= 5000 && P.stats.scenes >= 1500, P.bad.slice(0, 4).join(' | '));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 3);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 3): ' + P.mono.map((m) => `${m.id} ${m.rho}/${m.drop}/${m.span}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt: je Stufe mindestens 15 verschiedene Aufgaben (nach Frage, Bild und Antworten)', !P.bad.some((b) => /verschiedene/.test(b)), P.bad.filter((b) => /verschiedene/.test(b)).slice(0, 4).join(' | '));

    const VR = await page.evaluate(() => { const A = LT.k4.rad, o = {}; ['frregeln', 'frabbiegen', 'frrad'].forEach((id) => { o[id] = { alle: A.HAND[id].length, stufe: [1, 2, 3, 4, 5, 6, 7, 8].map((lv) => A.HAND[id].filter((x) => x.lv === lv).length), arten: A.LV[id].map((r) => r.map((e) => e[0]).join('+')) }; }); return o; });
    add(`Fragenvorrat: ${VR.frregeln.alle} Regel-Fragen (≥ 55), ${VR.frabbiegen.alle} zum Abbiegen und ${VR.frrad.alle} zum Rad (je ≥ 24); Abbiegen mischt ab Stufe 3 Kreuzungen mit Fahrzeugen bei, beim Rad fehlen ab Stufe 4 auch zwei Teile`,
      VR.frregeln.alle >= 55 && VR.frabbiegen.alle >= 24 && VR.frrad.alle >= 24 && VR.frregeln.stufe.every((x) => x >= 7) && VR.frabbiegen.stufe.concat(VR.frrad.stufe).every((x) => x >= 3) && /w2R/.test(VR.frabbiegen.arten[2]) && /fehlt2/.test(VR.frrad.arten[3]), JSON.stringify(VR));

    // Bekannte Kreuzungsfälle gegen den Löser (von Hand nach Fahrschulbuch/Polizei-Merkblatt notiert)
    const KC = await page.evaluate(() => {
      const A = LT.k4.rad, o = [];
      const V = (id, arm, turn) => ({ id, arm, turn, kind: 'car' });
      const sc = (arms, signs, veh, extra) => Object.assign({ arms, signs, light: null, veh, ped: null }, extra || {});
      const y = (s, id) => (s.ok ? s.yields[id].join('') : 'x');
      let s;
      s = A.solve(sc(['S', 'W', 'N', 'E'], {}, [V('A', 'S', 'S'), V('B', 'E', 'S')])); o.push(['rechts vor links: A (Süd) wartet auf B (Ost, von rechts)', y(s, 'A') === 'B' && y(s, 'B') === '']);
      s = A.solve(sc(['S', 'W', 'N', 'E'], {}, [V('A', 'S', 'S'), V('B', 'W', 'S')])); o.push(['rechts vor links: B (West) wartet auf A (Süd, von rechts)', y(s, 'B') === 'A' && y(s, 'A') === '']);
      s = A.solve(sc(['S', 'W', 'N', 'E'], {}, [V('A', 'S', 'L'), V('B', 'N', 'S')])); o.push(['Linksabbieger wartet auf den Entgegenkommenden', y(s, 'A') === 'B' && y(s, 'B') === '']);
      s = A.solve(sc(['S', 'W', 'N', 'E'], {}, [V('A', 'S', 'R'), V('B', 'N', 'S')])); o.push(['Rechtsabbieger und Entgegenkommender stören sich nicht', s.ok && y(s, 'A') === '' && y(s, 'B') === '' && s.conflicts.length === 0]);
      s = A.solve(sc(['S', 'W', 'N', 'E'], { S: '306', N: '306', W: '205', E: '205' }, [V('A', 'S', 'S'), V('B', 'W', 'S')])); o.push(['Zeichen 306 vor Zeichen 205', y(s, 'B') === 'A' && y(s, 'A') === '']);
      s = A.solve(sc(['S', 'W', 'N', 'E'], { W: '206', E: '206' }, [V('A', 'S', 'S'), V('B', 'W', 'S')])); o.push(['ohne Schild vor Zeichen 206 (Halt): A (ohne) fährt, B wartet', y(s, 'B') === 'A' && y(s, 'A') === '']);
      s = A.solve(sc(['S', 'W', 'N', 'E'], {}, [V('A', 'S', 'S'), V('B', 'W', 'S')], { light: { S: 'rot', N: 'rot', W: 'gruen', E: 'gruen' } })); o.push(['Ampel: Rot wartet auf Grün (Rot-Fahrzeug A wartet auf B)', y(s, 'A') === 'B' && y(s, 'B') === '']);
      s = A.solve(sc(['S', 'W', 'N', 'E'], {}, [V('A', 'S', 'R')], { ped: { id: 'P', arm: 'E' } })); o.push(['Rechtsabbieger lässt Fußgänger an der Ausfahrt gehen', y(s, 'A') === 'P']);
      s = A.solve(sc(['S', 'W', 'N', 'E'], {}, [V('A', 'S', 'L'), V('B', 'N', 'L')])); o.push(['zwei Linksabbieger gegenüber: nicht eindeutig, Szene wird verworfen', !s.ok]);
      s = A.solve(sc(['S', 'W', 'N', 'E'], {}, [V('A', 'S', 'S'), V('B', 'W', 'S'), V('C', 'N', 'S'), V('D', 'E', 'S')])); o.push(['vier Fahrzeuge ohne Schild: Patt (Kreis), Szene wird verworfen', !s.ok]);
      o.push(['Wartekette A → B → C: A wartet auch auf C (Umweg), eine Frage „auf wen?“ hätte zwei Antworten', A.waitsFor({ A: ['B'], B: ['C'], C: [] }, 'A').size === 2 && A.waitsFor({ A: ['B'], B: [], C: [] }, 'A').size === 1]);
      s = A.solve(sc(['S', 'W', 'N', 'E'], { W: '205', S: '205' }, [V('A', 'S', 'S'), V('B', 'W', 'S')])); o.push(['zwei Wartepflichtige nebeneinander: nicht geregelt, Szene wird verworfen', !s.ok]);
      return o;
    });
    add('Löser: ' + KC.length + ' bekannte Kreuzungsfälle (rechts vor links, Linksabbieger, Zeichen 306 / 205 / 206, Ampel, Fußgänger, nicht eindeutige Fälle werden verworfen)', KC.every((x) => x[1]), JSON.stringify(KC.filter((x) => !x[1])));

    // Gegenprobe: der Prüfer findet eingebaute Fehler
    const probes = await page.evaluate((src) => {
      const A = LT.k4.rad, f = eval('(' + src + ')'), res = {};
      const find = (sk, id) => A.ITEMS[sk].find((i) => i.id === id);
      const MUT = {
        'Handaufgabe: falsche Antwort Pedalfarbe': () => { const it = find('frrad', 'rd-pedal'); const a = it.a; it.a = it.w[0]; it.w[0] = a; return () => { const b = it.a; it.a = it.w[0]; it.w[0] = b; }; },
        'Handaufgabe: falscher Überholabstand': () => { const it = find('frregeln', 'rg-abstand-in'); const a = it.a; it.a = it.w[1]; it.w[1] = a; return () => { const b = it.a; it.a = it.w[1]; it.w[1] = b; }; },
        'Handaufgabe: Helm als Pflicht': () => { const it = find('frregeln', 'rg-helm'); const a = it.a; it.a = it.w[0]; it.w[0] = a; return () => { const b = it.a; it.a = it.w[0]; it.w[0] = b; }; },
        'Zeichenname vertauscht': () => { const z = A.ZEICHEN.find((x) => x.no === '206'); const o = z.n; z.n = 'Vorfahrt gewähren'; return () => { z.n = o; }; },
        'Zeichengruppe falsch': () => { const z = A.ZEICHEN.find((x) => x.no === '306'); const o = z.g; z.g = 'v'; return () => { z.g = o; }; },
        'Fakt mit nur einer Quelle': () => { const F = A.FAKTEN.helm, o = F.s; F.s = [o[0]]; return () => { F.s = o; }; },
        'Fakt Helm als Pflicht': () => { const F = A.FAKTEN.helm, o = F.t; F.t = 'Für Kinder gilt eine Helmpflicht.'; return () => { F.t = o; }; },
        'Löser mit Linksverkehr (rechts vor links gespiegelt)': () => {
          const o = A.solve; const mir = { W: 'E', E: 'W', S: 'S', N: 'N' }, tm = { L: 'R', R: 'L', S: 'S' };
          A.solve = (sc) => { const m = Object.assign({}, sc, { arms: sc.arms.map((a) => mir[a]), signs: Object.keys(sc.signs || {}).reduce((r, a) => { r[mir[a]] = sc.signs[a]; return r; }, {}), light: sc.light ? Object.keys(sc.light).reduce((r, a) => { r[mir[a]] = sc.light[a]; return r; }, {}) : null,
            veh: sc.veh.map((v) => Object.assign({}, v, { arm: mir[v.arm], turn: tm[v.turn] })), ped: sc.ped ? Object.assign({}, sc.ped, { arm: mir[sc.ped.arm] }) : null }); return o(m); };
          return () => { A.solve = o; };
        },
        'Erzeuger vertauscht die richtige Antwort': () => { const o = A.gen; A.gen = (s, l) => { const t = o(s, l); if (t.ui === 'choice' && !t.optSigns && t.opts.length > 1) { const w = t.opts.find((x) => x !== t.a); t.a = w; t.an = w; } return t; }; return () => { A.gen = o; }; },
        'Bild: Klingel fehlt im Bild, soll aber da sein': () => { const o = A.picSvg; A.picSvg = (fig) => o(fig).replace(/data-part="klingel"/g, 'data-x="klingel"'); return () => { A.picSvg = o; }; },
        'Bild: Schilder fehlen in der Szene': () => { const o = A.picSvg; A.picSvg = (fig) => o(fig).replace(/class="fr-scene-sign"/g, 'class="fr-x"'); return () => { A.picSvg = o; }; },
        'Bild: Handzeichen spiegelverkehrt': () => { const o = A.picSvg; A.picSvg = (fig) => (fig && fig.k === 'hand' ? o({ k: 'hand', side: fig.side === 'links' ? 'rechts' : 'links' }) : o(fig)); return () => { A.picSvg = o; }; },
        'Fakt: Grünpfeil im Text': () => { const it = find('frregeln', 'rg-rot'); const o = it.why; it.why = o + ' Ein Grünpfeil ändert das nicht.'; return () => { it.why = o; }; },
        'H1: Umweg-Wartepflicht (A wartet auf B, B auf C) wird zugelassen': () => { const o = A.waitsFor; A.waitsFor = (y, id) => new Set(y[id] || []); return () => { A.waitsFor = o; }; },
        'H2: Zeichen 101 wieder mit der allgemeinen Bedeutung „Gefahr lauern“': () => { const z = A.ZEICHEN.find((x) => x.no === '101'); const o = z.mean; z.mean = 'Achtung, hier kann eine Gefahr lauern.'; return () => { z.mean = o; }; },
        'H2: Zeichen 254 wieder ohne „andere Fahrzeuge schon“ (passt auch zu Zeichen 250)': () => { const z = A.ZEICHEN.find((x) => x.no === '254'); const o = z.mean; z.mean = 'Radfahrer dürfen hier nicht fahren.'; return () => { z.mean = o; }; },
        'H3: Tipp „hat nie Vorrang“ bei ab-gegen': () => { const it = find('frabbiegen', 'ab-gegen'); const o = it.tip; it.tip = 'Wer abbiegen will, hat nie Vorrang vor dem, was geradeaus kommt.'; return () => { it.tip = o; }; },
        'M3: falsche Quelle § 66a StVZO für das Licht': () => { A.QUELLEN.stvzo66a = { k: 'recht', t: '§ 66a StVZO', u: 'https://www.gesetze-im-internet.de/stvzo_2012/__66a.html' }; const F = A.FAKTEN.licht, o = F.s; F.s = ['stvzo67', 'stvzo66a', 'adacAusruestung']; return () => { F.s = o; delete A.QUELLEN.stvzo66a; }; },
        'M4: „schieben“ bei Zeichen 250 ohne belegenden Fakt': () => { const z = A.ZEICHEN.find((x) => x.no === '250'); const o = z.f; z.f = ['zeichenGruppen']; return () => { z.f = o; }; },
        'M1: Auto-Tür im Bild auf der Bordsteinseite': () => { const o = A.picSvg; A.picSvg = (fig) => (fig && fig.k === 'tuer' ? o(fig).replace('data-hinge="233,162"', 'data-hinge="257,162"') : o(fig)); return () => { A.picSvg = o; }; },
        'N6: unplausibler Füller „Den, der am schnellsten fährt“': () => { const o = A.gen; A.gen = (s, l) => { const t = o(s, l); if (/Wen musst du zuerst durchlassen/.test(t.q || '')) { const i = t.opts.findIndex((x) => x === 'Den, der zuerst an der Kreuzung war'); if (i >= 0) t.opts[i] = 'Den, der am schnellsten fährt'; } return t; }; return () => { A.gen = o; }; },
        'Tipp verrät die Antwort': () => { const it = find('frregeln', 'rg-rechts'); const o = it.tip; it.tip = 'Die Antwort ist ' + it.a.toLowerCase() + '.'; return () => { it.tip = o; }; },
      };
      Object.keys(MUT).forEach((name) => {
        const undo = MUT[name]();
        let r; try { r = f(45); } catch (e) { r = { bad: ['Ausnahme ' + e.message] }; }
        undo();
        res[name] = r.bad.length;
      });
      res.__after = f(30).bad.length;
      return res;
    }, props.toString());
    const miss = Object.keys(probes).filter((k) => k !== '__after' && probes[k] === 0);
    add(`Der unabhängige Prüfer hat Zähne: ${Object.keys(probes).length - 1} eingebaute Fehler (${Object.keys(probes).filter((k) => k !== '__after').join('; ')}) werden alle gefunden; nach dem Zurücksetzen ist wieder alles in Ordnung`,
      miss.length === 0 && probes.__after === 0, JSON.stringify({ miss, after: probes.__after, probes }));
    // M2: kaum Wiederholungen in einer Runde (vorher kamen bei Regeln, Rad und Abbiegen etwa 4 von 8 Aufgaben doppelt)
    const REP = await page.evaluate(() => {
      const A = LT.k4.rad, o = {};
      A.ids.forEach((id) => { let rep = 0, tot = 0, worst = 0; for (let lv = 1; lv <= 8; lv++) for (let k = 0; k < 40; k++) { const seen = {}; let d = 0; for (let i = 0; i < 8; i++) { const t = A.gen(id, lv), key = JSON.stringify([t.k, t.q, t.fig, t.a]); if (seen[key]) d++; seen[key] = 1; } rep += d; tot += 8; worst = Math.max(worst, d); } o[id] = [Math.round((rep / tot) * 1000) / 10, worst]; });
      return o;
    });
    add('Wiederholungen: in einer Runde mit 8 Aufgaben kommen je Fertigkeit höchstens 20 % doppelt vor, nie mehr als 4 in einer Runde, bei den Regeln höchstens 6 % (' + Object.keys(REP).map((k) => k + ' ' + REP[k][0] + ' %/' + REP[k][1]).join(', ') + ')',
      Object.keys(REP).every((k) => REP[k][0] <= 20 && REP[k][1] <= 4) && REP.frregeln[0] <= 6, JSON.stringify(REP)); // Regeln: vorher rund 10 %
    // Rechenzeit
    const T = await page.evaluate(() => { const A = LT.k4.rad; let max = 0; for (let i = 0; i < 480; i++) { const id = A.ids[i % 6], lv = 1 + (i % 8), t0 = performance.now(); A.gen(id, lv); max = Math.max(max, performance.now() - t0); } return Math.round(max); });
    add('Rechenzeit: eine neue Aufgabe braucht nie über 1 s (480 Aufgaben, längste ' + T + ' ms)', T < 1000, String(T));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'frvorfahrt');
    await page.waitForSelector('.fr-q');
    await page.waitForTimeout(250);
  };
  const ANS = (page, right) => page.evaluate(`(${ANSWER})(${right})`);

  if (only('spielen')) await guard('Spielen', async () => {
    const p0 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await loadKinds(p0); await p0.context().close();
    const bad = [];
    for (const [skill, kind, lv] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      const nm = `${skill}/${kind}${lv}`;
      try {
        await START(page, { skill, kind, lv, pool: 60 });
        const t1 = await page.evaluate(() => ({ ui: window.__ft.ui, k: window.__ft.k }));
        if (kind === 'hand' ? t1.k.indexOf('h:') !== 0 : t1.k !== kind) bad.push(nm + ' erzwungene Art ' + JSON.stringify(t1));
        const before = await page.evaluate(() => ({ ok: !!document.querySelector('.k4-fb.is-ok'), tip: !!document.querySelector('.k4-fb.is-tip'), q: document.querySelector('.fr-q').textContent.length }));
        if (before.ok || before.tip || before.q < 8) bad.push(nm + ' Anfang ' + JSON.stringify(before));
        // Fall 1: gleich richtig (bei „Reihenfolge“ mehrere Tipps nacheinander)
        const steps = t1.ui === 'order' ? await page.evaluate(() => window.__ft.a.length) : 1;
        for (let i = 0; i < steps; i++) { await ANS(page, true); await page.waitForTimeout(60); }
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 15000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(nm + ' richtig: ' + JSON.stringify(r1));
        // Fall 2: falsch → Tipp (ohne „Weiter“), nochmal falsch → Lösung + „Weiter“, Fehler gemerkt
        await page.waitForFunction(() => window.__gens >= 2 && document.querySelector('.fr-q') && !document.querySelector('.k4-fb.is-ok') && !document.querySelector('.k4-next'), null, { timeout: 8000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__ft.tip, why: window.__ft.why, an: window.__ft.an, ui: window.__ft.ui }));
        const w1 = await ANS(page, false);
        if (w1 === 'keine falsche Antwort mehr') { bad.push(nm + ' keine falsche Antwort wählbar'); await page.context().close(); continue; }
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht’s/.test(tip) || !tip.includes(t2.tip.slice(0, 20))) bad.push(nm + ' Tipp fehlt/abweichend: ' + tip.slice(0, 70));
        if (await page.$('.k4-next')) bad.push(nm + ' „Weiter“ schon nach dem ersten Fehler');
        await page.waitForTimeout(800);
        const second = await ANS(page, false);
        if (second === 'keine falsche Antwort mehr') {
          // nur ein falsches Ziel (zwei Fahrzeuge): richtig nach dem Tipp zählt trotzdem nicht als „auf Anhieb“
          for (let i = 0; i < steps; i++) { await ANS(page, true); await page.waitForTimeout(60); }
        } else {
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), right: !!document.querySelector('.is-right') || !!document.querySelector('.fr-num') }));
          if (!/Die Lösung/.test(miss.fb) || !miss.next || !miss.right) bad.push(nm + ' Lösung/Weiter fehlt: ' + JSON.stringify(miss).slice(0, 120));
          if (!miss.fb.includes(t2.why.slice(0, 15))) bad.push(nm + ' Begründung fehlt in der Lösung');
          await tapNext(page);
        }
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 8000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(nm + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(nm + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add(`Durchspielen je Art (${KINDS.length} Aufgabenarten aus der Stufentabelle, auf der höchsten Stufe der Art, dazu Handaufgaben): richtig zählt auf Anhieb, falsch zeigt den Tipp (ohne „Weiter“), zweimal falsch zeigt Lösung und Begründung mit „Weiter“, der Fehler wird für morgen gemerkt`,
      bad.length === 0 && KINDS.length >= 30, bad.slice(0, 4).join(' | ') + ' (Arten ' + KINDS.length + ')');
  });

  /* [echtes Antippen] mit der Maus auf die Fahrzeuge im Bild (Treffer-Flächen) und die Buchstabenknöpfe */
  if (only('spielen')) await guard('Echtes Antippen', async () => {
    const bad = [];
    const CASES = [['frvorfahrt', 'f2n', 1, 'first'], ['frvorfahrt', 'f3s', 5, 'first'], ['frvorfahrt', 'o3', 6, 'order'], ['frvorfahrt', 'o4', 8, 'order'], ['frvorfahrt', 'f3a', 7, 'first']];
    for (const [skill, kind, lv, ui] of CASES) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      try {
        await START(page, { skill, kind, lv, pool: 5 });
        await page.waitForTimeout(900); // Beruhigungszeit
        const pos = (id) => page.evaluate((i) => { const c = document.querySelector('.fr-hit[data-pick="' + i + '"]'); if (!c) return null; c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; const el = document.elementFromPoint(cx, cy); return { cx, cy, w: Math.round(r.width), over: el && el.closest('[data-pick]') ? el.closest('[data-pick]').getAttribute('data-pick') : (el && el.className && el.className.baseVal) || String(el && el.tagName) }; }, id);
        const t = await page.evaluate(() => ({ a: window.__ft.a, ids: window.__ft.opts }));
        const right = ui === 'order' ? t.a.split('') : [t.a];
        const wrongId = t.ids.find((x) => x !== right[0]);
        // erst falsch (Hinweis), dann richtig; bei „order“ die ganze Reihenfolge
        const pw = await pos(wrongId);
        if (!pw || pw.over !== wrongId) bad.push(kind + ': Tippfläche von ' + wrongId + ' nicht obenauf ' + JSON.stringify(pw));
        else await page.mouse.click(pw.cx, pw.cy);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 });
        await page.waitForTimeout(900);
        for (const id of right) {
          const pr = await pos(id);
          if (!pr || pr.over !== id) { bad.push(kind + ': Tippfläche von ' + id + ' nicht obenauf ' + JSON.stringify(pr)); break; }
          await page.mouse.click(pr.cx, pr.cy);
          await page.waitForTimeout(120);
        }
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 10000 });
        const r = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok }; }, skill);
        if (r.n !== 1 || r.ok !== 0) bad.push(kind + ': nach falsch + richtig zählt der Treffer ' + JSON.stringify(r));
      } catch (e) { bad.push(kind + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Echtes Antippen mit der Maus auf die Fahrzeuge im Kreuzungsbild („Wer zuerst?“ und „Reihenfolge“): die Tippfläche liegt obenauf, ein falscher Tipp gibt den Hinweis, danach zählt der richtige Tipp („nicht auf Anhieb“); die Reihenfolge wird nacheinander angetippt', bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  /* [Beruhigungszeit] */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'frrad', kind: 'hand', lv: 1, pool: 30 });
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.fr-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.fr-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st1 || st1.cls || st1.pe === 'none') bad.push('Eingabebereich bleibt nach der Beruhigungszeit gesperrt: ' + JSON.stringify(st1));
    add('Beruhigungszeit: direkt nach dem Aufbau einer Aufgabe nimmt der Eingabebereich keine Berührung an (Doppeltippen), nach 0,7 s schon', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Anfang oben] */
  if (only('spielen')) await guard('Anfang oben', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 375, height: 667 } });
    await START(page, { skill: 'frvorfahrt', kind: 'o4', lv: 8, pool: 20 });
    const bad = [];
    await page.waitForTimeout(800);
    await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; });
    const sc = await page.evaluate(() => document.querySelector('.stage').scrollTop);
    for (let i = 0; i < 4; i++) { await ANS(page, true); await page.waitForTimeout(80); }
    await page.waitForFunction(() => window.__gens >= 2 && document.querySelector('.fr-q') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: 15000 });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const st = document.querySelector('.stage'), q = document.querySelector('.fr-q'); return { top: st.scrollTop, qTop: q.getBoundingClientRect().top, stTop: st.getBoundingClientRect().top }; });
    if (r.top !== 0) bad.push('Bühne nicht oben: ' + r.top + ' (vorher ' + sc + ')');
    if (r.qTop < r.stTop - 1) bad.push('Frage oben abgeschnitten: ' + JSON.stringify(r));
    add('Nach dem Aufgabenwechsel steht die Bühne ganz oben und die Frage ist sichtbar (375×667, vorher nach unten gescrollt)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const A = LT.k4.rad;
      const t = A.build('frvorfahrt', 'f3s', { s: 424242, lv: 5 });
      LT.progress.profile.k4.skills.frvorfahrt = { lv: 5, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 5 };
      window.__rt = t;
    });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="frvorfahrt"]');
    await page.waitForSelector('.fr-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.fr-q').textContent, want: window.__rt.q,
      picks: [...document.querySelectorAll('.fr-letterbtn')].map((n) => n.dataset.pick).join(''), wantPicks: window.__rt.opts.join(''),
      veh: [...document.querySelectorAll('.fr-veh')].map((n) => n.dataset.veh + n.dataset.arm + n.dataset.turn).join('|'), wantVeh: window.__rt.fig.scene.veh.map((v) => v.id + v.arm + v.turn).join('|') }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“), mit derselben Frage und derselben Kreuzung (aus Art + Bauplan neu aufgebaut)', r.review && r.q === r.want && r.picks === r.wantPicks && r.veh === r.wantVeh, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'),
      small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent), src: (document.querySelector('.fr-source') || {}).textContent || '' }));
    add('Auswahl: sechs Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px, Hinweis zu Theorie und Quellen', pick.skills === 6 && pick.mix && pick.small >= 44 && pick.names.join() === TITLES.join() && /Theorie/.test(pick.src) && /zwei unabhängigen Quellen/.test(pick.src), JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.fr-q');
    const skills = new Set();
    for (let i = 0; i < 200; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), sk: ((document.querySelector('.k4-chip-name') || {}).textContent) || '' }));
      if (s.st.ended) break;
      if (s.sk) skills.add(s.sk);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('fahrrad-profi'), items: Object.keys((LT.progress.profile.items || {})['fahrrad-profi'] || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    add('Runde „Gemischt“ mit dem Test-Löser (lösen über die Oberfläche: Auswahl, Buchstabenknöpfe, Weiter): endet nach 8 Aufgaben, Fertigkeiten bekommen Stand, mehrere Fertigkeiten kommen vor',
      end.ended && end.rec.rounds === 1 && skills.size >= 3 && end.items.length >= 1 && end.items.every((k) => IDS.includes(k)) && end.skills.filter((k) => IDS.includes(k)).length >= 3, JSON.stringify([[...skills], end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate((g) => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.fr-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.fr-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await page.waitForSelector('.k4-mix');
    for (let i = 0; i < 200; i++) {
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

  /* ======================= Insel 2D und 3D ======================= */
  if (only('welt')) await guard('Insel 2D', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 844, height: 390 } });
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('sach4'); });
    await page.waitForSelector('.game-card');
    await page.waitForTimeout(300);
    const R = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.game-card')].map((n) => n.getAttribute('aria-label')),
      small: Math.min(...[...document.querySelectorAll('.game-card')].map((n) => n.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth <= innerWidth + 1 }));
    add('2D-Insel „Forscher-Labor“: zeigt den Fahrrad-Profi neben den anderen Spielen (Lernstufe Klasse 4), Tippfläche ≥ 44 px, kein seitliches Scrollen', R.cards.includes('Fahrrad-Profi') && R.small >= 44 && R.sw, JSON.stringify(R));
    await page.evaluate(() => { [...document.querySelectorAll('.game-card')].find((n) => n.getAttribute('aria-label') === 'Fahrrad-Profi').click(); });
    await page.waitForSelector('.k4-skill, .k4-mix, .intro, .preview', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(400);
    const g = await page.evaluate(() => ({ game: LT.engine.current && LT.engine.current.id, pick: !!document.querySelector('.k4-mix') }));
    add('Die Spielkarte startet den Fahrrad-Profi (Auswahl der Fertigkeit erscheint)', g.game === 'fahrrad-profi' && g.pick, JSON.stringify(g));
    add('Keine Fehler in der Konsole (Insel 2D)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });
  if (only('welt')) await guard('Insel 3D', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real&3d=1', viewport: { width: 1024, height: 768 } });
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const SLOW = { timeout: 90000 };
    await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
    const started = await page.evaluate(() => LT.w3d.start());
    await page.waitForFunction(() => LT.w3d.stats.frames >= 2, null, SLOW).catch(() => {});
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('sach4'); });
    await page.waitForSelector('.game-card');
    const f0 = await page.evaluate(() => LT.w3d.stats.frames);
    await page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW).catch(() => {});
    const R = await page.evaluate(() => {
      const isl = LT.w3d.islands.sach4, names = [];
      const root = isl && (isl.group || isl);
      if (root && root.traverse) root.traverse((o) => { if (o.name) names.push(o.name); });
      return { has: !!isl, sign: names.filter((n) => n === 'verkehrszeichen').length, frames: LT.w3d.stats.frames };
    });
    /* [Radweg-Schild frei] Kein anderes Wahrzeichen (Magnet, Batterie, Wetterstation, Globus, Häuschen, Bäume …) wird vom Radweg-Schild überdeckt */
    const O = await page.evaluate(() => {
      const isl = LT.w3d.islands.sach4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE, rows = [];
      if (!root || !root.children || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      root.children.forEach((c, i) => { const b = new THREE.Box3().setFromObject(c); if (b.isEmpty()) return; const sz = b.getSize(new THREE.Vector3()); rows.push({ n: c.name || ('#' + i), x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: b.min.y, y1: b.max.y, w: sz.x, d: sz.z }); });
      return { rows };
    });
    const me = O.rows && O.rows.find((r) => r.n === 'verkehrszeichen');
    const BIG = ['wiese', 'beschriftung', 'merged', 'beweglich', 'boden', 'insel', 'gras'];
    const hits = me ? O.rows.filter((r) => r !== me && !BIG.includes(r.n) && r.w < 8 && r.d < 8 && r.x0 < me.x1 - 0.05 && r.x1 > me.x0 + 0.05 && r.z0 < me.z1 - 0.05 && r.z1 > me.z0 + 0.05 && r.y0 < me.y1 && r.y1 > me.y0).map((r) => r.n) : ['kein Radweg-Schild'];
    const V = await page.evaluate(() => {
      const isl = LT.w3d.islands.sach4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE;
      if (!root || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      const me = root.children.find((c) => c.name === 'verkehrszeichen');
      if (!me) return { err: 'kein Radweg-Schild' };
      const b = new THREE.Box3().setFromObject(me), m = 0.1, out = [];
      root.children.forEach((c) => {
        if (c === me || c.name === 'wiese') return;
        let n = 0, total = 0, bb = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        c.traverse((o) => {
          if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
          const pos = o.geometry.attributes.position, v = new THREE.Vector3();
          for (let i = 0; i < pos.count; i++) { total++; v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (v.x > b.min.x - m && v.x < b.max.x + m && v.z > b.min.z - m && v.z < b.max.z + m && v.y > b.min.y + 0.15) { n++; bb = [Math.min(bb[0], v.x), Math.max(bb[1], v.x), Math.min(bb[2], v.y), Math.max(bb[3], v.y), Math.min(bb[4], v.z), Math.max(bb[5], v.z)]; } }
        });
        out.push([c.name || '?', n, total, bb.map((x) => Math.round(x * 100) / 100).join('/')]);
      });
      return { out, box: [b.min.x, b.max.x, b.min.z, b.max.z].map((x) => Math.round(x * 100) / 100) };
    });
    const vhits = (V.out || []).filter(([, n]) => n > 0).map(([nm, n]) => nm + ' ' + n + ' Eckpunkte');
    add('Fahrrad-Profi: 3D-Insel „Forscher-Labor“: über der Standfläche des Radweg-Schildes liegt kein Eckpunkt eines anderen Wahrzeichens (auch nicht im zusammengefassten Gitter)', !V.err && vhits.length === 0 && (V.out || []).some((r) => r[2] > 500), JSON.stringify(V).slice(0, 300) + vhits.join('; '));
    add('Fahrrad-Profi: 3D-Insel „Forscher-Labor“: das Radweg-Schild überdeckt kein anderes Wahrzeichen (Grundflächen frei)', hits.length === 0, hits.join('; ') + ' || ' + (me ? [me.x0, me.x1, me.z0, me.z1].map((v) => v.toFixed(1)).join('/') : '?') + ' alle: ' + (O.rows || []).map((r) => r.n + ':' + [r.x0, r.x1, r.z0, r.z1].map((v) => Math.round(v * 10) / 10).join('/')).join(' '));
    const size = me ? Math.max(me.w, me.d) : 99;
    add('Fahrrad-Profi: 3D-Insel „Forscher-Labor“: ein einziges kleines Radweg-Schild (Grundfläche unter 2,2), die Insel bleibt vollständig (zusammengefasstes Gitter), Bilder laufen, keine Fehler', started === true && R.has && R.sign === 1 && size < 2.2 && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0, size]) + errs.join(' | '));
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
    const floRect = () => { const m = LT.ui.mascot && LT.ui.mascot(); if (!m) return null; const mr = R(m); return { left: mr.left + mr.width * 0.08, right: mr.right - mr.width * 0.12, top: mr.top + mr.height * 0.04, bottom: mr.bottom }; };
    const floHit = (n) => { const fr = floRect(); if (!fr || !n) return false; const r = R(n); return Math.min(r.right, fr.right) - Math.max(r.left, fr.left) > 2 && Math.min(r.bottom, fr.bottom, H) - Math.max(r.top, fr.top) > 2; };
    const noHScroll = (label) => chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1, label + ' scrollt seitlich ' + document.documentElement.scrollWidth);
    const infinite = (root, label) => { if (!root) return; const b2 = [...root.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' && c.animationIterationCount.split(',').indexOf('infinite') >= 0; }); chk(!b2.length, label + ' endlose Animation: ' + b2.slice(0, 2).map((e) => e.className)); };
    const stage = () => $('.stage');
    /* Bedienelement: groß genug und bei ganz oben, ganz unten oder in der Mitte gescrollter Bühne vollständig im Bild und nicht unter Flo */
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
    const inBox = (sel, label) => $$(sel).forEach((n, i) => chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + i + ' Text ragt heraus ' + n.scrollWidth + '>' + n.clientWidth));
    window.__hitMin = window.__hitMin === undefined ? 999 : window.__hitMin;
    const check = async (label) => {
      stage().scrollTop = 0; await wait(80);
      const q = $('.fr-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      $$('.fr-opt, .fr-letterbtn, .k4-next').forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' ' + n.className + ' ' + i); });
      inBox('.fr-opt, .fr-q', label);
      $$('.fr-fig, .fr-figsvg, .fr-opts, .fr-letters, .k4-chip, .k4-fb, .fr-q').forEach((n, i) => { if (n.offsetWidth > 0) { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': ' + (n.getAttribute('class') || n.tagName) + ' ' + i + ' seitlich ' + box(n)); } });
      const svg = $('.fr-fig svg');
      if (svg) {
        const r = R(svg);
        const big = svg.classList.contains('is-bigsign');
        chk(big ? r.width >= 90 && r.height >= 90 : r.width >= 120 && r.height >= 90, label + ': Bild zu klein ' + Math.round(r.width) + 'x' + Math.round(r.height));
        const ta = getComputedStyle(svg).touchAction;
        chk(!/none|pinch/.test(ta), label + ': touch-action ' + ta);
      }
      const hits = $$('.fr-letterbtn').length ? $$('.fr-hit') : [];
      hits.forEach((h) => { const r = R(h); window.__hitMin = Math.min(window.__hitMin, Math.round(Math.min(r.width, r.height))); });
      if (hits.length) { chk($$('.fr-letterbtn').length === hits.length, label + ': zu jedem Fahrzeug im Bild gibt es einen Buchstabenknopf'); chk(hits.every((h) => R(h).width > 10), label + ': Tippfläche im Bild winzig'); }
      noHScroll(label); infinite($('.fr-wrap'), label);
      stage().scrollTop = 0;
    };
  `;
  const SHOTS = process.env.RAD_SHOTS || '';
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      await loadKinds(page);
      // je Aufbau (Bildart, Eingabeart, Länge der Frage, Zahl der Antworten, Fahrzeuge) eine Art
      const sig = await page.evaluate((kinds) => {
        const A = LT.k4.rad, seen = {}, keep = [];
        kinds.forEach(([sk, k, lv]) => {
          let key = '';
          if (k === 'hand') { keep.push([sk, k, lv]); return; }
          const t = A.build(sk, k, { s: 7, lv });
          key = [t.ui, t.fig && t.fig.k, !!t.optSigns, !!t.letters, t.opts.length, t.fig && t.fig.scene ? t.fig.scene.veh.length + (t.fig.scene.ped ? 'p' : '') + (t.fig.scene.light ? 'l' : '') : ''].join();
          if (!seen[key]) { seen[key] = 1; keep.push([sk, k, lv]); }
        });
        return keep;
      }, KINDS);
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vname.replace('×', 'x')}-${n}.png`) }).catch(() => {}); };
      // Auswahl
      await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(500); $$('.k4-skill, .k4-mix').forEach((n, i) => reachable(n, 'Auswahl ' + i)); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten'); const sr = $('.fr-source'); chk(sr && R(sr).right <= W + 1 && R(sr).left >= -1, 'Hinweistext seitlich');`);
      await shot('auswahl');
      for (const [skill, kind, lv] of sig) {
        const label = `${skill}/${kind}${lv}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, pool: 40 })})`);
          await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.fr-q');
          await page.waitForTimeout(300);
          await run(label, `await check('${label}');`);
          await shot(label.replace(/\//g, '-') + '-1');
          // falsch → Tipp → Lösung
          const w1 = await ANS(page, false);
          if (w1 === 'keine falsche Antwort mehr') { bad.push(label + ' keine falsche Antwort'); continue; }
          await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
          await run(label + ' nach Tipp', `await wait(600); await check('${label} Tipp'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb));`);
          await shot(label.replace(/\//g, '-') + '-2tip');
          await page.waitForTimeout(800);
          const second = await ANS(page, false);
          if (second === 'keine falsche Antwort mehr') { continue; }
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          await run(label + ' nach Lösung', `await wait(700); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          await shot(label.replace(/\//g, '-') + '-3lsg');
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      const hm = await page.evaluate(() => window.__hitMin);
      add(`Layout ${vname}: Fahrrad-Profi (Auswahl; ${sig.length} Aufgabenarten mit unterschiedlichem Aufbau – Zeichen als Bild und als Antwort, Kreuzungen mit 2 bis 4 Fahrzeugen, Ampel, Fußgänger, Rad von der Seite, nur Text – je am Anfang, nach dem Tipp und nach der Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Knöpfe ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlose Animation; kleinste Tippfläche eines Fahrzeugs im Bild: ${hm} px (Ersatz: Buchstabenknöpfe ≥ 44 px)`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
