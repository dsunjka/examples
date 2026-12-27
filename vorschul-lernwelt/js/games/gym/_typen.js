/* ==========================================================================
   LT.gym.types – die Aufgabentypen des Stationsrahmens (Baustein B1): choice (Auswahl), order (Ordnen), match (Zuordnen),
   tap (Antippen im Bild), input (Eingabe, Baustein B2), cloze (Lückentext). Aufgaben-Felder: siehe Kopf von _rahmen.js.

   Ein Typ (auch ein eigener, LT.gym.type(name, def)) besteht aus:
     lint(t) → [Fehlertexte]          Form der Aufgabe
     check(t, given) → { ok, code, wrong: [Schlüssel/Indizes falscher Teile], why: Text|null }
     solution(t) → given              richtige Antwort im Format von given
     wrong(t) → given                 eine falsche Antwort (für die Prüfungen)
     solutionText(t) → Text           Anzeige der Lösung ({a/b} wird gestapelt)
     say(t, res) → Text               Standard-Erklärung zum Fehler
     tries(t) → 1 | 2                 Versuche, bevor die Lösung gezeigt wird (Standard 2; t.tries hat Vorrang)
     widget(t, api) → { view?, el?, reset(res), lock(on), reveal(), auto(given?) }
   api = { R (Zufall zum Mischen, aus dem Startwert der Aufgabe), submit(given), hint(text), ctx }. view steht unter der Frage, el im
   Eingabebereich. reset(res) nach dem ersten Fehler, reveal() zeigt die Lösung, auto(given) trägt ein und gibt ab (Tests).

   Dazu: LT.gym.rich(text) → Knotenliste (gestapelte Brüche {a/b}, Zeilenumbrüche), LT.gym.spoken(text) → Text zum Vorlesen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = (LT.gym = LT.gym || {});
  const Z = G.zahl;

  /* ---------------- Text ---------------- */
  const FRAC = /\{([^{}/\n]{1,12})\/([^{}/\n]{1,12})\}/g;
  G.rich = function (text) {
    const out = [];
    String(text == null ? '' : text).split('\n').forEach((line, i) => {
      if (i) out.push(el('br'));
      let last = 0, m;
      FRAC.lastIndex = 0;
      while ((m = FRAC.exec(line))) {
        if (m.index > last) out.push(document.createTextNode(line.slice(last, m.index)));
        out.push(el('span.gy-frac', { role: 'img', 'aria-label': m[1] + '/' + m[2] }, el('span.gy-num', m[1]), el('span.gy-den', m[2])));
        last = m.index + m[0].length;
      }
      if (last < line.length) out.push(document.createTextNode(line.slice(last)));
    });
    return out;
  };
  const rich = (node, text) => { U.clear(node); G.rich(text).forEach((n) => node.appendChild(n)); return node; };
  const PARTS = { 2: 'Halbe', 3: 'Drittel', 4: 'Viertel', 5: 'Fünftel', 6: 'Sechstel', 8: 'Achtel', 10: 'Zehntel', 100: 'Hundertstel' };
  G.spoken = (text) => String(text == null ? '' : text)
    .replace(FRAC, (m, a, b) => (b === '2' && a === '1' ? 'ein Halb' : PARTS[b] && /^\d+$/.test(a) ? (a === '1' ? 'ein' : a) + ' ' + PARTS[b] : a + ' durch ' + b))
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1')
    .replace(/ · /g, ' mal ').replace(/(\d|\)) : (?=[\d(−])/g, '$1 geteilt durch ').replace(/ − /g, ' minus ').replace(/−/g, 'minus ')
    .replace(/\[\[\d+\]\]/g, 'Lücke').replace(/□/g, 'wie viel').replace(/≈/g, 'ungefähr').replace(/\s+/g, ' ').trim();

  /* ---------------- gemeinsame Helfer ---------------- */
  /** Eintrag einer Liste vereinheitlichen: 'Text' oder { v, text, svg, why } */
  const item = (x) => {
    if (x !== null && typeof x === 'object') { const v = x.v != null ? String(x.v) : String(x.text); return { v, text: x.text != null ? String(x.text) : x.svg ? '' : v, svg: x.svg || null, why: x.why || null, label: x.label || null }; }
    return { v: String(x), text: String(x), svg: null, why: null, label: null };
  };
  const items = (list) => (Array.isArray(list) ? list.map(item) : []);
  G.items = items;
  const dup = (list) => new Set(list).size !== list.length;
  const strs = (x) => [].concat(x).map(String);
  const textOf = (list, v) => { const it = list.find((x) => x.v === v); return it ? it.text || it.label || it.v : v; };
  const svgBad = (s) => (typeof s !== 'string' || !/^\s*<svg[\s>]/.test(s) || !/viewBox=/.test(s) || /<script|\son\w+\s*=|href\s*=\s*["']\s*(https?:|\/\/|javascript:)|<foreignObject/i.test(s) || /undefined|NaN|\[object/.test(s) ? 'SVG (nur eigenes <svg viewBox …>, ohne Skript und fremde Verweise)' : null);
  G.svgBad = svgBad;

  /** Weiche Trennstelle in langen Fachbegriffen (Temporal-adverbiale, Akkusativ-objekt): sichtbar nur, wenn das Wort nicht in die Zeile passt */
  const weich = (s) => String(s).replace(/([a-zäöü]{4})(adverbiale|objekt)(?![a-zäöü])/g, '$1\u00AD$2');
  /** Inhalt eines Eintrags auf einen Knopf setzen (Bild und/oder Text) */
  function fill(node, it) {
    U.clear(node);
    if (it.svg) { const pic = el('span.gy-itpic'); pic.innerHTML = it.svg; node.appendChild(pic); }
    if (it.text) node.appendChild(el('span.gy-ittext', ...G.rich(weich(it.text))));
    return node;
  }
  const button = (cls, attrs, on) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}));
  const itemBtn = (cls, it, on, attrs) => fill(button(cls + (it.svg ? '.has-svg' : ''), Object.assign({ 'data-v': it.v }, it.label || it.svg ? { 'aria-label': it.label || it.text || it.v } : {}, attrs || {}), on), it);
  /** Breite des breitesten Wortes in px bei Schriftgröße rem (fett): Daraus wird die Spaltenbreite, damit kein Wort mitten im Wort umbricht. */
  let stift = null;
  G.wortbreite = function (texte, rem = 1.15) {
    const px = rem * (Number(getComputedStyle(document.documentElement).fontSize.replace('px', '')) || 16);
    if (!stift) { const c = document.createElement('canvas'); stift = c.getContext && c.getContext('2d'); }
    if (stift) stift.font = `700 ${px}px ${getComputedStyle(document.body).fontFamily}`;
    const breit = (w) => (stift && stift.measureText ? stift.measureText(w).width : w.length * px * 0.62);
    return Math.ceil(texte.reduce((m, s) => String(s || '').split(/\s+/).reduce((n, w) => Math.max(n, w ? breit(w) : 0), m), 0) * 1.02);
  };
  const goButton = (on) => button('.gy-go', { disabled: true, 'data-act': 'done' }, on);
  const withText = (b, t) => { b.textContent = t; return b; };
  /** Mischen, aber nicht in der Lösungsreihenfolge stehen lassen */
  function mixed(R, list, solved) {
    let out = R.shuffle(list);
    for (let i = 0; i < 10 && solved && solved(out); i++) out = R.shuffle(list);
    if (solved && solved(out) && out.length > 1) out = out.slice(1).concat(out[0]);
    return out;
  }

  G.types = G.types || {};
  G.type = function (name, def) { G.types[name] = def; return def; };

  /* ======================= Auswahl ======================= */
  const isMulti = (t) => Array.isArray(t.a) || !!t.multi;
  G.type('choice', {
    lint(t) {
      const o = items(t.options), bad = [];
      if (o.length < 2 || o.length > 12) bad.push('options: 2 bis 12');
      if (dup(o.map((x) => x.v))) bad.push('options: doppelter Wert');
      if (dup(o.map((x) => x.text + '|' + (x.svg || '')))) bad.push('options: doppelte Anzeige');
      o.forEach((x) => { if (x.svg && svgBad(x.svg)) bad.push('options: ' + svgBad(x.svg)); if (x.svg && !x.text && !x.label) bad.push('options: label fehlt beim Bild'); });
      const a = t.a == null ? [] : strs(t.a);
      if (!a.length || dup(a) || a.some((v) => !o.some((x) => x.v === v))) bad.push('a nicht in options');
      if (a.length >= o.length && isMulti(t)) bad.push('a: alles richtig ist keine Aufgabe');
      return bad;
    },
    check(t, given) {
      const o = items(t.options), a = strs(t.a), g = given == null ? [] : strs(given);
      const wrong = g.filter((v) => !a.includes(v));
      const missing = a.filter((v) => !g.includes(v)).length;
      const ok = !wrong.length && !missing;
      const it = o.find((x) => x.v === wrong[0]);
      return { ok, code: ok ? 'ok' : 'wert', wrong, missing, why: it ? it.why : null };
    },
    solution: (t) => (isMulti(t) ? strs(t.a) : String(t.a)),
    wrong(t) { const a = strs(t.a); const x = items(t.options).find((y) => !a.includes(y.v)); return isMulti(t) ? [x.v] : x.v; },
    solutionText: (t) => strs(t.a).map((v) => textOf(items(t.options), v)).join(', '),
    say(t, res) {
      if (!isMulti(t)) return 'Diese Antwort passt nicht.';
      if (!res.wrong.length) return 'Es fehlt noch mindestens eine Antwort.';
      return 'Rot markiert ist, was nicht passt.' + (res.missing ? ' Und es fehlt noch etwas.' : '');
    },
    tries: (t) => (!isMulti(t) && items(t.options).length <= 2 ? 1 : 2),
    widget(t, api) {
      const multi = isMulti(t);
      const list = t.shuffle === false ? items(t.options) : api.R.shuffle(items(t.options));
      let locked = false;
      const sel = new Set();
      const long = list.some((x) => x.text.length > 22);
      const box = el('div.gy-opts' + (long ? '.is-long' : ''), { role: 'group', 'aria-label': 'Antworten' });
      if (!long) box.style.setProperty('--gy-wort', G.wortbreite(list.map((x) => x.text)) + 38 + 'px'); // dazu Rand und Innenabstand des Knopfes
      const bs = new Map();
      list.forEach((it) => {
        const b = itemBtn('.gy-opt', it, () => {
          if (locked || b.disabled) return;
          if (!multi) { sel.clear(); sel.add(it.v); api.submit(it.v); return; }
          if (sel.has(it.v)) sel.delete(it.v); else sel.add(it.v);
          b.classList.remove('is-bad');
          paint();
        });
        bs.set(it.v, b);
        box.appendChild(b);
      });
      const go = multi ? withText(goButton(() => { if (!locked && sel.size) api.submit(Array.from(sel)); }), 'Fertig') : null;
      function paint() {
        bs.forEach((b, v) => { if (multi) { b.classList.toggle('is-sel', sel.has(v)); b.setAttribute('aria-pressed', sel.has(v) ? 'true' : 'false'); } });
        if (go) go.disabled = locked || !sel.size;
      }
      paint();
      return {
        el: el('div.gy-choice', multi ? el('div.gy-hint', 'Wähle alle passenden aus.') : null, box, go),
        reset(res) {
          res.wrong.forEach((v) => { const b = bs.get(v); if (!b) return; if (multi) b.classList.add('is-bad'); else { b.classList.add('is-out'); b.disabled = true; } });
        },
        lock(on) { locked = !!on; bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = locked; }); paint(); },
        reveal() { const a = strs(t.a); sel.clear(); a.forEach((v) => sel.add(v)); bs.forEach((b, v) => { b.classList.remove('is-out', 'is-bad'); b.classList.toggle('is-right', a.includes(v)); }); paint(); },
        auto(given) {
          const g = strs(given === undefined ? t.a : given);
          if (!multi) { const b = bs.get(g[0]); if (b) b.click(); return; }
          bs.forEach((b, v) => { if (sel.has(v) !== g.includes(v)) b.click(); });
          go.click();
        },
      };
    },
  });

  /* ======================= Ordnen ======================= */
  const orders = (t) => [t.a].concat(t.alt || []).map(strs);
  G.type('order', {
    lint(t) {
      const o = items(t.items), bad = [];
      if (o.length < 3 || o.length > 9) bad.push('items: 3 bis 9');
      if (dup(o.map((x) => x.v))) bad.push('items: doppelter Wert');
      o.forEach((x) => { if (x.svg && svgBad(x.svg)) bad.push('items: ' + svgBad(x.svg)); if (x.svg && !x.text && !x.label) bad.push('items: label fehlt beim Bild'); });
      if (!Array.isArray(t.a)) bad.push('a: Liste fehlt');
      else orders(t).forEach((s) => { if (s.length !== o.length || dup(s) || s.some((v) => !o.some((x) => x.v === v))) bad.push('a/alt ist keine Reihenfolge der items'); });
      if (t.ends && (!Array.isArray(t.ends) || t.ends.length !== 2)) bad.push('ends: zwei Beschriftungen');
      return bad;
    },
    check(t, given) {
      const g = strs(given || []);
      let best = null;
      orders(t).forEach((s) => { const w = s.map((v, i) => (g[i] === v ? -1 : i)).filter((i) => i >= 0); if (!best || w.length < best.length) best = w; });
      const ok = typeof t.accept === 'function' ? !!t.accept(g) : !best.length && g.length === t.a.length;
      return { ok, code: ok ? 'ok' : 'wert', wrong: ok ? [] : best, why: null };
    },
    solution: (t) => strs(t.a),
    wrong(t) { const a = strs(t.a); for (let i = 1; i < a.length; i++) { const x = a.slice(); [x[0], x[i]] = [x[i], x[0]]; if (!this.check(t, x).ok) return x; } return a.slice().reverse(); },
    solutionText: (t) => strs(t.a).map((v) => textOf(items(t.items), v)).join(t.sep || '  →  '),
    say: (t, res) => (res.wrong.length === 1 ? 'Ein Platz stimmt noch nicht.' : `${res.wrong.length || 'Einige'} Plätze stimmen noch nicht.`),
    widget(t, api) {
      const list = mixed(api.R, items(t.items), (x) => orders(t).some((s) => s.every((v, i) => x[i].v === v)));
      const by = new Map(list.map((x) => [x.v, x]));
      const n = list.length;
      const slots = new Array(n).fill(null);
      const bad = new Set();
      let locked = false;
      const row = el('div.gy-slots');
      const slotEls = slots.map((_, j) => {
        const b = button('.gy-slot', { 'data-slot': String(j), 'aria-label': `Platz ${j + 1}` }, () => { if (locked || slots[j] === null) return; slots[j] = null; bad.delete(j); paint(); });
        row.appendChild(b);
        return b;
      });
      const pool = el('div.gy-tiles');
      const tiles = new Map();
      list.forEach((it) => {
        const b = itemBtn('.gy-tile', it, () => { if (locked) return; const j = slots.indexOf(null); if (j < 0 || slots.includes(it.v)) return; slots[j] = it.v; bad.delete(j); paint(); });
        tiles.set(it.v, b);
        pool.appendChild(b);
      });
      const go = withText(goButton(() => { if (!locked && slots.every((x) => x !== null)) api.submit(slots.slice()); }), 'Fertig');
      function paint() {
        slotEls.forEach((b, j) => {
          const v = slots[j];
          if (v === null) { U.clear(b); b.appendChild(el('span.gy-place', String(j + 1))); b.removeAttribute('data-v'); } else { fill(b, by.get(v)); b.setAttribute('data-v', v); }
          b.classList.toggle('is-filled', v !== null);
          b.classList.toggle('is-bad', bad.has(j));
        });
        tiles.forEach((b, v) => { const used = slots.includes(v); b.classList.toggle('is-used', used); b.disabled = used || locked; });
        go.disabled = locked || !slots.every((x) => x !== null);
      }
      paint();
      const cap = t.ends ? el('div.gy-ends', el('span', t.ends[0]), el('span.gy-endline'), el('span', t.ends[1])) : null;
      return {
        view: el('div.gy-order', cap, row, pool),
        el: go,
        reset(res) { res.wrong.forEach((j) => { slots[j] = null; bad.add(j); }); paint(); },
        lock(on) { locked = !!on; paint(); },
        reveal() { strs(t.a).forEach((v, j) => { slots[j] = v; }); bad.clear(); paint(); row.classList.add('is-solution'); },
        auto(given) {
          if (locked) return;
          const g = strs(given === undefined ? t.a : given);
          slots.fill(null); bad.clear(); paint();
          g.forEach((v) => tiles.get(v).click());
          go.click();
        },
      };
    },
  });

  /* ======================= Zuordnen ======================= */
  const reuseOf = (t) => (t.reuse != null ? !!t.reuse : items(t.right).length < items(t.left).length || dup(Object.values(t.a || {}).map(String)));
  G.type('match', {
    lint(t) {
      const l = items(t.left), r = items(t.right), bad = [];
      if (l.length < 2 || l.length > 8) bad.push('left: 2 bis 8');
      if (r.length < 2 || r.length > 8) bad.push('right: 2 bis 8');
      if (dup(l.map((x) => x.v)) || dup(r.map((x) => x.v))) bad.push('left/right: doppelter Wert');
      l.concat(r).forEach((x) => { if (x.svg && svgBad(x.svg)) bad.push(svgBad(x.svg)); if (x.svg && !x.text && !x.label) bad.push('label fehlt beim Bild'); });
      if (!t.a || typeof t.a !== 'object' || Object.keys(t.a).length !== l.length || l.some((x) => !r.some((y) => y.v === String(t.a[x.v])))) bad.push('a: je Eintrag von left ein Wert aus right');
      if (t.reuse === false && dup(Object.values(t.a || {}).map(String))) bad.push('reuse false, aber a benutzt einen Wert zweimal');
      return bad;
    },
    check(t, given) {
      const g = given || {};
      const wrong = items(t.left).filter((x) => String(g[x.v]) !== String(t.a[x.v])).map((x) => x.v);
      return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why: wrong.length && t.why ? t.why[wrong[0]] || null : null };
    },
    solution: (t) => Object.assign({}, t.a),
    wrong(t) {
      const g = Object.assign({}, t.a), l = items(t.left), k = l[0].v;
      if (reuseOf(t)) { g[k] = items(t.right).find((y) => y.v !== String(t.a[k])).v; return g; }
      const other = l.find((x) => String(t.a[x.v]) !== String(t.a[k])).v; // jeder Wert nur einmal: zwei tauschen
      g[k] = t.a[other]; g[other] = t.a[k];
      return g;
    },
    solutionText: (t) => items(t.left).map((x) => `${x.text || x.label || x.v} → ${textOf(items(t.right), String(t.a[x.v]))}`).join('\n'),
    say: (t, res) => (res.wrong.length === 1 ? 'Eine Zuordnung passt noch nicht (rot markiert).' : `${res.wrong.length} Zuordnungen passen noch nicht (rot markiert).`),
    widget(t, api) {
      const left = items(t.left), right = api.R.shuffle(items(t.right));
      const rby = new Map(right.map((x) => [x.v, x]));
      const reuse = reuseOf(t);
      const got = {}; // left.v → right.v
      const bad = new Set();
      let cur = 0, locked = false;
      const rows = el('div.gy-rows');
      // lange Wörter: Jede Seite wird mindestens so breit wie ihr längstes Wort; reicht der Platz nicht, rutscht die Antwort in die nächste Zeile
      const seite = (list, mehr) => Math.max(60, G.wortbreite(list.map((x) => x.text), 1.05) + mehr);
      const lb = seite(left, 4), rb = seite(right, 20);
      if (Math.max(lb, rb) > 88) { rows.classList.add('is-breit'); rows.style.setProperty('--gy-lb', lb + 'px'); rows.style.setProperty('--gy-rb', rb + 'px'); }
      const rowEls = left.map((it, i) => {
        const slot = el('span.gy-mslot');
        const row = button('.gy-row', { 'data-left': it.v }, () => { if (locked) return; if (got[it.v] != null) delete got[it.v]; bad.delete(it.v); cur = i; paint(); });
        row.appendChild(fill(el('span.gy-mleft'), it));
        row.appendChild(el('span.gy-marrow', { 'aria-hidden': 'true' }, '→'));
        row.appendChild(slot);
        rows.appendChild(row);
        return { row, slot };
      });
      const chips = el('div.gy-tiles');
      const chipEls = new Map();
      right.forEach((it) => {
        const b = itemBtn('.gy-chipbtn', it, () => {
          if (locked || cur < 0) return;
          got[left[cur].v] = it.v;
          bad.delete(left[cur].v);
          const next = left.findIndex((x, i) => i > cur && got[x.v] == null);
          cur = next >= 0 ? next : left.findIndex((x) => got[x.v] == null);
          paint();
        });
        chipEls.set(it.v, b);
        chips.appendChild(b);
      });
      const go = withText(goButton(() => { if (!locked && left.every((x) => got[x.v] != null)) api.submit(Object.assign({}, got)); }), 'Fertig');
      function paint() {
        rowEls.forEach(({ row, slot }, i) => {
          const k = left[i].v;
          if (got[k] != null) fill(slot, rby.get(got[k])); else { U.clear(slot); slot.appendChild(el('span.gy-place', '?')); }
          slot.classList.toggle('is-filled', got[k] != null);
          row.classList.toggle('is-cur', i === cur && !locked);
          row.classList.toggle('is-bad', bad.has(k));
          row.disabled = locked;
        });
        chipEls.forEach((b, v) => { const used = !reuse && Object.values(got).includes(v); b.classList.toggle('is-used', used); b.disabled = used || locked; });
        go.disabled = locked || !left.every((x) => got[x.v] != null);
      }
      paint();
      return {
        view: el('div.gy-match', rows, chips),
        el: go,
        reset(res) { res.wrong.forEach((k) => { delete got[k]; bad.add(k); }); cur = left.findIndex((x) => got[x.v] == null); paint(); },
        lock(on) { locked = !!on; paint(); },
        reveal() { left.forEach((x) => { got[x.v] = String(t.a[x.v]); }); bad.clear(); cur = -1; paint(); rows.classList.add('is-solution'); },
        auto(given) {
          if (locked) return;
          const g = given === undefined ? t.a : given;
          Object.keys(got).forEach((k) => delete got[k]); bad.clear(); cur = 0; paint();
          left.forEach((x, i) => { cur = i; chipEls.get(String(g[x.v])).click(); });
          go.click();
        },
      };
    },
  });

  /* ======================= Antippen im Bild ======================= */
  const hits = (svg) => Array.from(String(svg).matchAll(/data-hit=["']([^"']+)["']/g)).map((m) => m[1]);
  G.type('tap', {
    lint(t) {
      const bad = [];
      const e = svgBad(t.svg);
      if (e) bad.push(e);
      const h = hits(t.svg);
      if (h.length < 2) bad.push('svg: mindestens zwei Elemente mit data-hit');
      if (dup(h)) bad.push('svg: data-hit doppelt');
      const a = t.a == null ? [] : strs(t.a);
      if (!a.length || dup(a) || a.some((v) => !h.includes(v))) bad.push('a nicht unter den data-hit');
      if (a.length >= h.length) bad.push('a: alles richtig ist keine Aufgabe');
      const labels = t.labels || {};
      if (h.some((id) => !labels[id])) bad.push('labels: jedes data-hit braucht eine Beschriftung (Vorlesehilfe und Lösung)');
      return bad;
    },
    check(t, given) {
      const a = strs(t.a), g = given == null ? [] : strs(given);
      const wrong = g.filter((v) => !a.includes(v));
      const missing = a.filter((v) => !g.includes(v)).length;
      const ok = !wrong.length && !missing;
      return { ok, code: ok ? 'ok' : 'wert', wrong, missing, why: wrong.length && t.why ? t.why[wrong[0]] || null : null };
    },
    solution: (t) => (isMulti(t) ? strs(t.a) : String(t.a)),
    wrong(t) { const a = strs(t.a); const x = hits(t.svg).find((v) => !a.includes(v)); return isMulti(t) ? [x] : x; },
    // flag: gesucht ist eine FALSCHE Stelle (Fehler finden) – die wird markiert, nicht als richtig grün umrandet
    solutionText: (t) => strs(t.a).map((v) => (t.labels && t.labels[v]) || v).join(', ') + (t.flag ? ' (im Bild orange markiert)' : ' (im Bild grün)'),
    say(t, res) {
      if (!isMulti(t)) return 'Das ist nicht die gesuchte Stelle.';
      if (!res.wrong.length) return 'Es fehlt noch mindestens eine Stelle.';
      return 'Rot markiert ist, was nicht passt.' + (res.missing ? ' Und es fehlt noch etwas.' : '');
    },
    widget(t, api) {
      const multi = isMulti(t);
      const box = el('div.gy-tap', { role: 'group', 'aria-label': 'Bild zum Antippen' });
      box.innerHTML = t.svg;
      const parts = new Map();
      const sel = new Set();
      let locked = false;
      const go = t.sofort && !multi ? null : withText(goButton(() => { if (!locked && sel.size) api.submit(multi ? Array.from(sel) : Array.from(sel)[0]); }), 'Fertig');
      function paint() {
        parts.forEach((p, id) => { p.classList.toggle('is-sel', sel.has(id)); p.setAttribute('aria-pressed', sel.has(id) ? 'true' : 'false'); });
        if (go) go.disabled = locked || !sel.size;
      }
      function hit(id) {
        if (locked) return;
        const p = parts.get(id);
        p.classList.remove('is-bad');
        if (!multi) { sel.clear(); sel.add(id); parts.forEach((x) => x.classList.remove('is-bad')); paint(); if (!go) api.submit(id); return; }
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        paint();
      }
      box.querySelectorAll('[data-hit]').forEach((p) => {
        const id = p.getAttribute('data-hit');
        parts.set(id, p);
        p.setAttribute('role', 'button');
        p.setAttribute('tabindex', '0');
        p.setAttribute('aria-label', (t.labels && t.labels[id]) || id);
        p.addEventListener('click', () => hit(id));
        p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); hit(id); } });
      });
      paint();
      const click = (id) => parts.get(id).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return {
        view: box,
        el: go,
        reset(res) { sel.forEach((id) => { if (res.wrong.includes(id)) sel.delete(id); }); res.wrong.forEach((id) => { const p = parts.get(id); if (p) p.classList.add('is-bad'); }); paint(); },
        lock(on) { locked = !!on; box.classList.toggle('is-locked', locked); paint(); },
        reveal() { sel.clear(); paint(); parts.forEach((p, id) => { p.classList.remove('is-bad'); p.classList.toggle(t.flag ? 'is-flag' : 'is-right', strs(t.a).includes(id)); }); },
        auto(given) {
          const g = strs(given === undefined ? t.a : given);
          if (!multi) { click(g[0]); if (go) go.click(); return; }
          parts.forEach((_, id) => { if (sel.has(id) !== g.includes(id)) click(id); });
          go.click();
        },
      };
    },
  });

  /* ======================= Eingabe (Zahlenfeld) ======================= */
  const SPEC = ['a', 'label', 'form', 'reduced', 'unit', 'units', 'exactUnit', 'tol', 'accept', 'keys'];
  const fieldsOf = (t) => (Array.isArray(t.fields) ? t.fields : [SPEC.reduce((o, k) => { if (t[k] !== undefined) o[k] = t[k]; return o; }, {})]);
  const single = (t) => !Array.isArray(t.fields);
  const FORM_SAY = { int: 'Gib eine ganze Zahl an.', dec: 'Der Wert kann stimmen, aber schreibe ihn als Kommazahl.', frac: 'Schreibe die Antwort als Bruch.', mixed: 'Schreibe die Antwort als gemischte Zahl: Ganze und ein echter Bruch.' };
  const CODE_SAY = {
    wert: 'Die Zahl stimmt noch nicht.',
    vorzeichen: 'Der Betrag stimmt, aber das Vorzeichen nicht.',
    kehrwert: 'Oben und unten sind vertauscht: Das ist der Kehrwert.',
    stelle: 'Die Ziffern passen, aber die Stellen nicht: Prüfe die Nullen und das Komma.',
    umrechnung: 'Prüfe die Umrechnung der Einheiten.',
    einheit: 'Diese Einheit passt nicht zu der Größe, nach der gefragt ist.',
    unkuerzt: 'Der Wert stimmt, aber der Bruch ist noch nicht vollständig gekürzt.',
  };
  G.CODE_SAY = CODE_SAY;
  G.type('input', {
    lint(t) {
      const bad = [], list = fieldsOf(t);
      if (!list.length || list.length > 3) bad.push('fields: 1 bis 3');
      list.forEach((f, i) => {
        const n = single(t) ? '' : `Feld ${i + 1}: `;
        if (f.a === undefined) { bad.push(n + 'a fehlt'); return; }
        try { Z.q(f.a); } catch (e) { bad.push(n + e.message); return; }
        if (f.form && !['any', 'int', 'dec', 'frac', 'mixed'].includes(f.form)) bad.push(n + 'form ' + f.form);
        if (f.form === 'dec' && Z.dec(f.a) === null) bad.push(n + 'a hat keine endliche Kommaschreibweise');
        if (f.unit && !Z.unit(f.unit)) bad.push(n + 'unbekannte Einheit ' + f.unit);
        if (f.units) {
          if (!f.unit || !f.units.includes(f.unit)) bad.push(n + 'units braucht unit (Einheit von a) aus der Liste');
          else if (f.units.some((u) => !Z.unit(u) || Z.unit(u).kind !== Z.unit(f.unit).kind)) bad.push(n + 'units: verschiedene Arten');
        }
        const keys = f.keys || G.keysFor(f.form);
        const s = Z.split(Z.toInput(f)).num;
        const need = [[/^-/, 'minus'], [/,/, 'comma'], [/\//, 'frac'], [/ /, 'mixed']].filter(([re, k]) => re.test(s) && !keys.includes(k)).map((x) => x[1]);
        if (need.length) bad.push(n + 'Taste fehlt für die Lösung: ' + need.join(', '));
        if (s.replace(/\D/g, '').length > 15) bad.push(n + 'a zu lang (höchstens 15 Ziffern)');
      });
      return bad;
    },
    check(t, given) {
      const list = fieldsOf(t), g = [].concat(given == null ? '' : given);
      let results;
      if (!single(t) && typeof t.accept === 'function') {
        const parsed = list.map((_, i) => Z.parse(g[i]));
        const fail = parsed.findIndex((p) => !p.ok);
        const ok = fail < 0 && !!t.accept(parsed.map((p) => p.q), parsed);
        return { ok, code: ok ? 'ok' : fail < 0 ? 'wert' : parsed[fail].code, wrong: ok ? [] : fail < 0 ? list.map((_, i) => i) : [fail], why: !ok && t.why ? t.why.wert || null : null };
      }
      results = list.map((f, i) => Z.check(f, g[i]));
      const wrong = results.map((r, i) => (r.ok ? -1 : i)).filter((i) => i >= 0);
      const code = wrong.length ? results[wrong[0]].code : 'ok';
      return { ok: !wrong.length, code, wrong, why: wrong.length && t.why ? t.why[code] || null : null };
    },
    solution(t) { const l = fieldsOf(t).map(Z.toInput); return single(t) ? l[0] : l; },
    wrong(t) {
      const list = fieldsOf(t);
      for (const d of [1, 7, 101, '1/3']) {
        const l = list.map((f, i) => (i ? Z.toInput(f) : Z.toInput(Object.assign({}, f, { a: Z.add(f.a, d) }))));
        const g = single(t) ? l[0] : l;
        if (!this.check(t, g).ok) return g;
      }
      return single(t) ? '999999' : list.map(() => '999999');
    },
    solutionText: (t) => fieldsOf(t).map((f) => (f.label ? f.label + ': ' : '') + Z.answerText(f)).join('; '),
    say(t, res) {
      const f = fieldsOf(t)[res.wrong[0] || 0] || {};
      const head = single(t) || res.wrong.length > 1 || !f.label ? '' : `Beim Feld „${f.label}“: `;
      if (res.code === 'form') return head + (FORM_SAY[f.form] || (f.form === 'any' || !f.form ? 'Kürze den Bruchteil, sodass er kleiner als 1 ist.' : CODE_SAY.wert));
      if (res.code === 'einheit-vorgabe') return head + `Gib die Antwort in ${f.unit} an.`;
      return head + (CODE_SAY[res.code] || CODE_SAY.wert);
    },
    widget(t, api) {
      const list = fieldsOf(t);
      const one = single(t);
      const pad = G.eingabe({
        fields: list.map((f) => ({ label: f.label || '', unit: f.unit, units: f.units, keys: f.keys || G.keysFor(f.form) })),
        onSubmit: (vals) => api.submit(one ? vals[0] : vals),
        onHint: api.hint,
      });
      api.ctx.onCleanup(() => pad.destroy());
      const put = (g) => [].concat(g).forEach((s, i) => pad.set(i, s));
      return {
        el: pad.el,
        pad,
        reset(res) { if (res.wrong.length >= list.length) pad.clear(); else res.wrong.slice().reverse().forEach((i) => pad.clear(i)); },
        lock(on) { pad.lock(on); },
        reveal() { put(this.solutionOf()); },
        solutionOf: () => G.types.input.solution(t),
        auto(given) { put(given === undefined ? G.types.input.solution(t) : given); pad.press('ok'); },
      };
    },
  });

  /* ======================= Lückentext ======================= */
  const GAP = /\[\[(\d+)\]\]/g;
  const norm = (s, cs) => { const x = String(s == null ? '' : s).replace(/[’´`]/g, "'").replace(/\s+/g, ' ').trim(); return cs ? x : x.toLocaleLowerCase('de'); };
  const gapMode = (t, g) => (g.typed ? 'typed' : g.options ? 'options' : t.bank ? 'bank' : 'typed');
  G.type('cloze', {
    lint(t) {
      const bad = [];
      const marks = typeof t.text === 'string' ? Array.from(t.text.matchAll(GAP)).map((m) => Number(m[1])) : [];
      const gaps = t.gaps || [];
      if (!gaps.length || gaps.length > 8) bad.push('gaps: 1 bis 8');
      if (marks.length !== gaps.length || gaps.some((_, i) => marks.filter((m) => m === i).length !== 1)) bad.push('text: jede Lücke [[i]] genau einmal');
      if (t.bank && (dup(t.bank.map(String)) || t.bank.length < 2)) bad.push('bank: mindestens zwei verschiedene');
      gaps.forEach((g, i) => {
        if (!g || g.a == null || ![].concat(g.a).length || [].concat(g.a).some((x) => !String(x).trim())) { bad.push(`Lücke ${i}: a fehlt`); return; }
        const mode = gapMode(t, g), first = String([].concat(g.a)[0]);
        const pool = mode === 'options' ? g.options : mode === 'bank' ? t.bank : null;
        if (pool && (dup(pool.map(String)) || pool.length < 2 || !pool.map(String).includes(first))) bad.push(`Lücke ${i}: Lösung nicht in den Wörtern`);
        if (pool && pool.filter((w) => [].concat(g.a).map((x) => norm(x, g.caseSensitive)).includes(norm(w, g.caseSensitive))).length > 1) bad.push(`Lücke ${i}: mehrere Wörter wären richtig`);
      });
      return bad;
    },
    check(t, given) {
      const g = [].concat(given || []);
      const wrong = t.gaps.map((gap, i) => ([].concat(gap.a).some((x) => norm(x, gap.caseSensitive) === norm(g[i], gap.caseSensitive)) ? -1 : i)).filter((i) => i >= 0);
      let why = null;
      if (wrong.length) { const w = t.gaps[wrong[0]].why; why = typeof w === 'string' ? w : w ? w[g[wrong[0]]] || null : null; }
      return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why };
    },
    solution: (t) => t.gaps.map((g) => String([].concat(g.a)[0])),
    wrong(t) {
      const out = this.solution(t);
      const pool = gapMode(t, t.gaps[0]) === 'typed' ? ['x', 'y'] : t.gaps[0].options || t.bank;
      out[0] = String(pool.find((w) => !this.check(t, [String(w)].concat(out.slice(1))).ok));
      return out;
    },
    solutionText: (t) => t.text.replace(GAP, (m, i) => String([].concat(t.gaps[Number(i)].a)[0])),
    say: (t, res) => (res.wrong.length === 1 ? 'Eine Lücke stimmt noch nicht (rot markiert).' : `${res.wrong.length} Lücken stimmen noch nicht (rot markiert).`),
    widget(t, api) {
      const n = t.gaps.length;
      const got = new Array(n).fill('');
      const bad = new Set();
      let cur = 0, locked = false;
      const gapEls = [];
      const para = el('div.gy-cloze');
      const go = withText(goButton(() => { if (!locked && got.every((x) => x.trim())) api.submit(got.slice()); }), 'Fertig');
      let last = 0;
      const textPart = (s) => G.rich(s).forEach((node) => para.appendChild(node));
      Array.from(t.text.matchAll(GAP)).forEach((m) => {
        textPart(t.text.slice(last, m.index));
        last = m.index + m[0].length;
        const i = Number(m[1]), gap = t.gaps[i];
        let node;
        if (gapMode(t, gap) === 'typed') {
          const width = Math.max(6, ...[].concat(gap.a).map((x) => String(x).length + 2));
          node = el('input.gy-gap', { type: 'text', 'data-gap': String(i), size: String(width), maxlength: '40', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': `Lücke ${i + 1}` });
          node.addEventListener('input', () => { got[i] = node.value; bad.delete(i); node.classList.remove('is-bad'); go.disabled = locked || !got.every((x) => x.trim()); });
          node.addEventListener('focus', () => { cur = i; paint(); });
          node.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } });
        } else {
          node = button('.gy-gap', { 'data-gap': String(i) }, () => { if (locked) return; got[i] = ''; bad.delete(i); cur = i; paint(); });
        }
        gapEls[i] = node;
        para.appendChild(node);
      });
      textPart(t.text.slice(last));
      const chips = el('div.gy-tiles.gy-bank');
      let shown = null;
      const mixedPool = new Map();
      const poolFor = (i) => {
        const g = t.gaps[i];
        const mode = gapMode(t, g);
        if (mode === 'typed') return null;
        const key = mode === 'bank' ? 'bank' : 'g' + i;
        if (!mixedPool.has(key)) mixedPool.set(key, api.R.shuffle((mode === 'bank' ? t.bank : g.options).map(String)));
        return { key, words: mixedPool.get(key) };
      };
      function paintChips() {
        const p = cur >= 0 ? poolFor(cur) : null;
        const key = p ? p.key : '';
        if (key !== shown) {
          shown = key;
          U.clear(chips);
          (p ? p.words : []).forEach((w) => chips.appendChild(itemBtn('.gy-chipbtn', item(w), () => {
            if (locked || cur < 0) return;
            got[cur] = w;
            bad.delete(cur);
            const next = got.findIndex((x, i) => i > cur && !x);
            const any = got.findIndex((x) => !x);
            cur = next >= 0 ? next : any >= 0 ? any : cur;
            paint();
          })));
        }
        chips.querySelectorAll('button').forEach((b) => { b.disabled = locked; });
      }
      function paint() {
        gapEls.forEach((node, i) => {
          if (node.tagName === 'INPUT') { if (node.value !== got[i]) node.value = got[i]; node.readOnly = locked; }
          else { U.clear(node); G.rich(got[i] || ' ').forEach((x) => node.appendChild(x)); node.disabled = locked; node.setAttribute('aria-label', `Lücke ${i + 1}${got[i] ? ': ' + got[i] : ''}`); }
          node.classList.toggle('is-filled', !!got[i]);
          node.classList.toggle('is-cur', i === cur && !locked);
          node.classList.toggle('is-bad', bad.has(i));
        });
        paintChips();
        go.disabled = locked || !got.every((x) => x.trim());
      }
      paint();
      return {
        view: el('div.gy-clozewrap', para, chips),
        el: go,
        reset(res) { res.wrong.forEach((i) => { got[i] = ''; bad.add(i); }); cur = res.wrong[0]; paint(); },
        lock(on) { locked = !!on; paint(); },
        reveal() { G.types.cloze.solution(t).forEach((w, i) => { got[i] = w; }); bad.clear(); paint(); para.classList.add('is-solution'); },
        auto(given) {
          if (locked) return;
          const g = [].concat(given === undefined ? G.types.cloze.solution(t) : given);
          got.fill(''); bad.clear(); cur = 0; paint();
          gapEls.forEach((node, i) => {
            if (node.tagName === 'INPUT') { node.value = String(g[i]); node.dispatchEvent(new Event('input')); return; }
            cur = i; paint();
            const b = Array.from(chips.querySelectorAll('button')).find((x) => x.getAttribute('data-v') === String(g[i]));
            if (b) b.click();
          });
          go.click();
        },
      };
    },
  });
})();
