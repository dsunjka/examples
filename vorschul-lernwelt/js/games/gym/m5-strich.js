/* ==========================================================================
   Station „Plus und Minus“ (M5.2, Klasse 5): Oberfläche der drei eigenen Aufgabentypen und Anmeldung beim Stationsrahmen.
   Erzeuger, Löser, Erklärungen und Prüflogik: m5-strich-tasks.js (muss vorher geladen sein). Aussehen: css/gym-m5-strich.css.

     strich-spalten  schriftlich rechnen: Ergebnis Spalte für Spalte von rechts (Merk-Zeile ist freie Notiz, wird nicht bewertet)
     strich-sprung   Rechenstrecke: selbst in Sprüngen zum Ergebnis (jeder richtige Weg gilt)
     strich-paare    geschickt rechnen: Paare mit glatter Summe bilden, dann das Ergebnis eintippen

   Vorlesen übernimmt der Rahmen (nur auf Antippen, Gerätestimme).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const S = G.strich;
  const Z = G.zahl;

  const F = (n) => Z.fmt(n);
  const signed = (n) => (n < 0 ? '−' : '+') + F(Math.abs(n));
  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const type = (name, widget) => G.type(name, Object.assign({ widget }, S.types[name]));

  /* ======================= schriftlich ======================= */
  type('strich-spalten', (t, api) => {
    const n = S.columnCount(t.op, t.nums);
    const digits = new Array(n).fill('');
    const notes = new Array(n).fill(0);
    const bad = new Set();
    let cur = 0, locked = false, solved = false;

    const calc = el('div.gs-calc' + (n > 8 ? '.is-wide' : ''), { role: 'group', 'aria-label': 'Rechnung in Spalten' });
    calc.style.gridTemplateColumns = `minmax(14px, 24px) repeat(${n}, minmax(0, 44px))`;
    const order = Array.from({ length: n }, (_, i) => n - 1 - i); // von links nach rechts: höchste Spalte zuerst
    const gap = (c) => (c % 3 === 0 && c > 0 ? '.is-group' : ''); // feine Trennung nach je drei Stellen
    const row = (sign, cell) => { calc.appendChild(el('span.gs-sign', sign)); order.forEach((c) => calc.appendChild(cell(c))); };
    row('', (c) => el('span.gs-h' + gap(c), S.SHORT[c]));
    const noteCells = [], resCells = [];
    row('', (c) => (noteCells[c] = el('span.gs-c.is-note' + gap(c), { 'data-note': String(c), on: { click: () => select(c) } })));
    t.nums.forEach((v, i) => {
      const s = String(v);
      row(i ? (t.op === '+' ? '+' : '−') : '', (c) => el('span.gs-c' + gap(c), s[s.length - 1 - c] || ''));
    });
    calc.appendChild(el('span.gs-rule', { 'aria-hidden': 'true' }));
    row('=', (c) => (resCells[c] = el('span.gs-c.is-ans' + gap(c), { 'data-col': String(c), on: { click: () => select(c) } })));

    const pad = el('div.gs-pad', { role: 'group', 'aria-label': 'Ziffern' });
    const keys = {};
    const key = (k, label, aria, cls) => {
      const b = button('.gy-key' + (cls || ''), label, () => press(k), { 'data-key': k, 'aria-label': aria || k });
      keys[k] = b;
      pad.appendChild(b);
    };
    ['7', '8', '9'].forEach((d) => key(d, d));
    key('back', '⌫', 'Löschen', '.is-back');
    ['4', '5', '6'].forEach((d) => key(d, d));
    key('left', '←', 'Eine Spalte nach links', '.is-sign');
    ['1', '2', '3'].forEach((d) => key(d, d));
    key('right', '→', 'Eine Spalte nach rechts', '.is-sign');
    key('0', '0');
    key('note', 'Merk', 'Merkzahl in dieser Spalte', '.is-mixed');
    key('ok', 'Fertig', 'Ergebnis abgeben', '.is-ok.gs-wide');

    function select(c) { if (locked) return; cur = c; paint(); }
    const text = () => order.map((c) => digits[c] || ' ').join('');
    function press(k) {
      if (locked) return;
      if (/^\d$/.test(k)) { digits[cur] = k; bad.delete(cur); cur = Math.min(n - 1, cur + 1); }
      else if (k === 'back') {
        if (!digits[cur] && cur > 0) cur--;
        digits[cur] = ''; bad.delete(cur);
      } else if (k === 'left') cur = Math.min(n - 1, cur + 1);
      else if (k === 'right') cur = Math.max(0, cur - 1);
      else if (k === 'note') notes[cur] = (notes[cur] + 1) % 4;
      else if (k === 'ok') { api.submit(text()); return; }
      paint();
    }
    function paint() {
      for (let c = 0; c < n; c++) {
        noteCells[c].textContent = notes[c] ? String(notes[c]) : '';
        const cell = resCells[c];
        cell.textContent = digits[c];
        cell.classList.toggle('is-cur', c === cur && !locked);
        cell.classList.toggle('is-bad', bad.has(c));
        cell.classList.toggle('is-right', solved);
        cell.setAttribute('aria-label', `Ergebnis, ${S.COLS[c]}: ${digits[c] || 'leer'}`);
      }
      Object.values(keys).forEach((b) => { b.disabled = locked; });
    }
    const onKey = (e) => {
      if (locked || e.ctrlKey || e.metaKey || e.altKey || !calc.isConnected || !calc.getClientRects().length) return;
      let k = null;
      if (/^\d$/.test(e.key)) k = e.key;
      else if (e.key === 'Backspace') k = 'back';
      else if (e.key === 'ArrowLeft') k = 'left';
      else if (e.key === 'ArrowRight') k = 'right';
      else if (e.key === 'Enter' && !(e.target && e.target.tagName === 'BUTTON' && !pad.contains(e.target))) k = 'ok';
      if (!k) return;
      e.preventDefault();
      press(k);
    };
    document.addEventListener('keydown', onKey);
    api.ctx.onCleanup(() => document.removeEventListener('keydown', onKey));
    paint();

    const put = (s) => { digits.fill(''); const x = String(s); for (let c = 0; c < Math.min(n, x.length); c++) digits[c] = x[x.length - 1 - c].trim(); bad.clear(); };
    return {
      view: el('div.gs-view', calc),
      el: pad,
      reset(res) { res.wrong.forEach((c) => { if (c < n) bad.add(c); }); cur = bad.size ? Math.min.apply(null, Array.from(bad)) : 0; paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { put(t.a); solved = true; paint(); },
      auto(given) { if (locked) return; put(given === undefined ? String(t.a) : given); paint(); keys.ok.click(); },
    };
  });

  /* ======================= Rechenstrecke ======================= */
  const MAX_JUMPS = 30;
  const arcSvg = (j, top) => {
    const back = j < 0;
    const box = el('span.gs-arc');
    const h = Math.abs(j) >= top ? 6 : 14;
    box.innerHTML = `<svg viewBox="0 0 60 34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M2 32 Q30 ${h * 2 - 30} 58 32" fill="none" stroke="#2f6fc2" stroke-width="3"/>`
      + `<path d="${back ? 'M2 32 l1 -12 l9 6 z' : 'M58 32 l-1 -12 l-9 6 z'}" fill="#2f6fc2"/></svg>`;
    return box;
  };
  type('strich-sprung', (t, api) => {
    const jumps = [];
    let locked = false, solved = false;
    const line = el('div.gs-line', { role: 'group', 'aria-label': 'Rechenstrecke', 'aria-live': 'polite' });
    const keys = el('div.gs-jumps', { role: 'group', 'aria-label': 'Sprünge' });
    keys.style.gridTemplateColumns = `repeat(${t.steps.length}, minmax(0, 1fr))`;
    const bs = new Map();
    // erst alle Sprünge nach links (groß → klein), dann nach rechts (klein → groß): beide Richtungen immer, unabhängig von der Aufgabe
    t.steps.map((s) => -s).concat(t.steps.slice().reverse()).forEach((j) => {
      const b = button('.gy-key.gs-jump' + (j < 0 ? '.is-left' : '.is-right'), signed(j), () => { if (locked || jumps.length >= MAX_JUMPS) return; jumps.push(j); paint(); }, { 'data-jump': String(j), 'aria-label': `${F(Math.abs(j))} nach ${j < 0 ? 'links' : 'rechts'} springen` });
      bs.set(j, b);
      keys.appendChild(b);
    });
    const back = button('.gy-tool.gs-back', '↶ Zurück', () => { if (locked || !jumps.length) return; jumps.pop(); paint(); }, { 'data-act': 'back' });
    const done = button('.gy-go', 'Fertig', () => { if (!locked && jumps.length) api.submit(jumps.slice()); }, { 'data-act': 'done' });
    // lange Zahlen kleiner, sonst ragen sie auf schmalen Bildschirmen über ihren Halt hinaus
    const halt = (n) => { const x = F(n); return el('span.gs-stop' + (x.length > 5 ? '.is-long' : ''), x); };
    function paint() {
      U.clear(line);
      let at = t.start;
      line.appendChild(el('span.gs-hop.is-start', el('span.gs-arc'), halt(at)));
      jumps.forEach((j) => {
        at += j;
        line.appendChild(el('span.gs-hop', el('span.gs-jlabel', signed(j)), arcSvg(j, t.steps[0]), halt(at)));
      });
      line.classList.toggle('is-back', jumps[0] < 0); // erster Sprung nach links: die Kette beginnt rechts, wie auf dem Zahlenstrahl
      line.classList.toggle('is-solution', solved);
      bs.forEach((b) => { b.disabled = locked || jumps.length >= MAX_JUMPS; });
      back.disabled = done.disabled = locked || !jumps.length;
    }
    paint();
    return {
      view: el('div.gs-view', line),
      el: el('div.gs-side', keys, el('div.gs-actions', back, done)),
      reset() { jumps.length = 0; paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { jumps.length = 0; S.greedy(t.delta, t.steps).forEach((j) => jumps.push(j)); solved = true; paint(); },
      auto(given) {
        if (locked) return;
        jumps.length = 0; paint();
        (given === undefined ? S.greedy(t.delta, t.steps) : given).forEach((j) => bs.get(Number(j)).click());
        done.click();
      },
    };
  });

  /* ======================= Paare ======================= */
  type('strich-paare', (t, api) => {
    const pairs = [];
    const bad = new Set();
    let first = -1, locked = false;
    const chips = el('div.gy-tiles.gs-chips', { role: 'group', 'aria-label': 'Zahlen' });
    const list = el('div.gs-pairs', { role: 'group', 'aria-label': 'Paare' });
    const label = (i) => signed(t.terms[i]);
    const bs = t.terms.map((v, i) => {
      const b = button('.gy-chipbtn', label(i), () => {
        if (locked || used(i)) return;
        if (first === i) first = -1;
        else if (first < 0) first = i;
        else { pairs.push([first, i]); first = -1; bad.clear(); }
        paint();
      }, { 'data-i': String(i) });
      chips.appendChild(b);
      return b;
    });
    const used = (i) => pairs.some((p) => p.includes(i));
    const pad = G.eingabe({
      fields: [{ label: 'Ergebnis', keys: ['minus'] }],
      onHint: api.hint,
      onSubmit: (vals) => {
        if (pairs.length * 2 !== t.terms.length) { api.hint('Bilde zuerst alle Paare: Tippe immer zwei Zahlen an.'); return; }
        api.submit({ pairs: pairs.map((p) => p.slice()), sum: vals[0] });
      },
    });
    api.ctx.onCleanup(() => pad.destroy());
    function paint() {
      bs.forEach((b, i) => {
        const u = used(i);
        b.classList.toggle('is-used', u);
        b.classList.toggle('is-sel', i === first);
        b.setAttribute('aria-pressed', i === first ? 'true' : 'false');
        b.disabled = locked || u;
      });
      U.clear(list);
      pairs.forEach((p, k) => list.appendChild(button('.gs-pair' + (bad.has(k) ? '.is-bad' : ''), S.pairText(t.terms[p[0]], t.terms[p[1]]),
        () => { if (locked) return; pairs.splice(k, 1); bad.clear(); paint(); }, { 'data-pair': String(k), disabled: locked, 'aria-label': `Paar ${label(p[0])} und ${label(p[1])} auflösen` })));
    }
    const set = (list2) => { pairs.length = 0; (list2 || []).forEach((p) => pairs.push(p.slice())); first = -1; bad.clear(); };
    paint();
    return {
      view: el('div.gs-view', chips, list),
      el: pad.el,
      reset(res) {
        if (res.code === 'paar') res.wrong.forEach((k) => bad.add(k));
        else pad.clear();
        paint();
      },
      lock(on) { locked = !!on; pad.lock(on); paint(); },
      reveal() { set(S.pairing(t.terms, t.round)); pad.set(0, String(t.a)); paint(); list.classList.add('is-solution'); },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? S.types['strich-paare'].solution(t) : given;
        set([]); paint();
        g.pairs.forEach((p) => p.forEach((i) => bs[i].click()));
        pad.set(0, g.sum);
        pad.press('ok');
      },
    };
  });

  /* ======================= Station ======================= */
  G.station({
    id: 'm5-strich',
    title: 'Plus und Minus',
    icon: '➕',
    grade: 5,
    parent: {
      skill: 'Addieren und Subtrahieren, ganze Zahlen (Klasse 5)',
      goal: 'Sicher plus und minus rechnen: im Kopf mit Sprüngen auf der Rechenstrecke, schriftlich (Abziehverfahren) auch über eine Million, mit negativen Zahlen und doppelten Vorzeichen, mit Klammern und Fachbegriffen, Gleichungen durch Umkehren, geschickt mit Rechengesetzen und mit Überschlag.',
      tip: 'Lassen Sie Ihr Kind den Weg laut erklären und am Ende die Probe machen (Umkehraufgabe oder Einsetzen). Bei Vorzeichen helfen Beispiele mit Temperaturen oder Stockwerken.',
    },
    card: {
      title: 'Plus und Minus',
      text: ['Hier übst du Addieren und Subtrahieren: auf der Rechenstrecke, schriftlich, mit negativen Zahlen, Klammern und Gleichungen.',
        'Bei Plus geht es auf der Rechenstrecke nach rechts, bei Minus nach links.'],
      example: ['47 + 38: 47 → 77 → 85', '−3 + 5 = 2'],
    },
    skills: S.skills,
  });
})();
