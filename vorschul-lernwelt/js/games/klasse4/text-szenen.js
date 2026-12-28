/* ==========================================================================
   Rechen-Reporter – Szenen und Daten (Mathe 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, Sachrechnen und Problemlösen).
   Reine Daten, von Hand geschrieben: LT.k4.tx.SCENES (Sachsituationen), CHARTS (Diagramm-Themen), PRICES (Preislisten), TABLES (Tabellen).

   EINE SZENE ist eine kleine Welt mit
     intro   ein Satz ohne Zahlen, der die Situation nennt
     gen(lv) die Zahlen (v: Zahlen und Wort-Indizes, JSON-fähig), passend zur Stufe (die Gültigkeit je Ziel prüft der Erzeuger)
     F       Kernangaben: je ein Satz mit GENAU EINER Zahl (v[id]) und ein Kurzname (l) für die Auswahlaufgaben
     D       Ablenker: Angaben, die für kein Ziel gebraucht werden (ebenfalls ein Satz mit einer Zahl und ein Kurzname)
     T       Ziele: Frage (ask), Einheit, Tipp und Rechenplan als Ausdrucksbaum über die Angaben. Mehrere Wege (a) sind möglich, wenn eine
             Größe auf zwei Arten gegeben sein kann (Samstag und „mehr als“ ODER Samstag und Sonntag). eq: die Angabe, die dasselbe schon sagt
             (dann ist die Frage dazu keine Frage mehr, wenn die Angabe im Text steht).
     X       Angaben, die nie zusammen in einem Text stehen (sie würden dasselbe doppelt sagen)
     sib     Ziele, deren Fragen sich so ähnlich lesen, dass sie nie zusammen als Auswahl erscheinen
     decoys  Fragen, die sich mit keiner Angabe der Szene beantworten lassen (für „Welche Frage passt?“)
     nah     nahe Fragen: Sie handeln von den Dingen im Text, aber zum Ausrechnen fehlt etwas. need: die nötigen Angaben (null = steht nie im Text).
             „Nah“ ist eine Frage im Text, wenn GENAU EINE nötige Angabe fehlt; ab Stufe 5 braucht jede Aufgabe mindestens zwei davon.
     no (am Ziel)  Kernangaben, die bei „Was fehlt?“ nicht zur Wahl stehen, weil sie fast die gesuchte Größe selbst sind
   Ausdrucksbaum: ['+', a, b] ['-', a, b] ['*', a, b] ['/', a, b] (geht ohne Rest auf), ['div', a, b] (ganze Teilung, Rest egal),
   ['mod', a, b] (Rest), ['ceil', a, b] (aufrunden: „mindestens gebraucht“), Blatt = Id einer Angabe.
   Regeln für alle Texte: kurz, keine Zahl 1 (sonst „1 Hefte“), „mehr als“ immer mit Bezug, nur Ziffern für Mengen, ein Satz je Angabe,
   Fragen ohne Zahl. Nichts ist unwahr oder unrealistisch (Preise, Größen, Mengen alltagsnah).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const X = (K.tx = K.tx || {});
  const ri = U.randInt;
  const pick = U.pick;
  const nf = (n) => K.fmt(n);

  /* ---------------- Helfer ---------------- */
  /** Neutrale Namen (nur als Satzgegenstand: kein Genitiv, keine Pronomen). */
  X.NAMES = ['Mia', 'Lena', 'Nele', 'Emma', 'Lara', 'Sara', 'Anna', 'Jonas', 'Ben', 'Paul', 'Finn', 'Tim', 'Luis', 'Max'];
  const rname = () => ri(0, X.NAMES.length - 1);
  const N = (v) => X.NAMES[v.nm];
  /** Zahl für Stufe lv: der Bereich wächst von [a1,b1] (Stufe 1) geometrisch nach [a8,b8] (Stufe 8); o.round: auf Stufen ≤ o.upto (Standard 4) auf Vielfache runden. */
  function V(lv, a1, b1, a8, b8, o) {
    const s = (Math.max(1, Math.min(8, lv)) - 1) / 7;
    const lo = Math.max(1, Math.round(a1 * Math.pow(a8 / a1, s))), hi = Math.max(lo, Math.round(b1 * Math.pow(b8 / b1, s)));
    let x = ri(lo, hi);
    if (o && o.round && lv <= (o.upto || 4) && x >= o.round * 2) x = Math.max(o.round, Math.round(x / o.round) * o.round);
    return x;
  }
  X.V = V;
  const NOTES = [5, 10, 20, 50, 100, 200, 500];
  /** kleinster Geldschein, der mehr als x ist */
  const note = (x) => NOTES.find((n) => n > x) || null;
  const tries = (k, f) => { for (let i = 0; i < k; i++) { const v = f(); if (v) return v; } return null; };
  const add = (a, b) => ['+', a, b], sub = (a, b) => ['-', a, b], mul = (a, b) => ['*', a, b], dvd = (a, b) => ['/', a, b];
  const div = (a, b) => ['div', a, b], mod = (a, b) => ['mod', a, b], ceil = (a, b) => ['ceil', a, b];
  /** Ziel: Baum oder Liste von Bäumen (Wege), Frage (v → Text), Einheit, Tipp (v → Text ohne Ziffern), Schwierigkeit 1..3, Zusätze */
  const tg = (a, ask, u, tip, d, extra) => Object.assign({ a: Array.isArray(a) && Array.isArray(a[0]) ? a : [a], ask, u, tip, d }, extra || {});
  const lbl = (s) => () => s;
  /** nahe Frage: Text (v → Text), nötige Angaben (null = steht nie im Text) */
  const nq = (ask, ...need) => ({ ask, need });

  X.SCENES = [];
  const scene = (s) => { s.sib = s.sib || []; s.X = s.X || []; X.SCENES.push(s); return s; };

  /* ======================================================================================================= */
  /* 1. Schreibwarenladen: Preise, Rückgeld */
  const ITEMS = [
    { sg: 'Heft', pl: 'Hefte', hi: 4 }, { sg: 'Block', pl: 'Blöcke', hi: 6 }, { sg: 'Lineal', pl: 'Lineale', hi: 4 }, { sg: 'Bleistift', pl: 'Bleistifte', hi: 3 },
    { sg: 'Buntstift', pl: 'Buntstifte', hi: 3 }, { sg: 'Ordner', pl: 'Ordner', hi: 8 }, { sg: 'Zeichenblock', pl: 'Zeichenblöcke', hi: 7 }, { sg: 'Federmäppchen', pl: 'Federmäppchen', hi: 15 },
  ];
  scene({
    id: 'kauf', u: '€', lv: [1, 8],
    intro: (v) => `${N(v)} ist im Schreibwarenladen.`,
    gen(lv) {
      return tries(80, () => {
        const i1 = ri(0, ITEMS.length - 1), i2 = ri(0, ITEMS.length - 1);
        if (i1 === i2) return null;
        const n1 = V(lv, 2, 5, 8, 16, { round: 5 }), n2 = V(lv, 2, 5, 8, 16, { round: 5 });
        const p1 = Math.max(2, Math.min(V(lv, 2, 4, 3, 9), ITEMS[i1].hi)), p2 = Math.max(2, Math.min(V(lv, 2, 4, 3, 9), ITEMS[i2].hi));
        const pay = note(n1 * p1 + n2 * p2);
        // glaubwürdig: ein Kind zahlt höchstens 100 € und nie mehr als das Dreifache einer einzelnen Sorte (Rückgeld und Rest rechnen nur mit einer Sorte)
        if (!pay || pay > 100 || pay > 3 * Math.min(n1 * p1, n2 * p2)) return null;
        return { nm: rname(), i1, i2, n1, p1, n2, p2, pay, has: pay + (lv > 3 ? ri(0, 1) * 5 : 0), d1: ri(3, 9), d2: ri(8, 11), d3: ri(2, 9) * 50, d4: ri(2, 6) };
      });
    },
    F: {
      n1: { t: (v) => `${N(v)} kauft ${v.n1} ${ITEMS[v.i1].pl}.`, l: (v) => `die Anzahl der ${ITEMS[v.i1].pl}` },
      p1: { t: (v) => `Ein ${ITEMS[v.i1].sg} kostet ${v.p1} €.`, l: (v) => `der Preis pro ${ITEMS[v.i1].sg}` },
      n2: { t: (v) => `${N(v)} kauft ${v.n2} ${ITEMS[v.i2].pl}.`, l: (v) => `die Anzahl der ${ITEMS[v.i2].pl}` },
      p2: { t: (v) => `Ein ${ITEMS[v.i2].sg} kostet ${v.p2} €.`, l: (v) => `der Preis pro ${ITEMS[v.i2].sg}` },
      pay: { t: (v) => `${N(v)} bezahlt mit ${v.pay} €.`, l: (v) => `das Geld, mit dem ${N(v)} bezahlt` },
      has: { t: (v) => `${N(v)} hat ${v.has} € dabei.`, l: (v) => `das Geld, das ${N(v)} dabei hat` },
    },
    order: ['n1', 'p1', 'n2', 'p2', 'pay', 'has'],
    D: {
      d1: { t: (v) => `Der Laden hat ${v.d1} Regale.`, l: lbl('die Anzahl der Regale im Laden') },
      d2: { t: (v) => `${N(v)} ist ${v.d2} Jahre alt.`, l: (v) => `das Alter von ${N(v)}` },
      d3: { t: (v) => `Der Weg zum Laden ist ${nf(v.d3)} m lang.`, l: lbl('die Länge des Wegs zum Laden') },
      d4: { t: (v) => `Im Laden arbeiten ${v.d4} Verkäuferinnen.`, l: lbl('die Anzahl der Verkäuferinnen') },
    },
    X: [['pay', 'has']],
    T: {
      c1: tg(mul('n1', 'p1'), (v) => `Wie viel Euro kosten die ${ITEMS[v.i1].pl} zusammen?`, '€', lbl('Alle kosten gleich viel. Rechne: Anzahl mal Preis pro Stück.'), 1),
      c2: tg(mul('n2', 'p2'), (v) => `Wie viel Euro kosten die ${ITEMS[v.i2].pl} zusammen?`, '€', lbl('Alle kosten gleich viel. Rechne: Anzahl mal Preis pro Stück.'), 1),
      e: tg(add('p1', 'p2'), (v) => `Wie viel Euro kosten ein ${ITEMS[v.i1].sg} und ein ${ITEMS[v.i2].sg} zusammen?`, '€', lbl('Zähle die beiden Einzelpreise zusammen.'), 1),
      r1: tg(sub('pay', mul('n1', 'p1')), (v) => `Wie viel Euro Rückgeld bekommt ${N(v)}?`, '€', lbl('Rechne zuerst aus, was der Einkauf kostet. Das Rückgeld ist der Rest vom bezahlten Geld.'), 1),
      h1: tg(sub('has', mul('n1', 'p1')), (v) => `Wie viel Euro hat ${N(v)} nach dem Einkauf noch?`, '€', lbl('Rechne zuerst aus, was der Einkauf kostet. Ziehe das vom Geld ab, das zu Beginn da war.'), 1),
      b: tg(add(mul('n1', 'p1'), mul('n2', 'p2')), (v) => `Wie viel Euro kosten die ${ITEMS[v.i1].pl} und die ${ITEMS[v.i2].pl} zusammen?`, '€', lbl('Rechne erst für jede Sorte aus, was sie zusammen kostet. Dann zählst du beide Beträge zusammen.'), 2),
      diff: tg(sub(mul('n1', 'p1'), mul('n2', 'p2')), (v) => `Wie viel Euro kosten die ${ITEMS[v.i1].pl} mehr als die ${ITEMS[v.i2].pl}?`, '€', lbl('Rechne für beide Sorten aus, was sie zusammen kosten. Der Unterschied der beiden Beträge ist gesucht.'), 3),
      r2: tg(sub('pay', add(mul('n1', 'p1'), mul('n2', 'p2'))), (v) => `Wie viel Euro Rückgeld bekommt ${N(v)} für den ganzen Einkauf?`, '€', lbl('Berechne zuerst, was alles zusammen kostet. Das Rückgeld bekommst du, wenn du das vom bezahlten Geld abziehst.'), 2),
    },
    sib: [['r1', 'r2'], ['r1', 'h1'], ['r2', 'h1'], ['c1', 'c2'], ['c1', 'b'], ['c2', 'b']],
    decoys: [(v) => `Wie alt ist ${N(v)}?`, lbl('Wie viele Kunden sind im Laden?'), lbl('Wie weit ist der Weg zum Laden?'), lbl('Wie viele Verkäuferinnen arbeiten im Laden?')],
    decd: ['d2', null, 'd3', 'd4'],
    nah: [nq((v) => `Wie schwer sind alle ${ITEMS[v.i1].pl} zusammen?`, 'n1', null), nq((v) => `Wie viele ${ITEMS[v.i1].pl} hat der Laden nach dem Einkauf noch?`, 'n1', null),
      nq((v) => `Wie schwer sind alle ${ITEMS[v.i2].pl} zusammen?`, 'n2', null),
      nq((v) => `Wie viel Euro kostet der Einkauf, wenn ${N(v)} noch einen Radiergummi dazulegt?`, 'n1', 'p1', 'n2', 'p2', null)],
  });

  /* ======================================================================================================= */
  /* 2. Schulfest: Einnahmen und was übrig bleibt */
  const GOODS = [
    { sg: 'Waffel', pl: 'Waffeln', one: 'Eine Waffel', hi: 3 }, { sg: 'Muffin', pl: 'Muffins', one: 'Ein Muffin', hi: 3 }, { sg: 'Brezel', pl: 'Brezeln', one: 'Eine Brezel', hi: 2 },
    { sg: 'Saftbecher', pl: 'Saftbecher', one: 'Ein Saftbecher', hi: 2 }, { sg: 'Würstchen', pl: 'Würstchen', one: 'Ein Würstchen', hi: 4 }, { sg: 'Kuchenstück', pl: 'Kuchenstücke', one: 'Ein Kuchenstück', hi: 3 },
  ];
  scene({
    id: 'fest', u: '€', lv: [1, 8],
    intro: lbl('Die Klasse hat einen Stand auf dem Schulfest.'),
    gen(lv) {
      return tries(80, () => {
        const i1 = ri(0, GOODS.length - 1), i2 = ri(0, GOODS.length - 1);
        if (i1 === i2) return null;
        const n1 = V(lv, 5, 12, 40, 150, { round: 5 }), n2 = V(lv, 5, 12, 40, 150, { round: 5 });
        const p1 = Math.max(2, Math.min(V(lv, 2, 3, 2, 4), GOODS[i1].hi)), p2 = Math.max(2, Math.min(V(lv, 2, 3, 2, 4), GOODS[i2].hi));
        const m = Math.min(n1 * p1, n2 * p2);
        if (m < 10) return null;
        let z = ri(Math.ceil(m * 0.2), Math.floor(m * 0.7));
        if (lv <= 4 && z > 20) z = Math.round(z / 5) * 5;
        if (z >= m || z < 2) return null;
        return { i1, i2, n1, p1, n2, p2, z, d1: ri(3, 9), d2: ri(2, 5), d3: ri(2, 6), d4: ri(18, 30) };
      });
    },
    F: {
      n1: { t: (v) => `Die Klasse verkauft ${v.n1} ${GOODS[v.i1].pl}.`, l: (v) => `die Anzahl der ${GOODS[v.i1].pl}` },
      p1: { t: (v) => `${GOODS[v.i1].one} kostet ${v.p1} €.`, l: (v) => `der Preis pro ${GOODS[v.i1].sg}` },
      n2: { t: (v) => `Die Klasse verkauft ${v.n2} ${GOODS[v.i2].pl}.`, l: (v) => `die Anzahl der ${GOODS[v.i2].pl}` },
      p2: { t: (v) => `${GOODS[v.i2].one} kostet ${v.p2} €.`, l: (v) => `der Preis pro ${GOODS[v.i2].sg}` },
      z: { t: (v) => `Für die Zutaten hat die Klasse ${v.z} € ausgegeben.`, l: lbl('das Geld für die Zutaten') },
    },
    order: ['n1', 'p1', 'n2', 'p2', 'z'],
    D: {
      d1: { t: (v) => `Am Stand helfen ${v.d1} Kinder mit.`, l: lbl('die Anzahl der helfenden Kinder') },
      d2: { t: (v) => `Das Schulfest dauert ${v.d2} Stunden.`, l: lbl('die Dauer des Schulfests') },
      d3: { t: (v) => `Der Stand ist ${v.d3} m lang.`, l: lbl('die Länge des Stands') },
      d4: { t: (v) => `Die Klasse hat ${v.d4} Kinder.`, l: lbl('die Anzahl der Kinder in der Klasse') },
    },
    T: {
      e1: tg(mul('n1', 'p1'), (v) => `Wie viel Euro nimmt die Klasse ein, wenn alle ${GOODS[v.i1].pl} verkauft sind?`, '€', lbl('Alle kosten gleich viel. Rechne: Anzahl mal Preis.'), 1),
      e2: tg(mul('n2', 'p2'), (v) => `Wie viel Euro nimmt die Klasse ein, wenn alle ${GOODS[v.i2].pl} verkauft sind?`, '€', lbl('Alle kosten gleich viel. Rechne: Anzahl mal Preis.'), 1),
      ein: tg(add(mul('n1', 'p1'), mul('n2', 'p2')), (v) => `Wie viel Euro nimmt die Klasse mit den ${GOODS[v.i1].pl} und den ${GOODS[v.i2].pl} zusammen ein?`, '€', lbl('Berechne zuerst, was jede Sorte einbringt. Dann zählst du beide Beträge zusammen.'), 2),
      g1: tg(sub(mul('n1', 'p1'), 'z'), (v) => `Wie viel Euro bleiben von den Einnahmen für die ${GOODS[v.i1].pl} übrig, wenn die Zutaten bezahlt sind?`, '€', lbl('Berechne zuerst, was die Klasse eingenommen hat. Davon bezahlst du die Zutaten.'), 2),
      g: tg(sub(add(mul('n1', 'p1'), mul('n2', 'p2')), 'z'), lbl('Wie viel Euro bleiben von allen Einnahmen übrig, wenn die Zutaten bezahlt sind?'), '€', lbl('Berechne zuerst die Einnahmen von beiden Sorten und zähle sie zusammen. Davon bezahlst du die Zutaten.'), 3),
    },
    sib: [['e1', 'e2'], ['e1', 'ein'], ['e2', 'ein'], ['g1', 'g']],
    decoys: [lbl('Wie viele Gäste kommen zum Schulfest?'), lbl('Wie lange dauert das Schulfest?'), lbl('Wie viele Kinder helfen am Stand mit?'), lbl('Wie lang ist der Stand?')],
    decd: [null, 'd2', 'd1', 'd3'],
    nah: [nq((v) => `Wie viele ${GOODS[v.i1].pl} sind am Ende noch übrig?`, 'n1', null), nq((v) => `Wie viele ${GOODS[v.i2].pl} sind am Ende noch übrig?`, 'n2', null),
      nq(lbl('Wie viel Euro nimmt die Klasse mehr ein als im letzten Jahr?'), 'n1', 'p1', 'n2', 'p2', null),
      nq(lbl('Wie viel Euro bekommt jedes Kind der Klasse, wenn alle Einnahmen gleich verteilt werden?'), 'n1', 'p1', 'n2', 'p2', 'd4')],
  });

  /* ======================================================================================================= */
  /* 3. Sparen für ein Spiel */
  scene({
    id: 'sparen', u: '€', lv: [1, 8],
    intro: (v) => `${N(v)} spart auf ein neues Spiel.`,
    gen(lv) {
      return tries(80, () => {
        const a = V(lv, 3, 15, 25, 50, { round: 5 }), w = V(lv, 2, 4, 5, 8), t = V(lv, 2, 6, 6, 14); // kindgerechte Beträge: Taschengeld 15 bis 25 € im Monat (DJI)
        const extra = ri(Math.max(3, Math.round(w * 0.5)), Math.max(6, Math.round(w * 2.5)));
        const pr = a + w * t + extra;
        const g = extra + ri(2, extra + 3);
        if (pr > 120 || g > 30 || Math.ceil((pr - a) / w) <= t) return null;
        return { nm: rname(), a, w, t, pr, g, d1: ri(8, 11), d2: ri(6, 10), d3: ri(4, 16), d4: ri(5, 30) };
      });
    },
    F: {
      a: { t: (v) => `In der Spardose liegen schon ${v.a} €.`, l: lbl('das Geld in der Spardose') },
      w: { t: (v) => `Jede Woche kommen ${v.w} € dazu.`, l: lbl('das Geld, das jede Woche dazukommt') },
      t: { t: (v) => `${N(v)} spart ${v.t} Wochen lang.`, l: lbl('die Anzahl der Wochen') },
      pr: { t: (v) => `Das Spiel kostet ${v.pr} €.`, l: lbl('der Preis des Spiels') },
      g: { t: (v) => `Von der Oma bekommt ${N(v)} ${v.g} € geschenkt.`, l: lbl('das Geschenk der Oma') },
    },
    order: ['a', 'w', 't', 'pr', 'g'],
    D: {
      d1: { t: (v) => `${N(v)} ist ${v.d1} Jahre alt.`, l: (v) => `das Alter von ${N(v)}` },
      d2: { t: (v) => `Das Spiel ist für Kinder ab ${v.d2} Jahren.`, l: lbl('das Alter, ab dem das Spiel gedacht ist') },
      d3: { t: (v) => `Das Spiel hat ${v.d3} Spielfiguren.`, l: lbl('die Anzahl der Spielfiguren') },
      d4: { t: (v) => `Der Spielwarenladen ist ${v.d4} Minuten entfernt.`, l: lbl('die Entfernung zum Spielwarenladen') },
    },
    T: {
      sp: tg(mul('w', 't'), (v) => `Wie viel Euro spart ${N(v)} in dieser Zeit?`, '€', lbl('Jede Woche kommt gleich viel dazu. Rechne: Euro pro Woche mal Wochen.'), 1),
      m: tg(add('a', 'g'), (v) => `Wie viel Euro hat ${N(v)} mit dem Geschenk der Oma insgesamt?`, '€', lbl('Zähle das Geld in der Spardose und das Geschenk zusammen.'), 1),
      f2: tg(sub('pr', 'a'), (v) => `Wie viel Euro fehlen ${N(v)} jetzt noch für das Spiel?`, '€', lbl('Ziehe das gesparte Geld vom Preis ab.'), 1),
      ges: tg(add('a', mul('w', 't')), (v) => `Wie viel Euro hat ${N(v)} nach dieser Zeit in der Spardose?`, '€', lbl('Berechne zuerst, wie viel in dieser Zeit dazukommt. Dann zählst du das schon gesparte Geld dazu.'), 2),
      fehl: tg(sub('pr', add('a', mul('w', 't'))), (v) => `Wie viel Euro fehlen ${N(v)} noch für das Spiel, wenn die Zeit des Sparens vorbei ist?`, '€', lbl('Berechne zuerst, wie viel Geld nach dieser Zeit in der Spardose ist. Der Rest bis zum Preis fehlt noch.'), 3),
      rest: tg(sub(add(add('a', mul('w', 't')), 'g'), 'pr'), (v) => `Wie viel Euro bleiben ${N(v)} übrig, wenn das Spiel gekauft ist?`, '€', lbl('Zähle zusammen, wie viel Geld insgesamt da ist. Davon bezahlst du das Spiel.'), 3),
      wo: tg(ceil(sub('pr', 'a'), 'w'), (v) => `Wie viele Wochen muss ${N(v)} mindestens sparen, bis das Geld für das Spiel reicht?`, 'Wochen', lbl('Berechne zuerst, wie viel Geld noch fehlt. Wie oft passt der Wochenbetrag hinein? Bleibt etwas übrig, braucht es eine Woche mehr.'), 2, { no: ['t'] }),
    },
    sib: [['f2', 'fehl'], ['ges', 'rest'], ['m', 'rest'], ['sp', 'ges']],
    decoys: [(v) => `Wie alt ist ${N(v)}?`, lbl('Wie heißt das Spiel?'), lbl('Wie viele Spieler können mitspielen?'), lbl('Wie viele Spielfiguren hat das Spiel?')],
    decd: ['d1', null, 'd3', 'd3'], // „Wie viele Spieler?“ wäre mit der Zahl der Spielfiguren zu erraten: nie zusammen
    nah: [nq((v) => `Wie viel Euro spart ${N(v)} von heute bis zu den Ferien?`, 'w', null), nq((v) => `Wie viel Euro spart ${N(v)}, wenn das Spiel im Angebot ist?`, 'pr', null),
      nq((v) => `Wie viel Euro hat ${N(v)} mehr in der Spardose als die Schwester?`, 'a', null)],
  });

  /* ======================================================================================================= */
  /* 4. Kino: Eintrittskarten */
  scene({
    id: 'kino', u: '€', lv: [1, 8],
    intro: (v) => (v.g ? 'Die Schule geht ins Kino.' : 'Eine Gruppe geht ins Kino.'),
    gen(lv) {
      return tries(80, () => {
        const g = lv >= 6 ? 1 : lv >= 4 ? ri(0, 1) : 0;
        const na = g ? ri(6, 20) : ri(2, 4), nk = g ? ri(60, 240) : V(lv, 2, 6, 14, 28, { round: 2 });
        const pa = ri(7, 12), pk = ri(4, pa - 2), pop = ri(2, 4);
        const pay = note(na * pa + nk * pk);
        if (!pay) return null;
        return { g, na, nk, pa, pk, pay, pop, d1: ri(85, 110), d2: ri(8, 15), d3: ri(2, 9) * 100, d4: ri(2, 9) };
      });
    },
    F: {
      na: { t: (v) => `${v.na} Erwachsene gehen mit.`, l: lbl('die Anzahl der Erwachsenen') },
      nk: { t: (v) => `${v.nk} Kinder gehen mit.`, l: lbl('die Anzahl der Kinder') },
      pa: { t: (v) => `Eine Karte für Erwachsene kostet ${v.pa} €.`, l: lbl('der Preis einer Erwachsenenkarte') },
      pk: { t: (v) => `Eine Karte für Kinder kostet ${v.pk} €.`, l: lbl('der Preis einer Kinderkarte') },
      pop: { t: (v) => `Eine Tüte Popcorn kostet ${v.pop} €.`, l: lbl('der Preis einer Tüte Popcorn') },
      pay: { t: (v) => `Die ${v.g ? 'Schule' : 'Gruppe'} bezahlt mit ${v.pay} €.`, l: lbl('das Geld, mit dem bezahlt wird') },
    },
    order: ['na', 'nk', 'pa', 'pk', 'pop', 'pay'],
    D: {
      d1: { t: (v) => `Der Film dauert ${v.d1} Minuten.`, l: lbl('die Dauer des Films') },
      d2: { t: (v) => `Der Kinosaal hat ${v.d2} Reihen.`, l: lbl('die Anzahl der Reihen im Kinosaal') },
      d3: { t: (v) => `Der Weg zum Kino ist ${nf(v.d3)} m lang.`, l: lbl('die Länge des Wegs zum Kino') },
      d4: { t: (v) => `Der Film läuft seit ${v.d4} Wochen.`, l: lbl('die Zeit, seit der der Film läuft') },
    },
    T: {
      pers: tg(add('na', 'nk'), lbl('Wie viele Personen gehen ins Kino?'), 'Personen', lbl('Zähle Erwachsene und Kinder zusammen.'), 1),
      dp: tg(sub('pa', 'pk'), lbl('Wie viel Euro kostet eine Erwachsenenkarte mehr als eine Kinderkarte?'), '€', lbl('Vergleiche die beiden Einzelpreise: Wie groß ist der Unterschied?'), 1),
      ka: tg(mul('na', 'pa'), lbl('Wie viel Euro kosten die Karten der Erwachsenen zusammen?'), '€', lbl('Alle Erwachsenen zahlen gleich viel. Rechne: Anzahl mal Preis.'), 1),
      kk: tg(mul('nk', 'pk'), lbl('Wie viel Euro kosten die Karten der Kinder zusammen?'), '€', lbl('Alle Kinder zahlen gleich viel. Rechne: Anzahl mal Preis.'), 1),
      popc: tg(mul(add('na', 'nk'), 'pop'), lbl('Wie viel Euro kostet das Popcorn, wenn jede Person eine Tüte bekommt?'), '€', lbl('Berechne zuerst, wie viele Personen es sind. Jede Person bekommt eine Tüte.'), 2),
      all: tg(add(mul('na', 'pa'), mul('nk', 'pk')), lbl('Wie viel Euro kosten alle Karten zusammen?'), '€', lbl('Berechne zuerst, was die Karten jeder der beiden Gruppen kosten. Dann zählst du beide Beträge zusammen.'), 2),
      rest: tg(sub('pay', add(mul('na', 'pa'), mul('nk', 'pk'))), (v) => `Wie viel Euro Rückgeld bekommt die ${v.g ? 'Schule' : 'Gruppe'}?`, '€', lbl('Berechne zuerst, was alle Karten zusammen kosten. Das Rückgeld bekommst du, wenn du das vom bezahlten Geld abziehst.'), 3),
      mehr: tg(sub(mul('na', 'pa'), mul('nk', 'pk')), lbl('Wie viel Euro kosten die Karten der Erwachsenen mehr als die Karten der Kinder?'), '€', lbl('Berechne für beide Gruppen, was die Karten zusammen kosten. Dann vergleichst du die beiden Beträge.'), 3),
    },
    sib: [['ka', 'kk'], ['ka', 'all'], ['kk', 'all'], ['all', 'rest'], ['ka', 'mehr'], ['kk', 'mehr'], ['dp', 'mehr']],
    decoys: [lbl('Wann beginnt der Film?'), lbl('Wie viele Plätze hat der Kinosaal?'), lbl('Wie heißt der Film?'), lbl('Wie lange dauert der Film?')],
    decd: [null, null, null, 'd1'],
    nah: [nq(lbl('Wie viele Plätze bleiben im Kinosaal frei?'), 'na', 'nk', null), nq(lbl('Wie viel Euro kosten die Getränke für alle zusammen?'), 'na', 'nk', null),
      nq((v) => `Wie viel Euro spart die ${v.g ? 'Schule' : 'Gruppe'} am Kinotag mit günstigeren Karten?`, 'na', 'nk', 'pa', 'pk', null)],
  });

  /* ======================================================================================================= */
  /* 5. Ausflug mit dem Bus */
  scene({
    id: 'bus', u: 'Personen', lv: [1, 8],
    intro: (v) => `Die ${v.g ? 'Schule' : 'Klasse'} macht einen Ausflug.`,
    gen(lv) {
      return tries(80, () => {
        const g = lv >= 6 ? 1 : lv >= 4 ? ri(0, 1) : 0;
        const k = g ? ri(120, 480) : V(lv, 16, 22, 26, 32), e = g ? ri(8, 24) : ri(2, 4);
        const pl = g ? pick([50, 55, 60]) : pick([20, 24, 25, 30, 32, 35, 40]);
        const a = g ? ri(6, 28) : ri(2, 5);
        const b = Math.ceil((k + e) / pl) + ri(0, 1);
        if (b < 2 || b * pl <= k + e) return null;
        // Fahrtdauer und Strecke passen zusammen (Durchschnitt 40, 50 oder 60 km/h): d1 = 6 · x Minuten, d2 = d1 · Tempo / 60 ist ganzzahlig
        const d1 = 6 * ri(5, 20), tempo = pick([4, 5, 6]);
        return { g, k, e, pl, a, b, d1, d2: (d1 / 6) * tempo, d3: g ? ri(10, 11) : ri(8, 10), d4: ri(2, 6) };
      });
    },
    F: {
      k: { t: (v) => `Die ${v.g ? 'Schule' : 'Klasse'} hat ${v.k} Kinder.`, l: lbl('die Anzahl der Kinder') },
      e: { t: (v) => `Es fahren ${v.e} Erwachsene mit.`, l: lbl('die Anzahl der Erwachsenen') },
      a: { t: (v) => `Von den Kindern sind ${v.a} krank und bleiben zu Hause.`, l: lbl('die Anzahl der kranken Kinder') },
      b: { t: (v) => `Es stehen ${v.b} Busse bereit.`, l: lbl('die Anzahl der Busse') },
      pl: { t: (v) => `In jeden Bus passen ${v.pl} Personen.`, l: lbl('die Anzahl der Plätze in einem Bus') },
    },
    order: ['k', 'e', 'a', 'b', 'pl'],
    D: {
      d1: { t: (v) => `Die Fahrt dauert ${v.d1} Minuten.`, l: lbl('die Dauer der Fahrt') },
      d2: { t: (v) => `Das Ziel ist ${v.d2} km entfernt.`, l: lbl('die Entfernung zum Ziel') },
      d3: { t: (v) => (v.g ? `Das älteste Kind ist ${v.d3} Jahre alt.` : `Die Kinder sind ${v.d3} Jahre alt.`), l: (v) => (v.g ? 'das Alter des ältesten Kindes' : 'das Alter der Kinder') },
      d4: { t: (v) => `Jeder Bus hat ${v.d4} Türen.`, l: lbl('die Anzahl der Türen eines Busses') },
    },
    T: {
      alle: tg(add('k', 'e'), lbl('Wie viele Kinder und Erwachsene gehören zusammen zum Ausflug?'), 'Personen', lbl('Zähle Kinder und Erwachsene zusammen.'), 1),
      kmit: tg(sub('k', 'a'), lbl('Wie viele Kinder fahren mit, wenn die kranken Kinder zu Hause bleiben?'), 'Kinder', lbl('Ziehe die kranken Kinder von allen Kindern ab.'), 1),
      plz: tg(mul('b', 'pl'), lbl('Wie viele Personen haben in allen Bussen zusammen Platz?'), 'Personen', lbl('Alle Busse sind gleich groß. Rechne: Anzahl der Busse mal Plätze.'), 1),
      mit: tg(add(sub('k', 'a'), 'e'), lbl('Wie viele Personen fahren mit, wenn die kranken Kinder zu Hause bleiben?'), 'Personen', lbl('Berechne zuerst, wie viele Kinder mitfahren. Dann kommen die Erwachsenen dazu.'), 2),
      busse: tg(ceil(add('k', 'e'), 'pl'), lbl('Wie viele Busse werden mindestens gebraucht?'), 'Busse', lbl('Berechne zuerst, wie viele Personen mitfahren. Wie oft passt die Zahl der Plätze hinein? Bleibt etwas übrig, braucht man einen Bus mehr.'), 2, { no: ['b'] }),
      frei: tg(sub(mul('b', 'pl'), add('k', 'e')), lbl('Wie viele Plätze bleiben frei?'), 'Plätze', lbl('Berechne zuerst, wie viele Plätze es gibt und wie viele Personen mitfahren. Der Unterschied bleibt frei.'), 3),
      frei2: tg(sub(mul('b', 'pl'), add(sub('k', 'a'), 'e')), lbl('Wie viele Plätze bleiben frei, wenn die kranken Kinder nicht mitfahren?'), 'Plätze', lbl('Berechne zuerst, wie viele Plätze es gibt. Dann berechnest du, wie viele Personen wirklich mitfahren. Der Unterschied bleibt frei.'), 3),
    },
    sib: [['alle', 'mit'], ['kmit', 'mit'], ['frei', 'frei2'], ['plz', 'frei'], ['plz', 'frei2'], ['alle', 'busse'], ['plz', 'busse']],
    decoys: [lbl('Wie schnell fährt der Bus?'), lbl('Wie viel kostet die Fahrt?'), lbl('Wie lange dauert die Fahrt?'), lbl('Wie weit ist das Ziel entfernt?')],
    decd: [['d1', 'd2'], null, 'd1', 'd2'], // „Wie schnell?“ lässt sich beantworten, wenn Dauer UND Strecke im Text stehen
    nah: [nq(lbl('Wie viel Euro kostet die Fahrt für alle zusammen?'), 'k', 'e', null), nq((v) => `Wie viele Mädchen gehören zur ${v.g ? 'Schule' : 'Klasse'}?`, 'k', null),
      nq(lbl('Wie viele Kinder sind es mehr als beim letzten Ausflug?'), 'k', null)],
  });

  /* ======================================================================================================= */
  /* 6. Radtour am Wochenende (mit „mehr als“). Tour minus Samstag ergäbe auch den Sonntag: „ziel“ steht bei „Was fehlt?“ nie zur Wahl. */
  scene({
    id: 'rad', u: 'km', lv: [1, 8],
    intro: (v) => `${N(v)} macht eine Radtour.`,
    gen(lv) {
      return tries(80, () => {
        const sa = V(lv, 12, 30, 25, 45, { round: 5 }), mehr = ri(Math.max(2, Math.round(sa * 0.1)), Math.max(4, Math.round(sa * 0.4)));
        const so = sa + mehr, sum = sa + so;
        const ziel = sum + ri(Math.max(5, Math.round(sum * 0.1)), Math.max(10, Math.round(sum * 0.5)));
        if (so > 60 || ziel > 120) return null; // ein Kind fährt an einem Tag höchstens 60 km
        return { nm: rname(), sa, so, mehr, ziel, d1: pick([3, 7, 18, 21]), d2: ri(9, 11), d3: ri(2, 6), d4: ri(2, 5) };
      });
    },
    F: {
      sa: { t: (v) => `Am Samstag fährt ${N(v)} ${v.sa} km.`, l: lbl('die Strecke am Samstag') },
      so: { t: (v) => `Am Sonntag fährt ${N(v)} ${v.so} km.`, l: lbl('die Strecke am Sonntag') },
      mehr: { t: (v) => `Am Sonntag fährt ${N(v)} ${v.mehr} km mehr als am Samstag.`, l: lbl('der Unterschied zwischen Sonntag und Samstag') },
      ziel: { t: (v) => `Die ganze Tour ist ${v.ziel} km lang.`, l: lbl('die Länge der ganzen Tour') },
    },
    order: ['sa', 'so', 'mehr', 'ziel'],
    D: {
      d1: { t: (v) => `Das Fahrrad hat ${v.d1} Gänge.`, l: lbl('die Anzahl der Gänge') },
      d2: { t: (v) => `${N(v)} ist ${v.d2} Jahre alt.`, l: (v) => `das Alter von ${N(v)}` },
      d3: { t: (v) => `Die Tour führt durch ${v.d3} Dörfer.`, l: lbl('die Anzahl der Dörfer') },
      d4: { t: (v) => `${N(v)} macht am Tag ${v.d4} Pausen.`, l: lbl('die Anzahl der Pausen') },
    },
    X: [['so', 'mehr']],
    T: {
      son: tg([add('sa', 'mehr')], (v) => `Wie viele Kilometer fährt ${N(v)} am Sonntag?`, 'km', lbl('Der Sonntag ist länger als der Samstag. Zähle zur Strecke vom Samstag das Mehr dazu.'), 1, { eq: 'so', no: ['ziel'] }),
      unt: tg([sub('so', 'sa')], (v) => `Wie viele Kilometer fährt ${N(v)} am Sonntag mehr als am Samstag?`, 'km', lbl('Vergleiche die Strecken der beiden Tage: Wie groß ist der Unterschied?'), 1, { eq: 'mehr', no: ['ziel'] }),
      ges: tg([add('sa', 'so'), add('sa', add('sa', 'mehr'))], (v) => `Wie viele Kilometer fährt ${N(v)} an den beiden Tagen zusammen?`, 'km', lbl('Zähle die Strecken beider Tage zusammen. Ist die Strecke eines Tages nur mit „mehr als“ angegeben, rechne sie zuerst aus.'), 2),
      noch: tg([sub('ziel', add('sa', 'so')), sub('ziel', add('sa', add('sa', 'mehr')))], (v) => `Wie viele Kilometer muss ${N(v)} nach diesen beiden Tagen noch fahren?`, 'km', lbl('Berechne zuerst, wie weit die beiden Tage zusammen waren. Der Rest bis zum Ziel fehlt noch.'), 3),
    },
    sib: [['son', 'ges'], ['son', 'unt'], ['ges', 'noch']],
    decoys: [(v) => `Wie alt ist ${N(v)}?`, lbl('Wie schnell fährt das Fahrrad?'), lbl('Wie lange dauert die Fahrt am Samstag?'), lbl('Wie viele Gänge hat das Fahrrad?')],
    decd: ['d2', null, null, 'd1'],
    nah: [nq((v) => `Wie viele Kilometer schafft ${N(v)} am Samstag in einer Stunde?`, 'sa', null), nq((v) => `Wie viele Kilometer ist ${N(v)} am Samstag bis zum Mittag gefahren?`, 'sa', null),
      nq(lbl('Wie viele Kilometer ist die Tour länger als die Tour im letzten Jahr?'), 'ziel', null)],
  });
  /* ======================================================================================================= */
  /* 7. Ein Buch lesen (Reste: Tage aufrunden) */
  scene({
    id: 'lesen', u: 'Seiten', lv: [1, 8],
    intro: (v) => `${N(v)} liest ein Buch.`,
    gen(lv) {
      return tries(80, () => {
        const t = V(lv, 8, 14, 22, 45), tg0 = V(lv, 3, 5, 6, 12), s = t * tg0 + ri(Math.round(t * 1.5), t * 5) + ri(1, t - 1);
        if (s % t === 0 || s > 999 || s < 40) return null;
        // glaubwürdig: ein Kapitel hat 10 bis 20 Seiten, 100 Seiten wiegen 100 bis 160 g
        return { nm: rname(), s, t, tg0, d1: Math.max(3, Math.min(40, Math.round(s / ri(10, 20)))), d2: ri(8, 12), d3: Math.round((s * ri(10, 16)) / 100) * 10, d4: ri(5, 25) };
      });
    },
    F: {
      s: { t: (v) => `Das Buch hat ${v.s} Seiten.`, l: lbl('die Anzahl der Seiten des Buchs') },
      t: { t: (v) => `${N(v)} liest jeden Tag ${v.t} Seiten.`, l: lbl('die Anzahl der Seiten, die jeden Tag gelesen werden') },
      tg0: { t: (v) => `${N(v)} hat schon ${v.tg0} Tage lang gelesen.`, l: lbl('die Anzahl der Tage, an denen schon gelesen wurde') },
    },
    order: ['s', 't', 'tg0'],
    D: {
      d1: { t: (v) => `Das Buch hat ${v.d1} Kapitel.`, l: lbl('die Anzahl der Kapitel') },
      d2: { t: (v) => `${N(v)} ist ${v.d2} Jahre alt.`, l: (v) => `das Alter von ${N(v)}` },
      d3: { t: (v) => `Das Buch wiegt ${nf(v.d3)} g.`, l: lbl('das Gewicht des Buchs') },
      d4: { t: (v) => `Das Buch hat ${v.d4} Bilder.`, l: lbl('die Anzahl der Bilder im Buch') },
    },
    T: {
      ge: tg(mul('t', 'tg0'), (v) => `Wie viele Seiten hat ${N(v)} schon gelesen?`, 'Seiten', lbl('Jeden Tag sind es gleich viele Seiten. Rechne: Seiten pro Tag mal Tage.'), 1),
      fehl: tg(sub('s', mul('t', 'tg0')), (v) => `Wie viele Seiten muss ${N(v)} noch lesen?`, 'Seiten', lbl('Rechne zuerst, wie viele Seiten schon gelesen sind. Der Rest vom Buch fehlt noch.'), 2),
      tage: tg(ceil('s', 't'), (v) => `Wie viele Tage braucht ${N(v)} mindestens, um das ganze Buch von Anfang an zu lesen?`, 'Tage', lbl('Wie oft passen die Seiten eines Tages in das Buch? Bleibt etwas übrig, braucht man einen Tag mehr.'), 2),
      noch: tg(ceil(sub('s', mul('t', 'tg0')), 't'), (v) => `Wie viele Tage braucht ${N(v)} mindestens noch, um das Buch fertig zu lesen?`, 'Tage', lbl('Berechne zuerst, wie viele Seiten noch fehlen. Wie oft passt die Tagesmenge hinein? Bleibt etwas übrig, braucht man einen Tag mehr.'), 3),
    },
    sib: [['tage', 'noch'], ['ge', 'fehl']],
    decoys: [(v) => `Wie alt ist ${N(v)}?`, lbl('Wie heißt das Buch?'), lbl('Wie viel kostet das Buch?'), lbl('Wie viele Kapitel hat das Buch?')],
    decd: ['d2', null, null, 'd1'],
    nah: [nq((v) => `Wie viele Minuten liest ${N(v)} jeden Tag?`, 't', null), nq((v) => `Wie viele Seiten hat ${N(v)} mehr gelesen als die Schwester?`, 't', 'tg0', null), nq(lbl('Wie viele Seiten hat das längste Kapitel?'), 's', null),
      nq((v) => `Wie viele Seiten muss ${N(v)} jeden Tag lesen, um bis zum Geburtstag fertig zu werden?`, 's', 't', 'tg0', null)],
  });

  /* ======================================================================================================= */
  /* 8. Bücherregal in der Klasse */
  scene({
    id: 'regal', u: 'Bücher', lv: [1, 8],
    intro: lbl('Die Klasse hat ein neues Bücherregal.'),
    gen(lv) {
      return tries(80, () => {
        const f = V(lv, 3, 5, 6, 9), p = V(lv, 6, 12, 14, 30);
        const b = ri(Math.round(f * p * 0.4), Math.round(f * p * 0.75)), nb = ri(3, Math.max(5, Math.round(f * p * 0.15)));
        if (b % p === 0 || (b + nb) % p === 0 || b + nb >= f * p) return null;
        return { f, p, b, nb, d1: ri(3, 7), d2: ri(90, 150), d3: ri(2, 9), d4: ri(20, 30) };
      });
    },
    F: {
      f: { t: (v) => `Das Regal hat ${v.f} Fächer.`, l: lbl('die Anzahl der Fächer') },
      p: { t: (v) => `In jedes Fach passen ${v.p} Bücher.`, l: lbl('die Anzahl der Bücher pro Fach') },
      b: { t: (v) => `Die Klasse hat ${v.b} Bücher.`, l: lbl('die Anzahl der Bücher der Klasse') },
      nb: { t: (v) => `Zum Schuljahresanfang kommen ${v.nb} neue Bücher dazu.`, l: lbl('die Anzahl der neuen Bücher') },
    },
    order: ['f', 'p', 'b', 'nb'],
    D: {
      d1: { t: (v) => `Im Klassenzimmer gibt es ${v.d1} Fenster.`, l: lbl('die Anzahl der Fenster im Klassenzimmer') },
      d2: { t: (v) => `Das Regal ist ${v.d2} cm hoch.`, l: lbl('die Höhe des Regals') },
      d3: { t: (v) => `Die Klasse hat ${v.d3} Tische in der Leseecke.`, l: lbl('die Anzahl der Tische in der Leseecke') },
      d4: { t: (v) => `In der Klasse sind ${v.d4} Kinder.`, l: lbl('die Anzahl der Kinder in der Klasse') },
    },
    T: {
      platz: tg(mul('f', 'p'), lbl('Wie viele Bücher passen insgesamt in das Regal?'), 'Bücher', lbl('Alle Fächer sind gleich groß. Rechne: Fächer mal Bücher pro Fach.'), 1),
      voll: tg(div('b', 'p'), lbl('Wie viele Fächer sind ganz voll, wenn die Klasse ihre Bücher einsortiert?'), 'Fächer', lbl('Wie oft passt die Zahl der Bücher eines Fachs ganz in die Zahl aller Bücher? Der Rest zählt nicht mit.'), 1, { no: ['f'] }),
      fach: tg(ceil('b', 'p'), lbl('Wie viele Fächer werden mindestens gebraucht, um alle Bücher der Klasse einzusortieren?'), 'Fächer', lbl('Wie oft passt die Zahl der Bücher eines Fachs in die Zahl aller Bücher? Bleibt etwas übrig, braucht man ein Fach mehr.'), 2, { no: ['f'] }),
      mit: tg(add('b', 'nb'), lbl('Wie viele Bücher hat die Klasse nach den neuen Büchern?'), 'Bücher', lbl('Zähle die Bücher der Klasse und die neuen Bücher zusammen.'), 1),
      frei: tg(sub(mul('f', 'p'), add('b', 'nb')), lbl('Wie viele Plätze im Regal bleiben frei, wenn auch die neuen Bücher einsortiert sind?'), 'Plätze', lbl('Berechne zuerst, wie viele Bücher in das Regal passen und wie viele Bücher da sind. Der Unterschied bleibt frei.'), 3),
      letzt: tg(mod(add('b', 'nb'), 'p'), lbl('Wie viele Bücher stehen im letzten, nicht ganz vollen Fach, wenn auch die neuen Bücher einsortiert sind?'), 'Bücher', lbl('Berechne zuerst, wie viele Bücher es insgesamt sind. Wie viele bleiben übrig, wenn alle ganz vollen Fächer besetzt sind?'), 3),
      fach2: tg(ceil(add('b', 'nb'), 'p'), lbl('Wie viele Fächer werden mindestens gebraucht, wenn die neuen Bücher auch einsortiert werden?'), 'Fächer', lbl('Berechne zuerst, wie viele Bücher es insgesamt sind. Wie oft passt die Zahl der Bücher eines Fachs hinein? Bleibt etwas übrig, braucht man ein Fach mehr.'), 3, { no: ['f'] }),
    },
    sib: [['fach', 'fach2'], ['voll', 'fach'], ['voll', 'fach2'], ['mit', 'frei'], ['letzt', 'fach2'], ['platz', 'frei']],
    decoys: [lbl('Wie hoch ist das Regal?'), lbl('Wie viele Kinder lesen gern?'), lbl('Wie viel hat das Regal gekostet?'), lbl('Wie schwer ist das Regal?')],
    decd: ['d2', null, null, null],
    nah: [nq(lbl('Wie viele Sachbücher hat die Klasse?'), 'b', null), nq(lbl('Wie viele Bücher hat die Klasse mehr als die Nachbarklasse?'), 'b', null), nq(lbl('Wie viele Bücher sind gerade ausgeliehen?'), 'b', null)],
  });

  /* ======================================================================================================= */
  /* 9. Apfelernte */
  scene({
    id: 'ernte', u: 'kg', lv: [1, 8],
    intro: lbl('Im Garten ist Erntezeit.'),
    gen(lv) {
      return tries(80, () => {
        const bm = V(lv, 3, 6, 9, 24), k = V(lv, 8, 20, 25, 60, { round: 5 }), ki = pick([5, 8, 10, 12, 15, 20]);
        const ges = bm * k;
        const vk = Math.round((ges * ri(25, 60)) / 100 / 5) * 5;
        if (vk < 5 || ges - vk < ki * 2 || ges % ki === 0 || (ges - vk) % ki === 0 || ges > 999) return null;
        return { bm, k, ki, vk, d1: ri(2, 9), d2: ri(15, 40), d3: ri(2, 6), d4: ri(8, 16) };
      });
    },
    F: {
      bm: { t: (v) => `Im Garten stehen ${v.bm} Apfelbäume.`, l: lbl('die Anzahl der Apfelbäume') },
      k: { t: (v) => `Von jedem Apfelbaum werden ${v.k} kg Äpfel geerntet.`, l: lbl('die Menge Äpfel von jedem Baum') },
      ki: { t: (v) => `In jede Kiste kommen ${v.ki} kg Äpfel.`, l: lbl('die Menge Äpfel in einer Kiste') },
      vk: { t: (v) => `${v.vk} kg Äpfel werden auf dem Markt verkauft.`, l: lbl('die Menge verkaufter Äpfel') },
    },
    order: ['bm', 'k', 'ki', 'vk'],
    D: {
      d1: { t: (v) => `Im Garten stehen auch ${v.d1} Birnbäume.`, l: lbl('die Anzahl der Birnbäume') },
      d2: { t: (v) => `Der Garten ist ${v.d2} m lang.`, l: lbl('die Länge des Gartens') },
      d3: { t: (v) => `Zur Ernte helfen ${v.d3} Kinder.`, l: lbl('die Anzahl der helfenden Kinder') },
      d4: { t: (v) => `Die Ernte dauert ${v.d4} Stunden.`, l: lbl('die Dauer der Ernte') },
    },
    T: {
      ges: tg(mul('bm', 'k'), lbl('Wie viele Kilogramm Äpfel werden insgesamt geerntet?'), 'kg', lbl('Jeder Baum bringt gleich viel. Rechne: Bäume mal Menge pro Baum.'), 1),
      kist: tg(ceil(mul('bm', 'k'), 'ki'), lbl('Wie viele Kisten werden mindestens gebraucht, um die ganze Ernte einzupacken?'), 'Kisten', lbl('Berechne zuerst die ganze Ernte. Wie oft passt die Menge einer Kiste hinein? Bleibt etwas übrig, braucht man eine Kiste mehr.'), 2),
      voll: tg(div(mul('bm', 'k'), 'ki'), lbl('Wie viele Kisten werden mit der ganzen Ernte ganz voll?'), 'Kisten', lbl('Berechne zuerst die ganze Ernte. Wie oft passt die Menge einer Kiste ganz hinein? Der Rest zählt nicht mit.'), 2),
      bleib: tg(sub(mul('bm', 'k'), 'vk'), lbl('Wie viele Kilogramm Äpfel bleiben nach dem Verkauf übrig?'), 'kg', lbl('Berechne zuerst die ganze Ernte. Davon ziehst du die verkauften Äpfel ab.'), 2),
      kist2: tg(ceil(sub(mul('bm', 'k'), 'vk'), 'ki'), lbl('Wie viele Kisten werden mindestens gebraucht, um die übrigen Äpfel einzupacken?'), 'Kisten', lbl('Berechne zuerst, wie viele Kilogramm übrig bleiben. Wie oft passt die Menge einer Kiste hinein? Bleibt etwas übrig, braucht man eine Kiste mehr.'), 3),
      rest: tg(mod(mul('bm', 'k'), 'ki'), lbl('Wie viele Kilogramm Äpfel bleiben übrig, wenn alle Kisten ganz voll gepackt sind?'), 'kg', lbl('Berechne zuerst die ganze Ernte. Wie viele Kilogramm passen nicht mehr in eine ganz volle Kiste?'), 2),
    },
    sib: [['kist', 'voll'], ['kist', 'kist2'], ['voll', 'kist2'], ['ges', 'bleib'], ['rest', 'voll'], ['rest', 'kist']],
    decoys: [lbl('Wie viel kostet ein Kilogramm Äpfel?'), lbl('Wie viele Birnen werden geerntet?'), lbl('Wie lange dauert die Ernte?'), lbl('Wie viele Kinder helfen bei der Ernte?')],
    decd: [null, null, 'd4', 'd3'],
    nah: [nq(lbl('Wie viel Euro bringt der Verkauf der Äpfel auf dem Markt ein?'), 'vk', null), nq(lbl('Wie viele Kilogramm Äpfel sind es mehr als im letzten Jahr?'), 'bm', 'k', null),
      nq(lbl('Wie viel Euro kosten alle Kisten für die Ernte?'), 'bm', 'k', 'ki', null)],
  });

  /* ======================================================================================================= */
  /* 10. Hühnerhof */
  scene({
    id: 'eier', u: 'Eier', lv: [1, 8],
    intro: lbl('Auf dem Bauernhof werden Eier verpackt.'),
    gen(lv) {
      return tries(80, () => {
        const h = V(lv, 4, 8, 15, 36), e = V(lv, 4, 5, 5, 6), c = pick([6, 10, 12]); // Ein Huhn legt rund 300 Eier im Jahr (Destatis 2020 bis 2024: 301 bis 302), also 5 bis 6 in der Woche
        const ges = h * e, vk = Math.round(ges * ri(20, 45) / 100), pk = ri(2, 4);
        if (ges % c === 0 || (ges - vk) % c === 0 || ges - vk < c * 2 || ges > 999) return null;
        return { h, e, c, vk, pk, d1: ri(2, 4), d2: ri(2, 9) * 10, d3: ri(5, 12), d4: ri(8, 40) };
      });
    },
    F: {
      h: { t: (v) => `Auf dem Hof leben ${v.h} Hühner.`, l: lbl('die Anzahl der Hühner') },
      e: { t: (v) => `Jedes Huhn legt ${v.e} Eier in der Woche.`, l: lbl('die Anzahl der Eier pro Huhn') },
      c: { t: (v) => `In einen Karton passen ${v.c} Eier.`, l: lbl('die Anzahl der Eier in einem Karton') },
      vk: { t: (v) => `${v.vk} Eier braucht die Küche des Hofs.`, l: lbl('die Anzahl der Eier für die Küche') },
      pk: { t: (v) => `Ein voller Karton kostet ${v.pk} €.`, l: lbl('der Preis eines vollen Kartons') },
    },
    order: ['h', 'e', 'c', 'vk', 'pk'],
    D: {
      d1: { t: (v) => `Auf dem Hof gibt es auch ${v.d1} Hähne.`, l: lbl('die Anzahl der Hähne') },
      d2: { t: (v) => `Der Hühnerstall ist ${v.d2} m² groß.`, l: lbl('die Größe des Hühnerstalls') },
      d3: { t: (v) => `Der Hof hat ${v.d3} Kühe.`, l: lbl('die Anzahl der Kühe') },
      d4: { t: (v) => `Der Weg zum Markt dauert ${v.d4} Minuten.`, l: lbl('die Dauer des Wegs zum Markt') },
    },
    T: {
      ges: tg(mul('h', 'e'), lbl('Wie viele Eier legen alle Hühner zusammen in der Woche?'), 'Eier', lbl('Alle Hühner legen gleich viele Eier. Rechne: Hühner mal Eier pro Huhn.'), 1),
      kart: tg(ceil(mul('h', 'e'), 'c'), lbl('Wie viele Kartons werden mindestens gebraucht, um alle Eier einer Woche zu verpacken?'), 'Kartons', lbl('Berechne zuerst, wie viele Eier es sind. Wie oft passt die Zahl der Eier eines Kartons hinein? Bleibt etwas übrig, braucht man einen Karton mehr.'), 2),
      voll: tg(div(mul('h', 'e'), 'c'), lbl('Wie viele Kartons werden mit allen Eiern einer Woche ganz voll?'), 'Kartons', lbl('Berechne zuerst, wie viele Eier es sind. Wie oft passt die Zahl der Eier eines Kartons ganz hinein? Der Rest zählt nicht mit.'), 2),
      lose: tg(mod(mul('h', 'e'), 'c'), lbl('Wie viele Eier bleiben übrig, wenn nur ganz volle Kartons gepackt werden?'), 'Eier', lbl('Berechne zuerst, wie viele Eier es sind. Wie viele passen nicht mehr in einen ganz vollen Karton?'), 2),
      bleib: tg(sub(mul('h', 'e'), 'vk'), lbl('Wie viele Eier bleiben für den Verkauf übrig, wenn die Küche ihre Eier bekommen hat?'), 'Eier', lbl('Berechne zuerst, wie viele Eier es insgesamt sind. Davon ziehst du die Eier für die Küche ab.'), 2),
      kart2: tg(ceil(sub(mul('h', 'e'), 'vk'), 'c'), lbl('Wie viele Kartons werden mindestens gebraucht, wenn die Eier für die Küche nicht dabei sind?'), 'Kartons', lbl('Berechne zuerst, wie viele Eier übrig bleiben. Wie oft passt die Zahl der Eier eines Kartons hinein? Bleibt etwas übrig, braucht man einen Karton mehr.'), 3),
      geld: tg(mul(div(mul('h', 'e'), 'c'), 'pk'), lbl('Wie viel Euro bringen alle ganz vollen Kartons der Woche ein?'), '€', lbl('Berechne zuerst, wie viele Eier es sind und wie viele Kartons ganz voll werden. Dann multiplizierst du mit dem Preis.'), 3),
    },
    sib: [['kart', 'voll'], ['kart', 'kart2'], ['voll', 'kart2'], ['lose', 'voll'], ['lose', 'kart'], ['geld', 'voll'], ['ges', 'bleib']],
    decoys: [lbl('Wie schwer ist ein Ei?'), lbl('Wie viele Hähne leben auf dem Hof?'), lbl('Wie viele Kühe hat der Hof?'), lbl('Wie viele Hühner legen keine Eier?')],
    decd: [null, 'd1', 'd3', null],
    nah: [nq(lbl('Wie viel Euro kostet das Futter für alle Hühner in der Woche?'), 'h', null), nq(lbl('Wie viele Eier sind es mehr als in der letzten Woche?'), 'h', 'e', null),
      nq(lbl('Wie viel Euro kosten die leeren Kartons für alle Eier einer Woche?'), 'h', 'e', 'c', null)],
  });

  /* ======================================================================================================= */
  /* 11. Sammelalbum */
  scene({
    id: 'sammel', u: 'Sticker', lv: [1, 8],
    intro: (v) => `${N(v)} klebt Sticker in ein Album.`,
    gen(lv) {
      return tries(80, () => {
        const p = pick([6, 8, 9, 10, 12]), sei = V(lv, 4, 6, 10, 18), s = ri(p * 2, p * (sei - 2)), g = ri(3, Math.max(6, p * 2));
        if (s % p === 0 || (s + g) % p === 0 || s + g >= p * sei) return null;
        return { nm: rname(), p, sei, s, g, d1: ri(8, 11), d2: ri(2, 9), d3: ri(2, 4), d4: ri(15, 40) };
      });
    },
    F: {
      s: { t: (v) => `${N(v)} hat ${v.s} Sticker.`, l: lbl('die Anzahl der Sticker') },
      p: { t: (v) => `Auf jede Albumseite passen ${v.p} Sticker.`, l: lbl('die Anzahl der Sticker pro Seite') },
      sei: { t: (v) => `Das Album hat ${v.sei} Seiten.`, l: lbl('die Anzahl der Seiten im Album') },
      g: { t: (v) => `Zum Geburtstag bekommt ${N(v)} noch ${v.g} Sticker geschenkt.`, l: lbl('die Anzahl der geschenkten Sticker') },
    },
    order: ['s', 'p', 'sei', 'g'],
    D: {
      d1: { t: (v) => `${N(v)} ist ${v.d1} Jahre alt.`, l: (v) => `das Alter von ${N(v)}` },
      d2: { t: (v) => `${N(v)} hat ${v.d2} Freunde im Sammelclub.`, l: lbl('die Anzahl der Freunde im Sammelclub') },
      d3: { t: (v) => `Eine Tüte mit Stickern kostet ${v.d3} €.`, l: lbl('der Preis einer Stickertüte') },
      d4: { t: (v) => `Das Album ist ${v.d4} cm hoch.`, l: lbl('die Höhe des Albums') },
    },
    T: {
      plz: tg(mul('p', 'sei'), lbl('Wie viele Sticker passen in das ganze Album?'), 'Sticker', lbl('Alle Seiten sind gleich groß. Rechne: Sticker pro Seite mal Seiten.'), 1, { no: ['s'] }),
      voll: tg(div('s', 'p'), (v) => `Wie viele Seiten sind mit den Stickern von ${N(v)} ganz voll?`, 'Seiten', lbl('Wie oft passt die Zahl der Sticker einer Seite ganz in die Zahl aller Sticker? Der Rest zählt nicht mit.'), 1, { no: ['sei'] }),
      alle: tg(add('s', 'g'), (v) => `Wie viele Sticker hat ${N(v)} mit dem Geschenk?`, 'Sticker', lbl('Zähle die Sticker und das Geschenk zusammen.'), 1),
      seit: tg(ceil(add('s', 'g'), 'p'), (v) => `Wie viele Seiten braucht ${N(v)} mindestens, wenn alle Sticker mit dem Geschenk eingeklebt werden?`, 'Seiten', lbl('Berechne zuerst, wie viele Sticker es sind. Wie oft passt die Zahl der Sticker einer Seite hinein? Bleibt etwas übrig, braucht man eine Seite mehr.'), 2, { no: ['sei'] }),
      fehl: tg(sub(mul('p', 'sei'), add('s', 'g')), (v) => `Wie viele Sticker fehlen ${N(v)} noch, bis das ganze Album voll ist?`, 'Sticker', lbl('Berechne zuerst, wie viele Sticker in das Album passen und wie viele schon da sind. Der Unterschied fehlt noch.'), 3),
      letzt: tg(mod(add('s', 'g'), 'p'), (v) => `Wie viele Sticker kommen auf die Seite, die nicht ganz voll wird, wenn ${N(v)} alle Sticker mit dem Geschenk einklebt?`, 'Sticker', lbl('Berechne zuerst, wie viele Sticker es sind. Wie viele bleiben übrig, wenn alle ganz vollen Seiten beklebt sind?'), 2),
      leer: tg(sub('sei', ceil(add('s', 'g'), 'p')), (v) => `Wie viele Seiten bleiben leer, wenn ${N(v)} alle Sticker mit dem Geschenk einklebt?`, 'Seiten', lbl('Berechne zuerst, wie viele Seiten gebraucht werden. Der Unterschied zu allen Seiten bleibt leer.'), 3),
    },
    sib: [['seit', 'voll'], ['seit', 'leer'], ['letzt', 'voll'], ['letzt', 'seit'], ['alle', 'fehl'], ['plz', 'fehl']],
    decoys: [(v) => `Wie alt ist ${N(v)}?`, lbl('Wie viel kostet das Album?'), lbl('Wie viele Tüten kauft die Klasse?'), lbl('Wie hoch ist das Album?')],
    decd: ['d1', null, null, 'd4'],
    nah: [nq((v) => `Wie viel Euro haben die Sticker von ${N(v)} gekostet?`, 's', null), nq((v) => `Wie viele Sticker hat ${N(v)} doppelt?`, 's', null), nq((v) => `Wie viele Sticker hat ${N(v)} mehr als die Schwester?`, 's', null)],
  });

  /* ======================================================================================================= */
  /* 12. Plätzchen backen */
  scene({
    id: 'backen', u: 'Plätzchen', lv: [1, 8],
    intro: (v) => `${N(v)} backt Plätzchen für die Klasse.`,
    gen(lv) {
      return tries(80, () => {
        const b = V(lv, 8, 12, 18, 30), n = V(lv, 2, 3, 5, 9), t = pick([6, 8, 10, 12]), ges = b * n, ess = ri(2, Math.round(ges * 0.2));
        if (ges % t === 0 || (ges - ess) % t === 0 || ges > 400 || ges - ess < t * 2) return null;
        return { nm: rname(), b, n, t, ess, d1: 10 * ri(16, 20), d2: ri(10, 20), d3: ri(2, 4), d4: ri(8, 14) };
      });
    },
    F: {
      b: { t: (v) => `Auf ein Blech passen ${v.b} Plätzchen.`, l: lbl('die Anzahl der Plätzchen pro Blech') },
      n: { t: (v) => `${N(v)} backt ${v.n} volle Bleche.`, l: lbl('die Anzahl der Bleche') },
      t: { t: (v) => `In eine Tüte kommen ${v.t} Plätzchen.`, l: lbl('die Anzahl der Plätzchen pro Tüte') },
      ess: { t: (v) => `Beim Backen werden ${v.ess} Plätzchen gleich aufgegessen.`, l: lbl('die Anzahl der aufgegessenen Plätzchen') },
    },
    order: ['b', 'n', 't', 'ess'],
    D: {
      d1: { t: (v) => `Der Ofen hat ${v.d1} Grad.`, l: lbl('die Temperatur des Ofens') },
      d2: { t: (v) => `Das Backen dauert ${v.d2} Minuten pro Blech.`, l: lbl('die Backzeit pro Blech') },
      d3: { t: (v) => `Zum Teig gehören ${v.d3} Eier.`, l: lbl('die Anzahl der Eier im Teig') },
      d4: { t: (v) => `${N(v)} ist ${v.d4} Jahre alt.`, l: (v) => `das Alter von ${N(v)}` },
    },
    T: {
      ges: tg(mul('b', 'n'), (v) => `Wie viele Plätzchen backt ${N(v)} insgesamt?`, 'Plätzchen', lbl('Alle Bleche sind gleich voll. Rechne: Plätzchen pro Blech mal Bleche.'), 1),
      tue: tg(div(mul('b', 'n'), 't'), lbl('Wie viele Tüten werden mit allen Plätzchen ganz voll?'), 'Tüten', lbl('Berechne zuerst, wie viele Plätzchen es sind. Wie oft passt die Zahl der Plätzchen einer Tüte ganz hinein? Der Rest zählt nicht mit.'), 2),
      tue2: tg(ceil(mul('b', 'n'), 't'), lbl('Wie viele Tüten werden mindestens gebraucht, um alle Plätzchen zu verpacken?'), 'Tüten', lbl('Berechne zuerst, wie viele Plätzchen es sind. Wie oft passt die Zahl der Plätzchen einer Tüte hinein? Bleibt etwas übrig, braucht man eine Tüte mehr.'), 2),
      rest: tg(mod(mul('b', 'n'), 't'), lbl('Wie viele Plätzchen bleiben übrig, wenn nur ganz volle Tüten gepackt werden?'), 'Plätzchen', lbl('Berechne zuerst, wie viele Plätzchen es sind. Wie viele passen nicht mehr in eine ganz volle Tüte?'), 2),
      bleib: tg(sub(mul('b', 'n'), 'ess'), lbl('Wie viele Plätzchen sind nach dem Aufessen noch da?'), 'Plätzchen', lbl('Berechne zuerst, wie viele Plätzchen es insgesamt sind. Davon ziehst du die aufgegessenen ab.'), 2),
      tue3: tg(div(sub(mul('b', 'n'), 'ess'), 't'), lbl('Wie viele Tüten werden mit den übrigen Plätzchen ganz voll?'), 'Tüten', lbl('Berechne zuerst, wie viele Plätzchen noch da sind. Wie oft passt die Zahl der Plätzchen einer Tüte ganz hinein? Der Rest zählt nicht mit.'), 3),
      tue4: tg(ceil(sub(mul('b', 'n'), 'ess'), 't'), lbl('Wie viele Tüten werden mindestens gebraucht, um die übrigen Plätzchen zu verpacken?'), 'Tüten', lbl('Berechne zuerst, wie viele Plätzchen noch da sind. Wie oft passt die Zahl der Plätzchen einer Tüte hinein? Bleibt etwas übrig, braucht man eine Tüte mehr.'), 3),
    },
    sib: [['tue', 'tue2'], ['tue', 'tue3'], ['tue2', 'tue4'], ['tue3', 'tue4'], ['tue', 'tue4'], ['tue2', 'tue3'], ['rest', 'tue'], ['rest', 'tue2'], ['ges', 'bleib']],
    decoys: [lbl('Wie lange müssen die Plätzchen abkühlen?'), lbl('Wie viel Mehl braucht der Teig?'), lbl('Wie viele Eier gehören zum Teig?'), lbl('Wie heiß ist der Ofen?')],
    decd: [null, null, 'd3', 'd1'],
    nah: [nq(lbl('Wie viele Plätzchen bekommt jedes Kind der Klasse?'), 'b', 'n', null), nq(lbl('Wie viel Euro kosten die Zutaten für alle Bleche?'), 'n', null),
      nq(lbl('Wie viele Minuten dauert das Backen für alle Bleche zusammen?'), 'n', 'd2')],
  });

  /* ======================================================================================================= */
  /* Diagramm-Themen: Kategorien (Auswahl aus pool), Einheit im Plural, Gitter: Werte sind Vielfache von fine (Säulen) bzw. step (leichte Stufen).
     tally: Strichlisten-Thema (Werte höchstens 24). sym: Zeichen fürs Bilddiagramm, per: so viele Einheiten ist ein Zeichen wert (nur ganze Zeichen). */
  X.CHARTS = [
    { id: 'obst', head: 'Verkauftes Obst an einem Marktstand', unit: 'Kilogramm', pool: ['Äpfel', 'Birnen', 'Bananen', 'Orangen', 'Kirschen', 'Pflaumen'], lo: 20, hi: 160, step: 20, fine: 10, sym: '🍎', per: 20 },
    { id: 'buecher', head: 'Ausgeliehene Bücher in der Schulbücherei', unit: 'Bücher', pool: ['Mo', 'Di', 'Mi', 'Do', 'Fr'], lo: 10, hi: 60, step: 10, fine: 5, sym: '📚', per: 10 },
    { id: 'regen', head: 'Regen an einigen Tagen in Millimetern', unit: 'Millimeter', pool: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], lo: 2, hi: 18, step: 2, fine: 1, sym: '💧', per: 2 },
    { id: 'bad', head: 'Besucher im Freibad', unit: 'Besucher', pool: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], lo: 100, hi: 400, step: 100, fine: 50, sym: '🏊', per: 100 },
    { id: 'sport', head: 'Lieblingssport in der Schule', unit: 'Kinder', pool: ['Fußball', 'Schwimmen', 'Turnen', 'Tennis', 'Tanzen', 'Reiten'], lo: 4, hi: 28, step: 4, fine: 2, sym: '⚽', per: 4, tally: true },
    { id: 'schulweg', head: 'So kommen die Kinder zur Schule', unit: 'Kinder', pool: ['zu Fuß', 'Fahrrad', 'Bus', 'Auto', 'Roller'], lo: 2, hi: 24, step: 4, fine: 2, sym: '🚲', per: 2, tally: true },
    { id: 'eis', head: 'Verkaufte Kugeln in der Eisdiele', unit: 'Kugeln', pool: ['Vanille', 'Erdbeere', 'Zitrone', 'Nuss', 'Melone', 'Mango'], lo: 10, hi: 90, step: 10, fine: 5, sym: '🍦', per: 10 },
    { id: 'tiere', head: 'Lieblingstiere der Klasse', unit: 'Kinder', pool: ['Hund', 'Katze', 'Pferd', 'Hase', 'Delfin', 'Vogel'], lo: 2, hi: 18, step: 2, fine: 1, sym: '🐾', per: 2, tally: true },
    { id: 'brot', head: 'Verkaufte Brötchen beim Bäcker', unit: 'Brötchen', pool: ['Mohn', 'Sesam', 'Käse', 'Roggen', 'Dinkel', 'Weizen'], lo: 20, hi: 120, step: 20, fine: 10, sym: '🍞', per: 20 },
  ];

  /* Preislisten: ein Eintrag je Ware [Einzahl, Mehrzahl, Preis in ganzen Euro (nie 1), Artikel für die Mehrzahl-Frage]. */
  X.PRICES = [
    { id: 'baeckerei', head: 'Preisliste der Bäckerei', items: [['Brezel', 'Brezeln', 2], ['Croissant', 'Croissants', 3], ['Apfeltasche', 'Apfeltaschen', 4], ['Käsebrötchen', 'Käsebrötchen', 3], ['Marmorkuchen', 'Marmorkuchen', 6], ['Sahnetorte', 'Sahnetorten', 9]] },
    { id: 'eisdiele', head: 'Speisekarte der Eisdiele', items: [['Waffel', 'Waffeln', 2], ['Kugel Eis', 'Kugeln Eis', 2], ['Becher Eis', 'Becher Eis', 5], ['Eisschokolade', 'Eisschokoladen', 4], ['Eisbecher', 'Eisbecher', 7], ['Fruchtsaft', 'Fruchtsäfte', 3]] },
    { id: 'kiosk', head: 'Preisliste des Schulkiosks', items: [['Apfelsaft', 'Apfelsäfte', 2], ['Müsliriegel', 'Müsliriegel', 2], ['Laugenstange', 'Laugenstangen', 3], ['Obstbecher', 'Obstbecher', 3], ['Quarkbrot', 'Quarkbrote', 4], ['Nudelsalat', 'Nudelsalate', 5]] },
  ];

  /* Tabellen mit Zeilen und Spalten (Werte werden gewürfelt): unit im Plural; lo, hi Wertebereich. */
  X.TABLES = [
    { id: 'klassen', head: 'Kinder in den Klassen', unit: 'Kinder', rows: ['Klasse 4a', 'Klasse 4b', 'Klasse 4c', 'Klasse 3a'], cols: ['Mädchen', 'Jungen'], lo: 9, hi: 17 },
    { id: 'laden', head: 'Verkauf im Obstladen', unit: 'Stück', rows: ['Äpfel', 'Birnen', 'Bananen', 'Orangen'], cols: ['Mo', 'Di', 'Mi'], lo: 12, hi: 60 },
    { id: 'buecherei', head: 'Ausleihe in der Bücherei', unit: 'Bücher', rows: ['Mo', 'Di', 'Mi', 'Do'], cols: ['Krimis', 'Tiere', 'Comics'], lo: 4, hi: 26 },
  ];
})();
