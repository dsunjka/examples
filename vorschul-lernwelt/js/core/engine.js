/* ==========================================================================
   LT.engine – Spiel-Registrierung und Rundenablauf.

   ---------------------------------------------------------------
   SPIEL-SCHNITTSTELLE (für alle Spiele in js/games/**)
   ---------------------------------------------------------------
   LT.registerGame({
     id: 'zaehlen',              // eindeutig, a-z0-9-
     area: 'zahlen',             // zahlen | sprache | formen | denken | welt | werkstatt
     title: 'Wie viele?',        // kurzer, kindgerechter Titel
     icon: '🍎',                 // Emoji für die Spielkarte
     levels: 4,                  // Anzahl Schwierigkeitsstufen (1..n)
     rounds: 5,                  // Aufgaben pro Runde (nur type 'tasks', Standard 5)
     type: 'tasks',              // 'tasks' (Standard) | 'single' | 'free'
     intro: 'Zähle die Dinge!',  // (optional) einmal zu Rundenbeginn vorgelesen
     parent: {                   // Infos für den Elternbereich
       skill: 'Zählen & Mengen erfassen',
       goal: 'Was das Kind hier lernt …',
       levels: ['Stufe 1: …', 'Stufe 2: …'],
       tip: 'Idee für den Alltag …',
     },
     // type 'tasks':  wird für jede Aufgabe aufgerufen; Promise auflösen, wenn die Aufgabe fertig ist.
     async task(ctx) { … },
     // type 'single' | 'free': wird einmal aufgerufen; Promise auflösen, wenn das Spiel fertig ist.
     //   Rückgabe optional { score: 0..1 }  (sonst aus ctx.correct/ctx.wrong berechnet)
     async play(ctx) { … },
   });

   ctx (Kontext je Aufgabe):
     ctx.stage           – leeres <div class="stage">, hier wird gezeichnet
     ctx.level           – aktuelle Stufe (1..levels), ctx.maxLevel
     ctx.index/ctx.total – Nummer der Aufgabe in der Runde (0-basiert) / Anzahl
     ctx.name            – Name des Kindes ('' wenn nicht gesetzt)
     ctx.util, ctx.ui, ctx.sfx, ctx.lex (Bild-Wort-Lexikon), ctx.el (= util.el)
     ctx.say(text)       – vorlesen (Promise)
     ctx.instruct(text)  – vorlesen UND als „Nochmal hören“-Text merken (🔊-Knopf / Flo antippen)
     ctx.setInstruction(text) – nur merken
     ctx.correct(node?, {say, praise:false}) – positives Feedback (Ton, Animation, Lob). Promise.
     ctx.wrong(node?, {say, keep})           – sanftes Feedback (keep: Kachel bleibt bedienbar), zählt Fehlversuch. Promise<Anzahl Fehler>.
     ctx.hint(node)      – Element pulsierend hervorheben (Hilfestellung)
     ctx.choices(items, opts) – Auswahl-Kacheln (siehe unten). Promise<gewähltes richtiges Item>.
     ctx.sleep(ms)       – warten (im Testmodus verkürzt)
     ctx.active          – false, sobald das Kind das Spiel verlassen hat → Schleifen/Timer beenden!
     ctx.onCleanup(fn), ctx.timeout(fn, ms), ctx.interval(fn, ms), ctx.listen(target, ev, fn)
     ctx.wrongCount      – Fehlversuche in dieser Aufgabe
     ctx.testSolve(fn)   – Auto-Löser für den Testmodus registrieren (für Spiele ohne ctx.choices)

   ADAPTIV LERNEN (siehe auch LT.progress.itemResult):
     ctx.taskLevel       – Stufe DIESER Aufgabe: ctx.level ± Anpassung innerhalb der Runde.
                           Nach 3 Aufgaben in Folge auf Anhieb → eine „Knobel-Aufgabe“ der nächsten Stufe,
                           nach 2 Aufgaben mit Fehlern (oder 3 Fehlern in einer) → eine Stufe leichter.
                           Spiele lesen ihre Stufen-Einstellungen aus ctx.taskLevel statt ctx.level.
     ctx.flow            – -1 (leichter) | 0 | +1 (kniffliger); auch auf Stufe 1/Höchststufe nutzbar
                           (opts.startFlow = −1: Runde beginnt mit flow −1; opts.floor: taskLevel nie darunter)
                           (z. B. weniger/mehr Auswahl). ctx.stretch = true bei Knobel-Aufgabe.
     ctx.params          – Parameter der Reise-Station (immer ein Objekt, sonst {}), z. B.
                           { letters: 'MAOL' } (Buchstaben-Paket). Unbekannte params ignorieren.
     ctx.capped          – true: taskLevel wird nie über ctx.level gezogen (keine Knobel-Aufgabe
                           der nächsten Stufe; ctx.flow = +1 darf weiter „mehr Auswahl“ heißen).
                           Gilt, wenn params.capLevel (true oder Zahl = Obergrenze), params.letters
                           gesetzt ist, oder das Spiel def.noFlowUp hat:
                             noFlowUp: true      – immer,
                             noFlowUp: 'reise'   – nur wenn das Spiel aus Flos Reise kommt,
                             noFlowUp: (params, opts) => bool.
     ctx.item(pool, keyFn, {fresh, avoid}) – wählt den Lerninhalt der Aufgabe aus pool:
                           1. in dieser Runde falsch gelöste Inhalte (1–2 Aufgaben später nochmal),
                           2. Aufwärmen: erste Aufgabe ein sicher gekonnter Inhalt,
                           3. fällige Wiederholungen früherer Tage (höchstens 2 pro Runde),
                           4. sonst zufällig ohne direkte Wiederholung (wie U.pickFresh).
                           keyFn(x) → kurzer, LESBARER Schlüssel (‚b‘, ‚7‘, ‚Haus – Maus‘) – erscheint im Elternbereich.
                           Der Inhalt wird automatisch protokolliert (auf Anhieb richtig = gewusst).
                           ctx.isReview = true, wenn es eine Wiederholung ist.
     ctx.track(key, ok?) – Inhalt manuell protokollieren (ok weglassen = „auf Anhieb gelöst?“ am Aufgabenende).
                           Bei type 'single'/'free' immer mit ok aufrufen.
     ctx.helpStep        – Hilfe-Stufe nach Fehlern (für Spiele mit eigener Bedienung):
                           0 keine, 1 Frage wiederholen/erklären, 2 Denkanstoß, 3 vormachen.

   HILFE-LEITER in ctx.choices (automatisch):
     1. Fehler  → opts.explain(gewählt, richtig) erklärt den Fehler („Das sind fünf. Wir suchen eins mehr.“);
                  ohne explain: Ermutigung + Frage wiederholen.
     hintAfter (Std. 2) Fehler → Denkanstoß opts.hintSay(richtig) + eine falsche Kachel verschwindet.
     hintAfter+1 Fehler      → vormachen: richtige Kachel leuchtet, opts.modelSay(richtig).
     Danach kommt derselbe Inhalt in der Runde noch einmal („Zwillingsaufgabe“), wenn ctx.item benutzt wird.
     Bereits falsch angetippte Kacheln zählen nicht doppelt. Bei ctx.flow < 0 und ≥ 4 Kacheln
     fällt eine falsche Kachel weg (opts.ease: false schaltet das ab).
     ctx.markTest(node)  – im Testmodus Element als „als Nächstes antippen“ markieren
                           (dieselbe Markierung nutzt Flo beim Vormachen, siehe unten)

   VORMACHEN BEIM ERSTEN KONTAKT (Modelling, nur type 'tasks'):
     Spielt ein Kind ein Spiel zum allerersten Mal (LT.progress kennt noch keine Aufgabe/Runde),
     macht Flo die erste Aufgabe einmal vor: „Schau, ich zeige es dir einmal.“ → die richtige
     Antwort leuchtet, ein Zeigefinger zeigt darauf, Flo tippt sie an → „So geht das!“ →
     „Jetzt du!“ → die Runde beginnt mit voller Aufgabenzahl. Die vorgemachte Aufgabe zählt
     nicht (Wertung, Sterne, Inhalte, Anpassung). Erkannt wird die richtige Antwort über
     denselben Weg wie in den Tests: ctx.markTest (ctx.choices markiert die richtige Kachel)
     oder der Auto-Löser ctx.testSolve. Der Löser allein zeigt nichts – er macht beim Vormachen
     nur eine Aufgabe fertig, bei der Flo schon ein markiertes Ziel angetippt hat; gibt es nur
     einen Löser, macht Flo nichts vor („Jetzt du!“, die Aufgabe zählt normal). Hat Flo eine
     Aufgabe schon teilweise vorgemacht und kommt nicht weiter, macht das Kind sie fertig,
     sie zählt aber nicht. Spiele, bei denen das nicht geht, setzen
     def.noDemo: true (oder stehen in E.NO_DEMO). Einstellung „Erste Aufgabe vormachen“
     (settings.demoFirst, Standard an). Im Testmodus aus, außer LT.test.demo(true).

   ctx.choices(items, opts)
     items: [{ content: '🍎' | Node, correct: true|false, say: 'Apfel', label, text: true, value }]
     opts:  { columns, size: 'small'|'large'|'wide', container (Standard: neue .choices in stage),
              nameFirst: true  → Flo zeigt vorher auf jede Kachel und nennt das Wort (item.say),
              sayButton: true  → kleiner 🔊-Knopf auf jeder Kachel,
              hintAfter: 2     → Hilfe-Leiter (s. o.): Denkanstoß nach so vielen Fehlern, danach vormachen,
              shuffle: true, praise, correctSay, wrongSay, hintSay, explain(wrong, right), modelSay(right), ease,
              onWrong: async (item, tile, wrongCount) => {…}  – nach dem Fehler-Feedback, Eingabe solange gesperrt,
              onCorrect(item, tile) }
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;

  LT.games = LT.games || {};
  LT.gameOrder = LT.gameOrder || [];

  LT.registerGame = function (def) {
    if (!def || !def.id) throw new Error('registerGame: id fehlt');
    def.levels = def.levels || 1;
    def.type = def.type || 'tasks';
    def.rounds = def.rounds || 5;
    if (LT.games[def.id]) console.warn('Spiel doppelt registriert:', def.id);
    LT.games[def.id] = def;
    LT.gameOrder.push(def.id);
    return def;
  };

  const E = { current: null };
  const STRETCH_SAY = [
    'Das klappt richtig gut! Jetzt kommt eine Knobel-Aufgabe.',
    'Super! Traust du dich an eine kniffligere Aufgabe?',
    'Du bist ja schon richtig fit! Hier ist eine Knobel-Aufgabe für dich.',
  ];
  E.STRETCH_SAY = STRETCH_SAY;
  /** Sätze beim Vormachen der ersten Aufgabe (Reihenfolge: Ansage, Rückmeldung, Übergabe). */
  const DEMO_SAY = ['Schau, ich zeige es dir einmal.', 'So geht das!', 'Jetzt du!'];
  E.DEMO_SAY = DEMO_SAY;
  /**
   * Spiele ohne Vormachen: freie/einmalige Spiele (Malen, Memory, Filme, Forscherwelt) sind
   * ohnehin ausgeschlossen (nur type 'tasks'). Hier zusätzlich Spiele mit Zeichnen/Nachspuren
   * oder solche, die ihre richtige Antwort nur im Testmodus markieren.
   */
  const NO_DEMO = ['nachspuren', 'punkte-verbinden', 'ausmalen', 'memory', 'reime', 'silben', 'oberbegriffe'];
  E.NO_DEMO = NO_DEMO;
  E.testDemo = false; // Testmodus: Vormachen nur, wenn ein Test es gezielt einschaltet

  function stopCurrent() {
    const s = E.current;
    if (!s) return;
    s.aborted = true;
    for (const fn of s.cleanups.splice(0)) {
      try { fn(); } catch (e) { console.error(e); }
    }
    LT.speech.stop();
    E.current = null;
    if (LT.test) LT.test.solver = null;
  }
  E.stop = stopCurrent;

  /**
   * Spiel starten.
   * opts: { level (erzwingen), params (Reise-Station → ctx.params), from ('reise' | 'home' | 'area'),
   *         startFlow (−1: Runde startet leichter, z. B. zweiter Versuch einer Reise-Station),
   *         floor (Untergrenze für ctx.taskLevel, z. B. Stationsstufe: leichter heißt dann
   *         „weniger Auswahl auf derselben Stufe“, nicht „Inhalte der Stufe darunter“),
   *         preSay (einmal vor dem Spiel sprechen, z. B. Flos 🌱-Tipp; nicht bei „Nochmal“),
   *         demo: false (kein Vormachen), onExit(result|null), onAgain, exitLabel }
   */
  E.start = function (gameId, opts = {}) {
    if (LT.voice) LT.voice.preloadGame(gameId);
    const def = LT.games[gameId];
    if (!def) {
      LT.ui.toast('Dieses Spiel gibt es noch nicht.');
      return;
    }
    stopCurrent();
    const demo = demoWanted(def, opts);
    const rec = LT.progress.game(gameId);
    const level = U.clamp(opts.level || rec.level || 1, 1, def.levels);
    const params = opts.params && typeof opts.params === 'object' ? opts.params : {};
    const startFlow = opts.startFlow < 0 ? -1 : 0;
    const floor = U.clamp(Number(opts.floor) || 1, 1, level);
    const session = {
      id: gameId,
      def,
      level,
      params,
      cap: flowCap(def, level, params, opts),
      aborted: false,
      cleanups: [],
      results: [],
      stats: { correct: 0, wrong: 0 },
      // Anpassung innerhalb der Runde
      flow: startFlow, floor, streakOk: 0, streakBad: 0,
      requeue: [], // [{ key, at }] in dieser Runde falsch gelöste Inhalte
      reviews: 0, usedKeys: [],
      instruction: '',
      startedAt: Date.now(),
      opts,
      demoPlanned: demo,
      demo: null, // während des Vormachens: { ctx, marks, solver }
      demoShown: false, // erste Aufgabe wurde vorgemacht (zählt nicht)
      demoDone: false, // Vormachen ganz vorbei („Jetzt du!“ gesagt)
    };
    E.current = session;

    const area = LT.areaById(def.area);
    const total = def.type === 'tasks' ? def.rounds : 0;
    const dots = el('div.dots', { 'aria-hidden': 'true' });
    for (let i = 0; i < total; i++) dots.appendChild(el('i.dot'));
    const replayBtn = LT.ui.speakButton(() => session.instruction, { cls: 'replay' });
    const { screen } = LT.ui.screen({
      area,
      className: 'game-screen game-' + gameId,
      title: def.title,
      icon: def.icon,
      onBack: () => exit(session, null),
      backIcon: '⬅️',
      right: [total ? dots : null, replayBtn],
      place: { kind: 'game', id: def.area }, // 3D: Insel des Spiels als ruhiger Hintergrund
    });
    const stage = el('div.stage');
    screen.appendChild(stage);
    session.stage = stage;
    session.dots = dots;
    LT.ui.setMascot({ big: false, hidden: false });
    LT.ui.onMascotTap = () => session.instruction && LT.speech.say(session.instruction);

    run(session).catch((err) => {
      console.error('Fehler im Spiel', gameId, err);
      if (!session.aborted) {
        LT.ui.toast('Hoppla! Da ist etwas schiefgelaufen.');
        exit(session, null);
      }
    });
    return session;
  };

  /**
   * Obergrenze für ctx.taskLevel (null = keine): Stationsstufe bei params.capLevel,
   * params.letters oder def.noFlowUp (siehe Kopf). Eine Zahl in capLevel ist die Obergrenze.
   */
  function flowCap(def, level, params, opts) {
    let on = false;
    if (params.capLevel || params.letters) on = true;
    const n = def.noFlowUp;
    if (n === true) on = true;
    else if (n === 'reise' && opts.from === 'reise') on = true;
    else if (typeof n === 'function') {
      try { if (n(params, opts)) on = true; } catch (e) { console.error(e); }
    }
    if (!on) return null;
    return typeof params.capLevel === 'number' ? Math.max(level, params.capLevel) : level;
  }
  E.flowCap = flowCap;

  /** Ist Vormachen eingeschaltet (Elternbereich; im Testmodus nur auf Wunsch eines Tests)? */
  E.demoEnabled = function () {
    const s = LT.progress.settings();
    if (s.demoFirst === false) return false;
    return !LT.config.test || !!E.testDemo;
  };
  /** Kann Flo bei diesem Spiel die erste Aufgabe vormachen? (ohne Blick auf den Lernstand) */
  E.canDemo = (def) => !!def && def.type === 'tasks' && !def.noDemo && def.area !== 'kino' && !/^film-/.test(def.id) && !NO_DEMO.includes(def.id);
  /** Erster Kontakt: Spiel noch nie (auch nicht teilweise) gespielt, Vormachen eingeschaltet. */
  function demoWanted(def, opts) {
    if (!E.canDemo(def) || opts.demo === false || !E.demoEnabled()) return false;
    const rec = LT.progress.profile.games[def.id];
    return !rec || (!rec.rounds && !rec.tasks);
  }
  E.demoWanted = demoWanted;

  function exit(session, result) {
    if (E.current !== session) return;
    stopCurrent();
    const cb = session.opts.onExit;
    if (cb) cb(result);
    else if (LT.app) LT.app.showArea(session.def.area);
  }

  function makeCtx(session, index, total) {
    const def = session.def;
    let wrongCount = 0;
    let correctCount = 0;
    const tracked = new Map(); // key → true/false/null (null = am Ende nach „auf Anhieb“)
    const stage = session.stage;
    U.clear(stage);
    stage.className = 'stage';
    stage.removeAttribute('style');

    const guard = (p) => p; // Platzhalter für spätere Erweiterungen
    const ctx = {
      def,
      id: def.id,
      level: session.level,
      maxLevel: def.levels,
      flow: session.flow,
      params: session.params,
      capped: session.cap != null,
      taskLevel: U.clamp(Math.max(session.floor || 1, Math.min(session.level + session.flow, session.cap == null ? Infinity : session.cap)), 1, def.levels),
      get stretch() { return session.flow > 0 && ctx.taskLevel > session.level; },
      isReview: false,
      modelShown: false,
      _tracked: tracked,
      get helpStep() {
        const h = (ctx._hintAfter == null ? 2 : ctx._hintAfter);
        return wrongCount <= 0 ? 0 : wrongCount < h ? 1 : wrongCount === h ? 2 : 3;
      },
      index,
      total,
      stage,
      el,
      util: U,
      ui: LT.ui,
      sfx: LT.sfx,
      lex: LT.lexikon,
      get name() { return LT.progress.name(); },
      get active() { return !session.aborted && E.current === session; },
      get wrongCount() { return wrongCount; },
      get correctCount() { return correctCount; },
      // Wartet; wird das Spiel verlassen, löst die Wartezeit nie mehr auf (nachfolgender Code läuft nicht weiter)
      sleep: (ms) => new Promise((res) => {
        if (session.aborted) return;
        const t = setTimeout(res, Math.max(0, ms * LT.config.speed));
        session.cleanups.push(() => clearTimeout(t));
      }),
      say(text, opts) {
        if (session.aborted) return Promise.resolve();
        return guard(LT.speech.say(text, opts));
      },
      setInstruction(text) { session.instruction = text; },
      instruct(text, opts) {
        session.instruction = text;
        return ctx.say(text, opts);
      },
      async correct(node, o = {}) {
        if (session.aborted) return;
        const demo = !!(session.demo && session.demo.ctx === ctx);
        correctCount++;
        session.stats.correct++;
        LT.sfx.play('correct');
        LT.ui.cheer();
        if (node && node.classList) {
          if (node.classList.contains('tile')) node.classList.add('is-correct');
          else LT.ui.animate(node, 'joy');
          if (!demo) LT.ui.flyStar(node); // beim Vormachen gibt es keinen Stern
        }
        // Vormachen: kein Lob für Flo selbst – „So geht das!“ kommt am Ende der Aufgabe
        const text = demo ? '' : o.say || (o.praise === false ? '' : LT.ui.praise());
        if (text) await ctx.say(text);
        else await U.sleep(500);
        await U.sleep(o.pause == null ? 250 : o.pause);
      },
      async wrong(node, o = {}) {
        if (session.aborted) return wrongCount;
        wrongCount++;
        session.stats.wrong++;
        LT.sfx.play('wrong');
        LT.ui.think();
        if (node && node.classList) {
          if (!o.keep && node.classList.contains('tile')) node.classList.add('is-wrong');
          else LT.ui.animate(node, 'shake');
        }
        const text = o.say === undefined ? LT.ui.encourage() : o.say;
        if (text) await ctx.say(text);
        return wrongCount;
      },
      hint(node) {
        if (!node || !node.classList) return;
        node.classList.add(node.classList.contains('tile') ? 'is-hint' : 'hint-glow');
      },
      unhint(node) {
        if (node && node.classList) node.classList.remove('is-hint', 'hint-glow');
      },
      onCleanup(fn) { session.cleanups.push(fn); },
      timeout(fn, ms) {
        const t = setTimeout(() => { if (!session.aborted) fn(); }, ms * LT.config.speed);
        session.cleanups.push(() => clearTimeout(t));
        return t;
      },
      interval(fn, ms) {
        const t = setInterval(() => { if (!session.aborted) fn(); }, ms * LT.config.speed);
        session.cleanups.push(() => clearInterval(t));
        return t;
      },
      listen(target, ev, fn, o) {
        target.addEventListener(ev, fn, o);
        session.cleanups.push(() => target.removeEventListener(ev, fn, o));
      },
      testSolve(fn) {
        if (session.demo && session.demo.ctx === ctx) session.demo.solver = fn;
        if (LT.test) LT.test.solver = fn;
      },
      markTest(node, on = true) {
        if (!node) return;
        if (session.demo && session.demo.ctx === ctx) {
          if (on) session.demo.marks.add(node);
          else session.demo.marks.delete(node);
        }
        if (!LT.config.test) return;
        if (on) node.setAttribute('data-test-correct', '1');
        else node.removeAttribute('data-test-correct');
      },
      choices(items, opts) { return choices(ctx, session, items, opts || {}); },
      track(key, ok) {
        if (key == null) return;
        key = String(key);
        if (ok === undefined) { if (!tracked.has(key)) tracked.set(key, null); }
        else tracked.set(key, !!ok);
        if (def.type !== 'tasks' && ok !== undefined) {
          LT.progress.itemResult(def.id, key, !!ok);
          tracked.delete(key);
        }
      },
      item(pool, keyFn = (x) => x, o = {}) {
        const list = Array.from(pool || []);
        if (!list.length) return undefined;
        const kf = (x) => String(keyFn(x));
        const byKey = new Map(list.map((x) => [kf(x), x]));
        const last = session.usedKeys[session.usedKeys.length - 1];
        let pick = null;
        // 1. in dieser Runde falsch gelöst → jetzt nochmal (Zwillingsaufgabe)
        const rq = session.requeue.findIndex((r) => r.at <= index && byKey.has(r.key));
        if (rq >= 0) { pick = session.requeue[rq].key; session.requeue.splice(rq, 1); ctx.isReview = true; }
        // 2. Aufwärmen mit etwas Bekanntem (erste Aufgabe, nur wenn genug Auswahl)
        if (!pick && index === 0 && list.length >= 4 && def.type === 'tasks') {
          const known = LT.progress.knownItems(def.id).filter((k) => byKey.has(k));
          if (known.length) pick = U.pick(known);
        }
        // 3. fällige Wiederholungen früherer Tage
        if (!pick && index > 0 && session.reviews < 2 && list.length >= 2) {
          const due = LT.progress.dueItems(def.id).filter((k) => byKey.has(k) && !session.usedKeys.includes(k) && k !== last);
          if (due.length) { pick = due[0]; session.reviews++; ctx.isReview = true; }
        }
        let value;
        if (pick) value = byKey.get(pick);
        else {
          const avoid = o.avoid == null ? 3 : o.avoid;
          // bei nur zwei Inhalten nicht streng abwechseln (sonst vorhersagbar)
          let pool2 = list.length > 2 ? list.filter((x) => kf(x) !== last) : list;
          const unseen = pool2.filter((x) => !session.usedKeys.includes(kf(x)));
          if (unseen.length) pool2 = unseen; // in einer Runde möglichst Abwechslung
          value = U.pickFresh(o.fresh || 'item-' + def.id, pool2, avoid, kf);
        }
        const key = kf(value);
        session.usedKeys.push(key);
        ctx.track(key);
        return value;
      },
    };
    return ctx;
  }

  /* ------------------------------------------------------------------
     Standard-Auswahl: Kacheln mit genau einer (oder mehreren) richtigen Antwort(en)
     ------------------------------------------------------------------ */
  function choices(ctx, session, items, opts) {
    return new Promise((resolve) => {
      let src = items.slice();
      // leichter machen (Anpassung innerhalb der Runde): eine falsche Kachel weniger
      if (ctx.flow < 0 && opts.ease !== false && src.length >= 4 && src.filter((x) => !x.correct).length >= 2) {
        const wrongs = src.filter((x) => !x.correct);
        const drop = wrongs[Math.floor(Math.random() * wrongs.length)];
        src = src.filter((x) => x !== drop);
      }
      const list = opts.shuffle === false ? src : U.shuffle(src);
      const box = opts.container || el('div.choices');
      if (opts.className) box.classList.add(...opts.className.split(' '));
      if (opts.columns) {
        box.style.display = 'grid';
        box.style.gridTemplateColumns = `repeat(${opts.columns}, auto)`;
        box.style.justifyContent = 'center';
      }
      if (!opts.container) ctx.stage.appendChild(box);
      const hintAfter = opts.hintAfter == null ? 2 : opts.hintAfter;
      ctx._hintAfter = hintAfter;
      const fnOr = (v, ...a) => (typeof v === 'function' ? v(...a) : v);
      let busy = !!opts.nameFirst;
      let finished = false;
      let localWrong = 0; // Fehler nur dieser Auswahl (für hintAfter)
      const tiles = list.map((item) => {
        const t = LT.ui.tile(item.content, {
          size: item.size || opts.size,
          className: item.className,
          say: item.say,
          sayButton: opts.sayButton,
          label: item.label,
          text: item.text,
          fontSize: item.fontSize || opts.fontSize,
          aria: item.aria,
        });
        t._item = item;
        if (item.correct) ctx.markTest(t);
        t.addEventListener('click', async () => {
          if (busy || finished || session.aborted) return;
          if (!item.correct && (t.classList.contains('is-wrong') || t.classList.contains('is-out'))) return; // zählt nicht doppelt
          if (item.correct) {
            finished = true;
            box.classList.add('locked');
            tiles.forEach((x) => ctx.unhint(x));
            if (opts.onCorrect) opts.onCorrect(item, t);
            await ctx.correct(t, { say: typeof opts.correctSay === 'function' ? opts.correctSay(item) : opts.correctSay, praise: opts.praise });
            resolve(item);
          } else {
            busy = true;
            localWrong++;
            const right = tiles.find((x) => x._item.correct);
            const rightItem = right && right._item;
            // Stufe 1: erklären, was am Gewählten nicht passt (oder ermutigen und Frage wiederholen)
            let say = opts.wrongSay !== undefined ? fnOr(opts.wrongSay, item) : undefined;
            if (opts.explain) {
              try { say = fnOr(opts.explain, item, rightItem) || say; } catch (e) { console.error(e); }
            }
            const n = await ctx.wrong(t, { say });
            if (localWrong === 1 && !opts.explain && opts.wrongSay === undefined && session.instruction && session.instruction.length <= 90 && !session.aborted) {
              await ctx.say(session.instruction);
            }
            if (opts.onWrong) {
              try { await opts.onWrong(item, t, n); } catch (e) { console.error(e); }
            }
            const stillOpen = tiles.filter((x) => !x.classList.contains('is-wrong') && !x.classList.contains('is-out'));
            if (right && !session.aborted && stillOpen.length === 1 && localWrong < hintAfter) {
              // nur noch die richtige Kachel übrig (z. B. bei zwei Kacheln): sanft darauf zeigen
              ctx.hint(right);
            } else if (right && !session.aborted) {
              if (localWrong === hintAfter) {
                // Stufe 2: Denkanstoß + eine falsche Kachel verschwindet
                const open = tiles.filter((x) => !x._item.correct && !x.classList.contains('is-wrong') && !x.classList.contains('is-out'));
                const active = tiles.filter((x) => !x.classList.contains('is-wrong') && !x.classList.contains('is-out'));
                const hs = opts.hintSay ? fnOr(opts.hintSay, rightItem) : '';
                if (open.length && active.length > 2) {
                  const out = U.pick(open);
                  out.classList.add('is-out');
                  out.setAttribute('aria-disabled', 'true');
                }
                if (hs) await ctx.say(hs);
                else if (!(open.length && active.length > 2)) { ctx.hint(right); ctx.modelShown = true; }
              } else if (localWrong > hintAfter && !ctx.modelShown) {
                // Stufe 3: vormachen – danach kommt der Inhalt in der Runde noch einmal
                ctx.modelShown = true;
                ctx.hint(right);
                const ms = opts.modelSay ? fnOr(opts.modelSay, rightItem) : (rightItem.say ? `Schau, hier: ${rightItem.say}. Tipp es an!` : 'Schau, das hier ist richtig. Tipp es an!');
                if (ms) await ctx.say(ms);
              } else if (localWrong > hintAfter) ctx.hint(right);
            }
            busy = false;
          }
        });
        box.appendChild(t);
        return t;
      });
      // Bilder benennen (wie im Kindergarten: „Das ist ein …“) bevor geantwortet wird
      if (opts.nameFirst) {
        (async () => {
          for (const t of tiles) {
            if (session.aborted) return;
            if (!t._item.say) continue;
            t.classList.add('speaking');
            await ctx.say(t._item.say, { interrupt: true });
            t.classList.remove('speaking');
            await U.sleep(120);
          }
          busy = false;
        })();
      }
      box._tiles = tiles;
    });
  }

  /* ------------------------------------------------------------------
     Rundenablauf
     ------------------------------------------------------------------ */
  async function run(session) {
    const def = session.def;
    if (def.intro) {
      session.instruction = def.intro;
    }
    if (session.opts.preSay) {
      const pre = session.opts.preSay;
      delete session.opts.preSay; // „Nochmal“ startet mit denselben opts – Tipp nur einmal
      await LT.speech.say(pre);
      if (session.aborted) return;
    }
    let score = null;
    if (def.type === 'tasks') {
      const total = def.rounds;
      // Erster Kontakt: Flo macht die erste Aufgabe vor (zählt nicht)
      let carry = null;
      if (session.demoPlanned) {
        carry = await runDemo(session, total);
        if (session.aborted) return;
      }
      for (let i = 0; i < total; i++) {
        if (session.aborted) return;
        updateDots(session, i);
        let ctx, taskDone, discard = false;
        if (i === 0 && carry) {
          // Vormachen kam nicht weiter: dieselbe Aufgabe löst das Kind selbst (zählt normal,
          // außer Flo hatte sie schon teilweise vorgemacht → zählt nicht, siehe runDemo)
          ctx = carry.ctx;
          taskDone = carry.promise;
          discard = !!carry.discard;
          carry = null;
        } else {
          ctx = makeCtx(session, i, total);
          if (i === 0 && def.intro && !session.demoShown) await ctx.say(def.intro);
          if (session.raised && ctx.stretch) {
            session.raised = false;
            await ctx.say(U.pickFresh('stretch-say', STRETCH_SAY, 1));
          }
          if (ctx.stretch && session.dots && session.dots.children[i]) session.dots.children[i].classList.add('stretch');
          if (session.aborted) return;
          taskDone = def.task(ctx);
        }
        await taskDone;
        if (session.aborted) return;
        if (discard) {
          // teilweise vorgemachte Aufgabe: keine Wertung, keine Inhalte, keine Anpassung
          session.stats = { correct: 0, wrong: 0 };
          session.streakOk = 0;
          session.streakBad = 0;
          session.requeue = [];
          if (LT.test) LT.test.solver = null;
          await U.sleep(300);
          i--;
          continue;
        }
        const firstTry = ctx.wrongCount === 0;
        afterTask(session, ctx, i, total, firstTry);
        session.results.push({ firstTry, wrong: ctx.wrongCount });
        LT.progress.recordTask(def.id, { firstTry, wrong: ctx.wrongCount });
        if (LT.test) LT.test.solver = null;
        markDot(session, i, firstTry);
        await U.sleep(300);
      }
      score = session.results.filter((r) => r.firstTry).length / total;
    } else {
      const ctx = makeCtx(session, 0, 1);
      if (def.intro) await ctx.say(def.intro);
      if (session.aborted) return;
      const res = (await def.play(ctx)) || {};
      if (session.aborted) return;
      for (const [k, ok] of ctx._tracked) LT.progress.itemResult(def.id, k, ok == null ? ctx.wrongCount === 0 : ok);
      if (LT.test) LT.test.solver = null;
      if (def.type === 'free') score = null;
      else if (typeof res.score === 'number') score = U.clamp(res.score, 0, 1);
      else {
        const { correct, wrong } = session.stats;
        score = correct + wrong ? correct / (correct + wrong) : 1;
      }
    }
    if (session.aborted) return;
    const seconds = (Date.now() - session.startedAt) / 1000;
    const result = LT.progress.finishRound(def.id, { score, adaptive: def.type !== 'free', seconds });
    result.score = score;
    result.gameId = def.id;
    LT.ui.bumpStars();
    if (LT.app && LT.app.onRoundFinished) LT.app.onRoundFinished(def.id, result);
    await showRoundEnd(session, result);
  }

  /* ------------------------------------------------------------------
     Vormachen (Modelling) beim ersten Kontakt
     ------------------------------------------------------------------ */
  const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const visible = (n) => n && n.isConnected && n.getClientRects().length > 0 && !n.disabled
    && !n.closest('[aria-disabled="true"], .is-out, .is-wrong, .is-correct, .locked');

  /** Finger unter das Ziel setzen (fixiert, im sichtbaren Bereich). */
  function demoFinger(node) {
    const f = el('div.demo-finger', { 'aria-hidden': 'true' }, U.emoji('👆'));
    const r = node.getBoundingClientRect();
    const vw = window.innerWidth || 800, vh = window.innerHeight || 600;
    const x = U.clamp(r.left + r.width / 2, 24, vw - 24);
    const y = U.clamp(r.bottom - Math.min(18, r.height / 4), 8, vh - 64);
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    document.body.appendChild(f);
    return f;
  }

  /**
   * Flo zeigt auf node, „tippt“ es an (wie ein Finger: pointerdown/-up, click).
   * Rückgabe: true, wenn das Antippen im Spielfeld etwas verändert hat (DOM-Änderung in der
   * Bühne während/kurz nach dem Klick) – sonst false (z. B. Spiel war noch beschäftigt).
   */
  async function demoTap(session, node) {
    node.classList.add('demo-target');
    const f = demoFinger(node);
    const off = () => { node.classList.remove('demo-target'); f.remove(); };
    session.cleanups.push(off);
    await U.sleep(reducedMotion() ? 1100 : 1400);
    if (session.aborted || !session.demo) { off(); return false; }
    f.classList.add('is-press');
    await U.sleep(220);
    let changed = false;
    const root = session.stage || document.body;
    const mo = typeof MutationObserver === 'function' ? new MutationObserver((ms) => { if (ms.length) changed = true; }) : null;
    if (!session.aborted && session.demo && node.isConnected) {
      if (mo) mo.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
      else changed = true;
      const o = { bubbles: true, cancelable: true, composed: true };
      try {
        node.dispatchEvent(new PointerEvent('pointerdown', o));
        node.dispatchEvent(new PointerEvent('pointerup', o));
      } catch (e) { /* ältere Browser ohne PointerEvent */ }
      node.dispatchEvent(new MouseEvent('click', o));
    }
    await U.sleep(250);
    if (mo) { if (mo.takeRecords().length) changed = true; mo.disconnect(); }
    off();
    return changed;
  }

  /**
   * Erste Aufgabe vormachen. Rückgabe null (vorgemacht, zählt nicht) oder
   * { ctx, promise }, wenn Flo nicht weiterkam: Dann löst das Kind diese Aufgabe selbst.
   */
  async function runDemo(session, total) {
    const def = session.def;
    const ctx = makeCtx(session, 0, total);
    const demo = { ctx, marks: new Set(), solver: null, steps: 0 };
    session.demo = demo;
    const stage = session.stage;
    stage.classList.add('is-demo'); // Kind schaut zu (keine Eingabe), Flos Klicks gehen durch
    const endDemo = () => {
      if (session.demo === demo) session.demo = null;
      stage.classList.remove('is-demo');
      document.querySelectorAll('.demo-finger').forEach((n) => n.remove());
      if (LT.test) LT.test.solver = null;
    };
    session.cleanups.push(endDemo);
    if (def.intro) await ctx.say(def.intro);
    if (session.aborted) return null;
    await ctx.say(DEMO_SAY[0]);
    if (session.aborted) return null;
    session.demoShown = true;
    let done = false;
    const promise = Promise.resolve().then(() => def.task(ctx));
    promise.then(() => { done = true; }, () => { done = true; });
    let idle = 0, waited = 0, quiet = 0;
    // Antippen ohne Wirkung zählen (z. B. Spiel war noch beschäftigt): dasselbe Ziel höchstens
    // dreimal wirkungslos. Ein Ziel, das wirkt, darf beliebig oft drankommen (z. B. dasselbe
    // Bild in der Sudoku-Palette für mehrere Lücken).
    const idleTaps = new Map();
    let taps = 0; // sichtbar vorgemachte Schritte (Finger + Antippen)
    while (!done && !session.aborted) {
      await U.sleep(120);
      if (done || session.aborted) break;
      // erst die Frage (und ggf. das Benennen der Bilder) zu Ende hören – kurze Pausen zwischen
      // zwei Sätzen zählen noch mit
      if (LT.speech.speaking && waited < 300) { waited++; quiet = 0; continue; }
      if (++quiet < 2 && waited < 300) continue;
      const target = Array.from(demo.marks).find((n) => visible(n) && (idleTaps.get(n) || 0) < 3);
      if (target) {
        idle = 0;
        demo.steps++;
        taps++;
        if (await demoTap(session, target)) idleTaps.delete(target);
        else idleTaps.set(target, (idleTaps.get(target) || 0) + 1);
      } else if (typeof demo.solver === 'function' && taps > 0) {
        // Rest der schon sichtbar vorgemachten Aufgabe (der Löser allein zeigt nichts:
        // ohne vorher gezeigtes Ziel würde die Lösung einfach „passieren“)
        idle = 0;
        demo.steps++;
        try { await demo.solver(); } catch (e) { console.error('Vormachen: Löser fehlgeschlagen', e); }
        await U.sleep(500);
      } else {
        idle++;
        // nur ein unsichtbarer Löser (kein markiertes Ziel) → nichts vorzeigen, Kind löst selbst
        if (typeof demo.solver === 'function' && idle > 12) break;
      }
      if (idle > 70 || demo.steps > 40) break; // nichts zu zeigen → Kind macht selbst weiter
    }
    if (session.aborted) return null;
    if (!done) {
      // Flo kam nicht weiter. Nichts gezeigt → diese Aufgabe zählt normal. Schon ein Teil
      // vorgemacht → das Kind macht sie fertig, sie zählt aber nicht (keine geschenkten Treffer)
      // und die Runde hat danach trotzdem die volle Aufgabenzahl.
      endDemo();
      session.demoShown = taps > 0;
      session.stats = { correct: 0, wrong: 0 };
      await ctx.say(DEMO_SAY[2]);
      session.demoDone = true;
      return { ctx, promise, discard: taps > 0 };
    }
    await promise; // Fehler im Spiel → wie sonst auch (run().catch)
    if (session.aborted) return null;
    endDemo();
    // nichts davon zählt: keine Inhalte, keine Wertung, keine Anpassung
    session.stats = { correct: 0, wrong: 0 };
    session.streakOk = 0;
    session.streakBad = 0;
    session.requeue = [];
    await ctx.say(DEMO_SAY[1]);
    if (session.aborted) return null;
    await U.sleep(300);
    await ctx.say(DEMO_SAY[2]);
    session.demoDone = true;
    return null;
  }

  /** Nach jeder Aufgabe: Inhalte protokollieren, Fehler einplanen, Schwierigkeit nachsteuern. */
  function afterTask(session, ctx, i, total, firstTry) {
    for (const [k, ok] of ctx._tracked) {
      const good = ok == null ? firstTry : ok;
      LT.progress.itemResult(session.def.id, k, good);
      // falsch gelöst → in dieser Runde nochmal: nach dem Vormachen gleich als Nächstes, sonst eine Aufgabe später
      if (!good && !session.requeue.some((r) => r.key === k)) session.requeue.push({ key: k, at: i + (ctx.modelShown ? 1 : 2) });
    }
    if (firstTry) { session.streakOk++; session.streakBad = 0; }
    else { session.streakBad++; session.streakOk = 0; }
    if (session.streakOk >= 3 && session.flow < 1) {
      session.flow++;
      session.streakOk = 0;
      session.raised = true;
    } else if ((session.streakBad >= 2 || ctx.wrongCount >= 3) && session.flow > -1) {
      session.flow--;
      session.streakBad = 0;
    }
    // nach einer Knobel-Aufgabe mit Fehlern wieder auf die normale Stufe
    if (session.flow > 0 && !firstTry) session.flow = 0;
  }

  function updateDots(session, i) {
    const dots = session.dots ? Array.from(session.dots.children) : [];
    dots.forEach((d, k) => d.classList.toggle('current', k === i));
  }
  function markDot(session, i, firstTry) {
    const d = session.dots && session.dots.children[i];
    if (d) {
      d.classList.remove('current');
      d.classList.add('done');
      if (firstTry) d.classList.add('star');
    }
  }

  async function showRoundEnd(session, result) {
    const def = session.def;
    const name = LT.progress.name();
    LT.sfx.play('win');
    LT.ui.confetti(result.stars === 3 ? 110 : 60);
    LT.ui.cheer();

    // Freies Malen wird nicht bewertet: statt Sternen ein Malpinsel-Symbol
    const starsRow = def.type === 'free' ? el('div.round-stars.free', U.emoji('🎨'), U.emoji('🖼️'), U.emoji('✨')) : el('div.round-stars', [1, 2, 3].map(() => U.emoji('⭐')));
    let headline;
    if (def.type === 'free') headline = 'Fertig! Wunderschön!';
    else if (result.stars === 3) headline = name ? `Super, ${name}!` : 'Super gemacht!';
    else if (result.stars === 2) headline = 'Gut gemacht!';
    else headline = 'Toll, dass du drangeblieben bist!';

    const lines = [];
    if (result.levelChange > 0) lines.push(el('p', U.emoji('🚀'), ` Neue Stufe: ${result.levelAfter} von ${def.levels}!`));
    else if (result.levelAfter === def.levels && def.levels > 1 && result.stars === 3) lines.push(el('p', U.emoji('👑'), ' Höchste Stufe – du bist ein Profi!'));
    const stickerBox = el('div');
    const panel = [
      el('h2', headline),
      starsRow,
      ...lines,
      stickerBox,
      el('div.actions',
        LT.ui.button('Nochmal', () => { ov.remove(); E.start(def.id, session.opts); }, { icon: '🔁', cls: 'btn-primary', big: true }),
        LT.ui.button('Fertig', () => { ov.remove(); exit(session, result); }, { icon: '✅', big: true })
      ),
    ];
    const ov = LT.ui.overlay(panel, { className: 'round-end' });
    ov.dataset.test = 'round-end';
    const stars = starsRow.querySelectorAll('.emoji');
    if (def.type === 'free') starsRow.querySelectorAll('.emoji').forEach((s) => s.classList.add('on'));
    else for (let i = 0; i < result.stars; i++) {
      await U.sleep(350);
      stars[i].classList.add('on');
      LT.sfx.play('star');
    }
    let speech = headline + (result.stars === 3 && def.type !== 'free' ? ' Drei Sterne!' : '');
    if (result.levelChange > 0) {
      LT.sfx.play('levelup');
      speech += ' Jetzt wird es ein bisschen kniffliger!';
    } else if (result.levelChange < 0) {
      speech += ' Wir üben das nochmal etwas leichter.';
    }
    if (result.newStickers && result.newStickers.length) {
      const st = LT.stickerById(result.newStickers[result.newStickers.length - 1]);
      if (st) {
        stickerBox.appendChild(el('p', 'Neuer Sticker für dein Album:'));
        stickerBox.appendChild(el('span.sticker-reveal.emoji', st.e));
        LT.sfx.play('sticker');
        speech += ` Du hast einen neuen Sticker bekommen: ${st.name}!`;
      }
    }
    LT.speech.say(speech);
  }

  /* ------------------------------------------------------------------
     Test-Schnittstelle (nur für automatisierte Tests, ?test)
     ------------------------------------------------------------------ */
  if (LT.config.test) {
    LT.test = {
      solver: null,
      start(id, level, params, from) {
        return !!E.start(id, { level, params, from, onExit: () => {} });
      },
      /** ctx-Werte der laufenden Runde (Stufe, Obergrenze, params) */
      session() {
        const s = E.current;
        return s ? { id: s.id, level: s.level, cap: s.cap, params: s.params, flow: s.flow, floor: s.floor, demo: !!s.demo, demoPlanned: !!s.demoPlanned, demoShown: !!s.demoShown, demoDone: !!s.demoDone, results: s.results.length } : null;
      },
      /** Vormachen im Testmodus gezielt ein-/ausschalten (Standard aus). */
      demo(on) { E.testDemo = !!on; return E.testDemo; },
      solve() {
        if (typeof LT.test.solver === 'function') {
          const fn = LT.test.solver;
          try { fn(); } catch (e) { console.error('Test-Löser fehlgeschlagen', e); }
          return true;
        }
        return false;
      },
      state() {
        return {
          game: E.current && E.current.id,
          ended: !!document.querySelector('[data-test="round-end"]'),
          hasMark: !!document.querySelector('[data-test-correct]'),
          hasSolver: typeof LT.test.solver === 'function',
        };
      },
    };
  }

  LT.engine = E;
})();
