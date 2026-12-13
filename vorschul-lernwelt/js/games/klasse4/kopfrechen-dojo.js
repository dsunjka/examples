/* ==========================================================================
   Spiel „Kopfrechen-Dojo“ 🥋 (Mathe-Arena, Klasse 4) – Pilot der Klasse-4-Spiele.

   Das Kind tippt Ergebnisse auf dem Zahlenblock. Acht Fertigkeiten (Einmaleins, Teilen, Teilen mit Rest,
   Rechentricks, Runden/Überschlag, Stellenwerte, Zahlenraum bis 1 Million, Plus/Minus im Kopf), jede mit
   acht Stufen (js/games/klasse4/dojo-tasks.js). Die Schwierigkeit passt sich je Fertigkeit automatisch an
   (LT.k4: schneller Start, danach +1 nach 3 richtigen, −1 nach 2 falschen in Folge); Fehlaufgaben kommen
   „morgen“ wieder. Eine Runde hat 8 Aufgaben; zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.

   Didaktik: kurze, ruhige Aufgaben; nach dem ersten Fehler ein knapper Tipp „So geht’s“ (kein Vortrag) und ein
   zweiter Versuch, nach dem zweiten Fehler wird die Lösung gezeigt und weitergegangen.
   Lerninhalt (ctx.track) ist die Fertigkeit, nicht die einzelne Aufgabe (der Elternbereich zeigt Fertigkeiten).
   Vorlesen: nur auf Tipp (Flo/🔊 liest die Aufgabe mit der Stimme des Geräts), keine Aufnahmen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const D = K.dojo;

  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };

  /** Lesbare Frage für Vorlesen („mal“, „geteilt durch“, „minus“). */
  const spoken = (t) => String(t.q)
    .replace(/ · /g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/ − /g, ' minus ').replace(/−/g, 'minus ')
    .replace(/□/g, 'wie viel').replace(/≈/g, 'ungefähr').replace(/\./g, '');

  /** Auswahl der Fertigkeit (Teil der ersten Aufgabe). Löst mit der Fertigkeits-ID oder null (gemischt) auf. */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Das Dojo wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      D.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was möchtest du trainieren?'));
      box.appendChild(mix);
      box.appendChild(grid);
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

  /** Fragetext als Knoten: lange Zahlwörter („neunhundertneunundneunzigtausend…“) bekommen Trennstellen (<wbr>) nach „hundert“, „tausend“ und „…und“,
      damit sie nicht mitten im Wort umbrechen. Der Text bleibt unverändert (textContent). */
  function breakable(text) {
    const kids = [];
    String(text).split(/(\s+)/).forEach((w) => {
      if (w.length < 14 || !/^[a-zäöüß]+$/i.test(w)) { kids.push(document.createTextNode(w)); return; }
      const parts = w.replace(/(hundert|tausend)(?=[a-zäöüß])/gi, '$1|').replace(/((?:ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)und)(?=[a-zäöüß])/gi, '$1|').split('|');
      parts.forEach((part, i) => { if (i) kids.push(document.createElement('wbr')); kids.push(document.createTextNode(part)); });
    });
    return kids;
  }

  const answerText = (t) => (Array.isArray(t.a) ? `${K.fmt(t.a[0])} R ${K.fmt(t.a[1])}` : K.fmt(t.a)); // „10 R 1“ wie im Schulbuch

  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const ids = D.ids;
    const skill = R.skill || K.pick(ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t = null;
    if (due) {
      try { t = D.build(skill, due.k, due.p); t.review = true; } catch (e) { t = null; }
      if (t && R.recent.slice(-3).includes(t.q)) t = null; // nicht direkt nach derselben Frage
      if (t) R.recent.push(t.q);
    }
    if (!t) t = K.fresh(() => D.gen(skill, K.level(skill)), R.recent, 3);
    const def = D.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.k4-dojo');
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const q = el('div.k4-q' + (t.q.length > 46 ? '.is-xlong' : t.q.length > 26 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, ...breakable(t.q));
    ctx.stage.classList.add('scroll'); // lange Fragen und Tipps: der Rahmen scrollt, nichts wird oben oder unten abgeschnitten
    const fb = feedback(wrap);
    const left = el('div.k4-left', chip, q, fb.el);
    const nums = Array.isArray(t.a);
    const pad = K.keypad({ fields: nums ? ['Ergebnis', 'Rest'] : [''], onSubmit: (vals) => submit(vals) });
    ctx.onCleanup(() => pad.destroy());
    wrap.appendChild(left);
    wrap.appendChild(pad.el);
    ctx.stage.appendChild(wrap);
    ctx.instruct(spoken(t));
    ctx.testSolve(() => { (nums ? t.a : [t.a]).forEach((x, i) => pad.set(i, String(x))); pad.press('ok'); });

    let busy = false;
    let resolveTask;
    const finished = new Promise((r) => { resolveTask = r; });

    async function submit(vals) {
      if (busy || !ctx.active) return;
      busy = true;
      const given = vals.map((v) => Number(v));
      const ok = D.check(t, given);
      if (ok) {
        pad.lock(true);
        fb.set('ok', 'Richtig!');
        await ctx.correct(q, { praise: false, say: '' });
        resolveTask();
        return;
      }
      const n = await ctx.wrong(q, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint'); // Tipp da: die Fertigkeits-Zeile weicht (Platz auf kleinen Bildschirmen)
        fb.set('tip', el('b', 'So geht’s: '), t.tip);
        pad.clear();
        busy = false;
        return;
      }
      pad.lock(true);
      wrap.classList.add('is-hint', 'is-miss'); // Lösung gezeigt: der Zahlenblock weicht, „Weiter“ steht an seiner Stelle
      fb.set('miss', el('b', 'Die Lösung: '), answerText(t), el('br'), t.tip);
      const next = el('button.k4-next', { type: 'button', on: { click: () => resolveTask() } }, 'Weiter');
      wrap.appendChild(next);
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
    id: 'kopfrechen-dojo',
    area: 'mathe4',
    title: 'Kopfrechen-Dojo',
    icon: '🥋',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: D.ids,
    parent: {
      skill: 'Kopfrechnen: Einmaleins, Teilen, Rechentricks, Runden, Stellenwerte, Zahlenraum bis 1 Million',
      goal: 'Sicheres, schnelles Rechnen im Kopf nach dem LehrplanPLUS Bayern (Jahrgangsstufe 4). Das Dojo passt die Schwierigkeit je Fertigkeit automatisch an das Können Ihres Kindes an: nach drei richtigen Aufgaben in Folge wird es schwerer (am Anfang schneller), nach zwei falschen leichter. Fehlaufgaben kommen am nächsten Tag noch einmal.',
      levels: [
        'Stufe 1: Reihen 2, 5, 10; Zehner; kleine Zahlen',
        'Stufe 2: Reihen 3 und 4; Teilen durch 3, 4 und 6',
        'Stufe 3: das ganze Einmaleins und Teilen mit Rest bis 60',
        'Stufe 4: Umkehraufgaben; Rechentricks mit Klammern; Rest bis 100',
        'Stufe 5: Zehner- und Hunderter-Aufgaben; Verteilen; Überschlag',
        'Stufe 6: Malnehmen und Teilen mit Hundertern; Plus/Minus bis 10 000',
        'Stufe 7: zweistellig mal einstellig; vierstellig geteilt; Zahlen bis 999 999',
        'Stufe 8: dreistellig mal einstellig; Überschlag großer Zahlen; Plus/Minus bis zur Million',
      ],
      tip: 'Zehn ruhige Minuten am Tag helfen mehr als eine Stunde am Wochenende. Lassen Sie Ihr Kind erklären, wie es gerechnet hat („Wie hast du das gemacht?“). Rechentricks wie „7 · 19 = 7 · 20 − 7“ lohnen sich auch im Alltag (Einkauf, Kochen).',
    },
    task,
  });
})();
