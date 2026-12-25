/* ==========================================================================
   Größen-Markt 5 (Station M5.5), eigene Oberfläche: Zeichnungen (Lineal, Waage, Uhren, Geld, Karte) und der Aufgabentyp
   'gm5-tabelle' (Tabelle zum Ausfüllen: Einheitentafel und Dreisatz). Erzeuger: m5-groessen.js, Aussehen: css/gym-m5-groessen.css.
   Nach _rahmen.js und vor m5-groessen.js einbinden.

   Aufgabe 'gm5-tabelle':
     head   ['Hefte', 'Preis in €']                 2 bis 6 Spalten
     rows   [['3', '6'], ['1', { a: 2 }], …]        1 bis 4 Zeilen; Text = vorgegeben, { a: ganze Zahl } = auszufüllen (1 bis 6 Felder)
     accept(zahlen) → true | [Indizes falsch]        optional: Eigenschaft statt Musterlösung (z. B. frei gewählte Zwischenzeile)
   given = Liste der Eingaben in Lesereihenfolge (Zeile für Zeile).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const Z = G.zahl;
  const M = (G.gm5 = G.gm5 || {});

  /* ======================= Zeichnungen (nur eigene SVG) ======================= */
  const INK = '#2b2d42';
  const n1 = (x) => Math.round(x * 10) / 10;
  const svg = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">${body}</svg>`;
  const txt = (x, y, s, size, extra = '') => `<text x="${n1(x)}" y="${n1(y)}" font-size="${size}" text-anchor="middle" fill="${INK}" ${extra}>${s}</text>`;

  /** Lineal mit Streifen von fromMm bis toMm; 6 Einheiten im Bild sind 1 mm. */
  M.lineal = function (fromMm, toMm, maxCm) {
    const S = 6, X = (mm) => 20 + mm * S, W = maxCm * 10 * S + 40;
    let s = `<rect class="gm5-strip" x="${X(fromMm)}" y="10" width="${(toMm - fromMm) * S}" height="22" rx="2" fill="#f59f00" stroke="${INK}" stroke-width="1"/>`;
    [fromMm, toMm].forEach((mm) => { s += `<line x1="${X(mm)}" y1="32" x2="${X(mm)}" y2="48" stroke="${INK}" stroke-width="1.5" stroke-dasharray="4 3"/>`; });
    s += `<rect x="6" y="48" width="${W - 12}" height="46" rx="6" fill="#fff4dc" stroke="#c9a86a" stroke-width="2"/>`;
    for (let mm = 0; mm <= maxCm * 10; mm++) {
      const len = mm % 10 === 0 ? 20 : mm % 5 === 0 ? 14 : 9;
      s += `<line x1="${X(mm)}" y1="48" x2="${X(mm)}" y2="${48 + len}" stroke="${INK}" stroke-width="${mm % 10 === 0 ? 2 : 1}"/>`;
      if (mm % 10 === 0) s += txt(X(mm), 89, mm / 10, 20, 'class="gm5-zahl"');
    }
    return svg(W, 100, 'Lineal mit Zentimetern und Millimetern, darüber ein Streifen', s);
  };

  /** Balkenwaage im Gleichgewicht. links/rechts: Aufschriften der Gewichtsstücke; paket: links liegt zusätzlich ein Paket. */
  M.waage = function (links, rechts, paket) {
    const gewicht = (cx, label, seite) => `<path d="M${cx - 16} 74 L${cx + 16} 74 L${cx + 21} 108 L${cx - 21} 108 Z" fill="#adb5bd" stroke="${INK}" stroke-width="2"/>`
      + `<circle cx="${cx}" cy="70" r="5" fill="none" stroke="${INK}" stroke-width="2"/>` + txt(cx, 97, label, 14.5, `class="gm5-gew" data-seite="${seite}" font-weight="bold"`);
    let s = `<path d="M200 130 L174 180 L226 180 Z" fill="#c9a86a" stroke="${INK}" stroke-width="2"/><line x1="95" y1="130" x2="305" y2="130" stroke="${INK}" stroke-width="6"/>`
      + `<line x1="95" y1="130" x2="95" y2="112" stroke="${INK}" stroke-width="4"/><line x1="305" y1="130" x2="305" y2="112" stroke="${INK}" stroke-width="4"/>`
      + `<rect x="4" y="108" width="184" height="7" rx="3" fill="${INK}"/><rect x="212" y="108" width="184" height="7" rx="3" fill="${INK}"/>`;
    const left = (paket ? ['paket'] : []).concat(links);
    const step = 44, startL = 96 - ((left.length - 1) * step) / 2 - (paket && links.length ? 8 : 0);
    let x = startL;
    left.forEach((w, i) => {
      if (w === 'paket') {
        s += `<rect class="gm5-paket" x="${x - 24}" y="58" width="48" height="50" rx="4" fill="#e8b778" stroke="${INK}" stroke-width="2"/><line x1="${x}" y1="58" x2="${x}" y2="108" stroke="${INK}" stroke-width="1.5"/>` + txt(x, 90, '?', 24, 'font-weight="bold"');
        x += step + 8;
      } else { s += gewicht(x, w, 'l'); x += step; }
    });
    const startR = 304 - ((rechts.length - 1) * step) / 2;
    rechts.forEach((w, i) => { s += gewicht(startR + i * step, w, 'r'); });
    return svg(400, 184, 'Balkenwaage im Gleichgewicht mit Gewichtsstücken', s);
  };

  /** Eine oder zwei Zeigeruhren. uhren: [[stunde, minute, Aufschrift], …] */
  M.uhren = function (uhren) {
    let s = '';
    uhren.forEach(([h, m, label], i) => {
      const cx = 90 + i * 180, cy = 88;
      const at = (angle, r) => [n1(cx + r * Math.sin(angle)), n1(cy - r * Math.cos(angle))];
      s += `<circle cx="${cx}" cy="${cy}" r="80" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
      for (let k = 0; k < 60; k++) {
        const big = k % 5 === 0, a = at((k * Math.PI) / 30, big ? 68 : 73), b = at((k * Math.PI) / 30, 77);
        s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${INK}" stroke-width="${big ? 2.5 : 1}"/>`;
      }
      for (let k = 1; k <= 12; k++) { const p = at((k * Math.PI) / 6, 55); s += txt(p[0], p[1] + 5, k, 14); }
      const hp = at((((h % 12) + m / 60) * Math.PI) / 6, 36), mp = at((m * Math.PI) / 30, 66);
      s += `<line class="gm5-std" x1="${cx}" y1="${cy}" x2="${hp[0]}" y2="${hp[1]}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`
        + `<line class="gm5-min" x1="${cx}" y1="${cy}" x2="${mp[0]}" y2="${mp[1]}" stroke="#d9480f" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="${INK}"/>`;
      s += txt(cx, 190, label, 18, 'font-weight="bold"');
    });
    return svg(uhren.length * 180, 196, uhren.length > 1 ? 'Zwei Zeigeruhren' : 'Zeigeruhr', s);
  };

  /** Scheine und Münzen; stuecke: ['10 €', '2 €', '50 ct', …] */
  M.geld = function (stuecke) {
    const per = 5, rows = Math.ceil(stuecke.length / per);
    let s = '';
    stuecke.forEach((w, i) => {
      const x = 36 + (i % per) * 72, y = 34 + Math.floor(i / per) * 66;
      const euro = /€/.test(w), v = parseInt(w, 10);
      if (euro && v >= 5) s += `<rect x="${x - 33}" y="${y - 22}" width="66" height="44" rx="5" fill="#c3e6cb" stroke="${INK}" stroke-width="2"/>`;
      else s += `<circle cx="${x}" cy="${y}" r="28" fill="${euro ? '#e9ecef' : v >= 10 ? '#ffd43b' : '#e8a87c'}" stroke="${INK}" stroke-width="2"/>`;
      s += txt(x, y + 6, w, 16, 'class="gm5-geld" font-weight="bold"');
    });
    return svg(360, rows * 66 + 4, 'Scheine und Münzen', s);
  };

  /** Karte mit Kästchenraster (8 mal 4), Weg entlang der Linien von A nach B. punkte: [[x, y], …] in Kästchen; legende: Text zu einer Kästchenseite. */
  M.karte = function (punkte, legende) {
    const C = 40, X = (x) => 20 + x * C, Y = (y) => 16 + y * C;
    let s = `<rect x="6" y="2" width="348" height="190" rx="10" fill="#eef7e4"/>`;
    for (let x = 0; x <= 8; x++) s += `<line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(4)}" stroke="#b7c9a8" stroke-width="1.5"/>`;
    for (let y = 0; y <= 4; y++) s += `<line x1="${X(0)}" y1="${Y(y)}" x2="${X(8)}" y2="${Y(y)}" stroke="#b7c9a8" stroke-width="1.5"/>`;
    s += `<polyline class="gm5-weg" points="${punkte.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="none" stroke="#d9480f" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
    [[punkte[0], 'A'], [punkte[punkte.length - 1], 'B']].forEach(([[x, y], name]) => { s += `<circle cx="${X(x)}" cy="${Y(y)}" r="11" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + txt(X(x), Y(y) + 5, name, 14, 'font-weight="bold"'); });
    s += `<path class="gm5-mass" d="M20 206 V218 M20 212 H60 M60 206 V218" stroke="${INK}" stroke-width="2.5" fill="none"/>`
      + `<text class="gm5-leg" x="70" y="217" font-size="15" fill="${INK}">${legende}</text>`;
    return svg(360, 226, 'Karte mit Kästchenraster und eingezeichnetem Weg von A nach B', s);
  };

  /* ======================= Tabelle zum Ausfüllen ======================= */
  const blanks = (t) => {
    const out = [];
    (t.rows || []).forEach((row, r) => (row || []).forEach((c, i) => { if (c !== null && typeof c === 'object') out.push({ r, i, a: c.a }); }));
    return out;
  };
  M.blanks = blanks;
  const solutionOf = (t) => blanks(t).map((b) => Z.toInput({ a: b.a }));

  G.type('gm5-tabelle', {
    lint(t) {
      const bad = [];
      if (!Array.isArray(t.head) || t.head.length < 2 || t.head.length > 6 || t.head.some((h) => typeof h !== 'string' || !h)) return ['head: 2 bis 6 Spaltennamen'];
      if (!Array.isArray(t.rows) || !t.rows.length || t.rows.length > 4 || t.rows.some((r) => !Array.isArray(r) || r.length !== t.head.length)) return ['rows: 1 bis 4 Zeilen mit je einer Zelle pro Spalte'];
      t.rows.forEach((row) => row.forEach((c) => {
        if (c !== null && typeof c === 'object') { if (!Number.isSafeInteger(c.a) || c.a < 0 || String(c.a).length > 7) bad.push('a: ganze Zahl ab 0'); }
        else if (typeof c !== 'string' || !c || /undefined|NaN/.test(c)) bad.push('Zelle: Text');
      }));
      const n = blanks(t).length;
      if (n < 1 || n > 6) bad.push('1 bis 6 Felder zum Ausfüllen');
      return bad;
    },
    check(t, given) {
      const list = blanks(t), g = [].concat(given == null ? [] : given);
      const parsed = list.map((_, i) => Z.parse(g[i] == null ? '' : g[i]));
      const fail = parsed.findIndex((p) => !p.ok);
      if (fail >= 0) return { ok: false, code: parsed[fail].code, wrong: [fail], why: null };
      let wrong;
      if (typeof t.accept === 'function') {
        const r = t.accept(parsed.map((p) => p.q), parsed);
        wrong = r === true ? [] : Array.isArray(r) && r.length ? r : list.map((_, i) => i);
      } else wrong = list.map((b, i) => (Z.check({ a: b.a, form: 'int' }, g[i]).ok ? -1 : i)).filter((i) => i >= 0);
      return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why: null };
    },
    solution: solutionOf,
    wrong(t) {
      const right = solutionOf(t);
      for (let i = right.length - 1; i >= 0; i--) {
        for (const d of [1, 7, 101]) {
          const g = right.slice();
          g[i] = Z.toInput({ a: Z.add(right[i], d) });
          if (!this.check(t, g).ok) return g;
        }
      }
      return right.map(() => '999999');
    },
    solutionText: (t) => t.rows.filter((row) => row.some((c) => c !== null && typeof c === 'object'))
      .map((row) => row.map((c, i) => t.head[i] + ': ' + (c !== null && typeof c === 'object' ? Z.fmt(c.a) : c)).join(', ')).join('\n'),
    say: (t, res) => (res.wrong.length === 1 ? 'Ein Feld stimmt noch nicht.' : `${res.wrong.length} Felder stimmen noch nicht.`),
    widget(t, api) {
      const list = blanks(t);
      const pad = G.eingabe({
        fields: list.map((b) => ({ label: `${t.head[b.i]}, Zeile ${b.r + 1}`, keys: [] })),
        maxLen: 7,
        onSubmit: (vals) => api.submit(vals),
        onHint: api.hint,
      });
      api.ctx.onCleanup(() => pad.destroy());
      // Die Felder des Zahlenfelds wandern in die Zellen der Tabelle (das Feld zeichnet sie weiter selbst).
      const fields = Array.from(pad.el.querySelectorAll('.gy-field'));
      const el = LT.util.el;
      const table = el('table.gm5-tab', { 'data-cols': String(t.head.length) });
      table.appendChild(el('thead', el('tr', ...t.head.map((h) => el('th', { scope: 'col' }, h)))));
      const body = el('tbody');
      let k = 0;
      t.rows.forEach((row) => {
        const tr = el('tr');
        row.forEach((c) => {
          if (c !== null && typeof c === 'object') tr.appendChild(el('td.gm5-cell', fields[k++]));
          else tr.appendChild(el('td', ...G.rich(c)));
        });
        body.appendChild(tr);
      });
      table.appendChild(body);
      const holder = pad.el.querySelector('.gy-fields');
      if (holder) holder.remove();
      const put = (g) => [].concat(g).forEach((s, i) => pad.set(i, s));
      return {
        view: el('div.gm5-tabwrap', table),
        el: pad.el,
        pad,
        reset(res) {
          if (res.wrong.length >= list.length) pad.clear(); else res.wrong.slice().reverse().forEach((i) => pad.clear(i));
        },
        lock(on) { pad.lock(on); },
        reveal() { put(solutionOf(t)); table.classList.add('is-solution'); },
        auto(given) { put(given === undefined ? solutionOf(t) : given); pad.press('ok'); },
      };
    },
  });
})();
