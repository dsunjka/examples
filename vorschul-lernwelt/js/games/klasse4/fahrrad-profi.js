/* ==========================================================================
   Spiel „Fahrrad-Profi“ 🚲 (Heimat- und Sachunterricht 3/4, Insel „Forscher-Labor“): Verkehrs- und Mobilitätserziehung, Radfahrausbildung Klasse 4 (Bayern).
   Die THEORIE als Spiel, das Radfahren selbst lernt man auf dem Rad mit Lehrkraft und Polizei.

   Sechs Fertigkeiten mit je acht Stufen (js/games/klasse4/rad-tasks.js, Daten in rad-daten.js, Bilder in rad-svg.js, Vorfahrts-Löser in rad-solver.js):
     Verkehrszeichen, Vorfahrt (Kreuzungsszenen), Abbiegen, verkehrssicheres Rad, Regeln, Fahrradprüfung „Ernstfall“.
   Eingabe nur per Fingertipp: Antwort wählen, in der Kreuzungsszene das Fahrzeug antippen (große unsichtbare Tippfläche) ODER den Buchstaben darunter antippen
   (die Buchstaben-Knöpfe sind immer da, mindestens 48 px hoch, und ersetzen auf kleinen Bildschirmen das Zielen), bei der Reihenfolge nacheinander antippen.
   Didaktik wie in den anderen Klasse-4-Spielen: nach dem ersten Fehler ein Tipp (verrät die Lösung nicht), nach dem zweiten die Lösung mit Merksatz.
   Kein Zeitdruck, nichts blinkt, kein Zoomen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const A = K.rad;

  K.registerSkills('fahrrad-profi', A.SKILLS);

  const SVGNS = 'http://www.w3.org/2000/svg';
  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const sig = (t) => t.q + '|' + t.k + '|' + JSON.stringify(t.p);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 14) recent.shift();
    return t;
  }
  const spoken = (s) => String(s).replace(/\b(\d+),(\d) Meter/g, '$1 Komma $2 Meter').replace(/\bkm\/h\b/g, 'Kilometer pro Stunde').replace(/\bZeichen (\d+)\.1\b/g, 'Zeichen $1 Punkt 1');

  /* ======================================================================= Auswahl der Fertigkeit */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.fr-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Der Fahrrad-Profi wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      A.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was möchtest du trainieren?'));
      box.appendChild(mix);
      box.appendChild(grid);
      box.appendChild(el('p.fr-source', 'Hier übst du die Theorie. Radfahren lernst du auf dem Rad, mit deiner Lehrerin oder deinem Lehrer und der Polizei. Alle Regeln sind in zwei unabhängigen Quellen belegt (StVO, StVZO, ADAC, Verkehrswacht, Polizei, Kultusministerium); alle Bilder sind selbst gezeichnet.'));
      ctx.stage.classList.add('scroll');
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
  const btn = (cls, kids, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), kids);
  const svgNode = (markup) => A.mount(markup);

  /* ======================================================================= eine Aufgabe */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(A.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t0 = null;
    if (due) {
      try { t0 = A.build(skill, due.k, due.p); t0.review = true; } catch (e) { t0 = null; }
      if (t0 && R.recent.slice(-3).includes(sig(t0))) t0 = null;
      if (t0) R.recent.push(sig(t0));
    }
    if (!t0) t0 = fresh(() => A.gen(skill, K.level(skill)), R.recent, 4);
    const def = A.byId(skill);
    const lvBefore = K.level(skill);
    const T = t0;

    const wrap = el('div.fr-wrap.is-' + (T.ui === 'choice' ? (T.optSigns ? 'signs' : 'text') : 'scene') + (T.fig && T.fig.k === 'scene' ? '.has-scene' : ''));
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      T.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const q = el('div.k4-q.fr-q' + (T.q.length > 100 ? '.is-xlong' : T.q.length > 65 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, T.q);
    const qHost = el('div.fr-qhost', q);
    const figHost = el('div.fr-fig');
    const input = el('div.fr-in');
    const fb = feedback(wrap);
    const left = el('div.fr-left', chip, qHost, fb.el, input);
    ctx.stage.classList.add('scroll');
    wrap.appendChild(left);
    wrap.appendChild(figHost);
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0;
    ctx.instruct(spoken(T.q));

    let busy = false, resolveTask;
    const finished = new Promise((r) => { resolveTask = r; });

    /* ---- Bild ---- */
    let sceneSvg = null;
    if (T.fig) {
      const node = svgNode(A.picSvg(T.fig));
      node.classList.add('fr-figsvg');
      figHost.appendChild(node);
      if (T.fig.k === 'scene') sceneSvg = node;
      if (T.fig.k === 'sign') node.classList.add('is-bigsign');
    } else figHost.classList.add('is-empty');

    /* ---- Eingabe ---- */
    const view = { lock() {}, reveal() {}, solve() {}, markWrong() {} };
    const tagOf = (id) => (sceneSvg ? sceneSvg.querySelector(`.fr-tag[data-tag="${id}"]`) : null);
    const letterName = (id) => (T.fig && T.fig.scene ? (T.fig.scene.ped && T.fig.scene.ped.id === id ? `Fußgänger ${id}` : A.nameOf(T.fig.scene.veh.find((v) => v.id === id))) : id);

    if (T.ui === 'choice') {
      const list = el('div.fr-opts' + (T.optSigns ? '.is-signs' : T.letters ? '.is-letters' : ''), { role: 'group', 'aria-label': 'Antworten' });
      const bs = T.opts.map((o, i) => {
        const b = T.optSigns
          ? btn('.fr-opt.is-sign', svgNode(A.signSvg(o, 'fr-optsign')), () => pickOpt(o, b), { 'data-opt': o, 'aria-label': 'Antwort ' + (i + 1) })
          : btn('.fr-opt', T.letters ? el('span.fr-letter', o) : o, () => pickOpt(o, b), Object.assign({ 'data-opt': o }, T.letters ? { 'aria-label': 'Antwort ' + o } : {}));
        list.appendChild(b);
        return b;
      });
      const right = bs[T.opts.indexOf(T.a)];
      right.setAttribute('data-test-correct', '1');
      input.appendChild(list);
      const pickOpt = (o, b) => { if (busy || b.disabled) return; if (o !== T.a) { b.classList.add('is-out'); b.disabled = true; } submit(o); };
      view.lock = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
      view.reveal = () => { bs.forEach((b) => { b.classList.remove('is-out'); b.disabled = true; }); right.classList.add('is-right'); };
      view.solve = () => right.click();
    } else {
      /* Kreuzungsszene: Fahrzeuge antippen oder Buchstaben-Knöpfe */
      const ids = T.opts;
      const picked = []; // Reihenfolge (nur bei order)
      const letters = el('div.fr-letters', { role: 'group', 'aria-label': T.ui === 'order' ? 'Reihenfolge antippen' : 'Fahrzeug wählen' });
      const bmap = {};
      ids.forEach((id) => {
        const b = btn('.fr-letterbtn', [el('span.fr-letterbtn-t', id), T.ui === 'order' ? el('i.fr-num') : null], () => choose(id), { 'data-pick': id, 'aria-label': letterName(id) });
        letters.appendChild(b);
        bmap[id] = b;
      });
      input.appendChild(letters);
      const mark = () => {
        Object.keys(bmap).forEach((id) => bmap[id].removeAttribute('data-test-correct'));
        const nxt = T.ui === 'order' ? T.a[picked.length] : T.a;
        if (nxt && bmap[nxt]) bmap[nxt].setAttribute('data-test-correct', '1');
      };
      mark();
      const num = (id, n) => {
        const b = bmap[id];
        b.classList.add('is-picked');
        b.querySelector('.fr-num').textContent = String(n);
        const tg = tagOf(id);
        if (tg) {
          tg.classList.add('is-picked');
          const c = tg.querySelector('circle');
          const t = document.createElementNS(SVGNS, 'text');
          t.setAttribute('x', String(+c.getAttribute('cx') + 15)); t.setAttribute('y', String(+c.getAttribute('cy') - 11));
          t.setAttribute('class', 'fr-tagnum'); t.setAttribute('text-anchor', 'middle');
          t.textContent = String(n);
          tg.appendChild(t);
        }
      };
      let locked = false;
      function choose(id) {
        if (busy || locked || !ctx.active) return;
        if (T.ui === 'first') {
          if (id === T.a) { bmap[id].classList.add('is-right'); const tg = tagOf(id); if (tg) tg.classList.add('is-right'); submit(id); return; }
          bmap[id].classList.add('is-out'); bmap[id].disabled = true;
          const tg = tagOf(id); if (tg) tg.classList.add('is-out');
          submit(id);
          return;
        }
        // order
        if (picked.indexOf(id) >= 0) return;
        if (id !== T.a[picked.length]) {
          bmap[id].classList.add('is-out');
          const tg = tagOf(id); if (tg) tg.classList.add('is-out');
          ctx.timeout(() => { bmap[id].classList.remove('is-out'); const t2 = tagOf(id); if (t2) t2.classList.remove('is-out'); }, 700);
          submit(null);
          return;
        }
        picked.push(id);
        num(id, picked.length);
        mark();
        if (picked.length === T.a.length) submit(T.a);
      }
      if (sceneSvg) {
        sceneSvg.classList.add('is-tappable');
        sceneSvg.addEventListener('click', (e) => {
          const h = e.target && e.target.closest ? e.target.closest('[data-pick]') : null;
          if (h && h.getAttribute('data-pick') && bmap[h.getAttribute('data-pick')]) choose(h.getAttribute('data-pick'));
        });
      }
      view.lock = (on) => { locked = !!on; Object.keys(bmap).forEach((id) => { if (!bmap[id].classList.contains('is-out')) bmap[id].disabled = !!on; }); letters.classList.toggle('is-locked', !!on); if (sceneSvg) sceneSvg.classList.toggle('is-locked', !!on); };
      view.reveal = () => {
        if (T.ui === 'first') { bmap[T.a].classList.remove('is-out'); bmap[T.a].classList.add('is-right'); const tg = tagOf(T.a); if (tg) { tg.classList.remove('is-out'); tg.classList.add('is-right'); } return; }
        T.a.split('').forEach((id, i) => { if (picked.indexOf(id) < 0) num(id, i + 1); });
        Object.keys(bmap).forEach((id) => bmap[id].classList.remove('is-out'));
      };
      view.solve = () => {
        if (T.ui === 'first') choose(T.a);
        else { while (picked.length < T.a.length) choose(T.a[picked.length]); }
      };
      view.nextPick = () => (T.ui === 'order' ? T.a[picked.length] : T.a);
    }
    ctx.testSolve(() => view.solve());
    K.settle(wrap); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    async function submit(given) {
      if (busy || !ctx.active) return;
      busy = true;
      const ok = given !== null && A.check(T, given);
      if (ok) {
        view.lock(true);
        fb.set('ok', 'Richtig!');
        await ctx.correct(q, { praise: false, say: '' });
        resolveTask();
        return;
      }
      const n = await ctx.wrong(q, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint');
        fb.set('tip', el('b', 'So geht’s: '), T.tip);
        ctx.timeout(() => { busy = false; }, 500);
        return;
      }
      view.lock(true);
      wrap.classList.add('is-hint', 'is-miss');
      view.reveal();
      fb.set('miss', el('b', 'Die Lösung: '), T.an, el('br'), T.why);
      const next = el('button.k4-next', { type: 'button', on: { click: () => resolveTask() } }, 'Weiter');
      input.appendChild(next);
      ctx.testSolve(() => next.click());
      ctx.markTest(next);
      next.focus({ preventScroll: true });
    }

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, { k: t0.k, p: t0.p, review: !!t0.review });
    ctx.track(skill, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'fahrrad-profi',
    area: 'sach4',
    title: 'Fahrrad-Profi',
    icon: '🚲',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: A.ids,
    parent: {
      skill: 'Verkehrs- und Mobilitätserziehung, Radfahrausbildung Klasse 4: Verkehrszeichen, Vorfahrt an Kreuzungen, Abbiegen, das verkehrssichere Fahrrad, Verhaltensregeln und die Fahrradprüfung (Theorie)',
      goal: 'Vorbereitung auf die Radfahrausbildung nach dem LehrplanPLUS Bayern (Heimat- und Sachunterricht 3/4, Mobilität; Bekanntmachung „Radfahrausbildung in der Grundschule“): Das Kind erkennt und benennt Verkehrszeichen, wendet rechts vor links, die Zeichen 205, 206 und 306 und Ampeln an, kennt Rückschau, Handzeichen, Einordnen und indirektes Linksabbiegen, weiß, was ein verkehrssicheres Fahrrad nach der StVZO braucht, und entscheidet in Straßenbildern wie in der Radfahrprüfung. Dieses Spiel übt nur die Theorie; das Fahren üben Sie mit Ihrem Kind auf dem Rad, mit der Schule und der Verkehrswacht. Alle Regeln sind in zwei unabhängigen Quellen belegt (StVO, StVZO, ADAC, Verkehrswacht, Polizei). Der Helm wird für Kinder empfohlen, ist aber keine Pflicht.',
      levels: [
        'Stufe 1: sehr bekannte Verkehrszeichen benennen; rechts vor links mit zwei Fahrzeugen; Umsehen und Handzeichen; Was fehlt am Rad (Licht, Klingel); einfache Regeln; Ampel und Zebrastreifen',
        'Stufe 2: mehr Zeichen benennen und finden; Einmündung mit „Vorfahrt gewähren“; Bremsen, Klingel und Lichtfarben; Gehweg und Rücksicht; einfache Kreuzungen im Ernstfall',
        'Stufe 3: Gruppen der Zeichen (Gefahr-, Vorschrift-, Richtzeichen); Schilder und Abbiegen; Rechtsabbiegen und Fußgänger; Pedale und Reflektoren; Ampel, Helm, Zebrastreifen',
        'Stufe 4: Bedeutung der Zeichen; rechts vor links mit drei Fahrzeugen; Linksabbiegen und Gegenverkehr; Wann das Licht an sein muss; verkehrsberuhigte Bereiche; Lkw, Autotür und Kreuzungen',
        'Stufe 5: Bedeutung und verwechselbare Zeichen; Kreuzungen mit drei Fahrzeugen und Schildern; Fußgänger und andere Fahrzeuge beim Abbiegen; Abstand und Nebeneinanderfahren',
        'Stufe 6: seltenere Zeichen für Radfahrer; die Reihenfolge bei drei Fahrzeugen; zwei fehlende Teile am Rad; Vorfahrtszeichen und toter Winkel; Abbiegen im Ernstfall',
        'Stufe 7: Rad- und Fußwege unterscheiden; Ampeln und Entgegenkommende; Abbiegen mit Fußgängern und Fahrzeugen; seitliche Sichtbarkeit und Akkulicht; Altersgrenzen genau',
        'Stufe 8: alle Zeichen sicher auseinanderhalten; vier Fahrzeuge und Ampeln; Linksabbiegen in schwierigen Lagen; zwei fehlende Teile; Regeln kombinieren; Prüfung wie im echten Verkehr',
      ],
      tip: 'Gehen Sie mit Ihrem Kind die Schulwegstrecke ab und lassen Sie es die Zeichen, Kreuzungen und Vorfahrtsregeln erklären. Üben Sie das Umsehen (Schulterblick) und das Handzeichen beim Radfahren auf einem ruhigen Platz. Ab dem 10. Geburtstag fährt Ihr Kind nicht mehr auf dem Gehweg, sondern auf Radweg oder Fahrbahn. Der Fahrradhelm ist keine Pflicht, wird aber für Kinder dringend empfohlen; tragen Sie als Vorbild auch selbst einen. Kontrollieren Sie gemeinsam Bremsen, Klingel und Licht.',
    },
    task,
  });
})();
