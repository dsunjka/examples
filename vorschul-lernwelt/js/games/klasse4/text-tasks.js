/* ==========================================================================
   Rechen-Reporter – Aufgaben-Erzeuger (Mathe 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, „Sachrechnen“ und „Problemlösen“).
   Reine Logik ohne Oberfläche: LT.k4.tx = { SKILLS, byId, ids, gen, build, check, solve, verify, lint, metric, chartSvg, tableHtml … }.
   Daten (Szenen, Diagramm-Themen, Preislisten, Tabellen) stehen in text-szenen.js.

   Sechs Fertigkeiten mit je acht Stufen (Schlüssel mit Präfix „tx“, sie kollidieren mit keiner anderen Fertigkeit):
     txfrage     Welche Frage passt zu den Angaben? (genau eine der Fragen lässt sich beantworten)
     txrechnung  Welche Rechnung passt? Überschlag. Rechenwege vergleichen
     txangabe    Welche Angabe wird nicht gebraucht, welche fehlt? Aufgaben mit Ablenkern lösen
     txdiagramm  Säulen-, Balken-, Strich- und Bilddiagramme, Preislisten und Tabellen lesen und damit rechnen
     txschritt   Zweischrittige Sachaufgaben
     txmehr      Aufgaben mit drei und mehr Schritten, mit Rest („mindestens“, „ganz voll“, „übrig“), Verteilen

   Eine Aufgabe ist reine Daten (JSON): { skill, lv, key, k (Art), p ({ lv, t: Inhalt } – vollständig, daraus lässt sie sich wieder aufbauen),
   ui (pad = Zahlenblock mit einem Feld, choice = Auswahl), q (der ganze Text, flach), intro, lines (je eine Angabe pro Zeile), ask,
   a (pad: [Zahl als Text]; choice: der Text der richtigen Option), opts, fields (Beschriftung = Einheit), tip, way (Rechenweg), show,
   plan (Rechenplan über die Zahlen im Text, siehe unten), fig (Diagramm/Tabelle), sc/r/vars/have (Szene, Ziel, Zahlen, gezeigte Angaben) }.

   ANTWORT-FORMATE (eindeutig): Zahlenblock mit EINEM Feld, nur ganze Zahlen ≥ 1, das Feld trägt die Einheit; Auswahl: genau EINE Option ist richtig.

   UNABHÄNGIGER LÖSER (Abschnitt „Löser“): rechnet nur aus dem, was das Kind sieht (Text, Optionen, Diagramm-Daten), mit BigInt und
   Brüchen (nie Gleitkomma). Er teilt keinen Code mit dem Erzeuger (anderer Weg: Text → Zahlen → Rechnen statt Zahlen → Text):
     • Pad-Aufgaben: der RECHENPLAN verweist auf die Zahlen im Text (Zahl Nr. i), der Löser liest sie aus dem Text und rechnet (ganz, > 0).
     • Rechnung wählen: jede Option wird als Ausdruck gelesen (Punkt vor Strich, Klammern) und mit Brüchen ausgewertet.
     • Frage wählen / Angabe nicht gebraucht / Angabe fehlt: Löser prüft über den Abhängigkeitsgraphen der Szene.
     • Diagramme: der Löser liest Namen und Rechenart aus dem Fragetext und rechnet mit den Daten.
   Dass der Plan die Frage wirklich beantwortet, sichern handgerechnete Beispiele und die Szenen-Prüfung (Tests).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const X = K.tx;
  const ri = U.randInt;
  const pick = U.pick;
  const chance = U.chance;
  const shuffle = U.shuffle;
  const sample = U.sample;
  const nf = K.fmt;
  const MINUS = '−';
  const SC = {};
  X.SCENES.forEach((s) => { SC[s.id] = s; });
  X.scene = (id) => SC[id];

  /* ======================= Rechenbäume (Erzeuger-Seite, Zahlen < 2^53) ======================= */
  const isLeaf = (t) => typeof t === 'string';
  function leaves(t, out) { out = out || []; if (isLeaf(t)) out.push(t); else { leaves(t[1], out); leaves(t[2], out); } return out; }
  const uleaves = (t) => Array.from(new Set(leaves(t)));
  const opsOf = (t) => (isLeaf(t) ? 0 : 1 + opsOf(t[1]) + opsOf(t[2]));
  const hasOp = (t, ops) => !isLeaf(t) && (ops.indexOf(t[0]) >= 0 || hasOp(t[1], ops) || hasOp(t[2], ops));
  const restOp = (t) => hasOp(t, ['div', 'mod', 'ceil']);
  const plain = (t) => !hasOp(t, ['div', 'mod', 'ceil', '/']);
  /** Wert eines Baums; null, wenn ein Zwischenergebnis keine ganze Zahl ≥ 1 ist (kein Rest bei „/“) */
  function ev(t, val) {
    if (isLeaf(t)) { const x = val[t]; return Number.isInteger(x) && x >= 1 ? x : null; }
    const a = ev(t[1], val), b = ev(t[2], val);
    if (a === null || b === null) return null;
    let r;
    switch (t[0]) {
      case '+': r = a + b; break;
      case '-': r = a - b; break;
      case '*': r = a * b; break;
      case '/': r = a % b === 0 ? a / b : null; break;
      case 'div': r = Math.floor(a / b); break;
      case 'mod': r = a % b; break;
      case 'ceil': r = Math.ceil(a / b); break;
      default: return null;
    }
    return Number.isInteger(r) && r >= 1 && r < 1e8 ? r : null;
  }
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const OPS = { '+': ['+', 1], '-': [MINUS, 1], '*': ['·', 2], '/': [':', 2] };
  /** Baum → Rechenausdruck mit Klammern, wo sie nötig sind (leafText: Id → Text) */
  function render(t, lf) {
    if (isLeaf(t)) return lf(t);
    const [sym, pr] = OPS[t[0]];
    const side = (c, right) => {
      const s = render(c, lf);
      if (isLeaf(c)) return s;
      const cp = OPS[c[0]][1];
      return cp < pr || (right && cp === pr && (t[0] === '-' || t[0] === '/')) ? '(' + s + ')' : s;
    };
    return side(t[1], false) + ' ' + sym + ' ' + side(t[2], true);
  }

  /* ======================= Szenen: Werte, Ziele, Texte ======================= */
  /** Wert eines Ziels; alle Rechenwege müssen gleich sein, sonst null */
  function valueOf(sc, v, tid) {
    const T = sc.T[tid];
    let r = null;
    for (const d of T.a) {
      const x = ev(d, v);
      if (x === null) return null;
      if (r === null) r = x; else if (x !== r) return null;
    }
    return r;
  }
  X.valueOf = valueOf;
  /** Ziele (mit Rechenweg d), die für v und die Bedingung f(d, T, wert) in Frage kommen */
  function cands(sc, v, f) {
    const out = [];
    Object.keys(sc.T).forEach((tid) => {
      const T = sc.T[tid];
      if (T.need && !T.need(v)) return;
      const val = valueOf(sc, v, tid);
      if (val === null || val > 99999) return;
      T.a.forEach((d) => {
        const lv = leaves(d);
        if (T.eq && lv.indexOf(T.eq) >= 0) return;
        if (sc.X.some((pr) => lv.indexOf(pr[0]) >= 0 && lv.indexOf(pr[1]) >= 0)) return;
        if (f(d, T, val)) out.push({ tid, T, d, val });
      });
    });
    return out;
  }
  /** Sätze der Szene: Kernangaben in fester Reihenfolge, Ablenker an zufälligen Stellen dazwischen */
  function story(sc, v, core, deco) {
    const lines = [], ids = [];
    sc.order.filter((id) => core.indexOf(id) >= 0).forEach((id) => { lines.push(sc.F[id].t(v)); ids.push(id); });
    deco.forEach((id) => { const pos = ri(0, lines.length); lines.splice(pos, 0, sc.D[id].t(v)); ids.splice(pos, 0, id); });
    return { lines, ids };
  }
  /** Baum über Fakt-Ids → Plan über Zahl Nr. i im Text */
  function planOf(d, ids) { const m = (t) => (isLeaf(t) ? ['n', ids.indexOf(t)] : [t[0], m(t[1]), m(t[2])]); return m(d); }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const flat = (parts) => parts.filter((x) => x).join(' ');
  const labelOf = (sc, v, id) => cap((sc.F[id] || sc.D[id]).l(v));
  /** wie sc.gen, aber robust */
  function newVars(sc, lv) { try { return sc.gen(lv); } catch (e) { return null; } }

  /* ======================= Rechenweg (Anzeige) und Plan-Auswertung mit BigInt ======================= */
  const hasBig = typeof BigInt === 'function';
  const B = (x) => BigInt(x);
  const NUMRE = '\\d{1,3}(?:\\.\\d{3})+|\\d+';
  const numsOf = (s) => (String(s).match(new RegExp(NUMRE, 'g')) || []).map((x) => B(x.replace(/\./g, '')));
  const bf = (x) => nf(Number(x));
  function evalPlan(p, nums) {
    if (p[0] === 'n') { const x = nums[p[1]]; if (x === undefined) throw new Error('Zahl Nr. ' + p[1] + ' fehlt im Text'); return x; }
    const a = evalPlan(p[1], nums), b = evalPlan(p[2], nums);
    let r;
    switch (p[0]) {
      case '+': r = a + b; break;
      case '-': r = a - b; break;
      case '*': r = a * b; break;
      case '/': if (a % b !== B(0)) throw new Error('Division geht nicht auf'); r = a / b; break;
      case 'div': r = a / b; break;
      case 'mod': r = a % b; break;
      case 'ceil': r = (a + b - B(1)) / b; break;
      default: throw new Error('Rechenart ' + p[0]);
    }
    if (r < B(1)) throw new Error('Zwischenergebnis kleiner als 1');
    return r;
  }
  /** Rechenzeilen für die Lösungsanzeige, aus Plan und den Zahlen des Textes */
  function wayOf(p, nums) {
    const lines = [];
    const go = (q) => {
      if (q[0] === 'n') return nums[q[1]];
      const a = go(q[1]), b = go(q[2]);
      let r, s;
      const A = bf(a), Bb = bf(b);
      switch (q[0]) {
        case '+': r = a + b; s = `${A} + ${Bb} = ${bf(r)}`; break;
        case '-': r = a - b; s = `${A} ${MINUS} ${Bb} = ${bf(r)}`; break;
        case '*': r = a * b; s = `${A} · ${Bb} = ${bf(r)}`; break;
        case '/': r = a / b; s = `${A} : ${Bb} = ${bf(r)}`; break;
        case 'div': r = a / b; s = a % b === B(0) ? `${A} : ${Bb} = ${bf(r)}` : `${A} : ${Bb} = ${bf(r)} Rest ${bf(a % b)}`; break;
        case 'mod': r = a % b; s = `${A} : ${Bb} = ${bf(a / b)} Rest ${bf(r)}, gesucht ist der Rest`; break;
        case 'ceil': r = (a + b - B(1)) / b; s = a % b === B(0) ? `${A} : ${Bb} = ${bf(r)}` : `${A} : ${Bb} = ${bf(a / b)} Rest ${bf(a % b)}, also ${bf(r)}`; break;
        default: throw new Error('Rechenart');
      }
      lines.push(s);
      return r;
    };
    const res = go(p);
    return { lines, res };
  }

  /* ======================= Rechnungen als Text: Lesen mit Brüchen (Löser) ======================= */
  const gcd = (a, b) => { a = a < B(0) ? -a : a; b = b < B(0) ? -b : b; while (b !== B(0)) { const t = a % b; a = b; b = t; } return a; };
  const frac = (n, d) => { if (d === B(0)) throw new Error('Division durch 0'); if (d < B(0)) { n = -n; d = -d; } const g = gcd(n, d) || B(1); return { n: n / g, d: d / g }; };
  const fAdd = (x, y) => frac(x.n * y.d + y.n * x.d, x.d * y.d);
  const fSub = (x, y) => frac(x.n * y.d - y.n * x.d, x.d * y.d);
  const fMul = (x, y) => frac(x.n * y.n, x.d * y.d);
  const fDiv = (x, y) => frac(x.n * y.d, x.d * y.n);
  /** Ausdruck wie „(12 · 4) + 6“ lesen (+ − · :, Klammern, Punkt vor Strich) und auswerten → { v: Bruch, used: [Zahlen] } */
  function parseExpr(src) {
    const re = new RegExp('\\s*(' + NUMRE + '|[+' + MINUS + '·:()])', 'g');
    const toks = [];
    let m, end = 0;
    while ((m = re.exec(src)) !== null) { if (m.index !== end) throw new Error('Zeichen im Ausdruck: ' + src); toks.push(m[1]); end = re.lastIndex; }
    if (end !== src.replace(/\s+$/, '').length) throw new Error('Ausdruck nicht ganz gelesen: ' + src);
    let i = 0;
    const used = [];
    const num = () => {
      const t = toks[i++];
      if (t === '(') { const v = expr(); if (toks[i++] !== ')') throw new Error('Klammer'); return v; }
      if (t === undefined || !/^\d/.test(t)) throw new Error('Zahl erwartet: ' + src);
      const x = B(t.replace(/\./g, ''));
      used.push(x);
      return frac(x, B(1));
    };
    const term = () => { let v = num(); while (toks[i] === '·' || toks[i] === ':') { const o = toks[i++]; const w = num(); v = o === '·' ? fMul(v, w) : fDiv(v, w); } return v; };
    function expr() { let v = term(); while (toks[i] === '+' || toks[i] === MINUS) { const o = toks[i++]; const w = term(); v = o === '+' ? fAdd(v, w) : fSub(v, w); } return v; }
    const v = expr();
    if (i !== toks.length) throw new Error('Rest im Ausdruck: ' + src);
    return { v, used };
  }
  X.parseExpr = parseExpr;
  const isPosInt = (f) => f.d === B(1) && f.n >= B(1);
  const fEq = (x, y) => x.n === y.n && x.d === y.d;

  /* ======================= Aufbau einer Aufgabe ======================= */
  const PAYLOAD_KEYS = ['k', 'ui', 'q', 'intro', 'lines', 'ask', 'note', 'ways', 'a', 'opts', 'fields', 'comma', 'tip', 'way', 'show', 'plan', 'fig', 'qt', 'sc', 'r', 'vars', 'have', 'nd', 'why'];
  function finish(skill, lv, payload) {
    const t = { skill, lv, key: skill };
    const content = {};
    PAYLOAD_KEYS.forEach((k) => { if (payload[k] !== undefined && payload[k] !== null) content[k] = payload[k]; });
    t.k = content.k;
    t.p = { lv, t: content };
    Object.assign(t, JSON.parse(JSON.stringify(content)));
    return t;
  }
  /** Aufgabe wieder aufbauen: p ist vollständig (Wiederholung von gestern) */
  X.build = (skill, k, p) => {
    if (!p || !p.t || typeof p.t !== 'object') throw new Error('Parameter fehlen');
    const lv = Math.max(1, Math.min(8, Math.round(p.lv || 1)));
    const t = { skill, lv, key: skill, k };
    Object.assign(t, JSON.parse(JSON.stringify(p.t)));
    t.p = p;
    t.k = k;
    return t;
  };

  /* ======================= Zahlen-Aufgaben aus Szenen: sch, meh, abl ======================= */
  const HINT_ABL = 'Nicht alle Angaben werden gebraucht.';
  const uniqueNums = (lines) => { const n = numsOf(lines.join(' ')).map(String); return new Set(n).size === n.length; };
  function padTask(kind, lv, sc, v, c, nd) {
    const deco = sample(Object.keys(sc.D), nd);
    const { lines, ids } = story(sc, v, uleaves(c.d), deco);
    if (!uniqueNums(lines)) return null;
    const plan = planOf(c.d, ids);
    const intro = sc.intro(v), ask = c.T.ask(v), note = nd ? HINT_ABL : undefined;
    const nums = numsOf(lines.join(' '));
    const w = wayOf(plan, nums);
    return {
      k: kind, ui: 'pad', sc: sc.id, r: c.tid, vars: v, have: ids, nd, intro, lines, note, ask, q: flat([intro, lines.join(' '), note, ask]),
      a: [String(c.val)], fields: [c.T.u], comma: false, plan, tip: c.T.tip(v), way: w.lines, show: `${nf(c.val)} ${c.T.u}`,
    };
  }
  /** Allgemeiner Weg: Szene, Zahlen und Ziel suchen, das f erfüllt */
  function pickCand(lv, f, minScenes) {
    for (let i = 0; i < 60; i++) {
      const sc = pick(X.SCENES);
      const v = newVars(sc, lv);
      if (!v) continue;
      const list = cands(sc, v, f);
      if (list.length) return { sc, v, c: pick(list) };
    }
    return null;
  }
  const GEN = {};
  /** txschritt: genau zwei Rechenschritte */
  /** Anteil der Aufgaben mit Rest (ganze Teilung, Rest) und mit Aufrunden („mindestens“) je Stufe */
  const MODE_P = [[0, 0], [0, 0], [0.5, 0], [0.5, 0], [0.6, 0.15], [0.6, 0.35], [0.7, 0.5], [0.8, 0.6]];
  function modeFor(lv) {
    const [pr, pc] = MODE_P[lv - 1], u = Math.random();
    return u < pc ? 'ceil' : chance(pr) ? 'rest' : 'plain';
  }
  const modeOk = (mode, d) => (mode === 'ceil' ? hasOp(d, ['ceil']) : mode === 'rest' ? restOp(d) && !hasOp(d, ['ceil']) : !restOp(d));
  GEN.sch = (lv) => {
    const mode = modeFor(lv);
    const r = pickCand(lv, (d, T) => opsOf(d) === 2 && modeOk(mode, d) && (lv > 1 || T.d <= 2));
    return r && padTask('sch', lv, r.sc, r.v, r.c, 0);
  };
  /** txmehr: drei und mehr Schritte, Rest */
  const MEH_OPS = [[3, 3], [3, 3], [2, 3], [3, 3], [3, 4], [3, 4], [4, 4], [4, 5]]; // Schritte von … bis, wenn kein Rest
  GEN.meh = (lv) => {
    const mode = lv === 3 ? (chance(0.8) ? 'rest' : 'ceil') : modeFor(lv);
    const [lo, hi] = MEH_OPS[lv - 1];
    const r = pickCand(lv, (d) => modeOk(mode, d) && (mode === 'plain' ? opsOf(d) >= lo && opsOf(d) <= hi : opsOf(d) >= (lv <= 4 ? 2 : lv <= 6 ? 3 : 3) && opsOf(d) <= hi));
    return r && padTask('meh', lv, r.sc, r.v, r.c, 0);
  };
  /** txangabe: Aufgabe mit überflüssigen Angaben */
  GEN.abl = (lv) => {
    const nd = lv <= 6 ? 1 : 2;
    const f = (d) => (lv <= 6 ? opsOf(d) <= 2 : opsOf(d) >= 2 && opsOf(d) <= 3);
    const r = pickCand(lv, f);
    return r && padTask('abl', lv, r.sc, r.v, r.c, nd);
  };

  /* ======================= Auswahl-Aufgaben aus Szenen ======================= */
  function choiceBase(kind, sc, v, ids, lines, ask, opts, a, tip, extra) {
    if (!uniqueNums(lines)) return null;
    const intro = sc.intro(v);
    return Object.assign({
      k: kind, ui: 'choice', sc: sc.id, vars: v, have: ids, intro, lines, ask, q: flat([intro, lines.join(' '), ask]), opts: shuffle(opts), a, tip,
    }, extra || {});
  }
  /* --- Rechnung wählen: Mutationen eines Baums --- */
  function mutants(t, pool) {
    const out = [];
    const rec = (node, rebuild) => {
      if (isLeaf(node)) { pool.forEach((id) => { if (id !== node) out.push(rebuild(id)); }); return; }
      const [op, a, b] = node;
      const alt = { '+': ['-', '*'], '-': ['+'], '*': ['+', '/'], '/': ['*'] }[op] || [];
      alt.forEach((o2) => out.push(rebuild([o2, a, b])));
      if (op === '-' || op === '/') out.push(rebuild([op, b, a]));
      if (!isLeaf(b)) out.push(rebuild([b[0], [op, a, b[1]], b[2]]));
      if (!isLeaf(a)) out.push(rebuild([a[0], a[1], [op, a[2], b]]));
      rec(a, (x) => rebuild([op, x, b]));
      rec(b, (x) => rebuild([op, a, x]));
    };
    rec(t, (x) => x);
    return out;
  }
  /** gleichwertige Umformungen (Wert gleich): vertauschen, Verteilungsgesetz, a − (b + c) = a − b − c, Klammern verschieben */
  function equivs(t) {
    const out = [];
    const rec = (node, rebuild) => {
      if (isLeaf(node)) return;
      const [op, a, b] = node;
      if (op === '+' || op === '*') out.push({ t: rebuild([op, b, a]), triv: true });
      if (op === '*' && !isLeaf(b) && (b[0] === '+' || b[0] === '-')) out.push({ t: rebuild([b[0], ['*', a, b[1]], ['*', a, b[2]]]) });
      if (op === '*' && !isLeaf(a) && (a[0] === '+' || a[0] === '-')) out.push({ t: rebuild([a[0], ['*', a[1], b], ['*', a[2], b]]) });
      if (op === '-' && !isLeaf(b) && b[0] === '+') out.push({ t: rebuild(['-', ['-', a, b[1]], b[2]]) });
      if (op === '-' && !isLeaf(a) && a[0] === '-') out.push({ t: rebuild(['-', a[1], ['+', a[2], b]]) });
      if (op === '+' && !isLeaf(a) && a[0] === '+') out.push({ t: rebuild(['+', a[1], ['+', a[2], b]]) });
      if (op === '+' && !isLeaf(a) && a[0] === '*' && !isLeaf(b) && b[0] === '*' && a[1] === b[1]) out.push({ t: rebuild(['*', a[1], ['+', a[2], b[2]]]) });
      rec(a, (x) => rebuild([op, x, b]));
      rec(b, (x) => rebuild([op, a, x]));
    };
    rec(t, (x) => x);
    return out;
  }
  const exprText = (d, v) => render(d, (id) => nf(v[id]));
  /** Rechnung wählen */
  GEN.rech = (lv, opsN) => {
    const nOpt = lv <= 4 ? 3 : 4;
    const r = pickCand(lv, (d) => opsOf(d) === opsN && plain(d));
    if (!r) return null;
    const { sc, v, c } = r;
    const { lines, ids } = story(sc, v, uleaves(c.d), []);
    const right = exprText(c.d, v);
    const val = c.val;
    const seen = new Set([right]), vals = new Set([val]), wrong = [];
    const ms = shuffle(mutants(c.d, ids));
    for (const m of ms) {
      const x = ev(m, v);
      if (x === null || vals.has(x)) continue;
      const s = exprText(m, v);
      if (seen.has(s)) continue;
      seen.add(s); vals.add(x); wrong.push(s);
      if (wrong.length === nOpt - 1) break;
    }
    if (wrong.length < nOpt - 1) return null;
    const plan = planOf(c.d, ids);
    const ask = flat([c.T.ask(v), 'Welche Rechnung passt?']);
    const w = wayOf(plan, numsOf(lines.join(' ')));
    return choiceBase('rech', sc, v, ids, lines, ask, [right].concat(wrong), right, 'Überlege zuerst, was in welcher Reihenfolge passiert. Klammern zeigen, was zuerst gerechnet wird. Prüfe jede Rechnung mit den Zahlen aus dem Text.', { r: c.tid, plan, way: w.lines, show: `${right} = ${nf(c.val)} ${c.T.u}` });
  };
  /** Überschlag: Welches Ergebnis passt ungefähr? */
  const round2 = (x) => { if (x < 100) return x; const p = Math.pow(10, String(x).length - 2); return Math.round(x / p) * p; };
  GEN.est = (lv) => {
    const r = pickCand(lv, (d, T, val) => opsOf(d) <= 2 && plain(d) && val >= 120 && val % 10 !== 0 && val < 10000);
    if (!r) return null;
    const { sc, v, c } = r;
    const { lines, ids } = story(sc, v, uleaves(c.d), []);
    const base = round2(c.val), u = c.T.u;
    const facs = lv <= 6 ? [0.1, 10, 0.5, 2] : [0.5, 2, 3, 0.25, 10];
    const want = lv <= 6 ? 2 : 3;
    const cand = [];
    shuffle(facs).forEach((f) => {
      const x = round2(Math.round(base * f));
      if (x < 1 || !Number.isInteger(x) || cand.indexOf(x) >= 0) return;
      const ratio = Math.max(x / c.val, c.val / x);
      if (ratio >= 1.8) cand.push(x);
    });
    if (cand.length < want) return null;
    const opts = [base].concat(cand.slice(0, want)).map((x) => `${nf(x)} ${u}`);
    const plan = planOf(c.d, ids);
    const ask = flat([c.T.ask(v), 'Überschlage: Welches Ergebnis passt ungefähr?']);
    const w = wayOf(plan, numsOf(lines.join(' ')));
    return choiceBase('est', sc, v, ids, lines, ask, opts, `${nf(base)} ${u}`, 'Runde die Zahlen im Kopf auf glatte Zehner oder Hunderter und rechne damit. Das genaue Ergebnis brauchst du nicht.', { r: c.tid, plan, way: w.lines, show: `ungefähr ${nf(base)} ${u} (genau: ${nf(c.val)} ${u})` });
  };
  /** Rechenwege vergleichen */
  const WEG_OPTS = ['Nur Weg A', 'Nur Weg B', 'Beide Wege', 'Kein Weg'];
  GEN.weg = (lv) => {
    const r = pickCand(lv, (d) => opsOf(d) >= 2 && opsOf(d) <= 3 && plain(d));
    if (!r) return null;
    const { sc, v, c } = r;
    const { lines, ids } = story(sc, v, uleaves(c.d), []);
    const str = (t) => exprText(t, v);
    const eq = equivs(c.d).filter((e) => ev(e.t, v) === c.val);
    const good = [{ t: c.d, triv: true }].concat(eq);
    const nontriv = eq.filter((e) => !e.triv);
    const bad = shuffle(mutants(c.d, ids)).filter((m) => { const x = ev(m, v); return x !== null && x !== c.val; });
    const kind = pick([0, 1, 2, 3]);
    let wa, wb;
    if (kind === 2) { // beide richtig: mindestens ein nicht-trivialer Umbau, wenn möglich
      const g1 = nontriv.length ? pick(nontriv).t : pick(good).t;
      const others = good.filter((e) => str(e.t) !== str(g1)).map((e) => e.t);
      if (!others.length) return null;
      [wa, wb] = chance(0.5) ? [c.d, g1] : [g1, c.d];
      if (str(wa) === str(wb)) { wa = g1; wb = pick(others); }
    } else if (kind === 3) { // keiner
      const b1 = bad[0], b2 = bad.find((m) => str(m) !== str(b1));
      if (!b1 || !b2) return null;
      [wa, wb] = [b1, b2];
    } else {
      const g = nontriv.length && chance(0.7) ? pick(nontriv).t : pick(good).t;
      const b = bad[0];
      if (!b) return null;
      [wa, wb] = kind === 0 ? [g, b] : [b, g];
    }
    const sa = str(wa), sb = str(wb);
    if (sa === sb) return null;
    const va = ev(wa, v), vb = ev(wb, v);
    const okA = va === c.val, okB = vb === c.val;
    const a = okA && okB ? WEG_OPTS[2] : okA ? WEG_OPTS[0] : okB ? WEG_OPTS[1] : WEG_OPTS[3];
    const plan = planOf(c.d, ids);
    const ask = flat([c.T.ask(v), `Zwei Kinder rechnen so: Weg A: ${sa}. Weg B: ${sb}. Welcher Weg führt zum richtigen Ergebnis?`]);
    const w = wayOf(plan, numsOf(lines.join(' ')));
    const t = choiceBase('weg', sc, v, ids, lines, ask, WEG_OPTS.slice(), a, 'Rechne jeden Weg Schritt für Schritt aus. Klammern zuerst, dann Punkt vor Strich. Vergleiche die Ergebnisse mit dem, was in der Frage gesucht ist.', { r: c.tid, plan, way: w.lines, ways: [sa, sb], show: `${a} (richtig ist ${nf(c.val)} ${c.T.u})` });
    if (!t) return null;
    t.opts = WEG_OPTS.slice(); // feste, logische Reihenfolge
    return t;
  };

  /* --- Frage wählen --- */
  const missingCount = (T, H) => Math.min.apply(null, T.a.map((d) => leaves(d).filter((id) => H.indexOf(id) < 0).length));
  const answerable = (T, H) => T.a.some((d) => leaves(d).every((id) => H.indexOf(id) >= 0));
  const NEAR_PLAN = [[1, 1], [1, 1], [2, 1], [3, 0], [3, 0], [3, 0], [3, 0], [3, 0]]; // [nah, Ablenker ohne Zahlen] je Stufe
  /** Ist die Ablenkerfrage Nr. i mit den Angaben H beantwortbar? decd[i] = null (nie), eine Angabe-Id oder eine Liste (alle müssen im Text stehen, z. B. Dauer UND Strecke für „Wie schnell?“) */
  const decOk = (sc, i, H) => { const d = sc.decd[i]; if (!d) return false; return (Array.isArray(d) ? d : [d]).every((x) => H.indexOf(x) >= 0); };
  X.decOk = decOk;
  /** Wie viele nötige Angaben fehlen einer nahen Frage (sc.nah) in den Angaben H? (null = steht nie im Text) */
  const nahMissing = (o, H) => o.need.filter((id) => id === null || H.indexOf(id) < 0).length;
  GEN.frage = (lv) => {
    const [nNear, nDec] = lv === 2 ? [2, 0] : NEAR_PLAN[lv - 1];
    const f = (d) => (lv <= 2 ? opsOf(d) <= 1 + (lv === 2 ? 1 : 0) : lv === 3 ? opsOf(d) <= 2 : lv === 4 ? opsOf(d) === 2 : lv <= 6 ? opsOf(d) >= 2 && opsOf(d) <= 3 : lv === 7 ? opsOf(d) >= 2 && opsOf(d) <= 4 : opsOf(d) >= 3 && opsOf(d) <= 4);
    const r = pickCand(lv, f);
    if (!r) return null;
    const { sc, v, c } = r;
    const H = uleaves(c.d);
    const deco = lv >= 5 ? sample(Object.keys(sc.D), lv >= 7 ? 2 : 1) : [];
    const { lines, ids } = story(sc, v, H, deco);
    const correct = c.T.ask(v);
    const taken = [c.tid];
    const asks = new Set([correct]);
    const near = [];
    let one = 0; // Fragen, zu denen genau EINE Angabe fehlt
    const nMax = lv >= 5 ? 2 : nNear; // ab Stufe 5 bleibt Platz für eine nahe Frage aus sc.nah
    const pool = shuffle(Object.keys(sc.T)).filter((tid) => tid !== c.tid).map((tid) => ({ tid, T: sc.T[tid] }))
      .filter((o) => !(o.T.eq && H.indexOf(o.T.eq) >= 0) && !answerable(o.T, H) && !(o.T.need && !o.T.need(v)) && valueOf(sc, v, o.tid) !== null);
    pool.sort((x, y) => (lv >= 5 ? missingCount(x.T, H) - missingCount(y.T, H) : missingCount(y.T, H) - missingCount(x.T, H)) + (Math.random() - 0.5) * 0.9);
    for (const o of pool) {
      if (near.length >= nMax) break;
      const clash = taken.some((t0) => sc.sib.some((pr) => (pr[0] === o.tid && pr[1] === t0) || (pr[1] === o.tid && pr[0] === t0)));
      const s = o.T.ask(v);
      if (clash || asks.has(s)) continue;
      const m = missingCount(o.T, H);
      if (lv >= 5 && m !== 1) continue;
      near.push(s); asks.add(s); taken.push(o.tid); one += m === 1 ? 1 : 0;
    }
    if (lv >= 4) shuffle(sc.nah.filter((o) => nahMissing(o, ids) === 1)).forEach((o) => { const s = o.ask(v); if (near.length < nNear && !asks.has(s)) { near.push(s); asks.add(s); one++; } });
    if (lv >= 5 && one < 2) return null; // sonst wäre die richtige Frage ohne Nachdenken zu finden: andere Szene ziehen
    const decs = [];
    const total = lv <= 2 ? 3 : 4;
    shuffle(sc.decoys.map((d, i) => ({ d, i }))).forEach((o) => { const s = o.d(v); if (decOk(sc, o.i, ids)) return; if (decs.length < Math.max(nDec, total - 1 - near.length) && !asks.has(s)) { decs.push(s); asks.add(s); } });
    const opts = [correct].concat(near, decs).slice(0, total);
    if (opts.length !== total || opts.indexOf(correct) < 0) return null;
    return choiceBase('frage', sc, v, ids, lines, 'Welche Frage lässt sich mit diesen Angaben beantworten?', opts, correct,
      'Prüfe bei jeder Frage: Welche Zahlen bräuchte man zum Ausrechnen? Stehen sie alle im Text? Nur eine Frage lässt sich damit beantworten.',
      { r: c.tid, why: 'Dazu stehen alle nötigen Angaben im Text.', show: correct });
  };
  /** txangabe: Welche Angabe wird nicht gebraucht? */
  GEN.ueber = (lv) => {
    const f = (d) => (lv <= 2 ? opsOf(d) <= 2 : opsOf(d) <= 3) && uleaves(d).length >= 2;
    const r = pickCand(lv, f);
    if (!r) return null;
    const { sc, v, c } = r;
    const H = uleaves(c.d);
    const deco = sample(Object.keys(sc.D), 1)[0];
    const { lines, ids } = story(sc, v, H, [deco]);
    const nCore = lv <= 2 ? 2 : 3;
    const core = sample(H, Math.min(nCore, H.length));
    const labels = [deco].concat(core).map((id) => labelOf(sc, v, id));
    if (new Set(labels).size !== labels.length || labels.length < 3) return null;
    const a = labelOf(sc, v, deco);
    return choiceBase('ueber', sc, v, ids, lines, flat([c.T.ask(v), 'Welche Angabe im Text brauchst du dafür nicht?']), labels, a,
      'Überlege, welche Zahlen du zum Ausrechnen brauchst. Eine Angabe hat mit der Frage nichts zu tun.',
      { r: c.tid, show: a, why: 'Für die Rechnung wird sie nicht gebraucht.' });
  };
  /** Kernangabe id wäre bei „Was fehlt?“ auch (fast) eine Antwort: Sie sagt die gesuchte Größe selbst oder sagt dasselbe wie die fehlende */
  const almost = (sc, T, miss, id) => T.eq === id || (T.no || []).indexOf(id) >= 0 || sc.X.some((pr) => pr.indexOf(id) >= 0 && pr.indexOf(miss) >= 0);
  /** txangabe: Welche Angabe fehlt? */
  GEN.fehlt = (lv) => {
    const f = (d, T) => T.a.length === 1 && uleaves(d).length >= 2 && uleaves(d).length <= 4 && opsOf(d) <= 3;
    const r = pickCand(lv, f);
    if (!r) return null;
    const { sc, v, c } = r;
    const H0 = uleaves(c.d);
    const miss = pick(H0);
    const H = H0.filter((id) => id !== miss);
    const deco = lv >= 7 ? sample(Object.keys(sc.D), 1) : [];
    const { lines, ids } = story(sc, v, H, deco);
    const nOpt = lv <= 4 ? 3 : 4;
    // Glaubwürdig: andere Kernangaben der Szene, die die Frage nicht braucht; höchstens EINE Antwort ist eine Nebensache aus D
    const other = sample(Object.keys(sc.F).filter((id) => H0.indexOf(id) < 0 && !almost(sc, c.T, miss, id)), nOpt - 1);
    if (other.length < nOpt - 2) return null;
    const side = sample(Object.keys(sc.D).filter((id) => deco.indexOf(id) < 0), nOpt - 1 - other.length);
    const a = labelOf(sc, v, miss);
    const labels = [a].concat(other.concat(side).map((id) => labelOf(sc, v, id)));
    if (new Set(labels).size !== labels.length || labels.length !== nOpt) return null;
    return choiceBase('fehlt', sc, v, ids, lines, flat([c.T.ask(v), 'Eine Angabe fehlt, damit man das ausrechnen kann. Welche?']), labels, a,
      'Überlege, welche Zahlen du zum Ausrechnen brauchst. Welche davon steht nicht im Text?',
      { r: c.tid, show: a, why: 'Ohne diese Angabe kann man nicht rechnen.' });
  };

  X._tools = { leaves, opsOf, hasOp, restOp, plain, ev, render, cands, story, planOf, numsOf, evalPlan, wayOf, mutants, equivs, parseExpr, valueOf, round2, labelOf, cap, flat, choiceBase, answerable, missingCount, finish, GEN, hasBig, B, frac, fAdd, fSub, fMul, fDiv, fEq, isPosInt, bf };

  /* ======================= Diagramme, Preislisten, Tabellen ======================= */
  const Q = (n) => '„' + n + '“';
  const ORDERED = (ch) => ch.pool[0] === 'Mo';
  const range = (a, b) => { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };
  /** Daten für ein Diagramm (Säulen dgs, Balken dgb, Strichliste dgt, Bilddiagramm dgp) */
  function makeFig(form, lv, o) {
    o = o || {};
    const ch = pick(X.CHARTS.filter((c) => (form === 'dgt' ? c.tally : true)));
    const n = Math.min(o.n || (lv <= 2 ? 4 : pick([4, 5])), ch.pool.length);
    let cats = sample(ch.pool, n);
    if (ORDERED(ch)) cats = ch.pool.filter((c) => cats.indexOf(c) >= 0);
    let g = ch.step, lo, hi;
    if (form === 'dgs' || form === 'dgb') { g = lv >= 5 || (lv >= 3 && chance(0.5)) ? ch.fine : ch.step; lo = Math.ceil(ch.lo / g); hi = Math.floor(ch.hi / g); }
    else if (form === 'dgt') { g = 1; lo = 3; hi = Math.min(24, ch.hi); }
    else { g = ch.per; lo = 1; hi = 8; }
    if (hi - lo + 1 < n + 1) return null;
    let ks = sample(range(lo, hi), n);
    if (o.dbl) {
      const kb = ri(lo, Math.floor(hi / 2));
      const rest = shuffle(range(lo, hi).filter((k) => k !== kb && k !== 2 * kb)).slice(0, n - 2);
      if (rest.length < n - 2) return null;
      ks = shuffle([kb, 2 * kb].concat(rest));
      if (new Set(ks).size !== n) return null;
    }
    const vals = ks.map((k) => k * g);
    const fig = { t: form, head: ch.head, unit: ch.unit, cats, vals };
    if (form === 'dgs' || form === 'dgb') { fig.step = ch.step; fig.g = g; fig.max = ch.step * (Math.floor(Math.max.apply(null, vals) / ch.step) + 1); }
    if (form === 'dgp') { fig.sym = ch.sym; fig.per = ch.per; }
    return fig;
  }
  const ASK = {
    rd: (u, a) => `Wie viele ${u} sind es bei ${Q(a)}?`,
    sm2: (u, a, b) => `Wie viele ${u} sind es bei ${Q(a)} und ${Q(b)} zusammen?`,
    df: (u, a, b) => `Wie viele ${u} mehr sind es bei ${Q(a)} als bei ${Q(b)}?`,
    tot: (u) => `Wie viele ${u} sind es insgesamt?`,
    sm3: (u, a, b, c) => `Wie viele ${u} sind es bei ${Q(a)}, ${Q(b)} und ${Q(c)} zusammen?`,
    rest: (u, a) => `Wie viele ${u} sind es ohne ${Q(a)}?`,
    rng: (u) => `Um wie viele ${u} ist der größte Wert größer als der kleinste Wert?`,
    cmb: (u, a, b, c) => `Wie viele ${u} sind es bei ${Q(a)} und ${Q(b)} zusammen mehr als bei ${Q(c)}?`,
    max: () => 'Welche Beschriftung gehört zum größten Wert?',
    min: () => 'Welche Beschriftung gehört zum kleinsten Wert?',
    dbl: (u, b) => `Welche Beschriftung gehört zu einem Wert, der doppelt so groß ist wie bei ${Q(b)}?`,
  };
  const FORMTIP = {
    dgs: 'Suche die Säule. Fahre von ihrem oberen Ende nach links und lies an der Skala ab. Die feinen Linien zwischen den Zahlen sind Zwischenschritte.',
    dgb: 'Suche den Balken. Fahre von seinem Ende nach unten und lies an der Skala ab. Die feinen Linien zwischen den Zahlen sind Zwischenschritte.',
    dgt: 'Jeder Strich zählt eins, das durchgestrichene Bündel zählt fünf. Zähle Bündel für Bündel.',
    dgp: 'Jedes Bildchen steht für mehrere Einheiten. Lies in der Legende ab, wie viele es sind, und zähle die Bildchen.',
  };
  const QTIP = {
    rd: 'Lies den gesuchten Wert genau ab.', sm2: 'Lies beide Werte ab und zähle sie zusammen.', df: 'Lies beide Werte ab. Der Unterschied ist gesucht: Ziehe den kleineren vom größeren ab.',
    tot: 'Lies alle Werte ab und zähle sie zusammen.', sm3: 'Lies die drei Werte ab und zähle sie zusammen.', rest: 'Lies alle Werte ab. Zähle die übrigen zusammen oder ziehe den einen von der Gesamtsumme ab.',
    rng: 'Suche den größten und den kleinsten Wert. Der Unterschied ist gesucht.', cmb: 'Lies die drei Werte ab. Zähle die ersten beiden zusammen und vergleiche mit dem dritten.',
    max: 'Vergleiche die Werte. Suche den größten.', min: 'Vergleiche die Werte. Suche den kleinsten.', dbl: 'Lies zuerst den genannten Wert ab. Welcher andere Wert ist doppelt so groß?',
  };
  function chartTask(lv, form, qt) {
    const fig = makeFig(form, lv, { dbl: qt === 'dbl' });
    if (!fig) return null;
    const n = fig.cats.length, u = fig.unit, V = fig.vals, C = fig.cats;
    const ix = sample(range(0, n - 1), Math.min(3, n));
    let a = ix[0], b = ix[1], c = ix[2], q, ans, way = [], choice = null;
    const val = (i) => `${Q(C[i])}: ${nf(V[i])}`;
    switch (qt) {
      case 'rd': q = ASK.rd(u, C[a]); ans = V[a]; way = [val(a)]; break;
      case 'sm2': q = ASK.sm2(u, C[a], C[b]); ans = V[a] + V[b]; way = [val(a), val(b), `${nf(V[a])} + ${nf(V[b])} = ${nf(ans)}`]; break;
      case 'df': if (V[a] < V[b]) [a, b] = [b, a]; q = ASK.df(u, C[a], C[b]); ans = V[a] - V[b]; way = [val(a), val(b), `${nf(V[a])} ${MINUS} ${nf(V[b])} = ${nf(ans)}`]; break;
      case 'tot': q = ASK.tot(u); ans = V.reduce((x, y) => x + y, 0); way = [V.map(nf).join(' + ') + ' = ' + nf(ans)]; break;
      case 'sm3': q = ASK.sm3(u, C[a], C[b], C[c]); ans = V[a] + V[b] + V[c]; way = [val(a), val(b), val(c), `${nf(V[a])} + ${nf(V[b])} + ${nf(V[c])} = ${nf(ans)}`]; break;
      case 'rest': q = ASK.rest(u, C[a]); ans = V.reduce((x, y) => x + y, 0) - V[a]; way = [V.filter((x, i) => i !== a).map(nf).join(' + ') + ' = ' + nf(ans)]; break;
      case 'rng': q = ASK.rng(u); ans = Math.max.apply(null, V) - Math.min.apply(null, V); way = [`${nf(Math.max.apply(null, V))} ${MINUS} ${nf(Math.min.apply(null, V))} = ${nf(ans)}`]; break;
      case 'cmb': { const s = V[a] + V[b]; if (s <= V[c]) return null; q = ASK.cmb(u, C[a], C[b], C[c]); ans = s - V[c]; way = [val(a), val(b), val(c), `${nf(V[a])} + ${nf(V[b])} = ${nf(s)}`, `${nf(s)} ${MINUS} ${nf(V[c])} = ${nf(ans)}`]; break; }
      case 'max': q = ASK.max(); choice = C[V.indexOf(Math.max.apply(null, V))]; break;
      case 'min': q = ASK.min(); choice = C[V.indexOf(Math.min.apply(null, V))]; break;
      case 'dbl': { const bi = V.findIndex((x) => V.indexOf(2 * x) >= 0); if (bi < 0) return null; q = ASK.dbl(u, C[bi]); choice = C[V.indexOf(2 * V[bi])]; break; }
      default: return null;
    }
    const tip = flat([FORMTIP[form], QTIP[qt]]);
    if (choice !== null) {
      let opts = [choice].concat(sample(C.filter((x) => x !== choice && !(qt === 'dbl' && q.indexOf(Q(x)) >= 0)), 3));
      if (opts.length < 3) return null;
      opts = ORDERED({ pool: C }) ? C.filter((x) => opts.indexOf(x) >= 0) : shuffle(opts);
      return { k: form, qt, ui: 'choice', fig, q, opts, a: choice, tip, show: choice, way: [] };
    }
    if (!(ans >= 1)) return null;
    return { k: form, qt, ui: 'pad', fig, q, a: [String(ans)], fields: [u], comma: false, tip, way, show: `${nf(ans)} ${u}` };
  }
  /** Preislisten */
  function priceTask(lv, qt) {
    const pl = pick(X.PRICES), items = pl.items;
    const nm = X.NAMES[ri(0, X.NAMES.length - 1)];
    const n3 = qt === 'pk3' ? 3 : 2;
    const ix = sample(range(0, items.length - 1), n3);
    const cnt = ix.map(() => ri(2, lv <= 4 ? 4 : 7));
    const P = ix.map((i) => items[i][2]), PL = ix.map((i) => items[i][1]);
    const buy = ix.map((i, j) => `${cnt[j]} ${PL[j]}`);
    const list = n3 === 3 ? `${buy[0]}, ${buy[1]} und ${buy[2]}` : `${buy[0]} und ${buy[1]}`;
    const cost = ix.map((i, j) => cnt[j] * P[j]);
    const fig = { t: 'dgl', head: pl.head, items: items.map((x) => x.slice()) };
    let q, ans, way;
    const mulLines = ix.map((i, j) => `${cnt[j]} · ${P[j]} = ${cost[j]}`);
    if (qt === 'pk2' || qt === 'pk3') {
      q = `${nm} kauft ${list}. Wie viel Euro kostet das zusammen?`;
      ans = cost.reduce((x, y) => x + y, 0);
      way = mulLines.concat([cost.join(' + ') + ' = ' + ans]);
    } else if (qt === 'pr') {
      const tot = cost[0] + cost[1], pay = ([5, 10, 20, 50].find((x) => x > tot));
      if (!pay) return null;
      q = `${nm} kauft ${list} und bezahlt mit ${pay} €. Wie viel Euro Rückgeld bekommt ${nm}?`;
      ans = pay - tot;
      way = mulLines.concat([`${cost[0]} + ${cost[1]} = ${tot}`, `${pay} ${MINUS} ${tot} = ${ans}`]);
    } else if (qt === 'pw') {
      const k = ri(3, 9), money = P[0] * k + ri(1, P[0] - 1);
      if (money > 60) return null;
      q = `${nm} hat ${money} €. Wie viele ${PL[0]} kann ${nm} dafür höchstens kaufen?`;
      ans = Math.floor(money / P[0]);
      way = [`${money} : ${P[0]} = ${ans} Rest ${money % P[0]}`];
    } else if (qt === 'pd') {
      if (cost[0] <= cost[1]) return null;
      q = `Wie viel Euro kosten ${buy[0]} mehr als ${buy[1]}?`;
      ans = cost[0] - cost[1];
      way = mulLines.concat([`${cost[0]} ${MINUS} ${cost[1]} = ${ans}`]);
    } else return null;
    if (ans < 1) return null;
    const tip = {
      pk2: 'Suche die Preise in der Liste. Rechne für jede Sorte: Anzahl mal Preis. Dann zählst du zusammen.',
      pk3: 'Suche die Preise in der Liste. Rechne für jede Sorte: Anzahl mal Preis. Dann zählst du alles zusammen.',
      pr: 'Suche die Preise in der Liste. Rechne erst aus, was der Einkauf kostet. Das Rückgeld ist der Rest vom bezahlten Geld.',
      pw: 'Suche den Preis in der Liste. Wie oft passt er in das Geld? Bleibt etwas übrig, reicht es nicht für noch eins.',
      pd: 'Suche die Preise in der Liste. Rechne für beide Einkäufe den Preis aus. Der Unterschied ist gesucht.',
    }[qt];
    return { k: 'dgl', qt, ui: 'pad', fig, q, a: [String(ans)], fields: ['€'], comma: false, tip, way, show: `${nf(ans)} €` };
  }
  /** Tabellen mit Zeilen und Spalten */
  const TASK_TIP = {
    cell: 'Suche die Zeile und die Spalte. Dort, wo sie sich treffen, steht die Zahl.',
    rowsum: 'Lies alle Zahlen in dieser Zeile ab und zähle sie zusammen.',
    colsum: 'Lies alle Zahlen in dieser Spalte ab und zähle sie zusammen.',
    diff: 'Lies beide Zahlen in dieser Spalte ab. Der Unterschied ist gesucht.',
    total: 'Zähle zuerst jede Zeile zusammen. Dann zählst du die Ergebnisse zusammen.',
    maxrow: 'Zähle jede Zeile zusammen. Vergleiche dann die Summen.',
  };
  function tableTask(lv, qt) {
    const tb = pick(X.TABLES);
    const rows = sample(tb.rows, lv <= 5 ? 3 : Math.min(4, tb.rows.length));
    const ordered = tb.rows.filter((r) => rows.indexOf(r) >= 0);
    const cols = tb.cols;
    const vals = ordered.map(() => cols.map(() => ri(tb.lo, tb.hi)));
    const fig = { t: 'dgz', head: tb.head, unit: tb.unit, rows: ordered, cols, vals };
    const u = tb.unit;
    const rs = vals.map((r) => r.reduce((x, y) => x + y, 0));
    const ri0 = ri(0, ordered.length - 1), ci = ri(0, cols.length - 1);
    let q, ans, way = [], choice = null;
    switch (qt) {
      case 'cell': q = `Lies in der Zeile ${Q(ordered[ri0])} und der Spalte ${Q(cols[ci])} ab: Wie viele ${u} sind es?`; ans = vals[ri0][ci]; way = [`${nf(ans)}`]; break;
      case 'rowsum': q = `Wie viele ${u} sind es in der Zeile ${Q(ordered[ri0])} zusammen?`; ans = rs[ri0]; way = [vals[ri0].map(nf).join(' + ') + ' = ' + nf(ans)]; break;
      case 'colsum': { q = `Wie viele ${u} sind es in der Spalte ${Q(cols[ci])} zusammen?`; const col = vals.map((r) => r[ci]); ans = col.reduce((x, y) => x + y, 0); way = [col.map(nf).join(' + ') + ' = ' + nf(ans)]; break; }
      case 'diff': {
        let [x, y] = sample(range(0, ordered.length - 1), 2);
        if (vals[x][ci] < vals[y][ci]) [x, y] = [y, x];
        if (vals[x][ci] === vals[y][ci]) return null;
        q = `Lies in der Spalte ${Q(cols[ci])} ab: Wie viele ${u} mehr sind es in der Zeile ${Q(ordered[x])} als in der Zeile ${Q(ordered[y])}?`;
        ans = vals[x][ci] - vals[y][ci]; way = [`${nf(vals[x][ci])} ${MINUS} ${nf(vals[y][ci])} = ${nf(ans)}`]; break;
      }
      case 'total': q = `Wie viele ${u} sind es in der ganzen Tabelle zusammen?`; ans = rs.reduce((x, y) => x + y, 0); way = [rs.map(nf).join(' + ') + ' = ' + nf(ans)]; break;
      case 'maxrow': { const m = Math.max.apply(null, rs); if (rs.filter((x) => x === m).length !== 1) return null; q = `Welche Zeile hat insgesamt die meisten ${u}?`; choice = ordered[rs.indexOf(m)]; break; }
      default: return null;
    }
    const tip = TASK_TIP[qt];
    if (choice !== null) return { k: 'dgz', qt, ui: 'choice', fig, q, opts: ordered.slice(), a: choice, tip, show: choice, way: rs.map((x, i) => `${ordered[i]}: ${nf(x)}`) };
    if (!(ans >= 1)) return null;
    return { k: 'dgz', qt, ui: 'pad', fig, q, a: [String(ans)], fields: [u], comma: false, tip, way, show: `${nf(ans)} ${u}` };
  }
  const DG = [
    [['dgs', 'rd', 3], ['dgs', 'max', 1], ['dgb', 'rd', 1]],
    [['dgb', 'rd', 2], ['dgb', 'min', 1], ['dgt', 'rd', 2], ['dgs', 'sm2', 2], ['dgp', 'rd', 1]],
    [['dgs', 'df', 2], ['dgb', 'sm2', 2], ['dgt', 'sm2', 1], ['dgp', 'sm2', 2], ['dgl', 'pk2', 2]],
    [['dgs', 'tot', 2], ['dgp', 'df', 2], ['dgt', 'df', 2], ['dgl', 'pk2', 2], ['dgz', 'cell', 2]],
    [['dgz', 'rowsum', 2], ['dgz', 'colsum', 2], ['dgb', 'df', 2], ['dgl', 'pr', 2], ['dgp', 'tot', 1], ['dgs', 'min', 1]],
    [['dgs', 'rng', 2], ['dgz', 'diff', 2], ['dgl', 'pk3', 2], ['dgb', 'sm3', 1], ['dgt', 'sm3', 1], ['dgp', 'rest', 1]],
    [['dgs', 'sm3', 1], ['dgs', 'rest', 1], ['dgz', 'total', 2], ['dgl', 'pw', 2], ['dgb', 'dbl', 1], ['dgz', 'maxrow', 1], ['dgt', 'rng', 1]],
    [['dgs', 'cmb', 2], ['dgb', 'cmb', 1], ['dgz', 'total', 1], ['dgl', 'pd', 2], ['dgb', 'rng', 1], ['dgs', 'dbl', 1], ['dgp', 'cmb', 1]],
  ];
  const weighted = (list) => { let r = Math.random() * list.reduce((x, e) => x + e[e.length - 1], 0); for (const e of list) { r -= e[e.length - 1]; if (r <= 0) return e; } return list[list.length - 1]; };
  GEN.dg = (lv) => {
    const [form, qt] = weighted(DG[lv - 1]);
    if (form === 'dgl') return priceTask(lv, qt);
    if (form === 'dgz') return tableTask(lv, qt);
    return chartTask(lv, form, qt);
  };

  /* ======================= Darstellung (reine Funktionen: Text → SVG/HTML) ======================= */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const r2 = (x) => +x.toFixed(2);
  function barsSvg(f) { // Säulen
    const W = 340, H = 236, L = 46, Rm = 10, Tm = 14, Bm = 36;
    const pw = W - L - Rm, ph = H - Tm - Bm, n = f.cats.length, slot = pw / n, bw = Math.min(38, slot * 0.62);
    const y = (x) => r2(Tm + ph - (x / f.max) * ph);
    let s = `<svg class="tx-svg tx-bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(f.head)}">`;
    for (let g = 0; g <= f.max; g += f.g) {
      const major = g % f.step === 0;
      s += `<line class="tx-grid${major ? ' major' : ''}" x1="${L}" x2="${W - Rm}" y1="${y(g)}" y2="${y(g)}"/>`;
      if (major) s += `<text class="tx-ax" x="${L - 6}" y="${r2(y(g) + 4)}" text-anchor="end">${nf(g)}</text>`;
    }
    f.cats.forEach((c, i) => {
      const x = r2(L + slot * i + (slot - bw) / 2), yy = y(f.vals[i]);
      s += `<rect class="tx-bar c${i % 5}" x="${x}" y="${yy}" width="${r2(bw)}" height="${r2(Tm + ph - yy)}" rx="3"/>`;
      s += `<text class="tx-cat" x="${r2(x + bw / 2)}" y="${H - Bm + 18}" text-anchor="middle">${esc(c)}</text>`;
    });
    return s + '</svg>';
  }
  function hbarsSvg(f) { // Balken
    const L = 92, Rm = 14, Tm = 8, rowH = 34, n = f.cats.length, W = 340, ph = n * rowH, H = Tm + ph + 30, pw = W - L - Rm;
    const x = (v) => r2(L + (v / f.max) * pw);
    let s = `<svg class="tx-svg tx-hbars" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(f.head)}">`;
    for (let g = 0; g <= f.max; g += f.g) {
      const major = g % f.step === 0;
      s += `<line class="tx-grid${major ? ' major' : ''}" x1="${x(g)}" x2="${x(g)}" y1="${Tm}" y2="${Tm + ph}"/>`;
      if (major) s += `<text class="tx-ax" x="${x(g)}" y="${Tm + ph + 18}" text-anchor="middle">${nf(g)}</text>`;
    }
    f.cats.forEach((c, i) => {
      const y0 = Tm + i * rowH + 5, bh = rowH - 10;
      s += `<rect class="tx-bar c${i % 5}" x="${x(0)}" y="${y0}" width="${r2(x(f.vals[i]) - x(0))}" height="${bh}" rx="3"/>`;
      s += `<text class="tx-cat" x="${L - 8}" y="${y0 + bh / 2 + 4}" text-anchor="end">${esc(c)}</text>`;
    });
    return s + '</svg>';
  }
  function tallySvg(f) { // Strichliste: je Gruppe vier Striche und ein Querstrich = fünf
    const L = 96, rowH = 36, n = f.cats.length, W = 340, H = n * rowH + 8;
    let s = `<svg class="tx-svg tx-tally" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(f.head)}">`;
    f.cats.forEach((c, i) => {
      const yc = 4 + i * rowH + rowH / 2;
      s += `<g class="tx-row"><text class="tx-cat" x="${L - 8}" y="${yc + 4}" text-anchor="end">${esc(c)}</text>`;
      let left = f.vals[i], gi = 0;
      while (left > 0) {
        const x0 = L + gi * 36, m = Math.min(left, 5);
        for (let j = 0; j < Math.min(m, 4); j++) s += `<line class="tl" x1="${x0 + j * 7}" x2="${x0 + j * 7}" y1="${yc - 11}" y2="${yc + 11}"/>`;
        if (m === 5) s += `<line class="tl tl5" x1="${x0 - 4}" x2="${x0 + 26}" y1="${yc + 8}" y2="${yc - 8}"/>`;
        left -= m; gi++;
      }
      s += '</g>';
    });
    return s + '</svg>';
  }
  function picSvg(f) { // Bilddiagramm: ein Bildchen = per Einheiten
    const L = 96, rowH = 36, n = f.cats.length, W = 340, H = n * rowH + 8;
    let s = `<svg class="tx-svg tx-pic" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(f.head)}">`;
    f.cats.forEach((c, i) => {
      const yc = 4 + i * rowH + rowH / 2;
      s += `<g class="tx-row"><text class="tx-cat" x="${L - 8}" y="${yc + 4}" text-anchor="end">${esc(c)}</text>`;
      for (let j = 0; j < f.vals[i] / f.per; j++) s += `<text class="tx-sym" x="${L + j * 28}" y="${yc + 8}">${f.sym}</text>`;
      s += '</g>';
    });
    return s + '</svg>';
  }
  function tableHtml(f) {
    if (f.t === 'dgl') {
      return `<table class="tx-tab tx-price"><caption>${esc(f.head)}</caption><thead><tr><th scope="col">Ware</th><th scope="col">Preis</th></tr></thead><tbody>`
        + f.items.map((i) => `<tr><th scope="row">${esc(i[0])}</th><td>${i[2]} €</td></tr>`).join('') + '</tbody></table>';
    }
    return `<table class="tx-tab tx-grid2"><caption>${esc(f.head)}</caption><thead><tr><td></td>${f.cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>`
      + f.rows.map((r, i) => `<tr><th scope="row">${esc(r)}</th>${f.vals[i].map((v) => `<td>${v}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
  }
  /** Das ganze Bild zur Aufgabe als HTML-Text (Überschrift, Legende, Grafik oder Tabelle) */
  function figHtml(f) {
    if (f.t === 'dgl' || f.t === 'dgz') return tableHtml(f);
    const svg = f.t === 'dgs' ? barsSvg(f) : f.t === 'dgb' ? hbarsSvg(f) : f.t === 'dgt' ? tallySvg(f) : picSvg(f);
    const leg = f.t === 'dgp' ? `<div class="tx-dleg"><span class="tx-legsym" aria-hidden="true">${f.sym}</span> = ${f.per} ${esc(f.unit)}</div>` : f.t === 'dgt' ? '<div class="tx-dleg">Ein Strich steht für eins, ein durchgestrichenes Bündel für fünf.</div>' : '';
    return `<div class="tx-cap">${esc(f.head)}</div>${svg}${leg}`;
  }
  X.chartSvg = (f) => (f.t === 'dgs' ? barsSvg(f) : f.t === 'dgb' ? hbarsSvg(f) : f.t === 'dgt' ? tallySvg(f) : picSvg(f));
  X.tableHtml = tableHtml;
  X.figHtml = figHtml;

  /* ======================= Fertigkeiten ======================= */
  const pickW = (list) => weighted(list);
  const MIX = {
    txfrage: () => ['frage'],
    txschritt: () => ['sch'],
    txmehr: () => ['meh'],
    txrechnung: (lv) => {
      if (lv <= 2) return ['rech', 1];
      if (lv <= 4) return ['rech', 2];
      if (lv === 5) return pickW([['rech', 3, 3], ['weg', 0, 1]]);
      if (lv === 6) return pickW([['rech', 3, 2], ['est', 0, 1], ['weg', 0, 1]]);
      return pickW([['rech', 4, 4], ['est', 0, 3], ['weg', 0, 3]]);
    },
    txangabe: (lv) => (lv <= 2 ? ['ueber'] : lv <= 4 ? pickW([['ueber', 0, 1], ['fehlt', 0, 1]]) : lv <= 6 ? ['abl'] : pickW([['abl', 0, 2], ['fehlt', 0, 1]])),
    txdiagramm: () => ['dg'],
  };
  const SKILLS = [
    { id: 'txfrage', title: 'Fragen finden', icon: '❓', levels: [
      'Zu zwei Angaben die passende Frage finden (eine Frage ist offensichtlich falsch)', 'Eine Frage lässt sich beantworten, zwei andere nicht', 'Vier Fragen: welche lässt sich mit den Angaben beantworten?', 'Ähnliche Fragen unterscheiden, auch mit zwei Rechenschritten',
      'Eine Angabe im Text ist unwichtig, die Fragen sind ähnlich', 'Fragen mit zwei bis drei Rechenschritten, fast passende Fragen', 'Fast alle Fragen brauchen nur eine Angabe mehr', 'Längere Texte, vier Rechenschritte, sehr ähnliche Fragen'] },
    { id: 'txrechnung', title: 'Rechnung wählen', icon: '🧮', levels: [
      'Die passende Rechnung mit einer Rechenart finden', 'Rechnung mit einer Rechenart, größere Zahlen', 'Rechnung mit zwei Rechenarten, Klammern', 'Rechnung mit zwei Rechenarten, ähnliche Rechnungen',
      'Rechnung mit drei Rechenarten und Klammern, Rechenwege vergleichen', 'Drei Rechenarten, Überschlag: Welches Ergebnis passt ungefähr?', 'Vier Rechenarten, Überschlag, Rechenwege vergleichen', 'Lange Rechnungen, Überschlag mit mehreren Schritten, Rechenwege vergleichen'] },
    { id: 'txangabe', title: 'Angaben prüfen', icon: '🔎', levels: [
      'Welche Angabe wird nicht gebraucht? (zwei Auswahlmöglichkeiten)', 'Welche Angabe wird nicht gebraucht? (drei Auswahlmöglichkeiten, zwei Rechenschritte)', 'Welche Angabe fehlt? Welche wird nicht gebraucht?', 'Fehlende und unnötige Angaben, drei Rechenschritte',
      'Aufgabe lösen, obwohl eine Angabe nicht gebraucht wird', 'Aufgabe lösen mit einer überflüssigen Angabe und zwei Rechenschritten', 'Zwei überflüssige Angaben, mehrere Rechenschritte, manchmal fehlt eine Angabe', 'Zwei überflüssige Angaben, drei Rechenschritte, fehlende Angaben'] },
    { id: 'txdiagramm', title: 'Diagramme lesen', icon: '📊', levels: [
      'Einen Wert im Säulen- oder Balkendiagramm ablesen', 'Balken, Strichliste und Bilddiagramm ablesen, zwei Werte zusammenzählen', 'Unterschiede ablesen, Preise in einer Liste, Bilddiagramme mit Legende', 'Alle Werte zusammenzählen, Tabellen lesen, Preisliste mit zwei Posten',
      'Zeilen und Spalten einer Tabelle zusammenzählen, feinere Skalen, Rückgeld mit Preisliste', 'Größten und kleinsten Wert vergleichen, Tabellen vergleichen, drei Posten', 'Drei Werte zusammenzählen, ganze Tabellen, Wie viele kann man kaufen?', 'Werte vergleichen, doppelt so viel, Preisunterschiede, feine Skalen'] },
    { id: 'txschritt', title: 'Zwei Schritte', icon: '🪜', levels: [
      'Zwei Schritte mit Plus, Minus und Mal, kleine Zahlen', 'Zwei Schritte: Preis und Rückgeld, Einnahmen und Ausgaben', 'Zwei Schritte mit Geteilt und Rest', 'Mit Rest und „mindestens“, größere Zahlen',
      'Zwei Schritte, größere Zahlen, Rest', 'Zwei Schritte mit „mindestens“ (aufrunden)', 'Zwei Schritte mit großen Zahlen, aufrunden', 'Zwei Schritte in allen Sachsituationen mit großen Zahlen'] },
    { id: 'txmehr', title: 'Mehrere Schritte', icon: '🗺️', levels: [
      'Drei Rechenschritte mit Plus, Minus und Mal', 'Drei Rechenschritte, Einkauf und Kasse', 'Rest und Verteilen: Wie viele sind ganz voll? Wie viele bleiben übrig?', 'Drei Rechenschritte in allen Sachsituationen',
      'Drei bis vier Schritte', 'Drei bis vier Schritte, größere Zahlen', 'Vier Schritte oder Rest mit drei Schritten', 'Vier Schritte oder Rest mit drei Schritten, große Zahlen'] },
  ];
  X.SKILLS = SKILLS;
  SKILLS.forEach((s) => { s.gen = (lv) => X.gen(s.id, lv); s.solve = (t) => X.solve(t); });
  X.byId = (id) => SKILLS.find((s) => s.id === id);
  X.ids = SKILLS.map((s) => s.id);

  /* ======================= Prüfen der Antwort ======================= */
  const normNum = (s) => (/^\d+$/.test(String(s)) ? String(s).replace(/^0+(?=\d)/, '') : null);
  X.normNum = normNum;
  X.check = (t, given) => {
    if (t.ui === 'pad') return Array.isArray(given) && given.length === 1 && normNum(given[0]) !== null && normNum(given[0]) === t.a[0];
    return given === t.a;
  };

  /* ======================= Unabhängiger Löser ======================= */
  const SOLVE = {};
  const storyNums = (t) => numsOf(t.lines.join(' '));
  const planVal = (t) => {
    if (!Array.isArray(t.lines) || t.lines.join(' ').trim() === '') throw new Error('keine Angaben');
    if (t.q.indexOf(t.lines.join(' ')) < 0) throw new Error('Angaben nicht im Text');
    const nums = storyNums(t);
    const used = new Set();
    const walk = (p) => { if (p[0] === 'n') used.add(p[1]); else { walk(p[1]); walk(p[2]); } };
    walk(t.plan);
    if (nums.length !== t.lines.length) throw new Error('nicht genau eine Zahl pro Angabe');
    const unused = nums.length - used.size;
    if (unused !== (t.nd || 0)) throw new Error(`${unused} ungenutzte Zahlen, ${t.nd || 0} erwartet`);
    return evalPlan(t.plan, nums);
  };
  ['sch', 'meh', 'abl'].forEach((k) => { SOLVE[k] = (t) => [planVal(t).toString()]; });
  SOLVE.rech = (t) => {
    const val = frac(planVal(t), B(1));
    const nums = new Set(storyNums(t).map(String));
    const fit = t.opts.filter((o) => {
      const e = parseExpr(o);
      e.used.forEach((x) => { if (!nums.has(String(x))) throw new Error('Zahl der Option steht nicht im Text: ' + o); });
      if (!isPosInt(e.v)) throw new Error('Option ist keine ganze Zahl: ' + o);
      return fEq(e.v, val);
    });
    if (fit.length !== 1) throw new Error(fit.length + ' passende Rechnungen');
    return fit[0];
  };
  SOLVE.est = (t) => {
    const x = Number(planVal(t));
    const d = t.opts.map((o) => { const n = numsOf(o); if (n.length !== 1) throw new Error('Option: eine Zahl erwartet'); const y = Number(n[0]); return { o, r: Math.max(x / y, y / x) }; }).sort((p, q) => p.r - q.r);
    if (d[0].r > 1.12) throw new Error('keine Option nah genug: ' + d[0].r);
    if (d[1].r < 1.7) throw new Error('zweitbeste Option zu nah: ' + d[1].r);
    return d[0].o;
  };
  SOLVE.weg = (t) => {
    const val = frac(planVal(t), B(1));
    if (!Array.isArray(t.ways) || t.ways.length !== 2 || !t.ways.every((w) => t.q.indexOf(w) >= 0)) throw new Error('Rechenwege nicht im Text');
    const nums = new Set(storyNums(t).map(String));
    const ok = t.ways.map((w) => { const e = parseExpr(w); e.used.forEach((x) => { if (!nums.has(String(x))) throw new Error('Zahl im Weg steht nicht im Text'); }); return fEq(e.v, val); });
    if (t.ways[0] === t.ways[1]) throw new Error('beide Wege gleich');
    return ok[0] && ok[1] ? 'Beide Wege' : ok[0] ? 'Nur Weg A' : ok[1] ? 'Nur Weg B' : 'Kein Weg';
  };
  /** Angaben des Textes in der Szene wiederfinden (Sätze müssen wörtlich vorkommen) */
  function sceneOf(t) {
    const sc = SC[t.sc];
    if (!sc) throw new Error('Szene ' + t.sc);
    if (t.have.length !== t.lines.length) throw new Error('have/lines');
    t.have.forEach((id, i) => {
      const f = sc.F[id] || sc.D[id];
      if (!f) throw new Error('Angabe ' + id);
      if (f.t(t.vars) !== t.lines[i]) throw new Error('Satz weicht ab: ' + id);
    });
    return sc;
  }
  const targetByAsk = (sc, v, text) => {
    const hit = Object.keys(sc.T).filter((tid) => sc.T[tid].ask(v) === text);
    if (hit.length !== 1) throw new Error(hit.length + ' Ziele zur Frage „' + text + '“');
    return hit[0];
  };
  const derivs = (T) => T.a.map((d) => Array.from(new Set(leaves(d))));
  SOLVE.frage = (t) => {
    const sc = sceneOf(t);
    const H = t.have;
    const fit = t.opts.filter((o) => {
      const hits = Object.keys(sc.T).filter((tid) => sc.T[tid].ask(t.vars) === o);
      if (hits.length > 1) throw new Error('Frage doppelt in der Szene');
      if (!hits.length) {
        const nh = sc.nah.find((x) => x.ask(t.vars) === o);
        if (nh) return nh.need.every((id) => id !== null && H.indexOf(id) >= 0);
        const di = sc.decoys.findIndex((d) => d(t.vars) === o);
        if (di < 0) throw new Error('Frage unbekannt: ' + o);
        return decOk(sc, di, H); // beantwortbar, wenn die passende Angabe (bei mehreren: alle) im Text steht
      }
      const T = sc.T[hits[0]];
      if (T.eq && H.indexOf(T.eq) >= 0) throw new Error('Antwort steht schon im Text: ' + o);
      return derivs(T).some((ls) => ls.every((id) => H.indexOf(id) >= 0));
    });
    if (fit.length !== 1) throw new Error(fit.length + ' beantwortbare Fragen');
    return fit[0];
  };
  const SUF_UEBER = ' Welche Angabe im Text brauchst du dafür nicht?';
  const SUF_FEHLT = ' Eine Angabe fehlt, damit man das ausrechnen kann. Welche?';
  SOLVE.ueber = (t) => {
    const sc = sceneOf(t);
    if (t.ask.slice(-SUF_UEBER.length) !== SUF_UEBER) throw new Error('Frage-Schluss');
    const T = sc.T[targetByAsk(sc, t.vars, t.ask.slice(0, -SUF_UEBER.length))];
    const ok = derivs(T).filter((ls) => ls.every((id) => t.have.indexOf(id) >= 0));
    if (!ok.length) throw new Error('Frage nicht beantwortbar');
    const needed = new Set([].concat.apply([], ok));
    const extra = t.have.filter((id) => !needed.has(id));
    if (extra.length !== 1) throw new Error(extra.length + ' unnötige Angaben');
    const lab = (id) => cap((sc.F[id] || sc.D[id]).l(t.vars));
    t.opts.forEach((o) => { if (!t.have.some((id) => lab(id) === o)) throw new Error('Option ist keine Angabe im Text: ' + o); });
    const fit = t.opts.filter((o) => o === lab(extra[0]));
    if (fit.length !== 1) throw new Error('richtige Angabe nicht genau einmal');
    return fit[0];
  };
  SOLVE.fehlt = (t) => {
    const sc = sceneOf(t);
    if (t.ask.slice(-SUF_FEHLT.length) !== SUF_FEHLT) throw new Error('Frage-Schluss');
    const T = sc.T[targetByAsk(sc, t.vars, t.ask.slice(0, -SUF_FEHLT.length))];
    const ds = derivs(T);
    if (ds.length !== 1) throw new Error('mehrere Wege: Aufgabe mehrdeutig');
    const missing = ds[0].filter((id) => t.have.indexOf(id) < 0);
    if (missing.length !== 1) throw new Error(missing.length + ' fehlende Angaben');
    const lab = (id) => cap((sc.F[id] || sc.D[id]).l(t.vars));
    const core = new Set(ds[0]);
    const fit = t.opts.filter((o) => o === lab(missing[0]));
    if (fit.length !== 1) throw new Error('richtige Angabe nicht genau einmal');
    t.opts.forEach((o) => { if (o !== fit[0] && Object.keys(sc.F).some((id) => lab(id) === o && core.has(id))) throw new Error('Ablenker ist eine nötige Angabe: ' + o); });
    t.opts.forEach((o) => { if (o !== fit[0] && Object.keys(sc.F).some((id) => lab(id) === o && almost(sc, T, missing[0], id))) throw new Error('Ablenker wäre auch eine Antwort: ' + o); });
    return fit[0];
  };

  /* --- Diagramme, Preislisten, Tabellen: aus Fragetext und Daten --- */
  const esc0 = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const quoted = (q) => (q.match(/„[^“]+“/g) || []).map((x) => x.slice(1, -1));
  function figSolve(t) {
    const f = t.fig, q = t.q, u = esc0(f.unit);
    const names = quoted(q);
    const val = (n) => { const i = f.cats.indexOf(n); if (i < 0) throw new Error('Beschriftung unbekannt: ' + n); return f.vals[i]; };
    const sum = f.vals.reduce((x, y) => x + y, 0);
    let m;
    if ((m = new RegExp('^Wie viele ' + u + ' sind es bei „[^“]+“\\?$').exec(q))) return [String(val(names[0]))];
    if (new RegExp('^Wie viele ' + u + ' sind es bei „[^“]+“ und „[^“]+“ zusammen\\?$').test(q)) { if (names[0] === names[1]) throw new Error('zweimal dasselbe'); return [String(val(names[0]) + val(names[1]))]; }
    if (new RegExp('^Wie viele ' + u + ' mehr sind es bei „[^“]+“ als bei „[^“]+“\\?$').test(q)) { const d = val(names[0]) - val(names[1]); if (d < 1) throw new Error('Unterschied nicht positiv'); return [String(d)]; }
    if (new RegExp('^Wie viele ' + u + ' sind es insgesamt\\?$').test(q)) return [String(sum)];
    if (new RegExp('^Wie viele ' + u + ' sind es bei „[^“]+“, „[^“]+“ und „[^“]+“ zusammen\\?$').test(q)) { if (new Set(names).size !== 3) throw new Error('doppelt'); return [String(val(names[0]) + val(names[1]) + val(names[2]))]; }
    if (new RegExp('^Wie viele ' + u + ' sind es ohne „[^“]+“\\?$').test(q)) return [String(sum - val(names[0]))];
    if (new RegExp('^Um wie viele ' + u + ' ist der größte Wert größer als der kleinste Wert\\?$').test(q)) return [String(Math.max.apply(null, f.vals) - Math.min.apply(null, f.vals))];
    if (new RegExp('^Wie viele ' + u + ' sind es bei „[^“]+“ und „[^“]+“ zusammen mehr als bei „[^“]+“\\?$').test(q)) { const d = val(names[0]) + val(names[1]) - val(names[2]); if (d < 1) throw new Error('nicht positiv'); return [String(d)]; }
    const uniqueBy = (want) => { const fit = t.opts.filter((o) => val(o) === want); if (fit.length !== 1) throw new Error(fit.length + ' passende Optionen'); return fit[0]; };
    if (q === 'Welche Beschriftung gehört zum größten Wert?') { if (f.vals.filter((x) => x === Math.max.apply(null, f.vals)).length !== 1) throw new Error('Maximum nicht eindeutig'); return uniqueBy(Math.max.apply(null, f.vals)); }
    if (q === 'Welche Beschriftung gehört zum kleinsten Wert?') { if (f.vals.filter((x) => x === Math.min.apply(null, f.vals)).length !== 1) throw new Error('Minimum nicht eindeutig'); return uniqueBy(Math.min.apply(null, f.vals)); }
    if ((m = new RegExp('^Welche Beschriftung gehört zu einem Wert, der doppelt so groß ist wie bei „([^“]+)“\\?$').exec(q))) { if (t.opts.indexOf(m[1]) >= 0) throw new Error('Bezug unter den Optionen'); return uniqueBy(2 * val(m[1])); }
    throw new Error('Frage nicht lesbar: ' + q);
  }
  function priceSolve(t) {
    const items = t.fig.items, q = t.q;
    const price = (name) => { const hit = items.filter((i) => i[0] === name || i[1] === name); if (hit.length !== 1) throw new Error('Ware unbekannt: ' + name); return B(hit[0][2]); };
    /** „3 Brezeln, 2 Croissants und 4 Apfeltaschen“ → Kosten je Posten; jedes Stück des Satzes muss „Anzahl Ware“ sein, sonst Fehler */
    const costs = (phrase) => phrase.split(/, | und /).map((p) => {
      const m = /^(\d+) (.+)$/.exec(p);
      if (!m) throw new Error('Posten nicht lesbar: ' + p);
      return B(m[1]) * price(m[2]);
    });
    const sum = (a) => a.reduce((x, y) => x + y, B(0));
    let m;
    if ((m = /^[A-ZÄÖÜ][a-zäöüß]+ kauft (.+) und bezahlt mit (\d+) €\. Wie viel Euro Rückgeld bekommt [A-ZÄÖÜ][a-zäöüß]+\?$/.exec(q))) return [(B(m[2]) - sum(costs(m[1]))).toString()];
    if ((m = /^[A-ZÄÖÜ][a-zäöüß]+ kauft (.+)\. Wie viel Euro kostet das zusammen\?$/.exec(q))) return [sum(costs(m[1])).toString()];
    if ((m = /^[A-ZÄÖÜ][a-zäöüß]+ hat (\d+) €\. Wie viele (.+) kann [A-ZÄÖÜ][a-zäöüß]+ dafür höchstens kaufen\?$/.exec(q))) return [(B(m[1]) / price(m[2])).toString()];
    if ((m = /^Wie viel Euro kosten (.+) mehr als (.+)\?$/.exec(q))) { const d = sum(costs(m[1])) - sum(costs(m[2])); if (d < 1) throw new Error('Unterschied nicht positiv'); return [d.toString()]; }
    throw new Error('Preisfrage nicht lesbar: ' + q);
  }
  function tableSolve(t) {
    const f = t.fig, q = t.q, u = esc0(f.unit), names = quoted(q);
    const rowOf = (n) => { const i = f.rows.indexOf(n); if (i < 0) throw new Error('Zeile unbekannt: ' + n); return i; };
    const colOf = (n) => { const i = f.cols.indexOf(n); if (i < 0) throw new Error('Spalte unbekannt: ' + n); return i; };
    const rs = f.vals.map((r) => r.reduce((x, y) => x + y, 0));
    let m;
    if (new RegExp('^Lies in der Zeile „[^“]+“ und der Spalte „[^“]+“ ab: Wie viele ' + u + ' sind es\\?$').test(q)) return [String(f.vals[rowOf(names[0])][colOf(names[1])])];
    if (new RegExp('^Wie viele ' + u + ' sind es in der Zeile „[^“]+“ zusammen\\?$').test(q)) return [String(rs[rowOf(names[0])])];
    if (new RegExp('^Wie viele ' + u + ' sind es in der Spalte „[^“]+“ zusammen\\?$').test(q)) { const c = colOf(names[0]); return [String(f.vals.reduce((x, r) => x + r[c], 0))]; }
    if (new RegExp('^Lies in der Spalte „[^“]+“ ab: Wie viele ' + u + ' mehr sind es in der Zeile „[^“]+“ als in der Zeile „[^“]+“\\?$').test(q)) {
      const c = colOf(names[0]), d = f.vals[rowOf(names[1])][c] - f.vals[rowOf(names[2])][c];
      if (d < 1) throw new Error('Unterschied nicht positiv');
      return [String(d)];
    }
    if (new RegExp('^Wie viele ' + u + ' sind es in der ganzen Tabelle zusammen\\?$').test(q)) return [String(rs.reduce((x, y) => x + y, 0))];
    if ((m = new RegExp('^Welche Zeile hat insgesamt die meisten ' + u + '\\?$').exec(q))) {
      const mx = Math.max.apply(null, rs);
      if (rs.filter((x) => x === mx).length !== 1) throw new Error('Maximum nicht eindeutig');
      return f.rows[rs.indexOf(mx)];
    }
    throw new Error('Tabellenfrage nicht lesbar: ' + q);
  }
  ['dgs', 'dgb', 'dgt', 'dgp'].forEach((k) => { SOLVE[k] = figSolve; });
  SOLVE.dgl = priceSolve;
  SOLVE.dgz = tableSolve;
  /** Löst eine Aufgabe unabhängig vom Erzeuger (Zeichenketten wie t.a; null, wenn BigInt fehlt) */
  X.solve = (t) => {
    if (!hasBig) return null;
    const f = SOLVE[t.k];
    if (!f) throw new Error('kein Löser für ' + t.k);
    return f(t);
  };
  X.SOLVE = SOLVE;

  /* ======================= Schwierigkeitsmaß (nur Tests), aus dem sichtbaren Text berechnet ======================= */
  const KBASE = { sch: 1.5, meh: 2.5, abl: 2.8, rech: 2, est: 3.2, weg: 3, frage: 1, ueber: 1, fehlt: 2.2, dgs: 0.5, dgb: 0.6, dgt: 0.8, dgp: 1, dgl: 1.8, dgz: 1.8 };
  const QT = { rd: 0, max: 0.2, min: 0.2, sm2: 0.9, df: 1.1, tot: 1.1, dbl: 1.6, rest: 1.5, sm3: 1.5, rng: 1.6, cmb: 2.2, cell: 0, rowsum: 1, colsum: 1, diff: 1.3, maxrow: 1.6, pk2: 0.8, pk3: 1.6, pr: 1.6, pw: 1.8, pd: 2.2 };
  X.metric = (t) => {
    let x = KBASE[t.k] || 2;
    if (t.plan) {
      const pops = (p) => (p[0] === 'n' ? 0 : 1 + pops(p[1]) + pops(p[2]));
      const prest = (p) => p[0] !== 'n' && (['div', 'mod', 'ceil'].indexOf(p[0]) >= 0 || prest(p[1]) || prest(p[2]));
      const o = pops(t.plan), rest = prest(t.plan), ceilOp = /ceil/.test(JSON.stringify(t.plan));
      const ns = storyNums(t).map(Number);
      x += 0.8 * o + (rest ? 0.8 : 0) + (ceilOp ? 0.5 : 0);
      x += 0.45 * ns.reduce((a, n) => a + Math.log10(n + 1), 0) / Math.max(1, Math.sqrt(ns.length));
      x += 0.35 * (t.nd || 0);
    } else if (t.k === 'frage' || t.k === 'ueber' || t.k === 'fehlt') {
      const sc = SC[t.sc];
      const nDeco = (t.have || []).filter((id) => sc && sc.D[id]).length;
      let near = 0;
      if (t.k === 'frage' && sc) near = t.opts.filter((o) => sc.nah.some((x) => x.ask(t.vars) === o && nahMissing(x, t.have) === 1) || Object.keys(sc.T).some((tid) => sc.T[tid].ask(t.vars) === o && o !== t.a && missingCount(sc.T[tid], t.have) === 1)).length;
      x += 0.35 * (t.have || []).length + 0.3 * (t.opts || []).length + 0.6 * nDeco + 0.5 * near;
    } else if (QT[t.qt] !== undefined) x += QT[t.qt];
    if (t.fig && (t.fig.g && t.fig.g < t.fig.step)) x += 0.5;
    if (t.fig && t.fig.vals && Array.isArray(t.fig.vals[0]) === false) x += 0.15 * (t.fig.vals.length - 3);
    return x;
  };

  /* ======================= Prüfungen (Lint) ======================= */
  const words = (s) => (String(s).match(/[A-Za-zÄÖÜäöüß0-9€]+/g) || []).length;
  X.readTime = (t) => (words(t.q) + (t.ui === 'choice' ? 0.5 * (t.opts || []).reduce((x, o) => x + words(o), 0) : 0)) / 2.5;
  X.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object' || !t.p.t) bad.push('p fehlt');
    if (['pad', 'choice'].indexOf(t.ui) < 0) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 12 || t.q.length > 520) bad.push('q Länge ' + (t.q && t.q.length));
    const all = JSON.stringify([t.q, t.tip, t.opts, t.lines, t.ask, t.way, t.show, t.ways].filter((x) => x !== undefined));
    if (/undefined|NaN|null|\[object|Infinity/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (typeof t.q === 'string' && (/ {2}/.test(t.q) || /\s$/.test(t.q) || /^\s/.test(t.q))) bad.push('q Leerraum');
    if (typeof t.tip !== 'string' || t.tip.length < 30 || t.tip.length > 330) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (/\d/.test(String(t.tip))) bad.push('Tipp enthält Ziffern');
    if (typeof t.q === 'string' && X.readTime(t) > 30) bad.push('Lesezeit ' + X.readTime(t).toFixed(1) + ' s');
    if (/(^|[^\d.])\d{4,}(?!\d)/.test(String(t.q).replace(/\d{1,3}(?:\.\d{3})+/g, '')) ) bad.push('Zahl ab 1000 ohne Tausenderpunkt');
    if (t.ui === 'pad') {
      if (!Array.isArray(t.a) || t.a.length !== 1 || normNum(t.a[0]) !== t.a[0] || Number(t.a[0]) < 1) bad.push('a ' + JSON.stringify(t.a));
      if (!Array.isArray(t.fields) || t.fields.length !== 1 || !t.fields[0]) bad.push('fields');
      if (t.comma !== false) bad.push('comma');
      if (typeof t.show !== 'string' || !t.show) bad.push('show');
      if (!Array.isArray(t.way) || !t.way.length) bad.push('way');
    } else if (t.ui === 'choice') {
      if (!Array.isArray(t.opts) || t.opts.length < 3 || t.opts.length > 4 || new Set(t.opts).size !== t.opts.length) bad.push('opts');
      else if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
    }
    if (t.lines !== undefined) {
      if (!Array.isArray(t.lines) || !t.lines.length) bad.push('lines');
      else {
        t.lines.forEach((l) => {
          const n = String(l).match(new RegExp(NUMRE, 'g')) || [];
          if (n.length !== 1) bad.push('Satz ohne genau eine Zahl: ' + l);
          else if (n[0] === '1' || n[0] === '0') bad.push('Zahl 0 oder 1 im Satz: ' + l);
          if (/\b1 [A-ZÄÖÜ]/.test(l)) bad.push('„1 …“ im Satz');
          if (!/[.]$/.test(l)) bad.push('Satz ohne Punkt: ' + l);
        });
        if (/\d/.test(String(t.intro))) bad.push('Zahl in der Einleitung');
        if (t.k !== 'weg' && /\d/.test(String(t.ask))) bad.push('Zahl in der Frage');
        if (t.k !== 'weg' && /\d/.test(String(t.note || ''))) bad.push('Zahl im Hinweis');
        if (t.q !== flat([t.intro, t.lines.join(' '), t.note, t.ask])) bad.push('q passt nicht zu den Teilen');
      }
    }
    if (t.fig) {
      const f = t.fig;
      if (['dgs', 'dgb', 'dgt', 'dgp', 'dgl', 'dgz'].indexOf(f.t) < 0) bad.push('fig.t');
      if (f.t === 'dgs' || f.t === 'dgb') {
        if (!(f.max > Math.max.apply(null, f.vals)) || f.vals.some((v) => v % f.g !== 0 || v < f.g) || f.step % f.g !== 0 || f.max % f.step !== 0 || f.max / f.step > 11) bad.push('Achse/Werte');
        if (f.cats.length !== f.vals.length || new Set(f.vals).size !== f.vals.length) bad.push('Werte nicht verschieden');
      }
      if (f.t === 'dgt' && f.vals.some((v) => v < 1 || v > 24)) bad.push('Strichliste Wert');
      if (f.t === 'dgp' && (f.vals.some((v) => v % f.per !== 0 || v / f.per > 8) || !f.sym)) bad.push('Bilddiagramm');
      if (f.t === 'dgl' && f.items.some((i) => !(i[2] >= 2))) bad.push('Preis');
    }
    return bad;
  };
  /** Gesamtprüfung: Lint, unabhängiger Löser stimmt, Wiederaufbau gleich, richtige Antwort wird angenommen → Fehlerliste */
  X.verify = (t) => {
    const bad = X.lint(t);
    if (bad.length) return bad;
    try {
      const sol = X.solve(t);
      if (sol !== null && JSON.stringify(sol) !== JSON.stringify(t.a)) bad.push(`Löser ${JSON.stringify(sol)} ≠ ${JSON.stringify(t.a)}`);
    } catch (e) { bad.push('Löser: ' + e.message); }
    try {
      const b = X.build(t.skill, t.k, t.p);
      if (b.q !== t.q || JSON.stringify(b.a) !== JSON.stringify(t.a)) bad.push('Wiederaufbau weicht ab');
    } catch (e) { bad.push('Aufbau: ' + e.message); }
    if (!X.check(t, t.ui === 'pad' ? t.a : t.a)) bad.push('richtige Antwort wird nicht angenommen');
    if (t.ui === 'pad' && X.check(t, [String(Number(t.a[0]) + 1)])) bad.push('falsche Antwort wird angenommen');
    return bad;
  };

  /* ======================= Erzeugen ======================= */
  X.gen = function (skill, lv) {
    lv = Math.max(1, Math.min(8, Math.round(lv)));
    for (let tries = 0; tries < 400; tries++) {
      const [kind, arg] = MIX[skill](lv);
      let pl = null;
      try { pl = GEN[kind](lv, arg); } catch (e) { pl = null; }
      if (!pl) continue;
      const t = finish(skill, lv, pl);
      if (X.verify(t).length) continue;
      return t;
    }
    throw new Error('Keine Aufgabe erzeugt: ' + skill + lv);
  };
  X.sample = (id, lv, n) => Array.from({ length: n }, () => X.gen(id, lv));
  X.GEN = GEN;
  X.MIX = MIX;
  X.DG = DG;
})();
