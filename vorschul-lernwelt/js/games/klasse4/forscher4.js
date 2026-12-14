/* ==========================================================================
   Spiel „Forscherwelt“ 🔭 (Forscher-Labor, Klasse 4): Sachunterricht nach dem LehrplanPLUS Bayern (Heimat- und Sachunterricht 3/4, Natur und Umwelt).

   Vier Einheiten, je eine Fertigkeit mit acht Stufen: STROM, MAGNET, SCHALL, WETTER & ERDACHSE.
   Ablauf: Das Kind wählt eine Einheit (oder „Gemischt“). Zu einer Einheit gehört
     1. ein Forscher-Heft mit 4 bis 5 Erklärkarten (Text + selbstgezeichnete Abbildung, js/games/klasse4/forscher-daten.js, forscher-svg.js),
     2. Versuche zum Mitmachen (Stromkreis bauen, Magnete drehen, Saite zupfen, Erde auf der Bahn …, js/games/klasse4/forscher-exp.js),
     3. die Quiz-Runde: acht Fragen, die Stufe passt sich an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge),
     4. zwei Forscherkarten im Forscher-Album (Reihe „Forscher-Labor“): eine für „alles gelesen, alle Versuche gemacht, eine Runde gespielt“,
        eine fürs Können (Stufe 6 erreicht, mindestens 20 Aufgaben).
   Fragen: von Hand geschrieben, genau eine richtige Antwort, nach der Antwort „Warum?“, nach dem ersten Fehler ein Tipp (verrät die Lösung nicht),
   nach dem zweiten Fehler die Lösung. Fehlfragen kommen „morgen“ wieder (K.report mit { k: 'q', p: { i } } oder Rechenaufgabe { k: 'g', p: { g, t } }).
   Alles durch Antippen; keine Dauer-Animation; Vorlesen auf Tipp (Flo / 🔊), Gerätestimme, keine Aufnahmen.

   Zeitlimit: Das Forscher-Heft und die Versuche haben kein Rundenende. Während dieser freien Phase steht session.freePhase = true; dann greift
   die Gnadenfrist wie bei freien Spielen (app.js: enforceInGame). Die Quiz-Runde endet regulär am Rundenende (Tor).
   Spielstand: profile.k4.fo = { <Einheit>: { c: [gelesene Karten], x: [geschaffte Versuche] } } (FO.state), Fertigkeiten in profile.k4.skills.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const FO = K.fo;

  K.registerSkills('forscher4', FO.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const btn = (cls, kids, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), kids);
  const readMs = (text) => U.clamp(2400 + String(text || '').length * 38, 2400, 8500);
  const setFree = (on) => { const s = LT.engine && LT.engine.current; if (s) s.freePhase = !!on; };
  const recentIds = []; // zuletzt gestellte Fragen (über Runden hinweg, nur im Arbeitsspeicher)

  /* ---------------- Forscherkarten verdienen ---------------- */
  /** Einheitskarte: alles gelesen, alle Versuche geschafft und mindestens acht Aufgaben. Meisterkarte: Stufe 6 erreicht und mindestens 20 Aufgaben. */
  function awards(u) {
    const S = LT.k4s;
    if (!S || !S.cards || !S.cards.award || !K.cardData) return;
    const r = K.get(u.skill), T = FO.THRESH;
    const give = (id, what) => { const c = K.cardData.byId(id); if (c) S.cards.award(id, `Neue Forscherkarte: ${c.t} (${what})`); };
    if (FO.state.explored(u.id) && r.n >= T.UNIT_N) give(u.cardIds[0], 'alles erforscht');
    if ((Number(r.mx) || 0) >= T.MASTER_LV && r.n >= T.MASTER_N) give(u.cardIds[1], `Meister in „${u.title}“`);
  }
  /** Stand der Forscherkarte einer Einheit für die Anzeige */
  function rewardState(u) {
    const r = K.get(u.skill), S = LT.k4s;
    const owned = (id) => !!(S && S.cards && S.cards.copies && S.cards.copies(id) >= 1);
    return {
      read: FO.state.cards(u.id).length, readN: u.cards.length, done: FO.state.exps(u.id).length, doneN: u.exps.length,
      n: Math.min(r.n, FO.THRESH.UNIT_N), nN: FO.THRESH.UNIT_N, have: owned(u.cardIds[0]), master: owned(u.cardIds[1]),
    };
  }

  /* ---------------- Auswahl der Einheit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.fo-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Nur Quiz: Fragen aus allen vier Einheiten, fällige Wiederholungen zuerst')));
      const grid = el('div.k4-skills');
      FO.UNITS.forEach((u) => {
        const lv = K.level(u.skill), st = rewardState(u);
        grid.appendChild(el('button.k4-skill.fo-unit', { type: 'button', 'data-skill': u.skill, 'aria-label': `${u.title}, Stufe ${lv} von 8. Karten ${st.read} von ${st.readN}, Versuche ${st.done} von ${st.doneN}`, on: { click: () => done(u.skill) } },
          U.emoji(u.icon), el('span.k4-skill-name', u.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv),
          el('span.fo-unit-prog', `Heft ${st.read}/${st.readN} · Versuche ${st.done}/${st.doneN}`)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was willst du erforschen?'));
      box.appendChild(grid);
      box.appendChild(mix);
      ctx.stage.classList.add('scroll');
      ctx.stage.appendChild(box);
      ctx.setInstruction('Wähle eine Einheit oder „Gemischt“.');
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

  /* ---------------- Forscher-Heft und Versuche (freie Phase) ---------------- */
  function hub(ctx, u) {
    return new Promise((resolve) => {
      setFree(true);
      ctx.onCleanup(() => setFree(false));
      ctx.stage.classList.add('scroll');
      const wrap = el('div.fo-wrap.fo-hub', { 'data-unit': u.id });
      ctx.stage.appendChild(wrap);
      const show = (...kids) => { U.clear(wrap); wrap.classList.remove('is-exp'); kids.forEach((k) => k && wrap.appendChild(k)); ctx.stage.scrollTop = 0; };
      const head = (text, back) => el('div.fo-head', back ? btn('.fo-back', '‹ Zurück', back, { 'data-act': 'back' }) : null, el('h2.fo-h', U.emoji(u.icon), ' ', text));
      const start = () => { if (!ctx.active) return; setFree(false); wrap.remove(); resolve(); };

      /* Startseite der Einheit */
      function home() {
        const st = rewardState(u), lv = K.level(u.skill);
        const reward = el('div.fo-reward' + (st.have ? '.is-have' : ''), { 'data-reward': u.cardIds[0] },
          U.emoji('🃏'), el('span.fo-reward-text',
            el('b', st.have ? 'Forscherkarte im Album ✓' : 'Forscherkarte verdienen'),
            st.have ? null : el('small', `Heft ${st.read}/${st.readN} · Versuche ${st.done}/${st.doneN} · Aufgaben ${st.n}/${st.nN}`)));
        const startBtn = btn('.fo-big.fo-start', [U.emoji('🎯'), el('span.fo-big-text', el('b', 'Quiz-Runde starten'), el('small', `Stufe ${lv} · acht Fragen mit „Warum?“`))], start, { 'data-act': 'quiz', 'data-test-correct': '1' });
        ctx.testSolve(() => startBtn.click());
        ctx.markTest(startBtn);
        show(
          head(u.title),
          el('p.fo-blurb', u.blurb + '.'),
          el('div.k4-chip', el('span.k4-chip-name', 'Deine Stufe'), el('span.k4-chip-lv', `Stufe ${lv}`), pips(lv)),
          el('div.fo-menu',
            btn('.fo-big', [U.emoji('📖'), el('span.fo-big-text', el('b', 'Forscher-Heft lesen'), el('small', `${st.read} von ${st.readN} Karten gelesen`))], () => cardsView(Math.min(st.read, u.cards.length - 1)), { 'data-act': 'cards' }),
            btn('.fo-big', [U.emoji('🧪'), el('span.fo-big-text', el('b', 'Versuche machen'), el('small', `${st.done} von ${st.doneN} geschafft`))], expList, { 'data-act': 'exps' }),
            startBtn),
          reward);
        ctx.setInstruction(`${u.title}. Lies das Forscher-Heft, mach Versuche oder starte die Quiz-Runde.`);
      }

      /* Erklärkarten */
      function cardsView(i) {
        const c = u.cards[i];
        FO.state.readCard(u.id, i);
        awards(u);
        const figs = el('div.fo-figs');
        (c.figs || []).forEach((n) => figs.appendChild(el('div.fo-fig', { html: FO.svg(n) })));
        const dots = el('div.fo-dots', { 'aria-hidden': 'true' });
        u.cards.forEach((_, k) => dots.appendChild(el('i' + (k === i ? '.now' : FO.state.cards(u.id).indexOf(k) >= 0 ? '.done' : ''))));
        const prev = i > 0 ? btn('.fo-nav', '‹ Zurück', () => cardsView(i - 1), { 'data-act': 'prev' }) : btn('.fo-nav', '‹ Übersicht', home, { 'data-act': 'prev' });
        const next = i < u.cards.length - 1 ? btn('.fo-nav.is-main', 'Weiter ›', () => cardsView(i + 1), { 'data-act': 'next' }) : btn('.fo-nav.is-main', 'Fertig ✓', home, { 'data-act': 'next' });
        show(
          head(`Karte ${i + 1} von ${u.cards.length}`, home),
          el('article.fo-card', el('h3.fo-card-t', c.t), figs, el('p.fo-card-text', c.text)),
          dots,
          el('div.fo-navrow', prev, next));
        ctx.instruct(`${c.t}. ${c.text}`);
      }

      /* Versuche */
      function expList() {
        const done = FO.state.exps(u.id);
        const list = el('div.fo-explist');
        u.exps.forEach((e) => {
          const ok = done.indexOf(e.id) >= 0;
          list.appendChild(btn('.fo-big.fo-expbtn' + (ok ? '.is-done' : ''), [U.emoji(ok ? '✅' : '🧪'), el('span.fo-big-text', el('b', e.title), el('small', e.goal))], () => expView(e), { 'data-exp': e.id }));
        });
        show(head('Versuche', home), list);
        ctx.setInstruction('Wähle einen Versuch.');
      }
      function expView(e) {
        const host = el('div.fo-exp', { 'data-exp-view': e.id });
        const api = {
          done() {
            if (!ctx.active) return;
            if (FO.state.doneExp(u.id, e.id)) {
              LT.sfx.play('star');
              LT.ui.toast(`Versuch geschafft: ${e.title}`, 2200, { say: false });
            }
            awards(u);
            host.classList.add('is-done');
          },
          later: (fn, ms) => ctx.timeout(fn, ms),
          alive: () => ctx.active,
        };
        const run = FO.exp[`${u.id}.${e.id}`];
        // Spalte links: Kopf, Aufgabe und Häkchenliste; rechts: Abbildung, Hinweis und Bedienung (im Querformat nebeneinander, im Hochformat untereinander)
        const side = el('div.fo-side', head(e.title, expList), el('p.fo-goal', e.goal));
        show(side, host);
        wrap.classList.add('is-exp');
        try { run(host, api); } catch (err) { console.error(err); host.appendChild(el('p.fo-note', 'Dieser Versuch geht gerade nicht.')); }
        const goalList = host.querySelector(':scope > .fo-goals');
        if (goalList) side.appendChild(goalList);
        ctx.setInstruction(e.goal);
      }
      home();
    });
  }

  /* ---------------- Frage auswählen ---------------- */
  function chooseQuestion(u, lv) {
    const fresh = (q) => recentIds.indexOf(q.id) < 0;
    const due = K.due(u.skill);
    if (due) {
      const q = FO.rebuild(due.k, due.p);
      if (q && fresh(q)) return Object.assign({}, q, { review: true });
    }
    if (Math.random() < 0.3) { const g = FO.generate(u.id, lv); if (g && fresh(g)) return g; }
    let pool = u.quiz.filter((q) => (q.lv === lv || (q.lv === lv - 1 && Math.random() < 0.35)) && fresh(q));
    if (!pool.length) pool = u.quiz.filter((q) => Math.abs(q.lv - lv) <= 1 && fresh(q));
    if (!pool.length) pool = u.quiz.filter((q) => q.lv === lv);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function feedback(host) {
    const fb = el('div.k4-fb', { role: 'status', 'aria-live': 'polite' });
    host.appendChild(fb);
    return {
      set(kind, ...kids) { fb.className = 'k4-fb' + (kind ? ' is-' + kind : ''); U.clear(fb); kids.forEach((k) => k && fb.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); },
      el: fb,
    };
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.init) { R.init = true; R.skill = undefined; R.last = null; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
      if (R.skill) {
        await hub(ctx, FO.bySkill(R.skill));
        if (!ctx.active) return;
      }
    }
    const skill = R.skill || K.pick(FO.ids, { last: R.last });
    R.last = skill;
    const u = FO.bySkill(skill);
    const lvBefore = K.level(skill);
    const q = chooseQuestion(u, lvBefore);
    recentIds.push(q.id);
    if (recentIds.length > 16) recentIds.shift();
    const opts = FO.options(q);

    const wrap = el('div.fo-wrap.fo-quiz', { 'data-q': q.id });
    const chip = el('div.k4-chip', U.emoji(u.icon), el('span.k4-chip-name', u.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      q.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const qLen = q.q.length;
    const qEl = el('div.k4-q.fo-q' + (qLen > 110 ? '.is-xlong' : qLen > 70 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, q.q);
    ctx.stage.classList.add('scroll');
    const fb = feedback(wrap);
    const main = el('div.fo-main', chip, qEl);
    if (q.fig) main.appendChild(el('div.fo-fig.fo-qfig', { html: FO.svg(q.fig, { cap: false }) }));
    const list = el('div.fo-opts', { role: 'group', 'aria-label': 'Antworten' });
    const input = el('div.fo-in', list);
    wrap.appendChild(main);
    ctx.instruct(q.q);

    let busy = false, resolveTask, finishedOnce = false;
    const finished = new Promise((r) => { resolveTask = r; });
    const done = () => { if (finishedOnce) return; finishedOnce = true; resolveTask(); };
    const weiter = (ms) => {
      const b = el('button.k4-next.fo-next', { type: 'button', on: { click: done } }, 'Weiter');
      input.appendChild(b);
      ctx.testSolve(() => b.click());
      ctx.markTest(b);
      if (ms) ctx.timeout(done, ms);
    };
    const bs = opts.map((o) => {
      const b = btn('.fo-opt', o, () => choose(o, b), { 'data-opt': o });
      list.appendChild(b);
      return b;
    });
    const right = bs[opts.indexOf(q.a)];
    right.setAttribute('data-test-correct', '1');
    ctx.testSolve(() => right.click());
    const lock = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
    const choose = async (o, b) => {
      if (busy || b.disabled || !ctx.active) return;
      busy = true;
      if (o === q.a) {
        lock(true);
        right.classList.add('is-right');
        fb.set('ok', 'Richtig! ', el('b', 'Warum? '), q.why);
        await ctx.correct(qEl, { praise: false, say: '' });
        weiter(readMs(q.why));
        return;
      }
      b.classList.add('is-out'); b.disabled = true;
      const n = await ctx.wrong(qEl, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint');
        fb.set('tip', el('b', 'Tipp: '), q.tip);
        busy = false;
        return;
      }
      wrap.classList.add('is-hint', 'is-miss');
      lock(true);
      bs.forEach((x) => { x.classList.remove('is-out'); x.disabled = true; });
      right.classList.add('is-right');
      fb.set('miss', el('b', 'Die Lösung: '), q.a, el('br'), el('b', 'Warum? '), q.why);
      weiter();
    };
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, q.gen ? { k: 'g', p: q.gen, review: !!q.review } : { k: 'q', p: { i: q.id }, review: !!q.review });
    ctx.track(skill, firstTry);
    awards(u);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${u.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'forscher4',
    area: 'sach4',
    title: 'Forscherwelt',
    icon: '🔭',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: FO.ids,
    parent: {
      skill: 'Sachunterricht (Heimat- und Sachunterricht, Natur und Umwelt): Strom und Stromkreis, Leiter und Nichtleiter, Magnetismus und Kompass, Schall (Schwingung, Tonhöhe, Echo), Wetter, Wasserkreislauf sowie Tag und Nacht und Jahreszeiten durch die geneigte Erdachse',
      goal: 'Naturwissenschaftliches Denken nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4): Das Kind liest kurze Erklärkarten, probiert Versuche selbst aus (einen Stromkreis bauen, Magnete anziehen und abstoßen lassen, eine Saite zupfen, die Erde um die Sonne laufen lassen, den Wasserkreislauf ordnen, eine Wetterstation ablesen) und beantwortet Quizfragen. Jede Frage hat genau eine richtige Antwort; danach erklärt „Warum?“ den Zusammenhang, nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät. Die vier Einheiten haben je acht Stufen (Wissen, Anwenden, Schlussfolgern) und passen sich je Einheit automatisch an: nach drei richtigen Antworten in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlfragen kommen am nächsten Tag noch einmal. Für „alles gelesen, alle Versuche gemacht und eine Runde gespielt“ gibt es eine Forscherkarte im Forscher-Album, für Können (Stufe 6, 20 Aufgaben) eine zweite. Alle Texte und Fragen sind von Hand geschrieben und gegen Fachquellen geprüft; mit Zahlen wird gerundet gerechnet (Schall etwa 340 m pro Sekunde, 3 Sekunden Blitz bis Donner etwa 1 Kilometer). Aus Sicherheitsgründen werden nur Batterien genutzt: Die Steckdose ist in keinem Versuch ein Thema, außer als Warnung.',
      levels: [
        'Stufe 1 (Wissen): Grundbegriffe erkennen – Quelle und Verbraucher, Leiter, Nord- und Südpol, Schwingung und Echo, Tag und Nacht, Niederschlag; zwei bis drei Antworten',
        'Stufe 2 (Wissen): Eigenschaften und Zuordnungen – Leiter und Nichtleiter, magnetische Stoffe, Tonhöhe und Lautstärke, Messgeräte, Reihenfolge der Jahreszeiten',
        'Stufe 3 (Anwenden): einfache Fälle durchdenken – Lücke im Stromkreis, einen Magneten teilen, Saitenlänge, Sommer und Winter auf beiden Halbkugeln; bis zu vier Antworten; erste Echo-Aufgaben mit Zahlen',
        'Stufe 4 (Anwenden): Reihe und parallel, anziehen und abstoßen, Schall in verschiedenen Stoffen, Gewitterentfernung berechnen (Sekunden : 3), Wolkenarten',
        'Stufe 5 (Anwenden): Energieumwandlung, Kompass und Himmelsrichtungen, Echo-Entfernung, Wasserkreislauf, Hoch und Tief, Windfahne',
        'Stufe 6 (Schlussfolgern): aus Beobachtungen auf Ursachen schließen – Lichterkette in Reihe, Kurzschluss, dicke und dünne Saiten, Jahreszeiten ohne Neigung, Schalllaufzeit berechnen',
        'Stufe 7 (Schlussfolgern): Versuche bewerten und Fehlvorstellungen erkennen – Leitfähigkeit prüfen, Kompass in der Nähe von Eisen, Sommer- und Wintersonne, Barometer und Wetter',
        'Stufe 8 (Schlussfolgern): mehrstufige Aufgaben – drei Lampen in Reihe oder parallel, Energieketten, Pole bestimmen, Südhalbkugel, Niederschlagsmenge, Echo-Entfernung aus der Zeit'
      ],
      tip: 'Lassen Sie Ihr Kind einen Versuch zeigen und erklären („Was passiert, wenn …?“). Zu Hause lassen sich viele Versuche leicht nachmachen: Stromkreis mit Flachbatterie (4,5 Volt) und Glühlämpchen, nie mit der Steckdose; Magnet und verschiedene Gegenstände; ein Lineal über der Tischkante; eine Taschenlampe als Sonne und ein Globus mit geneigter Achse. Beim Gewitter hilft die Zählregel: Sekunden zwischen Blitz und Donner geteilt durch 3 ergibt etwa die Kilometer. Bei Tipps zu Strom gilt immer: Experimente nur mit Batterien, nie mit Netzstrom.',
    },
    task,
  });
})();
