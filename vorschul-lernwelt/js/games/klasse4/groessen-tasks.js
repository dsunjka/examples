/* ==========================================================================
   Größen-Markt – Aufgaben-Erzeuger (Mathe 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, Lernbereich „Größen und Messen“).
   Reine Logik ohne Oberfläche: LT.k4.gr = { SKILLS, byId, ids, gen, build, solve, check, metric, lint, show … }.

   Sechs Fertigkeiten mit je acht Stufen (Schlüssel mit Präfix „gr“, sie kollidieren mit keiner anderen Fertigkeit):
     grgeld     Geld: Euro und Cent, Kommaschreibweise, Münzen, Rechnen, Rückgeld, Einkaufen
     grlaenge   Längen: km, m, dm, cm, mm; Umwandeln, Kommaschreibweise, Rechnen, Einheit zuordnen (Schätzen)
     grgewicht  Gewichte: t, kg, g
     grhohl     Hohlmaße: l, ml
     grzeit     Zeit: Wochen, Tage, h, min, s; 24-Stunden-Uhrzeit, Zeitspannen, Anfang/Ende, Fahrplan, Monate und Wochentage
     grsach     Sachsituationen mit mehreren Größen (Wochenmarkt, Schulweg, Rezept, Zeitplan …)

   Eine Aufgabe: { skill, lv, k (Art), p (Parameter: { lv, t: Inhalt }, vollständig – die Aufgabe lässt sich daraus wieder aufbauen),
                   ui (Bedienung: pad = Zahlenblock, choice = Auswahl, cmp = <, = oder >, sort = Antippen-Ordnen),
                   q (Frage), a (richtige Antwort), tip („So geht’s“, verrät die Lösung nicht), key (= Fertigkeit), dazu je nach Bedienung
                   fields (Beschriftung der Felder), comma (Komma-Taste), opts, items, cmp, table, note, show (Lösung als Text) }.

   ANTWORT-FORMATE (eindeutig, nie nach Gefühl):
     • Zahlenblock mit EINEM Feld, ohne Komma-Taste: ganze Zahl in der angegebenen Einheit („Wandle um: 3 m 25 cm = ? cm“).
     • Zahlenblock mit Komma-Taste: Kommazahl in der angegebenen Einheit („Schreibe mit Komma: 3 m 25 cm = ? m“). Verglichen wird der WERT:
       2,5 m und 2,50 m sind dasselbe und beide richtig; 2,05 m ist falsch. Geldbeträge zeigt die Lösung immer mit zwei Stellen (2,50 €).
     • Zahlenblock mit ZWEI Feldern („? m ? cm“): die kleinere Einheit steht unter ihrem Umrechnungsfaktor (cm < 100, min < 60 …), das steht
       als Hinweis unter der Frage. So gibt es genau eine richtige Eingabe.
     • Uhrzeiten: „? : ? Uhr“ (Stunde 0–23, Minute 0–59, 24-Stunden-Zählung), Schreibweise mit Doppelpunkt (DIN 5008).
     • Dezimalzahlen kommen nur bei Größen vor (m/cm, €/ct, km/m, kg/g, l/ml), nie bei Zeit und nie ohne Einheit.

   UNABHÄNGIGER LÖSER (Abschnitt unten): rechnet NUR aus dem sichtbaren Fragetext (und den sichtbaren Optionen/Tabellen) mit BigInt in den
   ganzzahligen kleinsten Einheiten (ct, mm, g, ml, s) – nie mit Gleitkomma. Er teilt keinen Code mit dem Erzeuger (anderer Weg:
   Text → Zahlen statt Zahlen → Text). Die Eigenschaftstests vergleichen gen().a mit solve().
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const G = (K.gr = {});
  const ri = U.randInt;
  const pick = U.pick;
  const chance = U.chance;
  const shuffle = U.shuffle;
  const MINUS = '−';
  const SEP = '\u202F'; // schmales geschütztes Leerzeichen als Tausendertrenner (DIN 5008); nie ein Punkt, sonst verwechselt man ihn mit dem Dezimalkomma
  /** Zahl mit Tausendertrenner erst ab 10 000 (kürzere Zahlen schreibt man ohne Trenner) */
  const nf = (n) => (Math.abs(n) >= 10000 ? (n < 0 ? MINUS : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, SEP) : K.fmt(n).replace(/\./g, ''));
  G.nf = nf; G.SEP = SEP;

  /* ======================= Einheiten und Schreibweise (Erzeuger-Seite, gewöhnliche Zahlen < 2^53) ======================= */
  /** Wert einer Einheit in der kleinsten Einheit der Größe (ct, mm, g, ml, s) */
  const FAC = { '€': 100, ct: 1, km: 1000000, m: 1000, dm: 100, cm: 10, mm: 1, t: 1000000, kg: 1000, g: 1, l: 1000, ml: 1, Wochen: 604800, Tage: 86400, h: 3600, min: 60, s: 1 };
  const ORDER = { geld: ['€', 'ct'], laenge: ['km', 'm', 'dm', 'cm', 'mm'], gewicht: ['t', 'kg', 'g'], hohl: ['l', 'ml'], zeit: ['Wochen', 'Tage', 'h', 'min', 's'] };
  /** Benachbarte Einheitenpaare, mit denen man gemischt schreibt („3 m 25 cm“, „2 h 15 min“) */
  const PAIRS = { geld: [['€', 'ct']], laenge: [['km', 'm'], ['m', 'dm'], ['m', 'cm'], ['dm', 'cm'], ['cm', 'mm']], gewicht: [['t', 'kg'], ['kg', 'g']], hohl: [['l', 'ml']],
    zeit: [['Wochen', 'Tage'], ['Tage', 'h'], ['h', 'min'], ['min', 's']] };
  /** Kommaschreibweise nur bei Euro und Cent sowie Meter und Zentimeter: so steht es im LehrplanPLUS (Jahrgangsstufe 3/4, Größen und Messen).
   Bei km, t, kg und l gibt es bewusst keine Kommazahlen (über den Lehrplan hinaus); dort gelten ganze Zahlen, gemischte Angaben und ½ ¼ ¾. */
const DECPAIRS = ['€/ct', 'm/cm'];
  const decPair = (pair) => DECPAIRS.indexOf(pair[0] + '/' + pair[1]) >= 0;
  const NOUN = { geld: 'Geldbeträge', laenge: 'Längen', gewicht: 'Gewichte', hohl: 'Hohlmaße', zeit: 'Zeitspannen' };
  const ratio = (hi, lo) => FAC[hi] / FAC[lo];
  const uw = (u, n) => (u === 'Tage' ? (n === 1 ? 'Tag' : 'Tage') : u === 'Wochen' ? (n === 1 ? 'Woche' : 'Wochen') : u);
  const digitsOf = (f) => String(f).length - 1;

  /** gemischt: 3 m 25 cm (nur nicht leere Teile) */
  function qc(v, hi, lo) {
    if (!(v >= 0)) throw new Error('qc negativ ' + v);
    const a = Math.floor(v / FAC[hi]), r = v - a * FAC[hi], b = r / FAC[lo];
    if (!Number.isInteger(b)) throw new Error('qc nicht ganzzahlig ' + v + hi + lo);
    const parts = [];
    if (a > 0) parts.push(nf(a) + ' ' + uw(hi, a));
    if (b > 0) parts.push(nf(b) + ' ' + uw(lo, b));
    return parts.length ? parts.join(' ') : '0 ' + lo;
  }
  /** Kommaschreibweise in der Einheit hi: 3,25 m (keep: Nullen behalten, bei Geld immer zwei Stellen) */
  function qd(v, hi, keep) {
    if (!(v >= 0)) throw new Error('qd negativ ' + v);
    const f = FAC[hi], k = digitsOf(f), a = Math.floor(v / f), r = v - a * f;
    let fr = String(r).padStart(k, '0');
    if (!keep) fr = fr.replace(/0+$/, '');
    return nf(a) + (fr ? ',' + fr : '') + ' ' + hi;
  }
  /** ganze Zahl in einer Einheit: 325 cm */
  function qi(v, u) {
    const n = v / FAC[u];
    if (!(v >= 0) || !Number.isInteger(n)) throw new Error('qi negativ/nicht ganzzahlig ' + v + u);
    return nf(n) + ' ' + uw(u, n);
  }
  /** Kommazahl als Zeichenkette ohne Einheit, ohne überflüssige Nullen (kanonische Antwort: 3,25) */
  function canonDecNum(v, hi) {
    const f = FAC[hi], k = digitsOf(f), a = Math.floor(v / f), r = v - a * f;
    const fr = String(r).padStart(k, '0').replace(/0+$/, '');
    return String(a) + (fr ? ',' + fr : '');
  }
  /** Antwort aus einem Wert in der kleinsten Einheit: tg = { u } ganze Zahl | { u, dec } Kommazahl | { u, u2 } zwei Einheiten */
  function answerOf(v, tg) {
    if (tg.u2) {
      const a = Math.floor(v / FAC[tg.u]), r = v - a * FAC[tg.u], b = r / FAC[tg.u2];
      if (!Number.isInteger(b)) throw new Error('answerOf zwei Einheiten nicht ganzzahlig');
      return { a: [String(a), String(b)], show: `${nf(a)} ${uw(tg.u, a)} ${nf(b)} ${uw(tg.u2, b)}`, fields: [tg.u, tg.u2], comma: false };
    }
    if (tg.dec) {
      return { a: [canonDecNum(v, tg.u)], show: qd(v, tg.u, tg.u === '€'), fields: [tg.u], comma: true };
    }
    const n = v / FAC[tg.u];
    if (!Number.isInteger(n)) throw new Error('answerOf ganze Zahl nicht ganzzahlig');
    return { a: [String(n)], show: nf(n) + ' ' + uw(tg.u, n), fields: [tg.u], comma: false };
  }
  const tgText = (tg) => '? ' + tg.u + (tg.u2 ? ' ? ' + tg.u2 : '');
  /** Hinweis unter der Frage bei zwei Feldern */
  const noteTwo = (tg) => `Schreibe so, dass bei den ${tg.u2} weniger als ${nf(ratio(tg.u, tg.u2))} stehen.`;

  /* ---------------- Beträge zufällig, nach Schwierigkeit ---------------- */
  /** kleinerer Teil (lo) eines gemischten Betrags: round (runde Werte), half (Viertel), tens (Fünfer/Zehner), any (beliebig, 1 … f−1) */
  function pickLo(f, mode) {
    if (f === 7) return ri(1, 6);
    if (f === 10) return ri(1, 9);
    if (f === 24) return mode === 'any' ? ri(1, 23) : pick([3, 6, 9, 12, 15, 18, 21]);
    if (f === 60) return mode === 'round' ? pick([10, 20, 30, 40, 50]) : mode === 'half' ? pick([15, 30, 45]) : mode === 'tens' ? 5 * ri(1, 11) : ri(1, 59);
    if (f === 100) return mode === 'round' ? 10 * ri(1, 9) : mode === 'half' ? pick([25, 50, 75]) : mode === 'tens' ? 5 * ri(1, 19) : ri(1, 99);
    if (f === 1000) return mode === 'round' ? 100 * ri(1, 9) : mode === 'half' ? pick([250, 500, 750]) : mode === 'tens' ? 50 * ri(1, 19) : ri(1, 999);
    return ri(1, f - 1);
  }
  /** [hi-Anteil, lo-Anteil] */
  function parts(pair, hiMax, mode) { return [ri(1, hiMax), pickLo(ratio(pair[0], pair[1]), mode)]; }
  const pairVal = (pair, a, b) => a * FAC[pair[0]] + b * FAC[pair[1]];
  function pickPair(dim, s, needDec) {
    let list = PAIRS[dim];
    if (s && s.pairs) { const f = list.filter((p) => s.pairs.indexOf(p.join('/')) >= 0); if (f.length) list = f; }
    if (needDec) { list = list.filter(decPair); if (!list.length) throw new Error('keine Kommaschreibweise für ' + dim); }
    return pick(list);
  }

  /* ======================= Fragen und Tipps: Bausteine ======================= */
  const rel = (hi, lo) => `1 ${uw(hi, 1)} = ${nf(ratio(hi, lo))} ${lo}`;
  const NAMES = [['Mia', 'sie'], ['Lena', 'sie'], ['Nele', 'sie'], ['Emma', 'sie'], ['Lara', 'sie'], ['Jonas', 'er'], ['Ben', 'er'], ['Paul', 'er'], ['Finn', 'er'], ['Tim', 'er']];
  const nameOf = () => pick(NAMES);
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ======================= Aufgaben-Arten (Erzeuger) ======================= */
  const GEN = {};

  /* ---------- rx: Umwandeln und Rechnen mit Größen: „<Verb>: <Ausdruck> = ? <Einheit(en)>“ ---------- */
  function rxTask(verb, expr, v, tg, tip, extra) {
    const A = answerOf(v, tg);
    const dec = /mit Komma/.test(verb);
    if (dec !== !!tg.dec) throw new Error('Verb passt nicht zum Zielformat');
    return Object.assign({ k: 'rx', ui: 'pad', q: `${verb}: ${expr} = ${tgText(tg)}`, a: A.a, fields: A.fields, comma: A.comma, show: A.show, tip, note: tg.u2 ? noteTwo(tg) : '' }, extra || {});
  }
  const tipUnits = (u1, u2) => (u2 ? `${rel(u1, u2)}. ` : '');
  GEN.conv = function (dim, lv, s) {
    const sh = s.sh;
    const dec = true; // Kommafälle holen sich unten ein Paar mit Komma (sonst Fehler → andere Art)
    if (sh === 'c>l') {
      const pair = pickPair(dim, s), [hi, lo] = pair, [a, b] = parts(pair, s.hi, s.mode);
      const v = pairVal(pair, a, b);
      return rxTask('Wandle um', qc(v, hi, lo), v, { u: lo }, `${rel(hi, lo)}. Rechne den großen Teil in die kleine Einheit um und zähle den Rest dazu.`);
    }
    if (sh === 'l>c') {
      const pair = pickPair(dim, s), [hi, lo] = pair, [a, b] = parts(pair, s.hi, s.mode);
      const v = pairVal(pair, a, b);
      return rxTask('Wandle um', qi(v, lo), v, { u: hi, u2: lo }, `${rel(hi, lo)}. Wie oft passt die große Einheit hinein? Was übrig bleibt, gehört zur kleinen Einheit.`);
    }
    if (sh === 'c>d') {
      const pair = pickPair(dim, s, true), [hi, lo] = pair, [a, b] = parts(pair, s.hi, s.mode);
      const v = pairVal(pair, a, b);
      return rxTask('Schreibe mit Komma', qc(v, hi, lo), v, { u: hi, dec: true },
        `${rel(hi, lo)}. Die ${lo} stehen hinter dem Komma, und zwar mit genau ${digitsOf(ratio(hi, lo))} ${digitsOf(ratio(hi, lo)) === 1 ? 'Stelle' : 'Stellen'}. Fehlen Stellen, schreibe nach dem Komma zuerst Nullen.`);
    }
    if (sh === 'd>l') {
      const pair = pickPair(dim, s, true), [hi, lo] = pair, [a, b] = parts(pair, s.hi, s.mode);
      const v = pairVal(pair, a, b);
      return rxTask('Wandle um', qd(v, hi, hi === '€'), v, { u: lo }, `${rel(hi, lo)}. Das Komma trennt ${hi} und ${lo}: vor dem Komma stehen die ${hi}, dahinter die ${lo}.`);
    }
    if (sh === 'l>d') {
      const pair = pickPair(dim, s, true), [hi, lo] = pair, [a, b] = parts(pair, s.hi, s.mode);
      const v = pairVal(pair, a, b);
      return rxTask('Schreibe mit Komma', qi(v, lo), v, { u: hi, dec: true }, `${rel(hi, lo)}. Zerlege zuerst in ${hi} und ${lo}. Die ${lo} stehen hinter dem Komma.`);
    }
    if (sh === 'd>c') {
      const pair = pickPair(dim, s, true), [hi, lo] = pair, [a, b] = parts(pair, s.hi, s.mode);
      const v = pairVal(pair, a, b);
      return rxTask('Wandle um', qd(v, hi, hi === '€'), v, { u: hi, u2: lo }, `Vor dem Komma stehen die ${hi}, hinter dem Komma die ${lo}. ${rel(hi, lo)}.`);
    }
    if (sh === 'h>l') { // große Einheit → kleine Einheit, auch über mehrere Stufen (5 km → m, 4 m → cm)
      const ord = ORDER[dim].filter((u) => !(dim === 'laenge' && u === 'dm') || chance(0.3));
      const i = ri(0, ord.length - 2), j = ri(i + 1, Math.min(ord.length - 1, i + (s.hop || 1)));
      const hi = ord[i], lo = ord[j];
      if (ratio(hi, lo) > 1000000) return null;
      const n = ri(2, s.hi);
      const v = n * FAC[hi];
      return rxTask('Wandle um', qi(v, hi), v, { u: lo }, `${rel(hi, lo)}. Mal ${nf(ratio(hi, lo))} rechnen: Die Zahl wird größer, weil die Einheit kleiner wird.`);
    }
    if (sh === 'l>h') { // kleine Einheit → große Einheit, glatt aufgehend
      const ord = ORDER[dim].filter((u) => !(dim === 'laenge' && u === 'dm') || chance(0.3));
      const i = ri(0, ord.length - 2), j = ri(i + 1, Math.min(ord.length - 1, i + (s.hop || 1)));
      const hi = ord[i], lo = ord[j];
      if (ratio(hi, lo) > 1000000) return null;
      const n = ri(2, s.hi);
      const v = n * FAC[hi];
      return rxTask('Wandle um', qi(v, lo), v, { u: hi }, `${rel(hi, lo)}. Geteilt durch ${nf(ratio(hi, lo))} rechnen: Die Zahl wird kleiner, weil die Einheit größer wird.`);
    }
    if (sh === 'f>l') { // ½, ¼, ¾ einer Einheit
      const cand = { geld: ['€'], laenge: ['m', 'km'], gewicht: ['kg'], hohl: ['l'], zeit: ['h'] }[dim];
      const hi = pick(cand);
      const lo = { '€': 'ct', m: 'cm', km: 'm', kg: 'g', l: 'ml', h: 'min' }[hi];
      const fr = pick([['½', 1, 2], ['¼', 1, 4], ['¾', 3, 4]]);
      const v = FAC[hi] * fr[1] / fr[2];
      return rxTask('Wandle um', `${fr[0]} ${hi}`, v, { u: lo }, `${rel(hi, lo)}. ${fr[0] === '½' ? 'Die Hälfte' : fr[0] === '¼' ? 'Ein Viertel' : 'Drei Viertel'} davon: ${fr[0] === '¾' ? 'erst ein Viertel ausrechnen, dann mal 3.' : 'in gleich große Teile teilen.'}`);
    }
    return null;
  };

  /** Ein Posten für Rechenaufgaben: Text und Wert; st: 'c' gemischt, 'd' Komma, 'i' ganze Zahl der kleinen Einheit */
  function term(pair, a, b, st, keepMoney) {
    const v = pairVal(pair, a, b);
    if (st === 'c') return { v, t: qc(v, pair[0], pair[1]) };
    if (st === 'd') return { v, t: qd(v, pair[0], keepMoney && pair[0] === '€') };
    return { v, t: qi(v, pair[1]) };
  }
  /** Addieren/Subtrahieren: zwei oder drei Posten */
  GEN.sum = function (dim, lv, s) {
    const pair = pickPair(dim, s), [hi, lo] = pair, f = ratio(hi, lo), dec = decPair(pair);
    const n = s.terms || 2;
    const minus = s.op === 'sub' ? true : s.op === 'add' ? false : chance(0.5);
    const styles = s.fmt === 'mix' ? ['c', 'd', 'i'] : s.fmt === 'cd' ? ['c', 'd'] : s.fmt === 'd' ? ['d'] : s.fmt === 'i' ? ['c', 'i'] : ['c'];
    for (let tries = 0; tries < 40; tries++) {
      const items = [];
      for (let i = 0; i < n; i++) {
        const [a, b] = parts(pair, s.hi, s.mode);
        items.push({ a, b, st: dec ? pick(styles) : pick(styles.filter((x) => x !== 'd')) });
      }
      let ops = ['+'];
      for (let i = 1; i < n; i++) ops.push(i === 1 && minus ? MINUS : (n === 3 && i === 2 && chance(0.5) ? MINUS : '+'));
      let acc = 0, ok = true, carry = false;
      items.forEach((it, i) => {
        const v = pairVal(pair, it.a, it.b);
        if (i === 0) acc = v; else if (ops[i] === '+') { acc += v; if ((acc % FAC[hi]) < (v % FAC[hi])) carry = true; } else { if ((acc % FAC[hi]) < (v % FAC[hi])) carry = true; acc -= v; }
        if (acc <= 0) ok = false;
      });
      if (!ok) continue;
      if (s.carry === 'no' && carry) continue;
      if (s.carry === 'yes' && !carry) continue;
      const parts2 = items.map((it) => term(pair, it.a, it.b, it.st, true).t);
      const expr = parts2.map((t, i) => (i ? ` ${ops[i]} ` : '') + t).join('');
      const useDec = dec && (s.tg === 'dec' || (s.tg !== 'two' && items.some((it) => it.st === 'd')));
      const tg = useDec ? { u: hi, dec: true } : s.tg === 'int' ? { u: lo } : { u: hi, u2: lo };
      const tip = useDec ? `Rechne in der kleinen Einheit (${lo}) oder rechne ${hi} und ${lo} getrennt. ${rel(hi, lo)}. Das Ergebnis schreibst du mit Komma.`
        : tg.u2 ? `Rechne ${hi} und ${lo} getrennt. Bei den ${lo} gibt es vielleicht einen Übertrag oder du musst einen Teil „borgen“: ${rel(hi, lo)}.`
          : `${rel(hi, lo)}. Rechne alles in ${lo} und zähle zusammen oder ziehe ab.`;
      return rxTask(useDec ? 'Rechne mit Komma' : 'Rechne', expr, acc, tg, tip);
    }
    return null;
  };
  /** Malnehmen und Teilen mit einer Größe */
  GEN.mul = function (dim, lv, s) {
    const pair = pickPair(dim, s), [hi, lo] = pair, dec = decPair(pair);
    const st = dec ? pick(s.fmt === 'c' ? ['c'] : s.fmt === 'd' ? ['d'] : ['c', 'd']) : 'c';
    const n = ri(2, s.n || 9);
    if (s.div) { // Teilen: vom Ergebnis aus gebaut (glatt aufgehend)
      const [a, b] = parts(pair, s.hi, s.mode);
      const r = pairVal(pair, a, b), whole = r * n;
      const t = term(pair, 0, 0, st).t;
      const e = st === 'c' ? qc(whole, hi, lo) : qd(whole, hi, hi === '€');
      const tg = dec && (st === 'd' || chance(0.5)) ? { u: hi, dec: true } : { u: hi, u2: lo };
      return rxTask(tg.dec ? 'Rechne mit Komma' : 'Rechne', `${e} : ${n}`, r, tg,
        `Teile durch ${n}. ${rel(hi, lo)}. Rechne in der kleinen Einheit (${lo}) oder teile ${hi} und ${lo} getrennt – achte auf den Rest.`);
    }
    const [a, b] = parts(pair, s.hi, s.mode);
    const v = pairVal(pair, a, b), res = v * n;
    const e = st === 'c' ? qc(v, hi, lo) : qd(v, hi, hi === '€');
    const tg = dec && (st === 'd' || chance(0.5)) ? { u: hi, dec: true } : { u: hi, u2: lo };
    return rxTask(tg.dec ? 'Rechne mit Komma' : 'Rechne', chance(0.5) ? `${n} · ${e}` : `${e} · ${n}`, res, tg,
      `Rechne mal ${n}. ${rel(hi, lo)}. Am besten rechnest du in der kleinen Einheit (${lo}) und wandelst dann um.`);
  };
  /** n · A ± B (mehrere Rechenschritte) */
  GEN.mix = function (dim, lv, s) {
    const pair = pickPair(dim, s), [hi, lo] = pair, dec = decPair(pair);
    for (let tries = 0; tries < 40; tries++) {
      const n1 = ri(2, s.n || 9), n2 = ri(2, s.n || 9);
      const [a1, b1] = parts(pair, s.hi, s.mode), [a2, b2] = parts(pair, s.hi, s.mode);
      const A = pairVal(pair, a1, b1), Bv = pairVal(pair, a2, b2);
      const st = dec ? pick(['c', 'd']) : 'c';
      const fm = (v) => (st === 'c' ? qc(v, hi, lo) : qd(v, hi, hi === '€'));
      let expr, res;
      if (s.two) { expr = `${n1} · ${fm(A)} ${MINUS} ${n2} · ${fm(Bv)}`; res = n1 * A - n2 * Bv; }
      else if (chance(0.5)) { expr = `${n1} · ${fm(A)} + ${fm(Bv)}`; res = n1 * A + Bv; }
      else { expr = `${n1} · ${fm(A)} ${MINUS} ${fm(Bv)}`; res = n1 * A - Bv; }
      if (res <= 0) continue;
      const tg = dec && st === 'd' ? { u: hi, dec: true } : { u: hi, u2: lo };
      return rxTask(tg.dec ? 'Rechne mit Komma' : 'Rechne', expr, res, tg, `Punkt vor Strich: erst die Malaufgaben, dann Plus oder Minus. Rechne am besten in der kleinen Einheit (${lo}). ${rel(hi, lo)}.`);
    }
    return null;
  };

  /* ---------- cmp: Vergleichen mit <, = oder > ---------- */
  GEN.cmp = function (dim, lv, s) {
    const pair = pickPair(dim, s), [hi, lo] = pair, f = ratio(hi, lo);
    const [a, b] = parts(pair, s.hi, s.mode);
    const vA = pairVal(pair, a, b);
    let vB;
    if (chance(0.25)) vB = vA;
    else {
      const unit = FAC[lo];
      const delta = pick([1, 1, 2, 5, f / 10, f / 4, f / 2].filter((x) => Number.isInteger(x) && x >= 1)) * unit * (s.near ? 1 : pick([1, 1, 10]));
      vB = chance(0.5) ? vA + delta : vA - delta;
      if (vB <= 0) vB = vA + delta;
    }
    const dec = decPair(pair);
    const styles = dec ? ['c', 'd', 'i'] : ['c', 'i'];
    let sa, sb, guard = 0;
    do {
      const x = pick(styles), y = pick(styles);
      sa = term(pair, 0, 0, x).t === '' ? '' : (x === 'c' ? qc(vA, hi, lo) : x === 'd' ? qd(vA, hi, hi === '€') : qi(vA, lo));
      sb = y === 'c' ? qc(vB, hi, lo) : y === 'd' ? qd(vB, hi, hi === '€') : qi(vB, lo);
      guard++;
    } while (sa === sb && guard < 30);
    if (sa === sb) return null;
    const sign = vA < vB ? '<' : vA > vB ? '>' : '=';
    return { k: 'cmp', ui: 'cmp', q: `Welches Zeichen passt? ${sa} ? ${sb}`, a: sign, cmp: [sa, sb],
      tip: `Schreibe beide Größen mit derselben Einheit (am besten ${lo}), dann kannst du die Zahlen vergleichen. ${rel(hi, lo)}.` };
  };
  /** Vergleich mit Rechenausdruck auf einer Seite */
  GEN.cmpx = function (dim, lv, s) {
    const pair = pickPair(dim, s), [hi, lo] = pair;
    for (let tries = 0; tries < 40; tries++) {
      const n = ri(2, 6);
      const [a, b] = parts(pair, s.hi, s.mode);
      const u = pairVal(pair, a, b), vA = u * n;
      let vB = chance(0.3) ? vA : vA + pick([-1, 1]) * pick([1, 2, 5, 10]) * FAC[lo];
      if (vB <= 0) continue;
      const dec = decPair(pair);
      const left = `${n} · ${dec && chance(0.5) ? qd(u, hi, hi === '€') : qc(u, hi, lo)}`;
      const right = chance(0.5) || !dec ? qi(vB, lo) : qd(vB, hi, hi === '€');
      const sign = vA < vB ? '<' : vA > vB ? '>' : '=';
      return { k: 'cmp', ui: 'cmp', q: `Welches Zeichen passt? ${left} ? ${right}`, a: sign, cmp: [left, right],
        tip: `Rechne zuerst die Malaufgabe aus. Dann schreibst du beide Seiten in derselben Einheit (${lo}). ${rel(hi, lo)}.` };
    }
    return null;
  };

  /* ---------- sort: der Größe nach ordnen ---------- */
  GEN.sort = function (dim, lv, s) {
    const pair = pickPair(dim, s), [hi, lo] = pair, f = ratio(hi, lo), dec = decPair(pair);
    const n = s.n || 3;
    for (let tries = 0; tries < 60; tries++) {
      const base = ri(1, s.hi), vals = new Set(), list = [];
      while (list.length < n) {
        const a = Math.max(1, base + (s.near ? ri(-1, 1) : ri(-2, 2))), b = pickLo(f, s.mode || 'tens');
        const v = pairVal(pair, a, b);
        if (!vals.has(v)) { vals.add(v); list.push(v); }
      }
      const styles = dec ? ['c', 'd', 'i'] : ['c', 'i'];
      const texts = list.map((v) => { const st = pick(styles); return st === 'c' ? qc(v, hi, lo) : st === 'd' ? qd(v, hi, hi === '€') : qi(v, lo); });
      if (new Set(texts).size !== n) continue;
      const asc = chance(0.5);
      const idx = list.map((v, i) => i).sort((x, y) => (asc ? list[x] - list[y] : list[y] - list[x]));
      return { k: 'sort', ui: 'sort', q: `Ordne die ${NOUN[dim]} nach ihrer Größe. Beginne mit dem ${asc ? 'kleinsten' : 'größten'} Wert.`,
        items: texts, a: idx.map((i) => texts[i]), asc,
        tip: `Schreibe alle Angaben mit derselben Einheit (am besten ${lo}), dann siehst du, welche am größten ist. ${rel(hi, lo)}.` };
    }
    return null;
  };

  /* ---------- Münzen und Scheine ---------- */
  const COINS = ['1 ct', '2 ct', '5 ct', '10 ct', '20 ct', '50 ct', '1 €', '2 €'];
  const NOTES = ['5 €', '10 €', '20 €', '50 €', '100 €'];
  const coinVal = (c) => { const [n, u] = c.split(' '); return Number(n) * FAC[u]; };
  const coinSort = (l) => l.slice().sort((x, y) => coinVal(y) - coinVal(x));
  GEN.coins = function (dim, lv, s) {
    const pool = (s.notes ? COINS.concat(NOTES) : COINS).filter((c) => coinVal(c) <= (s.max || 200) || (s.notes && coinVal(c) <= (s.max || 200)));
    for (let tries = 0; tries < 80; tries++) {
      const k = ri(s.min || 2, s.k || 4);
      const right = coinSort(Array.from({ length: k }, () => pick(pool)));
      const target = right.reduce((x, c) => x + coinVal(c), 0);
      if (target > (s.max || 200) * 3 || target < 5) continue;
      const opts = [right], seen = new Set([right.join(' + ')]), sums = new Set([target]);
      let g = 0;
      // Fragt die Aufgabe nur nach „Münzen“, gibt es auch bei den falschen Möglichkeiten keine Scheine
      const withNotes = right.some((c) => coinVal(c) >= 500), dpool = withNotes ? pool : pool.filter((c) => NOTES.indexOf(c) < 0);
      while (opts.length < 4 && g++ < 60) {
        const d = right.slice();
        const mode = ri(0, 2);
        if (mode === 0) d[ri(0, d.length - 1)] = pick(dpool);
        else if (mode === 1) d.push(pick(dpool));
        else if (d.length > 2) d.splice(ri(0, d.length - 1), 1); else d[ri(0, d.length - 1)] = pick(dpool);
        const c = coinSort(d), t = c.reduce((x, y) => x + coinVal(y), 0), key = c.join(' + ');
        if (t === target || seen.has(key) || sums.has(t)) continue;
        seen.add(key); sums.add(t); opts.push(c);
      }
      if (opts.length < 4) continue;
      const texts = shuffle(opts.map((o) => o.join(' + ')));
      return { k: 'coins', ui: 'choice', q: `Welche ${withNotes ? 'Münzen und Scheine' : 'Münzen'} ergeben zusammen genau ${qd(target, '€', true)}?`, opts: texts, a: right.join(' + '),
        tip: 'Rechne bei jeder Möglichkeit die Beträge zusammen. Rechne am besten in Cent: 1 € = 100 ct. Nur eine Möglichkeit passt genau.' };
    }
    return null;
  };

  /* ---------- Einheit zuordnen (Schätzen) ---------- */
  /* [Größe, Satz mit „…“ für die Angabe, richtige Angabe, kleinster und größter passender Wert, Schwierigkeit 1–3]. Der Löser prüft die Angaben
     gegen den Bereich: nur EINE Angabe liegt darin (Bereich höchstens 6-mal so breit wie sein Anfang, damit Nachbareinheiten ausscheiden). */
  const EST = [
    ['laenge', 'Ein neuer Bleistift ist etwa … lang.', '17 cm', '12 cm', '20 cm', 1],
    ['laenge', 'Das Lineal im Mäppchen ist … lang.', '30 cm', '28 cm', '32 cm', 1],
    ['laenge', 'Der Weg von zu Hause zur Schule ist oft etwa … lang.', '800 m', '300 m', '1500 m', 1],
    ['laenge', 'Ein Fußballfeld ist etwa … lang.', '100 m', '90 m', '120 m', 1],
    ['laenge', 'Eine Büroklammer ist etwa … lang.', '3 cm', '25 mm', '4 cm', 2],
    ['laenge', 'Ein Reiskorn ist etwa … lang.', '7 mm', '5 mm', '9 mm', 2],
    ['laenge', 'Eine Münze (2 Euro) ist etwa … dick.', '2 mm', '2 mm', '3 mm', 3],
    ['laenge', 'Ein Linienbus ist etwa … lang.', '12 m', '10 m', '15 m', 1],
    ['laenge', 'Ein Kind in der vierten Klasse ist etwa … groß.', '140 cm', '130 cm', '150 cm', 1],
    ['laenge', 'Ein Schritt eines Kindes ist etwa … lang.', '50 cm', '40 cm', '60 cm', 2],
    ['laenge', 'Ein Esstisch ist etwa … hoch.', '75 cm', '70 cm', '80 cm', 2],
    ['laenge', 'Die Zugspitze ist etwa … hoch.', '3000 m', '2500 m', '3500 m', 2],
    ['laenge', 'Ein Marathonlauf ist etwa … lang.', '42 km', '40 km', '45 km', 1],
    ['laenge', 'Eine Fahrradtour am Wochenende ist oft etwa … lang.', '30 km', '20 km', '50 km', 2],
    ['laenge', 'Ein Smartphone ist etwa … lang.', '15 cm', '13 cm', '17 cm', 2],
    ['laenge', 'Das Klassenzimmer ist etwa … lang.', '9 m', '7 m', '11 m', 2],
    ['laenge', 'Ein Regenwurm ist etwa … lang.', '10 cm', '8 cm', '30 cm', 2],
    ['laenge', 'Ein Basketballkorb hängt etwa … hoch.', '3 m', '290 cm', '310 cm', 2],
    ['laenge', 'Eine Giraffe ist etwa … hoch.', '5 m', '4 m', '6 m', 2],
    ['laenge', 'Eine Ameise ist etwa … lang.', '5 mm', '3 mm', '10 mm', 2],
    ['gewicht', 'Ein Apfel wiegt etwa ….', '150 g', '100 g', '250 g', 1],
    ['gewicht', 'Ein Schulranzen mit Inhalt wiegt etwa ….', '5 kg', '3 kg', '8 kg', 1],
    ['gewicht', 'Ein Elefant wiegt etwa ….', '4 t', '3 t', '6 t', 1],
    ['gewicht', 'Ein Auto wiegt etwa ….', '1 t', '900 kg', '2 t', 1],
    ['gewicht', 'Ein Ei wiegt etwa ….', '60 g', '50 g', '70 g', 2],
    ['gewicht', 'Ein Brief wiegt etwa ….', '20 g', '10 g', '40 g', 2],
    ['gewicht', 'Eine Katze wiegt etwa ….', '4 kg', '3 kg', '6 kg', 1],
    ['gewicht', 'Ein Kind in der vierten Klasse wiegt etwa ….', '35 kg', '28 kg', '45 kg', 1],
    ['gewicht', 'Ein Blatt Papier (DIN A4) wiegt etwa ….', '5 g', '4 g', '6 g', 2],
    ['gewicht', 'Ein mittelgroßer Hund wiegt etwa ….', '20 kg', '10 kg', '30 kg', 1],
    ['gewicht', 'Ein Pferd wiegt etwa ….', '500 kg', '400 kg', '700 kg', 2],
    ['gewicht', 'Eine Salatgurke wiegt etwa ….', '400 g', '300 g', '600 g', 2],
    ['gewicht', 'Ein Laib Brot wiegt etwa ….', '750 g', '500 g', '1 kg', 2],
    ['gewicht', 'Ein erwachsener Mensch wiegt etwa ….', '70 kg', '55 kg', '90 kg', 1],
    ['hohl', 'In ein Trinkglas passen etwa ….', '200 ml', '150 ml', '300 ml', 1],
    ['hohl', 'In eine Badewanne passen etwa ….', '150 l', '120 l', '200 l', 1],
    ['hohl', 'Ein Wassereimer fasst etwa ….', '10 l', '8 l', '12 l', 1],
    ['hohl', 'In eine Tasse passen etwa ….', '250 ml', '150 ml', '300 ml', 1],
    ['hohl', 'Ein Kochtopf fasst etwa ….', '3 l', '2 l', '5 l', 2],
    ['hohl', 'Eine Regentonne im Garten fasst etwa ….', '200 l', '150 l', '300 l', 2],
    ['hohl', 'In ein kleines Joghurtglas passen etwa ….', '150 ml', '125 ml', '200 ml', 2],
    ['hohl', 'Eine Gießkanne fasst etwa ….', '10 l', '5 l', '12 l', 2],
    ['hohl', 'Ein Planschbecken für Kinder fasst etwa ….', '500 l', '300 l', '1000 l', 2],
    ['hohl', 'Der Tank eines Autos fasst etwa ….', '50 l', '40 l', '70 l', 2],
    ['zeit', 'Zähneputzen dauert etwa ….', '3 min', '2 min', '4 min', 1],
    ['zeit', 'Gründliches Händewaschen dauert etwa ….', '30 s', '20 s', '40 s', 1],
    ['zeit', 'Ein Fußballspiel dauert (ohne Pause und Verlängerung) ….', '90 min', '90 min', '90 min', 1],
    ['zeit', 'Die Sommerferien in Bayern dauern ….', '6 Wochen', '5 Wochen', '7 Wochen', 1],
    ['zeit', 'Ein Kind schläft nachts etwa ….', '10 h', '9 h', '11 h', 1],
    ['zeit', 'Ein Kinderfilm im Kino dauert etwa ….', '90 min', '80 min', '120 min', 1],
    ['zeit', 'Der Schulweg mit dem Fahrrad dauert oft etwa ….', '10 min', '5 min', '20 min', 2],
    ['zeit', 'Ein Lied im Radio dauert etwa ….', '3 min', '2 min', '5 min', 2],
    ['zeit', 'Ein Herzschlag dauert etwa ….', '1 s', '1 s', '2 s', 2],
    ['zeit', 'Eine Woche hat ….', '7 Tage', '7 Tage', '7 Tage', 1],
    ['zeit', 'Ein Tag hat ….', '24 h', '24 h', '24 h', 1],
  ];
  G.EST = EST;
  /** Mögliche falsche Angaben: dieselbe Zahl mit anderer Einheit oder die Zahl mal 10/100 bzw. durch 10 */
  function estDecoys(dim, ansText) {
    const m = /^(\d{1,3}(?:\u202F\d{3})*|\d+)(?:,(\d+))? (\S+)$/.exec(ansText);
    const num = m[1].replace(/\u202F/g, ''), dc = m[2], u = m[3];
    const out = [];
    ORDER[dim].forEach((x) => { if (x !== u) out.push(nf(Number(num)) + (dc ? ',' + dc : '') + ' ' + uw(x, Number(num))); });
    if (!dc) { out.push(nf(Number(num) * 10) + ' ' + u); out.push(nf(Number(num) * 100) + ' ' + u); out.push(nf(Number(num) * 1000) + ' ' + u); if (Number(num) % 10 === 0) out.push(nf(Number(num) / 10) + ' ' + u); }
    return out;
  }
  /** Tipps zum Schätzen: sie nennen nur Vergleichswerte, nie die gesuchte Angabe (auch nicht als Wort wie „eine Sekunde“) */
  const EST_TIP = {
    laenge: 'Stell dir die Länge vor und vergleiche mit Dingen, die du kennst: Ein Fingernagel ist etwa 1 cm breit, eine Tür etwa 2 m hoch.',
    gewicht: 'Stell dir das Gewicht vor und vergleiche: Eine Büroklammer wiegt etwa 1 g, ein Päckchen Zucker 1 kg.',
    hohl: 'Stell dir die Menge vor und vergleiche: Ein Teelöffel fasst etwa 5 ml, eine große Wasserflasche etwa 1 l. Passt die Menge in ein Glas, in einen Eimer oder in eine Wanne?',
    zeit: 'Überlege, wie lange du so etwas schon erlebt hast, und vergleiche die vier Angaben miteinander: Welche ist viel zu kurz, welche viel zu lang?' };
  G.EST_TIP = EST_TIP;
  /** Aus einem Eintrag der Schätzliste eine Aufgabe bauen; null, wenn die Aufgabe nicht eindeutig oder der Tipp verräterisch wäre */
  function estBuild(dim, e) {
    const [, phrase, ans, lo, hi] = e;
    const dec = estDecoys(dim, ans).filter((d) => {
      const v = evalOne(d), L = evalOne(lo), H = evalOne(hi);
      return v !== null && (v * BigInt(5) < L || v > H * BigInt(5));
    });
    if (dec.length < 3) return null;
    const opts = shuffle([ans].concat(shuffle(dec).slice(0, 3)));
    const t = { k: 'est', ui: 'choice', q: `Welche Angabe passt? ${phrase}`, opts, a: ans, rng: [lo, hi], tip: EST_TIP[dim] };
    return tipLeaks(t) ? null : t;
  }
  G.estBuild = (e) => estBuild(e[0], e);
  GEN.est = function (dim, lv, s) {
    const pool = shuffle(EST.filter((e) => e[0] === dim && e[5] <= (s.tier || 3)));
    for (const e of pool) { const t = estBuild(dim, e); if (t) return t; }
    return null;
  };

  /* ---------- cnt: Wie viele passen hinein? (höchstens, mit Rest) ---------- */
  const GOODS = [['Eine Brezel', 'Brezeln', 60, 120], ['Eine Kugel Eis', 'Kugeln Eis', 80, 160], ['Ein Heft', 'Hefte', 90, 250], ['Ein Stift', 'Stifte', 40, 150], ['Ein Brötchen', 'Brötchen', 40, 90], ['Ein Apfel', 'Äpfel', 30, 80], ['Ein Radiergummi', 'Radiergummis', 50, 120]];
  GEN.cnt = function (dim, lv, s) {
    if (dim === 'geld') {
      const g = pick(GOODS), [nm, pr] = nameOf();
      const p = price(g[2], g[3]), n = ri(3, s.n || 9), extra = chance(0.6) ? ri(1, p - 1) : 0;
      const budget = p * n + extra;
      const bt = budget % 100 === 0 && chance(0.5) ? nf(budget / 100) + ' €' : qd(budget, '€', true);
      const q = `${g[0]} kostet ${qd(p, '€', true)}. ${nm} hat ${bt}. Wie viele ${g[1]} kann ${pr} höchstens kaufen? Antwort: ?`;
      return { k: 'cnt', ui: 'pad', q, a: [String(n)], fields: [''], comma: false, show: String(n), tip: 'Wie oft passt der Preis in den Betrag, den du hast? Probiere mit Malaufgaben: Rechne in Cent und achte darauf, dass du nicht mehr ausgibst, als du hast.', note: '' };
    }
    const ZU = { laenge: [['Ein Schritt', 'm', 'cm'], 'Wie viele Schritte', 'Die Strecke ist {a} lang. Ein Schritt ist {b} lang. Wie viele Schritte braucht man höchstens, ohne über die Strecke hinauszugehen?'],
      gewicht: [['Ein Paket', 'kg', 'g'], 'Wie viele Pakete', 'Auf einen Handwagen dürfen höchstens {a} geladen werden. Ein Paket wiegt {b}. Wie viele Pakete dürfen höchstens auf den Wagen?'],
      hohl: [['Ein Becher', 'l', 'ml'], 'Wie viele Becher', 'Aus einer Flasche mit {a} sollen Becher mit je {b} gefüllt werden. Wie viele Becher werden höchstens ganz voll?'],
      zeit: [['Ein Lied', 'h', 'min'], 'Wie viele Lieder', 'Die Autofahrt dauert {a}. Ein Lied dauert {b}. Wie viele Lieder werden in dieser Zeit höchstens ganz gespielt?'] }[dim];
    const [, hi, lo] = ZU[0];
    const pair = [hi, lo];
    for (let tries = 0; tries < 40; tries++) {
      const per = dim === 'laenge' ? pick([40, 50, 60, 75, 80]) * FAC.cm : dim === 'gewicht' ? pick([250, 400, 500, 750, 1200, 1500]) : dim === 'hohl' ? pick([125, 150, 200, 250, 300, 400]) : pick([2, 3, 4, 5]) * 60;
      const step = dim === 'laenge' ? 10 : dim === 'zeit' ? 60 : 5, n = ri(3, s.n || 12), extra = chance(0.6) ? step * ri(1, Math.floor((per - 1) / step)) : 0;
      const total = per * n + extra;
      const f = hi === 'm' || hi === 'kg' || hi === 'l' ? 'd' : 'c';
      const ta = dim === 'zeit' ? qc(total, 'h', 'min') : chance(0.5) || !decPair(pair) ? qc(total, hi, lo) : qd(total, hi, false);
      if (dim === 'zeit' && total % 60 !== 0) continue;
      const tb = dim === 'zeit' ? qi(per, 'min') : qi(per, lo);
      const q = ZU[2].replace('{a}', ta).replace('{b}', tb) + ' Antwort: ?';
      return { k: 'cnt', ui: 'pad', q, a: [String(n)], fields: [''], comma: false, show: String(n), note: '',
        tip: 'Wie oft passt die kleinere Größe in die größere? Schreibe beide mit derselben Einheit, dann kannst du mit Malaufgaben probieren oder teilen. Ein Rest bleibt übrig.' };
    }
    return null;
  };

  /* ======================= Zeit: Uhrzeiten, Zeitspannen, Fahrplan, Kalender ======================= */
  const clk = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')} Uhr`;
  const DP = { morgens: [6, 9, 0], vormittags: [10, 11, 0], nachmittags: [1, 5, 12], abends: [7, 11, 12] };
  const dpOf = (h24) => { if (h24 >= 6 && h24 <= 9) return 'morgens'; if (h24 === 10 || h24 === 11) return 'vormittags'; if (h24 >= 13 && h24 <= 17) return 'nachmittags'; if (h24 >= 19 && h24 <= 23) return 'abends'; return null; };
  const h12of = (h24) => (h24 > 12 ? h24 - 12 : h24);
  /** Uhrzeit in 24-Stunden-Zählung → 12-Stunden-Angabe mit Tageszeit (nur eindeutig benennbare Stunden) */
  const clk12 = (h24, mi) => { const dp = dpOf(h24); return dp ? `${h12of(h24)}:${String(mi).padStart(2, '0')} Uhr ${dp}` : null; };
  const pad2 = (n) => String(n).padStart(2, '0');
  const timeTask = (k, q, h, mi, tip, extra) => Object.assign({ k, ui: 'pad', q, a: [String(h), String(mi)], fields: ['Stunde', 'Minute'], comma: false, show: `${h}:${pad2(mi)} Uhr`,
    note: 'Schreibe die Uhrzeit mit 24-Stunden-Zählung: Stunde 0 bis 23, Minute 0 bis 59.', tip }, extra || {});
  GEN.z24 = function (dim, lv, s) {
    const dp = pick(s.dp || ['vormittags', 'nachmittags', 'abends']);
    const [lo, hi, add] = DP[dp];
    const h12 = ri(lo, hi), mi = s.round ? pick([0, 15, 30, 45]) : ri(0, 59);
    return timeTask('z24', `Schreibe mit 24-Stunden-Zählung: ${h12}:${pad2(mi)} Uhr ${dp} = ? : ? Uhr`, h12 + add, mi,
      'Nach 12 Uhr mittags zählt die 24-Stunden-Zählung weiter: 13 Uhr, 14 Uhr, … Am Vormittag bleibt die Stunde gleich. Die Minuten ändern sich nicht.');
  };
  GEN.z12 = function (dim, lv, s) {
    for (let tries = 0; tries < 60; tries++) {
      const h24 = pick([7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23]), mi = s.round ? pick([0, 15, 30, 45]) : ri(0, 59);
      const right = clk12(h24, mi);
      if (!right) continue;
      const decoys = new Set();
      [[h24 + 1, mi], [h24 - 1, mi], [h24 + 12, mi], [h24 - 12, mi], [h24, (mi + 30) % 60], [h24 + 1, (mi + 15) % 60], [h24 - 2, mi]].forEach(([h, m]) => { if (h >= 0 && h < 24) { const t = clk12(h, m); if (t && t !== right) decoys.add(t); } });
      // dieselbe Uhrzeit mit der falschen Tageszeit (gültig, aber ein anderer Zeitpunkt)
      const h12 = h12of(h24);
      ['morgens', 'vormittags', 'nachmittags', 'abends'].forEach((d) => { const [lo, hi, add] = DP[d]; if (h12 >= lo && h12 <= hi && h12 + add !== h24) decoys.add(`${h12}:${pad2(mi)} Uhr ${d}`); });
      const dl = Array.from(decoys);
      if (dl.length < 3) continue;
      const opts = shuffle([right].concat(shuffle(dl).slice(0, 3)));
      return { k: 'z12', ui: 'choice', q: `Welche Angabe passt zu ${h24}:${pad2(mi)} Uhr?`, opts, a: right,
        tip: 'Nach 12 Uhr mittags zählt die 24-Stunden-Zählung weiter (13 Uhr, 14 Uhr …). Ziehe 12 ab, dann siehst du die Stunde auf der Uhr. Dann passt auch die Tageszeit: Nachmittag oder Abend.' };
    }
    return null;
  };
  const THINGS = [['Der Film', 'beginnt', 'endet', 'dauert er'], ['Das Konzert', 'beginnt', 'endet', 'dauert es'], ['Das Fußballtraining', 'beginnt', 'endet', 'dauert es'], ['Die Wanderung', 'beginnt', 'endet', 'dauert sie'],
    ['Der Ausflug', 'beginnt', 'endet', 'dauert er'], ['Das Theaterstück', 'beginnt', 'endet', 'dauert es'], ['Der Schwimmkurs', 'beginnt', 'endet', 'dauert er']];
  const durTg = (d) => (d < 60 ? { u: 'min' } : { u: 'h', u2: 'min' });
  const durTask = (k, q, secs, tip) => {
    const tg = durTg(secs / 60), A = answerOf(secs, tg);
    return { k, ui: 'pad', q: q + ' Antwort: ' + tgText(tg), a: A.a, fields: A.fields, comma: false, show: A.show, note: tg.u2 ? noteTwo(tg) : '', tip };
  };
  GEN.zsp = function (dim, lv, s) {
    const th = s.night ? pick([THINGS[0], THINGS[1], THINGS[5]]) : pick(THINGS);
    for (let tries = 0; tries < 80; tries++) {
      const start = s.night ? 60 * ri(19, 23) + ri(0, 59) : s.round ? 60 * ri(7, 17) + pick([0, 15, 30, 45]) : 60 * ri(6, 18) + ri(0, 59);
      const dur = s.round ? pick([30, 45, 60, 90, 120, 150, 180]) : s.long ? ri(s.min || 70, s.max || 300) : ri(s.min || 25, s.max || 170);
      let end = start + dur, nextDay = false;
      if (end >= 1440) { if (!s.night) continue; end -= 1440; nextDay = true; }
      if (s.night && !nextDay) continue;
      if (end % 60 === start % 60 && !s.round && chance(0.5)) continue;
      const q = `${th[0]} ${th[1]} um ${clk(start)} und ${th[2]} um ${clk(end)}${nextDay ? ' am nächsten Tag' : ''}. Wie lange ${th[3]}?`;
      return durTask('zsp', q, dur * 60, 'Zähle von der Anfangszeit bis zur nächsten vollen Stunde, dann die vollen Stunden und zuletzt die Minuten bis zur Endzeit. 1 h = 60 min.');
    }
    return null;
  };
  const VEH = [['Der Zug', 'fährt', 'ab', 'braucht', 'kommt', 'an', 'abgefahren'], ['Der Bus', 'fährt', 'ab', 'braucht', 'kommt', 'an', 'abgefahren'], ['Das Schiff', 'legt', 'ab', 'braucht', 'kommt', 'an', 'abgelegt']];
  GEN.zen = function (dim, lv, s) {
    const v = pick(VEH);
    for (let tries = 0; tries < 60; tries++) {
      const start = s.round ? 60 * ri(6, 15) + pick([0, 15, 30, 45]) : 60 * ri(5, 16) + ri(0, 59);
      const dur = s.round ? pick([30, 45, 60, 90, 120]) : ri(s.min || 25, s.max || 200);
      const end = start + dur;
      if (end >= 1440) continue;
      const q = `${v[0]} ${v[1]} um ${clk(start)} ${v[2]} und ${v[3]} ${qc(dur * 60, 'h', 'min')}. Wann ${v[4]} er ${v[5]}? Antwort: ? : ? Uhr`.replace('er ' + v[5], v[0] === 'Das Schiff' ? 'es ' + v[5] : 'er ' + v[5]);
      const h = Math.floor(end / 60), mi = end % 60;
      return timeTask('zen', q, h, mi, 'Rechne erst die Stunden zur Abfahrtszeit dazu, dann die Minuten. Wenn die Minuten über 60 gehen, ist es eine Stunde mehr. 1 h = 60 min.', { note: 'Schreibe die Uhrzeit mit Stunde (0 bis 23) und Minute (0 bis 59).' });
    }
    return null;
  };
  GEN.zbe = function (dim, lv, s) {
    const v = pick(VEH);
    for (let tries = 0; tries < 60; tries++) {
      const end = s.round ? 60 * ri(8, 20) + pick([0, 15, 30, 45]) : 60 * ri(7, 20) + ri(0, 59);
      const dur = s.round ? pick([30, 45, 60, 90, 120]) : ri(s.min || 25, s.max || 200);
      const start = end - dur;
      if (start < 0) continue;
      const q = `${v[0]} ${v[4]} um ${clk(end)} ${v[5]}. Die Fahrt hat ${qc(dur * 60, 'h', 'min')} gedauert. Wann ist ${v[0] === 'Das Schiff' ? 'es' : 'er'} ${v[6]}? Antwort: ? : ? Uhr`;
      return timeTask('zbe', q, Math.floor(start / 60), start % 60, 'Gehe von der Ankunftszeit zurück: erst die Stunden abziehen, dann die Minuten. Wenn die Minuten nicht reichen, nimmst du eine Stunde (60 min) dazu. 1 h = 60 min.',
        { note: 'Schreibe die Uhrzeit mit Stunde (0 bis 23) und Minute (0 bis 59).' });
    }
    return null;
  };
  /* Fahrplan: erfundene Orte (keine echten Verbindungen) */
  const STOPS = ['Sonnenau', 'Eichental', 'Wiesenfeld', 'Birkenhain', 'Lindenberg', 'Marktheim', 'Rosenau', 'Fichtenbach'];
  GEN.zfp = function (dim, lv, s) {
    const n = ri(3, s.stops || 4);
    const names = shuffle(STOPS).slice(0, n);
    const offs = [0];
    for (let i = 1; i < n; i++) offs.push(offs[i - 1] + ri(s.min || 9, s.max || 38));
    const first = 60 * ri(6, 15) + pick([0, 5, 10, 15, 20, 30, 40, 45, 50]), gap = pick([20, 30, 40, 60, 90]);
    const trips = [0, 1, 2].map((k) => first + k * gap);
    const rows = names.map((nm, i) => [nm].concat(trips.map((t) => clk(t + offs[i]).replace(' Uhr', ''))));
    const head = ['Haltestelle', 'Zug A', 'Zug B', 'Zug C'];
    const k = s.kind || 'dur';
    const tr = ri(0, 2), a = ri(0, n - 2), b = ri(a + 1, n - 1);
    let task;
    if (k === 'arr') {
      task = timeTask('zfp1', `Du fährst um ${clk(trips[tr] + offs[a])} in ${names[a]} ab. Wann kommst du in ${names[b]} an? Antwort: ? : ? Uhr`, Math.floor((trips[tr] + offs[b]) / 60), (trips[tr] + offs[b]) % 60,
        'Suche in der Tabelle die Spalte mit deiner Abfahrtszeit. Gehe in dieser Spalte nach unten bis zur Zielhaltestelle und lies die Zeit ab.');
    } else if (k === 'dur') {
      task = durTask('zfp2', `Du fährst um ${clk(trips[tr] + offs[a])} in ${names[a]} ab. Wie lange dauert die Fahrt bis ${names[b]}?`, (offs[b] - offs[a]) * 60,
        'Lies in der Spalte deines Zuges die Abfahrtszeit und die Ankunftszeit ab. Zähle von der Abfahrt bis zur Ankunft. 1 h = 60 min.');
    } else { // next: nächster Zug ab Haltestelle a, wenn man zu einer Uhrzeit ankommt
      const arrive = trips[tr] + offs[a] - ri(1, Math.min(gap - 1, 25));
      const nxt = trips[tr] + offs[a];
      task = timeTask('zfp3', `Du bist um ${clk(arrive)} an der Haltestelle ${names[a]}. Um wie viel Uhr fährt der nächste Zug von dort ab? Antwort: ? : ? Uhr`, Math.floor(nxt / 60), nxt % 60,
        'Suche in der Zeile deiner Haltestelle die erste Abfahrtszeit, die nach deiner Ankunft liegt. Frühere Züge sind schon weg.');
    }
    task.table = { head, rows };
    if (k === 'next') { /* Zeilen vor der Haltestelle bleiben sichtbar (Tabelle ist vollständig) */ }
    return task;
  };
  const MONTHS = [['Januar', 31], ['März', 31], ['April', 30], ['Mai', 31], ['Juni', 30], ['Juli', 31], ['August', 31], ['September', 30], ['Oktober', 31], ['November', 30], ['Dezember', 31]];
  GEN.zmo = function (dim, lv, s) {
    const pickN = s.n || 1;
    const idx = shuffle(MONTHS.map((m, i) => i)).slice(0, pickN);
    idx.sort((a, b) => a - b);
    const names = idx.map((i) => MONTHS[i][0]);
    const total = idx.reduce((x, i) => x + MONTHS[i][1], 0);
    const list = names.length === 1 ? 'der Monat ' + names[0] : names.length === 2 ? names[0] + ' und ' + names[1] : names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1];
    const q = names.length === 1 ? `Wie viele Tage hat ${list}? Antwort: ?` : `Wie viele Tage haben ${list} zusammen? Antwort: ?`;
    return { k: 'zmo', ui: 'pad', q, a: [String(total)], fields: ['Tage'], comma: false, show: total + ' Tage', note: '',
      tip: 'Merke dir mit den Fingerknöcheln: Die Monate auf den Knöcheln haben 31 Tage, in den Tälern dazwischen 30. Beim Zusammenzählen gehst du Monat für Monat vor.' };
  };
  const WD = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  GEN.zwd = function (dim, lv, s) {
    const i = ri(0, 6), n = ri(s.min || 2, s.max || 20), fwd = chance(0.6);
    const right = WD[(((fwd ? i + n : i - n) % 7) + 7) % 7];
    const others = shuffle(WD.filter((d) => d !== right)).slice(0, 3);
    const q = `Heute ist ${WD[i]}. Welcher Wochentag ${fwd ? 'ist in' : 'war vor'} ${n} Tagen?`;
    return { k: 'zwd', ui: 'choice', q, opts: shuffle([right].concat(others)), a: right,
      tip: 'Eine Woche hat 7 Tage: Nach 7 Tagen ist wieder derselbe Wochentag. Ziehe ganze Wochen ab, dann bleibt nur noch ein kleiner Rest zum Weiterzählen.' };
  };
  GEN.zfk = function (dim, lv, s) {
    const F = [['Monate hat ein Jahr', 12, 'Monate'], ['Tage hat eine Woche', 7, 'Tage'], ['Stunden hat ein Tag', 24, 'Stunden'], ['Minuten hat eine Stunde', 60, 'Minuten'], ['Sekunden hat eine Minute', 60, 'Sekunden']];
    const f = pick(F);
    return { k: 'zfk', ui: 'pad', q: `Wie viele ${f[0]}? Antwort: ?`, a: [String(f[1])], fields: [f[2]], comma: false, show: f[1] + ' ' + f[2], note: '',
      tip: 'Denke an die Uhr, den Kalender und die Woche: Das sind feste Größen, die du schon oft gebraucht hast.' };
  };
  GEN.zwo = function (dim, lv, s) {
    const F = [['eine Viertelstunde', 15, 'Minuten'], ['eine halbe Stunde', 30, 'Minuten'], ['eine Dreiviertelstunde', 45, 'Minuten'], ['eine halbe Minute', 30, 'Sekunden']];
    const f = pick(F);
    return { k: 'zwo', ui: 'pad', q: `Wie viele ${f[2]} sind ${f[0]}? Antwort: ?`, a: [String(f[1])], fields: [f[2] === 'Minuten' ? 'min' : 's'], comma: false, show: f[1] + (f[2] === 'Minuten' ? ' min' : ' s'), note: '',
      tip: 'Eine Stunde hat 60 min, eine Minute 60 s. Ein Viertel, die Hälfte oder drei Viertel davon: Teile in gleich große Teile.' };
  };

  /* ======================= Sachsituationen (Wochenmarkt, Schulweg, Rezept …) ======================= */
  const SACH = {};
  const wares = [['Brezeln', 80, 120], ['Brötchen', 35, 70], ['Äpfel', 40, 90], ['Eier', 30, 60], ['Birnen', 50, 95], ['Zitronen', 40, 80], ['Tomaten', 30, 75]];
  const price = (lo, hi) => 5 * ri(lo / 5, hi / 5);
  const m2 = (v) => qd(v, '€', true);
  SACH.markt0 = (lv) => {
    const [nm, pr] = nameOf(), w = pick(wares), n = ri(2, 6 + lv), p = price(w[1], w[2]), cost = n * p;
    const pay = pick([5, 10, 20, 50].filter((x) => x * 100 > cost));
    if (!pay) return null;
    return { q: `${nm} kauft auf dem Wochenmarkt ${n} ${w[0]} zu je ${m2(p)}. ${cap1(pr)} zahlt mit ${nf(pay)} €. Wie viel Rückgeld bekommt ${pr}? Antwort mit Komma: ? €`, v: pay * 100 - cost, tg: { u: '€', dec: true },
      tip: 'Rechne erst aus, was alles zusammen kostet (Anzahl mal Preis). Das Rückgeld ist der Rest vom Betrag, mit dem bezahlt wird.' };
  };
  SACH.markt1 = (lv) => {
    const [nm, pr] = nameOf(), ws = shuffle(wares).slice(0, 2), n1 = ri(2, 5 + lv), n2 = ri(2, 4 + lv), p1 = price(ws[0][1], ws[0][2]), p2 = price(ws[1][1], ws[1][2]), cost = n1 * p1 + n2 * p2;
    const pay = pick([10, 20, 50, 100].filter((x) => x * 100 > cost));
    if (!pay) return null;
    return { q: `${nm} kauft auf dem Wochenmarkt ${n1} ${ws[0][0]} zu je ${m2(p1)} und ${n2} ${ws[1][0]} zu je ${m2(p2)}. ${cap1(pr)} zahlt mit ${nf(pay)} €. Wie viel Rückgeld bekommt ${pr}? Antwort mit Komma: ? €`,
      v: pay * 100 - cost, tg: { u: '€', dec: true }, tip: 'Rechne für jede Sorte Anzahl mal Preis, zähle beides zusammen und ziehe die Summe von dem Betrag ab, mit dem bezahlt wird.' };
  };
  const KG = [['Kartoffeln', 90, 220], ['Äpfel', 180, 360], ['Tomaten', 250, 480], ['Karotten', 100, 240], ['Birnen', 200, 380], ['Zwiebeln', 100, 200]];
  SACH.markt2 = (lv) => {
    const [nm, pr] = nameOf(), w = pick(KG);
    for (let t = 0; t < 40; t++) {
      const p = price(w[1], w[2]), grams = lv >= 6 ? pick([500, 1500, 2500, 750, 250, 3500, 4500]) : pick([1000, 2000, 3000, 500, 1500, 2500]);
      if ((p * grams) % 1000 !== 0) continue;
      const wt = grams % 1000 === 0 ? `${grams / 1000} kg` : grams < 1000 ? `${grams} g` : qc(grams, 'kg', 'g');
      return { q: `Auf dem Markt kostet 1 kg ${w[0]} ${m2(p)}. ${nm} kauft ${wt}. Wie viel muss ${pr} bezahlen? Antwort mit Komma: ? €`, v: (p * grams) / 1000, tg: { u: '€', dec: true },
        tip: 'Wie viele Kilogramm sind es? Rechne den Preis für ein Kilogramm entsprechend mal oder durch. 1 kg = 1000 g, ein halbes Kilogramm kostet die Hälfte.' };
    }
    return null;
  };
  const ZUT = [['Mehl', 'g', 'kg'], ['Zucker', 'g', 'kg'], ['Butter', 'g', 'kg'], ['Milch', 'ml', 'l'], ['Wasser', 'ml', 'l']];
  SACH.rezept = (lv) => {
    const [nm, pr] = nameOf(), z = pick(ZUT), n = ri(3, 4 + lv), per = z[1] === 'g' ? pick([125, 150, 200, 250, 300, 400, 500]) : pick([125, 200, 250, 300, 500, 750]);
    const dim = z[1] === 'g' ? 'gewicht' : 'hohl';
    const sing = z[0] === 'Milch' ? 'Pfannkuchenteig' : 'Kuchenteig';
    return { q: `Für einen ${sing} braucht man ${per} ${z[1]} ${z[0]}. ${nm} macht ${n} solche Teige. Wie viel ${z[0]} braucht ${pr} insgesamt? Antwort: ? ${z[2]} ? ${z[1]}`, v: per * n, tg: { u: z[2], u2: z[1] },
      tip: `Rechne mal ${n}. ${z[2] === 'kg' ? '1 kg = 1000 g' : '1 l = 1000 ml'}: Wie viele ganze ${z[2]} sind im Ergebnis enthalten? Was übrig bleibt, schreibst du in ${z[1]}.` };
  };
  SACH.weg = (lv) => {
    const [nm, pr] = nameOf(), a = pick([450, 600, 750, 800, 850, 1200, 1250, 1500, 1750]), days = pick([3, 4, 5, 6, 10]);
    const totalM = a * 2 * days;
    if (totalM % 10 !== 0) return null;
    return { q: `Der Schulweg von ${nm} ist ${a >= 1000 ? qc(a * 1000, 'km', 'm') : a + ' m'} lang. ${cap1(pr)} geht ihn an ${days} Schultagen jeweils hin und zurück. Wie weit geht ${pr} insgesamt? Antwort: ? km ? m`,
      v: totalM * 1000, tg: { u: 'km', u2: 'm' }, tip: 'Hin und zurück ist die Strecke doppelt so lang. Rechne dann mal die Zahl der Tage. Wie viele ganze Kilometer sind es (1 km = 1000 m)? Der Rest sind Meter.' };
  };
  SACH.zaun = (lv) => {
    const a = ri(6, 8 + lv * 2), b = ri(4, a - 1), ca = chance(0.4) ? pick([50, 25, 75]) : 0;
    const A = a * 1000 + ca * 10, Bv = b * 1000;
    const tgm = ca ? { u: 'm', u2: 'cm' } : { u: 'm' };
    return { q: `Ein rechteckiger Garten ist ${ca ? qc(A, 'm', 'cm') : a + ' m'} lang und ${b} m breit. Der Zaun verläuft einmal rund um den ganzen Garten. Wie lang ist der Zaun? Antwort: ${tgText(tgm)}`, v: 2 * (A + Bv), tg: tgm,
      tip: 'Ein Rechteck hat zwei lange und zwei kurze Seiten. Zähle alle vier Seiten zusammen oder rechne zweimal (Länge plus Breite).' };
  };
  SACH.gefaess = (lv) => {
    const [nm, pr] = nameOf(), per = pick([200, 250, 300, 125]), n = ri(4, 8 + lv), rest = pick([250, 500, 100, 0]);
    const tot = per * n + rest;
    if (rest === 0 || tot % 1 !== 0) return null;
    return { q: `In einem Kanister sind ${qc(tot, 'l', 'ml')} Saft. ${nm} füllt Gläser mit je ${per} ml und lässt ${rest} ml im Kanister. Wie viele Gläser füllt ${pr}? Antwort: ?`,
      v: n, plain: true, tg: null, tip: 'Ziehe erst den Rest ab, der im Kanister bleibt. Dann teilst du, wie oft ein Glas in den Rest passt. Schreibe alles in ml: 1 l = 1000 ml.', _tot: tot };
  };
  SACH.laster = (lv) => {
    const max = pick([7, 8, 10, 12]);
    // ab Stufe 7 beliebige Zehner-Kilogramm und immer ein Übertrag, darunter halbe und ganze Tonnen
    const have = max * 1000 - (lv >= 7 ? 1000 * ri(1, max - 3) + 10 * ri(6, 94) : 500 * ri(1, Math.min(7 + lv, 2 * max - 1)));
    const h = have;
    return { q: `Ein Lastwagen darf höchstens ${max} t laden. Er hat schon ${qc(h * 1000, 't', 'kg')} geladen. Wie viel darf noch dazukommen? Antwort: ? t ? kg`, v: (max * 1000 - h) * 1000, tg: { u: 't', u2: 'kg' },
      tip: '1 t = 1000 kg. Rechne am besten alles in kg oder ziehe Tonnen und Kilogramm getrennt ab und borge dir bei Bedarf eine Tonne.' };
  };
  SACH.paket = (lv) => {
    const n = ri(2, 4 + lv), each = pick([150, 200, 250, 300, 400]), book = pick([300, 350, 450, 500, 650, 800]);
    const tot = n * each + book;
    return { q: `Ein Paket wiegt ${tot >= 1000 ? qc(tot, 'kg', 'g') : tot + ' g'}. Darin sind ${n} Dosen mit je ${each} g und ein Buch. Wie schwer ist das Buch? Antwort: ? g`, v: book, tg: { u: 'g' },
      tip: 'Das Gesamtgewicht besteht aus den Dosen und dem Buch. Rechne aus, was die Dosen zusammen wiegen, und ziehe es vom Gesamtgewicht ab.' };
  };
  SACH.aufsteh = (lv) => {
    const [nm, pr] = nameOf(), c = 60 * ri(8, 9) + pick([0, 15, 30]), d1 = pick([15, 20, 25, 35, 40]), d2 = pick([10, 15, 20]);
    const start = c - d1 - d2;
    return { q: `Der Unterricht beginnt um ${clk(c)}. ${nm} braucht ${d1} min für den Schulweg und möchte ${d2} min vorher da sein. Wann muss ${pr} spätestens losgehen? Antwort: ? : ? Uhr`, v: start, clock: true,
      tip: 'Zähle die beiden Zeiten zusammen. Diese Zeit gehst du von der Unterrichtszeit zurück. Wenn die Minuten nicht reichen, nimmst du eine Stunde (60 min) dazu.' };
  };
  SACH.training = (lv) => {
    const [nm, pr] = nameOf(), d = pick([15, 20, 25, 35, 40, 45]), n = pick([5, 6, 7, 10, 12]);
    return { q: `${nm} übt jeden Tag ${d} min Klavier. Wie lange übt ${pr} an ${n} Tagen? Antwort: ? h ? min`, v: d * n * 60, tg: { u: 'h', u2: 'min' }, tip: 'Rechne Minuten mal Tage. Dann wandelst du in Stunden und Minuten um: 1 h = 60 min.' };
  };
  SACH.kino = (lv) => {
    const pk = pick([450, 500, 550, 600, 650]), pe = pick([700, 750, 800, 850, 900]), nk = ri(1, 3 + Math.floor(lv / 3)), ne = ri(1, 3);
    return { q: `Eine Kinokarte kostet ${m2(pk)} für Kinder und ${m2(pe)} für Erwachsene. Eine Familie kauft ${nk} ${nk === 1 ? 'Kinderkarte' : 'Kinderkarten'} und ${ne} ${ne === 1 ? 'Erwachsenenkarte' : 'Erwachsenenkarten'}. Wie viel bezahlt sie? Antwort mit Komma: ? €`,
      v: nk * pk + ne * pe, tg: { u: '€', dec: true }, tip: 'Rechne die Kinderkarten und die Erwachsenenkarten getrennt aus (Anzahl mal Preis) und zähle beides zusammen.' };
  };
  SACH.gewkauf = (lv) => {
    const [nm, pr] = nameOf(), n = ri(2, 4), each = pick([250, 500, 750]), extra = pick([1000, 1250, 1500, 2000, 2250, 750, 500]);
    const tot = n * each + extra;
    return { q: `${nm} kauft ${n} Packungen Reis zu je ${each} g und ${extra >= 1000 ? qc(extra, 'kg', 'g') : extra + ' g'} Kartoffeln. Wie schwer ist der Einkauf? Antwort: ? kg ? g`, v: tot, tg: { u: 'kg', u2: 'g' },
      tip: 'Rechne erst die Packungen zusammen (Anzahl mal Gewicht), dann zählst du die Kartoffeln dazu. 1 kg = 1000 g: Wie viele ganze Kilogramm sind es? Der Rest sind Gramm.' };
  };
  SACH.sparen = (lv) => {
    const [nm, pr] = nameOf(), a = price(300, 4000) * (lv > 5 ? 1 : 2) , b = pick([500, 1000, 1500, 2000]), c = price(500, 1500) * 2;
    const base = a + b - c;
    if (base <= 0) return null;
    return { q: `${nm} hat ${m2(a)} gespart. ${cap1(pr)} bekommt ${m2(b)} geschenkt und kauft ein Buch für ${m2(c)}. Wie viel Geld hat ${pr} danach? Antwort mit Komma: ? €`, v: base, tg: { u: '€', dec: true },
      tip: 'Das Geld wird erst mehr (Geschenk), dann weniger (Buch). Rechne einen Schritt nach dem anderen und schreibe das Ergebnis mit Komma.' };
  };
  SACH.diff = (lv) => {
    const up = chance(0.5), a = ri(110, 175) * 10 + 5 * 10 * ri(0, 1), d = ri(8, 45) * 10;
    return { q: `Ein Baum ist ${qc(a * 10, 'm', 'cm')} hoch. Ein zweiter Baum ist ${qc(d * 10, 'm', 'cm')} ${up ? 'höher' : 'niedriger'}. Wie hoch ist der zweite Baum? Antwort: ? m ? cm`, v: (up ? a + d : a - d) * 10, tg: { u: 'm', u2: 'cm' },
      tip: 'Bei „höher“ zählst du dazu, bei „niedriger“ ziehst du ab. 1 m = 100 cm: Rechne am besten alles in cm und wandle am Ende um.' };
  };
  SACH.wander = (lv) => {
    const a = ri(3, 9) * 1000 + pick([250, 400, 500, 650, 850]), b = ri(3, 9) * 1000 + pick([150, 350, 550, 750, 900]);
    return { q: `Eine Familie wandert am Samstag ${qc(a * 1000, 'km', 'm')} und am Sonntag ${qc(b * 1000, 'km', 'm')}. Wie weit wandert sie an beiden Tagen zusammen? Antwort: ? km ? m`, v: (a + b) * 1000, tg: { u: 'km', u2: 'm' },
      tip: 'Zähle die Strecken zusammen. 1 km = 1000 m: Wenn die Meter über 1000 kommen, ist es ein Kilometer mehr.' };
  };
  SACH.etappe = (lv) => {
    const [nm, pr] = nameOf(), tot = ri(32, 60), a = ri(10, 18) * 1000 + pick([500, 250, 750]), b = ri(8, 14) * 1000 + pick([250, 500, 750]);
    if (tot * 1000 - a - b <= 0) return null;
    return { q: `Eine Radtour ist ${tot} km lang. Am ersten Tag fährt ${nm} ${qc(a * 1000, 'km', 'm')}, am zweiten Tag ${qc(b * 1000, 'km', 'm')}. Wie viel fehlt noch bis zum Ziel? Antwort: ? km ? m`, v: (tot * 1000 - a - b) * 1000, tg: { u: 'km', u2: 'm' },
      tip: 'Zähle erst die beiden Tagesstrecken zusammen. Dann ziehst du diese Summe von der ganzen Strecke ab. 1 km = 1000 m: Wenn nötig, borge dir einen Kilometer.' };
  };
  SACH.training2 = (lv) => {
    const a = pick([10, 15, 20, 25]), b = pick([20, 25, 30, 35, 40]), c = pick([30, 35, 40, 45, 50]);
    return { q: `Beim Training wärmen sich die Kinder ${a} min auf, üben ${b} min Passspiel und spielen dann ${c} min. Wie lange dauert das Training? Antwort: ? h ? min`, v: (a + b + c) * 60, tg: { u: 'h', u2: 'min' },
      tip: 'Zähle die drei Zeiten zusammen. 1 h = 60 min: Wenn die Minuten über 60 kommen, ist es eine Stunde mehr.' };
  };
  SACH.vergleich = (lv) => {
    for (let t = 0; t < 200; t++) {
      // glaubwürdig: Die größere Flasche kostet immer mehr, der Literpreis liegt zwischen 1,40 € und 4 € und ist bei beiden fast gleich
      const w1 = pick([250, 500, 750, 1000, 1500, 2000]), w2 = pick([250, 500, 750, 1000, 1500, 2000]);
      if (w1 === w2 || Math.max(w1, w2) > 4 * Math.min(w1, w2)) continue;
      const lit = ri(140, 400), other = chance(0.25) ? lit : lit * (1 + pick([-1, 1]) * ri(5, 20) / 100);
      const p1 = 5 * Math.round(lit * w1 / 5000), p2 = 5 * Math.round(other * w2 / 5000);
      if (w1 > w2 ? p1 <= p2 : p2 <= p1) continue;
      const lhs = p1 * w2, rhs = p2 * w1; // Preis je gleiche Menge: p1/w1 gegen p2/w2
      const same = lhs === rhs, near = Math.abs(lhs - rhs) / Math.min(lhs, rhs);
      if (!same && (near < 0.04 || near > 0.25)) continue;
      // der Preis der gemeinsamen Menge (250, 500, 750 oder 1000 ml) muss in ganzen Cent aufgehen
      const part = (a, b) => (b ? part(b, a % b) : a), g = part(w1, w2);
      if ((p1 * g) % w1 || (p2 * g) % w2) continue;
      const lw = (w) => (w >= 1000 ? qc(w, 'l', 'ml') : w + ' ml');
      return { q: `Saft: Eine Flasche mit ${lw(w1)} kostet ${m2(p1)}. Eine andere Flasche mit ${lw(w2)} kostet ${m2(p2)}. Welche Flasche ist für dieselbe Menge Saft günstiger?`,
        choice: ['Die erste Flasche', 'Die zweite Flasche', 'Beide kosten für dieselbe Menge gleich viel'], right: same ? 2 : lhs < rhs ? 0 : 1,
        tip: 'Vergleiche den Preis für dieselbe Menge. Suche dafür eine Menge, die in beide Flaschen genau hineinpasst, und rechne aus, was sie bei jeder Flasche kostet.' };
    }
    return null;
  };
  SACH.markt3 = (lv) => {
    const [nm, pr] = nameOf(), w = pick(KG), p = price(w[1], w[2]), grams = pick([500, 1500, 2500, 750, 250, 3500]), br = pick([40, 50, 60, 70, 80, 90]), nb = ri(3, 8);
    if ((p * grams) % 1000 !== 0) return null;
    const cost = (p * grams) / 1000 + nb * br, pay = pick([10, 20, 50].filter((x) => x * 100 > cost));
    if (!pay) return null;
    const wt = grams < 1000 ? `${grams} g` : qc(grams, 'kg', 'g');
    return { q: `Auf dem Markt kostet 1 kg ${w[0]} ${m2(p)} und ein Brötchen ${m2(br)}. ${nm} kauft ${wt} ${w[0]} und ${nb} Brötchen. ${cap1(pr)} zahlt mit ${nf(pay)} €. Wie viel Rückgeld bekommt ${pr}? Antwort mit Komma: ? €`,
      v: pay * 100 - cost, tg: { u: '€', dec: true }, tip: 'Rechne zuerst den Preis für die Ware, die nach Gewicht verkauft wird, dann den Preis für die Brötchen. Zähle beides zusammen und ziehe es von dem Betrag ab, mit dem bezahlt wird.' };
  };
  SACH.ausflug = (lv) => {
    const [nm] = nameOf(), start = 60 * ri(7, 9) + pick([0, 15, 30, 45]), fahrt = pick([35, 45, 50, 70, 80, 95]), stay = pick([90, 120, 150, 180, 210]);
    const end = start + 2 * fahrt + stay;
    if (end >= 1440) return null;
    return { q: `Eine Klasse fährt um ${clk(start)} zu einem Ausflug. Die Hinfahrt dauert ${qc(fahrt * 60, 'h', 'min')}. Die Klasse bleibt ${qc(stay * 60, 'h', 'min')} am Ziel. Die Rückfahrt dauert genauso lange wie die Hinfahrt. Wann ist die Klasse wieder zurück? Antwort: ? : ? Uhr`,
      v: end, clock: true, tip: 'Zähle alle Zeiten zusammen: Hinfahrt, Aufenthalt und Rückfahrt. Gehe von der Abfahrtszeit aus Schritt für Schritt weiter. 1 h = 60 min.' };
  };
  SACH.zeitplan = (lv) => {
    const a = pick([20, 25, 30, 35, 40]), b = pick([15, 20, 25, 45]), c = pick([30, 35, 40, 50]);
    const start = 60 * ri(14, 16) + pick([0, 15, 30]);
    const end = start + a + b + c;
    return { q: `Der Spielenachmittag beginnt um ${clk(start)}. Zuerst wird ${a} min gebastelt, dann ${b} min gespielt und zum Schluss ${c} min gesungen. Wann ist der Nachmittag zu Ende? Antwort: ? : ? Uhr`, v: end, clock: true,
      tip: 'Zähle die drei Zeiten zusammen und rechne sie zur Anfangszeit dazu. 1 h = 60 min: Wenn die Minuten über 60 gehen, ist es eine Stunde mehr.' };
  };
  G.SACH_STEPS = { diff: 1, wander: 1, training: 1, laster: 1, rezept: 1, training2: 1, weg: 2, paket: 2, markt0: 2, sparen: 2, zaun: 2, aufsteh: 2, gewkauf: 2, etappe: 2, markt2: 2, kino: 3, markt1: 3, gefaess: 3, zeitplan: 3, ausflug: 3, markt3: 4, vergleich: 4 };
  G.SACH_IDS = Object.keys(SACH);
  GEN.sach = function (dim, lv, s) {
    const f = SACH[s.tpl];
    if (!f) throw new Error('unbekannte Vorlage ' + s.tpl);
    const r = f(lv);
    if (!r) return null;
    if (r.choice) return { k: 's:vergleich', ui: 'choice', q: r.q, opts: r.choice, a: r.choice[r.right], tip: r.tip };
    if (r.clock) { const t = timeTask('s:' + s.tpl, r.q, Math.floor(r.v / 60), r.v % 60, r.tip, { note: 'Schreibe die Uhrzeit mit Stunde (0 bis 23) und Minute (0 bis 59).' }); return t; }
    if (r.plain) return { k: 's:' + s.tpl, ui: 'pad', q: r.q, a: [String(r.v)], fields: [''], comma: false, show: String(r.v), tip: r.tip, note: '' };
    const A = answerOf(r.v, r.tg);
    return { k: 's:' + s.tpl, ui: 'pad', q: r.q, a: A.a, fields: A.fields, comma: A.comma, show: A.show, tip: r.tip, note: r.tg.u2 ? noteTwo(r.tg) : '' };
  };

  /* ======================= Stufen: welche Arten in welcher Stufe (Gewichte in den Listen) ======================= */
  const W = (f, spec, w) => [f, spec, w];
  const LV = {};
  LV.grgeld = [
    [W('conv', { sh: 'c>l', mode: 'round', hi: 9 }, 3), W('conv', { sh: 'l>c', mode: 'round', hi: 9 }, 3), W('coins', { max: 100, k: 3 }, 2)],
    [W('conv', { sh: 'c>l', mode: 'tens', hi: 20 }, 2), W('conv', { sh: 'l>c', mode: 'tens', hi: 20 }, 2), W('conv', { sh: 'c>d', mode: 'round', hi: 20 }, 3), W('cmp', { mode: 'tens', hi: 9, near: false }, 1), W('coins', { max: 200, k: 4 }, 1)],
    [W('conv', { sh: 'c>d', mode: 'tens', hi: 30 }, 2), W('conv', { sh: 'd>l', mode: 'tens', hi: 30 }, 2), W('conv', { sh: 'l>d', mode: 'tens', hi: 50 }, 2), W('conv', { sh: 'd>c', mode: 'tens', hi: 30 }, 1), W('coins', { max: 500, k: 4, notes: true }, 1), W('cmp', { mode: 'any', hi: 30 }, 1)],
    [W('sum', { terms: 2, op: 'add', fmt: 'd', mode: 'tens', hi: 15, carry: 'any' }, 3), W('sum', { terms: 2, op: 'sub', fmt: 'd', mode: 'tens', hi: 15, carry: 'any' }, 2), W('sach', { tpl: 'markt0' }, 2), W('sort', { n: 3, mode: 'any', hi: 20 }, 1), W('conv', { sh: 'c>d', mode: 'any', hi: 99 }, 1)],
    [W('sum', { terms: 2, op: 'any', fmt: 'd', mode: 'any', hi: 60, carry: 'yes' }, 2), W('sach', { tpl: 'markt0' }, 2), W('mul', { fmt: 'd', mode: 'any', hi: 30, n: 6 }, 2), W('sort', { n: 4, mode: 'any', hi: 20, near: true }, 1), W('cmp', { mode: 'any', hi: 60, near: true }, 1)],
    [W('mul', { fmt: 'd', mode: 'any', hi: 40, n: 9 }, 2), W('mul', { fmt: 'd', mode: 'any', hi: 30, n: 9, div: true }, 2), W('sum', { terms: 3, op: 'any', fmt: 'd', mode: 'any', hi: 40, carry: 'any' }, 2), W('sach', { tpl: 'markt1' }, 2), W('cnt', { n: 8 }, 1)],
    [W('cnt', { n: 9, big: true }, 2), W('mul', { fmt: 'd', mode: 'any', hi: 60, n: 10, div: true }, 1), W('mix', { mode: 'any', hi: 30, n: 6 }, 2), W('sach', { tpl: 'markt1' }, 2), W('sach', { tpl: 'kino' }, 1)],
    [W('mix', { mode: 'any', hi: 60, n: 9, two: true }, 3), W('cnt', { n: 12, big: true }, 1), W('sach', { tpl: 'sparen' }, 2), W('sach', { tpl: 'kino' }, 2), W('mul', { fmt: 'd', mode: 'any', hi: 99, n: 10, div: true }, 1)],
  ];
  LV.grlaenge = [
    [W('est', { tier: 1 }, 3), W('conv', { sh: 'h>l', hi: 9, hop: 1 }, 2), W('conv', { sh: 'c>l', mode: 'round', hi: 9, pairs: ['m/cm', 'cm/mm'] }, 2)],
    [W('est', { tier: 2 }, 1), W('conv', { sh: 'c>l', mode: 'tens', hi: 20, pairs: ['m/cm', 'cm/mm', 'dm/cm'] }, 2), W('conv', { sh: 'l>c', mode: 'tens', hi: 20, pairs: ['m/cm', 'cm/mm', 'dm/cm'] }, 2), W('conv', { sh: 'c>d', mode: 'round', hi: 9, pairs: ['m/cm'] }, 1), W('conv', { sh: 'f>l' }, 1)],
    [W('conv', { sh: 'c>d', mode: 'any', hi: 9, pairs: ['m/cm', 'cm/mm'] }, 2), W('conv', { sh: 'd>l', mode: 'any', hi: 9, pairs: ['m/cm', 'cm/mm'] }, 2), W('conv', { sh: 'l>d', mode: 'tens', hi: 9, pairs: ['m/cm'] }, 2), W('cmp', { mode: 'tens', hi: 9, pairs: ['m/cm'] }, 1), W('conv', { sh: 'l>h', hi: 9, hop: 2 }, 1), W('est', { tier: 3 }, 1)],
    [W('sum', { terms: 2, op: 'add', fmt: 'c', mode: 'tens', hi: 9, carry: 'no', tg: 'two', pairs: ['m/cm'] }, 2), W('conv', { sh: 'c>d', mode: 'any', hi: 20, pairs: ['m/cm'] }, 1), W('conv', { sh: 'd>c', mode: 'any', hi: 20, pairs: ['m/cm'] }, 1), W('cmp', { mode: 'any', hi: 20, pairs: ['m/cm', 'km/m'] }, 1), W('sort', { n: 3, mode: 'tens', hi: 9, pairs: ['m/cm'] }, 1), W('conv', { sh: 'f>l' }, 1)],
    [W('sum', { terms: 2, op: 'any', fmt: 'c', mode: 'any', hi: 20, carry: 'yes', tg: 'two', pairs: ['m/cm', 'km/m'] }, 2), W('sum', { terms: 2, op: 'add', fmt: 'cd', mode: 'tens', hi: 9, tg: 'dec', pairs: ['m/cm'] }, 1), W('sort', { n: 4, mode: 'any', hi: 9, near: true, pairs: ['m/cm', 'km/m'] }, 1), W('cmpx', { mode: 'tens', hi: 9, pairs: ['m/cm'] }, 1), W('sum', { terms: 2, op: 'sub', fmt: 'cd', mode: 'any', hi: 20, tg: 'dec', pairs: ['m/cm'] }, 1), W('cnt', { n: 8 }, 1)],
    [W('mul', { fmt: 'c', mode: 'tens', hi: 20, n: 9, pairs: ['m/cm', 'km/m'] }, 2), W('mul', { fmt: 'c', mode: 'tens', hi: 20, n: 9, div: true, pairs: ['m/cm', 'km/m'] }, 2), W('sum', { terms: 3, op: 'any', fmt: 'c', mode: 'any', hi: 20, tg: 'two', pairs: ['m/cm', 'km/m'] }, 1), W('cnt', { n: 12 }, 1), W('sach', { tpl: 'diff' }, 1), W('sach', { tpl: 'wander' }, 1)],
    [W('mix', { mode: 'tens', hi: 20, n: 6, pairs: ['m/cm', 'km/m'] }, 2), W('sum', { terms: 2, op: 'sub', fmt: 'mix', mode: 'any', hi: 99, tg: 'two', carry: 'yes', pairs: ['km/m', 'm/cm'] }, 2), W('sach', { tpl: 'etappe' }, 2), W('sach', { tpl: 'zaun' }, 1), W('cmpx', { mode: 'any', hi: 20, pairs: ['m/cm', 'km/m'] }, 1)],
    [W('mix', { mode: 'any', hi: 40, n: 9, two: true, pairs: ['m/cm', 'km/m'] }, 2), W('sach', { tpl: 'etappe' }, 2), W('sach', { tpl: 'zaun' }, 1), W('cmpx', { mode: 'any', hi: 40, pairs: ['m/cm', 'km/m'] }, 1), W('mul', { fmt: 'd', mode: 'any', hi: 40, n: 10, div: true, pairs: ['m/cm', 'km/m'] }, 2)],
  ];
  LV.grgewicht = [
    [W('est', { tier: 1 }, 3), W('conv', { sh: 'h>l', hi: 9, hop: 1 }, 2), W('conv', { sh: 'c>l', mode: 'round', hi: 5, pairs: ['kg/g'] }, 2)],
    [W('est', { tier: 2 }, 1), W('conv', { sh: 'c>l', mode: 'half', hi: 9, pairs: ['kg/g'] }, 2), W('conv', { sh: 'l>c', mode: 'half', hi: 9, pairs: ['kg/g'] }, 2), W('conv', { sh: 'h>l', hi: 9, hop: 1 }, 1), W('conv', { sh: 'f>l' }, 1)],
    [W('conv', { sh: 'c>l', mode: 'tens', hi: 9, pairs: ['kg/g'] }, 2), W('conv', { sh: 'f>l' }, 1), W('conv', { sh: 'l>c', mode: 'tens', hi: 9, pairs: ['kg/g'] }, 2), W('cmp', { mode: 'tens', hi: 9, pairs: ['kg/g'] }, 1), W('conv', { sh: 'l>h', hi: 9, hop: 1 }, 1), W('est', { tier: 3 }, 1)],
    [W('sum', { terms: 2, op: 'add', fmt: 'c', mode: 'half', hi: 9, carry: 'no', tg: 'two', pairs: ['kg/g'] }, 2), W('conv', { sh: 'l>c', mode: 'any', hi: 20, pairs: ['kg/g', 't/kg'] }, 1), W('conv', { sh: 'c>l', mode: 'any', hi: 20, pairs: ['kg/g', 't/kg'] }, 1), W('cmp', { mode: 'any', hi: 20, pairs: ['kg/g'] }, 1), W('sort', { n: 3, mode: 'tens', hi: 9, pairs: ['kg/g'] }, 1), W('conv', { sh: 'f>l' }, 1)],
    [W('sum', { terms: 2, op: 'any', fmt: 'c', mode: 'any', hi: 20, carry: 'yes', tg: 'two', pairs: ['kg/g', 't/kg'] }, 2), W('sum', { terms: 2, op: 'add', fmt: 'c', mode: 'tens', hi: 9, tg: 'two', pairs: ['kg/g'] }, 1), W('sort', { n: 4, mode: 'any', hi: 9, near: true, pairs: ['kg/g', 't/kg'] }, 1), W('cmpx', { mode: 'tens', hi: 9, pairs: ['kg/g'] }, 1), W('sum', { terms: 2, op: 'sub', fmt: 'c', mode: 'any', hi: 20, tg: 'two', pairs: ['kg/g'] }, 1), W('cnt', { n: 8 }, 1)],
    [W('mul', { fmt: 'c', mode: 'half', hi: 20, n: 9, pairs: ['kg/g', 't/kg'] }, 2), W('mul', { fmt: 'c', mode: 'half', hi: 20, n: 9, div: true, pairs: ['kg/g', 't/kg'] }, 2), W('sum', { terms: 3, op: 'any', fmt: 'c', mode: 'any', hi: 20, tg: 'two', pairs: ['kg/g', 't/kg'] }, 1), W('cnt', { n: 12 }, 1), W('sach', { tpl: 'gewkauf' }, 1), W('sach', { tpl: 'paket' }, 1)],
    [W('mix', { mode: 'half', hi: 20, n: 6, pairs: ['kg/g', 't/kg'] }, 2), W('sum', { terms: 2, op: 'sub', fmt: 'mix', mode: 'any', hi: 99, tg: 'two', carry: 'yes', pairs: ['kg/g', 't/kg'] }, 2), W('sach', { tpl: 'laster' }, 2), W('sach', { tpl: 'paket' }, 1), W('cmpx', { mode: 'any', hi: 20, pairs: ['kg/g', 't/kg'] }, 1)],
    [W('mix', { mode: 'any', hi: 40, n: 9, two: true, pairs: ['kg/g', 't/kg'] }, 2), W('sach', { tpl: 'laster' }, 1), W('sach', { tpl: 'gewkauf' }, 2), W('sach', { tpl: 'paket' }, 1), W('cmpx', { mode: 'any', hi: 40, pairs: ['kg/g', 't/kg'] }, 1), W('mul', { fmt: 'c', mode: 'any', hi: 40, n: 10, div: true, pairs: ['kg/g', 't/kg'] }, 2)],
  ];
  LV.grhohl = [
    [W('est', { tier: 1 }, 3), W('conv', { sh: 'h>l', hi: 9, hop: 1 }, 2), W('conv', { sh: 'c>l', mode: 'round', hi: 5, pairs: ['l/ml'] }, 2)],
    [W('est', { tier: 2 }, 1), W('conv', { sh: 'c>l', mode: 'half', hi: 9, pairs: ['l/ml'] }, 2), W('conv', { sh: 'l>c', mode: 'half', hi: 9, pairs: ['l/ml'] }, 2), W('conv', { sh: 'h>l', hi: 9, hop: 1 }, 1), W('conv', { sh: 'f>l' }, 2)],
    [W('conv', { sh: 'c>l', mode: 'tens', hi: 9, pairs: ['l/ml'] }, 2), W('conv', { sh: 'f>l' }, 1), W('conv', { sh: 'l>c', mode: 'tens', hi: 9, pairs: ['l/ml'] }, 2), W('cmp', { mode: 'tens', hi: 9, pairs: ['l/ml'] }, 1), W('conv', { sh: 'l>h', hi: 9, hop: 1 }, 1), W('est', { tier: 3 }, 1)],
    [W('sum', { terms: 2, op: 'add', fmt: 'c', mode: 'half', hi: 9, carry: 'no', tg: 'two', pairs: ['l/ml'] }, 2), W('conv', { sh: 'l>c', mode: 'any', hi: 20, pairs: ['l/ml'] }, 2), W('conv', { sh: 'c>l', mode: 'any', hi: 20, pairs: ['l/ml'] }, 1), W('cmp', { mode: 'any', hi: 20, pairs: ['l/ml'] }, 1), W('sort', { n: 3, mode: 'tens', hi: 9, pairs: ['l/ml'] }, 1), W('conv', { sh: 'f>l' }, 1)],
    [W('sum', { terms: 2, op: 'any', fmt: 'c', mode: 'any', hi: 20, carry: 'yes', tg: 'two', pairs: ['l/ml'] }, 2), W('sum', { terms: 2, op: 'add', fmt: 'c', mode: 'tens', hi: 9, tg: 'two', pairs: ['l/ml'] }, 1), W('sort', { n: 4, mode: 'any', hi: 9, near: true, pairs: ['l/ml'] }, 1), W('cmpx', { mode: 'tens', hi: 9, pairs: ['l/ml'] }, 1), W('sum', { terms: 2, op: 'sub', fmt: 'c', mode: 'any', hi: 20, tg: 'two', pairs: ['l/ml'] }, 1), W('cnt', { n: 8 }, 1)],
    [W('mul', { fmt: 'c', mode: 'half', hi: 20, n: 9, pairs: ['l/ml'] }, 2), W('mul', { fmt: 'c', mode: 'half', hi: 20, n: 9, div: true, pairs: ['l/ml'] }, 2), W('sum', { terms: 3, op: 'any', fmt: 'c', mode: 'any', hi: 20, tg: 'two', pairs: ['l/ml'] }, 1), W('cnt', { n: 12 }, 2), W('sach', { tpl: 'rezept' }, 1)],
    [W('mix', { mode: 'half', hi: 20, n: 6, pairs: ['l/ml'] }, 2), W('sum', { terms: 2, op: 'sub', fmt: 'mix', mode: 'any', hi: 99, tg: 'two', carry: 'yes', pairs: ['l/ml'] }, 2), W('sach', { tpl: 'gefaess' }, 2), W('sach', { tpl: 'rezept' }, 1), W('cmpx', { mode: 'any', hi: 20, pairs: ['l/ml'] }, 1)],
    [W('mix', { mode: 'any', hi: 40, n: 9, two: true, pairs: ['l/ml'] }, 2), W('sach', { tpl: 'gefaess' }, 2), W('sach', { tpl: 'rezept' }, 1), W('cnt', { n: 20 }, 1), W('cmpx', { mode: 'any', hi: 40, pairs: ['l/ml'] }, 1), W('mul', { fmt: 'c', mode: 'any', hi: 40, n: 10, div: true, pairs: ['l/ml'] }, 1)],
  ];
  LV.grzeit = [
    [W('zfk', {}, 2), W('est', { tier: 1 }, 2), W('conv', { sh: 'h>l', hi: 9, hop: 1 }, 2), W('zwo', {}, 1)],
    [W('conv', { sh: 'c>l', mode: 'half', hi: 4, pairs: ['h/min'] }, 2), W('conv', { sh: 'l>c', mode: 'half', hi: 4, pairs: ['h/min'] }, 2), W('z24', { dp: ['vormittags', 'nachmittags'], round: true }, 2), W('conv', { sh: 'c>l', mode: 'any', hi: 3, pairs: ['Wochen/Tage', 'Tage/h'] }, 1)],
    [W('sum', { terms: 2, op: 'add', fmt: 'c', mode: 'tens', hi: 3, carry: 'no', tg: 'two', pairs: ['h/min'] }, 2), W('z24', { round: true }, 2), W('conv', { sh: 'l>c', mode: 'tens', hi: 4, pairs: ['h/min', 'min/s'] }, 1), W('zmo', { n: 1 }, 1), W('est', { tier: 2 }, 1), W('zwd', { min: 9, max: 20 }, 1)],
    [W('zsp', { round: true }, 2), W('zen', { round: true }, 2), W('sum', { terms: 2, op: 'add', fmt: 'c', mode: 'tens', hi: 3, carry: 'yes', tg: 'two', pairs: ['h/min', 'min/s'] }, 1), W('zwd', { min: 15, max: 40 }, 1), W('conv', { sh: 'f>l' }, 1)],
    [W('zsp', { min: 25, max: 170 }, 2), W('zen', { min: 25, max: 170 }, 1), W('zbe', { min: 25, max: 170 }, 1), W('z12', { round: true }, 1), W('sum', { terms: 2, op: 'sub', fmt: 'c', mode: 'tens', hi: 5, tg: 'two', pairs: ['h/min'] }, 1), W('zmo', { n: 2 }, 1)],
    [W('zfp', { kind: 'arr', stops: 4 }, 2), W('zsp', { min: 40, max: 230, long: true }, 1), W('zbe', { min: 40, max: 220 }, 1), W('sum', { terms: 3, op: 'any', fmt: 'c', mode: 'any', hi: 4, tg: 'two', pairs: ['h/min'] }, 1), W('mul', { fmt: 'c', mode: 'tens', hi: 3, n: 6, pairs: ['h/min'] }, 1), W('z12', { round: false }, 1)],
    [W('zfp', { kind: 'dur', stops: 5 }, 2), W('mul', { fmt: 'c', mode: 'any', hi: 4, n: 9, pairs: ['h/min', 'min/s'] }, 1), W('mul', { fmt: 'c', mode: 'any', hi: 4, n: 9, div: true, pairs: ['h/min', 'min/s'] }, 1), W('zen', { min: 60, max: 280 }, 1), W('zmo', { n: 3 }, 1)],
    [W('zfp', { kind: 'next', stops: 5 }, 1), W('zfp', { kind: 'dur', stops: 6, min: 14, max: 49 }, 1), W('zsp', { night: true, min: 60, max: 300 }, 1), W('sach', { tpl: 'aufsteh' }, 2), W('sach', { tpl: 'ausflug' }, 1), W('sach', { tpl: 'training' }, 1)],
  ];
  LV.grsach = [
    [W('sach', { tpl: 'diff' }, 2), W('sach', { tpl: 'wander' }, 2), W('sach', { tpl: 'training' }, 2), W('sach', { tpl: 'laster' }, 1)],
    [W('sach', { tpl: 'rezept' }, 2), W('sach', { tpl: 'training2' }, 2), W('sach', { tpl: 'weg' }, 2), W('sach', { tpl: 'laster' }, 1), W('sach', { tpl: 'wander' }, 1)],
    [W('sach', { tpl: 'markt0' }, 2), W('sach', { tpl: 'sparen' }, 2), W('sach', { tpl: 'zaun' }, 2), W('sach', { tpl: 'paket' }, 1), W('sach', { tpl: 'weg' }, 1)],
    [W('sach', { tpl: 'gewkauf' }, 2), W('sach', { tpl: 'etappe' }, 2), W('sach', { tpl: 'aufsteh' }, 2), W('sach', { tpl: 'markt2' }, 1), W('sach', { tpl: 'markt0' }, 1)],
    [W('sach', { tpl: 'kino' }, 2), W('sach', { tpl: 'markt1' }, 2), W('sach', { tpl: 'zeitplan' }, 2), W('sach', { tpl: 'markt2' }, 1), W('sach', { tpl: 'etappe' }, 1)],
    [W('sach', { tpl: 'markt1' }, 2), W('sach', { tpl: 'gefaess' }, 2), W('sach', { tpl: 'ausflug' }, 2), W('sach', { tpl: 'kino' }, 1), W('sach', { tpl: 'zeitplan' }, 1)],
    [W('sach', { tpl: 'markt3' }, 2), W('sach', { tpl: 'ausflug' }, 2), W('sach', { tpl: 'gefaess' }, 1), W('sach', { tpl: 'vergleich' }, 2), W('sach', { tpl: 'markt1' }, 1)],
    [W('sach', { tpl: 'markt3' }, 3), W('sach', { tpl: 'vergleich' }, 3), W('sach', { tpl: 'ausflug' }, 2), W('sach', { tpl: 'gefaess' }, 1)],
  ];
  const SKDIM = { grgeld: 'geld', grlaenge: 'laenge', grgewicht: 'gewicht', grhohl: 'hohl', grzeit: 'zeit', grsach: 'sach' };

  const SKILLS = [
    { id: 'grgeld', title: 'Geld', icon: '💶', levels: ['Münzen und glatte Beträge, Euro und Cent umwandeln', 'Cent und Euro mit beliebigen Beträgen, erste Kommaschreibweise (3 € 40 ct = 3,40 €)', 'Kommaschreibweise in beide Richtungen, Beträge vergleichen, Münzen und Scheine',
      'Beträge addieren und subtrahieren, Rückgeld', 'Rechnen mit Euro und Cent mit Übertrag, Anzahl mal Preis, Beträge ordnen', 'Malnehmen und Teilen mit Geld, drei Posten, Einkauf mit zwei Waren', 'Wie viele kann man kaufen, mehrere Rechenschritte, Einkauf mit Rückgeld', 'mehrschrittige Aufgaben: Klammerfreie Rechnungen mit Mal und Minus, Kino, Sparen'] },
    { id: 'grlaenge', title: 'Längen', icon: '📐', levels: ['Einheit zuordnen (mm, cm, m, km), m in cm und km in m umwandeln', 'm und cm, cm und mm umwandeln, ein halber Meter', 'Kommaschreibweise (1,25 m = 1 m 25 cm), Längen vergleichen', 'Längen addieren, km und m, Viertelkilometer, ordnen',
      'Längen mit Übertrag addieren und subtrahieren, Komma, vier Längen ordnen', 'Malnehmen und Teilen mit Längen, drei Längen, Schritte zählen, Strecken', 'mehrschrittige Rechnungen, km und m mit Übertrag, Radtour', 'Rechnungen mit Mal und Minus, Zaunlänge, Vergleiche mit Termen'] },
    { id: 'grgewicht', title: 'Gewichte', icon: '🧺', levels: ['Einheit zuordnen (g, kg, t), kg in g umwandeln', 'kg und g, halbe und Viertel-Kilogramm', 'gemischte Angaben (2 kg 500 g) und ½ kg, Gewichte vergleichen', 'Gewichte addieren, Tonnen und Kilogramm, ordnen',
      'Gewichte mit Übertrag addieren und subtrahieren, vier Gewichte ordnen', 'Malnehmen und Teilen mit Gewichten, Pakete, Einkauf', 'mehrschrittige Rechnungen, t und kg mit Übertrag, Lastwagen', 'Rechnungen mit Mal und Minus, Einkauf, Vergleiche mit Termen'] },
    { id: 'grhohl', title: 'Hohlmaße', icon: '🥛', levels: ['Einheit zuordnen (ml, l), l in ml umwandeln', 'l und ml, ein halber Liter, ein Viertelliter', 'gemischte Angaben (1 l 500 ml) und ½ l, Hohlmaße vergleichen', 'Hohlmaße addieren, ein Dreiviertelliter, ordnen',
      'Hohlmaße mit Übertrag addieren und subtrahieren, vier Mengen ordnen', 'Malnehmen und Teilen mit Hohlmaßen, Becher füllen, Rezept', 'mehrschrittige Rechnungen, Kanister und Gläser', 'Rechnungen mit Mal und Minus, Vergleiche mit Termen'] },
    { id: 'grzeit', title: 'Zeit', icon: '⏱️', levels: ['Tage, Stunden, Minuten, Sekunden: feste Zusammenhänge und Umwandeln', 'h und min umwandeln, Uhrzeiten in 24-Stunden-Zählung (volle Viertel)', 'Zeitspannen addieren, Uhrzeiten, Monate und Wochentage',
      'Zeitspanne zwischen zwei Uhrzeiten, Endzeit, Viertelstunde', 'Anfang, Ende und Dauer beliebiger Minuten, 12- und 24-Stunden-Angaben', 'Fahrplan lesen (Ankunft), drei Zeiten addieren, Zeitspannen malnehmen', 'Fahrplan: Dauer der Fahrt, Zeit teilen, Monate zusammenzählen', 'Fahrplan: nächster Zug, Fahrten über Mitternacht, Zeitpläne'] },
    { id: 'grsach', title: 'Sachaufgaben', icon: '🛍️', levels: ['kurze Sachaufgaben mit Längen, Zutaten und Rückgeld', 'Schulweg, Üben, Wanderung', 'Sparen, Kino, Lastwagen, Zaun', 'Wochenmarkt mit zwei Waren, Paket, Einkauf, Zeitplan',
      'Preis für ein Gewicht, Radtour, Kanister, mehrere Karten', 'mehrere Größen, Preis für Teile von Kilogramm, Zeitplan', 'Preise vergleichen, mehrere Schritte', 'Vergleiche mit gleicher Menge, mehrere Größen gemischt'] },
  ];
  G.SKILLS = SKILLS;
  SKILLS.forEach((s) => { s.gen = (lv) => G.gen(s.id, lv); s.solve = (t) => G.solve(t); }); // Pflichtfelder wie im Dojo und im Zeppelin
  G.byId = (id) => SKILLS.find((s) => s.id === id);
  G.ids = SKILLS.map((s) => s.id);
  G.LV = LV;

  /* ======================= Aufbau einer Aufgabe ======================= */
  const PAYLOAD_KEYS = ['k', 'ui', 'q', 'a', 'tip', 'fields', 'comma', 'opts', 'items', 'cmp', 'table', 'note', 'show', 'rng', 'asc'];
  function finish(skill, lv, payload) {
    const t = { skill, lv, key: skill };
    const content = {};
    PAYLOAD_KEYS.forEach((k) => { if (payload[k] !== undefined) content[k] = payload[k]; });
    if (content.note === '') delete content.note;
    t.k = content.k;
    t.p = { lv, t: content };
    Object.assign(t, JSON.parse(JSON.stringify(content)));
    return t;
  }
  /** Aufgabe wieder aufbauen: p ist vollständig (Wiederholung von gestern) */
  G.build = (skill, k, p) => {
    if (!p || !p.t || typeof p.t !== 'object') throw new Error('Parameter fehlen');
    const lv = Math.max(1, Math.min(8, Math.round(p.lv || 1)));
    const t = { skill, lv, key: skill, k };
    Object.assign(t, JSON.parse(JSON.stringify(p.t)));
    t.p = p;
    t.k = k;
    return t;
  };
  /** Verrät der Tipp die Antwort? (Antwortzahlen ab zwei Stellen als eigenes Wort im Tipp) */
  function tipLeaks(t) {
    const tipNums = (String(t.tip).replace(/(\d)[.\u202F](?=\d{3}\b)/g, '$1').match(/\d+(?:,\d+)?/g) || []);
    if (t.ui === 'pad') return t.a.some((x) => x.replace(/,0+$/, '').length >= 2 && tipNums.indexOf(x) >= 0);
    if (t.ui === 'choice') {
      const tip = String(t.tip), ans = String(t.a);
      if (tip.indexOf(ans) >= 0) return true;
      // Zahl mit Einheit als ganzes Wort: „2 m hoch“ verrät „2 m“, aber „2 mm“ nicht
      const m = /^(\S+) (\S+)$/.exec(ans);
      if (m && new RegExp('(^|[^\\d,])' + m[1].replace(/[.,\u202F]/g, '\\$&') + ' ' + m[2].replace(/[€]/g, '\\$&') + '(?![A-Za-zÄÖÜäöüß€])').test(tip)) return true;
      if (/^[\d,\u202F]+ (s|min|h|Tage|Wochen)$/.test(ans)) {
        // Zeitangaben auch als Wort („eine Sekunde“, „Minuten“, „Stunde“) nicht im Tipp
        const w = { s: /Sekunde/, min: /Minute|Viertelstunde/, h: /Stunde/, Tage: /Tag/, Wochen: /Woche/ }[ans.split(' ')[1]];
        if (w && w.test(tip)) return true;
      }
    }
    return false;
  }
  function weighted(list) {
    const tot = list.reduce((x, e) => x + e[2], 0);
    let r = Math.random() * tot;
    for (const e of list) { r -= e[2]; if (r <= 0) return e; }
    return list[list.length - 1];
  }
  G.gen = function (skill, lv) {
    lv = Math.max(1, Math.min(8, Math.round(lv)));
    const list = LV[skill][lv - 1], dim = SKDIM[skill];
    for (let tries = 0; tries < 200; tries++) {
      const [f, spec] = weighted(list);
      let pl = null;
      try { pl = GEN[f](dim, lv, spec); } catch (e) { pl = null; }
      if (!pl) continue;
      if (lv >= 7 && pl.k === 'rx' && / [·:+−] /.test(pl.q)) pl.note = ((pl.note || '') + ' Papier und Stift helfen dir hier.').trim(); // lange Rechnungen
      const t = finish(skill, lv, pl);
      if (tipLeaks(t)) continue;
      if (G.lint(t).length) continue;
      return t;
    }
    throw new Error('Keine Aufgabe erzeugt: ' + skill + lv);
  };

  /* ======================= Prüfen der Antwort ======================= */
  /** Eingabe des Zahlenblocks → kanonische Zeichenkette ohne führende/hintere Nullen („03,50“ → „3,5“; „3,“ → „3“); sonst null */
  function normNum(s) {
    const m = /^(\d+)(?:,(\d*))?$/.exec(String(s));
    if (!m) return null;
    const ip = m[1].replace(/^0+(?=\d)/, '');
    const fr = (m[2] || '').replace(/0+$/, '');
    return ip + (fr ? ',' + fr : '');
  }
  G.normNum = normNum;
  const sameList = (x, y) => Array.isArray(x) && Array.isArray(y) && x.length === y.length && x.every((v, i) => v === y[i]);
  /** Prüft die Antwort: pad → Liste der Eingaben (Zeichenketten), choice → Text, cmp → Zeichen, sort → Liste der Texte */
  G.check = (t, given) => {
    if (t.ui === 'pad') { const a = t.a.map(normNum), g = Array.isArray(given) ? given.map(normNum) : null; return !!g && g.length === a.length && g.every((x, i) => x !== null && x === a[i]); }
    if (t.ui === 'sort') return sameList(given, t.a);
    return given === t.a;
  };

  /* ======================= Unabhängiger Löser (BigInt, nur aus dem sichtbaren Text) ======================= */
  const hasBig = typeof BigInt === 'function';
  const B = (x) => BigInt(x);
  const UN = { '€': ['geld', 100], ct: ['geld', 1], km: ['laenge', 1000000], m: ['laenge', 1000], dm: ['laenge', 100], cm: ['laenge', 10], mm: ['laenge', 1], t: ['gewicht', 1000000], kg: ['gewicht', 1000], g: ['gewicht', 1],
    l: ['hohl', 1000], ml: ['hohl', 1], h: ['zeit', 3600], min: ['zeit', 60], s: ['zeit', 1], Tag: ['zeit', 86400], Tage: ['zeit', 86400], Woche: ['zeit', 604800], Wochen: ['zeit', 604800] };
  const UNITRE = 'Wochen|Woche|Tage|Tag|min|km|mm|ml|cm|dm|kg|ct|€|m|g|t|l|h|s';
  const NOLET = '(?![A-Za-zÄÖÜäöüß])';
  const TOKRE = '(\\d{1,2}):(\\d{2}) Uhr|([½¼¾])\\s?(' + UNITRE + ')' + NOLET + '|(\\d{1,3}(?:\u202F\\d{3})+|\\d+)(?:,(\\d+))?(?:\\s?(' + UNITRE + ')' + NOLET + ')?';
  /** Zahlen, Größen und Uhrzeiten im Text finden (Größe: Wert in kleinster Einheit als BigInt) */
  function scan(s) {
    const re = new RegExp(TOKRE, 'g'), out = [];
    let m;
    while ((m = re.exec(s))) {
      const st = m.index, en = re.lastIndex;
      if (m[1] !== undefined) { out.push({ k: 'clock', v: B(Number(m[1]) * 60 + Number(m[2])), s: st, e: en }); continue; }
      if (m[3]) {
        const [dim, f] = UN[m[4]], fr = { '½': [1, 2], '¼': [1, 4], '¾': [3, 4] }[m[3]], top = B(f) * B(fr[0]);
        if (top % B(fr[1]) !== B(0)) throw new Error('Bruch nicht ganzzahlig in kleinster Einheit');
        out.push({ k: 'q', dim, f: B(f), v: top / B(fr[1]), dec: false, fr: true, s: st, e: en });
        continue;
      }
      const ip = m[5].replace(/\u202F/g, ''), fr = m[6] || '';
      if (m[7]) {
        const [dim, f] = UN[m[7]];
        let v = B(ip) * B(f);
        if (fr) {
          const den = B(10) ** B(fr.length), part = B(fr) * B(f);
          if (part % den !== B(0)) throw new Error('Kommazahl nicht ganzzahlig in kleinster Einheit: ' + m[0]);
          v += part / den;
        }
        out.push({ k: 'q', dim, f: B(f), v, dec: !!fr, fr: false, s: st, e: en });
      } else {
        if (fr) throw new Error('Dezimalzahl ohne Einheit: ' + m[0]);
        out.push({ k: 'n', v: B(ip), s: st, e: en });
      }
    }
    return out;
  }
  /** wie scan, aber „3 m 25 cm“ (gleiche Größe, fallende Einheiten, nur Leerzeichen dazwischen) wird ein Wert */
  function quants(s) {
    const out = [];
    scan(s).forEach((x) => {
      const p = out[out.length - 1];
      if (p && p.k === 'q' && x.k === 'q' && p.dim === x.dim && !p.dec && !x.dec && !p.fr && !x.fr && x.f < p.lastF && /^\s*$/.test(s.slice(p.e, x.s))) {
        p.v += x.v; p.e = x.e; p.lastF = x.f;
      } else { if (x.k === 'q') x.lastF = x.f; out.push(x); }
    });
    return out;
  }
  const only = (s) => { const t = quants(s); if (t.length !== 1 || t[0].s !== 0 || t[0].e !== s.length) throw new Error('„' + s + '“ ist nicht genau ein Wert'); return t[0]; };
  const val = (x) => ({ dim: x.k === 'q' ? x.dim : null, v: x.v });
  function addSub(a, b, op) {
    if (a.dim !== b.dim) throw new Error('verschiedene Größen');
    const v = op === '+' ? a.v + b.v : a.v - b.v;
    if (v < B(0)) throw new Error('negatives Ergebnis');
    return { dim: a.dim, v };
  }
  function mulDiv(a, b, op) {
    if (op === '·') { if (a.dim && b.dim) throw new Error('Größe mal Größe'); return { dim: a.dim || b.dim, v: a.v * b.v }; }
    if (b.dim && !a.dim) throw new Error('Zahl durch Größe');
    if (a.v % b.v !== B(0)) throw new Error('Division geht nicht auf');
    return { dim: a.dim && b.dim ? null : a.dim, v: a.v / b.v };
  }
  /** Ausdruck mit + − · : (Punkt vor Strich); ein Posten ist eine Größe oder eine Zahl */
  function evalTerms(src) {
    const parts2 = src.split(new RegExp(' ([+' + MINUS + ']) '));
    let acc = null;
    for (let i = 0; i < parts2.length; i += 2) {
      const fs = parts2[i].split(/ ([·:]) /);
      let v = val(only(fs[0]));
      for (let j = 1; j < fs.length; j += 2) v = mulDiv(v, val(only(fs[j + 1])), fs[j]);
      acc = acc === null ? v : addSub(acc, v, parts2[i - 1] === '+' ? '+' : '−');
    }
    return acc;
  }
  /** Ziel der Antwort am Ende des Textes: „= ? cm“, „Antwort: ? h ? min“, „Antwort: ? : ? Uhr“, „Antwort: ?“ */
  function target(q) {
    const i = Math.max(q.lastIndexOf('= ?'), q.lastIndexOf('Antwort'));
    if (i < 0) throw new Error('kein Ziel');
    const tail = q.slice(i).replace(/^= /, '').replace(/^Antwort(?: mit Komma)?: /, '');
    const dec = /mit Komma/.test(q);
    let m;
    if (tail === '?') return { t: 'plain' };
    if (tail === '? : ? Uhr') return { t: 'clock' };
    if ((m = new RegExp('^\\? (' + UNITRE + ')$').exec(tail))) return { t: 'u1', u: m[1], dec };
    if ((m = new RegExp('^\\? (' + UNITRE + ') \\? (' + UNITRE + ')$').exec(tail))) return { t: 'u2', u: m[1], u2: m[2] };
    throw new Error('Ziel nicht lesbar: ' + tail);
  }
  function canonDec(v, f) {
    let k = 0, x = f;
    while (x > B(1)) { if (x % B(10) !== B(0)) throw new Error('Umrechnungsfaktor ist keine Zehnerpotenz'); x /= B(10); k++; }
    const a = v / f, r = v % f;
    const fr = r.toString().padStart(k, '0').replace(/0+$/, '');
    return a.toString() + (fr ? ',' + fr : '');
  }
  /** Ergebnis ({ dim, v }) in die verlangte Antwortform bringen (Liste von Zeichenketten) */
  function shape(res, q) {
    const tg = target(q);
    if (tg.t === 'plain') { if (res.dim) throw new Error('Zahl erwartet, Größe erhalten'); return [res.v.toString()]; }
    if (tg.t === 'clock') { if (res.dim !== 'clock' || res.v < B(0) || res.v >= B(1440)) throw new Error('Uhrzeit außerhalb des Tages'); return [(res.v / B(60)).toString(), (res.v % B(60)).toString()]; }
    if (res.dim === 'clock' || !res.dim) throw new Error('Größe erwartet');
    const [d1, f1] = UN[tg.u];
    if (d1 !== res.dim) throw new Error('Größe passt nicht zur Zieleinheit');
    if (tg.t === 'u1') {
      if (tg.dec) return [canonDec(res.v, B(f1))];
      if (res.v % B(f1) !== B(0)) throw new Error('ganze Zahl in ' + tg.u + ' nicht möglich');
      return [(res.v / B(f1)).toString()];
    }
    const [d2, f2] = UN[tg.u2];
    if (d2 !== d1 || f2 >= f1) throw new Error('Einheitenpaar');
    const r = res.v % B(f1);
    if (r % B(f2) !== B(0)) throw new Error('Rest passt nicht in ' + tg.u2);
    return [(res.v / B(f1)).toString(), (r / B(f2)).toString()];
  }
  /** Teil des Fragetextes zwischen „<Verb>: “ und „ = ?“ */
  const exprOf = (q) => { const m = /^(?:Wandle um|Rechne mit Komma|Rechne|Schreibe mit Komma): (.+) = \?/.exec(q); if (!m) throw new Error('Rechenausdruck nicht gefunden'); return m[1]; };
  /** Wert einer Angabe wie „17 cm“ (für die Einheiten-Prüfung) */
  function evalOne(s) { try { return only(s).v; } catch (e) { return null; } }
  const clockOf = (q) => quants(q).filter((x) => x.k === 'clock');
  const nonClock = (q) => scan(q).filter((x) => x.k !== 'clock');
  const mergedQ = (q) => quants(q.replace(/\d{1,2}:\d{2} Uhr/g, ' ')).filter((x) => x.k === 'q');
  const MON = { Januar: 31, März: 31, April: 30, Mai: 31, Juni: 30, Juli: 31, August: 31, September: 30, Oktober: 31, November: 30, Dezember: 31 };
  const DPS = { morgens: [6, 9, 0], vormittags: [10, 11, 0], nachmittags: [1, 5, 12], abends: [7, 11, 12] };
  /** 12-Stunden-Angabe („5:30 Uhr nachmittags“) → Minuten seit 0 Uhr; ungültige Kombinationen sind ein Fehler */
  function from12(s) {
    const m = /^(\d{1,2}):(\d{2}) Uhr (morgens|vormittags|nachmittags|abends)$/.exec(s);
    if (!m) throw new Error('12-Stunden-Angabe nicht lesbar: ' + s);
    const [lo, hi, add] = DPS[m[3]], h = Number(m[1]);
    if (h < lo || h > hi) throw new Error('Stunde passt nicht zur Tageszeit: ' + s);
    return B((h + add) * 60 + Number(m[2]));
  }
  const SOLVE = {};
  SOLVE.rx = (t) => shape(evalTerms(exprOf(t.q)), t.q);
  SOLVE.cmp = (t) => {
    const m = /^Welches Zeichen passt\? (.+) \? (.+)$/.exec(t.q);
    if (!m || t.cmp[0] !== m[1] || t.cmp[1] !== m[2]) throw new Error('cmp-Text');
    const a = evalTerms(m[1]), b = evalTerms(m[2]);
    if (a.dim !== b.dim) throw new Error('Vergleich verschiedener Größen');
    return a.v < b.v ? '<' : a.v > b.v ? '>' : '=';
  };
  SOLVE.sort = (t) => {
    const asc = /kleinsten Wert/.test(t.q);
    if (!asc && !/größten Wert/.test(t.q)) throw new Error('Richtung fehlt');
    const vs = t.items.map((x) => ({ x, v: evalTerms(x) }));
    vs.forEach((e) => { if (e.v.dim !== vs[0].v.dim) throw new Error('verschiedene Größen'); });
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (vs[i].v.v === vs[j].v.v) throw new Error('zwei gleiche Werte beim Ordnen');
    vs.sort((a, b) => (a.v.v < b.v.v ? (asc ? -1 : 1) : asc ? 1 : -1));
    return vs.map((e) => e.x);
  };
  SOLVE.est = (t) => {
    const lo = evalOne(t.rng[0]), hi = evalOne(t.rng[1]);
    if (lo === null || hi === null || lo > hi) throw new Error('Bereich');
    const fit = t.opts.filter((o) => { const v = evalOne(o); if (v === null) throw new Error('Angabe nicht lesbar: ' + o); return v >= lo && v <= hi; });
    if (fit.length !== 1) throw new Error(fit.length + ' passende Angaben');
    return fit[0];
  };
  SOLVE.coins = (t) => {
    const m = /^Welche (?:Münzen und Scheine|Münzen) ergeben zusammen genau (.+)\?$/.exec(t.q);
    const target2 = only(m[1]).v;
    const fit = t.opts.filter((o) => o.split(' + ').reduce((acc, c) => acc + only(c).v, B(0)) === target2);
    if (fit.length !== 1) throw new Error(fit.length + ' passende Münz-Möglichkeiten');
    return fit[0];
  };
  SOLVE.cnt = (t) => {
    const q = mergedQ(t.q);
    if (q.length !== 2 || q[0].dim !== q[1].dim) throw new Error('Zählaufgabe braucht zwei gleiche Größen');
    const big = q[0].v > q[1].v ? q[0] : q[1], small = q[0].v > q[1].v ? q[1] : q[0];
    return shape({ dim: null, v: big.v / small.v }, t.q);
  };
  SOLVE.z24 = (t) => {
    const m = /^Schreibe mit 24-Stunden-Zählung: (\d{1,2}:\d{2} Uhr (?:morgens|vormittags|nachmittags|abends)) = \? : \? Uhr$/.exec(t.q);
    return shape({ dim: 'clock', v: from12(m[1]) }, t.q);
  };
  SOLVE.z12 = (t) => {
    const c = clockOf(t.q)[0];
    const fit = t.opts.filter((o) => from12(o) === c.v);
    if (fit.length !== 1) throw new Error(fit.length + ' passende 12-Stunden-Angaben');
    return fit[0];
  };
  const durOf = (q) => { const d = mergedQ(q).filter((x) => x.dim === 'zeit'); if (d.length !== 1) throw new Error('eine Dauer erwartet'); return d[0].v; };
  SOLVE.zsp = (t) => {
    const c = clockOf(t.q);
    if (c.length !== 2) throw new Error('zwei Uhrzeiten erwartet');
    let d = c[1].v - c[0].v;
    if (/am nächsten Tag/.test(t.q)) d += B(1440); else if (d <= B(0)) throw new Error('Ende vor Anfang');
    return shape({ dim: 'zeit', v: d * B(60) }, t.q);
  };
  SOLVE.zen = (t) => { const c = clockOf(t.q); if (c.length !== 1) throw new Error('eine Uhrzeit erwartet'); return shape({ dim: 'clock', v: c[0].v + durOf(t.q) / B(60) }, t.q); };
  SOLVE.zbe = (t) => { const c = clockOf(t.q); if (c.length !== 1) throw new Error('eine Uhrzeit erwartet'); return shape({ dim: 'clock', v: c[0].v - durOf(t.q) / B(60) }, t.q); };
  /** Fahrplan: Tabelle { head, rows } mit Zeilen [Haltestelle, Zeit Zug A, B, C] */
  function fpRows(t) {
    return t.table.rows.map((r) => ({ name: r[0], times: r.slice(1).map((x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(x); if (!m) throw new Error('Zeit in der Tabelle'); return B(Number(m[1]) * 60 + Number(m[2])); }) }));
  }
  function stopsIn(t, rows) {
    return rows.map((r) => ({ r, i: t.q.indexOf(r.name) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i).map((x) => x.r);
  }
  SOLVE.zfp1 = (t) => {
    const rows = fpRows(t), st = stopsIn(t, rows), c = clockOf(t.q);
    if (st.length !== 2 || c.length !== 1) throw new Error('Fahrplan: zwei Haltestellen und eine Uhrzeit erwartet');
    const col = st[0].times.findIndex((x) => x === c[0].v);
    if (col < 0 || st[0].times.filter((x) => x === c[0].v).length !== 1) throw new Error('Abfahrt nicht eindeutig in der Tabelle');
    return shape({ dim: 'clock', v: st[1].times[col] }, t.q);
  };
  SOLVE.zfp2 = (t) => {
    const rows = fpRows(t), st = stopsIn(t, rows), c = clockOf(t.q);
    if (st.length !== 2 || c.length !== 1) throw new Error('Fahrplan: zwei Haltestellen und eine Uhrzeit erwartet');
    const col = st[0].times.findIndex((x) => x === c[0].v);
    if (col < 0 || st[0].times.filter((x) => x === c[0].v).length !== 1) throw new Error('Abfahrt nicht eindeutig in der Tabelle');
    return shape({ dim: 'zeit', v: (st[1].times[col] - st[0].times[col]) * B(60) }, t.q);
  };
  SOLVE.zfp3 = (t) => {
    const rows = fpRows(t), st = stopsIn(t, rows), c = clockOf(t.q);
    if (st.length !== 1 || c.length !== 1) throw new Error('Fahrplan: eine Haltestelle und eine Uhrzeit erwartet');
    const later = st[0].times.filter((x) => x > c[0].v).sort((a, b) => (a < b ? -1 : 1));
    if (!later.length) throw new Error('kein späterer Zug');
    if (st[0].times.some((x) => x === c[0].v)) throw new Error('Zug fährt genau zur Ankunftszeit (nicht eindeutig)');
    return shape({ dim: 'clock', v: later[0] }, t.q);
  };
  SOLVE.zmo = (t) => {
    const names = Object.keys(MON).filter((n) => new RegExp('\\b' + n + '\\b').test(t.q));
    if (!names.length) throw new Error('kein Monat');
    return shape({ dim: null, v: B(names.reduce((x, n) => x + MON[n], 0)) }, t.q);
  };
  SOLVE.zwd = (t) => {
    const names = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
    const m = /^Heute ist (\S+)\. Welcher Wochentag (?:ist|war) (in|vor) (\d+) Tagen\?$/.exec(t.q);
    const i = names.indexOf(m[1]);
    let x = i + (m[2] === 'in' ? 1 : -1) * Number(m[3]);
    x = ((x % 7) + 7) % 7;
    const fit = t.opts.filter((o) => o === names[x]);
    if (fit.length !== 1) throw new Error('Wochentag nicht genau einmal in der Auswahl');
    return fit[0];
  };
  SOLVE.zfk = (t) => {
    const F = [[/Monate hat ein Jahr/, 12], [/Tage hat eine Woche/, 7], [/Stunden hat ein Tag/, 24], [/Minuten hat eine Stunde/, 60], [/Sekunden hat eine Minute/, 60]].filter((e) => e[0].test(t.q));
    if (F.length !== 1) throw new Error('Tatsache nicht eindeutig');
    return [String(F[0][1])];
  };
  SOLVE.zwo = (t) => {
    const W = [['eine Dreiviertelstunde', 45, 'Minuten'], ['eine Viertelstunde', 15, 'Minuten'], ['eine halbe Stunde', 30, 'Minuten'], ['eine halbe Minute', 30, 'Sekunden']].filter((e) => t.q.indexOf(e[0]) >= 0);
    if (!W.length || !new RegExp('Wie viele ' + W[0][2]).test(t.q)) throw new Error('Zeitwort');
    return [String(W[0][1])];
  };
  /* Sachaufgaben: je Vorlage eine eigene Rechnung auf den Werten des Textes in der Reihenfolge ihres Auftretens */
  const nums = (q) => nonClock(q);
  const SV = {};
  const mq = (q) => quants(q).filter((x) => x.k !== 'clock');
  SV.markt0 = (q) => { const [n, p, pay] = mq(q); return { dim: 'geld', v: pay.v - n.v * p.v }; };
  SV.markt1 = (q) => { const [n1, p1, n2, p2, pay] = mq(q); return { dim: 'geld', v: pay.v - n1.v * p1.v - n2.v * p2.v }; };
  SV.markt2 = (q) => { const [w1, p, w] = mq(q); const num = p.v * w.v; if (num % w1.v !== B(0)) throw new Error('Preis nicht in ganzen Cent'); return { dim: 'geld', v: num / w1.v }; };
  SV.rezept = (q) => { const [per, n] = mq(q); return { dim: per.dim, v: per.v * n.v }; };
  SV.weg = (q) => { const [a, n] = mq(q); return { dim: 'laenge', v: a.v * n.v * B(2) }; };
  SV.zaun = (q) => { const [a, b] = mq(q); return { dim: 'laenge', v: B(2) * (a.v + b.v) }; };
  SV.gefaess = (q) => {
    const [tot, per, rest] = mq(q);
    const x = tot.v - rest.v;
    if (x % per.v !== B(0)) throw new Error('Gläser gehen nicht auf');
    return { dim: null, v: x / per.v };
  };
  SV.laster = (q) => { const [max, have] = mq(q); return { dim: 'gewicht', v: max.v - have.v }; };
  SV.paket = (q) => { const [tot, n, each] = mq(q); return { dim: 'gewicht', v: tot.v - n.v * each.v }; };
  SV.aufsteh = (q) => { const c = clockOf(q)[0]; const [d1, d2] = mq(q).filter((x) => x.k === 'q'); return { dim: 'clock', v: c.v - (d1.v + d2.v) / B(60) }; };
  SV.training = (q) => { const [d, n] = mq(q); return { dim: 'zeit', v: d.v * n.v }; };
  SV.kino = (q) => { const [pk, pe, nk, ne] = mq(q); return { dim: 'geld', v: nk.v * pk.v + ne.v * pe.v }; };
  SV.gewkauf = (q) => { const [n, each, extra] = mq(q); return { dim: 'gewicht', v: n.v * each.v + extra.v }; };
  SV.sparen = (q) => { const [a, b, c] = mq(q); return { dim: 'geld', v: a.v + b.v - c.v }; };
  SV.diff = (q) => { const [a, d] = mq(q); return { dim: 'laenge', v: /höher/.test(q) ? a.v + d.v : a.v - d.v }; };
  SV.wander = (q) => { const [a, b] = mq(q); return { dim: 'laenge', v: a.v + b.v }; };
  SV.etappe = (q) => { const [tot, a, b] = mq(q); return { dim: 'laenge', v: tot.v - a.v - b.v }; };
  SV.training2 = (q) => { const [a, b, c] = mq(q); return { dim: 'zeit', v: a.v + b.v + c.v }; };
  SV.markt3 = (q) => { const [w1, p, br, w, nb, pay] = mq(q); const num = p.v * w.v; if (num % w1.v !== B(0)) throw new Error('Preis nicht in ganzen Cent'); return { dim: 'geld', v: pay.v - num / w1.v - nb.v * br.v }; };
  SV.ausflug = (q) => { const c = clockOf(q)[0]; const [h, stay] = mq(q).filter((x) => x.k === 'q'); return { dim: 'clock', v: c.v + (B(2) * h.v + stay.v) / B(60) }; };
  SV.zeitplan = (q) => { const c = clockOf(q)[0]; const [a, b, d] = mq(q).filter((x) => x.k === 'q'); return { dim: 'clock', v: c.v + (a.v + b.v + d.v) / B(60) }; };
  G.SV = SV;
  Object.keys(SV).forEach((id) => {
    SOLVE['s:' + id] = (t) => {
      const r = SV[id](t.q);
      if (r.dim !== 'clock' && r.v < B(0)) throw new Error('negatives Ergebnis');
      return shape(r, t.q);
    };
  });
  SOLVE['s:vergleich'] = (t) => {
    const [w1, p1, w2, p2] = mq(t.q);
    if (w1.dim !== w2.dim) throw new Error('Mengen');
    const a = p1.v * w2.v, b = p2.v * w1.v; // Preis für dieselbe Menge (Kreuzmultiplikation)
    const want = a === b ? 'Beide kosten für dieselbe Menge gleich viel' : a < b ? 'Die erste Flasche' : 'Die zweite Flasche';
    const fit = t.opts.filter((o) => o === want);
    if (fit.length !== 1) throw new Error('Antwort nicht genau einmal in der Auswahl');
    return fit[0];
  };
  /** Löst eine Aufgabe unabhängig vom Erzeuger (Zeichenketten wie t.a; null, wenn BigInt fehlt) */
  G.solve = (t) => {
    if (!hasBig) return null;
    const f = SOLVE[t.k];
    if (!f) throw new Error('kein Löser für ' + t.k);
    return f(t);
  };
  G.parse = { scan, quants, evalTerms, target, evalOne, from12, MON };
  /* für die Tests: Schreibweisen, Erzeuger je Art, Aufbau */
  G.fmt = { qc, qd, qi, canonDecNum, answerOf };
  G.GEN = GEN;
  G.finish = finish;
  G.SKDIM = SKDIM;
  G.FAC = FAC;
  G.PAIRS = PAIRS;
  G.ORDER = ORDER;

  /* ======================= Schwierigkeitsmaß (nur Tests), aus dem sichtbaren Text berechnet ======================= */
  const KBASE = { rx: 0.5, cmp: 1, sort: 1.5, est: 0.5, coins: 1, cnt: 3, z24: 1.5, z12: 2, zsp: 3, zen: 3, zbe: 3.5, zfp1: 4, zfp2: 4.5, zfp3: 5, zmo: 1.5, zwd: 2, zfk: 0, zwo: 0.5 };
  G.metric = (t) => {
    let x = KBASE[t.k] !== undefined ? KBASE[t.k] : t.k.indexOf('s:') === 0 ? 0.3 + 1.5 * (G.SACH_STEPS[t.k.slice(2)] || 3) : 3;
    const text = t.q + (t.ui === 'sort' ? ' ' + t.items.join(' | ') : '') + (t.k === 'cmp' ? '' : '');
    const toks = scan(text.replace(/\d{1,2}:\d{2} Uhr (?:morgens|vormittags|nachmittags|abends)/g, '1:00 Uhr'));
    const qs = toks.filter((y) => y.k === 'q' || y.k === 'n');
    const maxDigits = Math.max(1, ...toks.map((y) => String(y.v).length));
    const dec = toks.filter((y) => y.k === 'q' && y.dec).length;
    const fr = toks.filter((y) => y.k === 'q' && y.fr).length;
    const ops = (t.q.match(/ [+·:−] /g) || []).length + ((t.items || []).join(' ').match(/ [+·:−] /g) || []).length;
    x += 0.3 * Math.min(maxDigits, 6) + 0.35 * Math.min(qs.length, 6) + 0.7 * dec + 0.4 * fr + 0.9 * ops;
    if (t.k === 'sort') x += 0.5 * (t.items.length - 3);
    if (t.k === 'est') x += 0.8 * (t.rng && evalOne(t.rng[0]) !== evalOne(t.rng[1]) ? 1 : 0);
    if (t.ui === 'pad') x += t.fields.length === 2 && t.fields[0] !== 'Stunde' ? 1.2 : t.comma ? 0.8 : 0;
    if (t.ui === 'choice' && t.k === 'coins') x += (t.opts[0].match(/\+/g) || []).length * 0.4;
    if (t.k === 'cnt') x += 0;
    return x;
  };
  G.sample = (id, lv, n) => Array.from({ length: n }, () => G.gen(id, lv));

  /* ======================= Prüfungen für Erzeuger-Ergebnisse (Lint, Tests) ======================= */
  G.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object' || !t.p.t) bad.push('p fehlt');
    if (['pad', 'choice', 'cmp', 'sort'].indexOf(t.ui) < 0) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 8 || t.q.length > 280) bad.push('q Länge ' + (t.q && t.q.length));
    const all = JSON.stringify([t.q, t.tip, t.opts, t.items, t.cmp, t.table, t.note, t.show].filter((x) => x !== undefined));
    if (/undefined|NaN|null|\[object|Infinity/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (/ {2}/.test(t.q) || /\s$/.test(t.q) || /^\s/.test(t.q)) bad.push('q Leerraum');
    if (typeof t.tip !== 'string' || t.tip.length < 25 || t.tip.length > 330) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (/\d,\d{4,}/.test(t.q)) bad.push('zu viele Nachkommastellen im Text');
    if (/[.]\d{1,2}\b(?!\d{2})/.test(t.q.replace(/\d{1,3}(?:\.\d{3})+/g, '').replace(/\.\s/g, ' '))) bad.push('Punkt als Dezimalzeichen?');
    if (t.ui === 'pad') {
      if (!Array.isArray(t.a) || !t.a.length || t.a.length > 2 || t.a.some((x) => typeof x !== 'string' || normNum(x) === null || normNum(x) !== x)) bad.push('a ' + JSON.stringify(t.a));
      if (!Array.isArray(t.fields) || t.fields.length !== (t.a && t.a.length)) bad.push('fields');
      if (typeof t.comma !== 'boolean') bad.push('comma');
      if (t.comma && t.a.length !== 1) bad.push('Komma-Taste bei zwei Feldern');
      if (t.a && t.a.some((x) => /,/.test(x)) && !t.comma) bad.push('Kommazahl ohne Komma-Taste');
      if (t.a && t.comma && !/mit Komma/.test(t.q) && t.k !== 'zfp') bad.push('Komma-Taste ohne „mit Komma“ in der Frage');
      if (/mit Komma/.test(t.q) && t.a && t.a.length === 1 && !t.comma) bad.push('„mit Komma“ ohne Komma-Taste');
      if (t.a && t.a.some((x) => x.length > 9)) bad.push('Antwort zu lang');
      if (typeof t.show !== 'string' || !t.show) bad.push('show');
      if (t.fields && t.fields.length === 2 && t.fields[0] !== 'Stunde' && !t.note) bad.push('Hinweis zu zwei Feldern fehlt');
      if (t.fields && t.fields.length === 2 && t.a && t.fields[0] !== 'Stunde') {
        const f = ratio(t.fields[0], t.fields[1]);
        if (Number(t.a[1]) >= f) bad.push('zweites Feld nicht unter ' + f);
      }
      if (tipLeaks(t)) bad.push('Tipp verrät die Antwort');
    } else if (t.ui === 'choice') {
      if (!Array.isArray(t.opts) || t.opts.length < 3 || t.opts.length > 4 || new Set(t.opts).size !== t.opts.length) bad.push('opts');
      else if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
      if (tipLeaks(t)) bad.push('Tipp verrät die Antwort');
    } else if (t.ui === 'cmp') {
      if (['<', '>', '='].indexOf(t.a) < 0) bad.push('a ' + t.a);
      if (!Array.isArray(t.cmp) || t.cmp.length !== 2 || !t.cmp[0] || !t.cmp[1] || t.cmp[0] === t.cmp[1]) bad.push('cmp');
    } else if (t.ui === 'sort') {
      if (!Array.isArray(t.items) || t.items.length < 3 || t.items.length > 4 || new Set(t.items).size !== t.items.length) bad.push('items');
      if (!Array.isArray(t.a) || t.a.length !== (t.items && t.items.length) || t.a.some((x) => t.items.indexOf(x) < 0)) bad.push('a');
    }
    if (t.table) {
      if (!t.table.head || !t.table.rows || t.table.rows.some((r) => r.length !== t.table.head.length)) bad.push('table');
    }
    return bad;
  };
  /** Gesamtprüfung einer Aufgabe: Lint, unabhängiger Löser stimmt, Wiederaufbau gleich, richtige Antwort wird angenommen → Fehlerliste */
  G.verify = (t) => {
    const bad = G.lint(t);
    if (bad.length) return bad;
    try {
      const sol = G.solve(t);
      if (sol !== null && JSON.stringify(sol) !== JSON.stringify(t.a)) bad.push(`Löser ${JSON.stringify(sol)} ≠ ${JSON.stringify(t.a)}`);
    } catch (e) { bad.push('Löser: ' + e.message); }
    const b = G.build(t.skill, t.k, t.p);
    if (b.q !== t.q || JSON.stringify(b.a) !== JSON.stringify(t.a)) bad.push('Wiederaufbau weicht ab');
    if (!G.check(t, t.ui === 'pad' ? t.a : t.a)) bad.push('richtige Antwort wird nicht angenommen');
    return bad;
  };
})();
