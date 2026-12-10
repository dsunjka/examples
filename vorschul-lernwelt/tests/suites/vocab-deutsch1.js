/* ==========================================================================
   Wort-Einführung in deutsch1 (blitzwoerter, hoerkoenig, lesedetektiv, satzbaumeister, schreibwerkstatt,
   silbenlesen, wortarten), mit &words=1.
   Je Spiel/Stufe: die Einführung läuft VOR allem anderen Sprechen der Aufgabe (auch vor der Stufenansage),
   ganzer Satz „Das ist …“, genau einmal je Wort, gemerkt genau diese Wörter, höchstens 3 neue vor der
   ersten Frage, kein Text/Schriftbild in der Einführungsszene (Nichtleser; das Lesewort wird nie gelöst),
   die Sätze stehen in speechTexts, Aufgabenzähler/Sterne unberührt.
   Zufallsauswahl: Spiele, in denen nicht jede Aufgabe ein einführbares Wort hat, werden bis zu 3-mal gestartet.
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

// mixed: nicht jede Aufgabe hat eine Einführung (z. B. Namenwörter finden/sortieren) – dann steht sie nicht am Anfang
const MIXED = ['blitzwoerter 4', 'satzbaumeister 1', 'satzbaumeister 4', 'wortarten 2'];
const RUNS = [
  ['blitzwoerter', 4], ['hoerkoenig', 1], ['hoerkoenig', 2], ['hoerkoenig', 3], ['hoerkoenig', 4],
  ['lesedetektiv', 1], ['lesedetektiv', 6], ['satzbaumeister', 1], ['satzbaumeister', 4],
  ['schreibwerkstatt', 1], ['schreibwerkstatt', 4], ['silbenlesen', 1], ['silbenlesen', 4],
  ['wortarten', 2], ['wortarten', 5],
];

module.exports = async function vocabDeutsch1(env, { boot }) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Wort-Einführung deutsch1: ' + name, ok, reason));
  const errs = [];
  const page = await boot(env, { url: env.url('/index.html?test&words=1') });
  page.on('pageerror', (e) => errs.push(String(e)));
  for (const [id, level] of RUNS) {
    let r = null;
    for (let attempt = 0; attempt < 3 && !(r && r.scenes.length); attempt++) {
      r = await page.evaluate(async ({ id, level }) => {
        const E = LT.engine, P = LT.progress, o = {};
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        E.stop(); await sleep(150);
        P.reset();
        const said = [];
        const onStart = (t) => said.push(t);
        LT.speech.on('start', onStart);
        const scenes = [];
        const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
          if (!n.classList || !n.classList.contains('vocab-intro')) return;
          scenes.push(n.getAttribute('data-vocab'));
          if (!n.querySelector('.big-emoji, .emoji')) o.noPic = true;
          if (/[A-Za-zÄÖÜäöü]{2,}/.test((n.textContent || '').trim())) o.hasText = (n.textContent || '').trim(); // Schriftbild/Silben dürfen nicht erscheinen
        })));
        mo.observe(document.body, { subtree: true, childList: true });
        LT.test.start(id, level);
        const t0 = performance.now();
        let ended = false;
        while (performance.now() - t0 < 60000) {
          const st = LT.test.state();
          if (st.ended) { ended = true; break; }
          if (st.hasMark) { const c = document.querySelector('[data-test-correct]'); if (c) c.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
          else if (st.hasSolver) LT.test.solve();
          await sleep(20);
        }
        mo.disconnect();
        LT.speech.off && LT.speech.off('start', onStart);
        document.querySelectorAll('.overlay').forEach((x) => x.remove());
        const SENT = /^Das (ist (der|die|das)|sind) \S+\.$/;
        o.ended = ended;
        o.scenes = scenes;
        o.met = Object.keys(P.vocab());
        o.tasks = P.game(id).tasks;
        o.rounds = LT.games[id].rounds;
        o.stars = P.profile.stars;
        o.left = document.querySelectorAll('.vocab-intro').length;
        o.said = said.slice(0, 12);
        o.sentences = said.filter((t) => SENT.test(t));
        // Begrüßung des Spiels (game.intro) zählt nicht; danach muss die Einführung als Erstes kommen
        let lead = 0;
        let k0 = said.length && said[0] === LT.games[id].intro ? 1 : 0;
        while (k0 + lead < said.length && SENT.test(said[k0 + lead])) lead++;
        o.lead = lead;
        const st = LT.games[id].speechTexts ? LT.games[id].speechTexts() : [];
        o.recorded = o.sentences.every((t) => st.includes(t));
        E.stop(); await sleep(100);
        return o;
      }, { id, level });
    }
    const tag = `${id} Stufe ${level}`;
    const words = r.sentences.map((t) => t.replace(/^Das (?:ist (?:der|die|das)|sind) /, '').replace(/\.$/, '').toLowerCase());
    add(`${tag}: Einführung läuft vor der Aufgabe, ganzer Satz „Das ist …“, je Wort genau einmal`,
      r.ended && r.scenes.length > 0 && r.sentences.length === r.scenes.length && new Set(r.sentences).size === r.sentences.length && r.scenes.every((w) => words.includes(w.toLowerCase())) && (r.lead >= 1 || MIXED.includes(`${id} ${level}`)),
      JSON.stringify({ ended: r.ended, scenes: r.scenes, sentences: r.sentences, lead: r.lead, said: r.said.slice(0, 5) }));
    add(`${tag}: gemerkt genau diese Wörter, höchstens 3 vor der ersten Aufgabe, kein Schriftbild/Text in der Szene`,
      r.met.length === r.scenes.length && r.scenes.every((w) => r.met.includes(w.toLowerCase())) && (r.lead <= 3) && !r.hasText && !r.noPic && r.left === 0,
      JSON.stringify({ met: r.met, scenes: r.scenes, lead: r.lead, hasText: r.hasText, noPic: r.noPic, left: r.left }));
    add(`${tag}: Aufgabenzähler/Sterne unberührt (Einführung zählt nicht), Sprechsätze in speechTexts`,
      r.tasks === r.rounds && r.recorded, JSON.stringify([r.tasks, r.rounds, r.stars, r.recorded]));
  }
  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
