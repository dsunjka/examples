/* ==========================================================================
   M5.2 „Plus und Minus, Rechenstrecke“ (Plan docs/gymnasium/KONZEPT.md 4.1): Erzeuger, Löser, Erklärungen und die Prüflogik der drei
   eigenen Aufgabentypen. Ohne Oberfläche und ohne DOM: läuft im Browser und in Node (module.exports). Oberfläche und Anmeldung:
   m5-strich.js (muss NACH dieser Datei geladen werden).

   Acht Fertigkeiten (Schlüssel m5-strich-…) mit je acht Stufen:
     strecke (Sprünge auf der Rechenstrecke), spalten (schriftlich, Abziehverfahren), vorzeichen, terme (Klammern, Fachbegriffe),
     gleichung (durch Umkehren, keine Äquivalenzumformung), vorteil (Rechengesetze, geschickt zusammenfassen), ueberschlag, fehler.

   Der Löser solve(t) liest NUR, was das Kind sieht (Frage, Antwortmöglichkeiten, Zahlen der Rechnung), nie die gespeicherte Lösung.
   Erklärungen: explain(given, res) je Aufgabe nennt den erkannten Fehler (falsche Richtung, Übertrag, Klammer, Umkehraufgabe …),
   sonst den nächsten Rechenschritt, nie das Ergebnis.
   ========================================================================== */
(function (root) {
  'use strict';
  const Z = root ? root.LT.gym.zahl : require('./_zahl');

  /* ---------------- Schreibweisen ---------------- */
  const F = (n) => Z.fmt(n); // 1.234 und echtes Minuszeichen
  const S = (n) => (n < 0 ? '−' : '+') + F(Math.abs(n)); // mit Vorzeichen
  const B = (n) => '(' + S(n) + ')';
  const N = (n) => (n < 0 ? '(' + F(n) + ')' : F(n)); // negative Zahl hinter einem Rechenzeichen
  const abs = Math.abs;
  const sum = (l) => l.reduce((a, b) => a + b, 0);
  const uniq = (l) => Array.from(new Set(l));
  const sgn = (n) => (n < 0 ? -1 : 1);
  const roundTo = (x, p) => sgn(x) * Math.floor((abs(x) + p / 2) / p) * p; // ab 5 aufrunden (vom Betrag aus)
  const PLACE = { 10: 'Zehner', 100: 'Hunderter', 1000: 'Tausender', 10000: 'Zehntausender', 100000: 'Hunderttausender', 1000000: 'Millionen' };
  const nonzero = (R, lo, hi) => { let v = 0; while (!v) v = R.int(lo, hi); return v; };
  const signed = (R, lo, hi) => (R.chance(0.5) ? -1 : 1) * R.int(lo, hi);
  /** Zahl mit genau len Stellen */
  const big = (R, len) => R.int(10 ** (len - 1), 10 ** len - 1);

  /** Term aus Text rechnen („−8 − (−5) + 3“): +, −, Klammern, Tausenderpunkte. Für den Löser. */
  function evalTerm(text) {
    const s = String(text).replace(/−/g, '-').replace(/(\d)\.(?=\d{3})/g, '$1').replace(/\s+/g, '');
    let i = 0;
    const atom = () => {
      if (s[i] === '-') { i++; return -atom(); }
      if (s[i] === '+') { i++; return atom(); }
      if (s[i] === '(') { i++; const v = expr(); if (s[i] !== ')') throw new Error('Klammer fehlt: ' + text); i++; return v; }
      const m = /^\d+/.exec(s.slice(i));
      if (!m) throw new Error('kein Term: ' + text);
      i += m[0].length;
      return Number(m[0]);
    };
    const expr = () => { let v = atom(); while (s[i] === '+' || s[i] === '-') { const op = s[i++]; const w = atom(); v = op === '+' ? v + w : v - w; } return v; };
    const out = expr();
    if (i !== s.length) throw new Error('kein Term: ' + text);
    return out;
  }
  /** Lineare Gleichung mit x oder □ durch Einsetzen lösen (Löser). */
  function solveEq(line) {
    const [l, r] = String(line).split('=');
    const f = (x) => evalTerm(l.replace(/[x□]/g, '(' + x + ')')) - evalTerm(r.replace(/[x□]/g, '(' + x + ')'));
    const f0 = f(0), k = f(1) - f0;
    return -f0 / k;
  }

  /* ---------------- Erklärungen zu Zahlenantworten ---------------- */
  /** Eingabe → ganze Zahl oder null */
  const val = (given) => { const p = Z.parse(given); return p.ok && p.q.d === BigInt(1) ? Number(p.q.n) : null; };
  const SIGN_RULE = 'Der Betrag stimmt, aber das Vorzeichen nicht. Überlege, auf welcher Seite der Null du landest.';
  /** Erklärung zu einer einzelnen Zahl: erkannte Fehler (cands), Vorzeichen, knapp daneben, sonst der nächste Schritt (how). */
  function why1(a, v, cands, how) {
    if (v === null) return how;
    const hit = (cands || []).find((c) => c[0] === v && c[0] !== a);
    if (hit) return hit[1];
    if (a !== 0 && v === -a) return SIGN_RULE + ' ' + how;
    const d = abs(v - a);
    // knapp daneben in genau einer Stelle: die Stelle nennen, nicht den Abstand (der würde das Ergebnis fast verraten)
    const place = [1, 10, 100, 1000, 10000, 100000, 1000000].indexOf(d);
    if (place >= 0) return `Fast richtig: Prüfe den Schritt bei ${COLS_AT[place]} noch einmal. ` + how;
    return how;
  }
  /** Aufgabe mit einer Zahleneingabe. cands: [[falscheZahl, Erklärung]] */
  const inp = (k, q, a, tip, sol, how, cands, extra) => Object.assign({ type: 'input', k, q, a, form: 'int', tip, sol,
    explain: (given) => why1(a, val(given), cands, how) }, extra || {});
  /** Mehrere Felder. fields: [{ label, a, cands, how }] */
  const multi = (k, q, fields, tip, sol, extra) => Object.assign({ type: 'input', k, q, tip, sol,
    fields: fields.map((f) => ({ label: f.label, a: f.a, form: 'int' })),
    explain: (given, res) => {
      const i = (res.wrong && res.wrong[0]) || 0, f = fields[i];
      return `Beim Feld „${f.label}“: ` + why1(f.a, val([].concat(given)[i]), f.cands, f.how);
    } }, extra || {});
  /** Auswahl: opts [[Text, Erklärung wenn falsch]], right = Text der richtigen */
  const pick = (k, q, opts, right, tip, sol, extra) => Object.assign({ type: 'choice', k, q,
    options: opts.map((o) => (o[1] ? { v: o[0], text: o[0], why: o[1] } : { v: o[0], text: o[0] })), a: right, tip, sol }, extra || {});

  /* ---------------- Zeichnungen (eigene SVG) ---------------- */
  const INK = '#2b2d42', LINE = '#2f6fc2', SOFT = '#e3efff';
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const txt = (x, y, s, size, extra) => `<text x="${x}" y="${y}" font-size="${size || 16}" font-weight="700" text-anchor="middle" fill="${INK}"${extra || ''}>${s}</text>`;
  const arc = (x1, x2, y, label) => {
    const mid = (x1 + x2) / 2, dir = x2 > x1 ? -1 : 1;
    return `<path d="M${x1} ${y} Q${mid} ${y - 44} ${x2} ${y}" fill="none" stroke="${LINE}" stroke-width="3"/>`
      + `<path d="M${x2} ${y} l${dir * 11} -5 l${-dir * 2} 11 z" fill="${LINE}"/>` + txt(mid, y - 28, label, 17);
  };
  /** Rechenstrecke (nicht maßstäblich): stops = Beschriftungen, jumps = Beschriftungen der Bögen; back: Sprung i geht nach links. */
  function strecke(stops, jumps, back) {
    const n = jumps.length, w = 360, gap = 290 / n, neg = back || [];
    let x = 35;
    const xs = [x];
    for (let i = 0; i < n; i++) xs.push((x += gap));
    // Bei Sprüngen nach links liegt der Start rechts: Stationen spiegeln, damit die Pfeile nach links zeigen
    const flip = neg.every(Boolean) && neg.length === n;
    const X = flip ? xs.map((v) => w - v) : xs;
    let s = `<line x1="8" y1="62" x2="352" y2="62" stroke="${INK}" stroke-width="2"/>`;
    X.forEach((v, i) => { s += `<circle cx="${v}" cy="62" r="5" fill="${INK}"/>` + txt(v, 86, stops[i], 15); });
    for (let i = 0; i < n; i++) s += arc(X[i], X[i + 1], 56, jumps[i]);
    return svg(w, 96, s);
  }
  /** Zahlenstrahl mit allen Teilstrichen; Start markiert, ein Bogen mit Beschriftung (Ziel unmarkiert). unit: Wert eines Abstands. */
  function strahl(lo, hi, from, d, unit = 1) {
    const w = 360, step = 330 / (hi - lo), X = (v) => Math.round((15 + (v - lo) * step) * 10) / 10;
    let s = `<line x1="4" y1="56" x2="356" y2="56" stroke="${INK}" stroke-width="2"/>`;
    // bei vielen Strichen stehen die Zahlen abwechselnd in zwei Zeilen: so bleiben sie auch auf dem Handy groß genug
    const two = step < 30;
    for (let v = lo; v <= hi; v++) s += `<line x1="${X(v)}" y1="50" x2="${X(v)}" y2="62" stroke="${INK}" stroke-width="${v === 0 ? 4 : 2}"/>` + txt(X(v), two && v % 2 ? 94 : 77, F(v * unit), 15);
    s += `<circle cx="${X(from)}" cy="56" r="6" fill="#d9480f"/>` + arc(X(from), X(from + d), 48, S(d * unit));
    return svg(w, two ? 100 : 90, s);
  }
  /** Thermometer (liegend) von −15 bis 15 Grad */
  function thermo(t) {
    const X = (v) => 30 + (v + 15) * 10;
    let s = `<rect x="22" y="22" width="316" height="20" rx="10" fill="#fff" stroke="${INK}" stroke-width="2"/>`
      + `<rect x="24" y="24" width="${X(t) - 24}" height="16" rx="8" fill="#e8590c"/><circle cx="20" cy="32" r="16" fill="#e8590c" stroke="${INK}" stroke-width="2"/>`;
    for (let v = -15; v <= 15; v++) s += `<line x1="${X(v)}" y1="44" x2="${X(v)}" y2="${v % 5 ? 50 : 56}" stroke="${INK}" stroke-width="${v === 0 ? 4 : 1.5}"/>` + (v % 5 ? '' : txt(X(v), 74, F(v), 16));
    return svg(360, 80, s);
  }
  /** Streifenbild: oben das Ganze, unten zwei Teile (Beschriftungen; „?“ für die gesuchte Zahl) */
  function streifen(total, p1, p2, share) {
    const x = 10 + Math.round(340 * Math.min(0.75, Math.max(0.25, share)));
    const box = (bx, y, bw, fill, label) => `<rect x="${bx}" y="${y}" width="${bw}" height="36" rx="6" fill="${fill}" stroke="${INK}" stroke-width="2"/>` + txt(bx + bw / 2, y + 24, label, 17);
    return svg(360, 90, box(10, 6, 340, SOFT, total) + box(10, 46, x - 10, '#fff4dc', p1) + box(x, 46, 350 - x, '#fff', p2));
  }

  /* ---------------- schriftlich rechnen ---------------- */
  const COLS = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen', 'Zehnmillionen', 'Hundertmillionen', 'Milliarden'];
  const COLS_AT = ['den Einern', 'den Zehnern', 'den Hundertern', 'den Tausendern', 'den Zehntausendern', 'den Hunderttausendern', 'den Millionen', 'den Zehnmillionen', 'den Hundertmillionen', 'den Milliarden'];
  const SHORT = ['E', 'Z', 'H', 'T', 'ZT', 'HT', 'M', 'ZM', 'HM', 'Md'];
  const digit = (n, c) => Math.floor(n / 10 ** c) % 10;
  const len = (n) => String(n).length;
  /** Spaltenweise: add = alle nums addieren; sub = von nums[0] die übrigen (Abziehverfahren). → [{ top, lows, in, digit, out }] */
  function columns(op, nums) {
    const n = Math.max.apply(null, nums.map(len)) + (op === '+' ? 1 : 0);
    const out = [];
    let c0 = 0;
    for (let c = 0; c < n; c++) {
      if (op === '+') {
        const lows = nums.map((x) => digit(x, c)), s = sum(lows) + c0;
        out.push({ lows, in: c0, digit: s % 10, out: Math.floor(s / 10) });
        c0 = Math.floor(s / 10);
      } else {
        const top = digit(nums[0], c), lows = nums.slice(1).map((x) => digit(x, c));
        let d = top - sum(lows) - c0, b = 0;
        while (d < 0) { d += 10; b++; }
        out.push({ top, lows, in: c0, digit: d, out: b });
        c0 = b;
      }
    }
    return out;
  }
  const columnResult = (op, nums) => (op === '+' ? sum(nums) : nums[0] - sum(nums.slice(1)));
  /** Anzahl der Spalten in der Oberfläche (verrät die Länge des Ergebnisses nicht) */
  const columnCount = (op, nums) => Math.max.apply(null, nums.map(len)) + (op === '+' ? 1 : 0);
  const termOf = (op, nums) => nums.map(F).join(op === '+' ? ' + ' : ' − ');
  function columnExplain(op, nums, text) {
    const a = columnResult(op, nums), v = Number(String(text).replace(/\s/g, ''));
    // ganze Rechnung verwechselt nur, wenn mehr als eine Spalte abweicht (sonst kann derselbe Wert auch ein Übertragsfehler sein)
    const several = String(v).length !== String(a).length || String(v).split('').filter((d, i) => d !== String(a)[i]).length > 1;
    if (several && op === '-' && v === sum(nums)) return 'Du hast addiert. Hier steht ein Minuszeichen: Die unteren Zahlen werden abgezogen.';
    if (several && op === '+' && v === abs(nums[0] - sum(nums.slice(1)))) return 'Du hast abgezogen. Hier steht ein Pluszeichen: Alle Zahlen werden zusammengezählt.';
    if (v === a * 10 || (a % 10 === 0 && v === a / 10)) return 'Die Ziffern stehen in den falschen Spalten: Beginne ganz rechts bei den Einern und lass keine Spalte aus.';
    const cols = columns(op, nums);
    const s = String(text).replace(/\s/g, '');
    const g = (c) => Number(s[s.length - 1 - c] || 0);
    let c = 0;
    while (c < cols.length - 1 && g(c) === cols[c].digit) c++;
    const col = cols[c], at = 'Bei ' + COLS_AT[c] + ': ', got = g(c), mod = (x) => ((x % 10) + 10) % 10;
    if (op === '+') {
      const plain = sum(col.lows);
      if (col.in && got === plain % 10) return at + `Du hast den Übertrag ${col.in} von rechts nicht mitgezählt.`;
      if (c > 0 && got === (plain + col.in + 1) % 10) return at + 'Du hast einen Übertrag zu viel mitgezählt.';
      return at + `Rechne die Spalte noch einmal: ${col.lows.join(' + ')}${col.in ? ' + ' + col.in + ' (Übertrag)' : ''}, davon die Einerziffer.`;
    }
    const low = sum(col.lows);
    if (col.top < low + col.in && got === mod(abs(col.top - low))) return at + 'Du hast die kleinere Ziffer von der größeren abgezogen. Abgezogen wird immer unten von oben. Reicht oben nicht, entbündelst du eine Einheit der nächsten Stelle.';
    if (col.in && got === mod(col.top - low)) return at + `Du hast das Entbündeln vergessen: Oben ist schon ${col.in} weniger, weil du für die Spalte rechts davon entbündelt hast.`;
    return at + `Rechne die Spalte noch einmal: oben ${col.top}${col.in ? ', davon ist ' + col.in + ' schon entbündelt' : ''}, unten ${col.lows.join(' und ')}.`;
  }
  const rough = (x) => roundTo(x, 10 ** (len(x) - 1));
  function colTask(k, op, nums) {
    const a = columnResult(op, nums);
    const t = {
      type: 'strich-spalten', k, op, nums, a,
      q: 'Rechne schriftlich:\n' + termOf(op, nums),
      tip: op === '+' ? 'Beginne rechts bei den Einern. Schreibe die Einerziffer jeder Spalte hin und zähle den Übertrag links mit.'
        : nums.length > 2 ? 'Zähle in jeder Spalte zuerst die unteren Ziffern zusammen und zieh sie dann von der oberen ab. Beginne rechts.'
          : 'Beginne rechts. Reicht die obere Ziffer nicht, entbündle eine Einheit der nächsten Stelle und zieh dann ab.',
      sol: (op === '+' ? 'Spalte für Spalte von rechts addiert, Überträge links mitgezählt. ' : 'Spalte für Spalte von rechts abgezogen, wo nötig entbündelt. ')
        + (op === '+' ? `Zur Kontrolle der Überschlag: ${termOf(op, nums.map(rough))} = ${F(sum(nums.map(rough)))}.` : `Probe: Ergebnis plus Abgezogenes ergibt wieder ${F(nums[0])}.`),
    };
    t.explain = (given) => columnExplain(op, nums, given);
    return t;
  }
  /** Zahlen für eine Spaltenaufgabe ziehen, bis die Bedingung an Überträge/Entbündelungen passt */
  function drawCols(R, op, make, min, max, more) {
    let nums = null;
    for (let i = 0; i < 400; i++) {
      nums = make();
      const c = columns(op, nums).filter((x) => x.out > 0).length;
      if (c >= min && c <= (max == null ? 99 : max) && (op === '+' || columnResult(op, nums) > 0) && (!more || more(nums))) return nums;
    }
    return nums && (op === '+' || columnResult(op, nums) > 0) ? nums : (op === '+' ? [478, 356] : [803, 457]);
  }

  /* ======================= eigene Aufgabentypen: Prüflogik ======================= */
  const result = (ok, code, wrong) => ({ ok, code: ok ? 'ok' : code, wrong: ok ? [] : wrong || [0], why: null });
  /** Sprünge: Summe der Sprünge = delta (jeder Weg gilt), höchstens max Sprünge */
  function greedy(delta, steps) {
    const out = [];
    let rest = abs(delta);
    steps.forEach((s) => { while (rest >= s) { out.push(sgn(delta) * s); rest -= s; } });
    return out;
  }
  const TYPES = {
    'strich-spalten': {
      lint(t) {
        const bad = [];
        if (t.op !== '+' && t.op !== '-') bad.push('op');
        if (!Array.isArray(t.nums) || t.nums.length < 2 || t.nums.length > 4 || t.nums.some((x) => !Number.isSafeInteger(x) || x < 0)) bad.push('nums: 2 bis 4 natürliche Zahlen');
        else {
          if (t.a !== columnResult(t.op, t.nums) || t.a < 0) bad.push('a passt nicht');
          if (columnCount(t.op, t.nums) > 10) bad.push('mehr als 10 Spalten');
        }
        return bad;
      },
      /** given: Ziffern des Ergebnisses als Text, leere Spalten als Leerzeichen */
      check(t, given) {
        const s = String(given == null ? '' : given).replace(/^ +/, '');
        if (!s.trim()) return result(false, 'leer');
        if (!/^\d+$/.test(s)) return result(false, 'unvollstaendig');
        const a = String(t.a), v = s.replace(/^0+(?=\d)/, '');
        const n = Math.max(a.length, v.length), wrong = [];
        for (let c = 0; c < n; c++) if ((v[v.length - 1 - c] || '0') !== (a[a.length - 1 - c] || '0')) wrong.push(c);
        return result(!wrong.length, 'wert', wrong);
      },
      solution: (t) => String(t.a),
      wrong: (t) => String(t.a + (t.a % 10 === 9 ? -1 : 1)),
      solutionText: (t) => termOf(t.op, t.nums) + ' = ' + F(t.a),
      say: () => 'Prüfe die rot markierten Spalten von rechts nach links.',
    },
    'strich-sprung': {
      lint(t) {
        const bad = [];
        if (!Number.isSafeInteger(t.start) || !Number.isSafeInteger(t.delta) || !t.delta) bad.push('start/delta');
        if (!Array.isArray(t.steps) || !t.steps.length || t.steps.length > 4 || t.steps.some((s, i) => !Number.isSafeInteger(s) || s < 1 || (i && s >= t.steps[i - 1]))) bad.push('steps: 1 bis 4, absteigend');
        else if (abs(t.delta) % t.steps[t.steps.length - 1]) bad.push('delta mit den Sprüngen nicht erreichbar');
        else if (!Number.isSafeInteger(t.max) || greedy(t.delta, t.steps).length > t.max || t.max > 30) bad.push('max: zu klein oder über 30');
        if (t.a !== t.start + t.delta) bad.push('a passt nicht');
        return bad;
      },
      /** given: Liste der Sprünge ([-10, -10, -1]) */
      check(t, given) {
        const g = Array.isArray(given) ? given.map(Number) : [];
        if (!g.length) return result(false, 'leer');
        if (g.some((x) => t.steps.indexOf(abs(x)) < 0)) return result(false, 'wert');
        const s = sum(g);
        if (s === t.delta) return result(g.length <= t.max, 'zuviele');
        return result(false, s === -t.delta ? 'richtung' : 'wert');
      },
      solution: (t) => greedy(t.delta, t.steps),
      wrong: (t) => greedy(-t.delta, t.steps),
      solutionText: (t) => 'von ' + F(t.start) + ' mit ' + greedy(t.delta, t.steps).map(S).join(', ') + ' nach ' + F(t.a),
      say(t, res) {
        if (res.code === 'richtung') return t.delta < 0 ? 'Falsche Richtung: Beim Abziehen springst du nach links.' : 'Falsche Richtung: Beim Dazuzählen springst du nach rechts.';
        if (res.code === 'zuviele') return `Du kommst richtig an, brauchst aber zu viele Sprünge. Nutze die großen Sprünge (höchstens ${t.max}).`;
        return 'Deine Sprünge ergeben zusammen nicht die verlangte Strecke. Zerlege die Zahl nach Stellen und prüfe jeden Teil.';
      },
    },
    'strich-paare': {
      lint(t) {
        const bad = [];
        if (!Array.isArray(t.terms) || (t.terms.length !== 4 && t.terms.length !== 6) || t.terms.some((x) => !Number.isSafeInteger(x) || !x)) bad.push('terms: 4 oder 6 Zahlen ohne 0');
        else {
          if (t.a !== sum(t.terms)) bad.push('a passt nicht');
          if (!pairing(t.terms, t.round)) bad.push('keine vollständige Paarung mit glatten Summen');
        }
        return bad;
      },
      /** given: { pairs: [[i, j], …], sum: Text } */
      check(t, given) {
        const g = given || {}, pairs = g.pairs || [];
        const used = [].concat(...pairs);
        if (used.length !== t.terms.length || uniq(used).length !== used.length || used.some((i) => !(i >= 0 && i < t.terms.length))) return result(false, 'unvollstaendig');
        const p = Z.parse(g.sum);
        if (!p.ok) return result(false, p.code === 'leer' ? 'leer' : 'unvollstaendig');
        const rough = pairs.map((x, k) => ((t.terms[x[0]] + t.terms[x[1]]) % t.round ? k : -1)).filter((k) => k >= 0);
        if (rough.length) return result(false, 'paar', rough);
        const v = val(g.sum);
        return result(v === t.a, v === -t.a ? 'vorzeichen' : 'wert');
      },
      solution: (t) => ({ pairs: pairing(t.terms, t.round), sum: String(t.a) }),
      wrong: (t) => ({ pairs: pairing(t.terms, t.round), sum: String(t.a + t.round) }),
      solutionText: (t) => pairing(t.terms, t.round).map((p) => pairText(t.terms[p[0]], t.terms[p[1]])).join(' + ') + ' = ' + F(t.a),
      say: (t, res) => (res.code === 'paar' ? `Die rot markierten Paare ergeben keine vollen ${PLACE[t.round]}.` : 'Die Paare sind gut. Rechne jetzt die Paarsummen noch einmal zusammen.'),
    },
  };
  /** Vollständige Paarung, bei der jede Paarsumme durch round teilbar ist, oder null */
  function pairing(terms, round, left) {
    const rest = left || terms.map((_, i) => i);
    if (!rest.length) return [];
    const i = rest[0];
    for (let k = 1; k < rest.length; k++) {
      const j = rest[k];
      if ((terms[i] + terms[j]) % round) continue;
      const more = pairing(terms, round, rest.filter((x) => x !== i && x !== j));
      if (more) return [[i, j]].concat(more);
    }
    return null;
  }

  /* ======================= 1: Rechenstrecke ======================= */
  const STRECKE_TIP = 'Bei Plus springst du nach rechts, bei Minus nach links.';
  const DIR = 'Plus heißt: nach rechts springen. Minus heißt: nach links.';
  function sprungTask(k, start, delta, steps, max, extraTip) {
    const t = {
      type: 'strich-sprung', k, start, delta, steps, max, a: start + delta,
      q: `Rechne ${F(start)} ${delta < 0 ? '−' : '+'} ${F(abs(delta))} auf der Rechenstrecke. Springe vom Start aus, bis du beim Ergebnis bist.`
        + (max < abs(delta) / steps[steps.length - 1] ? `\nHöchstens ${max} Sprünge.` : ''),
      tip: extraTip || STRECKE_TIP,
      sol: `Zerlege ${F(abs(delta))} in ${greedy(delta, steps).map((x) => F(abs(x))).join(' + ')} und springe nach ${delta < 0 ? 'links' : 'rechts'}.`,
    };
    return t;
  }
  /** Zahl in ihre Stellenteile: 148 → [100, 40, 8] */
  const parts = (n) => String(n).split('').map((d, i, l) => Number(d) * 10 ** (l.length - 1 - i)).filter(Boolean);
  function stops(start, jumps, k, tip) {
    let at = start;
    const list = jumps.map((j, i) => ({ label: i === jumps.length - 1 ? 'Ziel' : `${i + 1}. Halt`, a: (at += j), how: `Rechne vom vorigen Halt aus ${S(j)}. ${DIR}`,
      cands: [[at - 2 * j, 'Falsche Richtung bei diesem Sprung. ' + DIR]] }));
    const back = jumps.map((j) => j < 0);
    return multi(k, `Rechne ${F(start)} ${jumps[0] < 0 ? '−' : '+'} ${F(abs(sum(jumps)))} in Sprüngen.\nStart ${F(start)}, Sprünge: ${jumps.map(S).join(', ')}.\nWo landest du jedes Mal?`,
      list, tip || 'Rechne jeden Sprung einzeln vom letzten Halt aus.', `Halte: ${[start].concat(list.map((f) => f.a)).map(F).join(' → ')}.`,
      { pic: strecke([F(start)].concat(jumps.map(() => '?')), jumps.map(S), back) });
  }
  const ZUR_NULL = 'Springe zuerst bis zur Null und dann mit dem Rest weiter.';
  const HALT_NULL = 'Rechne jeden Sprung einzeln vom letzten Halt aus. Liegt die Null dazwischen, springe erst bis zur Null und dann weiter.';
  const strecke1 = [
    (R) => {
      const unit = R.pick([10, 20, 25, 50, 100]), side = R.pick([1, -1]), i = side * R.int(1, 5), j = -side * R.int(1, 5), from = i * unit, d = (j - i) * unit;
      return inp('ablesen-null', `Du startest bei ${F(from)} und springst ${F(abs(d))} nach ${d < 0 ? 'links' : 'rechts'}. Wo landest du?`, from + d, ZUR_NULL,
        `Bis zur 0 sind es ${F(abs(from))}, danach noch ${F(abs(d) - abs(from))} weiter nach ${d < 0 ? 'links' : 'rechts'}: ${F(from + d)}.`, 'Springe erst bis zur Null. Wie viel ist dann vom Sprung noch übrig?',
        [[from - d, 'Du bist in die falsche Richtung gesprungen.']], { pic: strahl(Math.min(i, j) - 1, Math.max(i, j) + 1, i, j - i, unit) });
    },
    (R) => {
      const d = signed(R, 11, 38), n = abs(d), below = R.chance(0.3); // below: der ganze Weg liegt unter null
      const start = below ? (d < 0 ? -R.int(1, 30) : -n - R.int(1, 30)) : (d < 0 ? R.int(2, n - 2) : -R.int(2, n - 2));
      const n1 = (x) => greedy(x, [10, 5, 1]).length;
      const max = Math.max(n1(d) + 3, below ? 0 : n1(-start) + n1(start + d) + 1); // der Weg über die Null, den der Tipp nennt, muss mit einem Sprung Reserve reichen
      return sprungTask('springen-null', start, d, [10, 5, 1], max, below ? null : ZUR_NULL);
    },
    (R) => {
      const minus = R.chance(0.6), b = R.int(3, 9) * 10 + R.int(2, 9), a = R.int(12, b - 5);
      return stops(minus ? a : -a, parts(b).map((x) => (minus ? -x : x)), 'halte2-null', HALT_NULL);
    },
    (R) => {
      const minus = R.chance(0.6), b = R.int(2, 8) * 100 + R.int(1, 9) * 10 + R.int(1, 9), a = R.int(105, b - 15);
      return stops(minus ? a : -a, parts(b).map((x) => (minus ? -x : x)), 'halte3-null', HALT_NULL);
    },
    (R) => {
      const minus = R.chance(0.6);
      const d = R.int(1, 3) * 1000 + R.int(1, 7) * 100 + R.int(1, 6) * 10;
      const start = minus ? R.int(520, 990) * 10 : R.int(110, 690) * 10;
      const cross = sum(String(d).split('').map(Number));
      return sprungTask('gross-sprung', start, minus ? -d : d, [1000, 100, 10], cross + 2, 'Springe zuerst die Tausender, dann die Hunderter, dann die Zehner.');
    },
    (R) => {
      const through = R.chance(0.7);
      const x = -R.int(6, 89), y = through ? R.int(6, 89) : x + R.int(5, -x - 1);
      const a = y - x;
      return inp('weit', `Wie weit ist es auf der Rechenstrecke von ${F(x)} bis ${F(y)}?`, a, 'Springe in Etappen und zähle die Längen zusammen. Eine Strecke ist nie negativ.',
        through ? `Bis zur 0 sind es ${F(-x)}, von der 0 bis ${F(y)} noch ${F(y)}: zusammen ${F(a)}.` : `Beide liegen links von der 0: ${F(-x)} − ${F(-y)} = ${F(a)}.`,
        through ? 'Die Null liegt dazwischen: Rechne zuerst bis zur Null und dann weiter.' : 'Beide Zahlen liegen auf derselben Seite der Null: Der Abstand ist der Unterschied der Beträge.',
        [[abs(abs(x) - abs(y)), through ? 'Die Null liegt dazwischen: Die beiden Teilstrecken werden zusammengezählt, nicht voneinander abgezogen.' : 'Prüfe noch einmal.'],
          [abs(x) + abs(y), through ? 'Prüfe noch einmal.' : 'Beide liegen auf derselben Seite der Null: Hier ziehst du die Beträge voneinander ab.']],
        { pic: strecke([F(x), F(y)], ['?']) });
    },
    (R) => {
      const j1 = signed(R, 2, 30) * 5, j2 = Math.sign(j1) * R.int(2, 30) * 5, start = signed(R, 1, 40) * 5, end = start + j1 + j2; // beide Sprünge in eine Richtung: nur so stimmt das Bild
      return inp('rueck', `Du bist zweimal gesprungen: erst ${S(j1)}, dann ${S(j2)}. Jetzt stehst du bei ${F(end)}. Wo bist du gestartet?`, start,
        'Geh den Weg rückwärts: Jeder Sprung wird umgekehrt.', `Rückwärts: ${F(end)} ${S(-j2)} ${S(-j1)} = ${F(start)}.`,
        'Kehre zuerst den letzten Sprung um, dann den ersten.',
        [[end + j1 + j2, 'Du hast die Sprünge noch einmal in dieselbe Richtung gemacht. Zurück geht jeder Sprung in die Gegenrichtung.'],
          [end - j1 + j2, 'Auch der zweite Sprung muss umgekehrt werden.'], [end + j1 - j2, 'Auch der erste Sprung muss umgekehrt werden.']],
        { pic: strecke(['?', '', F(end)], [S(j1), S(j2)], [j1 < 0, j2 < 0]) });
    },
    (R) => {
      const minus = R.chance(0.65), s = minus ? -1 : 1, unit = R.pick([100, 1000]), h = R.int(3, unit === 100 ? 14 : 8) * unit;
      const e = R.int(1, unit === 100 ? 6 : 25) * (R.chance(0.7) ? 1 : -1), b = h - e; // e > 0: der glatte Sprung geht zu weit
      const from = -s * (unit === 100 ? R.int(105, h - 60) : R.int(21, h / 10 - 20) * 10), mid = from + s * h, z = from + s * b;
      return multi('geschickt-null', `Rechne ${F(from)} ${minus ? '−' : '+'} ${F(b)} geschickt: Runde ${F(b)} auf ${PLACE[unit]}, springe so weit und korrigiere dann.`, [
        { label: 'nach dem glatten Sprung', a: mid, how: `Springe die gerundete Zahl nach ${minus ? 'links' : 'rechts'}, zuerst bis zur Null und dann mit dem Rest weiter.`,
          cands: [[from - s * h, 'Falsche Richtung. ' + DIR], [z, 'Hier ist erst der Halt nach dem glatten Sprung gefragt, noch ohne Korrektur.']] },
        { label: 'Ergebnis', a: z, how: `Vergleiche den glatten Sprung mit ${F(b)}: Bist du zu weit oder noch nicht weit genug gesprungen? Genau um dieses Stück korrigierst du.`,
          cands: [[mid + s * e, 'Du hast in die falsche Richtung korrigiert. Überlege noch einmal: War der glatte Sprung zu lang oder zu kurz?'], [mid, 'Hier fehlt noch die Korrektur.']] },
      ], 'Der glatte Sprung ist ein kleines Stück zu lang oder zu kurz. Wie groß ist das Stück, und in welche Richtung musst du noch?',
      `${F(from)} ${minus ? '−' : '+'} ${F(h)} = ${F(mid)}. Der Sprung war ${F(abs(e))} zu ${e > 0 ? 'lang' : 'kurz'}, also noch ${S(-s * e)}: ${F(z)}.`);
    },
  ];
  /* Abgelöst (Stufen 1 bis 4 und 8 ohne den Weg über die Null): nur noch für gespeicherte Fehlaufgaben */
  const strecke1Frueher = {
    ablesen: (R) => {
      const from = R.int(-6, 6), d = signed(R, 2, 6), a = from + d;
      const lo = Math.min(from, a, 0) - 2, hi = Math.max(from, a, 0) + 2;
      return inp('ablesen', `Du startest bei ${F(from)} und springst ${F(abs(d))} nach ${d < 0 ? 'links' : 'rechts'}. Wo landest du?`, a, STRECKE_TIP,
        `Von ${F(from)} aus ${F(abs(d))} Einerschritte nach ${d < 0 ? 'links' : 'rechts'}: ${F(a)}.`, 'Zähle vom roten Punkt aus jeden Schritt von Strich zu Strich.',
        [[from - d, 'Du bist in die falsche Richtung gesprungen.'], [a - sgn(d), 'Zähle die Schritte zwischen den Strichen, der Startstrich zählt nicht mit.']], { pic: strahl(lo, hi, from, d) });
    },
    springen: (R) => { const d = signed(R, 4, 14); return sprungTask('springen', R.int(-6, 14), d, [5, 1], abs(d)); },
    halte2: (R) => {
      const minus = R.chance(0.5);
      const b = R.int(1, 4) * 10 + R.int(2, 9);
      const a = minus ? R.int(b + 11, 99) : R.int(21, 99 - 10);
      return stops(a, parts(b).map((x) => (minus ? -x : x)), 'halte2');
    },
    halte3: (R) => {
      const minus = R.chance(0.6);
      const b = R.int(1, 3) * 100 + R.int(1, 8) * 10 + R.int(1, 9);
      const a = minus ? R.int(b + 20, 990) : R.int(110, 690);
      return stops(a, parts(b).map((x) => (minus ? -x : x)), 'halte3');
    },
    geschickt: (R) => {
      const minus = R.chance(0.5), h = R.int(1, 6) * 100, e = R.int(1, 4), b = h - e;
      const a = minus ? R.int(b + 111, 995) : R.int(105, 895);
      const mid = minus ? a - h : a + h, z = minus ? a - b : a + b;
      return multi('geschickt', `Rechne ${F(a)} ${minus ? '−' : '+'} ${F(b)} geschickt: Springe erst ${F(h)} und korrigiere dann.`, [
        { label: 'nach dem großen Sprung', a: mid, how: `Springe von ${F(a)} aus ${F(h)} nach ${minus ? 'links' : 'rechts'}.`, cands: [[minus ? a + h : a - h, 'Falsche Richtung. ' + DIR]] },
        { label: 'Ergebnis', a: z, how: `Du bist ${F(e)} zu weit gesprungen: In welche Richtung geht es zurück?`, cands: [[minus ? mid - e : mid + e, `Du bist ${F(e)} zu weit gesprungen. Zurück geht es in die Gegenrichtung.`]] },
      ], 'Der erste Sprung ist ein Stück zu lang. Wie viel bist du zu weit gegangen?', `${F(a)} ${minus ? '−' : '+'} ${F(h)} = ${F(mid)}, dann ${F(e)} zurück: ${F(z)}.`);
    },
  };

  /* ======================= 2: schriftlich ======================= */
  const spalten2 = [
    (R) => colTask('add3', '+', drawCols(R, '+', () => [big(R, 3), big(R, R.int(2, 3))], 1, 1)),
    (R) => colTask('sub3', '-', drawCols(R, '-', () => [big(R, 3), big(R, R.int(2, 3))], 1, 1)),
    (R) => colTask('add5', '+', drawCols(R, '+', () => [big(R, R.int(4, 5)), big(R, R.int(3, 5))], 2)),
    (R) => colTask('sub5', '-', drawCols(R, '-', () => [big(R, R.int(5, 6)), big(R, R.int(4, 5))], 2, null, (n) => /0/.test(String(n[0]).slice(1)))),
    (R) => colTask('add3s', '+', drawCols(R, '+', () => [big(R, 7), big(R, R.int(5, 7)), big(R, R.int(4, 6))], 3)),
    (R) => colTask('submio', '-', drawCols(R, '-', () => [big(R, R.int(7, 8)), big(R, 7)], 3, null, (n) => /0/.test(String(n[0])))),
    (R) => colTask('sub2', '-', drawCols(R, '-', () => [big(R, R.int(6, 7)), big(R, 5), big(R, R.int(4, 5))], 3)),
    (R) => (R.chance(0.5)
      ? colTask('addviel', '+', drawCols(R, '+', () => [big(R, R.int(8, 9)), big(R, R.int(6, 9)), big(R, R.int(5, 8)), big(R, R.int(3, 6))], 4))
      : colTask('submrd', '-', drawCols(R, '-', () => [R.int(1, 9) * 10 ** 9 + (R.chance(0.5) ? 0 : big(R, 6)), big(R, R.int(8, 9))], 5))),
  ];

  /* ======================= 3: Vorzeichen ======================= */
  const SAME = 'Gleiche Vorzeichen: Beträge addieren, das Vorzeichen behalten.';
  const DIFF = 'Verschiedene Vorzeichen: den kleineren Betrag vom größeren abziehen, das Vorzeichen des größeren Betrags behalten.';
  const DOUBLE = 'Zwei Minuszeichen hintereinander ergeben Plus, Plus und Minus ergeben Minus.';
  /** a + b mit Vorzeichenregeln: typische Fehler */
  function addCands(a, b) {
    const same = sgn(a) === sgn(b);
    return same
      ? [[sgn(a) * abs(abs(a) - abs(b)), 'Du hast die Beträge abgezogen. ' + SAME], [abs(a) + abs(b), 'Das Vorzeichen fehlt. ' + SAME]]
      : [[sgn(a) * (abs(a) + abs(b)), 'Du hast die Beträge addiert. ' + DIFF], [-sgn(a) * (abs(a) + abs(b)), 'Du hast die Beträge addiert. ' + DIFF]];
  }
  /** Term aus Gliedern [{ op: '+'|'−', v }] (v darf negativ sein) */
  const signedTerm = (first, rest) => F(first) + rest.map((g) => ` ${g.op} ${B(g.v)}`).join('');
  const simple = (first, rest) => F(first) + rest.map((g) => { const x = g.op === '−' ? -g.v : g.v; return (x < 0 ? ' − ' : ' + ') + F(abs(x)); }).join('');
  const chainValue = (first, rest) => rest.reduce((s, g) => s + (g.op === '−' ? -g.v : g.v), first);
  function chainTask(k, first, rest) {
    const a = chainValue(first, rest);
    const asMinus = rest.reduce((s, g) => s + (g.op === '−' ? -abs(g.v) : g.v), first);
    const asIs = rest.reduce((s, g) => s + (g.op === '−' ? -abs(g.v) : abs(g.v)), first);
    return inp(k, `${signedTerm(first, rest)} = ?`, a, 'Schreibe zuerst jedes doppelte Vorzeichen als ein Zeichen. Rechne dann von links nach rechts.',
      `Vereinfacht: ${simple(first, rest)} = ${F(a)}.`, `Löse zuerst die doppelten Vorzeichen auf: ${simple(first, rest)}. Rechne dann von links nach rechts.`,
      [[asMinus, DOUBLE + ' Schau dir jedes „− (−…)“ noch einmal an.'], [asIs, 'Ein „+ (−…)“ bedeutet: abziehen.']]);
  }
  const vorzeichen3 = [
    (R) => {
      const t = signed(R, 1, 9), warm = R.chance(0.6), d = warm ? R.int(2, Math.min(12, 15 - t)) : R.int(2, Math.min(12, 15 + t)), a = warm ? t + d : t - d;
      return inp('thermo', `Morgens sind es ${F(t)} °C. Bis mittags wird es ${d} Grad ${warm ? 'wärmer' : 'kälter'}. Wie viel Grad sind es dann?`, a,
        'Wärmer heißt: auf dem Thermometer nach rechts. Kälter heißt: nach links.', `${F(t)} ${warm ? '+' : '−'} ${d} = ${F(a)}, also ${F(a)} °C.`,
        'Starte beim alten Stand und zähle die Grade ab. Achte auf den Übergang über die Null.',
        [[warm ? t - d : t + d, warm ? 'Es wird wärmer: Du gehst auf dem Thermometer nach rechts, also plus.' : 'Es wird kälter: Du gehst auf dem Thermometer nach links, also minus.'],
          [abs(t) + d, 'Die Ausgangstemperatur liegt unter null: Beachte das Minuszeichen.']], { pic: thermo(t) });
    },
    (R) => {
      if (R.chance(0.5)) {
        const x = R.int(1, 8), y = R.int(x + 1, 14);
        return inp('unternull', `${x} − ${y} = ?`, x - y, 'Zieh zuerst bis zur Null ab und dann den Rest.', `Bis 0 sind es ${x}, dann noch ${y - x} weiter: ${F(x - y)}.`,
          `Zieh erst ${x} ab, dann bist du bei 0. Wie viel musst du noch abziehen?`,
          [[y - x, 'Du hast die Zahlen vertauscht. Du ziehst mehr ab, als da ist: Das Ergebnis liegt unter null.']], { pic: strecke([F(x), '?'], ['−' + y], [true]) });
      }
      const x = -R.int(2, 9), y = R.int(1, 14);
      return inp('vonneg', `${F(x)} + ${y} = ?`, x + y, STRECKE_TIP, `Von ${F(x)} aus ${y} Schritte nach rechts: ${F(x + y)}.`, `Starte bei ${F(x)} und springe ${y} nach rechts.`,
        [[-(abs(x) + y), 'Du bist nach links gesprungen. Plus geht nach rechts.'], [abs(x) + y, 'Die erste Zahl ist negativ: Du startest links von der Null.']], { pic: strecke([F(x), '?'], ['+' + y]) });
    },
    (R) => {
      let a = signed(R, 3, 30), b = signed(R, 3, 30);
      if (a > 0 && b > 0) a = -a;
      if (a === -b) b += sgn(b);
      return inp('addieren', `${F(a)} + ${N(b)} = ?`, a + b, 'Vergleiche die Vorzeichen: Gleiche oder verschiedene? Danach entscheidet sich, ob du die Beträge addierst oder abziehst.',
        `${sgn(a) === sgn(b) ? SAME : DIFF} Ergebnis: ${F(a + b)}.`, sgn(a) === sgn(b) ? SAME : DIFF, addCands(a, b));
    },
    (R) => {
      const x = signed(R, 4, 40);
      let y = R.int(2, 30);
      if (y === abs(x)) y++;
      const inner = R.chance(0.65) ? -y : y, op = inner < 0 ? R.pick(['−', '−', '+']) : '−';
      const plus = (op === '−') === (inner < 0);
      const right = `${F(x)} ${plus ? '+' : '−'} ${y}`;
      const opts = [`${F(x)} + ${y}`, `${F(x)} − ${y}`, `${F(-x)} + ${y}`, `${F(-x)} − ${y}`].map((s) => [s, s === right ? null
        : s.indexOf(F(-x) + ' ') === 0 ? 'Die erste Zahl ändert sich nicht. Nur das doppelte Zeichen wird zusammengefasst.' : DOUBLE]);
      return pick('gleichwert', `Welcher Term hat denselben Wert wie ${F(x)} ${op} ${B(inner)}?`, opts, right,
        'Fasse das Rechenzeichen und das Vorzeichen zu einem Zeichen zusammen.', `${op} ${B(inner)} wird zu ${plus ? '+' : '−'} ${y}. ${DOUBLE}`, { shuffle: true });
    },
    (R) => {
      const x = signed(R, 20, 400), y = signed(R, 20, 400), op = R.chance(0.65) ? '−' : '+', eff = op === '−' ? -y : y, a = x + eff;
      return inp('doppelt', `${F(x)} ${op} ${B(y)} = ?`, a, 'Fasse zuerst das Rechenzeichen und das Vorzeichen zu einem Zeichen zusammen.',
        `${F(x)} ${eff < 0 ? '−' : '+'} ${F(abs(y))} = ${F(a)}.`, `Schreibe den Term zuerst so: ${F(x)} ${eff < 0 ? '−' : '+'} ${F(abs(y))}.`,
        [[x - eff, DOUBLE]].concat(addCands(x, eff)));
    },
    (R) => chainTask('kette', signed(R, 5, 60), [0, 1, 2].map((i) => ({ op: i === 0 ? '−' : R.pick(['+', '−']), v: i === 0 ? -R.int(3, 40) : signed(R, 3, 40) }))),
    (R) => {
      const unit = R.pick([1000, 10000, 50000]), x = signed(R, 2, 90) * unit, y = signed(R, 2, 90) * unit, op = R.pick(['+', '−']);
      return chainTask('gross', x, [{ op, v: y }]);
    },
    (R) => {
      let terms = null;
      for (let i = 0; i < 60; i++) {
        const x = R.int(5, 30), y = R.int(2, 25);
        terms = [[x, '−', -y], [-x, '−', -y], [x, '+', -y], [-x, '+', -y]].map((g) => ({ first: g[0], rest: [{ op: g[1], v: g[2] }] }));
        if (x !== y && uniq(terms.map((g) => chainValue(g.first, g.rest))).length === 4) break;
      }
      const list = R.sample(terms, 4);
      const left = list.map((g, i) => ({ v: 't' + i, text: signedTerm(g.first, g.rest) }));
      const a = {}, why = {};
      list.forEach((g, i) => { a['t' + i] = F(chainValue(g.first, g.rest)); why['t' + i] = `Schreibe ${signedTerm(g.first, g.rest)} zuerst als ${simple(g.first, g.rest)} und rechne dann.`; });
      return { type: 'match', k: 'zuordnen', q: 'Ordne jedem Term seinen Wert zu.', left, right: R.shuffle(Object.values(a)), a, why, tip: DOUBLE,
        sol: list.map((g) => `${simple(g.first, g.rest)} = ${F(chainValue(g.first, g.rest))}`).join('; ') + '.' };
    },
  ];

  /* ======================= 4: Terme, Klammern, Fachbegriffe ======================= */
  const KLAMMER = 'Was in der Klammer steht, wird zuerst ausgerechnet.';
  const LEFT = 'Ohne Klammern rechnest du von links nach rechts.';
  /** Term-Aufgabe: q = Term, ohne = derselbe Term ohne Klammern (typischer Fehler) */
  function termTask(k, term, tip, extra) {
    const a = evalTerm(term);
    const bare = evalTerm(term.replace(/\(−(\d[\d.]*)\)/g, '{$1}').replace(/[()]/g, '').replace(/\{/g, '(−').replace(/\}/g, ')'));
    return inp(k, `${term} = ?`, a, tip || KLAMMER + ' Bei Klammern in Klammern beginnst du innen.', `Von innen nach außen: ${term} = ${F(a)}.`,
      KLAMMER + ' Schreibe nach jedem Schritt den ganzen Term neu hin.', [[bare, 'Du hast die Klammern nicht beachtet. ' + KLAMMER]], extra);
  }
  const phrase = (kind, x, y) => `${kind === '+' ? 'die Summe aus' : 'die Differenz aus'} ${x} und ${y}`;
  const terme4 = [
    (R) => {
      const b = R.int(3, 9), c = R.int(2, 9), a = R.int(b + c + 2, 30);
      return termTask('klammer', `${a} − (${b} + ${c})`, KLAMMER, { pic: streifen(String(a), `${b} + ${c}`, '?', (b + c) / a) });
    },
    (R) => {
      const b = R.int(6, 15), c = R.int(2, b - 1), a = R.int(b + 4, 40);
      const x = a - b - c, y = a - (b - c);
      return multi('beide', `Rechne beide Terme:\n${a} − ${b} − ${c} = ?\n${a} − (${b} − ${c}) = ?`, [
        { label: 'ohne Klammer', a: x, how: LEFT, cands: [[y, 'Du hast gerechnet, als stünde eine Klammer da. ' + LEFT]] },
        { label: 'mit Klammer', a: y, how: KLAMMER, cands: [[x, 'Du hast die Klammer nicht beachtet. ' + KLAMMER]] },
      ], 'Ein Term hat eine Klammer, der andere nicht: Das ändert die Reihenfolge.', `${a} − ${b} − ${c} = ${F(x)}, aber ${a} − (${b} − ${c}) = ${a} − ${b - c} = ${F(y)}.`,
      { pic: streifen(String(a), String(b), '…', b / a) });
    },
    (R) => {
      const minus = R.chance(0.5);
      let x = R.int(30, 90), y = R.int(11, x - 5);
      if (!minus) y = R.int(11, 89);
      const z = minus ? x - y : x + y;
      if (z === x || z === y) x += 1;
      if (!minus && x === y) y += 1;
      const w = minus ? x - y : x + y;
      const names = ['Summand', 'Minuend', 'Subtrahend', 'Wert der Summe', 'Wert der Differenz'];
      const left = [x, y, w].map((n) => ({ v: String(n), text: F(n) }));
      const a = minus ? { [x]: 'Minuend', [y]: 'Subtrahend', [w]: 'Wert der Differenz' } : { [x]: 'Summand', [y]: 'Summand', [w]: 'Wert der Summe' };
      const why = {};
      [x, y, w].forEach((n) => { why[n] = minus ? 'Bei der Differenz heißt die erste Zahl Minuend (davon wird abgezogen), die abgezogene Zahl Subtrahend.' : 'Bei der Summe heißen die Zahlen, die addiert werden, Summanden.'; });
      return { type: 'match', k: minus ? 'begriff-minus' : 'begriff-plus', q: `${x} ${minus ? '−' : '+'} ${y} = ${w}\nWie heißt jede Zahl?`, left, right: names, a, why, reuse: true,
        tip: 'Eine Summe entsteht beim Addieren, eine Differenz beim Subtrahieren.', sol: minus ? 'Minuend − Subtrahend = Wert der Differenz.' : 'Summand + Summand = Wert der Summe.' };
    },
    (R) => {
      const b = R.int(5, 40), c = R.int(3, 30), a = R.int(b + c + 3, 99), form = R.int(0, 2);
      let text, right, others;
      if (form === 0) { text = phrase('-', a, 'der Summe aus ' + b + ' und ' + c); right = `${a} − (${b} + ${c})`; others = [`${a} − ${b} + ${c}`, `(${a} + ${b}) − ${c}`, `(${b} + ${c}) − ${a}`]; }
      else if (form === 1) { text = phrase('-', a, 'der Differenz aus ' + b + ' und ' + c); right = `${a} − (${b} − ${c})`; others = [`${a} − ${b} − ${c}`, `${a} + (${b} − ${c})`, `(${b} − ${c}) − ${a}`]; }
      else { text = phrase('+', a, 'der Differenz aus ' + b + ' und ' + c); right = `${a} + (${b} − ${c})`; others = [`${a} − (${b} − ${c})`, `(${a} + ${b}) + ${c}`, `${a} − (${b} + ${c})`]; }
      const v = evalTerm(right);
      const opts = [[right, null]].concat(others.filter((o) => evalTerm(o) !== v).map((o) => [o, 'Lies den Text von vorn: Welche Rechnung nennt er zuerst, und was wird mit dem Ergebnis der anderen getan?']));
      return pick('text', `Welcher Term passt?\n„Berechne ${text}.“`, opts, right, 'Die erste Rechnung im Text ist die letzte beim Rechnen. Die innere Rechnung bekommt eine Klammer.',
        `Die innere Rechnung steht in der Klammer: ${right}.`, { shuffle: true });
    },
    (R) => {
      const b = R.int(10, 60), a = R.int(b + 10, 150), d = R.int(5, 40), c = R.int(d + 5, 90);
      return termTask('zwei-klammern', `(${a} − ${b}) − (${c} − ${d})`);
    },
    (R) => {
      const d = R.int(5, 40), c = R.int(5, 40), b = R.int(c + d + 2, 150), a = R.int(20, 120);
      return termTask('innen', `${a} − (${b} − (${c} + ${d}))`);
    },
    (R) => {
      const a = R.int(120, 600), b = R.int(120, 600), c = R.int(300, 900), d = R.int(100, 900), first = R.chance(0.5);
      const x = a + b, y = c - d, z = first ? x - y : x + y;
      const text = first ? `Subtrahiere von der Summe aus ${a} und ${b} die Differenz aus ${c} und ${d}.` : `Addiere zur Summe aus ${a} und ${b} die Differenz aus ${c} und ${d}.`;
      const term = `(${a} + ${b}) ${first ? '−' : '+'} (${c} − ${d})`;
      return inp('satz', text + '\nWelchen Wert hat der Term?', z, 'Schreibe erst den Term mit zwei Klammern auf. Rechne dann jede Klammer aus.',
        `${term} = ${F(x)} ${first ? '−' : '+'} ${N(y)} = ${F(z)}.`, 'Schreibe zuerst den Term auf: Jede genannte Summe oder Differenz bekommt eine Klammer.',
        [[first ? x + y : x - y, first ? '„Subtrahiere von … die …“ heißt: Die zweite Klammer wird abgezogen.' : '„Addiere zu … die …“ heißt: Die zweite Klammer wird dazugezählt.'],
          [first ? y - x : x + y, first ? 'Von der Summe wird abgezogen: Die Summe steht vorn.' : 'Prüfe die Differenz: Die erstgenannte Zahl steht vorn.']]);
    },
    (R) => {
      const a = -R.int(10, 60), b = R.int(10, 40), c = -R.int(3, 30), d = R.int(5, 40);
      return termTask('negativ', `(${F(a)}) − (${b} − (${F(c)})) + ${d}`, 'Rechne zuerst die innere Klammer. Achte bei „− (−…)“ auf das doppelte Minus.');
    },
  ];

  /* ======================= 5: Gleichungen ======================= */
  const UMKEHR = 'Rechne die Umkehraufgabe: Plus und Minus machen sich gegenseitig rückgängig.';
  /** Gleichung mit x oder □: Erklärung mit Probe (die eigene Zahl einsetzen) */
  function eqTask(k, left, right, a, solText, umkehr, cands, extra) {
    const box = left.indexOf('□') >= 0 ? '□' : 'x';
    const line = `${left} = ${F(right)}`;
    const t = { type: 'input', k, q: `${line}\nWelche Zahl ${box === 'x' ? 'ist x' : 'gehört in das Kästchen'}?`, a, form: 'int',
      tip: 'Frage dich, mit welcher Umkehraufgabe du die gesuchte Zahl bekommst. Prüfe danach durch Einsetzen.', sol: solText };
    t.explain = (given) => {
      const v = val(given);
      if (v === null) return umkehr || UMKEHR;
      const hit = (cands || []).find((c) => c[0] === v && c[0] !== a);
      const ins = left.replace(box, v < 0 ? '(' + F(v) + ')' : F(v));
      return (hit ? hit[1] + ' ' : '') + `Probe: ${ins} ergibt ${F(evalTerm(ins))}, es soll aber ${F(right)} herauskommen.` + (hit ? '' : ' ' + (umkehr || UMKEHR));
    };
    return Object.assign(t, extra || {});
  }
  const PLUSSED = 'Du hast in dieselbe Richtung weitergerechnet statt umgekehrt.';
  /** zwei verschiedene Fünferzahlen, zusammen höchstens 1.000 */
  const zwei = (R) => { const a = R.int(13, 110) * 5, b = R.int(13, 200 - a / 5) * 5; return a === b ? [a, b + (a + b < 1000 ? 5 : -5)] : [a, b]; };
  const gleichung5 = [
    (R) => {
      const [a, b] = zwei(R), first = R.chance(0.5);
      return eqTask('platz-plus-gross', first ? `□ + ${b}` : `${b} + □`, a + b, a, `Umkehraufgabe: ${F(a + b)} − ${b} = ${a}.`, null, [[a + 2 * b, PLUSSED]],
        { pic: streifen(F(a + b), first ? '?' : String(b), first ? String(b) : '?', (first ? a : b) / (a + b)) });
    },
    (R) => {
      const [a, b] = zwei(R);
      if (R.chance(0.5)) return eqTask('platz-minus-gross', `□ − ${b}`, a, a + b, `Umkehraufgabe: ${a} + ${b} = ${F(a + b)}.`, null, [[abs(a - b), PLUSSED]], { pic: streifen('?', String(b), String(a), b / (a + b)) });
      return eqTask('platz-weg-gross', `${F(a + b)} − □`, a, b, `Was fehlt von ${a} bis ${F(a + b)}? ${F(a + b)} − ${a} = ${b}.`, 'Die gesuchte Zahl wird abgezogen: Wie weit ist es vom Ergebnis bis zur ersten Zahl?',
        [[2 * a + b, 'Du hast addiert.']], { pic: streifen(F(a + b), '?', String(a), b / (a + b)) });
    },
    (R) => {
      const x = R.int(12, 400), b0 = R.int(12, 400), b = b0 === x ? x + 1 : b0, form = R.int(0, 2); // b ≠ x, sonst zwei gleiche Möglichkeiten
      const eq = form === 0 ? `x + ${b} = ${x + b}` : form === 1 ? `x − ${b} = ${x}` : `${x + b} − x = ${b}`;
      const nums = form === 0 ? [x + b, b] : form === 1 ? [x, b] : [x + b, b];
      const right = form === 1 ? `${F(nums[0])} + ${F(nums[1])}` : `${F(nums[0])} − ${F(nums[1])}`;
      const others = form === 1 ? [`${F(nums[0])} − ${F(nums[1])}`, `${F(nums[1])} − ${F(nums[0])}`] : [`${F(nums[0])} + ${F(nums[1])}`, `${F(nums[1])} − ${F(nums[0])}`];
      const why = 'Prüfe durch Einsetzen: Rechne deinen Term aus und setze das Ergebnis für x ein.';
      return pick('umkehr', `${eq}\nMit welcher Rechnung findest du x?`, [[right, null]].concat(others.map((o) => [o, why])), right,
        'Überlege: Was steht für das Ganze, was für die Teile?', `x = ${right}. Probe durch Einsetzen.`, { shuffle: true });
    },
    (R) => {
      if (R.chance(0.4)) { // erst mit natürlichen Zahlen, dann unter null
        const [x, b] = zwei(R), first = R.chance(0.5);
        return eqTask('x-plus', first ? `x + ${b}` : `${b} + x`, x + b, x, `x = ${F(x + b)} − ${b} = ${F(x)}.`, null, [[x + 2 * b, PLUSSED]]);
      }
      const b = signed(R, 2, 40), x = -R.int(1, 30), c = x + b, first = R.chance(0.5);
      return eqTask('neg-plus-x', first ? `x + ${N(b)}` : `${F(b)} + x`, c, x, `x = ${F(c)} − ${N(b)} = ${F(x)}.`, null,
        [[c + b, PLUSSED], [b - c, 'Die Reihenfolge in der Umkehraufgabe stimmt nicht: Vom Ergebnis wird die bekannte Zahl abgezogen.']]);
    },
    (R) => {
      const b = R.int(11, 500), x = -R.int(20, 600), c = x - b;
      const flip = R.chance(0.5), x2 = flip ? b - R.int(1, b) : x, c2 = x2 - b;
      return eqTask('neg-minus', `x − ${b}`, flip ? c2 : c, flip ? x2 : x, `x = ${F(flip ? c2 : c)} + ${b} = ${F(flip ? x2 : x)}.`, null,
        [[(flip ? c2 : c) - b, PLUSSED], [-((flip ? c2 : c) + b), 'Achte auf das Vorzeichen des Ergebnisses.']]);
    },
    (R) => {
      const a = signed(R, 5, 90), x = signed(R, 5, 90), c = a - x;
      return eqTask('weg', `${F(a)} − x`, c, x, `x = ${F(a)} − ${N(c)} = ${F(x)}.`,
        'Hier wird x abgezogen. Dann ist x der Abstand: erste Zahl minus Ergebnis.',
        [[c - a, 'Die Reihenfolge ist vertauscht: x = erste Zahl minus Ergebnis.'], [a + c, 'Wenn x abgezogen wird, findest du x nicht durch Addieren.']]);
    },
    (R) => {
      const b = -R.int(3, 80), x = signed(R, 3, 80), first = R.chance(0.5);
      if (first) {
        const c = x - b;
        return eqTask('doppelt-a', `x − (${F(b)})`, c, x, `x − (${F(b)}) ist x + ${-b}. Also x = ${F(c)} − ${-b} = ${F(x)}.`,
          `Schreibe zuerst − (${F(b)}) als + ${-b}.`, [[c + b * -1, 'Aus − (−…) wird Plus: Die Umkehraufgabe ist dann Minus.']]);
      }
      const c = b - x;
      return eqTask('doppelt-b', `(${F(b)}) − x`, c, x, `x = ${F(b)} − ${N(c)} = ${F(x)}.`, 'Hier wird x abgezogen: x = erste Zahl minus Ergebnis.',
        [[c - b, 'Die Reihenfolge ist vertauscht: x = erste Zahl minus Ergebnis.'], [b + c, 'Wenn x abgezogen wird, findest du x nicht durch Addieren.']]);
    },
    (R) => {
      const p = R.int(5, 80), m = R.int(5, 80), x = signed(R, 2, 90);
      if (R.chance(0.5)) {
        const c = x + p - m;
        return eqTask('zwei-schritt', `x + ${p} − ${m}`, c, x, `Rückwärts: ${F(c)} + ${m} = ${F(c + m)}, dann − ${p} = ${F(x)}.`,
          'Geh rückwärts: zuerst den letzten Schritt umkehren, dann den ersten.', [[c - m + p, 'Beide Schritte müssen umgekehrt werden.']]);
      }
      const c = x - m + p;
      const q = `Ich denke mir eine Zahl. Ich subtrahiere ${m}, addiere dann ${p} und erhalte ${F(c)}. Wie heißt meine Zahl?`;
      return inp('raetsel', q, x, 'Geh rückwärts: Kehre den letzten Schritt zuerst um.', `Rückwärts: ${F(c)} − ${p} = ${F(c - p)}, dann + ${m} = ${F(x)}.`,
        'Beginne beim Ergebnis und kehre jeden Schritt um: Addieren wird zu Subtrahieren.', [[c - m + p, 'Du hast die Schritte noch einmal gemacht statt umgekehrt.']]);
    },
  ];
  /* Abgelöst (Stufen 1 und 2 mit Zahlen bis 28, Stufe 4 nur unter null): nur noch für gespeicherte Fehlaufgaben */
  const gleichung5Frueher = {
    'platz-plus': (R) => {
      const a = R.int(3, 14), b = R.int(3, 14), first = R.chance(0.5);
      return eqTask('platz-plus', first ? `□ + ${b}` : `${b} + □`, a + b, a, `Umkehraufgabe: ${a + b} − ${b} = ${a}.`, null, [[a + 2 * b, PLUSSED]],
        { pic: streifen(String(a + b), first ? '?' : String(b), first ? String(b) : '?', (first ? a : b) / (a + b)) });
    },
    'platz-minus': (R) => {
      const a = R.int(3, 14), b = R.int(3, 14);
      if (R.chance(0.5)) return eqTask('platz-minus', `□ − ${b}`, a, a + b, `Umkehraufgabe: ${a} + ${b} = ${a + b}.`, null, [[abs(a - b), PLUSSED]], { pic: streifen('?', String(b), String(a), b / (a + b)) });
      return eqTask('platz-weg', `${a + b} − □`, a, b, `Was fehlt von ${a} bis ${a + b}? ${a + b} − ${a} = ${b}.`, 'Die gesuchte Zahl wird abgezogen: Wie weit ist es vom Ergebnis bis zur ersten Zahl?',
        [[2 * a + b, 'Du hast addiert.']], { pic: streifen(String(a + b), '?', String(a), b / (a + b)) });
    },
    'neg-plus': (R) => {
      const b = signed(R, 2, 40), x = -R.int(1, 30), c = x + b, first = R.chance(0.5);
      return eqTask('neg-plus', first ? `x + ${N(b)}` : `${F(b)} + x`, c, x, `x = ${F(c)} − ${N(b)} = ${F(x)}.`, null,
        [[c + b, PLUSSED], [b - c, 'Die Reihenfolge in der Umkehraufgabe stimmt nicht: Vom Ergebnis wird die bekannte Zahl abgezogen.']]);
    },
  };
  gleichung5Frueher['platz-weg'] = gleichung5Frueher['platz-minus'];

  /* ======================= 6: geschickt rechnen ======================= */
  /** Paare mit glatten Summen; signs: Vorzeichen je Paar */
  function makePairs(R, n, round, lo, hi, sigs) {
    for (let t = 0; t < 100; t++) {
      const terms = [];
      for (let i = 0; i < n; i++) {
        const s = sigs ? sigs[i] : 1;
        const x = R.int(lo, hi);
        const total = (Math.floor(x / round) + R.int(1, 2)) * round;
        terms.push(s * x, s * (total - x));
      }
      if (uniq(terms.map(abs)).length === terms.length && terms.every((x) => x && abs(x) % 10)) return R.shuffle(terms);
    }
    return [37, 63, 58, 42];
  }
  const sumText = (terms) => terms.map((x, i) => (i ? (x < 0 ? ' − ' : ' + ') : x < 0 ? '−' : '') + F(abs(x))).join('');
  /** Paar als eingeklammerte Summe „(11 + 19)“; zwei Klammern ohne Rechenzeichen dazwischen hieße malnehmen */
  const pairText = (x, y) => '(' + sumText([x, y]) + ')';
  function pairTask(k, terms, round) {
    const a = sum(terms);
    const full = 'volle ' + PLACE[round]; // die Frage sagt, welche Summen zählen (Zehner, Hunderter oder Tausender)
    const t = { type: 'strich-paare', k, terms, round, a, q: `Rechne geschickt:\n${sumText(terms)} = ?\nBilde Paare, die zusammen ${full} ergeben.`,
      tip: 'Schau auf die Einerziffern: Welche zwei ergänzen sich zu zehn? '
        + (round > 10 ? `Prüfe dann, ob mit ${round > 100 ? 'Zehnern und Hundertern' : 'den Zehnern'} auch wirklich ${full} herauskommen. ` : '') + 'Nimm die Vorzeichen mit.', sol: '' };
    t.sol = `Paare: ${pairing(terms, round).map((p) => sumText([terms[p[0]], terms[p[1]]]) + ' = ' + F(terms[p[0]] + terms[p[1]])).join('; ')}. Zusammen ${F(a)}.`;
    t.explain = (given, res) => {
      if (res.code === 'paar') { const p = (given.pairs || [])[res.wrong[0]]; return `${sumText([t.terms[p[0]], t.terms[p[1]]])} ergibt keine vollen ${PLACE[round]}. Suche zu jeder Zahl den Partner, mit dem ${full} herauskommen.`; }
      const v = val(given.sum);
      return why1(a, v, [[sum(terms.map(abs)), 'Du hast alles addiert. Die Zahlen mit Minus werden abgezogen.']], 'Rechne jede Paarsumme aus und addiere die Paarsummen mit ihren Vorzeichen.');
    };
    return t;
  }
  const vorteil6 = [
    (R) => {
      const a = R.int(11, 89), b = 100 - a;
      const list = [a, b];
      while (list.length < 5) { const x = R.int(11, 89); if (!list.includes(x) && list.every((y) => y + x !== 100) && x !== 50) list.push(x); }
      if (a === b) return null;
      return { type: 'choice', k: 'paar100', q: 'Welche zwei Zahlen ergeben zusammen 100? Die rechnest du zuerst.', options: list.map((x) => ({ v: String(x), text: String(x) })), a: [String(a), String(b)],
        tip: 'Die Einerziffern müssen zusammen zehn ergeben, die Zehnerziffern zusammen neun.', sol: `${a} + ${b} = 100.`,
        explain: (given) => { const g = [].concat(given).map(Number); return g.length === 2 ? `${g[0]} + ${g[1]} = ${g[0] + g[1]}, nicht 100. Prüfe zuerst die Einer.` : 'Wähle genau zwei Zahlen. Ihre Einerziffern müssen zusammen zehn ergeben.'; } };
    },
    (R) => pairTask('paare4', makePairs(R, 2, 10, 11, 49), 10),
    (R) => {
      const a = R.int(125, 675), h = R.int(1, 3) * 100, e = R.int(1, 3), b = h - e, plus = R.chance(0.5);
      const op = plus ? '+' : '−', back = plus ? '−' : '+';
      const start = plus ? a : a + 300;
      const right = `${start} ${op} ${h} ${back} ${e}`;
      const opts = [[right, null], [`${start} ${op} ${h} ${op} ${e}`, `${b} ist kleiner als ${h}: Mit ${h} bist du zu weit gegangen, also musst du zurück.`],
        [`${start} ${op} ${h + 100} ${back} ${e}`, `Die glatte Zahl neben ${b} ist ${h}.`], [`${start} ${back} ${h} ${op} ${e}`, 'Die Richtung des ersten Schritts muss zur Aufgabe passen.']];
      return pick('fast-glatt', `Welcher Rechenweg ist geschickt und richtig?\n${start} ${op} ${b}`, opts.filter((o, i) => !i || evalTerm(o[0]) !== evalTerm(right)), right,
        'Suche die glatte Zahl in der Nähe und gleiche den Unterschied aus.', `${b} = ${h} − ${e}, also ${right}.`, { shuffle: true });
    },
    (R) => pairTask('paare6', makePairs(R, 3, 100, 11, 189), 100),
    (R) => {
      const a = R.int(21, 89), b = R.int(21, 89), c = R.int(11, a - 5), form = R.int(0, 3);
      const KOM = 'Vertauschungsgesetz (Kommutativgesetz)', ASS = 'Verbindungsgesetz (Assoziativgesetz)', NO = 'Keines: So darf man nicht umformen';
      const lines = [`${a} + ${b} + ${c} = ${a} + ${c} + ${b}`, `(${a} + ${b}) + ${c} = ${a} + (${b} + ${c})`, `${a} − ${b} = ${b} − ${a}`, `(${a} − ${b}) − ${c} = ${a} − (${b} − ${c})`];
      const right = form === 0 ? KOM : form === 1 ? ASS : NO;
      const why = { [KOM]: 'Beim Vertauschungsgesetz tauschen Zahlen ihre Plätze.', [ASS]: 'Beim Verbindungsgesetz bleiben die Zahlen stehen, nur die Klammern wandern.',
        [NO]: 'Rechne beide Seiten aus: Sind sie gleich, ist die Umformung erlaubt.' };
      if ((form === 2 && a === b) || (form === 0 && b === c)) return null;
      return pick('gesetz', `${lines[form]}\nWelches Gesetz wurde benutzt?`, [KOM, ASS, NO].map((x) => [x, x === right ? null : why[x]]), right,
        'Rechne zur Kontrolle beide Seiten aus. Schau dann, ob Zahlen getauscht oder Klammern verschoben wurden.',
        form === 0 ? 'Zwei Summanden haben die Plätze getauscht.' : form === 1 ? 'Die Zahlen stehen gleich, nur anders geklammert.' : 'Beide Seiten haben verschiedene Werte: Beim Subtrahieren darf man weder tauschen noch beliebig klammern.', { shuffle: false });
    },
    (R) => pairTask('paare-minus', makePairs(R, 2 + R.int(0, 1), 100, 21, 199, [1, -1, -1]), 100),
    (R) => {
      const h = R.int(2, 5) * 100, b = R.int(11, h - 11), c = h - b, a = R.int(h + 30, 995), z = a - h;
      return inp('zusammen', `${a} − ${b} − ${c} = ?`, z, 'Statt zweimal nacheinander abzuziehen, kannst du beides zusammen abziehen.', `${b} + ${c} = ${h}, also ${a} − ${h} = ${z}.`,
        'Zähle zuerst zusammen, was abgezogen wird, und zieh die Summe auf einmal ab.',
        [[a - (b - c), 'Beide Zahlen werden abgezogen: Addiere sie und zieh die Summe ab.'], [a - b, 'Du hast nur eine der beiden Zahlen abgezogen.']]);
    },
    (R) => pairTask('paare-gross', makePairs(R, 3, 1000, 111, 2999, [1, 1, -1]), 1000),
  ];

  /* ======================= 7: Überschlag ======================= */
  const EXACT = 'Das ist genau gerechnet. Beim Überschlag rundest du zuerst jede Zahl und rechnest dann mit den runden Zahlen.';
  const ROUNDING = 'Ist die Ziffer rechts von der Rundungsstelle fünf oder größer, wird aufgerundet, sonst abgerundet.';
  /** Überschlag: nums mit Vorzeichen (Summe) */
  function estTask(k, nums, place, text) {
    const exact = sum(nums), r = nums.map((x) => roundTo(x, place)), a = sum(r);
    const down = sum(nums.map((x) => sgn(x) * Math.floor(abs(x) / place) * place));
    return inp(k, `Überschlage: Runde jede Zahl auf ${PLACE[place]}.\n${text || sumText(nums)} ≈ ?`, a,
      `Runde zuerst jede Zahl einzeln auf ${PLACE[place]}, rechne danach.`, `${sumText(r)} = ${F(a)}.`, 'Runde jede Zahl für sich. ' + ROUNDING,
      [[exact, EXACT], [down, 'Du hast immer abgerundet. ' + ROUNDING], [roundTo(exact, place), 'Du hast erst gerechnet und dann gerundet. Beim Überschlag rundest du zuerst jede Zahl.']]);
  }
  const ueber7 = [
    (R) => {
      const x = R.int(12, 88), y = R.int(12, 88);
      if (x % 10 === 0 || y % 10 === 0) return null;
      const rx = roundTo(x, 10), ry = roundTo(y, 10);
      const fl = (n) => Math.floor(n / 10) * 10, ce = (n) => fl(n) + 10;
      const right = `${rx} + ${ry}`;
      // keine zweite Möglichkeit mit demselben Wert: „40 + 50“ wäre ebenso 90 wie „50 + 40“ und dann nicht eindeutig falsch
      const values = [rx + ry], list = [right];
      [[fl(x), fl(y)], [fl(x), ce(y)], [ce(x), fl(y)], [ce(x), ce(y)], [rx + 10, ry + 10], [rx - 10, ry - 10]].forEach(([p, q]) => {
        if (list.length < 4 && p > 0 && q > 0 && values.indexOf(p + q) < 0) { values.push(p + q); list.push(`${p} + ${q}`); }
      });
      const opts = list.map((s) => [s, s === right ? null : ROUNDING]);
      return pick('runden', `Welcher Überschlag passt, wenn du auf Zehner rundest?\n${x} + ${y}`, opts, right, ROUNDING, `${x} ≈ ${rx} und ${y} ≈ ${ry}.`, { shuffle: true });
    },
    (R) => estTask('u-hundert', [R.int(120, 890), R.int(120, 890)], 100),
    (R) => { const x = R.int(21000, 98000); return estTask('u-minus', [x, -R.int(4000, x - 2000)], 1000); },
    (R) => {
      const x = R.int(1200, 8800), y = R.int(1200, 8800), a = x + y;
      // die falschen Zahlen liegen mindestens 2.000 daneben: schon ein Überschlag mit Hundertern unterscheidet sicher
      const wrong = R.shuffle([a + 2000, a - 2000, a + 3000, a - 3000, a * 10, Math.floor(a / 10), a + 10000]).filter((v) => v > 0).slice(0, 3);
      const rx = roundTo(x, 100), ry = roundTo(y, 100);
      const opts = [[F(a), null]].concat(wrong.map((v) => [F(v), `Überschlage: ${F(rx)} + ${F(ry)}. Passt deine Zahl dazu?`]));
      return pick('plausibel', `Welches Ergebnis kann stimmen?\n${F(x)} + ${F(y)} = ?`, opts, F(a), 'Du musst nicht genau rechnen: Ein Überschlag mit Hundertern reicht.',
        `Überschlag: ${F(rx)} + ${F(ry)} = ${F(rx + ry)}. Nur ${F(a)} liegt in der Nähe.`, { shuffle: true });
    },
    (R) => { const x = R.int(1100000, 9800000), y = R.int(1100000, 9800000); return estTask('u-million', R.chance(0.5) ? [x, y] : [Math.max(x, y) + 1000000, -Math.min(x, y)], 100000); },
    (R) => estTask('u-viele', [R.int(120, 990), R.int(120, 990), R.int(120, 990), R.int(120, 990)], 100),
    (R) => estTask('u-negativ', [-R.int(2100, 9800), R.chance(0.5) ? -R.int(2100, 9800) : R.int(2100, 9800)], 1000),
    (R) => {
      const minus = R.chance(0.4);
      const x = R.int(210, 980), y = R.int(110, minus ? x - 20 : 980);
      const nums = [x, minus ? -y : y], exact = sum(nums), a = sum(nums.map((v) => roundTo(v, 100)));
      const right = a > exact ? 'größer als das genaue Ergebnis' : a < exact ? 'kleiner als das genaue Ergebnis' : 'genau gleich';
      const why = 'Vergleiche Zahl für Zahl: Wurde auf- oder abgerundet? Beim Abziehen wirkt das Runden der zweiten Zahl umgekehrt.';
      return pick('richtung', `Runde auf Hunderter und überschlage: ${sumText(nums)}\nIst dein Überschlag größer oder kleiner als das genaue Ergebnis?`,
        ['größer als das genaue Ergebnis', 'kleiner als das genaue Ergebnis', 'genau gleich'].map((s) => [s, s === right ? null : why]), right,
        'Du brauchst das genaue Ergebnis nicht unbedingt: Überlege, um wie viel du jede Zahl verändert hast.',
        `Überschlag ${F(a)}, genau ${F(exact)}: ${right}.`, { shuffle: false });
    },
  ];

  /* ======================= 8: Fehler finden ======================= */
  const HIT_W = 46;
  /** schriftliche Rechnung als antippbares Bild: eine Fläche je Spalte */
  function colPic(op, nums, shown) {
    const n = Math.max(columnCount(op, nums), String(shown).length), w = 30 + n * HIT_W, h = 24 + (nums.length + 1) * 34 + 8;
    let s = '';
    for (let c = 0; c < n; c++) {
      const x = 28 + (n - 1 - c) * HIT_W;
      s += `<g data-hit="c${c}"><rect x="${x + 1}" y="2" width="${HIT_W - 2}" height="${h - 4}" rx="8" fill="#fff" stroke="#c9cde0" stroke-width="2"/>` + txt(x + HIT_W / 2, 18, SHORT[c], 12);
      nums.concat([shown]).forEach((v, i) => { const ch = String(v)[String(v).length - 1 - c]; if (ch !== undefined) s += txt(x + HIT_W / 2, 48 + i * 34 + (i === nums.length ? 6 : 0), ch, 24); });
      s += '</g>';
    }
    s += txt(15, 48 + (nums.length - 1) * 34, op === '+' ? '+' : '−', 24, ' pointer-events="none"')
      + `<line x1="6" y1="${24 + nums.length * 34 + 3}" x2="${w - 4}" y2="${24 + nums.length * 34 + 3}" stroke="${INK}" stroke-width="3" pointer-events="none"/>`;
    return svg(w, h, s);
  }
  function findColumn(k, op, nums, c, shown, reason) {
    const n = Math.max(columnCount(op, nums), String(shown).length), labels = {}, why = {};
    for (let i = 0; i < n; i++) {
      labels['c' + i] = 'Spalte der ' + COLS[i];
      why['c' + i] = `Die ${COLS[i]}spalte stimmt. Rechne jede Spalte von rechts selbst nach und vergleiche.`;
    }
    return { type: 'tap', k, q: `${termOf(op, nums)} = ${F(shown)}\nEine Ziffer im Ergebnis ist falsch. Tippe die Spalte an.`, svg: colPic(op, nums, shown), a: 'c' + c, labels, why, flag: true,
      tip: 'Rechne selbst Spalte für Spalte von rechts nach und vergleiche jede Ziffer.', sol: `Bei ${COLS_AT[c]} steckt der Fehler: ${reason}. Richtig ist ${F(columnResult(op, nums))}.` };
  }
  /** Ergebnis mit genau einer geänderten Spalte c (null, wenn dabei eine führende 0 entsteht) */
  function swapDigit(a, c, d) {
    const s = String(a).split('');
    if (c >= s.length) return null;
    s[s.length - 1 - c] = String(d);
    return s[0] === '0' ? null : Number(s.join(''));
  }
  /** Zeilen einer Rechnung: genau eine Zeile ist falsch, die folgenden rechnen richtig mit der falschen weiter */
  /** right(i): warum Zeile i (vor der falschen) stimmt; ohne Angabe die Begründung für Umformungen eines Terms */
  function lineTask(k, head, lines, bad, hint, solText, right) {
    const names = lines.map((l, i) => `Zeile ${i + 1}:  ${l}`);
    const why = {};
    const same = right || ((i) => `Sie hat denselben Wert wie die ${i ? 'Zeile davor' : 'Rechnung in der Aufgabe'}.`);
    names.forEach((s, i) => { why[s] = i < bad ? `Zeile ${i + 1} ist noch richtig: ${same(i)}` : `Zeile ${i + 1} rechnet richtig mit der Zeile davor weiter. Der Fehler ist schon früher passiert.`; });
    return pick(k, `${head}\nIn welcher Zeile passiert der erste Fehler?`, names.map((s, i) => [s, i === bad ? null : why[s]]), names[bad], hint, solText, { shuffle: false });
  }
  /** Fehlerarten für Stufe 8: erzeugen je ein falsches Ergebnis */
  const E_DIFF = 'In einer Spalte die kleinere Ziffer von der größeren abgezogen';
  const E_BORROW = 'Das Entbündeln vergessen';
  const E_SIGN = 'Aus „minus minus“ fälschlich Minus gemacht';
  const E_BRACKET = 'Die Klammer nicht beachtet';
  const E_PLUS = 'Addiert statt subtrahiert';
  const E_CARRY = 'Beim Addieren den Übertrag vergessen';
  const E_ONE = 'Eine Zahl ganz weggelassen';
  const digitDiff = (x, y) => { let out = 0; for (let c = 0; c < len(x); c++) out += abs(digit(x, c) - digit(y, c)) * 10 ** c; return out; };
  const noBorrow = (x, y) => { let out = 0; for (let c = 0; c < len(x); c++) out += ((digit(x, c) - digit(y, c) + 10) % 10) * 10 ** c; return out; };
  const fehler8 = [
    (R) => {
      const nums = drawCols(R, '+', () => [big(R, 3), big(R, 3)], 0, 1), a = columnResult('+', nums), c = R.int(0, len(a) - 1);
      const shown = swapDigit(a, c, (digit(a, c) + R.pick([2, 3, 7, 8])) % 10);
      return shown === null ? null : findColumn('f-spalte', '+', nums, c, shown, 'die Ziffer ist verrechnet');
    },
    (R) => {
      const nums = drawCols(R, '+', () => [big(R, 4), big(R, R.int(3, 4))], 2), a = columnResult('+', nums), cols = columns('+', nums);
      const c = R.pick(cols.map((x, i) => (x.in ? i : -1)).filter((i) => i >= 0));
      const shown = swapDigit(a, c, (digit(a, c) + 9) % 10);
      return shown === null ? null : findColumn('f-uebertrag', '+', nums, c, shown, 'der Übertrag wurde nicht mitgezählt');
    },
    (R) => {
      const nums = drawCols(R, '-', () => [big(R, R.int(4, 5)), big(R, 4)], 1), a = columnResult('-', nums), cols = columns('-', nums);
      const list = cols.map((x, i) => (x.out && !x.in && abs(x.top - x.lows[0]) !== x.digit ? i : x.in && (x.top - x.lows[0] + 10) % 10 !== x.digit ? i : -1)).filter((i) => i >= 0 && i < len(a));
      if (!list.length) return null;
      const c = R.pick(list), x = cols[c], d = x.out && !x.in ? abs(x.top - x.lows[0]) : (x.top - x.lows[0] + 10) % 10;
      const shown = swapDigit(a, c, d);
      return shown === null ? null : findColumn('f-minus', '-', nums, c, shown, x.out && !x.in ? 'die kleinere wurde von der größeren Ziffer abgezogen' : 'das Entbündeln wurde vergessen');
    },
    (R) => {
      const a = R.int(30, 90), b = R.int(3, 25), c = R.int(3, 25), bad = R.int(0, 2);
      const head = `${a} − (−${b}) − ${c}`;
      let v = a + b;
      const l1 = bad === 0 ? `= ${a} − ${b} − ${c}` : `= ${a} + ${b} − ${c}`;
      if (bad === 0) v = a - b;
      if (bad === 1) v += 10;
      const l2 = `= ${F(v)} − ${c}`;
      const w = v - c + (bad === 2 ? (R.chance(0.5) ? 2 * c : 10) : 0);
      return lineTask('zeile-vz', head, [l1, l2, `= ${F(w)}`], bad, 'Vergleiche jede Zeile mit der Zeile davor: Haben beide denselben Wert?',
        `Richtig: ${a} + ${b} − ${c} = ${a + b} − ${c} = ${F(a + b - c)}.`);
    },
    (R) => {
      const d = R.int(3, 20), b = R.int(d + 5, 60), c = R.int(3, 20), a = R.int(b + c + 10, 150), bad = R.int(0, 2);
      const head = `${a} − (${b} − ${d}) + ${c}`;
      const inner = bad === 0 ? b + d : b - d;
      const l1 = `= ${a} − ${inner} + ${c}`;
      const v = a - inner + (bad === 1 ? 10 : 0);
      const l2 = `= ${F(v)} + ${c}`;
      const w = bad === 2 ? v - c : v + c;
      return lineTask('zeile-kl', head, [l1, l2, `= ${F(w)}`], bad, 'Vergleiche jede Zeile mit der Zeile davor. Die Klammer wird zuerst gerechnet.',
        `Richtig: ${a} − ${b - d} + ${c} = ${a - (b - d)} + ${c} = ${a - (b - d) + c}.`);
    },
    (R) => {
      const b = R.int(11, 90), x = b + R.int(3, 90), m = R.chance(0.5), c = m ? x - b : x + b, bad = R.int(0, 2);
      const inv = m ? '+' : '−', same = m ? '−' : '+', op = bad === 0 ? same : inv;
      const v = (op === '+' ? c + b : c - b) + (bad === 1 ? 10 : 0);
      const probe = (m ? v - b : v + b) + (bad === 2 ? 10 : 0);
      return lineTask('zeile-gl', `x ${same} ${b} = ${F(c)}`, [`x = ${F(c)} ${op} ${b}`, `x = ${F(v)}`, `Probe: ${N(v)} ${same} ${b} = ${F(probe)}`], bad,
        'Prüfe der Reihe nach: Passt die Umkehraufgabe? Ist richtig gerechnet? Stimmt die Probe?', `Richtig: x = ${F(c)} ${inv} ${b} = ${F(x)}, Probe: ${F(x)} ${same} ${b} = ${F(c)}.`,
        (i) => (i ? 'Die Rechnung aus der Zeile davor ist richtig ausgerechnet.' : 'Die Umkehraufgabe passt zur Gleichung.'));
    },
    (R) => {
      const kind = R.int(0, 2);
      let term, shown, a, tip, why;
      if (kind === 0) { const d = R.int(20, 90), b = R.int(d + 30, 300), x = R.int(b + 50, 700); term = `${x} − (${b} − ${d})`; a = x - (b - d); shown = x - b - d; why = KLAMMER; }
      else if (kind === 1) { const b = R.int(12, 80), x = R.int(b + 15, 200); term = `${x} − (−${b})`; a = x + b; shown = x - b; why = DOUBLE; }
      else { const b = R.int(120, 480), x = -R.int(120, 480); term = `${F(x)} + ${b}`; a = x + b; shown = x - b; why = DIFF; }
      tip = 'Rechne selbst nach und achte auf Klammern und Vorzeichen.';
      const who = R.pick(['Mia', 'Ben', 'Lena', 'Jonas', 'Emil', 'Sara']);
      return inp('richtig', `${who} rechnet: ${term} = ${F(shown)}\nDas ist falsch. Was ist richtig?`, a, tip, `${why} ${term} = ${F(a)}.`, why,
        [[shown, `Das ist genau das falsche Ergebnis von ${who}.`]]);
    },
    (R) => {
      const kind = R.int(0, 4);
      let term, shown, right, near;
      if (kind === 0 || kind === 1 || kind === 4) {
        let x = 0, y = 0;
        for (let i = 0; i < 80; i++) {
          x = R.int(41, 97); y = R.int(12, x - 5);
          if (x % 10 < y % 10 && uniq([x - y, digitDiff(x, y), noBorrow(x, y), x + y]).length === 4) break;
        }
        if (x % 10 >= y % 10) return null;
        term = `${x} − ${y}`;
        shown = kind === 0 ? digitDiff(x, y) : kind === 1 ? noBorrow(x, y) : x + y;
        right = kind === 0 ? E_DIFF : kind === 1 ? E_BORROW : E_PLUS;
        near = [E_DIFF, E_BORROW, E_PLUS];
      } else if (kind === 2) {
        const y = R.int(8, 40), x = R.int(y + 8, 90);
        if (x === 2 * y) return null;
        term = `${x} − (−${y})`; shown = x - y; right = E_SIGN; near = [E_SIGN, E_CARRY, E_ONE];
      } else {
        const z = R.int(6, 20), y = R.int(z + 8, 40), x = R.int(y + z + 5, 99);
        if (x === 2 * y) return null;
        term = `${x} − (${y} − ${z})`; shown = x - y - z; right = E_BRACKET; near = [E_BRACKET, E_CARRY, E_ONE];
      }
      const opts = R.shuffle(near).map((s) => [s, s === right ? null : 'Rechne nach, was bei diesem Fehler herauskäme: Passt das zum Ergebnis oben?']);
      return pick('welcher', `${term} = ${F(shown)}\nDas ist falsch. Welcher Fehler ist passiert?`, opts, right,
        'Rechne zuerst richtig. Probiere dann aus, welcher Fehler genau auf die falsche Zahl führt.', `Richtig ist ${F(evalTerm(term))}. Fehler: ${right}.`, { shuffle: true });
    },
  ];

  /* ======================= Löser (liest nur, was das Kind sieht) ======================= */
  const numsOf = (s) => (String(s).match(/[−+]?\d[\d.]*\d|[−+]?\d/g) || []).map((x) => Number(x.replace(/\./g, '').replace('−', '-')));
  const lastTerm = (q) => { const l = String(q).split('\n').filter((x) => /= \?|≈ \?/.test(x)).pop(); return l.split(/=|≈/)[0]; };
  const optText = (t) => t.options.map((o) => o.v);
  const byValue = (t, v) => optText(t).filter((o) => evalTerm(o) === v)[0];
  const SOLVERS = {
    'ablesen-null': (t) => SOLVERS.ablesen(t), 'halte2-null': (t) => stopsOf(t.q), 'halte3-null': (t) => stopsOf(t.q),
    'geschickt-null': (t) => {
      const m = /^Rechne (\S+) ([+−]) (\S+) geschickt: .* auf (\S+), springe/.exec(t.q), from = numsOf(m[1])[0], s = m[2] === '+' ? 1 : -1, b = numsOf(m[3])[0];
      return [from + s * roundTo(b, Number(Object.keys(PLACE).find((p) => PLACE[p] === m[4]))), from + s * b];
    },
    ablesen: (t) => { const [from, d] = numsOf(t.q); return from + (/nach links/.test(t.q) ? -d : d); },
    halte2: (t) => stopsOf(t.q), halte3: (t) => stopsOf(t.q),
    weit: (t) => { const [x, y] = numsOf(t.q); return y - x; },
    rueck: (t) => { const [j1, j2, end] = numsOf(t.q); return end - j2 - j1; },
    geschickt: (t) => { const m = /Rechne (\S+) ([+−]) (\S+) geschickt: Springe erst (\S+)/.exec(t.q); const [a, b, h] = [m[1], m[3], m[4]].map((s) => Number(s.replace(/\./g, ''))); const sign = m[2] === '+' ? 1 : -1; return [a + sign * h, a + sign * b]; },
    thermo: (t) => { const m = /sind es (\S+) °C\. Bis mittags wird es (\d+) Grad (wärmer|kälter)/.exec(t.q); return numsOf(m[1])[0] + (m[3] === 'wärmer' ? 1 : -1) * Number(m[2]); },
    beide: (t) => t.q.split('\n').slice(1).map((l) => evalTerm(l.split('=')[0])),
    text: (t) => {
      const m = /„Berechne (.+)\.“/.exec(t.q);
      const read = (s) => {
        const p = /^(?:die|der) (Summe|Differenz) aus (\d+) und (.+)$/.exec(s);
        if (!p) return s;
        return `(${p[2]} ${p[1] === 'Summe' ? '+' : '−'} ${read(p[3])})`;
      };
      return byValue(t, evalTerm(read(m[1])));
    },
    satz: (t) => { const [a, b, c, d] = numsOf(t.q); return /^Subtrahiere/.test(t.q) ? a + b - (c - d) : a + b + (c - d); },
    raetsel: (t) => { const m = /subtrahiere (\d+), addiere dann (\d+) und erhalte (\S+?)\./.exec(t.q); return numsOf(m[3])[0] - Number(m[2]) + Number(m[1]); },
    umkehr: (t) => byValue(t, solveEq(t.q.split('\n')[0])),
    paar100: (t) => { const o = optText(t); for (const x of o) for (const y of o) if (x !== y && Number(x) + Number(y) === 100) return [x, y]; return []; },
    'fast-glatt': (t) => byValue(t, evalTerm(t.q.split('\n')[1])),
    gleichwert: (t) => byValue(t, evalTerm(t.q.split(' wie ')[1].replace('?', ''))),
    gesetz: (t) => {
      const [l, r] = t.q.split('\n')[0].split('=');
      if (evalTerm(l) !== evalTerm(r)) return t.options[2].v;
      return numsOf(l).join() !== numsOf(r).join() ? t.options[0].v : t.options[1].v;
    },
    runden: (t) => numsOf(t.q.split('\n')[1]).map((x) => roundTo(x, 10)).join(' + '),
    plausibel: (t) => byValue(t, evalTerm(lastTerm(t.q))),
    richtung: (t) => {
      const line = t.q.split('\n')[0].split(': ')[1];
      const exact = evalTerm(line), approx = evalTerm(line.replace(/\d[\d.]*/g, (x) => roundTo(Number(x.replace(/\./g, '')), 100)));
      return optText(t)[approx > exact ? 0 : approx < exact ? 1 : 2];
    },
    'f-spalte': (t) => wrongColumn(t.q), 'f-uebertrag': (t) => wrongColumn(t.q), 'f-minus': (t) => wrongColumn(t.q),
    'zeile-vz': (t) => firstBreak(t), 'zeile-kl': (t) => firstBreak(t),
    'zeile-gl': (t) => {
      const [l1, l2, l3] = optText(t).map((o) => o.replace(/^Zeile \d+:\s+/, '').replace(/^Probe: /, '').split('='));
      const ok = [evalTerm(l1[1]) === solveEq(t.q.split('\n')[0]), evalTerm(l2[1]) === evalTerm(l1[1]), evalTerm(l3[0]) === evalTerm(l3[1])];
      return optText(t)[ok.indexOf(false)];
    },
    richtig: (t) => evalTerm(t.q.split('\n')[0].split(': ')[1].split('=')[0]),
    welcher: (t) => {
      const [term, shownText] = t.q.split('\n')[0].split('=');
      const shown = numsOf(shownText)[0], n = numsOf(term).map(abs);
      const made = {};
      if (term.indexOf('(−') >= 0) { made[E_SIGN] = n[0] - n[1]; }
      else if (term.indexOf('(') >= 0) { made[E_BRACKET] = n[0] - n[1] - n[2]; }
      else { made[E_DIFF] = digitDiff(n[0], n[1]); made[E_BORROW] = noBorrow(n[0], n[1]); made[E_PLUS] = n[0] + n[1]; }
      return optText(t).find((o) => made[o] === shown);
    },
  };
  /** Sprünge aus der Frage nachrechnen */
  function stopsOf(q) {
    const line = q.split('\n')[1];
    const [start, ...jumps] = numsOf(line);
    let at = start;
    return jumps.map((j) => (at += j));
  }
  /** Überschlag aus der Frage: Rundestelle und Term lesen */
  function estimate(q) {
    const word = /auf (\S+)\./.exec(q.split('\n')[0])[1];
    const place = Number(Object.keys(PLACE).find((k) => PLACE[k] === word));
    return evalTerm(lastTerm(q).replace(/\d[\d.]*/g, (x) => roundTo(Number(x.replace(/\./g, '')), place)));
  }
  function wrongColumn(q) {
    const [term, shownText] = q.split('\n')[0].split(' = ');
    const right = evalTerm(term), shown = numsOf(shownText)[0];
    for (let c = 0; c < 10; c++) if (digit(right, c) !== digit(shown, c)) return 'c' + c;
    return 'c0';
  }
  function firstBreak(t) {
    const want = evalTerm(t.q.split('\n')[0]);
    return optText(t).find((o) => evalTerm(o.replace(/^Zeile \d+:\s+= /, '')) !== want);
  }
  function solve(t) {
    if (t.type === 'strich-spalten') { const line = t.q.split('\n')[1]; return String(evalTerm(line)); }
    if (t.type === 'strich-sprung') {
      const m = /^Rechne (\S+) ([+−]) (\S+) auf/.exec(t.q);
      return greedy((m[2] === '+' ? 1 : -1) * numsOf(m[3])[0], t.steps);
    }
    if (t.type === 'strich-paare') {
      const total = evalTerm(t.q.split('\n')[1].split('=')[0]);
      return { pairs: pairing(t.terms, t.round), sum: String(total) };
    }
    const special = SOLVERS[t.k];
    if (special) {
      const out = special(t);
      return typeof out === 'number' ? String(out) : Array.isArray(out) ? out.map(String) : out;
    }
    if (t.type === 'match') {
      const out = {};
      if (/^begriff/.test(t.k)) {
        const minus = t.k === 'begriff-minus';
        const [x, y, w] = numsOf(t.q.split('\n')[0].replace(/−/g, ' '));
        t.left.forEach((l) => { const n = Number(l.v); out[l.v] = minus ? (n === x ? 'Minuend' : n === y ? 'Subtrahend' : 'Wert der Differenz') : n === w ? 'Wert der Summe' : 'Summand'; });
        return out;
      }
      t.left.forEach((l) => { out[l.v] = F(evalTerm(l.text)); });
      return out;
    }
    if (/≈ \?/.test(t.q)) return String(estimate(t.q));
    if (/[x□]/.test(t.q.split('\n')[0]) && /=/.test(t.q.split('\n')[0])) return String(solveEq(t.q.split('\n')[0]));
    return String(evalTerm(lastTerm(t.q)));
  }

  /* ======================= Fertigkeiten ======================= */
  const card = (title, text, example) => ({ title, text, example });
  const skill = (id, title, icon, list, levels, c, extra) => Object.assign({
    id: 'm5-strich-' + id, title, icon, levels, card: c,
    gen: (lv, R) => list[lv - 1](R),
    solve,
  }, extra || {});
  const skills = [
    skill('strecke', 'Rechenstrecke', '↔️', strecke1,
      ['einen Sprung über die Null am Zahlenstrahl ablesen', 'selbst springen: Start oder Ziel unter null', 'zweistellig in zwei Sprüngen über die Null', 'dreistellig in drei Sprüngen über die Null',
        'Tausender, Hunderter und Zehner geschickt springen', 'Abstand zweier Zahlen bestimmen (auch über die Null)', 'Sprünge rückwärts gehen und den Start finden', 'mit einem glatten Sprung über die Null und dann korrigieren'],
      card('Die Rechenstrecke', ['Auf der Rechenstrecke springst du von der Startzahl aus. Bei Plus geht es nach rechts, bei Minus nach links.', 'Große Zahlen zerlegst du in bequeme Sprünge: erst die Hunderter, dann die Zehner, dann die Einer.'],
        ['532 − 148: 532 → 432 → 392 → 384']), { start: 6, frueher: strecke1Frueher }),
    skill('spalten', 'Schriftlich rechnen', '📝', spalten2,
      ['dreistellig addieren, ein Übertrag', 'dreistellig subtrahieren, einmal entbündeln', 'vier- und fünfstellig addieren', 'subtrahieren mit Nullen oben', 'drei Zahlen bis in die Millionen addieren',
        'Millionen subtrahieren', 'zwei Zahlen auf einmal abziehen', 'mehrere große Zahlen bis zu den Milliarden'],
      card('Schriftlich rechnen', ['Schreibe die Zahlen stellenrichtig untereinander und beginne rechts bei den Einern.', 'Beim Subtrahieren ziehst du unten von oben ab (Abziehverfahren). Reicht die obere Ziffer nicht, entbündelst du eine Einheit der nächsten Stelle.',
        'Die Merk-Zeile ist deine Notiz für Überträge und Entbündeltes. Sie wird nicht bewertet.'], ['63 − 27: 13 − 7 = 6, dann 5 − 2 = 3, also 36']), { start: 3 }),
    skill('vorzeichen', 'Vorzeichen', '🌡️', vorzeichen3,
      ['Temperaturen steigen und fallen', 'unter null rechnen (mit Bild)', 'ganze Zahlen addieren', 'doppelte Vorzeichen zusammenfassen', 'mit doppelten Vorzeichen rechnen', 'längere Ketten mit Vorzeichen', 'große ganze Zahlen', 'Terme und Werte zuordnen'],
      card('Vorzeichen und Rechenzeichen', ['Gleiche Vorzeichen: Beträge addieren und das Vorzeichen behalten.', 'Verschiedene Vorzeichen: Beträge voneinander abziehen; das Vorzeichen der Zahl mit dem größeren Betrag gilt.',
        'Zwei Zeichen hintereinander fasst du zusammen: Aus − (−3) wird + 3, aus + (−3) wird − 3.'], ['5 − (−3) = 5 + 3 = 8', '−7 + 4 = −3'])),
    skill('terme', 'Terme und Klammern', '🧩', terme4,
      ['eine Klammer (mit Bild)', 'mit und ohne Klammer vergleichen', 'Summand, Minuend, Subtrahend', 'zum Text den Term wählen', 'zwei Klammern', 'Klammer in der Klammer', 'aus einem Satz den Term bilden und ausrechnen', 'Klammern mit negativen Zahlen'],
      card('Terme und Klammern', ['Klammern werden zuerst ausgerechnet, bei mehreren zuerst die innerste. Sonst rechnest du von links nach rechts.', 'Summand + Summand ergibt den Wert der Summe. Minuend − Subtrahend ergibt den Wert der Differenz.'],
        ['20 − (5 + 8) = 20 − 13 = 7', '20 − 5 + 8 = 15 + 8 = 23'])),
    skill('gleichung', 'Gleichungen', '⚖️', gleichung5,
      ['Platzhalter in Plus-Aufgaben bis 1.000', 'Platzhalter in Minus-Aufgaben bis 1.000', 'passende Umkehraufgabe wählen', 'x in Plus-Aufgaben, auch mit negativen Zahlen', 'x minus Zahl', 'Zahl minus x', 'x mit doppelten Vorzeichen', 'zwei Schritte rückwärts und Zahlenrätsel'],
      card('Gleichungen durch Umkehren', ['Eine Gleichung fragt nach einer Zahl. Du findest sie durch Probieren oder mit der Umkehraufgabe: Plus und Minus machen sich gegenseitig rückgängig.',
        'Setze deine Zahl zum Schluss immer ein und prüfe, ob beide Seiten gleich sind.'], ['x + 7 = 3, also x = 3 − 7 = −4', 'Probe: −4 + 7 = 3']), { start: 3, frueher: gleichung5Frueher }),
    skill('vorteil', 'Geschickt rechnen', '💡', vorteil6,
      ['Partner für 100 finden', 'vier Summanden paarweise zusammenfassen', 'fast glatte Zahlen geschickt rechnen', 'sechs Summanden paarweise zusammenfassen', 'Vertauschungs- und Verbindungsgesetz erkennen',
        'zusammenfassen mit Minuszeichen', 'zweimal abziehen auf einmal', 'große Zahlen mit Vorzeichen bündeln'],
      card('Geschickt rechnen', ['Beim Addieren darfst du die Reihenfolge tauschen (Kommutativgesetz) und Klammern verschieben (Assoziativgesetz).', 'Eine Differenz kannst du als Summe lesen: 9 − 4 ist 9 + (−4). Dann darfst du auch die Minus-Zahlen mit ihrem Zeichen umstellen.'],
        ['37 + 58 + 63 = (37 + 63) + 58 = 158']), { start: 3 }),
    skill('ueberschlag', 'Überschlag', '🎯', ueber7,
      ['auf Zehner runden', 'auf Hunderter runden und addieren', 'auf Tausender runden und subtrahieren', 'das mögliche Ergebnis erkennen', 'Millionen überschlagen', 'vier Zahlen überschlagen', 'überschlagen mit negativen Zahlen', 'zu groß oder zu klein geschätzt?'],
      card('Überschlag', ['Beim Überschlag rundest du zuerst jede Zahl und rechnest dann im Kopf. So merkst du, ob ein Ergebnis stimmen kann.', 'Ist die Ziffer rechts von der Rundungsstelle 5 oder größer, rundest du auf, sonst ab.'],
        ['487 + 312 ≈ 500 + 300 = 800']), { start: 3 }),
    skill('fehler', 'Fehler finden', '🔍', fehler8,
      ['falsche Ziffer in einer Addition', 'vergessener Übertrag', 'Fehler beim Subtrahieren', 'Fehlerzeile mit doppeltem Vorzeichen', 'Fehlerzeile mit Klammer', 'Fehlerzeile in einer Gleichung', 'falsche Rechnung verbessern', 'den Fehler benennen'],
      card('Fehler finden', ['Rechne selbst nach und vergleiche Schritt für Schritt.', 'Bei Rechnungen in Zeilen muss jede Zeile denselben Wert haben wie die Zeile davor. Die erste Zeile, bei der sich der Wert ändert, enthält den Fehler.'],
        ['10 − (2 + 3) = 10 − 5 = 5'])),
  ];

  const API = { skills, types: TYPES, solve, evalTerm, solveEq, columns, columnCount, columnResult, greedy, pairing, pairText, COLS, SHORT };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root) root.LT.gym.strich = API;
})(typeof window !== 'undefined' ? window : null);
