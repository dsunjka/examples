/* ==========================================================================
   LT.gym.zahl – exaktes Rechnen und Prüfen von Antworten (Baustein B2, Logik ohne Oberfläche).
   Läuft im Browser und in Node (module.exports). Nie Gleitkomma: Zahlen sind Brüche aus BigInt. Eine Kommazahl als JavaScript-Zahl (1.5)
   ist ein Fehler (es wird geworfen) – Kommazahlen und Brüche immer als Text angeben: '1,5', '3/4', '-2 1/3'.

   RECHNEN (a, b: Bruchobjekt Q, ganze Zahl, BigInt oder Text):
     q(x [, nenner]) → Q { n, d } (gekürzt, d > 0; JSON: „n/d“)      add sub mul div neg abs inv pow(a, k ganz)
     cmp(a, b) → -1 | 0 | 1     eq(a, b)     isInt(a)     sign(a)     toNumber(a) (nur für Zeichnungen, nie zum Vergleichen)
     floor(a) → Q     round(a, schritt = 1) → Q (kaufmännisch, halbe von der Null weg)     gcd(a, b), lcm(a, b) (ganze Zahlen → Zahl)
   ANZEIGEN:
     fmt(a, { as: 'auto' | 'frac' | 'mixed' | 'dec', unit }) → '1.234', '−2,5', '{3/4}', '2 {3/4} m' ({a/b} zeigt LT.gym.rich gestapelt)
     dec(a) → '2,5' | null (periodisch)
   EINGABEN:
     parse(text) → { ok, code, kind: 'int'|'dec'|'frac'|'mixed', q, neg, whole, num, den, unit }
         Text: '−3', '1.000.000', '2,50', '3/4', '1 3/4', '-1 1/2 m'. Punkt = nur Tausenderpunkt.
         code bei ok = false: 'leer' | 'unvollstaendig' | 'format' | 'nenner0'
     check(spec, text) → { ok, code, q, unit }
         spec = { a,                  richtige Antwort (ganze Zahl, Q oder Text); bei unit/units in der Einheit spec.unit
                  form,               'any' (Standard: jede gleichwertige Schreibweise) | 'int' | 'dec' | 'frac' | 'mixed'
                  reduced,            true: Brüche müssen vollständig gekürzt sein (gemischte Zahl: Bruchteil echt)
                  unit,               Einheit von a ('m', '€', 'cm²' …); ohne units ist sie fest und steht hinter dem Feld
                  units,              wählbare Einheiten (z. B. ['mm','cm','m','km']): jede gleichwertige Angabe gilt (1,5 km = 1500 m)
                  exactUnit,          true: nur die Einheit spec.unit gilt
                  tol,                erlaubte Abweichung (Q/Text), z. B. halber Teilstrich
                  accept(q, parsed) } Eigenschaftsprüfung statt Wertvergleich (a bleibt EINE Beispiellösung)
         code: 'ok' | 'wert' | 'vorzeichen' | 'kehrwert' | 'stelle' (Faktor 10, 100 …) | 'umrechnung' | 'einheit' | 'einheit-fehlt'
               | 'einheit-vorgabe' | 'form' | 'unkuerzt' | 'leer' | 'unvollstaendig' | 'format' | 'nenner0'
     toInput(spec) → Eingabetext der richtigen Antwort (für Tests)      answerText(spec) → Anzeige der richtigen Antwort
   EINHEITEN: unit(name) → { kind, f } | null; convert(q, von, nach) → Q. Liste unten (UNITS).
   ========================================================================== */
(function (root) {
  'use strict';

  const ZERO = BigInt(0), ONE = BigInt(1), TEN = BigInt(10);
  const babs = (x) => (x < ZERO ? -x : x);
  const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
  const pow10 = (k) => { let r = ONE; for (let i = 0; i < k; i++) r *= TEN; return r; };

  function Frac(n, d) { this.n = n; this.d = d; }
  Frac.prototype.toJSON = function () { return this.n + '/' + this.d; };
  Frac.prototype.toString = function () { return this.d === ONE ? String(this.n) : this.n + '/' + this.d; };
  function make(n, d) {
    if (d === ZERO) throw new Error('Nenner 0');
    if (d < ZERO) { n = -n; d = -d; }
    const g = bgcd(n, d) || ONE;
    return Object.freeze(new Frac(n / g, d / g));
  }
  function of(x) {
    if (x instanceof Frac) return x;
    if (typeof x === 'bigint') return make(x, ONE);
    if (typeof x === 'number') {
      if (!Number.isSafeInteger(x)) throw new Error('keine Gleitkommazahlen: ' + x + ' (als Text angeben, z. B. „1,5“ oder „3/2“)');
      return make(BigInt(x), ONE);
    }
    if (typeof x === 'string') {
      const p = parse(x);
      if (!p.ok || p.unit) throw new Error('keine Zahl: „' + x + '“');
      return p.q;
    }
    throw new Error('keine Zahl: ' + String(x));
  }
  const q = (x, den) => (den === undefined ? of(x) : div(x, den));
  const add = (a, b) => { a = of(a); b = of(b); return make(a.n * b.d + b.n * a.d, a.d * b.d); };
  const neg = (a) => { a = of(a); return make(-a.n, a.d); };
  const sub = (a, b) => add(a, neg(b));
  const mul = (a, b) => { a = of(a); b = of(b); return make(a.n * b.n, a.d * b.d); };
  const inv = (a) => { a = of(a); return make(a.d, a.n); };
  const div = (a, b) => mul(a, inv(b));
  const abs = (a) => { a = of(a); return make(babs(a.n), a.d); };
  function pow(a, k) {
    a = of(a);
    if (!Number.isInteger(k)) throw new Error('Hochzahl muss ganz sein');
    if (k < 0) { a = inv(a); k = -k; }
    let n = ONE, d = ONE;
    for (let i = 0; i < k; i++) { n *= a.n; d *= a.d; }
    return make(n, d);
  }
  const cmp = (a, b) => { a = of(a); b = of(b); const x = a.n * b.d, y = b.n * a.d; return x < y ? -1 : x > y ? 1 : 0; };
  const eq = (a, b) => cmp(a, b) === 0;
  const isInt = (a) => of(a).d === ONE;
  const sign = (a) => { a = of(a); return a.n < ZERO ? -1 : a.n > ZERO ? 1 : 0; };
  const toNumber = (a) => { a = of(a); return Number(a.n) / Number(a.d); };
  const floor = (a) => { a = of(a); let w = a.n / a.d; if (a.n < ZERO && w * a.d !== a.n) w -= ONE; return make(w, ONE); };
  function round(a, step = 1) {
    const s = of(step), x = div(a, s), h = make(ONE, BigInt(2));
    const r = sign(x) < 0 ? neg(floor(add(neg(x), h))) : floor(add(x, h));
    return mul(r, s);
  }
  const gcd = (a, b) => Number(bgcd(BigInt(a), BigInt(b)));
  const lcm = (a, b) => { const g = bgcd(BigInt(a), BigInt(b)); return g ? Number(babs((BigInt(a) / g) * BigInt(b))) : 0; };

  /* ---------------- Einheiten: Faktor zur kleinsten Einheit der Art, als [Zähler, Nenner] ---------------- */
  const UNITS = {
    laenge: { mm: 1, cm: 10, dm: 100, m: 1000, km: 1000000 },
    masse: { mg: 1, g: 1000, kg: 1000000, t: 1000000000 },
    zeit: { s: 1, min: 60, h: 3600, Tage: 86400 },
    geld: { ct: 1, '€': 100 },
    flaeche: { 'mm²': 1, 'cm²': 100, 'dm²': 10000, 'm²': 1000000, a: 100000000, ha: 10000000000, 'km²': 1000000000000 },
    volumen: { 'mm³': 1, 'cm³': 1000, ml: 1000, 'dm³': 1000000, l: 1000000, 'm³': 1000000000 },
    winkel: { '°': 1 },
    prozent: { '%': 1 },
    dichte: { 'kg/m³': 1, 'g/cm³': 1000, 'g/ml': 1000, 'kg/dm³': 1000 },
  };
  const BY_NAME = {};
  Object.keys(UNITS).forEach((kind) => Object.keys(UNITS[kind]).forEach((u) => { BY_NAME[u] = { kind, f: UNITS[kind][u] }; }));
  const unit = (name) => (Object.prototype.hasOwnProperty.call(BY_NAME, name) ? BY_NAME[name] : null);
  function convert(x, from, to) {
    const a = unit(from), b = unit(to);
    if (!a || !b || a.kind !== b.kind) throw new Error('nicht umrechenbar: ' + from + ' → ' + to);
    return div(mul(x, a.f), b.f);
  }

  /* ---------------- Lesen ---------------- */
  const clean = (s) => String(s == null ? '' : s).replace(/[−–]/g, '-').replace(/⁄/g, '/').replace(/[\s\u00a0]+/g, ' ').trim();
  /** Einheit am Ende abtrennen (beginnt mit einem Buchstaben, €, ° oder %). */
  function split(s) {
    const t = clean(s);
    const m = /^([-\d.,/ ]*?) ?([A-Za-z€°%][A-Za-z€°%²³/]*)$/.exec(t);
    return m ? { num: m[1].trim(), unit: m[2] } : { num: t, unit: '' };
  }
  const INT = '(?:\\d{1,3}(?:\\.\\d{3})+|\\d+)';
  const RE_INT = new RegExp('^(-)?(' + INT + ')$');
  const RE_DEC = new RegExp('^(-)?(' + INT + '),(\\d+)$');
  const RE_FRAC = /^(-)?(\d+)\/(\d+)$/;
  const RE_MIXED = new RegExp('^(-)?(' + INT + ') (\\d+)/(\\d+)$');
  function parse(text) {
    const { num: s, unit: u } = split(text);
    const bad = (code) => ({ ok: false, code, unit: u });
    if (!s || s === '-') return bad('leer');
    const big = (x) => BigInt(x.replace(/\./g, ''));
    const done = (kind, isNeg, whole, n, d) => {
      let v = make(whole * d + n, d);
      if (isNeg) v = neg(v);
      return { ok: true, code: 'ok', kind, q: v, neg: !!isNeg, whole, num: n, den: d, unit: u };
    };
    let m = RE_INT.exec(s);
    if (m) return done('int', m[1], big(m[2]), ZERO, ONE);
    m = RE_DEC.exec(s);
    if (m) return done('dec', m[1], big(m[2]), BigInt(m[3]), pow10(m[3].length));
    m = RE_FRAC.exec(s);
    if (m) return BigInt(m[3]) === ZERO ? bad('nenner0') : done('frac', m[1], ZERO, BigInt(m[2]), BigInt(m[3]));
    m = RE_MIXED.exec(s);
    if (m) return BigInt(m[4]) === ZERO ? bad('nenner0') : done('mixed', m[1], big(m[2]), BigInt(m[3]), BigInt(m[4]));
    if (/^-?\d[\d.]*(,| |\/| \d+\/?)$/.test(s)) return bad('unvollstaendig');
    return bad('format');
  }

  /* ---------------- Anzeigen ---------------- */
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  function decParts(a) {
    let d = a.d, two = 0, five = 0;
    while (d % BigInt(2) === ZERO) { d /= BigInt(2); two++; }
    while (d % BigInt(5) === ZERO) { d /= BigInt(5); five++; }
    if (d !== ONE) return null;
    const k = Math.max(two, five);
    const scaled = String((babs(a.n) * pow10(k)) / a.d).padStart(k + 1, '0');
    return { int: scaled.slice(0, scaled.length - k), frac: k ? scaled.slice(scaled.length - k) : '' };
  }
  function dec(x) {
    const a = of(x), p = decParts(a);
    if (!p) return null;
    return (a.n < ZERO ? '−' : '') + group(p.int) + (p.frac ? ',' + p.frac : '');
  }
  function fmt(x, o = {}) {
    const a = of(x);
    const sg = a.n < ZERO ? '−' : '';
    const n = babs(a.n);
    let out;
    if (o.as === 'dec') out = dec(a);
    if (out == null) {
      if (a.d === ONE) out = sg + group(String(n));
      else if (o.as === 'mixed' && n > a.d) out = sg + group(String(n / a.d)) + ' {' + (n % a.d) + '/' + a.d + '}';
      else out = sg + '{' + n + '/' + a.d + '}';
    }
    return out + (o.unit ? ' ' + o.unit : '');
  }

  /* ---------------- Prüfen ---------------- */
  function check(spec, text) {
    const p = parse(text);
    if (!p.ok) return { ok: false, code: p.code, q: null, unit: p.unit };
    const res = (code, v) => ({ ok: code === 'ok', code, q: v === undefined ? p.q : v, unit: p.unit });
    const want = of(spec.a);
    let v = p.q;
    if (spec.units && spec.units.length) {
      if (!p.unit) return res('einheit-fehlt');
      const have = unit(p.unit), need = unit(spec.unit);
      if (!have || !need || have.kind !== need.kind) return res('einheit');
      v = convert(p.q, p.unit, spec.unit);
    } else if (p.unit && p.unit !== spec.unit) return res('einheit');

    const near = (x) => (spec.tol != null ? cmp(abs(sub(x, want)), spec.tol) <= 0 : eq(x, want));
    const right = typeof spec.accept === 'function' ? !!spec.accept(v, p) : near(v);
    if (!right) {
      if (spec.units && p.unit !== spec.unit && eq(p.q, want)) return res('umrechnung', v);
      if (sign(want) !== 0) {
        if (eq(v, neg(want))) return res('vorzeichen', v);
        if (!eq(abs(want), 1) && eq(v, inv(want))) return res('kehrwert', v);
        for (let k = 1; k <= 6; k++) { const f = make(pow10(k), ONE); if (eq(v, mul(want, f)) || eq(v, div(want, f))) return res(spec.units ? 'umrechnung' : 'stelle', v); }
      }
      return res('wert', v);
    }
    if (spec.exactUnit && spec.units && p.unit !== spec.unit) return res('einheit-vorgabe', v);
    const form = spec.form || 'any';
    const fk = p.kind;
    if (form === 'int' && fk !== 'int') return res('form', v);
    if (form === 'dec' && fk !== 'int' && fk !== 'dec') return res('form', v);
    if (form === 'frac' && fk !== 'int' && fk !== 'frac') return res('form', v);
    if (form === 'mixed') {
      const big = cmp(abs(v), 1) > 0;
      const need = v.d === ONE ? 'int' : big ? 'mixed' : 'frac';
      if (fk !== need && !(v.d === ONE && spec.reduced && (fk === 'frac' || fk === 'mixed'))) return res('form', v);
      if (fk === 'mixed' && need === 'mixed' && p.num >= p.den) return res('form', v); // „1 5/3“ ist keine gemischte Zahl
    }
    if (spec.reduced && (fk === 'frac' || fk === 'mixed')) {
      if (v.d === ONE || bgcd(p.num, p.den) !== ONE) return res('unkuerzt', v);
      if (fk === 'mixed' && p.num >= p.den) return res('form', v);
    }
    return res('ok', v);
  }

  /** Schreibweise der richtigen Antwort: so wie a als Text steht, sonst nach spec.form. → Text ohne Einheit, in Eingabeform */
  function plain(spec) {
    const form = spec.form || 'any';
    if (typeof spec.a === 'string') {
      const s = clean(spec.a);
      const p = parse(s);
      if (p.ok && !p.unit && check(Object.assign({}, spec, { units: null, unit: '', accept: null }), s).ok) return s.replace(/\./g, '');
    }
    const a = of(spec.a);
    const sg = a.n < ZERO ? '-' : '';
    const n = babs(a.n);
    if (a.d === ONE) return sg + n;
    if (form === 'dec') { const d = dec(a); if (d != null) return d.replace('−', '-').replace(/\./g, ''); }
    if (form === 'mixed' && n > a.d) return sg + (n / a.d) + ' ' + (n % a.d) + '/' + a.d;
    return sg + n + '/' + a.d;
  }
  const toInput = (spec) => plain(spec) + (spec.unit && spec.units ? ' ' + spec.unit : '');
  function answerText(spec) {
    const s = plain(spec);
    const out = s.replace(/^-/, '−')
      .replace(/(\d+)\/(\d+)$/, '{$1/$2}')
      .replace(/^(−?)(\d+)(?=$|,| )/, (m, sg, d) => sg + group(d));
    return out + (spec.unit ? ' ' + spec.unit : '');
  }

  const Z = { Frac, q, add, sub, mul, div, neg, abs, inv, pow, cmp, eq, isInt, sign, toNumber, floor, round, gcd, lcm,
    UNITS, unit, convert, split, parse, fmt, dec, group, check, toInput, answerText };

  if (typeof module !== 'undefined' && module.exports) module.exports = Z;
  if (root) {
    root.LT = root.LT || {};
    root.LT.gym = root.LT.gym || {};
    root.LT.gym.zahl = Z;
  }
})(typeof window !== 'undefined' ? window : null);
