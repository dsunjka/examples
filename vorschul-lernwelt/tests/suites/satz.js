/* ==========================================================================
   Klasse 4 – Satz-Werkstatt (js/games/klasse4/satz-daten.js, satz-tasks.js, satzglieder.js, css/k4-satz.css, js/world3d/islands/satzwerkstatt.js).
   Teil der Suite „klasse4“ (Jobs „satz-…“): node tests/smoke.js --suite=klasse4 --job=satz-logik

   - logik:   Quelltext (kein Hover, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen, index.html, Dienstarbeiter), Anmeldung
              (Bereich, Stufe, Fertigkeiten, keine Schlüssel doppelt, Abzeichen, Elterntext), Daten (tests/lib/satz-regeln.js checkData), Eigenschaftstests:
              die Aufgaben werden im Browser erzeugt, der UNABHÄNGIGE Prüfer in Node (tests/lib/satz-regeln.js: eigene Wortliste, eigene Beugung, eigene
              Satzanalyse) bestimmt jede Antwort neu; Gegenproben (der Prüfer findet eingebaute Fehler), Tipps verraten die Lösung nicht
   - spielen: Auswahl, alle Aufgabenarten durch Antippen (richtig, falsch mit Tipp, Lösung + „Weiter“), Beruhigungszeit gegen Doppeltippen,
              Auswahl oben nach dem Aufgabenwechsel, Wiederholung von gestern, Runde „Gemischt“, Zeitlimit
   - welt:    2D-Insel und 3D-Werkbank (Grundflächen frei, wie bei den anderen Wahrzeichen)
   - layout0 … layout6: sieben Bildschirmgrößen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   Bilder zum Ansehen: Umgebungsvariable SATZ_SHOTS=<Ordner> (nur in den Layout-Teilen, sonst wird nichts geschrieben).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const { belegt } = require('../lib/k4-station');
const props = require('../lib/satz-props');
const altstaende = require('../lib/deutsch4-altstaende');
const checker = require('../lib/satz-regeln');
const lintSatz = require('../lint-satz');

const ROOT = path.resolve(__dirname, '..', '..');
/** „Weiter“ antippen. Im Testlauf (Zeitraffer, Last) kann die Aufgabe schon von selbst weitergegangen sein; dann ist nichts mehr zu tippen. */
const tapNext = (page) => page.evaluate(() => { const b = document.querySelector('.k4-next'); if (b) b.click(); });
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['sgart', 'sgumstell', 'sgsubj', 'sgprae', 'sgobj', 'sgadv', 'sgfrage'];
const TITLES = ['Satzarten', 'Umstellprobe', 'Subjekt', 'Prädikat', 'Objekte', 'Orts- und Zeitangaben', 'Satzglieder erfragen'];
const GAME = 'satzwerkstatt';

/** Läuft im Browser: erzwingt Aufgaben einer Fertigkeit, Art, Oberfläche (und Stufe); wählt unter mehreren die mit dem meisten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const G = LT.k4.satz, g = G.__gen || (G.__gen = G.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__ft = null;
  G.gen = (id, lv) => {
    if (!f) { const t = g(id, lv); window.__ft = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      if (f.ui && t.ui !== f.ui) continue;
      const sc = JSON.stringify([t.q, t.opts, t.sentence, t.full, t.src, t.tip, t.rule]).length + (t.tok ? t.tok.length * 3 : 0);
      if (sc > score) { best = t; score = sc; }
    }
    window.__ft = best || g(f.skill, f.lv);
    return window.__ft;
  };
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt', 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function satz(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Satz-Werkstatt: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-satz.css', 'js/games/klasse4/satzglieder.js', 'js/games/klasse4/satz-tasks.js', 'js/games/klasse4/satz-daten.js', 'js/world3d/islands/satzwerkstatt.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(code) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf|Maedchen|Schueler|Kueche|Baeckerei|Buecherei|Fruehstueck|Waehrend|waehrend|Strasse|Spass|Fussball|gross|Gross)\b/);
      if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(code.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal (ältere Safari-Versionen)');
      if (/\.at\(|replaceAll\(|structuredClone|\?\?=|\|\|=/.test(code)) bad.push(f + ' neue Sprachmittel (.at, replaceAll, structuredClone, ??=): ältere Safari-Versionen');
    }
    const idx = read('index.html');
    const pos = (p) => idx.indexOf(p);
    const order = ['js/games/klasse4/_k4.js', 'js/games/klasse4/verben-daten.js', 'js/games/klasse4/satz-daten.js', 'js/games/klasse4/satz-tasks.js', 'js/games/klasse4/satzglieder.js'].map(pos);
    if (!order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))) bad.push('index.html: Reihenfolge _k4 → Verbtabelle → Bausteine → Aufgaben → Oberfläche');
    for (const f of ['satz-daten', 'satz-tasks', 'satzglieder']) if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/satzwerkstatt\.js">/.test(idx) || pos('islands/satzwerkstatt.js') < pos('islands/zeitmaschine.js') || pos('islands/zeitmaschine.js') < 0) bad.push('index.html: 3D-Werkbank nach zeitmaschine.js');
    if (!/<link rel="stylesheet" href="css\/k4-satz\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    if (!/index\.html/.test(sw) || !/\bfetch\(new Request\('\.\/index\.html'/.test(sw)) bad.push('sw.js: liest index.html nicht (neue Dateien würden nicht gespeichert)');
    if (/satz-daten|satz-tasks|satzglieder|k4-satz/.test(sw)) bad.push('sw.js: Dateiliste von Hand (sie kommt aus index.html)');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt, in index.html eingebunden (Reihenfolge, charset, Stylesheet, 3D nach zeitmaschine.js); sw.js speichert alles, was index.html nennt',
      bad.length === 0, bad.join(' | '));
  });

  /* ======================= Daten ======================= */
  if (only('logik')) await guard('Daten', async () => {
    const { G, SD, VD } = lintSatz.loadAll();
    const bad = checker.checkData(SD, VD);
    add(`Bausteine (${SD.NOUNS.length} Nomen, ${SD.FRAMES.length} Satzrahmen, ${SD.ORT.length} Orts-, ${SD.ZEIT.length} Zeitangaben): Artikel, Mehrzahl und Fall gegen die eigene, getrennt getippte Wortliste des Prüfers; Satzrahmen gegen die eigene Valenztabelle; Verbformen gegen den Regelkonjugator; Orts- und Zeitangaben gegen die eigene Einteilung; keine Wörter doppelt`,
      bad.length === 0 && SD.NOUNS.length >= 60 && SD.FRAMES.length >= 70 && G.ids.length === 7, bad.slice(0, 5).join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate((game) => {
      const g = LT.games[game], K = LT.k4, T = K.satz, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, title: g.title, icon: g.icon,
        parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((l) => l.length > 40)] } : null;
      o.shown4 = LT.gameShown(game); o.shown1 = LT.gameShown(game, 'klasse1');
      o.area = LT.shownGamesOfArea('deutsch4').map((x) => x.id);
      o.info = T.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = T.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      /* kein Schlüssel doppelt: weder mit einem anderen Lernspiel (jedes Modul mit „ids“) noch mit dem Dojo noch mit den Karten */
      const others = [];
      Object.keys(K).forEach((m) => { if (m !== 'satz' && K[m] && Array.isArray(K[m].ids)) others.push([m, K[m].ids]); });
      o.clash = T.ids.filter((id) => others.some(([, ids]) => ids.includes(id)));
      o.metaGames = T.ids.map((id) => K.skillMeta[id] && K.skillMeta[id].game);
      o.metaClash = Object.keys(K.skillMeta).filter((id) => K.skillMeta[id].game !== game && T.ids.includes(id));
      o.dojoClash = (K.dojo && K.dojo.ids ? K.dojo.ids : []).filter((id) => T.ids.includes(id));
      o.badge = !!(LT.k4s && LT.k4s.badges && LT.k4s.badges.list.some((b) => (b.id || b[0]) === 'satzbau'));
      o.levels = T.SKILLS.map((s) => (s.levels || []).length);
      o.titles = T.SKILLS.map((s) => s.title);
      o.levelTexts = T.SKILLS.every((s) => s.levels.every((x) => x.length > 25));
      o.sd = JSON.stringify(T.SD);
      return o;
    }, GAME);
    const d = R.def || {};
    add('Anmeldung: Sprach-Werkstatt (deutsch4), Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sieben Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'deutsch4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true && d.title === 'Satz-Werkstatt' && d.icon === '🧱'
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && R.area.includes('satzwerkstatt') && R.area.includes('zeitreise'),
      JSON.stringify(R).slice(0, 500));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol für Elternbereich, Missionen, Sammelkarten) und in der Lernrunden-Auswahl; Schlüssel kollidieren mit keinem anderen Lernspiel, dem Dojo oder dem Verzeichnis; Abzeichen „Satzbaumeister“ vorhanden; je Fertigkeit 8 Stufentexte',
      R.info.every((x) => x[1] && x[2]) && IDS.every((k) => R.learn.includes(k)) && R.learn.includes('mal') && R.lintSkill.length === 0 && R.clash.length === 0 && R.metaClash.length === 0 && R.dojoClash.length === 0
        && R.metaGames.every((x) => x === GAME) && R.badge && R.levels.every((n) => n === 8) && R.titles.join() === TITLES.join() && R.levelTexts,
      JSON.stringify([R.info, R.lintSkill, R.clash, R.metaClash, R.dojoClash, R.badge, R.levels, R.titles]));
    const { G, SD } = lintSatz.loadAll();
    void G;
    add('Die Bausteine im Browser sind dieselben wie die geprüften (kein Laufzeit-Unterschied)', R.sd === JSON.stringify(SD), '');

    const alte = await altstaende.check(page, 'satz');
    add(`Gespeicherte Fehlaufgaben früherer Fassungen (${alte.n}) lassen sich weiter aufbauen und haben dieselbe Antwort`, alte.n >= 300 && alte.bad.length === 0, alte.bad.slice(0, 3).join(' | '));
    add('Frühere Satzrahmen (alt: true) stehen unverändert vorn in der Liste: 81 Stück, danach nur neue', SD.FRAMES.filter((f) => f.alt).length === 81 && SD.FRAMES.slice(0, 81).every((f) => f.alt), '');
    // „Gemischt“ ab Stufe 5: Satzarten seltener; gezogen wird immer aus derselben Liste (sonst setzt _k4.js die gemischte Serie zurück)
    const mix = await page.evaluate(() => {
      const K = LT.k4, G = K.satz, pick = K.pick, level = K.level, due = K.due, lists = new Set(), o = {};
      K.pick = function (keys, opt) { lists.add(JSON.stringify(keys)); return pick.call(K, keys, opt); };
      K.due = () => null;
      const share = (lv) => { K.level = () => lv; let n = 0, last = null; for (let i = 0; i < 2100; i++) { last = G.gemischt(last); if (last === 'sgart') n++; } return n / 2100; };
      o.lo = share(4); o.hi = share(7); o.lists = [...lists]; o.all = JSON.stringify(G.ids);
      K.pick = pick; K.level = level; K.due = due;
      return o;
    });
    add(`„Gemischt“: Satzarten ab Stufe 5 nur noch halb so oft (${(mix.lo * 100).toFixed(0)} % → ${(mix.hi * 100).toFixed(0)} %), immer aus der ganzen Liste gezogen`, mix.hi < 0.6 * mix.lo && mix.hi > 0.02 && mix.lists.length === 1 && mix.lists[0] === mix.all, JSON.stringify(mix));

    // Aufgaben im Browser erzeugen, unabhängig in Node prüfen
    const raw = await page.evaluate(`(${props.collect})(LT.k4.satz, 135)`);
    const P = props.analyse(raw, 135);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 1000);
    const fail = P.bad.filter((b) => !/Schwierigkeit|verschiedene/.test(b));
    add(`Eigenschaftstests: je Fertigkeit ≥ 1000 Aufgaben (${JSON.stringify(P.total)}), Lint, Wiederaufbau aus p, jede andere Antwort (jedes andere Wort, jede andere Grenze) wird abgelehnt, UNABHÄNGIGER Prüfer (eigene Wortliste, eigene Beugung, eigene Satzanalyse mit Rollen und allen Lesarten, Umstellprobe): genau eine Lesart, Antwort = gespeicherte, Satzzeichen und Satzart passen, Wortstellung natürlich`,
      lowN.length === 0 && fail.length === 0, JSON.stringify(lowN) + fail.slice(0, 3).join(' | '));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 2.5);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 2,5): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt: je Stufe mindestens 15 verschiedene Aufgaben', !P.bad.some((b) => /verschiedene/.test(b)), P.bad.filter((b) => /verschiedene/.test(b)).slice(0, 3).join(' | '));

    // Gegenprobe: der Prüfer findet eingebaute Fehler (Antwort vertauscht, Wort fehlt/zu viel, Grenze gekippt, Rollen vertauscht, Wörter vertauscht)
    const stat = {};
    const rec = (n, ok) => { stat[n] = stat[n] || [0, 0]; stat[n][1]++; if (ok) stat[n][0]++; };
    raw.tasks.forEach((t, i) => {
      if (i % 3) return;
      const c = () => JSON.parse(JSON.stringify(t));
      if (t.ui === 'pick' || t.ui === 'blocks') {
        const others = Array.from(new Set(t.opts)).filter((o) => o !== t.a);
        if (others.length) { const m = c(); m.a = others[i % others.length]; rec('Antwort vertauscht', checker.check(m).length > 0); }
      }
      if (t.ui === 'words') {
        const m = c(); m.a = m.a.slice(1); rec('ein Wort fehlt', checker.check(m).length > 0);
        const x = t.opts.map((_, j) => j).filter((j) => !t.a.includes(j));
        if (x.length) { const m2 = c(); m2.a = m2.a.concat([x[0]]).sort((a, b) => a - b); rec('ein Wort zu viel', checker.check(m2).length > 0); }
      }
      if (t.ui === 'join') { const m = c(); const j = i % m.a.length; m.a[j] = !m.a[j]; rec('Grenze gekippt', checker.check(m).length > 0); }
      if (t.tok && t.tok.length > 3 && (t.ui === 'blocks' || t.ui === 'words' || t.ui === 'join')) {
        const m = c(); const k = i % (m.tok.length - 1); const g = m.tok[k].g; m.tok[k].g = m.tok[k + 1].g; m.tok[k + 1].g = g;
        if (m.tok[k].g !== g) rec('Rollen im Satz vertauscht', checker.check(m).length > 0);
      }
      if (t.tok && t.tok.length > 3) { const m = c(); const k = 1 + (i % (m.tok.length - 2)); const w = m.tok[k].w; m.tok[k].w = m.tok[k + 1].w; m.tok[k + 1].w = w; rec('Wörter im Satz vertauscht', checker.check(m).length > 0); }
    });
    const missed = Object.entries(stat).filter(([, [a, b]]) => a !== b);
    const total = Object.values(stat).reduce((a, [, b]) => a + b, 0);
    add(`Der unabhängige Prüfer hat Zähne: ${total} eingebaute Fehler in ${Object.keys(stat).length} Arten (${Object.entries(stat).map(([n, [a, b]]) => n + ' ' + a + '/' + b).join(', ')}) werden alle gefunden`, total > 1000 && Object.keys(stat).length >= 6 && missed.length === 0, JSON.stringify(missed));
    // Gegenprobe mit von Hand geschriebenen Sätzen: Rollen, Mehrdeutigkeit, falsche Form
    const sr = (s) => checker.roles(s.replace(/[.?!]/g, '').split(' '));
    const roleStr = (s) => { const r = sr(s); return r.out ? r.out.map((o) => o.words.join(' ') + ':' + o.role + (o.part || '')).join('|') : 'FEHLER ' + r.errors.join(';'); };
    const probes = [
      ['Tom schenkt der Mutter einen Ball.', 'Tom:S|schenkt:Pfin|der Mutter:D|einen Ball:A'],
      ['Der Lehrer liest dem Kind das Buch vor.', 'der Lehrer:S|liest:Pfin|dem Kind:D|das Buch:A|vor:Pend'],
      ['Mia hat gestern den Ball gekauft.', 'Mia:S|hat:Pfin|gestern:Z|den Ball:A|gekauft:Pend'],
      ['Mia spielt im Garten.', 'Mia:S|spielt:Pfin|im Garten:O'],
    ];
    const probeBad = probes.filter(([s, want]) => roleStr(s) !== want).map(([s]) => s + ' → ' + roleStr(s));
    const amb = sr('Die Mutter ruft die Lehrerin.'), wrongForm = sr('Die Kinder spielt im Garten.'), wrongPos = sr('Gestern spielt Mia mit dem Ball.');
    add('Der Prüfer rechnet von Hand geschriebene Sätze richtig (Subjekt, Prädikat in zwei Teilen, Dativ- und Akkusativobjekt, Zeit- und Ortsangabe), erkennt „Die Mutter ruft die Lehrerin“ als mehrdeutig (zwei Lesarten) und lehnt eine falsche Verbform und ein falsch gestelltes Satzklammer-Ende ab',
      probeBad.length === 0 && amb.list && amb.list.length === 2 && wrongForm.errors.length > 0 && wrongPos.errors.length > 0, JSON.stringify([probeBad, amb.list && amb.list.length, wrongForm.errors, wrongPos.errors]));

    /* [Korrekturen nach dem Prüfbericht] jede Regression hat einen Test, der mit dem alten Verhalten fehlschlägt */
    {
      const FR = G.SD.FRAMES, fi = (inf) => FR.findIndex((f) => f.inf === inf);
      const np = (n, det, num) => ({ t: 'np', n, num: num || 'sg', det, adj: '' });
      const mk = (o) => Object.assign({ d: null, a: null, o: null, z: null, pk: 'pres', m: '', first: 'S' }, o);
      const bad = [];
      // H1 Tiere: „Eine Katze sucht Tom“ ist nach der Form auch mit der Katze als Subjekt lesbar – nie mit dem Objekt vorn stellen
      const sp1 = mk({ f: fi('suchen'), s: { t: 'n', n: 'Tom' }, a: np('Katze', 'indef') });
      if (G.firstOK(sp1, 'A')) bad.push('H1: „Eine Katze sucht Tom“ gilt als eindeutig');
      const amb1 = sr('Eine Katze sucht Tom.');
      if (!(amb1.list && amb1.list.length === 2)) bad.push('H1: der Prüfer zählt nicht zwei Lesarten für „Eine Katze sucht Tom“');
      const sp1b = mk({ f: fi('suchen'), s: { t: 'n', n: 'Tom' }, a: np('Hund', 'def') });
      if (!G.firstOK(sp1b, 'A')) bad.push('H1: „Den Hund sucht Tom“ (Akkusativ eindeutig) wird zu Unrecht abgelehnt');
      // H3 Ort nach Nomen: „den Hund im Garten“ wäre ein Satzglied mit Zusatz – die Ortsangabe steht vor den Objekten, nie direkt hinter einem Nomen
      const sp3 = mk({ f: fi('sehen'), s: { t: 'n', n: 'Mia' }, a: np('Hund', 'def'), o: 'im Garten' });
      const s3 = G.sentence(sp3);
      if (!s3 || s3.text !== 'Mia sieht im Garten den Hund.') bad.push('H3: Grundordnung „' + (s3 && s3.text) + '“');
      const sp3b = mk({ f: fi('sehen'), s: np('Lehrerin', 'def'), a: np('Hund', 'def'), o: 'im Garten', first: 'Z', z: 'heute' });
      if (G.sentence(sp3b)) bad.push('H3: „Heute sieht die Lehrerin im Garten …“ (Ort hinter dem Nomen-Subjekt) wird gebaut');
      const nat = (str) => checker.naturalOrder(sr(str).out || []);
      if (!nat('Mia sieht den Hund im Garten.').some((x) => /Zusatz/.test(x))) bad.push('H3: Prüfer erkennt „den Hund im Garten“ nicht als Zusatz-Falle');
      if (nat('Mia sieht im Garten den Hund.').length) bad.push('H3: „Mia sieht im Garten den Hund.“ wird bemängelt: ' + nat('Mia sieht im Garten den Hund.'));
      // M1 Fürwort im Mittelfeld vor dem Nomen-Subjekt
      const sp4 = mk({ f: fi('erzählen'), s: np('Tante', 'def', 'pl'), d: { t: 'p', p: 'ich' }, a: np('Geschichte', 'mein'), first: 'A', pk: 'perf' });
      const s4 = G.sentence(sp4);
      if (!s4 || !/^Meine Geschichte hat mir die Tanten erzählt|^Meine Geschichte haben mir die Tanten erzählt/.test(s4.text)) bad.push('M1: Fürwort-Stellung „' + (s4 && s4.text) + '“');
      if (!nat('Das Buch hat die Tante mir gegeben.').some((x) => /Fürwort/.test(x))) bad.push('M1: Prüfer erkennt „… die Tante mir …“ nicht als unnatürlich');
      if (nat('Das Buch hat mir die Tante gegeben.').length) bad.push('M1: „… mir die Tante …“ wird bemängelt');
      // M3/M4/N1 Sinn: Fisch singt nicht, Kuh nicht im Park, „zu Hause zu“, dasselbe Nomen zweimal
      const sense = (str) => { const r = sr(str); const e2 = []; if (r.out) checker.senseCheck(r, e2, str.split(' ')); return e2; };
      if (!sense('Der Fisch singt am See.').length) bad.push('M3: „Der Fisch singt am See“ wird nicht bemängelt');
      if (!sense('Die Kuh schläft im Park.').length) bad.push('M3: „Die Kuh schläft im Park“ wird nicht bemängelt');
      if (sense('Der Vogel singt im Garten.').length) bad.push('M3: „Der Vogel singt im Garten“ wird bemängelt');
      if (!sense('Die Oma hört der Lehrerin zu Hause zu.').length) bad.push('M4: „… zu Hause zu“ wird nicht bemängelt');
      if (!sense('Der Vater antwortet dem Vater dort.').length) bad.push('N1: dasselbe Nomen in zwei Rollen wird nicht bemängelt');
      add('Korrekturen aus dem Prüfbericht (Satz-Werkstatt) als Regressionsproben: Tiere als mögliches Subjekt (kein Objekt vorn bei „Eine Katze sucht Tom“), Ortsangabe nie direkt hinter einem Nomen (Grundordnung Subjekt, Zeit, Ort, Dativ, Akkusativ), Fürwort-Objekt vor dem Nomen-Subjekt, Satzsinn bei Tieren, kein „zu Hause zu“, dasselbe Nomen nicht doppelt', bad.length === 0, bad.join(' | '));
      // Über alle Beispielaufgaben: nichts davon kommt vor
      const viol = [];
      raw.tasks.forEach((t) => {
        const ws = (t.tok || []).map((x) => x.w);
        if (ws.length) { const r = checker.roles(ws); if (r.out) { const nn = checker.naturalOrder(r.out); const e3 = []; checker.senseCheck(r, e3, ws); nn.concat(e3).forEach((x) => { if (viol.length < 5) viol.push(t.skill + t.lv + ': ' + x); }); } }
      });
      add('In allen erzeugten Beispielaufgaben: Ort/Zeit nie als Zusatz zu einem Nomen lesbar, Fürwörter vor dem Nomen-Subjekt, Satzsinn bei Tieren, kein „zu Hause zu“, kein Nomen doppelt', viol.length === 0, viol.join(' | '));
      // H2 Satzzeichen-Tipp: ein Tipp für alle Satzarten, nennt kein Zeichen und keine Satzart; „!“ unter den Wahlmöglichkeiten verrät den Befehl nicht allein
      const zs = raw.tasks.filter((t) => t.k === 'zeichen');
      const tips = new Set(zs.map((t) => t.tip));
      const leak = zs.filter((t) => /Punkt|Fragezeichen|Ausrufezeichen|Befehlsform|Aussagesatz|Fragesatz|Aufforderungssatz/.test(t.tip)).length;
      const pairs = new Set(zs.map((t) => t.opts.slice().sort().join('')));
      const bangWrong = zs.filter((t) => t.opts.includes('!') && t.a !== '!').length;
      const bangWithDot = zs.filter((t) => t.a === '!' && t.opts.includes('.')).length, bangWithQ = zs.filter((t) => t.a === '!' && t.opts.includes('?')).length;
      add(`Satzzeichen-Aufgaben (${zs.length}): ein einheitlicher Tipp ohne Zeichen und Satzart (${tips.size} Fassung), Aussage und Frage mit „.“/„?“, Befehl mit „!“ gegen „.“ oder „?“ (beides kommt vor)`,
        zs.length > 100 && tips.size === 1 && leak === 0 && bangWrong === 0 && bangWithDot > 0 && bangWithQ > 0 && Array.from(pairs).every((x) => ['.?', '!.', '!?'].includes(x)), JSON.stringify([tips.size, leak, bangWrong, bangWithDot, bangWithQ, Array.from(pairs)]));
    }
    // Tipps verraten die Lösung nicht; Fachwörter stimmen; keine Umschreibungen im Text
    const reveal = [], spell = [];
    const BAD_SPELL = /\b(fuer|ueber|Maedchen|Schueler|Schuelerin|Kueche|Baeckerei|Buecherei|Fruehstueck|waehrend|koennen|moechte|zurueck|naechste[nrs]?|gross|Strasse|Spass)\b/;
    const seen = new Set();
    const FUNC = ['sie', 'er', 'es', 'ich', 'du', 'wir', 'ihr', 'der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'im', 'in', 'am', 'zu']; // Fürwörter: „setze sie in die Frage ein“ meint die Antwort, nicht das Wort „sie“
    raw.tasks.forEach((t) => {
      const tip = String(t.tip || '').toLowerCase();
      const wordsOf = (idx) => idx.map((i) => t.tok[i].w).join(' ').toLowerCase();
      let ans = null;
      if (t.ui === 'words' && t.tok) ans = wordsOf(t.a);
      else if (t.ui === 'blocks' && t.tok) ans = t.tok.filter((x) => x.g === t.a).map((x) => x.w).join(' ').toLowerCase();
      else if ((['wahl', 'welcher', 'umform', 'bitte', 'ztext'].includes(t.k)) && typeof t.a === 'string') ans = t.a.toLowerCase().replace(/[.?!]$/, '');
      if (ans && ans.length >= 2 && !FUNC.includes(ans) && new RegExp('(^|[^a-zäöüß])' + ans.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-zäöüß]|$)').test(tip)) { const key = t.skill + t.k + tip; if (!seen.has(key)) { seen.add(key); reveal.push(`${t.skill}${t.lv} ${t.k}: Tipp enthält die Antwort „${ans}“`); } }
      if (!String(t.tip || '').length || !String(t.rule || '').length) reveal.push(`${t.skill}${t.lv} ${t.k}: Tipp oder Regel fehlt`);
      const txt = [t.q, t.q2, t.tip, t.rule, t.sentence, t.full, t.src].concat(t.opts || []).filter((x) => typeof x === 'string').join(' ');
      const m = txt.match(BAD_SPELL);
      if (m && spell.length < 5) spell.push(`${t.skill}${t.lv}: „${m[0]}“`);
      if (/  |“ “|\.\.|,,/.test(txt) && spell.length < 5) spell.push(`${t.skill}${t.lv}: Doppelzeichen in „${txt.slice(0, 60)}“`);
    });
    add('Tipps verraten die Lösung nicht (keine Antwortwörter im Tipp), jede Aufgabe hat Tipp und Regel, keine Umschreibungen (ue/oe/ae/ss für ß) oder Doppelzeichen im Text', reveal.length === 0 && spell.length === 0, reveal.slice(0, 4).concat(spell).join(' | '));
    // Fachwörter in Regeln und Tipps: beide Begriffe, wo es zwei gibt
    const terms = {};
    raw.tasks.forEach((t) => { terms[t.skill] = terms[t.skill] || new Set(); terms[t.skill].add(t.rule); terms[t.skill].add(t.tip); });
    const ruleText = Object.values(terms).map((s) => Array.from(s).join(' ')).join(' ');
    const needTerms = ['Satzgegenstand', 'Satzaussage', 'Wem-Ergänzung', 'Wen-oder-was-Ergänzung', 'Ortsangabe', 'Zeitangabe', 'Umstellprobe'];
    const missingTerms = needTerms.filter((x) => !ruleText.includes(x));
    add('Regeln und Tipps nennen die Fachwörter doppelt, wie in Bayern üblich (Subjekt/Satzgegenstand, Prädikat/Satzaussage, Dativobjekt/Wem-Ergänzung, Akkusativobjekt/Wen-oder-was-Ergänzung), dazu Ortsangabe, Zeitangabe, Umstellprobe; „Satzklammer“ steht nirgends in Kindertexten (der LehrplanPLUS 3/4 nennt den Begriff nicht)', missingTerms.length === 0, missingTerms.join(', '));
    // Rechenzeit
    const T = await page.evaluate(() => { const G = LT.k4.satz; let max = 0; for (let i = 0; i < 400; i++) { const id = G.ids[i % 7], lv = 1 + (i % 8), t0 = performance.now(); G.gen(id, lv); max = Math.max(max, performance.now() - t0); } return Math.round(max); });
    add('Rechenzeit: eine neue Aufgabe braucht nie über 1 s (400 Aufgaben, längste ' + T + ' ms)', T < 1000, String(T));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'sgsubj');
    await page.waitForSelector('.sg-q');
    await page.waitForTimeout(250);
  };
  /** Richtige oder falsche Antwort durch Antippen der Oberfläche geben (Bausteine, Wörter + „Prüfen“, Verbinden + „Prüfen“, Auswahl). */
  const ANSWER = (page, right) => page.evaluate(async (ok) => {
    const t = window.__ft, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    if (t.ui === 'blocks') {
      const bs = $$('.sg-block');
      const b = ok ? bs.find((x) => x.dataset.role === t.a) : bs.find((x) => x.dataset.role !== t.a && !x.disabled);
      if (!b) return 'keine falsche Antwort mehr';
      click(b);
    } else if (t.ui === 'words') {
      $$('.sg-word.is-on').forEach(click);
      let sel;
      if (ok) sel = t.a; else { const x = t.tok.findIndex((_, i) => !t.a.includes(i)); sel = x >= 0 ? [x] : t.a.slice(1); }
      sel.forEach((i) => click($('.sg-word[data-i="' + i + '"]')));
      await wait(30);
      click($('.sg-go'));
    } else if (t.ui === 'join') {
      const want = t.a.slice();
      if (!ok) want[0] = !want[0];
      for (let i = 1; i < t.opts.length; i++) {
        const cur = $('.sg-word[data-i="' + i + '"]').classList.contains('is-joined');
        if (cur !== want[i - 1]) { click($('.sg-word[data-i="' + i + '"]')); await wait(20); }
      }
      click($('.sg-go'));
    } else {
      const opts = $$('.sg-opt');
      const o = ok ? opts.find((x) => x.dataset.opt === String(t.a)) : opts.find((x) => x.dataset.opt !== String(t.a) && !x.classList.contains('is-out'));
      if (!o) return 'keine falsche Antwort mehr';
      click(o);
    }
    return t.ui;
  }, right);
  const KINDS = [
    ['sgsubj', 'tap', 2, 'blocks'], ['sgsubj', 'tap', 7, 'words'], ['sgobj', 'tap', 3, 'blocks'], ['sgobj', 'tap', 7, 'words'], ['sgobj', 'art', 6, 'pick'], ['sgprae', 'tap', 2, 'blocks'], ['sgprae', 'tap', 6, 'words'],
    ['sgprae', 'teile', 6, 'pick'], ['sgprae', 'bilde', 7, 'pick'], ['sgadv', 'tap', 2, 'blocks'], ['sgadv', 'tap', 7, 'words'], ['sgadv', 'art', 5, 'pick'], ['sgfrage', 'ant', 3, 'blocks'], ['sgfrage', 'ant', 7, 'words'],
    ['sgfrage', 'fw', 6, 'pick'], ['sgumstell', 'anz', 7, 'pick'], ['sgumstell', 'grenz', 6, 'join'], ['sgumstell', 'vorn', 4, 'pick'], ['sgumstell', 'wahl', 5, 'pick'], ['sgart', 'zeichen', 2, 'pick'],
    ['sgart', 'art', 3, 'pick'], ['sgart', 'umform', 6, 'pick'], ['sgart', 'zweck', 5, 'pick'], ['sgart', 'bitte', 6, 'pick'], ['sgart', 'ztext', 8, 'pick']];
  if (only('spielen')) await guard('Spielen', async () => {
    const bad = [];
    for (const [skill, kind, lv, ui] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      const nm = `${skill}/${kind}${lv}/${ui}`;
      try {
        // Fall 1: gleich richtig
        await START(page, { skill, kind, lv, ui, pool: 80 });
        const t1 = await page.evaluate(() => ({ ui: window.__ft.ui, k: window.__ft.k }));
        if (t1.k !== kind || t1.ui !== ui) bad.push(nm + ' erzwungene Art ' + JSON.stringify(t1));
        const before = await page.evaluate(() => ({ ok: !!document.querySelector('.k4-fb.is-ok'), tip: !!document.querySelector('.k4-fb.is-tip'), bar: (document.querySelector('.sg-bar-name') || {}).textContent }));
        if (before.ok || before.tip || before.bar !== 'Satz 1 von 8') bad.push(nm + ' Anfang ' + JSON.stringify(before));
        // vor der Antwort verrät nichts die Rollen (keine Rollenfarbe, keine Namen)
        const pre = await page.evaluate(() => !document.querySelector('.sg-tag, .sg-map, [class*=" r-"]'));
        if (!pre) bad.push(nm + ' zeigt Rollen schon vor der Antwort');
        await ANSWER(page, true);
        const fb1 = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/Richtig/.test(fb1)) bad.push(nm + ' keine Bestätigung ' + fb1.slice(0, 50));
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 15000 }).catch(() => tapNext(page));
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 8000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(nm + ' richtig: ' + JSON.stringify(r1));
        // Fall 2: falsch → Tipp (ohne „Weiter“), nochmal falsch → Lösung + „Weiter“, Fehler gemerkt
        await page.waitForFunction(() => document.querySelector('.sg-q') && !document.querySelector('.k4-fb.is-ok') && !document.querySelector('.k4-next') && document.querySelector('.sg-bar-name').textContent === 'Satz 2 von 8', null, { timeout: 8000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__ft.tip, a: window.__ft.a, ui: window.__ft.ui, bar: document.querySelector('.sg-bar-name').textContent }));
        await ANSWER(page, false);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht’s/.test(tip) || !tip.includes(t2.tip.slice(0, 20))) bad.push(nm + ' Tipp fehlt/abweichend: ' + tip.slice(0, 60));
        if (await page.$('.k4-next')) bad.push(nm + ' „Weiter“ schon nach dem ersten Fehler');
        if (await page.$('.sg-tag')) bad.push(nm + ' Rollennamen schon nach dem ersten Fehler');
        await page.waitForTimeout(200);
        const second = await ANSWER(page, false);
        if (second === 'keine falsche Antwort mehr') {
          await ANSWER(page, true);
          await page.waitForSelector('.k4-next', { timeout: 8000 });
        } else {
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'),
            right: !!document.querySelector('.sg-block.is-right, .sg-word.is-right, .sg-opt.is-right, .sg-group'), tags: document.querySelectorAll('.sg-tag').length, tok: !!(window.__ft.tok && window.__ft.tok.length) }));
          if (!/Die Lösung/.test(miss.fb) || !miss.next || !miss.right || (miss.tok && miss.tags < 2)) bad.push(nm + ' Lösung/Weiter/Rollen fehlt: ' + JSON.stringify(miss).slice(0, 120));
        }
        await page.waitForSelector('.k4-next', { timeout: 8000 });
        await tapNext(page);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 8000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(nm + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(nm + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Durchspielen je Art (' + KINDS.length + ' Fälle: Baustein antippen, Wörter antippen mit „Prüfen“, Wörter verbinden, Antwort wählen – Satzzeichen, Satzart, Frage, Bezeichnung, Anzahl, Umstellung): vor der Antwort keine Rollenfarben; richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“; nochmal falsch → Lösung mit farbigen Satzgliedern + „Weiter“; Fehler ist gezählt und für morgen vorgemerkt',
      bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  /* [Beruhigungszeit] Nach dem Aufbau einer Aufgabe nimmt der Eingabebereich kurz keine Berührung an (Doppeltippen auf die Vorgängerantwort), danach schon */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'sgsubj', kind: 'tap', lv: 2, ui: 'blocks', pool: 60 });
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.sg-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.sg-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st1 || st1.cls || st1.pe === 'none') bad.push('Eingabebereich bleibt nach der Beruhigungszeit gesperrt: ' + JSON.stringify(st1));
    add('Beruhigungszeit: direkt nach dem Aufbau einer Aufgabe nimmt der Eingabebereich keine Berührung an (Doppeltippen), nach 0,7 s schon', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Nachtippen nach dem Tipp] Der Tipp verändert das Layout (Fertigkeits-Zeile weicht, Bausteine rücken nach oben). Wer an derselben Stelle noch einmal tippt, darf keinen zweiten Fehler bekommen. */
  if (only('spielen')) await guard('Nachtippen', async () => {
    const bad = [];
    for (const vp of [{ width: 375, height: 667 }, { width: 390, height: 844 }]) {
      for (const gap of [150, 400]) {
        const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: vp });
        await START(page, { skill: 'sgsubj', kind: 'tap', lv: 2, ui: 'blocks', pool: 60 });
        await page.waitForTimeout(900);
        const pos = await page.evaluate(() => { const t = window.__ft; const b = [...document.querySelectorAll('.sg-block')].find((x) => x.dataset.role !== t.a); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        await page.mouse.click(pos.x, pos.y);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 3000 });
        const sett = await page.evaluate(() => { const n = document.querySelector('.sg-wrap'); return { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
        if (!sett.cls || sett.pe !== 'none') bad.push(`${vp.width}×${vp.height}: nach dem Tipp nimmt der Eingabebereich noch Berührungen an ${JSON.stringify(sett)}`);
        await page.waitForTimeout(gap);
        await page.mouse.click(pos.x, pos.y);
        await page.waitForTimeout(1200);
        const st = await page.evaluate(() => ({ miss: !!document.querySelector('.is-miss'), tip: !!document.querySelector('.k4-fb.is-tip'), next: !!document.querySelector('.k4-next') }));
        if (st.miss || st.next || !st.tip) bad.push(`${vp.width}×${vp.height}, Nachtippen nach ${gap} ms: ${JSON.stringify(st)}`);
        await page.context().close();
      }
    }
    add('Nachtippen an derselben Stelle direkt nach dem ersten Fehler (150 und 400 ms, 375×667 und 390×844) zählt keinen zweiten Fehler: Tipp bleibt, keine Lösung', bad.length === 0, bad.join(' | '));
  });

  /* [Anfang oben] Nach dem Aufgabenwechsel steht die Bühne wieder ganz oben (auch wenn die vorige Aufgabe nach unten gescrollt war) und die Frage ist sichtbar */
  if (only('spielen')) await guard('Anfang oben', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 375, height: 667 } });
    await START(page, { skill: 'sgumstell', kind: 'wahl', lv: 5, ui: 'pick', pool: 80 });
    const bad = [];
    await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; });
    const sc = await page.evaluate(() => document.querySelector('.stage').scrollTop);
    await ANSWER(page, true);
    await page.waitForFunction(() => document.querySelector('.sg-bar-name') && document.querySelector('.sg-bar-name').textContent === 'Satz 2 von 8', null, { timeout: 15000 }).catch(() => tapNext(page));
    await page.waitForFunction(() => document.querySelector('.sg-bar-name') && document.querySelector('.sg-bar-name').textContent === 'Satz 2 von 8', null, { timeout: 8000 });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const st = document.querySelector('.stage'), q = document.querySelector('.sg-q'); return { top: st.scrollTop, qTop: q.getBoundingClientRect().top, stTop: st.getBoundingClientRect().top }; });
    if (r.top !== 0) bad.push('Bühne nicht oben: ' + r.top + ' (vorher ' + sc + ')');
    if (r.qTop < r.stTop - 1) bad.push('Frage oben abgeschnitten: ' + JSON.stringify(r));
    add('Nach dem Aufgabenwechsel steht die Bühne ganz oben und die Frage ist sichtbar (375×667, vorher nach unten gescrollt)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    // Fehlaufgabe von gestern: kommt zuerst wieder, mit Hinweis
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const G = LT.k4.satz, t = G.gen('sgsubj', 4);
      LT.progress.profile.k4.skills.sgsubj = { lv: 4, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 4 };
      window.__rt = t;
    });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="sgsubj"]');
    await page.waitForSelector('.sg-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.sg-q').textContent, want: window.__rt.q,
      line: [...document.querySelectorAll('.sg-block, .sg-word, .sg-opt, .sg-group')].map((n) => n.textContent.replace(/\s+/g, ' ').trim()).join('|').toLowerCase(),
      wantLine: (window.__rt.ui === 'words' ? window.__rt.tok.map((x) => x.w).join('|') : (function () { const out = []; window.__rt.tok.forEach((x, i) => { const l = out[out.length - 1]; if (l && l.g === x.g && (x.g !== 'P' || l.part === x.part)) l.w.push(x.w); else out.push({ g: x.g, part: x.part || '', w: [x.w] }); }); return out.map((c) => c.w.join(' ')).join('|'); })()).toLowerCase() }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“), mit demselben Satz und derselben Frage', r.review && r.q === r.want && r.line === r.wantLine, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'),
      small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: sieben Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 7 && pick.mix && pick.small >= 44 && pick.names.join() === TITLES.join(), JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.sg-q');
    const legs = new Set(), kinds = new Set();
    for (let i = 0; i < 120; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.sg-bar-name') || {}).textContent || '', k: (document.querySelector('.sg-wrap') || { className: '' }).className }));
      if (s.st.ended) break;
      if (s.leg) legs.add(s.leg);
      const m = s.k.match(/\bk-(\w+)/); if (m) kinds.add(m[1]);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('satzwerkstatt'), items: Object.keys((LT.progress.profile.items || {}).satzwerkstatt || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    const mine = ['sgart', 'sgumstell', 'sgsubj', 'sgprae', 'sgobj', 'sgadv', 'sgfrage'];
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Sätzen, der Streifen zählt „Satz 1 bis 8 von 8“, Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.size >= 7 && end.items.length >= 1 && end.items.every((k) => mine.includes(k)) && end.skills.filter((k) => mine.includes(k)).length >= 2, JSON.stringify([[...legs], [...kinds], end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate((g) => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.sg-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.sg-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await page.waitForSelector('.k4-mix');
    for (let i = 0; i < 120; i++) {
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
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('deutsch4'); });
    await page.waitForSelector('.game-card');
    await page.waitForTimeout(300);
    const R = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.game-card')].map((n) => n.getAttribute('aria-label')),
      small: Math.min(...[...document.querySelectorAll('.game-card')].map((n) => n.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth <= innerWidth + 1 }));
    add('2D-Insel „Sprach-Werkstatt“: zeigt die Satz-Werkstatt neben den anderen Spielen (Lernstufe Klasse 4), Tippfläche ≥ 44 px, kein seitliches Scrollen', R.cards.includes('Satz-Werkstatt') && R.small >= 44 && R.sw, JSON.stringify(R));
    await page.evaluate(() => { [...document.querySelectorAll('.game-card')].find((n) => n.getAttribute('aria-label') === 'Satz-Werkstatt').click(); });
    await page.waitForSelector('.k4-skill, .k4-mix, .intro, .preview', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(400);
    const g = await page.evaluate(() => ({ game: LT.engine.current && LT.engine.current.id, pick: !!document.querySelector('.k4-mix') }));
    add('Die Spielkarte startet die Satz-Werkstatt (Auswahl der Fertigkeit erscheint)', g.game === 'satzwerkstatt' && g.pick, JSON.stringify(g));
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
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('deutsch4'); });
    await page.waitForSelector('.game-card');
    const f0 = await page.evaluate(() => LT.w3d.stats.frames);
    await page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW).catch(() => {});
    const R = await page.evaluate(() => {
      const isl = LT.w3d.islands.deutsch4, names = [];
      const root = isl && (isl.group || isl);
      if (root && root.traverse) root.traverse((o) => { if (o.name) names.push(o.name); });
      return { has: !!isl, bank: names.filter((n) => n === 'satzwerkstatt').length, zeit: names.filter((n) => n === 'zeitmaschine').length, frames: LT.w3d.stats.frames, calls: LT.w3d.stats.calls || 0, place: JSON.stringify(LT.w3d.place) };
    });
    /* [Werkbank frei] Kein anderes Wahrzeichen der Insel (Buch, Lupe, Häuschen, Würfel, Stift, Zeitmaschine, Bäume …) wird von der Werkbank überdeckt: Grundflächen (x, z) dürfen sich nicht schneiden */
    const O = await page.evaluate(() => {
      const isl = LT.w3d.islands.deutsch4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE, rows = [];
      if (!root || !root.children || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      root.children.forEach((c, i) => { const b = new THREE.Box3().setFromObject(c); if (b.isEmpty()) return; const sz = b.getSize(new THREE.Vector3()); rows.push({ n: c.name || ('#' + i), x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: b.min.y, y1: b.max.y, w: sz.x, d: sz.z, tri: 0 }); });
      return { rows };
    });
    const me = O.rows && O.rows.find((r) => r.n === 'satzwerkstatt');
    const BIG = ['wiese', 'beschriftung', 'merged', 'beweglich', 'boden', 'insel', 'gras'];
    const hits = me ? O.rows.filter((r) => r !== me && !BIG.includes(r.n) && r.w < 8 && r.d < 8 && r.x0 < me.x1 - 0.05 && r.x1 > me.x0 + 0.05 && r.z0 < me.z1 - 0.05 && r.z1 > me.z0 + 0.05 && r.y0 < me.y1 && r.y1 > me.y0).map((r) => r.n + ' ' + [r.x0, r.x1, r.z0, r.z1].map((v) => v.toFixed(1)).join('/')) : ['keine Werkbank ' + JSON.stringify(O).slice(0, 300)];
    /* Die meisten Wahrzeichen sind zu einem Gitter zusammengefasst („merged“): deshalb zusätzlich die Eckpunkte aller anderen Gitter – über der Standfläche der Werkbank (mehr als 15 cm, das Gras zählt nicht) darf im Grundriss (plus 10 cm) keiner liegen */
    const V = await page.evaluate(() => {
      const isl = LT.w3d.islands.deutsch4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE;
      if (!root || !THREE) return { err: 'keine Insel' };
      root.rotation.y = 0; // ohne die Drehung zur Kamera (sie hängt vom Platz auf der Karte ab): sonst wächst der Quader um die gedrehte Werkbank in leere Ecken
      root.updateMatrixWorld(true);
      const me = root.children.find((c) => c.name === 'satzwerkstatt');
      if (!me) return { err: 'keine Werkbank' };
      const b = new THREE.Box3().setFromObject(me), m = 0.1, out = [];
      root.children.forEach((c) => {
        if (c === me || c.name === 'wiese') return;
        let n = 0, total = 0;
        c.traverse((o) => {
          if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
          const pos = o.geometry.attributes.position, v = new THREE.Vector3();
          for (let i = 0; i < pos.count; i++) { total++; v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (v.x > b.min.x - m && v.x < b.max.x + m && v.z > b.min.z - m && v.z < b.max.z + m && v.y > b.min.y + 0.15) n++; }
        });
        out.push([c.name || '?', n, total]);
      });
      return { out };
    });
    const vhits = (V.out || []).filter(([, n]) => n > 0).map(([nm, n]) => nm + ' ' + n + ' Eckpunkte');
    add('3D-Insel „Sprach-Werkstatt“: über der Standfläche der Werkbank liegt kein Eckpunkt eines anderen Wahrzeichens (auch nicht im zusammengefassten Gitter)', !V.err && vhits.length === 0 && (V.out || []).some(([, , tot]) => tot > 500), JSON.stringify(V).slice(0, 300) + vhits.join('; '));
    add('3D-Insel „Sprach-Werkstatt“: die Werkbank überdeckt kein anderes Wahrzeichen (Grundflächen frei)', hits.length === 0,
      hits.join('; ') + ' || Werkbank ' + (me ? [me.x0, me.x1, me.z0, me.z1].map((v) => v.toFixed(1)).join('/') : '?') + ' alle: ' + (O.rows || []).map((r) => r.n + ':' + [r.x0, r.x1, r.z0, r.z1].map((v) => Math.round(v * 10) / 10).join('/')).join(' '));
    const schrank = await belegt(page, 'deutsch4', 'faecherschrank');
    add('3D-Insel „Sprach-Werkstatt“: der Fächerschrank („Wortarten und Fälle“) steht einmal da und frei', !schrank.length, schrank.join('; '));
    const size = me ? Math.max(me.w, me.d) : 99;
    add('3D-Insel „Sprach-Werkstatt“: die Werkbank steht auf der Insel (ein einziges Wahrzeichen, klein: Grundfläche unter 2,2, die Zeitmaschine bleibt), Bilder laufen, keine Fehler',
      started === true && R.has && R.bank === 1 && R.zeit === 1 && size < 2.2 && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0, size]) + errs.join(' | '));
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
      const q = $('.sg-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.sg-block, .sg-word, .sg-opt, .sg-go, .k4-next', label);
      inBox('.sg-block, .sg-word, .sg-opt, .sg-q, .sg-card, .sg-piece', label);
      $$('.sg-card, .sg-opts, .sg-blocks, .sg-wordrow, .sg-joinrow, .sg-map, .sg-bar, .k4-chip, .k4-fb, .sg-note').forEach((n, i) => { if (n.offsetWidth > 0) { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': ' + n.className + ' ' + i + ' seitlich ' + box(n)); } });
      noHScroll(label); infinite($('.sg-wrap'), label);
      stage().scrollTop = 0;
    };
  `;
  const SHOTS = process.env.SATZ_SHOTS || '';
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vname.replace('×', 'x')}-${n}.png`) }).catch(() => {}); };
      // Auswahl
      await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(500); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
      await shot('auswahl');
      for (const [skill, kind, lv, ui] of KINDS) {
        const label = `${skill}/${kind}${lv}/${ui}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, ui, pool: 80 })})`);
          await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.sg-q');
          await page.waitForTimeout(300);
          await run(label, `await check('${label}');`);
          await shot(label.replace(/\//g, '-') + '-1');
          if (ui === 'words') {
            // ein Wort angetippt: „Prüfen“ wird frei
            await page.evaluate(() => { document.querySelector('.sg-word').click(); });
            await run(label + ' Wort an', `await check('${label} Wort an'); chk(!$('.sg-go').disabled, 'Prüfen nicht freigegeben'); reachable($('.sg-go'), 'Prüfen');`);
            await page.evaluate(() => { document.querySelector('.sg-word').click(); });
          }
          // falsch → Tipp → Lösung
          await ANSWER(page, false);
          await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
          await run(label + ' nach Tipp', `await wait(600); await check('${label} Tipp'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); reachable($('.sg-block:not(:disabled), .sg-word:not(:disabled), .sg-opt:not(:disabled)'), 'Bedienung nach Tipp'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb)); stage().scrollTop = 0;`);
          await shot(label.replace(/\//g, '-') + '-2tip');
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
          await shot(label.replace(/\//g, '-') + '-3lsg');
          if (auto) await page.evaluate(() => { LT.config.speed = 0.02; });
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Satz-Werkstatt (Auswahl; ${KINDS.length} Aufgabenarten – Bausteine, Wörter, Verbinden, Antwort wählen – je am Anfang, nach dem Tipp und nach der Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
