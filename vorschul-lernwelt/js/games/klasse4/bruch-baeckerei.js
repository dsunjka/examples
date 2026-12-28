/* ==========================================================================
   Spiel „Bruch-Bäckerei“ 🥐 (Mathe-Arena, Klasse 4): Brüche an Kuchen, Tafeln und Strahlen – zum Großteil ein Vorgriff auf die 6. Klasse.

   Eine ruhige Backstube: jede gelöste Aufgabe füllt ein Blech (eine Runde = acht Bleche), jede Antwort auf Anhieb legt ein Sternchen dazu.
   Sechs Fertigkeiten mit je acht Stufen (js/games/klasse4/brueche-tasks.js): Bruch sehen, Bruch färben, Brüche vergleichen, Bruchteile von
   Größen, Ganze und Teile, Bruchstrahl. Die Bilder sind SVG (js/games/klasse4/brueche-svg.js); alle Teile sind exakt gleich groß.
   Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben
   kommen „morgen“ wieder. Eine Runde hat 8 Aufgaben; zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Didaktik wie im Dojo, im Zeppelin und im Größen-Markt: nach dem ersten Fehler ein knapper Tipp „So geht’s“ (verrät die Lösung nicht) und ein
   zweiter Versuch, nach dem zweiten Fehler wird die Lösung gezeigt. Eingaben nur per Antippen (Auswahl, Teile färben, Marke auf dem Strahl,
   Vergleichszeichen, Ordnen) oder über den Zahlenblock. Brüche stehen gestapelt (Zähler, Bruchstrich, Nenner). Vorlesen: nur auf Tipp (Flo/🔊),
   Gerätestimme, keine Aufnahmen; Brüche werden als Wörter gesprochen („drei Viertel“).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const B = K.br;
  const SV = K.brsvg;
  const SVGNS = 'http://www.w3.org/2000/svg';

  K.registerSkills('bruch-baeckerei', B.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };

  /* ---------------- Brüche gestapelt setzen ---------------- */
  /** ein Bruch: Zähler über dem Bruchstrich, Nenner darunter (für Vorleser als Wort beschriftet) */
  function frac(a, b) {
    return el('span.bb-frac', { role: 'math', 'aria-label': SV.say(a, b) },
      el('span.bb-num', { 'aria-hidden': 'true' }, String(a)), el('span.bb-bar', { 'aria-hidden': 'true' }), el('span.bb-den', { 'aria-hidden': 'true' }, String(b)));
  }
  /** Text mit {a/b} → Knoten (Text und gestapelte Brüche) */
  function richNodes(text) {
    const out = [];
    const s = String(text);
    let pos = 0;
    SV.tokens(s).forEach((t) => {
      if (t.s > pos) out.push(document.createTextNode(s.slice(pos, t.s)));
      out.push(frac(t.a, t.b));
      pos = t.e;
    });
    if (pos < s.length) out.push(document.createTextNode(s.slice(pos)));
    return out;
  }
  const setRich = (node, text) => { U.clear(node); richNodes(text).forEach((n) => node.appendChild(n)); return node; };
  /** reiner Text zum Beschriften (aria-label): Brüche als Wörter */
  const labelOf = (text) => SV.spoken(text);

  const SAY = { '€': 'Euro', ct: 'Cent', km: 'Kilometer', m: 'Meter', cm: 'Zentimeter', kg: 'Kilogramm', g: 'Gramm', l: 'Liter', ml: 'Milliliter', h: 'Stunden', min: 'Minuten', s: 'Sekunden' };
  /** nach einem Bruch kleiner als 1 steht die Einheit im Singular: „eine halbe Stunde“, „ein Fünftel Stunde“ */
  const SING = { h: 'Stunde', min: 'Minute', s: 'Sekunde' };
  const TIMEW = { '1/2 h': 'eine halbe Stunde', '1/2 min': 'eine halbe Minute', '1/4 h': 'eine Viertelstunde', '3/4 h': 'eine Dreiviertelstunde' };
  const UNITRE = '(km|ml|cm|kg|min|ct|m|g|l|h|s|€)(?![A-Za-zÄÖÜäöüß])';
  /** Fürs Vorlesen: Brüche und Einheiten als Wörter. Ein Fragezeichen am Satzende bleibt (Satzmelodie); nur das Antwortfeld „?“ (steht nach einem Leerzeichen) wird zu „wie viel/wie viele“ */
  const spoken = (s) => SV.spoken(String(s).replace(new RegExp('\\{(\\d+)/(\\d+)\\} (h|min|s)(?![A-Za-zÄÖÜäöüß])', 'g'), (m, a, b, u) => TIMEW[a + '/' + b + ' ' + u] || SV.say(Number(a), Number(b)) + ' ' + SING[u]))
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1')
    .replace(new RegExp('(\\d)\\s?' + UNITRE, 'g'), (m, d, u) => d + ' ' + SAY[u])
    .replace(new RegExp('(Drittel|Viertel|Fünftel|Sechstel|Achtel|Zehntel|Hälften?|halb|halbe) (l|kg|m|h|min|€)(?![A-Za-zÄÖÜäöüß])', 'g'), (m, w, u) => w + ' ' + SAY[u])
    .replace(/ = \?(?= [A-ZÄÖÜ])/g, ' gleich wie viele').replace(/ = \?(?=\s|$|[.,])/g, ' gleich wie viel')
    .replace(/(^|\s)\?(?= [A-ZÄÖÜ])/g, '$1wie viele').replace(/(^|\s)\?(?=\s|$|[.,])/g, '$1wie viel')
    .replace(new RegExp('(wie viele?) ' + UNITRE, 'g'), (m, w, u) => w + ' ' + SAY[u])
    .replace(/ < /g, ' kleiner als ').replace(/ > /g, ' größer als ');
  K.brui = { spoken };

  const answerNode = (t) => {
    const span = el('span.bb-sol');
    let text;
    if (t.ui === 'cmp') text = `${t.cmp[0]} ${t.a} ${t.cmp[1]}`;
    else if (t.ui === 'sort') text = t.a.join(t.asc ? ' < ' : ' > ');
    else if (t.ui === 'choice') text = t.a;
    else text = t.show;
    return setRich(span, text);
  };
  const sig = (t) => t.q + '|' + JSON.stringify(t.p);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 12) recent.shift();
    return t;
  }

  /* ---------------- Backstube: Regal mit acht Blechen ---------------- */
  const TRAYS = ['🥐', '🥖', '🥨', '🧁', '🍰', '🍞', '🥧', '🍪'];
  function stall(ctx) {
    const R = ctx.round;
    const total = Math.max(1, ctx.total || 8);
    if (!R.stars) R.stars = [];
    const box = el('div.bb-stall', { 'aria-hidden': 'true' });
    box.appendChild(el('div.bb-awning'));
    const shelf = el('div.bb-shelf');
    const trays = [];
    for (let i = 0; i < total; i++) {
      const c = el('span.bb-tray' + (i < ctx.index ? '.is-full' : '') + (R.stars[i] ? '.is-star' : ''), U.emoji(TRAYS[i % TRAYS.length]));
      trays.push(c);
      shelf.appendChild(c);
    }
    box.appendChild(shelf);
    box.appendChild(el('span.bb-leg', `Blech ${Math.min(ctx.index + 1, total)} von ${total}`));
    return {
      el: box,
      /** nach einer gelösten Aufgabe: das Blech ist voll (mit Sternchen, wenn auf Anhieb richtig) */
      advance(first) {
        const c = trays[Math.min(ctx.index, total - 1)];
        c.classList.add('is-full');
        if (first) { c.classList.add('is-star'); R.stars[ctx.index] = 1; }
      },
    };
  }

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.bb-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Die Bäckerei wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      B.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was möchtest du trainieren?'));
      box.appendChild(mix);
      box.appendChild(grid);
      ctx.stage.classList.add('scroll');
      ctx.stage.appendChild(box);
      ctx.setInstruction('Wähle eine Fertigkeit oder „Gemischt“.');
      ctx.testSolve(() => mix.click());
      ctx.markTest(mix);
      function done(id) {
        if (!ctx.active) return;
        LT.sfx.play('pop');
        box.remove();
        ctx.stage.scrollTop = 0;
        resolve(id);
      }
    });
  }

  function feedback(host) {
    const fb = el('div.k4-fb', { role: 'status', 'aria-live': 'polite' });
    host.appendChild(fb);
    return {
      set(kind, ...kids) { fb.className = 'k4-fb' + (kind ? ' is-' + kind : ''); U.clear(fb); kids.forEach((k) => k && fb.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); },
      el: fb,
    };
  }
  const btn = (cls, content, on, attrs) => {
    const b = el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}));
    if (typeof content === 'string') setRich(b, content); else if (content) b.appendChild(content);
    return b;
  };

  /* ---------------- Bilder ---------------- */
  function picNode(pic, label) {
    const d = el('div.bb-pic.is-' + pic.s);
    d.innerHTML = SV.render(pic, { label: label || 'Bild zur Aufgabe' });
    if (pic.s === 'tafel' || pic.s === 'menge') { d.style.setProperty('--cols', String(pic.cols)); d.style.setProperty('--rows', String(pic.rows)); }
    return d;
  }
  function picsRow(pics) {
    const row = el('div.bb-pics' + (pics.length > 1 ? '.is-two' : ''));
    pics.forEach((p, i) => row.appendChild(picNode(p, pics.length > 1 ? `Bild ${i + 1} zur Aufgabe` : 'Bild zur Aufgabe')));
    return row;
  }
  function lineView(line) {
    const d = el('div.bb-linebox.is-read');
    d.innerHTML = SV.renderLine(line, { label: 'Bruchstrahl mit Pfeil' });
    return d;
  }

  /* ---------------- Antippen-Bausteine ---------------- */
  function sortWidget(t, onSubmit) {
    const n = t.items.length;
    const slots = new Array(n).fill(null);
    let locked = false;
    const row = el('div.bb-slots', { 'data-n': String(n) });
    row.style.setProperty('--n', String(n));
    const slotEls = slots.map((_, j) => {
      const b = btn('.bb-slot', '', () => free(j), { 'aria-label': `Platz ${j + 1}`, 'data-slot': String(j) });
      row.appendChild(b);
      return b;
    });
    const pool = el('div.bb-tiles');
    const tileEls = t.items.map((v, i) => {
      const b = btn('.bb-tile', v, () => put(i), { 'data-i': String(i), 'data-v': v, 'aria-label': labelOf(v) });
      pool.appendChild(b);
      return b;
    });
    const cap = el('div.bb-cap', el('span', t.asc ? 'kleinster' : 'größter'), el('span.bb-cap-line'), el('span', t.asc ? 'größter' : 'kleinster'));
    const go = btn('.bb-go', 'Fertig', () => { if (!locked && slots.every((x) => x !== null)) onSubmit(values()); }, { disabled: true, 'data-act': 'done' });
    const values = () => slots.map((i) => (i === null ? null : t.items[i]));
    function paint() {
      slotEls.forEach((b, j) => { const i = slots[j]; if (i === null) b.textContent = String(j + 1); else setRich(b, t.items[i]); b.classList.toggle('is-filled', i !== null); });
      tileEls.forEach((b, i) => { const used = slots.includes(i); b.classList.toggle('is-used', used); b.disabled = used || locked; });
      go.disabled = locked || !slots.every((x) => x !== null);
    }
    function put(i) { if (locked) return; const j = slots.indexOf(null); if (j < 0 || slots.includes(i)) return; slots[j] = i; paint(); }
    function free(j) { if (locked || slots[j] === null) return; slots[j] = null; paint(); }
    paint();
    const root = el('div.bb-sort', cap, row, pool, el('div.bb-actions', go));
    return {
      el: root,
      reset() { slots.fill(null); paint(); },
      lock(on) { locked = !!on; root.classList.toggle('is-locked', locked); paint(); },
      reveal() { t.a.forEach((v, j) => { slots[j] = t.items.indexOf(v); }); paint(); },
      auto() { t.a.forEach((v) => put(t.items.indexOf(v))); go.click(); },
    };
  }

  const SIGNS = [['<', 'kleiner'], ['=', 'gleich'], ['>', 'größer']];
  function cmpWidget(t, onSubmit) {
    let locked = false;
    const sym = el('span.bb-sym', { 'aria-hidden': 'true' }, '?');
    const col = (i) => {
      const c = el('div.bb-col');
      if (t.pics && t.pics[i]) c.appendChild(picNode(t.pics[i], `Bild ${i + 1}`));
      c.appendChild(setRich(el('span.bb-term', { 'aria-label': labelOf(t.cmp[i]) }), t.cmp[i]));
      return c;
    };
    const view = el('div.bb-cmpbox' + (t.pics && t.pics.length ? '.has-pics' : ''), col(0), sym, col(1));
    const bs = SIGNS.map(([s, w]) => btn('.bb-sign', el('b', s), () => { if (locked || b(s).disabled) return; sym.textContent = s; onSubmit(s); }, { 'data-sign': s, 'aria-label': `${w} als` }));
    bs.forEach((x, i) => x.appendChild(el('small', SIGNS[i][1])));
    const b = (s) => bs.find((x) => x.dataset.sign === s);
    const row = el('div.bb-signs', ...bs);
    return {
      view,
      el: row,
      reset() { sym.textContent = '?'; },
      out(s) { b(s).disabled = true; b(s).classList.add('is-out'); },
      lock(on) { locked = !!on; row.classList.toggle('is-locked', locked); },
      reveal() { sym.textContent = t.a; b(t.a).classList.add('is-right'); },
      auto() { b(t.a).click(); },
      mark: () => b(t.a).setAttribute('data-test-correct', '1'),
    };
  }

  /** Teile antippen und färben (Kuchen, Streifen, Tafel). Vorgefärbte Teile (lock) bleiben gesperrt. */
  function paintWidget(t, onSubmit) {
    const pic = t.pics[0];
    const n = SV.count(pic);
    const lock = new Set(pic.lock || []);
    const target = Number(t.a[0]);
    let locked = false;
    const state = new Set(lock);
    const box = el('div.bb-paint.is-' + pic.s, { role: 'group', 'aria-label': 'Teile antippen, um sie zu färben' });
    box.innerHTML = SV.render(pic, { label: 'Bild zum Färben' });
    if (pic.s === 'kreis' && pic.n >= 8) box.classList.add('is-fine'); // schmale Keile: größerer Kreis
    if (pic.s === 'tafel') { box.style.setProperty('--cols', String(pic.cols)); box.style.setProperty('--rows', String(pic.rows)); }
    const parts = Array.from(box.querySelectorAll('.bf-part'));
    const go = btn('.bb-go', 'Fertig', () => { if (!locked && free() > 0) onSubmit(Array.from(state).sort((x, y) => x - y)); }, { disabled: true, 'data-act': 'done' });
    const free = () => state.size - lock.size;
    function paint() {
      parts.forEach((p, i) => { const on = state.has(i); p.classList.toggle('on', on); p.classList.toggle('off', !on); });
      go.disabled = locked || free() < 1;
    }
    box.addEventListener('click', (e) => {
      const p = e.target && e.target.closest ? e.target.closest('.bf-part') : null;
      if (!p || locked) return;
      const i = Number(p.getAttribute('data-part'));
      if (lock.has(i)) return;
      if (state.has(i)) state.delete(i); else state.add(i);
      paint();
    });
    parts.forEach((p) => { if (lock.has(Number(p.getAttribute('data-part')))) p.classList.add('lock'); });
    paint();
    const root = el('div.bb-paintwrap', box, el('div.bb-actions', go));
    const solution = () => {
      const s = new Set(lock);
      for (let i = 0; i < n && s.size < target; i++) s.add(i);
      return s;
    };
    return {
      el: root,
      view: box,
      reset() { state.clear(); lock.forEach((i) => state.add(i)); paint(); },
      lock(on) { locked = !!on; root.classList.toggle('is-locked', locked); paint(); },
      reveal() { const s = solution(); state.clear(); s.forEach((i) => state.add(i)); paint(); root.classList.add('is-solution'); },
      auto() { solution().forEach((i) => { if (!state.has(i)) parts[i].dispatchEvent(new MouseEvent('click', { bubbles: true })); }); go.click(); },
    };
  }

  /** Marke auf dem Bruchstrahl setzen: Tippen rastet auf den nächsten Teilstrich ein, ◀ ▶ rücken um einen Strich, „Hier!“ bestätigt */
  function markWidget(t, onSubmit) {
    const N = t.line.span * t.line.n;
    const L = SV.LINE;
    let idx = null, locked = false;
    const box = el('div.bb-linebox.is-pos', { role: 'slider', tabindex: '0', 'aria-label': 'Bruchstrahl: Marke setzen', 'aria-valuemin': '0', 'aria-valuemax': String(N) });
    box.innerHTML = SV.renderLine(t.line, { label: 'Bruchstrahl' });
    const svg = box.querySelector('svg');
    const pin = document.createElementNS(SVGNS, 'g');
    pin.setAttribute('class', 'bf-mark');
    pin.setAttribute('visibility', 'hidden');
    const stem = document.createElementNS(SVGNS, 'line');
    stem.setAttribute('class', 'bf-mark-stem');
    stem.setAttribute('x1', '0'); stem.setAttribute('x2', '0'); stem.setAttribute('y1', String(L.y - 22)); stem.setAttribute('y2', String(L.y + 12));
    const dot = document.createElementNS(SVGNS, 'circle');
    dot.setAttribute('class', 'bf-mark-dot');
    dot.setAttribute('cx', '0'); dot.setAttribute('cy', String(L.y - 26)); dot.setAttribute('r', '8');
    pin.appendChild(stem); pin.appendChild(dot);
    svg.appendChild(pin);
    const go = btn('.bb-go', 'Hier!', () => { if (!locked && idx !== null) onSubmit(String(idx)); }, { disabled: true, 'data-act': 'done' });
    const setIdx = (i) => {
      idx = Math.max(0, Math.min(N, i));
      pin.setAttribute('visibility', 'visible');
      pin.setAttribute('transform', `translate(${SV.lineX(idx, N)} 0)`);
      box.setAttribute('aria-valuenow', String(idx));
      box.setAttribute('aria-valuetext', `Teilstrich ${idx} von ${N}`);
      go.disabled = locked;
    };
    const nudge = (d) => { if (!locked) setIdx(idx === null ? (d > 0 ? 0 : N) : idx + d); };
    const fromEvent = (e) => {
      const r = svg.getBoundingClientRect();
      const u = ((e.clientX - r.left) / Math.max(1, r.width)) * L.w;
      return Math.round(((u - L.x0) / (L.x1 - L.x0)) * N);
    };
    /* Ein Tippen setzt die Marke beim Loslassen; waagerechtes Ziehen bewegt sie sofort; senkrechtes Wischen gehört dem Scrollen (touch-action: pan-y). */
    let down = null;
    box.addEventListener('pointerdown', (e) => {
      if (locked || (e.button && e.button > 0)) return;
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false, moved: false };
      try { box.setPointerCapture(e.pointerId); } catch (err) { /* ältere Browser */ }
    });
    box.addEventListener('pointermove', (e) => {
      if (!down || locked || e.pointerId !== down.id) return;
      const dx = Math.abs(e.clientX - down.x), dy = Math.abs(e.clientY - down.y);
      if (!down.drag && dx >= 6 && dx > dy) down.drag = true;
      if (Math.max(dx, dy) >= 10) down.moved = true;
      if (down.drag) setIdx(fromEvent(e));
    });
    box.addEventListener('pointerup', (e) => {
      if (!down || e.pointerId !== down.id) return;
      const d = down; down = null;
      if (!locked && !d.drag && !d.moved) setIdx(fromEvent(e));
    });
    box.addEventListener('pointercancel', () => { down = null; });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); nudge(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); nudge(1); }
    });
    const left = btn('.bb-nudge', '◀', () => nudge(-1), { 'aria-label': 'Marke einen Strich nach links', 'data-act': 'left' });
    const right = btn('.bb-nudge', '▶', () => nudge(1), { 'aria-label': 'Marke einen Strich nach rechts', 'data-act': 'right' });
    const root = el('div.bb-markwrap', box, el('div.bb-actions.is-mark', left, go, right));
    return {
      el: root,
      get: () => idx,
      set: setIdx,
      reset() { idx = null; pin.setAttribute('visibility', 'hidden'); pin.classList.remove('is-solution'); go.disabled = true; },
      lock(on) { locked = !!on; root.classList.toggle('is-locked', locked); go.disabled = locked || idx === null; left.disabled = locked; right.disabled = locked; },
      reveal() { pin.classList.add('is-solution'); setIdx(Number(t.a[0])); go.disabled = true; },
      auto() { setIdx(Number(t.a[0])); go.click(); },
    };
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(B.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = B.build(skill, due.k, due.p); if (B.lint(t).length) t = null; else t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => B.gen(skill, K.level(skill)), R.recent, 4);
    const def = B.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.bb-wrap.is-' + t.ui + (t.k ? '.k-' + t.k : '') + (t.pics && t.pics.length ? '.has-pic' : '') + (t.line ? '.has-line' : ''));
    const st = stall(ctx);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    // Sachaufgaben: die Antwortzeile („Antwort: ? kg“) steht eigens unter dem Text
    let qText = t.q, ansLine = null;
    const am = t.ui === 'pad' ? /^(.*?)\s*(Antwort: .*)$/.exec(t.q) : null;
    if (am) { qText = am[1]; ansLine = am[2]; }
    if (t.ui === 'cmp') qText = 'Welches Zeichen passt zwischen den beiden Brüchen?';
    const plainLen = qText.replace(/\{\d+\/\d+\}/g, 'xx').length;
    const q = setRich(el('div.k4-q.bb-q' + (plainLen > 150 ? '.is-xlong' : plainLen > 70 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }), qText);
    q.setAttribute('aria-label', labelOf(qText));
    ctx.stage.classList.add('scroll');
    const fb = feedback(wrap);
    const main = el('div.bb-main', chip, q);
    if (ansLine) main.appendChild(setRich(el('div.bb-ans'), ansLine));
    if (t.note) main.appendChild(el('div.bb-note', t.note));
    if (t.line && t.ui === 'choice') main.appendChild(lineView(t.line));
    if (t.pics && t.pics.length && t.ui !== 'paint' && t.ui !== 'cmp') main.appendChild(picsRow(t.pics));
    const input = el('div.bb-in');
    wrap.appendChild(st.el);
    wrap.appendChild(main);
    ctx.instruct(spoken(t.q));

    let busy = false, resolveTask, widget = null;
    const finished = new Promise((r) => { resolveTask = r; });
    let reveal = () => {}, resetInput = () => {}, lockInput = () => {}, wrongAnswer = () => {};

    if (t.ui === 'pad') {
      const pad = K.keypad({ fields: t.fields, comma: false, onSubmit: (vals) => submit(vals) });
      ctx.onCleanup(() => pad.destroy());
      input.appendChild(pad.el);
      resetInput = () => pad.clear();
      lockInput = (on) => pad.lock(on);
      ctx.testSolve(() => { t.a.forEach((x, i) => pad.set(i, String(x))); pad.press('ok'); });
    } else if (t.ui === 'choice') {
      const long = t.opts.some((o) => o.length > 22);
      const list = el('div.bb-opts' + (long ? '.is-long' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        const b = btn('.bb-opt', o, () => pickOpt(o, b), { 'data-opt': o, 'aria-label': labelOf(o) });
        list.appendChild(b);
        return b;
      });
      const right = bs[t.opts.indexOf(t.a)];
      right.setAttribute('data-test-correct', '1');
      input.appendChild(list);
      // Bei nur zwei Antworten (Ja/Nein) bliebe nach dem ersten Fehler die richtige übrig: dann wird nichts durchgestrichen (sonst wäre der zweite Versuch geschenkt)
      const strike = t.opts.length > 2;
      const pickOpt = (o, b) => { if (busy || b.disabled) return; if (o !== t.a && strike) { b.classList.add('is-out'); b.disabled = true; } submit(o); };
      lockInput = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
      reveal = () => { bs.forEach((b) => { b.classList.remove('is-out'); b.disabled = true; }); right.classList.add('is-right'); };
      ctx.testSolve(() => right.click());
    } else if (t.ui === 'sort') {
      widget = sortWidget(t, (vals) => submit(vals));
      input.appendChild(widget.el);
      resetInput = () => widget.reset();
      lockInput = (on) => widget.lock(on);
      reveal = () => widget.reveal();
      ctx.testSolve(() => widget.auto());
    } else if (t.ui === 'paint') {
      widget = paintWidget(t, (vals) => submit(vals));
      main.appendChild(widget.el);
      resetInput = () => widget.reset();
      lockInput = (on) => widget.lock(on);
      reveal = () => widget.reveal();
      ctx.testSolve(() => widget.auto());
    } else if (t.ui === 'mark') {
      widget = markWidget(t, (v) => submit(v));
      main.appendChild(widget.el);
      resetInput = () => widget.reset();
      lockInput = (on) => widget.lock(on);
      reveal = () => widget.reveal();
      ctx.testSolve(() => widget.auto());
    } else { // cmp
      widget = cmpWidget(t, (s) => submit(s));
      main.appendChild(widget.view);
      input.appendChild(widget.el);
      widget.mark();
      resetInput = () => widget.reset();
      lockInput = (on) => widget.lock(on);
      reveal = () => widget.reveal();
      wrongAnswer = (s) => widget.out(s);
      ctx.testSolve(() => widget.auto());
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0; // eine gescrollte Auswahl oder Vor-Aufgabe darf die neue Aufgabe nicht verschieben
    K.settle(input); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    async function submit(given) {
      if (busy || !ctx.active) return;
      busy = true;
      const ok = B.check(t, given);
      if (ok) {
        lockInput(true);
        fb.set('ok', 'Richtig!');
        st.advance(ctx.wrongCount === 0);
        await ctx.correct(q, { praise: false, say: '' });
        resolveTask();
        return;
      }
      wrongAnswer(given);
      const n = await ctx.wrong(q, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint'); // Tipp da: die Fertigkeits-Zeile weicht (Platz auf kleinen Bildschirmen)
        fb.set('tip', el('b', 'So geht’s: '), t.tip);
        resetInput();
        // Der Tipp schiebt die Bedienelemente nach unten: ein schneller zweiter Tipp (Doppeltippen) soll nicht auf einer anderen Antwort landen
        ctx.timeout(() => { busy = false; }, 500);
        return;
      }
      lockInput(true);
      wrap.classList.add('is-hint', 'is-miss');
      reveal();
      fb.set('miss', el('b', 'Die Lösung: '), answerNode(t), el('br'), t.tip);
      const next = el('button.k4-next', { type: 'button', on: { click: () => resolveTask() } }, 'Weiter');
      input.appendChild(next);
      ctx.testSolve(() => next.click());
      ctx.markTest(next);
      next.focus({ preventScroll: true });
    }

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, { k: t.k, p: t.p, review: !!t.review });
    ctx.track(skill, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'bruch-baeckerei',
    area: 'mathe4',
    title: 'Bruch-Bäckerei',
    icon: '🥐',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: B.ids,
    parent: {
      skill: 'Brüche an Bildern, Größen und dem Bruchstrahl: Hälfte, Viertel, Dreiviertel (Lehrplan Klasse 4), dazu als Vorgriff auf die 6. Klasse Drittel bis Zehntel, Zähler und Nenner, Brüche färben, vergleichen und ordnen, Bruchteile von Mengen, das Ganze aus Teilen und der Bruchstrahl',
      goal: 'Was der LehrplanPLUS Bayern in Klasse 4 verlangt: die einfachen Bruchzahlen ½, ¼ und ¾ im Zusammenhang mit Größen nutzen (½ l = 500 ml, ¼ h = 15 min, ¾ kg = 750 g) – das sind die ersten Stufen der Fertigkeiten „Bruch sehen“, „Bruch färben“ und „Bruchteile von Größen“. Deshalb beginnt jede Fertigkeit auf Stufe 2 (höchstens auf Stufe 3, wenn Ihr Kind in anderen Spielen schon weiter ist) und steigt nur mit dem Können. Alles darüber hinaus ist ausdrücklich ein Vorgriff: Zähler, Nenner, Bruchstrich und die Bruchnamen Drittel bis Zehntel, Brüche an gleich großen Teilen erkennen und färben (Kuchen, Streifen, Tafel), Brüche vergleichen (gleicher Nenner, gleicher Zähler, mit der Hälfte, gleich viel am Bild) und ordnen, Bruchteile von Mengen und Größen, das Ganze zum Bruchteil, Rest, Ganze und Teile (7/4 = 1 Ganzes und 3 Viertel) sowie der Bruchstrahl von 0 bis 1 und 0 bis 2. Im Gymnasium beginnt diese Bruchrechnung erst in der 6. Klasse; dort werden Erweitern, Kürzen und das Rechnen mit Brüchen eingeführt. Das Spiel übt diese nicht: Es kommen keine Rechenregeln, keine Addition und Subtraktion von Brüchen und keine Dezimalzahlen oder Prozente vor. Alle Teile in den Bildern sind exakt gleich groß; nur in der Aufgabenart „Gleich groß?“ sind sie es bewusst nicht. Die Schwierigkeit passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät.',
      levels: Array.from({ length: 8 }, (_, i) => `Stufe ${i + 1}: ` + B.SKILLS.map((s) => `${s.title} – ${s.levels[i]}`).join(' | ')),
      tip: 'Kuchen, Pizza und Schokolade eignen sich zum Üben: Teilen Sie gemeinsam in gleich große Stücke und fragen Sie „Welcher Teil ist das?“. Merkhilfe: Der Nenner nennt die Teile (in wie viele gleich große Stücke das Ganze geteilt ist), der Zähler zählt sie (wie viele Stücke gemeint sind). Bei gleichem Nenner ist der Bruch mit dem größeren Zähler größer; bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer (ein Viertel ist mehr als ein Achtel). Für Größen: ½ l = 500 ml, ¼ h = 15 min, ¾ kg = 750 g.',
    },
    task,
  });
})();
