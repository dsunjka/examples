/* ==========================================================================
   Spiel „Spaltenrechner“ ⚙️ (Mathe-Arena, Klasse 4): die schriftlichen Rechenverfahren nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4).

   Eine ruhige Rechenmaschine: jede gelöste Aufgabe dreht ein Zahnrad (eine Runde = acht Zahnräder), jede Aufgabe auf Anhieb gibt einen Stern.
   Die Rechnung steht untereinander in Stellenwertspalten (E, Z, H, T, ZT, HT). Das Kind tippt eine Zelle an und wählt die Ziffer am kleinen
   Ziffernblock; die Rückmeldung kommt SOFORT je Spalte („Stelle prüfen“ – es wird nie die richtige Ziffer verraten). Sieben Fertigkeiten mit je
   acht Stufen (js/games/klasse4/spalten-tasks.js): Addieren, Subtrahieren, Multiplizieren, Dividieren, Fehler finden, Ziffern ergänzen,
   Überschlag und Probe.

   METHODENNEUTRAL: bewertet wird nur das Ergebnis je Spalte (bei der Division Ergebnisziffer und Rest), nie der Rechenweg. Die Merkzeile oben
   (Überträge, Entbündeln oder Ergänzen) ist eine freie Notiz und wird nie bewertet.

   Ablauf wie im Dojo: Fehler 1 → knapper Tipp „So geht’s“ (verrät die Lösung nicht) und weiter; ab dem dritten falschen Eintrag (Fehler finden
   und Auswahl: beim zweiten Fehler) wird die Lösung gezeigt. Eingaben nur per Antippen und Ziffernblock (keine Tastatur nötig). Vorlesen: nur
   auf Tipp (Flo/🔊), Gerätestimme, keine Aufnahmen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const S = K.sp;

  K.registerSkills('spaltenrechner', S.SKILLS);
  const WRONG_LIMIT = 3; // Ziffern-Rechnen: ab dem dritten falschen Eintrag kommt die Lösung

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  /** Fürs Vorlesen: Tausenderpunkte weg, Rechenzeichen als Wörter */
  const spoken = (s) => String(s).replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1')
    .replace(/ · /g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/ − /g, ' minus ').replace(/ \+ /g, ' plus ');
  const sig = (t) => t.q + '|' + JSON.stringify(t.grid ? t.grid.rows.map((r) => r.cells.join('')) : t.opts) + JSON.stringify(t.a);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 12) recent.shift();
    return t;
  }
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);

  /* ---------------- Rechenmaschine: acht Zahnräder ---------------- */
  function machine(ctx) {
    const R = ctx.round;
    const total = Math.max(1, ctx.total || 8);
    if (!R.stars) R.stars = [];
    const box = el('div.sp-machine', { 'aria-hidden': 'true' });
    const row = el('div.sp-gears');
    const gears = [];
    for (let i = 0; i < total; i++) {
      const g = el('span.sp-gear' + (i < ctx.index ? '.is-done' : '') + (R.stars[i] ? '.is-star' : ''), U.emoji('⚙️'));
      gears.push(g);
      row.appendChild(g);
    }
    box.appendChild(row);
    box.appendChild(el('span.sp-leg', `Teil ${Math.min(ctx.index + 1, total)} von ${total}`));
    return {
      el: box,
      /** nach einer gelösten Aufgabe: das Zahnrad dreht sich (mit Stern, wenn auf Anhieb richtig) */
      advance(first) {
        const g = gears[Math.min(ctx.index, total - 1)];
        g.classList.add('is-done');
        if (first) { g.classList.add('is-star'); R.stars[ctx.index] = 1; }
      },
    };
  }

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.sp-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Die Maschine wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      S.SKILLS.forEach((s) => {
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

  /* ---------------- Ziffernblock (nur Ziffern und Löschen) ---------------- */
  function digitPad(onKey) {
    const root = el('div.sp-pad', { role: 'group', 'aria-label': 'Ziffernblock' });
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].forEach((d) => root.appendChild(btn('.sp-key', d, () => onKey(d), { 'data-key': d })));
    root.appendChild(btn('.sp-key.is-back', '⌫', () => onKey('back'), { 'data-key': 'back', 'aria-label': 'Löschen' }));
    const onDown = (e) => {
      if (!root.isConnected) { if (root.dataset.seen) document.removeEventListener('keydown', onDown); return; }
      root.dataset.seen = '1';
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (/^\d$/.test(e.key)) onKey(e.key);
      else if (e.key === 'Backspace') onKey('back');
    };
    document.addEventListener('keydown', onDown); // Tastatur zusätzlich (Tablet mit Tastatur, Tests)
    let locked = false;
    return {
      el: root,
      lock(on) { locked = !!on; root.classList.toggle('is-locked', locked); },
      destroy() { document.removeEventListener('keydown', onDown); },
      isLocked: () => locked,
    };
  }

  /* ---------------- Die Rechnung in Spalten ---------------- */
  /** mode: 'col' (Felder setzen), 'find' (Ziffern antippen) | 'show'. h = { ans(r, c, button), note(c, button), tap(r, c, button) } */
  function calcView(t, h) {
    const g = t.grid, n = g.n;
    const calc = el('div.sp-calc', { role: 'group', 'aria-label': 'Rechnung in Stellenwertspalten' });
    const tracks = ['var(--sp-sign)'];
    for (let j = 0; j < n; j++) { tracks.push('minmax(var(--sp-cell), var(--sp-cell-max))'); if (n - 1 - j === 3 && j < n - 1) tracks.push('var(--sp-gap)'); }
    tracks.push('auto');
    calc.style.gridTemplateColumns = tracks.join(' ');
    const cells = {}, notes = {};
    const place = (row, fn) => { // eine Zeile: Vorzeichen, Spalten (mit Lücke vor den Tausendern), Beschriftung
      row.append(fn.sign);
      for (let j = 0; j < n; j++) { row.append(fn.cell(j)); if (n - 1 - j === 3 && j < n - 1) row.append(el('span.sp-gapcell', { 'aria-hidden': 'true' })); }
      row.append(fn.label);
    };
    // Kopf: Stellenwerte
    const head = el('div.sp-row.is-head');
    place(head, { sign: el('span.sp-sign'), cell: (j) => el('span.sp-hc', S.COLH[n - 1 - j]), label: el('span.sp-lab') });
    calc.appendChild(head);
    // Merkzeile (freie Notiz, wird nie bewertet)
    if (g.notes) {
      const nr = el('div.sp-row.is-notes');
      place(nr, {
        sign: el('span.sp-sign'),
        cell: (j) => { const b = btn('.sp-c.is-note', '', () => h.note && h.note(j, b), { 'data-note': String(j), 'aria-label': `Merkzeile, ${S.COLN[n - 1 - j]}` }); notes[j] = b; return b; },
        label: el('span.sp-lab', 'Merken'),
      });
      calc.appendChild(nr);
    }
    g.rows.forEach((row, r) => {
      const rowEl = el('div.sp-row' + (row.line ? '.is-line' : '') + (row.k === 'note' ? '.is-shown-note' : ''), { 'data-row': row.id });
      place(rowEl, {
        sign: el('span.sp-sign', row.sign || ''),
        cell: (j) => {
          const v = row.cells[j];
          const name = S.COLN[n - 1 - j];
          if (v === '?') { const b = btn('.sp-c.is-ans', '', () => h.ans && h.ans(r, j, b), { 'data-r': String(r), 'data-c': String(j), 'aria-label': `${rowName(row)}, ${name}` }); cells[r + ',' + j] = b; return b; }
          if (v === '#') return el('span.sp-c.is-lock', '0');
          if (v === '') return el('span.sp-c.is-empty', { 'aria-hidden': 'true' });
          if (row.k === 'res' && h.tap) { const b = btn('.sp-c.is-tap', v, () => h.tap(r, j, b), { 'data-r': String(r), 'data-c': String(j), 'aria-label': `${rowName(row)}, ${name}: ${v}` }); cells[r + ',' + j] = b; return b; }
          return el('span.sp-c.is-given' + (row.k === 'note' ? '.is-carry' : ''), v);
        },
        label: el('span.sp-lab', row.label || ''),
      });
      calc.appendChild(rowEl);
    });
    return { el: calc, cell: (r, c) => cells[r + ',' + c], notes, cells };
  }
  const rowName = (row) => ({ res: 'Ergebnis', p1: 'Teilrechnung Zehner', p2: 'Teilrechnung Einer', q: 'Ergebnisziffer', r: 'Rest' })[row.id] || 'Zahl';

  const DOUBLE_TAP_MS = 350;
  const ORD = ['erste', 'zweite', 'dritte', 'vierte', 'fünfte', 'sechste'];
  /** Tipp zur Stelle: nennt nur die Spalte, nie die Ziffer */
  function colText(t, r, c) {
    const row = t.grid.rows[r];
    if (row.id === 'q' || row.id === 'r') return `Schau dir bei „${row.id === 'q' ? 'Ergebnis' : 'Rest'}“ die ${ORD[c] || 'nächste'} Spalte von links noch einmal an.`;
    return `Schau dir die Spalte der ${S.COLN[t.grid.n - 1 - c]} noch einmal an.`;
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(S.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = S.build(skill, due.k, due.p); if (S.lint(t).length || (typeof BigInt === 'function' && S.verify(t).length)) t = null; else t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => S.gen(skill, K.level(skill)), R.recent, 4);
    window.__sp = t; // nur zum Prüfen in den Tests
    const def = S.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.sp-wrap.is-' + t.ui);
    const mach = machine(ctx);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const q = el('div.k4-q.sp-q' + (t.q.length > 90 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q.replace(/ ([+−·:]) /g, '\u00a0$1 ')); // das Rechenzeichen bleibt an der Zahl davor (kein Umbruch davor)
    ctx.stage.classList.add('scroll');
    const fb = feedback(wrap);
    const main = el('div.sp-main', chip, q);
    if (t.note) main.appendChild(el('div.sp-note', t.note));
    const input = el('div.sp-in');
    wrap.appendChild(mach.el);
    wrap.appendChild(main);
    ctx.instruct(spoken(t.q));

    /* Scrollt die Bühne ganz nach unten, wenn der Ziffernblock sonst abgeschnitten oder von Flo verdeckt wäre (schmales Hochformat, sechs Spalten) */
    const settleNow = () => {
      try {
        const st = ctx.stage, pd = wrap.querySelector('.sp-pad');
        if (!ctx.active || !st || !pd || st.scrollHeight <= st.clientHeight + 1) return;
        const sb = st.getBoundingClientRect(), pr = pd.getBoundingClientRect(), m = LT.ui.mascot && LT.ui.mascot();
        let hide = pr.bottom > sb.bottom + 1;
        if (m) { const mr = m.getBoundingClientRect(); hide = hide || (Math.min(pr.right, mr.right) > Math.max(pr.left, mr.left) + 2 && Math.min(pr.bottom, mr.bottom) > Math.max(pr.top, mr.top) + 2); }
        if (hide) st.scrollTop = st.scrollHeight;
      } catch (e) { /* nur Komfort */ }
    };
    // nach dem nächsten Bild und noch einmal nach dem Setzen der Schrift (auf langsamen Geräten ändert sich die Höhe nach dem ersten Bild)
    const settle = () => { requestAnimationFrame(settleNow); setTimeout(settleNow, 250); };
    let resolveTask, busy = false;
    const lastOk = { key: '', at: 0 };
    const finished = new Promise((r) => { resolveTask = r; });
    const lockAll = [];
    const showMiss = (text) => {
      wrap.classList.add('is-hint', 'is-miss');
      fb.set('miss', el('b', 'Die Lösung: '), text, el('br'), t.tip);
      const next = el('button.k4-next', { type: 'button', on: { click: () => resolveTask() } }, 'Weiter');
      input.appendChild(next);
      ctx.testSolve(() => next.click());
      ctx.markTest(next);
      next.focus({ preventScroll: true });
    };
    const celebrate = async () => {
      fb.set('ok', 'Richtig!');
      mach.advance(ctx.wrongCount === 0);
      await ctx.correct(q, { praise: false, say: '' });
      resolveTask();
    };

    if (t.ui === 'col' || t.ui === 'gap') {
      const list = S.answerCells(t.grid);
      const nA = list.length;
      const val = new Array(nA).fill(''), ok = new Array(nA).fill(false), bad = new Array(nA).fill(false);
      let cur = 0, noteSel = null, locked = false;
      const noteVal = {};
      const idxOf = (r, c) => list.findIndex((x) => x[0] === r && x[1] === c);
      const view = calcView(t, {
        ans(r, c) { if (locked) return; const i = idxOf(r, c); if (i >= 0 && !ok[i]) { cur = i; noteSel = null; paint(); } },
        note(c) { if (locked) return; noteSel = c; paint(); },
      });
      main.appendChild(view.el);
      const nextOpen = (from) => { for (let k = 1; k <= nA; k++) { const j = (from + k) % nA; if (!ok[j]) return j; } return -1; };
      function paint() {
        list.forEach(([r, c], i) => {
          const b = view.cell(r, c);
          b.textContent = val[i];
          b.classList.toggle('is-ok', ok[i]);
          b.classList.toggle('is-bad', bad[i]);
          b.classList.toggle('is-active', !locked && noteSel === null && i === cur);
          b.disabled = ok[i] || locked;
        });
        Object.keys(view.notes).forEach((c) => {
          const b = view.notes[c];
          b.textContent = noteVal[c] || '';
          b.classList.toggle('is-active', !locked && noteSel !== null && String(noteSel) === c);
          b.disabled = locked;
        });
        const act = noteSel === null ? view.cell(list[cur][0], list[cur][1]) : view.notes[noteSel];
        if (act && !locked) keepVisible(act);
      }
      function keepVisible(node) {
        const st = ctx.stage;
        if (!st || !node.getBoundingClientRect) return;
        const a = node.getBoundingClientRect(), b = st.getBoundingClientRect();
        if (a.top < b.top + 4 || a.bottom > b.bottom - 4) { try { node.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* ältere Browser */ } }
      }
      async function press(key) {
        if (locked || busy || !ctx.active) return;
        if (noteSel !== null) { // Merkzeile: freie Notiz, nie bewertet
          if (key === 'back') noteVal[noteSel] = '';
          else noteVal[noteSel] = key;
          if (key !== 'back') noteSel = null;
          paint();
          return;
        }
        const i = cur;
        if (ok[i]) return;
        if (key === 'back') { if (val[i]) { val[i] = ''; bad[i] = false; paint(); } return; }
        // Doppeltipp: dieselbe Taste noch einmal kurz nach einer richtigen Ziffer, die aber in der nächsten Stelle falsch wäre, ist kein Fehler (zählt nicht, kein Tipp)
        if (key === lastOk.key && Date.now() - lastOk.at < DOUBLE_TAP_MS && key !== t.a[i]) return;
        val[i] = key;
        if (key === t.a[i]) {
          lastOk.key = key; lastOk.at = Date.now();
          ok[i] = true; bad[i] = false;
          const j = nextOpen(i);
          if (j < 0) { locked = true; paint(); lockAll.forEach((f) => f(true)); await celebrate(); return; }
          cur = j; paint();
          return;
        }
        bad[i] = true; paint();
        busy = true;
        const cell = view.cell(list[i][0], list[i][1]);
        const n = await ctx.wrong(cell, { say: '', keep: true });
        busy = false;
        if (!ctx.active) return;
        const where = colText(t, list[i][0], list[i][1]);
        if (n === 1) { wrap.classList.add('is-hint'); fb.set('tip', el('b', 'So geht’s: '), t.tip + ' ', where); settle(); return; }
        if (n < WRONG_LIMIT) { fb.set('tip', el('b', 'Stelle prüfen. '), where); settle(); return; }
        locked = true;
        list.forEach(([r, c], k) => { if (!ok[k]) { val[k] = t.a[k]; bad[k] = false; view.cell(r, c).classList.add('is-reveal'); } });
        paint();
        lockAll.forEach((f) => f(true));
        showMiss(t.show);
      }
      const pad = digitPad(press);
      ctx.onCleanup(() => pad.destroy());
      lockAll.push((on) => pad.lock(on));
      input.appendChild(pad.el);
      paint();
      ctx.testSolve(() => { for (let i = 0; i < nA; i++) { if (ok[i]) continue; cur = i; noteSel = null; press(t.a[i]); } });
    } else if (t.ui === 'find') {
      const view = calcView(t, { tap: (r, c) => submit({ r, c }) });
      main.appendChild(view.el);
      const targets = Object.keys(view.cells).filter((k) => { const [r, c] = k.split(',').map(Number); return r === t.a.r && (t.a.c === null || c === t.a.c); }).map((k) => view.cells[k]);
      targets.forEach((b) => b.setAttribute('data-test-correct', '1'));
      ctx.testSolve(() => targets[0].click());
      const lockFind = (on) => { Object.keys(view.cells).forEach((k) => { if (!view.cells[k].classList.contains('is-out')) view.cells[k].disabled = !!on; }); view.el.classList.toggle('is-locked', !!on); };
      async function submit(given) {
        if (busy || !ctx.active) return;
        busy = true;
        const cell = view.cell(given.r, given.c);
        if (S.check(t, given)) {
          lockFind(true);
          targets.forEach((b) => b.classList.add('is-right'));
          await celebrate();
          return;
        }
        cell.classList.add('is-out'); cell.disabled = true;
        const n = await ctx.wrong(cell, { say: '', keep: true });
        if (n === 1) {
          wrap.classList.add('is-hint');
          fb.set('tip', el('b', 'So geht’s: '), t.tip);
          ctx.timeout(() => { busy = false; }, 500); // Doppeltippen soll nicht gleich die Lösung auslösen
          return;
        }
        lockFind(true);
        targets.forEach((b) => b.classList.add('is-right'));
        showMiss(t.show);
      }
    } else { // choice
      const list = el('div.sp-opts' + (t.opts.some((o) => o.length > 18) ? '.is-long' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => { const b = btn('.sp-opt', o, () => pickOpt(o, b), { 'data-opt': o }); list.appendChild(b); return b; });
      const right = bs[t.opts.indexOf(t.a)];
      right.setAttribute('data-test-correct', '1');
      input.appendChild(list);
      ctx.testSolve(() => right.click());
      const pickOpt = async (o, b) => {
        if (busy || b.disabled || !ctx.active) return;
        busy = true;
        if (S.check(t, o)) {
          bs.forEach((x) => { x.disabled = true; });
          b.classList.add('is-right');
          await celebrate();
          return;
        }
        b.classList.add('is-out'); b.disabled = true;
        const n = await ctx.wrong(q, { say: '', keep: true });
        if (n === 1) {
          wrap.classList.add('is-hint');
          fb.set('tip', el('b', 'So geht’s: '), t.tip);
          ctx.timeout(() => { busy = false; }, 500);
          return;
        }
        bs.forEach((x) => { x.classList.remove('is-out'); x.disabled = true; });
        right.classList.add('is-right');
        showMiss(t.show);
      };
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0; // eine gescrollte Auswahl oder Vor-Aufgabe darf die neue Aufgabe nicht verschieben
    K.settle(input); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen
    settle();

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, { k: t.k, p: t.p, review: !!t.review });
    ctx.track(skill, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'spaltenrechner',
    area: 'mathe4',
    title: 'Spaltenrechner',
    icon: '⚙️',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: S.ids,
    parent: {
      skill: 'Schriftliche Rechenverfahren: Addieren (bis vier Summanden), Subtrahieren, Multiplizieren (mal einstellig und mal zweistellig), Dividieren (durch 2 bis 10, auch mit Rest) im Zahlenraum bis eine Million, dazu Fehler finden, fehlende Ziffern ergänzen sowie Überschlag und Probe',
      goal: 'Sicheres schriftliches Rechnen nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4, Lernbereich „Zahlen und Operationen“): Zahlen stellenrichtig untereinander schreiben, Spalte für Spalte rechnen, Überträge und Entbündeln sicher handhaben, mit Nullen umgehen, bei der Multiplikation mit zweistelligem Faktor die Teilrechnungen an der richtigen Stelle beginnen (Null als Platzhalter), bei der Division durch Teiler von 2 bis 10 den Rest je Spalte bestimmen (der Lehrplan sieht Teiler bis einschließlich 10 vor, zweistellige Teiler kommen hier nicht vor), Ergebnisse mit Überschlag und Probe prüfen sowie Rechenfehler finden und erklären. Bewertet wird nur das Ergebnis je Spalte, nicht der Rechenweg: beim Subtrahieren gelten Abziehen (Entbündeln) und Ergänzen gleichermaßen, die Merkzeile für Überträge ist eine freie Notiz. Bei einer falschen Ziffer kommt sofort der Hinweis „Stelle prüfen“, die richtige Ziffer wird erst nach mehreren Fehlversuchen gezeigt. Die Schwierigkeit passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal.',
      levels: Array.from({ length: 8 }, (_, i) => `Stufe ${i + 1}: ` + S.SKILLS.map((s) => `${s.title} – ${s.levels[i]}`).join(' | ')),
      tip: 'Lassen Sie Ihr Kind die Rechnung laut Spalte für Spalte erklären („Einer plus Einer gleich …, ich merke mir …“) und danach immer kurz überschlagen: Passt das Ergebnis ungefähr? Zum Prüfen hilft die Umkehraufgabe (Probe). Bei der Subtraktion ist es egal, ob Ihr Kind abzieht (und entbündelt) oder ergänzt – nehmen Sie das Verfahren, das in der Schule gelehrt wird; die Ziffern im Ergebnis sind dieselben. Bei der Multiplikation mit zweistelligem Faktor hilft die Frage: „Was bedeutet die Zehnerziffer – Zehner oder Einer?“',
    },
    task,
  });
})();
