/* ==========================================================================
   Spiel „Fehlerfahnder“ 🕵️ (Sprach-Werkstatt, Klasse 4): Rechtschreibung nach dem LehrplanPLUS Bayern, Jahrgangsstufe 3/4.

   Ein ruhiger Detektiv-Fall pro Aufgabe (eine Runde = acht Fälle). Zehn Fertigkeiten mit je acht Stufen (js/games/klasse4/fehler-tasks.js):
     Doppelte Mitlaute, Lange Selbstlaute, Ableiten, s/ss/ß, Groß oder klein?, das oder dass?, Wortbausteine, Merkwörter,
     Wörtliche Rede, Fehlerfahnder-Texte.
   Aufgabenarten: Schreibweise wählen, Lücke mit Buchstabenkarten füllen, Silbentrennung wählen, Fehler-Lupe in Sätzen und Texten
   (verdächtige Wörter antippen, dann die richtige Schreibung wählen), Großgeschriebenes antippen, das/dass mit Ersatzprobe,
   Sätze mit wörtlicher Rede vergleichen. Alles geht durch Antippen (keine Tastatur).
   Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben
   kommen „morgen“ wieder. Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Didaktik: Nach dem ersten Fehler ein knapper Tipp („So geht’s“, verrät die Lösung nicht), nach dem zweiten Fehler wird die Lösung
   gezeigt. Richtige Antworten zeigen die Regel oder Merkhilfe. Fehler-Lupe: Tippt das Kind ein richtiges Wort an, gibt es nur einen
   freundlichen Hinweis („Dieses Wort ist richtig geschrieben“): kein Ton, kein Fehlerpunkt. Leise Regel für „auf Anhieb gelöst“ (Können):
   keine falsche Auswahl, keine Hilfe und höchstens zwei Fehlalarme. Vorlesen nur auf Tipp (Flo/🔊), Gerätestimme, keine Aufnahmen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const F = K.fehler;

  K.registerSkills('fehlerfahnder', F.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);
  const tokText = (x) => x.pre + x.core + x.post;
  /** Aufgabe nicht direkt wiederholen */
  const sig = (t) => (t.k === 'falsch' ? 'pick' : t.k) + '|' + JSON.stringify(t.p.w || t.p.s || t.p);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 14) recent.shift();
    return t;
  }

  /* ---------------- Fall-Streifen: Detektiv-Karte mit Lupe ---------------- */
  function caseStrip(ctx) {
    const total = Math.max(1, ctx.total || 8);
    const box = el('div.fh-case', { 'aria-hidden': 'true' });
    const dots = el('span.fh-dots');
    for (let i = 0; i < total; i++) dots.appendChild(el('i' + (i < ctx.index ? '.done' : i === ctx.index ? '.now' : '')));
    box.appendChild(U.emoji('🔍'));
    box.appendChild(el('span.fh-case-name', `Fall ${Math.min(ctx.index + 1, total)} von ${total}`));
    box.appendChild(dots);
    return box;
  }

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.fh-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Der Fehlerfahnder wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      F.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Welchen Fall möchtest du lösen?'));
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
  const answerText = (t) => {
    if (t.k === 'caps') return t.a.map((i) => tokText(t.toks[i]).replace(/^(.)/, (c) => c.toUpperCase())).join(', ');
    if (t.k === 'gap') return t.full;
    if (t.k === 'falsch') return `„${t.a}“, richtig ist „${t.full}“.`;
    return t.a;
  };
  /** Lesezeit nach der richtigen Antwort (Regel/Merkhilfe), dann geht es von selbst weiter – oder das Kind tippt „Weiter“ */
  const readMs = (text) => U.clamp(2200 + String(text || '').length * 38, 2200, 7500);

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(F.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = F.build(skill, due.k, due.p); t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => F.gen(skill, K.level(skill)), R.recent, 4);
    const def = F.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.fh-wrap.is-' + t.ui + '.k-' + t.k);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const qLen = t.q.length;
    const q = el('div.k4-q.fh-q' + (qLen > 70 ? '.is-xlong' : qLen > 44 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q);
    ctx.stage.classList.add('scroll'); // lange Texte, Tipps und Regelkarten: der Rahmen scrollt, nichts wird abgeschnitten
    const fb = feedback(wrap);
    const main = el('div.fh-main', caseStrip(ctx), chip, q);
    const input = el('div.fh-in');
    wrap.appendChild(main);
    ctx.instruct(t.speak || t.q);

    const flags = { helped: 0, falseAlarms: 0 };
    let busy = false, resolveTask, finishedOnce = false;
    const finished = new Promise((r) => { resolveTask = r; });
    const done = () => { if (finishedOnce) return; finishedOnce = true; resolveTask(); };
    /** „Weiter“-Knopf; mit ms geht es nach der Lesezeit auch von selbst weiter */
    function weiter(ms) {
      const b = el('button.k4-next.fh-next', { type: 'button', on: { click: done } }, 'Weiter');
      input.appendChild(b);
      ctx.testSolve(() => b.click());
      ctx.markTest(b);
      if (ms) ctx.timeout(done, ms);
      return b;
    }
    let lock = () => {}, reveal = () => {}, wrongPick = () => {}, reset = () => {};

    /* --- Bedienung je Art --- */
    if (t.ui === 'pick' || t.ui === 'gap' || t.ui === 'das') {
      const forms = t.ui === 'gap' ? t.cards : t.opts;
      let gapEl = null, view = null;
      if (t.ui === 'gap') {
        gapEl = el('span.fh-gap', { 'aria-label': 'Lücke' }, '＿');
        view = el('div.fh-word', t.pre, gapEl, t.suf);
        main.appendChild(view);
      } else if (t.ui === 'das') {
        gapEl = el('span.fh-gap.is-wide', { 'aria-label': 'Lücke' }, '＿＿＿');
        view = el('div.fh-sentence', t.before, gapEl, t.after);
        main.appendChild(view);
      }
      const list = el('div.fh-opts.is-' + t.k + '.n' + forms.length, { role: 'group', 'aria-label': 'Antworten' });
      const bs = forms.map((o) => {
        const b = btn('.fh-opt', t.k === 'rede' ? el('span.fh-opt-s', o) : o, () => choose(o, b), { 'data-opt': o });
        list.appendChild(b);
        return b;
      });
      const right = bs[forms.indexOf(t.ui === 'gap' ? t.a : t.a)];
      right.setAttribute('data-test-correct', '1');
      input.appendChild(list);
      if (t.ui === 'das') {
        const ep = el('div.fh-ep', { role: 'status', 'aria-live': 'polite' });
        const epBtn = btn('.fh-ersatz', [U.emoji('🧪'), ' Ersatzprobe'], () => {
          U.clear(ep);
          ep.appendChild(el('span.fh-ep-l', 'Ersatzprobe: '));
          ep.appendChild(document.createTextNode(`${t.ep} `));
          ep.appendChild(el('span.fh-ep-q', 'Klingt das richtig? Dann passt „dieses“, „jenes“ oder „welches“: das. Sonst: dass.'));
        }, { 'data-act': 'ersatz' });
        input.appendChild(epBtn);
        main.appendChild(ep);
      }
      lock = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
      reveal = () => { bs.forEach((b) => { b.classList.remove('is-out'); b.disabled = true; }); right.classList.add('is-right'); if (gapEl) { gapEl.textContent = t.a; gapEl.classList.add('is-filled'); } };
      wrongPick = (b) => { b.classList.add('is-out'); b.disabled = true; };
      ctx.testSolve(() => right.click());
      const choose = async (o, b) => {
        if (busy || b.disabled || !ctx.active) return;
        busy = true;
        if (F.check(t, o)) {
          lock(true);
          right.classList.add('is-right');
          if (gapEl) { gapEl.textContent = o; gapEl.classList.add('is-filled'); }
          fb.set('ok', 'Richtig! ', el('span.fh-rule', t.rule));
          const ms = readMs(t.rule);
          await ctx.correct(q, { praise: false, say: '' });
          weiter(ms);
          return;
        }
        wrongPick(b);
        if (gapEl) { gapEl.textContent = o; gapEl.classList.add('is-try'); }
        const n = await ctx.wrong(q, { say: '', keep: true });
        if (gapEl) { gapEl.textContent = t.ui === 'gap' ? '＿' : '＿＿＿'; gapEl.classList.remove('is-try'); }
        if (n === 1) {
          wrap.classList.add('is-hint'); // Tipp da: die Fertigkeits-Zeile weicht (Platz auf kleinen Bildschirmen)
          fb.set('tip', el('b', 'So geht’s: '), t.tip);
          busy = false;
          return;
        }
        lock(true);
        wrap.classList.add('is-hint', 'is-miss');
        reveal();
        fb.set('miss', el('b', 'Die Lösung: '), answerText(t), el('br'), el('span.fh-rule', t.rule));
        weiter();
      };
    } else if (t.ui === 'caps') {
      const picked = new Set();
      const box = el('div.fh-text.is-caps', { role: 'group', 'aria-label': 'Satz' });
      const ws = t.toks.map((x) => {
        const b = btn('.fh-w', tokText(x), () => { if (busy || b.disabled) return; if (picked.has(x.i)) picked.delete(x.i); else picked.add(x.i); paint(); }, { 'data-i': String(x.i), 'aria-pressed': 'false' });
        box.appendChild(b);
        return b;
      });
      const go = btn('.fh-go', 'Fertig', () => { if (!busy && picked.size) submit(); }, { disabled: true, 'data-act': 'done' });
      main.appendChild(box);
      input.appendChild(go);
      const paint = () => {
        ws.forEach((b, i) => { const on = picked.has(i); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        go.disabled = busy || !picked.size;
      };
      lock = (on) => { ws.forEach((b) => { b.disabled = !!on; }); go.disabled = !!on; };
      reset = () => { picked.clear(); paint(); };
      reveal = () => {
        picked.clear(); t.a.forEach((i) => picked.add(i)); paint();
        ws.forEach((b, i) => b.classList.toggle('is-right', t.a.includes(i)));
        // die richtig geschriebenen Wörter zeigen sich groß
        t.a.forEach((i) => { const x = t.toks[i]; ws[i].textContent = x.pre + x.core.charAt(0).toUpperCase() + x.core.slice(1) + x.post; });
      };
      // Mehrfachauswahl: nur der Test-Löser (eine Markierung würde der Spieltest immer wieder an- und ausschalten)
      ctx.testSolve(() => { t.a.forEach((i) => { if (!picked.has(i)) ws[i].click(); }); go.click(); });
      const submit = async () => {
        busy = true; paint();
        if (F.check(t, Array.from(picked))) {
          lock(true);
          reveal();
          fb.set('ok', 'Richtig! ', el('span.fh-rule', t.merk));
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.merk));
          return;
        }
        const n = await ctx.wrong(q, { say: '', keep: true });
        if (n === 1) {
          wrap.classList.add('is-hint');
          fb.set('tip', el('b', 'So geht’s: '), t.tip);
          reset(); busy = false; paint();
          return;
        }
        lock(true);
        wrap.classList.add('is-hint', 'is-miss');
        reveal();
        fb.set('miss', el('b', 'So ist es richtig: '), t.rule);
        weiter();
      };
    } else { // fahnd: Fehler-Lupe
      const n = t.errs.length;
      const byTi = new Map(t.errs.map((e, i) => [e.ti, i]));
      const state = t.errs.map(() => ({ miss: 0, solved: false, solution: false }));
      let found = 0, open = -1, hintLevel = 0;
      const box = el('div.fh-text', { role: 'group', 'aria-label': 'Text' });
      const ws = t.toks.map((x) => {
        const b = btn('.fh-w', tokText(x), () => tap(x.i), { 'data-i': String(x.i) });
        if (byTi.has(x.i)) b.setAttribute('data-test-err', String(byTi.get(x.i)));
        box.appendChild(b);
        return b;
      });
      const count = el('div.fh-count', { 'aria-live': 'polite' });
      const panel = el('div.fh-fix', { hidden: true });
      const cards = el('div.fh-cards');
      main.appendChild(box);
      main.appendChild(count);
      input.appendChild(panel);
      const help = btn('.fh-help', [U.emoji('💡'), ' Hilfe'], () => doHelp(), { 'data-act': 'help' });
      input.appendChild(help);
      main.appendChild(cards);
      const paintCount = () => {
        count.textContent = found >= n ? (n === 1 ? 'Der Fehler ist gefunden.' : `Alle ${n} Fehler sind gefunden.`) : t.lv >= 6 ? `Gefunden: ${found}` : `Gefunden: ${found} von ${n}`; // ab Stufe 6 wird die Fehlerzahl nicht verraten
      };
      paintCount();
      lock = (on) => { ws.forEach((b) => { b.disabled = !!on; }); };

      function closePanel() { open = -1; panel.hidden = true; U.clear(panel); ws.forEach((b) => b.classList.remove('is-open')); }
      function showPanel(ei) {
        const e = t.errs[ei];
        open = ei;
        U.clear(panel);
        ws.forEach((b, i) => b.classList.toggle('is-open', i === e.ti));
        panel.hidden = false;
        panel.appendChild(el('div.fh-fix-q', 'Hier stimmt etwas nicht. Wie schreibt man das Wort richtig?'));
        const list = el('div.fh-opts.is-fix.n' + e.opts.length, { role: 'group', 'aria-label': 'Schreibweisen' });
        e.opts.forEach((o) => {
          const b = btn('.fh-opt', o, () => pickFix(ei, o, b), { 'data-opt': o, 'data-err': String(ei) });
          list.appendChild(b);
        });
        panel.appendChild(list);
        try { panel.scrollIntoView({ block: 'nearest' }); } catch (err) { /* ältere Browser: das Kind scrollt selbst */ }
      }
      function addCard(e, solution) {
        cards.appendChild(el('div.fh-rulecard' + (solution ? '.is-shown' : ''), el('b.fh-rulecard-w', e.right), el('span.fh-rulecard-t', e.rule)));
      }
      function fixed(ei, solution) {
        const e = t.errs[ei], b = ws[e.ti];
        const x = t.toks[e.ti];
        b.textContent = x.pre + e.right + x.post;
        b.classList.remove('is-open', 'is-hint', 'is-near');
        b.classList.add('is-fixed');
        if (solution) b.classList.add('is-shown');
        b.disabled = true;
        state[ei].solved = true; state[ei].solution = !!solution;
        found++;
        addCard(e, solution);
        closePanel();
        paintCount();
      }
      async function complete() {
        lock(true);
        help.hidden = true;
        wrap.classList.add('is-hint', 'is-found');
        fb.set('ok', n === 1 ? 'Gut gefunden! ' : 'Alle Fehler gefunden! ', el('span.fh-rule', 'Lies dir die Regeln unten durch.'));
        await ctx.correct(q, { praise: false, say: '' });
        weiter();
      }
      async function pickFix(ei, o, b) {
        const e = t.errs[ei], s = state[ei];
        if (s.solved || b.disabled || !ctx.active) return;
        if (o === e.right) {
          fixed(ei, false);
          if (found >= n) await complete();
          else { fb.set('ok', 'Richtig! Such weiter.'); await ctx.correct(q, { praise: false, say: '' }); }
          return;
        }
        b.classList.add('is-out'); b.disabled = true;
        s.miss++;
        await ctx.wrong(q, { say: '', keep: true });
        if (s.miss === 1) {
          wrap.classList.add('is-hint');
          fb.set('tip', el('b', 'So geht’s: '), e.tip);
          return;
        }
        fixed(ei, true);
        fb.set('miss', el('b', 'Die Lösung: '), e.right, el('br'), e.rule);
        if (found >= n) await complete();
      }
      function tap(ti) {
        if (!ctx.active) return;
        if (byTi.has(ti)) {
          const ei = byTi.get(ti);
          if (state[ei].solved) return;
          showPanel(ei);
          fb.set('', 'Du hast ein verdächtiges Wort gefunden. Wähle die richtige Schreibung.');
          return;
        }
        // Fehlalarm: freundlicher Hinweis, kein Ton, kein Fehlerpunkt
        const b = ws[ti];
        if (!b.classList.contains('is-checked')) flags.falseAlarms++;
        b.classList.add('is-checked');
        closePanel();
        fb.set('info', U.emoji('👍'), ' Dieses Wort ist richtig geschrieben. Such weiter!');
      }
      function doHelp() {
        if (!ctx.active || found >= n) return;
        flags.helped++;
        hintLevel++;
        const ei = state.findIndex((s) => !s.solved);
        if (ei < 0) return;
        const e = t.errs[ei];
        ws.forEach((b) => b.classList.remove('is-near', 'is-hint'));
        if (hintLevel === 1) {
          ws.forEach((b, i) => { if (Math.abs(i - e.ti) <= 2 && !b.classList.contains('is-fixed')) b.classList.add('is-near'); });
          fb.set('tip', el('b', 'Hilfe: '), 'Ein Fehler steckt bei den markierten Wörtern.');
        } else {
          ws[e.ti].classList.add('is-hint');
          fb.set('tip', el('b', 'Hilfe: '), 'Dieses Wort ist verdächtig.');
        }
      }
      // Testmodus: ein Schritt je Aufruf (Fehler antippen und richtig wählen)
      ctx.testSolve(() => {
        t.errs.forEach((e, ei) => {
          if (state[ei].solved) return;
          tap(e.ti);
          const ob = panel.querySelector(`[data-opt="${CSS.escape(e.right)}"]`);
          if (ob) ob.click();
        });
      });
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0 && flags.helped === 0 && flags.falseAlarms <= 2;
    const rep = K.report(skill, firstTry, { k: t.k, p: t.p, review: !!t.review });
    ctx.track(skill, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'fehlerfahnder',
    area: 'deutsch4',
    title: 'Fehlerfahnder',
    icon: '🕵️',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: F.ids,
    parent: {
      skill: 'Rechtschreibung: doppelte Mitlaute, ie und Dehnungs-h, Ableiten, s/ss/ß, Groß- und Kleinschreibung, das oder dass, Wortbausteine, Merkwörter, wörtliche Rede',
      goal: 'Sicheres Richtigschreiben nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4): Das Kind findet mit der Fehler-Lupe versteckte Fehler in Sätzen und kurzen Texten, wählt die richtige Schreibung und sieht die passende Rechtschreibregel oder Merkhilfe (Ableiten, Verlängern, Ersatzprobe, Wortbausteine). Üben lassen sich acht Rechtschreibbereiche sowie „Wörtliche Rede“ und gemischte Fehlerfahnder-Texte. Die Wörter sind von Hand geprüft (Duden, neue Rechtschreibung), falsche Schreibungen sind nie ein anderes gültiges Wort. Das Spiel passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Tippt das Kind in der Fehler-Lupe ein richtiges Wort an, ist das kein Fehler: es gibt nur einen freundlichen Hinweis. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät.',
      levels: F.SKILLS.length ? [
        'Stufe 1: kurze, häufige Wörter einer Schreibregel, Auswahl aus zwei Schreibungen; Sätze und Wörter mit nur einer Aufgabe',
        'Stufe 2: mehr Wörter, erste Sätze mit einem versteckten Fehler; Groß-/Kleinschreibung mit Namen und Wochentagen; das/dass mit Ersatzprobe',
        'Stufe 3: weitere Regelgruppen (ck, Dehnungs-h, ä/äu, ß, -ig/-lich, pf), Silbentrennung; wörtliche Rede mit Begleitsatz hinten',
        'Stufe 4: Sätze mit zwei Fehlern, dazu tz, Verben auf -ieren, b/d/g am Wortende, -ung, x/chs; das einfache weiche s',
        'Stufe 5: alle Regelgruppen gemischt, längere Wörter und Sätze, Verben als Nomen (Das Schwimmen), das/dass in längeren Sätzen',
        'Stufe 6: Fehlerfahndung in Sätzen mit bis zu drei Fehlern, die Fehlerzahl wird nicht verraten; Texte mit gemischten Fehlerarten',
        'Stufe 7: lange und zusammengesetzte Wörter, seltene Merkwörter, -heit/-keit, feinere Fehler bei der wörtlichen Rede',
        'Stufe 8: die schwierigsten Wörter, Sätze und Texte; „Dass“ am Satzanfang; drei Fehler, kaum Hilfen',
      ] : [],
      tip: 'Lassen Sie Ihr Kind das Wort laut und langsam in Silben sprechen und Regeln mit eigenen Worten erklären („Warum steht hier ß?“). Beim Ableiten hilft das verwandte Wort (Hände – Hand), bei b/d/g das Verlängern (Hund – Hunde), bei das/dass die Ersatzprobe („dieses“ oder „welches“ einsetzen). Wichtig: Wörter sind nach neuer Rechtschreibung geschrieben; Schweizer Schreibweisen (ss statt ß) zählen im Spiel als Fehler.',
    },
    task,
  });
})();
