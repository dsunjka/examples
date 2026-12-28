/* ==========================================================================
   English Corner – Aufgaben-Erzeuger (Englisch 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, Themen Freunde und Familie, Schule, Freizeit und Feste, Einkaufen).
   Reine Logik ohne Oberfläche: LT.k4.en = { SKILLS, byId, ids, gen, build, check, lint, verify, solve, metric, mode, … }.
   Daten: LT.k4.ed (en-daten.js): handgeschriebener Wortschatz, Sätze, Dialoge, Texte, Rätsel. Englisch ist durchgängig BRITISCH.

   Sechs Fertigkeiten mit je acht Stufen:
     enwort    Wörter           (Bild und Wort, englisch ↔ deutsch, was passt nicht?, Schreibweise wählen, Buchstaben ordnen)
     enhoer    Hören            (Wort, Zahl, Uhrzeit, Satz hören; Diktat durch Antippen. Ohne englische Gerätestimme: gleiche Aufgaben zum Lesen)
     ensatz    Sätze            (Lücke: am/is/are, have got/has got, -s, don’t/doesn’t, can, a/an, Mehrzahl, some/any, many/much, his/her, in/on/at, -ing; Wörter ordnen; richtigen Satz wählen)
     endialog  Dialoge          (passende Antwort, passende Äußerung zur Situation)
     enzahl    Zahlen, Zeit     (Zahlwörter, Rechnen, Uhrzeit britisch, Datum und Ordnungszahlen, Tage und Monate)
     enlesen   Lesen            (Texte: Fragen, auch über zwei Textstellen, richtig/falsch; Rätsel über Tiere, Berufe, Orte und Dinge)
   Eine Aufgabe: { skill, lv, k, p (nur Zahlen/Texte/Listen: enthält alles, damit „morgen wieder“ dieselbe Aufgabe ergibt), ui ('pick' | 'build'), q, fig (Bildbereich:
     { emoji } | { text } | { audio, read } | { clock } | { gap } | { bubble }), opts, optKind ('text' | 'emoji' | 'clock'), a (Text; bei 'build' Liste), tip („So geht’s“,
     verrät die Lösung nicht), rule (Regel nach dem Lösen), full (Lösungssatz), after (Bild erst nach dem Lösen), speak (englischer Text zum Anhören), m (Schwierigkeitsmaß) }.
   Die unabhängige Prüfung (eigene Regeln, eigenes Wörterbuch der Satzteile) steht in tests/lib/en-regeln.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const ED = K.ed;
  const E = (K.en = {});
  const pick = U.pick;
  const shuffle = U.shuffle;
  const chance = U.chance;
  const clampLv = (lv) => U.clamp(Math.round(lv), 1, 8);
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const uniq = (a) => Array.from(new Set(a));
  const V = ED.V;
  const byEn = ED.byEn;

  /* ======================= Hören oder Lesen? =======================
     'hear': eine englische Stimme steht bereit (LT.speech.hasEnglish), 'read': keine – dann stehen die Aufgaben der Fertigkeit „Hören“ als Lesetexte da. */
  E.voice = null; // Test: 'hear' | 'read' erzwingt den Modus
  const speechOff = () => !!(LT.progress && typeof LT.progress.speechMode === 'function' && LT.progress.speechMode() === 'off');
  E.mode = () => {
    if (E.voice) return E.voice;
    if (speechOff()) return 'read'; // Eltern haben das Vorlesen ganz ausgeschaltet
    return LT.speech && typeof LT.speech.hasEnglish === 'function' && LT.speech.hasEnglish() ? 'hear' : 'read';
  };
  /** Grund für den Lesemodus (für den Hinweis im Spiel): 'off' | 'novoice' | null */
  E.readWhy = () => (E.mode() === 'hear' ? null : E.voice === 'read' ? 'novoice' : speechOff() ? 'off' : 'novoice');

  /* ======================= Wortschatz-Helfer ======================= */
  /** Schwierigkeit eines Wortes: Stufe im Wortschatz, lange Wörter und Wortgruppen etwas schwerer */
  const wd = (w) => w.lv + (w.en.length >= 8 ? 0.5 : 0) + (w.en.indexOf(' ') >= 0 ? 0.5 : 0);
  E.wd = wd;
  const homSet = new Map();
  ED.HOM.forEach((g, i) => g.forEach((x) => homSet.set(x.toLowerCase(), i)));
  const homOf = (en) => (homSet.has(en.toLowerCase()) ? homSet.get(en.toLowerCase()) : -1);
  const synOf = (w) => {
    const keys = [];
    ED.SYN.forEach((g, i) => { if (g.indexOf(w.en) >= 0) keys.push('g' + i); });
    if (w.syn) keys.push('s' + w.syn);
    return keys;
  };
  const picOK = V.filter((w) => w.pic);
  const hasMiss = (w) => !!ED.MISS[w.en];
  const isWordLike = (w) => /^[A-Za-z]+$/.test(w.en);
  /** Wörter zweier Aufgaben-Antworten dürfen nicht gleich klingen, nicht bedeutungsgleich sein und nicht dasselbe Bild haben */
  function compatible(list) {
    const seen = new Set();
    for (const w of list) {
      const keys = synOf(w).concat(homOf(w.en) >= 0 ? ['h' + homOf(w.en)] : [], w.grp ? ['p' + w.grp] : [], ['pic' + (w.pic || '')], ['de' + w.de]);
      for (const k of keys) { if (k === 'pic') continue; if (seen.has(k)) return false; }
      keys.forEach((k) => seen.add(k));
    }
    return true;
  }
  /** n Wörter (ohne `w`), die mit w und untereinander verträglich sind */
  function others(w, n, filt) {
    let pool = shuffle(V.filter((x) => x !== w && (!filt || filt(x))));
    if (chance(0.7)) pool = pool.filter((x) => x.topic === w.topic).concat(pool.filter((x) => x.topic !== w.topic));
    const out = [w];
    for (const x of pool) {
      if (out.length > n) break;
      if (compatible(out.concat([x]))) out.push(x);
    }
    return out.length === n + 1 ? out.slice(1) : null;
  }
  /** Wörter derselben Wortart/ähnlicher Stufe bevorzugt (Ablenker wirken nicht zu leicht) */
  const near = (w, span) => (x) => x.pos === w.pos || (['n', 'nu', 'np'].includes(x.pos) && ['n', 'nu', 'np'].includes(w.pos));
  const nameOf = (w) => (w.pos === 'v' ? w.en : w.en);
  /** Deutsche Anzeige: Verben und Wörter wie im Wörterbuch */
  const deOf = (w) => w.de;

  /* ======================= Aufgabenbau ======================= */
  const SKILLS = [];
  const def = (s) => { SKILLS.push(s); return s; };
  /** Gemeinsame Felder; alles Anzeigerelevante steht in p, damit „morgen wieder“ dieselbe Aufgabe ergibt */
  function fin(skill, lv, p) {
    const q = JSON.parse(JSON.stringify(p));
    const t = { skill, lv, k: q.k, p, ui: q.ui || 'pick', q: q.q, fig: q.fig || null, opts: q.o, optKind: q.ok || 'text', a: q.a, tip: q.tip, rule: q.rule, full: q.full, after: q.after || '', speak: q.say || '', m: { d: q.d } };
    if (q.rd && E.mode() === 'read') { // gleiche Aufgabe zum Lesen statt Hören
      const r = q.rd;
      t.q = r.q; t.fig = r.fig || null; t.opts = r.o || t.opts; t.optKind = r.ok || t.optKind; t.a = r.a !== undefined ? r.a : t.a; t.ui = r.ui || t.ui; t.tip = r.tip || t.tip;
      t.rule = r.rule || t.rule; t.full = r.full || t.full; t.speak = ''; t.reading = true;
    } else if (q.rd) t.hearing = true;
    return t;
  }
  /** Stand der Daten und Erzeuger: steht in jeder gespeicherten Aufgabe (p.dv). Eine Fehlaufgabe von gestern wird nur wiederholt, wenn der Stand noch derselbe ist;
      sonst käme ein inzwischen korrigierter Text noch einmal. GEN_REV bei jeder inhaltlichen Änderung der Erzeuger erhöhen. */
  const GEN_REV = 'r4';
  E.versionOf = (ed) => {
    const src = JSON.stringify([GEN_REV, ['V', 'SENT', 'ORD', 'QA', 'QA_CONFLICT', 'SIT', 'ACT_CLUSTER', 'TEXTS', 'RID', 'RAET', 'LEX', 'SYN', 'HOM', 'MISS', 'PLW', 'ODD_OVERLAP', 'TOPICS', 'NAMES'].map((k) => (ed || ED)[k] || null)]);
    let h = 5381;
    for (let i = 0; i < src.length; i++) h = ((h * 33) ^ src.charCodeAt(i)) >>> 0;
    return h.toString(36);
  };
  E.dataVersion = E.versionOf();
  /** Frühere Stände, deren gemerkte Aufgaben weiter stimmen (alles Nötige steht in p; geprüft in tests/suites/english.js). Bei einer echten Korrektur nicht ergänzen. */
  const STILL_GOOD = ['6o8o0r'];
  E.repeatable = (dv) => dv === E.dataVersion || STILL_GOOD.indexOf(dv) >= 0;
  const mk = (skill, lv, p) => { p.lv = lv; p.dv = E.dataVersion; return fin(skill, lv, p); };
  const TOPIC = (w) => ED.TOPICS[w.topic];
  const q = (s) => `„${s}“`;

  /* ---------- Wortbilder: Hilfen ---------- */
  const ruleWord = (w) => `${q(w.en)} heißt auf Deutsch ${q(w.de)}.${w.ex ? ' Zum Beispiel: ' + w.ex : ''}`;
  const tipTopic = (w) => `Das Wort gehört zum Thema „${TOPIC(w)}“. Sprich die Wörter leise vor und streiche aus, was du sicher nicht meinst.`;

  /* ======================= enwort ======================= */
  /* wl: höchstens so schwere Wörter (wd); easy: Anteil der Aufgaben mit einem Wort der Wortstufe 1 (Anfangsunterricht), ohne Angabe beliebig; len: so viele Buchstaben mindestens
     beim Schreiben (spell, letters), denn „dog“ und „egg“ ordnet ein Zehnjähriger auf einen Blick */
  const WORT = [null,
    { kinds: [['bild', 1]], wl: 1.5, n: 3 },
    { kinds: [['bild', 1], ['en2de', 1]], wl: 1.5, n: 3 },
    { kinds: [['en2de', 1], ['de2en', 1]], wl: 2, n: 3 },
    { kinds: [['de2en', 1], ['odd', 1]], wl: 2, n: 4 },
    { kinds: [['spell', 2], ['de2en', 1]], wl: 2, n: 4 },
    { kinds: [['spell', 1], ['letters', 2]], wl: 2.5, n: 4 },
    { kinds: [['letters', 2], ['odd', 1], ['spell', 1]], wl: 3, n: 4, easy: 0.12, len: 5 },
    { kinds: [['letters', 2], ['spell', 1], ['de2en', 1]], wl: 4, n: 4, easy: 0.1, len: 5 },
  ];
  const KB = { bild: 0, en2de: 0.4, odd: 1.3, de2en: 1.0, spell: 1.8, letters: 2.4 };
  const pickKind = (c) => { const bag = []; c.kinds.forEach(([k, w]) => { for (let i = 0; i < w; i++) bag.push(k); }); return pick(bag); };
  const lexIn = (c, f) => V.filter((w) => wd(w) <= c.wl && (!c.only || c.only(w)) && (!f || f(w)));

  function genWort(lv) {
    const base = WORT[lv];
    for (let tries = 0; tries < 200; tries++) {
      const c = base.easy === undefined ? base : Object.assign({}, base, chance(base.easy) ? { only: (w) => w.lv === 1 } : { only: (w) => w.lv > 1 });
      const k = pickKind(c);
      const p = wortOf(k, lv, c);
      if (p) return mk('enwort', lv, p);
    }
    throw new Error('enwort: nichts gefunden ' + lv);
  }
  function wortOf(k, lv, c) {
    const nOpt = c.n;
    if (k === 'bild') {
      const w = pick(lexIn(c, (x) => x.pic));
      const o = others(w, nOpt - 1, (x) => x.pic && wd(x) <= c.wl + 0.5);
      if (!o) return null;
      const opts = shuffle([w].concat(o)).map((x) => x.en);
      return { k, w: w.en, ui: 'pick', q: 'Welches Wort passt zum Bild?', fig: { emoji: w.pic }, o: opts, a: w.en, tip: tipTopic(w), rule: ruleWord(w), full: `${w.pic} = ${w.en}`, d: KB.bild + 0.5 * wd(w) + 0.4 * (nOpt - 3) };
    }
    if (k === 'en2de') {
      const w = pick(lexIn(c));
      const o = others(w, nOpt - 1, near(w));
      if (!o) return null;
      const opts = shuffle([w].concat(o)).map(deOf);
      return { k, w: w.en, ui: 'pick', q: `Was bedeutet ${q(w.en)}?`, fig: null, after: w.pic, o: opts, a: w.de, say: w.en, tip: tipTopic(w), rule: ruleWord(w), full: `${w.en} = ${w.de}`, d: KB.en2de + 0.5 * wd(w) + 0.4 * (nOpt - 3) };
    }
    if (k === 'de2en') {
      const w = pick(lexIn(c, (x) => x.rev !== 0));
      const o = others(w, nOpt - 1, (x) => near(w)(x) && x.rev !== 0);
      if (!o) return null;
      const opts = shuffle([w].concat(o)).map((x) => x.en);
      return { k, w: w.en, ui: 'pick', q: `Wie heißt ${q(w.de)} auf Englisch?`, fig: null, o: opts, a: w.en, tip: tipTopic(w), rule: ruleWord(w), full: `${w.de} = ${w.en}`, d: KB.de2en + 0.5 * wd(w) + 0.4 * (nOpt - 3) };
    }
    if (k === 'odd') {
      const topics = ['ani', 'food', 'cloth', 'num', 'body', 'fam', 'house', 'weather', 'school', 'town'];
      const tA = pick(topics);
      const tB = pick(topics.filter((x) => x !== tA && !(ED.ODD_OVERLAP.includes(x) && ED.ODD_OVERLAP.includes(tA))));
      const pa = lexIn(c, (x) => x.topic === tA && x.pos !== 'x' && x.pos !== 'prep');
      const pb = lexIn(c, (x) => x.topic === tB && x.pos !== 'x' && x.pos !== 'prep');
      if (pa.length < nOpt - 1 || !pb.length) return null;
      const odd = pick(pb);
      let grp = null;
      for (let i = 0; i < 30 && !grp; i++) { const g = shuffle(pa).slice(0, nOpt - 1); if (compatible(g.concat([odd]))) grp = g; }
      if (!grp) return null;
      const opts = shuffle(grp.concat([odd])).map((x) => x.en);
      const dAvg = (grp.concat([odd])).reduce((s, x) => s + wd(x), 0) / nOpt;
      return { k, w: odd.en, g: grp.map((x) => x.en), ui: 'pick', q: 'Welches Wort passt nicht zu den anderen?', fig: null, o: opts, a: odd.en,
        tip: 'Drei Wörter gehören zum selben Thema. Überlege, was sie gemeinsam haben. Das vierte gehört nicht dazu.',
        rule: `${grp.map((x) => x.en).join(', ')} gehören zum Thema „${ED.TOPICS[tA]}“. ${q(odd.en)} (${odd.de}) gehört zu „${ED.TOPICS[tB]}“.`, full: odd.en, d: KB.odd + 0.5 * dAvg + 0.4 * (nOpt - 3) };
    }
    if (k === 'spell') {
      const w = pick(lexIn(c, (x) => isWordLike(x) && hasMiss(x) && (x.rev !== 0 || x.pic) && x.en.length >= (c.len || 3)));
      const miss = shuffle(ED.MISS[w.en]).slice(0, nOpt - 1);
      if (miss.length < nOpt - 1) return null;
      const opts = shuffle([w.en].concat(miss));
      const asku = w.pic ? { q: 'Wie schreibt man das Wort richtig?', fig: { emoji: w.pic } } : { q: `Wie schreibt man ${q(w.de)} richtig?`, fig: null };
      return { k, w: w.en, ui: 'pick', q: asku.q, fig: asku.fig, o: opts, a: w.en, say: w.en,
        tip: 'Sprich das Wort leise in Silben. Welche Schreibweise sieht richtig aus? Achte auf doppelte Buchstaben und die Reihenfolge der Buchstaben.',
        rule: `Richtig geschrieben: ${q(w.en)} (${w.de}). Mit dem Finger in die Luft schreiben hilft beim Merken.`, full: w.en, d: KB.spell + 0.5 * wd(w) + 0.4 * (nOpt - 3) };
    }
    if (k === 'letters') {
      const w = pick(lexIn(c, (x) => /^[a-z]{4,8}$/.test(x.en) && x.en.length >= (c.len || 4) && (x.rev !== 0 || x.pic) && !anagramClash(x.en)));
      const letters = w.en.split('');
      let bank = shuffle(letters);
      for (let i = 0; i < 20 && bank.join('') === w.en; i++) bank = shuffle(letters);
      return { k, w: w.en, ui: 'build', q: w.pic ? 'Setze das Wort aus den Buchstaben zusammen.' : `Setze ${q(w.de)} aus den Buchstaben zusammen.`, fig: w.pic ? { emoji: w.pic } : null, o: bank, a: letters, say: w.en,
        tip: `Das Wort hat ${letters.length} Buchstaben. Denke an das Bild oder die deutsche Bedeutung und tippe den ersten Buchstaben, dann den nächsten.`,
        rule: `Richtig: ${q(w.en)} (${w.de}).`, full: w.en, d: KB.letters + 0.5 * wd(w) + 0.1 * letters.length };
    }
    return null;
  }
  /** Gibt es ein anderes Wort des Wortschatzes aus denselben Buchstaben (Anagramm)? Dann wäre die Aufgabe nicht eindeutig. */
  const sorted = (s) => s.split('').sort().join('');
  const anaIndex = {};
  V.forEach((w) => { if (/^[a-z]+$/i.test(w.en)) { const key = sorted(w.en.toLowerCase()); (anaIndex[key] = anaIndex[key] || []).push(w.en.toLowerCase()); } });
  const anagramClash = (en) => (anaIndex[sorted(en)] || []).length > 1 || (ED.ANA_BAD || []).indexOf(en) >= 0;
  E.anagramClash = anagramClash;

  /* ======================= Zahlen, Zeit, Datum (Hilfen) ======================= */
  const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = [null, null, 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  /** Zahlwort 0 bis 100 (Zehner und Einer mit Bindestrich: twenty-one) */
  function numWords(n) {
    if (n < 20) return ONES[n];
    if (n < 100) { const t = Math.floor(n / 10), o = n % 10; return TENS[t] + (o ? '-' + ONES[o] : ''); }
    if (n === 100) return 'one hundred';
    throw new Error('Zahl ' + n);
  }
  const ORD_IRR = { 1: 'first', 2: 'second', 3: 'third', 5: 'fifth', 8: 'eighth', 9: 'ninth', 12: 'twelfth' };
  /** Ordnungszahl 1 bis 31 als Wort */
  function ordWords(n) {
    if (ORD_IRR[n]) return ORD_IRR[n];
    if (n < 20) return ONES[n] + 'th';
    const t = Math.floor(n / 10), o = n % 10;
    if (!o) return TENS[t].replace(/y$/, 'ie') + 'th';
    return TENS[t] + '-' + ordWords(o);
  }
  const ordDigits = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
  E.numWords = numWords; E.ordWords = ordWords; E.ordDigits = ordDigits;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  const MDAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MPAST = (v) => v; // Platzhalter (keine Abwandlung)
  E.DAYS = DAYS; E.MONTHS = MONTHS;
  /** Uhrzeit britisch: 5:00 five o’clock, 5:15 quarter past five, 5:30 half past five, 5:45 quarter to six, 5:10 ten past five, 5:40 twenty to six */
  function timeWords(h, m) {
    const hw = (x) => numWords(((x - 1) % 12) + 1);
    if (m === 0) return `${hw(h)} o’clock`;
    if (m === 15) return `quarter past ${hw(h)}`;
    if (m === 30) return `half past ${hw(h)}`;
    if (m === 45) return `quarter to ${hw(h + 1)}`;
    if (m < 30) return `${numWords(m)} past ${hw(h)}`;
    return `${numWords(60 - m)} to ${hw(h + 1)}`;
  }
  E.timeWords = timeWords;
  const clk = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  const clkParse = (s) => { const [h, m] = s.split(':').map(Number); return [h, m]; };
  E.clk = clk;
  /** Anzeige „halb drei“: die Uhr zeigt 2:30, englisch half past two. Deutsche Hilfe: nur im Tipp, nie die Lösung. */
  const SET_FULL = [0];
  const SET_HALF = [0, 30];
  const SET_Q = [0, 15, 30, 45];
  const SET_5 = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function randTime(mset) { return [rint(1, 12), pick(mset)]; }
  /** n verschiedene Uhrzeiten; unterscheiden sich in Stunde ODER Minute so deutlich, dass sie auf der Uhr nicht verwechselt werden */
  function timeOpts(t0, mset, n) {
    const out = [t0];
    const sameLook = (a, b) => a[0] === b[0] && a[1] === b[1];
    for (let i = 0; i < 200 && out.length < n; i++) {
      const cand = Math.random() < 0.5 ? [t0[0], pick(mset)] : [rint(1, 12), t0[1]];
      if (Math.random() < 0.25) cand[0] = (t0[0] % 12) + 1, cand[1] = pick(mset);
      if (out.some((x) => sameLook(x, cand))) continue;
      out.push(cand);
    }
    return out.length === n ? out : null;
  }
  const dateWords = (d, m) => `the ${ordWords(d)} of ${MONTHS[m]}`;
  const dateDig = (d, m) => `${d} ${MONTHS[m]}`;

  /** Klänge, die nur auf dem Gerät zuverlässig sind: Zahlwörter vermeiden Wörter mit gleichem Klang (four/for sind kein Problem, weil Ziffern gefragt werden) */
  /* ======================= enzahl ======================= */
  const ZAHL = [null,
    [['z2w', { max: 10 }], ['w2z', { max: 10 }]],
    [['z2w', { max: 20 }], ['w2z', { max: 20 }]],
    [['w2z', { min: 11, max: 20 }], ['z2w', { min: 11, max: 20 }], ['folge', { set: 'day', modes: ['after'] }]],
    [['z2w', { min: 11, max: 100 }], ['w2z', { min: 11, max: 100 }], ['rechnen', { max: 20, ops: ['plus'] }], ['uhr', { mset: SET_HALF }]],
    [['rechnen', { max: 20, ops: ['plus', 'minus'] }], ['uhr', { mset: SET_Q }], ['folge', { set: 'day', modes: ['after', 'before', 'between'] }], ['w2z', { min: 21, max: 100 }]],
    [['ordnung', { max: 12 }], ['uhr2', { mset: SET_Q }], ['folge', { set: 'month', modes: ['after', 'before'] }], ['rechnen', { max: 100, ops: ['plus', 'minus'], tens: 1 }]],
    [['ordnung', { max: 31 }], ['uhr', { mset: SET_5 }], ['datum', { dir: 'd2w' }], ['folge', { set: 'month', modes: ['after', 'before', 'between'] }]],
    [['ordnung', { max: 31 }], ['datum', { dir: 'both' }], ['uhr2', { mset: SET_5 }], ['rechnen', { max: 100, ops: ['plus', 'minus', 'times'], tens: 1 }], ['folge', { set: 'month', modes: ['between'] }]],
  ];
  const ZB = { z2w: 0, w2z: 0.3, folge: 0.9, rechnen: 1.4, uhr: 1.6, ordnung: 1.8, uhr2: 2.0, datum: 2.6 };
  const nOptsZ = (lv) => (lv <= 2 ? 3 : 4);
  /** Zahl-Ablenker: andere Zahlen, typische Verwechslungen (13/30, 21/12), Nachbarn; alle verschieden */
  function numDistract(n, max, k) {
    const c = [];
    if (n >= 13 && n <= 19) c.push(n * 10 - 90 > 0 ? (n - 10) * 10 : null);
    if (n >= 20 && n % 10 !== 0 && n < 100) c.push((n % 10) * 10 + Math.floor(n / 10));
    if (n % 10 === 0 && n >= 20 && n <= 90) c.push(n / 10 + 10);
    c.push(n + 1, n - 1, n + 10, n - 10, n + 2, n - 2, rint(1, max));
    const out = [];
    shuffle(c.filter((x) => x !== null && x >= 0 && x <= max && x !== n)).forEach((x) => { if (out.length < k && !out.includes(x)) out.push(x); });
    for (let i = 0; i < 40 && out.length < k; i++) { const x = rint(0, max); if (x !== n && !out.includes(x)) out.push(x); }
    return out.length === k ? out : null;
  }
  function zahlOf(k, par, lv) {
    const n = nOptsZ(lv);
    if (k === 'z2w' || k === 'w2z') {
      const max = par.max;
      const x = rint(par.min || 1, max);
      const ds = numDistract(x, max, n - 1);
      if (!ds) return null;
      const nums = shuffle([x].concat(ds));
      const dd = (max <= 10 ? 0 : max <= 20 ? 0.6 : 1.4) + (x >= 13 && x <= 19 ? 0.3 : 0) + (x > 20 && x < 100 ? 0.3 : 0);
      if (k === 'z2w') return { k, ui: 'pick', q: `Wie schreibt man die Zahl ${x} auf Englisch?`, fig: { text: String(x) }, o: nums.map(numWords), a: numWords(x), say: numWords(x), tip: 'Zahlen von 13 bis 19 enden auf „-teen“, die Zehner auf „-ty“ (thirteen = 13, thirty = 30). Bei 21 bis 99 steht ein Bindestrich: twenty-one.', rule: `${x} schreibt man ${q(numWords(x))}.`, full: numWords(x), d: ZB.z2w + dd + 0.3 * (n - 3) };
      return { k, ui: 'pick', q: 'Welche Zahl ist das?', fig: { text: numWords(x) }, o: nums.map(String), a: String(x), say: numWords(x), tip: 'Achte auf das Ende: „-teen“ heißt 13 bis 19, „-ty“ heißt 20, 30, 40 … Bei 21 bis 99 steht vorne der Zehner, hinten der Einer.', rule: `${q(numWords(x))} ist die Zahl ${x}.`, full: String(x), d: ZB.w2z + dd + 0.3 * (n - 3) };
    }
    if (k === 'rechnen') {
      const ops = par.ops, op = pick(ops);
      let a, b, r;
      if (op === 'plus') { if (par.tens) { a = rint(1, 9) * 10 + rint(0, 9); b = rint(1, Math.min(9, 99 - a)); if (a + b > 100) return null; } else { a = rint(2, par.max - 2); b = rint(1, par.max - a); } r = a + b; }
      else if (op === 'minus') { if (par.tens) { a = rint(30, 99); b = rint(11, a - 1); } else { a = rint(3, par.max); b = rint(1, a - 1); } r = a - b; }
      else { a = rint(2, 10); b = rint(2, 10); r = a * b; if (r > 100) return null; }
      const ds = numDistract(r, Math.max(20, Math.min(100, r + 12)), n - 1);
      if (!ds) return null;
      const w = op === 'plus' ? 'plus' : op === 'minus' ? 'minus' : 'times';
      const ex = `${numWords(a)} ${w} ${numWords(b)}`;
      return { k, ui: 'pick', q: `Wie viel ist ${q(ex)}?`, fig: null, o: shuffle([r].concat(ds)).map(String), a: String(r), say: `${ex}`, tip: '„plus“ heißt zusammenzählen, „minus“ wegnehmen, „times“ heißt mal. Schreibe die Zahlen zuerst mit Ziffern auf.', rule: `${ex} = ${numWords(r)} (${a} ${op === 'plus' ? '+' : op === 'minus' ? '−' : '·'} ${b} = ${r}).`, full: `${ex} = ${r}`, d: ZB.rechnen + (op === 'plus' ? 0 : op === 'minus' ? 0.4 : 0.9) + (par.tens ? 0.6 : 0) + (par.max > 20 ? 0.3 : 0) };
    }
    if (k === 'uhr' || k === 'uhr2') {
      const t0 = randTime(par.mset);
      const opts = timeOpts(t0, par.mset, n);
      if (!opts) return null;
      const ph = (t) => timeWords(t[0], t[1]);
      const dd = par.mset === SET_HALF ? 0 : par.mset === SET_Q ? 0.5 : 1.1;
      if (k === 'uhr') {
        return { k, ui: 'pick', q: 'Wie spät ist es?', fig: { clock: clk(t0[0], t0[1]) }, o: shuffle(opts).map(ph), a: ph(t0), say: ph(t0), tip: 'Der kurze Zeiger zeigt die Stunde, der lange die Minuten. Bei 30 Minuten heißt es „half past“, bei 15 „quarter past“, bei 45 „quarter to“ die nächste Stunde.', rule: `${clk(t0[0], t0[1])} Uhr heißt ${q(ph(t0))}.`, full: ph(t0), d: ZB.uhr + dd + 0.3 * (n - 3) };
      }
      return { k, ui: 'pick', q: `Welche Uhr zeigt ${q(ph(t0))}?`, fig: null, ok: 'clock', o: shuffle(opts).map((t) => clk(t[0], t[1])), a: clk(t0[0], t0[1]), say: ph(t0), tip: '„past“ heißt nach, „to“ heißt vor. „half past two“ ist halb drei: der lange Zeiger steht unten auf der 6.', rule: `${q(ph(t0))} ist ${clk(t0[0], t0[1])} Uhr.`, full: ph(t0), d: ZB.uhr2 + dd + 0.3 * (n - 3) };
    }
    if (k === 'ordnung') {
      const max = par.max;
      const x = rint(max <= 12 ? 1 : 4, max);
      const dir = chance(0.5) ? 'w' : 'd';
      const ds = shuffle([x + 1, x - 1, x + 10, x - 10, x + 2, x - 2, 13 - x, x === 21 ? 12 : x === 12 ? 21 : x].filter((y) => y >= 1 && y <= max && y !== x)).filter((y, i, a) => a.indexOf(y) === i).slice(0, n - 1);
      if (ds.length < n - 1) return null;
      const all = shuffle([x].concat(ds));
      const dd = (max <= 12 ? 0 : 0.7) + ([1, 2, 3, 5, 8, 9, 12].includes(x) ? 0.2 : 0) + (x > 20 ? 0.4 : 0);
      if (dir === 'w') return { k, ui: 'pick', q: `Welches Wort ist „${ordDigits(x)}“?`, fig: null, o: all.map(ordWords), a: ordWords(x), say: ordWords(x), tip: 'Ordnungszahlen enden meist auf „-th“ (fourth, tenth). Besonders sind first, second, third, fifth, eighth, ninth und twelfth.', rule: `${ordDigits(x)} heißt ${q(ordWords(x))}.`, full: ordWords(x), d: ZB.ordnung + dd };
      return { k, ui: 'pick', q: `Welche Zahl ist „${ordWords(x)}“?`, fig: null, o: all.map(ordDigits), a: ordDigits(x), say: ordWords(x), tip: 'Ordnungszahlen enden meist auf „-th“. Besonders sind first (1st), second (2nd), third (3rd), fifth, eighth, ninth und twelfth.', rule: `${q(ordWords(x))} schreibt man ${ordDigits(x)}.`, full: ordDigits(x), d: ZB.ordnung + dd + 0.1 };
    }
    if (k === 'folge') {
      const set = par.set === 'day' ? DAYS : par.set === 'month' ? MONTHS : SEASONS;
      const mode = pick(par.modes);
      const L = set.length, i = rint(0, L - 1);
      let ask, ans, ex;
      if (mode === 'after') { ans = set[(i + 1) % L]; ask = `Welcher ${par.set === 'day' ? 'Tag' : 'Monat'} kommt nach „${set[i]}“?`; ex = `${set[i]} – ${ans}`; }
      else if (mode === 'before') { ans = set[(i + L - 1) % L]; ask = `Welcher ${par.set === 'day' ? 'Tag' : 'Monat'} kommt vor „${set[i]}“?`; ex = `${ans} – ${set[i]}`; }
      else { ans = set[(i + 1) % L]; ask = `Welcher ${par.set === 'day' ? 'Tag' : 'Monat'} steht zwischen „${set[i]}“ und „${set[(i + 2) % L]}“?`; ex = `${set[i]} – ${ans} – ${set[(i + 2) % L]}`; }
      const ds = shuffle(set.filter((x) => x !== ans)).slice(0, n - 1);
      return { k, ui: 'pick', q: ask, fig: null, o: shuffle([ans].concat(ds)), a: ans, say: '', tip: `Sage die Reihe leise auf: ${set.slice(0, 4).join(', ')} … Welcher kommt direkt davor, welcher danach? Nach dem letzten fängt es wieder vorne an.`, rule: `Die Reihenfolge: ${ex}.`, full: ans, d: ZB.folge + (par.set === 'month' ? 0.5 : 0) + (mode === 'after' ? 0 : mode === 'before' ? 0.3 : 0.6) };
    }
    if (k === 'datum') {
      const mI = rint(0, 11), dI = rint(1, MDAYS[mI] > 30 ? 28 : MDAYS[mI]);
      const dir = par.dir === 'both' ? pick(['d2w', 'w2d']) : par.dir;
      const optsRaw = [[dI, mI]];
      for (let i = 0; i < 60 && optsRaw.length < n; i++) {
        const c = chance(0.5) ? [dI, rint(0, 11)] : chance(0.5) ? [rint(1, 28), mI] : [rint(1, 28), rint(0, 11)];
        if (c[0] > MDAYS[c[1]] || optsRaw.some((x) => x[0] === c[0] && x[1] === c[1])) continue;
        optsRaw.push(c);
      }
      if (optsRaw.length < n) return null;
      const os = shuffle(optsRaw);
      if (dir === 'd2w') return { k, ui: 'pick', q: `Wie sagt man das Datum „${dateDig(dI, mI)}“ auf Englisch?`, fig: null, o: os.map((x) => dateWords(x[0], x[1])), a: dateWords(dI, mI), say: dateWords(dI, mI), tip: 'Das Datum sagt man mit der Ordnungszahl: „the third of May“. Die Monatsnamen schreibt man groß.', rule: `${dateDig(dI, mI)} sagt man ${q(dateWords(dI, mI))}.`, full: dateWords(dI, mI), d: ZB.datum + (dI > 20 ? 0.5 : 0) };
      return { k, ui: 'pick', q: `Welches Datum ist „${dateWords(dI, mI)}“?`, fig: null, o: os.map((x) => dateDig(x[0], x[1])), a: dateDig(dI, mI), say: dateWords(dI, mI), tip: 'Das Wort vor „of“ ist die Ordnungszahl für den Tag, das Wort nach „of“ der Monat.', rule: `${q(dateWords(dI, mI))} ist der ${dI}. ${MONTHS[mI]} (${dateDig(dI, mI)}).`, full: dateDig(dI, mI), d: ZB.datum + 0.4 + (dI > 20 ? 0.5 : 0) };
    }
    return null;
  }
  function genZahl(lv) {
    const specs = ZAHL[lv];
    for (let i = 0; i < 300; i++) {
      const [k, par] = pick(specs);
      const p = zahlOf(k, par, lv);
      if (p) return mk('enzahl', lv, p);
    }
    throw new Error('enzahl: nichts gefunden ' + lv);
  }

  /* ======================= enhoer ======================= */
  const HOER = [null,
    [['hword', { pic: 1, n: 3, wl: 1.5 }]],
    [['hword', { pic: 1, n: 4, wl: 1.5 }], ['hnum', { max: 10, n: 3 }]],
    [['hword', { pic: 0, n: 3, wl: 2 }], ['hnum', { min: 11, max: 20, n: 3 }]],
    [['hsent', { sl: 1, n: 3 }], ['hsent', { sl: 1, n: 4 }], ['hsent', { sl: 2, n: 3 }], ['hword', { pic: 0, n: 4, wl: 2 }], ['hnum', { min: 11, max: 20, n: 4 }]],
    [['htime', { mset: SET_HALF, n: 3 }], ['hsent', { sl: 2, n: 3 }], ['hnum', { min: 21, max: 100, n: 4 }]],
    [['dikt', { sl: 2, minw: 5, maxw: 6 }], ['hsent', { sl: 2, n: 4 }], ['htime', { mset: SET_Q, n: 4 }]],
    [['dikt', { sl: 3, minw: 6, maxw: 8 }], ['hsent', { sl: 3, n: 4 }], ['htime', { mset: SET_5, n: 4 }], ['hnum', { min: 21, max: 100, n: 4 }]],
    [['dikt', { sl: 4, minw: 7, maxw: 12 }], ['hsent', { sl: 4, n: 4 }], ['htime', { mset: SET_5, n: 4 }]],
  ];
  const HB = { hword: 0, hnum: 0.6, hsent: 1.5, htime: 1.7, dikt: 2.4 };
  const WAIT_TIP = 'Hör noch einmal zu, diesmal langsam. Achte auf den Anfang und das Ende.';
  const tokens = (s) => s.replace(/[.?!]$/, '').split(' ');
  function hoerOf(k, par, lv) {
    if (k === 'hword') {
      const c = { wl: par.wl };
      const w = pick(V.filter((x) => wd(x) <= par.wl && isWordLike(x) && !ED.HEAR_SKIP.includes(x.en) && homOf(x.en) < 0 && (par.pic ? x.pic : true) && x.pos !== 'x'));
      if (par.pic) {
        const o = others(w, par.n - 1, (x) => x.pic && homOf(x.en) < 0 && wd(x) <= par.wl + 0.5);
        if (!o) return null;
        const opts = shuffle([w].concat(o)).map((x) => x.pic);
        return { k, ui: 'pick', q: 'Höre das Wort. Welches Bild passt?', fig: { audio: w.en }, ok: 'emoji', o: opts, a: w.pic, say: w.en, tip: WAIT_TIP, rule: `Du hast ${q(w.en)} gehört: ${w.de}.`, full: `${w.pic} = ${w.en}`, d: HB.hword + 0.5 * wd(w) + 0.4 * (par.n - 3),
          rd: { q: 'Lies das Wort. Welches Bild passt?', fig: { text: w.en } } };
      }
      const o = others(w, par.n - 1, (x) => homOf(x.en) < 0 && isWordLike(x) && !ED.HEAR_SKIP.includes(x.en) && wd(x) <= par.wl + 0.5 && x.pos === w.pos);
      if (!o) return null;
      const grp = shuffle([w].concat(o));
      return { k, ui: 'pick', q: 'Höre das Wort. Welches Wort hast du gehört?', fig: { audio: w.en }, o: grp.map((x) => x.en), a: w.en, say: w.en, tip: WAIT_TIP, rule: `Du hast ${q(w.en)} gehört: ${w.de}.`, full: w.en, d: HB.hword + 0.9 + 0.5 * wd(w) + 0.4 * (par.n - 3),
        rd: { q: `Was bedeutet ${q(w.en)}?`, fig: { text: w.en }, o: grp.map(deOf), a: w.de } };
    }
    if (k === 'hnum') {
      const x = rint(par.min || 1, par.max);
      const ds = numDistract(x, par.max, par.n - 1);
      if (!ds) return null;
      return { k, ui: 'pick', q: 'Höre die Zahl. Welche Zahl hast du gehört?', fig: { audio: numWords(x) }, o: shuffle([x].concat(ds)).map(String), a: String(x), say: numWords(x), tip: WAIT_TIP + ' „-teen“ (13 bis 19) und „-ty“ (30, 40 …) klingen verschieden: bei „-teen“ ist die Endung betont.', rule: `Du hast ${q(numWords(x))} gehört: ${x}.`, full: String(x), d: HB.hnum + (par.max <= 10 ? 0 : par.max <= 20 ? 0.6 : 1.4) + 0.3 * (par.n - 3),
        rd: { q: 'Lies das Zahlwort. Welche Zahl ist das?', fig: { text: numWords(x) } } };
    }
    if (k === 'htime') {
      const t0 = randTime(par.mset);
      const opts = timeOpts(t0, par.mset, par.n);
      if (!opts) return null;
      const dd = par.mset === SET_HALF ? 0 : par.mset === SET_Q ? 0.5 : 1.1;
      return { k, ui: 'pick', q: 'Höre die Uhrzeit. Welche Uhr passt?', fig: { audio: timeWords(t0[0], t0[1]) }, ok: 'clock', o: shuffle(opts).map((t) => clk(t[0], t[1])), a: clk(t0[0], t0[1]), say: timeWords(t0[0], t0[1]), tip: WAIT_TIP + ' „past“ heißt nach, „to“ heißt vor.', rule: `Du hast ${q(timeWords(t0[0], t0[1]))} gehört: ${clk(t0[0], t0[1])} Uhr.`, full: timeWords(t0[0], t0[1]), d: HB.htime + dd + 0.3 * (par.n - 3),
        rd: { q: 'Lies die Uhrzeit. Welche Uhr passt?', fig: { text: timeWords(t0[0], t0[1]) } } };
    }
    if (k === 'hsent' || k === 'dikt') {
      const pool = ED.SENT.filter((s) => (k === 'hsent' ? s[2] === par.sl : s[2] <= par.sl && s[2] >= Math.max(1, par.sl - 1) && tokens(s[0]).length <= par.maxw && tokens(s[0]).length >= par.minw));
      if (!pool.length) return null;
      const s = pick(pool);
      if (k === 'hsent') {
        const wrong = shuffle(ED.SENT.filter((x) => x !== s && Math.abs(x[2] - s[2]) <= 1)).slice(0, par.n - 1);
        if (wrong.length < par.n - 1) return null;
        const grp = shuffle([s].concat(wrong));
        return { k, ui: 'pick', q: 'Höre den Satz. Was bedeutet er?', fig: { audio: s[0] }, o: grp.map((x) => x[1]), a: s[1], say: s[0], tip: WAIT_TIP + ' Welche Wörter erkennst du? Die passen zu genau einer Übersetzung.', rule: `Du hast gehört: ${q(s[0])}. Das heißt: ${s[1]}`, full: s[0], d: HB.hsent + 0.4 * s[2] + 0.05 * tokens(s[0]).length + 0.3 * (par.n - 3),
          rd: { q: 'Lies den Satz. Was bedeutet er?', fig: { text: s[0] } } };
      }
      const tk = tokens(s[0]);
      const sentence = s[0];
      let bank = shuffle(tk);
      for (let i = 0; i < 20 && bank.join(' ') === tk.join(' '); i++) bank = shuffle(tk);
      return { k, ui: 'build', q: 'Höre den Satz. Tippe die Wörter in der richtigen Reihenfolge.', fig: { audio: sentence }, o: bank, a: tk, say: sentence, tip: WAIT_TIP + ' Das erste Wort ist groß geschrieben.', rule: `Der Satz heißt: ${q(sentence)}`, full: sentence, d: HB.dikt + 0.18 * tk.length + 0.3 * s[2],
        rd: { q: 'Schreibe den Satz ab: Tippe die Wörter in der richtigen Reihenfolge.', fig: { text: sentence } } };
    }
    return null;
  }
  function genHoer(lv) {
    const specs = HOER[lv];
    for (let i = 0; i < 300; i++) {
      const [k, par] = pick(specs);
      const p = hoerOf(k, par, lv);
      if (p) return mk('enhoer', lv, p);
    }
    throw new Error('enhoer: nichts gefunden ' + lv);
  }

  /* ======================= ensatz ======================= */
  const L = ED.LEX;
  const PRON = [['I', '1s', 'x'], ['you', '2', 'x'], ['he', '3s', 'm'], ['she', '3s', 'f'], ['it', '3s', 'n'], ['we', 'pl', 'x'], ['they', 'pl', 'x']];
  const NAMES = ED.NAMES;
  /** Subjekt: {t Text, per '1s'|'2'|'3s'|'pl', h Mensch?, g Geschlecht} – sl 1 nur Pronomen, 2 +Namen, 3 +Wortgruppen */
  function subject(sl, opt) {
    opt = opt || {};
    const r = Math.random();
    const noI = opt.noI;
    if (sl === 1 || r < 0.4) {
      const pr = pick(PRON.filter((x) => (!noI || x[0] !== 'I') && (opt.person ? opt.person.includes(x[1]) : true) && x[0] !== 'it' || (opt.animal && x[0] === 'it')));
      return { t: pr[0] === 'I' ? 'I' : pr[0], per: pr[1], h: pr[2] !== 'n', g: pr[2], pron: true, first: cap1(pr[0]) };
    }
    if (sl === 2 || r < 0.7) {
      const g = pick(['m', 'f']);
      const nm = pick(NAMES[g]);
      return { t: nm, per: '3s', h: true, g, name: true, first: nm };
    }
    if (chance(0.45)) { const x = pick(L.subjSg); return { t: x[0], per: '3s', h: true, g: x[1], first: cap1(x[0]), adult: L.adults.includes(x[0]) }; }
    if (chance(0.55)) { const x = pick(L.subjPl); return { t: x, per: 'pl', h: true, g: 'x', first: cap1(x), adult: L.adults.includes(x) }; }
    if (opt.noAnimal) { const x = pick(L.subjPl); return { t: x, per: 'pl', h: true, g: 'x', first: cap1(x), adult: L.adults.includes(x) }; }
    if (chance(0.5)) { const x = pick(L.animalSg); return { t: x, per: '3s', h: false, g: 'n', first: cap1(x), animal: true }; }
    const x = pick(L.animalPl); return { t: x, per: 'pl', h: false, g: 'x', first: cap1(x), animal: true };
  }
  const is3 = (S) => S.per === '3s';
  const BE = { '1s': 'am', '2': 'are', '3s': 'is', pl: 'are' };
  const SUBJ_D = (S) => (S.pron ? 0 : S.name ? 0.3 : 0.6) + (S.per === 'pl' && !S.pron ? 0.2 : 0);
  const article = (noun) => (/^[aeiou]/i.test(noun) && !/^(uni|one|use)/i.test(noun) ? 'an' : 'a');
  E.article = article;
  /** Satz mit einem Ausfüllstück: t enthält genau einmal „__“ */
  function gapP(k, t, o, a, tip, rule, d, extra) {
    const opts = uniq(o);
    return Object.assign({ k, ui: 'pick', q: 'Welches Wort passt in die Lücke?', fig: { gap: t }, t, o: shuffle(opts), a, tip, rule, full: t.replace('__', a), d }, extra || {});
  }
  const phrasePerson = (S) => (S.h ? 'p' : 'a');
  /** my, your, his … passend zum Subjekt; '' bei „the teacher“ und „my friend“: his oder her wäre beides möglich */
  const POSS = { '1s': 'my', '2': 'your' };
  const possOf = (S) => (S.pron && S.t === 'we' ? 'our' : S.per === 'pl' ? 'their' : POSS[S.per] || { m: 'his', f: 'her', n: 'its' }[S.g] || '');
  /** Verb mit Ergänzung zum Subjekt. can: ohne „live“ und ohne Zustandsverben („I can like pizza“ sagt niemand); noStative: keine -ing-Form von like */
  function verbFor(S, can, noStative) {
    const ps = possOf(S);
    const pool = L.verbs.filter((v) => (S.h || v[4] === 'a') && (!can || v[0] !== 'live') && !((can || noStative) && L.stative.includes(v[0]))
      && !(/\{poss\}/.test(v[3]) && (!ps || (S.adult && v[0] === 'help'))));
    const v = pick(pool);
    return v.map((x) => x.replace('{poss}', ps));
  }
  const verbPhrase = (v, form) => (v[3] ? `${form} ${v[3]}` : form);

  const SATZ = {
    be(sl, n, quest) {
      const S = subject(sl, { noI: quest });
      const pred = pick((S.h ? L.predP : L.predA).filter((x) => !(S.adult && /years old/.test(x)))); // „my grandma is nine years old“ wäre Unsinn
      if (quest) {
        const a = cap1(BE[S.per]);
        return gapP('be', `__ ${S.t} ${pred}?`, ['Am', 'Is', 'Are'].slice(0, n === 2 ? 3 : 3), a,
          'Frage mit „be“: Das Wort steht vorne. „I“ gehört zu „am“, „he, she, it“ zu „is“, „you, we, they“ zu „are“.', `Zu ${S.t} passt ${q(BE[S.per])}: ${a} ${S.t} …?`, 1.8 + SUBJ_D(S));
      }
      return gapP('be', `${S.first} __ ${pred}.`, ['am', 'is', 'are'], BE[S.per], '„be“ ändert sich: I am, he/she/it is, you/we/they are. Bei mehreren Personen oder Dingen steht „are“.', `${S.first} ${BE[S.per]} …: Zu ${S.t} passt ${q(BE[S.per])}.`, 0 + SUBJ_D(S) + (n > 3 ? 0.2 : 0));
    },
    hg(sl, n) {
      const S = subject(sl, { noAnimal: true });
      const noun = pick(L.nounsSg.filter((x) => x !== 'ice cream' && !L.notMine.includes(x)));
      const hasForm = is3(S) ? 'has' : 'have';
      const t = `${S.first} __ got ${article(noun)} ${noun}.`;
      return gapP('hg', t, ['have', 'has', 'is'].slice(0, n), hasForm, '„have got“ (haben): Zu I, you, we, they und mehreren Personen passt „have“. Zu he, she, it und einer Person oder einem Tier passt „has“.', `${S.first} ${hasForm} got …: Zu ${S.t} passt ${q(hasForm)}.`, 0.7 + SUBJ_D(S) + 0.1 * (n - 2));
    },
    s3(sl, n) {
      const S = subject(sl, { noAnimal: false });
      const v = verbFor(S);
      const good = is3(S) ? v[1] : v[0];
      const wrongs = is3(S) ? [v[0], v[2]] : [v[1], v[2]];
      const t = `${S.first} __ ${v[3]}.`;
      return gapP('s3', t, [good].concat(wrongs.slice(0, n - 1)), good, 'Bei „he, she, it“ und bei einer Person oder einem Tier bekommt das Verb ein „-s“ (plays, likes). Bei I, you, we, they und mehreren bleibt es ohne „-s“.', `Zu ${S.t} passt ${q(good)}: ${S.first} ${good} ${v[3]}.`, 1.0 + SUBJ_D(S) + 0.15 * (n - 2) + (/(es)$|^has$|ies$/.test(good) && is3(S) ? 0.3 : 0));
    },
    can(sl, n) {
      const S = subject(sl);
      const v = verbFor(S, true);
      const t = `${S.first} can __ ${v[3]}.`;
      return gapP('can', t, [v[0], v[1], v[2]].slice(0, n), v[0], 'Nach „can“ (können) steht immer die Grundform des Verbs: kein „-s“, kein „-ing“. Auch bei „he, she, it“.', `Nach „can“ steht die Grundform: ${S.first} can ${v[0]} ${v[3]}.`, 1.0 + SUBJ_D(S) + 0.1 * (n - 2));
    },
    neg(sl, n) {
      const S = subject(sl);
      const v = verbFor(S);
      const good = is3(S) ? 'doesn’t' : 'don’t';
      const t = `${S.first} __ ${verbPhrase(v, v[0])}.`;
      return gapP('neg', t, ['don’t', 'doesn’t', 'not', 'isn’t'].slice(0, n + 1), good, 'Verneinung im Präsens: „don’t“ (do not) bei I, you, we, they und mehreren, „doesn’t“ (does not) bei he, she, it. Danach steht die Grundform.', `Zu ${S.t} passt ${q(good)}: ${S.first} ${good} ${v[0]} …`, 1.8 + SUBJ_D(S) + 0.15 * (n - 2));
    },
    quest(sl, n) {
      const S = subject(sl, { noI: true });
      const v = verbFor(S);
      const good = is3(S) ? 'Does' : 'Do';
      const wr = ['Do', 'Does', v[0] === 'like' ? (is3(S) ? 'Has' : 'Have') : is3(S) ? 'Is' : 'Are'].filter((x) => x !== good);
      const t = `__ ${S.t} ${verbPhrase(v, v[0])}?`;
      return gapP('quest', t, [good].concat(wr.slice(0, n - 1)), good, 'Fragen im Präsens beginnen mit „Do“ (I, you, we, they, mehrere) oder „Does“ (he, she, it, eine Person). Das Verb bleibt in der Grundform.', `Zu ${S.t} passt ${q(good)}: ${good} ${S.t} ${v[0]} …?`, 1.6 + SUBJ_D(S) + 0.15 * (n - 2));
    },
    there(sl, n) {
      const kind = pick(['sg', 'pl', 'mass']), col = { sg: 1, pl: 2, mass: 3 }[kind];
      const g = pick(L.there.filter((x) => x[col].length));
      const pl = pick(g[0]), x = pick(g[col]);
      const np = kind === 'sg' ? `${article(x)} ${x}` : kind === 'mass' ? `some ${x}` : `${pick(['two', 'three', 'four', 'five'])} ${x}`;
      const good = kind === 'pl' ? 'are' : 'is';
      return gapP('there', `There __ ${np} ${pl}.`, ['is', 'are'], good, '„There is“ (es gibt) steht bei einem Ding und bei nicht zählbaren Dingen (milk, water). „There are“ steht bei mehreren Dingen.', `Hier passt ${q(good)}: There ${good} ${np} ${pl}.`, 1.8 + (kind === 'mass' ? 0.4 : 0) + 0.1 * (n - 2));
    },
    art(sl, n) {
      const adjs = ['old', 'big', 'small', 'new', 'nice', 'funny', 'orange'].filter((x) => x !== 'orange');
      const x = pick(L.nounsSg.filter((y) => !['ice cream', 'T-shirt'].includes(y) && !L.notMine.includes(y)));
      const useAdj = chance(0.4);
      const adj = useAdj ? pick(adjs) : '';
      const word = adj || x;
      const good = article(word);
      const S = subject(1, { noAnimal: true });
      const verbHave = is3(S) ? 'has' : 'have';
      const t = `${S.first} ${verbHave} got __ ${adj ? adj + ' ' : ''}${x}.`;
      return gapP('art', t, [good, good === 'a' ? 'an' : 'a', 'some'].slice(0, n), good, 'Vor einem Wort, das mit einem Vokal-Laut beginnt (a, e, i, o, u), steht „an“ (an apple, an old dog). Sonst steht „a“ (a dog, a big dog). Es zählt das nächste Wort.', `${q(word)} beginnt mit ${/^[aeiou]/.test(word) ? 'einem Vokal' : 'einem Konsonanten'}: ${good} ${adj ? adj + ' ' : ''}${x}.`, 0.3 + 0.2 * (n - 2) + (useAdj ? 0.3 : 0));
    },
    plural(sl, n) {
      const irregular = sl >= 2;
      const pool = L.plurals.filter((x) => x[0] !== x[1] && x[1] !== x[0] + 's' && ED.PLW[x[0]] && (irregular || /(es|ies|ves)$/.test(x[1])));
      const pr = pick(pool);
      const wr = (ED.PLW[pr[0]] || []).slice();
      if (wr.length < 2) return null;
      const good = pr[1];
      const num = pick(['two', 'three', 'four', 'five', 'six']);
      const tpls = [`I have got ${num} __.`, `We can see ${num} __.`, `There are ${num} __ in the picture.`, `She has got ${num} __.`];
      const t = pick(tpls);
      const reg = /^[a-z]+s$/.test(good) && good === pr[0] + 's';
      return gapP('plural', t, [good].concat(shuffle(wr).slice(0, n - 1)).concat(n >= 3 ? [pr[0]] : []).slice(0, n), good, 'Nach „two, three …“ steht die Mehrzahl. Meist hängt man „-s“ an (dogs), nach s, x, sh, ch „-es“ (boxes), bei Konsonant + y wird es „-ies“ (babies). Manche sind unregelmäßig (child – children).', `Die Mehrzahl von ${q(pr[0])} ist ${q(good)}.`, 1.2 + (reg ? 0 : 0.6) + 0.15 * (n - 2), { w: pr[0] });
    },
    quant(sl, n) {
      const kind = pick(['mass-s', 'pl-s', 'howmany', 'howmuch', 'any-m', 'any-p']);
      const mass = pick(L.mass), pr = pick(L.plurals.filter((x) => x[0] !== x[1] && !/sheep|fish|man|woman|child|foot|tooth|mouse/.test(x[0])));
      const t0 = pick(L.massPure);
      if (kind === 'mass-s') return gapP('quant', `We have got __ ${t0}.`, ['some', 'a', 'many'], 'some', '„some“ (etwas, ein paar) passt zu nicht zählbaren Dingen wie milk oder water. „a“ steht nur vor einem einzelnen Ding.', `Bei ${q(t0)} (nicht zählbar) passt ${q('some')}.`, 2.2);
      if (kind === 'pl-s') return gapP('quant', `I have got __ ${pr[1]}.`, ['some', 'a', 'much'], 'some', 'Bei mehreren Dingen passt „some“. „a“ steht nur bei einem Ding, „much“ bei nicht zählbaren Dingen.', `Bei ${q(pr[1])} (Mehrzahl) passt ${q('some')}.`, 2.2);
      if (kind === 'howmany') return gapP('quant', `How __ ${pr[1]} are there?`, ['many', 'much'], 'many', '„How many“ fragt nach Dingen, die man zählen kann (apples, books). „How much“ fragt nach nicht zählbaren Dingen (milk, money).', `${q(pr[1])} kann man zählen: How many ${pr[1]} …?`, 2.4);
      if (kind === 'howmuch') return gapP('quant', `How __ ${mass} is there?`, ['many', 'much'], 'much', '„How much“ fragt nach nicht zählbaren Dingen (milk, water, money). „How many“ fragt nach Dingen, die man zählen kann.', `${q(mass)} kann man nicht zählen: How much ${mass} …?`, 2.4);
      if (kind === 'any-m') return gapP('quant', `I haven’t got __ ${mass}.`, ['any', 'some'], 'any', 'In verneinten Sätzen (haven’t, isn’t, don’t) steht „any“. „some“ steht in Aussagesätzen.', `Im verneinten Satz steht ${q('any')}.`, 2.6);
      return gapP('quant', `There aren’t __ ${pr[1]} in the box.`, ['any', 'some'], 'any', 'In verneinten Sätzen (aren’t, haven’t, don’t) steht „any“. „some“ steht in Aussagesätzen.', `Im verneinten Satz steht ${q('any')}.`, 2.6);
    },
    prep(sl, n) {
      const items = [
        ['My birthday is', 'May', '.', 'in'], ['It is cold', 'winter', '.', 'in'], ['We have a party', 'Saturday', '.', 'on'], ['School starts', 'eight o’clock', '.', 'at'], ['We have lunch', 'one o’clock', '.', 'at'],
        ['I go to school', 'Monday', '.', 'on'], ['It is warm', 'summer', '.', 'in'], ['It is rainy', 'autumn', '.', 'in'], ['I get up', 'half past six', '.', 'at'], ['We play football', 'Friday', '.', 'on'],
        ['We go to the park', 'the weekend', '.', 'at'], ['I sleep', 'night', '.', 'at'], ['I read a book', 'the evening', '.', 'in'], ['We have breakfast', 'the morning', '.', 'in'], ['I see my friends', 'Sunday', '.', 'on'],
        ['It is hot', 'August', '.', 'in'], ['It is sunny', 'spring', '.', 'in'], ['We have fun', 'Christmas', '.', 'at'], ['The film starts', 'seven o’clock', '.', 'at'],
      ];
      const it = pick(items);
      const t = `${it[0]} __ ${it[1] === 'the morning' || it[1] === 'the evening' ? 'the ' + it[1].replace('the ', '') : it[1]}${it[2]}`;
      return gapP('prep', t, ['in', 'on', 'at'], it[3], 'Zeit: „at“ bei Uhrzeiten (at seven o’clock), „on“ bei Wochentagen (on Monday), „in“ bei Monaten, Jahreszeiten und Tageszeiten (in May, in winter, in the morning). Besonders: at night, at the weekend.', `${q(it[1])}: ${it[3]} ${it[1]}.`, 2.0);
    },
    poss(sl, n) {
      const g = pick(['m', 'f']);
      const nm = pick(NAMES[g]);
      const noun = pick(['bike', 'dog', 'cat', 'bag', 'car', 'hat', 'book', 'pen']);
      const col = pick(['red', 'blue', 'green', 'black', 'white', 'brown', 'big', 'small', 'new', 'old']);
      const good = g === 'm' ? 'His' : 'Her';
      const plural = chance(0.3);
      const first = plural ? `${nm} and my brother have got ${article(noun)} ${noun}.` : `${nm} has got ${article(noun)} ${noun}.`;
      const ok = plural ? 'Their' : good;
      const opts = ['His', 'Her', 'Its', 'Their'].slice(0, 4);
      return gapP('poss', `${first} __ ${noun} is ${col}.`, opts.slice(0, n + 1 > 4 ? 4 : n + 1).concat([ok]), ok, '„his“ gehört zu einem Jungen oder Mann, „her“ zu einem Mädchen oder einer Frau, „its“ zu einem Tier oder Ding, „their“ zu mehreren Personen.', `${plural ? 'Es sind mehrere Personen' : nm + (g === 'm' ? ' ist ein Junge' : ' ist ein Mädchen')}: ${q(ok)}.`, 2.2 + (plural ? 0.2 : 0),
        { q: `Welches Wort passt in die Lücke? ${plural ? `Gemeint sind ${nm} und mein Bruder.` : `Gemeint ist ${nm}.`}` }); // Bezug des Possessivs steht in der Frage, nicht nur im Satz davor
    },
    cont(sl, n) {
      const S = subject(Math.max(1, sl), { noI: false });
      const v = verbFor(S, false, true); // Zustandsverben (like) haben keine -ing-Form
      const be = BE[S.per];
      const t = `${S.first} ${be} __ ${v[3]}.`;
      return gapP('cont', t, [v[2], v[1], v[0]].slice(0, n + 1), v[2], 'Was jemand gerade tut, sagt man mit „be“ + Verb mit „-ing“: She is reading. Nach „am, is, are“ steht die „-ing“-Form.', `Nach ${q(be)} steht die -ing-Form: ${S.first} ${be} ${v[2]} ${v[3]}.`, 2.2 + SUBJ_D(S));
    },
    pron(sl, n) {
      const x = pick([['My brother', 'He', 'm'], ['My sister', 'She', 'f'], ['My dad', 'He', 'm'], ['My mum', 'She', 'f'], ['My grandma', 'She', 'f'], ['My grandpa', 'He', 'm'], ['The bird', 'It', 'n'], ['The mouse', 'It', 'n'], ['The frog', 'It', 'n'], ['My friends', 'They', 'p'], ['The children', 'They', 'p'], ['My parents', 'They', 'p']]);
      const be = x[2] === 'p' ? 'are' : 'is';
      const pred = pick(x[2] === 'n' ? ['big', 'hungry', 'thirsty', 'small'] : ['nice', 'happy', 'funny', 'tired']);
      const rest = pick(x[2] === 'n' ? ['in the garden', 'under the tree'] : ['in the kitchen', 'from Germany', 'at school']);
      return gapP('pron', `${x[0]} ${be} ${pred}. __ ${be} ${rest}.`, ['He', 'She', 'It', 'They'], x[1], '„he“ steht für einen Jungen oder Mann, „she“ für ein Mädchen oder eine Frau, „it“ für ein Tier oder Ding, „they“ für mehrere.', `${x[0]} → ${q(x[1].toLowerCase())}.`, 1.8);
    },
  };
  /** Wörter ordnen: nur Sätze aus ED.ORD (alle anderen Anordnungen sind ungültig, per Prüfung belegt) */
  function ordnenOf(lv, minW, maxW) {
    const pool = ED.ORD.filter((s) => { const n = tokens(s[0]).length; return n >= minW && n <= maxW; });
    if (!pool.length) return null;
    const s = pick(pool);
    const tk = tokens(s[0]);
    let bank = shuffle(tk);
    for (let i = 0; i < 20 && bank.join(' ') === tk.join(' '); i++) bank = shuffle(tk);
    return { k: 'ordnen', ui: 'build', q: 'Setze den englischen Satz aus den Wörtern zusammen.', fig: { text: s[1] }, o: bank, a: tk, tip: 'Das erste Wort ist groß geschrieben. Frage dich: Wer tut etwas? Was tut er? Was oder wo? Am Ende steht der Punkt oder das Fragezeichen.', rule: `So heißt der Satz: ${q(s[0])}`, full: s[0], d: 2.9 + 0.2 * tk.length };
  }
  /** Ein Satz richtig, die anderen falsch: aus einer Lückenaufgabe gebildet */
  function richtigOf(lv, n) {
    const kinds = ['be', 'hg', 's3', 'can', 'neg', 'quest', 'art', 'plural', 'there', 'prep', 'cont', 'quant'];
    for (let i = 0; i < 40; i++) {
      const g = SATZ[pick(kinds)](pick([1, 2, 3]), Math.min(4, n));
      if (!g) continue;
      const sentences = g.o.map((x) => g.t.replace('__', x));
      if (sentences.length < Math.min(n, 3)) continue;
      const a = g.t.replace('__', g.a);
      return { k: 'richtig', ui: 'pick', q: 'Welcher Satz ist richtig?', fig: null, o: shuffle(sentences), a, tip: 'Lies jeden Satz leise. Nur einer klingt richtig: Prüfe das Verb (am/is/are, have/has, -s) und die kleinen Wörter (a/an, in/on/at).', rule: g.rule, full: a, d: 3.9 + (g.d - 1) * 0.3 + 0.2 * (sentences.length - 2), g: g.k };
    }
    return null;
  }
  const SATZLV = [null,
    [['be', 1, 3], ['art', 1, 2]],
    [['be', 2, 3], ['hg', 1, 2], ['art', 1, 3]],
    [['hg', 2, 2], ['s3', 2, 2], ['can', 2, 2], ['plural', 1, 3], ['be', 3, 3]],
    [['s3', 3, 3], ['neg', 2, 2], ['quest', 2, 2], ['plural', 2, 3], ['there', 1, 2], ['pron', 1, 4]],
    [['neg', 3, 3], ['quest', 3, 3], ['there', 1, 2], ['prep', 1, 3], ['poss', 1, 3], ['hg', 3, 3]],
    [['ordnen', 4, 5], ['quant', 1, 3], ['prep', 1, 3], ['cont', 2, 3], ['poss', 1, 4]],
    [['ordnen', 6, 7], ['richtig', 1, 3], ['cont', 3, 3], ['quant', 1, 3], ['quest', 3, 3], ['be', 3, 3, 'q']],
    [['ordnen', 8, 10], ['richtig', 1, 4], ['richtig', 1, 3], ['quant', 1, 3], ['neg', 3, 3], ['poss', 1, 4]],
  ];
  function genSatz(lv) {
    const specs = SATZLV[lv];
    for (let i = 0; i < 300; i++) {
      const sp = pick(specs);
      let p;
      if (sp[0] === 'ordnen') p = ordnenOf(lv, sp[1], sp[2]);
      else if (sp[0] === 'richtig') p = richtigOf(lv, sp[2] || 3);
      else p = SATZ[sp[0]](sp[1], sp[2], sp[3] === 'q');
      if (p) return mk('ensatz', lv, p);
    }
    throw new Error('ensatz: nichts gefunden ' + lv);
  }

  /* ======================= endialog ======================= */
  /* lv: Stufe der Frage oder Situation (dazu eine darunter, außer min nennt eine andere Untergrenze); near: Ablenker klingen ähnlich (x in den Daten, bei Ja/Nein-Fragen andere Kurzantworten) */
  const DIAL = [null,
    [['antwort', { lv: 1, n: 3 }]],
    [['sit', { lv: 1, n: 3 }], ['antwort', { lv: 2, n: 3 }]],
    [['antwort', { lv: 2, n: 4 }], ['sit', { lv: 1, n: 4 }]],
    [['sit', { lv: 2, n: 4 }], ['antwort', { lv: 2, n: 4 }]],
    [['antwort', { lv: 3, n: 4, near: 1 }], ['sit', { lv: 3, n: 4, near: 1 }]],
    [['sit', { lv: 4, n: 4, near: 1 }], ['antwort', { lv: 3, min: 3, n: 4, near: 1 }]],
    [['antwort', { lv: 4, n: 4, near: 1 }], ['sit', { lv: 4, n: 4, near: 1 }]],
    [['sit', { lv: 4, min: 4, n: 4, near: 1 }], ['antwort', { lv: 4, min: 4, n: 4, near: 1 }]],
  ];
  const isYN = (it) => /^yn-/.test(it.t);
  function dialOf(k, par, lv) {
    const n = par.n;
    if (k === 'antwort') {
      const pool = ED.QA.filter((x) => x.lv <= par.lv && x.lv >= (par.min || Math.max(1, par.lv - 1)) && (!par.near || x.x || isYN(x)));
      const it = pick(pool);
      const cands = it.a.concat(it.neg || []);
      const good = isYN(it) ? pick(chance(0.5) ? it.a : it.neg) : pick(it.a);
      // Ablenker: Antworten anderer Fragetypen (gleicher Typ nie; bei Ja/Nein verschiedene Kurzantworten-Typen)
      const others2 = shuffle(ED.QA.filter((x) => x.t !== it.t && (!par.near || isYN(x)))); // near: zu einer Ja/Nein-Frage nur andere Kurzantworten
      const wr = par.near && it.x ? shuffle(it.x).slice(0, n - 1) : [];
      const typesUsed = new Set([it.t]);
      const clash = (t1, t2) => ED.QA_CONFLICT.some((c) => (c[0] === t1 && c[1] === t2) || (c[0] === t2 && c[1] === t1));
      for (const x of others2) {
        if (wr.length >= n - 1) break;
        if (typesUsed.has(x.t)) continue;
        if (Array.from(typesUsed).some((t1) => clash(t1, x.t))) continue; // zweite vertretbare Antwort
        const a = isYN(x) ? pick(x.a.concat(x.neg)) : pick(x.a);
        if (wr.includes(a) || a === good) continue;
        wr.push(a); typesUsed.add(x.t);
      }
      if (wr.length < n - 1) return null;
      return { k, ui: 'pick', q: 'Was antwortest du?', fig: { bubble: it.q }, o: shuffle([good].concat(wr)), a: good, say: it.q, tip: 'Achte auf das erste Wort der Frage (How, What, Where, Do, Can, Is …) und überlege, was gefragt wird. Eine Frage mit „Do you …?“ beantwortet man mit „Yes, I do.“ oder „No, I don’t.“',
        rule: `Auf ${q(it.q)} passt ${q(good)}.`, full: `${it.q} – ${good}`, d: 0.8 + 0.5 * it.lv + 0.3 * (n - 3) + (isYN(it) ? 0.4 : 0) + (par.near ? 0.3 : 0) };
    }
    const pool = ED.SIT.filter((x) => x.lv <= par.lv && x.lv >= (par.min || Math.max(1, par.lv - 1)));
    const it = pick(pool);
    if (par.near) return sitP(k, it, shuffle(it.x).slice(0, n - 1), n, 0.3);
    const cl = ED.ACT_CLUSTER.find((c) => c.includes(it.act)) || [];
    const wrong = [];
    for (const x of shuffle(ED.SIT.filter((y) => y.act !== it.act && y.u !== it.u))) {
      if (wrong.length >= n - 1) break;
      if (cl.includes(x.act)) continue; // Begrüßen, Vorstellen, Willkommen, Nachfragen überschneiden sich
      if (wrong.some((w) => ED.ACT_CLUSTER.some((c) => c.includes(w.act) && c.includes(x.act)))) continue;
      wrong.push(x);
    }
    if (wrong.length < n - 1) return null;
    return sitP(k, it, wrong.map((x) => x.u), n, 0);
  }
  const sitP = (k, it, wrong, n, extra) => ({ k, ui: 'pick', q: 'Was sagst du auf Englisch?', fig: { text: it.s }, o: shuffle([it.u].concat(wrong)), a: it.u, say: it.u, tip: 'Überlege: Was willst du erreichen – grüßen, bitten, danken, sich entschuldigen, fragen? Welcher englische Satz macht genau das?',
    rule: `Das sagt man hier: ${q(it.u)}`, full: it.u, d: 1.2 + 0.5 * it.lv + 0.3 * (n - 3) + extra });
  function genDial(lv) {
    const specs = DIAL[lv];
    for (let i = 0; i < 300; i++) {
      const [k, par] = pick(specs);
      const p = dialOf(k, par, lv);
      if (p) return mk('endialog', lv, p);
    }
    throw new Error('endialog: nichts gefunden ' + lv);
  }

  /* ======================= enlesen ======================= */
  const CLUE = {
    legs: (n) => (n === 0 ? 'I have got no legs.' : `I have got ${numWords(n)} legs.`), fly: (v) => (v ? 'I can fly.' : 'I cannot fly.'), farm: (v) => (v ? 'I am a farm animal.' : 'I am not a farm animal.'),
    water: (v) => (v ? 'I live in the water.' : 'I do not live in the water.'), grass: (v) => (v ? 'I eat grass.' : 'I do not eat grass.'), big: (v) => (v ? 'I am bigger than a dog.' : 'I am not bigger than a dog.'),
  };
  const RID = ED.RID;
  const clueFeatures = (a) => {
    const o = {};
    Object.keys(CLUE).forEach((f) => { if (RID[a][f] !== undefined && RID[a][f] !== null) o[f] = RID[a][f]; });
    return o;
  };
  function ridOf(par) {
    const names = Object.keys(RID).filter((x) => byEn[x]);
    for (let i = 0; i < 100; i++) {
      const tgt = pick(names);
      const opts = [tgt].concat(shuffle(names.filter((x) => x !== tgt)).slice(0, par.n - 1));
      const order = shuffle(Object.entries(clueFeatures(tgt)));
      const chosen = [];
      let left = opts.slice();
      for (const [f, val] of order) {
        if (opts.some((x) => RID[x][f] === null)) continue; // ein Tier ist bei diesem Hinweis „unklar“ (Affe: Beine, Pferd/Hund/Katze: Bauernhof)
        const nl = left.filter((x) => RID[x][f] === val);
        if (nl.length < left.length && chosen.length < par.clues) { chosen.push([f, val]); left = nl; }
        if (left.length === 1 && chosen.length >= par.clues) break;
      }
      if (left.length !== 1 || chosen.length < par.clues || chosen.length > par.clues + 1) continue;
      const lines = chosen.map(([f, val]) => CLUE[f](val));
      const cl = lines.map((s) => s);
      return { k: 'rid', ui: 'pick', q: 'Wer bin ich?', fig: { text: 'I am an animal.\n' + cl.join('\n') }, o: shuffle(opts), a: tgt, say: '', tip: 'Gehe die Hinweise nacheinander durch. Streiche nach jedem Hinweis die Tiere aus, auf die er nicht passt.',
        rule: `Das Tier ist ${q(tgt)} (${byEn[tgt].de}): ${cl.join(' ')}`, full: tgt, d: 2.0 + 0.4 * chosen.length + 0.25 * (par.n - 3) };
    }
    return null;
  }
  /** Rätsel über Tiere, Berufe, Orte und Dinge (ED.RAET, von Hand geschrieben) */
  const RAETQ = { Tier: 'Wer bin ich?', Beruf: 'Was bin ich von Beruf?', Ort: 'Welcher Ort ist das?', Ding: 'Was bin ich?' };
  function raetOf(par) {
    const r = pick(ED.RAET.filter((x) => x.lv === par.rl));
    const no = r.x.map(([w, i]) => `${q(w)} passt nicht zu ${q(r.t[i].replace(/\.$/, ''))}`);
    return { k: 'raet', rid: r.id, ui: 'pick', q: RAETQ[r.art], fig: { text: r.t.join('\n') }, o: shuffle([r.a].concat(r.x.map((x) => x[0]))), a: r.a, say: r.a,
      tip: 'Prüfe jede Antwort an jedem Satz. Passt ein Satz nicht, streiche die Antwort aus. Ein einziger Satz genügt nicht.',
      rule: `${q(r.a)} heißt ${q(byEn[r.a].de)}. ${pick(no)}.`, full: r.a, d: 2.6 + 0.5 * r.lv + 0.1 * r.t.length };
  }
  /* tl: Stufe des Textes; n: Zahl der Antworten; zwei: 1 = nur Fragen, für die man zwei Textstellen braucht */
  const LESE = [null,
    [['tf', { tl: 1 }], ['mc', { tl: 1, n: 3 }]],
    [['mc', { tl: 1, n: 3 }], ['tf', { tl: 2 }]],
    [['mc', { tl: 2, n: 3 }], ['tf', { tl: 2 }]],
    [['mc', { tl: 3, n: 3 }], ['tf', { tl: 3 }], ['mc', { tl: 4, n: 3 }], ['tf', { tl: 4 }]],
    [['raet', { rl: 1 }], ['mc', { tl: 5, n: 4 }], ['mc', { tl: 5, n: 4 }], ['tf', { tl: 5 }], ['rid', { n: 4, clues: 2 }]],
    [['raet', { rl: 1 }], ['mc', { tl: 5, n: 4, zwei: 1 }], ['mc', { tl: 6, n: 4 }], ['tf', { tl: 5 }], ['rid', { n: 4, clues: 3 }]],
    [['raet', { rl: 2 }], ['mc', { tl: 6, n: 4 }], ['mc', { tl: 6, n: 4, zwei: 1 }], ['tf', { tl: 6 }]],
    [['raet', { rl: 2 }], ['mc', { tl: 6, n: 4, zwei: 1 }], ['mc', { tl: 6, n: 4, zwei: 1 }], ['mc', { tl: 5, n: 4, zwei: 1 }], ['tf', { tl: 6, zwei: 1 }]],
  ];
  function leseOf(k, par) {
    if (k === 'rid') return ridOf(par);
    if (k === 'raet') return raetOf(par);
    const texts = ED.TEXTS.filter((t) => t.lv === par.tl);
    const tx = pick(texts);
    const cand = tx.qs.map((x, i) => [x, i]).filter(([x]) => (k === 'tf' ? x.tf !== undefined : x.tf === undefined) && (!par.zwei || x.ev2));
    if (!cand.length) return null;
    const [qq, qi] = pick(cand);
    const words = tx.text.split(/\s+/).length;
    const base = { tid: tx.id, qi, fig: { text: tx.text, title: tx.title } };
    const rule = `Im Text steht: ${q(qq.ev)}${qq.ev2 ? ` und ${q(qq.ev2)}` : ''}.`;
    const more = qq.ev2 ? 0.5 : 0;
    if (k === 'tf') {
      return Object.assign(base, { k, ui: 'pick', q: `Richtig oder falsch? „${qq.tf}“`, o: ['Richtig', 'Falsch'], a: qq.ok ? 'Richtig' : 'Falsch', tip: qq.ev2 ? 'Eine Stelle im Text genügt hier nicht. Suche zwei Sätze, die dazu passen, und denke sie zusammen.' : 'Suche im Text den Satz, der dazu passt. Steht dort dasselbe oder etwas anderes?', rule, full: qq.tf, d: 0.8 + 0.5 * par.tl + words / 60 + more });
    }
    return Object.assign(base, { k, ui: 'pick', q: qq.q, o: shuffle([qq.a].concat(qq.x)), a: qq.a, tip: qq.ev2 ? 'Für diese Frage brauchst du zwei Stellen im Text. Finde die erste Stelle, lies dann weiter und denke beide zusammen.' : 'Lies die Frage genau und suche im Text die passende Stelle. Die richtige Antwort steht dort fast wörtlich.', rule, full: qq.a, d: 1.1 + 0.5 * par.tl + words / 60 + 0.2 * (par.n - 3) + more });
  }
  function genLese(lv) {
    const specs = LESE[lv];
    for (let i = 0; i < 300; i++) {
      const [k, par] = pick(specs);
      const p = leseOf(k, par);
      if (p) return mk('enlesen', lv, p);
    }
    throw new Error('enlesen: nichts gefunden ' + lv);
  }

  /* ======================= Fertigkeiten ======================= */
  def({
    id: 'enwort', title: 'Wörter', icon: '🔤',
    levels: [
      'Stufe 1: Bild und Wort: das passende englische Wort zum Bild wählen (drei Antworten, sehr häufige Wörter)',
      'Stufe 2: dazu „Was bedeutet …?“ (englisch → deutsch), drei Antworten; das Bild erscheint erst nach der Antwort',
      'Stufe 3: englisch → deutsch und deutsch → englisch mit häufigen Wörtern',
      'Stufe 4: vier Antworten; „Welches Wort passt nicht?“ (Wörter zu einem Thema)',
      'Stufe 5: Rechtschreibung: die richtig geschriebene Form wählen (Vertauschen, Doppelbuchstaben, Vokale), dazu deutsch → englisch',
      'Stufe 6: Wörter aus Buchstaben zusammensetzen, Rechtschreibung',
      'Stufe 7: längere und seltenere Wörter (kaum noch Anfängerwörter): Buchstaben, Außenseiter, Rechtschreibung',
      'Stufe 8: die schwersten Wörter des Wortschatzes, Buchstaben ordnen, Rechtschreibung, deutsch → englisch',
    ],
    gen: genWort,
  });
  def({
    id: 'enhoer', title: 'Hören', icon: '👂',
    levels: [
      'Stufe 1: Wort hören, Bild wählen (drei Bilder)',
      'Stufe 2: vier Bilder; Zahlen von 1 bis 10 hören',
      'Stufe 3: Wort hören, geschriebenes Wort wählen; Zahlen von 11 bis 20',
      'Stufe 4: überwiegend kurze Sätze hören und die deutsche Bedeutung wählen, dazu Wörter und Zahlen von 11 bis 20',
      'Stufe 5: Uhrzeiten (o’clock, half past) hören und die Uhr wählen; Zahlen bis 100; Sätze',
      'Stufe 6: kurzes Diktat: Wörter eines Satzes in der richtigen Reihenfolge antippen; Viertelstunden',
      'Stufe 7: längere Sätze; Uhrzeiten in Fünf-Minuten-Schritten; Zahlen bis 100',
      'Stufe 8: längere Diktate, Sätze mit vier Antworten, alle Uhrzeiten',
    ],
    gen: genHoer,
  });
  def({
    id: 'ensatz', title: 'Sätze', icon: '🧩',
    levels: [
      'Stufe 1: I am, he is, we are (be) und a/an; nur Pronomen',
      'Stufe 2: be mit Namen, have got/has got, a/an',
      'Stufe 3: has got, Verben mit -s (plays), can + Grundform, Mehrzahl (boxes, babies)',
      'Stufe 4: Wortgruppen als Subjekt, doesn’t/don’t, Fragen mit Do/Does, unregelmäßige Mehrzahl, There is/There are, he/she/it/they',
      'Stufe 5: Verneinung und Fragen mit allen Subjekten, in/on/at bei Zeitangaben, his/her/their, have got',
      'Stufe 6: Wörter zu einem Satz ordnen (kurze Sätze), some/any, much/many, in/on/at, -ing-Form (Vorgriff auf Klasse 5), his/her',
      'Stufe 7: Sätze mit sechs und sieben Wörtern ordnen, „Welcher Satz ist richtig?“, Fragen, -ing-Form, some/any',
      'Stufe 8: lange Sätze mit acht und neun Wörtern ordnen, richtigen Satz unter vier wählen, gemischte Grammatik',
    ],
    gen: genSatz,
  });
  def({
    id: 'endialog', title: 'Dialoge', icon: '💬',
    levels: [
      'Stufe 1: Auf eine einfache Frage (How are you? What is your name? What colour …?) die passende Antwort wählen, drei Antworten',
      'Stufe 2: dazu Situationen: Was sagst du, wenn du dich bedankst, dich entschuldigst, grüßt?',
      'Stufe 3: Wo wohnst du? Wie spät ist es? Ja/Nein-Fragen mit Kurzantworten (Yes, I do. No, I can’t.), vier Antworten',
      'Stufe 4: Situationen mit bitten, fragen und vorstellen',
      'Stufe 5: Fragen zu Preis, Anzahl, Schulweg; Situationen mit einladen und willkommen heißen; ab hier klingen die falschen Antworten ähnlich (How old are you? How are you? Who are you?)',
      'Stufe 6: Situationen wie nach dem Weg fragen, einkaufen, loben, höflich ablehnen; Kurzantworten mit he/she/it',
      'Stufe 7: alle Fragearten, Kurzantworten mit Does/Are/Have (Yes, he does. Yes, he is. Yes, he has.)',
      'Stufe 8: die schwersten Situationen und Fragen gemischt (What are you doing? What do you do at the weekend?)',
    ],
    gen: genDial,
  });
  def({
    id: 'enzahl', title: 'Zahlen und Zeit', icon: '🕒',
    levels: [
      'Stufe 1: Zahlen von 1 bis 10: Ziffer und Zahlwort zuordnen',
      'Stufe 2: Zahlen bis 20 (thirteen und thirty!)',
      'Stufe 3: Zahlwörter von 11 bis 20, Wochentage: welcher kommt nach …?',
      'Stufe 4: Zahlen bis 100 (twenty-one), Plusaufgaben mit Zahlwörtern, volle und halbe Stunde (o’clock, half past)',
      'Stufe 5: Plus und minus, Viertelstunden (quarter past, quarter to), Wochentage vor/zwischen',
      'Stufe 6: Ordnungszahlen bis zwölf (first … twelfth), Uhrzeit wählen, Monate, Rechnen bis 100',
      'Stufe 7: Ordnungszahlen bis 31, Uhrzeiten in Fünf-Minuten-Schritten (twenty past, ten to), Datum (the third of May)',
      'Stufe 8: Datum in beide Richtungen, Malnehmen (times), Monate dazwischen, alle Uhrzeiten',
    ],
    gen: genZahl,
  });
  def({
    id: 'enlesen', title: 'Lesen', icon: '📖',
    levels: [
      'Stufe 1: sehr kurzer Text (Tom, Anna): richtig oder falsch, Frage mit drei Antworten',
      'Stufe 2: kurzer Text über die Familie oder ein Haustier',
      'Stufe 3: Text mit Alltag und Wetter, mehrere Fragen',
      'Stufe 4: Schultag, Geburtstagsfeier, Einkaufen, Zoo: Fragen mit Zeit und Ort',
      'Stufe 5: Texte mit 50 bis 80 Wörtern, vier Antworten; Rätsel über Tiere, Berufe, Orte und Dinge',
      'Stufe 6: längere Texte und Rätsel; für viele Fragen braucht man zwei Textstellen',
      'Stufe 7: Tagesplan, Zoo-Tafel, Einkauf: Angaben suchen und verbinden; schwierigere Rätsel',
      'Stufe 8: Fragen und Aussagen über zwei Textstellen, schwierige Rätsel',
    ],
    gen: genLese,
  });
  SKILLS.forEach((sk) => { sk.build = (lv, k, p) => fin(sk.id, lv, JSON.parse(JSON.stringify(p))); });
  E.SKILLS = SKILLS;
  E.byId = (id) => SKILLS.find((s) => s.id === id);
  E.ids = SKILLS.map((s) => s.id);
  E.gen = (id, lv) => E.byId(id).gen(clampLv(lv));
  E.build = (id, k, p) => E.byId(id).build(clampLv((p && p.lv) || 1), k, p);
  E.sample = (id, lv, n) => Array.from({ length: n }, () => E.gen(id, lv));
  E.numDistract = numDistract;

  /* ======================= Antwort prüfen, Lint, Verify, Maß ======================= */
  E.check = function (t, given) {
    if (t.ui === 'build') {
      if (!Array.isArray(given) || given.length !== t.a.length) return false;
      if (given.every((x, i) => x === t.a[i])) return true;
      return (t.p.alts || []).some((alt) => alt.length === given.length && alt.every((x, i) => x === given[i]));
    }
    return given === t.a;
  };
  E.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object') bad.push('p fehlt');
    if (!['pick', 'build'].includes(t.ui)) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 8 || t.q.length > 150) bad.push('q Länge ' + (t.q && t.q.length));
    const all = JSON.stringify([t.q, t.tip, t.rule, t.opts, t.fig || '', t.full, t.a].map((x) => (x === undefined ? '' : x)));
    if (/undefined|NaN|null|\[object|\{\}/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (typeof t.tip !== 'string' || t.tip.length < 30 || t.tip.length > 360) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (typeof t.rule !== 'string' || t.rule.length < 10 || t.rule.length > 360) bad.push('rule Länge ' + (t.rule && t.rule.length));
    if (/ {2}/.test(t.q) || /^\s|\s$/.test(t.q)) bad.push('q Leerraum');
    if (!Array.isArray(t.opts) || t.opts.length < 2 || t.opts.length > 14) bad.push('opts');
    if (t.ui === 'pick') {
      if (new Set(t.opts).size !== t.opts.length) bad.push('doppelte Antworten');
      if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
      if (t.opts.filter((o) => o === t.a).length !== 1) bad.push('Antwort nicht genau einmal');
      if (t.opts.length > 5) bad.push('zu viele Antworten');
    } else {
      if (!Array.isArray(t.a) || t.a.length < 3) bad.push('build: a');
      else if (t.a.slice().sort().join('|') !== t.opts.slice().sort().join('|')) bad.push('build: Bausteine passen nicht zur Antwort');
    }
    if (t.fig && t.fig.gap && (t.fig.gap.match(/__/g) || []).length !== 1) bad.push('gap: genau eine Lücke');
    if (t.fig && t.fig.clock && !/^([1-9]|1[0-2]):[0-5]\d$/.test(t.fig.clock)) bad.push('clock');
    if (t.optKind === 'clock' && t.opts.some((o) => !/^([1-9]|1[0-2]):[0-5]\d$/.test(o))) bad.push('clock-opts');
    if (typeof t.m.d !== 'number' || !isFinite(t.m.d)) bad.push('Maß');
    return bad;
  };
  /** Eigener Löser im Spiel (eine andere Rechnung als der Erzeuger, soweit möglich); die UNABHÄNGIGE Prüfung steht in tests/lib/en-regeln.js. */
  const sortS = (s) => s.split('').sort().join('');
  E.solve = function (t) {
    const p = t.p;
    switch (t.k) {
      case 'bild': return t.opts.filter((o) => byEn[o] && byEn[o].pic === t.fig.emoji)[0];
      case 'en2de': return byEn[p.w].de;
      case 'de2en': return t.opts.filter((o) => byEn[o] && t.q.indexOf('„' + byEn[o].de + '“') >= 0)[0];
      case 'odd': { const cnt = {}; t.opts.forEach((o) => { cnt[byEn[o].topic] = (cnt[byEn[o].topic] || 0) + 1; }); return t.opts.filter((o) => cnt[byEn[o].topic] === 1)[0]; }
      case 'spell': return t.opts.filter((o) => byEn[o])[0];
      case 'letters': return sortS(t.a.join('')) === sortS(t.opts.join('')) ? t.a : null;
      default: return t.a;
    }
  };
  /** Innere Eindeutigkeit (die unabhängige Prüfung steht in tests/lib/en-regeln.js und tests/lib/en-props.js). */
  E.verify = function (t) {
    const bad = [];
    if (t.ui === 'pick' && t.opts.filter((o) => o === t.a).length !== 1) bad.push('Antwort nicht genau einmal');
    try {
      const sv = E.solve(t);
      if (JSON.stringify(sv) !== JSON.stringify(t.a)) bad.push(`Löser ${JSON.stringify(sv)} ≠ Antwort ${JSON.stringify(t.a)}`);
    } catch (e) { bad.push('Löser: ' + e.message); }
    return bad;
  };
  /** Schwierigkeitsmaß (nur Tests) */
  const SCALE = { enwort: 1.15, enhoer: 1, ensatz: 1, endialog: 1.6, enzahl: 1.15, enlesen: 1.6 }; // Einheiten der eigenen Skala (je Fertigkeit so gewählt, dass die Spanne über 8 Stufen ≥ 2,5 beträgt)
  E.metric = function (t) { return t.m.d * (SCALE[t.skill] || 1); };
  E.parts = { numWords, ordWords, ordDigits, timeWords, wd, subject, SATZ, tokens, TAB: { enwort: WORT.map((c) => c && c.kinds), enhoer: HOER, ensatz: SATZLV, endialog: DIAL, enzahl: ZAHL, enlesen: LESE } }; // TAB: angekündigte Arten je Stufe (Prüfung)
})();
