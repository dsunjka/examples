/* ==========================================================================
   Spiel „English“ 💬 (English Corner, Klasse 4): Englisch nach dem LehrplanPLUS Bayern, Jahrgangsstufe 3/4 (britisches Englisch).

   Eine Runde = acht Aufgaben. Sechs Fertigkeiten mit je acht Stufen (js/games/klasse4/en-tasks.js, Daten js/games/klasse4/en-daten.js):
     Wörter, Hören, Sätze, Dialoge, Zahlen und Zeit, Lesen.
   Aufgabenarten (alles durch Antippen, keine Tastatur): Antwort wählen (Wörter, Bilder, Uhren), Lücke im Satz füllen, Wörter oder Buchstaben in die richtige
   Reihenfolge tippen (Diktat, Wörter ordnen, Buchstaben).
   Hören: englische Gerätestimme (LT.speech.sayEn, bevorzugt en-GB), nur nach einem Tipp auf ▶ (iOS verlangt eine Nutzeraktion). Gibt es auf dem Gerät keine englische
   Stimme oder ist das Vorlesen ausgeschaltet, erscheinen dieselben Aufgaben zum LESEN, mit einem deutlichen Hinweis. Die deutsche Stimme liest nie englische Wörter vor.

   Didaktik: Nach dem ersten Fehler ein knapper Tipp („So geht’s“, verrät die Lösung nicht; bei Hörübungen: noch einmal langsam), nach dem zweiten Fehler wird die
   Lösung gezeigt. Richtige Antworten zeigen kurz die Regel oder die Übersetzung; danach lässt sich die englische Aussprache anhören.
   Keine Dauer-Animation: die Aufgaben ändern sich nur mit dem Fortschritt.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const E = K.en;

  K.registerSkills('english', E.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);
  const sig = (t) => t.k + '|' + JSON.stringify(t.p && t.p.o ? [t.p.q, t.p.a, t.p.t, t.p.w, t.p.say] : [t.q]);
  function fresh(gen, recent, avoid = 5) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 16) recent.shift();
    return t;
  }
  /** Lesezeit nach der richtigen Antwort, dann geht es von selbst weiter – oder das Kind tippt „Weiter“ */
  const readMs = (text) => U.clamp(2400 + String(text || '').length * 38, 2400, 7500);
  const hearing = () => E.mode() === 'hear';
  const svgNS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, ...kids) {
    const n = document.createElementNS(svgNS, tag);
    Object.keys(attrs || {}).forEach((k) => n.setAttribute(k, attrs[k]));
    kids.forEach((c) => c && n.appendChild(c));
    return n;
  }
  /** Uhr als SVG: Zifferblatt mit 12 Zahlen, kurzer Stundenzeiger, langer Minutenzeiger */
  function clockSvg(str, cls) {
    const [h, m] = str.split(':').map(Number);
    const root = svg('svg', { viewBox: '0 0 100 100', class: 'en-clock ' + (cls || ''), role: 'img', 'aria-label': `Uhr, ${h}:${String(m).padStart(2, '0')} Uhr` });
    root.appendChild(svg('circle', { cx: 50, cy: 50, r: 46, class: 'en-clock-face' }));
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30;
      const big = i % 5 === 0;
      const r1 = big ? 38 : 42, r2 = 45;
      root.appendChild(svg('line', { x1: 50 + r1 * Math.sin(a), y1: 50 - r1 * Math.cos(a), x2: 50 + r2 * Math.sin(a), y2: 50 - r2 * Math.cos(a), class: big ? 'en-tick big' : 'en-tick' }));
    }
    for (let i = 1; i <= 12; i++) {
      const a = (i * Math.PI) / 6;
      const t = svg('text', { x: 50 + 31 * Math.sin(a), y: 50 - 31 * Math.cos(a) + 4, class: 'en-clock-num', 'text-anchor': 'middle' });
      t.textContent = String(i);
      root.appendChild(t);
    }
    const hourA = (((h % 12) + m / 60) * Math.PI) / 6;
    const minA = (m * Math.PI) / 30;
    root.appendChild(svg('line', { x1: 50, y1: 50, x2: 50 + 20 * Math.sin(hourA), y2: 50 - 20 * Math.cos(hourA), class: 'en-hand hour' }));
    root.appendChild(svg('line', { x1: 50, y1: 50, x2: 50 + 33 * Math.sin(minA), y2: 50 - 33 * Math.cos(minA), class: 'en-hand min' }));
    root.appendChild(svg('circle', { cx: 50, cy: 50, r: 3, class: 'en-clock-dot' }));
    return root;
  }

  /* ---------------- Aussprache ---------------- */
  const sayEn = (text, slow) => (LT.speech && LT.speech.sayEn ? LT.speech.sayEn(text, slow ? { rate: 0.6 } : {}) : Promise.resolve(false));
  const speakBtn = (text, label, cls) => btn('.en-say' + (cls || ''), [U.emoji('🔊'), el('span', label || 'Anhören')], () => { sayEn(text, false); }, { 'aria-label': label || 'Anhören', 'data-say': text });

  /** Was die deutsche Stimme vorliest: englische Wörter in „…“ bleiben weg (die deutsche Stimme spräche sie falsch aus) */
  const ENQ = ['en2de', 'rechnen', 'ordnung', 'datum', 'folge', 'uhr2', 'tf', 'rid', 'z2w'];
  const instrText = (t) => {
    if (t.k === 'tf') return 'Richtig oder falsch?';
    if (t.k === 'z2w') return 'Wie schreibt man diese Zahl auf Englisch?';
    if (ENQ.includes(t.k)) return t.q.replace(/„[^“]*“/g, 'das englische Wort').replace(/ +/g, ' ');
    return t.q;
  };

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.en-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      E.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Welcome! Was möchtest du üben?'));
      const why = E.readWhy();
      if (why) {
        box.appendChild(el('p.en-note', { 'data-note': why }, why === 'off'
          ? 'Das Vorlesen ist ausgeschaltet. Darum liest du die Hör-Aufgaben hier, statt sie zu hören.'
          : 'Auf diesem Gerät gibt es keine englische Stimme. Darum liest du die Hör-Aufgaben hier, statt sie zu hören.'));
      } else if (LT.speech && !LT.speech.enBritish && !(LT.speech._enTest)) {
        box.appendChild(el('p.en-note.is-soft', 'Die englische Stimme auf diesem Gerät klingt vielleicht etwas amerikanisch.'));
      }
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
  const answerText = (t) => (t.ui === 'build' ? t.full : t.full || t.a);

  /* ---------------- Bildbereich ---------------- */
  /** Gibt { node, gapEl, reading } zurück */
  function figure(t, slowSay) {
    const f = t.fig;
    if (!f) return { node: null };
    if (f.emoji) return { node: el('div.en-card.en-emoji', { 'aria-hidden': 'true' }, U.emoji(f.emoji)) };
    if (f.clock) return { node: el('div.en-card.en-clockcard', clockSvg(f.clock, 'is-big')) };
    if (f.audio) {
      const play = btn('.en-play', [el('span.en-play-ico', { 'aria-hidden': 'true' }, '▶'), el('span.en-play-txt', 'Anhören')], () => { sayEn(f.audio, false); }, { 'aria-label': 'Anhören', 'data-say': f.audio });
      const slow = btn('.en-slow', [U.emoji('🐢'), el('span', 'Langsam')], () => { sayEn(f.audio, true); }, { 'aria-label': 'Langsam anhören', 'data-say-slow': f.audio });
      return { node: el('div.en-card.en-audio', play, slow), play, slow };
    }
    if (f.bubble) {
      const kids = [el('span.en-bubble-q', f.bubble)];
      if (hearing()) kids.push(btn('.en-say.is-mini', [U.emoji('🔊')], () => { sayEn(f.bubble, false); }, { 'aria-label': 'Frage anhören', 'data-say': f.bubble }));
      return { node: el('div.en-card.en-bubble', kids) };
    }
    if (f.gap !== undefined) {
      const parts = f.gap.split('__');
      const gapEl = el('span.en-gap', { 'aria-label': 'Lücke' }, '＿＿');
      return { node: el('div.en-card.en-sentence', { 'data-sentence': '1' }, parts[0], gapEl, parts[1] || ''), gapEl };
    }
    if (f.text !== undefined) {
      const lines = String(f.text).split('\n');
      const long = f.text.length > 90 || lines.length > 1;
      const body = lines.length > 1 ? lines.map((l) => el('span.en-line', l)) : [f.text];
      const kids = [];
      if (f.title) kids.push(el('b.en-text-title', f.title));
      kids.push(el('div.en-text-body', body));
      const node = el('div.en-card.en-text' + (long ? '.is-long' : ''), kids);
      if (hearing() && (t.skill === 'enlesen') && f.text.length > 30 && t.k !== 'rid') node.appendChild(speakBtn(f.text, 'Text anhören'));
      return { node };
    }
    return { node: null };
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(E.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null, ersatz = false;
    if (due) {
      // nur aus bekanntem Datenstand wiederholen (sonst käme ein inzwischen korrigierter Text noch einmal)
      if (due.p && E.repeatable(due.p.dv)) { try { t = E.build(skill, due.k, due.p); t.review = true; } catch (e) { t = null; } }
      if (t && (typeof t.q !== 'string' || !Array.isArray(t.opts))) t = null; // beschädigter Merkzettel
      if (!t) { K.forgetDue(skill); ersatz = true; } // eine neue Aufgabe derselben Fertigkeit tritt an ihre Stelle, auch für die Mission „Auffrischer“
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => E.gen(skill, K.level(skill)), R.recent, 5);
    const def = E.byId(skill);
    const lvBefore = K.level(skill);

    ctx.stage.scrollTop = 0; // eine neue Aufgabe beginnt oben, auch wenn die vorige nach unten gescrollt war
    const wrap = el('div.en-wrap.is-' + t.ui + '.k-' + t.k + (t.fig ? '.has-fig' : ''));
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const qLen = t.q.length;
    const q = el('div.k4-q.en-q' + (qLen > 70 ? '.is-xlong' : qLen > 44 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q);
    ctx.stage.classList.add('scroll'); // lange Texte, Tipps und Regelkarten: der Rahmen scrollt, nichts wird abgeschnitten
    const fb = feedback(wrap);
    const main = el('div.en-main', chip, q);
    const input = el('div.en-in');
    wrap.appendChild(main);
    ctx.instruct(instrText(t));
    if (t.reading && !R.noted) {
      R.noted = true;
      main.insertBefore(el('p.en-note', { 'data-note': E.readWhy() || 'novoice' }, E.readWhy() === 'off'
        ? 'Das Vorlesen ist ausgeschaltet. Darum liest du die Wörter hier, statt sie zu hören.'
        : 'Auf diesem Gerät gibt es keine englische Stimme. Darum liest du die Wörter hier, statt sie zu hören.'), chip.nextSibling);
    }
    const fig = figure(t);
    if (fig.node) main.appendChild(fig.node);

    let busy = false, resolveTask, finishedOnce = false;
    const finished = new Promise((r) => { resolveTask = r; });
    const done = () => { if (finishedOnce) return; finishedOnce = true; resolveTask(); };
    function weiter(ms) {
      const b = el('button.k4-next.en-next', { type: 'button', on: { click: done } }, 'Weiter');
      input.appendChild(b);
      ctx.testSolve(() => b.click());
      ctx.markTest(b);
      if (ms) ctx.timeout(done, ms);
      return b;
    }
    const ruleEl = () => el('span.en-rule', t.after ? [U.emoji(t.after), ' '] : [], t.rule); // das Bild zum Wort erst nach der Antwort: vorher verriete es die Lösung
    /** Nach dem Lösen: Aussprache anhören (nur mit englischer Stimme; nie vorher, damit die Antwort nicht verraten wird) */
    const afterSolved = () => {
      if (hearing() && t.speak && !(t.fig && t.fig.audio)) fb.el.appendChild(speakBtn(t.speak, 'Aussprache anhören'));
    };
    async function wrongStep(onFirst, onSecond) {
      const n = await ctx.wrong(q, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint');
        fb.set('tip', el('b', 'So geht’s: '), t.tip);
        if (t.fig && t.fig.audio && hearing()) sayEn(t.fig.audio, true); // Hörübung: zur Hilfe noch einmal langsam
        onFirst();
        return;
      }
      wrap.classList.add('is-hint', 'is-miss');
      onSecond();
      fb.set('miss', el('b', 'Die Lösung: '), answerText(t), el('br'), ruleEl());
      afterSolved();
      weiter();
    }

    if (t.ui === 'pick') {
      const gapEl = fig.gapEl || null;
      const gapText = (s) => { if (gapEl) gapEl.textContent = s; };
      const kind = t.optKind || 'text';
      const longest = Math.max(...t.opts.map((o) => o.length));
      const list = el('div.en-opts.is-' + kind + '.n' + t.opts.length + (kind === 'text' && longest >= 18 ? '.is-long' : '') + (kind === 'text' && longest <= 9 ? '.is-short' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        let kids;
        if (kind === 'clock') kids = [clockSvg(o, 'is-opt')];
        else if (kind === 'emoji') kids = [U.emoji(o)];
        else kids = o;
        const b = btn('.en-opt.is-' + kind, kids, () => choose(o, b), { 'data-opt': o });
        if (kind === 'clock') b.setAttribute('aria-label', 'Uhr ' + o + ' Uhr');
        list.appendChild(b);
        return b;
      });
      const right = bs[t.opts.indexOf(t.a)];
      right.setAttribute('data-test-correct', '1');
      input.appendChild(list);
      const lock = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
      ctx.testSolve(() => right.click());
      const choose = async (o, b) => {
        if (busy || b.disabled || !ctx.active) return;
        busy = true;
        if (E.check(t, o)) {
          lock(true);
          right.classList.add('is-right');
          if (gapEl) { gapText(o); gapEl.classList.add('is-filled'); }
          fb.set('ok', 'Richtig! ', ruleEl());
          afterSolved();
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        b.classList.add('is-out'); b.disabled = true;
        if (gapEl && kind === 'text') { gapText(o); gapEl.classList.add('is-try'); }
        await wrongStep(
          () => { if (gapEl) { gapText('＿＿'); gapEl.classList.remove('is-try'); } busy = false; },
          () => {
            lock(true);
            bs.forEach((x) => { x.classList.remove('is-out'); x.disabled = true; });
            right.classList.add('is-right');
            if (gapEl) { gapText(t.a); gapEl.classList.remove('is-try'); gapEl.classList.add('is-filled'); }
          });
      };
    } else { // build: Wörter oder Buchstaben der Reihe nach antippen
      const n = t.a.length;
      const letters = t.k === 'letters';
      const placed = []; // Indizes in t.opts
      const row = el('div.en-slots' + (letters ? '.is-letters' : '.is-words'), { role: 'group', 'aria-label': 'Deine Antwort', 'data-slots': '1' });
      const bank = el('div.en-bank' + (letters ? '.is-letters' : '.is-words'), { role: 'group', 'aria-label': 'Bausteine' });
      const pieces = t.opts.map((o, i) => {
        const b = btn('.en-piece', o, () => place(i), { 'data-piece': o });
        bank.appendChild(b);
        return b;
      });
      const back = btn('.en-back', [el('span', { 'aria-hidden': 'true' }, '↶'), el('span', 'Zurück')], () => { if (!busy && placed.length) { placed.pop(); paint(); } }, { 'aria-label': 'Letztes Teil zurücknehmen' });
      const go = btn('.en-go', 'Prüfen', () => { if (!busy && placed.length === n) submit(); }, { disabled: true, 'data-act': 'done' });
      const tools = el('div.en-tools', back, go);
      main.appendChild(row);
      input.appendChild(bank);
      input.appendChild(tools);
      const paint = () => {
        U.clear(row);
        for (let k = 0; k < n; k++) {
          if (k < placed.length) {
            const idx = placed[k];
            row.appendChild(btn('.en-slot.is-filled', t.opts[idx], () => { if (!busy) { placed.splice(k, 1); paint(); } }, { 'aria-label': `${t.opts[idx]}, antippen zum Entfernen`, 'data-slot': String(k) }));
          } else row.appendChild(el('span.en-slot.is-empty' + (k === placed.length ? '.is-next' : ''), { 'aria-hidden': 'true' }));
        }
        pieces.forEach((p, i) => { const used = placed.includes(i); p.classList.toggle('is-used', used); p.disabled = busy || used; });
        go.disabled = busy || placed.length !== n;
        back.disabled = busy || !placed.length;
      };
      paint();
      function place(i) {
        if (busy || !ctx.active || placed.includes(i) || placed.length >= n) return;
        placed.push(i);
        paint();
      }
      const reveal = () => {
        const used = new Set();
        placed.length = 0;
        t.a.forEach((w) => { const idx = t.opts.findIndex((o, j) => o === w && !used.has(j)); used.add(idx); placed.push(idx); });
        paint();
        row.classList.add('is-right');
        row.querySelectorAll('.en-slot').forEach((s) => { s.disabled = true; });
        pieces.forEach((p) => { p.disabled = true; });
        tools.hidden = true;
      };
      ctx.testSolve(() => {
        if (busy) return;
        const used = new Set();
        placed.length = 0;
        t.a.forEach((w) => { const idx = t.opts.findIndex((o, j) => o === w && !used.has(j)); used.add(idx); placed.push(idx); });
        paint();
        go.click();
      });
      const submit = async () => {
        busy = true; paint();
        const given = placed.map((x) => t.opts[x]);
        if (E.check(t, given)) {
          row.classList.add('is-right');
          row.querySelectorAll('.en-slot').forEach((s) => { s.disabled = true; });
          tools.hidden = true;
          fb.set('ok', 'Richtig! ', ruleEl());
          afterSolved();
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        await wrongStep(() => { placed.length = 0; busy = false; paint(); }, reveal);
      };
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);
    K.settle(wrap); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, { k: t.k, p: t.p, review: !!t.review || ersatz });
    ctx.track(skill, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'english',
    area: 'englisch4',
    title: 'English',
    icon: '💬',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: E.ids,
    parent: {
      skill: 'Englisch (Jahrgangsstufe 3/4): Wortschatz zu den Themen Freunde und Familie, Schule, Freizeit und Feste, Einkaufen; Hörverstehen; einfache Sätze (be, have got, Präsens, can, there is/are); kurze Dialoge; Zahlen, Uhrzeit und Datum; Leseverstehen',
      goal: 'Sicherer, spielerischer Umgang mit dem englischen Grundwortschatz und einfachen Satzmustern nach dem LehrplanPLUS Bayern (Fachlehrplan Englisch, Jahrgangsstufe 3/4). Das Kind ordnet Wörter und Bilder zu, hört Wörter, Zahlen, Uhrzeiten und Sätze (britische Gerätestimme, nur nach einem Tipp auf ▶), ergänzt Sätze (I am, she has got, he plays, don’t/doesn’t, a/an, Mehrzahl, in/on/at), ordnet Wörter zu Sätzen, wählt im Gespräch die passende Antwort („Do you like pizza?“ – „Yes, I do.“), liest die Uhr (half past two, quarter to five), sagt das Datum (the third of May) und liest kurze Texte. Die Stufen 6 bis 8 sind Zusatz und Förderung und gehen bewusst über den Lehrplan hinaus (Ordnungszahlen und Datum bis 31, Zahlen über 20, Malnehmen, Gegenwart mit -ing, some/any, much/many, Uhrzeit in Fünf-Minuten-Schritten); der Pflichtstoff steht in den Stufen 1 bis 5. Der Wortschatz (rund 450 Wörter) und alle Beispiele sind von Hand geschrieben, durchgehend britisch (colour, Mum, football, have got) und mit Hunspell (en_GB) geprüft; mehrdeutige Wörter, Gleichklänge und amerikanische Formen kommen als Antwortmöglichkeit nie vor. Bei Lückensätzen prüft eine unabhängige Regelprüfung, dass genau eine Antwort grammatisch ist; bei „Wörter ordnen“ ist belegt, dass nur eine Anordnung einen gültigen Satz ergibt. Das Spiel passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät (bei Hörübungen: noch einmal langsam). Hat das Gerät keine englische Stimme oder ist das Vorlesen ausgeschaltet, erscheinen die Hörübungen zum Lesen. Der Lehrplan nennt keine feste Grammatikliste: die Satzmuster sind eine behutsame Auswahl; die -ing-Form kommt nur als Vorgriff auf Klasse 5 vor.',
      levels: [
        'Stufe 1: Wörter und Bilder zuordnen (drei Antworten), Wort hören und das Bild wählen, Zahlen von 1 bis 10, I am / he is / we are, a und an, einfache Fragen und Antworten (How are you? What is your name?), sehr kurzer Text (Tom, Anna)',
        'Stufe 2: englisch → deutsch (das Bild kommt erst nach der Antwort), Zahlen bis 10 hören, have got / has got, Namen im Satz, erste Situationen (danken, sich entschuldigen, grüßen), kurzer Text',
        'Stufe 3: deutsch → englisch, geschriebene Wörter hören, Zahlen von 11 bis 20 (thirteen oder thirty?), Verben mit -s (plays), can + Grundform, Mehrzahl (boxes, babies), Wochentage in der Reihe',
        'Stufe 4: vier Antworten, „Welches Wort passt nicht?“, vor allem kurze Sätze hören und verstehen, Zahlen bis 100, don’t / doesn’t, Fragen mit Do / Does, There is / There are, volle und halbe Stunde, Plusaufgaben',
        'Stufe 5: Rechtschreibung wählen, Uhrzeit hören und die Uhr wählen, Viertelstunden (quarter past, quarter to), in / on / at, his / her / their, Dialoge mit ähnlich klingenden falschen Antworten (How old are you? How are you?), Texte mit 50 bis 80 Wörtern, Rätsel über Tiere, Berufe, Orte und Dinge',
        'Stufe 6 (Zusatz über den Lehrplan hinaus): Wörter aus Buchstaben zusammensetzen, kurzes Diktat durch Antippen, Wörter zu Sätzen ordnen, some / any, much / many, Ordnungszahlen bis zwölf, Monate, Uhrzeit wählen, Nach dem Weg fragen und Einkaufen, Fragen über zwei Textstellen',
        'Stufe 7 (Zusatz über den Lehrplan hinaus): seltenere Wörter, Sätze mit sechs und sieben Wörtern ordnen, „Welcher Satz ist richtig?“, Uhrzeiten in Fünf-Minuten-Schritten, Ordnungszahlen bis 31, Datum (the third of May), schwierigere Rätsel',
        'Stufe 8 (Zusatz über den Lehrplan hinaus): lange Diktate, Sätze mit acht und neun Wörtern ordnen, vier Sätze zur Auswahl, Datum in beide Richtungen, Malnehmen (times), alle Uhrzeiten, Texte, bei denen man zwei Stellen verbinden muss'
      ],
      tip: 'Lassen Sie Ihr Kind englische Wörter und Sätze laut nachsprechen, auch wenn es sie nicht ganz richtig ausspricht: Mut zum Sprechen ist wichtiger als Perfektion. Die Hörübungen nutzen die englische Stimme Ihres Geräts (nur nach dem Tippen auf ▶; auf iPad und iPhone unter Einstellungen > Bedienungshilfen > Gesprochene Inhalte > Stimmen lassen sich englische Stimmen laden). Ohne englische Stimme gibt es dieselben Aufgaben zum Lesen. Hilfreich sind kleine Rituale im Alltag: Wochentag und Datum auf Englisch sagen, die Uhrzeit auf Englisch ablesen, beim Einkaufen Preise auf Englisch nennen. Das Spiel verwendet durchgehend britisches Englisch.',
    },
    task,
  });
})();
