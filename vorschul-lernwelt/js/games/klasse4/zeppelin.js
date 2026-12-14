/* ==========================================================================
   Spiel „Zahlen-Zeppelin“ 🎈 (Mathe-Arena, Klasse 4): Zahlen bis 1 000 000 kennenlernen und sicher handhaben.

   Ein ruhiges Luftschiff fährt über eine Landschaft: jede Aufgabe bringt es ein Stück weiter (eine Runde = eine Etappe), jede Antwort
   auf Anhieb lässt es ein wenig steigen. Fünf Fertigkeiten mit je acht Stufen (js/games/klasse4/zeppelin-tasks.js):
     Zahlenstrahl (Marke ziehen/antippen, Pfeil ablesen), Zahlwörter (Auswahl und Zahlenblock), Ordnen und vergleichen (Antippen),
     Nachbarn und Folgen (Zahlenblock), Stellenwerttafel (Tafel lesen, Karten antippen, Bündeln).
   Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben
   kommen „morgen“ wieder. Eine Runde hat 8 Aufgaben; zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Didaktik wie im Dojo: nach dem ersten Fehler ein knapper Tipp „So geht’s“ (verrät die Lösung nicht) und ein zweiter Versuch, nach dem
   zweiten Fehler wird die Lösung gezeigt. Alle Eingaben gehen per Antippen oder über den Zahlenblock (keine Tastatur nötig); die
   Zahlenstrahl-Marke ist ein 44-px-Griff in einer großen Touchfläche (Antippen irgendwo auf dem Strahl setzt sie, Ziehen verschiebt sie,
   ◀ ▶ stellen auf den Teilstrich genau). Vorlesen: nur auf Tipp (Flo/🔊), Gerätestimme, keine Aufnahmen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const Z = K.zep;
  const D = K.dojo;
  const nf = K.fmt;

  K.registerSkills('zahlen-zeppelin', Z.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  /** Lange Zahlwörter bekommen Trennstellen (<wbr>) nach „hundert“, „tausend“ und „…und“, damit sie nicht mitten im Wort umbrechen (der Text bleibt gleich). */
  function breakable(text, showSpaces) {
    const kids = [];
    String(text).split(/(\s+)/).forEach((w) => {
      // Bei Zahlwörtern ist ein Leerzeichen der Fehler, den man erkennen muss: es bekommt ein sichtbares Zeichen („␣“), damit es sich
      // von einem Zeilenumbruch mitten im Wort unterscheidet.
      if (showSpaces && /^\s+$/.test(w)) { kids.push(el('span.zp-sp', { 'aria-hidden': 'true' }, ' ')); return; }
      if (w.length < 14 || !/^[a-zäöüß]+$/i.test(w)) { kids.push(document.createTextNode(w)); return; }
      const parts = w.replace(/(hundert|tausend)(?=[a-zäöüß])/gi, '$1|').replace(/((?:ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)und)(?=[a-zäöüß])/gi, '$1|').split('|');
      parts.forEach((part, i) => { if (i) kids.push(document.createElement('wbr')); kids.push(document.createTextNode(part)); });
    });
    return kids;
  }
  /** Fürs Vorlesen: Tausenderpunkte weg („243.117“ → „243117“), Zeichen als Wörter. */
  const spoken = (s) => String(s).replace(/(\d)\.(?=\d{3}\b)/g, '$1').replace(/ · /g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/ − /g, ' minus ').replace(/□/g, 'wie viel');
  const answerText = (t) => {
    if (t.ui === 'sort') return t.a.map(nf).join(t.p.d === 0 ? ' < ' : ' > ');
    if (t.ui === 'cmp') return `${nf(D.evalExpr(t.p.l))} ${t.a} ${nf(D.evalExpr(t.p.r))}`;
    if (t.ui === 'chips') return t.a.join(', ');
    if (t.ui === 'choice') return t.wordy ? t.a : nf(t.a);
    if (Array.isArray(t.a)) return t.a.map(nf).join(' und ');
    return nf(t.a);
  };
  /** Aufgabe nicht direkt wiederholen (gleiche Frage mit gleichen Parametern) */
  const sig = (t) => t.q + '|' + JSON.stringify(t.p);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 12) recent.shift();
    return t;
  }

  /* ---------------- Himmel: das Luftschiff fährt über die Landschaft ---------------- */
  const ZEP_SVG = '<svg viewBox="0 0 72 30" focusable="false" aria-hidden="true"><ellipse cx="38" cy="13" rx="29" ry="10.5" class="zp-hull"/>'
    + '<path d="M16 8 L7 3 L8 13 L7 23 L16 18 Z" class="zp-fin"/><path d="M24 3.2 C21 8 21 18 24 22.8" class="zp-band"/><path d="M50 3.2 C53 8 53 18 50 22.8" class="zp-band"/>'
    + '<rect x="30" y="23" width="16" height="5" rx="2.4" class="zp-gon"/><circle cx="66" cy="13" r="1.8" class="zp-prop"/></svg>';
  const HILLS_SVG = '<svg viewBox="0 0 300 40" preserveAspectRatio="none" focusable="false" aria-hidden="true">'
    + '<path d="M0 40 L0 28 C30 14 60 24 90 20 C120 16 150 30 190 22 C230 14 265 26 300 18 L300 40 Z" class="zp-hill-b"/>'
    + '<path d="M0 40 L0 33 C40 26 70 34 110 30 C150 26 190 36 230 31 C260 28 280 33 300 30 L300 40 Z" class="zp-hill-f"/></svg>';
  function sky(ctx) {
    const R = ctx.round;
    const total = Math.max(1, ctx.total || 8);
    const pct = (i) => 12 + (Math.min(i, total) / total) * 76; // Luftschiff bleibt ganz im Himmel (Rand: halbe Breite)
    const alt = (n) => Math.min(46, 16 + n * 4.5);
    const ship = el('span.zp-ship');
    ship.innerHTML = ZEP_SVG;
    ship.style.left = pct(ctx.index) + '%';
    ship.style.bottom = alt(R.alt || 0) + '%';
    const box = el('div.zp-sky', { 'aria-hidden': 'true' });
    box.innerHTML = HILLS_SVG;
    box.appendChild(el('span.zp-cloud.c1'));
    box.appendChild(el('span.zp-cloud.c2'));
    box.appendChild(ship);
    box.appendChild(el('span.zp-leg', `Etappe ${Math.min(ctx.index + 1, total)} von ${total}`));
    return {
      el: box,
      /** nach einer gelösten Aufgabe: ein Stück weiter (und höher, wenn auf Anhieb richtig) */
      advance(first) {
        if (first) R.alt = (R.alt || 0) + 1;
        ship.style.left = pct(ctx.index + 1) + '%';
        ship.style.bottom = alt(R.alt || 0) + '%';
      },
    };
  }

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.zp-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Der Zeppelin wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      Z.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was möchtest du trainieren?'));
      box.appendChild(mix);
      box.appendChild(grid);
      ctx.stage.classList.add('scroll'); // niedrige Bildschirme: die Auswahl scrollt, nichts wird oben abgeschnitten
      ctx.stage.appendChild(box);
      ctx.setInstruction('Wähle eine Fertigkeit oder „Gemischt“.');
      ctx.testSolve(() => mix.click());
      ctx.markTest(mix);
      function done(id) {
        if (!ctx.active) return;
        LT.sfx.play('pop');
        box.remove();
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
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);

  /* ---------------- Zahlenstrahl ----------------
     sc = [lo, step, lab]: 10 Schritte; Teilstriche bei lo + i·step, beschriftet sind die Enden und jeder lab-te Teilstrich.
     interactive: Marke setzen (Antippen irgendwo auf dem Strahl, Ziehen; rastet auf den nächsten Teilstrich ein, ± ½ Schritt).
     arrowAt: Pfeil auf Teilstrich i (Ablesen). touch-action: pan-y – waagerechtes Ziehen gehört dem Strahl, senkrechtes dem Scrollen. */
  function numberLine(sc, o = {}) {
    const [lo, step, lab] = sc;
    const N = Z.SC_N;
    const value = (i) => lo + step * i;
    const root = el('div.zp-line' + (o.interactive ? '.is-pos' : '.is-arrow'), { 'data-lo': String(lo), 'data-step': String(step) });
    if (o.interactive) { root.setAttribute('role', 'slider'); root.setAttribute('aria-label', 'Zahlenstrahl: Marke setzen'); root.setAttribute('aria-valuemin', String(lo)); root.setAttribute('aria-valuemax', String(value(N))); root.tabIndex = 0; }
    else root.setAttribute('role', 'img');
    const track = el('div.zp-track');
    track.appendChild(el('div.zp-base'));
    for (let i = 0; i <= N; i++) {
      const major = i % lab === 0;
      track.appendChild(el('i.zp-tick' + (major ? '.is-major' : ''), { style: { left: i * 10 + '%' }, 'data-i': String(i) }));
      if (major) track.appendChild(el('span.zp-lab', { style: { left: i * 10 + '%' }, 'data-i': String(i) }, nf(value(i))));
    }
    root.appendChild(track);
    let idx = null, locked = false, dragging = false;
    const mark = el('div.zp-mark', { hidden: true, 'aria-hidden': 'true' }, el('span.zp-pin'));
    track.appendChild(mark);
    function setIdx(i) {
      idx = Math.max(0, Math.min(N, i));
      mark.hidden = false;
      mark.style.left = idx * 10 + '%';
      root.setAttribute('aria-valuenow', String(value(idx)));
      root.setAttribute('aria-valuetext', nf(value(idx)));
      if (o.onChange) o.onChange(idx);
    }
    if (o.arrowAt != null) {
      const ar = el('div.zp-arrow', { style: { left: o.arrowAt * 10 + '%' }, 'data-i': String(o.arrowAt) }, el('span.zp-arrow-q', '?'), el('span.zp-arrow-head'));
      track.appendChild(ar);
    }
    const fromEvent = (e) => { const r = track.getBoundingClientRect(); return Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * N); };
    if (o.interactive) {
      /* Ein Tippen setzt die Marke erst beim Loslassen; Ziehen (waagerecht ≥ 6 px) bewegt sie sofort. Wer nur senkrecht wischt, um die Bühne zu scrollen
         (touch-action: pan-y), stellt die Marke nicht um: der Browser sendet dann pointercancel, und es wurde nichts gesetzt. */
      let down = null;
      root.addEventListener('pointerdown', (e) => {
        if (locked || (e.button && e.button > 0)) return;
        down = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
        try { root.setPointerCapture(e.pointerId); } catch (err) { /* ältere Browser */ }
      });
      root.addEventListener('pointermove', (e) => {
        if (!down || locked || e.pointerId !== down.id) return;
        const dx = Math.abs(e.clientX - down.x), dy = Math.abs(e.clientY - down.y);
        if (!down.drag && dx >= 6 && dx > dy) down.drag = true;
        if (Math.max(dx, dy) >= 10) down.moved = true;
        if (down.drag) setIdx(fromEvent(e));
      });
      root.addEventListener('pointerup', (e) => {
        if (!down || e.pointerId !== down.id) return;
        const d = down; down = null;
        if (!locked && !d.drag && !d.moved) setIdx(fromEvent(e)); // nur ein richtiges Tippen setzt die Marke, kein Wischen
      });
      root.addEventListener('pointercancel', () => { down = null; });
      root.addEventListener('keydown', (e) => {
        if (locked) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); setIdx(idx == null ? 0 : idx - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); setIdx(idx == null ? 0 : idx + 1); }
      });
    }
    /* Beschriftungen: stehen sie zu eng (kleines Querformat, Zahlenblock neben dem Strahl), werden nur noch Anfang, Mitte und Ende beschriftet;
       beim Ablesen steht unter dem Pfeil nie eine Zahl (sonst wäre es nur Abschreiben). */
    const labs = Array.from(track.querySelectorAll('.zp-lab'));
    function layoutLabels() {
      if (!root.offsetWidth) return;
      labs.forEach((l) => { l.hidden = false; });
      if (o.arrowAt != null) labs.forEach((l) => { if (Number(l.dataset.i) === o.arrowAt) l.hidden = true; });
      const overlap = () => { const rs = labs.filter((l) => !l.hidden).map((l) => l.getBoundingClientRect()).sort((a, b) => a.left - b.left); return rs.some((r, k) => k && r.left < rs[k - 1].right + 4); };
      if (labs.length && overlap()) {
        // zu eng: nur beide Enden und die Beschriftung nahe der Mitte bleiben (immer ≥ 3, auch bei Beschriftung an jedem 2. Strich); die unter dem Pfeil bleibt verborgen
        const idx = labs.map((l) => Number(l.dataset.i)).filter((i) => i !== o.arrowAt).sort((x, y) => x - y);
        const keep = new Set([idx[0], idx[idx.length - 1]]);
        const mid = idx.filter((i) => !keep.has(i)).sort((x, y) => Math.abs(x - N / 2) - Math.abs(y - N / 2))[0];
        if (mid !== undefined) keep.add(mid);
        labs.forEach((l) => { l.hidden = !keep.has(Number(l.dataset.i)); });
      }
    }
    root.layoutLabels = layoutLabels;
    if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => layoutLabels()); ro.observe(root); }
    else requestAnimationFrame(layoutLabels);
    return {
      el: root,
      get: () => idx,
      value: () => (idx == null ? null : value(idx)),
      set: setIdx,
      nudge(d) { if (!locked) setIdx(idx == null ? (d > 0 ? 0 : N) : idx + d); },
      lock(on) { locked = !!on; root.classList.toggle('is-locked', locked); },
      solution(i) { mark.classList.add('is-solution'); setIdx(i); },
      clearMark() { idx = null; mark.hidden = true; mark.classList.remove('is-solution'); if (o.onChange) o.onChange(null); },
    };
  }

  /* ---------------- Antippen-Bausteine ---------------- */
  function sortWidget(t, onSubmit) {
    const n = t.items.length;
    const slots = new Array(n).fill(null);
    const row = el('div.zp-slots', { 'data-n': String(n) });
    row.style.setProperty('--n', String(n));
    const slotEls = slots.map((_, j) => {
      const b = btn('.zp-slot', '', () => free(j), { 'aria-label': `Platz ${j + 1}`, 'data-slot': String(j) });
      row.appendChild(b);
      return b;
    });
    const pool = el('div.zp-tiles');
    const tileEls = t.items.map((v, i) => {
      const b = btn('.zp-tile', nf(v), () => put(i), { 'data-i': String(i), 'data-v': String(v) });
      pool.appendChild(b);
      return b;
    });
    const cap = el('div.zp-cap', el('span', t.p.d === 0 ? 'kleinste' : 'größte'), el('span.zp-cap-line'), el('span', t.p.d === 0 ? 'größte' : 'kleinste'));
    const go = btn('.zp-go', 'Fertig', () => { if (!locked && slots.every((x) => x !== null)) onSubmit(values()); }, { disabled: true, 'data-act': 'done' });
    let locked = false;
    const values = () => slots.map((i) => (i === null ? null : t.items[i]));
    function paint() {
      slotEls.forEach((b, j) => { const i = slots[j]; b.textContent = i === null ? String(j + 1) : nf(t.items[i]); b.classList.toggle('is-filled', i !== null); });
      tileEls.forEach((b, i) => { const used = slots.includes(i); b.classList.toggle('is-used', used); b.disabled = used || locked; });
      go.disabled = locked || !slots.every((x) => x !== null);
    }
    function put(i) { if (locked) return; const j = slots.indexOf(null); if (j < 0 || slots.includes(i)) return; slots[j] = i; paint(); }
    function free(j) { if (locked || slots[j] === null) return; slots[j] = null; paint(); }
    paint();
    const root = el('div.zp-sort', cap, row, pool, el('div.zp-actions', go));
    return {
      el: root,
      values,
      reset() { slots.fill(null); paint(); },
      lock(on) { locked = !!on; root.classList.toggle('is-locked', locked); paint(); },
      reveal() { t.a.forEach((v, j) => { slots[j] = t.items.indexOf(v); }); paint(); },
      auto() { t.a.forEach((v) => put(t.items.indexOf(v))); go.click(); },
      mark: () => t.a.forEach((v) => tileEls[t.items.indexOf(v)].setAttribute('data-test-correct', '1')),
    };
  }
  function chipsWidget(t, onSubmit) {
    const picked = new Set();
    let locked = false;
    const pool = el('div.zp-chips');
    const chipEls = t.chips.map((c) => {
      const b = btn('.zp-chip', c, () => { if (locked) return; if (picked.has(c)) picked.delete(c); else picked.add(c); paint(); }, { 'data-chip': c, 'aria-pressed': 'false' });
      pool.appendChild(b);
      return b;
    });
    const go = btn('.zp-go', 'Fertig', () => { if (!locked && picked.size) onSubmit(Array.from(picked)); }, { disabled: true, 'data-act': 'done' });
    function paint() {
      chipEls.forEach((b) => { const on = picked.has(b.dataset.chip); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.disabled = locked; });
      go.disabled = locked || !picked.size;
    }
    paint();
    const root = el('div.zp-chipbox', pool, el('div.zp-actions', go));
    return {
      el: root,
      reset() { picked.clear(); paint(); },
      lock(on) { locked = !!on; root.classList.toggle('is-locked', locked); paint(); },
      reveal() { picked.clear(); t.a.forEach((c) => picked.add(c)); paint(); chipEls.forEach((b) => b.classList.toggle('is-right', t.a.includes(b.dataset.chip))); },
      auto() { t.a.forEach((c) => chipEls.find((b) => b.dataset.chip === c).click()); go.click(); },
      mark: () => t.a.forEach((c) => chipEls.find((b) => b.dataset.chip === c).setAttribute('data-test-correct', '1')),
    };
  }
  const SIGNS = [['<', 'kleiner'], ['=', 'gleich'], ['>', 'größer']];
  function cmpWidget(t, onSubmit) {
    let locked = false;
    const sym = el('span.zp-sym', { 'aria-hidden': 'true' }, '?');
    const view = el('div.zp-cmpbox', el('span.zp-term', ...breakable(t.cmp[0])), sym, el('span.zp-term', ...breakable(t.cmp[1])));
    const bs = SIGNS.map(([s, w]) => btn('.zp-sign', el('b', s), () => { if (locked || b(s).disabled) return; sym.textContent = s; onSubmit(s); },
      { 'data-sign': s, 'aria-label': `${w} als` }));
    bs.forEach((x, i) => x.appendChild(el('small', SIGNS[i][1])));
    const b = (s) => bs.find((x) => x.dataset.sign === s);
    const row = el('div.zp-signs', ...bs);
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
  /** Stellenwerttafel (nur Anzeige): Spalten HT ZT T H Z E, leere Felder bleiben leer */
  function tafelView(tab) {
    const t = el('div.zp-tafel', { role: 'table', 'aria-label': 'Stellenwerttafel' });
    t.style.setProperty('--cols', String(tab.cols.length));
    const head = el('div.zp-trow.is-head', { role: 'row' });
    tab.cols.forEach((c) => head.appendChild(el('span.zp-tcell', { role: 'columnheader' }, c)));
    const body = el('div.zp-trow', { role: 'row' });
    tab.cells.forEach((c) => body.appendChild(el('span.zp-tcell' + (c === '' ? '.is-empty' : ''), { role: 'cell' }, c === '' ? ' ' : c)));
    t.appendChild(head);
    t.appendChild(body);
    return t;
  }
  /** Zahlenfolge als Kästchen; die Lücken sind hervorgehoben */
  function seqView(seq) {
    const w = el('div.zp-seq', { role: 'list', 'aria-label': 'Zahlenfolge' });
    seq.forEach((x) => w.appendChild(el('span.zp-term' + (x === null ? '.is-gap' : ''), { role: 'listitem' }, x === null ? '□' : nf(x))));
    return w;
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; R.alt = 0; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(Z.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = Z.build(skill, due.k, due.p); t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => Z.gen(skill, K.level(skill)), R.recent, 4);
    const def = Z.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.zp-wrap.is-' + t.ui);
    const sk = sky(ctx);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const q = el('div.k4-q.zp-q' + (t.q.length > 70 ? '.is-xlong' : t.q.length > 40 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, ...breakable(t.q));
    ctx.stage.classList.add('scroll'); // lange Fragen und Tipps: der Rahmen scrollt, nichts wird abgeschnitten
    const fb = feedback(wrap);
    const main = el('div.zp-main', chip, q);
    const input = el('div.zp-in');
    wrap.appendChild(sk.el);
    wrap.appendChild(main);
    ctx.instruct(spoken(t.speak || t.q));

    let busy = false, resolveTask, widget = null;
    const finished = new Promise((r) => { resolveTask = r; });

    /* --- Bedienung je Art --- */
    let reveal = () => {}, resetInput = () => {}, lockInput = () => {}, wrongAnswer = () => {};
    if (t.ui === 'pad') {
      if (t.seq) main.appendChild(seqView(t.seq));
      if (t.tab) main.appendChild(tafelView(t.tab));
      let line = null;
      if (t.arrow) { line = numberLine(t.sc, { arrowAt: t.ti }); main.appendChild(line.el); }
      const nums = Array.isArray(t.a);
      const pad = K.keypad({ fields: t.fields, onSubmit: (vals) => submit(vals.map((v) => Number(v))) });
      ctx.onCleanup(() => pad.destroy());
      input.appendChild(pad.el);
      resetInput = () => pad.clear();
      lockInput = (on) => pad.lock(on);
      ctx.testSolve(() => { (nums ? t.a : [t.a]).forEach((x, i) => pad.set(i, String(x))); pad.press('ok'); });
      if (line) reveal = () => {};
    } else if (t.ui === 'choice') {
      if (t.arrow) main.appendChild(numberLine(t.sc, { arrowAt: t.ti }).el);
      const list = el('div.zp-opts' + (t.wordy ? '.is-words' : '.is-nums'), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        const b = btn('.zp-opt', t.wordy ? el('span', ...breakable(o, true)) : nf(o), () => pickOpt(o, b), { 'data-opt': String(o) });
        list.appendChild(b);
        return b;
      });
      const right = bs[t.opts.indexOf(t.a)];
      right.setAttribute('data-test-correct', '1');
      input.appendChild(list);
      const pickOpt = (o, b) => { if (busy || b.disabled) return; if (o === t.a) { submit(o); } else { b.classList.add('is-out'); b.disabled = true; submit(o); } };
      lockInput = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
      reveal = () => { bs.forEach((b) => { b.classList.remove('is-out'); b.disabled = true; }); right.classList.add('is-right'); };
      ctx.testSolve(() => right.click());
    } else if (t.ui === 'line') {
      const upd = (i) => { go.disabled = i == null; left.disabled = right.disabled = false; };
      const line = numberLine(t.sc, { interactive: true, onChange: upd });
      widget = line;
      const go = btn('.zp-go', 'Hier!', () => { if (!busy && line.get() != null) submit(line.value()); }, { disabled: true, 'data-act': 'done' });
      const left = btn('.zp-nudge', '◀', () => line.nudge(-1), { 'aria-label': 'Marke einen Teilstrich nach links', 'data-dir': '-1' });
      const right = btn('.zp-nudge', '▶', () => line.nudge(1), { 'aria-label': 'Marke einen Teilstrich nach rechts', 'data-dir': '1' });
      main.appendChild(line.el);
      input.appendChild(el('div.zp-actions.is-line', left, go, right));
      main.appendChild(el('div.zp-hint', 'Tippe auf den Strahl oder ziehe die Marke. Mit ◀ ▶ stellst du genau auf einen Teilstrich.'));
      lockInput = (on) => { line.lock(on); go.disabled = !!on || line.get() == null; left.disabled = right.disabled = !!on; };
      resetInput = () => { /* die Marke bleibt stehen: nur nachstellen */ };
      reveal = () => { line.solution(t.ti); };
      ctx.testSolve(() => { line.set(t.ti); go.click(); }); // keine Markierung: ein Tippen allein reicht hier nicht, der Test-Löser setzt und bestätigt
    } else if (t.ui === 'sort') {
      widget = sortWidget(t, (vals) => submit(vals));
      input.appendChild(widget.el);
      resetInput = () => widget.reset();
      lockInput = (on) => widget.lock(on);
      reveal = () => widget.reveal();
      ctx.testSolve(() => widget.auto());
    } else if (t.ui === 'cmp') {
      widget = cmpWidget(t, (s) => submit(s));
      main.appendChild(widget.view);
      input.appendChild(widget.el);
      widget.mark();
      resetInput = () => widget.reset();
      lockInput = (on) => widget.lock(on);
      reveal = () => widget.reveal();
      wrongAnswer = (s) => widget.out(s);
      ctx.testSolve(() => widget.auto());
    } else { // chips
      widget = chipsWidget(t, (vals) => submit(vals));
      input.appendChild(widget.el);
      resetInput = () => widget.reset();
      lockInput = (on) => widget.lock(on);
      reveal = () => widget.reveal();
      ctx.testSolve(() => widget.auto());
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);

    async function submit(given) {
      if (busy || !ctx.active) return;
      busy = true;
      const ok = Z.check(t, given);
      if (ok) {
        lockInput(true);
        fb.set('ok', 'Richtig!');
        sk.advance(ctx.wrongCount === 0);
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
      fb.set('miss', el('b', 'Die Lösung: '), t.wordy ? el('span', ...breakable(answerText(t), true)) : answerText(t), el('br'), t.tip);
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
    id: 'zahlen-zeppelin',
    area: 'mathe4',
    title: 'Zahlen-Zeppelin',
    icon: '🎈',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: Z.ids,
    parent: {
      skill: 'Zahlenraum bis 1 000 000: Zahlenstrahl, Zahlwörter, Ordnen und Vergleichen, Nachbarzahlen und Folgen, Stellenwerttafel',
      goal: 'Sicherer Umgang mit großen Zahlen nach dem LehrplanPLUS Bayern (Jahrgangsstufe 4: Zahlen bis eine Million): Zahlen am Zahlenstrahl finden und ablesen, Zahlwörter richtig lesen und schreiben (zusammengeschrieben, „dreiundvierzig“), Zahlen der Größe nach ordnen und mit <, > und = vergleichen, Vorgänger, Nachfolger, volle Tausender und Zahlenfolgen mit Schrittweite, Stellenwerttafel mit Bündeln. Das Spiel ergänzt das Kopfrechen-Dojo (dort: Rechnen). Die Schwierigkeit passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät.',
      levels: [
        'Stufe 1: Zahlenstrahl bis 1 000 (beschriftete Zahlen), drei dreistellige Zahlen ordnen, Zahlwörter bis 999, Folgen in Zehner-/Hunderterschritten',
        'Stufe 2: Zahlenstrahl auch zwischen den Beschriftungen, Zahlwörter mit Nullen, Vorgänger/Nachfolger bis 10 000',
        'Stufe 3: Zahlenstrahl bis 10 000, vierstellige Zahlen ordnen und vergleichen, volle Tausender, 250er- und Tausenderschritte',
        'Stufe 4: Zahlenstrahl-Ausschnitte (3 000 bis 4 000), Zahlwort → Zahl mit Nullen, Nachbarn bis 100 000, Bündeln (25 Hunderter)',
        'Stufe 5: Zahlenstrahl bis 100 000 ohne Auswahl, Zahlwörter mit Fehlerwort, Terme vergleichen, Folgen über Zehntausender',
        'Stufe 6: Zahlenstrahl bis 1 000 000, Zahlen mit Nullen ordnen, Vorgänger und Nachfolger bis zur Million, „Wie viele Tausender stecken in …?“',
        'Stufe 7: Ausschnitte (30 000 bis 40 000), sechsstellige Zahlen mit gleichen Anfangsziffern ordnen, die nächsten zwei Zahlen einer Folge',
        'Stufe 8: Ausschnitte im Hunderttausenderbereich, fast gleiche Zahlen und Terme, Folgen über 100 000 und die Million, Zahlwörter bis eine Million',
      ],
      tip: 'Lassen Sie Ihr Kind große Zahlen laut lesen und am Zahlenstrahl zeigen („Zwischen welchen Tausendern liegt 347 000?“). Bei Zahlwörtern hilft das Zerlegen in Tausender-Block und Rest. Zahlen mit Nullen in der Mitte (305 040) sind die häufigste Fehlerquelle: die Stellenwerttafel macht sie sichtbar.',
    },
    task,
  });
})();
