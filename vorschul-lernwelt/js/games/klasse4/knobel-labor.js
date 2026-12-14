/* ==========================================================================
   Spiel „Knobel-Labor“ 🧪 (Mathe-Arena, Klasse 4): Denksport und Problemlösen nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4:
   „Daten, Häufigkeit und Wahrscheinlichkeit“, „Gesetzmäßigkeiten“, Problemlösen). Eine Runde = acht Rätsel; jedes gelöste Rätsel füllt ein Reagenzglas.

   Sechs Fertigkeiten mit je acht Stufen (js/games/klasse4/knobel-tasks.js, Zeichnungen in knobel-svg.js): Möglichkeiten zählen, Zufall und Chance,
   Muster und Folgen, Logikrätsel, Waagenrätsel, Zahlenrätsel. Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen,
   −1 nach 2 falschen in Folge); Fehlaufgaben kommen „morgen“ wieder. Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Bedienung nur durch Antippen: Zahlenblock, Auswahl (auch mit Bildern) und – bei Logikrätseln – eine Zuordnungstabelle (Antippen schaltet
   leer → ✕ (nicht) → ● (ja) → leer). Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät (bei Logikrätseln wird der Hinweis
   markiert, mit dem man beginnt); nach dem zweiten Fehler wird die Lösung gezeigt. Vorlesen nur auf Tipp (Flo/🔊), Gerätestimme, keine Aufnahmen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const N = K.kn;
  const S = K.knsvg;

  K.registerSkills('knobel-labor', N.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const SHAPE_SPOKEN = ['Kreis', 'Quadrat', 'Dreieck', 'Raute'], SHAPE_PLURAL = ['Kreise', 'Quadrate', 'Dreiecke', 'Rauten'];
  /** Fürs Vorlesen: Formen und Rechenzeichen als Wörter. */
  const spoken = (s) => String(s)
    .replace(/Wie viele ([●■▲◆])/g, (m, g) => 'Wie viele ' + SHAPE_PLURAL[S.GLYPHS.indexOf(g)])
    .replace(/[●■▲◆]/g, (g) => SHAPE_SPOKEN[S.GLYPHS.indexOf(g)])
    .replace(/(\d) g(?![A-Za-zÄÖÜäöüß])/g, '$1 Gramm')
    .replace(/ · /g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/ − /g, ' minus ').replace(/ \+ /g, ' plus ')
    .replace(/\?(?=,|\.)/g, 'Fragezeichen').replace(/ \?(\s|$)/g, ' Fragezeichen$1')
    .replace(/[„“]/g, '');
  const sig = (t) => t.k + JSON.stringify(t.p);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 12) recent.shift();
    return t;
  }
  /** Text mit farbigen Formen (●■▲◆) als HTML; der Text stammt aus dem geprüften Erzeuger und wird maskiert. */
  const rich = (node, text) => { node.innerHTML = S.glyphs(text); return node; };

  /* ---------------- Labor-Leiste: acht Reagenzgläser ---------------- */
  function lab(ctx) {
    const R = ctx.round;
    const total = Math.max(1, ctx.total || 8);
    if (!R.stars) R.stars = [];
    const box = el('div.kn-labbar', { 'aria-hidden': 'true' });
    box.appendChild(el('span.kn-title', U.emoji('🧪'), el('b', 'Knobel-Labor')));
    const tubes = el('div.kn-tubes');
    const list = [];
    for (let i = 0; i < total; i++) {
      const c = el('span.kn-tube' + (i < ctx.index ? '.is-full' : '') + (R.stars[i] ? '.is-star' : ''), el('i'));
      list.push(c);
      tubes.appendChild(c);
    }
    box.appendChild(tubes);
    box.appendChild(el('span.kn-leg', `Rätsel ${Math.min(ctx.index + 1, total)} von ${total}`));
    return {
      el: box,
      /** nach einem gelösten Rätsel: das Glas füllt sich (mit Sternchen, wenn auf Anhieb richtig) */
      advance(first) {
        const c = list[Math.min(ctx.index, total - 1)];
        c.classList.add('is-full');
        if (first) { c.classList.add('is-star'); R.stars[ctx.index] = 1; }
      },
    };
  }

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.kn-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Das Labor wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      N.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was möchtest du knobeln?'));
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

  /* ---------------- Aufgabenkarte: Einleitung, Hinweise/Angaben, Zahlenfolge, Rechnung, Frage ---------------- */
  function card(t) {
    const parts = [];
    const c = el('div.kn-card');
    let any = false;
    if (t.intro) { c.appendChild(rich(el('div.kn-intro'), t.intro)); any = true; }
    if (t.lines && t.lines.length) {
      const list = el(t.ui === 'grid' ? 'ol.kn-hints' : 'ul.kn-facts');
      t.lines.forEach((l, i) => list.appendChild(rich(el('li', { 'data-i': String(i) }), l)));
      c.appendChild(list);
      any = true;
    }
    if (t.seq) {
      const row = el('div.kn-seq', { role: 'group', 'aria-label': 'Zahlenfolge' });
      t.seq.forEach((x) => row.appendChild(el('span.kn-chipnum' + (x === '?' ? '.is-q' : ''), x)));
      c.appendChild(row);
      any = true;
    }
    if (t.eq) { c.appendChild(rich(el('div.kn-eq', { 'aria-label': 'Rechnung' }), t.eq)); any = true; }
    if (t.note) { c.appendChild(el('div.kn-note', t.note)); any = true; }
    if (any) parts.push(c);
    const q = rich(el('div.k4-q.kn-ask' + (t.ask.length > 150 ? '.is-xlong' : t.ask.length > 80 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }), t.ask);
    let fig = null;
    if (t.fig) { fig = el('div.kn-figbox'); fig.innerHTML = t.fig; } // eigene, geprüfte Zeichnung aus dem Erzeuger
    return { parts, q, fig };
  }

  /* ---------------- Zuordnungstabelle (Logikrätsel) ---------------- */
  /** Je Eigenschaft eine Tabelle Kinder × Antworten. Antippen: leer → ✕ → ● → leer. Fertig, wenn jede Zeile und Spalte genau einen ● hat. */
  function gridInput(t, onSubmit) {
    const n = t.names.length;
    const state = t.cats.map(() => Array.from({ length: n }, () => Array(n).fill(0)));
    const root = el('div.kn-grids', { role: 'group', 'aria-label': 'Zuordnungstabelle' });
    const cells = [];
    let locked = false;
    const check = el('button.kn-check', { type: 'button', disabled: true, on: { click: () => { if (!locked && complete()) onSubmit(value()); } } }, 'Prüfen');
    const hint = el('div.kn-gridhint', 'Tippe ein Feld an: ✕ heißt „nicht“, ● heißt „ja“. In jeder Zeile und Spalte gehört genau ein ● hin.');
    const sym = ['', '✕', '●'];
    function paint() {
      cells.forEach((c) => {
        const s = state[c.cat][c.p][c.x];
        c.btn.textContent = sym[s];
        c.btn.dataset.s = String(s);
        c.btn.setAttribute('aria-pressed', s === 2 ? 'true' : 'false');
        c.btn.setAttribute('aria-label', `${t.names[c.p]}: ${t.cats[c.cat].items[c.x]}, ${['leer', 'nicht', 'ja'][s]}`);
      });
      check.disabled = locked || !complete();
      hint.classList.toggle('is-ok', complete());
    }
    function value() { return state.map((m) => m.map((row) => row.indexOf(2))); }
    function complete() {
      return state.every((m) => m.every((row) => row.filter((s) => s === 2).length === 1) && m[0].every((_, x) => m.filter((row) => row[x] === 2).length === 1));
    }
    t.cats.forEach((cat, ci) => {
      const tab = el('table.kn-tab');
      tab.appendChild(el('caption', cat.head));
      const head = el('tr', el('th.kn-corner', { 'aria-hidden': 'true' }));
      cat.items.forEach((it) => head.appendChild(el('th.kn-item', { scope: 'col' }, it)));
      tab.appendChild(el('thead', head));
      const body = el('tbody');
      t.names.forEach((nm, p) => {
        const tr = el('tr', el('th.kn-who', { scope: 'row' }, nm));
        cat.items.forEach((it, x) => {
          const b = el('button.kn-cell', { type: 'button', 'data-s': '0', 'data-p': String(p), 'data-x': String(x), 'data-c': String(ci),
            on: { click: () => { if (locked) return; state[ci][p][x] = (state[ci][p][x] + 1) % 3; paint(); } } });
          cells.push({ btn: b, cat: ci, p, x });
          tr.appendChild(el('td', b));
        });
        body.appendChild(tr);
      });
      tab.appendChild(body);
      root.appendChild(el('div.kn-catbox', tab));
    });
    paint();
    const wrapEl = el('div.kn-gridwrap', root, hint, check);
    return {
      el: wrapEl,
      lock(on) { locked = !!on; wrapEl.classList.toggle('is-locked', locked); paint(); },
      /** Lösung eintragen (Test und „Die Lösung“) */
      fill(sol) {
        sol.forEach((row, ci) => row.forEach((x, p) => { for (let j = 0; j < n; j++) state[ci][p][j] = j === x ? 2 : 0; }));
        paint();
      },
      mark(sol) { cells.forEach((c) => { if (sol[c.cat][c.p] === c.x) c.btn.classList.add('is-right'); }); },
      submit() { if (complete()) onSubmit(value()); },
      el2: check,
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
    const skill = R.skill || K.pick(N.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = N.build(skill, due.k, due.p); if (N.verify(t).length) t = null; else t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => N.gen(skill, K.level(skill)), R.recent, 4);
    const def = N.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.kn-wrap.is-' + t.ui + '.k-' + t.k + (t.fig ? '.has-fig' : ''));
    const pr = lab(ctx);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const cd = card(t);
    ctx.stage.classList.add('scroll');
    const fb = feedback(wrap);
    const main = el('div.kn-main', chip);
    cd.parts.forEach((p) => main.appendChild(p));
    if (cd.fig) main.appendChild(cd.fig);
    main.appendChild(cd.q);
    const input = el('div.kn-in');
    wrap.appendChild(pr.el);
    wrap.appendChild(main);
    ctx.instruct(spoken(t.q));

    let busy = false, resolveTask;
    const finished = new Promise((r) => { resolveTask = r; });
    let reveal = () => {}, resetInput = () => {}, lockInput = () => {};

    if (t.ui === 'pad') {
      const pad = K.keypad({ fields: t.fields, comma: false, maxLen: t.maxLen, onSubmit: (vals) => submit(vals) });
      ctx.onCleanup(() => pad.destroy());
      input.appendChild(pad.el);
      resetInput = () => pad.clear();
      lockInput = (on) => pad.lock(on);
      ctx.testSolve(() => { t.a.forEach((x, i) => pad.set(i, String(x))); pad.press('ok'); });
    } else if (t.ui === 'choice') {
      const figs = !!t.optFigs;
      const long = !figs && t.opts.some((o) => o.length > 26);
      const list = el('div.kn-opts' + (long ? '.is-long' : '') + (figs ? '.is-figs' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        const b = btn('.kn-opt', null, () => pickOpt(o, b), { 'data-opt': o });
        if (figs) { b.appendChild(el('b.kn-opt-l', o)); const f = el('span.kn-opt-fig'); f.innerHTML = t.optFigs[o]; b.appendChild(f); b.setAttribute('aria-label', 'Bild ' + o); }
        else rich(b, o);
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
    } else {
      const g = gridInput(t, (v) => submit(v));
      input.appendChild(g.el);
      lockInput = (on) => g.lock(on);
      reveal = () => { g.fill(t.a); g.mark(t.a); };
      ctx.testSolve(() => { g.fill(t.a); g.submit(); }); // die Tabelle wird vom Löser gefüllt (der Knopf „Prüfen“ ist vorher gesperrt, also keine Markierung)
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0; // eine gescrollte Auswahl oder Vor-Aufgabe darf die neue Aufgabe nicht verschieben
    K.settle(input); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    async function submit(given) {
      if (busy || !ctx.active) return;
      busy = true;
      const ok = N.check(t, given);
      if (ok) {
        lockInput(true);
        fb.set('ok', 'Richtig!');
        pr.advance(ctx.wrongCount === 0);
        await ctx.correct(cd.q, { praise: false, say: '' });
        resolveTask();
        return;
      }
      const n = await ctx.wrong(cd.q, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint'); // Tipp da: die Fertigkeits-Zeile weicht (Platz auf kleinen Bildschirmen)
        if (t.ui === 'grid' && typeof t.hl === 'number') {
          const li = main.querySelector(`.kn-hints li[data-i="${t.hl}"]`);
          if (li) li.classList.add('is-hl');
        }
        fb.set('tip', el('b', 'So geht’s: '), t.tip);
        resetInput();
        // Der Tipp schiebt die Bedienelemente nach unten: ein schneller zweiter Tipp (Doppeltippen) soll nicht auf einer anderen Antwort landen
        ctx.timeout(() => { busy = false; }, 500);
        return;
      }
      lockInput(true);
      wrap.classList.add('is-hint', 'is-miss');
      reveal();
      const way = (t.way || []).length ? el('ol.kn-solve', ...t.way.map((l) => rich(el('li'), l))) : null;
      fb.set('miss', el('b', 'Die Lösung: '), rich(el('span.kn-show'), t.show), way, el('div.kn-tipline', t.tip));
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
    id: 'knobel-labor',
    area: 'mathe4',
    title: 'Knobel-Labor',
    icon: '🧪',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: N.ids,
    parent: {
      skill: 'Knobeln und Problemlösen: Möglichkeiten systematisch zählen (Kombinationen, Baumdiagramm, Ziffernkarten, Reihenfolgen, Handschläge), Zufall und Chance (sicher, möglich, unmöglich, wahrscheinlicher, Würfel, Glücksrad, Strichlisten und Säulen auswerten), Muster und Folgen (Zahlenfolgen, Figurenfolgen, Formenreihen), Logikrätsel mit Zuordnungstabelle, Waagenrätsel und Zahlenrätsel (gedachte Zahl, Zahlenmauer, magisches Quadrat, Ziffern in Rechnungen)',
      goal: 'Nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4: „Daten, Häufigkeit und Wahrscheinlichkeit“, „Gesetzmäßigkeiten“ und Problemlösen als prozessbezogene Kompetenz): Zufallsversuche einschätzen („sicher“, „möglich“, „unmöglich“, „am wahrscheinlichsten“), Daten aus Strichlisten und Säulendiagrammen auswerten, kombinatorische Aufgaben systematisch lösen (Baumdiagramm, geordnetes Aufschreiben), Gesetzmäßigkeiten in Zahlen- und Figurenfolgen erkennen und fortsetzen und Rätsel mit mehreren Bedingungen durch Ausprobieren, Ausschließen und Schlussfolgern lösen. Logikrätsel, Waagen-, Zahlenmauer- und Magische-Quadrat-Aufgaben sind Denksport-Ergänzungen zu diesem Plan. Jede Aufgabe hat genau eine richtige Antwort; das wird beim Erzeugen jeder Aufgabe von einem zweiten, unabhängigen Löser nachgerechnet. Zahlenfolgen gelten nur, wenn alle passenden einfachen Regeln (plus, mal, durch, abwechselnd, wachsende Schritte, Summe der zwei Zahlen davor) dieselbe Fortsetzung ergeben. Die Schwierigkeit passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät (beim Logikrätsel wird der Hinweis markiert, mit dem man beginnt); nach dem zweiten wird die Lösung gezeigt.',
      levels: Array.from({ length: 8 }, (_, i) => `Stufe ${i + 1}: ` + N.SKILLS.map((s) => `${s.title} – ${s.levels[i]}`).join(' | ')),
      tip: 'Knobeln heißt: ausprobieren, aufschreiben, ausschließen. Lassen Sie Ihr Kind laut erzählen, was es schon weiß, und ermutigen Sie es, Möglichkeiten geordnet aufzuschreiben (zuerst alle mit Rot, dann alle mit Blau …), damit keine fehlt und keine doppelt vorkommt. Bei Logikrätseln hilft es, zuerst den Hinweis zu suchen, der eine Möglichkeit ganz festlegt. Bei Zahlenfolgen: Was ist von einer Zahl zur nächsten gleich geblieben? Bei Zufallsfragen: Wie viele günstige Fälle gibt es, wie viele insgesamt? Spielen Sie zu Hause mit Würfeln, Karten, Stiften und Waagen (Küchenwaage) und lassen Sie Ihr Kind Vorhersagen machen.',
    },
    task,
  });
})();
