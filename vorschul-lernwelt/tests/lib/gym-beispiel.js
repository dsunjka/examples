/* ==========================================================================
   Beispiel-Station für den Stationsrahmen (js/games/gym/_rahmen.js): alle sechs Aufgabentypen. NICHT Teil der App (nicht in index.html);
   die Prüfungen (tests/suites/gym.js, tests/lint-gym.js) laden sie in eine Testseite nach. Zugleich Vorlage für neue Stationen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const Z = LT.gym.zahl;
  const num = (n) => Z.fmt(n); // Tausenderpunkt und echtes Minuszeichen
  const eight = (a) => Array.from({ length: 8 }, (_, i) => a[i] || 'gemischt');
  const distinct = (R, n, lo, hi) => { const s = new Set(); while (s.size < n) s.add(R.int(lo, hi)); return Array.from(s); };

  /** Zahlenstrahl mit antippbaren Feldern: eigene Zeichnung, je Teilstrich eine Fläche (data-hit). */
  function strahl(from, count) {
    const w = 40, W = w * count;
    let s = `<svg viewBox="0 0 ${W} 80" xmlns="http://www.w3.org/2000/svg"><line x1="10" y1="40" x2="${W - 10}" y2="40" stroke="#2b2d42" stroke-width="3"/>`;
    for (let i = 0; i < count; i++) {
      const v = from + i, x = i * w + w / 2;
      s += `<g data-hit="p${i}"><rect x="${x - w / 2 + 1}" y="4" width="${w - 2}" height="72" rx="6" fill="transparent"/><line x1="${x}" y1="30" x2="${x}" y2="50" stroke="#2b2d42" stroke-width="3"/>`
        + (v === 0 || v === 1 ? `<text x="${x}" y="70" font-size="16" text-anchor="middle" fill="#2b2d42">${v}</text>` : '') + '</g>';
    }
    return s + '</svg>';
  }

  const zahlen = [
    /* 1 Auswahl */ (R) => {
      const v = distinct(R, 4, -50, 50), max = Math.max(...v);
      return { type: 'choice', k: 'groesste', q: 'Welche Zahl ist am größten?', options: v.map((x) => ({ v: String(x), text: num(x), why: x < 0 ? `${num(x)} liegt links von der Null, also unter jeder positiven Zahl.` : `${num(x)} liegt auf dem Zahlenstrahl weiter links als ${num(max)}.` })),
        a: String(max), tip: 'Stell dir den Zahlenstrahl vor: Weiter rechts heißt größer.', sol: `${num(max)} liegt am weitesten rechts.` };
    },
    /* 2 Ordnen */ (R) => {
      const v = distinct(R, 4, -30, 30), s = v.slice().sort((a, b) => a - b);
      return { type: 'order', k: 'ordnen', q: 'Ordne von der kleinsten zur größten Zahl.', items: v.map((x) => ({ v: String(x), text: num(x) })), a: s.map(String), sep: ' < ', ends: ['kleinste', 'größte'],
        tip: 'Bei negativen Zahlen gilt: Je größer der Betrag, desto kleiner die Zahl.', sol: 'Auf dem Zahlenstrahl von links nach rechts gelesen ergibt sich die Reihenfolge.' };
    },
    /* 3 Eingabe ganze Zahl */ (R) => {
      const a = R.int(1, 40), b = R.int(a + 1, 90);
      return { type: 'input', k: 'minus', q: `${a} − ${b} = ?`, a: a - b, form: 'int', tip: 'Ziehst du mehr ab, als da ist, landest du unter null.', sol: `Von ${a} bis 0 sind es ${a} Schritte, dann noch ${b - a} Schritte weiter.`,
        explain: (given, res) => (res.code === 'vorzeichen' ? 'Du ziehst mehr ab, als da ist: Das Ergebnis liegt unter null.' : null) };
    },
    /* 4 Eingabe mit Einheit */ (R) => {
      const m = R.int(1, 9), cm = R.int(1, 19) * 5;
      return { type: 'input', k: 'laenge', q: `Wie lang sind ${m} m und ${cm} cm zusammen?`, a: m * 100 + cm, unit: 'cm', units: ['mm', 'cm', 'm'], form: 'any',
        tip: '1 m sind 100 cm. Rechne erst alles in dieselbe Einheit um.', sol: `${m} m = ${m * 100} cm, dazu ${cm} cm.` };
    },
    /* 5 Antippen */ (R) => {
      const from = -R.int(2, 4), count = 6, i = R.int(0, count - 1), ziel = from + i; // mehr als 6 Felder wären auf 375 px Breite schmaler als 44 px
      const labels = {};
      for (let j = 0; j < count; j++) labels['p' + j] = `Teilstrich ${j + 1} von links`;
      return { type: 'tap', k: 'strahl', q: `Tippe am Zahlenstrahl auf die Zahl ${num(ziel)}.`, svg: strahl(from, count), a: 'p' + i, labels,
        tip: 'Suche zuerst die 0 und zähle von dort: nach rechts plus, nach links minus.', sol: `Von der 0 aus ${Math.abs(ziel)} Schritte nach ${ziel < 0 ? 'links' : 'rechts'}.` };
    },
    /* 6 Zuordnen (eins zu eins) */ (R) => {
      const v = distinct(R, 3, 3, 40);
      const left = v.map((x, i) => { const y = R.int(1, x - 1); return { v: 't' + i, text: `${x - y} + ${y}` }; });
      const a = {};
      v.forEach((x, i) => { a['t' + i] = String(x); });
      return { type: 'match', k: 'wert', q: 'Ordne jedem Term seinen Wert zu.', left, right: v.map(String), a, tip: 'Rechne jeden Term einzeln aus.', sol: 'Jeder Term ergibt genau einen der Werte.' };
    },
    /* 7 Lückentext mit Wortspeicher */ (R) => {
      const x = R.int(-90, 90), vor = R.chance(0.5);
      return { type: 'cloze', k: 'nachbar', q: 'Fülle die Lücken.', text: `Die Zahl ${num(vor ? x - 1 : x + 1)} ist der [[0]] von ${num(x)}. Sie liegt [[1]] davon.`,
        gaps: [{ a: vor ? 'Vorgänger' : 'Nachfolger' }, { a: vor ? 'links' : 'rechts' }], bank: ['Vorgänger', 'Nachfolger', 'links', 'rechts'],
        tip: 'Der Vorgänger ist um 1 kleiner, der Nachfolger um 1 größer.', sol: 'Kleiner heißt auf dem Zahlenstrahl links, größer heißt rechts.' };
    },
    /* 8 Eingabe Bruch */ (R) => {
      const g = R.int(2, 9), d = R.int(3, 11);
      let n = R.int(1, d - 1);
      while (Z.gcd(n, d) !== 1) n = R.int(1, d - 1);
      return { type: 'input', k: 'kuerzen', q: `Kürze {${n * g}/${d * g}} vollständig.`, a: `${n}/${d}`, form: 'frac', reduced: true,
        tip: 'Teile Zähler und Nenner durch dieselbe Zahl, bis es keine gemeinsame mehr gibt.', sol: `Beide durch ${g} teilen.` };
    },
  ];

  const teiler = [
    /* 1 zwei Antworten */ (R) => {
      const x = R.int(11, 99);
      return { type: 'choice', k: 'gerade', q: `Ist ${x} ohne Rest durch 2 teilbar?`, options: ['Ja', 'Nein'], shuffle: false, a: x % 2 ? 'Nein' : 'Ja',
        tip: 'Schau auf die letzte Ziffer.', sol: 'Durch 2 teilbar sind die Zahlen mit den Endziffern 0, 2, 4, 6 und 8.' };
    },
    /* 2 Mehrfachauswahl */ (R) => {
      const yes = distinct(R, 2, 3, 19).map((x) => x * 5), no = distinct(R, 3, 3, 19).map((x) => x * 5 + R.int(1, 4));
      return { type: 'choice', k: 'fuenf', q: 'Welche Zahlen sind durch 5 teilbar?', options: yes.concat(no).map(String), a: yes.map(String),
        tip: 'Bei der 5 entscheidet die letzte Ziffer.', sol: 'Durch 5 teilbar sind die Zahlen, die auf 0 oder 5 enden.' };
    },
    /* 3 zwei Felder */ (R) => {
      const b = R.int(3, 9), c = R.int(3, 20), r = R.int(1, b - 1);
      return { type: 'input', k: 'rest', q: `${b * c + r} : ${b} = ?`, fields: [{ label: 'Ergebnis', a: c, form: 'int', keys: [] }, { label: 'Rest', a: r, form: 'int', keys: [] }],
        tip: 'Suche die größte Zahl der Reihe, die noch hineinpasst.', sol: `${b} · ${c} = ${b * c}, es bleiben ${r}.` };
    },
    /* 4 Lücke tippen */ (R) => {
      const a = R.int(2, 9), b = R.int(2, 9);
      return { type: 'cloze', k: 'tippen', q: 'Schreibe das Ergebnis in die Lücke.', text: `${a} mal ${b} ergibt [[0]].`, gaps: [{ a: String(a * b) }],
        tip: 'Denke an die Einmaleins-Reihe.', sol: `${a} · ${b} = ${a * b}.` };
    },
    /* 5 Körbe */ (R) => {
      const v = distinct(R, 4, 10, 99);
      const a = {};
      v.forEach((x) => { a[x] = x % 2 ? 'ungerade' : 'gerade'; });
      return { type: 'match', k: 'koerbe', q: 'Gerade oder ungerade? Ordne zu.', left: v.map(String), right: ['gerade', 'ungerade'], a, reuse: true,
        tip: 'Die letzte Ziffer entscheidet.', sol: 'Gerade Zahlen enden auf 0, 2, 4, 6 oder 8.' };
    },
    /* 6 mehrere Stellen antippen */ (R) => {
      const yes = distinct(R, 3, 2, 30).map((x) => x * 3), v = yes.slice();
      while (v.length < 8) { const x = R.int(4, 95); if (x % 3 && !v.includes(x)) v.push(x); }
      const list = R.shuffle(v), labels = {};
      let s = '<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg">';
      list.forEach((x, i) => {
        const px = (i % 4) * 80 + 6, py = Math.floor(i / 4) * 80 + 6;
        labels['z' + x] = String(x);
        s += `<g data-hit="z${x}"><rect x="${px}" y="${py}" width="68" height="68" rx="12" fill="#fff" stroke="#c9cde0" stroke-width="2"/><text x="${px + 34}" y="${py + 43}" font-size="26" text-anchor="middle" fill="#2b2d42">${x}</text></g>`;
      });
      return { type: 'tap', k: 'drei', q: 'Tippe alle Zahlen an, die durch 3 teilbar sind.', svg: s + '</svg>', a: yes.map((x) => 'z' + x), labels,
        tip: 'Bilde die Quersumme: Ist sie durch 3 teilbar, ist es auch die Zahl.', sol: 'Bei diesen Zahlen ist die Quersumme durch 3 teilbar.' };
    },
    /* 7 gemischte Zahl */ (R) => {
      const d = R.int(3, 9), w = R.int(1, 5);
      let n = R.int(1, d - 1);
      while (Z.gcd(n, d) !== 1) n = R.int(1, d - 1);
      return { type: 'input', k: 'gemischt', q: `Schreibe {${w * d + n}/${d}} als gemischte Zahl.`, a: `${w} ${n}/${d}`, form: 'mixed', reduced: true,
        tip: 'Wie oft passt der Nenner ganz in den Zähler?', sol: `${d} passt ${w}-mal hinein, Rest ${n}.` };
    },
    /* 8 offene Aufgabe: Eigenschaft statt Musterlösung */ (R) => {
      const a = R.int(1, 60);
      return { type: 'input', k: 'dazwischen', q: `Gib eine Kommazahl an, die zwischen ${a} und ${a + 1} liegt.`, a: `${a},5`, form: 'dec', accept: (v) => Z.cmp(v, a) > 0 && Z.cmp(v, a + 1) < 0,
        tip: 'Zwischen zwei ganzen Zahlen liegen die Zehntel: …,1 bis …,9.', sol: `Zum Beispiel ${a},5.` };
    },
  ];

  LT.gym.station({
    id: 'm5-beispiel',
    title: 'Beispiel-Station',
    icon: '🧱',
    grade: 5,
    area: 'mathe4', // nur für die Prüfungen; echte Stationen kommen auf ihre Jahrgangs-Insel
    stages: ['klasse4'], // ebenso: echte Stationen lassen das weg (Standard 'klasse' + grade)
    parent: { skill: 'Beispiel', goal: 'Vorlage für neue Stationen.', tip: 'Nur für die Tests.' },
    card: { title: 'Zahlen auf dem Strahl', text: ['Rechts liegen die größeren Zahlen, links die kleineren.', 'Links von der Null stehen die negativen Zahlen.'], example: ['−3 < 0 < 2', '{1/2} = {2/4}'] },
    skills: [
      { id: 'm5-beispiel-zahlen', title: 'Zahlen', icon: '🔢', levels: eight(['größte Zahl wählen', 'ordnen', 'unter null rechnen', 'Längen', 'Zahlenstrahl', 'Terme zuordnen', 'Lückentext', 'kürzen']), gen: (lv, R) => zahlen[lv - 1](R) },
      { id: 'm5-beispiel-teiler', title: 'Teiler', icon: '➗', levels: eight(['gerade', 'durch 5', 'mit Rest', 'Lücke', 'Körbe', 'durch 3', 'gemischte Zahl', 'dazwischen']), gen: (lv, R) => teiler[lv - 1](R) },
      { id: 'm5-beispiel-plus', title: 'Plus', icon: '➕', levels: eight(['Summen']), gen(lv, R) {
          const a = R.int(10, 10 ** Math.min(lv + 1, 7)), b = R.int(10, 10 ** Math.min(lv + 1, 7));
          return { type: 'input', k: 'plus', q: `${num(a)} + ${num(b)} = ?`, a: a + b, form: 'int', tip: 'Rechne Stelle für Stelle und denk an den Übertrag.', sol: 'Von rechts nach links addieren.' };
        },
        /* unabhängiger Löser: liest nur den Fragetext */
        solve: (t) => String(t.q.replace(/\./g, '').match(/\d+/g).reduce((s, x) => s + BigInt(x), BigInt(0))) },
    ],
  });
})();
