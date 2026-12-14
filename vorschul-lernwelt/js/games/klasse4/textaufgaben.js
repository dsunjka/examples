/* ==========================================================================
   Spiel „Rechen-Reporter“ 📰 (Mathe-Arena, Klasse 4): Textaufgaben nach dem LehrplanPLUS Bayern (Jahrgangsstufe 4, „Sachrechnen“ und „Problemlösen“).

   Eine ruhige Redaktion: jede gelöste Aufgabe ist eine Meldung (eine Runde = acht Meldungen), jede Antwort auf Anhieb legt ein Sternchen dazu.
   Sechs Fertigkeiten mit je acht Stufen (js/games/klasse4/text-tasks.js, Szenen und Daten in text-szenen.js): Fragen finden, Rechnung wählen
   (mit Überschlag und Rechenwegen vergleichen), Angaben prüfen (unnötig, fehlend, Ablenker), Diagramme und Tabellen lesen, zwei Schritte, mehrere Schritte.
   Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben
   kommen „morgen“ wieder. Eine Runde hat 8 Aufgaben; zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Didaktik wie im Größen-Markt: nach dem ersten Fehler ein knapper Tipp „So geht’s“ (verrät die Lösung nicht) und ein zweiter Versuch,
   nach dem zweiten Fehler wird die Lösung mit dem Rechenweg gezeigt. Eingaben nur per Antippen oder über den Zahlenblock. Vorlesen: nur auf Tipp
   (Flo/🔊), Gerätestimme, keine Aufnahmen. Diagramme werden nicht vorgelesen (sie sind zum Ablesen da).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const X = K.tx;

  K.registerSkills('rechen-reporter', X.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  /** Fürs Vorlesen: Rechenzeichen und Einheiten als Wörter, Tausenderpunkte weg. */
  const spoken = (s) => String(s)
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d) ?€/g, '$1 Euro').replace(/(\d) ?km(?![A-Za-zÄÖÜäöüß])/g, '$1 Kilometer').replace(/(\d) ?kg(?![A-Za-zÄÖÜäöüß])/g, '$1 Kilogramm')
    .replace(/(\d) g(?![A-Za-zÄÖÜäöüß])/g, '$1 Gramm').replace(/(\d) ?cm(?![A-Za-zÄÖÜäöüß])/g, '$1 Zentimeter').replace(/(\d) ?m²/g, '$1 Quadratmeter').replace(/(\d) m(?![A-Za-zÄÖÜäöüß²])/g, '$1 Meter')
    .replace(/ · /g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/ − /g, ' minus ').replace(/ \+ /g, ' plus ')
    .replace(/[„“]/g, '');
  const sig = (t) => t.q + '|' + JSON.stringify(t.a) + (t.fig ? JSON.stringify(t.fig.vals || t.fig.items) : '');
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 12) recent.shift();
    return t;
  }

  /* ---------------- Redaktion: Zeitungskopf mit acht Meldungen ---------------- */
  function press(ctx) {
    const R = ctx.round;
    const total = Math.max(1, ctx.total || 8);
    if (!R.stars) R.stars = [];
    const box = el('div.tx-press', { 'aria-hidden': 'true' });
    box.appendChild(el('span.tx-title', U.emoji('📰'), el('b', 'Rechen-Reporter')));
    const slips = el('div.tx-slips');
    const list = [];
    for (let i = 0; i < total; i++) {
      const c = el('span.tx-slip' + (i < ctx.index ? '.is-full' : '') + (R.stars[i] ? '.is-star' : ''), el('i'));
      list.push(c);
      slips.appendChild(c);
    }
    box.appendChild(slips);
    box.appendChild(el('span.tx-leg', `Meldung ${Math.min(ctx.index + 1, total)} von ${total}`));
    return {
      el: box,
      /** nach einer gelösten Aufgabe: die Meldung ist fertig (mit Sternchen, wenn auf Anhieb richtig) */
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
      const box = el('div.k4-pick.tx-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Die Redaktion wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      X.SKILLS.forEach((s) => {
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

  const WEG_SPLIT = ' Zwei Kinder rechnen so: ';
  /** Textkarte (Zeitungsmeldung): Einleitung, eine Angabe je Zeile, Hinweis, Frage; Diagramme und Rechenwege dazu */
  function storyCard(t) {
    const parts = [];
    let askText = t.ask || t.q;
    let ways = null;
    if (t.k === 'weg' && t.ways && askText.indexOf(WEG_SPLIT) > 0) {
      const i = askText.indexOf(WEG_SPLIT);
      ways = t.ways;
      askText = askText.slice(0, i);
    }
    if (t.lines) {
      const c = el('div.tx-card');
      if (t.intro) c.appendChild(el('div.tx-intro', t.intro));
      const ul = el('ul.tx-facts');
      t.lines.forEach((l) => ul.appendChild(el('li', l)));
      c.appendChild(ul);
      if (t.note) c.appendChild(el('div.tx-hint', t.note));
      parts.push(c);
    }
    const q = el('div.k4-q.tx-q' + (askText.length > 150 ? '.is-xlong' : askText.length > 80 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, askText);
    let fig = null;
    if (t.fig) {
      fig = el('div.tx-fig.is-' + t.fig.t);
      fig.innerHTML = X.figHtml(t.fig); // eigene, geprüfte Zeichenketten aus dem Erzeuger (Zahlen und feste Namen)
    }
    return { parts, q, fig, ways };
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(X.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = X.build(skill, due.k, due.p); if (X.lint(t).length) t = null; else t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => X.gen(skill, K.level(skill)), R.recent, 4);
    const def = X.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.tx-wrap.is-' + t.ui + '.k-' + t.k + (t.fig ? '.has-fig' : ''));
    const pr = press(ctx);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const card = storyCard(t);
    ctx.stage.classList.add('scroll');
    const fb = feedback(wrap);
    const main = el('div.tx-main', chip);
    if (card.fig) main.appendChild(card.fig);
    card.parts.forEach((p) => main.appendChild(p));
    main.appendChild(card.q);
    if (card.ways) {
      const w = el('div.tx-ways');
      card.ways.forEach((e, i) => w.appendChild(el('div.tx-way' + (i ? '.is-b' : '.is-a'), el('b', 'Weg ' + 'AB'[i]), el('span.tx-expr', e))));
      main.appendChild(w);
      main.appendChild(el('div.tx-sub', 'Welcher Weg führt zum richtigen Ergebnis?'));
    }
    const input = el('div.tx-in');
    wrap.appendChild(pr.el);
    wrap.appendChild(main);
    ctx.instruct(spoken((t.fig ? t.fig.head + '. ' : '') + (t.k === 'weg' ? t.q : t.q)));

    let busy = false, resolveTask;
    const finished = new Promise((r) => { resolveTask = r; });
    let reveal = () => {}, resetInput = () => {}, lockInput = () => {};

    if (t.ui === 'pad') {
      const pad = K.keypad({ fields: t.fields, comma: false, onSubmit: (vals) => submit(vals) });
      ctx.onCleanup(() => pad.destroy());
      input.appendChild(pad.el);
      resetInput = () => pad.clear();
      lockInput = (on) => pad.lock(on);
      ctx.testSolve(() => { t.a.forEach((x, i) => pad.set(i, String(x))); pad.press('ok'); });
    } else {
      const long = t.opts.some((o) => o.length > 26);
      const list = el('div.tx-opts' + (long ? '.is-long' : '') + (t.k === 'rech' || t.k === 'weg' ? '.is-expr' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        const b = btn('.tx-opt', o, () => pickOpt(o, b), { 'data-opt': o });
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
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0; // eine gescrollte Auswahl oder Vor-Aufgabe darf die neue Aufgabe nicht verschieben
    K.settle(input); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    async function submit(given) {
      if (busy || !ctx.active) return;
      busy = true;
      const ok = X.check(t, given);
      if (ok) {
        lockInput(true);
        fb.set('ok', 'Richtig!');
        pr.advance(ctx.wrongCount === 0);
        await ctx.correct(card.q, { praise: false, say: '' });
        resolveTask();
        return;
      }
      const n = await ctx.wrong(card.q, { say: '', keep: true });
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
      const way = (t.way || []).length ? el('ol.tx-solve', ...t.way.map((l) => el('li', l))) : null;
      fb.set('miss', el('b', 'Die Lösung: '), t.show, t.why ? el('span.tx-why', ' ' + t.why) : null, way, el('div.tx-tipline', t.tip));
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
    id: 'rechen-reporter',
    area: 'mathe4',
    title: 'Rechen-Reporter',
    icon: '📰',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: X.ids,
    parent: {
      skill: 'Textaufgaben (Sachrechnen und Problemlösen): passende Fragen finden, die richtige Rechnung wählen, Überschlag, Rechenwege vergleichen, unnötige und fehlende Angaben erkennen, Diagramme, Preislisten und Tabellen lesen, Aufgaben mit zwei und mit mehreren Rechenschritten (auch mit Rest und „mindestens“)',
      goal: 'Sicherer Umgang mit Sachaufgaben nach dem LehrplanPLUS Bayern (Jahrgangsstufe 4, „Sachrechnen“ und „Problemlösen“): Aus einer Situation die Frage herauslesen und die passenden Angaben auswählen (auch wenn eine Angabe nicht gebraucht wird oder fehlt), eine Rechnung zum Text finden und mit Klammern schreiben, das Ergebnis überschlagen, Rechenwege vergleichen, Säulen-, Balken-, Strich- und Bilddiagramme, Preislisten und Tabellen lesen und mit den Werten rechnen, mehrschrittige Aufgaben lösen (Einkauf mit Rückgeld, Sparen, Eintritt, Fahrten, Verpacken) und bei Aufgaben mit Rest entscheiden, ob aufgerundet wird („Wie viele Busse werden mindestens gebraucht?“) oder nicht („Wie viele Tüten werden ganz voll?“). Es gibt keine Kommazahlen: Antworten sind ganze Zahlen mit Einheit. Die Texte sind kurz (eine Angabe pro Zeile), die Namen wechseln, jede Aufgabe hat genau eine richtige Antwort. Die Schwierigkeit passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät; nach dem zweiten wird der Rechenweg gezeigt.',
      levels: Array.from({ length: 8 }, (_, i) => `Stufe ${i + 1}: ` + X.SKILLS.map((s) => `${s.title} – ${s.levels[i]}`).join(' | ')),
      tip: 'Lassen Sie Ihr Kind den Text mit eigenen Worten erzählen und die Frage unterstreichen, bevor es rechnet. Hilfreich: Zahlen im Text einkreisen, überlegen, ob jede Zahl gebraucht wird, und zuerst grob überschlagen (rund rechnen). Bei Aufgaben mit Rest fragt man sich: Was passiert mit dem Rest? Wird noch ein Bus, eine Tüte, eine Kiste gebraucht (aufrunden) oder zählt nur, was ganz voll ist? Rechnen Sie im Alltag mit: Einkaufszettel, Fahrpläne, Tabellen in der Zeitung, Preislisten.',
    },
    task,
  });
})();
