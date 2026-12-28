/* ==========================================================================
   Station M5.1 „Zahlen und Zahlenstrahl“ (m5-zahlen): unabhängiger Löser und Eigenschaftsprüfung. NICHT Teil der App.
   Wird in eine Testseite nachgeladen (tests/suites/gym-zahlen.js) und hängt den Löser als skill.solve an die Station, sodass auch
     node tests/lint-gym.js --station=m5-zahlen --datei=tests/lib/gym-zahlen-props.js
   ihn benutzt. Der Löser liest NUR, was auf dem Bildschirm steht (Fragetext, Antworten, Zeichnung), nie t.a und nie den Erzeuger:
   eigenes Lesen der Zahlwörter und römischen Zahlen, eigenes Runden über die Ziffernfolge, Durchprobieren statt Formeln.
   Einzige Ausnahme: beim Ablesen mit Lupe gibt t.mark die Stelle des Pfeils an (die Suite prüft zusätzlich die gezeichnete Lage).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;

  const toInt = (s) => Number(String(s).replace(/\./g, '').replace(/−/g, '-'));
  const NUM = /−?(?:\d{1,3}(?:\.\d{3})+|\d+)/g;
  const nums = (s) => (String(s).match(NUM) || []).map(toInt);
  const fail = (msg) => { throw new Error('Löser: ' + msg); };
  const one = (list, what) => (list.length === 1 ? list[0] : fail(what + ': ' + list.length + ' Treffer statt 1'));

  /* ---------------- Zahlwörter lesen ---------------- */
  const UNIT = { ein: 1, eins: 1, eine: 1, zwei: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, 'zwölf': 12, dreizehn: 13, vierzehn: 14, 'fünfzehn': 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 };
  const TEN = { zwanzig: 20, 'dreißig': 30, vierzig: 40, 'fünfzig': 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
  const unit = (w) => (w in UNIT ? UNIT[w] : fail('Zahlwort „' + w + '“'));
  function small(w) {
    if (!w) return 0;
    const h = w.indexOf('hundert');
    if (h >= 0) return unit(w.slice(0, h)) * 100 + small(w.slice(h + 7));
    if (w in TEN) return TEN[w];
    if (w in UNIT) return UNIT[w];
    const u = w.lastIndexOf('und');
    if (u > 0 && w.slice(u + 3) in TEN) return unit(w.slice(0, u)) + TEN[w.slice(u + 3)];
    return fail('Zahlwort „' + w + '“');
  }
  function words(text) {
    const parts = String(text).replace(/\u00AD/g, '').trim().split(/\s+/);
    let n = 0;
    for (let i = 0; i < parts.length; i++) {
      const next = parts[i + 1] || '';
      const big = /^Billion/.test(next) ? 1e12 : /^Milliarde/.test(next) ? 1e9 : /^Million/.test(next) ? 1e6 : 0;
      if (big) { n += small(parts[i]) * big; i++; continue; }
      const t = parts[i].indexOf('tausend');
      n += t >= 0 ? small(parts[i].slice(0, t)) * 1000 + small(parts[i].slice(t + 7)) : small(parts[i]);
    }
    return n;
  }
  const roman = (s) => {
    const v = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    let n = 0;
    for (let i = 0; i < s.length; i++) n += v[s[i]] < (v[s[i + 1]] || 0) ? -v[s[i]] : v[s[i]];
    return n;
  };

  /* ---------------- Runden über die Ziffernfolge ---------------- */
  const PLACE = { Zehner: 1, Hunderter: 2, Tausender: 3, Zehntausender: 4, Hunderttausender: 5, Millionen: 6 };
  const round = (n, z) => {
    const s = String(n).padStart(z + 1, '0');
    let head = Number(s.slice(0, s.length - z));
    if (Number(s[s.length - z]) >= 5) head += 1;
    return head * Number('1' + '0'.repeat(z));
  };
  const places = (text) => (text.match(/(Zehntausender|Hunderttausender|Zehner|Hunderter|Tausender|Millionen)/g) || []).map((w) => PLACE[w]);
  /** kleinste Zahl ≥ from mit round(x) ≥ t (Runden steigt nie ab): Halbieren */
  const firstAtLeast = (t, z) => { let lo = 0, hi = t + Math.pow(10, z); while (lo < hi) { const m = Math.floor((lo + hi) / 2); if (round(m, z) >= t) hi = m; else lo = m + 1; } return lo; };

  /* ---------------- Zeichnungen lesen ---------------- */
  const svg = (s) => new DOMParser().parseFromString(s, 'image/svg+xml');
  const all = (doc, sel) => Array.from(doc.querySelectorAll(sel));
  /** Zahlenstrahl: aus zwei Beschriftungen die Umrechnung Lage → Zahl */
  function scale(doc) {
    const l = all(doc, 'text.m5z-lab, text[data-x]').map((e) => [Number(e.getAttribute('data-x')), toInt(e.textContent)]);
    if (l.length < 2) fail('weniger als zwei Beschriftungen');
    const [a, b] = [l[0], l[l.length - 1]];
    const value = (x) => a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
    l.forEach(([x, v]) => { if (Math.abs(value(x) - v) > Math.abs(b[1] - a[1]) * 0.002) fail('Beschriftungen nicht gleichmäßig'); });
    return { value, labels: l };
  }
  const exact = (x, unitStep) => { const r = Math.round(x); if (Math.abs(x - r) > unitStep * 0.02 + 1e-6) fail('Lage keine ganze Zahl: ' + x); return r; };
  function arrow(pic) {
    const doc = svg(pic), s = scale(doc);
    const x = Number(one(all(doc, '.m5z-arrow'), 'Pfeil').getAttribute('data-arrow'));
    const ticks = all(doc, '.m5z-tick').map((e) => Number(e.getAttribute('x1'))).sort((a, b) => a - b);
    const step = s.value(ticks[1]) - s.value(ticks[0]);
    const i = ticks.findIndex((tx) => Math.abs(tx - x) < 0.6);
    if (i < 0) fail('Pfeil steht auf keinem Teilstrich');
    return exact(s.value(ticks[i]), step);
  }
  function tickStep(pic) {
    const doc = svg(pic), s = scale(doc);
    const ticks = all(doc, '.m5z-tick').map((e) => Number(e.getAttribute('x1'))).sort((a, b) => a - b);
    const step = s.value(ticks[1]) - s.value(ticks[0]);
    return exact(step, step);
  }

  /* ---------------- Behauptungen ---------------- */
  const CLAIMS = [
    [/Betrag einer ganzen Zahl ist immer positiv/, (x) => Math.abs(x) > 0],
    [/Gegenzahl einer ganzen Zahl ist immer negativ/, (x) => -x < 0],
    [/Betrag einer ganzen Zahl ist immer größer als die Zahl selbst/, (x) => Math.abs(x) > x],
    [/ist von ihrer Gegenzahl verschieden/, (x) => x !== -x],
    [/größeren Betrag auch die größere/, (x, y) => (Math.abs(x) > Math.abs(y)) === (x > y)],
  ];
  const expr = (s) => {
    let m;
    if ((m = /^\|−(\d+)\|$/.exec(s))) return Number(m[1]);
    if ((m = /^−\|(\d+)\|$/.exec(s))) return -Number(m[1]);
    if ((m = /^Gegenzahl von (−?)(\d+)$/.exec(s))) return m[1] ? Number(m[2]) : -Number(m[2]);
    if (/^−?\d+$/.test(s)) return toInt(s);
    return fail('Ausdruck ' + s);
  };
  const sortBy = (items, val) => {
    const v = items.map((it) => [String(it.v != null ? it.v : it.text), val(it.text)]);
    if (new Set(v.map((x) => x[1])).size !== v.length) fail('gleiche Werte: Reihenfolge nicht eindeutig');
    return v.sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  };
  const vals = (t) => t.options.map((o) => (typeof o === 'object' ? { v: String(o.v), text: String(o.text) } : { v: String(o), text: String(o) }));
  const single = (t, ok) => one(vals(t).filter(ok), 'richtige Antwort').v;
  const multi = (t, ok) => { const l = vals(t).filter(ok).map((o) => o.v); return l.length && l.length < t.options.length ? l : fail('Mehrfachwahl: ' + l.length + ' richtige'); };

  /** Gültige Einteilungen aus Text und angebotenen Schritten */
  function teilung(t) {
    const q = t.q, m = /sollen (.+), (.+) und (.+) genau auf Teilstrichen/.exec(q);
    if (!m) fail('Einteilung: Text');
    const values = m.slice(1).map(toInt), target = nums(q.slice(q.lastIndexOf('Marke bei')))[0];
    const mid = /die 0 steht in der Mitte/.test(q);
    if (!mid && !/beginnt bei 0/.test(q)) fail('Einteilung: Lage der 0');
    const good = t.steps.filter((s) => {
      const strokes = Array.from({ length: 11 }, (_, i) => ((mid ? -5 : 0) + i) * s);
      const span = Math.max(0, ...values) - Math.min(0, ...values);
      return values.every((v) => strokes.includes(v)) && span * 2 >= 10 * s;
    });
    if (!good.length) fail('keine gültige Einteilung');
    return { good, target };
  }

  const SOLVE = {
    ziffer: (t) => { const n = nums(t.q)[0]; const st = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen']; const m = /an der (\S+?)(?:n)?stelle/.exec(t.q); const i = st.indexOf(m[1]); if (i < 0) fail('Stelle ' + m[1]); return single(t, (o) => o.v === String(n).split('').reverse()[i]); },
    stellenwerte: (t) => { const P = { Einer: 1, Zehner: 10, Hunderter: 100, Tausender: 1000, Zehntausender: 10000, Hunderttausender: 100000 }; let n = 0; t.q.split(': ')[1].replace(/\.$/, '').split(', ').forEach((p) => { const [z, name] = p.split(' '); n += Number(z) * P[name]; }); return String(n).padStart(t.places, ' '); },
    'wort-tafel': (t) => String(words(t.q.split(': ')[1])).padStart(t.places, ' '),
    nachfolger: (t) => String(nums(t.q)[0] + 1),
    vorgaenger: (t) => String(nums(t.q)[0] - 1),
    'zahlwort-gross': (t) => String(words(t.q.split(': ')[1])),
    karten: (t) => {
      const cards = /Karten (.+?) die (kleinste|größte)/.exec(t.q);
      const list = cards[1].split(', ');
      const made = [];
      const go = (head, rest) => { if (!rest.length) { if (head[0] !== '0') made.push(Number(head)); return; } rest.forEach((c, i) => go(head + c, rest.slice(0, i).concat(rest.slice(i + 1)))); };
      go('', list);
      return String(cards[2] === 'kleinste' ? Math.min(...made) : Math.max(...made));
    },
    roemisch: (t) => { const g = {}; t.left.forEach((l) => { g[l.v] = one(t.right.filter((r) => Number(r) === roman(l.text)), 'römisch ' + l.text); }); return g; },
    'buendel-zahl': (t) => { const m = /sind ([\d.]+) (\S+)\?/.exec(t.q); return String(toInt(m[1]) * 10 ** PLACE[m[2]]); },
    'buendel-anzahl': (t) => { const m = /Wie viele (\S+) sind zusammen ([\d.]+)\?/.exec(t.q); const x = toInt(m[2]) / 10 ** PLACE[m[1]]; return Number.isInteger(x) ? String(x) : fail('nicht teilbar'); },
    fehlerziffer: (t) => {
      const n = words(/Mia sollte (.+) mit Ziffern/.exec(t.q)[1]);
      const want = String(n).padStart(9, '0');
      const cells = all(svg(t.svg), '[data-hit]');
      return one(cells.filter((c, i) => c.querySelector('text').textContent !== want[i]), 'falsche Ziffer').getAttribute('data-hit');
    },

    setzen: (t) => String(nums(t.q)[0]),
    'lupe-setzen': (t) => String(nums(t.q)[0]),
    'lupe-ablesen': (t) => String(t.mark),
    ablesen: (t) => String(arrow(t.pic)),
    'ablesen-wahl': (t) => { const x = arrow(t.pic); return single(t, (o) => toInt(o.text) === x && toInt(o.v) === x); },
    abstand: (t) => String(tickStep(t.pic)),
    einteilung: (t) => { const r = teilung(t); return { step: String(Math.min(...r.good)), at: String(r.target) }; },
    'einteilung-negativ': (t) => SOLVE.einteilung(t),
    mitte: (t) => { const [x, y] = nums(t.q); let l = x, r = y; while (l < r) { l++; r--; } return l === r ? String(l) : fail('keine ganze Mitte'); },

    'runden-wahl': (t) => { const r = round(nums(t.q)[0], places(t.q)[0]); return single(t, (o) => toInt(o.v) === r); },
    runden: (t) => String(round(nums(t.q)[0], places(t.q)[0])),
    'runden-stelle': (t) => SOLVE.runden(t),
    'runden-gross': (t) => SOLVE.runden(t),
    'runden-sache': (t) => SOLVE.runden(t),
    'gerundet-zu': (t) => { const z = places(t.q)[0], x = nums(t.q)[0]; return multi(t, (o) => round(toInt(o.v), z) === x); },
    'rueck-groesste': (t) => { const z = places(t.q)[0], x = nums(t.q)[0]; return String(firstAtLeast(x + 1, z) - 1); },
    'rueck-kleinste': (t) => String(firstAtLeast(nums(t.q)[0], places(t.q)[0])),
    'rueck-bereich': (t) => { const z = places(t.q)[0], x = nums(t.q)[0]; return [String(firstAtLeast(x, z)), String(firstAtLeast(x + 1, z) - 1)]; },
    mehrfach: (t) => { const n = nums(t.q)[0], z = places(t.q); return [String(round(round(round(n, z[0]), z[1]), z[2])), String(round(n, z[3]))]; },
    'gegenbeispiel-runden': (t) => { const z = places(t.q); return single(t, (o) => round(round(toInt(o.v), z[0]), z[1]) !== round(toInt(o.v), z[2])); },

    ordnen: (t) => sortBy(t.items, toInt),
    'ordnen-gross': (t) => sortBy(t.items, toInt),
    'ordnen-negativ': (t) => sortBy(t.items, toInt),
    temperaturen: (t) => sortBy(t.items, (s) => nums(s.split(': ')[1])[0]),
    hoehen: (t) => SOLVE.temperaturen(t),
    'ordnen-betrag': (t) => sortBy(t.items, expr),
    zeichen: (t) => {
      const [left, right] = t.q.split('Lücke? ')[1].split(' □ ');
      let l = 0;
      const p = left.split(' ');
      for (let i = 0; i < p.length; i += 2) l += Number(p[i]) * (/^Milliarde/.test(p[i + 1]) ? 1e9 : /^Million/.test(p[i + 1]) ? 1e6 : p[i + 1] === 'Tausend' ? 1e3 : fail('Einheit ' + p[i + 1]));
      const r = toInt(right);
      return single(t, (o) => o.v === (l < r ? '<' : l > r ? '>' : '='));
    },
    'ziffern-luecke': (t) => {
      const m = /sodass (\S+) ([<>]) (\S+) stimmt/.exec(t.q);
      const b = toInt(m[3]);
      return multi(t, (o) => { const x = toInt(m[1].replace('□', o.v)); return m[2] === '<' ? x < b : x > b; });
    },
    bereich: (t) => {
      const m = /gilt (\S+) ([<≤]) x ([<≤]) (\S+?)\./.exec(t.q);
      const lo = toInt(m[1]), hi = toInt(m[4]), fit = [];
      for (let x = lo - 2; x <= hi + 2; x++) if ((m[2] === '<' ? lo < x : lo <= x) && (m[3] === '<' ? x < hi : x <= hi)) fit.push(x);
      return [String(fit[0]), String(fit[fit.length - 1])];
    },
    'anzahl-zwischen': (t) => { const [x, y] = nums(t.q); let c = 0; for (let i = x + 1; i < y; i++) c++; return String(c); },

    thermometer: (t) => {
      const doc = svg(t.pic), s = scale(doc);
      const v = exact(s.value(Number(one(all(doc, '.m5z-liquid'), 'Säule').getAttribute('data-end'))), 1);
      return single(t, (o) => toInt(o.v) === v);
    },
    'vorzeichen-lage': (t) => {
      const g = {};
      t.left.forEach((l) => {
        const sign = /unter|Schulden|verloren/.test(l.text) ? -1 : /über|Guthaben|gewonnen/.test(l.text) ? 1 : fail('Lage ' + l.text);
        const v = sign * Number(/\d+/.exec(l.text)[0]);
        g[l.v] = one(t.right.filter((r) => toInt(r.text.replace('+', '')) === v), 'Zahl zu ' + l.text).v;
      });
      return g;
    },
    gegenzahl: (t) => String(0 - nums(t.q)[0]),
    natuerlich: (t) => multi(t, (o) => toInt(o.v) >= 1),
    betrag: (t) => String(Math.abs(nums(t.q)[0])),
    'abstand-zwei': (t) => { const [x, y] = nums(t.q); return String(Math.max(x, y) - Math.min(x, y)); },
    'zwei-betrag': (t) => { const d = nums(t.q)[0]; return [String(-d), String(d)]; },
    'zwei-abstand': (t) => { const [c, d] = nums(t.q), fit = []; for (let x = c - d - 2; x <= c + d + 2; x++) if (Math.abs(x - c) === d) fit.push(String(x)); return fit; },
    gegenbeispiel: (t) => { const c = one(CLAIMS.filter((x) => x[0].test(t.q)), 'Behauptung'); return single(t, (o) => !c[1](toInt(o.v))); },
    'gegenbeispiel-paar': (t) => { const c = one(CLAIMS.filter((x) => x[0].test(t.q)), 'Behauptung'); return single(t, (o) => !c[1](...nums(o.text))); },
    'betrag-weg': (t) => {
      const m = /Betrag (\d+) und ist (kleiner|größer) als 0\. Welche Zahl liegt (\d+) Schritte (links|rechts)/.exec(t.q);
      const start = m[2] === 'kleiner' ? -Number(m[1]) : Number(m[1]);
      return String(start + (m[4] === 'links' ? -1 : 1) * Number(m[3]));
    },
    'betrag-anzahl': (t) => {
      const m = /der (höchstens|kleiner als) (\d+)/.exec(t.q), b = Number(m[2]);
      let c = 0;
      for (let x = -b - 2; x <= b + 2; x++) if (m[1] === 'höchstens' ? Math.abs(x) <= b : Math.abs(x) < b) c++;
      return String(c);
    },
    'betrag-rechnen': (t) => { const m = /\|−(\d+)\| \+ \|(\d+)\| − \|−(\d+)\|/.exec(t.q); return String(Number(m[1]) + Number(m[2]) - Number(m[3])); },
  };
  const solve = (t) => (SOLVE[t.k] ? SOLVE[t.k](t) : fail('unbekannte Art ' + t.k));

  /* ---------------- typische falsche Antworten ---------------- */
  function wrongs(t) {
    const out = [];
    if (t.type === 'choice') {
      if (!Array.isArray(t.a)) vals(t).forEach((o) => { if (o.v !== String(t.a)) out.push(o.v); });
      else { const no = vals(t).filter((o) => !t.a.includes(o.v)).map((o) => o.v); no.forEach((v) => out.push([v])); out.push(t.a.slice(1).concat(no[0])); if (t.a.length > 1) out.push(t.a.slice(1)); }
    } else if (t.type === 'input' && !t.fields) {
      const a = Number(t.a);
      [a + 1, a - 1, -a, a * 10, Math.trunc(a / 10), a + 10, 0, 1, a * 2, a + 1000].forEach((v) => out.push(String(v)));
      (t.q.match(NUM) || []).forEach((s) => out.push(String(toInt(s))));
    } else if (t.type === 'input') {
      const a = t.fields.map((f) => Number(f.a));
      out.push([String(a[1]), String(a[0])], [String(a[0] + 1), String(a[1])], [String(a[0]), String(a[1] - 1)], [String(a[0]), String(a[0])], [String(a[1]), String(a[1])], ['0', '1']);
    } else if (t.type === 'order') {
      for (let i = 1; i < t.a.length; i++) { const x = t.a.slice(); [x[i - 1], x[i]] = [x[i], x[i - 1]]; out.push(x); }
      out.push(t.a.slice().reverse());
    } else if (t.type === 'match') {
      const keys = Object.keys(t.a);
      for (let i = 1; i < keys.length; i++) { const x = Object.assign({}, t.a); [x[keys[0]], x[keys[i]]] = [x[keys[i]], x[keys[0]]]; out.push(x); }
    } else if (t.type === 'tap') {
      for (let i = 0; i < 9; i++) out.push('c' + i);
    } else if (t.type === 'm5z-strahl' || t.type === 'm5z-ablesen') {
      const a = Number(t.a), fine = t.step / 10 ** (t.zoom || 0);
      [a + fine, a - fine, -a, a + t.step, a + 3 * fine, t.lo].forEach((v) => out.push(String(v)));
    } else if (t.type === 'm5z-tafel') {
      const s = String(t.a), pad = (x) => x.padStart(t.places, ' ').slice(-t.places);
      out.push(pad(s + '0'), pad(s.slice(0, -1)), pad(s.slice(0, -2) + s.slice(-1) + s.slice(-2, -1)), pad(String(Number(s) + 1)), pad(s.replace('0', '')), pad('1'));
    } else if (t.type === 'm5z-teilung') {
      t.steps.forEach((s) => out.push({ step: String(s), at: String(t.target) }, { step: String(s), at: String(t.target + s) }));
    }
    return out;
  }

  const sameAnswer = (t, given) => {
    if (t.type === 'choice') return JSON.stringify([].concat(given).map(String).sort()) === JSON.stringify([].concat(t.a).map(String).sort());
    if (t.type === 'order') return JSON.stringify(given) === JSON.stringify(t.a.map(String));
    if (t.type === 'match') return Object.keys(t.a).length === Object.keys(given).length && Object.keys(t.a).every((k) => String(t.a[k]) === String(given[k]));
    if (t.type === 'tap') return String(given) === String(t.a);
    if (t.type === 'input' && t.fields) return t.accept ? !!t.accept(given.map((g) => G.zahl.q(g))) : given.every((g, i) => Number(g) === Number(t.fields[i].a));
    if (['input', 'm5z-strahl', 'm5z-ablesen'].includes(t.type)) return Number(given) === Number(t.a);
    if (t.type === 'm5z-tafel') return given.trim() === String(t.a);
    if (t.type === 'm5z-teilung') return Number(given.at) === t.target && teilung(t).good.includes(Number(given.step));
    return false;
  };

  /**
   * n Aufgaben je Fertigkeit und Stufe aus den Startwerten from, from+1 … → { count, checkedWrong, bad: [Text], kinds: { k: Anzahl } }
   */
  function run(n, from = 1) {
    const def = G.stations['m5-zahlen'];
    const bad = [], kinds = {};
    let count = 0, checkedWrong = 0;
    const note = (at, t, msg) => { if (bad.length < 40) bad.push(`${at}${t ? t.k + ' „' + t.q + '“: ' : ''}${msg}`); };
    for (const s of def.skills) {
      for (let lv = 1; lv <= 8; lv++) {
        for (let seed = from; seed < from + n; seed++) {
          const at = `${s.id} Stufe ${lv} Startwert ${seed}: `;
          let t = null;
          try {
            t = G.build(def, s.id, lv, seed);
            if (!t) { note(at, null, 'keine Aufgabe'); continue; }
            count++;
            kinds[s.id + '/' + lv + '/' + t.k] = (kinds[s.id + '/' + lv + '/' + t.k] || 0) + 1;
            // Runden Stufe 2: Zahlen über 1.000 (kleinere sind Stoff der Grundschule)
            if (s.id === 'm5-zahlen-runden' && lv === 2 && nums(t.q)[0] <= 1000) note(at, t, 'Zahl bis 1.000');
            const lint = G.lintTask(t);
            if (lint.length) { note(at, t, lint.join(', ')); continue; }
            const g = solve(t);
            if (!sameAnswer(t, g)) note(at, t, 'Löser ' + JSON.stringify(g) + ' ≠ Aufgabe ' + JSON.stringify(t.a || (t.fields || []).map((f) => f.a)));
            if (!G.check(t, g).ok) note(at, t, 'Lösung des Lösers wird abgelehnt: ' + JSON.stringify(g));
            // Zahlen ab fünf Stellen stehen mit Tausenderpunkt da
            const shown = [t.q, t.sol, t.tip].join(' ');
            if (/(^|[^\d.,])\d{5,}/.test(shown)) note(at, t, 'Zahl ohne Tausenderpunkt: ' + shown);
            if (/undefined|NaN|\[object/.test(shown)) note(at, t, 'kaputter Text');
            // Einteilung: jede gültige wird angenommen, jede andere abgelehnt
            if (t.type === 'm5z-teilung') {
              const { good, target } = teilung(t);
              t.steps.forEach((step) => { if (G.check(t, { step: String(step), at: String(target) }).ok !== good.includes(step)) note(at, t, 'Einteilung ' + step + ' falsch beurteilt'); });
            }
            // zwei gleichwertige Felder: auch vertauscht richtig
            if (t.accept && t.fields && !G.check(t, g.slice().reverse()).ok) note(at, t, 'vertauschte Antworten abgelehnt');
            // falsche Antworten: abgelehnt, erklärt, ohne die Lösung zu verraten
            const answers = t.type === 'input' ? (t.fields || [t]).map((f) => G.zahl.fmt(Number(f.a))) : [];
            for (const w of wrongs(t)) {
              if (sameAnswer(t, w)) continue;
              const res = G.check(t, w);
              if (res.ok) { note(at, t, 'falsche Antwort angenommen: ' + JSON.stringify(w)); continue; }
              if (res.code === 'leer' || res.code === 'unvollstaendig') continue;
              checkedWrong++;
              const why = G.explain(t, res, w);
              if (typeof why !== 'string' || why.length < 3 || why.length > 500 || /undefined|NaN|\[object/.test(why)) note(at, t, 'Erklärung kaputt bei ' + JSON.stringify(w) + ': ' + why);
              // Lösung nicht in Erklärung oder Tipp (außer sie steht schon in Frage, Eingabe oder ist eine sehr kleine Zahl)
              if (t.type === 'input' && !t.fields) {
                const a = answers[0], re = new RegExp('(^|[^\\d.−])' + a.replace(/\./g, '\\.') + '($|[^\\d.]|\\.(?!\\d))');
                const given = G.zahl.fmt(Number(w));
                if (Math.abs(Number(t.a)) > 12 && !re.test(t.q) && a !== given) {
                  if (re.test(t.tip)) note(at, t, 'Tipp verrät die Lösung: ' + t.tip);
                  // beim Strahl darf der Wert eines Abstands genannt werden, auch wenn er zufällig die Lösung ist
                  if (re.test(why) && !why.includes('ein Abstand ist also ' + a + ' wert')) note(at, t, 'Erklärung verrät die Lösung bei ' + JSON.stringify(w) + ': ' + why);
                }
              }
            }
          } catch (e) { note(at, t, String(e && e.message)); }
        }
      }
    }
    return { count, checkedWrong, bad, kinds };
  }

  const def = G.stations && G.stations['m5-zahlen'];
  if (def) def.skills.forEach((s) => { s.solve = solve; });
  window.GymZahlenProps = { run, solve, words, roman };
})();
