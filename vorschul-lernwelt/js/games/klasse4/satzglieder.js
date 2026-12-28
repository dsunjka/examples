/* ==========================================================================
   Spiel „Satz-Werkstatt“ 🧱 (Sprache und Sprachgebrauch untersuchen, Klasse 4): Satzarten, Umstellprobe, Subjekt, Prädikat, Objekte, Orts- und
   Zeitangaben nach dem LehrplanPLUS Bayern, Jahrgangsstufe 3/4.

   Eine ruhige Werkstatt: Ein Satz besteht aus Bausteinen (Satzgliedern). Das Kind tippt Bausteine an, wählt Antworten oder verbindet Wörter, die
   zusammengehören. Eine Runde = acht Sätze. Sieben Fertigkeiten mit je acht Stufen (js/games/klasse4/satz-tasks.js, Bausteine in satz-daten.js):
     Satzarten, Umstellprobe, Subjekt, Prädikat, Objekte, Orts- und Zeitangaben, Fragen nach Satzgliedern.
   Aufgabenarten (alles durch Antippen, keine Tastatur):
     einen Baustein antippen (Satzglieder als Blöcke), Wörter eines Satzglieds antippen (mit „Prüfen“), Antwort wählen (Satzzeichen, Satzart, Frage,
     Bezeichnung, Anzahl, richtig umgestellter Satz), Wörter zu Satzgliedern verbinden (mit „Prüfen“).
   Erst nach der Antwort zeigt die Werkstatt jedes Satzglied farbig mit Namen – vorher sind alle Bausteine gleich, nichts verrät die Lösung.
   Die Schwierigkeit passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben kommen
   „morgen“ wieder. Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Didaktik: Nach dem ersten Fehler ein knapper Tipp („So geht’s“, verrät die Lösung nicht), nach dem zweiten Fehler wird die Lösung gezeigt.
   Richtige Antworten zeigen die Regel (Fachwörter doppelt: Subjekt/Satzgegenstand, Prädikat/Satzaussage, Dativobjekt/3. Fall …).
   Vorlesen nur auf Tipp (Flo/🔊), Gerätestimme, keine Aufnahmen. Keine Dauer-Animation: alles ändert sich nur durch Antippen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const G = K.satz;

  K.registerSkills('satzwerkstatt', G.SKILLS);

  const NAME = { S: 'Subjekt', P: 'Prädikat', D: 'Dativobjekt', A: 'Akkusativobjekt', O: 'Ortsangabe', Z: 'Zeitangabe' };
  const SIGN_NAME = { '.': 'Punkt', '?': 'Fragezeichen', '!': 'Ausrufezeichen' };
  const cap1 = (w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w);
  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);
  /** Aufgabe nicht direkt wiederholen */
  const sig = (t) => t.k + '|' + JSON.stringify(t.p);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 14) recent.shift();
    return t;
  }
  /** Lesezeit nach der richtigen Antwort (Regel), dann geht es von selbst weiter – oder das Kind tippt „Weiter“ */
  const readMs = (text) => U.clamp(2400 + String(text || '').length * 38, 2400, 8000);

  /** Wörter des Satzes zu Bausteinen: aufeinanderfolgende Wörter derselben Rolle; die beiden Teile des Prädikats bleiben getrennt. */
  function chunksOf(tok) {
    const out = [];
    tok.forEach((x, i) => {
      const last = out[out.length - 1];
      if (last && last.g === x.g && (x.g !== 'P' || last.part === x.part)) { last.words.push(x.w); last.idx.push(i); } else out.push({ g: x.g, part: x.part || '', words: [x.w], idx: [i] });
    });
    if (out.length && tok.length) out[0].words[0] = cap1(out[0].words[0]);
    return out;
  }
  const dispWord = (tok, i) => (i === 0 ? cap1(tok[i].w) : tok[i].w);

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.sg-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Die Werkstatt wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      G.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was baust du heute?'));
      box.appendChild(mix);
      box.appendChild(grid);
      ctx.stage.classList.add('scroll'); // niedrige Bildschirme: die Auswahl scrollt, nichts wird oben abgeschnitten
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
      set(kind, ...kids) { fb.className = 'k4-fb' + (kind ? ' is-' + kind : ''); U.clear(fb); kids.forEach((k) => k && fb.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); },
      el: fb,
    };
  }

  /** Baustein-Karte nach der Antwort: alle Satzglieder farbig mit Namen */
  function roleMap(t) {
    const m = el('div.sg-map', { 'aria-label': 'Die Satzglieder des Satzes' });
    chunksOf(t.tok).forEach((c) => {
      m.appendChild(el('span.sg-piece.r-' + c.g, el('span.sg-piece-w', c.words.join(' ')), el('span.sg-tag', NAME[c.g] + (c.g === 'P' && c.part === 'end' ? ' (2. Teil)' : c.g === 'P' && t.tok.some((x) => x.part === 'end') ? ' (1. Teil)' : ''))));
    });
    return m;
  }

  /** Lösungstext für die Anzeige „Die Lösung: …“ */
  function answerText(t) {
    if (['tap', 'ant', 'wahl', 'welcher', 'umform', 'bitte', 'ztext'].includes(t.k)) return ''; // die Regel darunter nennt die Antwort („hier: …“, „Richtig: …“), die richtige Auswahl ist grün markiert und die farbigen Satzglieder zeigen sie noch einmal
    if (t.k === 'zeichen') return `${SIGN_NAME[t.a]} (${t.a})`;
    if (t.k === 'grenz') return 'Diese Wörter bilden jeweils ein Satzglied:';
    return String(t.a);
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || G.gemischt(R.last);
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = G.build(skill, due.k, due.p); t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(sig(t))) t = null;
      if (t) R.recent.push(sig(t));
    }
    if (!t) t = fresh(() => G.gen(skill, K.level(skill)), R.recent, 4);
    const def = G.byId(skill);
    const lvBefore = K.level(skill);
    const hasTok = t.tok && t.tok.length > 0;

    const wrap = el('div.sg-wrap.is-' + t.ui + '.k-' + t.k);
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const qLen = t.q.length;
    const q = el('div.k4-q.sg-q' + (qLen > 70 ? '.is-xlong' : qLen > 44 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q, t.q2 ? el('span.sg-q2', t.q2) : null);
    ctx.stage.classList.add('scroll'); // lange Sätze, Tipps und Regelkarten: der Rahmen scrollt, nichts wird abgeschnitten
    const fb = feedback(wrap);
    const total = Math.max(1, ctx.total || 8);
    const dots = el('span.sg-dots');
    for (let i = 0; i < total; i++) dots.appendChild(el('i' + (i < ctx.index ? '.done' : i === ctx.index ? '.now' : '')));
    const bar = el('div.sg-bar', { 'aria-hidden': 'true' }, U.emoji('🧱'), el('span.sg-bar-name', `Satz ${Math.min(ctx.index + 1, total)} von ${total}`), dots);
    const main = el('div.sg-main', bar, chip, q);
    const input = el('div.sg-in');
    wrap.appendChild(main);
    ctx.instruct(t.speak || `${t.q} ${t.q2 || ''} ${t.sentence || (t.src ? t.src : t.k === 'welcher' ? '' : t.full) || ''}`.trim());

    let busy = false, resolveTask, finishedOnce = false;
    const finished = new Promise((r) => { resolveTask = r; });
    const done = () => { if (finishedOnce) return; finishedOnce = true; resolveTask(); };
    /** „Weiter“-Knopf; mit ms geht es nach der Lesezeit auch von selbst weiter */
    function weiter(ms) {
      const b = el('button.k4-next.sg-next', { type: 'button', on: { click: done } }, 'Weiter');
      input.appendChild(b);
      ctx.testSolve(() => b.click());
      ctx.markTest(b);
      if (ms) ctx.timeout(done, ms);
      return b;
    }
    const ruleEl = () => el('span.sg-rule', t.k === 'grenz' ? 'Diese Wörter bilden jeweils ein Satzglied:' : t.rule); // beim Abgrenzen zeigt die Karte darunter die Lösung selbst
    const okText = () => { fb.set('ok', 'Richtig! ', ruleEl(), hasTok && t.ui !== 'blocks' ? roleMap(t) : null); };
    async function wrongStep(onFirst, onSecond) {
      const n = await ctx.wrong(q, { say: '', keep: true });
      K.settle(wrap, 700); // der Tipp ändert das Layout: ein Nachtippen an derselben Stelle darf nicht auf ein anderes Ziel fallen (kein zweiter Fehler)
      if (n === 1) {
        wrap.classList.add('is-hint'); // Tipp da: die Fertigkeits-Zeile weicht (Platz auf kleinen Bildschirmen)
        fb.set('tip', el('b', 'So geht’s: '), t.tip);
        onFirst();
        return;
      }
      wrap.classList.add('is-hint', 'is-miss');
      onSecond();
      const ans = answerText(t);
      fb.set('miss', el('b', 'Die Lösung: '), ans, ans && t.k !== 'grenz' ? el('br') : null, t.k === 'grenz' ? null : ruleEl(), hasTok && t.ui !== 'blocks' ? roleMap(t) : null);
      weiter();
    }
    /** Satz als Wortkarte (Auswahlaufgaben): markierte Wörter hervorgehoben */
    const sentenceCard = (text, mark, tok) => {
      const card = el('div.sg-card.sg-sentence', { 'data-sentence': '1' });
      if (tok && tok.length && mark && mark.length) {
        tok.forEach((x, i) => {
          card.appendChild(el('span.sg-w' + (mark.includes(i) ? '.is-mark' : ''), dispWord(tok, i)));
          if (i < tok.length - 1) card.appendChild(document.createTextNode(' '));
        });
        card.appendChild(document.createTextNode(text.slice(-1) === '.' || text.slice(-1) === '?' ? text.slice(-1) : ''));
      } else card.textContent = text;
      return card;
    };

    /* --- Bedienung je Art --- */
    if (t.ui === 'blocks') {
      const row = el('div.sg-blocks', { role: 'group', 'aria-label': 'Der Satz, in Bausteine zerlegt' });
      const cs = chunksOf(t.tok);
      const bs = cs.map((c) => {
        const b = btn('.sg-block', el('span.sg-block-w', c.words.join(' ')), () => choose(c.g, b), { 'data-role': c.g });
        row.appendChild(b);
        return b;
      });
      const rights = bs.filter((b) => b.getAttribute('data-role') === t.a);
      rights[0].setAttribute('data-test-correct', '1');
      main.appendChild(row);
      const lock = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); row.classList.toggle('is-locked', !!on); };
      const reveal = () => {
        row.classList.add('is-reveal');
        bs.forEach((b) => {
          const r = b.getAttribute('data-role');
          b.classList.add('r-' + r);
          b.appendChild(el('span.sg-tag', NAME[r] + (r === 'P' ? (bs.filter((x) => x.getAttribute('data-role') === 'P').length > 1 ? (b === bs.filter((x) => x.getAttribute('data-role') === 'P')[0] ? ' (1. Teil)' : ' (2. Teil)') : '') : '')));
          b.classList.remove('is-out');
          b.disabled = true;
        });
        rights.forEach((b) => b.classList.add('is-right'));
      };
      ctx.testSolve(() => rights[0].click());
      const choose = async (role, b) => {
        if (busy || b.disabled || !ctx.active) return;
        busy = true;
        if (G.check(t, role)) {
          lock(true);
          reveal();
          fb.set('ok', 'Richtig! ', ruleEl());
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        b.classList.add('is-out'); b.disabled = true;
        await wrongStep(() => { busy = false; }, () => { reveal(); });
      };
    } else if (t.ui === 'words') {
      const line = el('div.sg-wordrow', { role: 'group', 'aria-label': 'Die Wörter des Satzes' });
      const sel = new Set();
      const ws = t.tok.map((x, i) => {
        const b = btn('.sg-word', dispWord(t.tok, i), () => toggle(i), { 'data-i': String(i), 'aria-pressed': 'false' });
        line.appendChild(b);
        return b;
      });
      main.appendChild(line);
      const go = btn('.sg-go', 'Prüfen', () => { if (!busy && sel.size) submit(); }, { disabled: true, 'data-act': 'done' });
      input.appendChild(go);
      const paint = () => {
        ws.forEach((b, i) => { const on = sel.has(i); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.disabled = busy; });
        go.disabled = busy || sel.size === 0;
      };
      function toggle(i) {
        if (busy || !ctx.active) return;
        if (sel.has(i)) sel.delete(i); else sel.add(i);
        paint();
      }
      const color = () => {
        const cs = chunksOf(t.tok);
        ws.forEach((b, i) => { b.classList.add('r-' + t.tok[i].g); });
        void cs;
        line.classList.add('is-reveal');
      };
      const reveal = () => {
        sel.clear(); t.a.forEach((i) => sel.add(i));
        busy = true; paint();
        color();
        ws.forEach((b, i) => { b.disabled = true; b.classList.toggle('is-right', t.a.includes(i)); });
        go.hidden = true;
      };
      ctx.testSolve(() => {
        if (busy) return;
        sel.clear(); t.a.forEach((i) => sel.add(i));
        paint();
        go.click();
      });
      const submit = async () => {
        busy = true; paint();
        const given = Array.from(sel).sort((a, b) => a - b);
        if (G.check(t, given)) {
          color();
          ws.forEach((b, i) => { b.disabled = true; b.classList.toggle('is-right', t.a.includes(i)); });
          go.hidden = true;
          okText();
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        await wrongStep(() => { busy = false; paint(); }, reveal);
      };
    } else if (t.ui === 'join') {
      const join = t.opts.slice(1).map(() => false); // join[i]: Wort i+1 hängt am Wort davor
      const host = el('div.sg-joinrow', { role: 'group', 'aria-label': 'Die Wörter des Satzes' });
      const note = el('div.sg-note', 'Tippe ein Wort an, um es mit dem Wort davor zu verbinden. Noch einmal tippen löst die Verbindung.');
      main.appendChild(host);
      main.appendChild(note);
      let locked = false, shown = null; // shown: Rollenfarben nach der Antwort
      const go = btn('.sg-go', 'Prüfen', () => { if (!busy) submit(); }, { 'data-act': 'done' });
      input.appendChild(go);
      const paint = () => {
        U.clear(host);
        let grp = null;
        t.opts.forEach((w, i) => {
          if (i === 0 || !join[i - 1]) { grp = el('span.sg-group' + (shown ? '.r-' + shown[i] : '')); host.appendChild(grp); }
          const b = btn('.sg-word' + (i > 0 && join[i - 1] ? '.is-joined' : ''), i === 0 ? cap1(w) : w, () => toggle(i), { 'data-i': String(i), 'aria-label': i === 0 ? w : `${w}, ${join[i - 1] ? 'verbunden mit dem Wort davor' : 'getrennt vom Wort davor'}` });
          b.disabled = locked || busy;
          if (i === 0) b.setAttribute('aria-disabled', 'true');
          grp.appendChild(b);
        });
        go.disabled = locked || busy;
      };
      function toggle(i) {
        if (busy || locked || !ctx.active || i === 0) return;
        join[i - 1] = !join[i - 1];
        paint();
      }
      const roleAt = () => t.tok.map((x) => x.g);
      const reveal = () => {
        t.a.forEach((v, i) => { join[i] = !!v; });
        locked = true; shown = roleAt(); paint();
        host.classList.add('is-reveal');
        go.hidden = true;
      };
      paint();
      ctx.testSolve(() => {
        if (busy || locked) return;
        t.a.forEach((v, i) => { join[i] = !!v; });
        paint();
        go.click();
      });
      const submit = async () => {
        busy = true; paint();
        if (G.check(t, join.slice())) {
          locked = true; shown = roleAt(); busy = false; paint();
          host.classList.add('is-reveal');
          go.hidden = true;
          okText();
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        await wrongStep(() => { busy = false; paint(); }, () => { busy = false; reveal(); });
      };
    } else { // pick: eine Antwort wählen
      if (t.src) {
        main.appendChild(el('div.sg-card.sg-src', el('span.sg-src-l', 'Ausgangssatz:'), el('span.sg-src-s', t.src)));
      } else if (t.k === 'welcher') {
        // die Sätze selbst sind die Antworten
      } else if (hasTok) {
        main.appendChild(sentenceCard(t.full, t.mark, t.tok));
      } else if (t.sentence) {
        main.appendChild(el('div.sg-card.sg-sentence', { 'data-sentence': '1' }, t.sentence));
      }
      const sentenceOpts = ['wahl', 'welcher', 'umform', 'bitte', 'zweck'].includes(t.k);
      const longest = Math.max(...t.opts.map((o) => String(o).length));
      const list = el('div.sg-opts.is-' + t.k + '.n' + t.opts.length + (sentenceOpts ? '.is-sentences' : '') + (longest >= 14 ? '.is-long' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => {
        const kids = t.k === 'zeichen' || t.k === 'ztext' ? [el('span.sg-sign', o), el('span.sg-sign-name', o.split(' ').map((z) => SIGN_NAME[z]).join(', '))] : [String(o)];
        const b = btn('.sg-opt' + (t.k === 'zeichen' || t.k === 'ztext' ? '.is-sign' : ''), kids, () => choose(o, b), { 'data-opt': String(o) });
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
        if (G.check(t, o)) {
          lock(true);
          right.classList.add('is-right');
          okText();
          await ctx.correct(q, { praise: false, say: '' });
          weiter(readMs(t.rule));
          return;
        }
        b.classList.add('is-out'); b.disabled = true;
        await wrongStep(() => { busy = false; }, () => { lock(true); bs.forEach((x) => { x.classList.remove('is-out'); x.disabled = true; }); right.classList.add('is-right'); });
      };
    }
    main.appendChild(fb.el);
    wrap.appendChild(input);
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0; // eine neue Aufgabe beginnt oben, auch wenn die vorige nach unten gescrollt war
    K.settle(wrap); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, { k: t.k, p: t.p, review: !!t.review });
    ctx.track(skill, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'satzwerkstatt',
    area: 'deutsch4',
    title: 'Satz-Werkstatt',
    icon: '🧱',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: G.ids,
    parent: {
      skill: 'Sätze untersuchen: Satzarten und Satzschlusszeichen, Umstellprobe, Satzglieder (Subjekt, Prädikat, Dativobjekt, Akkusativobjekt, Orts- und Zeitangaben), die Fragen nach den Satzgliedern',
      goal: 'Sicherer Umgang mit Sätzen nach dem LehrplanPLUS Bayern (Jahrgangsstufe 3/4, Sprache und Sprachgebrauch untersuchen): Das Kind erkennt Aussage-, Frage- und Aufforderungssätze und setzt das passende Satzzeichen, formt Sätze um und unterscheidet eine höfliche Bitte von einer echten Frage, findet mit der Umstellprobe heraus, welche Wörter zusammen ein Satzglied bilden, und bestimmt Subjekt (Satzgegenstand), Prädikat (Satzaussage, auch zweiteilig: „hat … gespielt“, „wird … turnen“, „räumt … auf“), Dativobjekt (Wem-Ergänzung, 3. Fall), Akkusativobjekt (Wen-oder-was-Ergänzung, 4. Fall) sowie Orts- und Zeitangaben. Dazu gehören die Fragen „Wer oder was?“, „Wem?“, „Wen oder was?“, „Wo?“ und „Wann?“. Alle Sätze entstehen aus handgeschriebenen Bausteinen nach festen Regeln; jede Aufgabe hat genau eine richtige Antwort, die eine unabhängige Prüfung aus dem fertigen Satz noch einmal nachrechnet (Fall, Zahl, Verbform, Wortstellung, mögliche Umstellungen). Sätze mit mehrdeutiger Rollenverteilung („Die Mutter ruft die Lehrerin“) werden nie gestellt. Das Spiel passt sich je Fertigkeit automatisch an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal. Nach dem ersten Fehler gibt es einen Tipp, der die Lösung nicht verrät. Nicht vorkommen: Genitiv- und Präpositionalobjekt, Adverbiale der Art und Weise und des Grundes, Prädikativ (sein/werden/bleiben), Nebensätze und der Ausrufesatz.',
      levels: [
        'Stufe 1: kurze Sätze, Subjekt und Prädikat antippen, Akkusativobjekt, Orts- und Zeitangaben erkennen (das Subjekt steht vorn); Satzzeichen wählen; Anzahl der Satzglieder',
        'Stufe 2: Frage- und Aufforderungssätze, dazu Orts- und Zeitangaben und die Frage nach dem Satzglied („Wen oder was?“); richtig umgestellte Sätze erkennen',
        'Stufe 3: Dativ- und Akkusativobjekte, Mehrzahl und Adjektive im Satz; Satzart bestimmen; Welche Wörter lassen sich zusammen an den Satzanfang stellen?',
        'Stufe 4: längere Sätze mit mehreren Angaben, das Satzglied benennen; Satzglieder selbst abgrenzen (Wörter verbinden); Satzart ohne Satzzeichen erkennen, auch Fragen ohne Fragewort („Trainiert Mia heute?“)',
        'Stufe 5: einzelne Wörter eines Satzglieds antippen; zweiteiliges Prädikat („hat … gespielt“, „kann … gewinnen“); Sätze umformen; höfliche Bitte oder echte Frage; Sätze mit Angabe oder Objekt vorn',
        'Stufe 6: Objekte und Angaben vorn („Den Ball wirft Max“), Pronomen als Subjekt (er, wir, ihr), trennbare Verben („räumt … auf“), aus einem Befehl eine höfliche Bitte machen; Satzglieder in längeren Sätzen',
        'Stufe 7: Pronomen und Namen als Objekt (mich, dir, ihm), alle Zeitformen, das zweiteilige Prädikat als ein Satzglied zählen; Fragen nach dem Prädikat („Was tut …?“); Satzzeichen in einem kurzen Text',
        'Stufe 8: lange Sätze mit allen Satzgliedern, Objekte vorn, Prädikat in zwei Teilen und mehrere Angaben; Satzzeichen in Texten mit vier Sätzen; Satzglieder in Sätzen mit mehreren Möglichkeiten sicher abgrenzen'
      ],
      tip: 'Lassen Sie Ihr Kind die Umstellprobe laut machen: Welche Wörter wandern immer zusammen? Sie bilden ein Satzglied. Das Prädikat (Satzaussage) steht im Aussagesatz immer an zweiter Stelle und sagt, was jemand tut; hat es zwei Teile, steht der zweite am Satzende und gehört dazu. Das Subjekt (Satzgegenstand) findet man mit „Wer oder was?“, das Dativobjekt mit „Wem?“, das Akkusativobjekt mit „Wen oder was?“, die Ortsangabe mit „Wo?“ und die Zeitangabe mit „Wann?“. Bei der Frage nach dem Subjekt hilft die Verbform: „Wer singt?“ steht immer in der Einzahl, auch wenn mehrere singen. Die farbigen Bausteine zeigen am Ende jeder Aufgabe, welche Wörter zusammengehören.',
    },
    task,
  });
})();
