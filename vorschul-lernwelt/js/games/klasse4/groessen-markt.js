/* ==========================================================================
   Spiel „Größen-Markt“ 🧺 (Mathe-Arena, Klasse 4): Größen und Messen nach dem LehrplanPLUS Bayern (Jahrgangsstufe 4).

   Ein ruhiger Marktstand: jede gelöste Aufgabe füllt eine Kiste (eine Runde = acht Kisten), jede Antwort auf Anhieb legt ein Sternchen dazu.
   Sechs Fertigkeiten mit je acht Stufen (js/games/klasse4/groessen-tasks.js): Geld, Längen, Gewichte, Hohlmaße, Zeit, Sachaufgaben –
   Umwandeln, Kommaschreibweise (nur Euro und Meter), Rechnen, Vergleichen, Ordnen, Einheit zuordnen, Uhrzeiten, Fahrpläne, Einkaufen.
   Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben
   kommen „morgen“ wieder. Eine Runde hat 8 Aufgaben; zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Didaktik wie im Dojo und im Zeppelin: nach dem ersten Fehler ein knapper Tipp „So geht’s“ (verrät die Lösung nicht) und ein zweiter Versuch,
   nach dem zweiten Fehler wird die Lösung gezeigt. Eingaben nur per Antippen oder über den Zahlenblock (mit Komma-Taste, wo ein Komma verlangt
   ist). Vorlesen: nur auf Tipp (Flo/🔊), Gerätestimme, keine Aufnahmen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const G = K.gr;

  K.registerSkills('groessen-markt', G.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  /** Fürs Vorlesen: Einheiten als Wörter, Uhrzeit „8 Uhr 35“, Tausenderpunkte weg, Rechenzeichen als Wörter. */
  const SAY = { '€': 'Euro', ct: 'Cent', km: 'Kilometer', m: 'Meter', dm: 'Dezimeter', cm: 'Zentimeter', mm: 'Millimeter', t: 'Tonnen', kg: 'Kilogramm', g: 'Gramm', l: 'Liter', ml: 'Milliliter', h: 'Stunden', min: 'Minuten', s: 'Sekunden' };
  const spoken = (s) => String(s)
    .replace(/(\d{1,2}):(\d{2}) Uhr/g, (m, h, mi) => h + ' Uhr ' + Number(mi))
    .replace(/(\d)[.\u202F](?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d|½|¼|¾)\s?(km|mm|ml|cm|dm|kg|ct|€|min|m|g|t|l|h|s)(?![A-Za-zÄÖÜäöüß])/g, (m, d, u) => d + ' ' + SAY[u])
    .replace(/½/g, 'ein halb').replace(/¼/g, 'ein viertel').replace(/¾/g, 'drei viertel')
    .replace(/ · /g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/ − /g, ' minus ').replace(/ \+ /g, ' plus ')
    .replace(/ = \? /g, ' gleich wie viel ').replace(/\?/g, 'wie viel');
  const answerText = (t) => {
    if (t.ui === 'cmp') return `${t.cmp[0]} ${t.a} ${t.cmp[1]}`;
    if (t.ui === 'sort') return t.a.join(t.asc ? ' < ' : ' > ');
    if (t.ui === 'choice') return t.a;
    return t.show;
  };
  const sig = (t) => t.q + '|' + JSON.stringify(t.p);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 12) recent.shift();
    return t;
  }

  /* ---------------- Marktstand: Markise und acht Kisten ---------------- */
  const GOODS = ['🍎', '🥕', '🍐', '🍋', '🥖', '🧀', '🍅', '🥚'];
  function stall(ctx) {
    const R = ctx.round;
    const total = Math.max(1, ctx.total || 8);
    if (!R.stars) R.stars = [];
    const box = el('div.gm-stall', { 'aria-hidden': 'true' });
    box.appendChild(el('div.gm-awning'));
    const shelf = el('div.gm-shelf');
    const crates = [];
    for (let i = 0; i < total; i++) {
      const c = el('span.gm-crate' + (i < ctx.index ? '.is-full' : '') + (R.stars[i] ? '.is-star' : ''), U.emoji(GOODS[i % GOODS.length]));
      crates.push(c);
      shelf.appendChild(c);
    }
    box.appendChild(shelf);
    box.appendChild(el('span.gm-leg', `Kiste ${Math.min(ctx.index + 1, total)} von ${total}`));
    return {
      el: box,
      /** nach einer gelösten Aufgabe: die Kiste ist voll (mit Sternchen, wenn auf Anhieb richtig) */
      advance(first) {
        const c = crates[Math.min(ctx.index, total - 1)];
        c.classList.add('is-full');
        if (first) { c.classList.add('is-star'); R.stars[ctx.index] = 1; }
      },
    };
  }

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.gm-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Der Markt wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      G.SKILLS.forEach((s) => {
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
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);

  /* ---------------- Antippen-Bausteine ---------------- */
  function sortWidget(t, onSubmit) {
    const n = t.items.length;
    const slots = new Array(n).fill(null);
    let locked = false;
    const row = el('div.gm-slots', { 'data-n': String(n) });
    row.style.setProperty('--n', String(n));
    const slotEls = slots.map((_, j) => {
      const b = btn('.gm-slot', '', () => free(j), { 'aria-label': `Platz ${j + 1}`, 'data-slot': String(j) });
      row.appendChild(b);
      return b;
    });
    const pool = el('div.gm-tiles');
    const tileEls = t.items.map((v, i) => {
      const b = btn('.gm-tile', v, () => put(i), { 'data-i': String(i), 'data-v': v });
      pool.appendChild(b);
      return b;
    });
    const cap = el('div.gm-cap', el('span', t.asc ? 'kleinste' : 'größte'), el('span.gm-cap-line'), el('span', t.asc ? 'größte' : 'kleinste'));
    const go = btn('.gm-go', 'Fertig', () => { if (!locked && slots.every((x) => x !== null)) onSubmit(values()); }, { disabled: true, 'data-act': 'done' });
    const values = () => slots.map((i) => (i === null ? null : t.items[i]));
    function paint() {
      slotEls.forEach((b, j) => { const i = slots[j]; b.textContent = i === null ? String(j + 1) : t.items[i]; b.classList.toggle('is-filled', i !== null); });
      tileEls.forEach((b, i) => { const used = slots.includes(i); b.classList.toggle('is-used', used); b.disabled = used || locked; });
      go.disabled = locked || !slots.every((x) => x !== null);
    }
    function put(i) { if (locked) return; const j = slots.indexOf(null); if (j < 0 || slots.includes(i)) return; slots[j] = i; paint(); }
    function free(j) { if (locked || slots[j] === null) return; slots[j] = null; paint(); }
    paint();
    const root = el('div.gm-sort', cap, row, pool, el('div.gm-actions', go));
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
    const sym = el('span.gm-sym', { 'aria-hidden': 'true' }, '?');
    const view = el('div.gm-cmpbox', el('span.gm-term', t.cmp[0]), sym, el('span.gm-term', t.cmp[1]));
    const bs = SIGNS.map(([s, w]) => btn('.gm-sign', el('b', s), () => { if (locked || b(s).disabled) return; sym.textContent = s; onSubmit(s); }, { 'data-sign': s, 'aria-label': `${w} als` }));
    bs.forEach((x, i) => x.appendChild(el('small', SIGNS[i][1])));
    const b = (s) => bs.find((x) => x.dataset.sign === s);
    const row = el('div.gm-signs', ...bs);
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
  /** Fahrplan (nur Anzeige): Haltestellen in den Zeilen, Fahrten in den Spalten */
  function tableView(tab) {
    const w = el('div.gm-table', { role: 'table', 'aria-label': 'Fahrplan' });
    w.style.setProperty('--cols', String(tab.head.length));
    const head = el('div.gm-trow.is-head', { role: 'row' });
    tab.head.forEach((c) => head.appendChild(el('span.gm-tcell', { role: 'columnheader' }, c)));
    w.appendChild(head);
    tab.rows.forEach((r) => {
      const row = el('div.gm-trow', { role: 'row' });
      r.forEach((c, i) => row.appendChild(el('span.gm-tcell' + (i === 0 ? '.is-stop' : ''), { role: i === 0 ? 'rowheader' : 'cell' }, c)));
      w.appendChild(row);
    });
    return w;
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(G.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = G.build(skill, due.k, due.p); if (G.lint(t).length) t = null; else t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => G.gen(skill, K.level(skill)), R.recent, 4);
    const def = G.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.gm-wrap.is-' + t.ui + (t.table ? '.has-table' : ''));
    const st = stall(ctx);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    // Sachaufgaben: die Antwortzeile („Antwort: ? kg“) steht eigens unter dem Text
    let qText = t.q, ansLine = null;
    const am = t.ui === 'pad' && t.k !== 'rx' ? /^(.*?)\s*(Antwort(?: mit Komma)?: .*)$/.exec(t.q) : null;
    if (am) { qText = am[1]; ansLine = am[2]; }
    if (t.ui === 'cmp') qText = 'Welches Zeichen passt?';
    const q = el('div.k4-q.gm-q' + (qText.length > 150 ? '.is-xlong' : qText.length > 70 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, qText);
    ctx.stage.classList.add('scroll');
    const fb = feedback(wrap);
    const main = el('div.gm-main', chip, q);
    if (ansLine) main.appendChild(el('div.gm-ans', ansLine));
    if (t.note) main.appendChild(el('div.gm-note', t.note));
    if (t.table) main.appendChild(tableView(t.table));
    const input = el('div.gm-in');
    wrap.appendChild(st.el);
    wrap.appendChild(main);
    ctx.instruct(spoken(t.q));

    let busy = false, resolveTask, widget = null;
    const finished = new Promise((r) => { resolveTask = r; });
    let reveal = () => {}, resetInput = () => {}, lockInput = () => {}, wrongAnswer = () => {};

    if (t.ui === 'pad') {
      const pad = K.keypad({ fields: t.fields, comma: !!t.comma, onSubmit: (vals) => submit(vals) });
      ctx.onCleanup(() => pad.destroy());
      input.appendChild(pad.el);
      resetInput = () => pad.clear();
      lockInput = (on) => pad.lock(on);
      ctx.testSolve(() => { t.a.forEach((x, i) => pad.set(i, String(x))); pad.press('ok'); });
    } else if (t.ui === 'choice') {
      const long = t.opts.some((o) => o.length > 22);
      if (t.opts.some((o) => o.length > 14) && String(t.q || '').length <= 90) wrap.classList.add('is-longopts'); // lange Angaben (Münzen) bei kurzer Frage: im flachen Querformat bekommt die Auswahl mehr Breite, sonst die Frage
      const list = el('div.gm-opts' + (long ? '.is-long' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        const b = btn('.gm-opt', o, () => pickOpt(o, b), { 'data-opt': o });
        list.appendChild(b);
        return b;
      });
      const right = bs[t.opts.indexOf(t.a)];
      right.setAttribute('data-test-correct', '1');
      input.appendChild(list);
      const pickOpt = (o, b) => { if (busy || b.disabled) return; if (o !== t.a) { b.classList.add('is-out'); b.disabled = true; } submit(o); };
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
      const ok = G.check(t, given);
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
      fb.set('miss', el('b', 'Die Lösung: '), answerText(t), el('br'), t.tip);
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
    id: 'groessen-markt',
    area: 'mathe4',
    title: 'Größen-Markt',
    icon: '🧺',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: G.ids,
    parent: {
      skill: 'Größen und Messen: Geld (Euro und Cent), Längen (km, m, dm, cm, mm), Gewichte (t, kg, g), Hohlmaße (l, ml), Zeit (Uhrzeiten, Zeitspannen, Fahrplan) und Sachaufgaben, mit Kommaschreibweise bei Euro und Meter',
      goal: 'Sicherer Umgang mit Größen nach dem LehrplanPLUS Bayern (Jahrgangsstufe 4, Lernbereich „Größen und Messen“): Einheiten zuordnen und schätzen, Größen umwandeln (1 m = 100 cm, 1 kg = 1 000 g, 1 l = 1 000 ml, 1 € = 100 ct, 1 h = 60 min), gemischte Schreibweise (3 m 25 cm) und Kommaschreibweise (3,25 m), Größen vergleichen, ordnen, addieren, subtrahieren, vervielfachen und teilen, Rückgeld und Einkaufen, Uhrzeiten in 24-Stunden-Zählung, Zeitspannen, Anfangs- und Endzeitpunkte, Fahrpläne lesen, Sachaufgaben mit mehreren Größen. Dezimalzahlen kommen nur bei Euro/Cent und Meter/Zentimeter vor (wie im LehrplanPLUS), nie bei der Zeit und nie bei Kilometern, Kilogramm oder Litern: dort gelten ganze Zahlen, gemischte Angaben (2 kg 500 g) und ½ ¼ ¾. Zahlen ab 10 000 haben ein schmales Leerzeichen als Trenner, kleinere keinen. Bei Antworten mit zwei Feldern (3 m 25 cm) steht der kleinere Teil unter seinem Umrechnungsfaktor (cm unter 100), bei der Kommaschreibweise zählt der Wert (2,5 m und 2,50 m sind gleich). Die Schwierigkeit passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät.',
      levels: Array.from({ length: 8 }, (_, i) => `Stufe ${i + 1}: ` + G.SKILLS.map((s) => `${s.title} – ${s.levels[i]}`).join(' | ')),
      tip: 'Lassen Sie Ihr Kind Größen im Alltag schätzen und nachmessen (Wie lang ist der Tisch? Wie viel wiegt die Packung Mehl?) und beim Einkaufen mitrechnen. Hilfreich ist die „Stufenleiter“: 1 km = 1 000 m, 1 m = 100 cm, 1 kg = 1 000 g, 1 l = 1 000 ml, 1 € = 100 ct. Beim Komma gilt: Das Komma trennt die große von der kleinen Einheit (3,25 m = 3 m 25 cm). Bei Uhrzeiten über Mittag hilft „Stunde plus zwölf“.',
    },
    task,
  });
})();
