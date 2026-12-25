/* ==========================================================================
   Station M5.1 „Zahlen und Zahlenstrahl“ – eigene Zeichnung und drei eigene Aufgabentypen (Schnittstelle: Kopf von _typen.js).
   Nach _rahmen.js und vor zahlen.js laden. Aussehen: css/gym-zahlen.css (Klassen .m5z-*).

   LT.gym.m5z.line(spec) → '<svg …>'   Zahlenstrahl. spec = { lo, step, n, labels: [Teilstrich-Nummern], arrow?: Wert, mark?: Wert,
     right?: Wert, note?: Text }. Ganze Zahlen; lo ist die Zahl am linken Teilstrich 0, step ein Abstand, n die Zahl der Abstände.

   Typen (given ist überall Text bzw. Objekt aus Texten):
     m5z-strahl   Punkt setzen auf einem Strahl, auf Wunsch mit Lupe
     m5z-ablesen  Pfeil ablesen mit Lupe, Antwort über das Zahlenfeld
                  t = { lo, step, n, labels, zoom (0…2), a: 'Zahl', mark (nur ablesen: Stelle des Pfeils = a) }
                  Die Lupe zerlegt den Abschnitt rechts der Marke (am rechten Ende: links) in 10 Teile. Gesetzt wird immer auf einen
                  Teilstrich (= Toleranz eines halben Abstands). given: 'Zahl'
     m5z-tafel    Zahl in die Stellenwerttafel legen. t = { places: 6 | 9 | 12 | 15, a: 'Ziffern' }. given: Text der Länge places, leere
                  Felder als Leerzeichen
     m5z-teilung  Einteilung selbst wählen, dann eine Marke setzen. t = { values: [Zahlen], target, from: 0 | -5, n: 10,
                  steps: [Zahlen], a: { step, at } }. Richtig ist JEDE passende Einteilung. given: { step, at }
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const Z = G.zahl;
  const M = (G.m5z = G.m5z || {});

  /* ======================= Zeichnung ======================= */
  const W = 360, H = 96, X0 = 24, X1 = 336, Y = 52, CHAR = 10, FONT = 17; // CHAR: Breite eines Zeichens bei FONT fett (großzügig); auch quer auf kleinen Telefonen lesbar
  const fmt = (v) => Z.fmt(v);
  const xOf = (s, v) => X0 + ((X1 - X0) * (v - s.lo)) / (s.step * s.n);
  const r1 = (x) => Math.round(x * 10) / 10;
  /** Lage einer Beschriftung: mittig unter dem Strich, am Rand nach innen geschoben. → [links, rechts] */
  const span = (s, i) => {
    const w = fmt(s.lo + i * s.step).length * CHAR, x = xOf(s, s.lo + i * s.step);
    const left = Math.min(Math.max(2, x - w / 2), W - 2 - w);
    return [left, left + w];
  };
  /** Stehen die Beschriftungen frei nebeneinander? (auch für die Aufgaben-Prüfung) */
  const fits = (s, labels) => {
    const list = labels.slice().sort((a, b) => a - b).map((i) => span(s, i));
    return list.every((x, k) => !k || x[0] >= list[k - 1][1] + 4);
  };
  M.fits = fits;
  /** Beste Beschriftung: die erste Wahl, die frei steht */
  M.labelsFor = (s, choices) => choices.find((c) => fits(s, c)) || [0];

  const INK = '#2b2d42';
  const PIN = { 'is-mine': '#2f6fc2', 'is-bad': '#d9486e', 'is-right': '#148a50' };
  const pin = (s, v, cls) => {
    const x = r1(xOf(s, v));
    return `<g class="m5z-pin ${cls}" data-pin="${x}"><path fill="${PIN[cls]}" d="M${x} ${Y - 2} l-9 -15 a11 11 0 1 1 18 0 z"/><circle cx="${x}" cy="${Y - 24}" r="4" fill="#fff"/></g>`;
  };
  M.line = function (s) {
    const inside = (v) => v != null && v >= s.lo && v <= s.lo + s.step * s.n;
    let out = `<svg class="m5z-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`
      + `<line class="m5z-axis" x1="6" y1="${Y}" x2="${W - 12}" y2="${Y}" stroke="${INK}" stroke-width="3"/><path class="m5z-head" fill="${INK}" d="M${W - 2} ${Y} l-12 -7 v14 z"/>`;
    for (let i = 0; i <= s.n; i++) {
      const v = s.lo + i * s.step, x = r1(xOf(s, v)), big = v === 0 || s.labels.indexOf(i) >= 0, half = s.n === 10 && i === 5;
      const len = big ? 11 : half ? 9 : 6;
      out += `<line class="m5z-tick${v === 0 ? ' is-zero' : ''}" x1="${x}" y1="${Y - len}" x2="${x}" y2="${Y + len}" stroke="${INK}" stroke-width="${v === 0 ? 4 : 2}"/>`;
    }
    s.labels.forEach((i) => {
      const v = s.lo + i * s.step, [l, rr] = span(s, i);
      out += `<text class="m5z-lab" data-x="${r1(xOf(s, v))}" x="${r1((l + rr) / 2)}" y="${Y + 32}" font-size="${FONT}" font-weight="800" fill="${INK}" text-anchor="middle">${fmt(v)}</text>`;
    });
    if (inside(s.arrow)) {
      const x = r1(xOf(s, s.arrow));
      out += `<path class="m5z-arrow" data-arrow="${x}" fill="#d9486e" d="M${x} ${Y - 9} l-9 -14 h5.5 v-19 h7 v19 h5.5 z"/>`;
    }
    if (inside(s.mark)) out += pin(s, s.mark, s.markClass || 'is-mine');
    if (inside(s.right)) out += pin(s, s.right, 'is-right') + `<text class="m5z-sol" x="${r1(Math.min(Math.max(xOf(s, s.right), 40), W - 40))}" y="14" font-size="${FONT}" font-weight="800" fill="#148a50" text-anchor="middle">${fmt(s.right)}</text>`;
    return out + '</svg>';
  };

  /* ---------------- Antippen und Ziehen auf dem Strahl ---------------- */
  /** box: Element, in dem die Zeichnung steht; view(): die aktuelle spec; set(v): Marke setzen; get(): aktuelle Marke (null = keine). */
  function pointer(box, view, get, set, locked) {
    let pid = null, before = null;
    const at = (e) => {
      const svg = box.querySelector('svg'), m = svg && svg.getScreenCTM();
      if (!m) return null;
      const p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      const x = p.matrixTransform(m.inverse()).x, s = view();
      const i = Math.round(((x - X0) / (X1 - X0)) * s.n);
      return s.lo + U.clamp(i, 0, s.n) * s.step;
    };
    box.addEventListener('pointerdown', (e) => {
      if (locked()) return;
      const v = at(e);
      if (v === null) return;
      pid = e.pointerId; before = get();
      try { box.setPointerCapture(pid); } catch (err) { /* ältere Geräte */ }
      set(v);
    });
    box.addEventListener('pointermove', (e) => { if (e.pointerId === pid && !locked()) { const v = at(e); if (v !== null) set(v); } });
    box.addEventListener('pointerup', (e) => { if (e.pointerId === pid) pid = null; });
    // Wird aus der Berührung ein senkrechtes Scrollen, gilt die alte Marke weiter
    box.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) { pid = null; set(before); } });
  }
  const btn = (cls, act, label, on, aria) => el('button.' + cls, { type: 'button', 'data-act': act, 'aria-label': aria || label, on: { click: on } }, label);
  const nudgers = (step) => [btn('m5z-btn', 'left', '◀', () => step(-1), 'Marke einen Teilstrich nach links'), btn('m5z-btn', 'right', '▶', () => step(1), 'Marke einen Teilstrich nach rechts')];
  const lineBox = (label) => el('div.m5z-line', { role: 'group', tabindex: '0', 'aria-label': label });
  const arrowKeys = (box, step) => box.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); e.stopPropagation(); step(e.key === 'ArrowLeft' ? -1 : 1);
  });
  const intOf = (s) => (/^-?\d+$/.test(String(s)) ? Number(s) : null);

  /* ======================= Punkt setzen und ablesen mit Lupe ======================= */
  const zoomN = (t) => Number(t.zoom) || 0;
  /** Kleinster Abstand, der mit der Lupe erreichbar ist */
  const fine = (t) => t.step / Math.pow(10, zoomN(t));
  /** Fenster nach der Lupe: Abschnitt rechts von v (am rechten Ende: links davon) in 10 Teilen */
  const zoomInto = (s, v) => {
    const i = U.clamp(Math.floor((v - s.lo) / s.step), 0, s.n - 1);
    const next = { lo: s.lo + i * s.step, step: s.step / 10, n: 10 };
    next.labels = M.labelsFor(next, [[0, 5, 10], [0, 10], [0]]);
    return next;
  };
  M.zoomInto = zoomInto;
  const startView = (t) => ({ lo: t.lo, step: t.step, n: t.n, labels: t.labels });

  const reading = (t) => t.type === 'm5z-ablesen';
  const STRAHL = {
    lint(t) {
      const bad = [], a = intOf(t.a), z = zoomN(t);
      if (![t.lo, t.step, t.n].every(Number.isInteger) || t.step < 1 || t.n < 4 || t.n > 20) return bad.concat('lo, step, n: ganze Zahlen, n 4 bis 20');
      if (z < 0 || z > 2 || !Number.isInteger(fine(t)) || (z && t.n !== 10)) bad.push('zoom: 0 bis 2, mit Lupe n = 10 und teilbarem step');
      if (a === null || a < t.lo || a > t.lo + t.n * t.step || (a - t.lo) % fine(t) !== 0) bad.push('a liegt auf keinem erreichbaren Teilstrich');
      if (reading(t) && String(t.mark) !== String(t.a)) bad.push('mark muss beim Ablesen gleich a sein');
      if (!reading(t) && t.mark != null) bad.push('mark nur beim Ablesen');
      if (!Array.isArray(t.labels) || t.labels.length < 2 || t.labels.some((i) => !(Number.isInteger(i) && i >= 0 && i <= t.n))) bad.push('labels: mindestens zwei Teilstrich-Nummern');
      else if (!fits(startView(t), t.labels)) bad.push('labels überdecken sich');
      return bad;
    },
    check(t, given) {
      const a = Number(t.a), p = Z.parse(given);
      if (!p.ok) return { ok: false, code: p.code, wrong: [], why: null };
      const v = Z.toNumber(p.q), d = Math.abs(v - a);
      let code = 'wert';
      if (d * 2 < fine(t)) code = 'ok';
      else if (a !== 0 && v === -a) code = 'vorzeichen';
      else if (d === fine(t)) code = 'nachbar';
      else if (zoomN(t) && d < t.step) code = 'grob';
      return { ok: code === 'ok', code, wrong: code === 'ok' ? [] : [0], why: null };
    },
    solution: (t) => String(t.a),
    wrong(t) { const a = Number(t.a), hi = t.lo + t.n * t.step; return String(a + fine(t) <= hi ? a + fine(t) : a - fine(t)); },
    solutionText: (t) => fmt(Number(t.a)) + (reading(t) ? '' : ' (auf dem Strahl grün)'),
    say(t, res) {
      const s = fmt(fine(t));
      if (res.code === 'vorzeichen') return 'Die 0 trennt die Seiten: links von ihr stehen die negativen Zahlen, rechts die positiven.';
      if (res.code === 'nachbar') return `Nur um einen Teilstrich daneben. Zähle die Abstände genau: Der kleinste hier ist ${s} wert.`;
      if (res.code === 'grob') return 'Das ist schon nah, aber noch nicht genau. Vergrößere den Abschnitt mit der Lupe.';
      return 'Finde zuerst heraus, wie viel ein Abstand wert ist: Unterschied zweier Zahlen am Strahl, geteilt durch die Zahl der Abstände dazwischen.';
    },
    widget(t, api) {
      const read = reading(t);
      const stack = [startView(t)];
      let mark = read ? Number(t.mark) : null, locked = false, bad = false, solved = false;
      const view = () => stack[stack.length - 1];
      const box = lineBox(read ? 'Zahlenstrahl mit Pfeil' : 'Zahlenstrahl: Marke setzen mit Antippen oder den Pfeiltasten');
      const note = el('div.m5z-note', { 'aria-live': 'polite' });
      const zin = btn('m5z-btn.is-zoom', 'zoom-in', '🔍 Lupe', () => {
        if (locked || stack.length > zoomN(t) || mark === null) return;
        stack.push(zoomInto(view(), mark)); paint();
      }, 'Lupe: Abschnitt vergrößern');
      const zout = btn('m5z-btn.is-zoom', 'zoom-out', '↩ Zurück', () => { if (!locked && stack.length > 1) { stack.pop(); paint(); } }, 'Lupe: wieder herauszoomen');
      let go = null, pad = null;
      const step = (d) => {
        if (locked || read) return;
        const s = view(), hi = s.lo + s.n * s.step;
        set(mark === null || mark < s.lo || mark > hi ? (d > 0 ? s.lo : hi) : U.clamp(s.lo + (Math.floor((mark - s.lo) / s.step) + d) * s.step, s.lo, hi));
      };
      function set(v) { mark = v; bad = false; paint(); }
      function paint() {
        const s = view();
        box.innerHTML = M.line(Object.assign({}, s, read
          ? { arrow: mark }
          : { mark: solved && mark === Number(t.a) ? null : mark, markClass: bad || solved ? 'is-bad' : 'is-mine', right: solved ? Number(t.a) : null }));
        note.textContent = !zoomN(t) ? '' : read
          ? (stack.length > 1 ? 'Lupe: Ausschnitt um den Pfeil.' : 'Die Lupe vergrößert den Abschnitt, in dem der Pfeil steht.')
          : (stack.length > 1 ? 'Lupe: Ausschnitt. Jetzt kannst du genauer setzen.' : 'Die Lupe vergrößert den Abschnitt rechts von deiner Marke.');
        zin.disabled = (locked && !read) || stack.length > zoomN(t) || mark === null;
        zout.disabled = (locked && !read) || stack.length < 2;
        if (go) go.disabled = locked || mark === null;
      }
      const zooms = zoomN(t) ? el('div.m5z-row', zin, zout) : null;
      let side;
      if (read) {
        pad = G.eingabe({ fields: [{ keys: G.keysFor('int') }], onSubmit: (v) => api.submit(v[0]), onHint: api.hint });
        api.ctx.onCleanup(() => pad.destroy());
        side = pad.el;
      } else {
        pointer(box, view, () => mark, set, () => locked);
        arrowKeys(box, step);
        go = btn('gy-go', 'done', 'Fertig', () => { if (!locked && mark !== null) api.submit(String(mark)); });
        side = el('div.m5z-ctrl', el('div.m5z-row', ...nudgers(step)), zooms, go);
      }
      paint();
      /** Ausschnitt so wählen, dass v genau auf einem Teilstrich steht */
      const zoomTo = (v) => {
        stack.length = 1;
        while (stack.length <= zoomN(t) && (v - view().lo) % view().step !== 0) stack.push(zoomInto(view(), v));
      };
      return {
        view: el('div.m5z-view', box, note, read ? zooms : null),
        el: side,
        pad,
        reset() { if (read) pad.clear(); else bad = true; paint(); },
        lock(on) { locked = !!on; if (pad) pad.lock(on); box.classList.toggle('is-locked', locked); paint(); },
        reveal() { solved = true; zoomTo(Number(t.a)); if (pad) pad.set(0, String(t.a)); paint(); },
        auto(given) {
          const g = String(given === undefined ? t.a : given);
          if (read) { pad.set(0, g); pad.press('ok'); return; }
          if (locked) return;
          zoomTo(Number(g)); set(Number(g)); go.click();
        },
      };
    },
  };
  G.type('m5z-strahl', STRAHL);
  G.type('m5z-ablesen', STRAHL);

  /* ======================= Stellenwerttafel ======================= */
  const GROUPS = ['Einer', 'Tausender', 'Millionen', 'Milliarden', 'Billionen'];
  const HZE = [['H', 'Hunderter'], ['Z', 'Zehner'], ['E', 'Einer']];
  /** Namen der Stellen von rechts (Index 0 = Einer), in Mehrzahl-Dativ für „bei den …“ */
  const PLACES = ['Einern', 'Zehnern', 'Hundertern', 'Tausendern', 'Zehntausendern', 'Hunderttausendern', 'Millionen', 'Zehnmillionen', 'Hundertmillionen',
    'Milliarden', 'Zehnmilliarden', 'Hundertmilliarden', 'Billionen', 'Zehnbillionen', 'Hundertbillionen'];
  const strip = (s) => String(s).replace(/^[ 0]+/, '') || '0';
  const sorted = (s) => s.split('').sort().join('');

  G.type('m5z-tafel', {
    lint(t) {
      const bad = [];
      if (![6, 9, 12, 15].includes(t.places)) bad.push('places: 6, 9, 12 oder 15');
      if (!/^[1-9]\d*$/.test(String(t.a)) || String(t.a).length > t.places) bad.push('a: Ziffern, höchstens places Stellen');
      return bad;
    },
    check(t, given) {
      const g = String(given == null ? '' : given).padStart(t.places, ' ').slice(-t.places);
      const no = (code, wrong, why) => ({ ok: false, code, wrong, why: why || null });
      if (!g.trim()) return no('leer', []);
      if (/\d /.test(g)) return no('unvollstaendig', []);
      const want = String(t.a).padStart(t.places, ' ');
      const have = strip(g), a = String(t.a);
      if (have === a) return { ok: true, code: 'ok', wrong: [], why: null };
      const wrong = [];
      for (let i = 0; i < t.places; i++) if ((g[i] === ' ' ? '0' : g[i]) !== (want[i] === ' ' ? '0' : want[i])) wrong.push(i);
      const place = PLACES[t.places - 1 - wrong[0]];
      if (have.replace(/0/g, '') === a.replace(/0/g, '')) return no('stelle', wrong, `Die Ziffern stimmen, aber nicht ihre Stellen: Prüfe die Nullen. Zuerst passt es bei den ${place} nicht.`);
      if (have.length === a.length && sorted(have) === sorted(a)) return no('dreher', wrong, `Zwei Ziffern sind vertauscht. Lies bei den ${place} noch einmal genau.`);
      return no('wert', wrong, `Bei den ${place} stimmt die Ziffer noch nicht. Lies das Zahlwort Gruppe für Gruppe.`);
    },
    solution: (t) => String(t.a).padStart(t.places, ' '),
    wrong(t) { const s = String(t.a); return (s.slice(0, -1) + ((Number(s.slice(-1)) + 1) % 10)).padStart(t.places, ' '); },
    solutionText: (t) => fmt(Number(t.a)),
    say: () => 'Lies die Zahl Gruppe für Gruppe und fülle jede Stelle, auch mit Nullen.',
    widget(t, api) {
      const n = t.places;
      const got = new Array(n).fill(' ');
      const bad = new Set();
      let cur = -1, locked = false;
      const table = el('div.m5z-table', { role: 'group', 'aria-label': 'Stellenwerttafel' });
      const cells = [];
      for (let k = n / 3 - 1; k >= 0; k--) {
        const group = el('div.m5z-group', el('div.m5z-gname', GROUPS[k]));
        const row = el('div.m5z-cells');
        HZE.forEach(([short, long]) => {
          const i = cells.length;
          const b = el('button.m5z-cell', { type: 'button', 'data-cell': String(i), on: { click: () => { if (!locked) { cur = i; paint(); } } } },
            el('span.m5z-h', { 'aria-hidden': 'true' }, short), el('span.m5z-d'));
          b.dataset.name = GROUPS[k] + ', ' + long;
          cells.push(b);
          row.appendChild(b);
        });
        group.appendChild(row);
        table.appendChild(group);
      }
      function put(d) {
        if (locked) return;
        if (cur < 0) cur = 0;
        got[cur] = d; bad.delete(cur);
        cur = Math.min(n - 1, cur + 1);
        paint();
      }
      function back() {
        if (locked) return;
        if (cur < 0) cur = n - 1;
        else if (got[cur] === ' ' && cur > 0) cur -= 1;
        got[cur] = ' '; bad.delete(cur);
        paint();
      }
      const keys = el('div.m5z-digits');
      ['1', '2', '3', '4', '5', 'back', '6', '7', '8', '9', '0'].forEach((k) => keys.appendChild(k === 'back'
        ? btn('gy-key.is-back', 'back', '⌫', back, 'Löschen')
        : el('button.gy-key', { type: 'button', 'data-digit': k, on: { click: () => put(k) } }, k)));
      const go = btn('gy-go', 'done', 'Fertig', () => { if (!locked && got.join('').trim()) api.submit(got.join('')); });
      api.ctx.listen(document, 'keydown', (e) => {
        if (!table.isConnected || !table.getClientRects().length || e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^\d$/.test(e.key)) { e.preventDefault(); put(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); back(); }
      });
      function paint() {
        cells.forEach((b, i) => {
          b.querySelector('.m5z-d').textContent = got[i] === ' ' ? '' : got[i];
          b.classList.toggle('is-cur', i === cur && !locked);
          b.classList.toggle('is-bad', bad.has(i));
          b.disabled = locked;
          b.setAttribute('aria-label', b.dataset.name + (got[i] === ' ' ? ' leer' : ': ' + got[i]));
        });
        go.disabled = locked || !got.join('').trim();
      }
      paint();
      const fill = (s) => { String(s).padStart(n, ' ').split('').forEach((c, i) => { got[i] = c; }); bad.clear(); };
      return {
        view: table,
        el: el('div.m5z-ctrl.is-pad', keys, go),
        reset(res) { res.wrong.forEach((i) => { got[i] = ' '; bad.add(i); }); cur = res.wrong.length ? res.wrong[0] : -1; paint(); },
        lock(on) { locked = !!on; paint(); },
        reveal() { fill(G.types['m5z-tafel'].solution(t)); paint(); table.classList.add('is-solution'); },
        auto(given) { if (locked) return; fill(given === undefined ? G.types['m5z-tafel'].solution(t) : given); paint(); go.click(); },
      };
    },
  });

  /* ======================= Einteilung selbst wählen ======================= */
  const TLABELS = [0, 5, 10];
  const lineFor = (t, step) => ({ lo: t.from * step, step, n: t.n, labels: M.labelsFor({ lo: t.from * step, step, n: t.n }, [TLABELS, [0, 10]]) });
  /** Warum passt die Einteilung nicht? → Fehlercode | null (passt) */
  function stepProblem(t, step) {
    const lo = t.from * step, hi = lo + t.n * step;
    const min = Math.min(0, ...t.values), max = Math.max(0, ...t.values);
    if (min < lo || max > hi) return { code: 'zu-klein', why: `Mit Abständen von ${fmt(step)} reicht der Strahl nur von ${fmt(lo)} bis ${fmt(hi)}. ${fmt(max > hi ? Math.max(...t.values) : Math.min(...t.values))} passt nicht mehr darauf.` };
    const off = t.values.find((v) => v % step !== 0);
    if (off !== undefined) return { code: 'zwischen', why: `Bei Abständen von ${fmt(step)} liegt ${fmt(off)} zwischen zwei Teilstrichen. Jede Zahl soll genau auf einem Strich liegen.` };
    if ((max - min) * 2 < t.n * step) return { code: 'zu-gross', why: `Bei Abständen von ${fmt(step)} ${t.from ? 'liegen zwischen der kleinsten und der größten Zahl weniger als 5 Abstände' : 'liegt die größte Zahl noch vor dem 5. Teilstrich'}. Wähle kleinere Abstände.` };
    return null;
  }
  M.stepProblem = stepProblem;

  G.type('m5z-teilung', {
    lint(t) {
      const bad = [];
      if (!Array.isArray(t.values) || t.values.length < 2 || !t.values.every(Number.isInteger) || !t.values.includes(t.target)) return ['values: Zahlen mit target darunter'];
      if (![0, -5].includes(t.from) || t.n !== 10) bad.push('from 0 oder -5, n 10');
      if (!Array.isArray(t.steps) || t.steps.length < 3 || t.steps.length > 5 || new Set(t.steps).size !== t.steps.length || !t.steps.every((s) => Number.isInteger(s) && s > 0)) return bad.concat('steps: 3 bis 5 verschiedene');
      const ok = t.steps.filter((s) => !stepProblem(t, s));
      if (!ok.length) bad.push('keine Einteilung passt');
      if (ok.length === t.steps.length) bad.push('jede Einteilung passt: keine Aufgabe');
      if (!t.a || !ok.includes(Number(t.a.step)) || Number(t.a.at) !== t.target) bad.push('a: passende Einteilung und target');
      t.steps.forEach((s) => { const l = lineFor(t, s); if (!fits(l, l.labels)) bad.push('Beschriftung überdeckt sich bei ' + s); });
      return bad;
    },
    check(t, given) {
      const g = given || {};
      const no = (code, wrong, why) => ({ ok: false, code, wrong, why: why || null });
      const step = intOf(g.step), at = intOf(g.at);
      if (step === null && at === null) return no('leer', []);
      if (step === null || at === null) return no('unvollstaendig', []);
      if (!t.steps.includes(step)) return no('wert', ['step'], 'Wähle eine der angebotenen Einteilungen.');
      const p = stepProblem(t, step);
      if (p) return no(p.code, ['step'], p.why);
      if (at !== t.target) return no('wert', ['at'], `Die Einteilung passt. Aber die Marke steht bei ${fmt(at)}: Ein Abstand ist ${fmt(step)} wert, zähle von der 0 aus.`);
      return { ok: true, code: 'ok', wrong: [], why: null };
    },
    solution: (t) => ({ step: String(t.a.step), at: String(t.a.at) }),
    wrong(t) {
      // eine unpassende Einteilung; die Marke auf einem Strich, den es bei dieser Einteilung wirklich gibt
      const bad = t.steps.find((s) => stepProblem(t, s));
      return { step: String(bad), at: String(U.clamp(Math.round(t.target / bad), t.from, t.from + t.n) * bad) };
    },
    solutionText: (t) => `Abstände von ${fmt(Number(t.a.step))}, Marke bei ${fmt(t.target)}`,
    say: () => 'Prüfe zwei Dinge: Passen alle Zahlen auf den Strahl, und liegt jede genau auf einem Teilstrich?',
    widget(t, api) {
      let step = null, mark = null, locked = false, bad = '';
      const view = () => (step === null ? { lo: 0, step: 1, n: t.n, labels: [] } : lineFor(t, step));
      const box = lineBox('Zahlenstrahl mit deiner Einteilung: Marke setzen mit Antippen oder den Pfeiltasten');
      const chips = el('div.m5z-steps', { role: 'group', 'aria-label': 'Ein Abstand ist wert' });
      const chip = new Map();
      t.steps.forEach((s) => {
        const b = el('button.m5z-step', { type: 'button', 'data-step': String(s), on: { click: () => { if (!locked && step !== s) { step = s; mark = null; bad = ''; paint(); } } } }, fmt(s));
        chip.set(s, b);
        chips.appendChild(b);
      });
      const go = btn('gy-go', 'done', 'Fertig', () => { if (!locked && step !== null && mark !== null) api.submit({ step: String(step), at: String(mark) }); });
      const set = (v) => { mark = v; bad = bad === 'at' ? '' : bad; paint(); };
      const move = (d) => {
        if (locked || step === null) return;
        const s = view(), hi = s.lo + s.n * s.step;
        set(mark === null ? (d > 0 ? s.lo : hi) : U.clamp(mark + d * s.step, s.lo, hi));
      };
      pointer(box, view, () => mark, set, () => locked || step === null);
      arrowKeys(box, move);
      const note = el('div.m5z-note', { 'aria-live': 'polite' });
      function paint() {
        box.innerHTML = M.line(Object.assign({}, view(), { mark: step === null ? null : mark, markClass: bad === 'at' ? 'is-bad' : 'is-mine' }));
        box.classList.toggle('is-off', step === null);
        chip.forEach((b, s) => { b.classList.toggle('is-sel', s === step); b.classList.toggle('is-bad', bad === 'step' && s === step); b.setAttribute('aria-pressed', s === step ? 'true' : 'false'); b.disabled = locked; });
        note.textContent = step === null ? 'Wähle zuerst, wie viel ein Abstand wert ist.' : `Ein Abstand ist ${fmt(step)} wert. Setze die Marke.`;
        go.disabled = locked || step === null || mark === null;
      }
      paint();
      return {
        view: el('div.m5z-view', chips, box, note),
        el: el('div.m5z-ctrl', el('div.m5z-row', ...nudgers(move)), go),
        reset(res) { bad = res.wrong[0] || ''; paint(); },
        lock(on) { locked = !!on; box.classList.toggle('is-locked', locked); paint(); },
        reveal() { step = Number(t.a.step); mark = t.target; bad = ''; paint(); box.classList.add('is-solution'); chip.get(step).classList.add('is-right'); },
        auto(given) {
          if (locked) return;
          const g = given === undefined ? G.types['m5z-teilung'].solution(t) : given;
          chip.get(Number(g.step)).click();
          set(Number(g.at));
          go.click();
        },
      };
    },
  });
})();
