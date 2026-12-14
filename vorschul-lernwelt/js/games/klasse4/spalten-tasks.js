/* ==========================================================================
   Spaltenrechner – Aufgaben-Erzeuger (Mathe 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, M3/4 1.2 „Im Zahlenraum bis zur Million rechnen“).
   Reine Logik ohne Oberfläche: LT.k4.sp = { SKILLS, byId, ids, gen, build, solve, check, metric, lint, verify, answerCells … }.

   Lehrplan (LehrplanPLUS Grundschule Bayern, Mathematik 3/4, Lernbereich 1): „wenden automatisiert die schriftlichen Verfahren der Addition,
   der Subtraktion (Abziehverfahren), der Multiplikation (ein- und zweistellige Multiplikatoren), der Division (Divisoren bis einschließlich 10,
   auch mit Rest) an“, „lösen Aufgaben im Zahlenraum bis zur Million“, „Ergebnisse durch Überschlag … überprüfen“, „Rechenfehler finden,
   erklären und korrigieren“. Darum: Divisoren 2 bis 10 (KEIN zweistelliger Divisor), Multiplikatoren ein- und zweistellig, Zahlen unter 1 000 000.

   Sieben Fertigkeiten mit je acht Stufen (Schlüssel mit Präfix „sp“, sie kollidieren mit keiner anderen Fertigkeit):
     spadd      Addieren (zwei bis vier Summanden, bis 999 999)       spfehler   Fehler finden (fertige Rechnung mit EINEM ersten Fehler)
     spsub      Subtrahieren                                           spluecke   Ziffern ergänzen (fehlende Ziffern, eindeutig lösbar)
     spmal      Multiplizieren (mal einstellig, mal zweistellig)       spschaetz  Überschlag und Probe
     spgeteilt  Dividieren (durch 2 bis 10, auch mit Rest)

   METHODENNEUTRAL: bewertet wird immer nur das Ergebnis je Spalte (Ziffer, bei der Division Ergebnisziffer und Rest je Spalte), nie der Rechenweg.
   Die Subtraktion gibt bei Abziehen und Ergänzen dieselben Ziffern; die „Merkzeile“ (Überträge, Entbündeln) ist freie Notiz und wird nie bewertet.

   Eine Aufgabe: { skill, lv, k (Art), ui (col = Ziffern je Spalte, gap = fehlende Ziffern, find = Fehler antippen, choice = Auswahl),
     op (add | sub | mal1 | mal2 | div), p ({ lv, t: Inhalt }, vollständig), q (Frage), nums (Zahlen als Zeichenketten), grid ({ n: Spalten, rows: [...] }),
     a (col/gap: Ziffern in Reihenfolge von answerCells(grid); find: { r, c }; choice: Text), tip („So geht’s“, ohne Ziffern), show (Lösung als Text), key }.
   Zellen einer Zeile (von links nach rechts, Länge n): '' leer, '0'–'9' gegeben, '?' vom Kind zu setzen, '#' feste Null (Platzhalter).

   UNABHÄNGIGER LÖSER (Abschnitt unten): liest NUR die sichtbare Frage und die Rasterzeilen und rechnet mit BigInt über ganze Zahlen (Summe, Differenz,
   Produkt, Quotient als Ganzes; die Reste je Spalte über Präfixzahlen statt Schritt für Schritt wie der Erzeuger). Ein zweiter Ziffernketten-Prüfer
   (SP.trace) prüft die Überträge/Entbündelungen/Reste der Zwischenschritte mit einer Invariante über die Teilzahlen. Keiner teilt Code mit dem Erzeuger.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const SP = (K.sp = {});
  const ri = U.randInt;
  const pick = U.pick;
  const chance = U.chance;
  const shuffle = U.shuffle;
  const nf = K.fmt;
  const MINUS = '−';
  const COLN = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen'];
  const COLH = ['E', 'Z', 'H', 'T', 'ZT', 'HT', 'M'];
  const COLD = ['Einern', 'Zehnern', 'Hundertern', 'Tausendern', 'Zehntausendern', 'Hunderttausendern', 'Millionen']; // „bei den …“
  SP.COLN = COLN;
  SP.COLD = COLD;
  SP.COLH = COLH;

  /* ======================= Ziffernrechnen (Erzeuger-Seite, gewöhnliche Zahlen) ======================= */
  const dg = (n) => String(n).split('').reverse().map(Number); // Ziffern, Einer zuerst
  const cnt = (arr) => arr.filter((x) => x > 0).length;
  function rnum(len, zeroP) {
    let s = String(ri(1, 9));
    for (let i = 1; i < len; i++) s += chance(zeroP || 0) ? '0' : String(ri(0, 9));
    return Number(s);
  }
  function addInfo(nums) {
    const ds = nums.map(dg);
    const L = Math.max.apply(null, ds.map((d) => d.length));
    let carry = 0;
    const carries = [], digits = [];
    for (let c = 0; c < L; c++) {
      let s = carry;
      ds.forEach((d) => { s += d[c] || 0; });
      digits.push(s % 10);
      carry = Math.floor(s / 10);
      carries.push(carry);
    }
    if (carry) digits.push(carry);
    return { digits, carries, L };
  }
  function subInfo(a, b) {
    const da = dg(a), db = dg(b);
    let br = 0;
    const digits = [], borrows = [];
    for (let c = 0; c < da.length; c++) {
      let x = da[c] - (db[c] || 0) - br;
      if (x < 0) { x += 10; br = 1; } else br = 0;
      digits.push(x);
      borrows.push(br);
    }
    return { digits, borrows };
  }
  function mulInfo(a, d) {
    const da = dg(a);
    let carry = 0;
    const digits = [], carries = [];
    for (let c = 0; c < da.length; c++) {
      const s = da[c] * d + carry;
      digits.push(s % 10);
      carry = Math.floor(s / 10);
      carries.push(carry);
    }
    if (carry) digits.push(carry);
    return { digits, carries };
  }
  function divInfo(a, b) {
    const ds = String(a).split('').map(Number);
    let r = 0;
    const q = [], rr = [], cur = [];
    ds.forEach((d) => { const c = r * 10 + d; cur.push(c); q.push(Math.floor(c / b)); r = c % b; rr.push(r); });
    return { q, r: rr, cur, f: q.findIndex((x) => x > 0), rest: r };
  }
  const zerosIn = (n) => (String(n).slice(1).match(/0/g) || []).length;
  const cellsOf = (str, n, mark) => {
    const out = new Array(n).fill('');
    const s = String(str);
    for (let i = 0; i < s.length; i++) out[n - s.length + i] = mark || s[i];
    return out;
  };
  const lsb = (digits, n) => cellsOf(digits.slice().reverse().join(''), n);

  /* ======================= Aufgaben-Zufall nach Stufenvorgabe ======================= */
  function mkAdd(s) {
    for (let t = 0; t < 600; t++) {
      const nums = [];
      for (let i = 0; i < s.n; i++) nums.push(rnum(i === 0 ? s.len : s.mix ? ri(Math.max(2, s.len - 2), s.len) : ri(Math.max(2, s.len - 1), s.len), s.zero));
      if (new Set(nums).size < nums.length) continue;
      const sum = nums.reduce((x, y) => x + y, 0);
      if (sum >= 1000000) continue;
      const c = cnt(addInfo(nums).carries);
      if (c < s.c[0] || c > s.c[1]) continue;
      return { op: 'add', nums: shuffle(nums), res: sum };
    }
    return null;
  }
  function mkSub(s) {
    for (let t = 0; t < 600; t++) {
      const a = rnum(s.len, s.zero), b = rnum(ri(Math.max(2, s.len - 1), s.len), s.zero * 0.5);
      if (b >= a) continue;
      const res = a - b;
      if (!s.shorter && String(res).length !== String(a).length) continue;
      if (s.shorter && String(res).length === String(a).length && chance(0.5)) continue;
      const c = cnt(subInfo(a, b).borrows);
      if (c < s.c[0] || c > s.c[1]) continue;
      if (s.zeros && !(zerosIn(a) >= s.zeros)) continue;
      return { op: 'sub', nums: [a, b], res };
    }
    return null;
  }
  function mkMal1(s) {
    for (let t = 0; t < 600; t++) {
      const a = rnum(s.alen, s.zero), d = ri(2, 9), res = a * d;
      if (res >= 1000000) continue;
      const c = cnt(mulInfo(a, d).carries);
      if (c < s.c[0] || c > s.c[1]) continue;
      return { op: 'mal1', nums: [a, d], res };
    }
    return null;
  }
  function mkMal2(s) {
    for (let t = 0; t < 800; t++) {
      const a = rnum(s.alen, s.zero), tn = ri(2, 9), u = ri(2, 9), res = a * (10 * tn + u);
      if (res >= 1000000) continue;
      const p1 = a * tn * 10, p2 = a * u;
      const c = cnt(mulInfo(a, tn).carries) + cnt(mulInfo(a, u).carries) + cnt(addInfo([p1, p2]).carries);
      if (c < s.c[0] || c > s.c[1]) continue;
      return { op: 'mal2', nums: [a, 10 * tn + u], res, t: tn, u };
    }
    return null;
  }
  function mkDiv(s) {
    for (let t = 0; t < 800; t++) {
      const b = pick(s.bs);
      let a = rnum(s.alen, 0);
      const exact = s.rest === 'none' ? true : s.rest === 'some' ? false : chance(0.5);
      if (exact) a -= a % b; else if (a % b === 0) a += ri(1, b - 1);
      if (String(a).length !== s.alen || a < b * 10) continue;
      const inf = divInfo(a, b);
      if (inf.f < 0 || inf.f > 1) continue;
      const rest = inf.rest > 0;
      if (s.rest === 'some' && !rest) continue;
      if (s.rest === 'none' && rest) continue;
      const qz = inf.q.slice(inf.f).indexOf(0) >= 0;
      if (s.qzero === 'yes' && !qz) continue;
      if (s.qzero === 'no' && qz) continue;
      if (s.qzero === 'half' && chance(0.5) && !qz) continue;
      return { op: 'div', nums: [a, b], res: Math.floor(a / b), rest: a % b };
    }
    return null;
  }

  /* ======================= Raster (Layout, gemeinsam mit der Oberfläche) ======================= */
  function orderCells(grid, pred) {
    const out = [], rows = grid.rows;
    const qi = rows.findIndex((r) => r.id === 'q'), rr = rows.findIndex((r) => r.id === 'r');
    rows.forEach((row, r) => {
      if (r === qi || r === rr) return;
      for (let c = grid.n - 1; c >= 0; c--) if (pred(row, row.cells[c], r, c)) out.push([r, c]);
    });
    if (qi >= 0) {
      for (let c = 0; c < grid.n; c++) {
        if (pred(rows[qi], rows[qi].cells[c], qi, c)) out.push([qi, c]);
        if (rr >= 0 && pred(rows[rr], rows[rr].cells[c], rr, c)) out.push([rr, c]);
      }
    }
    return out;
  }
  /** Zellen, die das Kind setzt, in der Reihenfolge des Rechnens (Zeilen von oben, je Zeile von rechts; Division: je Spalte Ergebnisziffer, dann Rest) */
  SP.answerCells = (grid) => orderCells(grid, (row, v) => v === '?');
  /** Zellen mit einer Ziffer in Ergebniszeilen (Fehler finden) */
  SP.shownCells = (grid) => orderCells(grid, (row, v) => row.k === 'res' && /^[0-9]$/.test(v));
  const R = (id, cells, o) => Object.assign({ id, k: 'num', cells, sign: '', label: '', line: false }, o || {});

  function gridAdd(p, mode, student) {
    const strs = p.nums.map(String), res = String(p.res);
    const n = Math.max(res.length, student ? student.digits.length : 0, ...strs.map((s) => s.length));
    const rows = [];
    if (student && student.carries) rows.push(R('note', student.carries, { k: 'note' }));
    strs.forEach((s, i) => rows.push(R('n' + i, cellsOf(s, n), { sign: i === strs.length - 1 ? '+' : '' })));
    rows.push(R('res', student ? lsb(student.digits, n) : cellsOf(res, n, '?'), { line: true, k: student ? 'res' : 'num' }));
    return { n, rows, notes: !student };
  }
  function gridSub(p, student) {
    const [a, b] = p.nums.map(String);
    // die Schülerrechnung zeigt nie eine führende Null: das Ergebnis hat so viele Stellen wie die wahre Differenz
    const sd = student ? student.digits.slice(0, String(p.res).length) : null;
    const n = Math.max(a.length, sd ? sd.length : 0);
    return { n, rows: [R('n0', cellsOf(a, n)), R('n1', cellsOf(b, n), { sign: MINUS }), R('res', student ? lsb(sd, n) : cellsOf(String(p.res), n, '?'), { line: true, k: student ? 'res' : 'num' })], notes: !student };
  }
  function gridMal1(p, student) {
    const a = String(p.nums[0]), res = String(p.res);
    const n = Math.max(a.length, res.length, student ? student.digits.length : 0);
    const rows = [];
    if (student && student.carries) rows.push(R('note', student.carries, { k: 'note' }));
    rows.push(R('a', cellsOf(a, n), { label: '· ' + p.nums[1] }));
    rows.push(R('res', student ? lsb(student.digits, n) : cellsOf(res, n, '?'), { line: true, k: student ? 'res' : 'num' }));
    return { n, rows, notes: !student };
  }
  function gridMal2(p, student) {
    const a = String(p.nums[0]), res = String(p.res);
    const t10 = a * p.t * 10, u1 = a * p.u;
    const n = Math.max(a.length, res.length, student ? String(student.sum).length : 0);
    const k = student ? 'res' : 'num';
    const p1 = student ? (student.shift ? cellsOf(String(student.p1), n) : cellsOf(String(student.p1).slice(0, -1), n - 1).concat(['#'])) : cellsOf(String(t10).slice(0, -1), n - 1, '?').concat(['#']);
    return { n, rows: [R('a', cellsOf(a, n), { label: '· ' + p.nums[1] }),
      R('p1', p1, { line: true, k, label: '· ' + p.t + '0' }),
      R('p2', student ? cellsOf(String(student.p2), n) : cellsOf(String(u1), n, '?'), { k, label: '· ' + p.u }),
      R('res', student ? cellsOf(String(student.sum), n) : cellsOf(res, n, '?'), { line: true, k })], notes: false };
  }
  /** Division: Zeile des Dividenden, darunter je Spalte Ergebnisziffer und Rest; vorne stehen leere Spalten, solange der Teiler noch nicht passt */
  function gridDiv(p, student) {
    const a = String(p.nums[0]), b = p.nums[1], n = a.length;
    const inf = divInfo(p.nums[0], b);
    const f = inf.f;
    const mk = (arr, mark) => arr.map((v, j) => (j < f ? '' : mark || String(v)));
    const q = student ? mk(student.q) : mk(inf.q, '?'), r = student ? mk(student.r) : mk(inf.r, '?');
    const k = student ? 'res' : 'num';
    return { n, rows: [R('n0', a.split(''), { label: ': ' + b }), R('q', q, { k, label: 'Ergebnis', line: true }), R('r', r, { k, label: 'Rest' })], notes: false };
  }
  /** erwartete Ziffern je Zeile (Erzeuger-Seite, aus der Ziffernrechnung) */
  function expOf(p, grid) {
    const n = grid.n;
    if (p.op === 'add') return { res: cellsOf(String(p.res), n) };
    if (p.op === 'sub') return { res: cellsOf(String(p.res), n) };
    if (p.op === 'mal1') return { res: cellsOf(String(p.res), n) };
    if (p.op === 'mal2') return { p1: cellsOf(String(p.nums[0] * p.t), n - 1).concat(['#']), p2: cellsOf(String(p.nums[0] * p.u), n), res: cellsOf(String(p.res), n) };
    const inf = divInfo(p.nums[0], p.nums[1]);
    return { q: inf.q.map((v, j) => (j < inf.f ? '' : String(v))), r: inf.r.map((v, j) => (j < inf.f ? '' : String(v))) };
  }
  const gridOf = (p) => (p.op === 'add' ? gridAdd(p) : p.op === 'sub' ? gridSub(p) : p.op === 'mal1' ? gridMal1(p) : p.op === 'mal2' ? gridMal2(p) : gridDiv(p));
  const exprOf = (p) => {
    if (p.op === 'add') return p.nums.map(nf).join(' + ');
    if (p.op === 'sub') return nf(p.nums[0]) + ' ' + MINUS + ' ' + nf(p.nums[1]);
    if (p.op === 'div') return nf(p.nums[0]) + ' : ' + p.nums[1];
    return nf(p.nums[0]) + ' · ' + nf(p.nums[1]);
  };
  const resultText = (p) => (p.op === 'div' ? exprOf(p) + ' = ' + nf(p.res) + (p.rest ? ' Rest ' + p.rest : '') : exprOf(p) + ' = ' + nf(p.res));

  const TIPS = {
    add: 'Rechne die Spalten von rechts nach links: Zähle alle Ziffern einer Spalte und den Übertrag zusammen. Schreibe die Einer hin und merke dir die Zehner.',
    sub: 'Rechne die Spalten von rechts nach links. Steht oben eine kleinere Ziffer als unten, hilft dir die Nachbarspalte: Entbündle einen Zehner (oder ergänze, wie du es gelernt hast) und denke daran, das in der Nachbarspalte zu berücksichtigen.',
    mal1: 'Rechne von rechts nach links: Ziffer mal Faktor, dazu der Übertrag. Schreibe die Einer hin und merke dir die Zehner.',
    mal2: 'Rechne zwei Teilaufgaben: die Zahl mal die Zehnerziffer (die Null ist der Platzhalter) und die Zahl mal die Einerziffer. Zähle am Ende beide Zeilen zusammen.',
    div: 'Rechne von links nach rechts: Wie oft passt der Teiler in die Zahl, die du gerade hast? Der Rest bildet mit der nächsten Ziffer die neue Zahl.',
  };
  const NOTES = {
    add: 'Tippe die Ziffern in die Felder. Die Merkzeile oben ist für deine Überträge (sie wird nicht bewertet).',
    sub: 'Tippe die Ziffern in die Felder. Die Merkzeile oben ist für dein Entbündeln oder Ergänzen (sie wird nicht bewertet).',
    mal1: 'Tippe die Ziffern in die Felder. Die Merkzeile oben ist für deine Überträge (sie wird nicht bewertet).',
    mal2: 'Rechne zuerst die Zeile mit der Zehnerziffer (mit der Null als Platzhalter), dann die mit der Einerziffer, am Ende die Summe.',
    div: 'Je Spalte: Wie oft passt der Teiler? Schreibe die Ziffer bei „Ergebnis“ und den Rest bei „Rest“.',
  };

  /* ======================= Fertigkeiten: Stufentabellen ======================= */
  const LV = {};
  LV.spadd = [
    { len: 3, n: 2, c: [0, 1] }, { len: 3, n: 2, c: [2, 3] }, { len: 4, n: 2, c: [1, 2] }, { len: 5, n: 2, c: [2, 4] },
    { len: 4, n: 3, c: [2, 4] }, { len: 5, n: 3, c: [3, 5] }, { len: 5, n: 4, c: [3, 6], zero: 0.25 }, { len: 6, n: 4, c: [4, 7], zero: 0.3, mix: true },
  ];
  LV.spsub = [
    { len: 3, c: [0, 0], zero: 0 }, { len: 3, c: [1, 1], zero: 0 }, { len: 4, c: [1, 2], zero: 0 }, { len: 4, c: [2, 3], zero: 0 },
    { len: 5, c: [2, 3], zero: 0.1 }, { len: 5, c: [3, 4], zero: 0.45, zeros: 1, shorter: true }, { len: 6, c: [3, 5], zero: 0.4, zeros: 1, shorter: true }, { len: 6, c: [4, 5], zero: 0.55, zeros: 2, shorter: true },
  ];
  LV.spmal = [
    { f: 'mal1', alen: 2, c: [0, 1] }, { f: 'mal1', alen: 3, c: [0, 1] }, { f: 'mal1', alen: 3, c: [2, 3] }, { f: 'mal1', alen: 4, c: [2, 3] },
    { f: 'mal1', alen: 5, c: [2, 4] }, { f: 'mal2', alen: 2, c: [1, 3] }, { f: 'mal2', alen: 3, c: [3, 5] }, { f: 'mal2', alen: 4, c: [4, 7], zero: 0.25 },
  ];
  LV.spgeteilt = [
    { alen: 3, bs: [2, 3, 4], rest: 'none', qzero: 'no' }, { alen: 3, bs: [2, 3, 4, 5, 6], rest: 'none', qzero: 'no' }, { alen: 3, bs: [2, 3, 4, 5, 6, 7, 8, 9], rest: 'some', qzero: 'no' },
    { alen: 4, bs: [2, 3, 4, 5, 6], rest: 'none', qzero: 'no' }, { alen: 4, bs: [2, 3, 4, 5, 6, 7, 8, 9], rest: 'any', qzero: 'no' }, { alen: 4, bs: [2, 3, 4, 5, 6, 7, 8, 9], rest: 'any', qzero: 'yes' },
    { alen: 5, bs: [2, 3, 4, 5, 6, 7, 8, 9, 10], rest: 'any', qzero: 'half' }, { alen: 6, bs: [2, 3, 4, 5, 6, 7, 8, 9, 10], rest: 'some', qzero: 'yes' },
  ];

  /* ---------- Spalten rechnen (col) ---------- */
  function finishCol(p, grid, kind, q) {
    const exp = expOf(p, grid);
    const a = SP.answerCells(grid).map(([r, c]) => exp[grid.rows[r].id][c]);
    return { k: kind || p.op, ui: 'col', op: p.op, q: q || 'Rechne schriftlich: ' + exprOf(p), nums: p.nums.map(String), grid, a, tip: TIPS[p.op], note: NOTES[p.op], show: resultText(p) };
  }
  const GEN = {};
  GEN.spadd = (lv) => { const p = mkAdd(LV.spadd[lv - 1]); return p && finishCol(p, gridOf(p)); };
  GEN.spsub = (lv) => { const p = mkSub(LV.spsub[lv - 1]); return p && finishCol(p, gridOf(p)); };
  GEN.spmal = (lv) => { const s = LV.spmal[lv - 1]; const p = s.f === 'mal1' ? mkMal1(s) : mkMal2(s); return p && finishCol(p, gridOf(p)); };
  GEN.spgeteilt = (lv) => { const p = mkDiv(LV.spgeteilt[lv - 1]); return p && finishCol(p, gridOf(p)); };

  /* ---------- Fehler finden (find) ---------- */
  const decade = (s0, s1) => Math.floor(s0 / 10) === Math.floor(s1 / 10);
  /** Ziffernmaschine einer Addition mit einem eingebauten Fehler: slip (falsche Summe in einer Spalte, Übertrag bleibt) oder forget (Übertrag nicht mitgezählt) */
  function studentAdd(nums, kind) {
    const ds = nums.map(dg), L = Math.max.apply(null, ds.map((d) => d.length));
    const base = addInfo(nums);
    const cand = [];
    for (let c = 0; c < L; c++) {
      let s = (c > 0 ? base.carries[c - 1] : 0);
      ds.forEach((d) => { s += d[c] || 0; });
      if (kind === 'forget') { if (c > 0 && base.carries[c - 1] > 0 && decade(s, s - base.carries[c - 1])) cand.push([c, s - base.carries[c - 1]]); }
      else { [-2, -1, 1, 2].forEach((dl) => { if (s + dl >= 0 && decade(s, s + dl)) cand.push([c, s + dl]); }); }
    }
    if (!cand.length) return null;
    const [col, s2] = pick(cand);
    const digits = base.digits.slice();
    digits[col] = s2 % 10;
    return { digits, col };
  }
  /** Merkzeile über den Spalten: der Übertrag aus Spalte c steht über Spalte c + 1 */
  function carryRow(carries, n) {
    const out = new Array(n).fill('');
    carries.forEach((c, i) => { const pos = n - 2 - i; if (c > 0 && pos >= 0) out[pos] = String(c); });
    return out;
  }
  function mkFindAdd(s) {
    for (let t = 0; t < 300; t++) {
      const p = mkAdd(s);
      if (!p) continue;
      const kind = chance(s.forget == null ? 0.5 : s.forget) ? 'forget' : 'slip';
      const st = studentAdd(p.nums, kind);
      if (!st) continue;
      const n = Math.max(String(p.res).length, st.digits.length, ...p.nums.map((x) => String(x).length));
      const stu = { digits: st.digits, carries: carryRow(addInfo(p.nums).carries, n) };
      const g = gridAdd(p, 'find', stu);
      return { p, grid: g, kind: kind === 'forget' ? 'carry' : 'digit' };
    }
    return null;
  }
  function mkFindSub(s) {
    for (let t = 0; t < 300; t++) {
      const p = mkSub(s);
      if (!p) continue;
      const base = subInfo(p.nums[0], p.nums[1]);
      const da = dg(p.nums[0]), db = dg(p.nums[1]);
      const cand = [];
      const forget = chance(0.5);
      for (let c = 0; c < da.length; c++) {
        const top = da[c], bot = db[c] || 0, bin = c > 0 ? base.borrows[c - 1] : 0;
        const y = top - bot - bin;
        if (c >= String(p.res).length) continue; // über der Differenz steht nichts (keine führende Null, kein Fehler im Leeren)
        const lead = c === String(p.res).length - 1; // die vorderste Ziffer der Differenz wird nie zu 0 verfälscht (sie wäre dann gar nicht mehr zu sehen)
        if (forget) { const nv = (((y + 1) % 10) + 10) % 10; if (bin === 1 && !(y === -1) && !(lead && nv === 0)) cand.push([c, nv]); }
        else { [-2, -1, 1, 2].forEach((dl) => { const d0 = base.digits[c]; if (d0 + dl >= 0 && d0 + dl <= 9 && !(lead && d0 + dl === 0)) cand.push([c, d0 + dl]); }); }
      }
      if (!cand.length) continue;
      const [col, v] = pick(cand);
      const digits = base.digits.slice();
      digits[col] = v;
      return { p, grid: gridSub(p, { digits }), kind: forget ? 'borrow' : 'digit' };
    }
    return null;
  }
  function mkFindMal1(s) {
    for (let t = 0; t < 300; t++) {
      const p = mkMal1(s);
      if (!p) continue;
      const a = p.nums[0], d = p.nums[1];
      const base = mulInfo(a, d), da = dg(a);
      const forget = chance(0.5);
      const cand = [];
      for (let c = 0; c < da.length; c++) {
        const cin = c > 0 ? base.carries[c - 1] : 0, sSum = da[c] * d + cin;
        if (forget) { if (cin > 0 && decade(sSum, sSum - cin)) cand.push([c, sSum - cin]); }
        else [-2, -1, 1, 2].forEach((dl) => { if (sSum + dl >= 0 && decade(sSum, sSum + dl)) cand.push([c, sSum + dl]); });
      }
      if (!cand.length) continue;
      const [col, s2] = pick(cand);
      const digits = base.digits.slice();
      digits[col] = s2 % 10;
      const n = Math.max(String(a).length, String(p.res).length);
      const g = gridMal1(p, { digits, carries: carryRow(base.carries, n) });
      return { p, grid: g, kind: forget ? 'carry' : 'digit' };
    }
    return null;
  }
  function mkFindMal2(s) {
    for (let t = 0; t < 300; t++) {
      const p = mkMal2(s);
      if (!p) continue;
      const a = p.nums[0];
      const P1 = a * p.t * 10, P2 = a * p.u;
      const kind = pick(s.kinds || ['digit', 'shift']);
      let st;
      if (kind === 'shift') st = { p1: a * p.t, p2: P2, sum: a * p.t + P2, shift: true };
      else {
        const which = chance(0.5) ? 1 : 2;
        const sv = String(which === 1 ? P1 / 10 : P2).split('');
        const i = ri(0, sv.length - 1), d0 = Number(sv[i]), dl = pick([-2, -1, 1, 2]);
        if (d0 + dl < 0 || d0 + dl > 9 || (i === 0 && d0 + dl === 0)) continue;
        sv[i] = String(d0 + dl);
        const nv = Number(sv.join(''));
        st = which === 1 ? { p1: nv * 10, p2: P2, sum: nv * 10 + P2 } : { p1: P1, p2: nv, sum: P1 + nv };
      }
      const nsum = String(st.sum).length;
      if (nsum > 6) continue;
      const g = gridMal2(p, st);
      if (g.rows.some((r) => r.cells.length !== g.n)) continue;
      return { p, grid: g, kind: kind === 'shift' ? 'shift' : 'digit' };
    }
    return null;
  }
  function mkFindDiv(s) {
    for (let t = 0; t < 300; t++) {
      const p = mkDiv(s);
      if (!p) continue;
      const b = p.nums[1], ds = String(p.nums[0]).split('').map(Number), inf = divInfo(p.nums[0], b);
      const f = inf.f, last = ds.length - 1;
      // Fehlerart: ein falscher Rest in EINER Spalte (die Spalten danach rechnen mit diesem Rest weiter). Eine falsche Ergebnisziffer mit passendem Rest
      // gibt es nicht mehr: dort wären Ergebnisziffer und Rest derselben Spalte beide falsch, und das Kind könnte nicht wissen, welche Zelle „die erste“ ist.
      let q = inf.q.slice(), r = inf.r.slice();
      const j = ri(f, last), dl = pick([-1, 1, 2]);
      if (r[j] + dl < 0 || r[j] + dl >= b) continue;
      r[j] += dl;
      let rr = r[j];
      for (let k = j + 1; k <= last; k++) { const cur = rr * 10 + ds[k]; q[k] = Math.floor(cur / b); rr = cur % b; r[k] = rr; }
      return { p, grid: gridDiv(p, { q, r }), kind: 'rest' };
    }
    return null;
  }
  const FTIPS = {
    digit: 'Rechne die Aufgabe selbst Spalte für Spalte nach, von rechts nach links. Wo passt deine Ziffer nicht mehr zur Rechnung?',
    carry: 'Rechne die Aufgabe selbst Spalte für Spalte nach und achte auf die Überträge: Wurde jeder Übertrag in der nächsten Spalte mitgezählt?',
    borrow: 'Rechne die Aufgabe selbst Spalte für Spalte nach und achte auf das Entbündeln: Wurde in der nächsten Spalte das Entbündelte (oder Ergänzte) mitgerechnet?',
    shift: 'Prüfe bei jeder Teilrechnung, wo sie beginnt: Die Zahl mal die Zehnerziffer bedeutet Zehner, die Null ist der Platzhalter.',
    rest: 'Rechne von links nach rechts nach: Stimmt in jeder Spalte der Rest? Der Rest ist die Zahl minus die Ergebnisziffer mal Teiler.',
  };
  /** Erste falsche Stelle (aus der Rechnung des Erzeugers; der unabhängige Löser leitet sie aus dem Bild ab) */
  function findFirst(p, grid) {
    const exp = expOf(p, grid);
    const order = SP.shownCells(grid);
    for (const [r, c] of order) {
      const row = grid.rows[r], want = exp[row.id] ? exp[row.id][c] : null;
      if (want !== row.cells[c]) return [r, c];
    }
    // Zeile mit falscher Einrückung: die Null-Platzhalter-Zelle gehört zu keiner Ziffernzelle
    const shifted = grid.rows.findIndex((row) => row.id === 'p1' && row.cells[grid.n - 1] !== '#');
    return shifted >= 0 ? [shifted, null] : null;
  }
  function finishFind(f) {
    const { p, grid, kind } = f;
    let hit = findFirst(p, grid);
    if (!hit) return null;
    let [r, c] = hit;
    if (kind === 'shift') {
      r = grid.rows.findIndex((row) => row.id === 'p1');
      c = null;
    }
    let show;
    const exp = expOf(p, grid);
    if (c === null) show = `Die Zeile „${grid.rows[r].label}“ beginnt an der falschen Stelle: Die Null ist der Platzhalter für die Einer (richtig: ${nf(p.nums[0] * p.t * 10)}).`;
    else {
      const colName = grid.rows[r].id === 'q' || grid.rows[r].id === 'r' ? `der ${c + 1}. Spalte von links` : `den ${COLD[grid.n - 1 - c]}`;
      const rowName = grid.rows[r].id === 'r' ? 'der Rest' : grid.rows[r].id === 'q' ? 'die Ergebnisziffer' : 'die Ziffer';
      const wrongN = SP.shownCells(grid).filter(([r2, c2]) => exp[grid.rows[r2].id] && exp[grid.rows[r2].id][c2] !== grid.rows[r2].cells[c2]).length;
      const rowLab = grid.rows[r].id === 'q' || grid.rows[r].id === 'r' ? '' : grid.rows[r].id === 'p1' ? ' in der ersten Teilrechnung' : grid.rows[r].id === 'p2' ? ' in der zweiten Teilrechnung' : grid.rows[r].id === 'res' && p.op === 'mal2' ? ' in der Summe' : '';
      show = `Der erste Fehler${rowLab}: ${rowName} bei ${colName} ist falsch, richtig ist ${exp[grid.rows[r].id][c]}. ${wrongN > 1 ? 'Die anderen falschen Ziffern sind nur Folgefehler. ' : ''}${resultText(p)}.`;
    }
    return { k: 'f' + p.op, ui: 'find', op: p.op, q: `Der Rechner hat sich verrechnet: ${exprOf(p)}. Tippe auf den ersten Fehler.`, nums: p.nums.map(String), grid, a: { r, c }, tip: FTIPS[kind], show, note: (p.op === 'div' ? 'Prüfe Spalte für Spalte von links nach rechts.' : 'Prüfe Zeile für Zeile von oben nach unten, in jeder Zeile von rechts nach links.') + ' Folgefehler zählen nicht. Tippe eine falsche Ziffer an' + (p.op === 'mal2' ? ' oder eine falsch eingerückte Zeile.' : '.'), ekind: kind };
  }
  const FINDERS = { add: mkFindAdd, sub: mkFindSub, mal1: mkFindMal1, mal2: mkFindMal2, div: mkFindDiv };
  const FIND_LV = [
    [['add', { len: 3, n: 2, c: [0, 2], forget: 0 }, 1]],
    [['add', { len: 4, n: 2, c: [2, 3], forget: 0.6 }, 2], ['add', { len: 3, n: 2, c: [1, 3], forget: 0.3 }, 1]],
    [['sub', { len: 4, c: [1, 3], zero: 0 }, 2], ['add', { len: 4, n: 2, c: [2, 3], forget: 0.6 }, 1]],
    [['mal1', { alen: 3, c: [1, 3] }, 2], ['sub', { len: 4, c: [2, 3], zero: 0 }, 1]],
    [['add', { len: 5, n: 3, c: [3, 5], forget: 0.5 }, 1], ['sub', { len: 5, c: [2, 4], zero: 0.3, shorter: true }, 1], ['mal1', { alen: 4, c: [2, 3] }, 1]],
    [['mal2', { alen: 2, c: [1, 3], kinds: ['digit'] }, 2], ['mal1', { alen: 5, c: [3, 4] }, 1], ['sub', { len: 5, c: [3, 4], zero: 0.45, zeros: 1, shorter: true }, 1]],
    [['mal2', { alen: 3, c: [3, 5], kinds: ['shift'] }, 2], ['div', { alen: 3, bs: [3, 4, 5, 6, 7], rest: 'any', qzero: 'no' }, 1], ['mal2', { alen: 3, c: [2, 4], kinds: ['digit'] }, 1]],
    [['mal2', { alen: 4, c: [3, 6], kinds: ['digit', 'shift'] }, 2], ['div', { alen: 4, bs: [3, 4, 6, 7, 8, 9], rest: 'any', qzero: 'half' }, 2], ['add', { len: 6, n: 4, c: [4, 7], zero: 0.25, forget: 0.5 }, 1]],
  ];
  GEN.spfehler = (lv) => {
    const e = weighted(FIND_LV[lv - 1]);
    const f = FINDERS[e[0]](e[1]);
    return f && finishFind(f);
  };

  /* ---------- Ziffern ergänzen (gap) ---------- */
  /** Gleichung aus Mustern: rows = Zeichenketten mit „?“ (Zahlen), eq = Art; zählt Lösungen (Zahlen, Erzeuger-Seite) bis max */
  function countSolutions(pats, op, b, max, zeroLead) {
    const unk = [];
    pats.forEach((s, ri2) => s.split('').forEach((ch, ci) => { if (ch === '?') unk.push([ri2, ci]); }));
    const cur = pats.map((s) => s.split(''));
    let found = 0, first = null;
    const val = (arr) => Number(arr.join(''));
    (function rec(i) {
      if (found >= max) return;
      if (i === unk.length) {
        const v = cur.map(val);
        let ok;
        if (op === 'add') ok = v.slice(0, -1).reduce((x, y) => x + y, 0) === v[v.length - 1];
        else if (op === 'sub') ok = v[0] - v[1] === v[2];
        else if (op === 'mal1') ok = v[0] * b === v[1];
        else ok = v[0] === v[1] * b;
        if (ok) { found++; if (!first) first = cur.map((a) => a.join('')); }
        return;
      }
      const [r2, c2] = unk[i];
      const lo = c2 === 0 && cur[r2].length > 1 && !zeroLead ? 1 : 0;
      for (let d = lo; d <= 9; d++) { cur[r2][c2] = String(d); rec(i + 1); if (found >= max) return; }
      cur[r2][c2] = '?';
    })(0);
    return { found, first };
  }
  function mkGap(s) {
    for (let t = 0; t < 400; t++) {
      let p;
      if (s.op === 'add') p = mkAdd(s.spec);
      else if (s.op === 'sub') p = mkSub(s.spec);
      else if (s.op === 'mal1') p = mkMal1(s.spec);
      else {
        p = mkDiv(Object.assign({ rest: 'none', qzero: 'no' }, s.spec));
      }
      if (!p) continue;
      let rowsTxt;
      if (s.op === 'add') rowsTxt = p.nums.map(String).concat([String(p.res)]);
      else if (s.op === 'sub') rowsTxt = [String(p.nums[0]), String(p.nums[1]), String(p.res)];
      else if (s.op === 'mal1') rowsTxt = [String(p.nums[0]), String(p.res)];
      else rowsTxt = [String(p.nums[0]), String(p.res)];
      const b = s.op === 'mal1' || s.op === 'div' ? p.nums[1] : 0;
      const slots = [];
      rowsTxt.forEach((txt, r2) => { if (s.op === 'sub' && r2 === 1 && false) return; txt.split('').forEach((ch, c2) => slots.push([r2, c2])); });
      for (let m = 0; m < 60; m++) {
        const picks = shuffle(slots).slice(0, s.k);
        const pats = rowsTxt.map((txt, r2) => txt.split('').map((ch, c2) => (picks.some((x) => x[0] === r2 && x[1] === c2) ? '?' : ch)).join(''));
        // jede Zeile behält mindestens eine Ziffer; ganze Zahl nie völlig verdeckt
        if (pats.some((x) => !/[0-9]/.test(x))) continue;
        // führende Ziffer verdeckt: nur wenn die Zahl dann noch eindeutig gemeint ist (die Suche erlaubt dort keine Null)
        const sol = countSolutions(pats, s.op, b, 2);
        if (sol.found !== 1) continue;
        // auch dann eindeutig, wenn eine führende Null erlaubt wäre (das Kind weiß nicht, dass Zahlen nie mit 0 beginnen): sonst passen „?7 + 4?3 = 420“ zweimal
        if (countSolutions(pats, s.op, b, 2, true).found !== 1) continue;
        return { p, pats, b, op: s.op };
      }
    }
    return null;
  }
  function gridGap(g) {
    const rowsTxt = g.pats;
    const n = Math.max.apply(null, rowsTxt.map((x) => x.length));
    const op = g.op;
    let rows;
    if (op === 'add') rows = rowsTxt.map((x, i) => R(i < rowsTxt.length - 1 ? 'n' + i : 'res', cellsOf(x, n), { sign: i === rowsTxt.length - 2 ? '+' : '', line: i === rowsTxt.length - 1 }));
    else if (op === 'sub') rows = [R('n0', cellsOf(rowsTxt[0], n)), R('n1', cellsOf(rowsTxt[1], n), { sign: MINUS }), R('res', cellsOf(rowsTxt[2], n), { line: true })];
    else if (op === 'mal1') rows = [R('n0', cellsOf(rowsTxt[0], n), { label: '· ' + g.b }), R('res', cellsOf(rowsTxt[1], n), { line: true })];
    else rows = [R('n0', cellsOf(rowsTxt[0], n), { label: ': ' + g.b }), R('res', cellsOf(rowsTxt[1], n), { line: true, sign: '=' })];
    return { n, rows, notes: false };
  }
  const GAPS = [
    [{ op: 'add', k: 2, spec: { len: 3, n: 2, c: [0, 2] } }],
    [{ op: 'add', k: 3, spec: { len: 3, n: 2, c: [1, 3] } }],
    [{ op: 'sub', k: 3, spec: { len: 3, c: [0, 2] } }, { op: 'add', k: 3, spec: { len: 4, n: 2, c: [1, 3] } }],
    [{ op: 'sub', k: 3, spec: { len: 4, c: [1, 3], zero: 0 } }, { op: 'mal1', k: 2, spec: { alen: 2, c: [0, 1] } }],
    [{ op: 'mal1', k: 3, spec: { alen: 3, c: [1, 3] } }, { op: 'sub', k: 3, spec: { len: 4, c: [2, 3], zero: 0.2 } }],
    [{ op: 'add', k: 4, spec: { len: 4, n: 3, c: [2, 4] } }, { op: 'sub', k: 4, spec: { len: 5, c: [2, 4], zero: 0.1, shorter: true } }],
    [{ op: 'div', k: 3, spec: { alen: 3, bs: [3, 4, 5, 6, 7, 8, 9] } }, { op: 'mal1', k: 4, spec: { alen: 3, c: [1, 3] } }],
    [{ op: 'mal1', k: 4, spec: { alen: 4, c: [2, 3] } }, { op: 'div', k: 4, spec: { alen: 4, bs: [3, 4, 6, 7, 8, 9] } }],
  ];
  const GTIP = 'Beginne in der Spalte, in der du am meisten weißt. Rechne rückwärts: Was muss in der Lücke stehen, damit die Spalte stimmt? Es passt genau eine Lösung.';
  GEN.spluecke = (lv) => {
    const g = mkGap(pick(GAPS[lv - 1]));
    if (!g) return null;
    const grid = gridGap(g);
    const full = g.op === 'add' ? g.p.nums.map(String).concat([String(g.p.res)]) : g.op === 'sub' ? [String(g.p.nums[0]), String(g.p.nums[1]), String(g.p.res)] : [String(g.p.nums[0]), String(g.p.res)];
    const exp = {};
    grid.rows.forEach((row, i) => { exp[row.id] = cellsOf(full[i], grid.n); });
    const a = SP.answerCells(grid).map(([r, c]) => exp[grid.rows[r].id][c]);
    const show = resultText(g.p);
    return { k: 'g' + g.op, ui: 'gap', op: g.op, q: 'Ergänze die fehlenden Ziffern. Es passt genau eine Lösung.', nums: [], grid, a, tip: GTIP, show, note: 'Tippe ein leeres Feld an und wähle die Ziffer.' };
  };

  /* ---------- Überschlag und Probe (choice) ---------- */
  const sig2 = (x) => {
    if (x < 100) return Math.round(x);
    const shift = Math.pow(10, String(Math.round(x)).length - 2);
    return Math.round(x / shift) * shift;
  };
  /** Auf k führende Ziffern runden (Hälften aufrunden): 1.451 → 1.000 (k = 1) bzw. 1.500 (k = 2) */
  const roundLead = (x, k) => {
    const L = String(x).length;
    if (L <= k) return x;
    const sh = Math.pow(10, L - k);
    return Math.round(x / sh) * sh;
  };
  /** Üblich gerundete Überschläge einer Aufgabe: alle Zahlen auf die höchste Stelle bzw. auf zwei führende Ziffern gerundet, dann gerechnet */
  function stdEstimates(p) {
    const out = [];
    [1, 2].forEach((k) => {
      const v = p.nums.map((x) => roundLead(x, k));
      if (p.op === 'add') out.push(v.reduce((x, y) => x + y, 0));
      else if (p.op === 'sub') out.push(v[0] - v[1]);
      else if (p.op === 'mal1') out.push(v[0] * v[1]);
      else if (p.op === 'mal2') out.push(v[0] * v[1]);
      else if (v[1] !== 0) out.push(v[0] / v[1]);
    });
    return out;
  }
  SP.stdEstimates = stdEstimates;
  const EST_TIP = 'Runde die Zahlen so, dass du im Kopf rechnen kannst, und rechne mit den gerundeten Zahlen. Das Ergebnis muss ungefähr stimmen.';
  const PROBE_TIP = 'Die Probe macht die Rechnung rückgängig: Aus dem Ergebnis und einer der beiden Zahlen muss die andere Zahl herauskommen.';
  function genEst(s) {
    for (let t = 0; t < 300; t++) {
      let p;
      if (s.op === 'add') p = mkAdd(s.spec);
      else if (s.op === 'sub') p = mkSub(s.spec);
      else if (s.op === 'mal1') p = mkMal1(s.spec);
      else if (s.op === 'mal2') p = mkMal2(s.spec);
      else p = mkDiv(Object.assign({ rest: 'any', qzero: 'any' }, s.spec));
      if (!p) continue;
      const exact = p.op === 'div' ? p.nums[0] / p.nums[1] : p.res;
      if (exact < 100) continue;
      const right = sig2(exact);
      const others = [exact * 10, exact / 10, exact * 0.5, exact * 1.7, exact * 2.5, exact * 0.3].filter((x) => x >= 10).map(sig2);
      const wrong = [];
      shuffle(others).forEach((v) => {
        if (wrong.length >= 3) return;
        if (Math.abs(v - exact) < 0.3 * exact) return; // klar daneben (mindestens 30 %)
        const txt = nf(v);
        if (txt === nf(right) || wrong.some((w) => w === txt)) return;
        wrong.push(txt);
      });
      if (wrong.length < 3) continue;
      if (Math.abs(right - exact) > 0.1 * exact) continue;
      // wer die Zahlen auf die höchste Stelle (oder auf zwei Ziffern) rundet, landet ebenfalls bei der gewerteten Angabe und nicht bei einer anderen
      const optV = [right].concat(wrong.map((w) => Number(w.replace(/\./g, ''))));
      if (stdEstimates(p).some((e) => { const d = optV.map((v) => Math.abs(v - e)); const m = Math.min.apply(null, d); return d.indexOf(m) !== 0 || d.filter((x) => x === m).length > 1; })) continue;
      const opts = shuffle([nf(right)].concat(wrong));
      return { k: 'est', ui: 'choice', op: p.op, q: `Welches Ergebnis passt ungefähr zu ${exprOf(p)}?`, nums: p.nums.map(String), a: nf(right), opts, tip: EST_TIP, show: `Ungefähr ${nf(right)} (genau: ${p.op === 'div' ? resultText(p).split(' = ')[1] : nf(p.res)}).`, note: 'Rechne im Kopf mit gerundeten Zahlen: ein Überschlag.' };
    }
    return null;
  }
  function genProbe(s) {
    for (let t = 0; t < 300; t++) {
      let p;
      if (s.op === 'add') p = mkAdd(s.spec);
      else if (s.op === 'sub') p = mkSub(s.spec);
      else if (s.op === 'mal1') p = mkMal1(s.spec);
      else p = mkDiv(Object.assign({ rest: s.rest || 'none', qzero: 'any' }, s.spec));
      if (!p) continue;
      let head, right, wrongs;
      const X = (v) => nf(v);
      if (p.op === 'add') {
        const [a, b] = p.nums, c = p.res;
        head = `${X(a)} + ${X(b)} = ${X(c)}`;
        right = chance(0.5) ? `${X(c)} ${MINUS} ${X(b)}` : `${X(c)} ${MINUS} ${X(a)}`;
        wrongs = [`${X(c)} + ${X(b)}`, `${X(c)} + ${X(a)}`, a > b ? `${X(a)} ${MINUS} ${X(b)}` : `${X(b)} ${MINUS} ${X(a)}`, `${X(a)} ${MINUS} ${X(c)}`];
      } else if (p.op === 'sub') {
        const [a, b] = p.nums, c = p.res;
        head = `${X(a)} ${MINUS} ${X(b)} = ${X(c)}`;
        right = chance(0.5) ? `${X(c)} + ${X(b)}` : `${X(a)} ${MINUS} ${X(c)}`;
        wrongs = [`${X(c)} ${MINUS} ${X(b)}`, `${X(a)} + ${X(b)}`, `${X(a)} + ${X(c)}`, `${X(b)} + ${X(a)} ${MINUS} ${X(c)}`];
        if (right.indexOf('+') >= 0) wrongs.push(`${X(a)} + ${X(c)} ${MINUS} ${X(b)}`); else wrongs.push(`${X(a)} + ${X(b)} ${MINUS} ${X(c)}`); // nie eine „Nullprobe“ (a − c − b ist immer 0)
      } else if (p.op === 'mal1') {
        const [a, b] = p.nums, c = p.res;
        head = `${X(a)} · ${X(b)} = ${X(c)}`;
        right = a <= 10 && chance(0.5) ? `${X(c)} : ${X(a)}` : `${X(c)} : ${X(b)}`; // nie durch eine mehrstellige Zahl teilen (Teiler nur 2 bis 10)
        wrongs = [`${X(c)} · ${X(b)}`, `${X(a)} : ${X(b)}`, `${X(c)} + ${X(b)}`, `${X(c)} ${MINUS} ${X(a)}`];
      } else {
        const [a, b] = p.nums, c = p.res, r = p.rest;
        head = `${X(a)} : ${X(b)} = ${X(c)}` + (r ? ` Rest ${r}` : '');
        if (r) {
          right = `${X(c)} · ${X(b)} + ${r}`;
          wrongs = [`${X(c)} · ${X(b)} ${MINUS} ${r}`, `${X(c)} · ${X(b)}`, `${X(c)} + ${X(b)} + ${r}`, `${X(a)} ${MINUS} ${X(c)} ${MINUS} ${r}`];
        } else {
          right = `${X(c)} · ${X(b)}`;
          wrongs = [`${X(c)} : ${X(b)}`, `${X(a)} · ${X(b)}`, `${X(c)} + ${X(b)}`, `${X(a)} ${MINUS} ${X(c)}`];
        }
      }
      const known = [p.nums[0], p.nums[1], p.res];
      const ws = shuffle(wrongs).filter((w, i, arr) => w !== right && arr.indexOf(w) === i)
        .filter((w) => { const v = numEval(w); return v === null || (known.indexOf(v) < 0 && v !== 0); }).slice(0, 3); // keine falsche Rechnung darf zufällig eine der Zahlen ergeben
      const rv = numEval(right);
      if (rv === null || (p.op === 'div' ? rv !== p.nums[0] : known.indexOf(rv) < 0 || rv === p.res)) continue;
      if (ws.length < 3) continue;
      const opts = shuffle([right].concat(ws));
      return { k: 'probe', ui: 'choice', op: p.op, q: `Du hast gerechnet: ${head}. Welche Rechnung ist eine Probe?`, nums: [], a: right, opts, tip: PROBE_TIP, show: `Die Probe: ${right}. Dabei kommt ${p.op === 'add' ? 'eine der beiden Zahlen' : p.op === 'sub' ? 'eine der beiden Zahlen' : p.op === 'mal1' ? 'der andere Faktor' : 'die Ausgangszahl'} heraus.`, note: 'Wähle die Umkehrrechnung zur Probe.' };
    }
    return null;
  }
  /** Auswertung für den Erzeuger (Zahlen, Punkt vor Strich); null bei Teilung mit Rest */
  function numEval(str) {
    const parts = str.split(/ ([+−]) /);
    let total = null, sign = '+';
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 1) { sign = parts[i]; continue; }
      const f = parts[i].split(/ ([·:]) /);
      let v = Number(f[0].replace(/\./g, ''));
      for (let k = 1; k < f.length; k += 2) {
        const w = Number(f[k + 1].replace(/\./g, ''));
        if (f[k] === '·') v *= w; else { if (w === 0 || v % w !== 0) return null; v /= w; }
      }
      total = total === null ? v : sign === '+' ? total + v : total - v;
    }
    return total;
  }
  const SCH_LV = [
    [['est', { op: 'add', spec: { len: 3, n: 2, c: [0, 3] } }, 3], ['est', { op: 'sub', spec: { len: 3, c: [0, 3] } }, 1]],
    [['est', { op: 'sub', spec: { len: 3, c: [0, 3] } }, 2], ['probe', { op: 'add', spec: { len: 3, n: 2, c: [0, 3] } }, 2]],
    [['est', { op: 'add', spec: { len: 4, n: 2, c: [0, 4] } }, 2], ['est', { op: 'sub', spec: { len: 4, c: [0, 4] } }, 1], ['probe', { op: 'sub', spec: { len: 4, c: [0, 4] } }, 2]],
    [['est', { op: 'mal1', spec: { alen: 2, c: [0, 2] } }, 2], ['probe', { op: 'add', spec: { len: 5, n: 2, c: [0, 5] } }, 1], ['probe', { op: 'mal1', spec: { alen: 2, c: [0, 2] } }, 2]],
    [['est', { op: 'add', spec: { len: 5, n: 3, c: [1, 5] } }, 2], ['est', { op: 'mal1', spec: { alen: 3, c: [0, 3] } }, 1], ['probe', { op: 'div', spec: { alen: 3, bs: [2, 3, 4, 5] } }, 2]],
    [['est', { op: 'mal1', spec: { alen: 4, c: [0, 4] } }, 2], ['est', { op: 'mal2', spec: { alen: 2, c: [0, 5] } }, 1], ['probe', { op: 'mal1', spec: { alen: 3, c: [0, 3] } }, 1], ['probe', { op: 'div', spec: { alen: 4, bs: [2, 3, 4, 5, 6, 7, 8, 9] } }, 1]],
    [['est', { op: 'mal2', spec: { alen: 3, c: [0, 8] } }, 2], ['est', { op: 'div', spec: { alen: 4, bs: [3, 4, 5, 6, 7, 8, 9] } }, 2], ['probe', { op: 'div', spec: { alen: 4, bs: [2, 3, 4, 5, 6, 7, 8, 9] }, rest: 'some' }, 1]],
    [['est', { op: 'div', spec: { alen: 5, bs: [3, 4, 6, 7, 8, 9] } }, 2], ['est', { op: 'mal2', spec: { alen: 4, c: [0, 8] } }, 2], ['probe', { op: 'div', spec: { alen: 5, bs: [3, 4, 6, 7, 8, 9, 10] }, rest: 'some' }, 1]],
  ];
  GEN.spschaetz = (lv) => {
    const e = weighted(SCH_LV[lv - 1]);
    return e[0] === 'est' ? genEst(e[1]) : genProbe(e[1]);
  };
  function weighted(list) {
    const w = (e) => e[e.length - 1];
    const tot = list.reduce((x, e) => x + w(e), 0);
    let r = Math.random() * tot;
    for (const e of list) { r -= w(e); if (r <= 0) return e; }
    return list[list.length - 1];
  }
  SP.GEN = GEN;
  SP.LV = LV;

  /* ======================= Fertigkeiten ======================= */
  const SKILLS = [
    { id: 'spadd', title: 'Addieren', icon: '➕', levels: ['zwei dreistellige Zahlen untereinander addieren, höchstens ein Übertrag', 'zwei dreistellige Zahlen mit mehreren Überträgen', 'zwei vierstellige Zahlen', 'zwei fünfstellige Zahlen mit Überträgen',
      'drei Summanden bis vierstellig', 'drei Summanden bis fünfstellig, viele Überträge', 'vier Summanden bis fünfstellig, mit Nullen', 'vier Summanden bis sechsstellig, verschieden lang, Ergebnis unter einer Million'] },
    { id: 'spsub', title: 'Subtrahieren', icon: '➖', levels: ['dreistellig ohne Entbündeln', 'dreistellig mit einem Entbündeln', 'vierstellig mit ein bis zwei Entbündelungen', 'vierstellig mit zwei bis drei Entbündelungen',
      'fünfstellig mit Entbündeln', 'fünfstellig mit Nullen im Minuenden, kürzeres Ergebnis', 'sechsstellig mit Nullen', 'sechsstellig mit vielen Nullen und Entbündeln über mehrere Spalten'] },
    { id: 'spmal', title: 'Multiplizieren', icon: '✖️', levels: ['zweistellige Zahl mal einstellig', 'dreistellige Zahl mal einstellig, kaum Überträge', 'dreistellige Zahl mal einstellig mit Überträgen', 'vierstellige Zahl mal einstellig',
      'fünfstellige Zahl mal einstellig', 'zweistellige Zahl mal zweistellig (zwei Teilrechnungen und Summe)', 'dreistellige Zahl mal zweistellig', 'vierstellige Zahl mal zweistellig mit Nullen'] },
    { id: 'spgeteilt', title: 'Dividieren', icon: '➗', levels: ['dreistellig durch 2, 3 oder 4 ohne Rest', 'dreistellig durch 2 bis 6 ohne Rest', 'dreistellig durch 2 bis 9 mit Rest', 'vierstellig durch 2 bis 6 ohne Rest',
      'vierstellig durch 2 bis 9, auch mit Rest', 'vierstellig mit einer Null im Ergebnis', 'fünfstellig durch 2 bis 10, Nullen im Ergebnis', 'sechsstellig durch 2 bis 10 mit Rest und Nullen'] },
    { id: 'spfehler', title: 'Fehler finden', icon: '🔍', levels: ['Addition mit einer falschen Ziffer', 'Addition: falsche Ziffer oder vergessener Übertrag', 'Subtraktion mit falscher Ziffer oder vergessenem Entbündeln', 'Multiplikation mit einstelligem Faktor',
      'Addition mit drei Summanden, Subtraktion und Multiplikation mit größeren Zahlen', 'Multiplikation mit zweistelligem Faktor, Fehler in der Teilrechnung', 'falsche Stellenwertverschiebung, Division mit falschem Rest', 'alle Rechenarten mit großen Zahlen, Division mit falscher Ergebnisziffer'] },
    { id: 'spluecke', title: 'Ziffern ergänzen', icon: '🧩', levels: ['Addition dreistellig, zwei Ziffern fehlen', 'Addition dreistellig, drei Ziffern fehlen', 'Subtraktion dreistellig und Addition vierstellig', 'Subtraktion vierstellig, Multiplikation zweistellig',
      'Multiplikation dreistellig, Subtraktion mit Entbündeln', 'Addition und Subtraktion fünfstellig, vier Ziffern fehlen', 'Division ohne Rest, Multiplikation mit vier Lücken', 'Multiplikation vierstellig und Division mit vier Lücken'] },
    { id: 'spschaetz', title: 'Überschlag und Probe', icon: '🎯', levels: ['Überschlag einer Addition mit dreistelligen Zahlen', 'Überschlag einer Subtraktion, Probe zur Addition', 'Überschlag mit vierstelligen Zahlen, Probe zur Subtraktion', 'Überschlag einer Multiplikation, Probe zur Multiplikation',
      'Überschlag mit drei Summanden, Probe zur Division', 'Überschlag mit großen Faktoren, Probe zur Division mit Rest', 'Überschlag einer Rechnung mit zweistelligem Faktor und einer Division', 'Überschlag und Probe mit den größten Zahlen'] },
  ];
  SP.SKILLS = SKILLS;
  SKILLS.forEach((s) => { s.gen = (lv) => SP.gen(s.id, lv); s.solve = (t) => SP.solve(t); });
  SP.byId = (id) => SKILLS.find((s) => s.id === id);
  SP.ids = SKILLS.map((s) => s.id);

  /* ======================= Aufbau, Erzeugen, Prüfen ======================= */
  const PAYLOAD_KEYS = ['k', 'ui', 'op', 'q', 'nums', 'grid', 'a', 'tip', 'show', 'note', 'opts', 'ekind'];
  function finish(skill, lv, payload) {
    const t = { skill, lv, key: skill };
    const content = {};
    PAYLOAD_KEYS.forEach((k) => { if (payload[k] !== undefined) content[k] = payload[k]; });
    t.k = content.k;
    t.p = { lv, t: content };
    Object.assign(t, JSON.parse(JSON.stringify(content)));
    return t;
  }
  /** Aufgabe wieder aufbauen: p ist vollständig (Wiederholung von gestern) */
  SP.build = (skill, k, p) => {
    if (!p || !p.t || typeof p.t !== 'object') throw new Error('Parameter fehlen');
    const lv = Math.max(1, Math.min(8, Math.round(p.lv || 1)));
    const t = { skill, lv, key: skill, k };
    Object.assign(t, JSON.parse(JSON.stringify(p.t)));
    t.p = p;
    t.k = k;
    return t;
  };
  /** Roh-Erzeuger (nur Lint): für die Tests, damit Erzeuger und unabhängiger Löser einzeln verglichen werden (SP.gen fängt Abweichungen sonst ab) */
  SP.genRaw = function (skill, lv) {
    lv = Math.max(1, Math.min(8, Math.round(lv)));
    for (let tries = 0; tries < 200; tries++) {
      let pl = null;
      try { pl = GEN[skill](lv); } catch (e) { pl = null; }
      if (!pl) continue;
      const t = finish(skill, lv, pl);
      if (SP.lint(t).length) continue;
      return t;
    }
    throw new Error('Keine Aufgabe erzeugt: ' + skill + lv);
  };
  /** Aufgabe für das Spiel: der unabhängige Löser (BigInt) muss zustimmen, sonst wird sie nie gezeigt */
  SP.gen = function (skill, lv) {
    for (let tries = 0; tries < 40; tries++) {
      const t = SP.genRaw(skill, lv);
      if (!hasBig) return t;
      let bad = true;
      try { bad = SP.verify(t).length > 0; } catch (e) { bad = true; }
      if (!bad) return t;
    }
    throw new Error('Keine geprüfte Aufgabe erzeugt: ' + skill + lv);
  };
  /** Antwort prüfen: col/gap → Ziffern (Zeichenketten) in der Reihenfolge von answerCells; find → { r, c }; choice → Text */
  SP.check = (t, given) => {
    if (t.ui === 'col' || t.ui === 'gap') return Array.isArray(given) && given.length === t.a.length && given.every((x, i) => x === t.a[i]);
    if (t.ui === 'find') return !!given && given.r === t.a.r && (t.a.c === null || given.c === t.a.c);
    return given === t.a;
  };

  /* ======================= Unabhängiger Löser (BigInt, nur aus dem Sichtbaren) ======================= */
  const hasBig = typeof BigInt === 'function';
  const B = (x) => BigInt(x);
  const num = (s) => B(String(s).replace(/\./g, ''));
  /** Ausdruck aus der Frage: Zahlen (mit Tausenderpunkt) und Rechenzeichen */
  function readExpr(q) {
    const m = /(?:schriftlich: |verrechnet: |zu )(\d[\d. +·:−]*\d)/.exec(q);
    if (!m) throw new Error('kein Ausdruck in der Frage');
    const s = m[1];
    const ops = s.match(/[+·:−]/g) || [];
    if (!ops.length || ops.some((o) => o !== ops[0])) throw new Error('Rechenzeichen nicht eindeutig');
    const nums = s.split(/\s[+·:−]\s/).map((x) => x.trim());
    if (nums.some((x) => !/^\d{1,3}(?:\.\d{3})*$|^\d+$/.test(x))) throw new Error('Zahl nicht lesbar');
    return { sign: ops[0], nums: nums.map(num) };
  }
  const digitsOfB = (x) => x.toString();
  /** erwartete Zellen je Zeile (Zeichenketten der Länge n; '' leer, '#' feste Null) aus Frage und Raster */
  function trueRows(q, grid, op) {
    const e = readExpr(q), n = grid.n, rows = {};
    const put = (id, v, shiftZero) => {
      let s = digitsOfB(v);
      if (shiftZero) { rows[id] = cellsOf(s.slice(0, -1), n - 1).concat(['#']); return; }
      if (s.length > n) throw new Error('Ergebnis breiter als das Raster');
      rows[id] = cellsOf(s, n);
    };
    if (e.sign === '+') { if (op !== 'add') throw new Error('Art passt nicht'); put('res', e.nums.reduce((x, y) => x + y, B(0))); }
    else if (e.sign === '−') {
      if (op !== 'sub' || e.nums.length !== 2) throw new Error('Art passt nicht');
      const d = e.nums[0] - e.nums[1];
      if (d < B(0)) throw new Error('negatives Ergebnis');
      put('res', d);
    } else if (e.sign === '·') {
      if (e.nums.length !== 2) throw new Error('Faktoren');
      const [a, m] = e.nums;
      if (m < B(10)) { if (op !== 'mal1') throw new Error('Art passt nicht'); put('res', a * m); }
      else {
        if (op !== 'mal2' || m > B(99)) throw new Error('Art passt nicht');
        const tn = m / B(10), u = m % B(10);
        if (u === B(0)) throw new Error('Einerziffer 0 nicht vorgesehen');
        put('p1', a * tn * B(10), true); put('p2', a * u); put('res', a * m);
      }
    } else {
      if (op !== 'div' || e.nums.length !== 2) throw new Error('Art passt nicht');
      const [a, b] = e.nums;
      if (b < B(2) || b > B(10)) throw new Error('Teiler außerhalb 2 bis 10');
      const as = a.toString(), qs = (a / b).toString().padStart(as.length, '0');
      const qrow = [], rrow = [];
      let first = -1;
      for (let j = 0; j < as.length; j++) {
        const rj = B(as.slice(0, j + 1)) - B(qs.slice(0, j + 1)) * b; // Rest nach der j-ten Spalte aus den Präfixzahlen
        if (first < 0 && qs[j] !== '0') first = j;
        qrow.push(qs[j]); rrow.push(rj.toString());
      }
      if (first < 0 || first > 1) throw new Error('Ergebnis beginnt zu spät');
      rows.q = qrow.map((v, j) => (j < first ? '' : v));
      rows.r = rrow.map((v, j) => (j < first ? '' : v));
      if (rows.r.some((v) => v.length > 1)) throw new Error('Rest zweistellig');
      if (as.length !== n) throw new Error('Raster: Spalten');
    }
    return { rows, e };
  }
  /** Zahl einer Rasterzeile (Ziffern, '#' als 0), null wenn leer */
  const rowNum = (cells, mark) => { const s = cells.map((v) => (v === '?' ? mark : v === '#' ? '0' : v)).join(''); return s === '' ? null : s; };
  /** Ziffern ergänzen: alle Belegungen der „?“ durchprobieren (BigInt), genau eine Lösung */
  function gapCount(t, zeroLead) {
    const grid = t.grid, rowsC = grid.rows.map((r) => r.cells.slice());
    const unk = [];
    rowsC.forEach((cells, r) => cells.forEach((v, c) => { if (v === '?') unk.push([r, c]); }));
    if (unk.length > 5) throw new Error('zu viele Lücken');
    const numRows = grid.rows.map((row, r) => ({ id: row.id, first: row.cells.findIndex((v) => v !== ''), len: row.cells.filter((v) => v !== '').length }));
    const bOf = (label) => { const m = /^[·:] (\d+)$/.exec(label || ''); if (!m) throw new Error('Faktor/Teiler fehlt'); return B(m[1]); };
    let found = 0, sol = null;
    const op = t.op;
    const work = rowsC.map((c) => c.slice());
    (function rec(i) {
      if (found > 1) return;
      if (i === unk.length) {
        const v = work.map((cells) => B(cells.filter((x) => x !== '').join('')));
        let ok;
        if (op === 'add') ok = v.slice(0, -1).reduce((x, y) => x + y, B(0)) === v[v.length - 1];
        else if (op === 'sub') ok = v[0] - v[1] === v[2];
        else if (op === 'mal1') ok = v[0] * bOf(grid.rows[0].label) === v[1];
        else if (op === 'div') ok = v[0] === v[1] * bOf(grid.rows[0].label);
        else throw new Error('Art ' + op);
        if (ok) { found++; sol = work.map((c) => c.slice()); }
        return;
      }
      const [r, c] = unk[i];
      const lead = numRows[r].first === c && numRows[r].len > 1 && !zeroLead;
      for (let d = lead ? 1 : 0; d <= 9; d++) { work[r][c] = String(d); rec(i + 1); if (found > 1) return; }
      work[r][c] = '?';
    })(0);
    return { found, sol, grid };
  }
  function solveGap(t) {
    const g = gapCount(t, false);
    if (g.found !== 1) throw new Error('Lösungen: ' + g.found);
    const z = gapCount(t, true); // eindeutig auch ohne das Verbot einer führenden Null (das Kind weiß nichts davon)
    if (z.found !== 1) throw new Error('Lösungen, wenn eine führende Null erlaubt wäre: ' + z.found);
    return SP.answerCells(g.grid).map(([r, c]) => g.sol[r][c]);
  }
  /** Fehler finden: erste falsche Stelle aus dem Bild; { r, c } (c null: ganze Zeile falsch eingerückt) */
  function solveFind(t) {
    const { rows } = trueRows(t.q, t.grid, t.op);
    for (const [r, c] of SP.shownCells(t.grid)) {
      const row = t.grid.rows[r];
      if (!rows[row.id]) throw new Error('Zeile ' + row.id + ' unbekannt');
      if (rows[row.id][c] !== row.cells[c]) {
        // eine Zeile mit denselben Ziffern an falscher Stelle? (Wert verschieden, Ziffern ohne Nullen am Ende gleich)
        const want = rows[row.id].map((v) => (v === '#' ? '0' : v)).join(''), got = row.cells.map((v) => (v === '#' ? '0' : v)).join('');
        if (want !== got && want.replace(/0+$/, '') === got.replace(/0+$/, '') && B(want || '0') !== B(got || '0') && row.id === 'p1') return { r, c: null };
        return { r, c };
      }
    }
    // alle Ziffernzellen stimmen: nur die Null-Platzhalter-Zelle der Zeile p1 kann fehlen
    const p1 = t.grid.rows.findIndex((x) => x.id === 'p1');
    if (p1 >= 0 && t.grid.rows[p1].cells[t.grid.n - 1] !== '#') return { r: p1, c: null };
    throw new Error('kein Fehler in der Rechnung');
  }
  /** Auswahl: Überschlag (genau eine Zahl innerhalb 10 %, alle anderen mindestens 30 % daneben) */
  function solveEst(t) {
    const m = /^Welches Ergebnis passt ungefähr zu (.+)\?$/.exec(t.q);
    if (!m) throw new Error('Frage nicht lesbar');
    const parts = m[1].split(/\s([+·:−])\s/);
    if (parts.length < 3 || parts.length % 2 === 0) throw new Error('Ausdruck');
    const nums = parts.filter((x, i) => i % 2 === 0).map(num), ops = parts.filter((x, i) => i % 2 === 1);
    let n0 = nums[0], d0 = B(1);
    ops.forEach((o, i) => { if (o !== ops[0]) throw new Error('Rechenzeichen gemischt'); const v = nums[i + 1]; if (o === '+') n0 += v * d0; else if (o === '−') n0 -= v * d0; else if (o === '·') n0 *= v; else d0 *= v; });
    if (n0 <= B(0)) throw new Error('Ergebnis nicht positiv');
    const near = [], far = [];
    t.opts.forEach((o) => {
      const v = num(o), err = (v * d0 > n0 ? v * d0 - n0 : n0 - v * d0) * B(10);
      if (err <= n0) near.push(o); else if (err >= n0 * B(3)) far.push(o); else throw new Error('Option weder nah noch klar daneben: ' + o);
    });
    if (near.length !== 1) throw new Error('nahe Optionen: ' + near.length);
    // auch wer die Zahlen auf die höchste Stelle (oder auf zwei Ziffern) rundet und dann rechnet, landet bei dieser Option und nicht bei einer anderen
    const rl = (x, k) => { const sx = x.toString(); if (sx.length <= k) return x; const sh = B(10) ** B(sx.length - k), q = x / sh, rm = x % sh; return (rm * B(2) >= sh ? q + B(1) : q) * sh; };
    [1, 2].forEach((k) => {
      let e = rl(nums[0], k), ed = B(1);
      ops.forEach((o, i) => { const v = rl(nums[i + 1], k); if (o === '+') e += v; else if (o === '−') e -= v; else if (o === '·') e *= v; else ed *= v; });
      const dist = t.opts.map((o) => { const x = num(o) * ed - e; return x < B(0) ? -x : x; });
      let bi = 0;
      dist.forEach((x, i) => { if (x < dist[bi]) bi = i; });
      if (t.opts[bi] !== near[0] || dist.filter((x) => x === dist[bi]).length > 1) throw new Error('Überschlag mit ' + k + ' Ziffern landet bei „' + t.opts[bi] + '“, nicht bei „' + near[0] + '“');
    });
    return near[0];
  }
  /** Auswertung eines Ausdrucks „x · y + z“ (Punkt vor Strich) mit BigInt; null bei Teilung mit Rest */
  function evalTerm(s) {
    const parts = s.split(/\s([+−])\s/);
    let total = null, sign = '+';
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 1) { sign = parts[i]; continue; }
      const f = parts[i].split(/\s([·:])\s/);
      let v = num(f[0]);
      for (let k = 1; k < f.length; k += 2) { const w = num(f[k + 1]); if (f[k] === '·') v *= w; else { if (w === B(0) || v % w !== B(0)) return null; v /= w; } }
      total = total === null ? v : sign === '+' ? total + v : total - v;
    }
    return total;
  }
  /** Auswahl: Probe (genau eine Rechnung, die aus dem Ergebnis eine Ausgangszahl zurückholt; keine andere trifft eine der Zahlen) */
  function solveProbe(t) {
    const m = /^Du hast gerechnet: (.+)\. Welche Rechnung ist eine Probe\?$/.exec(t.q);
    if (!m) throw new Error('Frage nicht lesbar');
    const head = m[1];
    const rest = /^(.+) Rest (\d+)$/.exec(head);
    const eq = (rest ? rest[1] : head).split(' = ');
    if (eq.length !== 2) throw new Error('Gleichung');
    const lhs = eq[0].split(/\s([+·:−])\s/);
    if (lhs.length !== 3) throw new Error('zwei Zahlen erwartet');
    const A = num(lhs[0]), Bn = num(lhs[2]), C = num(eq[1]), r = rest ? B(rest[2]) : B(0);
    const sign = lhs[1];
    // die Gleichung selbst muss stimmen
    const ok = sign === '+' ? A + Bn === C : sign === '−' ? A - Bn === C : sign === '·' ? A * Bn === C : A / Bn === C && A % Bn === r;
    if (!ok) throw new Error('die genannte Rechnung stimmt nicht');
    const goal = sign === ':' ? [A] : [A, Bn];
    const bad = [A, Bn, C];
    const good = [], clash = [];
    t.opts.forEach((o) => {
      const v = evalTerm(o);
      const usesResult = (o.match(/\d[\d.]*/g) || []).map(num).some((x) => x === C);
      if (v !== null && goal.some((g) => g === v) && usesResult) good.push(o);
      else if (v !== null && bad.some((g) => g === v)) clash.push(o);
    });
    if (good.length !== 1) throw new Error('Proben: ' + good.length);
    if (clash.length) throw new Error('Auswahl liefert eine Ausgangszahl ohne Probe: ' + clash.join('; '));
    if (t.opts.some((o) => evalTerm(o) === B(0))) throw new Error('Nullprobe als Ablenker (a − c − b ist immer 0)');
    return good[0];
  }
  /** Löst eine Aufgabe unabhängig vom Erzeuger → wie t.a (null, wenn BigInt fehlt) */
  SP.solve = (t) => {
    if (!hasBig) return null;
    if (t.ui === 'col') {
      const { rows, e } = trueRows(t.q, t.grid, t.op);
      // die Zahlen im Raster müssen die der Frage sein (Erzeuger und Text dürfen nicht auseinanderlaufen)
      const given = t.grid.rows.filter((row) => row.k === 'num' && /^(n\d|a)$/.test(row.id));
      const want = e.sign === '+' ? e.nums : [e.nums[0]];
      if (given.length !== (e.sign === '+' ? e.nums.length : e.sign === '−' ? 2 : 1) && !(e.sign === '−' && given.length === 2)) throw new Error('Zahl der Zeilen passt nicht zur Frage');
      (e.sign === '−' ? e.nums : want).forEach((v, i) => {
        const row = given[i];
        if (!row || row.cells.some((c) => c === '?') || BigInt(row.cells.join('').replace(/#/g, '0') || '0') !== v) throw new Error('Zahl im Raster weicht von der Frage ab');
      });
      const lab = t.grid.rows.map((r) => r.label || '').join(' ');
      if ((e.sign === '·' || e.sign === ':') && lab.replace(/\D/g, '') !== (e.sign === '·' ? e.nums[1] : e.nums[1]).toString() && !(e.sign === '·' && e.nums[1] >= B(10))) throw new Error('Faktor/Teiler im Raster weicht von der Frage ab');
      const cells = SP.answerCells(t.grid);
      const need = new Set();
      t.grid.rows.forEach((row, r) => { if (rows[row.id]) row.cells.forEach((v, c) => { if (v === '?') need.add(r + ',' + c); }); });
      if (need.size !== cells.length) throw new Error('„?“-Zellen in Zeilen ohne Ergebnis');
      return cells.map(([r, c]) => {
        const exp = rows[t.grid.rows[r].id];
        if (!exp || !/^[0-9]$/.test(exp[c])) throw new Error('Zelle ' + r + ',' + c + ' hat keine Ziffer');
        return exp[c];
      });
    }
    if (t.ui === 'gap') return solveGap(t);
    if (t.ui === 'find') return solveFind(t);
    if (t.k === 'est') return solveEst(t);
    if (t.k === 'probe') return solveProbe(t);
    throw new Error('kein Löser für ' + t.k);
  };

  /* ---------- zweiter Ziffernketten-Prüfer: Zwischenschritte (Überträge, Entbündelungen, Reste) über Teilzahlen ---------- */
  /** Prüft für eine col-Aufgabe die Überträge je Spalte: Die Teilzahl der niedrigsten c+1 Stellen aller Summanden = Teilzahl des Ergebnisses + Übertrag · 10^(c+1) */
  SP.trace = (t) => {
    if (!hasBig || t.ui !== 'col') return [];
    const bad = [];
    const e = readExpr(t.q);
    const low = (x, k) => x % (B(10) ** B(k));
    if (e.sign === '+' || e.sign === '−') {
      const res = e.sign === '+' ? e.nums.reduce((x, y) => x + y, B(0)) : e.nums[0] - e.nums[1];
      const L = Math.max.apply(null, e.nums.map((x) => x.toString().length));
      for (let c = 0; c < L; c++) {
        const k = c + 1, p10 = B(10) ** B(k);
        const lows = e.nums.map((x) => low(x, k));
        const lowRes = low(res, k);
        if (e.sign === '+') {
          const carry = (lows.reduce((x, y) => x + y, B(0)) - lowRes) / p10;
          if ((lows.reduce((x, y) => x + y, B(0)) - lowRes) % p10 !== B(0) || carry < B(0) || carry > B(3)) bad.push('Übertrag Spalte ' + c);
        } else {
          const borrow = (lowRes - (lows[0] - lows[1])) / p10;
          if ((lowRes - (lows[0] - lows[1])) % p10 !== B(0) || (borrow !== B(0) && borrow !== B(1))) bad.push('Entbündeln Spalte ' + c);
        }
      }
    }
    if (e.sign === ':') {
      const [a, b] = e.nums, as = a.toString();
      for (let j = 0; j < as.length; j++) {
        const pre = B(as.slice(0, j + 1)), qp = B((a / b).toString().padStart(as.length, '0').slice(0, j + 1));
        const rj = pre - qp * b;
        if (rj < B(0) || rj >= b) bad.push('Rest Spalte ' + j);
      }
    }
    return bad;
  };

  /* ======================= Schwierigkeitsmaß (nur Tests), aus den sichtbaren Zahlen ======================= */
  const ds2 = (n) => String(n).replace(/\./g, '').split('').reverse().map(Number);
  function carriesOf(nums) { // eigene Zählung (Summe Spalte für Spalte)
    const cols = nums.map(ds2);
    let carry = 0, c = 0;
    const L = Math.max.apply(null, cols.map((x) => x.length));
    for (let i = 0; i < L; i++) { let s = carry; cols.forEach((x) => { s += x[i] || 0; }); carry = (s - (s % 10)) / 10; if (carry) c++; }
    return c;
  }
  function borrowsOf(a, b) { const x = ds2(a), y = ds2(b); let br = 0, c = 0; for (let i = 0; i < x.length; i++) { const v = x[i] - (y[i] || 0) - br; br = v < 0 ? 1 : 0; c += br; } return c; }
  function mulCarries(a, d) { const x = ds2(a); let carry = 0, c = 0; x.forEach((v) => { const s = v * d + carry; carry = (s - (s % 10)) / 10; if (carry) c++; }); return c; }
  const OPW = { add: 0, sub: 0.5, mal1: 1, mal2: 2.5, div: 2.5 };
  const GOPW = { add: 0, sub: 0.6, mal1: 1.2, div: 2.6 };
  SP.metric = (t) => {
    const nums = (t.nums || []).map((x) => Number(String(x).replace(/\./g, '')));
    let x = 0;
    const tp = t.k;
    const size = (arr) => Math.max.apply(null, arr.map((v) => String(v).length));
    const baseOf = (op, ns) => {
      if (op === 'add') return size(ns) + 0.9 * (ns.length - 2) + 0.55 * carriesOf(ns) + 0.3 * ns.reduce((s, v) => s + zerosIn(v), 0);
      if (op === 'sub') return size(ns) + 0.6 * borrowsOf(ns[0], ns[1]) + 0.35 * zerosIn(ns[0]) + (String(ns[0] - ns[1]).length < String(ns[0]).length ? 0.4 : 0);
      if (op === 'mal1') return size(ns.slice(0, 1)) + 0.5 * mulCarries(ns[0], ns[1]) + 0.3 * zerosIn(ns[0]) + 0.5;
      if (op === 'mal2') { const tn = Math.floor(ns[1] / 10), u = ns[1] % 10; return size(ns.slice(0, 1)) + 0.45 * (mulCarries(ns[0], tn) + mulCarries(ns[0], u) + carriesOf([ns[0] * tn * 10, ns[0] * u])) + 0.3 * zerosIn(ns[0]) + 3.8; }
      const f = String(ns[0]).length; let r = 0, zq = 0, rs = 0; String(ns[0]).split('').forEach((dd, j) => { const c = r * 10 + Number(dd); const qq = Math.floor(c / ns[1]); r = c % ns[1]; if (j > 0 && qq === 0) zq++; if (r > 0) rs++; });
      return f + 0.3 * rs + 0.9 * zq + (r > 0 ? 0.8 : 0) + 0.15 * ns[1] + 0.8 * (ns[1] === 10 ? 1 : 0) + 0.6;
    };
    if (/^[a-z]/.test(tp) && ['add', 'sub', 'mal1', 'mal2', 'div'].indexOf(tp) >= 0) x = baseOf(tp, nums);
    else if (tp.charAt(0) === 'f' && tp.length > 2) { x = baseOf(t.op, nums) + 1.5 + (t.ekind === 'shift' ? 1.2 : 0) + (t.op === 'mal1' ? 0.8 : 0) + (t.op === 'div' ? 0.3 : 0); }
    else if (tp.charAt(0) === 'g') {
      const unk = t.grid.rows.reduce((s, r) => s + r.cells.filter((v) => v === '?').length, 0);
      const digs = t.grid.rows.reduce((s, r) => s + r.cells.filter((v) => v !== '').length, 0);
      x = 0.2 * digs + 0.9 * unk + (GOPW[t.op] || 0);
    } else if (tp === 'est') x = 1.5 + baseOf(t.op, nums) * 0.45 + OPW[t.op] * 0.5;
    else if (tp === 'probe') { const lens = (t.q.match(/\d[\d.]*/g) || []).map((v) => v.replace(/\./g, '').length); x = 1.5 + 0.5 * Math.max.apply(null, lens) + (OPW[t.op] || 0) * 0.9 + (/Rest/.test(t.q) ? 1.2 : 0); }
    return x;
  };

  /* ======================= Prüfungen ======================= */
  SP.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object' || !t.p.t) bad.push('p fehlt');
    if (['col', 'gap', 'find', 'choice'].indexOf(t.ui) < 0) bad.push('ui ' + t.ui);
    if (['add', 'sub', 'mal1', 'mal2', 'div'].indexOf(t.op) < 0) bad.push('op ' + t.op);
    if (typeof t.q !== 'string' || t.q.length < 12 || t.q.length > 170) bad.push('q Länge ' + (t.q && t.q.length));
    const all = JSON.stringify([t.q, t.tip, t.opts, t.grid, t.show, t.note].filter((x) => x !== undefined));
    if (/undefined|NaN|null|\[object|Infinity/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (/ {2}/.test(t.q) || /\s$/.test(t.q) || /^\s/.test(t.q)) bad.push('q Leerraum');
    if (typeof t.tip !== 'string' || t.tip.length < 40 || t.tip.length > 330) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (/\d/.test(String(t.tip))) bad.push('Tipp enthält Ziffern (könnte die Lösung verraten)');
    if (typeof t.show !== 'string' || t.show.length < 5) bad.push('show');
    if (t.ui === 'choice') {
      if (!Array.isArray(t.opts) || t.opts.length !== 4 || new Set(t.opts).size !== 4) bad.push('opts');
      else if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
      if (typeof t.a === 'string' && String(t.tip).indexOf(t.a) >= 0) bad.push('Tipp verrät die Antwort');
    } else {
      const g = t.grid;
      if (!g || !Number.isInteger(g.n) || g.n < 2 || g.n > 6) bad.push('grid.n ' + (g && g.n));
      else {
        if (!Array.isArray(g.rows) || g.rows.length < 2 || g.rows.length > 7) bad.push('grid.rows');
        else g.rows.forEach((row, i) => {
          if (!row || !Array.isArray(row.cells) || row.cells.length !== g.n || row.cells.some((v) => !/^([0-9]|\?|#|)$/.test(v))) bad.push('Zeile ' + i);
          if (row && ['num', 'res', 'note'].indexOf(row.k) < 0) bad.push('Zeilenart ' + i);
          if (row && !/^[a-z0-9]+$/.test(row.id || '')) bad.push('Zeilen-Id ' + i);
        });
      }
      if (t.ui === 'col' || t.ui === 'gap') {
        if (!Array.isArray(t.a) || t.a.length < 1 || t.a.length > 14 || t.a.some((x) => !/^[0-9]$/.test(x))) bad.push('a ' + JSON.stringify(t.a));
        else if (g && g.rows && t.a.length !== SP.answerCells(g).length) bad.push('a ≠ Zahl der Felder');
        if (t.ui === 'gap' && t.a && t.a.length > 4) bad.push('mehr als vier Lücken');
        if (t.ui === 'col' && g && g.rows && g.rows.some((row) => row.cells.indexOf('?') >= 0 && row.k !== 'num')) bad.push('Feld in Zeile ohne Antwortart');
      }
      if (t.ui === 'find') {
        if (!t.a || !Number.isInteger(t.a.r) || !(t.a.c === null || Number.isInteger(t.a.c))) bad.push('a (find)');
        else if (g && g.rows) {
          const row = g.rows[t.a.r];
          if (!row || row.k !== 'res') bad.push('Ziel nicht in Ergebniszeile');
          else if (t.a.c !== null && !/^[0-9]$/.test(row.cells[t.a.c])) bad.push('Ziel ohne Ziffer');
          if (g.rows.some((rw) => rw.cells.indexOf('?') >= 0)) bad.push('Feld in Fehlerrechnung');
        }
      }
    }
    return bad;
  };
  /** Gesamtprüfung: Lint, unabhängiger Löser = Lösung, Zwischenschritte, Wiederaufbau, richtige Antwort angenommen, falsche nicht */
  SP.verify = (t) => {
    const bad = SP.lint(t);
    if (bad.length) return bad;
    try {
      const sol = SP.solve(t);
      if (sol !== null && JSON.stringify(sol) !== JSON.stringify(t.a)) bad.push(`Löser ${JSON.stringify(sol)} ≠ ${JSON.stringify(t.a)}`);
    } catch (e) { bad.push('Löser: ' + e.message); }
    try { SP.trace(t).forEach((x) => bad.push('Zwischenschritt: ' + x)); } catch (e) { bad.push('Zwischenschritte: ' + e.message); }
    const b = SP.build(t.skill, t.k, t.p);
    if (b.q !== t.q || JSON.stringify(b.a) !== JSON.stringify(t.a) || JSON.stringify(b.grid) !== JSON.stringify(t.grid)) bad.push('Wiederaufbau weicht ab');
    if (!SP.check(t, t.a)) bad.push('richtige Antwort wird nicht angenommen');
    return bad;
  };
})();
