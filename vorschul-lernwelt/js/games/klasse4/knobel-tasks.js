/* ==========================================================================
   Knobel-Labor – Aufgaben-Erzeuger (Mathe 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, „Daten und Zufall“, „Gesetzmäßigkeiten“, Problemlösen).
   Reine Logik ohne Oberfläche: LT.k4.kn = { SKILLS, byId, ids, gen, build, check, solve, verify, lint, metric … }.
   Zeichnungen: knobel-svg.js (LT.k4.knsvg).

   Sechs Fertigkeiten mit je acht Stufen (Präfix „kn“, kollidiert mit keiner anderen Fertigkeit):
     knkombi   Möglichkeiten zählen (Outfits, Eis, Wege, Ziffernkarten, Zahlenschloss, Handschläge, Reihenfolgen, Baumdiagramm vervollständigen)
     knzufall  Zufall und Chance (sicher/möglich/unmöglich, Urne, Würfel, Glücksrad, Chancen vergleichen, Strichliste und Säulen auswerten, „mindestens ziehen“)
     knmuster  Muster und Folgen (Zahlenfolgen, Regeln, Lücken, Figuren aus Kästchen, Formenreihen)
     knlogik   Logikrätsel (3 bis 4 Kinder, 1 bis 2 Eigenschaften, Hinweise, Zuordnungstabelle)
     knwaage   Waagenrätsel (Formen mit verborgenem Gewicht, zwei bis drei Waagen im Gleichgewicht)
     knzahl    Zahlenrätsel (gedachte Zahl, Zahlenmauer, magisches Quadrat, Ziffernkarten, Ziffern in Rechnungen)

   Eine Aufgabe ist reine Daten (JSON): { skill, lv, key, k (Art), p (Bauplan: daraus lässt sie sich Zug um Zug wieder aufbauen), ui ('pad' = Zahlenblock,
   'choice' = Auswahl, 'grid' = Zuordnungstabelle), q (der ganze Text, flach), intro, lines, ask, fig (Zeichnung als SVG-Zeichenkette), a, opts, fields, tip, show, way, … }.

   JEDE AUFGABE HAT GENAU EINE LÖSUNG – bewiesen durch den UNABHÄNGIGEN LÖSER (Abschnitt „Löser“): er liest nur, was das Kind sieht (Text, Hinweise, Zeichnung), und
   zählt per Aufzählen aller Möglichkeiten (alle Zuordnungen, alle Kandidaten, alle Gewichte, alle Ziffernbelegungen, alle Regeln) die Lösungen. Gibt es nicht genau eine, wirft er
   einen Fehler; der Erzeuger verwirft die Aufgabe dann. Folgen: „Regel eindeutig“ heißt hier ausdrücklich: Es gibt eine feste Klasse einfacher Regeln (siehe HYP); die
   Aufgabe gilt nur, wenn ALLE dazu passenden Regeln der Klasse dieselbe Antwort geben.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const S = K.knsvg;
  const N = (K.kn = K.kn || {});
  const ri = U.randInt;
  const pick = U.pick;
  const shuffle = U.shuffle;
  const sample = U.sample;
  const chance = U.chance;
  const MINUS = '−';

  const GEN = {}, REN = {}, SOL = {}, MET = {}, MIX = {};
  N.GEN = GEN; N.REN = REN; N.SOLVERS = SOL; N.MET = MET; N.MIX = MIX;

  /* ======================= Hilfen ======================= */
  const flat = (...a) => a.filter((x) => x !== undefined && x !== null && x !== '').join(' ').replace(/\s+/g, ' ').trim();
  const joinDe = (arr) => (arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' und ' + arr[arr.length - 1]);
  const ints = (s) => (String(s).match(/\d+/g) || []).map(Number);
  const num = (n) => String(n);
  const normNum = (s) => (/^\d+$/.test(String(s)) ? String(s).replace(/^0+(?=\d)/, '') : null);
  N.normNum = normNum;
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; };
  const ADJ = { rot: 'rote', blau: 'blaue', gelb: 'gelbe', gruen: 'grüne' };      // „vier rote Kugeln“
  const ADJ_DAT = { rot: 'roten', blau: 'blauen', gelb: 'gelben', gruen: 'grünen' }; // „auf einem roten Feld“
  const ADJ_REV = {}; Object.keys(ADJ).forEach((k) => { ADJ_REV[ADJ[k]] = k; ADJ_REV[ADJ_DAT[k]] = k; });
  const COLORS = ['rot', 'blau', 'gelb', 'gruen'];
  const NAMES = ['Mia', 'Ben', 'Lea', 'Tom', 'Anna', 'Paul', 'Nele', 'Jonas', 'Emma', 'Finn', 'Sara', 'Luca', 'Ida', 'Max', 'Lina', 'Noah'];
  const distinctInitials = (n) => { for (let i = 0; i < 100; i++) { const s = sample(NAMES, n); if (new Set(s.map((x) => x[0])).size === n) return s; } return sample(NAMES, n); };

  /** Aufgabe zusammensetzen: parts liefert die Sichtteile (Text, Antwort, Tipp …), spec ist der Bauplan. */
  function finish(skill, lv, kind, spec, parts) {
    const t = Object.assign({ skill, lv, k: kind, p: spec, key: skill + ':' + kind }, parts);
    const stop = (x) => (x && !/[?.!]$/.test(x) ? x + '.' : x);
    t.q = flat(t.intro, (t.lines || []).join(' '), stop(t.seqText), stop(t.eq), t.note, t.ask);
    return t;
  }
  /** Antwort-Hülle für die Zahlenblock-Aufgaben. */
  const padParts = (fields, a, extra) => Object.assign({ ui: 'pad', fields, a: a.map(String), comma: false }, extra);

  /* ======================= Fertigkeiten ======================= */
  const SKILLS = [
    { id: 'knkombi', title: 'Möglichkeiten zählen', icon: '🌳', levels: [
      'zwei Gruppen (2 bis 3) zusammenstellen, Baum ergänzen und Äste zählen', 'Outfits, Eis und Wege (bis 4 mal 4), Ziffernkarten ohne Wiederholung', 'größere Mengen, Baum mit Ziffernkarten', 'drei Gruppen, Reihenfolgen von 3, Handschläge bei 4',
      'Reihenfolgen und Platzierungen, Handschläge bei 5, Zahlenschloss', 'Null auf Ziffernkarten, doppelte Karten, Turniere', 'Platz 1 bis 3, Hin- und Rückspiele, Ausschlüsse', 'Mischungen mit großen Zahlen und mehreren Bedingungen'] },
    { id: 'knzufall', title: 'Zufall und Chance', icon: '🎲', levels: [
      'sicher, möglich, unmöglich bei Urne und Würfel', 'Glücksrad, Würfel mit Bedingungen, Strichliste lesen', 'zwei Urnen oder Glücksräder vergleichen, Strichliste auswerten', 'Säulen auswerten, Würfelzahlen mit zwei Bedingungen, zwei Urnen mit gleich vielen Kugeln',
      'Auswerten mit Summen, zwei Urnen mit gleich vielen roten', 'Urnen mit „genau die Hälfte“, mindestens ziehen', 'zwei Würfel: Augensummen zählen, Auswertungen mit mehreren Zahlen', 'wahrscheinlichste Augensumme, Mischungen'] },
    { id: 'knmuster', title: 'Muster und Folgen', icon: '🔁', levels: [
      'einfache Zahlenfolgen (immer gleich viel dazu), Formenreihen', 'Lücken in Folgen, immer mal 2', 'Regel wählen, abwechselnd zwei Schritte, Figuren aus Kästchen', 'immer mal 3 oder durch 2, Lücken',
      'wachsende Schritte, Figuren mit Treppen und Quadraten', 'Summe der zwei Zahlen davor, Regeln erkennen', 'große Folgen, Figuren weit fortsetzen', 'alle Arten gemischt, größere Zahlen'] },
    { id: 'knlogik', title: 'Logikrätsel', icon: '🧩', levels: [
      'drei Kinder, eine Eigenschaft, zwei Hinweise', 'drei Kinder, Verneinungen', 'drei Kinder mit „Entweder … oder“ und „Weder … noch“', 'vier Kinder, eine Eigenschaft, einfache Hinweise',
      'vier Kinder mit Verneinungen und Auswahl', 'drei Kinder, zwei Eigenschaften, Verknüpfungen', 'drei Kinder, zwei Eigenschaften, ohne direkten Hinweis', 'vier Kinder, zwei Eigenschaften, Hinweisketten'] },
    { id: 'knwaage', title: 'Waagenrätsel', icon: '⚖️', levels: [
      'zwei Formen, eine Waage, ein Gewicht bekannt', 'zwei Formen: Wie viele passen auf die Waage?', 'drei Formen, zwei Waagen, ein Gewicht bekannt', 'drei Formen: Wie viele passen auf die Waage?',
      'Vergleiche: Welche Form ist schwerer?', 'gleiche Formen auf beiden Seiten (wegnehmen)', 'vier Formen, drei Waagen, Gewicht gesucht', 'vier Formen, alle Fragearten'] },
    { id: 'knzahl', title: 'Zahlenrätsel', icon: '🔐', levels: [
      'gedachte Zahl bis 50, eine Rechenstufe', 'Zahl gesucht bis 100, Zahlenmauer mit drei Reihen', 'Gedankenspiel mit zwei Schritten, Ziffernkarten', 'Zahl gesucht bis 200, Zahlenmauer mit vier Reihen, Ziffern in Rechnungen',
      'zwei gesuchte Ziffern, magisches Quadrat mit sechs Zahlen', 'Zahl gesucht bis 500, Mauer mit zwei gesuchten Feldern, magisches Quadrat', 'Summe und Produkt, magisches Quadrat mit vier Zahlen, Zahlenmauer mit fünf Reihen', 'schwere Mischungen mit wenigen Hinweisen'] },
  ];
  N.SKILLS = SKILLS;
  N.byId = (id) => SKILLS.find((s) => s.id === id);
  N.ids = SKILLS.map((s) => s.id);
  SKILLS.forEach((s) => { s.gen = (lv) => N.gen(s.id, lv); s.solve = (t) => N.solve(t); });

  /* ======================= knkombi: Möglichkeiten zählen ======================= */
  const SC2 = {
    outfit: { t: (a, b) => `Im Schrank liegen ${a} T-Shirts und ${b} Hosen. Ein Outfit besteht aus einem T-Shirt und einer Hose.`, ask: 'Wie viele verschiedene Outfits sind möglich?' },
    eis: { t: (a, b) => `Im Eiscafé gibt es ${a} Eissorten und ${b} Soßen. Ein Becher enthält eine Eissorte und eine Soße.`, ask: 'Wie viele verschiedene Becher kann man bestellen?' },
    menue: { t: (a, b) => `Auf der Karte stehen ${a} Hauptgerichte und ${b} Nachtische. Ein Menü besteht aus einem Hauptgericht und einem Nachtisch.`, ask: 'Wie viele verschiedene Menüs gibt es?' },
    tasche: { t: (a, b) => `Eine Sporttasche gibt es in ${a} Farben und in ${b} Größen. Jede Farbe gibt es in jeder Größe.`, ask: 'Wie viele verschiedene Taschen gibt es?' },
    weg: { t: (a, b) => `Von Dorf A nach Dorf B führen ${a} Wege, von Dorf B nach Dorf C führen ${b} Wege.`, ask: 'Wie viele verschiedene Wege gibt es von Dorf A über Dorf B nach Dorf C?' },
    pizza: { t: (a, b) => `Eine Pizzeria hat ${a} Teigsorten und ${b} Beläge. Jede Pizza hat einen Teig und einen Belag.`, ask: 'Wie viele verschiedene Pizzen gibt es?' },
    rad: { t: (a, b) => `Ein Fahrradladen bietet ${a} Rahmenfarben und ${b} Lenker an. Ein Fahrrad hat eine Rahmenfarbe und einen Lenker.`, ask: 'Wie viele verschiedene Fahrräder kann man zusammenstellen?' },
    geschenk: { t: (a, b) => `Zum Verpacken gibt es ${a} Papiere und ${b} Schleifen. Ein Geschenk bekommt ein Papier und eine Schleife.`, ask: 'Wie viele verschiedene Geschenke kann man verpacken?' },
  };
  const SC3 = {
    outfit3: { t: (a, b, c) => `Im Schrank liegen ${a} T-Shirts, ${b} Hosen und ${c} Mützen. Ein Outfit besteht aus einem T-Shirt, einer Hose und einer Mütze.`, ask: 'Wie viele verschiedene Outfits sind möglich?' },
    eis3: { t: (a, b, c) => `Im Eiscafé gibt es ${a} Eissorten, ${b} Soßen und ${c} Waffelarten. Eine Portion besteht aus einer Eissorte, einer Soße und einer Waffelart.`, ask: 'Wie viele verschiedene Portionen kann man bestellen?' },
    menue3: { t: (a, b, c) => `Auf der Karte stehen ${a} Vorspeisen, ${b} Hauptgerichte und ${c} Nachtische. Ein Menü besteht aus einer Vorspeise, einem Hauptgericht und einem Nachtisch.`, ask: 'Wie viele verschiedene Menüs gibt es?' },
  };
  const TREES = {
    outfit: { h1: 'Hose', h2: 'T-Shirt', s1: ['Blau', 'Schwarz', 'Grau', 'Braun'], s2: ['Rot', 'Grün', 'Gelb', 'Weiß'], extra: ['Lila', 'Orange'], intro: 'Ein Outfit besteht aus einer Hose und einem T-Shirt. Der Baum zeigt alle Outfits.' },
    eis: { h1: 'Eissorte', h2: 'Soße', s1: ['Vanille', 'Erdbeere', 'Schoko', 'Zitrone'], s2: ['Karamell', 'Himbeere', 'Nuss', 'Honig'], extra: ['Mokka', 'Minze'], intro: 'Ein Eisbecher hat eine Eissorte und eine Soße. Der Baum zeigt alle Becher.' },
    menue: { h1: 'Hauptgericht', h2: 'Nachtisch', s1: ['Pizza', 'Nudeln', 'Suppe', 'Reis'], s2: ['Obst', 'Pudding', 'Kuchen', 'Joghurt'], extra: ['Eis', 'Kekse'], intro: 'Ein Menü besteht aus einem Hauptgericht und einem Nachtisch. Der Baum zeigt alle Menüs.' },
  };
  const WORD_LEN = { 2: 'zweistellige', 3: 'dreistellige', 4: 'vierstellige' };
  const LEN_WORD = { zweistellige: 2, dreistellige: 3, vierstellige: 4 };

  GEN.prod2 = (lv) => {
    const lim = [[2, 3], [2, 4], [3, 5], [3, 6], [4, 7], [5, 8], [6, 9], [7, 12]][lv - 1];
    const a = ri(lim[0], lim[1]), b = ri(lim[0], lim[1]);
    return { sc: pick(Object.keys(SC2)), n: [a, b] };
  };
  REN.prod2 = (s) => padParts([''], [s.n[0] * s.n[1]], {
    intro: SC2[s.sc].t(s.n[0], s.n[1]), ask: SC2[s.sc].ask,
    tip: 'Wähle zuerst eine Möglichkeit für das Erste. Wie viele Möglichkeiten gibt es dann für das Zweite? Das gilt für jede erste Wahl.',
    show: `${s.n[0]} · ${s.n[1]} = ${s.n[0] * s.n[1]}`, way: [`Zu jeder der ${s.n[0]} ersten Möglichkeiten gibt es ${s.n[1]} zweite.`, `${s.n[0]} · ${s.n[1]} = ${s.n[0] * s.n[1]}`],
  });
  /* Löser: zählt durch Aufzählen (verschachtelte Schleifen), nicht mit der Produktformel */
  SOL.prod2 = (t) => { const [a, b] = ints(t.intro).slice(0, 2); let c = 0; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) c++; return [String(c)]; };

  GEN.prod3 = (lv) => {
    const lim = [[2, 2], [2, 3], [2, 3], [2, 3], [2, 4], [3, 5], [3, 5], [4, 6]][lv - 1];
    return { sc: pick(Object.keys(SC3)), n: [ri(lim[0], lim[1]), ri(lim[0], lim[1]), ri(lim[0], lim[1])] };
  };
  REN.prod3 = (s) => { const [a, b, c] = s.n; return padParts([''], [a * b * c], {
    intro: SC3[s.sc].t(a, b, c), ask: SC3[s.sc].ask, tip: 'Rechne in Schritten: Erst zwei Teile zusammen, dann kommt der dritte dazu.',
    show: `${a} · ${b} · ${c} = ${a * b * c}`, way: [`${a} · ${b} = ${a * b} Möglichkeiten für die ersten zwei.`, `${a * b} · ${c} = ${a * b * c}`],
  }); };
  SOL.prod3 = (t) => { const [a, b, c] = ints(t.intro).slice(0, 3); let n = 0; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) n++; return [String(n)]; };

  GEN.schloss = (lv) => ({ r: lv <= 5 ? ri(2, 3) : ri(3, 4), d: lv <= 5 ? ri(2, 5) : ri(3, 9) });
  REN.schloss = (s) => padParts([''], [Math.pow(s.d + 1, s.r)], {
    intro: `Ein Zahlenschloss hat ${s.r} Ringe. Auf jedem Ring stehen die Ziffern 0 bis ${s.d}.`, ask: 'Wie viele verschiedene Zahlen kann man einstellen?',
    tip: 'Wie viele Möglichkeiten hat der erste Ring? Der zweite? Jeder Ring lässt sich unabhängig drehen.',
    show: Array(s.r).fill(s.d + 1).join(' · ') + ' = ' + Math.pow(s.d + 1, s.r), way: [`Jeder Ring hat ${s.d + 1} Ziffern (0 bis ${s.d}).`, Array(s.r).fill(s.d + 1).join(' · ') + ' = ' + Math.pow(s.d + 1, s.r)],
  });
  SOL.schloss = (t) => { const m = /hat (\d+) Ringe\. Auf jedem Ring stehen die Ziffern 0 bis (\d+)/.exec(t.intro); const r = +m[1], d = +m[2]; let c = 0; const rec = (k) => { if (k === r) { c++; return; } for (let x = 0; x <= d; x++) rec(k + 1); }; rec(0); return [String(c)]; };

  /* Ziffernkarten */
  const cardsText = (cards) => joinDe(cards.map(String));
  GEN.ziff = (lv) => {
    const mode = lv >= 3 && chance(0.28) ? 'rep' : 'once';
    let c, len, cards;
    if (mode === 'rep') { c = ri(2, lv >= 6 ? 4 : 3); len = 2; if (lv >= 7 && c <= 3 && chance(0.5)) len = 3; cards = sample([1, 2, 3, 4, 5, 6, 7, 8, 9].concat(lv >= 6 ? [0] : []), c).sort((a, b) => a - b); }
    else {
      c = lv <= 2 ? 3 : lv <= 4 ? ri(3, 4) : ri(3, 5); len = lv <= 2 ? 2 : lv <= 4 ? ri(2, 3) : ri(2, Math.min(4, c));
      if (len > 4) len = 4;
      const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9].concat(lv >= 6 ? [0, 0] : []);
      cards = sample(pool, c).sort((a, b) => a - b);
      if (lv >= 6 && chance(0.4) && c >= 3) { cards[cards.length - 1] = cards[cards.length - 2]; } // doppelte Karte
      cards.sort((a, b) => a - b);
    }
    return { mode, cards, len };
  };
  function zifIntro(s) {
    const cards = s.cards;
    let intro = s.mode === 'rep'
      ? `Mit den Ziffern ${cardsText(cards)} werden ${WORD_LEN[s.len]} Zahlen geschrieben. Jede Ziffer darf auch mehrmals vorkommen.`
      : `Mit den Ziffernkarten ${cardsText(cards)} werden ${WORD_LEN[s.len]} Zahlen gelegt. Jede Karte wird ${s.len === cards.length ? 'genau' : 'höchstens'} einmal benutzt.`;
    if (cards.includes(0)) intro += ' Eine Zahl darf nicht mit 0 beginnen.';
    return intro;
  }
  /** Löser-Teil: liest Karten, Länge, Regel aus dem Text. */
  function readCards(intro) {
    const m = /^Mit den (Ziffernkarten|Ziffern) ((?:\d, )*\d(?: und \d)?) werden (zweistellige|dreistellige|vierstellige) Zahlen/.exec(intro);
    if (!m) throw new Error('Karten nicht lesbar');
    return { cards: m[2].replace(' und ', ', ').split(', ').map(Number), len: LEN_WORD[m[3]], rep: m[1] === 'Ziffern' && /mehrmals vorkommen/.test(intro), noZero: /nicht mit 0 beginnen/.test(intro) };
  }
  function enumNumbers(cards, len, rep, noZero) {
    const set = new Set();
    const rec = (pre, used) => {
      if (pre.length === len) { if (!(noZero && pre[0] === '0')) set.add(pre); return; }
      cards.forEach((d, i) => { if (rep || !used.has(i)) { const u2 = new Set(used); u2.add(i); rec(pre + d, u2); } });
    };
    rec('', new Set());
    return Array.from(set);
  }
  REN.ziff = (s) => {
    const all = enumNumbers(s.cards, s.len, s.mode === 'rep', s.cards.includes(0)).length;
    const dup = new Set(s.cards).size < s.cards.length;
    return padParts([''], [all], {
      intro: zifIntro(s), ask: 'Wie viele verschiedene Zahlen gibt es?',
      tip: s.mode === 'rep' ? 'Jede Stelle darf mit jeder Ziffer besetzt werden. Wie viele Möglichkeiten hat jede Stelle?'
        : dup ? 'Zwei gleiche Karten ergeben beim Tauschen dieselbe Zahl. Schreibe die Zahlen geordnet auf und streiche doppelte durch.'
          : s.cards.includes(0) ? 'Achtung: Die Null darf nicht vorne stehen. Wie viele Karten kommen für die erste Stelle infrage?' : 'Wie viele Karten kannst du für die erste Stelle nehmen? Und danach für die nächste?',
      show: `Es gibt ${all} verschiedene Zahlen.`, way: [`Alle Zahlen geordnet aufschreiben und zählen: ${all}.`],
    });
  };
  SOL.ziff = (t) => { const r = readCards(t.intro); return [String(enumNumbers(r.cards, r.len, r.rep, r.noZero).length)]; };

  /* Baumdiagramm */
  GEN.baum = (lv) => {
    const perm = lv >= 3 && chance(0.4);
    if (perm) {
      const cards = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort((a, b) => a - b), i = ri(0, 2);
      const second = cards.map((c) => cards.filter((x) => x !== c).map(String)), j = ri(0, 1);
      const miss = second[i][j];
      const sib = second[i].filter((x) => x !== miss), outside = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => !cards.includes(x));
      const opts = shuffle([miss, String(cards[i]), pick(outside).toString(), sib[0]].filter((v, k, a) => a.indexOf(v) === k));
      return { tree: 'ziff', cards, first: cards.map(String), second, gap: [i, j], opts };
    }
    const sc = pick(Object.keys(TREES)), T = TREES[sc];
    const a = lv <= 1 ? ri(2, 3) : ri(2, 4), b = lv <= 1 ? 2 : lv <= 4 ? ri(2, 3) : ri(3, 4);
    const f = sample(T.s1, a), s2 = sample(T.s2, b), i = ri(0, a - 1), j = ri(0, b - 1);
    const miss = s2[j], others = s2.filter((x) => x !== miss);
    const opts = shuffle([miss, others[0], others[others.length - 1], pick(T.extra)].filter((v, k, arr) => arr.indexOf(v) === k));
    return { tree: sc, first: f, second: f.map(() => s2.slice()), gap: [i, j], opts, h: [T.h1, T.h2] };
  };
  REN.baum = (s) => {
    const z = s.tree === 'ziff', T = z ? null : TREES[s.tree];
    const spec = { h1: z ? 'Erste Ziffer' : T.h1, h2: z ? 'Zweite Ziffer' : T.h2, first: s.first, second: s.second, gap: s.gap };
    const miss = s.second[s.gap[0]][s.gap[1]];
    return {
      ui: 'choice', fig: S.tree(spec), intro: z ? `Mit den Ziffernkarten ${cardsText(s.cards)} werden zweistellige Zahlen gelegt. Jede Karte wird nur einmal benutzt. Der Baum zeigt alle Möglichkeiten.` : T.intro,
      ask: z ? 'Ein Kästchen ist leer. Welche Ziffer gehört hinein?' : 'Ein Kästchen ist leer. Was gehört hinein?', opts: s.opts, a: miss,
      tip: z ? 'Am Ast mit der leeren Stelle: Welche Karten sind schon benutzt, welche stehen schon im Baum?' : 'Schau dir die anderen Äste an: Jeder Ast hat dieselben Kästchen.',
      show: `In das leere Kästchen gehört „${miss}“.`,
    };
  };
  SOL.baum = (t) => {
    const branches = []; const re = /<g class="kn-br" data-first="([^"]*)">([\s\S]*?)<\/g>/g; let m;
    while ((m = re.exec(t.fig))) { const leaves = []; const lr = /class="kn-leaf[^"]*" data-t="([^"]*)"/g; let l; while ((l = lr.exec(m[2]))) leaves.push(l[1].replace(/&amp;/g, '&')); branches.push({ first: m[1], leaves }); }
    const gapB = branches.filter((b) => b.leaves.includes(''));
    if (gapB.length !== 1 || gapB[0].leaves.filter((x) => x === '').length !== 1) throw new Error('genau ein leeres Kästchen erwartet');
    const perm = /nur einmal benutzt/.test(t.q);
    const expect = (b) => (perm ? branches.map((x) => x.first).filter((x) => x !== b.first) : branches.filter((x) => x !== b && !x.leaves.includes('')).reduce((acc, x) => (acc ? acc.filter((y) => x.leaves.includes(y)) : x.leaves.slice()), null));
    const missing = expect(gapB[0]).filter((x) => !gapB[0].leaves.includes(x));
    const hit = t.opts.filter((o) => missing.includes(o));
    if (missing.length !== 1 || hit.length !== 1) throw new Error('fehlende Beschriftung nicht eindeutig: ' + missing.join('|') + ' / ' + hit.join('|'));
    return hit[0];
  };

  GEN.baumz = (lv) => {
    const sc = pick(Object.keys(TREES)), T = TREES[sc];
    const a = lv <= 1 ? ri(2, 3) : ri(2, 4), b = lv <= 1 ? ri(2, 3) : ri(2, 4);
    return { tree: sc, first: sample(T.s1, a), second: sample(T.s2, b) };
  };
  REN.baumz = (s) => {
    const T = TREES[s.tree], spec = { h1: T.h1, h2: T.h2, first: s.first, second: s.first.map(() => s.second.slice()), gap: null };
    return padParts([''], [s.first.length * s.second.length], { fig: S.tree(spec), intro: T.intro, ask: 'Wie viele verschiedene Möglichkeiten zeigt der Baum? Zähle die Kästchen ganz rechts.',
      tip: 'Zähle die Kästchen rechts. Jeder Ast hat gleich viele. Du kannst auch rechnen statt alles zu zählen.', show: `${s.first.length} · ${s.second.length} = ${s.first.length * s.second.length}`,
      way: [`Es gibt ${s.first.length} Äste mit je ${s.second.length} Kästchen.`, `${s.first.length} · ${s.second.length} = ${s.first.length * s.second.length}`] });
  };
  SOL.baumz = (t) => [String((t.fig.match(/class="kn-leaf/g) || []).length)];

  /* Handschläge, Turniere */
  GEN.paar = (lv) => {
    const n = [3, 4, 4, 5, 5, 6, 7, 8][lv - 1] + (lv >= 2 ? ri(0, 1) : 0), mode = lv >= 7 ? pick(['hand', 'turn', 'hin']) : lv >= 5 ? pick(['hand', 'turn']) : 'hand';
    return { n: Math.min(n, 9), mode };
  };
  REN.paar = (s) => {
    const n = s.n; const pairs = n * (n - 1) / 2, a = s.mode === 'hin' ? n * (n - 1) : pairs;
    const intro = s.mode === 'hand' ? `${n} Kinder treffen sich. Jedes Kind begrüßt jedes andere Kind genau einmal mit Handschlag.`
      : s.mode === 'turn' ? `${n} Mannschaften spielen ein Turnier. Jede Mannschaft spielt genau einmal gegen jede andere Mannschaft.`
        : `${n} Mannschaften spielen ein Turnier. Jede Mannschaft spielt gegen jede andere ein Hinspiel und ein Rückspiel.`;
    return padParts([''], [a], { intro, ask: s.mode === 'hand' ? 'Wie viele Handschläge gibt es insgesamt?' : 'Wie viele Spiele gibt es insgesamt?',
      tip: s.mode === 'hin' ? 'Zähle zuerst die Spiele, wenn jedes Paar nur einmal spielt. Was ändert sich durch Hin- und Rückspiel?' : (s.mode === 'hand' ? 'Ein Handschlag gehört immer zu zwei Kindern. Pass auf, dass du kein Paar doppelt zählst.' : 'Ein Spiel gehört immer zu zwei Mannschaften. Pass auf, dass du kein Paar doppelt zählst.'),
      show: s.mode === 'hin' ? `${n} · ${n - 1} = ${a}` : `${n} · ${n - 1} : 2 = ${a}`, way: s.mode === 'hin' ? [`Jede der ${n} Mannschaften hat ${n - 1} Gegner.`, `${n} · ${n - 1} = ${a}`] : [`Jedes Paar zählt nur einmal: ${n} · ${n - 1} Paare, halbiert.`, `${n} · ${n - 1} : 2 = ${a}`] });
  };
  SOL.paar = (t) => {
    const n = ints(t.intro)[0], ordered = /Hinspiel und ein Rückspiel/.test(t.intro); let c = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (ordered ? i !== j : i < j) c++;
    return [String(c)];
  };

  /* Reihenfolgen, Platzierungen */
  GEN.reihe = (lv) => {
    const n = lv <= 4 ? 3 : lv <= 6 ? ri(3, 4) : ri(4, 6);
    let k = lv <= 4 ? n : lv <= 5 ? ri(2, n) : ri(2, Math.min(3, n));
    if (lv >= 7 && chance(0.4)) k = n;
    if (n === 6 && k === 6) k = 3;
    return { n, k };
  };
  REN.reihe = (s) => {
    let a = 1; for (let i = 0; i < s.k; i++) a *= (s.n - i);
    const full = s.k === s.n;
    return padParts([''], [a], {
      intro: full ? `${s.n} Kinder stellen sich in einer Reihe auf.` : `Beim Rennen starten ${s.n} Kinder. Es gibt keinen Gleichstand. Gezählt werden die Plätze 1 bis ${s.k}.`,
      ask: full ? 'Wie viele verschiedene Reihenfolgen gibt es?' : `Wie viele verschiedene Möglichkeiten gibt es für die Plätze 1 bis ${s.k}?`,
      tip: 'Wie viele Kinder können Platz 1 bekommen? Und wie viele bleiben dann für den nächsten Platz übrig?', show: Array.from({ length: s.k }, (_, i) => s.n - i).join(' · ') + ' = ' + a,
      way: [`Platz 1: ${s.n} Möglichkeiten, dann jeweils eine weniger.`, Array.from({ length: s.k }, (_, i) => s.n - i).join(' · ') + ' = ' + a],
    });
  };
  SOL.reihe = (t) => {
    let n, k;
    if (/stellen sich in einer Reihe auf/.test(t.intro)) { n = ints(t.intro)[0]; k = n; } else { const m = /starten (\d+) Kinder.*Plätze 1 bis (\d+)/.exec(t.intro); n = +m[1]; k = +m[2]; }
    let c = 0; const rec = (d, used) => { if (d === k) { c++; return; } for (let i = 0; i < n; i++) if (!used[i]) { used[i] = true; rec(d + 1, used); used[i] = false; } };
    rec(0, []); return [String(c)];
  };

  /* Ausschluss */
  GEN.verbot = (lv) => { const a = ri(3, lv >= 7 ? 7 : 5), b = ri(3, lv >= 7 ? 7 : 5); return { n: [a, b, ri(1, Math.min(b - 1, 4))] }; };
  REN.verbot = (s) => { const [a, b, f] = s.n; return padParts([''], [a * b - f], {
    intro: `Im Schrank liegen ${a} T-Shirts und ${b} Hosen. Ein Outfit besteht aus einem T-Shirt und einer Hose. Das rote T-Shirt passt nicht zu ${f === 1 ? 'einer der Hosen' : f + ' der Hosen'}. Alle anderen Kombinationen passen.`,
    ask: 'Wie viele verschiedene Outfits sind möglich?', tip: 'Zähle zuerst alle Outfits ohne Ausnahme. Dann nimm die weg, die nicht passen.', show: `${a} · ${b} − ${f} = ${a * b - f}`, way: [`Alle Outfits: ${a} · ${b} = ${a * b}.`, `${a * b} − ${f} = ${a * b - f}`] }); };
  SOL.verbot = (t) => { const [a, b, f] = ints(t.intro).slice(0, 3); let c = 0; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) if (!(i === 0 && j < f)) c++; return [String(c)]; };

  /* Mischungen */
  const KOMBI = {
    1: [['prod2', 3], ['baum', 3], ['baumz', 2]],
    2: [['prod2', 3], ['baum', 2], ['ziff', 2], ['baumz', 1]],
    3: [['prod2', 3], ['ziff', 3], ['baum', 2]], // Kästchen abzählen (baumz) nur bis Stufe 2
    4: [['prod3', 2], ['reihe', 2], ['paar', 2], ['prod2', 1], ['ziff', 1]],
    5: [['reihe', 2], ['paar', 2], ['schloss', 2], ['prod3', 1], ['ziff', 2]],
    6: [['ziff', 3], ['paar', 2], ['verbot', 2], ['schloss', 1], ['prod3', 1]],
    7: [['reihe', 2], ['paar', 2], ['verbot', 2], ['ziff', 2], ['schloss', 1]],
    8: [['verbot', 2], ['ziff', 2], ['reihe', 2], ['paar', 2], ['prod3', 2], ['schloss', 1]],
  };
  MIX.knkombi = (lv) => { const l = KOMBI[lv], w = []; l.forEach(([k, n]) => { for (let i = 0; i < n; i++) w.push(k); }); return pick(w); };

  /* ======================= knzufall: Zufall und Chance ======================= */
  const SMU = ['Das ist sicher.', 'Das ist möglich, aber nicht sicher.', 'Das ist unmöglich.'];
  const countsOf = (arr) => { const c = {}; arr.forEach((x) => { c[x] = (c[x] || 0) + 1; }); return c; };
  const ballsText = (cols, cnt) => joinDe(cols.map((c) => `${cnt[c]} ${ADJ[c]}`)) + ' Kugeln';
  const mkOrder = (cols, cnt) => shuffle([].concat(...cols.map((c) => Array(cnt[c]).fill(c))));
  const mkCnt = (cols, lo, hi) => { const c = {}; cols.forEach((k) => { c[k] = ri(lo, hi); }); return c; };
  const outcomeOf = (k, n) => (k === 0 ? 2 : k === n ? 0 : 1);

  GEN.smu = (lv) => {
    const src = lv <= 1 ? pick(['urn', 'urn', 'dice']) : lv <= 2 ? pick(['urn', 'dice', 'wheel']) : pick(['urn', 'dice', 'wheel']);
    const want = pick([0, 1, 1, 2, 2, 0]); // 0 sicher, 1 möglich, 2 unmöglich
    if (src === 'dice') {
      const defs = { 0: [['lt', 7], ['gt', 0], ['lt', 8]], 1: [['even'], ['odd'], ['lt', 4], ['gt', 2], ['eq', ri(1, 6)], ['div', 3], ['div', 2]], 2: [['eq', 7], ['eq', 8], ['gt', 6], ['lt', 1], ['eq', 0]] };
      return { src, ev: pick(defs[want]) };
    }
    const cols = sample(COLORS, ri(want === 0 ? 1 : 2, lv <= 2 ? 2 : 3));
    if (want === 0 && cols.length === 3) cols.pop();
    let ev;
    if (want === 0) ev = cols.slice();
    else if (want === 2) ev = [pick(COLORS.filter((c) => !cols.includes(c)))];
    else ev = [pick(cols)];
    if (src === 'wheel') { const n = ri(4, 8); const cnt = {}; cols.forEach((c) => { cnt[c] = 1; }); for (let i = cols.length; i < n; i++) cnt[pick(cols)]++; return { src, cols, cnt, order: mkOrder(cols, cnt), ev }; }
    const cnt = mkCnt(cols, 2, lv <= 1 ? 4 : 6);
    return { src, cols, cnt, order: mkOrder(cols, cnt), ev };
  };
  const condNp = (c) => (c[0] === 'even' ? 'eine gerade Zahl' : c[0] === 'odd' ? 'eine ungerade Zahl' : c[0] === 'lt' ? `eine Zahl kleiner als ${c[1]}` : c[0] === 'gt' ? `eine Zahl größer als ${c[1]}` : c[0] === 'eq' ? `eine ${c[1]}` : `eine Zahl, die durch ${c[1]} teilbar ist`);
  const condTest = (c, x) => (c[0] === 'even' ? x % 2 === 0 : c[0] === 'odd' ? x % 2 === 1 : c[0] === 'lt' ? x < c[1] : c[0] === 'gt' ? x > c[1] : c[0] === 'eq' ? x === c[1] : x % c[1] === 0);
  REN.smu = (s) => {
    let intro, ask, fig = null, k, n;
    if (s.src === 'dice') {
      intro = 'Du würfelst einmal mit einem normalen Spielwürfel. Auf den Seiten stehen die Zahlen 1 bis 6.';
      ask = `Du würfelst ${condNp(s.ev)}. Was stimmt?`;
      k = [1, 2, 3, 4, 5, 6].filter((x) => condTest(s.ev, x)).length; n = 6;
    } else if (s.src === 'urn') {
      n = s.order.length; k = s.order.filter((c) => s.ev.includes(c)).length;
      intro = `In einer Urne liegen ${ballsText(s.cols, s.cnt)}.`;
      ask = `Du ziehst ohne hinzusehen eine ${s.ev.map((c) => ADJ[c]).join(' oder ')} Kugel. Was stimmt?`;
      fig = S.urn(s.order, 'Urne');
    } else {
      n = s.order.length; k = s.order.filter((c) => s.ev.includes(c)).length;
      intro = `Das Glücksrad hat ${n} gleich große Felder.`;
      ask = `Der Zeiger dreht sich und bleibt zufällig auf einem ${s.ev.map((c) => ADJ_DAT[c]).join(' oder ')} Feld stehen. Was stimmt?`;
      fig = S.wheel(s.order, 'Glücksrad');
    }
    const o = outcomeOf(k, n);
    return { ui: 'choice', intro, fig: fig || undefined, ask, opts: SMU.slice(), a: SMU[o],
      tip: `Zähle: Wie viele ${s.src === 'dice' ? 'Würfelseiten' : s.src === 'urn' ? 'Kugeln' : 'Felder'} passen zum Ereignis? Keine, alle oder nur ein Teil?`,
      show: ['Es ist sicher.', 'Es ist möglich, aber nicht sicher.', 'Es ist unmöglich.'][o] + (o === 1 ? ` Es passen ${k} von ${n}.` : o === 0 ? ` Alle ${n} passen.` : ' Keines passt.') };
  };
  SOL.smu = (t) => {
    let k, n;
    if (/Spielwürfel/.test(t.intro)) {
      const m = /Du würfelst (eine gerade Zahl|eine ungerade Zahl|eine Zahl kleiner als (\d+)|eine Zahl größer als (\d+)|eine (\d+)|eine Zahl, die durch (\d+) teilbar ist)\. Was stimmt\?/.exec(t.ask);
      if (!m) throw new Error('Würfelereignis nicht lesbar');
      const ok = (x) => (m[2] !== undefined ? x < +m[2] : m[3] !== undefined ? x > +m[3] : m[4] !== undefined ? x === +m[4] : m[5] !== undefined ? x % +m[5] === 0 : /gerade/.test(m[1]) && !/ungerade/.test(m[1]) ? x % 2 === 0 : x % 2 === 1);
      k = 0; for (let x = 1; x <= 6; x++) if (ok(x)) k++; n = 6;
    } else {
      const em = /(?:eine|einem) ((?:rote|roten|blaue|blauen|gelbe|gelben|grüne|grünen)(?: oder (?:rote|roten|blaue|blauen|gelbe|gelben|grüne|grünen))?) (?:Kugel|Feld)/.exec(t.ask);
      if (!em) throw new Error('Ereignis nicht lesbar');
      const ev = em[1].split(' oder ').map((w) => ADJ_REV[w]);
      const balls = [];
      if (/Urne/.test(t.intro)) { const re = /(\d+) (rote|blaue|gelbe|grüne)/g; let m; while ((m = re.exec(t.intro))) for (let i = 0; i < +m[1]; i++) balls.push(ADJ_REV[m[2]]); }
      else { const re = /class="kn-field" data-c="([a-z]+)"/g; let m; while ((m = re.exec(t.fig))) balls.push(m[1]); }
      n = balls.length; k = balls.filter((c) => ev.includes(c)).length;
    }
    return k === 0 ? SMU[2] : k === n ? SMU[0] : SMU[1];
  };

  GEN.meist = (lv) => {
    const src = chance(0.5) ? 'urn' : 'wheel', cols = sample(COLORS, lv <= 1 ? 2 : lv <= 3 ? ri(2, 3) : ri(3, 4)), dir = pick(['max', 'min']);
    for (let tries = 0; tries < 200; tries++) {
      const cnt = mkCnt(cols, 1, src === 'urn' ? (lv <= 1 ? 5 : 7) : 4);
      const vals = cols.map((c) => cnt[c]), ext = dir === 'max' ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
      if (vals.filter((v) => v === ext).length !== 1) continue;
      if (src === 'wheel' && vals.reduce((a, b) => a + b, 0) > 10) continue;
      if (src === 'wheel' && vals.reduce((a, b) => a + b, 0) < 3) continue;
      return { src, cols, cnt, order: mkOrder(cols, cnt), dir, opts: shuffle(cols.map((c) => S.colorWord(c))) };
    }
    return GEN.meist(lv);
  };
  REN.meist = (s) => {
    const vals = s.cols.map((c) => s.cnt[c]), ext = s.dir === 'max' ? Math.max.apply(null, vals) : Math.min.apply(null, vals), win = s.cols[vals.indexOf(ext)];
    const word = s.dir === 'max' ? 'am wahrscheinlichsten' : 'am unwahrscheinlichsten';
    return { ui: 'choice', fig: s.src === 'urn' ? S.urn(s.order, 'Urne') : S.wheel(s.order, 'Glücksrad'),
      intro: s.src === 'urn' ? 'In der Urne liegen Kugeln in verschiedenen Farben. Du ziehst ohne hinzusehen eine Kugel.' : 'Das Glücksrad hat gleich große Felder. Der Zeiger dreht sich und bleibt zufällig stehen.',
      ask: s.src === 'urn' ? `Welche Farbe ziehst du ${word}?` : `Auf welcher Farbe bleibt der Zeiger ${word} stehen?`, opts: s.opts, a: S.colorWord(win),
      tip: 'Zähle jede Farbe einzeln. ' + (s.dir === 'max' ? 'Von der Farbe mit den meisten gibt es die größte Chance.' : 'Von der Farbe mit den wenigsten gibt es die kleinste Chance.'),
      show: `${S.colorWord(win)}: ${ext} ${s.src === 'urn' ? (ext === 1 ? 'Kugel' : 'Kugeln') : (ext === 1 ? 'Feld' : 'Felder')}.` };
  };
  SOL.meist = (t) => {
    const re = /class="kn-(?:ball|field)" data-c="([a-z]+)"/g; const cnt = {}; let m; while ((m = re.exec(t.fig))) cnt[m[1]] = (cnt[m[1]] || 0) + 1;
    const dir = /unwahrscheinlichsten/.test(t.ask) ? 'min' : 'max';
    const rows = t.opts.map((o) => { const key = Object.keys(S.COLORNAME).find((c) => S.COLORNAME[c] === o); if (!key) throw new Error('Farbe unbekannt ' + o); return [o, cnt[key] || 0]; });
    const best = dir === 'max' ? Math.max.apply(null, rows.map((r) => r[1])) : Math.min.apply(null, rows.map((r) => r[1]));
    const w = rows.filter((r) => r[1] === best);
    if (w.length !== 1) throw new Error('mehrere Farben gleich häufig');
    if (Object.keys(cnt).some((c) => !rows.some((r) => S.COLORNAME[c] === r[0]))) throw new Error('Farbe ohne Antwort');
    return w[0][0];
  };

  GEN.vergl2 = (lv) => {
    const mode = lv <= 4 ? 'total' : lv === 5 ? pick(['red', 'red', 'total']) : lv === 6 ? pick(['half', 'red', 'total']) : pick(['half', 'red', 'total', 'half']);
    const rad = chance(0.35), other = pick(rad ? ['blau', 'gelb'] : ['blau', 'gelb', 'gruen']);
    const mk = (r, o) => ({ r, o });
    let A, B;
    if (mode === 'total') { const T = ri(6, 9); let ra = ri(2, T - 2), rb = ri(2, T - 2); if (ra === rb) rb = ra === T - 2 ? ra - 1 : ra + 1; A = mk(ra, T - ra); B = mk(rb, T - rb); }
    else if (mode === 'red') { const r = ri(2, 5); let oa = ri(2, 6), ob = ri(2, 6); if (oa === ob) ob = oa === 6 ? 3 : oa + 1; A = mk(r, oa); B = mk(r, ob); }
    else { const h = ri(2, 4), h2 = ri(2, 4); A = mk(h, h); const t2 = ri(5, 9); let rb = ri(2, t2 - 2); if (chance(0.3) && h2 !== h) rb = h2; B = chance(0.3) ? mk(h2, h2) : mk(rb, t2 - rb); }
    if (chance(0.5)) { const x = A; A = B; B = x; }
    const ord = (u) => shuffle([].concat(Array(u.r).fill('rot'), Array(u.o).fill(other)));
    return Object.assign({ other, A: ord(A), B: ord(B) }, rad ? { src: 'wheel' } : null);
  };
  const VG = ['Urne A', 'Urne B', 'Gleich groß'], VGR = ['Glücksrad A', 'Glücksrad B', 'Gleich groß'];
  const fracCmp = (r1, t1, r2, t2) => { const l = r1 * t2, r = r2 * t1; return l > r ? 1 : l < r ? -1 : 0; }; // kleine Zahlen: exakt
  REN.vergl2 = (s) => {
    const rA = s.A.filter((c) => c === 'rot').length, rB = s.B.filter((c) => c === 'rot').length, cmp = fracCmp(rA, s.A.length, rB, s.B.length);
    if (s.src === 'wheel') return { ui: 'choice', fig: `<div class="kn-pair">${S.wheel(s.A, VGR[0], true)}${S.wheel(s.B, VGR[1], true)}</div>`,
      intro: 'Beide Glücksräder haben rote und andersfarbige Felder. Auf jedem Rad sind alle Felder gleich groß.', ask: 'Du gewinnst, wenn der Zeiger auf Rot stehen bleibt. Mit welchem Glücksrad ist deine Chance größer?',
      opts: VGR.slice(), a: VGR[cmp > 0 ? 0 : cmp < 0 ? 1 : 2], tip: 'Zähle auf jedem Rad alle Felder und die roten. Wo sind die roten ein größerer Teil aller Felder?',
      show: `Glücksrad A: ${rA} rote von ${s.A.length} Feldern. Glücksrad B: ${rB} rote von ${s.B.length} Feldern.` };
    return { ui: 'choice', fig: `<div class="kn-pair">${S.urn(s.A, 'Urne A')}${S.urn(s.B, 'Urne B')}</div>`, intro: 'In beiden Urnen liegen rote und andersfarbige Kugeln. Du ziehst ohne hinzusehen eine Kugel.',
      ask: 'Du willst eine rote Kugel ziehen. Aus welcher Urne ziehst du mit der größeren Chance?', opts: VG.slice(), a: VG[cmp > 0 ? 0 : cmp < 0 ? 1 : 2],
      tip: 'Zähle in jeder Urne alle Kugeln und die roten. Wo sind die roten ein größerer Teil aller Kugeln?',
      show: `Urne A: ${rA} rote von ${s.A.length}. Urne B: ${rB} rote von ${s.B.length}.` };
  };
  SOL.vergl2 = (t) => {
    const parts = t.fig.split('<svg').slice(1).map((x) => '<svg' + x), cnt = (p) => { const r = (p.match(/class="kn-(?:ball|field)" data-c="rot"/g) || []).length, a = (p.match(/class="kn-(?:ball|field)"/g) || []).length; return [r, a]; };
    const V = /Glücksrad/.test(t.ask) ? VGR : VG;
    if (parts.length !== 2 || parts.some((p, i) => !p.includes(`>${V[i]}<`))) throw new Error('zwei Urnen oder Glücksräder erwartet');
    const [r1, t1] = cnt(parts[0]), [r2, t2] = cnt(parts[1]);
    const c = fracCmp(r1, t1, r2, t2); return V[c > 0 ? 0 : c < 0 ? 1 : 2];
  };

  const CONDS = [['even'], ['odd'], ['gt', 3], ['gt', 2], ['lt', 5], ['lt', 4], ['div', 3], ['gt', 1]];
  const condAdj = (c) => (c[0] === 'even' ? 'gerade' : c[0] === 'odd' ? 'ungerade' : c[0] === 'lt' ? `kleiner als ${c[1]}` : c[0] === 'gt' ? `größer als ${c[1]}` : `durch ${c[1]} teilbar`);
  const dice = (...cs) => [1, 2, 3, 4, 5, 6].filter((x) => cs.every((c) => condTest(c, x)));
  /** Paare von Bedingungen, bei denen wirklich beide zählen (keine ist überflüssig, mindestens eine Zahl passt) */
  const COND2 = CONDS.flatMap((a, i) => CONDS.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => { const k = dice(a, b).length; return k > 0 && k < Math.min(dice(a).length, dice(b).length); });
  GEN.wuerfel1 = (lv) => { if (lv < 4) return { c: pick(CONDS.filter((c) => c[0] !== 'div')) }; const [c, c2] = pick(COND2); return { c, c2 }; };
  REN.wuerfel1 = (s) => { const hit = dice(...[s.c, s.c2].filter(Boolean)), k = hit.length; return padParts([''], [k], {
    intro: 'Du würfelst einmal mit einem normalen Spielwürfel. Auf den Seiten stehen die Zahlen 1 bis 6.', ask: `Bei wie vielen der Zahlen 1 bis 6 gilt: Die Zahl ist ${condAdj(s.c)}${s.c2 ? ' und ' + condAdj(s.c2) : ''}?`,
    tip: 'Gehe die Zahlen 1 bis 6 der Reihe nach durch und prüfe jede einzeln.' + (s.c2 ? ' Es müssen beide Bedingungen stimmen.' : ''), show: k === 1 ? 'Es ist nur eine Zahl.' : `Es sind ${k} Zahlen.`, way: [hit.join(', ') + (k === 1 ? ' passt.' : ' passen.')] }); };
  SOL.wuerfel1 = (t) => {
    const q = /gilt: Die Zahl ist (.+)\?$/.exec(t.ask); if (!q) throw new Error('Bedingung nicht lesbar');
    const tests = q[1].split(' und ').map((w) => {
      const m = /^(?:(gerade)|(ungerade)|kleiner als (\d+)|größer als (\d+)|durch (\d+) teilbar)$/.exec(w); if (!m) throw new Error('Bedingung nicht lesbar');
      return (x) => (m[1] ? x % 2 === 0 : m[2] ? x % 2 === 1 : m[3] ? x < +m[3] : m[4] ? x > +m[4] : x % +m[5] === 0);
    });
    let c = 0; for (let x = 1; x <= 6; x++) if (tests.every((f) => f(x))) c++;
    return [String(c)];
  };

  /** Beispielpaar für den Hinweis „Rot a und Blau b ist etwas anderes als Rot b und Blau a“: nie mit einer Augensumme, nach der gefragt wird oder die zur Wahl steht */
  const exPair = (avoid) => { const ps = [[1, 4], [2, 5], [1, 2], [3, 6], [2, 3], [4, 6], [1, 6]]; return ps.find((p) => !avoid.includes(p[0] + p[1])) || ps[0]; };
  const exText = (avoid) => { const e = exPair(avoid); return `Rot ${e[0]} und Blau ${e[1]} ist etwas anderes als Rot ${e[1]} und Blau ${e[0]}.`; };
  GEN.wuerfel2 = (lv) => ({ s: pick(lv <= 6 ? [3, 4, 5, 6, 8, 9, 10, 11] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) });
  REN.wuerfel2 = (s) => { let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s.s) k++; return padParts([''], [k], {
    intro: 'Du würfelst mit zwei Würfeln, einem roten und einem blauen, und zählst die Augen zusammen.', ask: `Auf wie viele Arten kann die Summe ${s.s} entstehen? (${exText([s.s])})`,
    tip: 'Schreibe alle Paare auf: Rot 1 und Blau …, Rot 2 und Blau …, und so weiter. Welche ergeben die gesuchte Summe?', show: k === 1 ? 'Es gibt 1 Möglichkeit.' : `Es gibt ${k} Möglichkeiten.`, way: [Array.from({ length: 6 }, (_, i) => i + 1).filter((a) => s.s - a >= 1 && s.s - a <= 6).map((a) => `${a} und ${s.s - a}`).join(', ')] }); };
  SOL.wuerfel2 = (t) => { const s = +/Summe (\d+) entstehen/.exec(t.ask)[1]; let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) k++; return [String(k)]; };

  const sumCount = (s) => { let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) k++; return k; };
  GEN.wuerfelmax = () => {
    const dir = pick(['max', 'min']);
    /* vier beliebige Summen mit genau einer häufigsten (seltensten); die Summe 7 (die Summen 2 und 12) liegt nur manchmal zur Wahl, damit die Antwort nicht immer dieselbe ist */
    for (let tries = 0; tries < 500; tries++) {
      const opts = sample([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 4), cs = opts.map(sumCount), ext = dir === 'max' ? Math.max.apply(null, cs) : Math.min.apply(null, cs);
      if (cs.filter((c) => c === ext).length !== 1) continue;
      if ((dir === 'max' ? opts.includes(7) : opts.includes(2) || opts.includes(12)) && !chance(0.3)) continue;
      return { dir, opts: shuffle(opts.map(String)) };
    }
    throw new Error('wuerfelmax');
  };
  REN.wuerfelmax = (s) => {
    const cs = s.opts.map((o) => sumCount(+o)), ext = s.dir === 'max' ? Math.max.apply(null, cs) : Math.min.apply(null, cs), a = s.opts[cs.indexOf(ext)];
    return { ui: 'choice', intro: 'Du würfelst mit zwei Würfeln und zählst die Augen zusammen.', ask: s.dir === 'max' ? 'Welche Summe kommt am häufigsten vor?' : 'Welche Summe kommt am seltensten vor?', opts: s.opts, a,
      tip: 'Zähle bei jeder Summe, auf wie viele Arten sie entstehen kann. ' + exText(s.opts.map(Number)), show: `Die Summe ${a} entsteht auf ${ext} ${ext === 1 ? 'Art' : 'Arten'}.` };
  };
  SOL.wuerfelmax = (t) => {
    const dir = /häufigsten/.test(t.ask) ? 'max' : 'min', cs = t.opts.map((o) => [o, sumCount(+o)]), best = dir === 'max' ? Math.max.apply(null, cs.map((c) => c[1])) : Math.min.apply(null, cs.map((c) => c[1]));
    const w = cs.filter((c) => c[1] === best); if (w.length !== 1) throw new Error('Summe nicht eindeutig'); return w[0][0];
  };

  /* Strichliste und Säulendiagramm auswerten */
  GEN.ausw = (lv) => {
    const form = lv <= 3 ? 'tally' : pick(['bars', 'tally', 'bars']);
    const qs = lv <= 2 ? ['read', 'most', 'least'] : lv <= 3 ? ['diff', 'total', 'even'] : ['total', 'diff', 'even', 'less']; // nur ablesen: höchstens Stufe 2 (Stoff der 1. und 2. Klasse)
    for (let tries = 0; tries < 300; tries++) {
      const counts = Array.from({ length: 6 }, () => ri(form === 'tally' ? 2 : 3, form === 'tally' ? 14 : 18));
      const mx = Math.max.apply(null, counts), mn = Math.min.apply(null, counts);
      if (counts.filter((c) => c === mx).length !== 1 || counts.filter((c) => c === mn).length !== 1) continue;
      const kind = pick(qs); let q = { k: kind };
      if (kind === 'read') q.f = ri(1, 6);
      else if (kind === 'diff') { const hi = counts.indexOf(mx) + 1, lo = counts.indexOf(mn) + 1; if (chance(0.5)) { q.f1 = hi; q.f2 = lo; } else { const a = ri(1, 6), b = ri(1, 6); if (counts[a - 1] <= counts[b - 1]) continue; q.f1 = a; q.f2 = b; } }
      else if (kind === 'less') q.n = ri(3, 5);
      const step = mx > 12 ? 5 : 2, max = Math.ceil((mx + 1) / step) * step;
      return { name: pick(NAMES), form, counts, q, max: Math.min(max, 20), step: max > 12 ? 5 : 2 };
    }
    throw new Error('ausw');
  };
  const faceNames = [1, 2, 3, 4, 5, 6].map(String);
  REN.ausw = (s) => {
    const c = s.counts, q = s.q;
    const rows = c.map((n, i) => ({ l: String(i + 1), n }));
    const fig = s.form === 'tally' ? S.tally(rows, 'Strichliste: Augenzahl') : S.bars(rows, { max: s.max, step: s.step, head: 'Säulendiagramm: Augenzahl' });
    let ask, a, tip, way;
    if (q.k === 'read') { ask = `Wie oft wurde die ${q.f} gewürfelt?`; a = c[q.f - 1]; tip = s.form === 'tally' ? 'Lies die Zeile der gesuchten Zahl und zähle die Striche. Immer fünf Striche sind ein Bündel.' : 'Lies an der Zahlenachse ab, wo die Säule der gesuchten Zahl endet.'; }
    else if (q.k === 'most') { ask = 'Welche Zahl wurde am häufigsten gewürfelt?'; a = c.indexOf(Math.max.apply(null, c)) + 1; tip = 'Suche die längste Zeile (die höchste Säule).'; }
    else if (q.k === 'least') { ask = 'Welche Zahl wurde am seltensten gewürfelt?'; a = c.indexOf(Math.min.apply(null, c)) + 1; tip = 'Suche die kürzeste Zeile (die niedrigste Säule).'; }
    else if (q.k === 'total') { ask = 'Wie oft wurde insgesamt gewürfelt?'; a = c.reduce((x, y) => x + y, 0); tip = 'Lies jede Zeile (Säule) einzeln ab und zähle alles zusammen.'; way = [c.join(' + ') + ' = ' + a]; }
    else if (q.k === 'diff') { ask = `Wie viel öfter wurde die ${q.f1} als die ${q.f2} gewürfelt?`; a = c[q.f1 - 1] - c[q.f2 - 1]; tip = 'Lies beide Zahlen ab. Wie groß ist der Unterschied?'; way = [`${c[q.f1 - 1]} − ${c[q.f2 - 1]} = ${a}`]; }
    else if (q.k === 'even') { ask = 'Wie oft wurde eine gerade Zahl gewürfelt?'; a = c[1] + c[3] + c[5]; tip = 'Gerade Zahlen auf dem Würfel sind 2, 4 und 6. Lies sie ab und zähle zusammen.'; way = [`${c[1]} + ${c[3]} + ${c[5]} = ${a}`]; }
    else { ask = `Wie oft wurde eine Zahl kleiner als ${q.n} gewürfelt?`; a = c.slice(0, q.n - 1).reduce((x, y) => x + y, 0); tip = `Welche Zahlen sind kleiner als ${q.n}? Lies sie ab und zähle zusammen.`; way = [c.slice(0, q.n - 1).join(' + ') + ' = ' + a]; }
    return padParts([''], [a], { fig, intro: `${s.name} hat einen Würfel mehrmals geworfen. Das Ergebnis steht ${s.form === 'tally' ? 'in der Strichliste' : 'im Säulendiagramm'}.`, ask, tip, show: q.k === 'most' || q.k === 'least' ? `Es ist die ${a}.` : a === 1 ? 'Einmal.' : `Es sind ${a}.`, way });
  };
  /** Daten aus der Zeichnung lesen: Striche zählen bzw. Säulenhöhe an den Gitterlinien messen. */
  function readChart(fig) {
    const out = {};
    if (/class="kn-svg kn-tally"/.test(fig)) {
      const re = /<g class="kn-row" data-l="(\d)"[^>]*>([\s\S]*?)<\/g>/g; let m;
      while ((m = re.exec(fig))) out[m[1]] = (m[2].match(/class="tl"/g) || []).length;
    } else if (/class="kn-svg kn-bars"/.test(fig)) {
      const grid = []; const gr = /<line class="kn-grid"[^>]* y1="([\d.]+)"[^>]*\/><text class="kn-ax"[^>]*>(\d+)<\/text>/g; let g;
      while ((g = gr.exec(fig))) grid.push([parseFloat(g[1]), +g[2]]);
      if (grid.length < 3) throw new Error('Gitter nicht lesbar');
      const y0 = grid.find((x) => x[1] === 0)[0], g1 = grid.find((x) => x[1] > 0), ppu = (y0 - g1[0]) / g1[1];
      const br = /class="kn-bar c\d" data-l="(\d)" data-n="\d+" x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/g; let b;
      while ((b = br.exec(fig))) { const v = parseFloat(b[3]) / ppu; if (Math.abs(v - Math.round(v)) > 0.02) throw new Error('Säule endet nicht auf einem Zahlenwert'); if (Math.abs(parseFloat(b[2]) + parseFloat(b[3]) - y0) > 0.05) throw new Error('Säule steht nicht auf der Grundlinie'); out[b[1]] = Math.round(v); }
    } else throw new Error('keine Auswertung');
    if (Object.keys(out).length !== 6) throw new Error('sechs Zeilen erwartet');
    return out;
  }
  N.readChart = readChart;
  SOL.ausw = (t) => {
    const d = readChart(t.fig), c = [1, 2, 3, 4, 5, 6].map((f) => d[f]), a = t.ask; let m;
    if ((m = /^Wie oft wurde die (\d) gewürfelt\?$/.exec(a))) return [String(c[+m[1] - 1])];
    if (/am häufigsten/.test(a)) { const mx = Math.max.apply(null, c); if (c.filter((x) => x === mx).length !== 1) throw new Error('Höchstwert nicht eindeutig'); return [String(c.indexOf(mx) + 1)]; }
    if (/am seltensten/.test(a)) { const mn = Math.min.apply(null, c); if (c.filter((x) => x === mn).length !== 1) throw new Error('Tiefstwert nicht eindeutig'); return [String(c.indexOf(mn) + 1)]; }
    if (/insgesamt/.test(a)) return [String(c.reduce((x, y) => x + y, 0))];
    if ((m = /^Wie viel öfter wurde die (\d) als die (\d) gewürfelt\?$/.exec(a))) { const v = c[+m[1] - 1] - c[+m[2] - 1]; if (v <= 0) throw new Error('Unterschied nicht positiv'); return [String(v)]; }
    if (/gerade Zahl/.test(a)) return [String(c[1] + c[3] + c[5])];
    if ((m = /kleiner als (\d) gewürfelt/.exec(a))) return [String(c.filter((_, i) => i + 1 < +m[1]).reduce((x, y) => x + y, 0))];
    throw new Error('Frage nicht lesbar');
  };

  /* mindestens ziehen */
  GEN.schub = (lv) => {
    const cols = sample(COLORS, 3), cnt = mkCnt(cols, 2, 6), type = chance(0.5) ? 'color' : 'pair';
    return { cols, cnt, type, tgt: pick(cols) };
  };
  REN.schub = (s) => {
    const total = s.cols.reduce((x, c) => x + s.cnt[c], 0), others = total - s.cnt[s.tgt];
    const a = s.type === 'color' ? others + 1 : s.cols.length + 1;
    return padParts([''], [a], { intro: `In einer Urne liegen ${ballsText(s.cols, s.cnt)}. Du ziehst ohne hinzusehen Kugeln und legst keine zurück.`,
      ask: s.type === 'color' ? `Wie viele Kugeln musst du mindestens ziehen, damit du sicher eine ${ADJ[s.tgt]} Kugel dabei hast?` : 'Wie viele Kugeln musst du mindestens ziehen, damit du sicher zwei Kugeln mit derselben Farbe dabei hast?',
      tip: 'Denke an den schlimmsten Fall: Was ziehst du, wenn du immer Pech hast? Ab wann hilft dir dann die nächste Kugel sicher?',
      show: s.type === 'color' ? `Im schlimmsten Fall ziehst du erst alle ${others} anderen Kugeln. Die nächste ist sicher eine ${ADJ[s.tgt]} Kugel: ${others} + 1 = ${a}.` : `Im schlimmsten Fall ziehst du je eine Kugel jeder Farbe (${s.cols.length}). Die nächste passt sicher: ${s.cols.length} + 1 = ${a}.` });
  };
  SOL.schub = (t) => {
    const re = /(\d+) (rote|blaue|gelbe|grüne)/g; const av = {}; let m; while ((m = re.exec(t.intro))) av[ADJ_REV[m[2]]] = +m[1];
    const cols = Object.keys(av), total = cols.reduce((x, c) => x + av[c], 0);
    const tm = /sicher eine (rote|blaue|gelbe|grüne) Kugel/.exec(t.ask), pair = /zwei Kugeln mit derselben Farbe/.test(t.ask);
    if (!tm && !pair) throw new Error('Frage nicht lesbar');
    const good = (draw) => (pair ? cols.some((c) => draw[c] >= 2) : draw[ADJ_REV[tm[1]]] >= 1);
    // kleinstes k, bei dem JEDE Ziehung von k Kugeln das Ziel enthält (alle Ziehungen aufzählen)
    for (let k = 1; k <= total; k++) {
      let all = true;
      const rec = (i, left, draw) => { if (!all) return; if (i === cols.length) { if (left === 0 && !good(draw)) all = false; return; } for (let x = 0; x <= Math.min(av[cols[i]], left); x++) { draw[cols[i]] = x; rec(i + 1, left - x, draw); } };
      rec(0, k, {});
      if (all) return [String(k)];
    }
    throw new Error('nie sicher');
  };

  const ZUF = {
    1: [['smu', 5], ['meist', 1]],
    2: [['smu', 3], ['meist', 2], ['ausw', 2]],
    3: [['vergl2', 3], ['ausw', 3]], // ab hier Klasse 3/4: „sicher, möglich, unmöglich“ und reines Ablesen bleiben auf Stufe 1 und 2
    4: [['ausw', 3], ['wuerfel1', 2], ['vergl2', 2]],
    5: [['ausw', 3], ['vergl2', 3], ['wuerfel1', 2]],
    6: [['vergl2', 2], ['schub', 2], ['ausw', 2], ['wuerfel1', 1]],
    7: [['wuerfel2', 3], ['schub', 2], ['ausw', 2], ['vergl2', 1]],
    8: [['wuerfelmax', 2], ['wuerfel2', 2], ['vergl2', 2], ['schub', 2], ['ausw', 1]],
  };
  MIX.knzufall = (lv) => { const w = []; ZUF[lv].forEach(([k, n]) => { for (let i = 0; i < n; i++) w.push(k); }); return pick(w); };

  /* ======================= knmuster: Muster und Folgen ======================= */
  /* Regelklasse HYP (ausdrücklich begrenzt, siehe Kopf): add (immer c dazu/weg), mul (immer mal m), div (immer durch m), alt (abwechselnd x, y),
     grow (die Schritte wachsen: d0, d0+e, d0+2e …), fib (Summe der zwei Zahlen davor). Alle Glieder sind ganze Zahlen von 1 bis 100 000. */
  const LIMIT = 100000;
  /** Folge der Länge L nach Regel h ab a1 (fib: ab a1, a2); null, wenn ein Glied keine ganze Zahl von 1 bis LIMIT ist. */
  function simulate(h, a1, a2, L) {
    const a = [a1];
    if (h.k === 'fib') { a.push(a2); while (a.length < L) a.push(a[a.length - 1] + a[a.length - 2]); }
    else if (h.k === 'mul2') { a.push(a2); while (a.length < L) a.push(a[a.length - 2] * h.m); } // nur als Gegenhypothese: zwei verschachtelte „mal m“-Folgen
    else {
      for (let i = 1; i < L; i++) {
        const p = a[i - 1]; let n;
        if (h.k === 'add') n = p + h.c;
        else if (h.k === 'mul') n = p * h.m;
        else if (h.k === 'div') { if (p % h.m) return null; n = p / h.m; }
        else if (h.k === 'alt') n = p + (i % 2 ? h.x : h.y);
        else n = p + h.d0 + (i - 1) * h.e;
        a.push(n);
      }
    }
    return a.every((v) => Number.isInteger(v) && v >= 1 && v <= LIMIT) ? a : null;
  }
  function* hypotheses() {
    for (let c = -60; c <= 60; c++) if (c) yield { k: 'add', c };
    for (let m = 2; m <= 6; m++) { yield { k: 'mul', m }; yield { k: 'div', m }; }
    for (let x = -30; x <= 30; x++) if (x) for (let y = -30; y <= 30; y++) if (y && y !== x) yield { k: 'alt', x, y };
    for (let d0 = -20; d0 <= 20; d0++) for (let e = -6; e <= 6; e++) if (e) yield { k: 'grow', d0, e };
    yield { k: 'fib' };
    for (let m = 2; m <= 10; m++) yield { k: 'mul2', m }; // Gegenhypothese: jede zweite Zahl wird mal m genommen (2, 3, 6, 9, 18, 27 passt auch zu „Schritte wachsen“)
  }
  /** Alle Regeln der Klasse, die zu den gezeigten Gliedern passen (null = Lücke / gesucht), jeweils mit der vollständigen Folge der Länge L. */
  function consistent(shown, L) {
    const out = [];
    for (const h of hypotheses()) {
      const a2s = h.k === 'fib' || h.k === 'mul2' ? (shown[1] !== null ? [shown[1]] : Array.from({ length: 600 }, (_, i) => i + 1)) : [0];
      for (const a2 of a2s) {
        const seq = simulate(h, shown[0], a2, L);
        if (seq && shown.every((v, i) => v === null || v === seq[i])) out.push({ h, seq });
      }
    }
    return out;
  }
  N.hyp = { simulate, consistent };
  const sgn = (x) => (x > 0 ? `${x} dazu` : `${-x} weg`);
  const ruleText = (h) => (h.k === 'add' ? (h.c > 0 ? `Immer ${h.c} dazu` : `Immer ${-h.c} weg`) : h.k === 'mul' ? `Immer mal ${h.m}` : h.k === 'div' ? `Immer durch ${h.m} teilen`
    : h.k === 'alt' ? `Abwechselnd ${sgn(h.x)} und ${sgn(h.y)}` : h.k === 'grow' ? `Erst ${h.d0} dazu, dann ${h.d0 + h.e} dazu, dann ${h.d0 + 2 * h.e} dazu und so weiter` : 'Jede Zahl ist die Summe der zwei Zahlen davor');
  function parseRule(s) {
    let m;
    if ((m = /^Immer (\d+) dazu$/.exec(s))) return { k: 'add', c: +m[1] };
    if ((m = /^Immer (\d+) weg$/.exec(s))) return { k: 'add', c: -m[1] };
    if ((m = /^Immer mal (\d+)$/.exec(s))) return { k: 'mul', m: +m[1] };
    if ((m = /^Immer durch (\d+) teilen$/.exec(s))) return { k: 'div', m: +m[1] };
    if ((m = /^Abwechselnd (\d+) (dazu|weg) und (\d+) (dazu|weg)$/.exec(s))) return { k: 'alt', x: m[2] === 'dazu' ? +m[1] : -m[1], y: m[4] === 'dazu' ? +m[3] : -m[3] };
    if ((m = /^Erst (\d+) dazu, dann (\d+) dazu, dann (\d+) dazu und so weiter$/.exec(s))) { const d0 = +m[1], e = +m[2] - d0; if (+m[3] !== d0 + 2 * e) throw new Error('Regel widersprüchlich'); return { k: 'grow', d0, e }; }
    if (s === 'Jede Zahl ist die Summe der zwei Zahlen davor') return { k: 'fib' };
    throw new Error('Regel nicht lesbar: ' + s);
  }

  /** Regel und Anfang für Stufe lv zufällig wählen. */
  function randRule(lv, only) {
    const kinds = only || [['add', 1, 1, 1, 1, 0, 0, 0], ['mul', 0, 1, 1, 1, 1, 1, 1], ['div', 0, 0, 0, 1, 1, 1, 1], ['alt', 0, 0, 1, 1, 1, 1, 1], ['grow', 0, 0, 0, 0, 1, 1, 1], ['fib', 0, 0, 0, 0, 0, 1, 1]].filter((r) => r[lv] || (lv === 8 && r[7])).map((r) => r[0]);
    const k = pick(kinds), big = lv >= 6;
    if (k === 'add') { const neg = lv >= 3 && chance(0.4); const c = pick(lv <= 2 ? [2, 3, 4, 5, 10] : lv <= 4 ? [3, 4, 6, 7, 8, 9, 11, 12, 25] : [6, 7, 8, 9, 12, 15, 17, 19, 25, 50]); return { h: { k, c: neg ? -c : c }, a1: neg ? ri(c * 5 + 1, c * 8 + 20) : ri(1, 15 + (big ? 100 : 0)), L: 5 }; }
    if (k === 'mul') { const m = lv <= 2 ? 2 : pick(lv <= 5 ? [2, 3] : [2, 3, 4, 5]); return { h: { k, m }, a1: ri(1, m === 2 ? 6 : m === 3 ? 4 : 3), L: m >= 4 ? 4 + 1 : 5 }; }
    if (k === 'div') { const m = pick(lv <= 5 ? [2, 3] : [2, 3, 4, 5]); const base = ri(1, m === 2 ? 5 : 3); return { h: { k, m }, a1: base * Math.pow(m, 4) , L: 5 }; }
    if (k === 'alt') { const x = ri(1, lv <= 4 ? 5 : 12), y = ri(1, lv <= 4 ? 5 : 12); let neg = lv >= 4 && chance(0.4); if (x === y) return randRule(lv, only); const hh = neg ? { k, x: x + y + ri(0, 3), y: -y } : { k, x, y }; return { h: hh, a1: ri(neg ? 10 : 1, neg ? 25 : 20), L: 6 }; }
    if (k === 'grow') { const d0 = ri(1, lv <= 5 ? 3 : 6), e = ri(1, lv <= 6 ? 2 : 4); return { h: { k, d0, e }, a1: ri(1, 10), L: 6 }; }
    return { h: { k: 'fib' }, a1: ri(1, 6), a2: ri(1, 9), L: 6 };
  }
  GEN.num = (lv) => {
    for (let tries = 0; tries < 400; tries++) {
      const ask = lv <= 1 ? 'next' : lv === 2 ? pick(['next', 'gap', 'gap']) : lv <= 4 ? pick(['next', 'gap', 'regel']) : pick(['next', 'gap', 'regel', 'regel']);
      const r = randRule(lv); const seq = simulate(r.h, r.a1, r.a2 || 0, r.L + 1);
      if (!seq) continue;
      const spec = { h: r.h, a1: r.a1, a2: r.a2, L: r.L, ask };
      if (ask === 'gap') { spec.gap = ri(2, r.L - 2); if (r.h.k === 'fib') spec.gap = ri(2, r.L - 2); }
      if (ask === 'regel') {
        const opts = [r.h]; const want = pick(['add', 'mul', 'alt', 'grow', 'fib', 'div']);
        for (let i = 0; i < 60 && opts.length < 4; i++) {
          let d;
          const base = r.h, j = pick([1, 2, 3, 4]);
          if (base.k === 'add') d = j < 3 ? { k: 'add', c: base.c + pick([-2, -1, 1, 2]) } : j === 3 ? { k: 'mul', m: ri(2, 3) } : { k: 'alt', x: Math.abs(base.c), y: Math.abs(base.c) + 1 };
          else if (base.k === 'mul') d = j < 3 ? { k: 'mul', m: base.m + pick([-1, 1]) } : j === 3 ? { k: 'add', c: base.m } : { k: 'grow', d0: 1, e: 1 };
          else if (base.k === 'div') d = j < 3 ? { k: 'div', m: base.m + pick([-1, 1]) } : j === 3 ? { k: 'add', c: -base.m } : { k: 'mul', m: base.m };
          else if (base.k === 'alt') d = j === 1 ? { k: 'alt', x: base.y, y: base.x } : j === 2 ? { k: 'alt', x: base.x + 1, y: base.y } : j === 3 ? { k: 'add', c: base.x + base.y } : { k: 'grow', d0: Math.abs(base.x), e: 1 };
          else if (base.k === 'grow') d = j === 1 ? { k: 'grow', d0: base.d0 + 1, e: base.e } : j === 2 ? { k: 'grow', d0: base.d0, e: base.e + 1 } : j === 3 ? { k: 'add', c: base.d0 + base.e } : { k: 'alt', x: base.d0, y: base.d0 + base.e };
          else d = j === 1 ? { k: 'grow', d0: 1, e: 1 } : j === 2 ? { k: 'mul', m: 2 } : j === 3 ? { k: 'add', c: 2 } : { k: 'alt', x: 1, y: 2 };
          if (d.k === 'add' && d.c === 0) continue; if (d.k === 'mul' && d.m < 2) continue; if (d.k === 'div' && d.m < 2) continue; if (d.k === 'alt' && (d.x === d.y || !d.x || !d.y)) continue; if (d.k === 'grow' && (d.d0 < 1 || d.e < 1)) continue;
          const tx = ruleText(d); if (opts.some((o) => ruleText(o) === tx)) continue;
          opts.push(d);
        }
        if (opts.length < 4) continue;
        spec.opts = shuffle(opts.map(ruleText));
      }
      if (spec.h.k === 'fib' && ask === 'regel') spec.L = 6;
      return spec;
    }
    throw new Error('num');
  };
  REN.num = (s) => {
    const full = simulate(s.h, s.a1, s.a2 || 0, s.L + 1);
    let tokens, a, ask, tip, show;
    if (s.ask === 'next') { tokens = full.slice(0, s.L).map(String).concat(['?']); a = full[s.L]; ask = 'Welche Zahl kommt als Nächstes?'; show = `Als Nächstes kommt ${a}.`; }
    else if (s.ask === 'gap') { tokens = full.slice(0, s.L).map(String); a = full[s.gap]; tokens[s.gap] = '?'; ask = 'Welche Zahl gehört auf den Platz mit dem Fragezeichen?'; show = `Auf den Platz gehört ${a}.`; }
    else { tokens = full.slice(0, s.L).map(String); ask = 'Welche Regel passt zur Zahlenfolge?'; a = ruleText(s.h); show = `Die Regel lautet: ${a}.`; }
    /* Der Tipp passt zur Art der Regel, nennt aber weder die Regel noch die Zahl */
    tip = s.ask === 'regel' ? 'Prüfe jede Regel an den ersten Zahlen der Folge: Stimmt sie für alle Schritte?'
      : s.h.k === 'grow' ? 'Schau auf den Abstand von einer Zahl zur nächsten. Bleibt er gleich oder ändert er sich? Wenn er sich ändert: Wie ändert er sich von Schritt zu Schritt?'
      : s.h.k === 'alt' ? 'Schau auf die Schritte von einer Zahl zur nächsten. Sind sie alle gleich oder wechseln sie sich ab?'
      : s.h.k === 'fib' ? 'Vergleiche eine Zahl mit den beiden Zahlen davor. Kannst du sie aus diesen beiden Zahlen berechnen?'
      : 'Rechne von einer Zahl zur nächsten: Was ist jedes Mal gleich? Prüfe deine Regel an allen Zahlen.';
    const base = { seq: tokens, seqText: 'Zahlenfolge: ' + tokens.join(', '), intro: 'Die Zahlen einer Folge entstehen immer nach derselben Regel.', ask, tip, show };
    return s.ask === 'regel' ? Object.assign(base, { ui: 'choice', opts: s.opts, a }) : Object.assign(base, padParts([''], [a]), { seq: tokens, seqText: base.seqText });
  };
  SOL.num = (t) => {
    const shown = t.seq.map((x) => (x === '?' ? null : Number(x)));
    if (shown.some((v) => v !== null && !Number.isInteger(v))) throw new Error('Folge nicht lesbar');
    const holes = shown.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
    if (t.ui === 'choice') {
      if (holes.length) throw new Error('Regelwahl ohne Lücke');
      const good = t.opts.filter((o) => { const h = parseRule(o), s = simulate(h, shown[0], shown[1], shown.length); return s && s.every((v, i) => v === shown[i]); });
      if (good.length !== 1) throw new Error('Regeln: ' + good.length + ' passen');
      return good[0];
    }
    if (holes.length !== 1) throw new Error('genau eine Lücke erwartet');
    const L = shown.length, pos = holes[0];
    const cons = consistent(shown, Math.max(L, pos + 1));
    if (!cons.length) throw new Error('keine Regel der Klasse passt');
    const vals = new Set(cons.map((c) => c.seq[pos]));
    if (vals.size !== 1) throw new Error('mehrere Antworten: ' + Array.from(vals).join('|'));
    return [String(Array.from(vals)[0])];
  };

  /* Figuren aus Kästchen */
  const cellsRect = (w, h) => { const c = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c.push([x, y]); return c; };
  const FAM = {
    reihe3: { name: 'Türme', f: (n) => cellsRect(3, n) },
    winkel: { name: 'Winkel', f: (n) => { const c = []; for (let y = 0; y <= n; y++) c.push([0, y]); for (let x = 1; x <= n; x++) c.push([x, n]); return c; } },
    kreuz: { name: 'Kreuze', f: (n) => { const c = []; for (let i = 0; i <= 2 * n; i++) { c.push([i, n]); if (i !== n) c.push([n, i]); } return c; } },
    rahmen: { name: 'Rahmen', f: (n) => { const s = n + 2, c = []; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (x === 0 || y === 0 || x === s - 1 || y === s - 1) c.push([x, y]); return c; } },
    treppe: { name: 'Treppen', f: (n) => { const c = []; for (let y = 0; y < n; y++) for (let x = 0; x <= y; x++) c.push([x, y]); return c; } },
    quadrat: { name: 'Quadrate', f: (n) => cellsRect(n, n) },
    rechteck: { name: 'Rechtecke', f: (n) => cellsRect(n + 1, n) },
  };
  N.FAM = FAM;
  const FAMS_BY_LV = { 3: ['reihe3', 'winkel', 'kreuz', 'rahmen'], 4: ['reihe3', 'winkel', 'kreuz', 'rahmen'], 5: ['treppe', 'quadrat', 'rahmen', 'kreuz'], 6: ['treppe', 'quadrat', 'rechteck', 'kreuz'], 7: ['treppe', 'quadrat', 'rechteck', 'rahmen'], 8: ['treppe', 'quadrat', 'rechteck', 'rahmen', 'kreuz'] };
  GEN.fig = (lv) => {
    const fams = FAMS_BY_LV[Math.max(3, lv)] || FAMS_BY_LV[3], fam = pick(fams);
    const kind = lv <= 3 ? pick(['count', 'figw']) : pick(['count', 'count', 'delta', 'figw']);
    if (kind === 'figw') {
      const others = Object.keys(FAM).filter((f) => f !== fam && FAM[f].f(4).length !== FAM[fam].f(4).length);
      const o = pick(others), n = 4;
      const choices = shuffle([{ f: fam, n: 4 }, { f: fam, n: 3 }, { f: fam, n: 5 }, { f: o, n: 4 }]);
      return { fam, kind, choices };
    }
    const n = lv <= 4 ? ri(5, 7) : lv <= 6 ? ri(6, 9) : ri(8, 12);
    return { fam, kind, n };
  };
  REN.fig = (s) => {
    const figs = [1, 2, 3].map((n) => ({ n, cells: FAM[s.fam].f(n) }));
    const base = { fig: S.figs(figs, { more: true }), intro: 'Die Figuren werden immer nach derselben Regel gebaut.', tip: 'Zähle die Kästchen der ersten Figuren. Was kommt von Figur zu Figur dazu? Schaue auch auf die Form.' };
    if (s.kind === 'figw') {
      const letters = ['A', 'B', 'C', 'D'], optFigs = {};
      s.choices.forEach((c, i) => { optFigs[letters[i]] = S.fig1(FAM[c.f].f(c.n), 'Bild ' + letters[i]); });
      const ai = s.choices.findIndex((c) => c.f === s.fam && c.n === 4);
      return Object.assign(base, { ui: 'choice', ask: 'Welches Bild zeigt Figur 4?', opts: letters, optFigs, a: letters[ai], show: `Figur 4 ist Bild ${letters[ai]}.` });
    }
    const c = (n) => FAM[s.fam].f(n).length;
    if (s.kind === 'delta') return Object.assign(base, padParts([''], [c(s.n) - c(s.n - 1)]), { ask: `Wie viele Kästchen kommen von Figur ${s.n - 1} zu Figur ${s.n} dazu?`, show: `${c(s.n)} − ${c(s.n - 1)} = ${c(s.n) - c(s.n - 1)}` });
    return Object.assign(base, padParts([''], [c(s.n)]), { ask: `Wie viele Kästchen hat Figur ${s.n}?`, show: `Figur ${s.n} hat ${c(s.n)} Kästchen.` });
  };
  /** zählt die Kästchen jeder Figur aus der Zeichnung */
  const countCells = (svg) => (svg.match(/class="kn-c"/g) || []).length;
  function figCounts(fig) { const out = []; const re = /<g class="kn-fig" data-n="(\d+)">([\s\S]*?)<\/g>/g; let m; while ((m = re.exec(fig))) out.push([+m[1], countCells(m[2])]); return out; }
  N.figCounts = figCounts;
  /** Kästchenzahl von Figur n: Fortsetzung durch die ersten und zweiten Unterschiede (Klasse: die zweiten Unterschiede sind gleich). */
  function extend(counts, n) {
    if (counts.length < 3 || counts.some((c, i) => c[0] !== i + 1)) throw new Error('drei Figuren in Reihenfolge erwartet');
    const [c1, c2, c3] = counts.map((c) => c[1]), d1 = c2 - c1, e = c3 - c2 - d1;
    return c1 + (n - 1) * d1 + ((n - 1) * (n - 2) / 2) * e;
  }
  SOL.fig = (t) => {
    const counts = figCounts(t.fig);
    if (t.ui === 'choice') {
      const want = extend(counts, 4), hit = t.opts.filter((o) => countCells(t.optFigs[o]) === want);
      if (hit.length !== 1) throw new Error('Figur 4: ' + hit.length + ' Antworten mit passender Kästchenzahl');
      return hit[0];
    }
    let m;
    if ((m = /^Wie viele Kästchen hat Figur (\d+)\?$/.exec(t.ask))) return [String(extend(counts, +m[1]))];
    if ((m = /^Wie viele Kästchen kommen von Figur (\d+) zu Figur (\d+) dazu\?$/.exec(t.ask))) { if (+m[2] !== +m[1] + 1) throw new Error('Nachbarfiguren'); return [String(extend(counts, +m[2]) - extend(counts, +m[1]))]; }
    throw new Error('Frage nicht lesbar');
  };

  /* Formenreihen */
  const PAL = ['kreis-rot', 'quadrat-blau', 'dreieck-gelb', 'raute-gruen', 'kreis-blau', 'quadrat-gelb', 'dreieck-gruen', 'raute-rot', 'kreis-gelb', 'quadrat-gruen', 'dreieck-rot', 'raute-blau'];
  const minPeriod = (u) => { for (let p = 1; p < u.length; p++) if (u.length % p === 0 && u.every((x, i) => x === u[i % p])) return p; return u.length; };
  GEN.per = (lv) => {
    for (let tries = 0; tries < 200; tries++) {
      const p = lv <= 2 ? ri(2, 3) : lv <= 4 ? ri(2, 4) : ri(3, 5), pal = sample(PAL, lv <= 2 ? 2 : ri(2, 4)), unit = Array.from({ length: p }, () => pick(pal));
      if (minPeriod(unit) !== p || new Set(unit).size < 2) continue;
      const L = Math.min(12, 2 * p + ri(1, p));
      const kind = lv <= 2 ? 'next' : pick(['next', 'pos']);
      const pos = kind === 'pos' ? ri(L + 3, lv <= 4 ? 20 : 40) : L + 1;
      const target = unit[(pos - 1) % p];
      const rest = PAL.filter((x) => x !== target), dist = shuffle(unit.filter((x) => x !== target).concat(sample(rest, 3))).filter((v, i, a) => a.indexOf(v) === i && v !== target).slice(0, 3);
      if (dist.length < 3) continue;
      /* Rot und Grün derselben Form sehen für manche Kinder gleich aus: nie beide in einer Aufgabe */
      const all = unit.concat([target], dist), sh = (id) => id.split('-')[0], rg = (id) => /-(rot|gruen)$/.test(id);
      if (all.some((x) => rg(x) && all.some((y) => y !== x && rg(y) && sh(x) === sh(y)))) continue;
      return { unit, L, kind, pos, opts: shuffle([target].concat(dist)) };
    }
    throw new Error('per');
  };
  REN.per = (s) => {
    const shown = Array.from({ length: s.L }, (_, i) => s.unit[i % s.unit.length]), letters = ['A', 'B', 'C', 'D'], optFigs = {};
    s.opts.forEach((id, i) => { optFigs[letters[i]] = S.shape1(id); });
    const target = s.unit[(s.pos - 1) % s.unit.length];
    const fig = s.kind === 'next' ? S.shapes(shown.concat(['kreis-grau']), { hole: s.L }) : S.shapes(shown, { more: true });
    return { ui: 'choice', fig, intro: 'Die Formen werden immer nach demselben Muster aneinandergereiht.', ask: s.kind === 'next' ? 'Welche Form gehört an den Platz mit dem Fragezeichen?' : `Welche Form steht an der ${s.pos}. Stelle?`,
      opts: letters, optFigs, a: letters[s.opts.indexOf(target)], tip: s.kind === 'next' ? 'Finde den Teil, der sich wiederholt. Wie viele Formen hat er?' : 'Finde den Teil, der sich wiederholt. Wie oft passt er in die ersten Stellen? Was bleibt übrig?', show: `Es ist ${S.shapeNP(target)}.` };
  };
  SOL.per = (t) => {
    const shown = []; const re = /class="kn-sh" fill="[^"]*" stroke="[^"]*" stroke-width="[^"]*" data-i="(\d+)" data-id="([a-z]+-[a-z]+)"/g; let m; while ((m = re.exec(t.fig))) shown[+m[1] - 1] = m[2];
    const L = shown.length; let N1;
    const pm = /an der (\d+)\. Stelle/.exec(t.ask);
    N1 = pm ? +pm[1] : L + 1;
    const cands = new Set();
    for (let p = 1; p <= Math.floor(L / 2); p++) if (shown.every((x, i) => x === shown[i % p])) cands.add(shown[(N1 - 1) % p]);
    if (cands.size !== 1) throw new Error('Muster nicht eindeutig: ' + Array.from(cands).join('|'));
    const want = Array.from(cands)[0];
    const hit = t.opts.filter((o) => new RegExp('data-id="' + want + '"').test(t.optFigs[o]));
    if (hit.length !== 1) throw new Error('Antwort nicht eindeutig');
    return hit[0];
  };

  const MUS = {
    1: [['num', 4], ['per', 2]],
    2: [['num', 4], ['per', 2]],
    3: [['num', 3], ['fig', 3], ['per', 1]],
    4: [['num', 3], ['fig', 2], ['per', 2]],
    5: [['num', 3], ['fig', 3], ['per', 1]],
    6: [['num', 4], ['fig', 2], ['per', 1]],
    7: [['num', 3], ['fig', 3], ['per', 2]],
    8: [['num', 4], ['fig', 3], ['per', 1]],
  };
  MIX.knmuster = (lv) => { const w = []; MUS[lv].forEach(([k, n]) => { for (let i = 0; i < n; i++) w.push(k); }); return pick(w); };

  /* ======================= knlogik: Logikrätsel ======================= */
  /* Jede Eigenschaft hat einen festen Satzbau, bei dem Artikel und Fall immer gleich bleiben (Eigenschaftswort steckt im Hauptwort):
       „Mia hat das Hobby Tennis.“ – „Mia hat nicht das Hobby Tennis.“ – „Das Kind mit dem Hobby Tennis hat die Lieblingsfarbe Rot.“
     Die Beispielwerte stehen ohne Artikel und ohne Beugung (Namen der Hobbys, Farben, Tiere …), darum gibt es keine Fallfehler. */
  const LCATS = {
    hobby: { noun: 'Hobby', art: 'das', dat: 'dem', verb: 'hat', indef: 'ein anderes Hobby', items: ['Fußball', 'Tennis', 'Schach', 'Lesen', 'Schwimmen', 'Malen', 'Tanzen', 'Reiten'] },
    farbe: { noun: 'Lieblingsfarbe', art: 'die', dat: 'der', verb: 'hat', indef: 'eine andere Lieblingsfarbe', items: ['Rot', 'Blau', 'Grün', 'Gelb', 'Lila', 'Orange'] },
    tier: { noun: 'Haustier', art: 'das', dat: 'dem', verb: 'hat', indef: 'ein anderes Haustier', items: ['Hund', 'Katze', 'Hase', 'Fisch', 'Vogel', 'Pferd'] },
    fach: { noun: 'Lieblingsfach', art: 'das', dat: 'dem', verb: 'hat', indef: 'ein anderes Lieblingsfach', items: ['Mathe', 'Kunst', 'Musik', 'Sport', 'Deutsch', 'Werken'] },
    essen: { noun: 'Lieblingsessen', art: 'das', dat: 'dem', verb: 'hat', indef: 'ein anderes Lieblingsessen', items: ['Pizza', 'Nudeln', 'Reis', 'Suppe', 'Salat', 'Kartoffeln'] },
    instr: { noun: 'Instrument', art: 'das', dat: 'dem', verb: 'lernt', indef: 'ein anderes Instrument', items: ['Flöte', 'Geige', 'Klavier', 'Gitarre', 'Trompete', 'Schlagzeug'] },
  };
  N.LCATS = LCATS;
  const npOf = (cat, x) => `${LCATS[cat].art} ${LCATS[cat].noun} ${x}`;
  const relOf = (cat, x) => `mit ${LCATS[cat].dat} ${LCATS[cat].noun} ${x}`;
  const permsOf = (n) => { const out = []; const rec = (pre, rest) => { if (!rest.length) { out.push(pre); return; } rest.forEach((x, i) => rec(pre.concat(x), rest.filter((_, j) => j !== i))); }; rec([], Array.from({ length: n }, (_, i) => i)); return out; };
  const PERMS = { 3: permsOf(3), 4: permsOf(4) };
  /* Hinweise als Daten: ['pos', p, c, x] | ['neg', p, c, x] | ['or', p1, p2, c, x] | ['nor', p1, p2, c, x] | ['link', c1, x1, c2, x2] | ['nlink', c1, x1, c2, x2]
     (p = Kind, c = Eigenschaft, x = Wert; sol[c][p] = Wert des Kindes p). */
  const holderOf = (sol, c, x) => sol[c].indexOf(x);
  function clueTrue(sol, cl) {
    switch (cl[0]) {
      case 'pos': return sol[cl[2]][cl[1]] === cl[3];
      case 'neg': return sol[cl[2]][cl[1]] !== cl[3];
      case 'or': { const h = holderOf(sol, cl[3], cl[4]); return h === cl[1] || h === cl[2]; }
      case 'nor': { const h = holderOf(sol, cl[3], cl[4]); return h !== cl[1] && h !== cl[2]; }
      case 'link': return holderOf(sol, cl[1], cl[2]) === holderOf(sol, cl[3], cl[4]);
      default: return holderOf(sol, cl[1], cl[2]) !== holderOf(sol, cl[3], cl[4]);
    }
  }
  function allSolutions(n, nc, clues) {
    const out = [];
    const rec = (c, sol) => { if (c === nc) { if (clues.every((cl) => clueTrue(sol, cl))) out.push(sol.map((r) => r.slice())); return; } PERMS[n].forEach((pm) => { sol[c] = pm; rec(c + 1, sol); }); };
    rec(0, []);
    return out;
  }
  /** Vereinfachter Löser („Streichen in der Tabelle“): wendet die Hinweise an und streicht, bis nichts mehr geht. → { solved, steps, first } */
  function propagate(n, nc, clues) {
    const cand = Array.from({ length: nc }, () => Array.from({ length: n }, () => new Set(Array.from({ length: n }, (_, i) => i))));
    let steps = 0, first = -1;
    const rm = (c, p, x, why) => { if (cand[c][p].has(x)) { cand[c][p].delete(x); return true; } return false; };
    const setOnly = (c, p, x) => { let ch = false; Array.from(cand[c][p]).forEach((y) => { if (y !== x) { cand[c][p].delete(y); ch = true; } }); return ch; };
    const who = (c, x) => cand[c].map((s, p) => (s.has(x) ? p : -1)).filter((p) => p >= 0);
    const order = clues.map((cl, i) => i).sort((a, b) => ['pos', 'link', 'or', 'nor', 'neg', 'nlink'].indexOf(clues[a][0]) - ['pos', 'link', 'or', 'nor', 'neg', 'nlink'].indexOf(clues[b][0]));
    for (let round = 0; round < 40; round++) {
      let changed = false;
      for (const i of order) {
        const cl = clues[i]; let ch = false;
        if (cl[0] === 'pos') ch = setOnly(cl[2], cl[1], cl[3]);
        else if (cl[0] === 'neg') ch = rm(cl[2], cl[1], cl[3]);
        else if (cl[0] === 'or') { for (let p = 0; p < n; p++) if (p !== cl[1] && p !== cl[2]) ch = rm(cl[3], p, cl[4]) || ch; }
        else if (cl[0] === 'nor') { ch = rm(cl[3], cl[1], cl[4]); ch = rm(cl[3], cl[2], cl[4]) || ch; }
        else if (cl[0] === 'link') { const a = who(cl[1], cl[2]), b = who(cl[3], cl[4]); a.forEach((p) => { if (!b.includes(p)) ch = rm(cl[1], p, cl[2]) || ch; }); b.forEach((p) => { if (!a.includes(p)) ch = rm(cl[3], p, cl[4]) || ch; }); }
        else { for (let p = 0; p < n; p++) { if (cand[cl[1]][p].size === 1 && cand[cl[1]][p].has(cl[2])) ch = rm(cl[3], p, cl[4]) || ch; if (cand[cl[3]][p].size === 1 && cand[cl[3]][p].has(cl[4])) ch = rm(cl[1], p, cl[2]) || ch; } }
        if (ch) { changed = true; steps++; if (first < 0) first = i; }
      }
      for (let c = 0; c < nc; c++) {
        for (let p = 0; p < n; p++) if (cand[c][p].size === 1) { const x = Array.from(cand[c][p])[0]; for (let q = 0; q < n; q++) if (q !== p && cand[c][q].delete(x)) { changed = true; steps++; } }
        for (let x = 0; x < n; x++) { const w = who(c, x); if (w.length === 1 && cand[c][w[0]].size > 1) { setOnly(c, w[0], x); changed = true; steps++; } }
      }
      if (!changed) break;
    }
    const solved = cand.every((r) => r.every((s) => s.size === 1));
    return { solved, steps, first, cand };
  }
  N.propagate = propagate;
  const LV_LOGIK = {
    1: { n: 3, nc: 1, types: ['pos', 'neg'], h: [2, 3], need: [], maxPos: 9 },
    2: { n: 3, nc: 1, types: ['neg', 'neg', 'neg', 'pos'], h: [3, 3], need: [], maxPos: 1, minNeg: 2 },
    3: { n: 3, nc: 1, types: ['or', 'nor', 'neg', 'pos'], h: [2, 4], need: ['or', 'nor'] },
    4: { n: 4, nc: 1, types: ['pos', 'neg'], h: [3, 4], need: [] },
    5: { n: 4, nc: 1, types: ['neg', 'or', 'nor', 'pos'], h: [4, 5], need: ['or', 'nor'] },
    6: { n: 3, nc: 2, types: ['pos', 'neg', 'link'], h: [4, 5], need: ['link'] },
    7: { n: 3, nc: 2, types: ['neg', 'link', 'nlink', 'or', 'nor'], h: [4, 6], need: ['link', 'nlink'], noPos: true },
    8: { n: 4, nc: 2, types: ['pos', 'neg', 'link', 'nlink', 'or'], h: [6, 8], need: ['link'], maxPos: 2 },
  };
  function candClues(n, nc, sol, types) {
    const out = [];
    for (let c = 0; c < nc; c++) for (let p = 0; p < n; p++) for (let x = 0; x < n; x++) {
      if (types.includes('pos') && sol[c][p] === x) out.push(['pos', p, c, x]);
      if (types.includes('neg') && sol[c][p] !== x) out.push(['neg', p, c, x]);
    }
    for (let c = 0; c < nc; c++) for (let x = 0; x < n; x++) for (let p1 = 0; p1 < n; p1++) for (let p2 = p1 + 1; p2 < n; p2++) {
      const h = sol[c].indexOf(x);
      if (types.includes('or') && (h === p1 || h === p2)) out.push(['or', p1, p2, c, x]);
      if (types.includes('nor') && h !== p1 && h !== p2) out.push(['nor', p1, p2, c, x]);
    }
    for (let c1 = 0; c1 < nc; c1++) for (let c2 = 0; c2 < nc; c2++) if (c1 !== c2) for (let x1 = 0; x1 < n; x1++) for (let x2 = 0; x2 < n; x2++) {
      const same = sol[c1].indexOf(x1) === sol[c2].indexOf(x2);
      if (types.includes('link') && same) out.push(['link', c1, x1, c2, x2]);
      if (types.includes('nlink') && !same) out.push(['nlink', c1, x1, c2, x2]);
    }
    return out;
  }
  GEN.logik = (lv) => {
    const P = LV_LOGIK[lv];
    for (let tries = 0; tries < 600; tries++) {
      const names = distinctInitials(P.n), cats = sample(Object.keys(LCATS), P.nc);
      const items = cats.map((c) => sample(LCATS[c].items, P.n)), sol = cats.map(() => shuffle(Array.from({ length: P.n }, (_, i) => i)));
      const pool = shuffle(candClues(P.n, P.nc, sol, P.types));
      let cl = [];
      for (const c of pool) { cl.push(c); if (allSolutions(P.n, P.nc, cl).length === 1) break; if (cl.length > P.h[1] + 3) break; }
      if (allSolutions(P.n, P.nc, cl).length !== 1) continue;
      for (const c of shuffle(cl.slice())) { const rest = cl.filter((x) => x !== c); if (allSolutions(P.n, P.nc, rest).length === 1) cl = rest; }
      if (cl.length < P.h[0] || cl.length > P.h[1]) continue;
      const kinds = cl.map((c) => c[0]);
      if (P.need.length && !P.need.some((k) => kinds.includes(k))) continue;
      if (P.noPos && kinds.includes('pos')) continue;
      if (P.maxPos !== undefined && kinds.filter((k) => k === 'pos').length > P.maxPos) continue;
      if (P.minNeg && kinds.filter((k) => k === 'neg').length < P.minNeg) continue;
      cl = shuffle(cl);
      const pr = propagate(P.n, P.nc, cl);
      if (!pr.solved) continue;
      if (P.minSteps && pr.steps < P.minSteps) continue;
      if (lv <= 3 && pr.steps > 6) continue;
      return { names, cats, items, sol, clues: cl };
    }
    throw new Error('logik');
  };
  const clueText = (cl, s) => {
    const nm = (p) => s.names[p], cat = (c) => s.cats[c], it = (c, x) => s.items[c][x];
    switch (cl[0]) {
      case 'pos': return `${nm(cl[1])} ${LCATS[cat(cl[2])].verb} ${npOf(cat(cl[2]), it(cl[2], cl[3]))}.`;
      case 'neg': return `${nm(cl[1])} ${LCATS[cat(cl[2])].verb} nicht ${npOf(cat(cl[2]), it(cl[2], cl[3]))}.`;
      case 'or': return `Entweder ${nm(cl[1])} oder ${nm(cl[2])} ${LCATS[cat(cl[3])].verb} ${npOf(cat(cl[3]), it(cl[3], cl[4]))}.`;
      case 'nor': return `Weder ${nm(cl[1])} noch ${nm(cl[2])} ${LCATS[cat(cl[3])].verb} ${npOf(cat(cl[3]), it(cl[3], cl[4]))}.`;
      case 'link': return `Das Kind ${relOf(cat(cl[1]), it(cl[1], cl[2]))} ${LCATS[cat(cl[3])].verb} ${npOf(cat(cl[3]), it(cl[3], cl[4]))}.`;
      default: return `Das Kind ${relOf(cat(cl[1]), it(cl[1], cl[2]))} ${LCATS[cat(cl[3])].verb} nicht ${npOf(cat(cl[3]), it(cl[3], cl[4]))}.`;
    }
  };
  REN.logik = (s) => {
    const n = s.names.length, nc = s.cats.length;
    const intro = `${joinDe(s.names)} haben je ` + s.cats.map((c, i) => (nc === 1 ? `${LCATS[c].indef}: ${joinDe(s.items[i])}` : `${LCATS[c].indef} (${joinDe(s.items[i])})`)).join(' und je ') + '.';
    const hints = s.clues.map((c) => clueText(c, s));
    const pr = propagate(n, nc, s.clues);
    const a = s.sol.map((row) => row.slice());
    return { ui: 'grid', intro, lines: hints, hints, names: s.names, cats: s.cats.map((c, i) => ({ id: c, head: LCATS[c].noun, items: s.items[i].slice() })),
      ask: nc === 1 ? 'Was gehört zu welchem Kind? Tippe in der Tabelle für jedes Kind die richtige Antwort an.' : 'Was gehört zu welchem Kind? Tippe in den Tabellen für jedes Kind die richtigen Antworten an.',
      a, hl: Math.max(0, pr.first), tip: `Beginne mit Hinweis ${Math.max(0, pr.first) + 1}. Was folgt daraus? Streiche in der Tabelle durch, was nicht mehr geht.`,
      show: s.names.map((nm, p) => `${nm}: ${s.cats.map((c, i) => s.items[i][s.sol[i][p]]).join(', ')}`).join(' – ') };
  };
  /* Löser: liest Hinweise aus dem Text (feste Satzbauten, jeder andere Satz wird abgelehnt) und zählt ALLE Zuordnungen, die alle Hinweise erfüllen. */
  function parseClues(t) {
    const names = t.names, cats = t.cats, table = new Map();
    const add = (sentence, cl) => { if (table.has(sentence)) throw new Error('Satz doppelt deutbar: ' + sentence); table.set(sentence, cl); };
    cats.forEach((cat, c) => {
      const D = LCATS[cat.id];
      cat.items.forEach((it, x) => {
        names.forEach((nm, p) => {
          add(`${nm} ${D.verb} ${npOf(cat.id, it)}.`, ['pos', p, c, x]);
          add(`${nm} ${D.verb} nicht ${npOf(cat.id, it)}.`, ['neg', p, c, x]);
          names.forEach((nm2, p2) => { if (p2 > p) { add(`Entweder ${nm} oder ${nm2} ${D.verb} ${npOf(cat.id, it)}.`, ['or', p, p2, c, x]); add(`Weder ${nm} noch ${nm2} ${D.verb} ${npOf(cat.id, it)}.`, ['nor', p, p2, c, x]); } });
        });
        cats.forEach((cat2, c2) => { if (c2 !== c) cat2.items.forEach((it2, x2) => {
          const D2 = LCATS[cat2.id];
          add(`Das Kind ${relOf(cat.id, it)} ${D2.verb} ${npOf(cat2.id, it2)}.`, ['link', c, x, c2, x2]);
          add(`Das Kind ${relOf(cat.id, it)} ${D2.verb} nicht ${npOf(cat2.id, it2)}.`, ['nlink', c, x, c2, x2]);
        }); });
      });
    });
    return t.hints.map((h) => { if (!table.has(h)) throw new Error('Hinweis nicht lesbar: ' + h); return table.get(h); });
  }
  SOL.logik = (t) => {
    const n = t.names.length, nc = t.cats.length, clues = parseClues(t), sols = allSolutions(n, nc, clues);
    if (sols.length !== 1) throw new Error('Zuordnungen, die alle Hinweise erfüllen: ' + sols.length);
    return sols[0];
  };
  N.parseClues = parseClues; N.allSolutions = allSolutions;

  /* ======================= knwaage: Waagenrätsel ======================= */
  /* Jede Form hat ein verborgenes ganzzahliges Gewicht. Jede Waage (Zeichnung) ist im Gleichgewicht: links und rechts liegt gleich viel.
     Fragen: „Wie schwer ist ▲?“ (eine Form hat ein bekanntes Gewicht), „Wie viele ● brauchst du rechts?“ (Fragewaage), „Welche Aussage stimmt?“ (Vergleich). */
  const GL = S.GLYPHS;
  const wsum = (cnt, w) => cnt.reduce((s, c, i) => s + c * w[i], 0);
  function allScales(k, w, cancel) {
    const out = [], MAXC = 4;
    const rec = (i, l, r) => {
      if (i === k) { const nl = l.reduce((a, b) => a + b, 0), nr = r.reduce((a, b) => a + b, 0); if (nl && nr && nl <= 6 && nr <= 6 && wsum(l, w) === wsum(r, w)) out.push({ l: l.slice(), r: r.slice() }); return; }
      for (let a = 0; a <= MAXC; a++) for (let b = 0; b <= MAXC; b++) { if (!cancel && a && b) continue; l[i] = a; r[i] = b; rec(i + 1, l, r); }
    };
    rec(0, [], []);
    return out;
  }
  const itemsOf = (cnt) => { const a = []; cnt.forEach((c, i) => { for (let j = 0; j < c; j++) a.push(i); }); return a; };
  const WLV = {
    1: { k: 2, ns: 1, q: ['anker'], W: 6, cancel: false },
    2: { k: 2, ns: 1, q: ['ratio'], W: 8, cancel: false },
    3: { k: 3, ns: 2, q: ['anker'], W: 6, cancel: false },
    4: { k: 3, ns: 2, q: ['ratio'], W: 8, cancel: false },
    5: { k: 3, ns: 2, q: ['cmp', 'ratio'], W: 9, cancel: false },
    6: { k: 3, ns: 2, q: ['ratio', 'anker', 'cmp'], W: 9, cancel: true },
    7: { k: 4, ns: 3, q: ['anker', 'ratio'], W: 7, cancel: false },
    8: { k: 4, ns: 3, q: ['anker', 'ratio', 'cmp'], W: 9, cancel: true },
  };
  GEN.waage = (lv) => {
    const P = WLV[lv];
    for (let tries = 0; tries < 300; tries++) {
      const w = Array.from({ length: P.k }, () => ri(1, P.W));
      if (new Set(w).size < P.k) continue; // verschiedene Formen wiegen verschieden viel (steht im Text)
      const pool = allScales(P.k, w, P.cancel);
      if (pool.length < P.ns) continue;
      const scales = sample(pool, P.ns);
      if (rankOf(scales.map((x) => x.l.map((c, i) => c - x.r[i])), P.k) !== P.ns) continue; // keine überflüssige Waage
      const used = new Set(); scales.forEach((s) => s.l.concat(s.r).forEach((c, i) => { if (c) used.add(i % P.k); }));
      if (used.size < P.k) continue;
      const qk = pick(P.q);
      let spec = { w, k: P.k, scales, qk };
      if (qk === 'anker') { const a = ri(0, P.k - 1); let b = ri(0, P.k - 1); if (b === a) b = (a + 1) % P.k; const unit = ri(1, lv <= 4 ? 3 : 5); spec.a = a; spec.b = b; spec.g = w[a] * unit; spec.unit = unit; }
      else if (qk === 'ratio') {
        const tgt = ri(0, P.k - 1), left = []; const lc = Array(P.k).fill(0);
        for (let i = 0; i < P.k; i++) if (i !== tgt && chance(0.7)) lc[i] = ri(1, 2);
        if (!lc.some((c) => c)) lc[(tgt + 1) % P.k] = 1;
        const lw = wsum(lc, w); if (lw % w[tgt]) continue; if (lw / w[tgt] > 9 || lw / w[tgt] < 2) continue;
        spec.tgt = tgt; spec.lc = lc;
      } else {
        const pairs = []; for (let i = 0; i < P.k; i++) for (let j = i + 1; j < P.k; j++) pairs.push([i, j]);
        const alts = ['schwerer als', 'leichter als', 'gleich schwer wie'];
        const stat = (i, j) => (w[i] > w[j] ? 'schwerer als' : w[i] < w[j] ? 'leichter als' : 'gleich schwer wie');
        const chosen = sample(pairs, Math.min(4, pairs.length)).map(([i, j]) => (chance(0.5) ? [i, j] : [j, i]));
        const trueIdx = ri(0, chosen.length - 1);
        spec.stm = chosen.map(([i, j], idx) => [i, j, idx === trueIdx ? stat(i, j) : pick(alts.filter((x) => x !== stat(i, j)))]);
        spec.ti = trueIdx;
      }
      return spec;
    }
    throw new Error('waage');
  };
  const WSTM = (g, i, j, st) => `${GL[i]} ist ${st} ${GL[j]}.`;
  REN.waage = (s) => {
    const sc = s.scales.map((x) => ({ l: itemsOf(x.l), r: itemsOf(x.r) }));
    let lines = [], ask, base = {};
    if (s.qk === 'anker') {
      lines = [`Ein ${GL[s.a]} wiegt ${s.g} g.`]; ask = `Wie schwer ist ein ${GL[s.b]}?`;
      const unitG = s.g / s.w[s.a]; base = padParts(['Gramm'], [s.w[s.b] * unitG], { show: `Ein ${GL[s.b]} wiegt ${s.w[s.b] * unitG} g.`, way: s.w.map((x, i) => `${GL[i]} = ${x * unitG} g`), tip: 'Alle Waagen sind im Gleichgewicht. Suche die Waage, auf der du ein Gewicht schon kennst, und tausche Form gegen Gewicht.' });
    } else if (s.qk === 'ratio') {
      sc.push({ l: itemsOf(s.lc), r: null, q: true }); ask = `Wie viele ${GL[s.tgt]} brauchst du rechts, damit die Waage mit dem Fragezeichen im Gleichgewicht ist?`;
      const n = wsum(s.lc, s.w) / s.w[s.tgt]; const g = s.w.reduce((a, b) => gcd(a, b), 0);
      base = padParts([''], [n], { show: `Rechts brauchst du ${n} ${GL[s.tgt]}.`, way: ['Gewichte in Einheiten: ' + s.w.map((x, i) => `${GL[i]} = ${x / g}`).join(', ')], tip: 'Alle Waagen sind im Gleichgewicht: Auf beiden Seiten liegt gleich viel. Welche Form kannst du durch andere Formen ersetzen?' });
    } else {
      ask = 'Welche Aussage stimmt?';
      const opts = s.stm.map(([i, j, st]) => WSTM(0, i, j, st));
      base = { ui: 'choice', opts, a: opts[s.ti], show: `Richtig ist: ${opts[s.ti]}`, tip: 'Alle Waagen sind im Gleichgewicht. Vergleiche die Formen miteinander: Welche kannst du durch andere ersetzen?' };
    }
    return Object.assign(base, { fig: S.scales(sc), intro: 'Alle Waagen sind im Gleichgewicht. Gleiche Formen wiegen gleich viel, verschiedene Formen wiegen verschieden viel.', lines: lines.length ? lines : undefined, ask });
  };
  /** Rang einer kleinen ganzzahligen Matrix (exakt: ganzzahliges Eliminieren, Zeilen werden gekürzt; die Einträge bleiben klein) */
  function rankOf(rows, k) {
    const m = rows.map((r) => r.slice());
    const g = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
    let rank = 0;
    for (let c = 0; c < k && rank < m.length; c++) {
      let p = -1; for (let r = rank; r < m.length; r++) if (m[r][c] !== 0) { p = r; break; }
      if (p < 0) continue;
      const t = m[rank]; m[rank] = m[p]; m[p] = t;
      for (let r = 0; r < m.length; r++) {
        if (r === rank || m[r][c] === 0) continue;
        const f = m[r][c], d = m[rank][c];
        m[r] = m[r].map((x, i) => x * d - f * m[rank][i]);
        const gg = m[r].reduce((acc, x) => g(acc, x), 0) || 1;
        m[r] = m[r].map((x) => x / gg);
      }
      rank++;
    }
    return rank;
  }
  N.rankOf = rankOf;
  /** Waagen, Anker und Frage aus der Zeichnung und dem Text lesen. */
  function readScales(fig) {
    const out = [];
    const gs = fig.split('<g class="kn-scale"').slice(1);
    gs.forEach((chunk) => {
      const isQ = /^ data-i="\d+" data-q="1"/.test(chunk), pans = chunk.split('<g class="kn-pan"').slice(1), sides = {};
      pans.forEach((p) => { const side = /data-side="([LR])"/.exec(p)[1]; const cnt = []; const ir = /class="kn-it" [^>]*data-s="(\d)"/g; let x; while ((x = ir.exec(p))) cnt[+x[1]] = (cnt[+x[1]] || 0) + 1; sides[side] = { cnt, slot: /class="kn-slot"/.test(p) }; });
      out.push({ q: isQ, l: sides.L, r: sides.R });
    });
    return out;
  }
  SOL.waage = (t) => {
    const sc = readScales(t.fig), k = 4, bal = sc.filter((s) => !s.q), qs = sc.filter((s) => s.q);
    let kk = Math.max(2, 1 + Math.max.apply(null, sc.map((s) => [s.l, s.r].reduce((m, side) => Math.max(m, side.cnt.length - 1), 0))));
    // Auch Formen, die nur in der Frage oder den Antworten vorkommen, zählen mit (sie müssten durch die Waagen festgelegt sein)
    (String(t.ask) + ' ' + (t.lines || []).join(' ') + ' ' + (t.opts || []).join(' ')).split('').forEach((c) => { const g = GL.indexOf(c); if (g >= 0) kk = Math.max(kk, g + 1); });
    const vec = (side, n) => Array.from({ length: n }, (_, i) => side.cnt[i] || 0);
    const rows = bal.map((s) => { const a = vec(s.l, kk), b = vec(s.r, kk); return a.map((x, i) => x - b[i]); });
    if (kk - rankOf(rows, kk) !== 1) throw new Error('Die Waagen legen die Gewichte nicht bis auf den Maßstab fest');
    const ok = (w) => new Set(w).size === w.length && rows.every((r) => r.reduce((a, c, i) => a + c * w[i], 0) === 0);
    const enumAll = (fixed, M) => { const out = []; const rec = (i, w) => { if (i === kk) { if (ok(w)) out.push(w.slice()); return; } if (fixed[i] !== undefined) { w[i] = fixed[i]; rec(i + 1, w); return; } for (let x = 1; x <= M; x++) { w[i] = x; rec(i + 1, w); } }; rec(0, []); return out; };
    const glyph = (c) => GL.indexOf(c);
    if (t.ui === 'choice') {
      const sols = enumAll({}, kk >= 4 ? 9 : 14); if (!sols.length) throw new Error('keine Gewichte passen');
      const truth = (o) => { const m = /^(.) ist (schwerer als|leichter als|gleich schwer wie) (.)\.$/.exec(o); const i = glyph(m[1]), j = glyph(m[3]); const vals = sols.map((w) => (w[i] > w[j] ? 'schwerer als' : w[i] < w[j] ? 'leichter als' : 'gleich schwer wie')); return vals.every((v) => v === m[2]) ? 1 : vals.some((v) => v === m[2]) ? 0.5 : 0; };
      const tr = t.opts.map(truth), good = t.opts.filter((o, i) => tr[i] === 1);
      if (good.length !== 1 || tr.some((v) => v === 0.5)) throw new Error('Aussagen: ' + tr.join(','));
      return good[0];
    }
    const am = /^Ein (.) wiegt (\d+) g\.$/.exec((t.lines || [])[0] || '');
    if (am) {
      const fixed = {}; fixed[glyph(am[1])] = +am[2]; const sols = enumAll(fixed, 60);
      const bm = /Wie schwer ist ein (.)\?/.exec(t.ask), b = glyph(bm[1]);
      if (b >= kk || glyph(am[1]) >= kk) throw new Error('Eine gefragte Form kommt auf keiner Waage vor');
      const vals = new Set(sols.map((w) => w[b])); if (!sols.length || vals.size !== 1) throw new Error('Gewicht nicht eindeutig: ' + Array.from(vals).join('|'));
      return [String(Array.from(vals)[0])];
    }
    if (qs.length !== 1) throw new Error('Fragewaage erwartet');
    const sols = enumAll({}, kk >= 4 ? 9 : 14), tg = glyph(/Wie viele (.) brauchst/.exec(t.ask)[1]), lv = vec(qs[0].l, kk);
    if (tg >= kk) throw new Error('Die gesuchte Form kommt auf keiner Waage vor');
    if (!sols.length) throw new Error('keine Gewichte passen');
    const vals = new Set(sols.map((w) => { const a = wsum(lv, w); return a % w[tg] === 0 ? a / w[tg] : -1; }));
    if (vals.size !== 1 || vals.has(-1)) throw new Error('Anzahl nicht eindeutig: ' + Array.from(vals).join('|'));
    return [String(Array.from(vals)[0])];
  };
  MIX.knwaage = () => 'waage';
  MIX.knlogik = () => 'logik';

  /* ======================= knzahl: Zahlenrätsel ======================= */
  const digitSum = (x) => String(x).split('').reduce((a, d) => a + Number(d), 0);
  /** Ziffern einer Zahl; fehlt die Zehnerstelle (einstellige Zahl), gilt sie je nach Auslegung als „nicht vorhanden“ (null) oder als 0 – die Aufgabe muss in BEIDEN Auslegungen dieselbe Lösung haben. */
  const tensOf = (x, conv) => (x >= 10 ? Math.floor(x / 10) % 10 : conv ? 0 : null);
  const HINT = {
    gt: { t: (n) => `Sie ist größer als ${n}.`, re: /^Sie ist größer als (\d+)\.$/, f: (x, n) => x > n },
    lt: { t: (n) => `Sie ist kleiner als ${n}.`, re: /^Sie ist kleiner als (\d+)\.$/, f: (x, n) => x < n },
    div: { t: (n) => `Sie ist durch ${n} teilbar.`, re: /^Sie ist durch (\d+) teilbar\.$/, f: (x, n) => x % n === 0 },
    even: { t: () => 'Sie ist gerade.', re: /^Sie ist gerade\.$/, f: (x) => x % 2 === 0 },
    odd: { t: () => 'Sie ist ungerade.', re: /^Sie ist ungerade\.$/, f: (x) => x % 2 === 1 },
    qs: { t: (n) => `Ihre Quersumme ist ${n}.`, re: /^Ihre Quersumme ist (\d+)\.$/, f: (x, n) => digitSum(x) === n },
    ones: { t: (n) => `Ihre Einerziffer ist ${n}.`, re: /^Ihre Einerziffer ist (\d)\.$/, f: (x, n) => x % 10 === n },
    tens: { t: (n) => `Ihre Zehnerziffer ist ${n}.`, re: /^Ihre Zehnerziffer ist (\d)\.$/, f: (x, n, cv) => { const t = tensOf(x, cv); return t !== null && t === n; } },
    two: { t: () => 'Sie ist zweistellig.', re: /^Sie ist zweistellig\.$/, f: (x) => x >= 10 && x <= 99 },
    three: { t: () => 'Sie ist dreistellig.', re: /^Sie ist dreistellig\.$/, f: (x) => x >= 100 && x <= 999 },
    tgo: { t: () => 'Ihre Zehnerziffer ist größer als ihre Einerziffer.', re: /^Ihre Zehnerziffer ist größer als ihre Einerziffer\.$/, f: (x, n, cv) => { const t = tensOf(x, cv); return t !== null && t > x % 10; } },
    tlo: { t: () => 'Ihre Zehnerziffer ist kleiner als ihre Einerziffer.', re: /^Ihre Zehnerziffer ist kleiner als ihre Einerziffer\.$/, f: (x, n, cv) => { const t = tensOf(x, cv); return t !== null && t < x % 10; } },
    dbl: { t: () => 'Ihre Einerziffer ist doppelt so groß wie ihre Zehnerziffer.', re: /^Ihre Einerziffer ist doppelt so groß wie ihre Zehnerziffer\.$/, f: (x, n, cv) => { const t = tensOf(x, cv); return t !== null && x % 10 === 2 * t; } }, // auch 200 (0 ist das Doppelte von 0): sonst gäbe es zwei Lösungen
  };
  const hintText = (h) => HINT[h[0]].t(h[1]);
  function parseHint(s) { for (const k of Object.keys(HINT)) { const m = HINT[k].re.exec(s); if (m) return [k, m[1] === undefined ? 0 : Number(m[1])]; } throw new Error('Hinweis nicht lesbar: ' + s); }
  /** alle Zahlen von 1 bis max, die alle Hinweise erfüllen (conv: Auslegung der fehlenden Zehnerziffer) */
  const candidates = (max, hints, conv) => { const out = []; for (let x = 1; x <= max; x++) if (hints.every((h) => HINT[h[0]].f(x, h[1], conv))) out.push(x); return out; };
  const LV_GES = { 1: [50, [2, 3]], 2: [60, [2, 3]], 3: [100, [3, 4]], 4: [200, [3, 4]], 5: [300, [3, 5]], 6: [500, [3, 5]], 7: [800, [4, 5]], 8: [1000, [4, 5]] };
  GEN.gesucht = (lv) => {
    const [max, hr] = LV_GES[lv];
    const types = lv <= 2 ? ['gt', 'lt', 'even', 'odd', 'div'] : lv <= 4 ? ['gt', 'lt', 'even', 'odd', 'div', 'ones', 'qs', 'two'] : ['gt', 'lt', 'div', 'ones', 'tens', 'qs', 'tgo', 'tlo', 'dbl', 'even', 'odd', 'two', 'three'];
    for (let tries = 0; tries < 600; tries++) {
      const x = ri(Math.max(2, Math.floor(max / (lv <= 2 ? 5 : 10))), max - 1);
      const pool = [];
      types.forEach((k) => {
        if (k === 'gt') pool.push(['gt', Math.max(1, x - ri(1, Math.max(2, Math.floor(max / 4))))]);
        else if (k === 'lt') pool.push(['lt', x + ri(1, Math.max(2, Math.floor(max / 4)))]);
        else if (k === 'div') [2, 3, 4, 5, 6, 7, 8, 9].forEach((d) => { if (x % d === 0 && (lv >= 3 || d <= 5)) pool.push(['div', d]); });
        else if (k === 'ones') pool.push(['ones', x % 10]);
        else if (k === 'tens' && x >= 10) pool.push(['tens', Math.floor(x / 10) % 10]);
        else if (k === 'qs') pool.push(['qs', digitSum(x)]);
        else if (k === 'dbl' && x % 10 === 0) return; // „doppelt so groß“ nie bei Nullen
        else if (HINT[k].f(x, 0, 0) && ['even', 'odd', 'two', 'three', 'tgo', 'tlo', 'dbl'].includes(k)) pool.push([k, 0]);
      });
      if (pool.filter((h) => h[0] === 'tens' && h[1] === 0).length) continue;
      let cl = [];
      const sh = shuffle(pool);
      for (const h of sh) { cl.push(h); if (candidates(max, cl, 0).length === 1 && candidates(max, cl, 1).length === 1) break; if (cl.length > hr[1] + 1) break; }
      if (!(candidates(max, cl, 0).length === 1 && candidates(max, cl, 1).length === 1)) continue;
      for (const h of shuffle(cl.slice())) { const rest = cl.filter((y) => y !== h); if (rest.length && candidates(max, rest, 0).length === 1 && candidates(max, rest, 1).length === 1) cl = rest; }
      if (cl.length < hr[0] || cl.length > hr[1]) continue;
      if (candidates(max, cl, 0)[0] !== x) continue;
      return { max, hints: shuffle(cl), x };
    }
    throw new Error('gesucht');
  };
  REN.gesucht = (s) => padParts([''], [s.x], { intro: `Ich denke mir eine Zahl von 1 bis ${s.max}.`, lines: s.hints.map(hintText), ask: 'Welche Zahl habe ich mir gedacht?',
    tip: 'Streiche der Reihe nach alle Zahlen durch, die zu einem Hinweis nicht passen. Fange mit dem Hinweis an, der am meisten ausschließt.', show: `Die gedachte Zahl ist ${s.x}.` });
  SOL.gesucht = (t) => {
    const max = +/von 1 bis (\d+)\.$/.exec(t.intro)[1], hints = t.lines.map(parseHint), c0 = candidates(max, hints, 0), c1 = candidates(max, hints, 1);
    if (c0.length !== 1 || c1.length !== 1 || c0[0] !== c1[0]) throw new Error('Kandidaten: ' + c0.join(',') + ' / ' + c1.join(','));
    return [String(c0[0])];
  };

  /* Gedankenspiel */
  const OPS = {
    dbl: { t: () => 'Ich verdopple sie.', re: /^Ich verdopple sie\.$/, f: (x) => x * 2 },
    tri: { t: () => 'Ich verdreifache sie.', re: /^Ich verdreifache sie\.$/, f: (x) => x * 3 },
    half: { t: () => 'Ich halbiere sie.', re: /^Ich halbiere sie\.$/, f: (x) => (x % 2 ? null : x / 2) },
    add: { t: (n) => `Ich addiere ${n}.`, re: /^Ich addiere (\d+)\.$/, f: (x, n) => x + n },
    sub: { t: (n) => `Ich ziehe ${n} ab.`, re: /^Ich ziehe (\d+) ab\.$/, f: (x, n) => x - n },
    mul: { t: (n) => `Ich nehme sie mal ${n}.`, re: /^Ich nehme sie mal (\d+)\.$/, f: (x, n) => x * n },
    div: { t: (n) => `Ich teile sie durch ${n}.`, re: /^Ich teile sie durch (\d+)\.$/, f: (x, n) => (x % n ? null : x / n) },
  };
  const applyOps = (x, ops) => { for (const o of ops) { x = OPS[o[0]].f(x, o[1]); if (x === null) return null; } return x; };
  GEN.denk = (lv) => {
    const len = lv <= 1 ? 1 : lv <= 3 ? 2 : lv <= 6 ? ri(2, 3) : 3;
    const range = lv <= 1 ? 30 : lv <= 3 ? 50 : 100;
    for (let tries = 0; tries < 300; tries++) {
      const ops = []; let prev = null;
      for (let i = 0; i < len; i++) {
        const kinds = lv <= 1 ? ['dbl', 'add', 'sub'] : lv <= 3 ? ['dbl', 'tri', 'add', 'sub', 'half'] : ['dbl', 'tri', 'add', 'sub', 'half', 'mul', 'div'];
        const k = pick(kinds.filter((x) => x !== prev)); prev = k;
        ops.push([k, k === 'add' || k === 'sub' ? ri(2, lv <= 3 ? 9 : 20) : k === 'mul' ? ri(4, 9) : k === 'div' ? ri(3, 5) : 0]);
      }
      const x = ri(2, range), r = applyOps(x, ops);
      if (r === null || r < 1 || r > 2000) continue;
      const sols = []; for (let y = 1; y <= range; y++) if (applyOps(y, ops) === r) sols.push(y);
      if (sols.length !== 1 || ops.some((o, i) => { let v = x; for (let j = 0; j < i; j++) v = OPS[ops[j][0]].f(v, ops[j][1]); const nv = OPS[o[0]].f(v, o[1]); return nv === null || nv < 1; })) continue;
      return { range, ops, r, x };
    }
    throw new Error('denk');
  };
  REN.denk = (s) => padParts([''], [s.x], { intro: `Ich denke mir eine ganze Zahl von 1 bis ${s.range}. Alle Zwischenergebnisse sind ganze Zahlen.`, lines: s.ops.map((o) => OPS[o[0]].t(o[1])).concat([`Dann erhalte ich ${s.r}.`]), ask: 'Welche Zahl habe ich mir gedacht?',
    tip: 'Rechne rückwärts: Mache jeden Schritt von hinten nach vorn rückgängig. Aus „addiere“ wird „ziehe ab“.', show: `Die gedachte Zahl ist ${s.x}.` });
  SOL.denk = (t) => {
    const range = +/von 1 bis (\d+)\./.exec(t.intro)[1], lines = t.lines.slice(0, -1), last = /^Dann erhalte ich (\d+)\.$/.exec(t.lines[t.lines.length - 1]);
    if (!last) throw new Error('Ergebnis fehlt');
    const ops = lines.map((l) => { for (const k of Object.keys(OPS)) { const m = OPS[k].re.exec(l); if (m) return [k, m[1] === undefined ? 0 : Number(m[1])]; } throw new Error('Rechenschritt nicht lesbar: ' + l); });
    const sols = []; for (let y = 1; y <= range; y++) if (applyOps(y, ops) === +last[1]) sols.push(y);
    if (sols.length !== 1) throw new Error('Startzahlen: ' + sols.length);
    return [String(sols[0])];
  };

  /* Summe, Differenz, Produkt, aufeinanderfolgende Zahlen */
  GEN.sd = (lv) => {
    const kind = lv <= 4 ? pick(['sumdiff', 'consec']) : lv <= 6 ? pick(['sumdiff', 'consec', 'prodsum']) : pick(['prodsum', 'consec', 'sumdiff', 'prodsum']);
    if (kind === 'sumdiff') { const b = ri(3, lv <= 3 ? 20 : 60), d = ri(2, lv <= 3 ? 12 : 30); return { kind, a: b + d, b, ask: pick(['größere', 'kleinere']) }; }
    if (kind === 'consec') { const x = ri(5, lv <= 4 ? 40 : 200); return { kind, x, ask: pick(['kleinste', 'mittlere', 'größte']) }; }
    const b = ri(3, lv <= 6 ? 12 : 20), a = b + ri(1, 8); return { kind, a, b, ask: pick(['größere', 'kleinere']) };
  };
  REN.sd = (s) => {
    if (s.kind === 'sumdiff') return padParts([''], [s.ask === 'größere' ? s.a : s.b], { intro: `Zwei natürliche Zahlen haben die Summe ${s.a + s.b} und die Differenz ${s.a - s.b}.`, ask: `Wie heißt die ${s.ask} Zahl?`, tip: 'Die Summe ist die Differenz plus zweimal die kleinere Zahl. Wie kommst du damit auf eine der beiden Zahlen?', show: `Die Zahlen sind ${s.a} und ${s.b}.` });
    if (s.kind === 'consec') return padParts([''], [s.ask === 'kleinste' ? s.x - 1 : s.ask === 'mittlere' ? s.x : s.x + 1], { intro: `Drei natürliche Zahlen folgen unmittelbar aufeinander. Ihre Summe ist ${3 * s.x}.`, ask: `Wie heißt die ${s.ask} Zahl?`, tip: 'Die mittlere Zahl liegt genau in der Mitte. Wie hängt sie mit der Summe zusammen?', show: `Die Zahlen sind ${s.x - 1}, ${s.x} und ${s.x + 1}.` });
    return padParts([''], [s.ask === 'größere' ? s.a : s.b], { intro: `Zwei natürliche Zahlen haben das Produkt ${s.a * s.b} und die Summe ${s.a + s.b}.`, ask: `Wie heißt die ${s.ask} Zahl?`, tip: 'Suche Zahlenpaare, die mit dem Produkt übereinstimmen. Welches Paar hat die richtige Summe?', show: `Die Zahlen sind ${s.a} und ${s.b}.` });
  };
  SOL.sd = (t) => {
    let m, sols = [];
    if ((m = /Summe (\d+) und die Differenz (\d+)\./.exec(t.intro))) { for (let a = 0; a <= +m[1]; a++) for (let b = 0; b <= a; b++) if (a + b === +m[1] && a - b === +m[2]) sols.push([a, b]); }
    else if ((m = /das Produkt (\d+) und die Summe (\d+)\./.exec(t.intro))) { for (let a = 0; a <= +m[2]; a++) for (let b = 0; b <= a; b++) if (a * b === +m[1] && a + b === +m[2]) sols.push([a, b]); }
    else if ((m = /Ihre Summe ist (\d+)\./.exec(t.intro))) { for (let x = 0; x <= +m[1]; x++) if (x + (x + 1) + (x + 2) === +m[1]) sols.push([x + 2, x + 1, x]); }
    else throw new Error('Aufgabe nicht lesbar');
    if (sols.length !== 1) throw new Error('Lösungen: ' + sols.length);
    const w = /Wie heißt die (größere|kleinere|kleinste|mittlere|größte) Zahl\?/.exec(t.ask)[1], s0 = sols[0];
    if (s0.length === 2) { if (w === 'größere') return [String(s0[0])]; if (w === 'kleinere') return [String(s0[1])]; throw new Error('Frage passt nicht'); }
    return [String(w === 'größte' ? s0[0] : w === 'mittlere' ? s0[1] : s0[2])];
  };

  /* Ziffernkarten: größte, kleinste Zahl, Unterschied */
  GEN.ziffkarte = (lv) => {
    const c = lv <= 3 ? 3 : lv <= 5 ? ri(3, 4) : 4, zero = lv >= 5 && chance(0.4);
    const cards = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], zero ? c - 1 : c).concat(zero ? [0] : []).sort((a, b) => a - b);
    return { cards, ask: pick(lv <= 3 ? ['max', 'min', 'diff'] : ['diff', 'second', 'diff', 'min']) };
  };
  const nums = (cards, noZero) => enumNumbers(cards, cards.length, false, noZero).map(Number).sort((a, b) => a - b);
  REN.ziffkarte = (s) => {
    const all = nums(s.cards, s.cards.includes(0)), mn = all[0], mx = all[all.length - 1], a = s.ask === 'max' ? mx : s.ask === 'min' ? mn : s.ask === 'diff' ? mx - mn : all[all.length - 2];
    const intro = `Mit den Ziffernkarten ${cardsText(s.cards)} werden ${WORD_LEN[s.cards.length]} Zahlen gelegt. Jede Karte wird genau einmal benutzt.` + (s.cards.includes(0) ? ' Eine Zahl darf nicht mit 0 beginnen.' : '');
    const ask = { max: 'Wie heißt die größte Zahl?', min: 'Wie heißt die kleinste Zahl?', diff: 'Wie groß ist der Unterschied zwischen der größten und der kleinsten Zahl?', second: 'Wie heißt die zweitgrößte Zahl?' }[s.ask];
    return padParts([''], [a], { intro, ask, tip: s.ask === 'diff' ? 'Lege zuerst die größte Zahl (große Ziffern nach vorn) und die kleinste Zahl (kleine Ziffern nach vorn). Dann rechne den Unterschied.' : 'Die größte Ziffer gehört nach vorn. Bei der kleinsten Zahl steht vorne die kleinste Ziffer, aber nicht die Null.',
      show: s.ask === 'diff' ? `${mx} − ${mn} = ${mx - mn}` : `Die Zahl ist ${a}.` });
  };
  SOL.ziffkarte = (t) => {
    const r = readCards(t.intro), all = Array.from(new Set(enumNumbers(r.cards, r.cards.length, false, r.noZero).map(Number))).sort((a, b) => a - b);
    if (r.len !== r.cards.length) throw new Error('Länge');
    const q = t.ask;
    if (q === 'Wie heißt die größte Zahl?') return [String(all[all.length - 1])];
    if (q === 'Wie heißt die kleinste Zahl?') return [String(all[0])];
    if (q === 'Wie heißt die zweitgrößte Zahl?') return [String(all[all.length - 2])];
    if (/Unterschied/.test(q)) return [String(all[all.length - 1] - all[0])];
    throw new Error('Frage nicht lesbar');
  };

  /* Ziffern in Rechnungen: ▲ und ■ */
  const SYM = ['▲', '■'];
  GEN.ziffrech = (lv) => {
    const nsym = lv <= 4 ? 1 : 2;
    for (let tries = 0; tries < 400; tries++) {
      const op = lv <= 4 ? pick(['+', '−']) : pick(['+', '−', '+', '·']);
      let x, y, r;
      if (op === '·') { x = ri(11, 49); y = ri(2, 9); r = x * y; } else { x = ri(12, 89); y = ri(op === '+' ? 12 : 11, 79); if (op === '−') { if (y >= x) continue; r = x - y; } else r = x + y; }
      const toks = [String(x), String(y), String(r)];
      const pos = []; toks.forEach((t, i) => t.split('').forEach((d, j) => pos.push([i, j])));
      const symDigits = [], assign = {};
      const chosen = sample(pos, nsym === 1 ? ri(1, 2) : ri(2, 3));
      // jedes Zeichen steht für eine Ziffer; stehen zwei Stellen dafür, müssen sie gleich sein
      let ok = true; let si = 0;
      if (nsym === 1) { const d = toks[chosen[0][0]][chosen[0][1]]; if (chosen.some(([i, j]) => toks[i][j] !== d)) ok = false; chosen.forEach(([i, j]) => { assign[i + ',' + j] = 0; }); symDigits.push(d); }
      else { const a0 = chosen[0], a1 = chosen.slice(1).find(([i, j]) => toks[i][j] !== toks[a0[0]][a0[1]]); if (!a1) ok = false; else { chosen.forEach(([i, j]) => { const d = toks[i][j]; if (d === toks[a0[0]][a0[1]]) { assign[i + ',' + j] = 0; } else if (d === toks[a1[0]][a1[1]]) { assign[i + ',' + j] = 1; } else ok = false; }); symDigits.push(toks[a0[0]][a0[1]], toks[a1[0]][a1[1]]); } }
      if (!ok) continue;
      const shownToks = toks.map((t, i) => t.split('').map((d, j) => (assign[i + ',' + j] !== undefined ? SYM[assign[i + ',' + j]] : d)).join(''));
      const eq = `${shownToks[0]} ${op} ${shownToks[1]} = ${shownToks[2]}`;
      const s = { eq, syms: SYM.slice(0, nsym), digits: symDigits.map(Number) };
      try { const r2 = SOL.ziffrech({ intro: REN.ziffrech(s).intro, eq, fields: s.syms }); if (r2.join() === s.digits.join()) return s; } catch (e) { /* nächster Versuch */ }
    }
    throw new Error('ziffrech');
  };
  REN.ziffrech = (s) => padParts(s.syms.slice(), s.digits, { intro: `Setze für ${joinDe(s.syms)} je eine Ziffer ein, sodass die Rechnung stimmt. Gleiche Zeichen stehen für gleiche Ziffern. Eine Zahl beginnt nie mit 0.`, eq: s.eq,
    ask: s.syms.length === 1 ? `Welche Ziffer gehört auf ${s.syms[0]}?` : `Welche Ziffern gehören auf ${s.syms[0]} und ${s.syms[1]}?`, tip: 'Beginne bei den Einern: Welche Ziffer passt dort? Prüfe dann, ob die Rechnung ganz stimmt.', show: s.syms.map((m, i) => `${m} = ${s.digits[i]}`).join(', '), maxLen: 1 });
  SOL.ziffrech = (t) => {
    const m = /^(\S+) ([+−·]) (\S+) = (\S+)$/.exec(t.eq); if (!m) throw new Error('Rechnung nicht lesbar');
    const syms = t.fields, sols = [];
    const val = (tok, asg) => { const d = tok.split('').map((c) => { const i = syms.indexOf(c); return i >= 0 ? asg[i] : (/\d/.test(c) ? Number(c) : NaN); }); if (d.some(Number.isNaN) || (d.length > 1 && d[0] === 0)) return null; return Number(d.join('')); }; // die Zahl 0 selbst ist erlaubt, sonst gälte eine zweite richtige Lösung als falsch
    const rec = (i, asg) => { if (i === syms.length) { const a = val(m[1], asg), b = val(m[3], asg), c = val(m[4], asg); if (a === null || b === null || c === null) return; const r = m[2] === '+' ? a + b : m[2] === '−' ? a - b : a * b; if (r === c) sols.push(asg.slice()); return; } for (let d = 0; d <= 9; d++) { asg[i] = d; rec(i + 1, asg); } };
    rec(0, []);
    if (sols.length !== 1) throw new Error('Ziffernbelegungen: ' + sols.length);
    return sols[0].map(String);
  };

  /* Zahlenmauer */
  const MAUER_LV = { 2: { rows: 3, blanks: 2, tgt: 1, hi: 9 }, 3: { rows: 3, blanks: 3, tgt: 1, hi: 12 }, 4: { rows: 4, blanks: 5, tgt: 1, hi: 12 }, 5: { rows: 4, blanks: 6, tgt: 2, hi: 15 }, 6: { rows: 4, blanks: 6, tgt: 2, hi: 22 },
    7: { rows: 5, blanks: 8, tgt: 2, hi: 22 }, 8: { rows: 5, blanks: 9, tgt: 2, hi: 40 } };
  const wallVals = (bottom) => { const rows = [bottom.slice()]; while (rows[0].length > 1) { const r = rows[0]; rows.unshift(r.slice(1).map((x, i) => x + r[i])); } return rows; };
  /** Mauer lösen: Zeilen von oben nach unten, Zelle { v: Zahl oder null }. → Liste aller Lösungen als Zeilen (höchstens 2), Aufzählung der unteren Reihe mit Schranken aus den bekannten Zahlen. */
  /* Arbeitsgrenze der Aufzählung (nur eine Obergrenze für die Rechenzeit auf dem Gerät; wird sie erreicht, gilt die Eindeutigkeit durch das Rechnen von Feld zu Feld, siehe SOL.mauer) */
  const WALL_WORK = 1e5;
  function wallSolutions(rows, cap) {
    const n = rows.length, cover = (r, c) => Array.from({ length: n - r }, (_, i) => c + i); // untere Zellen unter (r,c): c .. c+(n-1-r)
    const coef = (r, c, j) => { // Anzahl der Wege von (r,c) zur unteren Zelle j: Binomialkoeffizient
      const h = n - 1 - r, k = j - c; if (k < 0 || k > h) return 0; let b = 1; for (let i = 1; i <= k; i++) b = (b * (h - i + 1)) / i; return Math.round(b);
    };
    const givens = []; rows.forEach((row, r) => row.forEach((cell, c) => { if (cell.v !== null) givens.push({ r, c, v: cell.v }); }));
    const ub = Array(n).fill(Infinity);
    givens.forEach((g) => { for (let j = 0; j < n; j++) { const co = coef(g.r, g.c, j); if (co) { const rest = cover(g.r, g.c).reduce((s, jj) => s + (jj === j ? 0 : coef(g.r, g.c, jj)), 0); ub[j] = Math.min(ub[j], Math.floor((g.v - rest) / co)); } } });
    if (ub.some((u) => !Number.isFinite(u))) return { sols: [], unbounded: true };
    const sols = []; let work = 0, truncated = false;
    const rec = (j, b) => {
      if (sols.length >= cap || work > WALL_WORK) { if (work > WALL_WORK) truncated = true; return; }
      if (j === n) { sols.push(b.slice()); return; }
      for (let v = 1; v <= ub[j]; v++) {
        work++; b[j] = v;
        let bad = false;
        for (const g of givens) {
          const cv = cover(g.r, g.c); if (cv[cv.length - 1] > j) { // noch nicht alle belegt: Rest mindestens 1 je Zelle
            if (cv[0] > j) continue;
            let part = 0, rest = 0; cv.forEach((jj) => { if (jj <= j) part += coef(g.r, g.c, jj) * b[jj]; else rest += coef(g.r, g.c, jj); });
            if (part + rest > g.v) { bad = true; break; }
          } else { let sum = 0; cv.forEach((jj) => { sum += coef(g.r, g.c, jj) * b[jj]; }); if (sum !== g.v) { bad = true; break; } }
        }
        if (!bad) rec(j + 1, b);
      }
    };
    rec(0, []);
    return { sols: sols.map((b) => wallVals(b)), work, truncated };
  }
  N.wallSolutions = wallSolutions;
  /** Kindergerechte Lösbarkeit: Nur mit „Zahl = Summe der zwei darunter“ (oder Rückwärts: eine darunter = Zahl minus die andere) werden alle Felder bekannt. */
  function wallFill(rows) {
    const v = rows.map((row) => row.map((c) => c.v)); let moved = true;
    while (moved) {
      moved = false;
      for (let r = 0; r < v.length - 1; r++) for (let c = 0; c < v[r].length; c++) {
        const top = v[r][c], a = v[r + 1][c], b = v[r + 1][c + 1];
        if (top === null && a !== null && b !== null) { v[r][c] = a + b; moved = true; } else if (top !== null && a === null && b !== null) { v[r + 1][c] = top - b; moved = true; } else if (top !== null && a !== null && b === null) { v[r + 1][c + 1] = top - a; moved = true; }
      }
    }
    return v;
  }
  const wallPropagates = (rows) => wallFill(rows).every((row) => row.every((x) => x !== null));
  N.wallPropagates = wallPropagates;
  GEN.mauer = (lv) => {
    const P = MAUER_LV[Math.max(2, lv)];
    for (let tries = 0; tries < 300; tries++) {
      const bottom = Array.from({ length: P.rows }, () => ri(1, P.hi)), full = wallVals(bottom);
      const ids = []; full.forEach((row, r) => row.forEach((v, c) => ids.push([r, c])));
      const blank = new Set();
      const order = shuffle(ids);
      for (const [r, c] of order) {
        if (blank.size >= P.blanks) break;
        const trial = full.map((row, rr) => row.map((v, cc) => ({ v: blank.has(rr + ',' + cc) || (rr === r && cc === c) ? null : v })));
        // Rechnen von Feld zu Feld bestimmt alle Felder: dann gibt es höchstens eine Lösung (jede Folgerung ist zwingend). Das Aufzählen der unteren Reihe
        // (wallSolutions) macht erst der unabhängige Löser einmal je fertiger Aufgabe; hier je Versuch bis zu 45-mal wäre es auf Stufe 8 mehrere Sekunden lang.
        if (wallPropagates(trial)) blank.add(r + ',' + c);
      }
      if (blank.size < P.blanks) continue;
      const bl = Array.from(blank).map((k) => k.split(',').map(Number));
      const tg = sample(bl, P.tgt).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      return { rows: P.rows, vals: full, blank: bl, tgt: tg };
    }
    throw new Error('mauer');
  };
  REN.mauer = (s) => {
    const labels = ['A', 'B', 'C'];
    const cells = s.vals.map((row, r) => row.map((v, c) => { const b = s.blank.some(([rr, cc]) => rr === r && cc === c), ti = s.tgt.findIndex(([rr, cc]) => rr === r && cc === c); return { v: b ? null : v, t: ti >= 0 ? labels[ti] : '' }; }));
    const answer = s.tgt.map(([r, c]) => s.vals[r][c]);
    return padParts(s.tgt.map((_, i) => labels[i]), answer, { fig: S.mauer(cells), intro: 'In einer Zahlenmauer ist jede Zahl die Summe der beiden Zahlen direkt darunter.',
      ask: s.tgt.length === 1 ? 'Welche Zahl gehört in das Feld A?' : `Welche Zahlen gehören in die Felder ${s.tgt.map((_, i) => labels[i]).join(' und ')}?`, tip: 'Suche eine Stelle, an der zwei Zahlen bekannt sind: Daraus ergibt sich die Zahl darüber. Oder eine Zahl und die darüber: Dann kannst du die andere ausrechnen.',
      show: s.tgt.map((_, i) => `${labels[i]} = ${answer[i]}`).join(', ') });
  };
  function readWall(fig) {
    const rows = []; const re = /<g class="kn-mc" data-r="(\d+)" data-c="(\d+)" data-v="([^"]*)"(?: data-t="([A-C])")?>/g; let m;
    while ((m = re.exec(fig))) { const r = +m[1], c = +m[2]; (rows[r] = rows[r] || [])[c] = { v: m[3] === '?' ? null : +m[3], t: m[4] || '' }; }
    return rows;
  }
  N.readWall = readWall;
  SOL.mauer = (t) => {
    const rows = readWall(t.fig), res = wallSolutions(rows, 2);
    if (res.unbounded) throw new Error('Mauer: eine untere Zahl ist nicht begrenzt');
    if (!wallPropagates(rows)) throw new Error('Mauer: nicht allein durch Rechnen von Feld zu Feld lösbar');
    if (res.sols.length > 1 || (res.sols.length === 0 && !res.truncated)) throw new Error('Mauer: ' + res.sols.length + ' Lösungen');
    // Aufzählung abgebrochen (zu viel Arbeit): die Lösung kommt aus dem Rechnen von Feld zu Feld, das nach wallPropagates alle Felder zwingend festlegt
    const full = res.sols.length === 1 ? res.sols[0] : wallFill(rows), out = [];
    rows.forEach((row, r) => row.forEach((cell, c) => { if (cell.t) out[cell.t.charCodeAt(0) - 65] = String(full[r][c]); }));
    return out;
  };

  /* magisches Quadrat */
  const LOSHU = [[2, 7, 6], [9, 5, 1], [4, 3, 8]];
  const loshuVariants = () => { const out = []; let g = LOSHU; for (let r = 0; r < 4; r++) { out.push(g); out.push(g.map((row) => row.slice().reverse())); g = g[0].map((_, c) => g.map((row) => row[c]).reverse()); } return out; };
  const MAGIC_LV = { 5: { blanks: 3, a: [1, 2], b: [0, 5] }, 6: { blanks: 4, a: [1, 2], b: [0, 8] }, 7: { blanks: 4, a: [1, 3], b: [0, 10] }, 8: { blanks: 5, a: [1, 3], b: [0, 12] } };
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  /** Alle Belegungen der leeren Felder (Zahlen 1 bis 99, alle verschieden, alle acht Linien gleiche Summe); höchstens cap. Eine Linie mit nur einer leeren Zelle legt sie fest. */
  function magicSolutions(cells, cap) {
    const g = cells.slice(), sols = [];
    const blanks = g.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
    const check = () => {
      let S0 = null;
      for (const L of LINES) { if (L.every((i) => g[i] !== null)) { const s = L.reduce((a, i) => a + g[i], 0); if (S0 === null) S0 = s; else if (s !== S0) return false; } }
      const vals = g.filter((v) => v !== null); return new Set(vals).size === vals.length;
    };
    const rec2 = () => {
      if (sols.length >= cap) return;
      if (!check()) return;
      const left = blanks.filter((b) => g[b] === null);
      if (!left.length) { sols.push(g.slice()); return; }
      let S0 = null; for (const L of LINES) if (L.every((i) => g[i] !== null)) { S0 = L.reduce((a, i) => a + g[i], 0); break; }
      if (S0 !== null) for (const L of LINES) { const un = L.filter((x) => g[x] === null); if (un.length === 1) { const v = S0 - L.reduce((a, x) => a + (g[x] === null ? 0 : g[x]), 0); if (v >= 1 && v <= 99) { g[un[0]] = v; rec2(); g[un[0]] = null; } return; } }
      const i = left[0];
      for (let v = 1; v <= (S0 !== null ? S0 : 99); v++) { g[i] = v; rec2(); }
      g[i] = null;
    };
    rec2();
    return sols;
  }
  N.magicSolutions = magicSolutions;
  GEN.magic = (lv) => {
    const P = MAGIC_LV[Math.max(5, lv)], vars = loshuVariants();
    for (let tries = 0; tries < 300; tries++) {
      const a = ri(P.a[0], P.a[1]), b = ri(P.b[0], P.b[1]), base = pick(vars), full = base.flat().map((v) => b + a * v);
      if (Math.max.apply(null, full) > 60) continue;
      const blank = new Set();
      for (const i of shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8])) { if (blank.size >= P.blanks) break; const trial = full.map((v, k) => (blank.has(k) || k === i ? null : v)); if (magicSolutions(trial, 2).length === 1) blank.add(i); }
      if (blank.size < P.blanks) continue;
      return { full, blank: Array.from(blank).sort((x, y) => x - y) };
    }
    throw new Error('magic');
  };
  REN.magic = (s) => {
    const labels = ['A', 'B', 'C', 'D', 'E'];
    const cells = s.full.map((v, i) => { const bi = s.blank.indexOf(i); return { v: bi >= 0 ? null : v, t: bi >= 0 ? labels[bi] : '' }; });
    const answer = s.blank.map((i) => s.full[i]);
    return padParts(s.blank.map((_, i) => labels[i]), answer, { fig: S.magic(cells), intro: 'In einem magischen Quadrat haben jede Zeile, jede Spalte und beide Diagonalen dieselbe Summe. Jede Zahl kommt nur einmal vor.',
      ask: `Welche Zahlen gehören in die Felder ${joinDe(s.blank.map((_, i) => labels[i]))}?`, tip: 'Suche eine Zeile, Spalte oder Diagonale, in der alle Zahlen bekannt sind: Das ist die Summe. Mit ihr findest du eine fehlende Zahl in einer anderen Linie.', show: s.blank.map((_, i) => `${labels[i]} = ${answer[i]}`).join(', ') });
  };
  function readMagic(fig) {
    const cells = Array(9).fill(null), tg = []; const re = /<g class="kn-mg" data-i="(\d)" data-v="([^"]*)"(?: data-t="([A-E])")?>/g; let m;
    while ((m = re.exec(fig))) { cells[+m[1]] = m[2] === '?' ? null : +m[2]; if (m[3]) tg[m[3].charCodeAt(0) - 65] = +m[1]; }
    return { cells, tg };
  }
  N.readMagic = readMagic;
  SOL.magic = (t) => {
    const { cells, tg } = readMagic(t.fig), sols = magicSolutions(cells, 2);
    if (sols.length !== 1) throw new Error('Quadrat: ' + sols.length + ' Lösungen');
    if (cells.filter((v) => v === null).length !== tg.length) throw new Error('Felder ohne Buchstaben');
    return tg.map((i) => String(sols[0][i]));
  };

  const ZAHL = {
    1: [['gesucht', 3], ['denk', 3]],
    2: [['gesucht', 3], ['mauer', 3], ['denk', 1]],
    3: [['denk', 2], ['mauer', 2], ['ziffkarte', 2], ['gesucht', 1], ['sd', 1]],
    4: [['gesucht', 2], ['mauer', 2], ['ziffrech', 2], ['sd', 1], ['denk', 1]],
    5: [['ziffrech', 2], ['magic', 2], ['ziffkarte', 2], ['mauer', 1], ['gesucht', 1]],
    6: [['gesucht', 2], ['mauer', 2], ['magic', 2], ['ziffrech', 1], ['sd', 1], ['denk', 1]],
    7: [['sd', 2], ['magic', 2], ['mauer', 2], ['gesucht', 1], ['ziffrech', 1]],
    8: [['gesucht', 2], ['magic', 2], ['mauer', 2], ['denk', 1], ['sd', 1], ['ziffrech', 1]],
  };
  MIX.knzahl = (lv) => { const w = []; ZAHL[lv].forEach(([k, n]) => { for (let i = 0; i < n; i++) w.push(k); }); return pick(w); };

  /* ======================= Kern: erzeugen, aufbauen, prüfen, beweisen ======================= */
  const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8];
  N.LEVELS = LEVELS;
  /** Antwort des Kindes prüfen. given: Zahlenblock = Liste von Zeichenketten, Auswahl = der gewählte Text, Tabelle = Zuordnung je Eigenschaft. */
  N.check = (t, given) => {
    if (!t || given === undefined || given === null) return false;
    if (t.ui === 'pad') {
      if (!Array.isArray(given) || given.length !== t.a.length) return false;
      return t.a.every((x, i) => normNum(given[i]) !== null && normNum(given[i]) === normNum(x));
    }
    if (t.ui === 'choice') return typeof given === 'string' && given === t.a;
    if (t.ui === 'grid') return JSON.stringify(given) === JSON.stringify(t.a);
    return false;
  };
  /** Unabhängiger Löser: liest nur Text und Zeichnung und liefert die Antwort im Format von t.a – oder wirft, wenn es nicht genau eine gibt. */
  N.solve = (t) => {
    if (!SOL[t.k]) throw new Error('kein Löser für ' + t.k);
    return SOL[t.k](t);
  };

  const BAD_TEXT = [/undefined/, /NaN/, /\bnull\b/, /\[object/, /\s{2,}/, /\s[,.!;](?!\d)|(^|[^,])\s\?/, /[.!?] [a-zäöüß]/, /\(\s|\s\)/, /\bInfinity\b/, /-\d/];
  const PLURAL1 = /\b1 (Kugeln|Eissorten|Soßen|Wege|Farben|Größen|Ringe|Karten|Möglichkeiten|Würfel|Felder|Kinder|Schritte|Zahlen|Ziffern|Mal)\b/;
  const SINGULAR_N = /\b([2-9]|[1-9]\d+) (Kugel|Eissorte|Soße|Weg|Farbe|Größe|Ring|Karte|Möglichkeit|Feld|Kind|Schritt|Zahl|Ziffer)\b/;
  /** Formale und sprachliche Prüfung einer Aufgabe. Liefert eine Liste von Fehlern (leer = in Ordnung). */
  N.lint = (t) => {
    const err = [];
    const need = (c, m) => { if (!c) err.push(m); };
    need(t && typeof t === 'object', 'keine Aufgabe');
    if (err.length) return err;
    need(N.ids.includes(t.skill), 'Fertigkeit unbekannt');
    need(Number.isInteger(t.lv) && t.lv >= 1 && t.lv <= 8, 'Stufe');
    need(typeof t.k === 'string' && GEN[t.k] && REN[t.k] && SOL[t.k], 'Art unbekannt');
    need(t.key === t.skill + ':' + t.k, 'Schlüssel');
    need(t.p && typeof t.p === 'object', 'Bauplan fehlt');
    need(typeof t.q === 'string' && t.q.length >= 12 && t.q.length <= 700, 'Textlänge ' + (t.q ? t.q.length : 0));
    need(typeof t.tip === 'string' && t.tip.length >= 15 && t.tip.length <= 300, 'Tipp fehlt oder ist zu lang');
    need(typeof t.show === 'string' && t.show.length >= 3, 'Lösungstext fehlt');
    need(typeof t.ask === 'string' && /[?.)]$/.test(t.ask), 'Frage fehlt');
    const all = [t.q, t.tip, t.show, ...(t.way || []), ...(t.opts || [])].join(' | ');
    BAD_TEXT.forEach((re) => { if (re.test(all.replace(/−/g, 'm')) && !(re === BAD_TEXT[9])) err.push('Textfehler ' + re); });
    if (PLURAL1.test(all)) err.push('Mehrzahl nach 1: ' + PLURAL1.exec(all)[0]);
    if (SINGULAR_N.test(all)) err.push('Einzahl nach Zahl: ' + SINGULAR_N.exec(all)[0]);
    if (!/^[A-ZÄÖÜ0-9●■▲◆①-⓿]/.test(t.q)) err.push('Text beginnt klein');
    if (t.ui === 'pad') {
      need(Array.isArray(t.fields) && t.fields.length >= 1 && t.fields.length <= 5, 'Felder');
      need(Array.isArray(t.a) && t.a.length === (t.fields || []).length, 'Antwortlänge');
      need((t.a || []).every((x) => /^(0|[1-9]\d{0,5})$/.test(x)), 'Antwort keine Zahl');
      const tipNums = ints(t.tip.replace(/\d+ ?(g\b)/g, '$1'));
      // Der Tipp darf die gesuchte Zahl nicht verraten (einstellige Antworten nur, wenn der Tipp gar keine Zahl nennt, die zufällig passt, sind unkritisch)
      (t.a || []).forEach((x) => { if (x.length >= 2 && tipNums.includes(+x)) err.push('Tipp verrät Lösung ' + x); });
      need(!t.opts, 'Auswahl bei Zahlenblock');
    } else if (t.ui === 'choice') {
      need(Array.isArray(t.opts) && t.opts.length >= 2 && t.opts.length <= 5, 'Auswahlzahl');
      need(new Set(t.opts || []).size === (t.opts || []).length, 'doppelte Auswahl');
      need((t.opts || []).includes(t.a), 'Lösung nicht in der Auswahl');
      if (t.optFigs) need(t.opts.every((o) => typeof t.optFigs[o] === 'string'), 'Bilder zur Auswahl');
      if (typeof t.a === 'string' && t.a.length > 3) need(!t.tip.includes(t.a), 'Tipp verrät Lösung');
    } else if (t.ui === 'grid') {
      need(Array.isArray(t.names) && Array.isArray(t.cats) && Array.isArray(t.a), 'Tabelle');
      need(Array.isArray(t.hints) && t.hints.length >= 2, 'Hinweise');
    } else err.push('ui unbekannt');
    try { JSON.parse(JSON.stringify(t)); } catch (e) { err.push('nicht JSON'); }
    if (t.fig) need(/^<(svg|div)[\s\S]*<\/(svg|div)>$/.test(t.fig), 'Zeichnung');
    if (t.fig) need(/aria-label="[^"]{3,}"/.test(t.fig), 'Zeichnung ohne Beschreibung');
    return err;
  };
  /** Die ganze Beweiskette: Lint, unabhängiger Löser, Wiederaufbau aus dem Bauplan, Antwortprüfung. Liefert Fehlerliste. */
  N.verify = (t) => {
    const err = N.lint(t);
    if (err.length) return err;
    let sol;
    try { sol = N.solve(t); } catch (e) { return ['Löser: ' + e.message]; }
    if (JSON.stringify(sol) !== JSON.stringify(t.a)) return ['Löser sagt ' + JSON.stringify(sol) + ', Aufgabe sagt ' + JSON.stringify(t.a)];
    let re;
    try { re = N.build(t.skill, t.k, JSON.parse(JSON.stringify(t.p))); } catch (e) { return ['Wiederaufbau: ' + e.message]; }
    if (JSON.stringify(re) !== JSON.stringify(t)) return ['Wiederaufbau weicht ab'];
    if (!N.check(t, t.ui === 'pad' ? t.a.slice() : t.a)) return ['richtige Antwort wird abgelehnt'];
    const wrong = N.wrongAnswer(t);
    if (wrong !== null && N.check(t, wrong)) return ['falsche Antwort wird angenommen'];
    return [];
  };
  /** Eine garantiert falsche Antwort (für Tests). */
  N.wrongAnswer = (t) => {
    if (t.ui === 'pad') return t.a.map((x, i) => (i === 0 ? String(+x + 1) : x));
    if (t.ui === 'choice') return t.opts.find((o) => o !== t.a);
    if (t.ui === 'grid') { const w = JSON.parse(JSON.stringify(t.a)); const c = w[0]; if (c.length >= 2) { const x = c[0]; c[0] = c[1]; c[1] = x; } return w; }
    return null;
  };
  /** Aufgabe aus dem Bauplan wieder aufbauen („Wiederholung von gestern“). */
  N.build = (skill, k, p) => {
    if (!REN[k] || !p) throw new Error('kein Bauplan');
    return finish(skill, p.lv, k, p, REN[k](p));
  };
  N.stats = { tries: 0, rejected: 0, last: [] };
  /** Neue Aufgabe: Art würfeln, Bauplan würfeln, bauen, beweisen. Nur bewiesene Aufgaben verlassen diese Funktion. */
  N.gen = (skill, lv, opts) => {
    lv = Math.max(1, Math.min(8, lv | 0 || 1));
    const mix = MIX[skill];
    if (!mix) throw new Error('Fertigkeit unbekannt: ' + skill);
    const kinds = opts && opts.kind ? [opts.kind] : null;
    for (let i = 0; i < 600; i++) {
      const kind = kinds ? kinds[0] : mix(lv);
      N.stats.tries++;
      try {
        const spec = GEN[kind](lv);
        spec.lv = lv;
        const t = finish(skill, lv, kind, spec, REN[kind](spec));
        const bad = N.verify(t);
        if (!bad.length) return t;
        N.stats.rejected++; N.stats.last = [skill, lv, kind, bad[0]];
      } catch (e) { N.stats.rejected++; N.stats.last = [skill, lv, kind, e.message]; }
    }
    throw new Error('Keine gültige Aufgabe: ' + N.stats.last.join(' / '));
  };
  /* ======================= Schwierigkeitsmaß (nur für Tests und die Auswahl) =======================
     Wie viele Denkschritte braucht ein Kind? Jede Art hat ein Grundgewicht (wie viele verschiedene Ideen braucht man?), dazu kommen Größenterme
     (wie viele Fälle, wie große Zahlen, wie viele Hinweise). Das Maß ist ein Näherungswert, an Kindern nicht gemessen; es ist nur dazu da,
     dass die acht Stufen einer Fertigkeit nachweislich ansteigen (siehe tests/lint-knobel.js). */
  const lg2 = (x) => Math.log(Math.max(1, x)) / Math.LN2;
  const lg10 = (x) => Math.log(Math.max(1, x)) / Math.LN10;
  const sumLen = (a) => a.reduce((x, y) => x + y.length, 0);
  MET.prod2 = (t) => 2 + 0.45 * lg2(t.p.n[0] * t.p.n[1]);
  MET.prod3 = (t) => 3 + 0.4 * lg2(t.p.n[0] * t.p.n[1] * t.p.n[2]);
  MET.schloss = (t) => 2.4 + 0.8 * (t.p.r - 1) + 0.12 * t.p.d;
  MET.ziff = (t) => { const p = t.p, once = p.mode === 'once'; return 2.2 + 0.7 * (p.len - 1) + 0.25 * p.cards.length + (once ? 0 : 0.8) + (p.cards.includes(0) ? 1.1 : 0) + (new Set(p.cards).size < p.cards.length ? 1.2 : 0); };
  MET.baum = (t) => 1.4 + 0.1 * sumLen(t.p.second) + (t.p.tree === 'ziff' ? 1 : 0);
  MET.baumz = (t) => 1 + 0.12 * t.p.first.length * t.p.second.length;
  MET.paar = (t) => ({ hand: 3, turn: 3.4, hin: 4.3 }[t.p.mode]) + 0.22 * t.p.n;
  MET.reihe = (t) => 2.6 + 0.55 * t.p.k + 0.12 * t.p.n;
  MET.verbot = (t) => 3.6 + 0.35 * lg2(t.p.n[0] * t.p.n[1]);

  MET.smu = (t) => ({ dice: 1.2, urn: 1.4, wheel: 1.6 }[t.p.src]) + (t.p.ev.length > 1 ? 0.3 : 0);
  MET.meist = (t) => 1.3 + 0.5 * (t.p.cols.length - 2) + (t.p.dir === 'min' ? 0.4 : 0) + (t.p.src === 'wheel' ? 0.2 : 0);
  MET.vergl2 = (t) => 3.2 + ({ total: 0, red: 0.5, half: 1.3 }[t.p.A.length === t.p.B.length ? 'total' : 'red'] || 0) + 0.05 * (t.p.A.length + t.p.B.length);
  MET.wuerfel1 = (t) => 2 + (t.p.c[0] === 'div' ? 0.7 : 0) + (t.p.c2 ? 1.2 : 0);
  MET.wuerfel2 = () => 4.5;
  MET.wuerfelmax = () => 5.3;
  MET.ausw = (t) => ({ read: 1.2, most: 1.8, least: 1.8, even: 2.4, total: 2.8, less: 2.9, diff: 3.1 }[t.p.q.k]) + (t.p.form === 'bars' ? 0.5 : 0.2);
  MET.schub = (t) => 4.4 + (t.p.type === 'pair' ? 1 : 0.4);

  MET.num = (t) => {
    const h = t.p.h, base = { add: 1.5, mul: 3, div: 3.2, alt: 4.1, grow: 4.6, fib: 4.9 }[h.k] || 3;
    const mag = 0.35 * lg10(Math.max.apply(null, (t.seq || []).map(Number).filter((x) => x === x) .concat([1])));
    return base + { next: 0, gap: 0.7, regel: 1.6 }[t.p.ask] + mag;
  };
  MET.fig = (t) => ({ reihe3: 1.6, kreuz: 2.2, winkel: 2.5, rahmen: 3, rechteck: 3.2, treppe: 3.8, quadrat: 3.9 }[t.p.fam] || 3) + ({ count: 0.6, delta: 0.2, figw: 1.3 }[t.p.kind]) + 0.05 * (t.p.n || 4);
  MET.per = (t) => 1.1 + 0.45 * t.p.unit.length + 0.2 * new Set(t.p.unit).size + (t.p.kind === 'pos' ? 0.9 + 0.04 * t.p.pos : 0);

  MET.logik = (t) => { const p = t.p, n = p.names.length, nc = p.cats.length, pr = propagate(p.names.length, p.cats.length, p.clues); return 0.9 + 0.7 * n * nc + 0.25 * p.clues.length + 0.12 * pr.steps + 0.6 * (nc - 1) + 0.25 * p.clues.filter((c) => ['or', 'nor', 'link', 'nlink'].includes(c[0])).length; };
  MET.waage = (t) => { const p = t.p; return 1.3 + 0.9 * (p.k - 1) + ({ anker: 0.3, ratio: 0.9, cmp: 1.6 }[p.qk]) + (p.scales.some((x) => x.l.some((c, i) => c && x.r[i])) ? 0.8 : 0); };

  MET.gesucht = (t) => 1.6 + 0.35 * t.p.hints.length + 0.5 * lg10(t.p.max) + 0.25 * t.p.hints.filter((h) => ['qs', 'tens', 'ones', 'div'].includes(h[0])).length;
  MET.denk = (t) => 1.2 + 0.9 * t.p.ops.length + 0.5 * lg10(t.p.range) + 0.35 * t.p.ops.filter((o) => ['mul', 'div', 'triple', 'half', 'double'].includes(o[0])).length;
  MET.sd = (t) => ({ sumdiff: 2.8, consec: 2.4, prodsum: 4.2 }[t.p.kind]) + 0.2 * lg10((t.p.x || t.p.a || 10));
  MET.ziffkarte = (t) => 2.4 + 0.2 * t.p.cards.length;
  MET.ziffrech = (t) => 3.1 + 0.9 * (t.p.syms.length - 1) + 0.12 * (t.p.eq.length - 8);
  MET.mauer = (t) => 1.7 + 0.6 * t.p.rows + 0.4 * t.p.blank.length + 0.4 * lg10(t.p.vals[0][0]);
  MET.magic = (t) => 3 + 0.45 * t.p.blank.length;

  N.metric = (t) => { const f = MET[t.k]; if (!f) throw new Error('kein Maß für ' + t.k); return f(t); };

  N.kinds = (skill) => { const out = new Set(); LEVELS.forEach((lv) => { for (let i = 0; i < 400; i++) out.add(MIX[skill](lv)); }); return Array.from(out); };
})();
