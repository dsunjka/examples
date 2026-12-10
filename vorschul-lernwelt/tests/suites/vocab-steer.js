/* ==========================================================================
   Auswahl-Steuerung der Wort-Einführung (LT.vocab.steer / steerSlots / order), mit &words=1, frisches Profil,
   je Spiel/Stufe mehrere Läufe (Zufall!). Geprüft wird das zentrale Prinzip an den ersten Aufgaben:
     (1) alle Auswahlkacheln sind VOR der Frage bekannt (P.vocab) – nie ein Bild erstmals in der Abfrage,
     (2) die richtige Kachel ist nicht das einzige neue Bild (es gab andere neue Kacheln),
     (3) höchstens 3 Szenen je Aufgabe,
     (4) Frage-Wort und Lösung stehen in der Szenenfolge nie direkt hintereinander.
   Die Kacheln werden über ihr aria-Label gelesen (Bildname bzw. „der Apfel“ / „M wie Mond“): Wörter, die LT.vocab.info
   kennt, zählen als Bildwörter; bei gegensaetze (Eigenschaftswörter) zählt das ganze Label.
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

// [Spiel, Stufe, Optionen]  prompt: Selektor des Frage-Bildes/-Worts (für 4), whole: ganzes Label = Wort, pairs: Reimpaare
const GROUPS = {
  sprache1: [
    ['anlaut', 1, { prompt: 'card' }], ['anlaut', 2, { prompt: 'card' }], ['anlaut', 3, { prompt: 'card' }], ['anlaut', 4, { prompt: 'card' }],
    ['roboter', 1], ['roboter', 2], ['roboter', 3, { small: true }], ['roboter', 4], ['roboter', 5],
    ['reime', 1, { prompt: 'card' }], ['reime', 2, { prompt: 'card' }], ['reime', 3], ['reime', 4, { prompt: 'card' }], ['reime', 5, { pairs: true }],
    ['silben', 5],
  ],
  sprache2: [
    ['erstes-lesen', 1], ['erstes-lesen', 2], ['erstes-lesen', 3],
    ['oberbegriffe', 1], ['oberbegriffe', 2, { noTiles: true }], ['oberbegriffe', 3, { noTiles: true }],
    ['gegensaetze', 1, { whole: true, prompt: 'pole' }], ['gegensaetze', 2, { whole: true, prompt: 'pole' }], ['gegensaetze', 3, { whole: true, prompt: 'pole' }], ['gegensaetze', 4, { whole: true, prompt: 'pole' }],
  ],
  deutsch1: [
    ['lesedetektiv', 1, { small: true }], ['lesedetektiv', 6, { small: true }], ['silbenlesen', 1], ['silbenlesen', 2], ['silbenlesen', 3],
    ['hoerkoenig', 1, { noTiles: true }], ['hoerkoenig', 2], ['hoerkoenig', 3], ['hoerkoenig', 4], ['hoerkoenig', 5],
    ['wortarten', 2, { none: true }],
  ],
};
const RUNS_PER = 3; // Läufe je Stufe
const TASKS = 4; // Aufgaben je Lauf

module.exports = (group) => async function vocabSteer(env, { boot }) {
  const out = [];
  const add = (name, ok, reason) => out.push(res(`Auswahl-Steuerung ${group}: ${name}`, ok, reason));
  const errs = [];
  const page = await boot(env, { url: env.url('/index.html?test&words=1') });
  page.on('pageerror', (e) => errs.push(String(e)));
  for (const [id, level, opts = {}] of GROUPS[group]) {
    const runs = [];
    for (let r = 0; r < RUNS_PER; r++) {
      runs.push(await page.evaluate(async ({ id, level, opts, TASKS }) => {
        const E = LT.engine, P = LT.progress, V = LT.vocab, o = { snaps: [], scenes: [] };
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        E.stop(); await sleep(150);
        P.reset();
        // Aufgabennummer an jede Szene hängen (introduce ist in jedem Spiel das Erste jeder Aufgabe)
        const orig = V.introduce;
        let idx = -1;
        V.introduce = function (ctx) { idx = ctx.index; return orig.apply(V, arguments); };
        const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
          if (n.classList && n.classList.contains('vocab-intro')) o.scenes.push({ idx, w: (n.getAttribute('data-vocab') || '').toLowerCase() });
        })));
        mo.observe(document.body, { subtree: true, childList: true });
        const seen = new WeakSet();
        const STOP = new Set(['der', 'die', 'das', 'wie', 'ein', 'eine']);
        // Wörter einer Kachel: ganzes Label (Eigenschaftswörter) oder die Bildwörter im Label (ohne Artikel/Buchstaben)
        STOP.add('rot'); // Farbe, kein Bildwort
        const words = (label) => {
          let t = String(label || '').toLowerCase().trim();
          if (opts.whole) return t ? [t] : [];
          t = t.replace(/^\S+ wie /, ''); // „M wie Mond“ / „Sch wie Schal“: nur das Bildwort
          return t.split(/[\s,.!?]+/).filter((x) => x.length > 1 && !STOP.has(x));
        };
        // Bildkacheln mit Emoji (SVG-Bilder sind nicht einführbar und zählen nicht)
        const isPic = (t) => (!!t.querySelector('[class*="emoji"]') && !t.querySelector('.s2-svgpic')) || !!opts.whole; // SVG-Bilder (Esel) nicht einführbar
        const promptOf = () => {
          if (opts.prompt === 'card') {
            const b = document.querySelector('.s1-card-say');
            return b ? String(b.getAttribute('aria-label') || '').replace(/ anhören$/, '').toLowerCase() : null;
          }
          if (opts.prompt === 'pole') {
            const n = document.querySelector('.gg-half.given .gg-word, .gg-listen-word b, .gg-sword');
            return n ? n.textContent.trim().toLowerCase() : null;
          }
          return null;
        };
        LT.test.start(id, level);
        const t0 = performance.now();
        let firstSeen = 0;
        while (performance.now() - t0 < 60000) {
          const st = LT.test.state();
          if (st.ended || o.snaps.length >= TASKS) break;
          const tiles = Array.from(document.querySelectorAll('button.tile')).filter(isPic);
          if (tiles.length && !seen.has(tiles[0])) {
            const mark = document.querySelector('[data-test-correct]');
            if (!firstSeen) firstSeen = performance.now();
            if (mark || performance.now() - firstSeen > 500) {
              tiles.forEach((t) => seen.add(t));
              firstSeen = 0;
              const met = P.vocab();
              o.snaps.push({
                idx,
                tiles: tiles.map((t) => words(t.getAttribute('aria-label'))),
                correct: mark ? words(mark.getAttribute('aria-label')) : null,
                prompt: promptOf(),
                known: tiles.flatMap((t) => words(t.getAttribute('aria-label'))).map((w) => V.key(w)).map((k) => Object.prototype.hasOwnProperty.call(met, k)),
              });
            }
          } else if (!tiles.length) firstSeen = 0;
          if (st.hasMark) { const c = document.querySelector('[data-test-correct]'); if (c) c.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
          else if (st.hasSolver) LT.test.solve();
          await sleep(15);
        }
        mo.disconnect();
        V.introduce = orig;
        o.ended = LT.test.state().ended;
        document.querySelectorAll('.overlay').forEach((x) => x.remove());
        E.stop(); await sleep(100);
        return o;
      }, { id, level, opts, TASKS }));
    }
    const tag = `${id} Stufe ${level}`;
    const dump = JSON.stringify(runs.map((r) => ({ s: r.scenes.map((x) => x.idx + ':' + x.w), t: r.snaps.map((x) => [x.tiles.map((w) => w.join('/')).join('|'), x.correct && x.correct.join('/'), x.prompt]) }))).slice(0, 600);
    if (opts.none) {
      add(`${tag}: keine Einführung nur der Namenwort-Karten (würde die Auswahl verraten)`, runs.every((r) => r.scenes.length === 0), dump);
      continue;
    }
    if (!opts.noTiles) add(`${tag}: Aufgaben mit Auswahlkacheln gelaufen`, runs.every((r) => r.snaps.length >= 2), dump);
    // (1) alle Kacheln vor der Frage bekannt
    add(`${tag}: alle Auswahlkacheln sind vor der Frage bekannt (${RUNS_PER} Läufe, frisches Profil)`, runs.every((r) => r.snaps.every((s) => s.known.every(Boolean))), dump);
    // (2) richtige Kachel nicht das einzige neue Bild (erste 3 Aufgaben je Lauf)
    if (!opts.pairs) {
      const bad = [];
      runs.forEach((r, ri) => r.snaps.slice(0, opts.small ? 1 : 3).forEach((s) => {
        if (!s.correct || !s.correct.length) return;
        const introduced = new Set(r.scenes.filter((x) => x.idx === s.idx).map((x) => x.w));
        const newTiles = Array.from(new Set(s.tiles.flat().filter((w) => introduced.has(w))));
        const newCorrect = s.correct.filter((w) => introduced.has(w));
        if (newCorrect.length && newTiles.every((w) => newCorrect.includes(w))) bad.push([ri, s.idx, newTiles, s.correct]);
      }));
      add(`${tag}: die richtige Kachel ist nie das einzige neue Bild`, !bad.length, JSON.stringify(bad) + ' ' + dump);
    }
    // (3) höchstens 3 Szenen je Aufgabe
    if (opts.noTiles) { runs.forEach((r) => { r.snaps = []; }); }
    const per = runs.map((r) => { const c = {}; r.scenes.forEach((x) => { c[x.idx] = (c[x.idx] || 0) + 1; }); return Object.values(c); });
    add(`${tag}: höchstens 3 Szenen je Aufgabe`, per.every((l) => l.every((n) => n <= 3)), JSON.stringify(per));
    // (4) Frage-Wort und Lösung nie direkt hintereinander in der Szenenfolge
    if (opts.prompt) {
      const bad = [];
      // erste Aufgabe streng; später nur bei ≥ 3 Szenen (sind nur Frage-Wort und Lösung neu und der Pool hat keinen weiteren
      // unbekannten Ablenker mehr, geht es nicht anders)
      runs.forEach((r, ri) => r.snaps.forEach((s, si) => {
        if (!s.prompt || !s.correct) return;
        const seq = r.scenes.filter((x) => x.idx === s.idx).map((x) => x.w);
        const ip = seq.indexOf(s.prompt);
        s.correct.forEach((c) => { const ic = seq.indexOf(c); if (ip >= 0 && ic >= 0 && Math.abs(ip - ic) === 1 && (si === 0 || seq.length >= 3)) bad.push([ri, s.idx, seq, s.prompt, c]); });
      }));
      add(`${tag}: Frage-Wort und Lösung stehen in der Szenenfolge nie direkt hintereinander`, !bad.length, JSON.stringify(bad));
    }
  }
  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
