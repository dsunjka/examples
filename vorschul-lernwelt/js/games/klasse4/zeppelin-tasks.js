/* ==========================================================================
   Zahlen-Zeppelin – Aufgaben-Erzeuger (Mathe 4, Bayern: LehrplanPLUS Jahrgangsstufe 4, Zahlenraum bis 1 000 000).
   Reine Logik ohne Oberfläche: LT.k4.zep = { SKILLS, byId, ids, gen, build, solve, check, metric, lint, words … }.

   Fünf Fertigkeiten mit je acht Stufen (sie ergänzen das Kopfrechen-Dojo, ohne seine Fertigkeiten zu wiederholen):
     strahl   Zahlenstrahl: Zahl auf einer Skala setzen („Wo liegt 340 000?“) und ablesen („Welche Zahl markiert der Pfeil?“),
              Skalen von 0–1 000 bis 0–1 000 000 und Ausschnitte (340 000 bis 350 000)
     wort     Zahlwörter: Ziffern → Zahlwort (Auswahl aus vier, genau eines ist richtig geschrieben) und Zahlwort → Ziffern (Zahlenblock)
     ordnen   Zahlen der Größe nach ordnen (Antippen) und vergleichen mit <, > oder = (auch mit Termen)
     folge    Vorgänger/Nachfolger, volle Tausender/Zehntausender/Hunderttausender, Zahlenfolgen mit Schrittweite
     tafel    Stellenwerttafel: Tafel lesen, Zahl aus Stellenwert-Karten legen, Bündeln (13 T + 5 H), „Wie viele Tausender stecken in …?“

   Eine Aufgabe: { skill, lv, k (Art), p (Parameter, nur Zahlen/Texte/Listen, p.lv = Stufe), ui (Bedienung: pad, choice, line, sort, cmp, chips),
                   q (Frage), a (richtige Antwort), tip („So geht’s“, verrät die Lösung nicht), key (= Fertigkeit), dazu je nach Bedienung
                   opts, fields, sc, seq, items, cmp, tab, chips }.
   build(skill, lv, k, p) erzeugt dieselbe Aufgabe aus Art + Parametern (Wiederholung von gestern: auch die Auswahlmöglichkeiten stehen in p).
   solve(task) rechnet die Lösung UNABHÄNGIG vom Erzeuger nach (Zeichenketten-Arithmetik, Wort-Grammatik, Ausdruck-Parser des Dojos,
   Ordnen über aufgefüllte Ziffernketten); die Eigenschaftstests vergleichen gen().a mit solve() und prüfen die Eindeutigkeit
   (genau eine richtige Auswahl, Zahlenstrahl: Ziel auf einem Teilstrich).

   Schwierigkeitsmaß (metric, nur für Tests): Stellenzahl der beteiligten Zahlen + Zuschläge je Fertigkeit (siehe dort).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const D = K.dojo;
  const Z = (K.zep = {});
  const ri = U.randInt;
  const pick = U.pick;
  const chance = U.chance;
  const nf = K.fmt;
  const MILLION = 1000000;

  /* ======================= Zahlwörter: strenge Schreibweise (unabhängig von K.words) ======================= */
  /* Regeln (Duden): Zahlwörter bis unter eine Million werden in EINEM Wort geschrieben (zweihundertdreiundvierzigtausend…),
     die Einer stehen vor den Zehnern (dreiundvierzig), „eine Million“ ist ein Hauptwort und steht getrennt. In dieser App steht
     bei 100 und 1000 immer „ein“ davor (einhundert, eintausend); „hundert…“ und „tausend…“ ohne „ein“ gelten ebenfalls als richtig
     (der Prüfer lässt sie zu, die App zeigt sie nie als falsche Auswahl an). */
  const ONE = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'];
  const TEEN = ['zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
  const TY = [null, null, 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
  /** Alle zulässigen Schreibweisen einer Gruppe 1..999 (fin: letzte Gruppe, dann „eins“ statt „ein“). */
  function groupForms(n, fin) {
    const h = Math.floor(n / 100), r = n % 100;
    const hs = h === 0 ? [''] : h === 1 ? ['einhundert', 'hundert'] : [ONE[h] + 'hundert'];
    let rs;
    if (r === 0) rs = [''];
    else if (r === 1) rs = [fin ? 'eins' : 'ein'];
    else if (r < 10) rs = [ONE[r]];
    else if (r < 20) rs = [TEEN[r - 10]];
    else { const t = Math.floor(r / 10), u = r % 10; rs = [u ? ONE[u] + 'und' + TY[t] : TY[t]]; }
    const out = [];
    hs.forEach((a) => rs.forEach((b) => out.push(a + b)));
    return out;
  }
  const NF = new Map(), FN = new Map();
  for (let n = 1; n <= 999; n++) {
    groupForms(n, false).forEach((w) => { if (NF.has(w)) throw new Error('Zahlwort doppelt (nicht final): ' + w); NF.set(w, n); });
    groupForms(n, true).forEach((w) => { if (FN.has(w)) throw new Error('Zahlwort doppelt (final): ' + w); FN.set(w, n); });
  }
  function parseRest(r) {
    if (r === '') return 0;
    const i = r.indexOf('tausend');
    if (i >= 0) {
      const tw = r.slice(0, i);
      const T = tw === '' ? 1 : NF.get(tw);
      if (T === undefined) return null;
      const rr = r.slice(i + 7);
      if (rr.indexOf('tausend') >= 0) return null;
      const R = rr === '' ? 0 : FN.get(rr);
      return R === undefined ? null : T * 1000 + R;
    }
    const v = FN.get(r);
    return v === undefined ? null : v;
  }
  /** Zahl zu einem Zahlwort in zulässiger Schreibweise; null, wenn das Wort nicht richtig geschrieben ist (Leerzeichen, fehlendes „und“,
      falsche Reihenfolge, „sechszehn“ …). Zahlen bis 1 000 000 und darüber „eine Million …“ (hier nur bis 1 000 000 gebraucht). */
  Z.parseStrict = function (s) {
    if (typeof s !== 'string' || !s) return null;
    if (s === 'null') return 0;
    const m = /^eine Million(?: (\S+))?$/.exec(s);
    if (m) { const r = m[1] ? parseRest(m[1]) : 0; return r === null || (m[1] && r === 0) ? null : MILLION + r; }
    if (/\s/.test(s)) return null;
    return parseRest(s);
  };
  /** Fehlschreibungen (Code → Funktion; null = nicht anwendbar). Jede ist nach den Regeln oben sicher falsch. */
  const ONES_RE = '(ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)';
  const TENS_RE = '(zwanzig|dreißig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig)';
  const MIS = {
    /** Leerzeichen im Wort (Zahlwörter bis zur Million schreibt man zusammen) */
    sp(w) { const m = /(hundert|tausend)(?=[a-zäöüß])/.exec(w); return m ? w.slice(0, m.index + m[0].length) + ' ' + w.slice(m.index + m[0].length) : null; },
    /** „und“ vergessen: dreivierzig statt dreiundvierzig */
    und(w) { const re = new RegExp(ONES_RE + 'und' + TENS_RE); return re.test(w) ? w.replace(re, '$1$2') : null; },
    /** Zehner vor Einer: vierzigunddrei statt dreiundvierzig */
    ord(w) { const re = new RegExp(ONES_RE + 'und' + TENS_RE); return re.test(w) ? w.replace(re, '$2und$1') : null; },
    /** Ausnahmewörter falsch: sechszehn, siebenzehn, sechszig, siebenzig, dreizig */
    irr(w) {
      const T = [['sechzehn', 'sechszehn'], ['siebzehn', 'siebenzehn'], ['sechzig', 'sechszig'], ['siebzig', 'siebenzig'], ['dreißig', 'dreizig']];
      for (const [a, b] of T) if (w.indexOf(a) >= 0) return w.replace(a, b);
      return null;
    },
  };
  Z.MIS = MIS;
  /** Zahlwort einer Auswahl-Möglichkeit: [Zahl, Fehlercode]. */
  const optWord = (n, code) => { const w = K.words(n); return code ? MIS[code](w) : w; };

  /* ======================= Hilfen ======================= */
  const dstr = (n) => String(n);
  const digitsOf = (n) => dstr(n).length;
  const zerosIn = (n) => (dstr(n).match(/0/g) || []).length;
  const mkTask = (skill, lv, k, p, ui, q, a, tip, extra) => Object.assign({ skill, lv, k, p: Object.assign({ lv }, p), ui, q, a, tip, key: skill }, extra || {});
  /** Zeichenkettenarithmetik: Nachfolger / Vorgänger (unabhängig von +1 / −1). */
  function incStr(s) {
    const d = s.split('').map(Number);
    let i = d.length - 1;
    while (i >= 0 && d[i] === 9) { d[i] = 0; i--; }
    if (i < 0) d.unshift(1); else d[i]++;
    return d.join('');
  }
  function decStr(s) {
    const d = s.split('').map(Number);
    let i = d.length - 1;
    while (i >= 0 && d[i] === 0) { d[i] = 9; i--; }
    d[i]--;
    return d.join('').replace(/^0+(?=\d)/, '');
  }
  /** Zufallszahl mit genau d Stellen (erste Ziffer ≠ 0). */
  const dig = (d) => ri(Math.pow(10, d - 1), Math.pow(10, d) - 1);
  /** Ziffer-Array einer Zahl (hohe Stelle zuerst). */
  const dd = (n) => dstr(n).split('').map(Number);
  const fromD = (a) => Number(a.join(''));
  /** Vergleich von Zahlen als Ziffernketten (auf gleiche Länge mit Nullen aufgefüllt): −1, 0, 1. Unabhängig vom Zahlenvergleich. */
  function cmpStr(a, b) {
    const A = dstr(a), B = dstr(b), L = Math.max(A.length, B.length);
    const x = A.padStart(L, '0'), y = B.padStart(L, '0');
    return x === y ? 0 : x < y ? -1 : 1;
  }
  const fmtTerm = (e) => D.show(e); // Ausdruck für Kinder: 3 · 1.000 + 40

  /* ======================= Fertigkeiten ======================= */
  const SKILLS = [];
  const add = (s) => { SKILLS.push(s); return s; };

  /* ======================================================================
     strahl – Zahlenstrahl
     Skala: sc = [lo, step, lab]: 10 gleich große Schritte von lo nach lo + 10·step; beschriftet ist jeder lab-te Teilstrich (und die Enden).
     Ziel i (1..9) ist IMMER ein Teilstrich (lo + i·step), nie ein Zwischenwert. Teilstriche stehen ≥ 24 px auseinander (10 Schritte auf
     ≥ 240 px Strahl); die Marke rastet auf den nächsten Teilstrich ein (Fangbereich ± ½ Schritt, Feinstellen mit ◀ ▶), die Antwort gilt, wenn
     sie auf dem Ziel-Teilstrich liegt. Der Fangbereich (½ Schritt) ist nie größer als der Abstand zur nächsten Beschriftung (mindestens 1 Schritt).
     k: 'pos' (Zahl setzen), 'rc' (Pfeil ablesen, Auswahl aus 4), 'rk' (Pfeil ablesen, Zahlenblock)
     ====================================================================== */
  const SC_N = 10;
  Z.SC_N = SC_N;
  /** Skala der Stufe (lo, Schritt, Beschriftungsabstand) */
  function scaleFor(lv) {
    if (lv === 1) return pick([[0, 10, 2], [0, 100, 2], [0, 100, 2], [0, 50, 2]]); // 0 – 100, 0 – 1 000, 0 – 500
    if (lv === 2) return pick([[0, 100, 2], [0, 100, 2], [0, 50, 2], [0, 10, 2]]); // 0 – 1 000 (auch zwischen den Beschriftungen)
    if (lv === 3) return pick([[0, 1000, 2], [0, 1000, 2], [0, 500, 2]]); // 0 – 10 000, 0 – 5 000
    if (lv === 4) return [ri(1, 9) * 1000, 100, 5]; // Ausschnitt 3 000 – 4 000
    if (lv === 5) return pick([[0, 10000, 5], [0, 10000, 5], [0, 5000, 5]]); // 0 – 100 000, 0 – 50 000 (wie Stufe 4 und 6 nur jeder fünfte Strich beschriftet)
    if (lv === 6) return pick([[0, 100000, 5], [0, 100000, 5], [0, 50000, 5]]); // 0 – 1 000 000, 0 – 500 000
    if (lv === 7) return [ri(1, 9) * 10000, 1000, 5]; // Ausschnitt 30 000 – 40 000
    return chance(0.5) ? [ri(10, 99) * 10000, 1000, 5] : [ri(1, 18) * 50000, 5000, 5]; // Ausschnitt 340 000 – 350 000 oder 250 000 – 300 000
  }
  const MODES = { 1: [['pos', 0.6], ['rc', 0.4]], 2: [['pos', 0.6], ['rc', 0.4]], 3: [['pos', 0.5], ['rc', 0.5]], 4: [['pos', 0.5], ['rc', 0.5]],
    5: [['pos', 0.4], ['rc', 0.3], ['rk', 0.3]], 6: [['pos', 0.4], ['rc', 0.2], ['rk', 0.4]], 7: [['pos', 0.4], ['rk', 0.6]], 8: [['pos', 0.4], ['rk', 0.6]] };
  function modeFor(lv) { let x = Math.random(); for (const [m, w] of MODES[lv]) { if ((x -= w) <= 0) return m; } return 'pos'; }
  const scVal = (sc, i) => sc[0] + sc[1] * i;
  /** Auswahl-Möglichkeiten beim Ablesen: das Ziel und drei Ablesefehler (ein Schritt daneben, zwei Schritte, eine Beschriftung daneben, gespiegelt). */
  function readOptions(sc, i) {
    const cand = [];
    [-1, 1, -2, 2, -sc[2], sc[2], SC_N - i - i].forEach((d) => { const j = i + d; if (j >= 0 && j <= SC_N && j !== i && cand.indexOf(j) < 0) cand.push(j); });
    // nähere Fehler bevorzugen, aber gemischt
    const sn = U.shuffle(cand.filter((j) => Math.abs(j - i) <= 2)), far = cand.filter((j) => Math.abs(j - i) > 2);
    const chosen = sn.slice(0, 2).concat(U.shuffle(far.concat(sn.slice(2)))).slice(0, 3);
    return U.shuffle([i].concat(chosen)).map((j) => scVal(sc, j));
  }
  add({
    id: 'strahl', title: 'Zahlenstrahl', icon: '📏',
    levels: ['0 bis 1 000: beschriftete Hunderter setzen, Pfeile zwischen den Beschriftungen ablesen', '0 bis 1 000: auch zwischen den Beschriftungen', '0 bis 10 000 in Tausenderschritten',
      'Ausschnitt von 1 000 in Hunderterschritten (3 000 bis 4 000)', '0 bis 100 000 in Zehntausenderschritten, auch ohne Antwortauswahl',
      '0 bis 1 000 000 in Hunderttausenderschritten', 'Ausschnitt von 10 000 in Tausenderschritten (30 000 bis 40 000)', 'Ausschnitt im Hunderttausenderbereich (340 000 bis 350 000)'],
    kinds: ['pos', 'rc', 'rk'],
    gen(lv) {
      const sc = scaleFor(lv);
      const k = modeFor(lv);
      let i;
      if (k !== 'pos') { // Ablesen: der Pfeil zeigt NIE auf einen beschrifteten Teilstrich (sonst stünde die Antwort direkt darunter und es wäre nur Abschreiben)
        do { i = ri(1, 9); } while (i % sc[2] === 0);
      } else if (lv === 1) i = pick([2, 4, 6, 8]); // Stufe 1 (Setzen): genau die beschrifteten Teilstriche
      else do { i = ri(1, 9); } while (i % sc[2] === 0 && chance(lv === 2 ? 0.7 : 0.5)); // ab Stufe 2: meist zwischen den Beschriftungen
      const p = { sc, i };
      if (k === 'rc') p.o = readOptions(sc, i);
      return this.build(lv, k, p);
    },
    build(lv, k, p) {
      const sc = p.sc, v = scVal(sc, p.i);
      const tipPos = 'Alle Schritte sind gleich groß. Rechne aus, wie viel ein Schritt ist, und zähle von einer beschrifteten Zahl aus Schritt für Schritt weiter.';
      const tipRead = 'Rechne aus, wie viel ein Schritt ist. Zähle vom beschrifteten Teilstrich bei oder links vom Pfeil Schritt für Schritt bis zum Pfeil.';
      const extra = { sc, ti: p.i };
      if (k === 'pos') return mkTask('strahl', lv, k, p, 'line', `Wo liegt ${nf(v)} auf dem Zahlenstrahl?`, v, tipPos, Object.assign(extra, { speak: `Wo liegt ${v} auf dem Zahlenstrahl?` }));
      if (k === 'rc') return mkTask('strahl', lv, k, p, 'choice', 'Welche Zahl markiert der Pfeil?', v, tipRead, Object.assign(extra, { opts: p.o.slice(), arrow: true }));
      return mkTask('strahl', lv, k, p, 'pad', 'Welche Zahl markiert der Pfeil?', v, tipRead, Object.assign(extra, { arrow: true, fields: [''] }));
    },
    solve(t) {
      // Ziel aus der Skala: Position i von 10, Wert = lo + (hi − lo) · i / 10 in ganzzahliger Rechnung
      const [lo, step] = t.sc;
      const hi = lo + step * SC_N;
      return lo + ((hi - lo) / SC_N) * t.ti;
    },
  });

  /* ======================================================================
     wort – Zahlwörter
     k: 'z' (Ziffern → Zahlwort, Auswahl aus vier: genau EINE Möglichkeit ist richtig geschrieben), 'w' (Zahlwort → Ziffern, Zahlenblock)
     Falsche Möglichkeiten: Zahlendreher, eine Ziffer falsch, Null zu viel/zu wenig, 13/30-Verwechslung, ab Stufe 5 auch dieselbe Zahl
     falsch geschrieben (Leerzeichen, fehlendes „und“, Zehner vor Einer, sechszehn …).
     ====================================================================== */
  const inRange = (m) => Number.isInteger(m) && m >= 1 && m <= MILLION;
  /** Typische Fehlzahlen zu n (nach Art geordnet). */
  function wrongNumbers(n) {
    const s = dd(n), L = s.length, out = [];
    const push = (type, m) => { if (inRange(m) && m !== n && !out.some((o) => o[1] === m)) out.push([type, m]); };
    // Zahlendreher (benachbarte Ziffern vertauscht)
    for (let i = 0; i + 1 < L; i++) { if (s[i] !== s[i + 1]) { const t = s.slice(); [t[i], t[i + 1]] = [t[i + 1], t[i]]; if (t[0] !== 0) push('swap', fromD(t)); } }
    // eine Ziffer falsch
    for (let i = 0; i < L; i++) for (const dlt of [1, -1, 2, -2, 3]) { const v = s[i] + dlt; if (v >= 0 && v <= 9 && !(i === 0 && v === 0)) { const t = s.slice(); t[i] = v; push('dig', fromD(t)); } }
    // Null vergessen / dazu
    for (let i = 1; i < L; i++) if (s[i] === 0) { const t = s.slice(); t.splice(i, 1); push('zero', fromD(t)); }
    for (let i = 1; i <= L; i++) { const t = s.slice(); t.splice(i, 0, 0); push('zero', fromD(t)); }
    // 13 ↔ 30, 14 ↔ 40 … (teen/ty) in den letzten beiden Stellen
    if (L >= 2) {
      const last2 = s[L - 2] * 10 + s[L - 1];
      let alt = null;
      if (last2 >= 13 && last2 <= 19) alt = (last2 - 10) * 10;
      else if (last2 >= 30 && last2 % 10 === 0 && last2 <= 90) alt = 10 + last2 / 10;
      if (alt !== null) push('teen', fromD(s.slice(0, L - 2)) * 100 + alt);
    }
    // Tausender- und Hunderterteil verwechselt (z. B. 305 000 ↔ 3 500)
    if (L >= 5) push('mag', Math.floor(n / 10));
    if (n === MILLION) [999999, 990000, 900000, 100000, 10000].forEach((m) => push('mil', m));
    return out;
  }
  function wordDistractors(n, nOrth, style) {
    const chosen = [], orth = [];
    let want = 3 - nOrth;
    const dgs = Math.min(6, digitsOf(n));
    const addNum = (m) => { if (inRange(m) && m !== n && chosen.length < want && !chosen.some((c) => c[0] === m)) chosen.push([m, '']); };
    // gleiche Zahl, falsch geschrieben (nicht jedes Wort lässt jede Fehlschreibung zu)
    for (const c of U.shuffle(Object.keys(MIS))) { if (orth.length >= nOrth) break; if (MIS[c](K.words(n))) orth.push([n, c]); }
    want = 3 - orth.length;
    if (style === 'far') { for (let i = 0; i < 120 && chosen.length < want; i++) addNum(dig(dgs)); }
    else {
      const near = U.shuffle(wrongNumbers(n)), seen = new Set();
      near.forEach(([t, m]) => { if (!seen.has(t)) { seen.add(t); addNum(m); } }); // verschiedene Fehlerarten zuerst
      near.forEach(([, m]) => addNum(m));
    }
    for (let i = 0; i < 300 && chosen.length < want; i++) addNum(dig(dgs)); // Notlösung: eine weitere falsche Zahl
    return chosen.concat(orth);
  }
  /** Zahl für Stufe lv und Richtung. */
  function wordNumber(lv, mode) {
    const noZero = (d) => { let n; do { n = dig(d); } while (/0/.test(dstr(n)) || Math.floor((n % 100) / 10) === 1); return n; };
    const withZero = (d) => { let n; do { n = dig(d); } while (!/0/.test(dstr(n))); return n; };
    switch (lv) {
      case 1: return noZero(3);
      case 2: return chance(0.7) ? withZero(3) : dig(3);
      case 3: return chance(0.8) ? dig(4) : withZero(4);
      case 4: return chance(0.8) ? withZero(4) : dig(4);
      case 5: return chance(0.5) ? dig(5) : withZero(5);
      case 6: return chance(0.7) ? withZero(5) : withZero(6);
      case 7: return chance(0.5) ? dig(6) : withZero(6);
      default: { const r = Math.random(); return r < 0.08 ? MILLION : r < 0.5 ? withZero(6) : dig(6); }
    }
  }
  const WORT_PLAN = { 1: ['z', 0, 'far'], 2: ['z', 0, 'near'], 3: ['z', 0, 'near'], 4: ['w'], 5: ['z', 1, 'near'], 6: ['w'], 7: ['z', 1, 'near'], 8: ['m'] };
  add({
    id: 'wort', title: 'Zahlwörter', icon: '📝',
    levels: ['Dreistellige Zahl → Zahlwort (Auswahl)', 'Dreistellig mit Nullen und Hunderten (305, 470, 800)', 'Vierstellig → Zahlwort (Auswahl, ähnliche Zahlen)',
      'Zahlwort → Zahl bis 9 999 mit Nullen (dreitausendvierzig)', 'Fünfstellig → Zahlwort, ein Wort ist falsch geschrieben', 'Zahlwort → Zahl bis 999 999 mit Nullen',
      'Sechsstellig → Zahlwort, falsch geschriebene Fassungen', 'Gemischt: bis eine Million, beide Richtungen'],
    kinds: ['z', 'w'],
    gen(lv) {
      const plan = WORT_PLAN[lv];
      const mode = plan[0] === 'm' ? (chance(0.5) ? 'z' : 'w') : plan[0];
      const n = wordNumber(lv, mode);
      if (mode === 'w') return this.build(lv, 'w', { n });
      const nOrth = plan[0] === 'm' ? (chance(0.6) ? 2 : 1) : plan[1];
      const o = wordDistractors(n, nOrth, plan[0] === 'm' ? 'near' : plan[2]);
      return this.build(lv, 'z', { n, o: U.shuffle([[n, '']].concat(o)) });
    },
    build(lv, k, p) {
      if (k === 'w') {
        return mkTask('wort', lv, k, p, 'pad', `Schreibe als Zahl: ${K.words(p.n)}`, p.n,
          'Lies von vorn: erst alles vor „tausend“, dann Hunderter, Zehner und Einer. Was im Wort nicht vorkommt, ist eine 0.',
          { fields: [''], speak: `Schreibe als Zahl: ${K.words(p.n)}` });
      }
      const opts = p.o.map(([m, c]) => optWord(m, c));
      const hasOrth = p.o.some(([, c]) => c);
      const q = hasOrth ? `Welche Schreibweise gehört zu ${nf(p.n)}? Nur ein Wort passt zur Zahl und ist richtig geschrieben.` : `Welches Zahlwort gehört zu ${nf(p.n)}?`;
      return mkTask('wort', lv, k, p, 'choice', q, K.words(p.n),
        'Lies die Zahl von links: erst die Tausender, dann Hunderter, Zehner und Einer. Zahlwörter schreibt man zusammen, und der Einer steht im Wort vor dem Zehner.',
        { opts, wordy: true, speak: `Welches Zahlwort gehört zu ${p.n}?` });
    },
    solve(t) {
      if (t.k === 'w') { const v = Z.parseStrict(t.q.replace(/^Schreibe als Zahl: /, '')); return v; }
      // die EINE Möglichkeit, die streng gelesen die gefragte Zahl ergibt
      const n = Number(t.p.n);
      const hits = t.opts.filter((o) => Z.parseStrict(o) === n);
      return hits.length === 1 ? hits[0] : { fehler: 'Treffer ' + hits.length };
    },
  });

  /* ======================================================================
     ordnen – Zahlen ordnen und vergleichen
     k: 's' (3 bis 5 Zahlen durch Antippen ordnen, aufsteigend oder absteigend), 'c' (<, > oder = ; auch mit Termen)
     ====================================================================== */
  /** n verschiedene Zahlen mit d Stellen, die die ersten `shared` Ziffern gemeinsam haben; zeros: Wahrscheinlichkeit je Rest-Ziffer, 0 zu sein. */
  function similarNumbers(cnt, d, shared, zeros, distinctFirst) {
    for (let tries = 0; tries < 200; tries++) {
      const head = dstr(dig(Math.max(1, shared))).slice(0, shared);
      const set = new Set();
      let guard = 0;
      while (set.size < cnt && guard++ < 80) {
        let s = shared > 0 ? head : '';
        while (s.length < d) s += chance(zeros) ? '0' : String(ri(0, 9));
        if (s[0] === '0') continue;
        set.add(Number(s));
      }
      if (set.size === cnt && (!distinctFirst || new Set(Array.from(set).map((x) => dstr(x)[0])).size === cnt)) return Array.from(set);
    }
    // Notlösung: aufeinanderfolgende Zahlen (immer verschieden)
    const base = dig(d - 1) * 10; return Array.from({ length: cnt }, (_, i) => base + i * 3 + 1);
  }
  const SORT_PLAN = {
    1: { cnt: 3, mix: false, d: 3, shared: 0, zeros: 0, dir: 0, first: true },
    2: { cnt: 3, mix: true, dir: 2 },
    3: { cnt: 4, mix: false, d: 4, shared: 0, zeros: 0.1, dir: 2, first: true },
    4: { cnt: 4, mix: false, d: 5, shared: 1, zeros: 0.15, dir: 2 },
    5: { cnt: 4, mix: false, d: 5, shared: 2, zeros: 0.2, dir: 2 },
    6: { cnt: 5, mix: false, d: 6, shared: 2, zeros: 0.25, dir: 2 },
    7: { cnt: 5, mix: false, d: 6, shared: 3, zeros: 0.3, dir: 2 },
    8: { cnt: 5, mix: false, d: 6, shared: 4, zeros: 0.35, dir: 2 },
  };
  /** Anteil der Vergleichsaufgaben je Stufe */
  const CMP_SHARE = { 1: 0, 2: 0, 3: 0.35, 4: 0.4, 5: 0.5, 6: 0.45, 7: 0.5, 8: 0.5 };
  /** Ausdruck mit Wert V (Zeichenkette aus Zahlen und + − * /); form: 0 Zahl, 1 a·Einheit + b, 2 Summe aus Stellenwerten, 3 Differenz, 4 Produkt, 5 Verdopplung/Halbierung */
  function termFor(V, form) {
    const s = dstr(V);
    if (form === 1 && V >= 100) {
      const unit = Math.pow(10, Math.min(s.length - 1, ri(2, 4))), a = Math.floor(V / unit), b = V - a * unit;
      if (a >= 1 && a <= 9 && b > 0) return `${a}*${unit}+${b}`;
    }
    if (form === 2 && s.length >= 3) {
      const parts = [];
      for (let i = 0; i < s.length; i++) if (s[i] !== '0') parts.push(Number(s[i]) * Math.pow(10, s.length - 1 - i));
      if (parts.length >= 2 && parts.length <= 3) return parts.join('+');
    }
    if (form === 3) { const d = pick([1, 10, 100, 1000].filter((x) => (x * 5 <= V || x === 1) && V + x <= 1000000)); if (d) return `${V + d}-${d}`; }
    if (form === 4) { const f = pick([2, 3, 4, 5].filter((x) => V % x === 0 && V / x >= 2)); if (f) return `${f}*${V / f}`; }
    if (form === 5 && V % 2 === 0 && V >= 20) return chance(0.5) || V * 2 > 1000000 ? `2*${V / 2}` : `${V * 2}/2`; // jede Zahl im Ausdruck bleibt im Zahlenraum bis eine Million
    return String(V);
  }
  /** Vergleichspaar je Stufe: Linke/rechte Seite als Ausdruck; Werte werden nur zum Bauen benutzt – die Lösung rechnet solve() mit dem Ausdruck-Parser neu. */
  function cmpPair(lv) {
    const forms = lv <= 3 ? [[0, 0]] : lv === 4 ? [[0, 0]] : lv === 5 ? [[1, 0], [2, 0], [0, 1], [0, 2]] : lv === 6 ? [[2, 0], [0, 2], [1, 2], [2, 1], [3, 0]]
      : lv === 7 ? [[3, 0], [4, 0], [1, 3], [2, 3], [4, 1], [5, 0]] : [[3, 1], [4, 2], [1, 4], [3, 3], [5, 2], [2, 4], [4, 3]];
    for (let tries = 0; tries < 400; tries++) {
      let V, W;
      const kind = pick(['eq', 'lt', 'gt', 'lt', 'gt']); // Gleichheit etwa jedes fünfte Mal
      if (lv === 3) { // verschieden lange oder verschiedene erste Ziffer
        V = chance(0.5) ? dig(ri(3, 5)) : dig(5); W = chance(0.5) ? dig(ri(3, 5)) : dig(5);
        if (V === W) continue;
      } else {
        const d = lv === 4 ? ri(4, 5) : lv <= 6 ? ri(4, 6) : 6;
        V = dig(d);
        // ähnliche Zahl: Zahlendreher, eine Ziffer ±1, Null verschoben
        const s = dd(V), t = s.slice();
        const how = ri(0, 2);
        if (how === 0) { const i = ri(0, d - 2); [t[i], t[i + 1]] = [t[i + 1], t[i]]; }
        else if (how === 1) { const i = ri(1, d - 1); t[i] = (t[i] + (chance(0.5) ? 1 : 9)) % 10; }
        else { const i = ri(1, d - 1); t[i] = t[i] === 0 ? ri(1, 9) : 0; }
        W = t[0] === 0 ? V : fromD(t);
        if (kind === 'eq') W = V;
        if (W !== V && kind === 'eq') continue;
      }
      const [fl, fr] = lv <= 4 ? [0, 0] : pick(forms);
      const L = termFor(V, fl), R = termFor(W, fr);
      if (L === R) continue;
      if (D.evalExpr(L) !== V || D.evalExpr(R) !== W) continue; // der Ausdruck muss genau den gebauten Wert haben
      if (L.length > 30 || R.length > 30) continue;
      if (lv >= 5 && fl === 0 && fr === 0) continue;
      if (V > MILLION || W > MILLION || V + (fl === 3 ? 1000 : 0) > MILLION) continue;
      return [L, R];
    }
    return ['3*1000+40', '3400'];
  }
  add({
    id: 'ordnen', title: 'Ordnen und vergleichen', icon: '⚖️',
    levels: ['Drei dreistellige Zahlen ordnen', 'Drei Zahlen mit verschieden vielen Stellen, auch absteigend', 'Vier vierstellige Zahlen ordnen; Zahlen vergleichen (<, >, =)',
      'Vier Zahlen mit gleicher erster Ziffer; vergleichen', 'Fünfstellige Zahlen mit gleichen ersten zwei Ziffern; Zahlen und Terme vergleichen', 'Fünf Zahlen mit Nullen; Terme aus Stellenwerten',
      'Sechsstellige Zahlen mit gleichen ersten drei Ziffern; Terme mit Minus und Mal', 'Sechsstellige, fast gleiche Zahlen (Nullen-Fallen); Terme mit mehreren Rechenzeichen'],
    kinds: ['s', 'c'],
    gen(lv) {
      if (chance(CMP_SHARE[lv])) { const [L, R] = cmpPair(lv); return this.build(lv, 'c', { l: L, r: R }); }
      const pl = SORT_PLAN[lv];
      let v;
      if (pl.mix) { // verschieden viele Stellen (3 bis 5), alle verschieden
        const ds = U.shuffle([3, 4, 5]).slice(0, 3);
        v = ds.map((d) => dig(d));
      } else v = similarNumbers(pl.cnt, pl.d, pl.shared, pl.zeros, pl.first);
      if (lv === 8 && chance(0.15)) v[ri(0, v.length - 1)] = MILLION;
      if (new Set(v).size !== v.length) return this.gen(lv);
      const dir = pl.dir === 2 ? ri(0, 1) : pl.dir;
      let shown = U.shuffle(v);
      for (let i = 0; i < 20 && cmpSorted(shown, dir); i++) shown = U.shuffle(v); // nicht schon geordnet
      return this.build(lv, 's', { v: shown, d: dir });
    },
    build(lv, k, p) {
      if (k === 'c') {
        const L = fmtTerm(p.l), R = fmtTerm(p.r);
        const spokenTerm = (e) => String(e).replace(/\*/g, ' mal ').replace(/\//g, ' geteilt durch ').replace(/\+/g, ' plus ').replace(/-/g, ' minus ');
        return mkTask('ordnen', lv, k, p, 'cmp', 'Setze das richtige Zeichen ein.', '', // a wird unten gesetzt
          'Rechne beide Seiten aus. Dann vergleiche von links: die erste Stelle mit Unterschied entscheidet. Die Spitze des Zeichens zeigt auf die kleinere Zahl.',
          { cmp: [L, R], speak: `Setze das richtige Zeichen ein: ${spokenTerm(p.l)} und ${spokenTerm(p.r)}`, a: cmpSign(D.evalExpr(p.l), D.evalExpr(p.r)) });
      }
      const asc = p.d === 0;
      const a = p.v.slice().sort((x, y) => (asc ? x - y : y - x)); // Zahlenvergleich (der Löser ordnet über Ziffernketten)
      return mkTask('ordnen', lv, k, p, 'sort', asc ? 'Ordne die Zahlen: die kleinste zuerst.' : 'Ordne die Zahlen: die größte zuerst.', a,
        'Mehr Stellen heißt größer. Bei gleich vielen Stellen vergleichst du von links: die erste Stelle mit Unterschied entscheidet.' + (asc ? '' : ' Die größte Zahl kommt zuerst.'),
        { items: p.v.slice(), speak: (asc ? 'Ordne die Zahlen, die kleinste zuerst: ' : 'Ordne die Zahlen, die größte zuerst: ') + p.v.join(', ') });
    },
    solve(t) {
      if (t.k === 'c') { const c = cmpStr(D.evalExpr(t.p.l), D.evalExpr(t.p.r)); return c < 0 ? '<' : c > 0 ? '>' : '='; }
      return sortedStr(t.p.v, t.p.d === 0);
    },
  });
  function cmpSign(x, y) { return x < y ? '<' : x > y ? '>' : '='; }
  const cmpSorted = (v, dir) => v.every((x, i) => i === 0 || (dir === 0 ? v[i - 1] < x : v[i - 1] > x));
  /** Ordnen über aufgefüllte Ziffernketten (Insertion-Sort, kein Zahlenvergleich). */
  function sortedStr(list, asc) {
    const out = [];
    list.forEach((x) => { let i = 0; while (i < out.length && cmpStr(out[i], x) < 0) i++; out.splice(i, 0, x); });
    return asc ? out : out.reverse();
  }

  /* ======================================================================
     folge – Nachbarn und Folgen
     k: 'n' (Nachfolger/Vorgänger), 'n2' (Vorgänger UND Nachfolger, zwei Felder), 'v' (volle Tausender/Zehntausender/Hunderttausender davor/danach),
        'f' (Zahlenfolge mit gleichem Schritt, eine Lücke), 'f2' (die nächsten zwei Zahlen)
     ====================================================================== */
  /** Zahl für Vorgänger/Nachfolger: oft mit Nullen/Neunen am Ende (Übertrag). */
  function nbNumber(lv) {
    const maxD = lv === 1 ? 3 : lv === 2 ? 4 : lv <= 4 ? 5 : 6;
    for (let i = 0; i < 50; i++) {
      const d = ri(Math.max(3, maxD - 1), maxD);
      const k = ri(0, d - 2);
      const head = dig(d - k), tail = chance(0.5) ? 0 : Math.pow(10, k) - 1; // …000 oder …999
      const n = head * Math.pow(10, k) + (k ? tail : 0);
      if (n >= 2 && n <= MILLION) return n;
    }
    return ri(11, 999);
  }
  const FOLGE_STEPS = { 1: [10, 100], 2: [10, 100], 3: [250, 1000], 4: [1000, 5000], 5: [250, 5000, 1000], 6: [5000, 25000, 1000], 7: [250, 1000, 5000, 25000], 8: [250, 1000, 5000, 25000, 50000] };
  const FOLGE_KINDS = {
    1: [['f', 0.6], ['n', 0.4]], 2: [['n', 0.4], ['f', 0.6]], 3: [['v', 0.4], ['f', 0.6]], 4: [['n', 0.4], ['f', 0.6]], 5: [['v', 0.4], ['f', 0.6]],
    6: [['n2', 0.4], ['f', 0.6]], 7: [['f2', 0.6], ['v', 0.2], ['n2', 0.2]], 8: [['f2', 0.6], ['n2', 0.2], ['f', 0.2]],
  };
  function sequence(lv, two) {
    const steps = FOLGE_STEPS[lv];
    for (let tries = 0; tries < 300; tries++) {
      const d = pick(steps);
      const back = lv === 1 ? false : chance(lv <= 2 ? 0.35 : 0.5);
      const len = 5;
      const cross = lv >= 5 || (lv >= 2 && chance(0.4));
      let a;
      if (cross) {
        const Bs = lv <= 2 ? [100, 1000] : lv <= 4 ? [1000, 10000] : lv <= 6 ? [10000, 100000] : [1000, 10000, 100000, 100000];
        const B = pick(Bs), j = ri(1, 3);
        a = back ? B + j * d : B - j * d;
      } else {
        const top = lv === 1 ? 1000 : lv === 2 ? 10000 : lv <= 4 ? 100000 : MILLION;
        a = ri(0, Math.floor(top / d)) * d;
      }
      const last = back ? a - (len - 1) * d : a + (len - 1) * d;
      const lo = Math.min(a, last), hi = Math.max(a, last);
      if (lo < 0 || hi > MILLION) continue;
      if (lv <= 2 && hi > (lv === 1 ? 1000 : 10000)) continue;
      return { a, d: back ? -d : d };
    }
    return { a: 100, d: 10 };
  }
  add({
    id: 'folge', title: 'Nachbarn und Folgen', icon: '🔢',
    levels: ['Folgen in Zehner- und Hunderterschritten bis 1 000; Vorgänger und Nachfolger', 'Folgen vorwärts und rückwärts über Hunderter und Tausender; Nachbarn bis 10 000',
      'Folgen in 250er- und Tausenderschritten; volle Tausender', 'Nachbarn bis 100 000 (…999, …000); Tausender- und 5 000er-Schritte', 'Folgen über Zehntausender und Hunderttausender; volle Zehntausender',
      'Vorgänger und Nachfolger bis zur Million; 5 000er- und 25 000er-Schritte', 'Die nächsten zwei Zahlen einer Folge; volle Hunderttausender', 'Folgen mit großen Schritten über die Hunderttausender und die Million'],
    kinds: ['n', 'n2', 'v', 'f', 'f2'],
    gen(lv) {
      let x = Math.random(), k = 'f';
      for (const [kk, w] of FOLGE_KINDS[lv]) { if ((x -= w) <= 0) { k = kk; break; } }
      if (k === 'n' || k === 'n2') {
        let n = nbNumber(lv), s = ri(0, 1);
        if (lv >= 6 && chance(0.3)) n = pick([100000, 1000000, 999999, 500000, 300000, 999000]);
        if (/0$/.test(dstr(n)) && chance(0.75)) s = 0; // …000: der Vorgänger ist die knifflige Frage
        else if (/9$/.test(dstr(n)) && chance(0.75)) s = 1; // …999: der Nachfolger
        if (n >= MILLION) { if (k === 'n2') n = 999999; else s = 0; } // der Nachfolger bliebe nicht im Zahlenraum
        return this.build(lv, k, k === 'n' ? { n, s } : { n });
      }
      if (k === 'v') {
        const u = lv <= 3 ? 1000 : lv <= 5 ? pick([1000, 10000]) : pick([10000, 100000]);
        let n, s = ri(0, 1);
        const maxN = lv <= 3 ? 99999 : MILLION - u - 1;
        for (let i = 0; i < 60; i++) { n = ri(Math.max(u + 1, 1100), maxN); if (n % u !== 0) break; }
        if (n % u === 0) n += 7;
        return this.build(lv, 'v', { n, u, s });
      }
      const q = sequence(lv, k === 'f2');
      if (k === 'f2') return this.build(lv, 'f2', { a: q.a, d: q.d });
      const g = lv === 1 ? 4 : ri(0, 4); // Lücke an beliebiger Stelle (Stufe 1: am Ende)
      return this.build(lv, 'f', { a: q.a, d: q.d, g });
    },
    build(lv, k, p) {
      const UNIT = { 1000: 'Tausender', 10000: 'Zehntausender', 100000: 'Hunderttausender' };
      if (k === 'n') {
        return mkTask('folge', lv, k, p, 'pad', `Welche Zahl ist der ${p.s ? 'Nachfolger' : 'Vorgänger'} von ${nf(p.n)}?`, p.s ? p.n + 1 : p.n - 1,
          'Nachfolger: eins mehr, Vorgänger: eins weniger. Achte auf Nullen und Neunen am Ende: dort wird über die nächste Stelle weitergezählt.',
          { fields: [''], speak: `Welche Zahl ist der ${p.s ? 'Nachfolger' : 'Vorgänger'} von ${p.n}?` });
      }
      if (k === 'n2') {
        return mkTask('folge', lv, k, p, 'pad', `Nenne Vorgänger und Nachfolger von ${nf(p.n)}.`, [p.n - 1, p.n + 1],
          'Vorgänger: eins weniger, Nachfolger: eins mehr. Achte auf Nullen und Neunen am Ende: dort wird über die nächste Stelle weitergezählt.',
          { fields: ['Vorgänger', 'Nachfolger'], speak: `Nenne Vorgänger und Nachfolger von ${p.n}.` });
      }
      if (k === 'v') {
        const u = UNIT[p.u], ans = p.s ? (Math.floor(p.n / p.u) + 1) * p.u : Math.floor(p.n / p.u) * p.u;
        return mkTask('folge', lv, k, p, 'pad', `Welcher volle ${u} kommt direkt ${p.s ? 'nach' : 'vor'} ${nf(p.n)}?`, ans,
          `Ein voller ${u} endet auf ${'0'.repeat(String(p.u).length - 1)}. Such den vollen ${u} unter der Zahl und den nächsten darüber: gesucht ist ${p.s ? 'der obere' : 'der untere'} von beiden.`,
          { fields: [''], speak: `Welcher volle ${u} kommt direkt ${p.s ? 'nach' : 'vor'} ${p.n}?` });
      }
      const two = k === 'f2';
      const n = 5;
      const gaps = two ? [3, 4] : [p.g];
      const terms = Array.from({ length: n }, (_, i) => p.a + i * p.d);
      const seq = terms.map((x, i) => (gaps.indexOf(i) >= 0 ? null : x));
      const ans = gaps.map((i) => terms[i]);
      return mkTask('folge', lv, k, p, 'pad', two ? 'Setze die Zahlenfolge fort: die nächsten zwei Zahlen.' : 'Welche Zahl fehlt in der Zahlenfolge?',
        two ? ans : ans[0],
        'Die Schritte sind immer gleich groß. Rechne den Unterschied zwischen zwei Nachbarzahlen aus: steigen die Zahlen, addierst du, fallen sie, ziehst du ab.',
        { seq, fields: two ? ['1. Zahl', '2. Zahl'] : [''], speak: (two ? 'Setze die Zahlenfolge fort: ' : 'Welche Zahl fehlt? ') + seq.map((x) => (x === null ? 'wie viel' : x)).join(', ') });
    },
    solve(t) {
      const p = t.p;
      if (t.k === 'n') return Number(p.s ? incStr(dstr(p.n)) : decStr(dstr(p.n)));
      if (t.k === 'n2') return [Number(decStr(dstr(p.n))), Number(incStr(dstr(p.n)))];
      if (t.k === 'v') {
        const z = dstr(p.u).length - 1, s = dstr(p.n);
        const head = s.length > z ? s.slice(0, s.length - z) : '0';
        return Number((p.s ? incStr(head) : head) + '0'.repeat(z));
      }
      // Folge: Schritt aus einem sichtbaren Nachbarpaar, Lücken von dort aus füllen
      const seq = t.seq;
      let j = -1;
      for (let i = 0; i + 1 < seq.length; i++) if (seq[i] !== null && seq[i + 1] !== null) { j = i; break; }
      const step = seq[j + 1] - seq[j];
      const fill = [];
      seq.forEach((x, i) => { if (x === null) fill.push(seq[j] + step * (i - j)); });
      return t.k === 'f2' ? fill : fill[0];
    },
  });

  /* ======================================================================
     tafel – Stellenwerttafel (HT ZT T | H Z E)
     k: 'lese' (Tafel → Zahl), 'chips' (Zahl → Stellenwert-Karten antippen), 'buend' (Bündeln: 13 T + 5 H = ?), 'anz' (Wie viele Tausender stecken in …?)
     ====================================================================== */
  const COLS = ['E', 'Z', 'H', 'T', 'ZT', 'HT', 'M'];
  const COLW = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Million'];
  const chipText = (d, pos) => `${d} ${COLS[pos]}`;
  /** Ziffern einer Zahl mit k Stellen, dazu Nullen an gewünschten Stellen */
  function tafelDigits(len, zeros) {
    for (let i = 0; i < 100; i++) {
      const d = [ri(1, 9)];
      for (let j = 1; j < len; j++) d.push(ri(0, 9));
      const z = d.filter((x, i2) => i2 > 0 && x === 0).length;
      if (z >= zeros[0] && z <= zeros[1]) return d;
    }
    return Array.from({ length: len }, (_, i) => (i === 0 ? 3 : i % 2 ? 0 : 5));
  }
  function chipsFor(n) {
    const d = dd(n), L = d.length, correct = [], wrong = [];
    d.forEach((x, i) => { const pos = L - 1 - i; if (x) correct.push([x, pos]); });
    const key = (c) => c[0] + ':' + c[1];
    const cand = [];
    // gleiche Ziffern an falscher Stelle, andere Ziffer an richtiger Stelle, Ziffer an einer Nullstelle
    correct.forEach(([x, pos]) => { for (let q = 0; q < L; q++) if (q !== pos) cand.push([x, q]); });
    correct.forEach(([x, pos]) => { [x - 1, x + 1].forEach((y) => { if (y >= 1 && y <= 9) cand.push([y, pos]); }); });
    for (let pos = 0; pos < L; pos++) if (d[L - 1 - pos] === 0) cand.push([ri(1, 9), pos]);
    for (const c of U.shuffle(cand)) {
      if (wrong.length >= 3) break;
      if (d[L - 1 - c[1]] === c[0]) continue; // wäre zufällig richtig
      if (wrong.some((w) => key(w) === key(c))) continue;
      wrong.push(c);
    }
    return U.shuffle(correct.concat(wrong));
  }
  const TAFEL_KINDS = { 1: [['lese', 1]], 2: [['chips', 1]], 3: [['lese', 1]], 4: [['buend', 1]], 5: [['chips', 1]], 6: [['anz', 1]], 7: [['chips', 0.5], ['lese', 0.5]], 8: [['buend', 0.5], ['anz', 0.3], ['chips', 0.2]] };
  add({
    id: 'tafel', title: 'Stellenwerttafel', icon: '🧱',
    levels: ['Tafel lesen: Tausender bis Einer', 'Zahl aus Stellenwert-Karten legen (vierstellig)', 'Tafel lesen mit leeren Feldern (fünfstellig)', 'Bündeln: 25 H = ?, 14 Z + 3 E = ?',
      'Zahl aus Stellenwert-Karten legen (fünfstellig, mit Nullen)', 'Wie viele ganze Zehner, Hunderter, Tausender stecken in einer Zahl?', 'Sechsstellige Zahlen: Karten legen und Tafel lesen', 'Bündeln mit Zehn- und Hunderttausendern; Wie viele Tausender sind eine Million?'],
    kinds: ['lese', 'chips', 'buend', 'anz'],
    gen(lv) {
      let x = Math.random(), k = 'lese';
      for (const [kk, w] of TAFEL_KINDS[lv]) { if ((x -= w) <= 0) { k = kk; break; } }
      if (k === 'lese') {
        const len = lv === 1 ? 4 : lv === 3 ? 5 : 6;
        const d = tafelDigits(len, lv === 1 ? [0, 0] : [1, 3]);
        return this.build(lv, 'lese', { d, b: lv === 1 ? 0 : 1 });
      }
      if (k === 'chips') {
        const len = lv === 2 ? 4 : lv === 5 ? 5 : 6;
        const d = tafelDigits(len, lv === 2 ? [0, 1] : [1, 3]);
        const n = fromD(d);
        return this.build(lv, 'chips', { n, c: chipsFor(n) });
      }
      if (k === 'buend') {
        if (lv === 4) {
          const f = ri(0, 2);
          if (f === 0) return this.build(lv, 'buend', { t: [[ri(11, 49), 2]] }); // 25 H
          if (f === 1) return this.build(lv, 'buend', { t: [[ri(11, 29), 1], [ri(1, 9), 0]] }); // 14 Z + 3 E
          return this.build(lv, 'buend', { t: [[ri(11, 39), 2], [ri(1, 9), 1]] }); // 23 H + 5 Z
        }
        const choices = [[[ri(11, 40), 4], [ri(2, 9), 3], [ri(11, 40), 1]], [[ri(2, 9), 5], [ri(11, 90), 3]], [[ri(11, 99), 3], [ri(11, 99), 2], [ri(11, 99), 1]], [[10, 5]], [[ri(11, 25), 4], [ri(11, 99), 2]]];
        return this.build(lv, 'buend', { t: pick(choices) });
      }
      // anz
      const lvl = lv === 6 ? pick([1, 2, 3, 3]) : pick([3, 4, 5, 3, 4]);
      const n = lv === 6 ? ri(1200, 99999) : ri(12000, 999999);
      if (lv === 8 && chance(0.3)) return this.build(lv, 'anz', { n: pick([MILLION, 500000, 250000, 100000, 50000]), u: pick([100, 1000, 10000]), ex: 1 });
      return this.build(lv, 'anz', { n, u: Math.pow(10, lvl) });
    },
    build(lv, k, p) {
      if (k === 'lese') {
        const L = p.d.length;
        const cols = Array.from({ length: L }, (_, i) => COLS[L - 1 - i]);
        const cells = p.d.map((x, i) => (p.b && x === 0 && i > 0 ? '' : String(x)));
        return mkTask('tafel', lv, k, p, 'pad', p.b ? 'Welche Zahl steht in der Stellenwerttafel? Ein leeres Feld bedeutet 0.' : 'Welche Zahl steht in der Stellenwerttafel?', fromD(p.d),
          p.b ? 'Lies die Tafel von links nach rechts und schreibe die Ziffern nebeneinander. Ein leeres Feld heißt: nichts von dieser Einheit, also eine 0.'
            : 'Lies die Tafel von links nach rechts und schreibe die Ziffern nebeneinander.',
          { tab: { cols, cells }, fields: [''], speak: 'Welche Zahl steht in der Stellenwerttafel?' });
      }
      if (k === 'chips') {
        const chips = p.c.map(([d, pos]) => chipText(d, pos));
        const ans = dd(p.n).map((x, i, a) => [x, a.length - 1 - i]).filter((c) => c[0]).map((c) => chipText(c[0], c[1]));
        return mkTask('tafel', lv, k, p, 'chips', `Aus welchen Stellenwert-Karten besteht ${nf(p.n)}? Tippe alle richtigen Karten an.`, ans.sort(),
          'Jede Ziffer, die nicht 0 ist, bekommt eine Karte mit ihrem Stellenwert. T = Tausender, H = Hunderter, Z = Zehner, E = Einer, ZT = Zehntausender, HT = Hunderttausender.',
          { chips, speak: `Aus welchen Stellenwert-Karten besteht ${p.n}? Tippe alle richtigen Karten an.` });
      }
      if (k === 'buend') {
        const expr = p.t.map(([c, pos]) => `${c}*${Math.pow(10, pos)}`).join('+');
        const show = p.t.map(([c, pos]) => `${c} ${COLS[pos]}`).join(' + ');
        const val = p.t.reduce((s, [c, pos]) => s + c * Math.pow(10, pos), 0);
        return mkTask('tafel', lv, k, p, 'pad', `${show} = ?`, val,
          'Rechne jeden Teil in eine Zahl um (1 T = 1 000, 1 H = 100, 1 Z = 10, 1 ZT = 10 000, 1 HT = 100 000) und addiere. Zehn Einheiten sind eine Einheit der nächsten Stelle.',
          { fields: [''], expr, speak: p.t.map(([c, pos]) => `${c} ${COLW[pos]}`).join(' plus ') + ' ist wie viel?' });
      }
      const W = COLW[String(p.u).length - 1];
      return mkTask('tafel', lv, k, p, 'pad', `Wie viele ganze ${W} stecken in ${nf(p.n)}?`, Math.floor(p.n / p.u),
        'Streiche von hinten so viele Ziffern weg, wie die Einheit Nullen hat (Zehner: 1, Hunderter: 2, Tausender: 3, Zehntausender: 4, Hunderttausender: 5). Was vorn übrig bleibt, ist die Antwort.',
        { fields: [''], speak: `Wie viele ganze ${W} stecken in ${p.n}?` });
    },
    solve(t) {
      const p = t.p;
      if (t.k === 'lese') return p.d.reduce((s, x, i) => s + x * Math.pow(10, p.d.length - 1 - i), 0);
      if (t.k === 'chips') { // Stellenwert-Zerlegung durch Division mit Rest
        let rest = p.n, pos = 0; const out = [];
        while (rest > 0) { const x = rest % 10; if (x) out.push(chipText(x, pos)); rest = Math.floor(rest / 10); pos++; }
        return out.sort();
      }
      if (t.k === 'buend') return D.evalExpr(t.expr);
      const z = dstr(p.u).length - 1, s = dstr(p.n);
      return s.length > z ? Number(s.slice(0, s.length - z)) : 0;
    },
  });

  /* ---------------- Schnittstelle ---------------- */
  Z.SKILLS = SKILLS;
  Z.termFor = termFor; // nur für Tests: Term für eine Zahl (Randfälle nahe der Million)
  Z.byId = (id) => SKILLS.find((s) => s.id === id);
  Z.ids = SKILLS.map((s) => s.id);
  Z.gen = (id, lv) => Z.byId(id).gen(U.clamp(Math.round(lv), 1, 8));
  Z.build = (id, k, p) => Z.byId(id).build(U.clamp(Math.round((p && p.lv) || 1), 1, 8), k, p);
  Z.solve = (t) => Z.byId(t.skill).solve(t);
  const sameList = (x, y) => Array.isArray(x) && Array.isArray(y) && x.length === y.length && x.every((v, i) => v === y[i]);
  /** Prüft die Antwort des Kindes: pad → Zahlen, choice → Auswahl (Wert), line → Zahl am Teilstrich, sort → Reihenfolge, cmp → Zeichen, chips → Menge der Karten. */
  Z.check = (t, given) => {
    if (t.ui === 'pad') { const a = Array.isArray(t.a) ? t.a : [t.a]; return Array.isArray(given) && given.length === a.length && a.every((x, i) => x === given[i]); }
    if (t.ui === 'chips') return Array.isArray(given) && sameList(given.slice().sort(), t.a.slice().sort());
    if (t.ui === 'sort') return sameList(given, t.a);
    return given === t.a;
  };
  /** Schwierigkeitsmaß (nur Tests): Stellenzahl + Zuschläge. */
  Z.metric = (t) => {
    const p = t.p || {};
    switch (t.skill) {
      case 'strahl': {
        const hi = p.sc[0] + p.sc[1] * SC_N;
        const section = p.sc[0] > 0;
        const unl = p.i % p.sc[2] !== 0;
        return digitsOf(hi) + (section ? 1.5 : 0) + (unl ? 1 : 0) + (t.k === 'pos' ? 0 : t.k === 'rc' ? 0.5 : 1.5) + 0.5;
      }
      case 'wort': {
        const orth = (p.o || []).filter(([, c]) => c).length;
        return digitsOf(p.n) + 0.5 * zerosIn(p.n) + (t.k === 'w' ? 1 : 0) + orth;
      }
      case 'ordnen': {
        if (t.k === 'c') {
          const vl = D.evalExpr(p.l), vr = D.evalExpr(p.r);
          const ops = ((p.l + p.r).match(/[+\-*/]/g) || []).length;
          let lcp = 0; const a = dstr(vl), b = dstr(vr); while (lcp < a.length && a[lcp] === b[lcp]) lcp++;
          return Math.max(digitsOf(vl), digitsOf(vr)) + 1 + lcp * 0.7 + ops * 0.7;
        }
        const ss = p.v.map(dstr), L = Math.max(...ss.map((x) => x.length));
        let lcp = 0; while (lcp < ss[0].length && ss.every((x) => x[lcp] === ss[0][lcp])) lcp++;
        const zeros = p.v.reduce((s, x) => s + zerosIn(x), 0);
        const mix = new Set(ss.map((x) => x.length)).size > 1 ? 1 : 0;
        return L + p.v.length * 0.6 + lcp * 0.8 + zeros * 0.15 - mix * 1.5; // verschieden viele Stellen: die Länge entscheidet schon (leichter)
      }
      case 'folge': {
        if (t.k === 'n' || t.k === 'n2') {
          const s = dstr(p.n), tail = (s.match(/(0+|9+)$/) || [''])[0].length;
          return s.length + Math.max(0, tail - 1) * 0.7 + (t.k === 'n2' ? 1.5 : 0);
        }
        if (t.k === 'v') return digitsOf(p.n) + (String(p.u).length - 4) * 0.5;
        const terms = Array.from({ length: 5 }, (_, i) => p.a + i * p.d);
        const d = Math.abs(p.d), pow10 = /^10*$/.test(dstr(d));
        const B = [1000, 10000, 100000, MILLION];
        const crossing = terms.some((x, i) => i && B.some((b) => (terms[i - 1] - b) * (x - b) < 0 || x === b));
        return digitsOf(Math.max(...terms)) + (pow10 ? 0 : 1.5) + (p.d < 0 ? 0.5 : 0) + (crossing ? 1 : 0) + (t.k === 'f2' ? 1.5 : 0) + (t.k === 'f' && p.g < 4 ? 0.5 : 0);
      }
      default: { // tafel
        if (t.k === 'lese') return p.d.length + (p.b ? 1.5 : 0);
        if (t.k === 'chips') return digitsOf(p.n) + zerosIn(p.n) * 0.4 + 1;
        if (t.k === 'buend') return 3 + p.t.reduce((s, [c, pos]) => s + String(c).length + pos * 0.5, 0) * 0.5 + p.t.length * 0.8;
        return digitsOf(p.n) + (String(p.u).length - 1) * 0.3 + 1;
      }
    }
  };
  /** Erzeugt n Aufgaben je Stufe (Lint, Tests). */
  Z.sample = (id, lv, n) => Array.from({ length: n }, () => Z.gen(id, lv));

  /* ---------------- Prüfungen für Erzeuger-Ergebnisse (Lint, Tests) ---------------- */
  const UIS = ['pad', 'choice', 'line', 'sort', 'cmp', 'chips'];
  /** Schema und Eindeutigkeit einer Aufgabe → Liste der Fehler (leer = in Ordnung). */
  Z.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object') bad.push('p fehlt');
    if (UIS.indexOf(t.ui) < 0) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 3 || t.q.length > 140) bad.push('q Länge');
    const all = JSON.stringify([t.q, t.tip, t.opts, t.chips, t.cmp, t.tab].filter((x) => x !== undefined));
    if (/undefined|NaN|null|\[object/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (t.seq && t.seq.some((x) => x !== null && !Number.isInteger(x))) bad.push('seq');
    if (typeof t.tip !== 'string' || t.tip.length < 20 || t.tip.length > 330) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (/ {2}/.test(t.q) || /\s$/.test(t.q) || /^\s/.test(t.q)) bad.push('q Leerraum');
    const ans = (a) => (Array.isArray(a) ? a : [a]);
    if (t.ui === 'pad') {
      if (!ans(t.a).length || ans(t.a).length > 2 || ans(t.a).some((x) => !Number.isInteger(x) || x < 0 || x > 1000000)) bad.push('a ' + JSON.stringify(t.a));
      if (!Array.isArray(t.fields) || t.fields.length !== ans(t.a).length) bad.push('fields');
      // Der Tipp darf die Lösung nicht verraten (ab 3 Ziffern als ganze Zahl im Tipp)
      const tipDigits = t.tip.replace(/(\d) (?=\d)/g, '$1');
      ans(t.a).forEach((x) => { if (x >= 100 && (tipDigits.indexOf(String(x)) >= 0 || tipDigits.indexOf(nf(x)) >= 0)) bad.push('Tipp verrät ' + x); });
    } else if (t.ui === 'choice') {
      if (!Array.isArray(t.opts) || t.opts.length !== 4 || new Set(t.opts).size !== 4) bad.push('opts');
      else if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
      if (t.wordy) { if (String(t.tip).indexOf(String(t.a)) >= 0) bad.push('Tipp verrät das Wort'); }
    } else if (t.ui === 'line') {
      const [lo, step] = t.sc || [];
      if (!Number.isInteger(lo) || !Number.isInteger(step) || !Number.isInteger(t.ti) || t.ti < 1 || t.ti > SC_N - 1) bad.push('Skala/Ziel ' + JSON.stringify([t.sc, t.ti]));
      if (t.a !== lo + step * t.ti) bad.push('a ≠ Teilstrich');
    } else if (t.ui === 'sort') {
      if (!Array.isArray(t.items) || t.items.length < 3 || t.items.length > 5 || new Set(t.items).size !== t.items.length) bad.push('items');
      if (!Array.isArray(t.a) || t.a.length !== t.items.length) bad.push('a');
    } else if (t.ui === 'cmp') {
      if (!['<', '>', '='].includes(t.a)) bad.push('a ' + t.a);
      if (!Array.isArray(t.cmp) || t.cmp.length !== 2 || !t.cmp[0] || !t.cmp[1]) bad.push('cmp');
    } else if (t.ui === 'chips') {
      if (!Array.isArray(t.chips) || t.chips.length < 5 || t.chips.length > 9 || new Set(t.chips).size !== t.chips.length) bad.push('chips');
      if (!Array.isArray(t.a) || !t.a.length || t.a.some((c) => t.chips.indexOf(c) < 0)) bad.push('a nicht in chips');
    }
    return bad;
  };
  /** Prüft Eindeutigkeit: wort-Auswahl (genau eine streng richtige, Fehlwörter wirklich falsch), Skala/Beschriftung, Folge (sichtbares Nachbarpaar). → Fehlerliste */
  Z.verify = function (t) {
    const bad = [];
    if (t.skill === 'wort' && t.k === 'z') {
      const n = t.p.n;
      const hits = t.opts.filter((o) => Z.parseStrict(o) === n);
      if (hits.length !== 1) bad.push(`Zahlwort: ${hits.length} richtige Möglichkeiten für ${n}`);
      if (hits[0] !== K.words(n)) bad.push('Zahlwort: richtige Möglichkeit ≠ K.words');
      t.p.o.forEach(([m, c], i) => {
        const w = t.opts[i], v = Z.parseStrict(w);
        if (c) { if (v !== null) bad.push(`Fehlwort „${w}“ (${c}) ist nach der strengen Prüfung richtig`); }
        else if (m !== n && v !== m) bad.push(`falsche Zahl „${w}“ liest sich nicht als ${m}`);
        if (c && m !== n) bad.push('Fehlschreibung einer anderen Zahl');
      });
      if (t.opts.some((o, i) => !o || o !== o.trim() || (/\s/.test(o) && !/^eine Million/.test(o) && !t.p.o[i][1]))) bad.push('Zahlwort mit Leerraum ohne Fehlercode');
    }
    if (t.skill === 'strahl') {
      const [lo, step, lab] = t.sc;
      // Teilstriche mindestens 24 px bei 240 px Strahl, Fangbereich ½ Schritt < Abstand zur nächsten Beschriftung (≥ 1 Schritt)
      const nearestLabel = Math.min(...Array.from({ length: SC_N + 1 }, (_, j) => j).filter((j) => j % lab === 0 && j !== t.ti).map((j) => Math.abs(j - t.ti)));
      if (!(0.5 < nearestLabel)) bad.push('Fangbereich ≥ Abstand zur Beschriftung');
      if (lo < 0 || lo + step * SC_N > MILLION) bad.push('Skala außerhalb 0..1 000 000');
      if (t.k === 'rc') {
        const vals = t.opts; const hits = vals.filter((v) => v === t.a).length;
        if (hits !== 1) bad.push('Ablesen: Ziel ' + hits + '×'); // genau eine Möglichkeit ist der Teilstrich
        vals.forEach((v) => { if ((v - lo) % step !== 0 || v < lo || v > lo + step * SC_N) bad.push('Option nicht auf Skala ' + v); });
      }
    }
    if (t.skill === 'folge' && (t.k === 'f' || t.k === 'f2')) {
      let adj = false;
      for (let i = 0; i + 1 < t.seq.length; i++) if (t.seq[i] !== null && t.seq[i + 1] !== null) adj = true;
      if (!adj) bad.push('Folge ohne sichtbares Nachbarpaar');
      if (t.seq.filter((x) => x !== null).length < 3) bad.push('Folge mit weniger als 3 sichtbaren Zahlen');
      const vis = t.seq.filter((x) => x !== null);
      if (vis.some((x) => x < 0 || x > MILLION) || [].concat(t.a).some((x) => x < 0 || x > MILLION)) bad.push('Folge außerhalb 0..1 000 000');
    }
    return bad;
  };
})();
