/* Eigenschaftsprüfung der Station „Plus und Minus“ (js/games/gym/m5-strich-tasks.js, m5-strich.js). Läuft ganz in Node: die Dateien des
   Stationsrahmens werden in eine eigene Umgebung mit wenigen Attrappen geladen (keine Oberfläche). Benutzt von tests/lint-m5-strich.js und
   tests/suites/m5-strich.js (Job „m5-strich-logik“).
   Je Fertigkeit und Stufe n Aufgaben: (1) LT.gym.lint (Form, wiederholbar, Lösung angenommen, Löser der Station, falsche Antwort
   abgelehnt und erklärt, Vielfalt), (2) ein ZWEITER, hier geschriebener Nachrechner (BigInt, Einsetzen, spaltenweise Ziffernketten,
   alle Antwortmöglichkeiten durchprobiert: genau die gespeicherte ist richtig), (3) Erklärungen je Fehlerart, die das Ergebnis nicht
   verraten, (4) Vorgaben der Stufen (Überträge, Zahlengrößen). Ob Texte fachlich gut formuliert sind, prüft das nicht. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js', 'js/games/gym/m5-strich-tasks.js', 'js/games/gym/m5-strich.js'];

/** Station in Node laden → { G, API, errors } */
function load() {
  const errors = [];
  const window = {};
  window.LT = {
    util: { el: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  const ctx = vm.createContext({ window, console: { log: () => {}, warn: (...a) => errors.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) } });
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return { G: window.LT.gym, API: window.LT.gym.strich, errors };
}

/* ---------------- eigener Nachrechner (bewusst getrennt vom Code der Station) ---------------- */
const B = (s) => BigInt(String(s).replace(/\./g, '').replace('−', '-').replace('+', ''));
const fmt = (n) => { const v = BigInt(n), a = (v < 0n ? -v : v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0n ? '−' : '') + a; };
/** Term mit + − ( ) → BigInt */
function calc(text) {
  const tok = String(text).replace(/(\d)\.(?=\d{3})/g, '$1').match(/\d+|[()+−-]|\S/g);
  const stack = [{ sum: 0n, sign: 1n }];
  let pending = 1n;
  for (const t of tok) {
    const top = stack[stack.length - 1];
    if (/^\d+$/.test(t)) { top.sum += pending * BigInt(t); pending = 1n; }
    else if (t === '+') { /* Vorzeichen bleibt */ }
    else if (t === '−' || t === '-') pending = -pending;
    else if (t === '(') { stack.push({ sum: 0n, sign: pending }); pending = 1n; }
    else if (t === ')') { const g = stack.pop(); stack[stack.length - 1].sum += g.sign * g.sum; pending = 1n; }
    else throw new Error('unbekanntes Zeichen ' + t + ' in ' + text);
  }
  if (stack.length !== 1) throw new Error('Klammern: ' + text);
  return stack[0].sum;
}
const numbers = (s) => (String(s).match(/[−+]?(\d{1,3}(\.\d{3})+|\d+)/g) || []).map(B);
const has = (text, n) => new RegExp('(^|[^\\d.])' + fmt(n < 0n ? -n : n).replace(/\./g, '\\.') + '($|[^\\d.]|\\.(?!\\d))').test(String(text));
const round = (v, p) => { const s = v < 0n ? -1n : 1n, a = v * s; return s * ((a + p / 2n) / p) * p; };
const PLACES = { Zehner: 10n, Hunderter: 100n, Tausender: 1000n, Hunderttausender: 100000n };

/** Spaltenweise über Ziffernketten: Anzahl der Spalten mit Übertrag / Entbündelung */
function carries(op, nums) {
  const s = nums.map((x) => String(x).split('').reverse().map(Number));
  const L = Math.max(...s.map((x) => x.length));
  let c = 0, count = 0;
  for (let i = 0; i < L; i++) {
    if (op === '+') c = Math.floor((s.reduce((a, x) => a + (x[i] || 0), 0) + c) / 10);
    else { const d = s[0][i] - s.slice(1).reduce((a, x) => a + (x[i] || 0), 0) - c; c = d < 0 ? Math.ceil(-d / 10) : 0; }
    if (c) count++;
  }
  return count;
}

const unlines = (o) => o.replace(/^Zeile \d+:\s+/, '').replace(/^Probe: /, '');

/** Zweite, unabhängige Prüfung einer Aufgabe → Fehlertext oder null */
function verify(G, t, lv) {
  const q = t.q, lines = q.split('\n');
  const opts = t.type === 'choice' ? t.options.map((o) => o.v) : [];
  const exactly = (ok) => {
    const right = opts.filter(ok);
    const want = [].concat(t.a);
    return right.length === want.length && want.every((v) => right.includes(v)) ? null : 'richtige Möglichkeiten: ' + JSON.stringify(right) + ' gespeichert: ' + JSON.stringify(want);
  };
  const same = (x, y) => (x === y ? null : `gerechnet ${y}, gespeichert ${x}`);
  const a = t.type === 'input' && !t.fields ? BigInt(t.a) : null;
  switch (t.k) {
    case 'ablesen': case 'ablesen-null': { const [from, d] = numbers(q); return same(a, from + (q.includes('nach links') ? -d : d)); }
    case 'halte2': case 'halte3': case 'halte2-null': case 'halte3-null': {
      const [start, ...jumps] = numbers(lines[1]);
      let at = start;
      for (let i = 0; i < jumps.length; i++) { at += jumps[i]; if (BigInt(t.fields[i].a) !== at) return 'Halt ' + i; }
      const [x, y] = numbers(lines[0].replace(/ [+−] /, ' '));
      return same(at, x + (lines[0].includes(' − ') ? -y : y)) || (t.fields.length === jumps.length ? null : 'Feldzahl');
    }
    case 'weit': { const [x, y] = numbers(q); return y > x ? same(a, y - x) : 'Ziel nicht rechts'; }
    case 'rueck': { const [j1, j2, end] = numbers(q); return same(a + j1 + j2, end); }
    case 'geschickt': {
      const m = /Rechne (\S+) ([+−]) (\S+) geschickt: Springe erst (\S+)/.exec(q);
      const s = m[2] === '+' ? 1n : -1n, x = B(m[1]), y = B(m[3]), h = B(m[4]);
      return same(BigInt(t.fields[0].a), x + s * h) || same(BigInt(t.fields[1].a), x + s * y) || (y < h && h - y <= 4n ? null : 'nicht fast glatt');
    }
    case 'geschickt-null': {
      const m = /^Rechne (\S+) ([+−]) (\S+) geschickt: Runde (\S+) auf (\S+), springe so weit/.exec(q);
      const s = m[2] === '+' ? 1n : -1n, x = B(m[1]), y = B(m[3]), h = round(y, PLACES[m[5]]);
      return same(BigInt(t.fields[0].a), x + s * h) || same(BigInt(t.fields[1].a), x + s * y) || (y !== h && B(m[4]) === y ? null : 'nichts zu korrigieren');
    }
    case 'thermo': { const m = /sind es (\S+) °C\..* (\d+) Grad (wärmer|kälter)/.exec(q); const r = B(m[1]) + (m[3] === 'wärmer' ? B(m[2]) : -B(m[2])); return same(a, r) || (r >= -15n && r <= 15n ? null : 'außerhalb des Thermometers'); }
    case 'beide': return same(BigInt(t.fields[0].a), calc(lines[1].split('=')[0])) || same(BigInt(t.fields[1].a), calc(lines[2].split('=')[0]));
    case 'begriff-minus': case 'begriff-plus': {
      const m = /^(\d+) ([+−]) (\d+) = (\d+)$/.exec(lines[0]);
      if (!m || calc(m[1] + m[2] + m[3]) !== B(m[4])) return 'Rechnung falsch';
      const want = m[2] === '+' ? ['Summand', 'Summand', 'Wert der Summe'] : ['Minuend', 'Subtrahend', 'Wert der Differenz'];
      return [m[1], m[3], m[4]].every((v, i) => t.a[v] === want[i]) && Object.keys(t.a).length === 3 ? null : 'Begriffe ' + JSON.stringify(t.a);
    }
    case 'text': {
      const read = (s) => { const p = /^(?:die|der) (Summe|Differenz) aus (\d+) und (.+)$/.exec(s); if (!p) return B(s); return p[1] === 'Summe' ? B(p[2]) + read(p[3]) : B(p[2]) - read(p[3]); };
      const v = read(/„Berechne (.+)\.“/.exec(q)[1]);
      return exactly((o) => calc(o) === v);
    }
    case 'satz': { const [w, x, y, z] = numbers(q); return same(a, q.startsWith('Subtrahiere') ? (w + x) - (y - z) : (w + x) + (y - z)); }
    case 'raetsel': { const m = /subtrahiere (\d+), addiere dann (\d+) und erhalte (\S+?)\./.exec(q); return same(a - B(m[1]) + B(m[2]), B(m[3])); }
    case 'umkehr': {
      const [l, r] = lines[0].split('=');
      const holds = (x) => calc(l.replace('x', '(' + x + ')')) === calc(r.replace('x', '(' + x + ')'));
      return exactly((o) => holds(calc(o)));
    }
    case 'paar100': {
      const pairs = [];
      opts.forEach((x, i) => opts.slice(i + 1).forEach((y) => { if (B(x) + B(y) === 100n) pairs.push([x, y]); }));
      return pairs.length === 1 ? exactly((o) => pairs[0].includes(o)) : 'Paare mit 100: ' + pairs.length;
    }
    case 'fast-glatt': { const v = calc(lines[1]); return exactly((o) => calc(o) === v); }
    case 'gleichwert': { const v = calc(q.split(' wie ')[1].replace('?', '')); return exactly((o) => calc(o) === v); }
    case 'gesetz': {
      const [l, r] = lines[0].split('=');
      const [KOM, ASS, NO] = opts;
      const flat = (s) => numbers(s.replace(/−/g, ' ')).join(), shape = (s) => s.replace(/\d+/g, 'n').trim();
      const want = calc(l) !== calc(r) ? NO : flat(l) !== flat(r) ? KOM : shape(l) !== shape(r) ? ASS : '?';
      return exactly((o) => o === want);
    }
    case 'runden': { const want = numbers(lines[1]).map((x) => round(x, 10n)).join(' + '); return exactly((o) => o === want); }
    case 'plausibel': {
      const [x, y] = numbers(lines[1]);
      const near = (o) => { const d = B(o) - (round(x, 100n) + round(y, 100n)); return (d < 0n ? -d : d) <= 100n; };
      return exactly((o) => B(o) === x + y) || exactly(near);
    }
    case 'richtung': {
      const term = lines[0].split(': ')[1];
      const approx = calc(term.replace(/\d[\d.]*/g, (x) => round(B(x), 100n))), exact = calc(term);
      return exactly((o) => o.startsWith(approx > exact ? 'größer' : approx < exact ? 'kleiner' : 'genau'));
    }
    case 'zeile-vz': case 'zeile-kl': {
      const want = calc(lines[0]);
      const vals = opts.map((o) => calc(unlines(o).replace(/^= /, '')));
      const first = vals.findIndex((v) => v !== want);
      // nach dem Fehler rechnen die Zeilen richtig mit der falschen weiter: genau EIN Wertwechsel in der ganzen Kette
      const chain = [want].concat(vals);
      const changes = chain.slice(1).filter((v, i) => v !== chain[i]).length;
      return changes !== 1 ? 'Wertwechsel: ' + changes : exactly((o) => o === opts[first]);
    }
    case 'zeile-gl': {
      const [l, r] = lines[0].split('=');
      const [l1, l2, l3] = opts.map((o) => unlines(o).split('='));
      const x = calc(l1[1]);
      const ok = [calc(l.replace('x', '(' + x + ')')) === calc(r), calc(l2[1]) === calc(l1[1]), calc(l3[0]) === calc(l3[1])];
      if (ok.filter((v) => !v).length !== 1) return 'falsche Zeilen: ' + JSON.stringify(ok);
      // die Probezeile setzt die Zahl aus Zeile 2 in die Gleichung ein
      if (calc(l3[0]) !== calc(l.replace('x', '(' + calc(l2[1]) + ')'))) return 'Probe passt nicht zur Gleichung';
      return exactly((o) => o === opts[ok.indexOf(false)]);
    }
    case 'richtig': {
      const m = /rechnet: (.+) = (\S+)$/.exec(lines[0]);
      return same(a, calc(m[1])) || (B(m[2]) !== a ? null : 'die „falsche“ Rechnung ist richtig');
    }
    case 'welcher': {
      const [term, shownText] = lines[0].split(' = ');
      const shown = B(shownText), n = numbers(term.replace(/[()−]/g, ' '));
      const sub = !term.includes('(');
      const dig = (f) => { let out = 0n, p = 1n, x = n[0], y = n[1]; while (x > 0n) { out += f(x % 10n, y % 10n) * p; x /= 10n; y /= 10n; p *= 10n; } return out; };
      const models = {
        'In einer Spalte die kleinere Ziffer von der größeren abgezogen': sub ? dig((x, y) => (x > y ? x - y : y - x)) : null,
        'Das Entbündeln vergessen': sub ? dig((x, y) => (x - y + 10n) % 10n) : null,
        'Addiert statt subtrahiert': sub ? n[0] + n[1] : null,
        'Aus „minus minus“ fälschlich Minus gemacht': term.includes('(−') ? n[0] - n[1] : null,
        'Die Klammer nicht beachtet': term.includes('(') && !term.includes('(−') ? n[0] - n[1] - n[2] : null,
        'Beim Addieren den Übertrag vergessen': null,
        'Eine Zahl ganz weggelassen': null,
      };
      if (shown === calc(term)) return 'gezeigtes Ergebnis ist richtig';
      // „Eine Zahl weggelassen“ und „Übertrag vergessen“ dürfen das gezeigte Ergebnis nicht auch erklären
      const rightSum = calc(term);
      const drop = term.includes('(−') ? [n[0], n[1]] : term.includes('(') ? [n[0] - n[1], n[0] + n[2], n[1] - n[2]] : [n[0], n[1]];
      if (!sub && (drop.includes(shown) || shown === rightSum - 10n)) return 'zweite Erklärung passt auch';
      if (opts.some((o) => !(o in models))) return 'unbekannte Fehlerart';
      return exactly((o) => models[o] === shown);
    }
    case 'zuordnen': {
      const bad = t.left.filter((x) => fmt(calc(x.text)) !== t.a[x.v]);
      return bad.length ? 'Werte falsch' : new Set(Object.values(t.a)).size === t.left.length ? null : 'Werte doppelt';
    }
    default:
  }
  if (t.type === 'strich-spalten') {
    const term = lines[1];
    if (numbers(term.replace(/[+−]/g, ' ')).join() !== t.nums.join()) return 'Zahlen und Frage passen nicht';
    return same(BigInt(t.a), calc(term)) || (BigInt(t.a) > 0n ? null : 'Ergebnis nicht positiv');
  }
  if (t.type === 'strich-sprung') {
    const m = /^Rechne (\S+) ([+−]) (\S+) auf/.exec(q);
    return same(BigInt(t.a), B(m[1]) + (m[2] === '+' ? 1n : -1n) * B(m[3])) || (BigInt(t.start) === B(m[1]) ? null : 'Start') || (q.includes('Höchstens') && !q.includes(`Höchstens ${t.max} `) ? 'Höchstzahl' : null);
  }
  if (t.type === 'strich-paare') {
    const term = lines[1].split('=')[0];
    return same(BigInt(t.a), calc(term)) || (numbers(term.replace(/ ([+−]) /g, ' $1')).join() === t.terms.join() ? null : 'Zahlen und Frage passen nicht');
  }
  if (t.type === 'tap') {
    const [term, shown] = lines[0].split(' = ');
    const right = calc(term).toString().split('').reverse(), s = B(shown).toString().split('').reverse();
    const diff = [];
    for (let c = 0; c < Math.max(right.length, s.length); c++) if (right[c] !== s[c]) diff.push('c' + c);
    if (diff.length !== 1 || diff[0] !== t.a) return 'falsche Spalten ' + diff.join() + ' gespeichert ' + t.a;
    // die Zeichnung zeigt genau diese Ziffern
    const nums = numbers(term.replace(/[+−]/g, ' ')).concat([B(shown)]).map(String);
    for (const id of Object.keys(t.labels)) {
      const g = new RegExp(`<g data-hit="${id}">(.*?)</g>`).exec(t.svg)[1];
      const got = Array.from(g.matchAll(/font-size="24"[^>]*>(\d)</g)).map((x) => x[1]).join('');
      const c = Number(id.slice(1));
      if (got !== nums.map((x) => x[x.length - 1 - c] || '').join('')) return 'Zeichnung Spalte ' + id;
    }
    return null;
  }
  if (t.type === 'input' && !t.fields) {
    if (/≈ \?/.test(q)) {
      const place = PLACES[/auf (\S+)\./.exec(lines[0])[1]];
      return same(a, calc(lines[1].split('≈')[0].replace(/\d[\d.]*/g, (x) => round(B(x), place))));
    }
    if (/^[^\n]*[x□][^\n]*=/.test(q)) {
      const [l, r] = lines[0].split('=');
      return same(calc(l.replace(/[x□]/, '(' + a + ')')), calc(r));
    }
    const line = lines.filter((x) => x.includes('= ?'))[0];
    return line ? same(a, calc(line.split('=')[0])) : 'nicht nachgerechnet (' + t.k + ')';
  }
  return 'nicht nachgerechnet (' + t.k + ')';
}

/* ---------------- Erklärungen ---------------- */
const textBad = (s) => typeof s !== 'string' || s.length < 8 || s.length > 500 || /undefined|NaN|\[object|Infinity/.test(s);
/** falsche Antworten im Format der Aufgabe */
function wrongs(G, API, t) {
  const out = [G.types[t.type].wrong(t)];
  if (t.type === 'input') {
    const near = (v) => [v + 1, v - 1, v + 10, v - 10, v + 100, -v, v * 2 + 3].map(String);
    if (t.fields) t.fields.forEach((f, i) => near(f.a).forEach((w) => out.push(t.fields.map((g, j) => (i === j ? w : String(g.a))))));
    else near(t.a).forEach((w) => out.push(w));
  } else if (t.type === 'strich-spalten') {
    [t.a + 10, t.a + 100, t.a * 10, t.a > 10 ? t.a - 10 : t.a + 7].forEach((v) => out.push(String(v)));
  } else if (t.type === 'choice' && !Array.isArray(t.a)) {
    t.options.forEach((o) => { if (o.v !== t.a) out.push(o.v); });
  } else if (t.type === 'tap') {
    Object.keys(t.labels).forEach((id) => { if (id !== t.a) out.push(id); });
  } else if (t.type === 'strich-sprung') {
    out.push([t.steps[0]], API.greedy(t.delta + t.steps[t.steps.length - 1], t.steps));
  } else if (t.type === 'strich-paare') {
    out.push({ pairs: API.pairing(t.terms, t.round), sum: String(t.a + 1) }, { pairs: API.pairing(t.terms, t.round), sum: String(-t.a || 5) });
  }
  return out;
}
function explanations(G, API, t) {
  for (const w of wrongs(G, API, t)) {
    const res = G.check(t, w);
    if (res.ok) continue; // zufällig richtig (z. B. Verdoppeln von −3 + 3)
    const why = G.explain(t, res, w);
    if (textBad(why)) return `Erklärung zu ${JSON.stringify(w)}: ${why}`;
    // das Ergebnis selbst darf beim ersten Fehler nicht in der Erklärung stehen (nur eindeutig prüfbar ab dreistellig)
    if ((t.type === 'input' && !t.fields) || t.type === 'strich-spalten') {
      const a = BigInt(t.a), abs = a < 0n ? -a : a;
      const given = numbers(String(w));
      const own = why.replace(/Probe: .*?herauskommen\./, ''); // die Probe rechnet mit der Zahl des Kindes, nicht mit der Lösung
      if (abs >= 100n && has(own, a) && !has(t.q, a) && !given.some((g) => g === a || g === -a)) return `Erklärung verrät das Ergebnis ${a}: ${why}`;
    }
  }
  return null;
}
/** gezielte Fehler nachstellen: Nennt die Erklärung die richtige Fehlerart? → [Fehlertext] */
function errorKinds(G, API, t, seen) {
  const bad = [];
  const expect = (name, given, re) => {
    const res = G.check(t, given);
    if (res.ok) return;
    const why = G.explain(t, res, given);
    seen[name] = (seen[name] || 0) + 1;
    if (!re.test(why)) bad.push(`${name} bei „${t.q.replace(/\n/g, ' ')}“, Antwort ${JSON.stringify(given)}: ${why}`);
  };
  if (t.type === 'strich-spalten') {
    const cols = API.columns(t.op, t.nums), a = String(t.a);
    const put = (c, d) => { const s = a.padStart(cols.length, ' ').split(''); s[s.length - 1 - c] = String(d); return s.join('').trimStart(); };
    for (let c = 0; c < a.length; c++) {
      const col = cols[c], low = col.lows.reduce((x, y) => x + y, 0);
      if (put(c, 1).length !== a.length) continue;
      if (t.op === '+') {
        if (col.in && low % 10 !== col.digit && !(c === a.length - 1 && low % 10 === 0)) { expect('Übertrag vergessen', put(c, low % 10), /Übertrag \d von rechts nicht/); break; }
      } else if (col.top < low + col.in && col.top < low && Math.abs(col.top - low) % 10 !== col.digit && !(c === a.length - 1 && col.top === low)) { expect('kleinere von größerer', put(c, Math.abs(col.top - low) % 10), /kleinere Ziffer/); break; }
    }
    if (t.op === '-') {
      for (let c = 0; c < a.length; c++) {
        const col = cols[c], low = col.lows.reduce((x, y) => x + y, 0), d = (((col.top - low) % 10) + 10) % 10;
        if (col.in && !(col.top < low + col.in && Math.abs(col.top - low) % 10 === d) && d !== col.digit && !(c === a.length - 1 && d === 0)) { expect('Entbündeln vergessen', put(c, d), /Entbündeln vergessen/); break; }
      }
      const sum = String(t.nums.reduce((x, y) => x + y, 0));
      // weicht nur eine Ziffer ab, ist die Antwort auch als Übertragsfehler zu lesen
      if (sum.length !== a.length || sum.split('').filter((d, i) => d !== a[i]).length > 1) expect('addiert statt subtrahiert', sum, /addiert/);
    }
    // zufällig auch die Summe (836 − 684): dann ist „addiert“ die ebenso richtige Deutung
    if (!(t.op === '-' && t.a * 10 === t.nums.reduce((x, y) => x + y, 0))) expect('Stellen verrutscht', String(t.a * 10), /falschen Spalten/);
  }
  if (t.type === 'strich-sprung') {
    expect('falsche Richtung', API.greedy(-t.delta, t.steps), /Richtung/);
    const small = Math.abs(t.delta) / t.steps[t.steps.length - 1];
    if (small > t.max && small <= 30) expect('zu viele Sprünge', new Array(small).fill(Math.sign(t.delta) * t.steps[t.steps.length - 1]), /zu viele/);
  }
  if (t.k === 'doppelt') {
    const m = /^(\S+) ([+−]) \(([+−])(\S+)\) = \?$/.exec(t.q);
    const x = B(m[1]), y = B(m[4]) * (m[3] === '−' ? -1n : 1n), op = m[2] === '−' ? -1n : 1n;
    expect('doppeltes Vorzeichen', String(x - op * y), /Minuszeichen|Vorzeichen|Beträge/);
  }
  if (t.k === 'klammer' || t.k === 'negativ' || t.k === 'innen') {
    const bare = calc(t.q.split('=')[0].replace(/\(−(\d[\d.]*)\)/g, '{$1}').replace(/[()]/g, '').replace(/\{(\d[\d.]*)\}/g, '(−$1)'));
    if (bare !== BigInt(t.a)) expect('Klammer nicht beachtet', String(bare), /Klammer/);
  }
  if (/^(platz|neg-|weg|doppelt-|zwei-schritt)/.test(t.k)) expect('Probe', String(t.a + 7), /Probe: .+ ergibt .+, es soll aber/);
  if (t.k === 'thermo') { const m = /sind es (\S+) °C\..* (\d+) Grad (wärmer|kälter)/.exec(t.q); expect('wärmer/kälter', String(B(m[1]) + (m[3] === 'wärmer' ? -B(m[2]) : B(m[2]))), /nach (rechts|links)/); }
  if (/≈ \?/.test(t.q)) {
    const exact = calc(t.q.split('\n')[1].split('≈')[0]);
    if (exact !== BigInt(t.a)) expect('genau statt überschlagen', String(exact), /genau gerechnet/);
  }
  return bad;
}

/* ---------------- Vorgaben der Stufen ---------------- */
const digitsOf = (n) => String(Math.abs(n)).length;
function levelRule(t, lv, skill) {
  if (skill === 'spalten') {
    const c = carries(t.op, t.nums), top = Math.max(...t.nums), L = digitsOf(top), n = t.nums.length;
    const rules = [
      () => t.op === '+' && n === 2 && L === 3 && c === 1,
      () => t.op === '-' && n === 2 && L === 3 && c === 1,
      () => t.op === '+' && L >= 4 && L <= 5 && c >= 2,
      () => t.op === '-' && L >= 5 && L <= 6 && c >= 2,
      () => t.op === '+' && n === 3 && L === 7 && c >= 3,
      () => t.op === '-' && L >= 7 && L <= 8 && c >= 3,
      () => t.op === '-' && n === 3 && L >= 6 && c >= 3,
      () => (t.op === '+' ? n === 4 && L >= 8 && c >= 4 : L === 10 && c >= 5),
    ];
    return rules[lv - 1]() ? null : `Vorgabe Stufe ${lv}: ${t.op} ${t.nums.join(' ')} (Überträge ${c})`;
  }
  // Rechenstrecke 1 bis 4 und 8: der Weg führt über die Null oder liegt darunter, nie wieder Plus und Minus wie in der Grundschule
  if (skill === 'strecke' && (lv <= 4 || lv === 8)) {
    const [from, by] = numbers(t.q.replace(/^Rechne (\S+) [+−] /, '$1 ')).map(Number), end = t.fields ? t.fields[t.fields.length - 1].a : t.a;
    const over = from * end < 0;
    if (!(lv === 2 ? from < 0 || end < 0 : over)) return `Stufe ${lv} bleibt über null: ${from} → ${end}`;
    if (by < [30, 11, 32, 200, 0, 0, 0, 290][lv - 1] && lv !== 1) return `Stufe ${lv}: Sprung zu klein (${by})`;
  }
  // Gleichungen 1 und 2: mindestens dreistellige Summen, höchstens 1.000; Stufe 4 beginnt auch mit natürlichen Zahlen
  if (skill === 'gleichung' && lv <= 2) {
    const big = Math.max(Number(t.a), ...numbers(t.q.split('\n')[0].replace(/−/g, ' ')).map(Number));
    if (big < 130 || big > 1000) return `Stufe ${lv}: größte Zahl ${big}`;
  }
  return null;
}
/** Abgelöste Arten und die Stufe, auf der sie früher gezogen wurden */
const FRUEHER = { ablesen: 1, springen: 2, halte2: 3, halte3: 4, geschickt: 8, 'platz-plus': 1, 'platz-minus': 2, 'platz-weg': 2, 'neg-plus': 4 };
/** Für jede Stufe muss mindestens so ein Teil der Aufgaben die Vorgabe wirklich erfüllen: alle (der Ersatz nach 400 Fehlversuchen darf nie vorkommen). */

module.exports = function props(n = 200) {
  const { G, API, errors } = load();
  const bad = [];
  const add = (s) => { if (bad.length < 60) bad.push(s); };
  const def = G.stations['m5-strich'];
  const lint = G.lint(def, { n: Math.min(n, 400) });
  lint.bad.slice(0, 20).forEach(add);

  const seen = {}, kinds = new Set(), types = new Set(), rows = [];
  let count = 0, nulls = 0;
  for (const s of def.skills) {
    const short = s.id.replace('m5-strich-', '');
    for (let lv = 1; lv <= 8; lv++) {
      const distinct = new Set();
      for (let i = 0; i < n; i++) {
        const seed = (i + 1) * 104729 + lv * 31 + short.length;
        const at = `${s.id} Stufe ${lv} Startwert ${seed}: `;
        try {
          const t = G.build(def, s.id, lv, seed);
          if (!t) { nulls++; continue; }
          count++;
          kinds.add(t.k); types.add(t.type);
          distinct.add(JSON.stringify([t.q, t.options, t.left, t.right, t.svg, t.pic]));
          const l = G.lintTask(t);
          if (l.length) { add(at + l.join(', ')); continue; }
          const v = verify(G, t, lv);
          if (v) add(at + t.k + ': ' + v + ' – ' + t.q.replace(/\n/g, ' | '));
          const r = levelRule(t, lv, short);
          if (r) add(at + r);
          const own = s.solve(t);
          if (!G.check(t, own).ok) add(at + 'Löser der Station widerspricht ' + JSON.stringify(own) + ' – ' + t.q);
          const e = explanations(G, API, t);
          if (e) add(at + e);
          errorKinds(G, API, t, seen).forEach((x) => add(at + x));
          const all = [t.q, t.tip, t.sol, G.types[t.type].solutionText(t)].concat((t.options || []).map((o) => o.text));
          if (all.some((x) => /undefined|NaN|\[object|Infinity|--|\+ \+|− −/.test(x))) add(at + 'kaputter Text');
          if (all.some((x) => /(^|[^\d])\d{5,}|-\d/.test(x))) add(at + 'große Zahl ohne Tausenderpunkt oder Bindestrich als Minus: ' + all.join(' | '));
          if (/\d/.test(t.tip)) add(at + 'Tipp nennt Zahlen: ' + t.tip);
          [t.pic, t.svg].forEach((x) => { if (x && (x.split('<g').length !== x.split('</g>').length || x.split('<text').length !== x.split('</text>').length)) add(at + 'SVG unausgeglichen'); });
          // Sprünge: auch ein anderer richtiger Weg gilt (nur kleinste Sprünge), ein Umweg über das Ziel hinaus ebenfalls
          if (t.type === 'strich-sprung') {
            const way = API.greedy(t.delta, t.steps);
            const other = way.slice().reverse();
            if (!G.check(t, other).ok) add(at + 'anderer Weg abgelehnt');
            if (way.length + 2 <= t.max && !G.check(t, way.concat([t.steps[0], -t.steps[0]])).ok) add(at + 'Umweg abgelehnt');
            if (G.check(t, []).code !== 'leer') add(at + 'leere Sprünge');
            // Rät der Tipp zum Halt bei der Null, muss dieser Weg mit einem Sprung Reserve erlaubt sein
            if (/bis zur Null/.test(t.tip)) {
              const null0 = API.greedy(-t.start, t.steps).concat(API.greedy(t.start + t.delta, t.steps));
              if (!G.check(t, null0).ok || null0.length + 1 > t.max) add(at + `Weg über die Null braucht ${null0.length} Sprünge, erlaubt sind ${t.max} – ${t.q}`);
            }
          }
          if (t.type === 'strich-paare') {
            const good = API.pairing(t.terms, t.round);
            if (!G.check(t, { pairs: good.slice().reverse().map((p) => p.slice().reverse()), sum: fmt(t.a) }).ok) add(at + 'andere Reihenfolge der Paare abgelehnt');
            if (G.check(t, { pairs: good.slice(1), sum: String(t.a) }).code !== 'unvollstaendig') add(at + 'unvollständige Paarung angenommen');
            const rough = [[good[0][0], good[1][0]], [good[0][1], good[1][1]]].concat(good.slice(2));
            const isRough = rough.some((p) => (t.terms[p[0]] + t.terms[p[1]]) % t.round);
            if (isRough && G.check(t, { pairs: rough, sum: String(t.a) }).code !== 'paar') add(at + 'unglattes Paar angenommen');
          }
          if (t.type === 'strich-spalten') {
            const c = (g) => G.check(t, g).code;
            if (c('  ' + t.a) !== 'ok' || c('0' + t.a) !== 'ok' || c('   ') !== 'leer' || c(t.a + ' ') !== 'unvollstaendig') add(at + 'Eingaberegeln der Spalten');
          }
        } catch (err) { add(at + (err && err.stack ? err.stack.split('\n').slice(0, 3).join(' ') : err)); }
      }
      if (distinct.size < Math.min(n, 30) * 0.9) add(`${s.id} Stufe ${lv}: nur ${distinct.size} verschiedene Fragen`);
      rows.push([s.id, lv, distinct.size]);
    }
  }
  // Stufe 4 der Gleichungen führt von natürlichen zu negativen Zahlen: beide Arten kommen vor
  ['x-plus', 'neg-plus-x'].forEach((k) => { if (!kinds.has(k)) add('Gleichungen Stufe 4 ohne ' + k); });
  // abgelöste Arten bauen gespeicherte Fehlaufgaben weiter auf: gleiche Art, richtig gerechnet, lösbar
  let old = 0;
  def.skills.filter((s) => s.frueher).forEach((s) => Object.keys(s.frueher).forEach((k) => {
    for (let i = 0; i < Math.min(n, 60); i++) {
      const t = G.build(def, s.id, FRUEHER[k], (i + 1) * 7907, { k }), at = `${s.id} früher/${k}: `;
      const same = t && (t.k === k || (/^platz-(minus|weg)$/.test(k) && /^platz-(minus|weg)$/.test(t.k)));
      const l = G.lintTask(t);
      if (!same || l.length) { add(at + (l.join(', ') || t.k)); continue; }
      const v = verify(G, t, t.lv);
      if (v) add(at + v);
      if (!G.check(t, s.solve(t)).ok) add(at + 'nicht lösbar');
      old++;
    }
  }));
  if (Object.keys(FRUEHER).length * Math.min(n, 60) !== old) add('abgelöste Arten geprüft: ' + old);
  if (nulls > count * 0.02) add('zu oft keine Aufgabe: ' + nulls);
  errors.forEach(add);
  return { bad, count, lintCount: lint.count, rows, seen, kinds: Array.from(kinds).sort(), types: Array.from(types).sort(), nulls };
};
module.exports.load = load;
module.exports.calc = calc;
