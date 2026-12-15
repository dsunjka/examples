/* ==========================================================================
   Klasse 4 – Kartenmeister (js/games/klasse4/atlas-daten.js, atlas-tasks.js, atlas.js, css/k4-atlas.css, 3D-Wegweiser in js/world3d/islands/sach4.js).
   Teil der Suite „klasse4“ (Jobs „atlas-…“): node tests/smoke.js --suite=klasse4 --job=atlas-logik

   - logik:   Quelltext (kein Hover, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen, index.html, Dienstarbeiter), Anmeldung (Bereich, Stufe,
              Fertigkeiten, keine Schlüssel doppelt, Abzeichen, Missionen, „Lernrunde starten“, Elterntext), Eigenschaftstests (tests/lib/atlas-props.js: der UNABHÄNGIGE
              Prüfer mit eigenen Tabellen und eigener Geometrie bestimmt jede Antwort neu), Gegenproben (eingebaute Fehler in Tabellen werden gefunden)
   - spielen: Auswahl, jede Aufgabenart durch Antippen (richtig, falsch mit Tipp, Lösung + „Weiter“), echtes Antippen der Karte, Ersatz bei zu kleinem Ziel,
              Beruhigungszeit gegen Doppeltippen, Auswahl oben nach dem Aufgabenwechsel, Wiederholung von gestern, Runde „Gemischt“, Zeitlimit
   - welt:    2D-Insel und 3D-Wegweiser (Grundfläche frei, wie bei den anderen Wahrzeichen)
   - layout0 … layout6: sieben Bildschirmgrößen: nichts abgeschnitten, Ziele ≥ 44 px (Tippkarten: siehe Ersatzregel), kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   Bilder zum Ansehen: Umgebungsvariable ATLAS_SHOTS=<Ordner> (nur in den Layout-Teilen, sonst wird nichts geschrieben).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/atlas-props');

const ROOT = path.resolve(__dirname, '..', '..');
const tapNext = (page) => page.evaluate(() => { const b = document.querySelector('.k4-next'); if (b) b.click(); });
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['atrichtung', 'atkarte', 'atbayern', 'atland', 'ateuropa'];
const TITLES = ['Himmelsrichtungen', 'Karten lesen', 'Bayern', 'Deutschland', 'Europa und die Welt'];
const GAME = 'atlas';

/** Läuft im Browser: erzwingt Aufgaben einer Fertigkeit und Art (und Stufe); wählt unter mehreren die mit dem meisten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const A = LT.k4.at, g = A.__gen || (A.__gen = A.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__ft = null; window.__gens = 0; window.__used = [];
  A.gen = (id, lv) => {
    window.__gens++; window.__used = [];
    if (!f) { const t = g(id, lv); window.__ft = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 30); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      if (f.ui && t.ui !== f.ui) continue;
      const sc = JSON.stringify([t.q, t.opts, t.tip, t.why]).length + (t.fig && t.fig.legend ? 200 : 0);
      if (sc > score) { best = t; score = sc; }
    }
    window.__ft = best || g(f.skill, f.lv);
    return window.__ft;
  };
}
/** Läuft im Browser: eine Antwort durch Antippen der Oberfläche (Auswahlknopf oder Tippen auf die Karte / den Plan). right: richtig oder falsch. */
function ANSWER(right) {
  const t = window.__ft, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const wrap = $('.at-wrap');
  if (!wrap) return 'keine Aufgabe';
  if (wrap.classList.contains('is-choice')) {
    const opts = $$('.at-opt');
    const o = right ? opts.find((x) => x.dataset.testCorrect === '1') : opts.find((x) => x.dataset.testCorrect !== '1' && !x.disabled && !x.classList.contains('is-out'));
    if (!o) return 'keine falsche Antwort mehr';
    o.click();
    return 'choice';
  }
  const svg = $('.at-svg.is-tappable') || $('.at-fig svg');
  const A = LT.k4.at, fig = t.fig;
  const id = right ? t.a : (t.cands || []).filter((c) => c !== t.a && window.__used.indexOf(c) < 0)[0];
  if (!id) return 'keine falsche Antwort mehr';
  if (!right) window.__used.push(id);
  let cx, cy;
  if (fig.t === 'map') {
    const r = A.maps[fig.map].reg.find((q) => q.id === id), p = r ? { x: r.c[0], y: r.c[1] } : A.point(fig.map, id);
    const m = svg.getScreenCTM(), pt = svg.createSVGPoint(); pt.x = p.x; pt.y = p.y; const q = pt.matrixTransform(m); cx = q.x; cy = q.y;
  } else if (fig.tapMode === 'cell') {
    const [x, y] = id.slice(1).split('_').map(Number), cells = $$('.at-cell'), c = cells[y * fig.cols + x], b = c.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2;
  } else {
    const b = $('.at-item[data-id="' + id + '"]').getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2;
  }
  svg.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: cx, clientY: cy }));
  return 'tap';
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt', 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function atlas(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Kartenmeister: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };
  const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

  /** Alle Aufgabenarten (Fertigkeit, Art, Stufe = höchste Stufe, auf der die Art vorkommt) – aus der Stufentabelle des Spiels. */
  let KINDS = [];
  const loadKinds = async (page) => {
    KINDS = await page.evaluate(() => { const A = LT.k4.at, o = []; A.ids.forEach((id) => { const seen = {}; A.LV[id].forEach((row, i) => row.forEach((e) => { seen[e[0]] = i + 1; })); Object.keys(seen).forEach((k) => o.push([id, k, seen[k]])); }); return o; });
  };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const files = ['css/k4-atlas.css', 'js/games/klasse4/atlas.js', 'js/games/klasse4/atlas-tasks.js', 'js/games/klasse4/atlas-daten.js', 'js/world3d/islands/sach4.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/^.*BAD_TRANSLIT = .*$/gm, '');
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(code) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = code.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Gruesse|Fuenf|fuenf|Maedchen|Schueler|Kueche|Baeckerei|Buecherei|waehrend|Strasse|Spass|Muenchen|Nuernberg|Wuerzburg|Fuerth|Oesterreich|Daenemark|Luebeck|Wuerttemberg|Saarbruecken|Bruessel|Duesseldorf|Thueringen|Rhoen)\b/);
      if (m && !/atlas-daten|sach4/.test(f)) bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(code.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal');
      if (/\.at\(|replaceAll\(|structuredClone|\?\?=|\|\|=/.test(code)) bad.push(f + ' neue Sprachmittel (.at, replaceAll, structuredClone, ??=): ältere Safari-Versionen');
    }
    const css = read('css/k4-atlas.css');
    if (/touch-action\s*:\s*(none|pinch-zoom)/.test(css)) bad.push('css: touch-action none/pinch-zoom (Scrollen und Zoom der Seite dürfen nicht blockiert werden)');
    if (!/\.at-svg\s*\{[^}]*touch-action:\s*pan-y/.test(css)) bad.push('css: .at-svg ohne touch-action: pan-y');
    const idx = read('index.html');
    const pos = (p) => idx.indexOf(p);
    const order = ['js/games/klasse4/_k4.js', 'js/games/klasse4/atlas-daten.js', 'js/games/klasse4/atlas-tasks.js', 'js/games/klasse4/atlas.js'].map(pos);
    if (!order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))) bad.push('index.html: Reihenfolge _k4 → Daten → Aufgaben → Oberfläche');
    for (const f of ['atlas-daten', 'atlas-tasks', 'atlas']) if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<link rel="stylesheet" href="css\/k4-atlas\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    if (/atlas|k4-atlas/.test(sw)) bad.push('sw.js: Dateiliste von Hand (sie kommt aus index.html)');
    const dat = read('js/games/klasse4/atlas-daten.js');
    for (const need of ['dl-de/by-2-0', 'Natural Earth', 'Wikidata']) if (dat.indexOf(need) < 0) bad.push('atlas-daten.js: Quellenhinweis „' + need + '“ fehlt');
    if (!/Natural Earth/.test(read('js/games/klasse4/atlas.js')) || !/BKG/.test(read('js/games/klasse4/atlas.js'))) bad.push('atlas.js: Quellenhinweis im Spiel fehlt');
    // Vermerk nach dl-de/by-2-0: Quelle (GeoBasis-DE / BKG), Jahr, Lizenzkennung, Änderungshinweis und Lizenztext-Adresse
    const VERMERK = '© GeoBasis-DE / BKG (2026) dl-de/by-2-0 (Daten verändert)';
    if (read('js/games/klasse4/atlas.js').split(VERMERK).length < 3) bad.push('atlas.js: Vermerk „' + VERMERK + '“ fehlt (Karte Bayern und Deutschland)');
    if (!/govdata\.de\/dl-de\/by-2-0/.test(read('js/games/klasse4/atlas.js'))) bad.push('atlas.js: Adresse des Lizenztextes fehlt');
    if (dat.indexOf('GeoBasis-DE / BKG (2026) dl-de/by-2-0 (Daten verändert') < 0) bad.push('atlas-daten.js: Vermerk GeoBasis-DE fehlt');
    if (read('README.md').indexOf('© GeoBasis-DE / BKG (2026)') < 0 || !/Daten verändert/.test(read('README.md'))) bad.push('README: Vermerk GeoBasis-DE / Daten verändert fehlt');
    if (!/Kartenmeister/.test(read('README.md')) || !/dl-de\/by-2-0/.test(read('README.md'))) bad.push('README: Abschnitt Kartenmeister mit Lizenzen fehlt');
    add('Quelltext: kein :hover, keine endlose Animation, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt, kein pinch-zoom-Sperre (touch-action pan-y), in index.html eingebunden (Reihenfolge, charset, Stylesheet), sw.js baut die Dateiliste aus index.html, Quellen und Lizenzen in Daten, Spiel und README',
      bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate((game) => {
      const g = LT.games[game], K = LT.k4, T = K.at, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, title: g.title, icon: g.icon,
        parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((l) => l.length > 40)] } : null;
      o.shown4 = LT.gameShown(game); o.shown1 = LT.gameShown(game, 'klasse1');
      o.area = LT.shownGamesOfArea('sach4').map((x) => x.id);
      o.info = T.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = T.SKILLS.map((s) => [s.id, (K.lint && K.lint.skill ? K.lint.skill(s).filter((x) => x !== 'gen/solve') : []).join()]).filter((x) => x[1]);
      const others = [];
      Object.keys(K).forEach((m) => { if (m !== 'at' && K[m] && Array.isArray(K[m].ids)) others.push([m, K[m].ids]); });
      o.clash = T.ids.filter((id) => others.some(([, ids]) => ids.includes(id)));
      o.metaGames = T.ids.map((id) => K.skillMeta[id] && K.skillMeta[id].game);
      o.metaClash = Object.keys(K.skillMeta).filter((id) => K.skillMeta[id].game !== game && T.ids.includes(id));
      o.dojoClash = (K.dojo && K.dojo.ids ? K.dojo.ids : []).filter((id) => T.ids.includes(id));
      const S = LT.k4s;
      o.badge = !!(S && S.badges && S.badges.list.some((b) => (b.id || b[0]) === 'atlas'));
      o.levels = T.SKILLS.map((s) => (s.levels || []).length);
      o.titles = T.SKILLS.map((s) => s.title);
      o.levelTexts = T.SKILLS.every((s) => s.levels.every((x) => x.length >= 8) && s.goal.length > 60);
      /* Missionen: „Stärken“ kennt die neuen Fertigkeiten (Name und Symbol), „Lernrunde starten“ nimmt das Spiel, wenn dort Wiederholungen fällig sind */
      const sk = LT.progress.profile.k4.skills;
      sk.atland = { lv: 1, n: 5, ok: 2, streak: 0, t: 1 };
      o.weakest = S.missions.weakest();
      o.stark = S.missions.describe({ t: 'skill', k: 'atland', n: 6 }).title + '|' + S.missions.describe({ t: 'skill', k: 'atland', n: 6 }).desc;
      delete sk.atland;
      sk.atbayern = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: 'cityRbz', p: { s: 5, lv: 3 } }], mx: 3 };
      o.learnGame = LT.k4s.ui ? LT.k4s.ui.learnGame() : null;
      delete sk.atbayern;
      return o;
    }, GAME);
    const d = R.def || {};
    add('Anmeldung: Forscher-Labor (sach4), Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, fünf Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'sach4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true && d.title === 'Kartenmeister' && d.icon === '🗺️'
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && R.area.includes('atlas') && R.area.includes('forscher4'),
      JSON.stringify(R).slice(0, 500));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis und in der Lernrunden-Auswahl; Schlüssel kollidieren mit keinem anderen Lernspiel, dem Dojo oder dem Verzeichnis (K.lint.skill ohne Befund); Abzeichen „Kartenmeister“; 8 Stufentexte je Fertigkeit',
      R.info.every((x) => x[1] && x[2]) && IDS.every((k) => R.learn.includes(k)) && R.learn.includes('mal') && R.lintSkill.length === 0 && R.clash.length === 0 && R.metaClash.length === 0 && R.dojoClash.length === 0
        && R.metaGames.every((x) => x === GAME) && R.badge && R.levels.every((n) => n === 8) && R.titles.join() === TITLES.join() && R.levelTexts,
      JSON.stringify([R.metaGames.join(), IDS.every((k) => R.learn.includes(k)), R.learn.includes('mal'), R.badge, R.levelTexts, R.lintSkill, R.clash, R.metaClash, R.dojoClash]));
    add('Missionen und „Lernrunde starten“ kennen das Spiel: „Stärken“ nennt die schwächste Fertigkeit mit Namen („Deutschland“), „Lernrunde starten“ wählt den Kartenmeister, wenn dort eine Wiederholung fällig ist',
      R.weakest === 'atland' && /Deutschland/.test(R.stark) && R.learnGame === GAME, JSON.stringify([R.weakest, R.stark, R.learnGame]));

    // Aufgaben im Browser erzeugen und unabhängig prüfen (Prüfer läuft im Browser, ohne Aufgaben-Erzeuger zu benutzen)
    const P = await page.evaluate(`(${props})(135)`);
    const tot = Object.values(P.total);
    add(`Eigenschaftstests: je Fertigkeit ${tot[0]} Aufgaben (${JSON.stringify(P.total)}), ${P.stats.checked} Aufgaben vom UNABHÄNGIGEN Prüfer (eigene Faktentabellen, eigene Geometrie der Karten, eigene Winkelrechnung) neu gelöst: genau eine richtige Antwort je Aufgabe, dieselbe wie beim Erzeuger; Wiederaufbau aus Art + Bauplan, richtige Antwort angenommen, jede andere abgelehnt, Ersatzaufgabe (Auswahl) ebenso, Lint, Tipps verraten die Antwort nicht; Kartenfakten (Orte im Gebiet, Nachbarschaft über gemeinsame Eckpunkte, Flussnähe, Koordinaten, Tabellenvergleich): ${P.mapChecks} Fehler`,
      P.bad.filter((b) => !/Schwierigkeit|verschiedene/.test(b)).length === 0 && tot.every((n) => n >= 1000) && P.stats.checked >= 5000, P.bad.slice(0, 4).join(' | '));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 3);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 3): ' + P.mono.map((m) => `${m.id} ${m.rho}/${m.span}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt: je Stufe mindestens 15 verschiedene Aufgaben; jede Art der Stufentabelle wird gezogen und geprüft', !P.bad.some((b) => /verschiedene|nie gezogen/.test(b)), P.bad.filter((b) => /verschiedene|nie gezogen/.test(b)).slice(0, 3).join(' | '));

    // Gegenprobe: der Prüfer findet eingebaute Fehler in den Tabellen
    const probes = await page.evaluate((src) => {
      const A = LT.k4.at, f = eval('(' + src + ')'), res = {};
      const MUT = {
        'Ort im falschen Bezirk': () => { A.ORTE.find((o) => o[0] === 'P_wuerzburg')[1] = 'R_OF'; },
        'Nachbarland zu viel': () => { A.LAENDER.find((l) => l.id === 'L_HH').nb.push('L_BB'); },
        'Nachbarstaat zu viel': () => { A.EU_NB.C_PL.push('C_AT'); },
        'falscher Regierungssitz': () => { A.RBZ.find((r) => r.id === 'R_MF').sitz = 'P_nuernberg'; },
        'Nachbarbezirk zu viel': () => { A.RBZ.find((r) => r.id === 'R_UF').nb.push('R_OB'); },
        'Stadt am falschen Fluss': () => { A.FLUESSE.find((x) => x.id === 'F_MA').orte.push('P_muenchen'); },
        'falsche Mündung': () => { A.MUENDUNG.F_IN = 'den Rhein'; },
        'falsche Hauptstadt': () => { A.LAENDER.find((l) => l.id === 'L_NI').cap = 'P_bremen'; },
        'falsche Zugspitze': () => { A.ZUGSPITZE.m = 2692; },
        'falsche Hauptstadt Europas': () => { A.EUROPA.find((c) => c.id === 'C_AT').cap = 'P_bern'; },
      };
      Object.keys(MUT).forEach((name) => {
        const snap = JSON.stringify([A.ORTE, A.LAENDER, A.EU_NB, A.RBZ, A.FLUESSE, A.MUENDUNG, A.ZUGSPITZE, A.EUROPA]);
        const keep = [A.ORTE, A.LAENDER, A.EU_NB, A.RBZ, A.FLUESSE, A.MUENDUNG, A.ZUGSPITZE, A.EUROPA];
        MUT[name]();
        let r; try { r = f(60); } catch (e) { r = { bad: ['Ausnahme ' + e.message] }; }
        res[name] = r.bad.length;
        // zurück: jeder Eintrag aus dem Schnappschuss
        const back = JSON.parse(snap);
        A.ORTE.splice(0, A.ORTE.length, ...back[0]); A.LAENDER.splice(0, A.LAENDER.length, ...back[1]); Object.keys(A.EU_NB).forEach((k) => { A.EU_NB[k] = back[2][k]; });
        A.RBZ.splice(0, A.RBZ.length, ...back[3]); A.FLUESSE.splice(0, A.FLUESSE.length, ...back[4]); Object.keys(A.MUENDUNG).forEach((k) => { A.MUENDUNG[k] = back[5][k]; });
        A.ZUGSPITZE.m = back[6].m; A.EUROPA.splice(0, A.EUROPA.length, ...back[7]);
        void keep;
      });
      res.__after = f(30).bad.length;
      return res;
    }, props.toString());
    const miss = Object.keys(probes).filter((k) => k !== '__after' && probes[k] === 0);
    add(`Der unabhängige Prüfer hat Zähne: ${Object.keys(probes).length - 1} eingebaute Tabellenfehler (${Object.keys(probes).filter((k) => k !== '__after').join(', ')}) werden alle gefunden; nach dem Zurücksetzen ist wieder alles in Ordnung`, miss.length === 0 && probes.__after === 0, JSON.stringify(probes));
    // Rechenzeit
    const T = await page.evaluate(() => { const A = LT.k4.at; let max = 0; for (let i = 0; i < 400; i++) { const id = A.ids[i % 5], lv = 1 + (i % 8), t0 = performance.now(); A.gen(id, lv); max = Math.max(max, performance.now() - t0); } return Math.round(max); });
    add('Rechenzeit: eine neue Aufgabe braucht nie über 1 s (400 Aufgaben, längste ' + T + ' ms)', T < 1000, String(T));
    // Treffer-Logik gegen Karten
    const H = await page.evaluate(() => {
      const A = LT.k4.at, o = { bad: [], n: 0 };
      ['bayern', 'deutschland', 'europa', 'welt'].forEach((m) => {
        const ids = A.maps[m].reg.filter((r) => !r.sea && !r.ctx).map((r) => r.id);
        ids.forEach((id) => { const r = A.maps[m].reg.find((q) => q.id === id); o.n++; const h = A.hit(m, ids, r.c[0], r.c[1], 0.34); if (!h || h.id !== id) o.bad.push(m + ' ' + id + ' → ' + (h && h.id)); });
      });
      // Zwergstaaten: nur mit Umgebung / Halo antippbar, sonst Ersatz
      const small = A.tapSafe({ ui: 'tap', fig: { t: 'map', map: 'deutschland' }, cands: ['L_HH', 'L_HB', 'L_NI', 'L_SH', 'L_MV'], a: 'L_HH' }, 0.3);
      return { bad: o.bad, n: o.n, small };
    });
    add('Treffer-Logik: Tippen auf die Mitte jedes Gebietes (' + H.n + ' Gebiete auf vier Karten) trifft genau dieses Gebiet; ein zu kleines Ziel (Hamburg auf der Deutschlandkarte) gilt als nicht sicher antippbar und wird als Auswahl gefragt', H.bad.length === 0 && H.small === false, JSON.stringify(H).slice(0, 300));
    await page.context().close();
  });


  /* ======================= Korrekturen nach dem Prüfbericht ======================= */
  if (only('logik')) await guard('Korrekturen', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const C = await page.evaluate(() => {
      const A = LT.k4.at, o = { bad: [] };
      const nm = (id) => A.nameOf('europa', id);
      // H1: kein Staat mit nur schmalem Meeresarm (Öresund …) in Nachbarschaftsfragen, auch nicht als falsche Antwort
      const sea = A.EU_SEA.map((p) => p.map(nm));
      const near = (a, b) => sea.some((p) => p.includes(a) && p.includes(b));
      let n = 0;
      for (let i = 0; i < 900; i++) {
        const t = A.gen('ateuropa', 1 + (i % 8));
        if (t.k !== 'nbEu' && t.k !== 'nbEuNicht') continue;
        n++;
        const c = A.EUROPA.map((x) => x.n).find((x) => new RegExp('(an|an die|an den|an das) ' + x + '\\?$').test(t.q) || t.q.replace('die ', '').endsWith('an ' + x + '?') || t.q.endsWith(' ' + x + '?'));
        if (c && t.opts.some((x) => near(c, x))) o.bad.push('H1 ' + t.q + ' ' + t.opts.join('/'));
      }
      o.nb = n;
      // DK und SE kommen nie zusammen vor (der gemeldete Fall)
      for (let i = 0; i < 400; i++) { const t = A.gen('ateuropa', 3 + (i % 6)); if ((t.k === 'nbEu' || t.k === 'nbEuNicht') && /Dänemark\?$/.test(t.q) && t.opts.includes('Schweden')) o.bad.push('H1 DK/SE ' + t.q); if ((t.k === 'nbEu' || t.k === 'nbEuNicht') && /Schweden\?$/.test(t.q) && t.opts.includes('Dänemark')) o.bad.push('H1 SE/DK ' + t.q); }
      // H2: der Ortsname verrät den Regierungsbezirk nicht
      const weiden = A.maps.bayern.pts.find((p) => p.id === 'P_weiden');
      if (!weiden || weiden.n !== 'Weiden') o.bad.push('H2 Weiden heißt ' + (weiden && weiden.n));
      A.ORTE.forEach(([c, rb]) => { const r = A.RBZ.find((x) => x.id === rb).n, name = A.nameOf('bayern', c); if (name.toLowerCase().indexOf(r.toLowerCase()) >= 0) o.bad.push('H2 ' + name + ' enthält ' + r); });
      // M1: Beugung und Begründung der Ersatzaufgaben von Ozean und Meer
      let alts = 0;
      for (let i = 0; i < 600; i++) {
        const t = A.gen('ateuropa', 1 + (i % 4));
        if (t.k !== 'tapOzean' && t.k !== 'tapMeer') continue;
        alts++;
        const all = [t.q, t.why, t.tip, t.alt.q, t.alt.why, t.alt.tip].join(' | ');
        if (/\b(der|den|dem|im|zum) (Atlantischer|Pazifischer|Indischer)\b/.test(all) || /^(Atlantischer|Pazifischer|Indischer) Ozean liegt/.test(t.why)) o.bad.push('M1 Beugung: ' + all.slice(0, 160));
        if (!/^Der Ring liegt (im|in der) /.test(t.alt.why)) o.bad.push('M1 alt.why: ' + t.alt.why);
        if (t.k === 'tapOzean' && !/^Tippe auf den (Atlantischen|Pazifischen|Indischen) Ozean\./.test(t.q)) o.bad.push('M1 Frage: ' + t.q);
      }
      o.alts = alts;
      // M2: „sicher“ heißt mindestens 11 Bildschirmpunkte Halbmesser: Saarland und die Stadtstaaten gelten bei 0,25 als nicht sicher
      const sa = { ui: 'tap', fig: { t: 'map', map: 'deutschland' }, cands: ['L_SL', 'L_RP', 'L_BW', 'L_HE', 'L_NW'], a: 'L_SL' };
      o.saarland = A.tapSafe(sa, 0.25);
      // N1: Hinweise zu Orten
      o.kelheim = A.ORTCLUE.P_kelheim, o.sitz = null;
      for (let i = 0; i < 300 && !o.sitz; i++) { const t = A.gen('atbayern', 2 + (i % 5)); if (/Sitz der Regierung/.test(t.q) && /größeren Stadt/.test(t.tip || '')) o.bad.push('N2 Tipp „größeren Stadt“'); }
      o.noOrte = ['P_kelheim', 'P_erlangen'].filter((id) => A.ORTE.some((x) => x[0] === id));
      return o;
    });
    add(`Korrekturen: Nachbarschaftsfragen ohne Staaten mit schmalem Meeresarm (${C.nb} Fragen, Dänemark/Schweden nie zusammen), „Weiden“ ohne Bezirksnamen, Ozean/Meer richtig gebeugt, Ersatzaufgabe mit eigener Begründung (${C.alts} Tippaufgaben), Saarland bei Maßstab 0,25 nicht „sicher“, Kelheim/Erlangen nicht in den Ortsfragen`,
      C.bad.length === 0 && C.nb > 40 && C.alts > 20 && C.saarland === false && C.noOrte.length === 0 && !/Südosten/.test(C.kelheim || ''), JSON.stringify(C.bad.slice(0, 3)) + JSON.stringify([C.nb, C.alts, C.saarland, C.noOrte, C.kelheim]));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'atland');
    await page.waitForSelector('.at-q');
    await page.waitForTimeout(250);
  };
  const ANS = (page, right) => page.evaluate(`(${ANSWER})(${right})`);

  if (only('spielen')) await guard('Spielen', async () => {
    const p0 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await loadKinds(p0); await p0.context().close();
    const bad = [], fell = [];
    for (const [skill, kind, lv] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      const nm = `${skill}/${kind}${lv}`;
      try {
        await START(page, { skill, kind, lv, pool: 60 });
        const t1 = await page.evaluate(() => ({ ui: window.__ft.ui, k: window.__ft.k, fb: document.querySelector('.at-wrap').className }));
        if (t1.k !== kind) bad.push(nm + ' erzwungene Art ' + JSON.stringify(t1));
        if (/is-fallback/.test(t1.fb)) fell.push(nm);
        const before = await page.evaluate(() => ({ ok: !!document.querySelector('.k4-fb.is-ok'), tip: !!document.querySelector('.k4-fb.is-tip'), q: document.querySelector('.at-q').textContent.length }));
        if (before.ok || before.tip || before.q < 8) bad.push(nm + ' Anfang ' + JSON.stringify(before));
        // Fall 1: gleich richtig
        await ANS(page, true);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 15000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(nm + ' richtig: ' + JSON.stringify(r1));
        // Fall 2: falsch → Tipp (ohne „Weiter“), nochmal falsch → Lösung + „Weiter“, Fehler gemerkt
        await page.waitForFunction(() => window.__gens >= 2 && document.querySelector('.at-q') && !document.querySelector('.k4-fb.is-ok') && !document.querySelector('.k4-next'), null, { timeout: 8000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__ft.tip, alt: window.__ft.alt && window.__ft.alt.tip, why: window.__ft.why, an: window.__ft.an, ui: window.__ft.ui }));
        const w1 = await ANS(page, false);
        if (w1 === 'keine falsche Antwort mehr') { bad.push(nm + ' keine falsche Antwort wählbar'); await page.context().close(); continue; }
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht’s/.test(tip) || !(tip.includes(t2.tip.slice(0, 20)) || (t2.alt && tip.includes(t2.alt.slice(0, 20))))) bad.push(nm + ' Tipp fehlt/abweichend: ' + tip.slice(0, 70));
        if (await page.$('.k4-next')) bad.push(nm + ' „Weiter“ schon nach dem ersten Fehler');
        if (tip.includes(t2.an) && t2.an.length >= 5 && !/Das ist/.test(tip)) bad.push(nm + ' Tipp enthält die Lösung „' + t2.an + '“');
        await page.waitForTimeout(700);
        const second = await ANS(page, false);
        if (second === 'keine falsche Antwort mehr') {
          // nur ein falsches Ziel (z. B. zwei Meere): richtig nach dem Tipp zählt trotzdem nicht als „auf Anhieb“
          await ANS(page, true);
        } else {
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), right: !!document.querySelector('.is-right') }));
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
    add(`Durchspielen je Art (${KINDS.length} Aufgabenarten aus der Stufentabelle, auf der höchsten Stufe der Art; ${fell.length} davon mit Ersatzaufgabe, weil das Ziel zu klein ist): richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“, der die Lösung nicht nennt; nochmal falsch → „Die Lösung“ mit Begründung + „Weiter“; Fehler für morgen gemerkt (rep, fällig, Serie −1)`,
      bad.length === 0 && KINDS.length >= 55, bad.slice(0, 4).join(' | ') + ' (Arten ' + KINDS.length + ')');
  });

  /* [echtes Antippen] mit der Maus auf Karte, Punkt, Plan und Feld (Treffer-Logik und Umrechnung der Bildschirmpunkte) */
  if (only('spielen')) await guard('Echtes Antippen', async () => {
    const bad = [];
    const CASES = [['atland', 'tapLand', 3], ['atland', 'tapCap', 5], ['atbayern', 'tapCity', 3], ['atbayern', 'tapRbz', 2], ['atrichtung', 'adj', 3], ['atkarte', 'raster', 3], ['ateuropa', 'tapMeer', 4], ['atkarte', 'legende', 2]];
    for (const [skill, kind, lv] of CASES) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      try {
        let tries = 0, ui = '';
        while (tries++ < 6) {
          await START(page, { skill, kind, lv, ui: 'tap', pool: 80 });
          ui = await page.evaluate(() => document.querySelector('.at-wrap').className);
          if (/is-tap/.test(ui)) break;
          await page.evaluate(() => LT.app.showHome && LT.app.showHome());
        }
        if (!/is-tap/.test(ui)) { bad.push(kind + ': keine Tippaufgabe ' + ui); await page.context().close(); continue; }
        await page.waitForTimeout(900); // Beruhigungszeit
        // Ziel in Bildschirmpunkten (Mitte), dann echter Mausklick
        const pos = (wrong) => page.evaluate((w) => {
          const t = window.__ft, A = LT.k4.at, fig = t.fig, svg = document.querySelector('.at-svg.is-tappable') || document.querySelector('.at-fig svg');
          const id = w ? t.cands.filter((c) => c !== t.a)[0] : t.a;
          let cx, cy;
          if (fig.t === 'map') { const r = A.maps[fig.map].reg.find((q) => q.id === id), p = r ? { x: r.c[0], y: r.c[1] } : A.point(fig.map, id); const pt = svg.createSVGPoint(); pt.x = p.x; pt.y = p.y; const q = pt.matrixTransform(svg.getScreenCTM()); cx = q.x; cy = q.y; }
          else if (fig.tapMode === 'cell') { const [x, y] = id.slice(1).split('_').map(Number), b = document.querySelectorAll('.at-cell')[y * fig.cols + x].getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; }
          else { const b = document.querySelector('.at-item[data-id="' + id + '"]').getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; }
          const el = document.elementFromPoint(cx, cy);
          return { cx, cy, over: el && (el.closest('svg') ? 'svg' : el.className) };
        }, wrong);
        const pw = await pos(true);
        if (pw.over !== 'svg') bad.push(kind + ': Ziel liegt nicht auf der Karte (' + pw.over + ')');
        // erst ein falscher Tipp (Hinweis), dann die Mitte des Ziels
        const wr = await pos(true);
        await page.mouse.click(wr.cx, wr.cy);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 });
        await page.waitForTimeout(600);
        const right = await pos(false);
        const sk = skill;
        await page.mouse.click(right.cx, right.cy);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, sk, { timeout: 10000 });
        const r = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, sk);
        // erst falsch, dann richtig: nicht „auf Anhieb“
        if (r.n !== 1 || r.ok !== 0) bad.push(kind + ': nach falsch + richtig zählt der Treffer ' + JSON.stringify(r));
      } catch (e) { bad.push(kind + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Echtes Antippen mit der Maus (Land, Hauptstadt, Stadt, Regierungsbezirk, Nachbarort, Planfeld, Meer, Legendenzeichen): das Ziel liegt auf der Karte, ein falscher Tipp gibt den Hinweis, danach zählt der richtige Tipp („nicht auf Anhieb“)', bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  /* [Ersatz] Ist ein Ziel zu klein, kommt dieselbe Frage als Auswahl */
  if (only('spielen')) await guard('Ersatz', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 667, height: 320 } });
    const bad = [];
    let fall = 0, tap = 0;
    for (let i = 0; i < 6; i++) {
      await START(page, { skill: 'atland', kind: 'tapLand', lv: 8, pool: 60 });
      const r = await page.evaluate(() => ({ cls: document.querySelector('.at-wrap').className, opts: document.querySelectorAll('.at-opt').length, safe: LT.k4.at.tapSafe(window.__ft, 0.2), a: window.__ft.a, an: window.__ft.an }));
      if (/is-fallback/.test(r.cls)) { fall++; if (r.opts !== 4) bad.push('Ersatz ohne vier Antworten'); } else tap++;
      if (/is-fallback/.test(r.cls) && /is-tap/.test(r.cls)) bad.push('Ersatz und Tippen zugleich');
    }
    if (fall + tap !== 6) bad.push('Zählung ' + fall + '/' + tap);
    add('Ersatzregel auf kleinem Bildschirm (667×320): Länder, die als Fläche zu klein zum Antippen sind, werden als Auswahlfrage gestellt (vier Antworten, kein Tippen); große Länder bleiben Tippaufgaben (' + fall + ' Ersatz, ' + tap + ' Tippen in 6 Aufgaben)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Beruhigungszeit] */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'atland', kind: 'capDE', lv: 1, pool: 30 });
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.at-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.at-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st1 || st1.cls || st1.pe === 'none') bad.push('Eingabebereich bleibt nach der Beruhigungszeit gesperrt: ' + JSON.stringify(st1));
    add('Beruhigungszeit: direkt nach dem Aufbau einer Aufgabe nimmt der Eingabebereich keine Berührung an (Doppeltippen), nach 0,7 s schon', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Anfang oben] */
  if (only('spielen')) await guard('Anfang oben', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 375, height: 667 } });
    await START(page, { skill: 'atkarte', kind: 'kombi', lv: 8, pool: 40 });
    const bad = [];
    await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; });
    const sc = await page.evaluate(() => document.querySelector('.stage').scrollTop);
    await ANS(page, true);
    await page.waitForFunction(() => window.__gens >= 2 && document.querySelector('.at-q') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: 15000 });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const st = document.querySelector('.stage'), q = document.querySelector('.at-q'); return { top: st.scrollTop, qTop: q.getBoundingClientRect().top, stTop: st.getBoundingClientRect().top }; });
    if (r.top !== 0) bad.push('Bühne nicht oben: ' + r.top + ' (vorher ' + sc + ')');
    if (r.qTop < r.stTop - 1) bad.push('Frage oben abgeschnitten: ' + JSON.stringify(r));
    add('Nach dem Aufgabenwechsel steht die Bühne ganz oben und die Frage ist sichtbar (375×667, vorher nach unten gescrollt)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const A = LT.k4.at;
      let t = A.gen('atbayern', 4), n = 0;
      while (t.k !== 'cityRbz' && n++ < 200) t = A.gen('atbayern', 4);
      LT.progress.profile.k4.skills.atbayern = { lv: 4, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 4 };
      window.__rt = t;
    });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="atbayern"]');
    await page.waitForSelector('.at-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.at-q').textContent, want: window.__rt.q, opts: [...document.querySelectorAll('.at-opt')].map((n) => n.textContent).join('|'), wantOpts: window.__rt.opts.join('|') }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“), mit derselben Frage und denselben Antworten (aus Art + Bauplan neu aufgebaut)', r.review && r.q === r.want && r.opts === r.wantOpts, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'),
      small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent), src: (document.querySelector('.at-source') || {}).textContent || '' }));
    add('Auswahl: fünf Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px, Quellenhinweis zu den Kartendaten (BKG, Natural Earth, Wikidata)', pick.skills === 5 && pick.mix && pick.small >= 44 && pick.names.join() === TITLES.join() && /GeoBasis-DE \/ BKG \(2026\) dl-de\/by-2-0 \(Daten verändert/.test(pick.src) && /BKG/.test(pick.src) && /Natural Earth/.test(pick.src) && /Wikidata/.test(pick.src), JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.at-q');
    const skills = new Set();
    for (let i = 0; i < 160; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), sk: ((document.querySelector('.k4-chip-name') || {}).textContent) || '' }));
      if (s.st.ended) break;
      if (s.sk) skills.add(s.sk);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('atlas'), items: Object.keys((LT.progress.profile.items || {}).atlas || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    const mine = ['atrichtung', 'atkarte', 'atbayern', 'atland', 'ateuropa'];
    add('Runde „Gemischt“ mit dem Test-Löser (lösen über die Oberfläche: Auswahl, Tippen auf Karte/Plan, Weiter): endet nach 8 Aufgaben, Fertigkeiten bekommen Stand, mehrere Fertigkeiten kommen vor',
      end.ended && end.rec.rounds === 1 && skills.size >= 3 && end.items.length >= 1 && end.items.every((k) => mine.includes(k)) && end.skills.filter((k) => mine.includes(k)).length >= 3, JSON.stringify([[...skills], end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate((g) => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.at-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.at-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await page.waitForSelector('.k4-mix');
    for (let i = 0; i < 160; i++) {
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
    add('2D-Insel „Forscher-Labor“: zeigt den Kartenmeister neben den anderen Spielen (Lernstufe Klasse 4), Tippfläche ≥ 44 px, kein seitliches Scrollen', R.cards.includes('Kartenmeister') && R.small >= 44 && R.sw, JSON.stringify(R));
    await page.evaluate(() => { [...document.querySelectorAll('.game-card')].find((n) => n.getAttribute('aria-label') === 'Kartenmeister').click(); });
    await page.waitForSelector('.k4-skill, .k4-mix, .intro, .preview', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(400);
    const g = await page.evaluate(() => ({ game: LT.engine.current && LT.engine.current.id, pick: !!document.querySelector('.k4-mix') }));
    add('Die Spielkarte startet den Kartenmeister (Auswahl der Fertigkeit erscheint)', g.game === 'atlas' && g.pick, JSON.stringify(g));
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
      return { has: !!isl, sign: names.filter((n) => n === 'wegweiser').length, frames: LT.w3d.stats.frames };
    });
    /* [Wegweiser frei] Kein anderes Wahrzeichen (Magnet, Batterie, Wetterstation, Globus, Häuschen, Bäume …) wird vom Wegweiser überdeckt */
    const O = await page.evaluate(() => {
      const isl = LT.w3d.islands.sach4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE, rows = [];
      if (!root || !root.children || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      root.children.forEach((c, i) => { const b = new THREE.Box3().setFromObject(c); if (b.isEmpty()) return; const sz = b.getSize(new THREE.Vector3()); rows.push({ n: c.name || ('#' + i), x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: b.min.y, y1: b.max.y, w: sz.x, d: sz.z }); });
      return { rows };
    });
    const me = O.rows && O.rows.find((r) => r.n === 'wegweiser');
    const BIG = ['wiese', 'beschriftung', 'merged', 'beweglich', 'boden', 'insel', 'gras'];
    const hits = me ? O.rows.filter((r) => r !== me && !BIG.includes(r.n) && r.w < 8 && r.d < 8 && r.x0 < me.x1 - 0.05 && r.x1 > me.x0 + 0.05 && r.z0 < me.z1 - 0.05 && r.z1 > me.z0 + 0.05 && r.y0 < me.y1 && r.y1 > me.y0).map((r) => r.n) : ['kein Wegweiser'];
    const V = await page.evaluate(() => {
      const isl = LT.w3d.islands.sach4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE;
      if (!root || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      const me = root.children.find((c) => c.name === 'wegweiser');
      if (!me) return { err: 'kein Wegweiser' };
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
    add('3D-Insel „Forscher-Labor“: über der Standfläche des Wegweisers liegt kein Eckpunkt eines anderen Wahrzeichens (auch nicht im zusammengefassten Gitter)', !V.err && vhits.length === 0 && (V.out || []).some((r) => r[2] > 500), JSON.stringify(V).slice(0, 300) + vhits.join('; '));
    add('3D-Insel „Forscher-Labor“: der Wegweiser überdeckt kein anderes Wahrzeichen (Grundflächen frei)', hits.length === 0, hits.join('; ') + ' || ' + (me ? [me.x0, me.x1, me.z0, me.z1].map((v) => v.toFixed(1)).join('/') : '?') + ' alle: ' + (O.rows || []).map((r) => r.n + ':' + [r.x0, r.x1, r.z0, r.z1].map((v) => Math.round(v * 10) / 10).join('/')).join(' '));
    const size = me ? Math.max(me.w, me.d) : 99;
    add('3D-Insel „Forscher-Labor“: ein einziger kleiner Wegweiser (Grundfläche unter 2,2), die Insel bleibt vollständig (zusammengefasstes Gitter), Bilder laufen, keine Fehler', started === true && R.has && R.sign === 1 && size < 2.2 && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0, size]) + errs.join(' | '));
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
    /* Ein Punkt der Karte (Bildschirmkoordinaten) muss sich in irgendeiner Bühnenlage antippen lassen: im Bild, in der Bühne, nicht unter Flo */
    const pointReachable = (cx, cy, label) => {
      const st = stage(), sb = R(st), fr = floRect(); let ok = false;
      const base = st.scrollTop;
      for (const y of [0, st.scrollHeight, -1]) {
        st.scrollTop = y < 0 ? 0 : y; const dy = base - st.scrollTop; void dy;
        // Punkt relativ zur Bühne bei scrollTop 0 messen: Verschiebung = scrollTop
        const py = cy - st.scrollTop;
        if (y < 0) { st.scrollTop = 0; }
        const yy = cy - (y < 0 ? 0 : st.scrollTop) - 0; void yy;
        if (cx >= -1 && cx <= W + 1 && py >= sb.top - 1 && py <= sb.bottom + 1 && py <= H + 1 && !(fr && cx > fr.left - 6 && cx < fr.right + 6 && py > fr.top - 6 && py < fr.bottom + 6)) { ok = true; break; }
      }
      st.scrollTop = 0;
      chk(ok, label + ' Ziel nicht erreichbar (' + Math.round(cx) + ',' + Math.round(cy) + ')');
    };
    const inBox = (sel, label) => $$(sel).forEach((n, i) => chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + i + ' Text ragt heraus ' + n.scrollWidth + '>' + n.clientWidth));
    const check = async (label) => {
      stage().scrollTop = 0; await wait(80);
      const q = $('.at-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      $$('.at-opt, .k4-next').forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' ' + n.className + ' ' + i); });
      inBox('.at-opt, .at-q', label);
      $$('.at-fig, .at-svg, .at-opts, .at-legend, .k4-chip, .k4-fb, .at-q').forEach((n, i) => { if (n.offsetWidth > 0) { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': ' + (n.getAttribute('class') || n.tagName) + ' ' + i + ' seitlich ' + box(n)); } });
      const svg = $('.at-fig svg');
      if (svg) {
        const r = R(svg);
        chk(r.width >= 120 && r.height >= 90, label + ': Karte zu klein ' + Math.round(r.width) + 'x' + Math.round(r.height));
        const ta = getComputedStyle(svg).touchAction;
        chk(/pan-y/.test(ta) && !/pinch/.test(ta), label + ': touch-action ' + ta);
      }
      const w = $('.at-wrap');
      if (w && w.classList.contains('is-tap')) {
        const t = window.__ft, A = LT.k4.at;
        if (t.fig.t === 'mini' && t.fig.tapMode !== 'cell') $$('.at-item').forEach((n) => { const r = R(n.querySelector('rect.at-hit') || n); void r; });
        if (t.fig.t === 'mini') { const cell = $$('.at-cell')[0]; if (cell) chk(R(cell).width >= 43.5 && R(cell).height >= 43.5, label + ': Planfeld zu klein ' + Math.round(R(cell).width) + 'x' + Math.round(R(cell).height)); }
        if (t.fig.t === 'map') {
          const sv = $('.at-svg.is-tappable') || svg, m = sv.getScreenCTM(); const id = t.a;
          const rg = A.maps[t.fig.map].reg.find((q) => q.id === id), p = rg ? { x: rg.c[0], y: rg.c[1] } : A.point(t.fig.map, id);
          const pt = sv.createSVGPoint(); pt.x = p.x; pt.y = p.y; const q = pt.matrixTransform(m);
          const base = R(stage()), sc0 = stage().scrollTop; void base; void sc0;
          pointReachable(q.x, q.y + stage().scrollTop, label + ' Tippziel');
          chk(A.tapSafe(t, m.a), label + ': Tippziel nicht sicher antippbar, aber als Tippaufgabe gezeigt');
        }
      }
      noHScroll(label); infinite($('.at-wrap'), label);
      stage().scrollTop = 0;
    };
  `;
  const SHOTS = process.env.ATLAS_SHOTS || '';
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      await loadKinds(page);
      // je Aufbau (Ui, Bildart, Legende, Maßstabsleiste, Raster) eine Art; Tippaufgaben immer alle
      const sig = await page.evaluate((kinds) => {
        const A = LT.k4.at, seen = {}, keep = [];
        kinds.forEach(([sk, k, lv]) => {
          const s = new Set();
          for (let i = 0; i < 6; i++) { const t = A.gen(sk, lv); if (t.k !== k) { const t2 = A.build(sk, k, { s: 100 + i, lv }); s.add([t2.ui, t2.fig && t2.fig.t, t2.fig && t2.fig.legend ? 'L' : '', t2.fig && t2.fig.bar ? 'B' : '', t2.fig && t2.fig.grid, t2.fig && t2.fig.arrow ? 'A' : '', t2.fig && t2.fig.tapMode].join()); } else s.add([t.ui, t.fig && t.fig.t, t.fig && t.fig.legend ? 'L' : '', t.fig && t.fig.bar ? 'B' : '', t.fig && t.fig.grid, t.fig && t.fig.arrow ? 'A' : '', t.fig && t.fig.tapMode].join()); }
          const key = [...s].sort().join('|') + '#' + sk;
          const t3 = A.build(sk, k, { s: 7, lv });
          if (t3.ui === 'tap' || !seen[key]) { seen[key] = 1; keep.push([sk, k, lv]); }
        });
        return keep;
      }, KINDS);
      const bad = [];
      let fallbacks = 0;
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vname.replace('×', 'x')}-${n}.png`) }).catch(() => {}); };
      // Auswahl
      await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(500); $$('.k4-skill, .k4-mix').forEach((n, i) => reachable(n, 'Auswahl ' + i)); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten'); const sr = $('.at-source'); chk(sr && R(sr).right <= W + 1 && R(sr).left >= -1, 'Quellenhinweis seitlich');`);
      await shot('auswahl');
      for (const [skill, kind, lv] of sig) {
        const label = `${skill}/${kind}${lv}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, pool: 40 })})`);
          await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.at-q');
          await page.waitForTimeout(300);
          const fb0 = await page.evaluate(() => /is-fallback/.test(document.querySelector('.at-wrap').className));
          if (fb0) fallbacks++;
          await run(label, `await check('${label}');`);
          await shot(label.replace(/\//g, '-') + '-1');
          // falsch → Tipp → Lösung
          const w1 = await ANS(page, false);
          if (w1 === 'keine falsche Antwort mehr') { bad.push(label + ' keine falsche Antwort'); continue; }
          await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
          await run(label + ' nach Tipp', `await wait(600); await check('${label} Tipp'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb));`);
          await shot(label.replace(/\//g, '-') + '-2tip');
          await page.waitForTimeout(700);
          const second = await ANS(page, false);
          if (second === 'keine falsche Antwort mehr') { continue; }
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          await run(label + ' nach Lösung', `await wait(700); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          await shot(label.replace(/\//g, '-') + '-3lsg');
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Kartenmeister (Auswahl; ${sig.length} Aufgabenarten mit unterschiedlichem Aufbau – Karte, Plan, Rose, Legende, Maßstab, nur Text – je am Anfang, nach dem Tipp und nach der Lösung; ${fallbacks} davon als Ersatz-Auswahl, weil das Tippziel zu klein ist): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Knöpfe ≥ 44 px, Planfelder ≥ 44 px, Tippziele erreichbar und sicher antippbar, nichts unter Flo, kein seitliches Scrollen, kein Zoom-Sperrfehler (touch-action), keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
