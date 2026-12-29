/* Eigenschaftsprüfung des Knobel-Labors (js/games/klasse4/knobel-svg.js, knobel-tasks.js). Die Funktion läuft IM BROWSER (page.evaluate) und wird von
   tests/lint-knobel.js (Kommandozeile) und tests/suites/knobel.js (Suite klasse4, Job „knobel-logik“) gemeinsam benutzt.

   Je Fertigkeit und Stufe n Aufgaben (Standard 140, also 8 × 140 = 1120 je Fertigkeit):
   - Schema/Lint, Verifikation des Erzeugers, Löser der Aufgabe (aus dem sichtbaren Text und der Zeichnung) = Lösung, Wiederaufbau aus dem Bauplan, JSON-fähig,
     richtige Antwort wird angenommen, falsche werden abgelehnt, Tipps ohne die Lösung, Lesezeit ≤ 30 s
   - ZWEITER, UNABHÄNGIGER Löser (hier im Test, anders geschrieben als der im Erzeuger): liest Zeichnungen mit DOMParser statt mit regulären Ausdrücken,
     löst Waagen, Zahlenmauern und magische Quadrate EXAKT mit linearer Algebra (Brüche, kein Probieren), Logikrätsel mit eigener Satzdeutung (Namen, Antworten,
     „nicht“, „Entweder“, „Weder“) und eigener Rückverfolgung, Zahlenfolgen mit einer eigenen Regelmenge, alles Zählbare durch Aufzählen mit anderen Schleifen
   - Schwierigkeit steigt je Fertigkeit (Spearman, größter Rückgang, Spanne), Vielfalt je Stufe, Lücken (jede Art jeder Stufe liefert verlässlich)
   - Zeichnungen: alles liegt im Zeichenbereich (Koordinaten und Textbreiten), jede Zeichnung hat eine Beschreibung; Strichlisten und Säulen werden geometrisch zurückgelesen
   - von Hand gerechnete Aufgaben und abgelehnte Unsinnsaufgaben (zu wenig Hinweise, überzählige Waage, mehrdeutige Folge, Gleichstand, zwei Lösungen …)
   - Rechtschreibung und Grammatik der Texte: Wortschatz-Liste (jedes Wort muss bekannt sein), keine Umschreibungen (ue/oe), gerade Anführungszeichen,
     Minuszeichen, Artikel und Fall der Logiksätze, Einzahl und Mehrzahl nach Zahlen */
module.exports = function knobelProps(n) {
  const K = window.LT.k4, N = K.kn, bad = [], rows = [], mono = [], total = {}, hand = [], rejected = [], rnd = [], spell = [], gaps = [], extra = {};
  const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
  const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return nn / Math.sqrt(d1 * d2 || 1); };
  const ints = (s) => (String(s).match(/\d+/g) || []).map(Number);
  const J = JSON.stringify;
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
  // dieselbe Zeichnung wird mehrmals gelesen (Löser, Gegenlöser, Geometrie): die letzten merken; es wird nur gelesen, nie verändert
  const gelesen = new Map();
  const parseSvg = (s) => { let d = gelesen.get(s); if (!d) { d = new DOMParser().parseFromString(s, 'image/svg+xml'); gelesen.set(s, d); if (gelesen.size > 12) gelesen.delete(gelesen.keys().next().value); } return d; };
  const svgs = (fig) => { const out = []; const re = /<svg[\s\S]*?<\/svg>/g; let m; while ((m = re.exec(fig))) out.push(parseSvg(m[0])); return out; };
  const COLW = { rote: 'rot', roten: 'rot', blaue: 'blau', blauen: 'blau', gelbe: 'gelb', gelben: 'gelb', grüne: 'gruen', grünen: 'gruen' };
  const COLN = { Rot: 'rot', Blau: 'blau', Gelb: 'gelb', Grün: 'gruen' };
  const permsOf = (arr) => { if (arr.length <= 1) return [arr.slice()]; const out = []; arr.forEach((x, i) => { permsOf(arr.filter((_, j) => j !== i)).forEach((p) => out.push([x].concat(p))); }); return out; };

  /* ---------- exakte Brüche (kleine ganze Zahlen) und Gauß für lineare Systeme ---------- */
  const F = (a, b) => { if (b < 0) { a = -a; b = -b; } const g = gcd(a, b) || 1; return [a / g, b / g]; };
  const fadd = (x, y) => F(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
  const fsub = (x, y) => F(x[0] * y[1] - y[0] * x[1], x[1] * y[1]);
  const fmul = (x, y) => F(x[0] * y[0], x[1] * y[1]);
  const fdiv = (x, y) => F(x[0] * y[1], x[1] * y[0]);
  /** Zeilen [a0 … a(k-1) | b]; liefert { pivots, rows } im reduzierten Zeilenstufenform; unlösbar → null */
  function rref(rows, k) {
    const m = rows.map((r) => r.map((x) => (Array.isArray(x) ? x : F(x, 1))));
    let rk = 0; const piv = [];
    for (let c = 0; c < k && rk < m.length; c++) {
      let p = -1; for (let r = rk; r < m.length; r++) if (m[r][c][0] !== 0) { p = r; break; }
      if (p < 0) continue;
      const t = m[rk]; m[rk] = m[p]; m[p] = t;
      const d = m[rk][c]; m[rk] = m[rk].map((x) => fdiv(x, d));
      for (let r = 0; r < m.length; r++) if (r !== rk && m[r][c][0] !== 0) { const f = m[r][c]; m[r] = m[r].map((x, i) => fsub(x, fmul(f, m[rk][i]))); }
      piv.push(c); rk++;
    }
    for (let r = rk; r < m.length; r++) if (m[r][k][0] !== 0) return null; // 0 = b, b ≠ 0
    return { pivots: piv, rows: m.slice(0, rk) };
  }
  /** Ist Variable v durch das System eindeutig bestimmt? (Zeile mit Pivot v und sonst keiner freien Variablen) → Wert oder null */
  function determined(sys, v, k) {
    const i = sys.pivots.indexOf(v); if (i < 0) return null;
    const row = sys.rows[i];
    for (let c = 0; c < k; c++) if (c !== v && row[c][0] !== 0) return null;
    return row[k];
  }

  /* ======================= unabhängige Löser ======================= */
  const INDEP = {};
  const cnt2 = (a, b) => { let c = 0; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) c++; return c; };
  INDEP.prod2 = (t) => { const x = ints(t.intro); return [String(cnt2(x[0], x[1]))]; };
  INDEP.prod3 = (t) => { const x = ints(t.intro); let c = 0; for (let i = 0; i < x[0]; i++) for (let j = 0; j < x[1]; j++) for (let k = 0; k < x[2]; k++) c++; return [String(c)]; };
  INDEP.schloss = (t) => { const x = ints(t.intro), r = x[0], d = x[2]; let c = 0; const dig = Array(r).fill(0); for (;;) { c++; let p = r - 1; while (p >= 0 && dig[p] === d) { dig[p] = 0; p--; } if (p < 0) break; dig[p]++; } return [String(c)]; };
  INDEP.ziff = (t) => {
    const m = /^Mit den (?:Ziffernkarten|Ziffern) (.*?) werden (zwei|drei|vier)stellige Zahlen/.exec(t.intro);
    const cards = ints(m[1]), len = { zwei: 2, drei: 3, vier: 4 }[m[2]], rep = /mehrmals vorkommen/.test(t.intro), nz = /nicht mit 0 beginnen/.test(t.intro);
    let tuples = [[]];
    for (let pos = 0; pos < len; pos++) { const nx = []; tuples.forEach((tp) => cards.forEach((d, i) => { if (rep || tp.every((e) => e.i !== i)) nx.push(tp.concat([{ i, d }])); })); tuples = nx; }
    const set = {}; tuples.forEach((tp) => { if (nz && tp[0].d === 0) return; set[tp.map((e) => e.d).join('')] = 1; });
    return [String(Object.keys(set).length)];
  };
  INDEP.baum = (t) => {
    const d = svgs(t.fig)[0], brs = [...d.querySelectorAll('g.kn-br')];
    const firsts = brs.map((g) => g.getAttribute('data-first')), leaves = brs.map((g) => [...g.querySelectorAll('rect.kn-leaf')].map((r) => r.getAttribute('data-t')));
    const all = {}; leaves.forEach((l) => l.forEach((x) => { if (x) all[x] = 1; }));
    let want = null;
    brs.forEach((g, i) => {
      if (!leaves[i].includes('')) return;
      const present = leaves[i].filter((x) => x);
      let universe;
      if (firsts.every((f) => all[f])) universe = firsts.filter((f) => f !== firsts[i]); // Ziffernbaum: je Ast alle anderen Ziffern
      else { const other = leaves.find((l, j) => j !== i && !l.includes('')); universe = other; }
      const miss = universe.filter((x) => !present.includes(x)); want = miss.length === 1 ? miss[0] : 'x' + miss.length;
    });
    return want;
  };
  INDEP.baumz = (t) => [String(svgs(t.fig)[0].querySelectorAll('rect.kn-leaf').length)];
  INDEP.paar = (t) => { const nn = ints(t.intro)[0], ord = /Hinspiel/.test(t.intro); let c = 0; for (let i = 0; i < nn; i++) for (let j = 0; j < nn; j++) if (i !== j && (ord || i < j)) c++; return [String(c)]; };
  INDEP.reihe = (t) => {
    const x = ints(t.intro), nn = x[0], k = /Plätze (\d+) bis (\d+)/.test(t.intro) ? +/bis (\d+)\./.exec(t.intro)[1] : nn;
    let c = 0; const rec = (d, used) => { if (d === k) { c++; return; } for (let i = 0; i < nn; i++) if (!(used >> i & 1)) rec(d + 1, used | (1 << i)); }; rec(0, 0);
    return [String(c)];
  };
  INDEP.verbot = (t) => {
    const x = ints(t.intro), a = x[0], b = x[1], f = x[2]; const ok = []; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) ok.push([i, j]);
    const kept = ok.filter(([i, j]) => !(i === 0 && j < f)); return [String(kept.length)];
  };
  INDEP.smu = (t) => {
    let k, nn; const ev = t.ask;
    if (/Spielwürfel/.test(t.intro)) {
      const f = [1, 2, 3, 4, 5, 6].filter((x) => {
        let m;
        if ((m = /eine Zahl größer als (\d+)/.exec(ev))) return x > +m[1];
        if ((m = /eine Zahl kleiner als (\d+)/.exec(ev))) return x < +m[1];
        if ((m = /durch (\d+) teilbar/.exec(ev))) return x % +m[1] === 0;
        if (/eine gerade Zahl/.test(ev)) return x % 2 === 0;
        if (/eine ungerade Zahl/.test(ev)) return x % 2 === 1;
        if ((m = /Du würfelst eine (\d+)\./.exec(ev))) return x === +m[1];
        throw new Error('Ereignis nicht lesbar');
      });
      k = f.length; nn = 6;
    } else {
      const want = (ev.match(/\b(rote|blaue|gelbe|grüne|roten|blauen|gelben|grünen)\b/g) || []).map((w) => COLW[w]);
      const d = svgs(t.fig)[0], el = [...d.querySelectorAll('.kn-ball, .kn-field')].map((e) => e.getAttribute('data-c'));
      nn = el.length; k = el.filter((c) => want.includes(c)).length;
    }
    return k === 0 ? 'Das ist unmöglich.' : k === nn ? 'Das ist sicher.' : 'Das ist möglich, aber nicht sicher.';
  };
  INDEP.meist = (t) => {
    const d = svgs(t.fig)[0], el = [...d.querySelectorAll('.kn-ball, .kn-field')].map((e) => e.getAttribute('data-c')), c = {};
    el.forEach((x) => { c[x] = (c[x] || 0) + 1; });
    const max = /am wahrscheinlichsten/.test(t.ask) && !/unwahrscheinlichsten/.test(t.ask);
    const vals = Object.values(c), ext = max ? Math.max.apply(null, vals) : Math.min.apply(null, vals), w = Object.keys(c).filter((k) => c[k] === ext);
    if (w.length !== 1) throw new Error('Gleichstand');
    return t.opts.find((o) => COLN[o] === w[0]);
  };
  INDEP.vergl2 = (t) => {
    const rad = /Glücksrad/.test(t.ask), ds = svgs(t.fig), want = rad ? { Rot: 'rot' }[/auf (Rot) stehen/.exec(t.ask)[1]] : COLW[/eine (rote|blaue|gelbe|grüne) Kugel/.exec(t.ask)[1]];
    const rt = ds.map((d) => { const b = [...d.querySelectorAll(rad ? '.kn-field' : '.kn-ball')].map((e) => e.getAttribute('data-c')); return [b.filter((x) => x === want).length, b.length]; });
    const l = rt[0][0] * rt[1][1], r = rt[1][0] * rt[0][1];
    return l > r ? (rad ? 'Glücksrad A' : 'Urne A') : l < r ? (rad ? 'Glücksrad B' : 'Urne B') : 'Gleich groß';
  };
  INDEP.wuerfel1 = (t) => {
    const s = /gilt: Die Zahl ist (.*)\?$/.exec(t.ask)[1]; let c = 0;
    const holds = (w, x) => { let m; const ok = w === 'gerade' ? x % 2 === 0 : w === 'ungerade' ? x % 2 === 1 : (m = /^größer als (\d+)$/.exec(w)) ? x > +m[1] : (m = /^kleiner als (\d+)$/.exec(w)) ? x < +m[1] : (m = /^durch (\d+) teilbar$/.exec(w)) ? x % +m[1] === 0 : null; if (ok === null) throw new Error('Bedingung'); return ok; };
    for (let x = 1; x <= 6; x++) if (s.split(' und ').every((w) => holds(w, x))) c++;
    return [String(c)];
  };
  INDEP.wuerfel2 = (t) => { const s = +/Summe (\d+) entstehen/.exec(t.ask)[1]; let c = 0; for (let a = 6; a >= 1; a--) for (let b = 1; b <= 6; b++) if (a + b === s) c++; return [String(c)]; };
  INDEP.wuerfelmax = (t) => {
    const cnt = (s) => { let c = 0; for (let a = 1; a <= 6; a++) { const b = s - a; if (b >= 1 && b <= 6) c++; } return c; };
    const sorted = t.opts.map((o) => [o, cnt(+o)]).sort((p, q) => p[1] - q[1]), mx = /häufigsten/.test(t.ask);
    const first = mx ? sorted[sorted.length - 1] : sorted[0], second = mx ? sorted[sorted.length - 2] : sorted[1];
    if (first[1] === second[1]) throw new Error('Gleichstand'); return first[0];
  };
  /** Strichliste: Zahl der Striche je Zeile; Säulen: Höhe aus den Gitterlinien (Eichung mit der Beschriftung) */
  function chartValues(fig) {
    const d = svgs(fig)[0], out = [];
    const rows = [...d.querySelectorAll('g.kn-row')];
    if (rows.length) { rows.forEach((g) => out.push(g.querySelectorAll('line.tl').length)); return out; }
    const grid = [...d.querySelectorAll('line.kn-grid')].map((l) => +l.getAttribute('y1')), labs = [...d.querySelectorAll('text.kn-ax')].map((x) => +x.textContent);
    const y0 = grid[0], yTop = grid[grid.length - 1], vTop = labs[labs.length - 1], per = (y0 - yTop) / vTop;
    [...d.querySelectorAll('rect.kn-bar')].forEach((r) => { const v = (y0 - +r.getAttribute('y')) / per, h = +r.getAttribute('height') / per; if (Math.abs(v - Math.round(v)) > 0.02 || Math.abs(h - Math.round(h)) > 0.02) throw new Error('Säule endet nicht auf einem Wert'); out.push(Math.round(v)); });
    return out;
  }
  INDEP.ausw = (t) => {
    // „Welche Zahl …?“ → „Es ist die 1.“ (nicht „Es sind 1.“)
    if (/^Welche Zahl/.test(t.ask) !== /^Es ist die [1-6]\.$/.test(t.show) || /^Es sind 1\./.test(t.show)) throw new Error('Lösungssatz passt nicht zur Frage: ' + t.ask + ' ' + t.show);
    const v = chartValues(t.fig), a = t.ask; let m;
    if ((m = /Wie oft wurde die (\d+) gewürfelt/.exec(a))) return [String(v[+m[1] - 1])];
    if ((m = /Wie oft wurde eine Zahl kleiner als (\d+) gewürfelt/.exec(a))) return [String(v.filter((_, i) => i + 1 < +m[1]).reduce((x, y) => x + y, 0))];
    if (/eine gerade Zahl gewürfelt/.test(a)) return [String(v[1] + v[3] + v[5])];
    if (/insgesamt gewürfelt/.test(a)) return [String(v.reduce((x, y) => x + y, 0))];
    if ((m = /Wie viel öfter wurde die (\d+) als die (\d+) gewürfelt/.exec(a))) return [String(v[+m[1] - 1] - v[+m[2] - 1])];
    if (/am häufigsten|am seltensten/.test(a)) {
      const mx = /häufigsten/.test(a), ext = mx ? Math.max.apply(null, v) : Math.min.apply(null, v), w = v.map((x, i) => (x === ext ? i + 1 : 0)).filter(Boolean);
      if (w.length !== 1) throw new Error('Gleichstand'); return t.ui === 'choice' ? String(w[0]) : [String(w[0])];
    }
    throw new Error('Frage nicht lesbar');
  };
  INDEP.schub = (t) => {
    const m = /liegen (.*) Kugeln\./.exec(t.intro), parts = m[1].replace(' und ', ', ').split(', ').map((p) => /^(\d+) (\S+)$/.exec(p)), cnt = {};
    parts.forEach((p) => { cnt[COLW[p[2]]] = +p[1]; });
    const total = Object.values(cnt).reduce((x, y) => x + y, 0);
    const c = /eine (rote|blaue|gelbe|grüne) Kugel/.exec(t.ask);
    // Der schlimmste Fall: Zuerst alles Unpassende ziehen, dann bringt die nächste Kugel sicher das Gewünschte.
    if (c) return [String(total - cnt[COLW[c[1]]] + 1)];
    if (/zwei Kugeln mit derselben Farbe/.test(t.ask)) return [String(Object.keys(cnt).length + 1)];
    throw new Error('Frage nicht lesbar');
  };

  /* Zahlenfolgen: eigene Regelmenge; Lücken per Probieren; Regelauswahl durch Nachbauen jeder Antwort */
  const seqFromRule = (r, a1, L) => {
    const s = [a1];
    for (let i = 1; i < L; i++) {
      const p = s[i - 1];
      if (r.k === 'add') s.push(p + r.c);
      else if (r.k === 'mul') s.push(p * r.c);
      else if (r.k === 'div') s.push(p % r.c ? NaN : p / r.c);
      else if (r.k === 'alt') s.push(p + (i % 2 ? r.c : r.d));
      else if (r.k === 'grow') s.push(p + r.c + r.e * (i - 1));
      else if (r.k === 'fib') s.push(i === 1 ? NaN : p + s[i - 2]);
    }
    return s;
  };
  const ruleOfText = (o) => {
    let m;
    if ((m = /^Immer (\d+) dazu$/.exec(o))) return { k: 'add', c: +m[1] };
    if ((m = /^Immer (\d+) weg$/.exec(o))) return { k: 'add', c: -m[1] };
    if ((m = /^Immer mal (\d+)$/.exec(o))) return { k: 'mul', c: +m[1] };
    if ((m = /^Immer durch (\d+) teilen$/.exec(o))) return { k: 'div', c: +m[1] };
    if ((m = /^Abwechselnd (\d+) (dazu|weg) und (\d+) (dazu|weg)$/.exec(o))) return { k: 'alt', c: (m[2] === 'dazu' ? 1 : -1) * +m[1], d: (m[4] === 'dazu' ? 1 : -1) * +m[3] };
    if ((m = /^Erst (\d+) dazu, dann (\d+) dazu, dann (\d+) dazu und so weiter$/.exec(o))) { const e = +m[2] - +m[1]; if (+m[3] !== +m[1] + 2 * e) return null; return { k: 'grow', c: +m[1], e }; }
    if (/^Jede Zahl ist die Summe der zwei Zahlen davor$/.test(o)) return { k: 'fib' };
    return null;
  };
  INDEP.num = (t) => {
    const seq = t.seq.map((x) => (x === '?' ? null : +x)), L = seq.length;
    const same = (s, known) => s.every((v, i) => known[i] === null || v === known[i]);
    if (t.opts) { // Regel wählen
      const hit = t.opts.filter((o) => { const r = ruleOfText(o); if (!r) throw new Error('Regel nicht lesbar: ' + o); const sq = r.k === 'fib' ? (function () { const o = [seq[0], seq[1]]; for (let i = 2; i < L; i++) o.push(o[i - 1] + o[i - 2]); return o; })() : seqFromRule(r, seq[0], L); return sq.every((v, i) => v === seq[i]); });
      if (hit.length !== 1) throw new Error('Regeln, die passen: ' + hit.length);
      return hit[0];
    }
    const q = seq.indexOf(null), cands = {};
    const add = (r, a1, a2) => { const s = r.k === 'fib' ? (function () { const o = [a1, a2]; for (let i = 2; i < L; i++) o.push(o[i - 1] + o[i - 2]); return o; })() : seqFromRule(r, a1, L); if (same(s, seq) && s[q] >= 1 && s.every((v) => Number.isInteger(v) && v >= 1 && v <= 100000)) cands[s[q]] = (cands[s[q]] || []).concat([r.k + (r.c !== undefined ? r.c : '') + (r.d !== undefined ? '/' + r.d : '')]); };
    const a1s = seq[0] === null ? [] : [seq[0]];
    a1s.forEach((a1) => {
      for (let c = -200; c <= 200; c++) if (c) add({ k: 'add', c }, a1);
      for (let c = 2; c <= 12; c++) { add({ k: 'mul', c }, a1); add({ k: 'div', c }, a1); }
      for (let c = -40; c <= 40; c++) for (let d = -40; d <= 40; d++) if (c && d && c !== d) add({ k: 'alt', c, d }, a1);
      for (let c = -30; c <= 30; c++) for (let e = -10; e <= 10; e++) add({ k: 'grow', c, e }, a1);
      const mx = Math.max.apply(null, seq.filter((x) => x !== null));
      if (seq[1] !== null) add({ k: 'fib' }, a1, seq[1]); else for (let a2 = 1; a2 <= mx; a2++) add({ k: 'fib' }, a1, a2);
    });
    const keys = Object.keys(cands);
    if (keys.length !== 1) throw new Error('Fortsetzungen: ' + keys.join('|'));
    return [keys[0]];
  };

  /* Figuren aus Kästchen: Kästchen je Figur aus der Zeichnung; durch drei Punkte läuft genau eine Parabel (Lagrange) */
  const figCells = (svg) => svg.querySelectorAll('rect.kn-c').length;
  const quad = (c) => (x) => { const [a, b, d] = c; return a * (x - 2) * (x - 3) / 2 - b * (x - 1) * (x - 3) + d * (x - 1) * (x - 2) / 2; };
  INDEP.fig = (t) => {
    const d = svgs(t.fig)[0], cs = [...d.querySelectorAll('g.kn-fig')].map((g) => g.querySelectorAll('rect.kn-c').length), f = quad(cs);
    let want, m;
    if (t.ui === 'choice') {
      want = f(4); const hit = t.opts.filter((o) => figCells(svgs(t.optFigs[o])[0]) === want);
      if (hit.length !== 1) throw new Error('Bilder mit passender Kästchenzahl: ' + hit.length); return hit[0];
    }
    if ((m = /Wie viele Kästchen hat Figur (\d+)\?/.exec(t.ask))) return [String(f(+m[1]))];
    if ((m = /von Figur (\d+) zu Figur (\d+) dazu/.exec(t.ask))) return [String(f(+m[2]) - f(+m[1]))];
    throw new Error('Frage nicht lesbar');
  };
  INDEP.per = (t) => {
    const d = svgs(t.fig)[0], shown = [];
    [...d.querySelectorAll('.kn-sh')].forEach((e) => { shown[+e.getAttribute('data-i') - 1] = e.getAttribute('data-id'); });
    const pos = /an der (\d+)\. Stelle/.test(t.ask) ? +/an der (\d+)\. Stelle/.exec(t.ask)[1] : shown.length + 1;
    const outs = {};
    for (let p = 1; p * 2 <= shown.length; p++) { let ok = true; for (let i = p; i < shown.length; i++) if (shown[i] !== shown[i - p]) ok = false; if (ok) outs[shown[(pos - 1) % p]] = 1; }
    const w = Object.keys(outs); if (w.length !== 1) throw new Error('Perioden: ' + w.length);
    const hit = t.opts.filter((o) => svgs(t.optFigs[o])[0].querySelector('.kn-sh').getAttribute('data-id') === w[0]);
    if (hit.length !== 1) throw new Error('Auswahl'); return hit[0];
  };

  /* Logik: eigene Satzdeutung + Rückverfolgung */
  INDEP.logik = (t) => {
    const names = t.names, cats = t.cats, n = names.length;
    const itemsAll = []; cats.forEach((c, ci) => c.items.forEach((it, x) => itemsAll.push({ ci, x, it })));
    const words = (s) => s.replace(/[.,]/g, ' ').split(/\s+/);
    const cons = t.hints.map((h) => {
      const w = words(h), who = names.map((nm, i) => (w.includes(nm) ? i : -1)).filter((i) => i >= 0);
      // Antworten: längste Übereinstimmung zuerst, jedes Wort nur einmal
      const found = []; let rest = ' ' + w.join(' ') + ' ';
      itemsAll.slice().sort((p, q) => q.it.length - p.it.length).forEach((e) => { const pat = ' ' + e.it + ' '; const at = rest.indexOf(pat); if (at >= 0) { found.push(e); rest = rest.slice(0, at) + ' ' + rest.slice(at + pat.length - 1); } });
      const neg = w.includes('nicht');
      if (w[0] === 'Entweder') { if (who.length !== 2 || found.length !== 1) throw new Error('Satz? ' + h); return { t: 'or', who, a: found[0] }; }
      if (w[0] === 'Weder') { if (who.length !== 2 || found.length !== 1) throw new Error('Satz? ' + h); return { t: 'nor', who, a: found[0] }; }
      if (w[0] === 'Das' && w[1] === 'Kind') { if (found.length !== 2 || who.length) throw new Error('Satz? ' + h); return { t: neg ? 'diff' : 'same', a: found[0], b: found[1] }; }
      if (who.length === 1 && found.length === 1) return { t: neg ? 'not' : 'is', who: who[0], a: found[0] };
      throw new Error('Satz nicht gedeutet: ' + h);
    });
    const sols = []; const asg = cats.map(() => Array(n).fill(-1)), used = cats.map(() => Array(n).fill(false)); // asg[ci][person] = Antwort
    const holder = (e) => asg[e.ci].indexOf(e.x);
    const okNow = () => cons.every((c) => {
      if (c.t === 'is') { const v = asg[c.a.ci][c.who]; return v < 0 || v === c.a.x; }
      if (c.t === 'not') return asg[c.a.ci][c.who] !== c.a.x;
      const ha = c.a ? holder(c.a) : -2;
      if (c.t === 'or') { const full = asg[c.a.ci].every((v) => v >= 0); const a0 = asg[c.a.ci][c.who[0]] === c.a.x, a1 = asg[c.a.ci][c.who[1]] === c.a.x; if (a0 && a1) return false; if (full) return a0 || a1; return true; }
      if (c.t === 'nor') return asg[c.a.ci][c.who[0]] !== c.a.x && asg[c.a.ci][c.who[1]] !== c.a.x;
      const hb = holder(c.b);
      if (ha < 0 || hb < 0) { if (c.t === 'same' && ha >= 0 && asg[c.b.ci][ha] >= 0 && asg[c.b.ci][ha] !== c.b.x) return false; if (c.t === 'same' && hb >= 0 && asg[c.a.ci][hb] >= 0 && asg[c.a.ci][hb] !== c.a.x) return false; if (c.t === 'diff' && ha >= 0 && asg[c.b.ci][ha] === c.b.x) return false; if (c.t === 'diff' && hb >= 0 && asg[c.a.ci][hb] === c.a.x) return false; return true; }
      return c.t === 'same' ? ha === hb : ha !== hb;
    });
    const rec = (ci, p) => {
      if (ci === cats.length) { sols.push(asg.map((r) => r.slice())); return; }
      if (p === n) { rec(ci + 1, 0); return; }
      for (let x = 0; x < n; x++) if (!used[ci][x]) { used[ci][x] = true; asg[ci][p] = x; if (okNow()) rec(ci, p + 1); asg[ci][p] = -1; used[ci][x] = false; }
    };
    rec(0, 0);
    if (sols.length !== 1) throw new Error('Lösungen: ' + sols.length);
    return sols[0];
  };

  /* Waagen: exakt mit Brüchen */
  INDEP.waage = (t) => {
    const d = svgs(t.fig)[0], sc = [...d.querySelectorAll('g.kn-scale')];
    const read = (g, side) => { const v = Array(4).fill(0); [...g.querySelectorAll('g.kn-pan')].find((p) => p.getAttribute('data-side') === side).querySelectorAll('.kn-it').forEach((e) => { v[+e.getAttribute('data-s')]++; }); return v; };
    const eq = sc.filter((g) => !g.hasAttribute('data-q')).map((g) => { const l = read(g, 'L'), r = read(g, 'R'); return l.map((x, i) => x - r[i]).concat([0]); });
    const sys = rref(eq, 4); if (!sys) throw new Error('Waagen widersprüchlich');
    const used = new Set(); sc.forEach((g) => ['L', 'R'].forEach((s) => read(g, s).forEach((x, i) => { if (x) used.add(i); })));
    (String(t.ask) + ' ' + (t.lines || []).join(' ') + ' ' + (t.opts || []).join(' ')).split('').forEach((c) => { const g = '●■▲◆'.indexOf(c); if (g >= 0) used.add(g); }); // auch Formen aus Frage und Antworten müssen festgelegt sein
    const free = [...used].filter((i) => !sys.pivots.includes(i));
    if (free.length !== 1) throw new Error('freie Gewichte: ' + free.length);
    // freie Form = 1 setzen, die anderen daraus
    const w = [null, null, null, null]; w[free[0]] = F(1, 1);
    sys.pivots.forEach((pv, ri) => { [...used].forEach((c) => { if (c !== pv && c !== free[0] && sys.pivots.indexOf(c) < 0) throw new Error('weitere Unbekannte'); }); const v = fmul(F(-1, 1), sys.rows[ri][free[0]]); w[pv] = v; });
    let L = 1; [...used].forEach((i) => { if (w[i][0] <= 0) throw new Error('Gewicht ≤ 0'); L = L * w[i][1] / gcd(L, w[i][1]); });
    const wi = w.map((x) => (x ? x[0] * (L / x[1]) : 0));
    const us = [...used]; for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) if (wi[us[i]] === wi[us[j]]) throw new Error('zwei Formen gleich schwer');
    const gl = (c) => '●■▲◆'.indexOf(c);
    if (t.ui === 'choice') {
      const truth = t.opts.filter((o) => { const m = /^(.) ist (schwerer als|leichter als|gleich schwer wie) (.)\.$/.exec(o), a = wi[gl(m[1])], b = wi[gl(m[3])]; return m[2] === 'schwerer als' ? a > b : m[2] === 'leichter als' ? a < b : a === b; });
      if (truth.length !== 1) throw new Error('wahre Aussagen: ' + truth.length); return truth[0];
    }
    const am = /^Ein (.) wiegt (\d+) g\.$/.exec((t.lines || [])[0] || '');
    if (am) { const b = gl(/Wie schwer ist ein (.)\?/.exec(t.ask)[1]); if (!wi[b] || !wi[gl(am[1])]) throw new Error('Form ohne Gewicht'); const g = +am[2] * wi[b]; if (g % wi[gl(am[1])]) throw new Error('nicht ganzzahlig'); return [String(g / wi[gl(am[1])])]; }
    const q = sc.find((g) => g.hasAttribute('data-q')), lv = read(q, 'L'), tgt = gl(/Wie viele (.) brauchst/.exec(t.ask)[1]);
    if (!wi[tgt] || lv.some((c, i) => c && !wi[i])) throw new Error('Form ohne Gewicht');
    const sum = lv.reduce((a, c, i) => a + c * wi[i], 0); if (sum % wi[tgt]) throw new Error('nicht ganzzahlig'); return [String(sum / wi[tgt])];
  };

  /* Zahlenrätsel */
  const TENS = { A: (x) => (x >= 10 ? Math.floor(x / 10) % 10 : 0), B: (x) => (x >= 10 ? Math.floor(x / 10) % 10 : null) };
  INDEP.gesucht = (t) => {
    const max = ints(t.intro)[1], out = {};
    ['A', 'B'].forEach((cv) => {
      const sol = [];
      for (let x = 1; x <= max; x++) {
        const ones = x % 10, ten = TENS[cv](x), qs = String(x).split('').reduce((a, c) => a + +c, 0);
        const ok = t.lines.every((l) => {
          let m;
          if ((m = /^Sie ist größer als (\d+)\.$/.exec(l))) return x > +m[1];
          if ((m = /^Sie ist kleiner als (\d+)\.$/.exec(l))) return x < +m[1];
          if ((m = /^Sie ist durch (\d+) teilbar\.$/.exec(l))) return x % +m[1] === 0;
          if (l === 'Sie ist gerade.') return x % 2 === 0;
          if (l === 'Sie ist ungerade.') return x % 2 === 1;
          if (l === 'Sie ist zweistellig.') return x >= 10 && x <= 99;
          if (l === 'Sie ist dreistellig.') return x >= 100 && x <= 999;
          if ((m = /^Ihre Quersumme ist (\d+)\.$/.exec(l))) return qs === +m[1];
          if ((m = /^Ihre Einerziffer ist (\d)\.$/.exec(l))) return ones === +m[1];
          if ((m = /^Ihre Zehnerziffer ist (\d)\.$/.exec(l))) return ten !== null && ten === +m[1];
          if (l === 'Ihre Einerziffer ist doppelt so groß wie ihre Zehnerziffer.') return ten !== null && ones === 2 * ten;
          if (l === 'Ihre Zehnerziffer ist größer als ihre Einerziffer.') return ten !== null && ten > ones;
          if (l === 'Ihre Zehnerziffer ist kleiner als ihre Einerziffer.') return ten !== null && ten < ones;
          throw new Error('Hinweis nicht lesbar: ' + l);
        });
        if (ok) sol.push(x);
      }
      out[cv] = sol;
    });
    if (out.A.length !== 1 || out.B.length !== 1 || out.A[0] !== out.B[0]) throw new Error('Lösungen A=' + out.A + ' B=' + out.B);
    return [String(out.A[0])];
  };
  INDEP.denk = (t) => {
    const [lo, hi] = ints(t.intro); const sol = []; const target = +/Dann erhalte ich (\d+)\./.exec(t.lines[t.lines.length - 1])[1];
    for (let x = lo; x <= hi; x++) {
      let v = x, ok = true;
      for (let i = 0; i < t.lines.length - 1 && ok; i++) {
        const l = t.lines[i]; let m;
        if ((m = /^Ich addiere (\d+)\.$/.exec(l))) v += +m[1];
        else if ((m = /^Ich ziehe (\d+) ab\.$/.exec(l))) v -= +m[1];
        else if ((m = /^Ich nehme sie mal (\d+)\.$/.exec(l))) v *= +m[1];
        else if ((m = /^Ich teile sie durch (\d+)\.$/.exec(l))) { if (v % +m[1]) ok = false; else v /= +m[1]; }
        else if (l === 'Ich halbiere sie.') { if (v % 2) ok = false; else v /= 2; }
        else if (l === 'Ich verdopple sie.') v *= 2;
        else if (l === 'Ich verdreifache sie.') v *= 3;
        else throw new Error('Satz nicht lesbar: ' + l);
        if (v < 1) ok = false;
      }
      if (ok && v === target) sol.push(x);
    }
    if (sol.length !== 1) throw new Error('Lösungen: ' + sol.length);
    return [String(sol[0])];
  };
  INDEP.sd = (t) => {
    const x = ints(t.intro); const out = {};
    ['A', 'B'].forEach((cv) => { // A: 0 ist eine natürliche Zahl, B: erst ab 1
      const lo = cv === 'A' ? 0 : 1, sol = [];
      if (/unmittelbar aufeinander/.test(t.intro)) { for (let a = lo; a <= x[0]; a++) if (a + a + 1 + a + 2 === x[0]) sol.push([a, a + 1, a + 2]); }
      else if (/Summe # und die Differenz|Summe \d+ und die Differenz/.test(t.intro) || /die Summe (\d+) und die Differenz (\d+)/.test(t.intro)) { for (let b = lo; b <= x[0]; b++) { const a = x[0] - b; if (a - b === x[1] && a > b) sol.push([b, a]); } }
      else { for (let b = lo; b <= x[1]; b++) { const a = x[1] - b; if (a * b === x[0] && a >= b) sol.push([b, a]); } } // Produkt x[0], Summe x[1]
      out[cv] = sol;
    });
    if (out.A.length !== 1 || out.B.length !== 1 || J(out.A) !== J(out.B)) throw new Error('Lösungen A=' + J(out.A) + ' B=' + J(out.B));
    const s = out.A[0], a = t.ask;
    return [String(/kleinste|kleinere/.test(a) ? s[0] : /mittlere/.test(a) ? s[1] : s[s.length - 1])];
  };
  INDEP.ziffkarte = (t) => {
    const m = /^Mit den Ziffernkarten (.*?) werden (zwei|drei|vier)stellige Zahlen gelegt\./.exec(t.intro), cards = ints(m[1]), len = { zwei: 2, drei: 3, vier: 4 }[m[2]], nz = /nicht mit 0 beginnen/.test(t.intro);
    const set = {}; permsOf(cards.map((_, i) => i)).forEach((p) => { const sel = p.slice(0, len).map((i) => cards[i]); if (nz && sel[0] === 0) return; set[+sel.join('')] = 1; });
    const v = Object.keys(set).map(Number).sort((a, b) => a - b), a = t.ask;
    return [String(/Unterschied/.test(a) ? v[v.length - 1] - v[0] : /zweitgrößte/.test(a) ? v[v.length - 2] : /größte/.test(a) ? v[v.length - 1] : v[0])];
  };
  INDEP.ziffrech = (t) => {
    const syms = [...new Set((t.eq.match(/[▲■]/g) || []))], out = {};
    ['A', 'B'].forEach((cv) => {
      const sol = [];
      const asg = (k) => {
        if (k === syms.length) {
          const ev = (tok, st) => { const s = tok.replace(/[▲■]/g, (c) => String(st[syms.indexOf(c)])); if (tok.length > 1 && s[0] === '0') return null; if (tok.length === 1 && s === '0' && cv === 'B') return null; return +s; };
          const m = /^(\S+) ([+−·]) (\S+) = (\S+)\.?$/.exec(t.eq); const v = (tk) => ev(tk, cur);
          const a = v(m[1]), b = v(m[3]), r = v(m[4]); if (a === null || b === null || r === null) return;
          if ((m[2] === '+' ? a + b : m[2] === '−' ? a - b : a * b) === r) sol.push(cur.slice());
          return;
        }
        for (let d = 0; d <= 9; d++) { cur[k] = d; asg(k + 1); }
      };
      const cur = Array(syms.length).fill(0); asg(0); out[cv] = sol;
    });
    if (out.A.length !== 1 || out.B.length !== 1 || J(out.A) !== J(out.B)) throw new Error('Belegungen A=' + J(out.A) + ' B=' + J(out.B));
    const sol = out.A[0]; const order = t.ask.match(/[▲■]/g); return order.map((c) => String(sol[syms.indexOf(c)]));
  };
  /** Zahlenmauer: jede Zelle = Summe der zwei darunter; eindeutig bestimmt, wenn das lineare System die gesuchten Felder festlegt (ohne Probieren). */
  INDEP.mauer = (t) => {
    const d = svgs(t.fig)[0], cells = [...d.querySelectorAll('g.kn-mc')].map((g) => ({ r: +g.getAttribute('data-r'), c: +g.getAttribute('data-c'), v: g.getAttribute('data-v'), t: g.getAttribute('data-t') }));
    const id = {}; cells.forEach((c, i) => { id[c.r + ',' + c.c] = i; });
    const k = cells.length, rows = [];
    cells.forEach((c) => { const a = id[(c.r + 1) + ',' + c.c], b = id[(c.r + 1) + ',' + (c.c + 1)]; if (a === undefined) return; const row = Array(k + 1).fill(0); row[id[c.r + ',' + c.c]] += 1; row[a] -= 1; row[b] -= 1; rows.push(row); });
    cells.forEach((c, i) => { if (c.v !== '?') { const row = Array(k + 1).fill(0); row[i] = 1; row[k] = +c.v; rows.push(row); } });
    const sys = rref(rows, k); if (!sys) throw new Error('Mauer widersprüchlich');
    const tg = cells.map((c, i) => ({ c, i })).filter((e) => e.c.t).sort((p, q) => (p.c.t < q.c.t ? -1 : 1));
    return tg.map((e) => { const v = determined(sys, e.i, k); if (!v) throw new Error('Feld ' + e.c.t + ' nicht bestimmt'); if (v[1] !== 1 || v[0] < 1) throw new Error('keine natürliche Zahl'); return String(v[0]); });
  };
  INDEP.magic = (t) => {
    const d = svgs(t.fig)[0], cells = [...d.querySelectorAll('g.kn-mg')].map((g) => ({ i: +g.getAttribute('data-i'), v: g.getAttribute('data-v'), t: g.getAttribute('data-t') })).sort((a, b) => a.i - b.i);
    const k = 10, rows = [], S = 9; // Variablen: Zelle 0..8, Summe 9
    const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    lines.forEach((ln) => { const row = Array(k + 1).fill(0); ln.forEach((i) => { row[i] += 1; }); row[S] = -1; rows.push(row); });
    cells.forEach((c) => { if (c.v !== '?') { const row = Array(k + 1).fill(0); row[c.i] = 1; row[k] = +c.v; rows.push(row); } });
    const sys = rref(rows, k); if (!sys) throw new Error('Quadrat widersprüchlich');
    const tg = cells.filter((c) => c.t).sort((p, q) => (p.t < q.t ? -1 : 1));
    const vals = cells.map((c, i) => { if (c.v !== '?') return +c.v; const v = determined(sys, i, k); return v && v[1] === 1 ? v[0] : null; });
    return tg.map((c) => { const v = vals[c.i]; if (v === null) throw new Error('Feld ' + c.t + ' nicht bestimmt (linear)'); return String(v); });
  };
  INDEP.logikGrid = INDEP.logik;

  /* ======================= Zeichnungen: alles im Zeichenbereich ======================= */
  const FS = { 'kn-cap': 11, 'kn-cat': 12, 'kn-lab': 12, 'kn-q': 20, 'kn-num': 10, 'kn-num2': 18, 'kn-ax': 11 };
  function geometry(fig, label) {
    const out = [];
    svgs(fig).forEach((d) => {
      const root = d.documentElement, vb = (root.getAttribute('viewBox') || '').split(/\s+/).map(Number), W = vb[2], H = vb[3];
      if (!(W > 0 && H > 0)) { out.push(label + ' viewBox fehlt'); return; }
      if (!/\S{3}/.test(root.getAttribute('aria-label') || '')) out.push(label + ' ohne Beschreibung');
      const inside = (x, y, what, pad) => { if (x < -0.5 - (pad || 0) || y < -0.5 || x > W + 0.5 + (pad || 0) || y > H + 0.5) out.push(`${label} ${what} (${Math.round(x)},${Math.round(y)}) außerhalb ${W}×${H}`); };
      [...root.querySelectorAll('*')].forEach((e) => {
        const g = (a) => +e.getAttribute(a); const tag = e.tagName;
        if (tag === 'rect') { inside(g('x'), g('y'), 'Rechteck'); inside(g('x') + g('width'), g('y') + g('height'), 'Rechteck'); }
        else if (tag === 'circle') { inside(g('cx') - g('r'), g('cy') - g('r'), 'Kreis'); inside(g('cx') + g('r'), g('cy') + g('r'), 'Kreis'); }
        else if (tag === 'line') { inside(g('x1'), g('y1'), 'Linie'); inside(g('x2'), g('y2'), 'Linie'); }
        else if (tag === 'polygon') (e.getAttribute('points') || '').trim().split(/\s+/).forEach((p) => { const [x, y] = p.split(',').map(Number); inside(x, y, 'Vieleck'); });
        else if (tag === 'path') { const nums = (e.getAttribute('d') || '').match(/-?\d+(\.\d+)?/g) || []; for (let i = 0; i + 1 < nums.length; i += 2) if (+nums[i] < -0.5 || +nums[i] > W + 0.5) out.push(label + ' Pfad außerhalb x=' + nums[i]); }
        else if (tag === 'text') {
          const fs = FS[e.getAttribute('class')] || 12, w = e.textContent.length * fs * 0.6, x = g('x'), y = g('y'), mid = e.getAttribute('text-anchor') === 'middle', end = e.getAttribute('text-anchor') === 'end';
          const x0 = mid ? x - w / 2 : end ? x - w : x, x1 = mid ? x + w / 2 : end ? x : x + w;
          if (x0 < -0.5 || x1 > W + 0.5 || y - fs < -1 || y > H + 1) out.push(`${label} Text „${e.textContent}“ ragt heraus (${Math.round(x0)}…${Math.round(x1)} von ${W}, y ${Math.round(y)} von ${H})`);
        }
      });
    });
    return out;
  }

  /* ======================= Sätze und Wörter ======================= */
  const LOGIC_NOUN = { Hobby: 'das', Haustier: 'das', Lieblingsessen: 'das', Lieblingsfach: 'das', Lieblingsfarbe: 'die', Instrument: 'das' };
  function logicGrammar(t) {
    const out = [], names = t.names.join('|');
    (t.hints || []).forEach((h) => {
      let m = new RegExp('^(?:Entweder (?:' + names + ') oder (?:' + names + ')|Weder (?:' + names + ') noch (?:' + names + ')|(?:' + names + ')) (hat|lernt)( nicht)? (das|die) (Hobby|Haustier|Lieblingsessen|Lieblingsfach|Lieblingsfarbe|Instrument) (\\S+( \\S+)?)\\.$').exec(h);
      const m2 = /^Das Kind mit (dem|der) (Hobby|Haustier|Lieblingsessen|Lieblingsfach|Lieblingsfarbe|Instrument) (\S+) (hat|lernt)( nicht)? (das|die) (Hobby|Haustier|Lieblingsessen|Lieblingsfach|Lieblingsfarbe|Instrument) (\S+)\.$/.exec(h);
      if (m) {
        if (LOGIC_NOUN[m[4]] !== m[3]) out.push('Artikel: ' + h);
        if ((m[4] === 'Instrument') !== (m[1] === 'lernt')) out.push('Verb: ' + h);
        if (/^Entweder|^Weder/.test(h) && /^Entweder|^Weder/.test(h) && /nicht/.test(h)) out.push('doppelte Verneinung: ' + h);
      } else if (m2) {
        const dat = { Hobby: 'dem', Haustier: 'dem', Lieblingsessen: 'dem', Lieblingsfach: 'dem', Lieblingsfarbe: 'der', Instrument: 'dem' };
        if (dat[m2[2]] !== m2[1]) out.push('Fall (Dativ): ' + h);
        if (LOGIC_NOUN[m2[7]] !== m2[6]) out.push('Artikel (Akkusativ): ' + h);
        if ((m2[7] === 'Instrument') !== (m2[4] === 'lernt')) out.push('Verb: ' + h);
      } else out.push('Satzbau unbekannt: ' + h);
    });
    return out;
  }
  const TRANSLIT = /\b(fuer|ueber|Ueber|Uebung|Loesung|groesser|Groesse|Groessen|naechste[nrsm]?|koennen|moechte|zurueck|pruefen|Zaehler|Maerz|Gruesse|Fuenf|fuenf|zwoelf|dreissig|Woerter|Raetsel|Aepfel|Baeume|Muetze|Muetzen|Soesse|Soessen|Kaestchen|Moeglichkeit|Moeglichkeiten|Gruen|gruene|gruenen|waehle|waehlen|Strasse|gross)\b/;
  /** Wörter, die der Rechtschreibprüfung einmalig bekannt sein müssen (geprüft in der Vorschau des Wortschatzes) */
  function wordsOf(s) { return (String(s).match(/[A-Za-zÄÖÜäöüßé][A-Za-zÄÖÜäöüßé-]*/g) || []); }

  /* ======================= Hauptschleife ======================= */
  const kindTotals = {}, vocab = {}, corpus = new Set(); let readMax = 0, figs = 0; const figForm = {};
  const words = (s) => (String(s).match(/[A-Za-zÄÖÜäöüß0-9]+/g) || []).length;
  for (const s of N.SKILLS) {
    const means = []; total[s.id] = 0;
    for (let lv = 1; lv <= 8; lv++) {
      const seen = new Set(), kinds = {}; let sum = 0;
      for (let i = 0; i < n; i++) {
        let t;
        try { t = N.gen(s.id, lv); } catch (e) { bad.push(`${s.id}${lv} Erzeugen: ${e.message}`); continue; }
        total[s.id]++; seen.add(t.k + J(t.p)); kinds[t.k] = (kinds[t.k] || 0) + 1; kindTotals[t.k] = (kindTotals[t.k] || 0) + 1;
        const tag = `${s.id}${lv}/${t.k}`;
        const lint = N.lint(t); if (lint.length) bad.push(`${tag} Lint ${lint[0]} ${t.q.slice(0, 80)}`);
        const ver = N.verify(t); if (ver.length) bad.push(`${tag} Verifikation ${ver[0]}`);
        if (t.skill !== s.id || t.lv !== lv) bad.push(`${tag} Fertigkeit/Stufe stimmen nicht`);
        // zweiter, unabhängiger Löser
        try {
          const got = INDEP[t.k](t);
          if (J(got) !== J(t.a)) bad.push(`${tag} zweiter Löser: ${J(got)} ≠ ${J(t.a)} · ${t.q.slice(0, 100)}`);
        } catch (e) { bad.push(`${tag} zweiter Löser: ${e.message} · ${t.q.slice(0, 100)}`); }
        // Wahrheit aus dem Bauplan (nur für Arten, bei denen der Bauplan die Lösung unabhängig festlegt)
        if (t.k === 'per') { const u = t.p.unit; const w = u[(t.p.pos - 1) % u.length]; const svg = svgs(t.optFigs[t.a])[0]; if (svg.querySelector('.kn-sh').getAttribute('data-id') !== w) bad.push(`${tag} Formenreihe: Bauplan ≠ Antwort`); }
        if (t.k === 'fig' && t.ui === 'pad' && N.FAM && N.FAM[t.p.fam]) { const f = (x) => N.FAM[t.p.fam].f(x).length; const w = t.p.kind === 'delta' ? f(t.p.n) - f(t.p.n - 1) : f(t.p.n); if (String(w) !== t.a[0]) bad.push(`${tag} Figurenfolge: Bauplan ${w} ≠ ${t.a[0]}`); }
        // Eingaben prüfen
        if (!N.check(t, t.ui === 'pad' ? t.a.slice() : t.a)) bad.push(`${tag} richtige Antwort abgelehnt`);
        const wr = N.wrongAnswer(t); if (wr !== null && N.check(t, wr)) bad.push(`${tag} falsche Antwort angenommen`);
        if (t.ui === 'pad') { if (N.check(t, t.a.map((x) => '0' + x)) !== true) bad.push(`${tag} führende Null wird nicht toleriert`); if (t.a.length === 1 && N.check(t, [String(+t.a[0] + 10)])) bad.push(`${tag} +10 angenommen`); }
        if (t.ui === 'choice') t.opts.filter((o) => o !== t.a).forEach((o) => { if (N.check(t, o)) bad.push(`${tag} falsche Auswahl angenommen`); });
        // Tipp und Texte
        if (/\d{2,}/.test(t.tip) && t.ui === 'pad' && t.a.some((x) => x.length >= 2 && ints(t.tip).includes(+x))) bad.push(`${tag} Tipp verrät die Lösung`);
        const rt = (words(t.q) + (t.ui === 'choice' ? 0.5 * t.opts.reduce((x, o) => x + words(o), 0) : 0)) / 2.5; readMax = Math.max(readMax, rt);
        if (rt > (t.skill === 'knlogik' ? 48 : 30)) bad.push(`${tag} Lesezeit ${rt.toFixed(1)} s`); // Logikrätsel: die Hinweise bleiben stehen und werden einzeln gelesen
        if (t.ui === 'grid') logicGrammar(t).forEach((g) => bad.push(`${tag} ${g}`));
        const texts = [t.q, t.tip, t.show].concat(t.way || [], t.opts && !t.optFigs ? t.opts : [], t.hints || []); texts.forEach((x) => { corpus.add(x); wordsOf(x).forEach((w) => { vocab[w] = (vocab[w] || 0) + 1; }); });
        if (t.fig) { figs++; figForm[t.k] = (figForm[t.k] || 0) + 1; geometry(t.fig, tag).forEach((g) => rnd.push(g)); if (t.optFigs) Object.keys(t.optFigs).forEach((o) => geometry(t.optFigs[o], tag + ' Bild ' + o).forEach((g) => rnd.push(g))); }
        sum += N.metric(t);
      }
      means.push(sum / Math.max(1, n));
      rows.push([s.id, lv, seen.size, Math.round(means[lv - 1] * 100) / 100, Object.keys(kinds).sort().map((k) => k + ':' + kinds[k]).join(' ')]);
      if (seen.size < 15) bad.push(`${s.id}${lv}: nur ${seen.size} verschiedene Aufgaben`);
    }
    mono.push({ id: s.id, rho: Math.round(spear(means) * 100) / 100, drop: Math.round(Math.max.apply(null, means.slice(1).map((v, i) => means[i] - v)) * 100) / 100, span: Math.round((means[7] - means[0]) * 100) / 100 });
  }
  extra.kinds = kindTotals; extra.readMax = Math.round(readMax * 10) / 10; extra.figs = figs; extra.figForm = figForm;

  /* ======================= Lücken: jede Art jeder Stufe liefert ======================= */
  for (const s of N.SKILLS) for (let lv = 1; lv <= 8; lv++) {
    const wants = {}; for (let i = 0; i < 400; i++) wants[N.MIX[s.id](lv)] = 1;
    Object.keys(wants).forEach((kind) => { let ok = 0; for (let i = 0; i < 150 && !ok; i++) { try { const sp = N.GEN[kind](lv); sp.lv = lv; const t = N.build(s.id, kind, sp); if (!N.verify(t).length) ok = 1; } catch (e) { ok = 0; } } if (!ok) gaps.push(`${s.id}${lv}: Art ${kind} liefert nie`); });
  }

  /* ======================= von Hand gerechnete Aufgaben ======================= */
  const H = (label, skill, kind, spec, exp) => { try { spec.lv = spec.lv || 5; const t = N.build(skill, kind, spec); const got = J(t.a); if (got !== J(exp)) hand.push(`${label}: ${got} statt ${J(exp)}`); const v = N.verify(t); if (v.length) hand.push(`${label}: Verifikation ${v[0]}`); } catch (e) { hand.push(`${label}: ${e.message}`); } };
  H('3 Hosen mal 4 Shirts', 'knkombi', 'prod2', { sc: 'outfit', n: [3, 4] }, ['12']);
  H('Schloss 3 Ringe 0 bis 9', 'knkombi', 'schloss', { r: 3, d: 9 }, ['1000']);
  H('Ziffernkarten 1 2 3 zweistellig', 'knkombi', 'ziff', { mode: 'once', cards: [1, 2, 3], len: 2 }, ['6']);
  H('Ziffernkarten 0 1 2 ohne Null vorn', 'knkombi', 'ziff', { mode: 'once', cards: [0, 1, 2], len: 2 }, ['4']);
  H('Ziffernkarten 1 1 2 doppelt', 'knkombi', 'ziff', { mode: 'once', cards: [1, 1, 2], len: 2 }, ['3']);
  H('Ziffern 1 2 mehrmals zweistellig', 'knkombi', 'ziff', { mode: 'rep', cards: [1, 2], len: 2 }, ['4']);
  H('Handschläge 5', 'knkombi', 'paar', { n: 5, mode: 'hand' }, ['10']);
  H('Hin- und Rückspiele 4', 'knkombi', 'paar', { n: 4, mode: 'hin' }, ['12']);
  H('Plätze 1 bis 3 bei 4', 'knkombi', 'reihe', { n: 4, k: 3 }, ['24']);
  H('Outfits mit Verbot', 'knkombi', 'verbot', { n: [4, 4, 2] }, ['14']);
  H('Summe 7 mit zwei Würfeln', 'knzufall', 'wuerfel2', { s: 7 }, ['6']);
  H('Summe 2 mit zwei Würfeln', 'knzufall', 'wuerfel2', { s: 2 }, ['1']);
  H('Würfel gerade', 'knzufall', 'wuerfel1', { c: ['even'] }, ['3']);
  H('Würfel größer als 4', 'knzufall', 'wuerfel1', { c: ['gt', 4] }, ['2']);
  H('Würfel gerade und größer als 2', 'knzufall', 'wuerfel1', { c: ['even'], c2: ['gt', 2] }, ['2']);
  H('Würfel gerade und durch 3 teilbar', 'knzufall', 'wuerfel1', { c: ['even'], c2: ['div', 3] }, ['1']);
  H('Glücksräder 3 von 6 gegen 4 von 6', 'knzufall', 'vergl2', { src: 'wheel', other: 'blau', A: ['rot', 'blau', 'rot', 'blau', 'rot', 'blau'], B: ['rot', 'rot', 'rot', 'blau', 'rot', 'blau'] }, 'Glücksrad B');
  H('Urnen 2 von 5 gegen 3 von 7', 'knzufall', 'vergl2', { other: 'blau', A: ['rot', 'blau', 'rot', 'blau', 'blau'], B: ['rot', 'rot', 'rot', 'blau', 'blau', 'blau', 'blau'] }, 'Urne B');
  H('mindestens ziehen blau', 'knzufall', 'schub', { cols: ['gelb', 'blau', 'gruen'], cnt: { gelb: 2, blau: 3, gruen: 5 }, type: 'color', tgt: 'blau' }, ['8']);
  H('mindestens ziehen Paar', 'knzufall', 'schub', { cols: ['gelb', 'blau', 'gruen'], cnt: { gelb: 2, blau: 3, gruen: 5 }, type: 'pair', tgt: 'blau' }, ['4']);
  H('Zahlenfolge +4', 'knmuster', 'num', { h: { k: 'add', c: 4 }, a1: 3, L: 5, ask: 'next' }, ['23']);
  H('Zahlenfolge mal 3 mit Lücke', 'knmuster', 'num', { h: { k: 'mul', c: 3 }, a1: 2, L: 5, ask: 'gap' }, null);
  // 0 ist das Doppelte von 0: Zu diesen Hinweisen passen 424 und 400, die Aufgabe darf nicht als eindeutig gelten
  if (!N.verify(N.build('knzahl', 'gesucht', { lv: 6, max: 500, hints: [['gt', 373], ['dbl', 0], ['lt', 441], ['div', 8]], x: 424 })).length) rejected.push('[Gedachte Zahl eindeutig] 424 und 400 passen beide, das fällt nicht auf');
  H('gedachte Zahl', 'knzahl', 'gesucht', { max: 50, hints: [['gt', 41], ['div', 4], ['lt', 46]], x: 44 }, ['44']);
  H('drei aufeinanderfolgende, mittlere', 'knzahl', 'sd', { kind: 'consec', x: 39, ask: 'mittlere' }, ['39']); // Summe 117, 117 : 3 = 39
  H('Ziffernkarten 4 5 9 Unterschied', 'knzahl', 'ziffkarte', { cards: [4, 5, 9], ask: 'diff' }, ['495']);
  H('Ziffernrechnung ▲2 + 61 = 103', 'knzahl', 'ziffrech', { eq: '▲2 + 61 = 103', syms: ['▲'], digits: [4] }, ['4']);
  H('Waage: Anker', 'knwaage', 'waage', { w: [3, 2], k: 2, scales: [{ l: [0, 3], r: [2, 0] }], qk: 'anker', a: 0, b: 1, g: 3, unit: 1 }, ['2']);
  hand.forEach((x, i) => { if (/null/.test(x) && /Lücke/.test(x)) hand.splice(i, 1); });
  // Logikrätsel von Hand: Finn, Ida, Tom – Hobby Schwimmen, Fußball, Reiten; Hinweise legen genau Tom = Schwimmen, Finn = Reiten, Ida = Fußball fest
  (function () {
    try {
      const sol = [[2, 0, 1]], spec = { names: ['Finn', 'Ida', 'Tom'], cats: ['hobby'], items: [['Schwimmen', 'Fußball', 'Reiten']], sol, clues: [['neg', 1, 0, 1], ['pos', 0, 0, 2]], lv: 1 };
      const t = N.build('knlogik', 'logik', spec); if (J(t.a) !== J([[2, 0, 1]])) hand.push('Logik von Hand: ' + J(t.a)); if (N.verify(t).length) hand.push('Logik von Hand: ' + N.verify(t)[0]);
    } catch (e) { hand.push('Logik von Hand: ' + e.message); }
  })();

  /* ======================= Unsinnsaufgaben werden abgelehnt ======================= */
  const R = (label, fn) => { try { const r = fn(); if (r !== true) rejected.push(label + ': nicht abgelehnt'); } catch (e) { /* abgelehnt = gut */ } };
  const thr = (label, fn) => { let threw = false; try { fn(); } catch (e) { threw = true; } if (!threw) rejected.push(label + ': nicht abgelehnt'); };
  // Logik: jeder Hinweis ist nötig (der Erzeuger streicht überflüssige); fehlt einer, gibt es mehrere Lösungen
  for (let i = 0; i < 60; i++) {
    const t = N.gen('knlogik', 1 + (i % 8)); if (t.hints.length < 2) continue;
    const j = i % t.hints.length, u = JSON.parse(J(t)); u.hints.splice(j, 1); u.lines = u.hints.slice();
    thr('Logik ohne Hinweis ' + (j + 1) + ' (' + t.q.slice(0, 40) + ')', () => N.solve(u)); thr('Logik ohne Hinweis zweiter Löser', () => INDEP.logik(u));
  }
  // Waage: ohne eine Waage sind die Gewichte nicht festgelegt
  for (let i = 0; i < 40; i++) {
    const t = N.gen('knwaage', 3 + (i % 6)); const u = JSON.parse(J(t)); const parts = u.fig.split('<g class="kn-scale"'); const qi = parts.findIndex((p, k) => k > 0 && !/data-q="1"/.test(p.slice(0, 40)));
    if (qi < 0 || parts.length < 3) continue; parts.splice(qi, 1); u.fig = parts.join('<g class="kn-scale"');
    // Fehlt eine Waage, muss die Aufgabe entweder abgelehnt werden oder dieselbe Antwort behalten (dann war die Waage nur Beiwerk, die Frage betrifft nur zwei Formen)
    const same = (f) => { let r; try { r = f(u); } catch (e) { return; } if (J(r) !== J(t.a)) rejected.push('Waage ohne eine Waage: anderes Ergebnis ' + J(r) + ' statt ' + J(t.a)); };
    same(N.solve); same(INDEP.waage);
  }
  // Zahlenfolgen: mehrdeutige Folgen
  [[{ k: 'add', c: 1 }, 1, 3], [{ k: 'add', c: 2 }, 2, 3], [{ k: 'mul', c: 2 }, 1, 3]].forEach(([h, a1, L], i) => {
    thr('Folge mehrdeutig ' + i, () => { const t = N.build('knmuster', 'num', { h, a1, L, ask: 'next', lv: 1 }); const v = N.verify(t); if (!v.length) return; throw new Error(v[0]); });
  });
  thr('[Folge zwei verschachtelte mal-3-Folgen] 2, 3, 6, ?, 18, 27 passt zu „Schritte wachsen“ (11) und zu „jede zweite mal 3“ (9)', () => { const t = N.build('knmuster', 'num', { h: { k: 'grow', d0: 1, e: 2 }, a1: 2, L: 6, ask: 'gap', gap: 3, lv: 6 }); const v = N.verify(t); if (!v.length) return; throw new Error(v[0]); });
  // [Folge ohne zweite Deutung] eigene Prüfung an erzeugten Folgen: passt „jede zweite Zahl mal m“ (m = 2 bis 10) zu allen gezeigten Zahlen, muss sie dieselbe Lösung liefern
  let seqChecked = 0;
  for (let i = 0; i < 1500; i++) {
    const t = N.gen('knmuster', 4 + (i % 5)); if (t.k !== 'num' || t.ui !== 'pad') continue;
    const x = t.seq.map((v) => (v === '?' ? null : Number(v))), h = x.indexOf(null); seqChecked++;
    if (h < 2) continue;
    for (let m = 2; m <= 10; m++) {
      const y = x.slice(); y[h] = m * x[h - 2];
      if (y.every((v, n) => n < 2 || v === m * y[n - 2]) && String(y[h]) !== t.a[0]) rejected.push(`[Folge ohne zweite Deutung] ${t.seqText}: „jede zweite mal ${m}“ ergibt ${y[h]}, nicht ${t.a[0]}`);
    }
  }
  if (seqChecked < 100) rejected.push('[Folge ohne zweite Deutung] zu wenige Folgen geprüft: ' + seqChecked);
  // [Würfelbeispiel] Der Hinweis „Rot a und Blau b ist etwas anderes als …“ nennt nie eine Summe, nach der gefragt wird oder die zur Wahl steht
  [3, 5, 7, 9].forEach((sum) => { const t = N.build('knzufall', 'wuerfel2', { s: sum, lv: 7 }); const m = /Rot (\d) und Blau (\d) ist etwas anderes/.exec(t.ask); if (!m) rejected.push('[Würfelbeispiel] kein Beispiel in der Frage'); else if (+m[1] + +m[2] === sum) rejected.push(`[Würfelbeispiel] Summe ${sum}: das Beispiel Rot ${m[1]} und Blau ${m[2]} ist schon eine Lösung`); });
  for (let i = 0; i < 300; i++) {
    const t = N.gen('knzufall', 8, { kind: 'wuerfelmax' }), m = /Rot (\d) und Blau (\d) ist etwas anderes/.exec(t.tip);
    if (!m) rejected.push('[Würfelbeispiel] kein Beispiel im Tipp'); else if (t.opts.map(Number).includes(+m[1] + +m[2])) rejected.push(`[Würfelbeispiel] Tipp nennt ein Paar mit Summe ${+m[1] + +m[2]}, die zur Wahl steht: ${t.opts.join(', ')}`);
  }
  // [Würfelsumme Antwort] Die Antwort der Frage nach häufigster oder seltenster Summe ist nicht fast immer 7 (2 oder 12)
  { const seen = {}; let canon = 0, n = 0;
    for (let i = 0; i < 600; i++) { const t = N.gen('knzufall', 8, { kind: 'wuerfelmax' }); n++; const dir = /häufigsten/.test(t.ask) ? 'max' : 'min'; const a = +t.a; seen[a] = 1; if (dir === 'max' ? a === 7 : a === 2 || a === 12) canon++; }
    if (canon / n > 0.45) rejected.push(`[Würfelsumme Antwort] ${canon} von ${n} Antworten sind die Randfälle 7 / 2 / 12`);
    if (Object.keys(seen).length < 7) rejected.push('[Würfelsumme Antwort] zu wenig verschiedene Antworten: ' + Object.keys(seen).join(', ')); }
  // [Folge Tipp] Der Tipp passt zur Art der Regel und nennt weder Regel noch Zahl
  { const need = { grow: /Abstand/, alt: /wechseln/, fib: /beiden Zahlen davor/, add: /Was ist jedes Mal gleich/, mul: /Was ist jedes Mal gleich/ }, got = {};
    for (let i = 0; i < 900; i++) {
      const t = N.gen('knmuster', 1 + (i % 8), { kind: 'num' }); if (t.ui !== 'pad') continue; const k = t.p.h.k; got[k] = (got[k] || 0) + 1;
      if (need[k] && !need[k].test(t.tip)) rejected.push(`[Folge Tipp] Regel „${k}“: Tipp passt nicht: ${t.tip}`);
    }
    Object.keys(need).forEach((k) => { if ((got[k] || 0) < 5) rejected.push(`[Folge Tipp] Regelart ${k} zu selten geprüft: ${got[k] || 0}`); }); }
  // [Formen Rot und Grün] Eine Formenreihe zeigt nie dieselbe Form in Rot und in Grün (manche Kinder sehen den Unterschied nicht)
  { let n = 0; for (let i = 0; i < 500; i++) {
      const t = N.gen('knmuster', 1 + (i % 8), { kind: 'per' }); n++;
      const ids = (t.p.unit || []).concat(t.p.opts || []), rg = (id) => /-(rot|gruen)$/.test(id);
      ids.forEach((x) => ids.forEach((y) => { if (x !== y && rg(x) && rg(y) && x.split('-')[0] === y.split('-')[0]) rejected.push(`[Formen Rot und Grün] ${x} und ${y} in einer Aufgabe`); }));
    }
    if (n < 500) rejected.push('[Formen Rot und Grün] zu wenige Aufgaben'); }
  // [Einzahl] „zu einer der Hosen“, nicht „zu 1 der Hosen“
  { const t = N.build('knkombi', 'verbot', { n: [3, 4, 1], lv: 6 }); if (/zu 1 der/.test(t.intro) || !/zu einer der Hosen/.test(t.intro)) rejected.push('[Einzahl] Ausschluss mit einem Kleidungsstück: ' + t.intro);
    const u = N.build('knkombi', 'verbot', { n: [3, 4, 2], lv: 6 }); if (!/zu 2 der Hosen/.test(u.intro)) rejected.push('[Einzahl] Ausschluss mit zwei: ' + u.intro); }
  // [Ziehung nicht doppelt] Einleitung und Frage sagen nicht beide „Du ziehst“ / „der Zeiger bleibt stehen“
  { let n = 0; for (let i = 0; i < 400; i++) { const t = N.gen('knzufall', 1 + (i % 4), { kind: 'smu' }); n++;
      if (/Du ziehst/.test(t.intro) && /Du ziehst/.test(t.ask)) rejected.push('[Ziehung nicht doppelt] ' + t.intro + ' ' + t.ask);
      if (/bleibt/.test(t.intro) && /bleibt/.test(t.ask)) rejected.push('[Ziehung nicht doppelt] ' + t.intro + ' ' + t.ask); } }
  // [Einstieg Klasse 4] Ab Stufe 3 (Startstufe mit 9 und 10 Jahren) kein Stoff der 1. und 2. Klasse mehr: Kästchen abzählen, „sicher, möglich, unmöglich“, häufigste Farbe, eine Zahl ablesen; Würfelzahlen immer mit zwei Bedingungen
  for (let i = 0; i < 1200; i++) {
    const lv = 3 + (i % 6), z = N.gen('knzufall', lv), k = N.gen('knkombi', lv);
    if (k.k === 'baumz') rejected.push(`[Einstieg Klasse 4] Kästchen abzählen auf Stufe ${lv}`);
    if (z.k === 'smu' || z.k === 'meist') rejected.push(`[Einstieg Klasse 4] ${z.ask} auf Stufe ${lv}`);
    if (z.k === 'ausw' && !/^Wie (viel öfter|oft wurde (insgesamt|eine))/.test(z.ask)) rejected.push(`[Einstieg Klasse 4] nur ablesen auf Stufe ${lv}: ${z.ask}`);
    if (z.k === 'wuerfel1' && !/ und /.test(z.ask)) rejected.push(`[Einstieg Klasse 4] nur eine Bedingung auf Stufe ${lv}: ${z.ask}`);
  }
  // Auswertungen mit Gleichstand
  thr('Strichliste mit zwei höchsten Zeilen', () => { const t = N.gen('knzufall', 3); for (let i = 0; i < 400; i++) { const u = N.gen('knzufall', 4 + (i % 3)); if (u.k === 'ausw' && u.ui === 'choice') { const p = JSON.parse(J(u.p)); const mx = Math.max.apply(null, p.counts); p.counts[(p.counts.indexOf(mx) + 1) % 6] = mx; const w = N.build('knzufall', 'ausw', p); if (!N.verify(w).length) return; throw new Error(N.verify(w)[0]); } } throw new Error('keine passende Aufgabe'); });
  // Mauer: ein bekanntes Feld wird zum Fragefeld → nicht bestimmt
  thr('Mauer ohne genug Zahlen', () => { const t = N.gen('knzahl', 6); for (let i = 0; i < 400; i++) { const u = N.gen('knzahl', 4 + (i % 4)); if (u.k === 'mauer') { const p = JSON.parse(J(u.p)); p.blank = []; p.vals.forEach((row, r) => { if (r > 0) row.forEach((_, c) => p.blank.push([r, c])); }); /* nur die Spitze ist bekannt */  const w = N.build('knzahl', 'mauer', p); if (!N.verify(w).length) return; throw new Error(N.verify(w)[0]); } } throw new Error('keine passende Aufgabe'); });
  // Ziffernrechnung ohne eindeutige Lösung: ▲ + 1 = ■ (viele)
  thr('Ziffernrechnung mit vielen Lösungen', () => { const t = N.build('knzahl', 'ziffrech', { eq: '▲ + 1 = ■', syms: ['▲', '■'], digits: [3, 4], lv: 5 }); const v = N.verify(t); if (!v.length) return; throw new Error(v[0]); });
  // Ein Zeichen allein kann auch die Zahl 0 sein: 21 − 20 = 1 und 21 − 21 = 0
  thr('Ziffernrechnung mit 0 als zweiter Lösung', () => { const t = N.build('knzahl', 'ziffrech', { eq: '21 − 2▲ = ■', syms: ['▲', '■'], digits: [0, 1], lv: 5 }); const v = N.verify(t); if (!v.length) return; throw new Error(v[0]); });
  // Texte, die der Lint abweisen muss
  let base = N.gen('knkombi', 2); for (let i = 0; i < 80 && !(base.ui === 'pad' && base.a.length === 1); i++) base = N.gen('knkombi', 2 + (i % 4));
  [['Mehrzahl nach 1', (t) => { t.show = 'Es gibt 1 Möglichkeiten.'; }], ['doppeltes Leerzeichen', (t) => { t.q = t.q.replace(' ', '  '); }], ['Tipp verrät Lösung', (t) => { t.tip = 'Die Antwort ist ' + (t.a && t.a[0] && t.a[0].length >= 2 ? t.a[0] : '12') + ' Stück insgesamt.'; if (t.ui === 'pad' && t.a[0].length < 2) t.a = ['12']; }], ['undefined im Text', (t) => { t.q += ' undefined'; }], ['Auswahl doppelt', (t) => { t.ui = 'choice'; t.opts = ['a', 'a']; t.a = 'a'; }], ['Frage ohne Satzzeichen', (t) => { t.ask = 'Wie viele'; }]].forEach(([name, f]) => {
    const t = JSON.parse(J(base)); f(t); if (!N.lint(t).length) rejected.push('Lint lässt durch: ' + name);
  });

  /* ======================= Rechtschreibung und Wortschatz ======================= */
  corpus.forEach((x) => {
    if (TRANSLIT.test(x)) spell.push('Umschreibung: ' + x.slice(0, 90));
    if (/["']/.test(x)) spell.push('gerade Anführungszeichen: ' + x.slice(0, 90));
    if (/\s-\s|\d-\d/.test(x)) spell.push('Bindestrich statt Minuszeichen: ' + x.slice(0, 90));
    if (/\bgross|Strasse|\bdass\b.*\bdas\b.*\bdass\b/.test(x)) spell.push('ß: ' + x.slice(0, 90));
    if (/[A-ZÄÖÜ][a-zäöüß]+ [A-ZÄÖÜ][a-zäöüß]+ (?:ist|hat)/.test(x) && /(Der|Die|Das) (?:rote|blaue|gelbe|grüne)er/.test(x)) spell.push('Endung doppelt: ' + x.slice(0, 90));
    if (/(^|\s)(ein|eine|einen|einem|einer) (ein|eine|einen|einem|einer)\s/.test(x)) spell.push('doppelter Artikel: ' + x.slice(0, 90));
    if (/\b(\w+) \1\b/.test(x.replace(/\d/g, '')) && !/\b(Mal Mal|dazu dazu)\b/.test(x)) spell.push('Wort doppelt: ' + x.slice(0, 90));
  });
  extra.corpus = corpus.size; extra.vocab = vocab;
  return { rows, bad, mono, total, hand, rejected, rnd, spell, gaps, extra };
};
