/* ==========================================================================
   Wort-Einführung in sprache2 (buchstaben, erstes-lesen, gegensaetze, oberbegriffe), mit &words=1.
   Je Spiel/Stufe: die Einführung läuft vor der Frage, ganzer Satz („Das ist …“ bzw. der Satz zum Bild
   bei den Eigenschaftswörtern), genau einmal je Wort, gemerkt genau diese Wörter, höchstens 3 neue vor
   der ersten Frage, Aufgabenzähler/Sterne unberührt. erstes-lesen: das geschriebene Zielwort wird nicht
   vorgelesen, die Bilder werden VOR dem Lesewort vorgestellt.
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

// [Spiel, Stufe, Klasse der ersten Frage-Bühne, Satzmuster der Einführung]
const RUNS = [
  ['buchstaben', 1, '.abc-prompt', 'noun'],
  ['buchstaben', 4, '.abc-prompt', 'noun'],
  ['erstes-lesen', 1, '.lesen-card', 'noun'],
  ['erstes-lesen', 3, '.lesen-card', 'noun'],
  ['oberbegriffe', 1, '.sort-l1-card', 'noun'],
  ['oberbegriffe', 2, '.sort-pile', 'noun'],
  ['oberbegriffe', 3, '.sort-pile', 'noun'],
  ['oberbegriffe', 4, '.sort-trio-card', 'noun'],
  ['gegensaetze', 1, '.gg-card', 'adj'],
  ['gegensaetze', 2, '.gg-card', 'adj'],
  ['gegensaetze', 4, '.gg-sentence', 'adj'],
];

module.exports = async function vocabSprache2(env, { boot }) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Wort-Einführung sprache2: ' + name, ok, reason));
  const errs = [];
  const page = await boot(env, { url: env.url('/index.html?test&words=1') });
  page.on('pageerror', (e) => errs.push(String(e)));
  for (const [id, level, stageSel, kind] of RUNS) {
    const r = await page.evaluate(async ({ id, level, stageSel }) => {
      const E = LT.engine, P = LT.progress, o = {};
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      E.stop(); await sleep(150);
      P.reset();
      const said = [];
      const onStart = (t) => said.push(t);
      LT.speech.on('start', onStart);
      // Reihenfolge der Bühnen: Einführungsszenen und erste Frage-Bühne
      const scenes = [];
      let scenesBeforeStage = null;
      let stageSeen = false;
      const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
        if (!n.classList) return;
        if (n.classList.contains('vocab-intro')) {
          scenes.push(n.getAttribute('data-vocab'));
          if (stageSeen && P.game(id).tasks === 0) o.lateScene = true; // Szene NACH der Frage-Bühne der ersten Aufgabe
          if (!n.querySelector('.big-emoji, .gg-tilepic, .emoji')) o.noPic = true;
          if (/[A-Za-zÄÖÜäöü]{2,}/.test((n.textContent || '').trim())) o.hasText = (n.textContent || '').trim(); // Nichtleser: kein Textlabel
        }
        if (!stageSeen && n.matches(stageSel)) { stageSeen = true; scenesBeforeStage = scenes.length; }
      })));
      mo.observe(document.body, { subtree: true, childList: true });
      LT.test.start(id, level);
      const t0 = performance.now();
      let ended = false;
      while (performance.now() - t0 < 40000) {
        const st = LT.test.state();
        if (st.ended) { ended = true; break; }
        if (st.hasMark) { const c = document.querySelector('[data-test-correct]'); if (c) c.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
        else if (st.hasSolver) LT.test.solve();
        await sleep(20);
      }
      mo.disconnect();
      LT.speech.off && LT.speech.off('start', onStart);
      document.querySelectorAll('.overlay').forEach((x) => x.remove());
      o.ended = ended;
      o.scenes = scenes;
      o.before = scenesBeforeStage;
      o.met = Object.keys(P.vocab());
      o.tasks = P.game(id).tasks;
      o.rounds = LT.games[id].rounds;
      o.stars = P.profile.stars;
      o.said = said.slice(0, 40);
      o.left = document.querySelectorAll('.vocab-intro').length;
      o.nounSaid = said.filter((t) => /^Das (ist (der|die|das)|sind) \S+\.$/.test(t));
      E.stop(); await sleep(100);
      return o;
    }, { id, level, stageSel });
    const tag = `${id} Stufe ${level}`;
    const uniq = new Set(r.scenes).size === r.scenes.length;
    const metOk = r.met.length === r.scenes.length && r.scenes.every((w) => r.met.includes(w.toLowerCase()));
    add(`${tag}: Einführung läuft, vor der ersten Frage, je Wort genau einmal, gemerkt`, r.ended && r.scenes.length > 0 && r.before != null && r.before >= 1 && r.before <= r.scenes.length && !r.lateScene && uniq && metOk, JSON.stringify({ ended: r.ended, scenes: r.scenes, before: r.before, late: r.lateScene, met: r.met }));
    add(`${tag}: höchstens 3 neue Wörter vor der ersten Frage, kein Text im Bild, Bühne danach leer`, r.before != null && r.before <= 3 && !r.hasText && !r.noPic && r.left === 0, JSON.stringify({ before: r.before, hasText: r.hasText, noPic: r.noPic, left: r.left }));
    add(`${tag}: Aufgabenzähler/Sterne unberührt (alle Aufgaben, Einführung zählt nicht)`, r.tasks === r.rounds, JSON.stringify([r.tasks, r.rounds, r.stars]));
    if (kind === 'noun') {
      const sentenceWords = r.nounSaid.map((t) => t.replace(/^Das (?:ist (?:der|die|das)|sind) /, '').replace(/\.$/, '').toLowerCase());
      add(`${tag}: ctx.say mit ganzem Satz „Das ist …“, einmal je Wort`, r.nounSaid.length > 0 && new Set(r.nounSaid).size === r.nounSaid.length && r.scenes.every((w) => sentenceWords.includes(w.toLowerCase())), JSON.stringify([r.nounSaid, r.scenes]));
    } else {
      add(`${tag}: Eigenschaftswort mit ganzem Satz zum Bild (z. B. „Das Feuer ist heiß.“), je Pol einmal`, r.scenes.length > 0 && r.said.some((t) => /^(Der|Die|Das|Dieses|Psst!) .* ist \S+\.$/.test(t)), JSON.stringify([r.scenes, r.said.slice(0, 6)]));
    }
    if (id === 'erstes-lesen') {
      // das Lesewort wird nicht vorgelesen: während der Einführung nur „Das ist …“-Sätze
      const i0 = r.said.findIndex((t) => /^Das (ist|sind) /.test(t));
      const block = i0 < 0 ? [] : r.said.slice(i0, i0 + r.before);
      const next = i0 < 0 ? '' : r.said[i0 + r.before] || '';
      add(`${tag}: nur Bildnamen („Das ist …“) vor dem Lesewort, danach erst die Aufgabe`, block.length === r.before && block.every((t) => /^Das (ist|sind) /.test(t)) && !/^Das (ist|sind) /.test(next), JSON.stringify([i0, r.before, r.said.slice(0, 6)]));
    }
  }
  // Satzlisten für die Aufnahme
  const t = await page.evaluate(() => {
    const has = (id, s) => LT.games[id].speechTexts().includes(s);
    return {
      herz: has('buchstaben', 'Das ist das Herz.'), maus: has('buchstaben', 'Das ist die Maus.'),
      mama: has('erstes-lesen', 'Das ist die Mama.'), tor: has('erstes-lesen', 'Das ist das Tor.'),
      apfel: has('oberbegriffe', 'Das ist der Apfel.'),
      feuer: has('gegensaetze', 'Das Feuer ist heiß.'), kind: has('gegensaetze', 'Dieses Kind ist traurig.'), baum: has('gegensaetze', 'Der Baum ist klein.'),
    };
  });
  add('Sprechsätze der Einführung stehen in speechTexts (Herz, Maus, Mama, Tor, Apfel, Eigenschaftssätze)', Object.values(t).every(Boolean), JSON.stringify(t));
  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
