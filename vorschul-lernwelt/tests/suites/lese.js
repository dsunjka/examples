/* ==========================================================================
   Klasse 4 – Lese-Labor (js/games/klasse4/lese-texte.js, lese-tasks.js, lese-labor.js, css/k4-lese.css, js/world3d/islands/leselampe.js).
   Teil der Suite „klasse4“ (Jobs „lese-…“): node tests/smoke.js --suite=klasse4 --job=lese-logik

   - logik:   Quelltext (kein Hover, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen, index.html, Dienstarbeiter), Anmeldung
              (Bereich, Stufe, Fertigkeiten, keine Schlüssel doppelt, Abzeichen, Elterntext), Daten (tests/lib/lese-regeln.js checkData: Schema, Belegstellen,
              Schlüsselwort-Proben, Wortliste, Reime, Lesezeit, Faktenblatt), Eigenschaftstests: die Aufgaben werden im Browser erzeugt, der UNABHÄNGIGE
              Prüfer in Node (tests/lib/lese-regeln.js) prüft jede Aufgabe neu; Gegenproben (der Prüfer findet eingebaute Fehler), Tipps verraten die Lösung nicht
   - spielen: Auswahl, alle Aufgabenarten durch Antippen (richtig, falsch mit Tipp und markiertem Absatz, Lösung mit Belegstelle + „Weiter“), Beruhigungszeit
              gegen Doppeltippen, Auswahl oben nach dem Aufgabenwechsel, Textrahmen mit Scroll-Rand, Wiederholung von gestern, Runde „Gemischt“, Zeitlimit
   - welt:    2D-Insel und 3D-Leselampe (Grundflächen frei, wie bei den anderen Wahrzeichen)
   - layout0 … layout6: sieben Bildschirmgrößen: nichts abgeschnitten, Schrift im Text ≥ 16 px, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo,
              keine endlosen Animationen, Textrahmen hoch genug und scrollbar
   Bilder zum Ansehen: Umgebungsvariable LESE_SHOTS=<Ordner> (nur in den Layout-Teilen, sonst wird nichts geschrieben).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/lese-props');
const altstaende = require('../lib/deutsch4-altstaende');
const checker = require('../lib/lese-regeln');
const lintLese = require('../lint-lese');

const ROOT = path.resolve(__dirname, '..', '..');
/** „Weiter“ antippen. Im Testlauf (Zeitraffer, Last) kann die Aufgabe schon von selbst weitergegangen sein; dann ist nichts mehr zu tippen. */
const tapNext = (page) => page.evaluate(() => { const b = document.querySelector('.k4-next'); if (b) b.click(); });
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['lsinfo', 'lsbeleg', 'lsschluss', 'lswort', 'lsfolge', 'lstitel', 'lssorte'];
const TITLES = ['Informationen finden', 'Die Stelle finden', 'Zwischen den Zeilen', 'Wörter erschließen', 'Reihenfolge', 'Überschriften', 'Textsorten'];
const GAME = 'lese-labor';

/** Läuft im Browser: erzwingt Aufgaben einer Fertigkeit und Art (der Text mit den meisten Wörtern: ungünstigster Fall fürs Layout) und merkt sich die gezeigte Aufgabe in window.__ft. */
function FORCE(f) {
  const G = LT.k4.lese;
  if (!G.__o) G.__o = { pool: G.pool, ring: G.ring, make: G.make, build: G.build };
  const O = G.__o;
  window.__ft = null;
  G.make = (it) => { const t = O.make(it); window.__ft = t; return t; };
  G.build = (a, b, c) => { const t = O.build(a, b, c); window.__ft = t; return t; };
  if (!f) { G.pool = O.pool; G.ring = O.ring; return; }
  let best = null, score = -1;
  O.pool(f.skill).forEach((it) => {
    if (f.k && it.k !== f.k) return;
    if (f.id && it.t + '#' + it.q !== f.id) return;
    const tx = G.text(it.t);
    const sc = (tx.words || 0) + (f.short ? -2 * (tx.words || 0) : 0);
    if (sc > score) { best = it; score = sc; }
  });
  G.pool = (s) => (s === f.skill ? [best] : []);
  G.ring = () => [best];
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt', 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function lese(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Lese-Labor: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' | ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-lese.css', 'js/games/klasse4/lese-labor.js', 'js/games/klasse4/lese-tasks.js', 'js/games/klasse4/lese-texte.js', 'js/world3d/islands/leselampe.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(code) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/touch-action/.test(s) === false && /\.css$/.test(f)) bad.push(f + ' touch-action fehlt');
      if (/\.css$/.test(f) && /100vh/.test(s) && !/100dvh/.test(s)) bad.push(f + ' vh ohne dvh');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf|Maedchen|Schueler|Kueche|Baeckerei|Buecherei|Fruehstueck|Waehrend|waehrend|Strasse|Spass|Fussball|gross|Gross)\b/);
      if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(code.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal (ältere Safari-Versionen)');
      if (/\.at\(|replaceAll\(|structuredClone|\?\?=|\|\|=/.test(code)) bad.push(f + ' neue Sprachmittel (.at, replaceAll, structuredClone, ??=): ältere Safari-Versionen');
    }
    const css = read('css/k4-lese.css');
    if (!/safe-area-inset/.test(css)) bad.push('css/k4-lese.css: keine Sicherheitsränder (safe-area)');
    const idx = read('index.html');
    const pos = (p) => idx.indexOf(p);
    const order = ['js/games/klasse4/_k4.js', 'js/games/klasse4/lese-texte.js', 'js/games/klasse4/lese-tasks.js', 'js/games/klasse4/lese-labor.js'].map(pos);
    if (!order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))) bad.push('index.html: Reihenfolge _k4 → Texte → Aufgaben → Oberfläche');
    for (const f of ['lese-texte', 'lese-tasks', 'lese-labor']) if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/leselampe\.js">/.test(idx) || pos('islands/leselampe.js') < pos('islands/zeitmaschine.js') || pos('islands/zeitmaschine.js') < 0) bad.push('index.html: 3D-Leselampe nach zeitmaschine.js');
    if (!/<link rel="stylesheet" href="css\/k4-lese\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    if (!/index\.html/.test(sw) || !/\bfetch\(new Request\('\.\/index\.html'/.test(sw)) bad.push('sw.js: liest index.html nicht (neue Dateien würden nicht gespeichert)');
    if (/lese-texte|lese-tasks|lese-labor|k4-lese|leselampe/.test(sw)) bad.push('sw.js: Dateiliste von Hand (sie kommt aus index.html)');
    const lab = read('js/games/klasse4/lese-labor.js');
    if (/localStorage|sessionStorage|indexedDB/.test(lab)) bad.push('lese-labor.js: eigener Speicher (es gibt keinen eigenen Zustand)');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, touch-action, dvh und Sicherheitsränder im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt, kein eigener Speicher, in index.html eingebunden (Reihenfolge, charset, Stylesheet, 3D nach zeitmaschine.js); sw.js speichert alles, was index.html nennt',
      bad.length === 0, bad.join(' | '));
  });

  /* ======================= Daten ======================= */
  if (only('logik')) await guard('Daten', async () => {
    const { G, LD } = lintLese.load();
    const bad = lintLese.dataCheck(LD, G);
    const texts = LD.TEXTS, nq = texts.reduce((a, t) => a + t.q.length, 0);
    const sorts = {};
    texts.forEach((t) => { sorts[t.sorte] = (sorts[t.sorte] || 0) + 1; });
    const short = texts.filter((t) => t.q.length < 2).map((t) => t.id);
    add(`Texte (${texts.length}: ${JSON.stringify(sorts)}; ${nq} Fragen von Hand): Schema, Länge, Lesezeit unter 2,5 min (lange Texte unter 4,5 min), Aussagen richtig/falsch/steht nicht im Text, Belegstellen, Schlüsselwörter der richtigen Antwort in der Belegstelle, falsche Antworten durch den Text ausgeschlossen, Reime, Rechtschreibung gegen die eigene Wortliste, Faktenblatt im README`,
      bad.length === 0 && texts.length >= 48 && short.length === 0 && Object.keys(sorts).length === 6 && G.ids.length === 7, bad.slice(0, 5).join(' | ') + short.join());
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate((game) => {
      const g = LT.games[game], K = LT.k4, T = K.lese, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, title: g.title, icon: g.icon,
        parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((l) => l.length > 40)] } : null;
      o.shown4 = LT.gameShown(game); o.shown1 = LT.gameShown(game, 'klasse1');
      o.area = LT.shownGamesOfArea('deutsch4').map((x) => x.id);
      o.info = T.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      /* kein Schlüssel doppelt: weder mit einem anderen Lernspiel (jedes Modul mit „ids“) noch mit dem Dojo noch mit den Karten */
      const others = [];
      Object.keys(K).forEach((m) => { if (m !== 'lese' && K[m] && Array.isArray(K[m].ids)) others.push([m, K[m].ids]); });
      o.clash = T.ids.filter((id) => others.some(([, ids]) => ids.includes(id)));
      o.metaGames = T.ids.map((id) => K.skillMeta[id] && K.skillMeta[id].game);
      o.metaClash = Object.keys(K.skillMeta).filter((id) => K.skillMeta[id].game !== game && T.ids.includes(id));
      o.dojoClash = (K.dojo && K.dojo.ids ? K.dojo.ids : []).filter((id) => T.ids.includes(id));
      o.badge = !!(LT.k4s && LT.k4s.badges && LT.k4s.badges.list.some((b) => (b.id || b[0]) === 'leseratte'));
      o.titles = T.SKILLS.map((s) => s.title);
      o.ld = JSON.stringify(K.ld);
      return o;
    }, GAME);
    const d = R.def || {};
    add('Anmeldung: Lese-Labor (deutsch4), Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sieben Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'deutsch4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true && d.title === 'Lese-Labor' && d.icon === '📖'
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && R.area.includes('lese-labor') && R.area.includes('zeitreise'),
      JSON.stringify(R).slice(0, 500));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol für Elternbereich, Missionen, Sammelkarten) und in der Lernrunden-Auswahl; Schlüssel kollidieren mit keinem anderen Lernspiel, dem Dojo oder dem Verzeichnis; Abzeichen „Leseratte“ vorhanden',
      R.info.every((x) => x[1] && x[2]) && IDS.every((k) => R.learn.includes(k)) && R.learn.includes('mal') && R.clash.length === 0 && R.metaClash.length === 0 && R.dojoClash.length === 0
        && R.metaGames.every((x) => x === GAME) && R.badge && R.titles.join() === TITLES.join(),
      JSON.stringify([R.info, R.clash, R.metaClash, R.dojoClash, R.badge, R.titles]));
    const { G, LD } = lintLese.load();
    void G;
    add('Die Texte im Browser sind dieselben wie die geprüften (kein Laufzeit-Unterschied)', (() => { const b = JSON.parse(R.ld); return Object.keys(LD).length > 0 && Object.keys(LD).every((k) => JSON.stringify(b[k]) === JSON.stringify(LD[k])); })(), ''); // nur die Daten des Labors: die Lese-Expedition hängt eigene Listen an

    const alte = await altstaende.check(page, 'lese');
    add(`Gespeicherte Fehlaufgaben früherer Fassungen (${alte.n}) lassen sich weiter aufbauen und haben dieselbe Antwort`, alte.n >= 400 && alte.bad.length === 0, alte.bad.slice(0, 3).join(' | '));
    // Aufgaben im Browser erzeugen, unabhängig in Node prüfen
    const raw = await page.evaluate(`(${props.collect})(LT.k4.lese, 6)`);
    const P = props.analyse(raw, LD);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 100);
    add(`Eigenschaftstests: je Fertigkeit ≥ 100 Aufgaben (${JSON.stringify(P.total)}), Lint, Wiederaufbau aus p, jede falsche Antwort wird abgelehnt, UNABHÄNGIGER Prüfer (eigene Zerlegung, Schlüsselwort-Proben, Textsorten-Merkmale, Reime, Wortliste): richtige Antwort durch die Belegstelle gedeckt, falsche nach dem Text nicht möglich, Verteilung der Antworten, Lesezeit`,
      lowN.length === 0 && P.bad.length === 0, JSON.stringify(lowN) + P.bad.slice(0, 4).join(' | '));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1);
    add('Lesbarkeit und Denkleistung steigen je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1; Textsorten bis Stufe 5, bei den Wörtern zählt das Wort): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0 && P.mono.length === 6, JSON.stringify(bm));

    // Gegenprobe: der Prüfer findet eingebaute Fehler
    const clone = (x) => JSON.parse(JSON.stringify(x));
    const known = checker.loadKnown();
    const sorteUsed = new Set(G.TEXTS.filter((t) => G.sorteOk(t)).map((t) => t.id));
    const base = checker.checkData(LD, { known, sorteUsed });
    const mut = {};
    const tryMut = (name, fn) => {
      const L = clone(LD);
      try { fn(L); } catch (e) { mut[name] = 'Fehler beim Einbau: ' + e.message; return; }
      const r = checker.checkData(L, { known, sorteUsed });
      mut[name] = r.length > base.length;
    };
    const firstPick = (L, id) => { const t = L.TEXTS.find((x) => x.id === id); return t.q.find((q) => Array.isArray(q.o) && q.s === 'info'); };
    tryMut('Schlüsselwort der richtigen Antwort steht nicht in der Belegstelle', (L) => { const q = firstPick(L, 'sach-eisvogel'); q.o[0] = q.o[0].replace(/\|.*$/, '|zzzquark'); });
    tryMut('Belegstelle fehlt im Text', (L) => { const q = firstPick(L, 'sach-eisvogel'); q.b = ['Dieser Satz steht nirgends im Text']; });
    tryMut('falsche Antwort ist nach dem Text möglich (Fehlerwort steht im Text)', (L) => { const q = firstPick(L, 'sach-eisvogel'); q.o[1] = q.o[1].replace(/\|.*$/, '|!fische'); });
    tryMut('Schreibfehler im Text', (L) => { const t = L.TEXTS.find((x) => x.id === 'sach-eisvogel'); t.abs[0][0] = t.abs[0][0].replace('Vogel', 'Vogell'); });
    tryMut('verbotene Schreibweise im Text', (L) => { const t = L.TEXTS.find((x) => x.id === 'sach-eisvogel'); t.abs[0][1] = 'Er ist nur etwa 17 Zentimeter lang und wiegt ungefaehr 40 Gramm.'; });
    tryMut('nur eine Frage zum Text', (L) => { const t = L.TEXTS.find((x) => x.id === 'sach-eisvogel'); t.q = t.q.slice(0, 1); });
    tryMut('Text zu lang zum Lesen (über 2,5 Minuten)', (L) => { const t = L.TEXTS.find((x) => x.id === 'sach-eisvogel'); const s = t.abs[0].join(' '); for (let i = 0; i < 30; i++) t.abs[0].push(s); });
    tryMut('zwei richtige Antworten', (L) => { const q = firstPick(L, 'sach-eisvogel'); q.o[1] = '+' + q.o[1].slice(1); });
    tryMut('Erzählung mit Sachtext-Kennung als Textsorte (Merkmale passen nicht)', (L) => { const t = L.TEXTS.find((x) => x.id === 'erz-kater'); t.sorte = 'sach'; });
    const aus = (L, art) => L.TEXTS.find((x) => x.id === 'sach-limes').aus.find((a) => a[0] === art);
    tryMut('Aussage „steht nicht im Text“, die doch im Text steht', (L) => { const a = aus(L, 'n'); a[1] = 'Die Soldaten gaben Zeichen mit Rauch.'; a[3] = '!rauch'; });
    tryMut('falsche Aussage, die nach dem Text stimmen kann', (L) => { const a = aus(L, 'f'); a[3] = 'rauch'; });
    tryMut('richtige Aussage ohne Beleg an der genannten Stelle', (L) => { aus(L, 'r')[3] = 'zzzquark'; });
    tryMut('langer Text ohne Aussagen', (L) => { delete L.TEXTS.find((x) => x.id === 'sach-limes').aus; });
    tryMut('langer Text mit weniger als 250 Wörtern', (L) => { const t = L.TEXTS.find((x) => x.id === 'sach-limes'); t.abs = t.abs.map((a, i) => (i ? a : a.slice(0, 1))); });
    tryMut('Gedicht ohne Reim', (L) => { const t = L.TEXTS.find((x) => x.sorte === 'gedicht'); if (t.reim) t.reim = [[1, 3]]; else throw new Error('kein Reim im Datensatz'); });
    const miss = Object.entries(mut).filter(([, v]) => v !== true);
    add(`Der unabhängige Prüfer hat Zähne: ${Object.keys(mut).length} eingebaute Fehler in den Daten (Schlüsselwort, Belegstelle, mögliche Falschantwort, Schreibfehler, verbotene Schreibweise, eine Frage, Lesezeit, zwei richtige, falsche Textsorte, Reim) werden alle gefunden`,
      Object.keys(mut).length >= 10 && miss.length === 0, JSON.stringify(miss));
    // Gegenprobe an fertigen Aufgaben: Verteilung, Antwort, Stufe
    const tk = raw.tasks.filter((t) => t.ui === 'pick');
    const longestRight = tk.map((t) => { const sorted = t.opts.slice().sort((a, b) => b.length - a.length); return Object.assign(clone(t), { a: sorted[0], opts: sorted.slice().reverse() }); });
    const balBad = checker.balance(longestRight);
    const swapped = tk.filter((_, i) => i % 7 === 0).map((t) => { const c = clone(t); c.a = t.opts.find((o) => o !== t.a); return c; });
    const swBad = swapped.filter((c) => checker.checkTask(c, LD).length === 0).length;
    const rev = clone(raw);
    rev.tasks.forEach((t) => { t.lv = 9 - t.lv; });
    const revOwn = props.analyse(Object.assign({}, raw, { tasks: raw.tasks.map((t) => Object.assign(clone(t), { lv: 9 - t.lv })) }), LD);
    void rev;
    add('Gegenproben an fertigen Aufgaben: „richtige Antwort immer die längste“ wird als Muster erkannt, eine vertauschte Antwort wird abgelehnt, umgekehrte Stufen (schwer = leicht) verletzen die Lesbarkeitsregel',
      balBad.length > 0 && swapped.length > 100 && swBad === 0 && revOwn.mono.every((m) => m.rho < 0.75), JSON.stringify([balBad.slice(0, 2), swapped.length, swBad, revOwn.mono.map((m) => m.rho)]));

    // Was die Frage verlangt, begrenzt die Stufe: verschobene Stufen werden gemeldet
    const verschoben = (pred, lv) => props.analyse(Object.assign({}, raw, { tasks: raw.tasks.map((t) => (pred(t) ? Object.assign(clone(t), { lv }) : t)) }), LD).bad.filter((b) => /erwartet (höchstens|mindestens)/.test(b)).length;
    const st = [verschoben((t) => t.k === 'sn', 8), verschoben((t) => t.k === 'info' && t.ev.length === 1, 7), verschoben((t) => t.k === 'aussage', 3), verschoben((t) => t.p.t === 'erz-drache', 6), verschoben((t) => t.w === 'Konservendosen', 6), verschoben((t) => t.w === 'Bedacht', 2)];
    const themen = LD.TEXTS.filter((t) => t.zw && t.zw.length < 3 && !LD.THEMA[t.id]).map((t) => t.id);
    add('Stufengrenzen: Textsorten und einfache Informationsfragen über Stufe 5, Aussagen unter 6, Drachengeschichte über 4, leichte Wörter oben und schwere unten werden alle gemeldet', st.every((n) => n > 0) && themen.length === 0, JSON.stringify([st, themen]));
    const mix = await page.evaluate(() => {
      const K = LT.k4, G = K.lese, pick = K.pick, level = K.level, due = K.due, lists = new Set(), o = {};
      K.pick = function (keys, opt) { lists.add(JSON.stringify(keys)); return pick.call(K, keys, opt); };
      K.due = () => null;
      const share = (lv) => { K.level = () => lv; let n = 0, last = null; for (let i = 0; i < 2100; i++) { last = G.gemischt(last); if (last === 'lssorte') n++; } return n / 2100; };
      o.lo = share(5); o.hi = share(7); o.lists = [...lists]; o.all = JSON.stringify(G.ids); o.ring = G.ring('lssorte', 8).length;
      K.pick = pick; K.level = level; K.due = due;
      return o;
    });
    add(`„Gemischt“: Textsorten ab Stufe 6 seltener (${(mix.lo * 100).toFixed(0)} % → ${(mix.hi * 100).toFixed(0)} %), immer aus der ganzen Liste gezogen; einzeln gewählt bleiben sie auf Stufe 8 spielbar (${mix.ring} Fragen)`,
      mix.hi < 0.6 * mix.lo && mix.lists.length === 1 && mix.lists[0] === mix.all && mix.ring > 20, JSON.stringify(mix));

    // Tipps verraten die Lösung nicht; keine Umschreibungen im Text
    const reveal = [], spell = [];
    const BAD_SPELL = /\b(fuer|ueber|Maedchen|Schueler|Schuelerin|Kueche|Baeckerei|Buecherei|Fruehstueck|waehrend|koennen|moechte|zurueck|naechste[nrs]?|gross|Strasse|Spass)\b/;
    const seen = new Set();
    raw.tasks.forEach((t) => {
      const tip = String(t.tip || '').toLowerCase();
      if (t.ui === 'pick' && typeof t.a === 'string' && t.a.length >= 4 && t.k !== 'zw' && tip.indexOf(t.a.toLowerCase().replace(/[.?!]$/, '')) >= 0) { const key = t.skill + t.k + tip; if (!seen.has(key)) { seen.add(key); reveal.push(`${t.skill}${t.lv} ${t.k}: Tipp enthält die Antwort „${t.a}“`); } }
      if (t.ui === 'satz' && t.ev.length && tip.indexOf(t.tx.abs.reduce((a, p) => a.concat(p), [])[t.a[0]].toLowerCase().slice(0, 25)) >= 0) reveal.push(`${t.skill}${t.lv} ${t.k}: Tipp enthält den Beleg-Satz`);
      if (!String(t.tip || '').length || !String(t.rule || '').length) reveal.push(`${t.skill}${t.lv} ${t.k}: Tipp oder Regel fehlt`);
      const txt = [t.q, t.tip, t.rule].concat(t.opts || []).filter((x) => typeof x === 'string').join(' ');
      const m = txt.match(BAD_SPELL);
      if (m && spell.length < 5) spell.push(`${t.skill}${t.lv}: „${m[0]}“`);
      if (/  |“ “|\.\.|,,/.test(txt) && spell.length < 5) spell.push(`${t.skill}${t.lv}: Doppelzeichen in „${txt.slice(0, 60)}“`);
    });
    add('Tipps verraten die Lösung nicht (weder die Antwort noch den Beleg-Satz), jede Aufgabe hat Tipp und Regel, keine Umschreibungen oder Doppelzeichen in Frage, Tipp und Regel', reveal.length === 0 && spell.length === 0, reveal.slice(0, 4).concat(spell).join(' | '));
    // Rechenzeit
    const T = await page.evaluate(() => { const G = LT.k4.lese; let max = 0; for (let i = 0; i < 400; i++) { const id = G.ids[i % 7], lv = 1 + (i % 8), t0 = performance.now(); G.make(G.ring(id, lv)[i % 5]); max = Math.max(max, performance.now() - t0); } return Math.round(max); });
    add('Rechenzeit: eine neue Aufgabe braucht nie über 1 s (400 Aufgaben, längste ' + T + ' ms)', T < 1000, String(T));
    await page.context().close();
  });


  /* ======================= Korrekturen nach dem Prüfbericht (Daten und Erzeuger) ======================= */
  if (only('logik')) await guard('Korrekturen', async () => {
    const { G, LD } = lintLese.load();
    const text = (id) => LD.TEXTS.find((t) => t.id === id);
    const flatText = (id) => text(id).abs.map((a) => a.join(' ')).join(' ');
    const optTexts = (id, i) => text(id).q[i].o.map((o) => o.slice(1).split('|')[0]);
    const nrmw = (x) => String(x).toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
    const bad = [];
    // H1 (erz-schluessel): „Tippe den Satz“ wird nur aus Informationsfragen abgeleitet (bei Schlussfragen stützen mehrere Sätze die Antwort)
    G.items.filter((it) => it.k === 'bel').forEach((it) => { const src = G.itemOf(it.t + '#' + it.from); if (!src || src.k !== 'info') bad.push(`H1 ${it.t}#${it.q} stammt aus ${src && src.k}`); });
    if (!G.items.some((it) => it.k === 'bel')) bad.push('H1: gar keine abgeleitete Satzfrage mehr');
    // H2 (ged-mond): weder die Überschrift noch der Text verraten die Antwort: keine Frage, deren richtige Antwort nur aus Wörtern der Überschrift besteht
    LD.TEXTS.forEach((t) => t.q.forEach((q, i) => {
      if (!Array.isArray(q.o) || q.order || q.s === 'titel' || q.s === 'haupt') return;
      const r = q.o.find((o) => o[0] === '+').slice(1).split('|')[0];
      const w = nrmw(r).match(/[a-z]{4,}/g) || [];
      if (w.length && w.every((x) => nrmw(t.titel).includes(x.slice(0, 5)))) bad.push(`H2 ${t.id}#${i}: Antwort „${r}“ steht in der Überschrift „${t.titel}“`);
    }));
    if (text('ged-mond').q.some((q) => /Tageszeit/.test(q.f))) bad.push('H2: Tageszeit-Frage bei ged-mond');
    // H3 (Blauwal, Eisbär): Frage nennt genau, was der Satz sagt
    const qf = (id, k) => text(id).q.find((q) => q.s === 'beleg' && q.b.join(' ').includes(k)).f;
    if (!/regelmäßig auftauchen/.test(qf('sach-blauwal', 'Deshalb muss er regelmäßig'))) bad.push('H3 Blauwal: Frage');
    if (!/zusätzlich/.test(qf('sach-eisbaer', 'Zusätzlich schützt'))) bad.push('H3 Eisbär: Frage');
    // H4 / H7: keine Falschantwort, die auch stimmen kann
    if (optTexts('ged-regen', 0).some((x) => /Dach/.test(x))) bad.push('H4 ged-regen: „Unter dem Dach“');
    if (optTexts('brief-krank', 2).some((x) => /Mittwoch/.test(x))) bad.push('H7 brief-krank: Mittwoch');
    // H5: bei Anleitungen kommen weder Sachtext noch Beschreibung als falsche Textsorte vor (Namen und Merkmale)
    const S = LD.SORTEN;
    let nAnl = 0;
    G.TEXTS.filter((t) => t.sorte === 'anleit' && G.sorteOk(t)).forEach((t) => {
      for (const q of ['sn', 'sm']) for (let seed = 1; seed <= 25; seed++) {
        const task = G.build('lssorte', q, { t: t.id, q, s: seed }); nAnl++;
        const key = q === 'sn' ? 'name' : 'merk';
        if (task.opts.some((o) => o === S.sach[key] || o === S.beschr[key])) bad.push(`H5 ${t.id} ${q}`);
      }
    });
    if (nAnl < 20) bad.push('H5: zu wenige Anleitungs-Textsorten-Aufgaben ' + nAnl);
    // H6: Kartoffel nur für Deutschland belegt
    if (/in Europa nur wegen/.test(flatText('sach-kartoffel')) || !/In Deutschland wurde sie zuerst nur wegen ihrer hübschen Blüten/.test(flatText('sach-kartoffel'))) bad.push('H6 Kartoffel');
    // M3 / niedrige Befunde
    if (!/Buntstifte, eine Schere, einen Locher/.test(flatText('anl-lesezeichen'))) bad.push('M3 Lesezeichen ohne Schere in der Liste');
    if (/Erde und Heu/.test(flatText('sach-murmeltier'))) bad.push('Murmeltier: Erde und Heu');
    if (optTexts('sach-murmeltier', 3).some((x) => /nichts getrunken/.test(x))) bad.push('Murmeltier: „nichts getrunken“');
    if (/voller Schlamm, Laub und Zweigen/.test(JSON.stringify(text('sach-biber')))) bad.push('Biber: „Zweigen“');
    if (/niemals stillstehen/.test(JSON.stringify(text('ged-fluss'))) || !/weiterfließen/.test(flatText('ged-fluss'))) bad.push('ged-fluss: Zeile');
    // Tipp-Wortlaut
    const tipWort = G.build('lswort', 'wort', { t: 'sach-eisvogel', q: '5', s: 1 }).tip;
    if (/unterstrichen/.test(tipWort) || !/markierten Wort/.test(tipWort)) bad.push('Tipp Wortfrage: ' + tipWort);
    // M1: Rang der richtigen Antwort nach Länge (0 = längste) je Fertigkeit höchstens 45 %, mindestens 5 %; der Prüfer erkennt das Muster „fast immer die zweitlängste“
    const rankTasks = [];
    G.items.forEach((it) => { if (it.ui !== 'pick' || it.k === 'sn' || it.k === 'sm') return; for (let seed = 1; seed <= 2; seed++) rankTasks.push(G.build(it.skill, it.k, { t: it.t, q: it.q, s: seed })); });
    const rk = (t) => t.opts.filter((o) => o.length > t.a.length).length + t.opts.filter((o) => o !== t.a && o.length === t.a.length).length / 2;
    const share = {};
    rankTasks.filter((t) => t.opts.length === 4).forEach((t) => { const r = Math.min(3, Math.round(rk(t) + 0.01)); (share[t.skill] = share[t.skill] || [0, 0, 0, 0, 0])[r]++; share[t.skill][4]++; });
    Object.keys(share).forEach((sk) => {
      if (share[sk][4] < 30) return;
      for (let r = 0; r < 4; r++) { const f = share[sk][r] / share[sk][4]; if (f > 0.45 || f < 0.05) bad.push(`M1 ${sk}: Rang ${r + 1} ${(f * 100).toFixed(0)} %`); }
    });
    const second = rankTasks.filter((t) => t.opts.length === 4 && t.skill === 'lsschluss').map((t) => { const sorted = t.opts.slice().sort((a, b) => b.length - a.length); const c = JSON.parse(JSON.stringify(t)); c.a = sorted[1]; return c; });
    const sb = checker.balance(second);
    if (!sb.some((m) => /längste/.test(m))) bad.push('M1: der Prüfer erkennt „immer die zweitlängste“ nicht: ' + sb.join('|'));
    add('Korrekturen nach dem Prüfbericht (Daten): abgeleitete Satzfragen nur aus Informationsfragen, keine Antwort in der Überschrift, Fragen eindeutig (Blauwal, Eisbär), keine zweite richtige Falschantwort (ged-regen, brief-krank, Kartoffel), keine Sachtext/Beschreibung-Falschantworten bei Anleitungen, Lesezeichen-Materialliste, Murmeltier, Biber, ged-fluss, Tipp „markierten Wort“, Längenmuster der Antworten (Rang je Fertigkeit 5 bis 45 %)',
      bad.length === 0 && rankTasks.length > 300, bad.slice(0, 5).join(' | '));

    // M2: Folgefragen zum selben Text verraten sich nicht (im Browser: die echte Auswahl der nächsten Frage)
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const M2 = await page.evaluate(() => {
      const G = LT.k4.lese, K = LT.k4, out = { pairs: 0, viol: [], follow: 0 };
      const lvl = K.level;
      const items = G.items.filter((it) => it.k !== 'sn' && it.k !== 'sm' && it.k !== 'zw');
      items.forEach((a) => items.forEach((b) => {
        if (a === b || a.t !== b.t || !G.reveals(a, b) || a.k === 'bel' || b.k === 'bel') return;
        out.pairs++;
        K.level = () => b.lv;
        const R = { recent: [], recentTexts: [a.t], asked: [a.t + '#' + a.q], cur: { t: a.t, n: 1 }, step: 0 };
        for (let i = 0; i < 25; i++) {
          let t; try { t = G.nextTask(R, b.skill, false); } catch (e) { out.viol.push('Fehler ' + e.message); break; }
          if (t.p.t === a.t) { out.follow++; if (t.p.q === b.q) out.viol.push(a.t + '#' + a.q + ' → ' + b.q); }
          R.recent = [];
        }
        K.level = lvl;
      }));
      K.level = lvl;
      return out;
    });
    add(`Folgefragen verraten sich nicht (${M2.pairs} Paare, bei denen die frühere Frage, ihre Antworten oder Schritte die Antwort der späteren enthalten; ${M2.follow} Folgefragen gezogen): die echte Auswahl der nächsten Frage liefert die spätere nie`,
      M2.pairs >= 15 && M2.follow > 50 && M2.viol.length === 0, JSON.stringify(M2.viol.slice(0, 3)) + ' ' + M2.pairs + '/' + M2.follow);
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'lsinfo');
    await page.waitForSelector('.ls-q');
    await page.waitForTimeout(250);
  };
  /** Richtige oder falsche Antwort durch Antippen der Oberfläche geben (Antwort wählen, Satz antippen + „Prüfen“, Schritte antippen + „Prüfen“). */
  const ANSWER = (page, right) => page.evaluate(async (ok) => {
    const t = window.__ft, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    if (t.ui === 'pick') {
      const bs = $$('.ls-opt');
      const o = ok ? bs.find((x) => x.dataset.opt === t.a) : bs.find((x) => x.dataset.opt !== t.a && !x.disabled && !x.classList.contains('is-out'));
      if (!o) return 'keine falsche Antwort mehr';
      click(o);
    } else if (t.ui === 'satz') {
      const us = $$('.ls-u');
      const i = ok ? t.a[0] : us.findIndex((u, k) => !t.a.includes(k) && !u.disabled);
      if (i < 0) return 'keine falsche Antwort mehr';
      click(us[i]);
      await wait(30);
      click($('.ls-go'));
    } else {
      for (let k = 0; k < 8 && $('.ls-slot .ls-step'); k++) { click($('.ls-slot .ls-step')); await wait(10); }
      const seq = ok ? t.a : t.a.slice().reverse();
      for (const s of seq) {
        const b = $$('.ls-pool .ls-step').find((x) => x.dataset.step === s);
        if (!b) return 'Schritt fehlt: ' + s;
        click(b);
        await wait(10);
      }
      await wait(30);
      click($('.ls-go'));
    }
    return t.ui;
  }, right);
  const KINDS = [['lsinfo', 'info', 'pick'], ['lsinfo', 'aussage', 'pick'], ['lsbeleg', 'beleg', 'satz'], ['lsbeleg', 'bel', 'satz'], ['lsschluss', 'schluss', 'pick'], ['lswort', 'wort', 'pick'], ['lsfolge', 'folge', 'order'],
    ['lstitel', 'titel', 'pick'], ['lstitel', 'haupt', 'pick'], ['lstitel', 'zw', 'pick'], ['lssorte', 'sn', 'pick'], ['lssorte', 'sm', 'pick']];
  if (only('spielen')) await guard('Spielen', async () => {
    const bad = [];
    for (const [skill, k, ui] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      const nm = `${skill}/${k}/${ui}`;
      try {
        // Fall 1: gleich richtig
        await START(page, { skill, k });
        const t1 = await page.evaluate(() => ({ ui: window.__ft.ui, k: window.__ft.k, count: (document.querySelector('.ls-count') || {}).textContent }));
        if (t1.k !== k || t1.ui !== ui) bad.push(nm + ' erzwungene Art ' + JSON.stringify(t1));
        if (t1.count !== 'Aufgabe 1 von 8') bad.push(nm + ' Anfang ' + JSON.stringify(t1));
        const pre = await page.evaluate(() => ({ ok: !!document.querySelector('.k4-fb.is-ok'), tip: !!document.querySelector('.k4-fb.is-tip'), hint: document.querySelectorAll('.ls-p.is-hint').length, ev: document.querySelectorAll('.is-ev').length, sel: document.querySelectorAll('.ls-u.is-sel').length }));
        if (pre.ok || pre.tip || pre.hint || pre.ev || pre.sel) bad.push(nm + ' Anfang unsauber ' + JSON.stringify(pre));
        await ANSWER(page, true);
        const fb1 = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/Richtig/.test(fb1)) bad.push(nm + ' keine Bestätigung ' + fb1.slice(0, 50));
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 15000 }).catch(() => tapNext(page));
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 8000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(nm + ' richtig: ' + JSON.stringify(r1));
        // Fall 2: falsch → Tipp mit markiertem Absatz (ohne „Weiter“), nochmal falsch → Lösung mit Belegstelle + „Weiter“, Fehler gemerkt
        await page.waitForFunction(() => document.querySelector('.ls-q') && !document.querySelector('.k4-fb.is-ok') && !document.querySelector('.k4-next') && /Aufgabe 2 von 8/.test((document.querySelector('.ls-count') || {}).textContent || ''), null, { timeout: 8000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__ft.tip, a: window.__ft.a, ui: window.__ft.ui, k: window.__ft.k, evp: window.__ft.evp, ev: window.__ft.ev, rule: window.__ft.rule, tx: window.__ft.tx.abs.reduce((a, p) => a.concat(p), []) }));
        await ANSWER(page, false);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, hint: document.querySelectorAll('.ls-p.is-hint').length, focus: document.querySelectorAll('.ls-p.is-focus').length, ev: document.querySelectorAll('.is-ev').length, next: !!document.querySelector('.k4-next') }));
        if (!/So geht’s/.test(tip.fb) || !tip.fb.includes(t2.tip.slice(0, 20))) bad.push(nm + ' Tipp fehlt/abweichend: ' + tip.fb.slice(0, 60));
        if (t2.k !== 'zw' && tip.hint !== t2.evp.length) bad.push(nm + ' markierte Absätze ' + tip.hint + ' statt ' + t2.evp.length);
        if (t2.k !== 'zw' && t2.evp.length && !new RegExp('Schau in (Absatz|Strophe|die (Absätze|Strophen)) ').test(tip.fb)) bad.push(nm + ' Tipp nennt den Absatz nicht: ' + tip.fb.slice(0, 80));
        if (tip.ev) bad.push(nm + ' Belegstelle schon nach dem ersten Fehler gezeigt');
        if (tip.next) bad.push(nm + ' „Weiter“ schon nach dem ersten Fehler');
        if (t2.ui === 'pick' && t2.k !== 'zw' && t2.a.length >= 6 && tip.fb.toLowerCase().indexOf(t2.a.toLowerCase()) >= 0) bad.push(nm + ' Tipp verrät die Antwort');
        await page.waitForTimeout(200);
        const second = await ANSWER(page, false);
        if (second === 'keine falsche Antwort mehr') {
          await ANSWER(page, true);
          await page.waitForSelector('.k4-next', { timeout: 8000 });
        } else {
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), ev: document.querySelectorAll('.ls-u.is-ev').length, ord: document.querySelectorAll('.ls-ord').length,
            right: !!document.querySelector('.ls-opt.is-right, .ls-u.is-ev, .ls-slot .ls-step, .ls-p.is-hint') }));
          const wantEv = ['info', 'aussage', 'beleg', 'bel', 'schluss', 'wort', 'folge'].includes(t2.k) ? t2.ev.length : 0;
          if (!/Die Lösung/.test(miss.fb) || !miss.next || !miss.right) bad.push(nm + ' Lösung/Weiter fehlt: ' + JSON.stringify(miss).slice(0, 120));
          if (miss.ev !== wantEv) bad.push(nm + ' Belegsätze ' + miss.ev + ' statt ' + wantEv);
          if (t2.k === 'folge' && miss.ord !== t2.ev.length) bad.push(nm + ' Nummern an den Belegsätzen ' + miss.ord);
          if (!miss.fb.includes(t2.rule.slice(0, 15))) bad.push(nm + ' Regel fehlt in der Lösung');
        }
        await page.waitForSelector('.k4-next', { timeout: 8000 });
        await tapNext(page);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 8000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(nm + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(nm + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Durchspielen je Art (' + KINDS.length + ' Fälle: Antwort wählen, Satz im Text antippen mit „Prüfen“, Schritte ordnen – Information, Belegsatz, Schluss, Wort, Reihenfolge, Titel, Hauptaussage, Zwischenüberschrift, Textsorte und Merkmal): richtig zählt auf Anhieb; falsch → Tipp mit markiertem Absatz („Schau in Absatz …“), ohne Lösung und ohne „Weiter“; nochmal falsch → Lösung mit Belegsätzen und Regel + „Weiter“; Fehler ist gezählt und für morgen vorgemerkt',
      bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  /* [Beruhigungszeit] Nach dem Aufbau einer Aufgabe nimmt der Eingabebereich kurz keine Berührung an (Doppeltippen auf die Vorgängerantwort), danach schon */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'lsinfo', k: 'info' });
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.ls-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.ls-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st1 || st1.cls || st1.pe === 'none') bad.push('Eingabebereich bleibt nach der Beruhigungszeit gesperrt: ' + JSON.stringify(st1));
    add('Beruhigungszeit: direkt nach dem Aufbau einer Aufgabe nimmt der Eingabebereich keine Berührung an (Doppeltippen), nach 0,7 s schon', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Anfang oben] Nach dem Aufgabenwechsel steht die Bühne wieder ganz oben (auch wenn die vorige Aufgabe nach unten gescrollt war) und die Frage ist sichtbar */
  if (only('spielen')) await guard('Anfang oben', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 375, height: 667 } });
    await START(page, { skill: 'lsschluss', k: 'schluss' });
    const bad = [];
    await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; });
    const sc = await page.evaluate(() => document.querySelector('.stage').scrollTop);
    await ANSWER(page, true);
    const next2 = () => page.waitForFunction(() => /Aufgabe 2 von 8/.test((document.querySelector('.ls-count') || {}).textContent || ''), null, { timeout: 8000 });
    await page.waitForFunction(() => /Aufgabe 2 von 8/.test((document.querySelector('.ls-count') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => tapNext(page));
    await next2();
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const st = document.querySelector('.stage'), q = document.querySelector('.ls-chip'); return { top: st.scrollTop, qTop: q.getBoundingClientRect().top, stTop: st.getBoundingClientRect().top, text: document.querySelector('.ls-text').scrollTop }; });
    if (r.top !== 0) bad.push('Bühne nicht oben: ' + r.top + ' (vorher ' + sc + ')');
    if (r.qTop < r.stTop - 1) bad.push('Kopf oben abgeschnitten: ' + JSON.stringify(r));
    add('Nach dem Aufgabenwechsel steht die Bühne ganz oben und der Kopf der Aufgabe ist sichtbar (375×667, vorher nach unten gescrollt)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Tipp-Wortlaut] „Absätze 1, 2 und 3“ statt „1 und 2 und 3“; bei einem Text mit nur einem Absatz kein „Schau in Absatz 1“ */
  if (only('spielen')) await guard('Tipp-Wortlaut', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    const bad = [];
    const tipOf = async (skill, id) => {
      await START(page, { skill, id });
      await ANSWER(page, false);
      await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
      return page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, evp: window.__ft.evp, tid: window.__ft.p.t }));
    };
    const a = await tipOf('lsfolge', 'erz-neu#2');
    if (a.evp.length !== 3 || !/Schau in die Absätze 1, 2 und 3\./.test(a.fb) || /1 und 2 und 3/.test(a.fb)) bad.push('Liste: ' + a.fb.slice(-60));
    await page.evaluate(`(${FORCE})(null)`);
    const b = await tipOf('lsinfo', 'erz-schluessel#0');
    if (b.tid !== 'erz-schluessel' || /Schau in Absatz|Schau in die Absätze/.test(b.fb) || !/So geht’s/.test(b.fb)) bad.push('ein Absatz: ' + b.fb.slice(-70));
    await page.evaluate(`(${FORCE})(null)`);
    const c = await tipOf('lsinfo', 'sach-biber#0');
    if (!/Schau in Absatz 2\./.test(c.fb) || /unterstrichen/.test(c.fb)) bad.push('ein Absatz im Text mit mehreren: ' + c.fb.slice(-70));
    add('Tipp nennt die Absätze mit Komma und „und“ („Absätze 1, 2 und 3“), bei einem Text mit einem einzigen Absatz entfällt „Schau in Absatz 1“, bei mehreren Absätzen steht die Nummer', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Seitenspalte] Querformat 667×320: Frage und Antworten scrollen für sich; der Rand „▾ weiter unten“ zeigt, dass unten noch etwas kommt (wie beim Text) */
  if (only('spielen')) await guard('Seitenspalte', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 667, height: 320 } });
    await START(page, { skill: 'lsinfo', k: 'info' });
    const r = await page.evaluate(async () => {
      const wait = (ms) => new Promise((x) => setTimeout(x, ms));
      const side = document.querySelector('.ls-side'), o = {};
      const shown = () => getComputedStyle(side.querySelector('.ls-more')).display !== 'none';
      o.scrolls = side.scrollHeight > side.clientHeight + 20 && getComputedStyle(side).overflowY === 'auto';
      o.cls0 = side.classList.contains('has-more'); o.shown0 = shown();
      side.scrollTop = side.scrollHeight;
      await wait(150);
      o.cls1 = side.classList.contains('has-more'); o.shown1 = shown();
      side.scrollTop = 0;
      await wait(150);
      o.cls2 = side.classList.contains('has-more');
      return o;
    });
    add('Seitenspalte bei 667×320: scrollt für sich, der Rand „▾ weiter unten“ erscheint, solange unten etwas verborgen ist, und verschwindet am Ende', r.scrolls && r.cls0 && r.shown0 && !r.cls1 && !r.shown1 && r.cls2, JSON.stringify(r));
    await page.context().close();
  });

  /* [Textrahmen] langer Text: eigener Scroll, Rand „weiter unten“ erscheint nur, solange unten etwas verborgen ist; Tipp springt zum Absatz */
  if (only('spielen')) await guard('Textrahmen', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 375, height: 667 } });
    await START(page, { skill: 'lsinfo', k: 'info' });
    const r = await page.evaluate(async () => {
      const wait = (ms) => new Promise((x) => setTimeout(x, ms));
      const b = document.querySelector('.ls-text'), o = {};
      o.long = b.scrollHeight > b.clientHeight + 20;
      o.more0 = b.classList.contains('has-more');
      o.moreShown = getComputedStyle(b.querySelector('.ls-more')).display !== 'none';
      b.scrollTop = b.scrollHeight;
      await wait(120);
      o.top = b.scrollTop > 0;
      o.more1 = b.classList.contains('has-more');
      b.scrollTop = 0;
      await wait(120);
      o.more2 = b.classList.contains('has-more');
      o.fs = parseFloat(getComputedStyle(b.querySelector('.ls-p')).fontSize);
      o.touch = getComputedStyle(b).touchAction;
      return o;
    });
    add('Textrahmen: langer Text scrollt im eigenen Rahmen, der Rand „▾ weiter unten“ erscheint nur, solange unten etwas verborgen ist; Schrift ≥ 16 px', r.long && r.more0 && r.moreShown && r.top && !r.more1 && r.more2 && r.fs >= 16, JSON.stringify(r));
    // Tipp: der Text springt zum markierten Absatz (ein Absatz weiter hinten)
    const bad = [];
    await page.evaluate(`(${FORCE})(${JSON.stringify({ skill: 'lsschluss', k: 'schluss' })})`);
    const cand = await page.evaluate(() => { const G = LT.k4.lese; const l = G.__o.pool('lsschluss').filter((it) => { const t = G.__o.make(it); return t.evp.length && t.evp[0] >= 2; }); return l.length ? [l[0].t, l[0].q] : null; });
    if (cand) {
      await page.evaluate(([tid, q]) => { const G = LT.k4.lese, it = G.__o.pool('lsschluss').find((x) => x.t === tid && x.q === q); G.pool = (s) => (s === 'lsschluss' ? [it] : []); G.ring = () => [it]; }, cand);
      await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
      await page.waitForSelector('.k4-skill');
      await page.evaluate(() => document.querySelector('.k4-skill[data-skill="lsschluss"]').click());
      await page.waitForSelector('.ls-q');
      await page.waitForTimeout(300);
      await ANSWER(page, false);
      await page.waitForSelector('.k4-fb.is-tip');
      await page.waitForTimeout(200);
      const j = await page.evaluate(() => { const b = document.querySelector('.ls-text'), h = document.querySelector('.ls-p.is-hint'), hb = h.getBoundingClientRect(), bb = b.getBoundingClientRect(); return { top: b.scrollTop, inside: hb.top >= bb.top - 2 && hb.top < bb.bottom - 20 }; });
      if (!(j.top > 0 && j.inside)) bad.push('Tipp springt nicht zum Absatz ' + JSON.stringify(j));
    } else bad.push('keine Frage mit Beleg im dritten Absatz gefunden');
    add('Tipp nach dem ersten Fehler: der Text springt zum markierten Absatz (er liegt im sichtbaren Teil des Rahmens)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    // Fehlaufgabe von gestern: kommt zuerst wieder, mit Hinweis
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const G = LT.k4.lese, t = G.make(G.ring('lsinfo', 4)[2]);
      LT.progress.profile.k4.skills.lsinfo = { lv: 4, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 4 };
      window.__rt = { q: t.q, a: t.a, opts: t.opts, t: t.p.t };
    });
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="lsinfo"]');
    await page.waitForSelector('.ls-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.ls-q').textContent, want: window.__rt.q,
      opts: [...document.querySelectorAll('.ls-opt')].map((n) => n.textContent).sort().join('|'), wantOpts: window.__rt.opts.slice().sort().join('|'), title: (document.querySelector('.ls-title') || {}).textContent }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“), mit demselben Text, derselben Frage und denselben Antworten', r.review && r.q === r.want && r.opts === r.wantOpts, JSON.stringify(r));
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
    await page.waitForSelector('.ls-q');
    const skills = new Set(), texts = new Set();
    let n = 0;
    for (let i = 0; i < 160; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), c: (document.querySelector('.ls-count') || {}).textContent || '', cls: (document.querySelector('.ls-wrap') || { className: '' }).className, name: (document.querySelector('.k4-chip-name') || {}).textContent || '', t: window.__ft && window.__ft.p && window.__ft.p.t }));
      if (s.st.ended) break;
      if (s.name) skills.add(s.name);
      if (s.c) n = Math.max(n, Number((s.c.match(/Aufgabe (\d+)/) || [0, 0])[1]));
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    texts.add(1);
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('lese-labor'), items: Object.keys((LT.progress.profile.items || {})['lese-labor'] || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Aufgaben, der Kopf zählt „Aufgabe 1 bis 8 von 8“, Fertigkeiten bekommen Stand, mindestens drei verschiedene Fertigkeiten kommen vor',
      end.ended && end.rec.rounds === 1 && n === 8 && skills.size >= 3 && end.skills.filter((k) => IDS.includes(k)).length >= 3, JSON.stringify([[...skills], n, end]));
    await page.context().close();
  });

  /* [Folgefragen] Zu einem Text kommen höchstens drei Fragen hintereinander; dabei bleibt der Text, und Fragen verraten sich nicht gegenseitig */
  if (only('spielen')) await guard('Folgefragen', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(`(${FORCE})(null)`); // nur mitschreiben, welche Aufgabe gezeigt wird
    await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-mix');
    await page.click('.k4-mix');
    await page.waitForSelector('.ls-q');
    const seq = [];
    for (let i = 0; i < 160; i++) {
      const s = await page.evaluate(() => ({ ended: LT.test.state().ended, hasSolver: LT.test.state().hasSolver, t: (window.__ft && window.__ft.p) ? window.__ft.p.t + '#' + window.__ft.p.q : '', title: (document.querySelector('.ls-title') || {}).textContent || '' }));
      if (s.ended) break;
      if (s.t && (!seq.length || seq[seq.length - 1] !== s.t)) seq.push(s.t);
      if (s.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(120);
    }
    const run = {};
    let maxRun = 0, cur = '', len = 0, dup = 0;
    seq.forEach((x) => { const tid = x.split('#')[0]; if (tid === cur) len++; else { cur = tid; len = 1; } maxRun = Math.max(maxRun, len); run[x] = (run[x] || 0) + 1; if (run[x] > 1) dup++; });
    add('Folgefragen: zu einem Text kommen höchstens drei Fragen hintereinander, dieselbe Frage kommt in einer Runde nicht zweimal', maxRun <= 3 && dup === 0 && seq.length >= 6, JSON.stringify([seq, maxRun, dup]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate((g) => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.ls-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.ls-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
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
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('deutsch4'); });
    await page.waitForSelector('.game-card');
    await page.waitForTimeout(300);
    const R = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.game-card')].map((n) => n.getAttribute('aria-label')),
      small: Math.min(...[...document.querySelectorAll('.game-card')].map((n) => n.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth <= innerWidth + 1 }));
    add('2D-Insel „Sprach-Werkstatt“: zeigt das Lese-Labor neben den anderen Spielen (Lernstufe Klasse 4), Tippfläche ≥ 44 px, kein seitliches Scrollen', R.cards.includes('Lese-Labor') && R.small >= 44 && R.sw, JSON.stringify(R));
    await page.evaluate(() => { [...document.querySelectorAll('.game-card')].find((n) => n.getAttribute('aria-label') === 'Lese-Labor').click(); });
    await page.waitForSelector('.k4-skill, .k4-mix, .intro, .preview', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(400);
    const g = await page.evaluate(() => ({ game: LT.engine.current && LT.engine.current.id, pick: !!document.querySelector('.k4-mix') }));
    add('Die Spielkarte startet das Lese-Labor (Auswahl der Fertigkeit erscheint)', g.game === 'lese-labor' && g.pick, JSON.stringify(g));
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
      return { has: !!isl, lampe: names.filter((n) => n === 'leselampe').length, bank: names.filter((n) => n === 'satzwerkstatt').length, zeit: names.filter((n) => n === 'zeitmaschine').length, frames: LT.w3d.stats.frames };
    });
    /* [Leselampe frei] Kein anderes Wahrzeichen der Insel (Buch, Lupe, Häuschen, Würfel, Stift, Zeitmaschine, Werkbank, Bäume …) wird von der Leselampe überdeckt: Grundflächen (x, z) dürfen sich nicht schneiden */
    const O = await page.evaluate(() => {
      const isl = LT.w3d.islands.deutsch4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE, rows = [];
      if (!root || !root.children || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      root.children.forEach((c, i) => { const b = new THREE.Box3().setFromObject(c); if (b.isEmpty()) return; const sz = b.getSize(new THREE.Vector3()); rows.push({ n: c.name || ('#' + i), x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: b.min.y, y1: b.max.y, w: sz.x, d: sz.z }); });
      return { rows };
    });
    const me = O.rows && O.rows.find((r) => r.n === 'leselampe');
    const BIG = ['wiese', 'beschriftung', 'merged', 'beweglich', 'boden', 'insel', 'gras'];
    const hits = me ? O.rows.filter((r) => r !== me && !BIG.includes(r.n) && r.w < 8 && r.d < 8 && r.x0 < me.x1 - 0.05 && r.x1 > me.x0 + 0.05 && r.z0 < me.z1 - 0.05 && r.z1 > me.z0 + 0.05 && r.y0 < me.y1 && r.y1 > me.y0).map((r) => r.n + ' ' + [r.x0, r.x1, r.z0, r.z1].map((v) => v.toFixed(1)).join('/')) : ['keine Leselampe ' + JSON.stringify(O).slice(0, 300)];
    /* Die meisten Wahrzeichen sind zu einem Gitter zusammengefasst („merged“): deshalb zusätzlich die Eckpunkte aller anderen Gitter – über der Standfläche der Leselampe (mehr als 15 cm, das Gras zählt nicht) darf im Grundriss (plus 10 cm) keiner liegen */
    const V = await page.evaluate(() => {
      const isl = LT.w3d.islands.deutsch4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE;
      if (!root || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      const me = root.children.find((c) => c.name === 'leselampe');
      if (!me) return { err: 'keine Leselampe' };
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
    add('3D-Insel „Sprach-Werkstatt“: über der Standfläche der Leselampe liegt kein Eckpunkt eines anderen Wahrzeichens (auch nicht im zusammengefassten Gitter)', !V.err && vhits.length === 0 && (V.out || []).some(([, , tot]) => tot > 500), JSON.stringify(V).slice(0, 300) + vhits.join('; '));
    add('3D-Insel „Sprach-Werkstatt“: die Leselampe überdeckt kein anderes Wahrzeichen (Grundflächen frei)', hits.length === 0,
      hits.join('; ') + ' || Leselampe ' + (me ? [me.x0, me.x1, me.z0, me.z1].map((v) => v.toFixed(1)).join('/') : '?') + ' alle: ' + (O.rows || []).map((r) => r.n + ':' + [r.x0, r.x1, r.z0, r.z1].map((v) => Math.round(v * 10) / 10).join('/')).join(' '));
    const size = me ? Math.max(me.w, me.d) : 99;
    add('3D-Insel „Sprach-Werkstatt“: die Leselampe steht auf der Insel (ein einziges Wahrzeichen, klein: Grundfläche unter 2,2; Werkbank und Zeitmaschine bleiben), Bilder laufen, keine Fehler',
      started === true && R.has && R.lampe === 1 && R.bank === 1 && R.zeit === 1 && size < 2.2 && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0, size]) + errs.join(' | '));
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
    const resetScroll = () => { stage().scrollTop = 0; $$('.ls-side').forEach((s) => { s.scrollTop = 0; }); };
    /* Bedienelement: groß genug und durch Scrollen (Bühne, Spalte rechts, Textrahmen) vollständig ins Bild zu bringen, nicht unter Flo */
    const reachable = (n, label) => {
      if (!n) { bad.push(label + ' fehlt'); return; }
      chk(n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5, label + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight);
      const sb = R(stage());
      let okPos = false, last = '';
      for (const mode of ['nearest', 'center']) {
        resetScroll();
        n.scrollIntoView({ block: mode });
        const r = R(n);
        if (inV(r) && r.top >= sb.top - 1 && r.bottom <= sb.bottom + 1 && !floHit(n)) { okPos = true; break; }
        last = (inV(r) ? 'unter Flo oder aus der Bühne ' : 'nicht im Bild ') + box(n);
      }
      resetScroll();
      chk(okPos, label + ' ' + last);
    };
    const part = (sel, label) => { $$(sel).forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' ' + i); }); };
    const inBox = (sel, label) => $$(sel).forEach((n, i) => chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + i + ' Text ragt heraus ' + n.scrollWidth + '>' + n.clientWidth));
    const check = async (label) => {
      resetScroll(); await wait(60);
      const q = $('.ls-q'), sb = R(stage()), tb = $('.ls-text');
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(tb && R(tb).left >= -1 && R(tb).right <= W + 1, label + ': Text seitlich ' + (tb && box(tb)));
      chk(tb && R(tb).top >= sb.top - 1, label + ': Text oben abgeschnitten ' + (tb && box(tb)) + ' Bühne ' + Math.round(sb.top));
      chk(tb && tb.clientHeight >= 140, label + ': Textrahmen zu niedrig ' + (tb && tb.clientHeight));
      chk(tb && tb.scrollWidth <= tb.clientWidth + 1, label + ': Text ragt seitlich heraus');
      chk(tb && /auto|scroll/.test(getComputedStyle(tb).overflowY), label + ': Textrahmen scrollt nicht');
      $$('.ls-p, .ls-u, .ls-opt, .ls-step, .ls-q').forEach((n, i) => { const fs = parseFloat(getComputedStyle(n).fontSize); if (n.offsetWidth > 0 && fs < 15.9) bad.push(label + ': Schrift ' + n.className + ' ' + i + ' nur ' + fs + ' px'); });
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.ls-opt, .ls-step, .ls-go, .k4-next', label);
      $$('.ls-text.is-pick .ls-u').forEach((u, i) => chk(u.offsetHeight >= 43.5, label + ': Satzfeld ' + i + ' zu niedrig ' + u.offsetHeight));
      inBox('.ls-opt, .ls-step, .ls-q, .ls-ask, .ls-chip', label);
      $$('.ls-opts, .ls-slots, .ls-pool, .ls-chip, .k4-fb, .ls-note, .ls-ask, .ls-side').forEach((n, i) => { if (n.offsetWidth > 0) { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': ' + n.className + ' ' + i + ' seitlich ' + box(n)); } });
      noHScroll(label); infinite($('.ls-wrap'), label);
      resetScroll();
    };
  `;
  const SHOTS = process.env.LESE_SHOTS || '';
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
      for (const [skill, k, ui] of KINDS) {
        const label = `${skill}/${k}/${ui}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, k })})`);
          await page.evaluate((g) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.ls-q');
          await page.waitForTimeout(300);
          await run(label, `await check('${label}');`);
          await shot(label.replace(/\//g, '-') + '-1');
          if (ui === 'satz') {
            // ein Satz angetippt: „Prüfen“ wird frei, der Satz ist markiert
            await page.evaluate(() => { document.querySelector('.ls-u').click(); });
            await run(label + ' Satz an', `await check('${label} Satz an'); chk(!$('.ls-go').disabled, 'Prüfen nicht freigegeben'); reachable($('.ls-go'), 'Prüfen'); chk($('.ls-u.is-sel'), 'kein markierter Satz');`);
            await page.evaluate(() => { document.querySelector('.ls-u').click(); });
          }
          // falsch → Tipp → Lösung
          await ANSWER(page, false);
          await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
          await run(label + ' nach Tipp', `await wait(600); await check('${label} Tipp'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); reachable($('.ls-opt:not(:disabled), .ls-step:not(:disabled), .ls-text.is-pick .ls-u:not(:disabled)'), 'Bedienung nach Tipp'); fb.scrollIntoView({block:'nearest'}); chk((R(fb).bottom <= H + 1 && R(fb).top >= -1) || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb)); chk(!floHit(fb), 'Tipp liegt unter Flo ' + box(fb)); resetScroll();`);
          if (SHOTS) await page.evaluate(() => { const f = document.querySelector('.k4-fb'); if (f) f.scrollIntoView({ block: 'nearest' }); });
          await shot(label.replace(/\//g, '-') + '-2tip');
          await page.waitForTimeout(250);
          const second = await ANSWER(page, false);
          let auto = false;
          if (second === 'keine falsche Antwort mehr') {
            auto = true;
            await page.evaluate(() => { LT.config.speed = 1; });
            await ANSWER(page, true);
            await page.waitForSelector('.k4-next', { timeout: 8000 });
          } else await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          await run(label + ' nach Lösung', `await wait(${auto ? 100 : 700}); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          if (SHOTS) await page.evaluate(() => { const f = document.querySelector('.k4-fb'); if (f) f.scrollIntoView({ block: 'nearest' }); });
          await shot(label.replace(/\//g, '-') + '-3lsg');
          if (auto) await page.evaluate(() => { LT.config.speed = 0.02; });
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Lese-Labor (Auswahl; ${KINDS.length} Aufgabenarten – Antwort wählen, Satz antippen, Schritte ordnen – je am Anfang, nach dem Tipp und nach der Lösung, jeweils mit dem längsten Text): alles im Bild oder per Scrollen erreichbar, Textrahmen ≥ 140 px hoch und scrollbar, Schrift ≥ 16 px, Ziele ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
