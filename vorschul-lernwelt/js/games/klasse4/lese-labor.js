/* ==========================================================================
   Spiel „Lese-Labor“ 📖 (Deutsch, Klasse 4): Lesen – mit Texten umgehen nach dem LehrplanPLUS Bayern, Jahrgangsstufe 3/4.

   Ein ruhiges Labor: Das Kind liest einen Text (Erzählung, Sachtext, Gedicht, Beschreibung, Anleitung, Brief oder E-Mail) und beantwortet EINE Frage.
   Der Text bleibt dabei sichtbar (eigener Rahmen mit Scroll-Rand), nach einer Antwort kann eine weitere Frage zum selben Text folgen (höchstens drei).
   Eine Runde = acht Aufgaben. Sieben Fertigkeiten mit je acht Stufen (js/games/klasse4/lese-tasks.js, Texte in lese-texte.js):
     Informationen finden, Die Stelle finden (den Satz antippen, der es verrät), Zwischen den Zeilen (Schlüsse ziehen), Wörter erschließen,
     Reihenfolge (Schritte ordnen), Überschriften (Titel, Zwischenüberschrift, Hauptaussage), Textsorten.
   Aufgabenarten (alles durch Antippen, keine Tastatur): eine Antwort wählen, einen Satz im Text antippen (mit „Prüfen“), Schritte der Reihe nach antippen
   (mit „Prüfen“).
   Didaktik: Nach dem ersten Fehler zeigt das Labor, WO im Text die Antwort zu finden ist (der Absatz wird hervorgehoben, der Text springt dorthin), nicht
   die Antwort selbst; nach dem zweiten Fehler kommt die Lösung mit der Belegstelle aus dem Text. Richtige Antworten zeigen die Stelle noch einmal.
   Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben kommen „morgen“
   wieder. Welche Aufgabe als Nächste kommt, ergibt sich aus der festen Reihenfolge im Stufenfenster und der Zahl der bisherigen Aufgaben – ohne eigenen
   gespeicherten Zustand. Vorlesen: nur auf Tipp (Flo/🔊), Gerätestimme; der Text selbst wird nicht vorgelesen (es geht ums Lesen).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const G = K.lese;

  K.registerSkills('lese-labor', G.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);
  const readMs = (text) => U.clamp(2400 + String(text || '').length * 30, 2600, 8000);
  const sig = (t) => t.p.t + '#' + t.p.q;
  const MAX_FOLLOW = 3; // Fragen zum selben Text hintereinander

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.ls-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Das Labor wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      G.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was liest du heute?'));
      box.appendChild(mix);
      box.appendChild(grid);
      ctx.stage.classList.add('scroll');
      ctx.stage.appendChild(box);
      ctx.stage.scrollTop = 0;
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
      set(kind, ...kids) { fb.className = 'k4-fb' + (kind ? ' is-' + kind : ''); U.clear(fb); kids.forEach((k) => k && fb.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); if (fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest' }); },
      el: fb,
    };
  }

  /* ---------------- Auswahl der nächsten Frage ---------------- */
  const ITEM_KEY = (it) => it.t + '#' + it.q;
  /** Zwei Fragen zum selben Text dürfen sich nicht gegenseitig verraten (Name der Textsorte und Merkmal; Satz-Frage und ihre Ausgangsfrage) */
  function conflicts(it, asked) {
    if (asked.has(ITEM_KEY(it))) return true;
    if (it.k === 'sn' && asked.has(it.t + '#sm')) return true;
    if (it.k === 'sm' && asked.has(it.t + '#sn')) return true;
    if (it.k === 'bel' && asked.has(it.t + '#' + it.from)) return true;
    if (Array.from(asked).some((k) => k.indexOf(it.t + '#b') === 0 && k === it.t + '#b' + it.q)) return true;
    return Array.from(asked).some((k) => k.indexOf(it.t + '#') === 0 && G.reveals(G.itemOf(k), it));
  }
  function nextTask(R, skill, mixed) {
    if (!R.asked) R.asked = [];
    const asked = new Set(R.asked);
    const keys = mixed ? G.ids : [skill];
    // 1. fällige Fehlaufgabe von gestern
    const due = K.due(skill);
    if (due && !(R.recent || []).slice(-3).includes(due.p.t + '#' + due.p.q)) {
      try { const t = G.build(skill, due.k, due.p); t.review = true; return t; } catch (e) { /* veraltete Aufgabe: überspringen */ }
    }
    // 2. Folgefrage zum selben Text (ohne den Text noch einmal zu wechseln)
    if (R.cur && R.cur.n < MAX_FOLLOW && U.chance(0.7)) {
      const c = [];
      keys.forEach((s) => { G.pool(s).forEach((it) => { if (it.t === R.cur.t && !conflicts(it, asked) && Math.abs(it.lv - K.level(s)) <= 2) c.push(it); }); });
      if (c.length) return G.make(U.pick(c));
    }
    // 3. Reihum im Stufenfenster
    const ring = G.ring(skill, K.level(skill));
    const n = K.get(skill).n + (R.step || 0);
    const rec = R.recent || [];
    const lastText = R.cur ? R.cur.t : '';
    let pickIt = null;
    for (let pass = 0; pass < 3 && !pickIt; pass++) {
      for (let i = 0; i < ring.length && !pickIt; i++) {
        const it = ring[(n + i) % ring.length];
        if (rec.slice(-Math.min(6, ring.length - 1)).includes(ITEM_KEY(it))) continue;
        if (pass < 2 && it.t === lastText) continue;
        if (pass < 2 && conflicts(it, asked)) continue; // dieselbe Frage nicht zweimal, und keine, die eine frühere Frage zum selben Text verrät
        if (pass < 1 && R.recentTexts && R.recentTexts.slice(-2).includes(it.t)) continue;
        pickIt = it;
      }
    }
    return G.make(pickIt || U.pick(ring));
  }

  /* ---------------- Text-Anzeige ---------------- */
  /** Der Text mit eigenem Scroll-Rahmen. mode 'satz': jeder Satz ist ein Antipp-Feld; sonst ist der Text nur zum Lesen. */
  function textView(t, mode) {
    const tx = t.tx;
    const verse = tx.sorte === 'gedicht';
    const box = el('section.ls-text' + (mode === 'satz' ? '.is-pick' : '') + (verse ? '.is-verse' : ''), { 'aria-label': 'Der Text', tabindex: '-1' });
    const sheet = el('div.ls-sheet');
    if (!t.hideTitle) sheet.appendChild(el('h3.ls-title', tx.titel));
    const paras = [], units = [];
    let n = 0;
    const many = tx.abs.length > 1;
    if (!many) sheet.classList.add('is-one');
    tx.abs.forEach((p, pi) => {
      const pe = el('p.ls-p' + (verse ? '.is-verse' : ''), { 'data-p': String(pi) });
      if (many) pe.appendChild(el('span.ls-pn', { 'aria-hidden': 'true' }, String(pi + 1)));
      p.forEach((s, k) => {
        const idx = n++;
        const u = el((mode === 'satz' ? 'button' : 'span') + '.ls-u', mode === 'satz' ? { type: 'button', 'data-u': String(idx), 'aria-pressed': 'false' } : { 'data-u': String(idx) });
        let done = false;
        if (t.w && t.ev.includes(idx) && s.indexOf(t.w) >= 0 && !units.some((x) => x.mark)) {
          const at = s.indexOf(t.w);
          u.appendChild(document.createTextNode(s.slice(0, at)));
          u.appendChild(el('mark.ls-w', s.slice(at, at + t.w.length)));
          u.appendChild(document.createTextNode(s.slice(at + t.w.length)));
          done = true;
        }
        if (!done) u.textContent = s;
        pe.appendChild(u);
        if (!verse && mode !== 'satz' && k < p.length - 1) pe.appendChild(document.createTextNode(' '));
        units.push({ el: u, mark: done });
      });
      sheet.appendChild(pe);
      paras.push(pe);
    });
    box.appendChild(sheet);
    const more = el('span.ls-more', { 'aria-hidden': 'true' }, '▾ weiter unten');
    box.appendChild(more);
    const edge = () => { box.classList.toggle('has-more', box.scrollHeight - box.scrollTop - box.clientHeight > 6); };
    box.addEventListener('scroll', edge, { passive: true });
    const scrollTo = (node) => { box.scrollTop = Math.max(0, node.offsetTop - 10); edge(); };
    return { box, sheet, paras, units, edge, scrollTo };
  }

  /* ---------------- eine Aufgabe ---------------- */
  // für die Tests (Folgefragen verraten sich nicht)
  G.nextTask = nextTask;
  G.conflicts = conflicts;
  G.textView = textView; // auch für die Lese-Expedition

  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.recentTexts = []; R.asked = []; R.cur = null; R.last = null; R.skill = undefined; R.step = 0; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const mixed = !R.skill;
    const skill0 = R.skill || G.gemischt(R.last);
    let t = nextTask(R, skill0, mixed);
    const skill = t.skill;
    R.last = skill;
    const def = G.byId(skill);
    const lvBefore = K.level(skill);
    const sameText = !!R.cur && R.cur.t === t.p.t;
    const mode = t.ui === 'satz' ? 'satz' : 'view';

    const wrap = el('div.ls-wrap.is-' + t.ui + '.k-' + t.k);
    const total = Math.max(1, ctx.total || 8);
    const chip = el('div.k4-chip.ls-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      el('span.ls-count', `Aufgabe ${Math.min(ctx.index + 1, total)} von ${total}`),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null, sameText ? el('span.ls-same', 'Noch eine Frage zum Text') : null);
    const qLen = t.q.length;
    const q = el('div.k4-q.ls-q' + (qLen > 80 ? '.is-xlong' : qLen > 50 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q);
    ctx.stage.classList.add('scroll');
    const view = textView(t, mode);
    const side = el('div.ls-side');
    const main = el('div.ls-main', q);
    const input = el('div.ls-in');
    const fb = feedback(side);
    if (t.ask && t.ask.aussage) main.appendChild(el('div.ls-ask', el('span.ls-ask-l', 'Aussage'), el('span.ls-ask-t.is-a', t.ask.aussage)));
    else if (t.ask) {
      main.appendChild(el('div.ls-ask', el('span.ls-ask-l', 'Frage'), el('span.ls-ask-t', t.ask.frage), el('span.ls-ask-l', 'Antwort'), el('span.ls-ask-t.is-a', t.ask.antwort)));
    }
    side.insertBefore(main, fb.el);
    side.appendChild(input);
    // Rand „weiter unten“ auch für die rechte Spalte (Frage und Antworten scrollen im Querformat für sich)
    side.appendChild(el('span.ls-more', { 'aria-hidden': 'true' }, '▾ weiter unten'));
    const sideEdge = () => { side.classList.toggle('has-more', getComputedStyle(side).overflowY === 'auto' && side.scrollHeight - side.scrollTop - side.clientHeight > 6); };
    side.addEventListener('scroll', sideEdge, { passive: true });
    if (window.MutationObserver) new MutationObserver(sideEdge).observe(side, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    ctx.listen(window, 'resize', sideEdge);
    wrap.appendChild(chip);
    wrap.appendChild(el('div.ls-split', view.box, side));
    if (t.k === 'zw') { view.paras[t.focus].classList.add('is-focus'); }
    const speak = [t.q].concat(t.ask ? [t.ask.aussage || t.ask.antwort] : [], t.ui === 'pick' ? t.opts : []).join('. ');
    ctx.instruct(speak);

    let busy = false, resolveTask, finishedOnce = false;
    const finished = new Promise((r) => { resolveTask = r; });
    const done = () => { if (finishedOnce) return; finishedOnce = true; resolveTask(); };
    function weiter(ms) {
      const b = el('button.k4-next.ls-next', { type: 'button', on: { click: done } }, 'Weiter');
      input.appendChild(b);
      ctx.testSolve(() => b.click());
      ctx.markTest(b);
      if (ms) ctx.timeout(done, ms);
      return b;
    }
    const part = tx0 => (tx0.sorte === 'gedicht' ? 'Strophe' : 'Absatz');
    const where = () => {
      if (!t.evp.length || (t.tx.abs.length === 1 && t.tx.sorte !== 'gedicht')) return '';
      const w = part(t.tx);
      const nr = t.evp.map((x) => x + 1);
      const list = nr.length > 1 ? nr.slice(0, -1).join(', ') + ' und ' + nr[nr.length - 1] : String(nr[0]);
      return nr.length === 1 ? ` Schau in ${w} ${list}.` : ` Schau in die ${w === 'Strophe' ? 'Strophen' : 'Absätze'} ${list}.`;
    };
    const hintText = () => (t.k === 'zw' ? t.tip : t.tip + where());
    /** Tipp: Absatz(e) mit der Belegstelle hervorheben und dorthin scrollen – ohne die Lösung zu zeigen */
    function hintParas() {
      view.paras.forEach((p) => p.classList.remove('is-hint'));
      t.evp.forEach((i) => view.paras[i].classList.add('is-hint'));
      if (t.evp.length) view.scrollTo(view.paras[t.evp[0]]);
    }
    /** Lösung: die Belegsätze selbst hervorheben (und bei Reihenfolgen nummerieren) */
    function showEvidence(numbered) {
      view.paras.forEach((p) => p.classList.remove('is-hint'));
      t.ev.forEach((i, k) => {
        const u = view.units[i].el;
        u.classList.add('is-ev');
        if (numbered) u.insertBefore(el('b.ls-ord', { 'aria-hidden': 'true' }, String(k + 1)), u.firstChild);
      });
      if (t.ev.length) view.scrollTo(view.units[t.ev[0]].el.closest('.ls-p') || view.units[t.ev[0]].el);
    }
    async function wrongStep(onFirst, onSecond) {
      const n = await ctx.wrong(q, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint');
        fb.set('tip', el('b', 'So geht’s: '), hintText());
        if (t.k !== 'zw') hintParas();
        onFirst();
        return;
      }
      wrap.classList.add('is-hint', 'is-miss');
      onSecond();
      fb.set('miss', el('b', 'Die Lösung: '), t.rule);
      if (t.k !== 'sn' && t.k !== 'sm' && t.k !== 'zw' && t.k !== 'titel' && t.k !== 'haupt') showEvidence(t.ui === 'order');
      weiter();
    }
    const okText = () => { fb.set('ok', 'Richtig! ', el('span.ls-rule', t.rule)); };

    /* --- Bedienung je Art --- */
    if (t.ui === 'pick') {
      const longest = Math.max(...t.opts.map((o) => o.length));
      const list = el('div.ls-opts.n' + t.opts.length + (longest > 40 ? '.is-long' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        const b = btn('.ls-opt', o, () => choose(o, b), { 'data-opt': o });
        list.appendChild(b);
        return b;
      });
      const right = bs[t.opts.indexOf(t.a)];
      right.setAttribute('data-test-correct', '1');
      main.appendChild(list);
      const lock = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
      ctx.testSolve(() => right.click());
      const choose = async (o, b) => {
        if (busy || b.disabled || !ctx.active) return;
        busy = true;
        if (G.check(t, o)) {
          lock(true);
          right.classList.add('is-right');
          okText();
          if (t.ev.length && t.k !== 'zw') { view.paras.forEach((p) => p.classList.remove('is-hint')); t.ev.forEach((i) => view.units[i].el.classList.add('is-ev')); }
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        b.classList.add('is-out'); b.disabled = true;
        await wrongStep(() => { busy = false; }, () => { lock(true); bs.forEach((x) => { x.classList.remove('is-out'); x.disabled = true; }); right.classList.add('is-right'); });
      };
    } else if (t.ui === 'satz') {
      let sel = -1;
      const hint = el('div.ls-note', 'Tippe im Text auf den passenden Satz und dann auf „Prüfen“.');
      main.appendChild(hint);
      const go = btn('.ls-go', 'Prüfen', () => { if (!busy && sel >= 0) submit(); }, { disabled: true, 'data-act': 'done' });
      input.appendChild(go);
      const paint = () => {
        view.units.forEach((u, i) => { u.el.classList.toggle('is-sel', i === sel); u.el.setAttribute('aria-pressed', i === sel ? 'true' : 'false'); u.el.disabled = busy; });
        go.disabled = busy || sel < 0;
      };
      view.units.forEach((u, i) => u.el.addEventListener('click', () => { if (busy || !ctx.active) return; sel = sel === i ? -1 : i; paint(); }));
      ctx.testSolve(() => { if (busy) return; sel = t.a[0]; paint(); go.click(); });
      const submit = async () => {
        busy = true; paint();
        if (G.check(t, sel)) {
          view.units.forEach((u, i) => { u.el.disabled = true; u.el.classList.toggle('is-ev', t.a.includes(i)); u.el.classList.remove('is-sel'); });
          go.hidden = true; hint.hidden = true;
          okText();
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        view.units[sel].el.classList.add('is-out');
        view.units[sel].el.disabled = true;
        const wrong = sel;
        sel = -1;
        await wrongStep(() => { busy = false; view.units[wrong].el.classList.remove('is-out'); view.units[wrong].el.disabled = false; paint(); }, () => {
          busy = true; sel = -1; paint(); view.units.forEach((u) => { u.el.disabled = true; u.el.classList.remove('is-out'); }); go.hidden = true; hint.hidden = true;
        });
      };
    } else { // order
      const placed = [];
      const pool = el('div.ls-pool', { role: 'group', 'aria-label': 'Schritte zum Auswählen' });
      const slots = el('ol.ls-slots', { 'aria-label': 'Deine Reihenfolge' });
      main.appendChild(el('div.ls-note', 'Tippe die Schritte in der richtigen Reihenfolge an. Ein gesetzter Schritt geht mit einem Tipp zurück.'));
      main.appendChild(slots);
      main.appendChild(pool);
      const go = btn('.ls-go', 'Prüfen', () => { if (!busy && placed.length === t.opts.length) submit(); }, { disabled: true, 'data-act': 'done' });
      input.appendChild(go);
      let locked = false;
      const paint = () => {
        U.clear(pool); U.clear(slots);
        t.opts.forEach((s) => {
          if (placed.includes(s)) return;
          const b = btn('.ls-step', s, () => { if (busy || locked || !ctx.active) return; placed.push(s); paint(); }, { 'data-step': s });
          b.disabled = busy || locked;
          pool.appendChild(b);
        });
        t.opts.forEach((_, i) => {
          const s = placed[i];
          const li = el('li.ls-slot' + (s ? '.is-filled' : ''), el('b.ls-no', { 'aria-hidden': 'true' }, String(i + 1)));
          if (s) { const b = btn('.ls-step.is-placed', s, () => { if (busy || locked || !ctx.active) return; placed.splice(placed.indexOf(s), 1); paint(); }, { 'data-step': s }); b.disabled = busy || locked; li.appendChild(b); } else li.appendChild(el('span.ls-empty', 'noch frei'));
          slots.appendChild(li);
        });
        go.disabled = busy || locked || placed.length !== t.opts.length;
        pool.hidden = placed.length === t.opts.length;
      };
      paint();
      ctx.testSolve(() => { if (busy || locked) return; placed.length = 0; t.a.forEach((s) => placed.push(s)); paint(); go.click(); });
      const submit = async () => {
        busy = true; paint();
        if (G.check(t, placed.slice())) {
          locked = true; busy = false; paint(); go.hidden = true;
          okText(); showEvidence(true);
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        await wrongStep(() => { busy = false; placed.length = 0; paint(); }, () => { busy = false; locked = true; placed.length = 0; t.a.forEach((s) => placed.push(s)); paint(); go.hidden = true; });
      };
    }
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0; // eine neue Aufgabe beginnt oben, auch wenn die vorige nach unten gescrollt war
    view.box.scrollTop = sameText && R.textScroll ? R.textScroll : 0;
    view.edge();
    sideEdge();
    if (t.k === 'zw') view.scrollTo(view.paras[t.focus]);
    K.settle(wrap); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    await finished;
    if (!ctx.active) return;
    R.textScroll = view.box.scrollTop;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, { k: t.k, p: t.p, review: !!t.review });
    ctx.track(skill, firstTry);
    R.recent.push(sig(t)); if (R.recent.length > 20) R.recent.shift();
    R.asked.push(sig(t));
    if (sameText) R.cur.n++; else { R.cur = { t: t.p.t, n: 1 }; R.asked = [sig(t)]; R.recentTexts.push(t.p.t); if (R.recentTexts.length > 6) R.recentTexts.shift(); }
    R.step = (R.step || 0) + 1;
    if (K.expedition) K.expedition.merkeGelesen(t.p.t); // die Lese-Expedition nimmt Ungelesenes zuerst
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'lese-labor',
    area: 'deutsch4',
    title: 'Lese-Labor',
    icon: '📖',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: G.ids,
    parent: {
      skill: 'Lesen – mit Texten umgehen: Informationen im Text finden, Aussagen am Text prüfen (richtig, falsch, steht nicht im Text), die Belegstelle antippen, zwischen den Zeilen lesen (Schlüsse ziehen), Wortbedeutungen aus dem Zusammenhang erschließen, Reihenfolgen ordnen, Überschriften, Zwischenüberschriften und die Hauptaussage finden, Textsorten erkennen',
      goal: 'Sicheres, genaues Lesen nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4, Lesen – mit Texten und weiteren Medien umgehen): Das Kind entnimmt Texten Informationen, unterscheidet, was im Text steht und was nicht, belegt Antworten mit einer Stelle im Text, zieht Schlüsse („Woran merkt man …?“), erschließt unbekannte Wörter aus dem Zusammenhang, bringt Handlungsschritte in die richtige Reihenfolge, ordnet Überschriften und Zwischenüberschriften zu, erkennt die Hauptaussage und unterscheidet Erzählung, Sachtext, Gedicht, Beschreibung, Anleitung und Brief oder E-Mail. Alle Texte sind selbst geschrieben (keine geschützten Texte); in den Sachtexten stehen nur überprüfte Tatsachen (Faktenblatt mit Quellen im README). Zu jeder Frage ist eine Belegstelle im Text hinterlegt, und jede Aufgabe hat genau eine richtige Antwort, die eine unabhängige Prüfung am Text nachrechnet: Die richtige Antwort ist durch die Belegstelle gedeckt, falsche Antworten sind nach dem Text nicht möglich. Das Spiel passt sich je Fertigkeit automatisch an (die Stufe ergibt sich aus Länge, Lesbarkeit und dem, was die Frage verlangt): nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler zeigt das Spiel, in welchem Absatz die Antwort steht (ohne sie zu verraten), nach dem zweiten Fehler die Lösung mit der Stelle im Text.',
      levels: [
        'Stufe 1: sehr kurze Texte (etwa 30 bis 50 Wörter) mit einfachen Sätzen; eine Einzelheit finden, Textsorten an auffälligen Merkmalen erkennen',
        'Stufe 2: kurze Texte (etwa 40 bis 60 Wörter); Einzelheiten finden, einfache Reihenfolgen, Briefe und kurze Gedichte',
        'Stufe 3: Texte mit 50 bis 80 Wörtern; Fragen nach dem Warum, erste Zwischenüberschriften, Anleitungen und Beschreibungen',
        'Stufe 4: Texte mit 60 bis 100 Wörtern; mehrere Absätze, Wörter aus dem Zusammenhang erschließen, Hauptaussage und Überschrift wählen',
        'Stufe 5: Texte mit 80 bis 180 Wörtern; die Stelle im Text antippen, Schlüsse ziehen, Reihenfolgen mit vier Schritten; hier enden die Fragen nach einzelnen Angaben und nach der Textsorte',
        'Stufe 6: mehrere Textstellen verbinden; Aussagen prüfen: richtig, falsch oder steht nicht im Text; Fachwörter erschließen, Zwischenüberschriften zuordnen',
        'Stufe 7: dazu lange Texte (250 bis 350 Wörter) mit fünf Absätzen; Schlüsse verbinden Absätze, Hauptaussage statt Einzelheit',
        'Stufe 8: lange Texte (250 bis 350 Wörter); Schlüsse aus mehreren Stellen, schwierige Aussagen, Redewendungen und Wörter, die nicht jeder kennt, Hauptaussage und Lehre'
      ],
      tip: 'Lassen Sie Ihr Kind die Antwort immer am Text begründen: „Wo steht das?“ Beim Fehler zeigt das Spiel zuerst nur den Absatz mit der Stelle. Fragen mit „Woran merkt man …?“ stehen nicht wörtlich im Text; hier hilft die Frage „Was folgt daraus?“. Unbekannte Wörter lassen sich oft aus dem Satz davor und danach erschließen. Für die Hauptaussage hilft: Worum geht es in fast jedem Absatz? Eine Einzelheit kommt nur an einer Stelle vor. Bei Reihenfolgen sind Signalwörter wie „zuerst“, „danach“, „zum Schluss“ der Schlüssel. Texte und Fragen sind unabhängig von Gerät und Netz; der Text wird nicht vorgelesen, damit das Kind selbst liest (die Frage lässt sich auf Tipp vorlesen).',
    },
    task,
  });
})();
