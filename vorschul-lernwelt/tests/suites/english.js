/* ==========================================================================
   Klasse 4 – English Corner (js/games/klasse4/en-daten.js, en-tasks.js, english.js, css/k4-english.css, js/world3d/islands/englisch.js, Sprachausgabe in js/core/speech.js).
   Teil der Suite „klasse4“ (Jobs „english-…“): node tests/smoke.js --suite=klasse4 --job=english-logik

   - logik:   Quelltext (kein Hover, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen, index.html, Dienstarbeiter), Datenprüfung (tests/lint-english.js:
              Wortschatz, Sätze, Dialoge, Texte, Rätsel; Wörterbuch Hunspell en_GB/en_US, wenn vorhanden – Ordner in EN_DICT), Anmeldung (Bereich, Stufe, Fertigkeiten,
              keine Schlüssel doppelt, Abzeichen, Elterntext), Eigenschaftstests: die Aufgaben werden im Browser erzeugt (beide Modi: hören / lesen), der UNABHÄNGIGE Prüfer
              in Node (tests/lib/en-regeln.js: eigene Wörter, eigene Beugung, eigene Satzanalyse) bestimmt jede Antwort neu; Gegenproben (Prüfer und Datenprüfung finden
              eingebaute Fehler)
   - spielen: Auswahl, jede Aufgabenart durch Antippen (richtig, falsch mit Tipp, Lösung + „Weiter“), Hören mit und ohne englische Stimme (▶ spricht nur nach dem Tippen,
              ohne Stimme erscheinen Leseaufgaben mit Hinweis, die deutsche Stimme bleibt unberührt), Beruhigungszeit, Bühne oben nach dem Aufgabenwechsel,
              Wiederholung von gestern, Runde „Gemischt“, Zeitlimit
   - welt:    2D-Insel und 3D-Wahrzeichen (Telefonzelle, Uhrturm, Briefkasten, Würfel; Grundflächen frei), sechs Klasse-4-Inseln
   - layout0 … layout6: sieben Bildschirmgrößen: nichts abgeschnitten, Knöpfe ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   Bilder zum Ansehen: Umgebungsvariable EN_SHOTS=<Ordner> (nur in den Layout-Teilen, sonst wird nichts geschrieben).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/en-props');
const lintE = require('../lint-english');

const ROOT = path.resolve(__dirname, '..', '..');
const tapNext = (page) => page.evaluate(() => { const b = document.querySelector('.k4-next'); if (b) b.click(); });
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['enwort', 'enhoer', 'ensatz', 'endialog', 'enzahl', 'enlesen'];
const TITLES = ['Wörter', 'Hören', 'Sätze', 'Dialoge', 'Zahlen und Zeit', 'Lesen'];
const GAME = 'english';
const AREA = 'englisch4';
/** Aufgabenarten (Fertigkeit:Art), wie in js/games/klasse4/en-tasks.js beschrieben; der Test prüft, dass genau diese vorkommen. */
const EXPECT_KINDS = ['enwort:bild', 'enwort:en2de', 'enwort:de2en', 'enwort:odd', 'enwort:spell', 'enwort:letters',
  'enhoer:hword', 'enhoer:hnum', 'enhoer:hsent', 'enhoer:htime', 'enhoer:dikt',
  'ensatz:be', 'ensatz:hg', 'ensatz:s3', 'ensatz:can', 'ensatz:neg', 'ensatz:quest', 'ensatz:there', 'ensatz:art', 'ensatz:plural', 'ensatz:quant', 'ensatz:prep', 'ensatz:poss', 'ensatz:cont', 'ensatz:pron', 'ensatz:ordnen', 'ensatz:richtig',
  'endialog:antwort', 'endialog:sit',
  'enzahl:z2w', 'enzahl:w2z', 'enzahl:rechnen', 'enzahl:uhr', 'enzahl:uhr2', 'enzahl:ordnung', 'enzahl:folge', 'enzahl:datum',
  'enlesen:mc', 'enlesen:tf', 'enlesen:rid', 'enlesen:raet'];

/** Läuft im Browser: erzwingt Aufgaben einer Fertigkeit und Art (und Stufe); wählt unter mehreren die mit dem meisten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const E = LT.k4.en, g = E.__gen || (E.__gen = E.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__ft = null; window.__gens = 0;
  E.gen = (id, lv) => {
    window.__gens++;
    if (!f) { const t = g(id, lv); window.__ft = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      if (f.ui && t.ui !== f.ui) continue;
      const sc = JSON.stringify([t.q, t.opts, t.tip, t.full, t.fig, t.rule]).length;
      if (sc > score) { best = t; score = sc; }
    }
    for (let i = 0; i < 600 && !best && f.kind; i++) { const t = g(f.skill, f.lv); if (t.k === f.kind) best = t; }
    window.__ft = best || g(f.skill, f.lv);
    return window.__ft;
  };
}
/** Läuft im Browser: eine Antwort durch Antippen der Oberfläche (Auswahlknopf oder Bausteine + „Prüfen“). right: richtig oder falsch. */
function ANSWER(right) {
  const t = window.__ft, E = LT.k4.en, $$ = (s) => [...document.querySelectorAll(s)];
  if (!document.querySelector('.en-wrap')) return 'keine Aufgabe';
  if (t.ui === 'pick') {
    const opts = $$('.en-opt');
    const o = right ? opts.find((x) => x.dataset.testCorrect === '1') : opts.find((x) => x.dataset.testCorrect !== '1' && !x.disabled && !x.classList.contains('is-out'));
    if (!o) return 'keine falsche Antwort mehr';
    o.click();
    return 'pick';
  }
  const pieces = $$('.en-piece').filter((p) => !p.disabled);
  const tap = (words) => { const used = new Set(); words.forEach((w) => { const p = pieces.find((x, i) => x.dataset.piece === w && !used.has(i)); if (p) { used.add(pieces.indexOf(p)); p.click(); } }); };
  if (right) tap(t.a);
  else {
    const cands = [t.opts.slice(), t.opts.slice().reverse(), t.opts.slice(1).concat(t.opts.slice(0, 1)), t.opts.slice().sort()];
    const c = cands.find((x) => !E.check(t, x) && x.join('|') !== t.a.join('|'));
    if (!c) return 'keine falsche Antwort mehr';
    tap(c);
  }
  const go = document.querySelector('.en-go');
  if (!go || go.disabled) return 'Prüfen nicht bereit';
  go.click();
  return 'build';
}

/** Teile (damit die Läufe parallel laufen): 'logik', 'spielen', 'welt', 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function english(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('English Corner: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };
  const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

  /** Alle Aufgabenarten mit der höchsten Stufe, auf der sie vorkommen (im Browser gezogen). */
  let KINDS = [];
  const loadKinds = async (page) => {
    KINDS = await page.evaluate(() => {
      const E = LT.k4.en, seen = {};
      E.voice = 'hear';
      E.ids.forEach((id) => { for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < 60; i++) { const t = E.gen(id, lv); seen[id + ':' + t.k] = lv; } });
      E.voice = null;
      return Object.keys(seen).map((k) => [k.split(':')[0], k.split(':')[1], seen[k]]);
    });
  };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const files = ['css/k4-english.css', 'js/games/klasse4/english.js', 'js/games/klasse4/en-tasks.js', 'js/games/klasse4/en-daten.js', 'js/world3d/islands/englisch.js', 'js/core/speech.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(code) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      if (/english|en-tasks/.test(f)) {
        const m = code.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Gruesse|Fuenf|fuenf|Maedchen|Schueler|Kueche|waehrend|Spass)\b/);
        if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      }
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\b\d+n\b/.test(code.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, ''))) bad.push(f + ' BigInt-Literal');
      if (/\.at\(|replaceAll\(|structuredClone|\?\?=|\|\|=/.test(code)) bad.push(f + ' neue Sprachmittel (.at, replaceAll, structuredClone, ??=): ältere Safari-Versionen');
      if (/<image\b|xlink:href|data:image|url\(\s*['"]?https?:/i.test(code) && /english|k4-english/.test(f)) bad.push(f + ' Bilddatei oder fremde Adresse');
    }
    const css = read('css/k4-english.css');
    if (/touch-action\s*:\s*(none|pinch-zoom)/.test(css)) bad.push('css: touch-action none/pinch-zoom');
    const sp = read('js/core/speech.js');
    if (!/sayEn/.test(sp) || !/hasEnglish/.test(sp)) bad.push('speech.js: sayEn/hasEnglish fehlen');
    if (/lang\s*=\s*['"]en/.test(read('js/games/klasse4/english.js'))) bad.push('english.js setzt selbst eine Sprache (nur speech.js darf das)');
    if (/speechSynthesis|SpeechSynthesisUtterance/.test(read('js/games/klasse4/english.js') + read('js/games/klasse4/en-tasks.js'))) bad.push('Spiel spricht am Sprachmodul vorbei');
    if (/\.mp3|\.wav|\.ogg|\.m4a|new Audio\(/.test(read('js/games/klasse4/english.js') + read('js/games/klasse4/en-tasks.js'))) bad.push('Audiodateien im Spiel (nur Gerätestimme)');
    const idx = read('index.html');
    const pos = (p) => idx.indexOf(p);
    const order = ['js/games/klasse4/_k4.js', 'js/games/klasse4/en-daten.js', 'js/games/klasse4/en-tasks.js', 'js/games/klasse4/english.js'].map(pos);
    if (!order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))) bad.push('index.html: Reihenfolge _k4 → Daten → Aufgaben → Oberfläche');
    for (const f of ['en-daten', 'en-tasks', 'english']) if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/englisch\.js">/.test(idx)) bad.push('index.html: Inselskript');
    if (!(pos('islands/tueftler.js') < pos('islands/englisch.js') && pos('islands/englisch.js') < pos('world3d/flo.js'))) bad.push('index.html: Inselskript nach tueftler.js und vor flo.js');
    if (!/<link rel="stylesheet" href="css\/k4-english\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (!/const CACHE = 'lernwelt-v\d+'/.test(sw)) bad.push('sw.js: CACHE');
    if (/english|en-tasks|en-daten/.test(sw)) bad.push('sw.js: Dateiliste von Hand (sie kommt aus index.html)');
    const rd = read('README.md');
    if (!/English Corner/.test(rd) || !/LehrplanPLUS/.test(rd) || !/britisch/i.test(rd) || !/Hunspell/.test(rd)) bad.push('README: Abschnitt English Corner (Lehrplan, britisch, Hunspell) fehlt');
    add('Quelltext: kein :hover, keine endlose Animation, keine Modellnamen, keine Umschreibungen (ue/oe/ae), kein Lookbehind, kein BigInt, keine neuen Sprachmittel, keine Bilddateien, keine Audiodateien, Sprache nur über speech.js, keine Sperre von Zoom/Scrollen, in index.html eingebunden (Reihenfolge, charset, Stylesheet, Inselskript), Dienstarbeiter ohne Handliste, README-Abschnitt',
      bad.length === 0, bad.join(' | '));
  });

  /* ======================= Datenprüfung (Node) ======================= */
  if (only('logik')) await guard('Daten', async () => {
    const K = lintE.load();
    const d = lintE.dataLint(K);
    add(`Daten (Node): ${K.ed.V.length} Wörter (≥ 250), ${K.ed.SENT.length} Sätze, ${K.ed.ORD.length} Sätze zum Ordnen (jede Anordnung durchprobiert), ${K.ed.QA.length} Fragen, ${K.ed.SIT.length} Situationen, ${K.ed.TEXTS.length} Texte, ${Object.keys(K.ed.RID).length} Rätseltiere: einmalige Wörter, Wortarten, britische Schreibung, Bilder eindeutig, Zitate im Text, falsche Schreibformen unbekannt`,
      d.bad.length === 0 && K.ed.V.length >= 250, d.bad.slice(0, 5).join(' | '));
    const w = lintE.dictLint(K);
    const lvl = lintE.levelLint(K);
    const pc = (v) => Math.round(v * 100) + ' %';
    add(`Stufen (Node): jede angekündigte Art kommt auf ihrer Stufe vor; Zahlen ab Stufe 3 erst ab 11; Hören Stufe 4: ${pc(lvl.info.saetze4)} Sätze; Anfängerwörter Stufe 7/8: ${pc(lvl.info.leicht7)}/${pc(lvl.info.leicht8)} (höchstens ein Fünftel); Bild bei „Was bedeutet …?“ nie vor der Antwort; Stufe 8 ordnet ${lvl.info.ordnen8} Sätze ab 8 Wörtern; ab Stufe 5 ähnliche Ablenker, keine Tierlaute, Texte mit 50 bis 80 Wörtern`,
      lvl.bad.length === 0, lvl.bad.slice(0, 5).join(' | '));
    const skipped = w.note.some((n) => /übersprungen/.test(n));
    add('Wörterbuch Hunspell: alle englischen Texte sind in en_GB bekannt, falsche Schreibformen in en_GB und en_US unbekannt' + (skipped ? ' (ÜBERSPRUNGEN: ' + w.note[0] + ')' : ' (' + w.note[w.note.length - 1] + ')'),
      w.bad.length === 0, w.bad.slice(0, 5).join(' | '));
    // Erzeuger im Großen (Node, ohne Browser): keine Unsinnssätze, keine zweite Lesart bei Mehrzahl-Lücken, Possessiv mit Bezug, Konflikte im Dialog
    {
      const K3 = lintE.load(), RR = require('../lib/en-regeln');
      const seen = { adult: 0, bag: 0, abs: [], poss: 0, possNo: 0, quant: 0, quantA: [], dlg: 0, dlgBad: [], sit: 0, sitBad: [], odd: 0, oddBad: [], pron: 0, pronBad: [], cont: 0, contBad: [] };
      const ACLUSTER = ['greet', 'welcome', 'intro', 'askhow'];
      const clash = (a, b) => K3.ed.QA_CONFLICT.some((c) => (c[0] === a && c[1] === b) || (c[0] === b && c[1] === a));
      K3.en.voice = 'hear';
      for (let i = 0; i < 6000; i++) {
        const lv = 2 + (i % 7);
        const t = K3.en.gen('ensatz', lv);
        const g = t.fig && t.fig.gap;
        if (!g) continue;
        if (/^(My (mum|dad|grandma|grandpa|parents)|The teacher) /.test(g)) seen.adult++;
        if (/in my bag|on the table|on the sofa|in the kitchen/.test(g) && /^There /.test(g)) seen.bag++;
        const ab = RR.absurd(g.replace('__', t.a)); if (ab) seen.abs.push(ab);
        if (t.k === 'poss') { seen.poss++; if (!/Gemeint (ist|sind) /.test(t.q)) seen.possNo++; }
        if (t.k === 'quant' && /^We have got __ /.test(g)) { seen.quant++; if (!['money', 'snow', 'rain'].includes(g.replace(/^We have got __ /, '').replace('.', ''))) seen.quantA.push(g); }
        if (t.k === 'cont') { seen.cont++; if (/liking/.test(t.opts.join())) seen.contBad.push(g); }
        if (t.k === 'pron') { seen.pron++; if (/^The (dog|cat|rabbit|horse|pig)\b/.test(g)) seen.pronBad.push(g); }
      }
      for (let i = 0; i < 4000; i++) {
        const t = K3.en.gen('endialog', 1 + (i % 8));
        if (t.k === 'antwort') {
          seen.dlg++;
          const bt = K3.ed.QA.find((x) => x.q === t.fig.bubble);
          t.opts.forEach((o) => { const ow = K3.ed.QA.find((x) => x.a.concat(x.neg || []).includes(o)); if (ow && ow.t !== bt.t && clash(bt.t, ow.t)) seen.dlgBad.push(t.fig.bubble + ' / ' + o); });
        } else {
          seen.sit++;
          const it = K3.ed.SIT.find((x) => x.u === t.a);
          const cl = ACLUSTER.includes(it.act);
          t.opts.forEach((o) => { const ow = K3.ed.SIT.find((x) => x.u === o); if (ow && ow.u !== t.a && cl && ACLUSTER.includes(ow.act)) seen.sitBad.push(it.s + ' / ' + o); });
        }
      }
      for (let i = 0; i < 3000; i++) {
        const t = K3.en.gen('enwort', 4 + (i % 5));
        if (t.k === 'odd') { seen.odd++; const tp = t.opts.map((o) => K3.ed.byEn[o].topic); const set = Array.from(new Set(tp)); if (set.length === 2 && set.every((x) => ['house', 'school', 'town'].includes(x))) seen.oddBad.push(t.opts.join()); }
      }
      add(`Erzeuger im Großen (Node): ${seen.adult} Sätze mit Erwachsenen und ${seen.bag} „There …“-Sätze mit kleinem Ort ohne Unsinn (${seen.abs.length}); ${seen.poss} Possessiv-Aufgaben alle mit Bezug in der Frage (${seen.possNo} ohne); ${seen.quant} „We have got __ …“ nur mit money/snow/rain (${seen.quantA.length} andere); ${seen.cont} Verlaufsform-Aufgaben ohne „liking“ (${seen.contBad.length}); ${seen.pron} Pronomen-Aufgaben ohne Hund/Katze (${seen.pronBad.length}); ${seen.dlg} Antworten ohne Konflikt-Ablenker (${seen.dlgBad.length}); ${seen.sit} Situationen ohne überschneidende Sprechhandlung (${seen.sitBad.length}); ${seen.odd} „Welches Wort passt nicht?“ ohne Haus/Schule/Stadt-Mischung (${seen.oddBad.length})`,
        seen.adult >= 15 && seen.bag >= 15 && seen.abs.length === 0 && seen.poss >= 30 && seen.possNo === 0 && seen.quant >= 30 && seen.quantA.length === 0 && seen.cont >= 30 && seen.contBad.length === 0 && seen.pron >= 30 && seen.pronBad.length === 0
          && seen.dlg >= 200 && seen.dlgBad.length === 0 && seen.sit >= 200 && seen.sitBad.length === 0 && seen.odd >= 40 && seen.oddBad.length === 0, JSON.stringify(seen).slice(0, 700));
      K3.en.voice = null;
    }
    // Gegenproben der Datenprüfung
    const MUT = {
      'doppeltes englisches Wort': (k) => { k.ed.V.push(Object.assign({}, k.ed.V[0], { de: 'Zebra-Test' })); },
      'doppeltes deutsches Wort': (k) => { k.ed.V.push(Object.assign({}, k.ed.V[0], { en: 'zzzword' })); },
      'amerikanische Schreibung': (k) => { k.ed.V.push(Object.assign({}, k.ed.V[0], { en: 'color', de: 'Farbe-Test' })); },
      'Wortart unbekannt': (k) => { k.ed.V[0].pos = 'zzz'; },
      'Thema unbekannt': (k) => { k.ed.V[0].topic = 'zzz'; },
      'Satz zum Ordnen mit zwei gültigen Anordnungen': (k) => { k.ed.ORD.push(['I like tea and cake', 'Ich mag Tee und Kuchen.']); },
      'langer Satz: Eigenschaftswort passt zu zwei Nomen': (k) => { k.ed.ORD.push(['My mum wants to buy a new bike.', 'Test 1']); },
      'langer Satz: Ortsangabe kann beim Subjekt stehen': (k) => { k.ed.ORD.push(['The children are playing in front of the school.', 'Test 2']); },
      'langer Satz: Zeitangabe passt an zwei Stellen': (k) => { k.ed.ORD.push(['How many days are there in a week?', 'Test 3']); },
      'langer Satz: „for“ am Ende möglich': (k) => { k.ed.ORD.push(['What do you want to eat for breakfast?', 'Test 4']); },
      'langer Text ohne Fragen über zwei Textstellen': (k) => { k.ed.TEXTS.find((t) => t.id === 'leo').qs.forEach((x) => { delete x.ev2; }); },
      'zu kurzer Text auf den oberen Stufen': (k) => { const t = k.ed.TEXTS.find((x) => x.id === 'newgirl'); t.text = t.text.split(' ').slice(0, 45).join(' '); },
      'Rätsel mit Tierlaut': (k) => { k.ed.RAET[0].t[0] = 'I say “woof”.'; },
      'Rätsel, bei dem ein Hinweis genügt': (k) => { k.ed.RAET[0].x.forEach((x) => { x[1] = 3; }); },
      'Ablenker, der auf die Frage passt': (k) => { k.ed.QA.find((x) => x.t === 'time').x[0] = 'It is six o’clock.'; },
      'Ablenker, der zur Situation passt': (k) => { k.ed.SIT.find((x) => x.act === 'askname').x[0] = 'Who are you?'; },
    };
    const miss = [];
    for (const name of Object.keys(MUT)) {
      const K2 = lintE.load();
      MUT[name](K2);
      if (lintE.dataLint(K2).bad.length === 0) miss.push(name);
    }
    add(`Die Datenprüfung hat Zähne: ${Object.keys(MUT).length} eingebaute Datenfehler (${Object.keys(MUT).join('; ')}) werden alle gefunden`, miss.length === 0, 'nicht gefunden: ' + miss.join('; '));
    // Gegenproben der Stufenprüfung: Rückfälle in die alte Stufung werden gefunden
    const MUTL = {
      'Sätze ab acht Wörtern fehlen (angekündigte Art kommt nie vor)': [(k) => { k.ed.ORD = k.ed.ORD.filter((o) => o[0].split(' ').length < 8); }, /ensatz8: angekündigte Art „ordnen“ kommt nie vor/],
      'Zahlen von 1 an auf Stufe 3': [(k) => { k.en.parts.TAB.enzahl[3].forEach((x) => { delete x[1].min; }); }, /enzahl3: Zahlwort unter 11/],
      'gehörte Zahlen von 1 an auf Stufe 4': [(k) => { k.en.parts.TAB.enhoer[4].forEach((x) => { delete x[1].min; }); }, /enhoer4: gehörte Zahl unter 11/],
      'Hören Stufe 4: Sätze nur ein Drittel': [(k) => { k.en.parts.TAB.enhoer[4].splice(0, 2); }, /enhoer4: nur \d+ % Sätze/],
      '„bild“ auf Stufe 4': [(k) => { k.en.parts.TAB.enwort[4].push(['bild', 1]); }, /enwort4: Bild antippen/],
      'beliebige Ablenker im Dialog ab Stufe 5': [(k) => { k.en.parts.TAB.endialog[5].forEach((x) => { delete x[1].near; }); }, /endialog5: fremder Ablenker/],
      'kurze Texte auf Stufe 7': [(k) => { k.en.parts.TAB.enlesen[7].forEach((x) => { if (x[1].tl) { x[1].tl = 4; delete x[1].zwei; } }); }, /enlesen7: Text mit \d+ Wörtern/],
    };
    const missL = [];
    for (const name of Object.keys(MUTL)) { const K2 = lintE.load(); MUTL[name][0](K2); if (!lintE.levelLint(K2, 200).bad.some((b) => MUTL[name][1].test(b))) missL.push(name); }
    add(`Die Stufenprüfung hat Zähne: ${Object.keys(MUTL).length} Rückfälle (${Object.keys(MUTL).join('; ')}) werden gefunden`, missL.length === 0, 'nicht gefunden: ' + missL.join('; '));
    // Gegenproben zu den Prüfbefunden (jede muss GENAU durch die dafür gedachte Regel gefunden werden)
    const MUT2 = {
      'M2 „I take a shower.“ (Amerikanismus)': [(k) => { k.ed.V.find((w) => w.en === 'shower').ex = 'I take a shower.'; }, /take a shower/],
      'N1 „Do you have a pen?“ uneinheitlich': [(k) => { k.ed.SENT.push(['Do you have a pen?', 'Hast du einen Stift (Test)?', 2]); }, /have got/],
      'N2 „I have got a party“': [(k) => { k.ed.SENT.push(['I have got a party on my birthday.', 'Ich habe eine Feier (Test).', 4]); }, /have got bei Ereignissen/],
      'N3 „What is the dad?“': [(k) => { k.ed.TEXTS.find((t) => t.id === 'family').qs[0].q = 'What is the dad?'; }, /unidiomatische Frage/],
      'H1 „is born“': [(k) => { k.ed.SENT.push(['My sister is born in July.', 'Meine Schwester ist im Juli geboren (Test).', 4]); }, /be born/],
      'H2 „is liking“': [(k) => { k.ed.SENT.push(['Tom is liking pizza.', 'Tom mag gerade Pizza (Test).', 4]); }, /Zustandsverb/],
      'H5/M4 Antwortgruppen ohne Konflikt-Tabelle': [(k) => { k.ed.QA_CONFLICT = []; }, /fremde Antwort passt/],
      'H6 Begrüßen ohne Überschneidungsgruppe': [(k) => { k.ed.ACT_CLUSTER = []; }, /ED\.ACT_CLUSTER/],
      'H8 go und walk nicht in ED.SYN': [(k) => { k.ed.SYN = k.ed.SYN.filter((g) => !(g.includes('go') && g.includes('walk'))); }, /SYN: .*bedeuten beide „gehen“/],
      'H9 Affe hat zwei Beine': [(k) => { k.ed.RID.monkey.legs = 2; }, /RID monkey/],
      'H9 Pferd ist Bauernhoftier': [(k) => { k.ed.RID.horse.farm = 1; }, /RID horse/],
      'N6 Zunge und Mund ohne gemeinsame Gruppe': [(k) => { k.ed.V.find((w) => w.en === 'tongue').grp = undefined; }, /Bild 👅/],
    };
    const miss2 = [];
    for (const name of Object.keys(MUT2)) {
      const K2 = lintE.load();
      MUT2[name][0](K2);
      if (!lintE.dataLint(K2).bad.some((b) => MUT2[name][1].test(b))) miss2.push(name);
    }
    add(`Datenprüfung gegen die Prüfbefunde: ${Object.keys(MUT2).length} Rückfälle (${Object.keys(MUT2).join('; ')}) werden jeweils von der dafür gedachten Regel gefunden`, miss2.length === 0, 'nicht gefunden: ' + miss2.join('; '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate((game) => {
      const g = LT.games[game], K = LT.k4, T = K.en, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, title: g.title, icon: g.icon,
        parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((l) => l.length > 40)] } : null;
      o.zusatz = g ? (g.parent.levels || []).map((l) => /Zusatz/.test(l)).join() + '|' + /Zusatz/.test(g.parent.goal) : null;
      o.shown4 = LT.gameShown(game); o.shown1 = LT.gameShown(game, 'klasse1'); o.shownV = LT.gameShown(game, 'vorschule');
      o.area = LT.shownGamesOfArea('englisch4').map((x) => x.id);
      const ar = LT.areaById('englisch4');
      o.areaDef = ar && [ar.grade, (ar.stages || []).join(), ar.title, !!ar.icon, !!ar.color, !!ar.soft, ar.parent.length > 80, LT.areaShown(ar, 'klasse4'), LT.areaShown(ar, 'klasse1'), LT.areaShown(ar, 'vorschule')];
      o.info = T.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = T.SKILLS.map((s) => [s.id, (K.lint && K.lint.skill ? K.lint.skill(s).filter((x) => x !== 'gen/solve') : []).join()]).filter((x) => x[1]);
      const others = [];
      Object.keys(K).forEach((m) => { if (m !== 'en' && K[m] && Array.isArray(K[m].ids)) others.push([m, K[m].ids]); });
      o.clash = T.ids.filter((id) => others.some(([, ids]) => ids.includes(id)));
      o.metaGames = T.ids.map((id) => K.skillMeta[id] && K.skillMeta[id].game);
      o.metaClash = Object.keys(K.skillMeta).filter((id) => K.skillMeta[id].game !== game && T.ids.includes(id));
      o.dojoClash = (K.dojo && K.dojo.ids ? K.dojo.ids : []).filter((id) => T.ids.includes(id));
      o.badge = !!(LT.k4s && LT.k4s.badges && LT.k4s.badges.list.some((b) => (b.id || b[0]) === 'englisch'));
      o.levels = T.SKILLS.map((s) => (s.levels || []).length);
      o.titles = T.SKILLS.map((s) => s.title);
      o.levelTexts = T.SKILLS.every((s) => s.levels.every((x) => x.length >= 8));
      const S = LT.k4s, sk = LT.progress.profile.k4.skills;
      sk.enzahl = { lv: 1, n: 5, ok: 2, streak: 0, t: 1 };
      o.weakest = S.missions.weakest();
      o.stark = S.missions.describe({ t: 'skill', k: 'enzahl', n: 6 }).title + '|' + S.missions.describe({ t: 'skill', k: 'enzahl', n: 6 }).desc;
      delete sk.enzahl;
      let t0 = null; for (let i = 0; i < 60 && !t0; i++) { const x = T.gen('ensatz', 2); if (x.k === 'be') t0 = x; }
      sk.ensatz = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: t0 ? [{ k: t0.k, p: t0.p }] : [], mx: 3 };
      o.learnGame = LT.k4s.ui ? LT.k4s.ui.learnGame() : null;
      delete sk.ensatz;
      return o;
    }, GAME).catch((e) => ({ err: String(e.message || e).split('\n')[0] }));
    if (R.err) { add('Anmeldung abgebrochen', false, R.err); await page.context().close(); return; }
    const d = R.def || {};
    add('Anmeldung: Bereich „English Corner“ (englisch4), Klasse 4, nur Lernstufe Klasse 4 (Bereich und Spiel), adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, sechs Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === AREA && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true && d.title === 'English'
        && d.skillKeys.join() === IDS.join() && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && !R.shownV && R.area.join() === GAME
        && R.areaDef && R.areaDef[0] === 4 && R.areaDef[1] === 'klasse4' && R.areaDef[2] === 'English Corner' && R.areaDef.slice(3, 8).every(Boolean) && !R.areaDef[8] && !R.areaDef[9],
      JSON.stringify(R).slice(0, 600));
    add('Elterntext: die Stufen 6 bis 8 sind als „Zusatz über den Lehrplan hinaus“ gekennzeichnet, die Stufen 1 bis 5 nicht (Prüfbefund M1); das Ziel nennt es ebenfalls', R.zusatz === 'false,false,false,false,false,true,true,true|true', String(R.zusatz));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis und in der Lernrunden-Auswahl; Schlüssel kollidieren mit keinem anderen Lernspiel, dem Dojo oder dem Verzeichnis (K.lint.skill ohne Befund); Abzeichen vorhanden; 8 Stufen mit Texten',
      R.info.every((x) => x[1] && x[2]) && IDS.every((k) => R.learn.includes(k)) && R.learn.includes('mal') && R.lintSkill.length === 0 && R.clash.length === 0 && R.metaClash.length === 0 && R.dojoClash.length === 0
        && R.metaGames.every((x) => x === GAME) && R.badge && R.levels.every((n) => n === 8) && R.titles.join() === TITLES.join() && R.levelTexts,
      JSON.stringify([R.metaGames.join(), IDS.every((k) => R.learn.includes(k)), R.learn.includes('mal'), R.badge, R.levelTexts, R.lintSkill, R.clash, R.metaClash, R.dojoClash]));
    add('Missionen und „Lernrunde starten“ kennen das Spiel: „Stärken“ nennt die schwächste Fertigkeit („Zahlen und Zeit“), „Lernrunde starten“ wählt English, wenn dort Wiederholungen fällig sind',
      R.weakest === 'enzahl' && /Zahlen und Zeit/.test(R.stark) && R.learnGame === GAME, JSON.stringify([R.weakest, R.stark, R.learnGame]));

    // Aufgaben im Browser erzeugen (beide Modi) und unabhängig prüfen
    const N = 60;
    const collected = await page.evaluate(`(${props.collect})(LT.k4.en, ${N})`);
    const A = props.analyse(collected, N);
    const tot = Object.values(A.total);
    add(`Eigenschaftstests: je Fertigkeit ${tot[0]} Aufgaben (${JSON.stringify(A.total)}, beide Modi hören/lesen, je Stufe ${N}), vom UNABHÄNGIGEN Prüfer (tests/lib/en-regeln.js: eigene Wörter, Beugung, Satzanalyse, Zahl- und Uhrleser) neu bestimmt: genau eine Antwort gültig und es ist die gespeicherte, Wiederaufbau gleich, falsche Antworten abgelehnt, Lint (Tipp verrät nichts, keine doppelten Antworten, Text vollständig) ohne Befund`,
      A.bad.length === 0 && tot.every((n) => n >= 800), A.bad.slice(0, 4).join(' | '));
    const bm = A.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 2.5);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 2,5): ' + A.mono.map((m) => `${m.id} ${m.rho}/${m.drop}/${m.span}`).join(', '), bm.length === 0, JSON.stringify(bm));
    const kindsSeen = Object.keys(A.kinds).sort();
    add(`Alle ${EXPECT_KINDS.length} Aufgabenarten kommen vor (und keine unbekannte)`, kindsSeen.join() === EXPECT_KINDS.slice().sort().join(), JSON.stringify({ fehlt: EXPECT_KINDS.filter((k) => !kindsSeen.includes(k)), zuviel: kindsSeen.filter((k) => !EXPECT_KINDS.includes(k)) }));

    // Gegenproben: der unabhängige Prüfer und der Lint finden eingebaute Fehler
    const probes = {};
    const runMut = async (name, js) => {
      const r = await page.evaluate(`(async () => { const E = LT.k4.en, ED = LT.k4.ed, g = E.__g0 || (E.__g0 = E.gen), b = E.__b0 || (E.__b0 = E.build), m = ${js};
        E.gen = (id, lv) => { const t = g(id, lv); try { m(t, ED); } catch (e) { /* Mutation passt nicht zu dieser Aufgabe */ } return t; };
        E.build = (id, k, p) => { const t = b(id, k, p); try { m(t, ED); } catch (e) { /* s. o. */ } return t; };
        const res = (${props.collect})(E, 14, ['hear']); E.gen = g; E.build = b; return res; })()`);
      probes[name] = props.analyse(r, 14, { rho: -9, drop: 99, span: -9 }).bad.length;
    };
    await runMut('richtige Antwort vertauscht (Auswahl)', `(t) => { if (t.ui === 'pick' && t.opts.length > 1) { t.a = t.opts.find((x) => x !== t.a); } }`);
    await runMut('Wörter-ordnen-Antwort umgestellt', `(t) => { if (t.k === 'ordnen' && t.a.length > 2) { t.a = t.a.slice(1).concat(t.a.slice(0, 1)); } }`);
    await runMut('Zahl falsch', `(t) => { if (t.skill === 'enzahl' && t.k === 'z2w' && t.opts.length > 1) { t.a = t.opts.find((x) => x !== t.a); } }`);
    await runMut('Tipp verrät die Lösung', `(t) => { if (t.ui === 'pick') t.tip = 'Es ist ' + t.a + '.'; }`);
    await runMut('Antwort doppelt in den Möglichkeiten', `(t) => { if (t.ui === 'pick' && t.opts.length > 2) { const i = t.opts.findIndex((x) => x !== t.a); t.opts[i] = t.a; } }`);
    await runMut('zweite richtige Antwort im Dialog', `(t, ED) => { if (t.k === 'antwort') { const q = ED.QA.find((x) => x.q === (t.fig && t.fig.bubble)); if (q && q.a.length > 1) { const alt = q.a.find((x) => x !== t.a); const i = t.opts.findIndex((x) => x !== t.a); if (alt && !t.opts.includes(alt)) t.opts[i] = alt; } } }`);
    await runMut('Uhrzeit im Bild passt nicht zur Antwort', `(t) => { if (t.k === 'uhr' && t.fig && t.fig.clock) { t.fig = Object.assign({}, t.fig, { clock: '7:35' }); } }`);
    // Rückfälle in die Prüfbefunde: Aufgaben, wie der alte Erzeuger sie baute, werden dem UNABHÄNGIGEN Prüfer (tests/lib/en-props.js makeChecker, en-regeln.js) direkt vorgelegt.
    // Er muss jede selbst als mehrdeutig, falsch oder unsinnig erkennen (gültig ≠ genau die gespeicherte Antwort).
    const EDn = lintE.load().ed;
    const validOf = props.makeChecker(EDn, require('../lib/en-regeln'));
    const prb = {};
    const mkT = (k, o) => Object.assign({ k, p: {}, reading: false, q: 'Welches Wort passt in die Lücke?', fig: {}, opts: [], a: '' }, o);
    const gapTask = (k, gap, opts, a, q) => mkT(k, { fig: { gap }, opts, a, q: q || 'Welches Wort passt in die Lücke?' });
    const wordsOf = (tp, n) => EDn.V.filter((x) => x.topic === tp && x.pos === 'n').slice(0, n).map((x) => x.en);
    const PR = {
      'H1 „My sister is born __ July.“': gapTask('prep', 'My sister is born __ July.', ['in', 'on', 'at'], 'in'),
      'H2 „are __ pizza“ mit liking': gapTask('cont', 'The pupils are __ pizza.', ['like', 'liking', 'likes'], 'liking'),
      'H3 Hund mit He/She/It': gapTask('pron', 'The dog is hungry. __ is under the tree.', ['He', 'She', 'It', 'They'], 'It'),
      'H4 „We have got __ milk.“ mit a': gapTask('quant', 'We have got __ milk.', ['some', 'a', 'many'], 'some'),
      'H5 Dank mit „That is all right.“': mkT('antwort', { fig: { bubble: 'Thank you!' }, opts: ['You are welcome.', 'That is all right.', 'I am fine, thank you.'], a: 'You are welcome.' }),
      'M4 Geburtstag mit Wochentag': mkT('antwort', { fig: { bubble: 'When is your birthday?' }, opts: ['It is on the third of May.', 'It is Monday.', 'I am ten years old.'], a: 'It is on the third of May.' }),
      'M4 Herkunft mit Wohnort': mkT('antwort', { fig: { bubble: 'Where are you from?' }, opts: ['I am from Germany.', 'I live in London.', 'I am ten years old.'], a: 'I am from Germany.' }),
      'M4 Wohnort mit Herkunft': mkT('antwort', { fig: { bubble: 'Where do you live?' }, opts: ['I live in London.', 'I am from Germany.', 'I am ten years old.'], a: 'I live in London.' }),
      'M4 „Is it a dog?“ mit „Yes, he is.“': mkT('antwort', { fig: { bubble: 'Is it a dog?' }, opts: ['Yes, it is.', 'Yes, he is.', 'My name is Tom.'], a: 'Yes, it is.' }),
      'H6 begrüßen mit „Good morning!“': mkT('sit', { fig: { text: 'Du begrüßt einen Gast in deiner Schule.' }, opts: ['Welcome to our school!', 'Good morning!', 'What time is it?'], a: 'Welcome to our school!' }),
      'H6 vorstellen mit „Good morning!“': mkT('sit', { fig: { text: 'Du stellst dich einem Kind vor.' }, opts: ['Hello, I am Tom.', 'Good morning!', 'What time is it?'], a: 'Hello, I am Tom.' }),
      'H6 grüßen mit „How are you?“': mkT('sit', { fig: { text: 'Du triffst morgens deine Lehrerin und grüßt sie.' }, opts: ['Good morning!', 'How are you?', 'What time is it?'], a: 'Good morning!' }),
      'H7 Ausreißer aus Haus und Schule': mkT('odd', { q: 'Welches Wort passt nicht zu den anderen?', opts: wordsOf('house', 3).concat(wordsOf('school', 1)), a: wordsOf('school', 1)[0] }),
      'H7 Ausreißer aus Stadt und Haus': mkT('odd', { q: 'Welches Wort passt nicht zu den anderen?', opts: wordsOf('town', 3).concat(wordsOf('house', 1)), a: wordsOf('house', 1)[0] }),
      'H8 „gehen“ mit go und walk': mkT('de2en', { q: 'Wie heißt „gehen“ auf Englisch?', opts: ['go', 'walk', 'come'], a: 'go' }),
      'H8 „zu Fuß gehen“ mit walk und go': mkT('de2en', { q: 'Wie heißt „zu Fuß gehen“ auf Englisch?', opts: ['walk', 'go', 'come'], a: 'walk' }),
      'H9 Rätsel „four legs“ mit Affe': mkT('rid', { q: 'Wer bin ich?', fig: { text: 'I am an animal.\nIt has got four legs.' }, opts: ['dog', 'monkey', 'bird', 'fish'], a: 'dog' }),
      'Rätsel mit Tierlaut': mkT('rid', { q: 'Wer bin ich?', fig: { text: 'I am an animal.\nI have got four legs.\nIt says “woof”.' }, opts: ['dog', 'bird', 'fish', 'snake'], a: 'dog' }),
      'Rätsel „live in the water“ mit Ente': mkT('rid', { q: 'Wer bin ich?', fig: { text: 'I am an animal.\nI live in the water.' }, opts: ['fish', 'duck', 'cow', 'bee'], a: 'fish' }),
      '„can like“': gapTask('can', 'Tom can __ pizza.', ['like', 'likes', 'liking'], 'like'),
      '„washes my hands“': gapTask('s3', 'Tom __ my hands.', ['wash', 'washes', 'washing'], 'washes'),
      '„helps my mum“ im richtigen Satz': mkT('richtig', { q: 'Welcher Satz ist richtig?', opts: ['The girl helps my mum.', 'The girl help my mum.', 'The girl helping my mum.'], a: 'The girl helps my mum.' }),
      'H9 Rätsel „farm animal“ mit Pferd': mkT('rid', { q: 'Wer bin ich?', fig: { text: 'I am an animal.\nIt is a farm animal.' }, opts: ['cow', 'horse', 'bird', 'fish'], a: 'cow' }),
      'M3 Possessiv ohne Bezug in der Frage': gapTask('poss', 'Tom has got a bike. __ bike is red.', ['His', 'Her', 'Its', 'Their'], 'His'),
      'N5 „my grandma is nine years old“': gapTask('be', 'My grandma __ nine years old.', ['am', 'is', 'are'], 'is'),
      'N5 „There are four buses in my bag.“': gapTask('there', 'There __ four buses in my bag.', ['is', 'are'], 'are'),
      'N6 Zunge mit Wort mouth': mkT('bild', { q: 'Welches Wort passt zum Bild?', fig: { emoji: '👅' }, opts: ['tongue', 'mouth', 'nose'], a: 'tongue' }),
    };
    Object.keys(PR).forEach((name) => { let v = null; try { v = validOf(PR[name]); } catch (e) { v = ['Fehler ' + e.message]; } prb[name] = JSON.stringify(v) === JSON.stringify([PR[name].a]) ? 0 : 1; });
    // Gegenstück: die neuen, richtigen Aufgaben dürfen vom Prüfer NICHT beanstandet werden
    const OKS = {
      'Vogel mit He/She/It (Geschlecht unbekannt)': gapTask('pron', 'The bird is hungry. __ is under the tree.', ['He', 'She', 'It', 'They'], 'It'),
      'Dank nur mit „You are welcome.“': mkT('antwort', { fig: { bubble: 'Thank you!' }, opts: ['You are welcome.', 'I am fine, thank you.', 'My name is Tom.'], a: 'You are welcome.' }),
      'Willkommen mit Uhrzeit und Name': mkT('sit', { fig: { text: 'Du heißt einen Gast in deiner Schule willkommen.' }, opts: ['Welcome to our school!', 'What time is it?', 'Can you help me, please?'], a: 'Welcome to our school!' }),
      'Possessiv mit Bezug in der Frage': Object.assign(gapTask('poss', 'Tom has got a bike. __ bike is red.', ['His', 'Her', 'Its', 'Their'], 'His', 'Welches Wort passt in die Lücke? Gemeint ist Tom.')),
      'Rätsel mit Hund, Vogel, Fisch': mkT('rid', { q: 'Wer bin ich?', fig: { text: 'I am an animal.\nIt has got four legs.\nIt cannot fly.' }, opts: ['dog', 'bird', 'fish', 'snake'], a: 'dog' }),
      'Possessiv passt zum Subjekt': gapTask('s3', 'Anna __ her hands.', ['wash', 'washes', 'washing'], 'washes'),
      '„We have got __ money.“': gapTask('quant', 'We have got __ money.', ['some', 'a', 'many'], 'some'),
    };
    const okBad = Object.keys(OKS).filter((name) => { const v = validOf(OKS[name]); return JSON.stringify(v) !== JSON.stringify([OKS[name].a]); });
    const prMissed = Object.keys(prb).filter((k) => prb[k] === 0);
    const missed = Object.keys(probes).filter((k) => probes[k] === 0);
    await page.evaluate(() => { const E = LT.k4.en; if (E.__g0) { E.gen = E.__g0; delete E.__g0; } if (E.__b0) { E.build = E.__b0; delete E.__b0; } });
    const clean = props.analyse(await page.evaluate(`(${props.collect})(LT.k4.en, 14, ['hear'])`), 14, { rho: -9, drop: 99, span: -9 }).bad.length;
    add(`Der unabhängige Prüfer findet die Rückfälle in die Prüfbefunde H1 bis H9, M3, M4, N5 und N6 selbst: ${Object.keys(prb).length} Gegenproben (${Object.keys(prb).join('; ')})`, prMissed.length === 0 && okBad.length === 0, JSON.stringify({ prMissed, okBad }));
    add(`Der unabhängige Prüfer hat Zähne: ${Object.keys(probes).length} eingebaute Fehler (${Object.keys(probes).join('; ')}) werden alle gefunden; nach dem Zurücksetzen ist wieder alles in Ordnung`,
      missed.length === 0 && clean === 0, JSON.stringify({ missed, clean, probes }));
    // Rechenzeit
    const T = await page.evaluate(() => { const E = LT.k4.en; let max = 0; for (let i = 0; i < 480; i++) { const id = E.ids[i % 6], lv = 1 + (i % 8), t0 = performance.now(); E.gen(id, lv); max = Math.max(max, performance.now() - t0); } return Math.round(max); });
    add('Rechenzeit: eine neue Aufgabe braucht nie über 1 s (480 Aufgaben, längste ' + T + ' ms)', T < 1000, String(T));
    await page.context().close();
  });

  /* ======================= Sprache: Hören mit und ohne englische Stimme ======================= */
  const START = async (page, f, voice) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate(([g, v]) => { LT.k4.en.voice = v === 'none' ? null : v || null; LT.speech._enTest = v === 'hear' ? true : undefined; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, [GAME, voice || 'hear']);
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'enwort');
    await page.waitForSelector('.en-q');
    await page.waitForTimeout(250);
  };
  const ANS = (page, right) => page.evaluate(`(${ANSWER})(${right})`);

  if (only('spielen')) await guard('Sprache', async () => {
    const bad = [];
    // 1. Mit englischer Stimme (simuliert): ▶ spricht nur nach dem Tippen, genau den englischen Text; nie von selbst
    let page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      window.__said = [];
      const S = LT.speech, o = S.sayEn;
      S.sayEn = function (t, opts) { window.__said.push([t, opts && opts.rate || 0.85]); return o.apply(S, arguments); };
      const og = S.say;
      S.say = function (t) { window.__said.push(['DE', String(t)]); return og.apply(S, arguments); };
    });
    await START(page, { skill: 'enhoer', kind: 'hword', lv: 3, pool: 20 }, 'hear');
    await page.waitForTimeout(700);
    const r1 = await page.evaluate(() => ({ note: !!document.querySelector('.en-note'), play: !!document.querySelector('.en-play'), slow: !!document.querySelector('.en-slow'), saidEn: window.__said.filter((x) => x[0] !== 'DE').length, audio: window.__ft.fig.audio, mode: LT.k4.en.mode() }));
    if (r1.note || !r1.play || !r1.slow || r1.mode !== 'hear') bad.push('mit Stimme: Anzeige ' + JSON.stringify(r1));
    if (r1.saidEn !== 0) bad.push('mit Stimme: es wurde schon vor dem Tippen englisch gesprochen ' + r1.saidEn);
    await page.click('.en-play');
    await page.waitForTimeout(100);
    await page.click('.en-slow');
    await page.waitForTimeout(100);
    const r2 = await page.evaluate(() => ({ said: window.__said.filter((x) => x[0] !== 'DE'), audio: window.__ft.fig.audio }));
    if (r2.said.length !== 2 || r2.said[0][0] !== r2.audio || r2.said[1][0] !== r2.audio || !(r2.said[1][1] < r2.said[0][1])) bad.push('▶ und 🐢: ' + JSON.stringify(r2));
    const bub = await page.evaluate(() => { const b = document.querySelector('.bubble'); return b ? b.textContent : ''; });
    if (bub && bub.toLowerCase().includes(String(await page.evaluate(() => window.__ft.fig.audio)).toLowerCase())) bad.push('Flos Sprechblase zeigt das gehörte englische Wort: ' + bub);
    // Nach dem ersten Fehler wird noch einmal langsam gesprochen
    const n0 = await page.evaluate(() => window.__said.length);
    await ANS(page, false);
    await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
    await page.waitForTimeout(150);
    const r3 = await page.evaluate((n) => window.__said.slice(n), n0);
    if (!r3.some((x) => x[0] !== 'DE' && x[1] < 0.85)) bad.push('nach dem ersten Fehler wird nicht langsam wiederholt ' + JSON.stringify(r3));
    // Deutsche Stimme bleibt unberührt: die Anweisung ist deutsch und enthält kein englisches Hörwort
    const de = await page.evaluate(() => window.__said.filter((x) => x[0] === 'DE').map((x) => x[1]).filter((x) => x.includes(window.__ft.a)));
    if (de.length) bad.push('die deutsche Stimme liest das englische Lösungswort vor');
    await page.context().close();

    // 2. Ohne englische Stimme (Standard im Browser ohne Stimmen): Leseaufgaben mit Hinweis, kein ▶, kein Absturz, Spiel läuft weiter
    page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    const sys = await page.evaluate(() => ({ has: LT.speech.hasEnglish(), mode: LT.k4.en.mode(), why: LT.k4.en.readWhy() }));
    if (sys.has || sys.mode !== 'read' || sys.why !== 'novoice') bad.push('ohne Stimme: Modus ' + JSON.stringify(sys));
    const kindsH = ['hword', 'hnum', 'hsent', 'htime', 'dikt'];
    for (const kind of kindsH) {
      await START(page, { skill: 'enhoer', kind, lv: 8, pool: 20 }, 'none');
      const r = await page.evaluate(() => ({ note: (document.querySelector('.en-note') || {}).textContent || '', noteKind: (document.querySelector('.en-note') || { dataset: {} }).dataset.note, play: !!document.querySelector('.en-play, .en-slow, .en-say'), reading: !!window.__ft.reading, speak: window.__ft.speak,
        q: document.querySelector('.en-q').textContent, opts: document.querySelectorAll('.en-opt, .en-piece').length }));
      if (!r.reading || !/keine englische Stimme/.test(r.note) || r.noteKind !== 'novoice' || r.play || r.speak || r.opts < 2) bad.push(kind + ' ohne Stimme: ' + JSON.stringify(r).slice(0, 200));
      // spielbar: einmal richtig
      await ANS(page, true);
      await page.waitForFunction(() => document.querySelector('.k4-fb.is-ok') || window.__gens >= 2, null, { timeout: 8000 });
    }
    // ausgeschaltetes Vorlesen
    await page.evaluate(() => { LT.progress.settings().speechMode = 'off'; });
    const why = await page.evaluate(() => [LT.k4.en.mode(), LT.k4.en.readWhy()]);
    if (why[0] !== 'read' || why[1] !== 'off') bad.push('Vorlesen aus: ' + JSON.stringify(why));
    await START(page, { skill: 'enhoer', kind: 'hword', lv: 2, pool: 20 }, 'none');
    const off = await page.evaluate(() => (document.querySelector('.en-note') || {}).textContent || '');
    if (!/ausgeschaltet/.test(off)) bad.push('Hinweis bei ausgeschaltetem Vorlesen fehlt: ' + off);
    // sayEn ohne Stimme: kein Absturz, deutsche Sprachausgabe unberührt
    const sx = await page.evaluate(async () => {
      LT.progress.settings().speechMode = 'tap';
      const S = LT.speech; const r = [];
      r.push(await S.sayEn(''), await S.sayEn('Hello'));
      const lang = S.voice && S.voice.lang;
      r.push(!S.speaking, (S.voice && S.voice.lang) === lang);
      const ok = await S.say('Hallo').then(() => true, () => false);
      r.push(ok);
      return r;
    });
    if (sx[0] !== false || !sx[2] || !sx[3] || !sx[4]) bad.push('sayEn/say: ' + JSON.stringify(sx));
    await page.context().close();
    add('Sprachausgabe: mit englischer Stimme (simuliert) spricht ▶ nur nach dem Tippen genau das englische Wort (🐢 langsamer), nach dem ersten Fehler wird langsam wiederholt, die deutsche Stimme liest nie die Lösung; ohne englische Stimme erscheinen alle 5 Hör-Arten als Leseaufgaben mit Hinweis (kein ▶, spielbar), ebenso bei ausgeschaltetem Vorlesen; sayEn stürzt nicht ab und stört die deutsche Stimme nicht', bad.length === 0, bad.slice(0, 5).join(' | '));
  });

  /* ======================= Spielen durch Antippen ======================= */
  if (only('spielen')) await guard('Spielen', async () => {
    const p0 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await loadKinds(p0); await p0.context().close();
    const bad = [];
    const have = KINDS.map(([s, k]) => s + ':' + k).sort().join();
    if (have !== EXPECT_KINDS.slice().sort().join()) bad.push('Arten weichen ab: ' + JSON.stringify({ fehlt: EXPECT_KINDS.filter((k) => !have.split(',').includes(k)) }));
    for (const [skill, kind, lv] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      const nm = `${skill}/${kind}${lv}`;
      try {
        await START(page, { skill, kind, lv, pool: 60 }, 'hear');
        const t1 = await page.evaluate(() => ({ ui: window.__ft.ui, k: window.__ft.k }));
        if (t1.k !== kind) bad.push(nm + ' erzwungene Art ' + JSON.stringify(t1));
        const before = await page.evaluate(() => ({ ok: !!document.querySelector('.k4-fb.is-ok'), tip: !!document.querySelector('.k4-fb.is-tip'), q: document.querySelector('.en-q').textContent.length }));
        if (before.ok || before.tip || before.q < 8) bad.push(nm + ' Anfang ' + JSON.stringify(before));
        // Fall 1: gleich richtig
        await ANS(page, true);
        await page.waitForSelector('.k4-fb.is-ok', { timeout: 6000 });
        const ok = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, say: !!document.querySelector('.en-say') }));
        if (!/Richtig/.test(ok.fb)) bad.push(nm + ' Rückmeldung ' + ok.fb.slice(0, 40));
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 15000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(nm + ' richtig: ' + JSON.stringify(r1));
        // Fall 2: falsch → Tipp (ohne „Weiter“), nochmal falsch → Lösung + „Weiter“
        await page.waitForFunction(() => window.__gens >= 2 && document.querySelector('.en-q') && !document.querySelector('.k4-fb.is-ok') && !document.querySelector('.k4-next'), null, { timeout: 8000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__ft.tip, full: window.__ft.full, a: window.__ft.a }));
        const w1 = await ANS(page, false);
        if (/keine falsche|nicht bereit/.test(w1)) { bad.push(nm + ' ' + w1); await page.context().close(); continue; }
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht’s/.test(tip) || !tip.includes(t2.tip.slice(0, 20))) bad.push(nm + ' Tipp fehlt/abweichend: ' + tip.slice(0, 70));
        if (await page.$('.k4-next')) bad.push(nm + ' „Weiter“ schon nach dem ersten Fehler');
        await page.waitForTimeout(800);
        const second = await ANS(page, false);
        if (/keine falsche|nicht bereit/.test(second)) {
          // nur zwei Antworten (is/are, can/can’t): nach dem Tipp bleibt nur die richtige; sie zählt trotzdem nicht als „auf Anhieb“
          const two = await page.evaluate(() => window.__ft.ui === 'pick' && window.__ft.opts.length === 2);
          if (!two) bad.push(nm + ' zweiter Fehler: ' + second);
          await ANS(page, true);
          await page.waitForSelector('.k4-fb.is-ok', { timeout: 6000 });
        } else {
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), right: !!document.querySelector('.is-right') }));
          if (!/Die Lösung/.test(miss.fb) || !miss.next || !miss.right) bad.push(nm + ' Lösung/Weiter fehlt: ' + JSON.stringify(miss).slice(0, 120));
          await tapNext(page);
        }
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 8000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(nm + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(nm + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add(`Durchspielen je Art (${KINDS.length} Aufgabenarten, je auf der höchsten Stufe der Art): richtig zählt auf Anhieb, falsch zeigt den Tipp (ohne „Weiter“), zweimal falsch zeigt die Lösung mit „Weiter“, der Fehler wird für morgen gemerkt`,
      bad.length === 0 && KINDS.length === EXPECT_KINDS.length, bad.slice(0, 4).join(' | ') + ' (Arten ' + KINDS.length + ')');
  });

  /* [echtes Antippen] mit der Maus: Auswahlknopf und Bausteine mit „Prüfen“, „Zurück“ und Entfernen aus der Antwortzeile */
  if (only('spielen')) await guard('Echtes Antippen', async () => {
    const bad = [];
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'ensatz', kind: 'ordnen', lv: 6, pool: 10 }, 'hear');
    await page.waitForTimeout(900);
    const t = await page.evaluate(() => ({ a: window.__ft.a, opts: window.__ft.opts }));
    const clickPiece = async (w) => {
      const idx = await page.evaluate((word) => { const ps = [...document.querySelectorAll('.en-piece')]; const i = ps.findIndex((p) => p.dataset.piece === word && !p.disabled); if (i < 0) return null; const r = ps[i].getBoundingClientRect(); ps[i].scrollIntoView({ block: 'center' }); const r2 = ps[i].getBoundingClientRect(); const el = document.elementFromPoint(r2.left + r2.width / 2, r2.top + r2.height / 2); return { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2, over: !!(el && el.closest('.en-piece')) }; }, w);
      if (!idx || !idx.over) { bad.push('Baustein „' + w + '“ nicht antippbar ' + JSON.stringify(idx)); return false; }
      await page.mouse.click(idx.x, idx.y);
      return true;
    };
    const go = await page.evaluate(() => document.querySelector('.en-go').disabled);
    if (!go) bad.push('„Prüfen“ ist schon vor dem Legen frei');
    await clickPiece(t.a[0]);
    const back = await page.evaluate(() => document.querySelectorAll('.en-slot.is-filled').length);
    await page.click('.en-back');
    const back2 = await page.evaluate(() => document.querySelectorAll('.en-slot.is-filled').length);
    if (back !== 1 || back2 !== 0) bad.push('Zurück: ' + back + '→' + back2);
    await clickPiece(t.a[0]);
    await clickPiece(t.a[1]);
    await page.click('.en-slot.is-filled[data-slot="0"]'); // erstes Teil wieder herunternehmen
    const rem = await page.evaluate(() => [...document.querySelectorAll('.en-slot.is-filled')].map((s) => s.textContent));
    if (rem.length !== 1 || rem[0] !== t.a[1]) bad.push('Entfernen aus der Antwortzeile: ' + JSON.stringify(rem));
    await page.click('.en-back');
    for (const w of t.a) if (!(await clickPiece(w))) break;
    const full = await page.evaluate(() => ({ go: document.querySelector('.en-go').disabled, slots: document.querySelectorAll('.en-slot.is-filled').length, used: document.querySelectorAll('.en-piece.is-used').length }));
    if (full.go || full.slots !== t.a.length || full.used !== t.a.length) bad.push('volle Zeile: ' + JSON.stringify(full));
    await page.click('.en-go');
    await page.waitForSelector('.k4-fb.is-ok', { timeout: 6000 }).catch(() => bad.push('richtige Reihenfolge nicht angenommen'));
    await page.context().close();
    // Auswahl: mit der Maus auf einen falschen und dann den richtigen Knopf
    const p2 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(p2, { skill: 'ensatz', kind: 'be', lv: 2, pool: 10 }, 'hear');
    await p2.waitForTimeout(900);
    const pos = (right) => p2.evaluate((rt) => { const o = [...document.querySelectorAll('.en-opt')].find((x) => rt ? x.dataset.testCorrect === '1' : x.dataset.testCorrect !== '1' && !x.disabled); o.scrollIntoView({ block: 'center' }); const r = o.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, over: !!(el && el.closest('.en-opt')), w: Math.round(r.width), h: Math.round(r.height) }; }, right);
    const pw = await pos(false);
    if (!pw.over) bad.push('falscher Knopf nicht obenauf ' + JSON.stringify(pw)); else await p2.mouse.click(pw.x, pw.y);
    await p2.waitForSelector('.k4-fb.is-tip', { timeout: 5000 });
    await p2.waitForTimeout(500);
    const pr = await pos(true);
    if (!pr.over || pr.h < 44) bad.push('richtiger Knopf nicht obenauf/zu klein ' + JSON.stringify(pr)); else await p2.mouse.click(pr.x, pr.y);
    await p2.waitForSelector('.k4-fb.is-ok', { timeout: 5000 }).catch(() => bad.push('richtiger Knopf nach Fehler nicht angenommen'));
    await p2.waitForFunction(() => { const x = LT.progress.profile.k4.skills.ensatz; return x && x.n === 1 && x.ok === 0; }, null, { timeout: 12000 }).catch(() => bad.push('nach falsch + richtig zählt der Treffer nicht als „nicht auf Anhieb“'));
    await p2.context().close();
    add('Echtes Antippen mit der Maus: Bausteine legen, „Zurück“, Entfernen aus der Antwortzeile, „Prüfen“ erst bei voller Zeile; Auswahlknopf liegt obenauf (≥ 44 px), ein falscher Tipp gibt den Hinweis, danach zählt der richtige als „nicht auf Anhieb“', bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  /* [Bild danach] „Was bedeutet …?“: Das Bild würde die Antwort verraten und erscheint erst nach dem Lösen (richtig oder nach dem zweiten Fehler) */
  if (only('spielen')) await guard('Bild danach', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    const bad = [];
    for (const right of [true, false]) {
      await page.evaluate(() => { const E = LT.k4.en, g = E.__orig || (E.__orig = E.__gen || E.gen); E.__gen = (id, lv) => { for (;;) { const t = g(id, lv); if (t.k !== 'en2de' || LT.k4.ed.byEn[t.p.w].pic) return t; } }; });
      await START(page, { skill: 'enwort', kind: 'en2de', lv: 2, pool: 10 }, 'hear');
      const pic = await page.evaluate(() => LT.k4.ed.byEn[window.__ft.p.w].pic);
      const seen = () => page.evaluate((e) => ({ text: document.querySelector('.en-wrap').textContent.includes(e), card: !!document.querySelector('.en-emoji') }), pic);
      const v0 = await seen();
      if (!pic || v0.text || v0.card) bad.push(`vor der Antwort sichtbar: ${pic} ${JSON.stringify(v0)}`);
      await page.waitForTimeout(900);
      await ANS(page, right);
      if (!right) {
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const v1 = await seen();
        if (v1.text || v1.card) bad.push('beim Tipp sichtbar: ' + pic);
        await page.waitForTimeout(900);
        await ANS(page, false);
      }
      await page.waitForSelector(right ? '.k4-fb.is-ok' : '.k4-fb.is-miss', { timeout: 6000 });
      if (!(await seen()).text) bad.push(`nach der ${right ? 'richtigen Antwort' : 'Lösung'} fehlt das Bild ${pic}`);
    }
    add('„Was bedeutet …?“: das Bild zum Wort erscheint nicht vor der Antwort und nicht beim Tipp, sondern erst nach dem Lösen (richtig oder nach dem zweiten Fehler)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Beruhigungszeit] */
  if (only('spielen')) await guard('Beruhigungszeit', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'enwort', kind: 'en2de', lv: 2, pool: 10 }, 'hear');
    const bad = [];
    const st0 = await page.evaluate(() => { const n = document.querySelector('.en-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st0 || !st0.cls || st0.pe !== 'none') bad.push('Eingabebereich nimmt direkt nach dem Aufbau noch Berührungen an: ' + JSON.stringify(st0));
    await page.waitForTimeout(900);
    const st1 = await page.evaluate(() => { const n = document.querySelector('.en-wrap'); return n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }; });
    if (!st1 || st1.cls || st1.pe === 'none') bad.push('Eingabebereich bleibt nach der Beruhigungszeit gesperrt: ' + JSON.stringify(st1));
    add('Beruhigungszeit: direkt nach dem Aufbau einer Aufgabe nimmt der Eingabebereich keine Berührung an (Doppeltippen), nach 0,7 s schon', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* [Anfang oben] */
  if (only('spielen')) await guard('Anfang oben', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 375, height: 667 } });
    await START(page, { skill: 'enlesen', kind: 'mc', lv: 8, pool: 20 }, 'hear');
    const bad = [];
    await page.waitForTimeout(800);
    await page.evaluate(() => { const st = document.querySelector('.stage'); st.scrollTop = st.scrollHeight; });
    const sc = await page.evaluate(() => document.querySelector('.stage').scrollTop);
    await ANS(page, true);
    await page.waitForFunction(() => window.__gens >= 2 && document.querySelector('.en-q') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: 15000 });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const st = document.querySelector('.stage'), q = document.querySelector('.en-q'); return { top: st.scrollTop, qTop: q.getBoundingClientRect().top, stTop: st.getBoundingClientRect().top }; });
    if (r.top !== 0) bad.push('Bühne nicht oben: ' + r.top + ' (vorher ' + sc + ')');
    if (r.qTop < r.stTop - 1) bad.push('Frage oben abgeschnitten: ' + JSON.stringify(r));
    add('Nach dem Aufgabenwechsel steht die Bühne ganz oben und die Frage ist sichtbar (375×667, vorher nach unten gescrollt)', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const E = LT.k4.en;
      E.voice = 'hear';
      let t = null; for (let i = 0; i < 200 && !t; i++) { const x = E.gen('endialog', 3); if (x.k === 'antwort') t = x; }
      t = E.build('endialog', t.k, JSON.parse(JSON.stringify(t.p)));
      LT.progress.profile.k4.skills.endialog = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 3 };
      window.__rt = t;
    });
    await page.evaluate((g) => { LT.k4.en.voice = 'hear'; LT.speech._enTest = true; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="endialog"]');
    await page.waitForSelector('.en-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.en-q').textContent, want: window.__rt.q,
      opts: [...document.querySelectorAll('.en-opt')].map((n) => n.dataset.opt).join('|'), wantOpts: window.__rt.opts.join('|'), bubble: (document.querySelector('.en-bubble-q') || {}).textContent, wantBubble: window.__rt.fig.bubble }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“), mit derselben Frage, denselben Antworten und derselben Sprechblase (aus Art + Bauplan neu aufgebaut)', r.review && r.q === r.want && r.opts === r.wantOpts && r.bubble === r.wantBubble, JSON.stringify(r));
    await page.context().close();
    // Prüfbefund Integration N1: eine gemerkte Fehlaufgabe aus einem älteren Datenstand (p.dv fehlt oder ist anders) wird NICHT mehr abgespielt, sondern durch eine neue ersetzt;
    // sie wird dabei vergessen und die neue zählt für die Mission „Auffrischer“ (sonst bliebe sie ewig fällig). Der vorige Stand gilt weiter.
    for (const mode of ['alt', 'ohne', 'vorstand', 'aktuell']) {
      const wieder = mode === 'aktuell' || mode === 'vorstand';
      const pg = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      await pg.evaluate((md) => {
        const E = LT.k4.en;
        E.voice = 'hear';
        let t = null; for (let i = 0; i < 200 && !t; i++) { const x = E.gen('endialog', 3); if (x.k === 'antwort') t = x; }
        const p = JSON.parse(JSON.stringify(t.p));
        if (md === 'alt') p.dv = 'veraltet'; else if (md === 'ohne') delete p.dv; else if (md === 'vorstand') p.dv = '6o8o0r';
        p.q = 'ALTER-TEXT'; // erkennbar: stünde dieser Text im Spiel, wäre die alte Aufgabe wiedergegeben worden
        window.__stale = { dv: t.p.dv, cur: E.dataVersion };
        LT.progress.profile.k4.skills.endialog = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p }], mx: 3 };
        LT.progress.profile.k4.ms = {}; // die Tagesmissionen neu bestimmen: jetzt ist eine Fehlaufgabe fällig
        window.__ms = [LT.k4s.missions.dueCount(), LT.k4s.missions.today().list[0]];
      }, mode);
      await pg.evaluate((g) => { LT.k4.en.voice = 'hear'; LT.speech._enTest = true; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
      await pg.waitForSelector('.k4-skill');
      await pg.click('.k4-skill[data-skill="endialog"]');
      await pg.waitForSelector('.en-q');
      const rr = await pg.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), v: window.__stale }));
      const nach = await pg.evaluate(async () => {
        const M = LT.k4s.missions;
        for (let i = 0; i < 100 && !(LT.k4.skills().endialog.n > 4); i++) { if (!i && LT.test.solver) LT.test.solver(); const b = document.querySelector('.k4-next'); if (b) b.click(); await new Promise((r) => setTimeout(r, 100)); }
        return { vor: [window.__ms[0], window.__ms[1].defs[0].t, window.__ms[1].done], n: LT.k4.skills().endialog.n, due: M.dueCount(), rep: LT.k4.skills().endialog.rep || null, done: M.today().list[0].done };
      });
      add(`Gemerkte Fehlaufgabe (Datenstand ${mode}): nach der ersten Aufgabe ist nichts mehr fällig und die Mission „Auffrischer“ erfüllt`,
        nach.vor.join() === '1,rev,false' && nach.n === 5 && nach.due === 0 && !nach.rep && nach.done, JSON.stringify(nach));
      add(wieder ? `Gemerkte Fehlaufgabe mit gültigem Datenstand (${mode}) wird wiederholt` : `Gemerkte Fehlaufgabe aus einem älteren Datenstand (p.dv ${mode === 'alt' ? 'anders' : 'fehlt'}) wird nicht wiederholt, es kommt eine neue Aufgabe`,
        wieder ? rr.review && rr.v.dv === rr.v.cur : !rr.review && rr.v.dv === rr.v.cur, JSON.stringify(rr));
      await pg.context().close();
    }
    {
      const K = lintE.load();
      K.en.voice = 'hear';
      // je Aufgabenart eine gespeicherte Aufgabe des vorigen Standes (Rätseltexte gab es dort noch nicht): baut sich unverändert auf und ist lösbar
      const alte = require('../lib/en-altstaende.json'), bad = [];
      alte.forEach(([id, k, p, q, a]) => { let t = null; try { t = K.en.build(id, k, p); } catch (e) { /* unten gemeldet */ } if (!t || !K.en.repeatable(p.dv) || t.q !== q || JSON.stringify(t.a) !== JSON.stringify(a) || !K.en.check(t, a) || K.en.lint(t).concat(K.en.verify(t)).length) bad.push(id + ':' + k); });
      add('Gespeicherte Fehlaufgaben des vorigen Datenstandes: alle Arten lassen sich weiter aufbauen und lösen', alte.map(([id, k]) => id + ':' + k).sort().join() === EXPECT_KINDS.filter((k) => k !== 'enlesen:raet').sort().join() && !bad.length && !K.en.repeatable('veraltet') && !K.en.repeatable(undefined), JSON.stringify([alte.length, bad]));
      const v0 = K.en.versionOf(K.ed);
      K.ed.V[0].de = K.ed.V[0].de + 'x';
      add('Datenstand: ändert sich ein Wort in en-daten.js, ändert sich auch E.versionOf (sonst würde die Fehlaufgabe nicht ersetzt)', K.en.versionOf(K.ed) !== v0 && /^[0-9a-z]+$/.test(v0), v0);
    }
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate((g) => { LT.k4.en.voice = 'hear'; LT.speech._enTest = true; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, GAME);
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'),
      small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent), note: !!document.querySelector('.en-pick .en-note:not(.is-soft)') }));
    add('Auswahl: sechs Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px, (mit englischer Stimme) kein Hinweis auf Leseaufgaben', pick.skills === 6 && pick.mix && pick.small >= 44 && pick.names.join() === TITLES.join() && !pick.note, JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.en-q');
    const skills = new Set();
    for (let i = 0; i < 240; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), sk: ((document.querySelector('.k4-chip-name') || {}).textContent) || '' }));
      if (s.st.ended) break;
      if (s.sk) skills.add(s.sk);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('english'), items: Object.keys((LT.progress.profile.items || {}).english || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    add('Runde „Gemischt“ mit dem Test-Löser (lösen über die Oberfläche): endet nach 8 Aufgaben, Fertigkeiten bekommen Stand, mehrere Fertigkeiten kommen vor',
      end.ended && end.rec.rounds === 1 && skills.size >= 3 && end.skills.filter((k) => IDS.includes(k)).length >= 3, JSON.stringify([[...skills], end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate((g) => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame(g, { from: 'area' }); }, GAME);
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.en-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.en-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
  });

  /* ======================= Insel 2D und 3D ======================= */
  if (only('welt')) await guard('Insel 2D', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 844, height: 390 } });
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('englisch4'); });
    await page.waitForSelector('.game-card');
    await page.waitForTimeout(300);
    const R = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.game-card')].map((n) => n.getAttribute('aria-label')),
      small: Math.min(...[...document.querySelectorAll('.game-card')].map((n) => n.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth <= innerWidth + 1,
      title: (document.querySelector('.area-title, h1, .topbar-title') || {}).textContent || '' }));
    add('2D-Insel „English Corner“: zeigt das Spiel „English“ (Lernstufe Klasse 4), Tippfläche ≥ 44 px, kein seitliches Scrollen', R.cards.includes('English') && R.small >= 44 && R.sw, JSON.stringify(R));
    await page.evaluate(() => { [...document.querySelectorAll('.game-card')].find((n) => n.getAttribute('aria-label') === 'English').click(); });
    await page.waitForSelector('.k4-skill, .k4-mix, .intro, .preview', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(400);
    const g = await page.evaluate(() => ({ game: LT.engine.current && LT.engine.current.id, pick: !!document.querySelector('.k4-mix') }));
    add('Die Spielkarte startet English (Auswahl der Fertigkeit erscheint)', g.game === GAME && g.pick, JSON.stringify(g));
    add('Keine Fehler in der Konsole (Insel 2D)', errs.length === 0, errs.join(' | '));
    await page.context().close();
    // Karte Klasse 4: sechs Inseln mit der neuen
    const p2 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 844, height: 390 } });
    const M = await p2.evaluate(() => { const ids = LT.areas.filter((a) => a.grade === 4).map((a) => a.id); return { ids, shown: LT.areas.filter((a) => LT.areaShown(a)).map((a) => a.id).filter((i) => ids.includes(i)), englishK1: LT.areaShown('englisch4', 'klasse1') }; });
    add('Klasse 4 hat sechs Inseln und „englisch4“ gehört dazu (nur in der Lernstufe Klasse 4 sichtbar)', M.ids.includes('englisch4') && M.shown.includes('englisch4') && !M.englishK1, JSON.stringify(M));
    await p2.context().close();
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
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('englisch4'); });
    await page.waitForSelector('.game-card');
    const f0 = await page.evaluate(() => LT.w3d.stats.frames);
    await page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW).catch(() => {});
    const R = await page.evaluate(() => {
      const isl = LT.w3d.islands.englisch4, names = [], root = isl && (isl.group || isl);
      let tris = 0, meshes = 0;
      if (root && root.traverse) root.traverse((o) => { if (o.name) names.push(o.name); if (o.isMesh) { meshes++; const g = o.geometry; tris += g && g.index ? g.index.count / 3 : g && g.attributes.position ? g.attributes.position.count / 3 : 0; } });
      return { has: !!isl, names: ['telefonzelle', 'uhrturm', 'briefkasten'].map((n) => names.filter((x) => x === n).length), frames: LT.w3d.stats.frames, meshes, tris: Math.round(tris), anchors: !!(isl && isl.anchors && isl.anchors.label && isl.anchors.focus) };
    });
    /* [Wahrzeichen frei] Telefonzelle, Uhrturm und Briefkasten überdecken einander und die anderen Dinge nicht (Grundflächen) */
    const O = await page.evaluate(() => {
      const isl = LT.w3d.islands.englisch4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE, rows = [];
      if (!root || !root.children || !THREE) return { err: 'keine Insel' };
      root.updateMatrixWorld(true);
      root.children.forEach((c, i) => { const b = new THREE.Box3().setFromObject(c); if (b.isEmpty()) return; const sz = b.getSize(new THREE.Vector3()); rows.push({ n: c.name || ('#' + i), x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: b.min.y, y1: b.max.y, w: sz.x, d: sz.z, h: sz.y }); });
      return { rows };
    });
    const MINE = ['telefonzelle', 'uhrturm', 'briefkasten'];
    const BIG = ['wiese', 'beschriftung', 'merged', 'beweglich', 'boden', 'insel', 'gras'];
    const mine = (O.rows || []).filter((r) => MINE.includes(r.n));
    const hits = [];
    mine.forEach((a) => (O.rows || []).forEach((b) => {
      if (a === b || BIG.includes(b.n) || b.w >= 8 || b.d >= 8) return;
      if (b.x0 < a.x1 - 0.05 && b.x1 > a.x0 + 0.05 && b.z0 < a.z1 - 0.05 && b.z1 > a.z0 + 0.05 && b.y0 < a.y1 && b.y1 > a.y0) hits.push(a.n + '×' + b.n);
    }));
    const size = Math.max(0, ...mine.map((r) => Math.max(r.w, r.d)));
    add('3D-Insel „English Corner“: Telefonzelle, Uhrturm und Briefkasten stehen je einmal, überdecken kein anderes Wahrzeichen (Grundflächen frei), Anker für Beschriftung und Kamera vorhanden',
      !O.err && R.has && R.names.every((n) => n === 1) && hits.length === 0 && R.anchors, JSON.stringify([R.names, hits, O.err, R.anchors]) + ' alle: ' + (O.rows || []).map((r) => r.n + ':' + [r.x0, r.x1, r.z0, r.z1].map((v) => Math.round(v * 10) / 10).join('/')).join(' '));
    add('3D-Insel „English Corner“: bleibt klein und billig (Wahrzeichen unter 2 Einheiten Grundfläche, weniger als 40 000 Dreiecke, zusammengefasstes Gitter), Bilder laufen, keine Fehler', started === true && size < 2.2 && R.tris < 40000 && R.meshes < 120 && R.frames > f0 && errs.length === 0, JSON.stringify([started, R, f0, size]) + errs.join(' | '));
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
    const check = async (label) => {
      stage().scrollTop = 0; await wait(80);
      const q = $('.en-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      $$('.en-opt, .en-piece, .en-slot.is-filled, .en-go, .en-back, .en-play, .en-slow, .en-say, .k4-next').forEach((n, i) => { if (n.offsetWidth > 0 && !n.disabled) reachable(n, label + ' ' + n.className + ' ' + i); else if (n.offsetWidth > 0) chk(n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5, label + ' ' + n.className + ' (gesperrt) zu klein'); });
      inBox('.en-opt, .en-piece, .en-q', label);
      $$('.en-card, .en-opts, .en-slots, .en-bank, .k4-chip, .k4-fb, .en-q, .en-tools, .en-note').forEach((n, i) => { if (n.offsetWidth > 0) { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': ' + (n.getAttribute('class') || n.tagName) + ' ' + i + ' seitlich ' + box(n)); } });
      const svg = $('.en-clockcard svg');
      if (svg) { const r = R(svg); chk(r.width >= 90 && r.height >= 90, label + ': Uhr zu klein ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
      $$('.en-opt.is-clock svg').forEach((s) => { const r = R(s); chk(r.width >= 46 && r.height >= 46, label + ': kleine Uhr zu klein ' + Math.round(r.width)); });
      noHScroll(label); infinite($('.en-wrap'), label);
      stage().scrollTop = 0;
    };
  `;
  const SHOTS = process.env.EN_SHOTS || '';
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      await loadKinds(page);
      // je Aufbau (Oberfläche, Bildart, Antwortart, Länge, Zahl der Antworten) eine Art, dazu die Hörart im Lesemodus
      const sig = await page.evaluate((kinds) => {
        const E = LT.k4.en, seen = {}, keep = [];
        E.voice = 'hear';
        kinds.forEach(([sk, k, lv]) => {
          let t = null;
          for (let i = 0; i < 80 && !t; i++) { const x = E.gen(sk, lv); if (x.k === k) t = x; }
          if (!t) return;
          const f = t.fig || {};
          const key = [t.ui, t.optKind || '', f.emoji ? 'e' : f.clock ? 'c' : f.audio ? 'a' : f.gap !== undefined ? 'g' : f.bubble ? 'b' : f.text !== undefined ? 't' : '-', t.opts.length, (t.q || '').length > 60 ? 'L' : 'k'].join();
          if (!seen[key]) { seen[key] = 1; keep.push([sk, k, lv, 'hear']); }
        });
        E.voice = null;
        const top = (sk, k) => (kinds.find((x) => x[0] === sk && x[1] === k) || [0, 0, 8])[2];
        keep.push(['enhoer', 'hsent', top('enhoer', 'hsent'), 'read'], ['enhoer', 'dikt', top('enhoer', 'dikt'), 'read'], ['enlesen', 'mc', top('enlesen', 'mc'), 'hear'], ['enlesen', 'rid', top('enlesen', 'rid'), 'hear'], ['enlesen', 'raet', top('enlesen', 'raet'), 'hear'], ['endialog', 'sit', top('endialog', 'sit'), 'hear'], ['ensatz', 'ordnen', top('ensatz', 'ordnen'), 'hear'], ['enwort', 'letters', top('enwort', 'letters'), 'hear'], ['enzahl', 'uhr2', top('enzahl', 'uhr2'), 'hear']);
        return keep;
      }, KINDS);
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vname.replace('×', 'x')}-${n}.png`) }).catch(() => {}); };
      // Auswahl (mit und ohne Stimme)
      for (const mode of ['hear', 'none']) {
        await page.evaluate(([g, v]) => { LT.k4.en.voice = v === 'none' ? null : v; LT.speech._enTest = v === 'hear' ? true : undefined; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, [GAME, mode]);
        await page.waitForSelector('.k4-skill');
        await run('Auswahl ' + mode, `await wait(500); $$('.k4-skill, .k4-mix').forEach((n, i) => reachable(n, 'Auswahl ' + i)); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten'); $$('.en-note').forEach((n) => chk(R(n).right <= W + 1 && R(n).left >= -1, 'Hinweis seitlich'));`);
        await shot('auswahl-' + mode);
      }
      for (const [skill, kind, lv, mode] of sig) {
        const label = `${skill}/${kind}${lv}${mode === 'read' ? '(lesen)' : ''}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, pool: 40 })})`);
          await page.evaluate(([g, v]) => { LT.k4.en.voice = v === 'read' ? 'read' : 'hear'; LT.speech._enTest = v === 'read' ? undefined : true; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(g); }, [GAME, mode]);
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.en-q');
          await page.waitForTimeout(300);
          const got = await page.evaluate(() => window.__ft.k);
          if (got !== kind) bad.push(label + ' erzwungene Art war ' + got);
          await run(label, `await check('${label}');`);
          await shot(label.replace(/[\/()]/g, '-') + '-1');
          // falsch → Tipp → Lösung
          const w1 = await ANS(page, false);
          if (/keine falsche|nicht bereit/.test(w1)) { bad.push(label + ' ' + w1); continue; }
          await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
          await run(label + ' nach Tipp', `await wait(600); await check('${label} Tipp'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb));`);
          await shot(label.replace(/[\/()]/g, '-') + '-2tip');
          await page.waitForTimeout(800);
          const second = await ANS(page, false);
          if (/keine falsche|nicht bereit/.test(second)) continue;
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          await run(label + ' nach Lösung', `await wait(700); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          await shot(label.replace(/[\/()]/g, '-') + '-3lsg');
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: English (Auswahl mit und ohne Stimme; ${sig.length} Aufgabenarten mit unterschiedlichem Aufbau – Bild, Uhr, Hörkarte, Lückensatz, Sprechblase, Text, Bausteine, Buchstaben, Antworten als Text, Bild oder Uhr – je am Anfang, nach dem Tipp und nach der Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Knöpfe ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlose Animation`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
