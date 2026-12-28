/* ==========================================================================
   Spiel „Zeitreise der Verben“ ⏳ (Sprach-Werkstatt, Klasse 4): Zeitformen und Verben nach dem LehrplanPLUS Bayern, Jahrgangsstufe 3/4.

   Eine ruhige Zeitmaschine: Das Kind reist zwischen den Stationen Früher – Jetzt – Später. Eine Runde = acht Reisen. Sechs Fertigkeiten mit je
   acht Stufen (js/games/klasse4/zeit-tasks.js, Verbtabelle js/games/klasse4/verben-daten.js):
     Zeit erkennen, Zeiten bilden, Stammformen, Hilfsverben, Trennbare Verben, Sätze umformen.
   Aufgabenarten (alles durch Antippen, keine Tastatur):
     Zeittafel wählen (Mitvergangenheit, Perfekt, Gegenwart, Zukunft), Form für die Lücke wählen (Person, Präteritum, Partizip II, Grundform,
     Vokalwechsel, haben/sein), Stammformen-Zeile ergänzen, Satzklammer mit zwei Lücken aus Bausteinen setzen (hat … gelaufen, wird … spielen,
     steigt … ein).
   Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben kommen
   „morgen“ wieder. Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Didaktik: Nach dem ersten Fehler ein knapper Tipp („So geht’s“, verrät die Lösung nicht), nach dem zweiten Fehler wird die Lösung gezeigt.
   Richtige Antworten zeigen die Regel (mit den Fachwörtern doppelt: Mitvergangenheit/Präteritum, vollendete Gegenwart/Perfekt).
   Vorlesen nur auf Tipp (Flo/🔊), Gerätestimme, keine Aufnahmen. Keine Dauer-Animation: die Stationen ändern sich nur mit der Aufgabe.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const Z = K.zeit;

  K.registerSkills('zeitreise', Z.SKILLS);

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);
  /** Aufgabe nicht direkt wiederholen */
  const sig = (t) => t.k + '|' + JSON.stringify([t.p.v, t.p.s, t.p.r, t.p.t, t.p.to, t.p.a]);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 14) recent.shift();
    return t;
  }
  /** Lesezeit nach der richtigen Antwort (Regel), dann geht es von selbst weiter – oder das Kind tippt „Weiter“ */
  const readMs = (text) => U.clamp(2200 + String(text || '').length * 38, 2200, 7500);

  /* Stationen der Zeitmaschine: Früher – Jetzt – Später */
  const STATION = { praet: 'past', perf: 'past', pres: 'now', fut: 'fut' };
  const STATION_NAMES = [['past', 'Früher', '⏪'], ['now', 'Jetzt', '⏺️'], ['fut', 'Später', '⏩']];
  function stationStrip(ctx, target) {
    const total = Math.max(1, ctx.total || 8);
    const box = el('div.zt-trip', { 'aria-hidden': 'true' });
    const dots = el('span.zt-dots');
    for (let i = 0; i < total; i++) dots.appendChild(el('i' + (i < ctx.index ? '.done' : i === ctx.index ? '.now' : '')));
    box.appendChild(el('div.zt-trip-row', U.emoji('⏳'), el('span.zt-trip-name', `Reise ${Math.min(ctx.index + 1, total)} von ${total}`), dots));
    const st = el('div.zt-stations');
    STATION_NAMES.forEach(([id, name, icon]) => st.appendChild(el('span.zt-station' + (target && STATION[target] === id ? '.is-target' : ''), U.emoji(icon), name)));
    box.appendChild(st);
    return box;
  }

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.zt-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Die Zeitmaschine wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      Z.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Wohin geht die Zeitreise?'));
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
  /** Lösungstext für die Anzeige „Die Lösung: …“ */
  const answerText = (t) => {
    if (t.ui === 'plaque') return `${Z.TN[t.a].name} (${Z.TN[t.a].term})`;
    if (t.ui === 'slots') return t.full.replace(/\.$/, '');
    if (t.k === 'vaux' || t.k === 'ptz') return t.full;
    return t.k === 'wahl' || t.k === 'inf' || t.k === 'reihe' ? t.full : t.full || t.a;
  };

  /* Satzzeile aus seg: Wörter, Lücken als antippbare Felder (slots) oder als Strich (pick) */
  function sentenceLine(seg, mk) {
    const line = el('div.zt-line');
    seg.forEach((x, i) => {
      if (x.gap !== undefined) line.appendChild(mk(x.gap));
      else line.appendChild(el('span.zt-w' + (x.s === '–' || x.s === '→' ? '.is-sep' : ''), x.s));
      if (i < seg.length - 1) line.appendChild(document.createTextNode(' '));
    });
    return line;
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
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

    const wrap = el('div.zt-wrap.is-' + t.ui + '.k-' + t.k);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const qLen = t.q.length;
    const q = el('div.k4-q.zt-q' + (qLen > 70 ? '.is-xlong' : qLen > 44 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q);
    ctx.stage.classList.add('scroll'); // lange Sätze, Tipps und Regelkarten: der Rahmen scrollt, nichts wird abgeschnitten
    const fb = feedback(wrap);
    const main = el('div.zt-main', stationStrip(ctx, t.k === 'reise' ? t.tense : null), chip, q);
    const input = el('div.zt-in');
    wrap.appendChild(main);
    ctx.instruct(t.speak || t.q);

    let busy = false, resolveTask, finishedOnce = false;
    const finished = new Promise((r) => { resolveTask = r; });
    const done = () => { if (finishedOnce) return; finishedOnce = true; resolveTask(); };
    /** „Weiter“-Knopf; mit ms geht es nach der Lesezeit auch von selbst weiter */
    function weiter(ms) {
      const b = el('button.k4-next.zt-next', { type: 'button', on: { click: done } }, 'Weiter');
      input.appendChild(b);
      ctx.testSolve(() => b.click());
      ctx.markTest(b);
      if (ms) ctx.timeout(done, ms);
      return b;
    }
    const ruleEl = () => el('span.zt-rule', t.rule);
    async function wrongStep(onFirst, onSecond) {
      const n = await ctx.wrong(q, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint'); // Tipp da: die Fertigkeits-Zeile weicht (Platz auf kleinen Bildschirmen)
        fb.set('tip', el('b', 'So geht’s: '), t.tip);
        onFirst();
        return;
      }
      wrap.classList.add('is-hint', 'is-miss');
      onSecond();
      fb.set('miss', el('b', 'Die Lösung: '), answerText(t), el('br'), ruleEl());
      weiter();
    }

    /* --- Bedienung je Art --- */
    if (t.ui === 'plaque') {
      const sent = el('div.zt-card.zt-sentence', { 'data-sentence': '1' }, t.seg[0].s);
      main.appendChild(sent);
      const list = el('div.zt-plaques.n' + t.opts.length, { role: 'group', 'aria-label': 'Zeitformen' });
      const bs = t.opts.map((o) => {
        const info = Z.TN[o];
        const b = btn('.zt-plaque.t-' + o, [el('span.zt-pl-name', info.name.replace('Mitvergangenheit', 'Mitver\u00adgangen\u00adheit')), el('span.zt-pl-term', info.term)], () => choose(o, b), { 'data-opt': o });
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
        if (Z.check(t, o)) {
          lock(true);
          right.classList.add('is-right');
          fb.set('ok', 'Richtig! ', ruleEl());
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        b.classList.add('is-out'); b.disabled = true;
        await wrongStep(() => { busy = false; }, () => { lock(true); bs.forEach((x) => { x.classList.remove('is-out'); x.disabled = true; }); right.classList.add('is-right'); });
      };
    } else if (t.ui === 'pick') {
      let gapEl = null;
      if (t.seg.length) {
        const line = sentenceLine(t.seg, () => { gapEl = el('span.zt-gap', { 'aria-label': 'Lücke' }, '＿＿'); return gapEl; });
        const card = el('div.zt-card.' + (t.skill === 'stamm' ? 'zt-stamm' : 'zt-sentence'), line);
        main.appendChild(card);
      }
      const longest = Math.max(...t.opts.map((o) => o.length));
      const list = el('div.zt-opts.is-' + t.k + '.n' + t.opts.length + (longest >= 10 ? '.is-long' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        const b = btn('.zt-opt', o, () => choose(o, b), { 'data-opt': o });
        list.appendChild(b);
        return b;
      });
      const right = bs[t.opts.indexOf(t.a)];
      right.setAttribute('data-test-correct', '1');
      input.appendChild(list);
      const gapText = (s) => { if (gapEl) gapEl.textContent = s; };
      const lock = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
      ctx.testSolve(() => right.click());
      const choose = async (o, b) => {
        if (busy || b.disabled || !ctx.active) return;
        busy = true;
        if (Z.check(t, o)) {
          lock(true);
          right.classList.add('is-right');
          if (gapEl) { gapText(o); gapEl.classList.add('is-filled'); }
          fb.set('ok', 'Richtig! ', ruleEl());
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        b.classList.add('is-out'); b.disabled = true;
        if (gapEl) { gapText(o); gapEl.classList.add('is-try'); }
        await wrongStep(
          () => { if (gapEl) { gapText('＿＿'); gapEl.classList.remove('is-try'); } busy = false; },
          () => {
            lock(true);
            bs.forEach((x) => { x.classList.remove('is-out'); x.disabled = true; });
            right.classList.add('is-right');
            if (gapEl) { gapText(t.a); gapEl.classList.remove('is-try'); gapEl.classList.add('is-filled'); }
          });
      };
    } else { // slots: Satzklammer mit zwei Lücken
      const n = t.a.length;
      const filled = new Array(n).fill(null); // Index in t.opts je Lücke
      const slotEls = [];
      if (t.k === 'reise') {
        const tn = Z.TN[t.srcTense];
        main.appendChild(el('div.zt-card.zt-src', el('span.zt-src-l', `Der Satz steht in der ${tn.name} (${tn.term}):`), el('span.zt-src-s', t.src)));
      }
      const line = sentenceLine(t.seg, (gi) => {
        const s = btn('.zt-slot', '', () => clearSlot(gi), { 'aria-label': `Lücke ${gi + 1}`, 'data-slot': String(gi) });
        slotEls[gi] = s;
        return s;
      });
      main.appendChild(el('div.zt-card.zt-sentence.is-slots', line));
      const bank = el('div.zt-bank.n' + t.opts.length, { role: 'group', 'aria-label': 'Bausteine' });
      const pieces = t.opts.map((o, i) => {
        const b = btn('.zt-piece', o, () => place(i), { 'data-piece': o });
        bank.appendChild(b);
        return b;
      });
      const go = btn('.zt-go', 'Prüfen', () => { if (!busy && filled.every((x) => x !== null)) submit(); }, { disabled: true, 'data-act': 'done' });
      input.appendChild(bank);
      input.appendChild(go);
      const paint = () => {
        slotEls.forEach((s, gi) => {
          const v = filled[gi];
          s.textContent = v === null ? '' : t.opts[v];
          s.classList.toggle('is-filled', v !== null);
          s.setAttribute('aria-label', v === null ? `Lücke ${gi + 1}, leer` : `Lücke ${gi + 1}: ${t.opts[v]}. Antippen zum Entfernen`);
        });
        pieces.forEach((p, i) => { const used = filled.includes(i); p.classList.toggle('is-used', used); p.disabled = busy || used; });
        go.disabled = busy || filled.some((x) => x === null);
        // der nächste freie Platz leuchtet leise (Zustand, keine Animation)
        const next = filled.findIndex((x) => x === null);
        slotEls.forEach((s, gi) => s.classList.toggle('is-next', gi === next));
      };
      paint();
      function place(i) {
        if (busy || !ctx.active) return;
        const gi = filled.findIndex((x) => x === null);
        if (gi < 0 || filled.includes(i)) return;
        filled[gi] = i;
        paint();
      }
      function clearSlot(gi) {
        if (busy || !ctx.active) return;
        filled[gi] = null;
        paint();
      }
      const reveal = () => {
        t.a.forEach((v, gi) => { filled[gi] = t.opts.indexOf(v); });
        paint();
        slotEls.forEach((s) => { s.classList.add('is-right'); s.disabled = true; });
        pieces.forEach((p) => { p.disabled = true; });
        go.hidden = true;
      };
      // Testmodus: Bausteine in der richtigen Reihenfolge setzen, dann prüfen (erst leeren, falls schon etwas liegt)
      ctx.testSolve(() => {
        if (busy) return;
        filled.fill(null);
        t.a.forEach((v, gi) => { filled[gi] = t.opts.indexOf(v); });
        paint();
        go.click();
      });
      // keine Markierung auf „Prüfen“: ein Tippen allein reicht hier nicht, der Test-Löser setzt die Bausteine und bestätigt
      const submit = async () => {
        busy = true; paint();
        const given = filled.map((x) => t.opts[x]);
        if (Z.check(t, given)) {
          slotEls.forEach((s) => { s.classList.add('is-right'); s.disabled = true; });
          go.hidden = true;
          fb.set('ok', 'Richtig! ', ruleEl());
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        await wrongStep(() => { filled.fill(null); busy = false; paint(); }, reveal);
      };
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, { k: t.k, p: t.p, review: !!t.review });
    ctx.track(skill, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'zeitreise',
    area: 'deutsch4',
    title: 'Zeitreise der Verben',
    icon: '⏳',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: Z.ids,
    parent: {
      skill: 'Verben und Zeitformen: Gegenwart (Präsens), Mitvergangenheit (Präteritum), vollendete Gegenwart (Perfekt), Zukunft (Futur I), Stammformen, Personalformen, Hilfsverben haben und sein, trennbare Verben',
      goal: 'Sicherer Umgang mit Verben nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4): Das Kind erkennt die Zeitform eines Satzes, bildet Personalformen, Präteritum und Partizip II, kennt die Stammformen starker Verben (gehen – ging – gegangen), wählt im Perfekt das richtige Hilfsverb (hat gespielt, ist gelaufen), setzt trennbare Verben richtig in die Satzklammer (Mia steigt in den Bus ein) und formt ganze Sätze in eine andere Zeit um. Die Verbformen stammen aus einer von Hand geprüften Tabelle mit rund 150 Verben (zusätzlich mit einer unabhängigen Regelprüfung und einem Online-Wörterbuch abgeglichen). Zu jeder Aufgabe passt genau eine Antwort; Verben mit regional verschiedenem Hilfsverb (sitzen, stehen, liegen) und doppelt übliche Formen (du wäschst/wäscht) werden nie abgefragt. Das Spiel passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät. Plusquamperfekt, Konjunktiv und Passiv kommen nicht vor.',
      levels: [
        'Stufe 1: einfache schwache Verben (spielen, malen), dritte Person, zwei bis drei Antworten, fast immer ein Hinweiswort im Satz (gestern, jetzt, morgen); Zeit erkennen in Mitvergangenheit, Gegenwart und Zukunft; „Welches Verb ist trennbar?“; Sätze in die Mitvergangenheit setzen',
        'Stufe 2: mehrere Personen (ich, du, er, wir, ihr), erste starke Verben; Hilfsverben haben und sein bei einfachen Sätzen; Zukunft mit „werden“; trennbare Verben in der Satzklammer (er steigt ein)',
        'Stufe 3: alle vier Zeiten, dazu das Perfekt (vollendete Gegenwart); in etwa jedem dritten Satz ohne Hinweiswort; Mitvergangenheit schwacher Verben, Vokalwechsel bei „du“ und „er“ (er fängt); haben oder sein mit drei Antworten; Sätze ins Perfekt oder in die Zukunft setzen',
        'Stufe 4: häufige starke Verben (gehen – ging – gegangen), Partizip II, Grundform zu einer Form finden; Mitvergangenheit von haben, sein und werden (ihr wart, sie wurden); Partizip II trennbarer Verben (aufgeräumt)',
        'Stufe 5: Vokalwechsel-Falle (du isst, du liest, du fährst), alle Personen, Stammformen-Reihen (Grundform – Mitvergangenheit – Partizip II), Zeit erkennen meist ohne Hinweiswort',
        'Stufe 6: seltenere starke Verben, Zukunft mit „werden“ bilden, Hilfsverb eines Verbs bestimmen (haben oder sein), Sätze umformen auch zurück in die Gegenwart, trennbare Verben auch in der Mitvergangenheit',
        'Stufe 7: untrennbare Verben und Verben auf -ieren (Partizip II ohne ge-: besucht, telefoniert), gemischte starke, trennbare und untrennbare Verben, vier Antworten, kaum Hinweiswörter',
        'Stufe 8: alle Verben, Personen und Zeiten gemischt, bis zu fünf Antworten oder vier Bausteine zu viel, keine Hinweiswörter im Satz'
      ],
      tip: 'Lassen Sie Ihr Kind die Formen laut sagen und mit eigenen Worten erklären („Wer macht etwas? Wann passiert es?“). Hilfreich ist die Zeitleiste: Früher (Mitvergangenheit, Perfekt) – Jetzt (Gegenwart) – Später (Zukunft). Im Perfekt gibt es zwei Teile, die Satzklammer: „Gestern ist Mia nach Hause gelaufen“ – das Hilfsverb steht an zweiter Stelle, das Partizip II am Ende. Mit „sein“ bilden Verben der Bewegung und der Veränderung das Perfekt (ist gegangen, ist eingeschlafen), sonst mit „haben“. Wörter wie „gestern“ und „morgen“ verraten die Zeit, die Verbform entscheidet aber.',
    },
    task,
  });
})();
