/* ==========================================================================
   Kopfrechen-Dojo – Aufgaben-Erzeuger (Mathe 4, Bayern: LehrplanPLUS Jahrgangsstufe 4).
   Reine Logik ohne Oberfläche: LT.k4.dojo = { SKILLS, byId, gen, build, solve, show, evalExpr, parseWords, metric }.

   8 Fertigkeiten mit je 8 Stufen (Stufe 1 = Klasse-3-Niveau, Stufe 8 = Klasse 4, fortgeschritten):
     mal       Einmaleins samt Umkehraufgaben, Zehner/Hunderter, mehrstellig im Kopf
     geteilt   Division ohne Rest (Umkehr des Einmaleins, Zehner, Hunderter, durch Zehnerzahlen)
     rest      Division mit Rest („47 : 6 = 7 Rest 5“, zwei Eingabefelder)
     gesetze   Rechenvorteile und Rechengesetze (Vertauschen, Verbinden, Verteilen, Punkt vor Strich, Klammern)
     runden    Runden auf Zehner/Hunderter/Tausender und Überschlag
     stellen   Stellenwerte (Zehner, Hunderter, Tausender … bis Million)
     million   Zahlenraum bis 1 Million (Zahlwörter, Nachbarn, Doppeltes/Hälfte, „bis zur Million“)
     plusminus Addieren und Subtrahieren im Kopf (bis 1 000 000)

   Eine Aufgabe: { skill, lv, k (Art), p (Parameter, nur Zahlen/Texte, p.lv = Stufe), q (Frage), a (Zahl oder [Ergebnis, Rest]),
                   tip („So geht’s“), key (= Fertigkeit; Lerninhalt ist die Fertigkeit, nicht die Aufgabe) }.
   build(skill, lv, k, p) erzeugt die Aufgabe aus Art + Parametern (auch für die Wiederholung von gestern);
   solve(task) rechnet die Lösung UNABHÄNGIG nach (Ausdruck-Parser, Zeichenketten-Rundung, wiederholtes Addieren/Subtrahieren,
   Zahlwort-Parser) – die Eigenschaftstests vergleichen gen().a mit solve().
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const ri = U.randInt;
  const pick = U.pick;
  const D = (K.dojo = {});

  /* ---------------- Ausdruck-Parser (unabhängige Lösung) ---------------- */
  /** Wertet einen Ausdruck mit + - * / und Klammern aus (Punkt vor Strich); / muss aufgehen. */
  function evalExpr(src) {
    const tok = String(src).match(/\d+|[-+*/()]/g) || [];
    let i = 0;
    const peek = () => tok[i];
    function atom() {
      const t = tok[i++];
      if (t === '(') { const v = sum(); i++; return v; }
      return Number(t);
    }
    function prod() {
      let v = atom();
      while (peek() === '*' || peek() === '/') {
        const op = tok[i++];
        const r = atom();
        if (op === '*') v *= r;
        else { if (v % r !== 0) throw new Error('Division geht nicht auf: ' + src); v /= r; }
      }
      return v;
    }
    function sum() {
      let v = prod();
      while (peek() === '+' || peek() === '-') { const op = tok[i++]; const r = prod(); v = op === '+' ? v + r : v - r; }
      return v;
    }
    const v = sum();
    if (i !== tok.length) throw new Error('Ausdruck nicht vollständig gelesen: ' + src);
    return v;
  }
  D.evalExpr = evalExpr;

  /** Ausdruck für Kinder anzeigen: 3 + 4 · 5, Tausenderpunkte, echtes Minus. */
  function show(expr) {
    return String(expr).replace(/\d+|[-+*/()]/g, (t) => {
      if (/\d/.test(t)) return K.fmt(Number(t));
      if (t === '*') return ' · ';
      if (t === '/') return ' : ';
      if (t === '-') return ' − ';
      if (t === '+') return ' + ';
      return t;
    }).replace(/\( /g, '(').replace(/ \)/g, ')').replace(/\s+/g, ' ').trim();
  }
  D.show = show;

  /* ---------------- Zahlwort → Zahl (unabhängig von K.words) ---------------- */
  const ATOM = { null: 0, ein: 1, eins: 1, eine: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12,
    dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50,
    sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
  const ATOMS = Object.keys(ATOM).sort((a, b) => b.length - a.length);
  /** Bis 999: „zweihundertvierundfünfzig“ → 254 */
  function parse999(s) {
    let n = 0;
    const h = s.indexOf('hundert');
    if (h >= 0) { n += (ATOM[s.slice(0, h)] || 0) * 100; s = s.slice(h + 7); }
    if (!s) return n;
    const u = s.indexOf('und');
    if (u > 0 && ATOM[s.slice(0, u)] != null && ATOM[s.slice(u + 3)] != null) return n + ATOM[s.slice(0, u)] + ATOM[s.slice(u + 3)];
    if (ATOM[s] != null) return n + ATOM[s];
    for (const a of ATOMS) if (s === a) return n + ATOM[a];
    throw new Error('Zahlwort nicht lesbar: ' + s);
  }
  function parseWords(text) {
    let n = 0;
    let rest = String(text).trim();
    const m = rest.match(/^(.*?)\s*Million(?:en)?\s*(.*)$/);
    if (m) { n += parse999(m[1]) * 1000000; rest = m[2]; }
    const t = rest.indexOf('tausend');
    if (t >= 0) { n += parse999(rest.slice(0, t)) * 1000; rest = rest.slice(t + 7); }
    if (rest) n += parse999(rest);
    return n;
  }
  D.parseWords = parseWords;

  /* ---------------- Rundung auf Zeichenketten-Basis (unabhängig von Math.round) ---------------- */
  /** Rundet die nichtnegative ganze Zahl n auf die Einheit 10^pow (kaufmännisch: ab 5 auf). */
  function roundStr(n, pow) {
    const s = String(n);
    if (s.length <= pow) return pow === 0 ? n : (s.length === pow && s[0] >= '5' ? Math.pow(10, pow) : 0);
    const cut = s.length - pow;
    let head = s.slice(0, cut);
    const next = s[cut];
    let v = Number(head);
    if (next >= '5') v += 1;
    return v * Math.pow(10, pow);
  }
  const UNIT = { 10: 1, 100: 2, 1000: 3, 10000: 4, 100000: 5 };
  /** Überschlag: eine Zahl wird gerundet, wenn sie mehr Stellen hat als die Einheit (kleine Faktoren bleiben); u = 'auto': sinnvolle Einheit je Zahl. */
  function ueRound(n, u) {
    const unit = u === 'auto' ? (n >= 1000 ? 1000 : n >= 100 ? 100 : 10) : u;
    const pw = UNIT[unit];
    return String(n).length > pw ? roundStr(n, pw) : n;
  }
  const UNIT_WORD = { 10: 'Zehner', 100: 'Hunderter', 1000: 'Tausender', 10000: 'Zehntausender', 100000: 'Hunderttausender' };

  /* ---------------- Hilfen ---------------- */
  const nf = K.fmt;
  /** Zahl mit genau `d` Stellen (erste Ziffer ≠ 0). */
  const dig = (d) => ri(Math.pow(10, d - 1), Math.pow(10, d) - 1);
  const mkTask = (skill, lv, k, p, q, a, tip) => ({ skill, lv, k, p: Object.assign({ lv }, p), q, a, tip, key: skill });
  /** Zwei Faktoren aus 3 bis 9; in gut der Hälfte der Fälle ist einer mindestens 6 (die 2er- und 10er-Reihe ist Stoff der 2. Klasse, wackelig sind 6 bis 9). */
  const factors = () => { const f = [ri(3, 9), U.chance(0.5) ? ri(6, 9) : ri(3, 9)]; return U.chance(0.5) ? f : f.reverse(); };
  const ZEROS = (n, z) => n * Math.pow(10, z);

  /* ======================= Fertigkeiten ======================= */
  const SKILLS = [];
  const add = (s) => { SKILLS.push(s); return s; };

  /* ---- mal: Einmaleins ---- */
  add({
    id: 'mal', title: 'Einmaleins', icon: '✖️',
    levels: ['Reihen 2, 5, 10', 'Reihen 3 und 4', 'Das ganze Einmaleins', 'Umkehraufgaben (7 · □ = 56)', 'Zehner-Aufgaben (30 · 4)',
      'Zweistellig mal einstellig (14 · 6)', 'Hunderter-Aufgaben (300 · 4, 40 · 50)', 'Dreistellig mal einstellig (123 · 4)'],
    kinds: ['mul', 'gap'],
    gen(lv) {
      let a, b;
      if (lv === 1) { a = pick([2, 5, 10]); b = ri(1, 10); }
      else if (lv === 2) { a = pick([3, 4]); b = ri(1, 10); }
      else if (lv === 3) { [a, b] = factors(); }
      else if (lv === 4) { const [x, y] = factors(); return this.build(lv, 'gap', { a: x, c: x * y }); }
      else if (lv === 5) { a = ri(2, 9) * 10; b = ri(3, 9); }
      else if (lv === 6) { a = ri(12, 99); b = ri(3, 9); }
      else if (lv === 7) { a = pick([ri(2, 9) * 100, ri(2, 9) * 10]); b = a >= 100 ? ri(3, 9) : ri(2, 9) * 10; }
      else { a = ri(101, 999); b = ri(2, 6); }
      if (U.chance(0.5)) [a, b] = [b, a];
      return this.build(lv, 'mul', { a, b });
    },
    build(lv, k, p) {
      if (k === 'gap') return mkTask('mal', lv, k, p, `${nf(p.a)} · □ = ${nf(p.c)}`, p.c / p.a, `Umkehraufgabe: ${nf(p.c)} : ${nf(p.a)} = ? Frag dich: Wie oft passt ${nf(p.a)} in ${nf(p.c)}?`);
      const { a, b } = p;
      const big = Math.max(a, b), small = Math.min(a, b);
      let tip;
      if (big >= 100) { const h = Math.floor(big / 100) * 100, r = big - h; tip = r ? `Zerlege ${nf(big)} in ${nf(h)} + ${nf(r)}: rechne ${nf(h)} · ${nf(small)} und ${nf(r)} · ${nf(small)} getrennt, dann addiere.` : `Rechne ${nf(big / 100)} · ${nf(small)} und hänge zwei Nullen an.`; }
      else if (big >= 10 && big % 10) { const z = Math.floor(big / 10) * 10, e = big % 10; tip = `Zerlege ${big} in ${z} + ${e}: rechne ${z} · ${small} und ${e} · ${small} getrennt, dann addiere.`; }
      else if (big >= 10) tip = `Rechne das kleine Einmaleins ${nf(big / 10)} · ${nf(small)} und hänge die Null an (mal 10).`;
      else if (small === 10) tip = 'Mal 10: hänge einfach eine Null an die Zahl.';
      else if (small === 2) tip = 'Mal 2 ist das Doppelte: verdopple die Zahl.';
      else if (small === 5) tip = 'Mal 5: rechne erst mal 10 und halbiere dann. Oder zähle in Fünferschritten.';
      else tip = `Denk an die ${small}er-Reihe: zähle in ${small}er-Schritten (${small}, ${2 * small}, ${3 * small} …) bis zum ${big}. Schritt. Oder nutze eine Nachbaraufgabe und addiere oder subtrahiere ${small}.`;
      return mkTask('mal', lv, k, p, show(`${a}*${b}`), a * b, tip);
    },
    solve(t) {
      if (t.k === 'gap') { for (let x = 0; x <= 1000; x++) { let s = 0; for (let i = 0; i < x; i++) s += t.p.a; if (s === t.p.c) return x; } return NaN; }
      return evalExpr(`${t.p.a}*${t.p.b}`);
    },
  });

  /* ---- geteilt: Division ohne Rest ---- */
  add({
    id: 'geteilt', title: 'Teilen', icon: '➗',
    levels: ['Teilen durch 2, 5, 10', 'Teilen durch 3, 4 und 6', 'Das ganze Einmaleins rückwärts', 'Zehner teilen (240 : 6)', 'Dreistellig durch einstellig (156 : 6)',
      'Hunderter teilen (4 200 : 7)', 'Vierstellig durch einstellig (3 648 : 8)', 'Teilen durch Zehnerzahlen (3 600 : 40)'],
    kinds: ['div'],
    gen(lv) {
      let b, r, z = 1;
      if (lv === 1) { b = pick([2, 5, 10]); r = ri(1, 10); }
      else if (lv === 2) { b = pick([3, 4, 6]); r = ri(1, 10); }
      else if (lv === 3) { [b, r] = factors(); }
      else if (lv === 4) { [b, r] = factors(); z = 10; }
      else if (lv === 5) { b = ri(3, 9); r = ri(Math.ceil(100 / b), Math.floor(999 / b)); }
      else if (lv === 6) { b = ri(3, 9); r = ri(2, 9) * 10; z = 10; if (U.chance(0.5)) { r = ri(2, 9); z = 100; } }
      else if (lv === 7) { b = ri(3, 9); r = ri(Math.ceil(1000 / b), Math.floor(9999 / b)); }
      else { b = ri(2, 9) * 10; r = ri(25, 199); }
      return this.build(lv, 'div', { a: b * r * z, b });
    },
    build(lv, k, p) {
      const tip = p.b === 10 ? `Frag dich: Wie oft passt die 10 in die ${nf(p.a)}?` : p.b >= 10 ? `Streiche bei beiden Zahlen eine Null: ${nf(p.a / 10)} : ${nf(p.b / 10)}.` : p.a >= 100 && p.a % 10 === 0 && lv >= 4 && lv !== 5 && lv !== 7
        ? `Teile erst ohne die Nullen: ${nf(p.a / (p.a % 100 === 0 ? 100 : 10))} : ${p.b}, dann die Nullen wieder anhängen.` : `Frag dich: ${nf(p.b)} mal was ergibt ${nf(p.a)}? Das ist die Umkehraufgabe.`;
      return mkTask('geteilt', lv, k, p, show(`${p.a}/${p.b}`), p.a / p.b, tip);
    },
    solve(t) { let n = 0, rem = t.p.a; while (rem >= t.p.b) { rem -= t.p.b; n++; } return rem === 0 ? n : NaN; },
  });

  /* ---- rest: Division mit Rest ---- */
  add({
    id: 'rest', title: 'Teilen mit Rest', icon: '🍕',
    levels: ['Bis 30, durch 2 bis 4', 'Bis 50, durch 2 bis 6', 'Bis 60, durch 2 bis 9', 'Bis 100, durch 5 bis 9', 'Von 100 bis 200',
      'Von 200 bis 500', 'Von 500 bis 1 000', 'Vierstellig durch 6 bis 9'],
    kinds: ['rest'],
    gen(lv) {
      const R = [[2, 4, 7, 30], [2, 6, 11, 50], [2, 9, 13, 60], [5, 9, 31, 100], [3, 9, 100, 200], [3, 9, 200, 500], [4, 9, 500, 1000], [6, 9, 1000, 9999]][lv - 1];
      let a, b;
      for (let i = 0; i < 60; i++) { b = ri(R[0], R[1]); a = ri(R[2], R[3]); if (a % b !== 0) break; }
      if (a % b === 0) a += 1;
      return this.build(lv, 'rest', { a, b });
    },
    build(lv, k, p) {
      const q = Math.floor(p.a / p.b);
      return mkTask('rest', lv, k, p, show(`${p.a}/${p.b}`) + ' = ?   (mit Rest)', [q, p.a % p.b],
        `Suche das größte Vielfache von ${nf(p.b)}, das noch in ${nf(p.a)} passt (die ${nf(p.b)}er-Reihe). Der Rest ist das, was dann noch übrig bleibt – er ist immer kleiner als ${nf(p.b)}.${p.a >= 500 ? ' Schreibe ruhig auf Papier mit.' : ''}`);
    },
    solve(t) { let n = 0, rem = t.p.a; while (rem >= t.p.b) { rem -= t.p.b; n++; } return [n, rem]; },
  });

  /* ---- gesetze: Rechenvorteile und Rechengesetze ---- */
  add({
    id: 'gesetze', title: 'Rechentricks', icon: '🎩',
    levels: ['Vertauschen (3 + 9 + 7)', 'Punkt vor Strich (3 + 4 · 5)', 'Klammern zuerst', 'Verteilen (7 · 19)', 'Zusammenfassen zu 100 (25 + 38 + 75)',
      'Punkt vor Strich mit Minus', 'Günstig malnehmen (4 · 17 · 25)', 'Klammern und Punkt vor Strich gemischt'],
    kinds: ['vert', 'ps', 'kl', 'vtl', 'mal3', 'ps2', 'kl2'],
    gen(lv) {
      if (lv === 1) { const a = ri(1, 9), c = 10 - a, b = ri(2, 9); return this.build(lv, 'vert', { e: `${a}+${b}+${c}` }); }
      if (lv === 2) { const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9); return this.build(lv, 'ps', { e: U.chance(0.5) ? `${a}+${b}*${c}` : `${b}*${c}+${a}` }); }
      if (lv === 3) { const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9); return this.build(lv, 'kl', { e: U.chance(0.7) ? `(${a}+${b})*${c}` : `(${a * c}+${b * c})/${c}` }); }
      if (lv === 4) { const a = ri(6, 19), b = pick([9, 11, 19, 21, 29, 31, 99, 101]); return this.build(lv, 'vtl', { e: `${a}*${b}` }); }
      if (lv === 5) { const a = ri(11, 89), c = 100 - a, b = ri(11, 80); return this.build(lv, 'vert', { e: `${a}+${b}+${c}` }); }
      if (lv === 6) { const b = ri(3, 9), c = ri(3, 19), d = ri(2, 30), a = b * c + ri(5, 60); return this.build(lv, 'ps2', { e: U.chance(0.5) ? `${a}-${b}*${c}+${d}` : `${d}+${a}-${b}*${c}` }); }
      if (lv === 7) { const [x, y] = pick([[4, 25], [8, 125], [5, 20], [2, 50]]); const m = ri(13, 49); return this.build(lv, 'mal3', { e: U.chance(0.5) ? `${x}*${m}*${y}` : `${m}*${x}*${y}`, m, x, y }); }
      const b = ri(3, 9), c = ri(3, 9), d = ri(2, 9), e2 = ri(2, 20), a = b * c + ri(1, 60);
      return this.build(lv, 'kl2', { e: `(${a}-${b}*${c})*${d}+${e2}` });
    },
    build(lv, k, p) {
      const q = show(p.e);
      const val = evalExpr(p.e);
      let tip;
      if (k === 'vert') { const n = p.e.split('+').map(Number); tip = `Tausche die Reihenfolge: ${nf(n[0])} + ${nf(n[2])} = ${nf(n[0] + n[2])} ist ein runder Schritt. Dann noch ${nf(n[1])} dazu.`; }
      else if (k === 'ps') tip = 'Punktrechnung geht vor Strichrechnung: erst das Malnehmen, dann das Plus.';
      else if (k === 'kl') tip = 'Was in der Klammer steht, rechnest du zuerst. Danach der Rest.';
      else if (k === 'vtl') { const [a, b] = p.e.split('*').map(Number); const r = Math.round(b / 10) * 10; tip = `Runde ${b} auf ${r} und gleiche aus: ${a} · ${r} ${b < r ? '−' : '+'} ${a} · ${Math.abs(r - b)}.`; }
      else if (k === 'mal3') tip = `Multipliziere zuerst ${nf(p.x)} · ${nf(p.y)} = ${nf(p.x * p.y)}, das ist eine runde Zahl. Dann mal ${nf(p.m)}.`;
      else if (k === 'ps2') tip = 'Erst das Malnehmen, dann von links nach rechts plus und minus.';
      else tip = 'Zuerst die Klammer: darin gilt auch Punkt vor Strich. Dann mal, dann plus.';
      return mkTask('gesetze', lv, k, p, q, val, tip);
    },
    solve(t) { return evalExpr(t.p.e); },
  });

  /* ---- runden: Runden und Überschlag ---- */
  add({
    id: 'runden', title: 'Runden und Überschlag', icon: '🎯',
    levels: ['Auf Zehner runden (47)', 'Dreistellig auf Zehner runden', 'Auf Hunderter runden', 'Vierstellig auf Hunderter oder Tausender',
      'Überschlag Plus und Minus (Hunderter)', 'Überschlag Malnehmen (387 · 6)', 'Große Zahlen runden (bis 999 999)', 'Überschlag mit zwei großen Zahlen (387 · 42)'],
    kinds: ['round', 'ue'],
    gen(lv) {
      if (lv === 1) return this.build(lv, 'round', { n: ri(11, 99), u: 10 });
      if (lv === 2) return this.build(lv, 'round', { n: ri(101, 999), u: 10 });
      if (lv === 3) return this.build(lv, 'round', { n: ri(101, 999), u: 100 });
      if (lv === 4) return this.build(lv, 'round', { n: ri(1001, 9999), u: pick([100, 1000]) });
      if (lv === 5) {
        const plus = U.chance(0.5);
        let a, b;
        for (let i = 0; i < 80; i++) { a = ri(120, 899); b = ri(120, 800); if (plus || Math.abs(ueRound(a, 100) - ueRound(b, 100)) >= 100) break; } // Überschlag-Minus nie 0
        if (!plus && Math.abs(ueRound(a, 100) - ueRound(b, 100)) < 100) { a = 850; b = 320; }
        return this.build(lv, 'ue', { e: plus ? `${a}+${b}` : `${Math.max(a, b)}-${Math.min(a, b)}`, u: 100 });
      }
      if (lv === 6) return this.build(lv, 'ue', { e: `${ri(101, 999)}*${ri(3, 9)}`, u: 100 });
      if (lv === 7) { const u = pick([1000, 10000, 100000]); return this.build(lv, 'round', { n: u === 100000 ? ri(50000, 999999) : ri(10001, 999999), u }); } // nie „auf 0 runden“
      return this.build(lv, 'ue', { e: U.chance(0.7) ? `${ri(101, 999)}*${ri(11, 99)}` : `${ri(2001, 9999)}+${ri(1001, 9999)}`, u: 'auto' });
    },
    build(lv, k, p) {
      if (k === 'round') {
        const w = UNIT_WORD[p.u];
        const n = p.n, d = Math.floor(n / p.u) % 10 === undefined ? 0 : String(n)[String(n).length - UNIT[p.u]];
        return mkTask('runden', lv, k, p, `Runde ${nf(n)} auf ${w}.`, roundStr(n, UNIT[p.u]),
          `Schau auf die Ziffer rechts von der ${w}-Stelle: ${d}. Ab 5 wird aufgerundet, bei 0 bis 4 abgerundet.`);
      }
      const nums = p.e.match(/\d+/g).map(Number);
      const rs = nums.map((n) => ueRound(n, p.u));
      const op = p.e.includes('*') ? '*' : p.e.includes('+') ? '+' : '-';
      const val = evalExpr(`${rs[0]}${op}${rs[1]}`);
      const what = p.u === 'auto' ? 'jede Zahl sinnvoll runden' : 'große Zahlen auf ' + UNIT_WORD[p.u] + ' runden';
      return mkTask('runden', lv, k, p, `Überschlag: ${show(p.e)} ≈ ?   (${what})`, val,
        `Runde zuerst: ${nf(rs[0])} ${op === '*' ? '·' : op === '+' ? '+' : '−'} ${nf(rs[1])}. Dann rechne mit den runden Zahlen.`);
    },
    solve(t) {
      if (t.k === 'round') return roundStr(t.p.n, UNIT[t.p.u]);
      const nums = t.p.e.match(/\d+/g).map(Number);
      const rs = nums.map((n) => ueRound(n, t.p.u));
      return evalExpr(`${rs[0]}${t.p.e.includes('*') ? '*' : t.p.e.includes('+') ? '+' : '-'}${rs[1]}`);
    },
  });

  /* ---- stellen: Stellenwerte ---- */
  add({
    id: 'stellen', title: 'Stellenwerte', icon: '🏛️',
    levels: ['Nachbar-Zehner', 'Nachbar-Hunderter', 'Wie viele Hunderter?', 'Zahl aus T, H, Z, E zusammensetzen', 'Mehr und weniger (10, 100, 1 000)',
      'Fünfstellige Zahlen zusammensetzen', 'Wert einer Ziffer (372 481)', 'Wert einer Ziffer bis zur Million'],
    kinds: ['nb', 'anz', 'zerl', 'plus', 'wert'],
    gen(lv) {
      if (lv === 1) return this.build(lv, 'nb', { n: ri(11, 989), u: 10, up: ri(0, 1) });
      if (lv === 2) return this.build(lv, 'nb', { n: ri(101, 9899), u: 100, up: ri(0, 1) });
      if (lv === 3) return this.build(lv, 'anz', { n: ri(1001, 19999), u: 100 });
      if (lv === 4) return this.build(lv, 'zerl', { d: [ri(1, 9), ri(0, 9), ri(0, 9), ri(0, 9)] });
      if (lv === 5) { const u = pick([10, 100, 1000]); const n = ri(1200, 8800); return this.build(lv, 'plus', { n, u, s: ri(0, 1) }); }
      if (lv === 6) return this.build(lv, 'zerl', { d: [ri(1, 9), ri(0, 9), ri(0, 9), ri(0, 9), ri(0, 9)] });
      const len = lv === 7 ? 6 : 7;
      let n, pos, c;
      for (let i = 0; i < 80; i++) {
        n = dig(len); pos = ri(0, len - 1); c = String(n)[pos];
        if (c !== '0' && String(n).split(c).length === 2) break;
      }
      if (c === '0' || String(n).split(c).length !== 2) { n = 372481; pos = 1; }
      return this.build(lv, 'wert', { n, pos });
    },
    build(lv, k, p) {
      if (k === 'nb') {
        const w = UNIT_WORD[p.u];
        return mkTask('stellen', lv, k, p, `Welcher ${w} kommt ${p.up ? 'direkt nach' : 'direkt vor'} ${nf(p.n)}?`, p.up ? (Math.floor(p.n / p.u) + 1) * p.u : (Math.ceil(p.n / p.u) - 1) * p.u,
          `Die Zahlen mit ${w}-Schritten sind ${nf(Math.floor(p.n / p.u) * p.u)}, ${nf((Math.floor(p.n / p.u) + 1) * p.u)} … Ist ${nf(p.n)} schon einer? Dann zählt der nächste.`);
      }
      if (k === 'anz') return mkTask('stellen', lv, k, p, `Wie viele ganze Hunderter stecken in ${nf(p.n)}?`, Math.floor(p.n / 100), `Streiche die letzten zwei Ziffern: ${nf(p.n)} hat ${Math.floor(p.n / 100)} Hunderter und einen Rest.`);
      if (k === 'zerl') {
        const names = p.d.length === 4 ? ['T', 'H', 'Z', 'E'] : ['ZT', 'T', 'H', 'Z', 'E'];
        const q = p.d.map((x, i) => `${x} ${names[i]}`).join(' + ') + ' = ?';
        return mkTask('stellen', lv, k, p, q, Number(p.d.join('')), `T heißt Tausender, H Hunderter, Z Zehner, E Einer${p.d.length === 5 ? ', ZT Zehntausender' : ''}. Schreibe die Ziffern nebeneinander, eine leere Stelle wird zur 0.`);
      }
      if (k === 'plus') return mkTask('stellen', lv, k, p, `${nf(p.u)} ${p.s ? 'mehr' : 'weniger'} als ${nf(p.n)}`, p.s ? p.n + p.u : p.n - p.u, `Nur die ${UNIT_WORD[p.u]}-Stelle ändert sich${p.u < 1000 ? ', beim Überschreiten einer Stelle ändert sich auch die nächste' : ''}.`);
      const s = String(p.n), digit = Number(s[p.pos]);
      return mkTask('stellen', lv, k, p, `Welchen Wert hat die ${digit} in ${nf(p.n)}?`, digit * Math.pow(10, s.length - 1 - p.pos),
        `Zähle von rechts: Einer, Zehner, Hunderter, Tausender … Die ${digit} steht an der Stelle von ${nf(Math.pow(10, s.length - 1 - p.pos))}.`);
    },
    solve(t) {
      const p = t.p;
      if (t.k === 'nb') { let m = 0; while (m <= p.n) m += p.u; return p.up ? m : (m - p.u === p.n ? m - 2 * p.u : m - p.u); }
      if (t.k === 'anz') { let c = 0, rest = p.n; while (rest >= 100) { rest -= 100; c++; } return c; }
      if (t.k === 'zerl') return Number(p.d.map(String).join(''));
      if (t.k === 'plus') return p.s ? p.n + p.u : p.n - p.u;
      const s = String(p.n);
      return Number(s[p.pos] + '0'.repeat(s.length - 1 - p.pos));
    },
  });

  /* ---- million: Zahlenraum bis 1 Million ---- */
  add({
    id: 'million', title: 'Zahlenraum bis 1 Million', icon: '💎',
    levels: ['Nachbarzahlen bis 1 000', 'Zahlwort → Zahl (bis 10 000)', 'Plus und minus 100 und 1 000', 'Zahlwort → Zahl (bis 100 000)', 'Plus und minus 1 000 und 10 000',
      'Zahlwort → Zahl (bis 999 999)', 'Doppeltes und Hälfte', 'Wie viel fehlt bis zur Million?'],
    kinds: ['nbr', 'words', 'pm', 'dh', 'fehlt'],
    gen(lv) {
      if (lv === 1) return this.build(lv, 'nbr', { n: ri(2, 998), s: ri(0, 1) });
      if (lv === 2) return this.build(lv, 'words', { n: ri(1001, 9999) });
      if (lv === 3) return this.build(lv, 'pm', { n: ri(1500, 8500), u: pick([100, 1000]), s: ri(0, 1) });
      if (lv === 4) return this.build(lv, 'words', { n: ri(10001, 99999) });
      if (lv === 5) return this.build(lv, 'pm', { n: ri(15000, 85000), u: pick([1000, 10000]), s: ri(0, 1) });
      if (lv === 6) return this.build(lv, 'words', { n: ri(100001, 999999) });
      if (lv === 7) { const h = ri(11, 249) * 1000; return U.chance(0.5) ? this.build(lv, 'dh', { n: h, d: 1 }) : this.build(lv, 'dh', { n: 2 * h, d: 0 }); }
      return this.build(lv, 'fehlt', { n: ri(101, 999) * 1000 + (U.chance(0.5) ? ri(1, 9) * 100 : 0) });
    },
    build(lv, k, p) {
      if (k === 'nbr') return mkTask('million', lv, k, p, `Welche Zahl kommt direkt ${p.s ? 'nach' : 'vor'} ${nf(p.n)}?`, p.s ? p.n + 1 : p.n - 1, `${p.s ? 'Der Nachfolger' : 'Der Vorgänger'} ist die Zahl, die beim Zählen direkt ${p.s ? 'nach' : 'vor'} ${nf(p.n)} kommt: ${p.s ? 'plus' : 'minus'} 1.`);
      if (k === 'words') return mkTask('million', lv, k, p, `Schreibe als Zahl: ${K.words(p.n)}`, p.n, 'Lies das Wort Stück für Stück: erst die Tausender, dann Hunderter, Zehner und Einer. Aus „…tausend“ wird die Zahl vor dem Punkt.');
      if (k === 'pm') return mkTask('million', lv, k, p, `${nf(p.u)} ${p.s ? 'mehr' : 'weniger'} als ${nf(p.n)}`, p.s ? p.n + p.u : p.n - p.u, `Verändere nur die passende Stelle: bei ${nf(p.u)} ${p.s ? 'mehr' : 'weniger'} wird die ${UNIT_WORD[p.u]}-Ziffer um 1 ${p.s ? 'größer' : 'kleiner'}.`);
      if (k === 'dh') return mkTask('million', lv, k, p, p.d ? `Das Doppelte von ${nf(p.n)}` : `Die Hälfte von ${nf(p.n)}`, p.d ? p.n * 2 : p.n / 2, p.d ? 'Verdopple erst die Tausender, dann den Rest.' : 'Halbiere erst die Tausender, dann den Rest. Gerade Zahlen gehen immer auf.');
      return mkTask('million', lv, k, p, `Wie viel fehlt von ${nf(p.n)} bis 1.000.000?`, 1000000 - p.n, 'Ergänze Schritt für Schritt auf die nächste runde Zahl, zum Schluss bis zur Million. Oder: 1.000.000 minus die Zahl.');
    },
    solve(t) {
      const p = t.p;
      if (t.k === 'nbr') return p.s ? p.n + 1 : p.n - 1;
      if (t.k === 'words') return parseWords(K.words(p.n));
      if (t.k === 'pm') return evalExpr(`${p.n}${p.s ? '+' : '-'}${p.u}`);
      if (t.k === 'dh') return p.d ? evalExpr(`${p.n}*2`) : evalExpr(`${p.n}/2`);
      let x = p.n, c = 0;
      while (x < 1000000) { x += 100; c += 100; } // n ist ein Vielfaches von 100: in Hunderterschritten bis zur Million zählen
      return c;
    },
  });

  /* ---- plusminus: Addieren und Subtrahieren im Kopf ---- */
  add({
    id: 'plusminus', title: 'Plus und Minus im Kopf', icon: '➕',
    levels: ['Zweistellig plus/minus Zehner (47 + 30)', 'Zweistellig mit Übergang (36 + 25)', 'Hunderter und Zehner (350 + 270)', 'Dreistellig plus/minus dreistellig',
      'Tausender und Hunderter (4 500 + 3 800)', 'Vierstellig plus/minus vierstellig', 'Ergänzen auf 10 000 und große Runde Zahlen', 'Sechsstellig im Kopf (350 000 + 275 000)'],
    kinds: ['pm'],
    gen(lv) {
      let a, b;
      const sub = U.chance(0.5);
      if (lv === 1) { // plus oder minus ganze Zehner (kein Übergang über 100, Ergebnis nicht negativ)
        b = ri(1, 8) * 10;
        if (sub) { a = ri(b + 1, 99); return this.build(lv, 'pm', { e: `${a}-${b}` }); }
        a = ri(11, 99 - b);
        return this.build(lv, 'pm', { e: `${a}+${b}` });
      }
      if (lv === 2) { // mit Zehnerübergang: Einer ergeben zusammen mehr als 9 (plus) bzw. der Einer des Minuenden ist zu klein (minus)
        for (let i = 0; i < 200; i++) {
          if (sub) { a = ri(31, 99); b = ri(11, a - 1); if (a % 10 < b % 10) break; } else { a = ri(26, 89); b = ri(11, 69); if (a % 10 + b % 10 >= 10) break; }
        }
        if (sub && !(a % 10 < b % 10)) { a = 72; b = 38; }
        if (!sub && !(a % 10 + b % 10 >= 10)) { a = 36; b = 25; }
        return this.build(lv, 'pm', { e: sub ? `${a}-${b}` : `${a}+${b}` });
      }
      if (lv === 3) { a = ri(1, 9) * 100 + ri(0, 9) * 10; b = ri(1, 8) * 100 + ri(0, 9) * 10; }
      else if (lv === 4) { a = ri(201, 899); b = ri(101, 698); }
      else if (lv === 5) { a = ri(2, 8) * 1000 + ri(0, 9) * 100; b = ri(1, 7) * 1000 + ri(0, 9) * 100; }
      else if (lv === 6) { a = ri(2001, 6999); b = ri(1001, 2999); }
      else if (lv === 7) {
        if (U.chance(0.5)) return this.build(lv, 'pm', { e: `10000-${ri(1, 9) * 1000 + ri(0, 9) * 100 + ri(0, 9) * 10}` });
        a = ri(10, 50) * 1000; b = ri(10, 40) * 1000;
      } else {
        if (U.chance(0.3)) return this.build(lv, 'pm', { e: `1000000-${ri(11, 99) * 10000 + ri(0, 9) * 1000}` });
        a = ri(120, 600) * 1000 + ri(0, 9) * 100; b = ri(120, 380) * 1000 + ri(0, 9) * 100;
      }
      const hi = Math.max(a, b), lo = Math.min(a, b);
      return this.build(lv, 'pm', { e: sub ? `${hi}-${lo}` : `${a}+${b}` });
    },
    build(lv, k, p) {
      const [a, b] = p.e.match(/\d+/g).map(Number);
      const plus = p.e.includes('+');
      // Zerlegung nach der höchsten Stelle von b (zum Beispiel 70 + 3), ohne das Ergebnis zu verraten
      const mag = Math.pow(10, String(b).length - 1), hi = Math.floor(b / mag) * mag, lo = b - hi;
      const split = lo ? `Zerlege ${nf(b)} in ${nf(hi)} + ${nf(lo)}` : `${nf(b)} ist eine runde Zahl`;
      const tip = plus ? `${split}: erst ${nf(hi)} dazu${lo ? `, dann ${nf(lo)}` : ''}. Oder runde auf und gleiche aus.`
        : `${split}: erst ${nf(hi)} abziehen${lo ? `, dann ${nf(lo)}` : ''}. Oder zähle vom kleineren Wert zum größeren hoch (ergänzen).`;
      return mkTask('plusminus', lv, k, p, show(p.e), evalExpr(p.e), tip);
    },
    solve(t) { return evalExpr(t.p.e); },
  });

  /* ---------------- Schnittstelle ---------------- */
  D.SKILLS = SKILLS;
  D.byId = (id) => SKILLS.find((s) => s.id === id);
  D.ids = SKILLS.map((s) => s.id);
  /** Neue Aufgabe der Fertigkeit auf Stufe lv (1..8). */
  D.gen = (id, lv) => D.byId(id).gen(U.clamp(Math.round(lv), 1, 8));
  /** Aufgabe aus Art + Parametern (Wiederholung): { k, p } wie in K.report gespeichert. */
  D.build = (id, k, p) => D.byId(id).build(U.clamp(Math.round((p && p.lv) || 1), 1, 8), k, p);
  /** Unabhängig nachgerechnete Lösung einer Aufgabe. */
  D.solve = (t) => D.byId(t.skill).solve(t);
  /** Prüft Antwort(en) des Kindes (Zahlen) gegen die Aufgabe. */
  D.check = (t, nums) => { const a = Array.isArray(t.a) ? t.a : [t.a]; return nums.length === a.length && a.every((x, i) => x === nums[i]); };
  /** Schwierigkeitsmaß für Tests: Ziffern aller Operanden und des Ergebnisses + 3 je Mal/Geteilt + 1 je Plus/Minus (Klammern +1). */
  D.metric = (t) => {
    const p = t.p || {};
    let e = typeof p.e === 'string' ? p.e : '';
    if (!e) {
      if (t.k === 'mul') e = `${p.a}*${p.b}`;
      else if (t.k === 'gap') e = `${p.a}*${p.c}`;
      else if (t.k === 'div' || t.k === 'rest') e = `${p.a}/${p.b}`;
      else if (t.k === 'round' || t.k === 'nbr' || t.k === 'words' || t.k === 'nb' || t.k === 'anz' || t.k === 'wert') e = String(p.n);
      else if (t.k === 'zerl') e = p.d.join('');
      else if (t.k === 'pm' || t.k === 'plus') e = `${p.n}+0`;
      else if (t.k === 'dh') e = `${p.n}*2`;
      else if (t.k === 'fehlt') e = `1000000-${p.n}`;
    }
    const nums = e.match(/\d+/g) || [];
    const ans = Array.isArray(t.a) ? t.a : [t.a];
    let m = nums.concat(ans).reduce((s, n) => s + String(Math.abs(Number(n))).length, 0);
    m += 3 * (e.match(/[*/]/g) || []).length + (e.match(/[+-]/g) || []).length + (e.match(/\(/g) || []).length;
    return m;
  };
  /** Erzeugt n Aufgaben je Stufe (für Lint und Tests). */
  D.sample = (id, lv, n) => Array.from({ length: n }, () => D.gen(id, lv));
})();
