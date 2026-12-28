/* ==========================================================================
   Speichern: feinkörnig, automatisch, verlustfrei (README „Speichern“).
   1. Zusammenführen (LT.merge, rein in Node): idempotent, vertauschbar, zusammensetzbar; zwei Geräte; alter Stand
   2. Hartes Beenden (Seite schließen direkt nach dem Ereignis, ohne dass pagehide & Co. laufen) → neu laden → Stand vergleichen:
      Sticker, Stern, Kiste, Karte, Station, Einstellung, Vokabel, Runde (Journal)
   3. Konto (Stub): Kerndokument < 2 s und < 3 KB, Wiederholung nach Fehler (Backoff, „online“), Höchstwartezeit,
      eine Anfrage beim Schließen, Kinderwechsel, Tageszeit nicht im Abgleich, alte Konten, zwei Geräte, zwei Tabs
   ========================================================================== */
const M = require('../../js/core/merge.js');
const teile = require('../lib/teile');
const { initScript, profileWith } = require('./cloud');
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 400) });

/* ---------------- 1. Zusammenführen (Node) ---------------- */
function mergeTests(add) {
  let seed = 4242;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const ri = (n) => Math.floor(rnd() * n);
  const pick = (a) => a[ri(a.length)];
  const ST = Array.from({ length: 12 }, (_, i) => 'st' + i);
  function genProfile() {
    const p = { version: 1, name: pick(['', 'Mia', 'Max']), createdAt: 1000 + ri(5), stars: ri(50), stickers: [], bonusStickers: ri(4), freshStickers: [], games: {}, daily: {}, adventure: null, settings: Object.fromEntries(Object.entries({ speech: !!ri(2), speechRate: pick([0.8, 0.9, 1]), stage: pick(['vorschule', 'klasse1']) }).filter(() => ri(5) > 0)), unlocked: { games: {}, islands: {}, flags: {} }, unlockSeen: { games: {}, islands: {}, flags: {} }, unlockQueue: [], vocab: {}, items: {}, savedAt: ri(100) };
    p.stickers = ST.slice(0, Math.min(Math.floor(p.stars / 4) + p.bonusStickers, ST.length));
    if (ri(2)) { const dev = pick(['A', 'B', 'C']); const s = Math.min(ri(10), p.stars); p.led = { stars: { b: p.stars - s, d: { [dev]: s } } }; }
    if (ri(2)) p.settingsT = Object.fromEntries(['speech', 'speechRate', 'stage'].filter(() => ri(2)).map((k) => [k, ri(150)])); // Stempel und savedAt (0–99) überlappen bewusst
    ['zaehlen', 'reime', 'silben'].forEach((g) => { if (ri(2)) { const r = ri(6); p.games[g] = { level: 1 + ri(3), rounds: r, tasks: r * 5, firstTry: r * 3, wrong: ri(4), maxLevelReached: 1 + ri(3), lastPlayed: ri(100), history: Array.from({ length: ri(3) }, () => ({ t: ri(100), level: 1, score: pick([0.2, 0.6, 1]) })), seconds: ri(100) }; } });
    ['a', 'b', 'c', 'd'].forEach((w) => { if (ri(2)) p.vocab[w] = { n: 1 + ri(3), t: ri(100) }; });
    if (ri(2)) p.items = { zaehlen: Object.fromEntries(['1', '2', '3'].filter(() => ri(2)).map((k) => [k, { b: ri(6), d: ri(100), n: 1 + ri(5), w: ri(3), t: ri(100) }])) };
    p.daily = Object.fromEntries(['2026-01-01', '2026-01-02'].filter(() => ri(2)).map((d) => [d, ri(600)]));
    if (ri(2)) p.unlocked.games.zaehlen = 10 + ri(5);
    return p;
  }
  const genReise = () => { const r = { done: {}, chests: {}, intros: {}, tries: {} }; ['k1', 'k2', 'k3', 'k4'].forEach((k) => { if (ri(2)) r.done[k] = pick(['pass', 'tries', true]); }); ['c1', 'c2'].forEach((k) => { if (ri(2)) r.chests[k] = true; if (ri(2)) r.intros[k] = true; }); if (ri(2)) r.tries.k1 = ri(3); return r; };
  const genKeys = () => { const k = { profile: genProfile() }; if (ri(3)) k.reise = genReise(); if (ri(3)) k['reise-schule'] = genReise(); if (ri(2)) k.wissenKarten = Object.fromEntries(['u1', 'u2'].filter(() => ri(2)).map((u) => [u, [0, 1, 2, 3].filter(() => ri(2))])); return k; };
  const o = { stickers: ST };
  const m = (a, b) => M.keys(a, b, o);
  const N = (x) => m(x, x);
  const eq = (a, b) => M.canon(a) === M.canon(b);
  const bad = { idem: 0, comm: 0, assoc: 0, mono: 0 };
  for (let i = 0; i < 3000; i++) {
    const a = N(genKeys()), b = N(genKeys()), c = N(genKeys());
    if (!eq(m(a, a), a)) bad.idem++;
    if (!eq(m(a, b), m(b, a))) bad.comm++;
    if (!eq(m(m(a, b), c), m(a, m(b, c)))) bad.assoc++;
    const ab = m(a, b);
    if (ab.profile.stars < Math.max(a.profile.stars, b.profile.stars) || ab.profile.bonusStickers < Math.max(a.profile.bonusStickers, b.profile.bonusStickers) || ab.profile.stickers.length < Math.max(a.profile.stickers.length, b.profile.stickers.length)) bad.mono++;
  }
  add('Zusammenführen: idempotent (3000 Zufallsstände)', bad.idem === 0, JSON.stringify(bad));
  add('Zusammenführen: vertauschbar (merge(a,b) = merge(b,a))', bad.comm === 0, JSON.stringify(bad));
  add('Zusammenführen: zusammensetzbar ((a·b)·c = a·(b·c))', bad.assoc === 0, JSON.stringify(bad));
  add('Zusammenführen: Zähler sinken nie (Sterne, Bonus-Sticker, Sticker)', bad.mono === 0, JSON.stringify(bad));

  // zwei Geräte (Beitragsbuch): beide haben je eigene Sterne verdient → Summe, nichts geht verloren
  const base = { version: 1, stars: 100, bonusStickers: 1, stickers: ST.slice(0, 26 > ST.length ? ST.length : 26), games: {}, settings: {}, daily: {}, vocab: {}, items: {} };
  const devA = JSON.parse(JSON.stringify(base)), devB = JSON.parse(JSON.stringify(base));
  M.bump(devA, 'stars', 'stars', 6, 'dA'); M.bump(devB, 'stars', 'stars', 9, 'dB');
  M.bump(devA, 'bonus', 'bonusStickers', 1, 'dA'); M.bump(devB, 'bonus', 'bonusStickers', 1, 'dB');
  const ab = M.profile(devA, devB), ba = M.profile(devB, devA);
  add('zwei Geräte: Sterne addieren sich (100 + 6 + 9), Bonus-Sticker beider Geräte bleiben (1 + 1 + 1)', ab.stars === 115 && ab.bonusStickers === 3 && eq(ab, ba), JSON.stringify([ab.stars, ab.bonusStickers]));
  const again = M.profile(ab, devA);
  add('zwei Geräte: erneutes Zusammenführen zählt nichts doppelt', again.stars === 115 && again.bonusStickers === 3, JSON.stringify([again.stars, again.bonusStickers]));
  const lowered = M.profile(Object.assign({}, ab, { stars: 3, led: undefined }), ab);
  add('Zähler sinken nie: ein niedrigerer Stand (z. B. von Hand abgesenkt) holt den höheren nicht herunter', lowered.stars === 115, String(lowered.stars));
  // alter Stand ohne Beitragsbuch (209-Sterne-Bestandsnutzer) bleibt unverändert, solange nichts Neues dazukommt
  const legacy = { version: 1, name: 'Mia', stars: 209, bonusStickers: 0, stickers: ST.slice(0, 5), freshStickers: [], games: { zaehlen: { level: 2, rounds: 3, tasks: 9, firstTry: 5, wrong: 1, maxLevelReached: 2, lastPlayed: 7, history: [], seconds: 5 } }, daily: {}, settings: {}, vocab: {}, items: {} };
  const lm = M.profile(legacy, legacy);
  add('alter Stand (kein Beitragsbuch): Zusammenführen mit sich selbst fügt kein Buch hinzu und ändert keinen Wert', lm.led === undefined && lm.stars === 209 && eq(lm, M.profile(lm, legacy)) && lm.games.zaehlen.rounds === 3, JSON.stringify(Object.keys(lm)));
  const leg2 = JSON.parse(JSON.stringify(legacy)); M.bump(leg2, 'stars', 'stars', 4, 'dX');
  const lm2 = M.profile(legacy, leg2);
  add('alter Stand + Gerät mit neuen Sternen: 209 + 4 = 213, nie weniger', lm2.stars === 213 && !!lm2.led, String(lm2.stars));
  // Stationen, Kisten, Karten, Sticker: Vereinigung, nichts geht verloren
  const rA = { done: { s1: 'pass', s2: 'tries' }, chests: { c1: true }, intros: { c1: true }, tries: { s2: 2 } }, rB = { done: { s2: 'pass', s3: 'pass' }, chests: { c2: true }, intros: {}, tries: { s2: 1, s3: 4 } };
  const rm = M.reise(rA, rB);
  add('Stationen/Kisten: Vereinigung (s1,s2,s3 bestanden – „bestanden“ schlägt „nur versucht“; Kisten c1+c2)', rm.done.s1 === 'pass' && rm.done.s2 === 'pass' && rm.done.s3 === 'pass' && rm.chests.c1 && rm.chests.c2 && rm.tries.s2 === 2 && eq(rm, M.reise(rB, rA)), JSON.stringify(rm));
  const cm = M.cards({ u1: [0, 2], u2: [1] }, { u1: [1, 2], u3: [0] });
  add('Forscherkarten: Vereinigung je Einheit', JSON.stringify(cm.u1) === '[0,1,2]' && JSON.stringify(cm.u2) === '[1]' && JSON.stringify(cm.u3) === '[0]', JSON.stringify(cm));
  const pa = { version: 1, stars: 0, stickers: ['st3', 'st1'], settings: { speech: true }, settingsT: { speech: 5 }, vocab: { a: { n: 1, t: 1 } }, games: {}, items: {} }, pb = { version: 1, stars: 0, stickers: ['st2', 'st1'], settings: { speech: false }, settingsT: { speech: 9 }, vocab: { b: { n: 2, t: 2 } }, games: {}, items: {} };
  const pm = M.profile(pa, pb, o);
  add('Sticker und Vokabeln: Vereinigung; Einstellung: die neuere (Zeitstempel) gewinnt', JSON.stringify(pm.stickers) === JSON.stringify(['st1', 'st2', 'st3']) && pm.vocab.a && pm.vocab.b && pm.settings.speech === false, JSON.stringify(pm));
  const gm = M.profile({ version: 1, stars: 0, stickers: [], settings: {}, games: { zaehlen: { level: 3, rounds: 4, tasks: 20, firstTry: 10, wrong: 2, maxLevelReached: 3, lastPlayed: 50, history: [], seconds: 10 } }, items: { zaehlen: { w1: { b: 2, d: 1, n: 3, w: 0, t: 5 } } } }, { version: 1, stars: 0, stickers: [], settings: {}, games: { zaehlen: { level: 2, rounds: 6, tasks: 30, firstTry: 12, wrong: 1, maxLevelReached: 4, lastPlayed: 80, history: [], seconds: 20 } }, items: { zaehlen: { w1: { b: 1, d: 0, n: 2, w: 1, t: 9 } } } });
  add('Spiele: Stufe vom zuletzt gespielten, Zähler (Runden, höchste Stufe) das Maximum; Aufgaben-Stand je Inhalt vom neueren (t)', gm.games.zaehlen.level === 2 && gm.games.zaehlen.rounds === 6 && gm.games.zaehlen.maxLevelReached === 4 && gm.items.zaehlen.w1.b === 1 && gm.items.zaehlen.w1.n === 3, JSON.stringify([gm.games.zaehlen, gm.items.zaehlen]));
  // Tageszeit und Journal verändern den Fingerabdruck nicht
  const k1 = { profile: Object.assign({}, legacy, { daily: { d: 5 }, savedAt: 1 }) }, k2 = { profile: Object.assign({}, legacy, { daily: { d: 90 }, savedAt: 99, round: { s: 1, id: 'x', r: [1], done: 0 } }) };
  add('Fingerabdruck: Tageszeit (daily), Zeitstempel und Runden-Journal zählen nicht', M.sigText(k1) === M.sigText(k2) && M.sigText(k1) !== M.sigText({ profile: Object.assign({}, legacy, { stars: 210 }) }), '');
  // Einstellungen ohne Stempel (Stand von vor der Umstellung, z. B. localStorage nach hartem Beenden gegen die neuere IndexedDB-Kopie):
  // das Profil mit dem späteren savedAt gewinnt – nicht der alphabetisch größere Wert
  const sp = (stage, rate, savedAt, extra) => Object.assign({ version: 1, stars: 0, stickers: [], games: {}, items: {}, settings: { stage, speechRate: rate }, savedAt }, extra || {});
  const s1 = M.profile(sp('klasse1', 0.8, 200), sp('vorschule', 0.9, 100)), s2 = M.profile(sp('vorschule', 0.9, 100), sp('klasse1', 0.8, 200));
  const s3 = M.profile(sp('vorschule', 0.9, 300), sp('klasse1', 0.8, 200));
  add('Einstellungen ohne Stempel: das Profil mit dem späteren savedAt gewinnt (nicht der alphabetisch größere Wert), unabhängig von der Reihenfolge', s1.settings.stage === 'klasse1' && s1.settings.speechRate === 0.8 && eq(s1, s2) && s3.settings.stage === 'vorschule' && s3.settings.speechRate === 0.9, JSON.stringify([s1.settings, s3.settings]));
  add('Einstellungen: mit Stempel gewinnt der jüngere Stempel, auch gegen ein späteres savedAt des anderen Profils', M.profile(sp('a', 1, 500, { settingsT: { stage: 50 } }), sp('b', 1, 100, { settingsT: { stage: 40 } })).settings.stage === 'a', '');
  { // bewusst gesetzt (Stempel) schlägt unbestempelt, auch wenn das unbestempelte Profil später gespeichert wurde (Standardwert eines zweiten Tabs)
    const x = M.profile(sp('a', 0.7, 100, { settingsT: { speechRate: 50 } }), sp('b', 0.9, 900)), y = M.profile(sp('b', 0.9, 900), sp('a', 0.7, 100, { settingsT: { speechRate: 50 } }));
    add('Einstellungen: ein bewusst gesetzter (gestempelter) Wert schlägt einen unbestempelten mit späterem savedAt, unabhängig von der Reihenfolge', x.settings.speechRate === 0.7 && eq(x, y), JSON.stringify([x.settings, x.settingsT]));
  }
  let sbad = 0;
  for (let i = 0; i < 6000; i++) {
    const g = () => { const p = sp(pick(['a', 'b', 'c']), pick([1, 2]), ri(80)); if (ri(4) === 0) delete p.settings.stage; if (ri(3) === 0) p.settingsT = { stage: ri(120) }; return p; };
    const x = g(), y = g(), z = g();
    const l = M.profile(M.profile(x, y), z), r = M.profile(x, M.profile(y, z));
    if (!eq(l, r) || !eq(M.profile(x, y), M.profile(y, x)) || !eq(M.profile(x, x), M.profile(M.profile(x, x), x))) sbad++;
    // Gewinner bei zwei Ständen ohne Stempel = der mit dem späteren savedAt
    const u = sp('a', 1, 10 + ri(50)), w = sp('b', 2, 70 + ri(50));
    if (M.profile(u, w).settings.stage !== 'b' || M.profile(w, u).settings.speechRate !== 2) sbad++;
  }
  add('Einstellungen zusammenführen (6000 Zufallsfälle mit/ohne Stempel, fehlende Schlüssel): vertauschbar, zusammensetzbar, idempotent, späteres savedAt gewinnt', sbad === 0, String(sbad));
  // Obergrenzen (Lerninhalte je Spiel, Wörter): Parameter bzw. Werte der App – nicht fest 200 / 1500
  const many = (n, f) => Object.fromEntries(Array.from({ length: n }, (_, i) => [f + i, { b: i % 6, d: 1, n: 1, w: 0, t: i }]));
  const big = sp('a', 1, 5, { items: { zaehlen: many(300, 'k') }, vocab: Object.fromEntries(Array.from({ length: 1700 }, (_, i) => ['w' + i, { n: 1, t: i }])) });
  const bm = M.profile(big, big, { itemMax: 500, vocabMax: 2000 });
  add('Obergrenzen kommen aus dem Aufruf (itemMax 500, vocabMax 2000): 300 Lerninhalte / 1700 Wörter bleiben, M.profile(a, a) ist idempotent', Object.keys(bm.items.zaehlen).length === 300 && Object.keys(bm.vocab).length === 1700 && eq(M.profile(bm, bm, { itemMax: 500, vocabMax: 2000 }), bm), String(Object.keys(bm.items.zaehlen).length));
  add('Obergrenzen ohne Angabe (Node, keine App): 200 Lerninhalte je Spiel, 1500 Wörter wie bisher', Object.keys(M.profile(big, big).items.zaehlen).length === 200 && Object.keys(M.profile(big, big).vocab).length === 1500, '');
  // „Enthält das Ergebnis alles?“ (verlustfreies Zusammenführen braucht keine Sicherheitskopie)
  const ka = { profile: sp('a', 1, 5, { stars: 5, stickers: ['st1'] }), reise: { done: { s1: 'pass' }, chests: { c1: true }, intros: {}, tries: {} } };
  const kb = { profile: sp('b', 1, 9, { stars: 7, stickers: ['st2'] }), reise: { done: { s2: 'pass' }, chests: {}, intros: {}, tries: {} } };
  const km = M.keys(ka, kb, o);
  add('LT.merge.covers: das Zusammengeführte enthält beide Seiten; ein kleinerer Stand oder fehlende Station enthält nicht alles', M.covers(km, ka) && M.covers(km, kb) && !M.covers(ka, kb) && !M.covers({ profile: sp('a', 1, 5, { stars: 3 }), reise: ka.reise }, ka) && !M.covers({ profile: ka.profile }, ka), '');
  // zwei Tabs (gemeinsamer Vorgänger): beide addieren auf demselben Geräte-Eintrag → Summe
  const t0 = JSON.parse(JSON.stringify(base)); M.bump(t0, 'stars', 'stars', 2, 'dev');
  const t1 = JSON.parse(JSON.stringify(t0)), t2 = JSON.parse(JSON.stringify(t0));
  M.bump(t1, 'stars', 'stars', 3, 'dev'); M.bump(t2, 'stars', 'stars', 4, 'dev');
  const tm = M.profile(t1, t2, { base: t0 }), tn = M.profile(t1, t2);
  add('zwei Tabs (gleicher Vorgänger): Zuwächse addieren sich (102 + 3 + 4 = 109); ohne Vorgänger gilt das Maximum (nie weniger)', tm.stars === 109 && tn.stars === 106, JSON.stringify([tm.stars, tn.stars]));

  /* ---- Runde 3 (Prüfbericht): Summenregel nur für Schlüssel ohne Tab-Platz ---- */
  {
    // Schlüssel <Gerät>.<Platz> haben EINEN Schreiber: beide Seiten zeigen Kopien desselben Beitrags, der Vorgänger ist ein Schritt älter
    // (ein anderer Tab hat einen älteren Stand darübergeschrieben) → Maximum, nicht x0 + 1 + 1
    const prof = (d) => ({ version: 1, stars: 100 + Object.values(d).reduce((a, b) => a + b, 0), stickers: [], games: {}, items: {}, settings: {}, led: { stars: { b: 100, d } } });
    const mem = prof({ 'dev.1': 21, 'dev.2': 5 }), stored = prof({ 'dev.1': 21, 'dev.2': 5 }), old = prof({ 'dev.1': 20, 'dev.2': 4 });
    const m1 = M.profile(stored, mem, { base: old }), m2 = M.profile(mem, stored, { base: old });
    add('Summenregel nur ohne Tab-Platz: Beitrag unter <Gerät>.<Platz> wird bei älterem Vorgänger NICHT doppelt gezählt (126, nicht 128)', m1.stars === 126 && m2.stars === 126 && eq(m1, m2), JSON.stringify([m1.stars, m1.led.stars.d]));
    // zwei Tabs mit verschiedenen Plätzen: jeder Beitrag zählt einmal, auch mit Vorgänger
    const o0 = prof({ 'dev.1': 20 }), ta = prof({ 'dev.1': 23 }), tb = prof({ 'dev.1': 20, 'dev.2': 4 });
    add('verschiedene Tab-Plätze: beide Beiträge zählen (mit und ohne Vorgänger), je Schlüssel das Maximum', M.profile(ta, tb, { base: o0 }).stars === 127 && M.profile(ta, tb).stars === 127, JSON.stringify([M.profile(ta, tb, { base: o0 }).stars, M.profile(ta, tb).stars]));
    // ohne Platz (Fallback ohne Web-Locks, 17. Tab): die Zuwächse beider Tabs addieren sich weiter
    const nb = (d) => ({ version: 1, stars: 100 + Object.values(d).reduce((a, b) => a + b, 0), stickers: [], games: {}, items: {}, settings: {}, led: { stars: { b: 100, d } } });
    add('Schlüssel ohne Punkt (altes Buchformat): Zuwächse beider Tabs addieren sich über den Vorgänger (102 + 3 + 4 = 109)', M.profile(nb({ dev: 5 }), nb({ dev: 6 }), { base: nb({ dev: 2 }) }).stars === 109, String(M.profile(nb({ dev: 5 }), nb({ dev: 6 }), { base: nb({ dev: 2 }) }).stars));
    // Bestandsnutzer: Bücher alter App-Versionen (nur Schlüssel = Geräte-Id ohne Punkt), zwei alte Geräte: nichts geht verloren, nichts wird doppelt gezählt
    {
      const bookA = nb({ dA: 5 }), bookB = nb({ dB: 7 });
      const ab2 = M.profile(bookA, bookB), ba2 = M.profile(bookB, bookA);
      add('alte Bücher (Schlüssel = Geräte-Id): zwei alte Geräte ergeben 100 + 5 + 7 = 112, vertauschbar, erneutes Zusammenführen ändert nichts', ab2.stars === 112 && eq(ab2, ba2) && M.profile(ab2, bookA).stars === 112 && M.profile(ab2, ab2).stars === 112, JSON.stringify([ab2.stars, ba2.stars]));
      // Gerät A wird auf die neue App aktualisiert: sein alter Eintrag bleibt stehen (nur Maximum), neue Beiträge kommen unter <Gerät>.<Platz oder Zufall> dazu
      const upgraded = JSON.parse(JSON.stringify(bookA));
      M.bump(upgraded, 'stars', 'stars', 3, 'dA.0');
      M.bump(upgraded, 'stars', 'stars', 2, 'dA.rab12c');
      const up = M.profile(upgraded, bookB), up2 = M.profile(bookB, upgraded), up3 = M.profile(up, bookA);
      add('Gerät mit altem Buch wird aktualisiert (alter Eintrag + <Gerät>.0 + <Gerät>.r<Zufall>): 100 + 5 + 3 + 2 + 7 = 117, vertauschbar, ein altes Zwischenstand-Gerät bringt nichts doppelt zurück', up.stars === 117 && eq(up, up2) && up3.stars === 117, JSON.stringify([up.stars, up3.stars]));
      // zwei Tabs der alten App-Version auf einem Gerät (gemeinsamer Schlüssel + Vorgänger) werden weiterhin addiert, auch neben neuen Zufallsschlüsseln
      const o = nb({ dX: 2 }), t1x = nb({ dX: 5 }), t2x = nb({ dX: 6 });
      M.bump(t1x, 'stars', 'stars', 4, 'dY.r00001');
      const mx = M.profile(t1x, t2x, { base: o });
      add('alter Stand, zwei Tabs einer alten Version (gemeinsamer Schlüssel): Zuwächse addieren sich weiter (102 + 3 + 4) + neuer Zufallsschlüssel (4) = 113', mx.stars === 113, String(mx.stars));
    }
    // Zufall: mit Plätzen und beliebig veraltetem Vorgänger nie mehr als die Summe der größten Beiträge, nie weniger als jeder Beitrag
    let infl = 0, shrink = 0;
    for (let i = 0; i < 4000; i++) {
      const slots = ['d.0', 'd.1', 'd.2', 'd.3'];
      const truth = Object.fromEntries(slots.map((k) => [k, ri(30)]));
      const lag = (t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.max(0, v - ri(4))]));
      const a = Object.assign({}, truth), b = lag(truth), base = lag(b);
      const x = M.profile(nb(a), nb(b), { base: nb(base) });
      const want = 100 + Object.values(truth).reduce((u, v) => u + v, 0);
      if (x.stars > want) infl++;
      if (x.stars < want) shrink++;
    }
    add('Tab-Plätze, 4000 Zufallsfälle mit veraltetem Vorgänger: nie aufgebläht, nie weniger als der größere Stand', infl === 0 && shrink === 0, JSON.stringify({ infl, shrink }));
  }
  {
    // Name ohne Stempel: der nicht-leere gewinnt, sonst der des später gespeicherten Profils (nicht das Alphabet)
    const np = (name, savedAt) => ({ version: 1, name, stars: 0, stickers: [], games: {}, items: {}, settings: {}, savedAt });
    const n1 = M.profile(np('Mia', 100), np('Amelie', 200)), n2 = M.profile(np('Amelie', 200), np('Mia', 100));
    const n3 = M.profile(np('', 300), np('Amelie', 200)), n4 = M.profile(np('Mia', 100), np('Mia', 100));
    const n5 = M.profile(np('Zoe', 5), np('Anna', 5)), n6 = M.profile(np('Anna', 5), np('Zoe', 5));
    add('Name ohne Stempel: der später gespeicherte (savedAt) gewinnt, nicht das Alphabet; ein leerer Name überschreibt nie; bei Gleichstand entscheidet der Text (vertauschbar)', n1.name === 'Amelie' && n2.name === 'Amelie' && n3.name === 'Amelie' && n4.name === 'Mia' && n5.name === n6.name, JSON.stringify([n1.name, n2.name, n3.name, n5.name, n6.name]));
  }
  {
    // Kerndokument → Stand: Spiel-Einträge sind vollständig (kein Stumpf, der später history.push / tasks++ zum Absturz bringt)
    const core = M.coreBuild({ profile: { stars: 5, bonusStickers: 0, stickers: [], games: { zaehlen: { level: 2, maxLevelReached: 3, rounds: 4 } } } });
    const back = M.coreToKeys(core, { games: ['zaehlen', 'reime'], stickers: [], stations: {} });
    const g = back.profile.games.zaehlen || {};
    const std = { tasks: 0, firstTry: 0, wrong: 0, seconds: 0, lastPlayed: 0 };
    add('Kern → Stand: Spiel-Eintrag mit allen Standardfeldern (tasks, firstTry, wrong, seconds, lastPlayed = 0, history = [])', g.level === 2 && g.maxLevelReached === 3 && g.rounds === 4 && Object.keys(std).every((k) => g[k] === std[k]) && Array.isArray(g.history) && g.history.length === 0, JSON.stringify(g));
    // und beim Zusammenführen mit einem lokalen Eintrag bleiben dessen Werte
    const loc = { level: 1, rounds: 2, tasks: 10, firstTry: 6, wrong: 1, maxLevelReached: 1, lastPlayed: 50, history: [{ t: 40, level: 1, score: 1 }], seconds: 30 };
    const mm = M.keys({ profile: { version: 1, stars: 5, stickers: [], games: { zaehlen: loc }, settings: {} } }, back).profile.games.zaehlen;
    add('Kern + lokaler Eintrag: Zähler Maximum (Runden 4, Aufgaben 10), Verlauf bleibt', mm.rounds === 4 && mm.tasks === 10 && mm.history.length === 1 && mm.seconds === 30, JSON.stringify(mm));
  }
}

/* ---------------- Seite: Spielen und Prüfen ---------------- */
const PLAY = `async (opt) => {
  opt = opt || {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let count = 0;
  const orig = LT.progress.recordTask;
  if (opt.stopAfterTasks) LT.progress.recordTask = function () { const r = orig.apply(this, arguments); count++; return r; };
  const t0 = performance.now();
  while (performance.now() - t0 < 30000) {
    if (opt.stopAfterTasks && count >= opt.stopAfterTasks) return { stoppedAt: count };
    const st = LT.test.state();
    if (st.ended) return { ended: true };
    if (st.hasMark) {
      const n = document.querySelector('[data-test-correct]');
      if (n) { const o = { bubbles: true, cancelable: true, composed: true }; n.dispatchEvent(new PointerEvent('pointerdown', o)); n.dispatchEvent(new PointerEvent('pointerup', o)); n.dispatchEvent(new MouseEvent('click', o)); }
      await sleep(15);
    } else if (st.hasSolver) { LT.test.solve(); await sleep(15); } else await sleep(10);
  }
  return { timeout: true };
}`;
/** Läuft vor der App: pagehide/beforeunload/unload/visibilitychange-Handler der App werden nie aufgerufen (wie bei einem harten Beenden). */
function noLifecycle() {
  const ow = window.addEventListener.bind(window), od = document.addEventListener.bind(document);
  window.addEventListener = (t, ...r) => (['pagehide', 'beforeunload', 'unload', 'freeze'].includes(t) ? undefined : ow(t, ...r));
  document.addEventListener = (t, ...r) => (t === 'visibilitychange' ? undefined : od(t, ...r));
}
const dumpFn = () => {
  const out = { profile: LT.store.get('profile', null), reise: LT.store.get('reise', null), wissen: LT.store.get('wissenKarten', null), ausmalen: {} };
  LT.store.keys().filter((k) => k.indexOf('ausmalen-') === 0).forEach((k) => { out.ausmalen[k] = LT.store.get(k, null); });
  return out;
};
const nkeys = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);

const KILL = [
  { id: 'sticker', title: 'Runde beendet (Sterne, Sticker, Stufe, Verlauf)', setup: async (p) => { await p.evaluate(() => { LT.progress.setStars(3); LT.progress.settle(); }); }, event: async (p) => { await p.evaluate(() => LT.test.start('zaehlen', 1)); await p.evaluate(`(${PLAY})()`); }, check: (d) => ({ sterne: d.profile.stars >= 1, sticker: d.profile.stickers.length >= 1, runde: !!(d.profile.games.zaehlen && d.profile.games.zaehlen.rounds >= 1), verlauf: !!(d.profile.games.zaehlen && d.profile.games.zaehlen.history.length >= 1) }) },
  { id: 'stern', title: 'Stern(e) gutgeschrieben', event: async (p) => { await p.evaluate(() => { LT.progress.addStars(2); }); }, check: (d) => ({ sterne: d.profile.stars === 2 }) },
  { id: 'kiste', title: 'Schatzkiste geöffnet (Bonus-Sticker + Kisten-Flag)', setup: async (p) => { await p.evaluate(() => { LT.reise.test.completeChapter(0); LT.progress.settle(); }); }, event: async (p) => { await p.evaluate(() => LT.reise.show({ journey: 'reise' })); await p.waitForSelector('.reise-chest', { timeout: 8000 }); await p.evaluate(() => { const c = document.querySelector('.reise-chest.ready') || document.querySelector('.reise-chest:not(.locked):not(.opened)'); c.click(); }); await p.waitForSelector('[data-test="reise-chest"]', { timeout: 5000 }); }, check: (d) => ({ kiste: nkeys(d.reise && d.reise.chests) >= 1, bonus: (d.profile.bonusStickers || 0) >= 1, sticker: d.profile.stickers.length >= 1 }) },
  { id: 'karte', title: 'Forscherkarte', event: async (p) => { await p.evaluate(() => { LT.wissen.addCard(LT.wissen.units[0].id, 0); }); }, check: (d) => ({ karte: nkeys(d.wissen) >= 1 }) },
  { id: 'station', title: 'Reise-Station geschafft', event: async (p) => { const key = await p.evaluate(() => { const c = LT.reise.test.situation('reise').current; return c && c.station && c.station.key; }); await p.evaluate((k) => LT.reise.test.startKey(k), key); await p.waitForFunction(() => LT.test.state().game, null, { timeout: 8000 }); await p.evaluate(`(${PLAY})()`); }, check: (d) => ({ station: nkeys(d.reise && d.reise.done) >= 1, sterne: d.profile.stars >= 1 }) },
  { id: 'einstellung', title: 'Einstellung (Lernstufe) geändert', event: async (p) => { await p.evaluate(() => LT.progress.setSetting('stage', 'klasse1')); }, check: (d) => ({ einstellung: d.profile.settings.stage === 'klasse1' }) },
  { id: 'vokabel', title: 'Vokabel kennengelernt', event: async (p) => { await p.evaluate(() => LT.vocab.markMet('Haus')); }, check: (d) => ({ vokabel: !!(d.profile.vocab && d.profile.vocab.haus) }) },
  { id: 'ausmalen', title: 'Ausmalen: eine Fläche gefärbt', event: async (p) => { await p.evaluate(() => LT.test.start('ausmalen', 1)); await p.waitForSelector('.mal-card', { timeout: 8000 }); await p.evaluate(() => document.querySelector('.mal-card').click()); await p.waitForSelector('.mal-region:not(.mal-bg)', { timeout: 8000 }); await p.evaluate(() => { document.querySelectorAll('.mal-region:not(.mal-bg)')[0].dispatchEvent(new MouseEvent('click', { bubbles: true })); }); }, check: (d) => ({ bild: Object.keys(d.ausmalen).length >= 1 }) },
  { id: 'frisch', title: 'neues Profil: Name, Alter, Lernstufe stehen sofort im Speicher', raw: true, event: async () => {}, check: (d) => ({ profil: !!d.profile && typeof d.profile === 'object' && !!d.profile.settings }) },
];


/* ---------------- gemeinsames Konto für mehrere Tabs (Prüfungen mit zwei Tabs und Konto) ---------------- */
/** Läuft vor der App: window.claude über window.__rpc (Node-Seite hält das Konto, alle Tabs sehen dasselbe – mit Latenz). */
function initShared(o) {
  const snap = (path, d) => ({ id: path.split('/').pop(), exists: d !== undefined && d !== null, data: () => (d == null ? undefined : JSON.parse(JSON.stringify(d))), metadata: { fromCache: false, hasPendingWrites: false } });
  const docRef = (path) => ({
    id: path.split('/').pop(), path,
    get: async () => snap(path, await window.__rpc('get', path)),
    set: async (data) => { await window.__rpc('set', path, data); },
    delete: async () => { await window.__rpc('del', path); },
    onSnapshot: (next) => { let on = true; window.__rpc('get', path).then((d) => { if (on) next(snap(path, d)); }); return () => { on = false; }; },
  });
  const db = {
    doc: docRef,
    collection: (cp) => ({ path: cp, get: async () => { const l = await window.__rpc('list', cp); const docs = l.map((x) => snap(x.path, x.data)); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }; } }),
  };
  window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => 'u1' } : null) };
  window.LT = window.LT || {};
  window.LT.config = Object.assign({ cloud: Object.assign({ reload: false, timeoutMs: 10000, debounceMs: 150 }, o.cfg || {}) }, window.LT.config || {});
  try { sessionStorage.setItem('lt-picked', '1'); } catch (e) { /* egal */ }
}
/** Konto auf der Node-Seite: acct = { Pfad: Dokument }, lat = Latenz je Aufruf (ms, änderbar), fail = Aufrufe scheitern. */
function sharedAccount() {
  const A = { acct: {}, lat: 0, fail: false };
  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
  A.rpc = async (op, path, data) => {
    if (A.lat) await sleepMs(A.lat);
    if (A.fail) throw new Error('unavailable');
    if (op === 'get') return A.acct[path] === undefined ? null : JSON.parse(JSON.stringify(A.acct[path]));
    if (op === 'set') { A.acct[path] = JSON.parse(JSON.stringify(data)); return null; }
    if (op === 'del') { delete A.acct[path]; return null; }
    if (op === 'list') return Object.keys(A.acct).filter((k) => k.indexOf(path + '/') === 0 && k.slice(path.length + 1).indexOf('/') < 0).sort().map((k) => ({ path: k, data: JSON.parse(JSON.stringify(A.acct[k])) }));
    return null;
  };
  A.has = (re) => Object.keys(A.acct).some((k) => re.test(k));
  A.open = async (ctx, errs, env, cfg) => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.exposeFunction('__rpc', A.rpc);
    await p.addInitScript(initShared, { cfg });
    await p.goto(env.url('/index.html?test&cloud=stub'));
    await p.waitForFunction(() => window.LT && window.LT.app && LT.progress && LT.cloud && document.querySelector('#app') && document.querySelector('#app').children.length);
    await p.waitForFunction(() => ['ok', 'error', 'behind'].includes(LT.cloud.status().phase), null, { timeout: 10000 });
    return p;
  };
  return A;
}

const TEILE = { merge: ['merge'], beenden: ['beenden'], konto: ['konto'], runde2: ['runde2'], runde3: ['runde3'], runde4: ['runde4'], tabs1: ['tabs1'], tabs2: ['tabs2'], tabs3: ['tabs3'], tabs4: ['tabs4'], tabs5: ['tabs5'] };
/** Teile (Job speichern-<teil>): merge = Zusammenführen ohne Browser, beenden = 2., konto = 3., runde2 bis runde4 = 4. bis 6.;
    tabs1 bis tabs5 = alles mit mehreren Tabs, in echter Zeit (checks.js: tempo 1): Wie schnell der Browser Schreibvorgänge und Web-Locks von
    Prozess zu Prozess weiterreicht (und das Konto in Node antwortet), lässt sich nicht raffen – mit geraffter App-Uhr prüfte man das Verhältnis der Zeiten falsch.
    Dort stehen die Animationen still: Bis zu 17 offene Tabs zeichneten sonst alle ohne Pause, geprüft wird aber nur, was gespeichert ist. */
module.exports = (teil) => async function speichern(umgebung) {
  const env = !/^tabs/.test(teil) ? umgebung : Object.assign({}, umgebung, {
    newContext: async (o) => {
      const c = await umgebung.newContext(o);
      await c.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        const st = document.createElement('style');
        st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}';
        document.head.append(st);
      }));
      return c;
    },
  });
  const gehoert = teile(TEILE, teil);
  const out = [];
  const add = (name, ok, reason) => out.push(res('Speichern: ' + name, ok, reason));
  const errs = [];
  if (gehoert('merge')) mergeTests(add);

  /* ---------------- 2. Hartes Beenden ---------------- */
  if (gehoert('beenden')) for (const sc of KILL) {
    const ctx = await env.newContext();
    const p1 = await ctx.newPage();
    p1.on('pageerror', (e) => errs.push(String(e)));
    await p1.addInitScript(noLifecycle);
    await p1.goto(env.url('/index.html?test'));
    await p1.waitForFunction(() => window.LT && window.LT.test && window.LT.reise && window.LT.wissen && LT.app && document.querySelector('#app').children.length);
    if (sc.setup) await sc.setup(p1);
    await sc.event(p1);
    // IndexedDB-Spiegel: nach kurzer Zeit (≤ 50 ms Sammelzeit) auch dort – ein Löschen des Browser-Speichers verliert fast nichts
    let idbOk = null;
    if (sc.id === 'stern') {
      await p1.waitForTimeout(200);
      idbOk = await p1.evaluate(() => new Promise((resolve) => {
        const rq = indexedDB.open('lernwelt-test.db', 1);
        rq.onerror = () => resolve('err');
        rq.onsuccess = () => { try { const g = rq.result.transaction('kv').objectStore('kv').getAll(); g.onsuccess = () => resolve(g.result.some((v) => typeof v === 'string' && v.indexOf('"stars":2') >= 0)); g.onerror = () => resolve('err2'); } catch (e) { resolve(String(e)); } };
      }));
    }
    await p1.close(); // hartes Ende direkt nach dem Ereignis (kein pagehide-Handler der App)
    const p2 = await ctx.newPage();
    p2.on('pageerror', (e) => errs.push(String(e)));
    await p2.goto(env.url('/index.html?test'));
    await p2.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
    const d = await p2.evaluate(dumpFn);
    const c = sc.check(d);
    add(`hartes Beenden direkt nach „${sc.title}“: nichts geht verloren`, Object.values(c).every(Boolean), JSON.stringify(c));
    if (idbOk !== null) add('IndexedDB-Spiegel steht 200 ms nach dem Ereignis (Sammelzeit 50 ms)', idbOk === true, String(idbOk));
    await ctx.close();
  }
  /* Runden-Journal: harter Abbruch nach 3 bzw. 2 Aufgaben */
  if (gehoert('beenden')) for (const n of [3, 2]) {
    const ctx = await env.newContext();
    const p1 = await ctx.newPage();
    p1.on('pageerror', (e) => errs.push(String(e)));
    await p1.addInitScript(noLifecycle);
    await p1.goto(env.url('/index.html?test'));
    await p1.waitForFunction(() => window.LT && window.LT.test && LT.app && document.querySelector('#app').children.length);
    await p1.evaluate(() => LT.test.start('zaehlen', 1));
    await p1.evaluate(`(${PLAY})({ stopAfterTasks: ${n} })`);
    const mid = await p1.evaluate(() => ({ round: LT.store.get('profile').round, stars: LT.progress.profile.stars }));
    await p1.close();
    const p2 = await ctx.newPage();
    p2.on('pageerror', (e) => errs.push(String(e)));
    await p2.goto(env.url('/index.html?test'));
    await p2.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
    await p2.waitForFunction(() => { const r = LT.progress.profile.round; return r && r.done; }, null, { timeout: 5000 }).catch(() => {});
    const d = await p2.evaluate(() => ({ stars: LT.progress.profile.stars, g: LT.progress.profile.games.zaehlen || {}, round: LT.progress.profile.round, store: LT.store.get('profile').stars, items: Object.keys(LT.progress.profile.items.zaehlen || {}).length, recovered: !!(LT.app.recovered) }));
    if (n === 3) add('Runden-Journal: nach hartem Abbruch mit 3 Aufgaben wird die Teilrunde gutgeschrieben (Sterne ja, Stufe/Rundenzahl nein)', mid.round && mid.round.r.length === 3 && !mid.round.done && d.stars >= 1 && d.store === d.stars && d.round && d.round.done === 1 && !(d.g.rounds > 0) && d.items >= 1, JSON.stringify({ mid: mid.round, d }));
    else add('Runden-Journal: bei weniger als 3 Aufgaben keine Sterne, Journal wird geschlossen, Aufgaben-Stand bleibt', mid.round && mid.round.r.length === 2 && d.stars === 0 && d.round && d.round.done === 1 && d.items >= 1, JSON.stringify({ mid: mid.round, d }));
    await ctx.close();
  }
  if (gehoert('beenden')) {
    // Teilrunde beim ordentlichen Verlassen (Zurück-Knopf): wie oben, ohne Neustart
    const ctx = await env.newContext();
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(env.url('/index.html?test'));
    await p.waitForFunction(() => window.LT && window.LT.test && LT.app && document.querySelector('#app').children.length);
    await p.evaluate(() => LT.test.start('zaehlen', 1));
    await p.evaluate(`(${PLAY})({ stopAfterTasks: 4 })`);
    await p.evaluate(() => LT.app.showHome());
    const d = await p.evaluate(() => ({ stars: LT.progress.profile.stars, rounds: (LT.progress.profile.games.zaehlen || {}).rounds || 0, level: (LT.progress.profile.games.zaehlen || {}).level || 1, round: LT.progress.profile.round }));
    add('Runde verlassen nach 4 richtigen Aufgaben: Teilrunde zählt die Hälfte der Sterne einer vollen Runde, aufgerundet (2 statt 3), Runde/Stufe nicht, Journal geschlossen', d.stars === 2 && d.rounds === 0 && d.level === 1 && d.round && d.round.done === 1, JSON.stringify(d));
    await ctx.close();
  }

  /* ---------------- 3. Konto (Stub) ---------------- */
  const open = async (o = {}) => {
    const ctx = await env.newContext();
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.addInitScript(initScript, o);
    await page.goto(env.url('/index.html?test&cloud=stub'));
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
    await page.waitForFunction(() => window.LT.cloud && ['ok', 'error', 'off', 'anon', 'behind'].includes(window.LT.cloud.status().phase), null, { timeout: 8000 });
    return page;
  };
  const U = 'data/users/u1/';
  const waitFor = (page, fn, arg, timeout = 6000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const snap = (page) => page.evaluate(() => ({ srv: JSON.parse(JSON.stringify(window.__srv)), local: Object.fromEntries(Object.keys(localStorage).filter((k) => k.indexOf('lernwelt-test.') === 0 && k !== 'lernwelt-test.__saved').map((k) => [k.slice(14), JSON.parse(localStorage.getItem(k))])) }));
  const serverKeys = (page) => page.evaluate(() => { const m = window.__srv['data/users/u1/state']; return m ? JSON.parse(m.parts.map((id) => window.__srv['data/users/u1/' + id].s).join('')).keys : null; });

  if (gehoert('konto')) {
    // Kerndokument: innerhalb von 2 s, ohne auf den ganzen Stand zu warten; < 3 KB
    const a = await open({ cfg: { coreDebounceMs: 800, coreMaxWaitMs: 5000, debounceMs: 5000, maxWaitMs: 15000 }, local: { profile: profileWith(10, 5000) } });
    await waitFor(a, () => !!window.__srv['data/users/u1/state']);
    const t0 = await a.evaluate(() => { window.__t0 = Date.now(); LT.progress.addStars(3); return window.__t0; });
    const ok = await waitFor(a, () => window.__coreS() === 13, null, 3000);
    const dt = await a.evaluate((t) => { const e = window.__log.filter((l) => l.op === 'set' && /\/core\/d\/[^/]+$/.test(l.path) && l.t >= t).pop(); return e ? e.t - t : -1; }, t0);
    const headStars = await a.evaluate(() => window.__srv['data/users/u1/state'].stars);
    const core = await a.evaluate(() => window.__coreDocs()[0]);
    add('Kerndokument: ein neuer Stern steht nach < 2 s im Konto (Wartezeit 0,8 s), der ganze Stand folgt später', ok && dt >= 0 && dt < 2000 && headStars === 10, JSON.stringify({ ok, dt, headStars }));
    add('Kerndokument: klein (< 3 KB), mit Sternen, Bonus-Stickern, Sticker-Anzahl', JSON.stringify(core).length < 3000 && core.s === 13 && core.v === 2 && typeof core.b === 'number' && core.k >= 3, JSON.stringify(core).slice(0, 300));
    await a.context().close();
  }
  if (gehoert('konto')) {
    // größtmöglicher Stand: alle Stationen, Kisten, Karten, Spiele, Sticker, viele Geräte im Beitragsbuch
    const a = await open({});
    const r = await a.evaluate(() => {
      const cat = LT.reise.stationCatalog();
      const keys = {};
      Object.keys(cat).forEach((jk) => { const done = {}; cat[jk].forEach((k) => { done[k] = 'pass'; }); const chests = {}; LT.reise.test.chapters(jk === 'reise' ? 'reise' : 'schule').forEach((c) => { chests[c.id] = true; }); keys[jk] = { done, chests, intros: {}, tries: {} }; });
      const cards = {}; LT.wissen.units.forEach((u) => { cards[u.id] = u.facts.map((_, i) => i); });
      const games = {}; Object.keys(LT.games).forEach((id) => { games[id] = { level: 3, rounds: 999, tasks: 999, firstTry: 9, wrong: 1, maxLevelReached: 3, lastPlayed: 1, history: [], seconds: 1 }; });
      const d = {}; for (let i = 0; i < 10; i++) d['d' + Math.random().toString(36).slice(2, 10)] = 100 + i;
      const profile = Object.assign(LT.progress.profile, { stars: 9999, bonusStickers: 30, stickers: LT.stickers.map((s) => s.id), games, led: { stars: { b: 9000, d }, bonus: { b: 20, d: { x1: 5, x2: 5 } } } });
      const full = LT.merge.coreBuild({ profile, reise: keys.reise, 'reise-schule': keys['reise-schule'], wissenKarten: cards });
      const text = JSON.stringify(full);
      // Rundreise: Dokument → Schlüssel → gleiche Stationen/Karten/Spiele
      const back = LT.merge.coreToKeys(full, { stations: cat, games: Object.keys(LT.games), stickers: LT.stickers.map((s) => s.id) });
      const nDone = (o) => Object.keys((o && o.done) || {}).length;
      return { bytes: text.length, st: nDone(keys.reise) + nDone(keys['reise-schule']), stBack: nDone(back.reise) + nDone(back['reise-schule']), cards: Object.keys(cards).length, cardsBack: Object.keys(back.wissenKarten || {}).length, games: Object.keys(games).length, gamesBack: Object.keys(back.profile.games || {}).length, stickers: back.profile.stickers.length, all: LT.stickers.length };
    });
    add('Kerndokument: auch mit allem Möglichen (alle Stationen, Kisten, Karten, Spiele, Sticker, 10 Geräte) < 3 KB', r.bytes < 3000, JSON.stringify(r));
    add('Kerndokument: Rundreise Dokument → Stand gibt alle Stationen, Karten, Spiele und Sticker zurück', r.st === r.stBack && r.cards === r.cardsBack && r.games === r.gamesBack && r.stickers === r.all, JSON.stringify(r));
    await a.context().close();
  }
  if (gehoert('konto')) {
    // Wiederholung nach Fehler: Backoff, danach gelingt es von selbst; „online“ löst sofort aus
    const a = await open({ cfg: { coreDebounceMs: 60, backoffMs: 200, backoffMaxMs: 1600, budgetBackoffMs: 200, budgetMaxMs: 1600, debounceMs: 100000, maxWaitMs: 100000 }, local: { profile: profileWith(10, 5000) }, stub: {} });
    await waitFor(a, () => !!window.__srv['data/users/u1/state']);
    await a.evaluate(() => { window.__stub.failWrite = true; LT.progress.addStars(1); });
    await a.waitForTimeout(2600);
    const mid = await a.evaluate(() => ({ failures: LT.cloud.stats.failures || 0, core: window.__coreS(), times: window.__log.filter((l) => l.op === 'set' && /\/core\/d\/[^/]+$/.test(l.path)).map((l) => l.t) }));
    const gaps = mid.times.slice(-4).map((t, i, arr) => (i ? t - arr[i - 1] : null)).filter((x) => x !== null);
    await a.evaluate(() => { window.__stub.failWrite = false; });
    const ok = await waitFor(a, () => window.__coreS() === 11, null, 5000);
    add('Wiederholung im Betrieb: nach Fehlern (Netz weg) probiert die App von selbst weiter, mit wachsenden Pausen', mid.failures >= 3 && gaps.length >= 2 && gaps[gaps.length - 1] > gaps[0] * 1.4 && mid.core !== 11, JSON.stringify({ mid: mid.failures, gaps }));
    add('… und sichert, sobald es wieder geht (ohne weiteres Zutun des Kindes)', ok, String(await a.evaluate(() => JSON.stringify(window.__coreDocs()))));
    await a.context().close();
    const b = await open({ cfg: { coreDebounceMs: 60, backoffMs: 60000, backoffMaxMs: 60000, budgetBackoffMs: 60000, budgetMaxMs: 60000, debounceMs: 100000, maxWaitMs: 100000 }, local: { profile: profileWith(10, 5000) } });
    await waitFor(b, () => !!window.__srv['data/users/u1/state']);
    await b.evaluate(() => { window.__stub.failWrite = true; LT.progress.addStars(2); });
    await waitFor(b, () => (LT.cloud.stats.failures || 0) >= 1, null, 3000);
    await b.evaluate(() => { window.__stub.failWrite = false; window.__t1 = Date.now(); window.dispatchEvent(new Event('online')); });
    const ok2 = await waitFor(b, () => window.__coreS() === 12, null, 2500);
    add('Ereignis „online“: Wiederholung sofort (nicht erst nach der langen Pause)', ok2, String(await b.evaluate(() => JSON.stringify(window.__coreDocs()))));
    await b.context().close();
  }
  if (gehoert('konto')) {
    // Höchstwartezeit: Dauerereignisse (alle 150 ms) halten weder das Kerndokument noch den ganzen Stand zurück
    const a = await open({ cfg: { coreDebounceMs: 400, coreMaxWaitMs: 900, debounceMs: 500, maxWaitMs: 1300 }, local: { profile: profileWith(10, 5000) } });
    await waitFor(a, () => !!window.__srv['data/users/u1/state']);
    const r = await a.evaluate(async () => {
      const t0 = Date.now(), c0 = window.__log.length;
      for (let i = 0; i < 24; i++) { LT.progress.addStars(1); await new Promise((r) => setTimeout(r, 150)); }
      const log = window.__log.slice(c0);
      return { ms: Date.now() - t0, core: log.filter((l) => l.op === 'set' && /\/core\/d\/[^/]+$/.test(l.path)).length, head: log.filter((l) => l.op === 'set' && /\/state$/.test(l.path)).length, stars: window.__coreS() };
    });
    add('Höchstwartezeit (maxWait): bei Dauerereignissen (24 Sterne in 3,6 s, nie 400 ms Ruhe) wird trotzdem mehrfach gesichert', r.core >= 3 && r.head >= 2 && r.stars >= 20, JSON.stringify(r));
    await a.context().close();
  }
  if (gehoert('konto')) {
    // Seite wird geschlossen: genau EINE Anfrage (Kerndokument), ohne Lesen
    const a = await open({ cfg: { coreDebounceMs: 60000, coreMaxWaitMs: 60000, debounceMs: 60000, maxWaitMs: 60000 }, local: { profile: profileWith(10, 5000) } });
    await waitFor(a, () => !!window.__srv['data/users/u1/state']);
    const r = await a.evaluate(async () => {
      const c0 = window.__log.length;
      LT.progress.addStars(4);
      window.dispatchEvent(new Event('pagehide'));
      await new Promise((r) => setTimeout(r, 300));
      return { ops: window.__log.slice(c0).map((l) => l.op + ' ' + l.path.replace('data/users/u1/', '')), s: window.__coreS() };
    });
    add('pagehide: genau eine Anfrage (eigenes Kerndokument), kein Lesen, Stern ist im Konto', r.ops.length === 1 && /^set core\/d\/d[0-9a-z]+$/.test(r.ops[0]) && r.s === 14, JSON.stringify(r));
    await a.context().close();
    // Kinderwechsel / „Jetzt sichern“: erst Kerndokument, dann ganzer Stand
    const b = await open({ cfg: { coreDebounceMs: 60000, coreMaxWaitMs: 60000, debounceMs: 60000, maxWaitMs: 60000 }, local: { profile: profileWith(10, 5000) } });
    await waitFor(b, () => !!window.__srv['data/users/u1/state']);
    const r2 = await b.evaluate(async () => { LT.progress.addStars(5); await LT.cloud.saveNow(); const k = window.__coreS(); const order = window.__log.filter((l) => l.op === 'set' && /\/(core\/d\/[^/]+|state)$/.test(l.path)).map((l) => (/\/state$/.test(l.path) ? 'state' : 'core')); return { core: k, state: window.__srv['data/users/u1/state'].stars, order: order.slice(-2) }; });
    add('saveNow (Kinderwechsel, „Jetzt sichern“): Kerndokument zuerst, danach der ganze Stand – beides aktuell', r2.core === 15 && r2.state === 15 && r2.order.join() === 'core,state', JSON.stringify(r2));
    await b.context().close();
  }
  if (gehoert('konto')) {
    // Tageszeit (profile.daily) gehört nicht zum Abgleich
    const a = await open({ cfg: { debounceMs: 150 }, local: { profile: profileWith(10, 5000) } });
    await waitFor(a, () => !!window.__srv['data/users/u1/state']);
    await a.waitForTimeout(400);
    const w0 = await a.evaluate(() => window.__log.filter((l) => l.op === 'set').length);
    const h0 = await a.evaluate(() => LT.cloud._decideLocal().hash);
    const sg0 = await a.evaluate(() => LT.cloud._decideLocal().sig);
    await a.evaluate(() => { LT.progress.profile.daily['2026-01-01'] = 321; LT.progress.save(true); });
    await a.waitForTimeout(700);
    const r = await a.evaluate(() => ({ w: window.__log.filter((l) => l.op === 'set').length, h: LT.cloud._decideLocal().hash, sg: LT.cloud._decideLocal().sig }));
    add('Tageszeit (daily) steht nicht im Fingerabdruck: Änderung → kein Schreiben (Textprüfsumme ändert sich, Fingerabdruck nicht)', r.w === w0 && r.h !== h0 && r.sg === sg0, JSON.stringify({ w0, r }));
    await a.context().close();
  }
  if (gehoert('konto')) {
    // Altes Konto-Format (Kopf v 1 ohne sig, kein Kerndokument): lesbar, nichts geht verloren
    const pg = await open({});
    const seedOld = await pg.evaluate(() => {
      const payload = JSON.stringify({ v: 1, keys: { profile: { version: 1, name: '', createdAt: 1, stars: 209, stickers: ['tiere-0', 'tiere-1'], bonusStickers: 0, freshStickers: [], daily: {}, adventure: null, games: { zaehlen: { level: 2, rounds: 3, tasks: 9, firstTry: 5, wrong: 1, maxLevelReached: 2, lastPlayed: 1, history: [], seconds: 5 } } }, reise: { done: { a: 'pass', b: true }, chests: { c: true }, intros: {}, tries: {} }, wissenKarten: { x: [0, 1] } } });
      const hash = LT.cloud._hash(payload);
      return { 'data/users/u1/state': { v: 1, savedAt: 5000, rev: 3, hash, bytes: payload.length, parts: ['s-' + hash], device: 'alt', writtenAt: 1, progress: 300, stars: 209 }, ['data/users/u1/s-' + hash]: { i: 0, s: payload, t: 1 } };
    });
    await pg.context().close();
    const fresh = await open({ seed: seedOld });
    await waitFor(fresh, () => LT.progress.profile.stars === 209);
    const rf = await fresh.evaluate(() => ({ stars: LT.progress.profile.stars, reise: (LT.store.get('reise') || {}).done, cards: LT.store.get('wissenKarten'), led: LT.progress.profile.led }));
    add('altes Konto (Kopf v 1, ohne sig/Kerndokument): ein frisches Gerät lädt alles (209 Sterne, Stationen, Karten)', rf.stars === 209 && rf.reise && rf.reise.a && rf.reise.b && rf.cards && rf.cards.x && !rf.led, JSON.stringify(rf));
    await fresh.context().close();
    const mine = await open({ seed: seedOld, local: { profile: profileWith(40, 9000, { stickers: ['meer-0'], bonusStickers: 1 }), reise: { done: { z: 'pass' }, chests: {}, intros: {}, tries: {} } } });
    await waitFor(mine, () => { const m = window.__srv['data/users/u1/state']; return m && m.v === 2 && LT.cloud._decideLocal().hash === m.hash; });
    const keys = await serverKeys(mine);
    const rm = await mine.evaluate(() => ({ stars: LT.progress.profile.stars, st: LT.progress.profile.stickers, reise: Object.keys((LT.store.get('reise') || {}).done || {}).sort() }));
    add('altes Konto + lokaler Stand: zusammengeführt (209 Sterne, Stationen a, b, z, Sticker beider Seiten), Kopf jetzt v 2 mit sig', rm.stars >= 209 && rm.reise.join() === 'a,b,z' && rm.st.includes('tiere-0') && rm.st.includes('meer-0') && keys.profile.stars === rm.stars && keys.reise.done.z && !!(await mine.evaluate(() => window.__srv['data/users/u1/state'].sig)), JSON.stringify(rm));
    await mine.context().close();
  }
  if (gehoert('konto')) {
    // Zwei Geräte: jedes spielt für sich (kein Netz zwischen ihnen), dann treffen sie sich im Konto
    const act = (tag, n, ch, card) => async (p) => p.evaluate(({ n, ch, card }) => { const P = LT.progress; P.addStars(n); P.giveBonusSticker(); LT.reise.test.completeChapter(ch); LT.wissen.addCard(LT.wissen.units[0].id, card); P.setSetting('speechRate', n === 5 ? 1 : 0.7); }, { n, ch, card });
    const A = await open({});
    await act('A', 5, 0, 0)(A);
    await waitFor(A, () => !!window.__srv['data/users/u1/state'] && LT.cloud._decideLocal().hash === window.__srv['data/users/u1/state'].hash);
    const sA = await snap(A);
    await A.context().close();
    const B = await open({});
    await act('B', 7, 1, 1)(B);
    await waitFor(B, () => !!window.__srv['data/users/u1/state'] && LT.cloud._decideLocal().hash === window.__srv['data/users/u1/state'].hash);
    const sB = await snap(B);
    await B.context().close();
    // A kommt zurück: lokal A, Konto = B
    const A2 = await open({ seed: sB.srv, local: sA.local });
    await waitFor(A2, () => { const m = window.__srv['data/users/u1/state']; return m && LT.cloud._decideLocal().hash === m.hash && LT.progress.profile.stars >= 12; });
    const rA = await A2.evaluate(() => ({ stars: LT.progress.profile.stars, bonus: LT.progress.profile.bonusStickers, stickers: LT.progress.profile.stickers.length, done: Object.keys((LT.store.get('reise') || {}).done || {}).length, chests: Object.keys((LT.store.get('reise') || {}).chests || {}), cards: (LT.store.get('wissenKarten') || {})[LT.wissen.units[0].id] }));
    const doneA = await A2.evaluate(() => { const ch = LT.reise.test.chapters('reise'); return [ch[0].stations.length, ch[1].stations.length]; });
    const sM = await snap(A2);
    const kM = await serverKeys(A2);
    await A2.context().close();
    add('zwei Geräte: A trifft B im Konto – Sterne addiert (5 + 7), beide Bonus-Sticker, Stationen beider Kapitel, Forscherkarten 0 und 1', rA.stars === 12 && rA.bonus === 2 && rA.done === doneA[0] + doneA[1] && JSON.stringify(rA.cards) === '[0,1]', JSON.stringify({ rA, doneA }));
    add('zwei Geräte: das Konto enthält danach die Vereinigung (Sterne 12, Bonus 2, Stationen, Karten, Sticker ≥ 5)', kM.profile.stars === 12 && kM.profile.bonusStickers === 2 && Object.keys(kM.reise.done).length === doneA[0] + doneA[1] && kM.profile.stickers.length >= 5, JSON.stringify({ s: kM.profile.stars, b: kM.profile.bonusStickers, st: kM.profile.stickers.length }));
    // B kommt zurück und zieht gleich: gleicher Stand, nichts doppelt gezählt
    const B2 = await open({ seed: sM.srv, local: sB.local });
    await waitFor(B2, () => LT.progress.profile.stars >= 12);
    await B2.waitForTimeout(500);
    const rB = await B2.evaluate(() => ({ stars: LT.progress.profile.stars, bonus: LT.progress.profile.bonusStickers, done: Object.keys((LT.store.get('reise') || {}).done || {}).length }));
    const kB = await serverKeys(B2);
    add('zwei Geräte: B holt den zusammengeführten Stand – gleiche Zahlen (12, 2), nichts doppelt gezählt, Konto bleibt gleich', rB.stars === 12 && rB.bonus === 2 && rB.done === doneA[0] + doneA[1] && kB.profile.stars === 12 && M.canon(kB.reise) === M.canon(kM.reise), JSON.stringify(rB));
    await B2.context().close();
  }
  if (gehoert('tabs1')) {
    // Zwei Tabs desselben Geräts schreiben gleichzeitig: nichts geht verloren (kein „letzter gewinnt“)
    const ctx = await env.newContext();
    const t1 = await ctx.newPage(), t2 = await ctx.newPage();
    for (const t of [t1, t2]) { t.on('pageerror', (e) => errs.push(String(e))); }
    await t1.goto(env.url('/index.html?test'));
    await t1.waitForFunction(() => window.LT && window.LT.reise && window.LT.wissen && LT.app && document.querySelector('#app').children.length);
    await t2.goto(env.url('/index.html?test'));
    await t2.waitForFunction(() => window.LT && window.LT.reise && window.LT.wissen && LT.app && document.querySelector('#app').children.length);
    // beide Tabs sind offen und kennen denselben Ausgangsstand; jeder verdient etwas anderes
    await t1.evaluate(() => { const P = LT.progress; P.addStars(3); P.giveBonusSticker(); LT.reise.test.completeChapter(0); LT.wissen.addCard(LT.wissen.units[0].id, 0); P.setSetting('speechRate', 0.7); P.flush(); });
    // Chromium reicht localStorage-Schreibvorgänge zwischen Tabs (Renderer-Prozessen) asynchron weiter (wenige ms): erst warten, bis Tab 2 den Schreibvorgang von Tab 1 sieht –
    // sonst misst der Test den Browser, nicht die App (ein Mensch braucht dafür Sekunden)
    await t2.waitForFunction(() => /\[0\]/.test(localStorage.getItem('lernwelt-test.wissenKarten') || ''));
    await t2.evaluate(() => { const P = LT.progress; P.addStars(4); P.giveBonusSticker(); LT.reise.test.completeChapter(1); LT.wissen.addCard(LT.wissen.units[0].id, 1); P.setSetting('breakMinutes', 25); P.flush(); });
    await t1.waitForTimeout(400);
    const rd = (p) => p.evaluate(() => ({ stars: LT.progress.profile.stars, bonus: LT.progress.profile.bonusStickers, stickers: LT.progress.profile.stickers.length, ls: LT.store.get('profile'), done: Object.keys((LT.store.get('reise') || {}).done || {}).length, cards: (LT.store.get('wissenKarten') || {})[LT.wissen.units[0].id], speechRate: LT.store.get('profile').settings.speechRate, breakMinutes: LT.store.get('profile').settings.breakMinutes }));
    const ch = await t1.evaluate(() => LT.reise.test.chapters('reise').slice(0, 2).map((c) => c.stations.length));
    const a1 = await rd(t1), a2 = await rd(t2);
    const okBoth = (a) => a.ls.stars === 7 && a.ls.bonusStickers === 2 && a.done === ch[0] + ch[1] && JSON.stringify(a.cards) === '[0,1]' && a.ls.stickers.length >= 3 && a.speechRate === 0.7 && a.breakMinutes === 25;
    add('zwei Tabs: Sterne (3 + 4), beide Bonus-Sticker, Stationen beider Kapitel, beide Karten, beide Einstellungen im Speicher', okBoth(a1) || okBoth(a2), JSON.stringify([a1.ls.stars, a1.ls.bonusStickers, a1.done, a1.cards, a1.speechRate, a1.breakMinutes, '|', a2.ls.stars, a2.ls.bonusStickers, a2.done, a2.cards]));
    add('zwei Tabs: beide Tabs zeigen am Ende denselben Stand (Arbeitsstand übernimmt, was der andere Tab schrieb)', a1.stars === 7 && a2.stars === 7 && a1.bonus === 2 && a2.bonus === 2, JSON.stringify([a1.stars, a2.stars, a1.bonus, a2.bonus]));
    await ctx.close();
  }

  /* ---------------- 4. Nachbesserungen (Prüfberichte): Einstellungen nach hartem Beenden, Ersetzen nach Neuladen, Kern je Gerät, zwei Tabs, Pausen ---------------- */
  const CU = 'data/users/u1/';
  const fresh = async (o = {}, url = '/index.html?test&cloud=stub') => {
    const ctx = await env.newContext(o.ctx || {});
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    if (o.clock) await page.clock.install();
    await page.addInitScript(initScript, o);
    await page.goto(env.url(url));
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
    await page.waitForFunction(() => window.LT.cloud && ['ok', 'error', 'off', 'anon', 'behind'].includes(window.LT.cloud.status().phase), null, { timeout: 8000 });
    return page;
  };
  /** Gerät B legt im Konto ein eigenes Kerndokument ab: der Stand des Bildschirms plus n Sterne unter seiner Kennung. */
  const injectDevice = (page, n, id = 'dB') => page.evaluate(({ n, id }) => {
    const p = JSON.parse(JSON.stringify(LT.progress.profile));
    LT.merge.bump(p, 'stars', 'stars', n, id + '.0');
    window.__srv['data/users/u1/core/d/' + id] = Object.assign(LT.merge.coreBuild({ profile: p }), { t: Date.now(), d: id });
  }, { n, id });
  const backupDoc = (page, stars, ms) => page.evaluate(({ stars, ms }) => {
    const keys = JSON.parse(JSON.stringify(LT.cloud._decideLocal().keys));
    keys.profile.stars = stars;
    const payload = JSON.stringify({ v: 1, keys });
    window.__srv['data/users/u1/b' + ms + '-0'] = { i: 0, s: payload, t: ms };
    window.__srv['data/users/u1/backup-' + ms] = { v: 1, kind: 'local', savedAt: ms, hash: LT.cloud._hash(payload), bytes: payload.length, parts: ['b' + ms + '-0'], writtenAt: ms, stars, progress: stars };
  }, { stars, ms });

  if (gehoert('runde2')) {
    // M1: veraltetes localStorage + neuere IndexedDB-Kopie (wie nach SIGKILL): die neuere Einstellung gewinnt, nicht der „größere Text“
    const ctx = await env.newContext();
    const p1 = await ctx.newPage();
    p1.on('pageerror', (e) => errs.push(String(e)));
    await p1.addInitScript(noLifecycle);
    await p1.goto(env.url('/index.html?test'));
    await p1.waitForFunction(() => window.LT && LT.app && document.querySelector('#app').children.length);
    await p1.waitForTimeout(300);
    await p1.evaluate(async () => {
      const old = JSON.parse(JSON.stringify(LT.progress.profile));
      delete old.settingsT;
      old.settings.stage = 'vorschule'; old.settings.speechRate = 0.9; old.savedAt = 1000;
      const neu = JSON.parse(JSON.stringify(old));
      neu.settings.stage = 'klasse1'; neu.settings.speechRate = 0.8; neu.savedAt = 2000;
      localStorage.setItem('lernwelt-test.profile', JSON.stringify(old));
      await new Promise((res) => { const rq = indexedDB.open('lernwelt-test.db', 1); rq.onsuccess = () => { const tx = rq.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(JSON.stringify(neu), 'profile'); tx.objectStore('kv').put(Date.now() + 5000, '__saved'); tx.oncomplete = () => res(); }; });
    });
    await p1.close();
    const p2 = await ctx.newPage();
    p2.on('pageerror', (e) => errs.push(String(e)));
    await p2.goto(env.url('/index.html?test'));
    await p2.waitForFunction(() => window.LT && LT.app && document.querySelector('#app').children.length);
    const r = await p2.evaluate(() => ({ stage: LT.progress.profile.settings.stage, rate: LT.progress.profile.settings.speechRate, ls: LT.store.get('profile').settings.stage, restored: LT.store.restored }));
    add('hartes Beenden: veraltetes localStorage + neuere IndexedDB-Kopie liefert die NEUERE Einstellung (ohne Stempel entscheidet savedAt, nicht der Text)', r.stage === 'klasse1' && r.rate === 0.8 && r.ls === 'klasse1', JSON.stringify(r));
    await ctx.close();
  }
  if (gehoert('runde2')) {
    // 300 Lerninhalte: die Obergrenze kommt aus LT.progress.ITEM_MAX (EINE Quelle), Zusammenführen kappt nie stärker als die App
    const pg = await fresh({});
    const r = await pg.evaluate(() => {
      const items = {}; for (let i = 0; i < 300; i++) items['k' + i] = { b: i % 6, d: 1, n: 1, w: 0, t: i };
      const a = Object.assign({}, LT.progress.profile, { items: { zaehlen: items } });
      const same = (x, y) => LT.merge.same(x, y);
      const n200 = Object.keys(LT.merge.profile(a, a).items.zaehlen).length;
      LT.progress.ITEM_MAX = 500;
      const m = LT.merge.profile(a, a);
      const out = { n200, n500: Object.keys(m.items.zaehlen).length, idem: same(LT.merge.profile(m, m), m), keys: Object.keys(LT.merge.keys({ profile: a }, { profile: a }).profile.items.zaehlen).length };
      LT.progress.ITEM_MAX = 200;
      return out;
    });
    add('Obergrenze Lerninhalte: Zusammenführen liest LT.progress.ITEM_MAX (200 → 200; 500 → 300 bleiben, idempotent), nicht fest 200', r.n200 === 200 && r.n500 === 300 && r.idem && r.keys === 300, JSON.stringify(r));
    await pg.context().close();
  }
  if (gehoert('runde2')) {
    // M2: „Sicherheitskopie wiederherstellen“ ersetzt auch nach dem Neuladen (Produktivpfad reload: true) – der höhere Kern eines anderen Geräts kommt nicht zurück
    const page = await fresh({ persist: true, cfg: { reload: true, coreDebounceMs: 60 }, local: { profile: profileWith(100, 5000) } });
    await waitFor(page, () => !!window.__srv['data/users/u1/state'] && window.__coreS() === 100, null, 6000);
    await page.evaluate(() => { window.__before = 1; });
    await backupDoc(page, 100, Date.now() - 5000);
    await injectDevice(page, 50, 'dB');
    await page.evaluate(() => LT.cloud._core.cycle());
    const adopted = await page.evaluate(() => LT.progress.profile.stars);
    await waitFor(page, () => (window.__srv['data/users/u1/state'] || {}).stars === 150, null, 5000);
    const id = await page.evaluate(() => Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).sort().pop().split('/').pop());
    await page.evaluate((id) => { LT.cloud.restoreBackup(id); }, id);
    await page.waitForFunction(() => !window.__before && window.LT && LT.cloud && LT.app && document.querySelector('#app') && document.querySelector('#app').children.length, null, { timeout: 15000 });
    await page.waitForFunction(() => ['ok', 'error'].includes(LT.cloud.status().phase), null, { timeout: 8000 });
    await waitFor(page, () => window.__coreS() === 100 && !window.__srv['data/users/u1/core/d/dB'], null, 6000);
    await page.waitForTimeout(600);
    const r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, ls: LT.store.get('profile').stars, core: window.__coreS(), docs: Object.keys(window.__srv).filter((k) => /\/core(\/d\/[^/]+)?$/.test(k)).map((k) => k.split('/').slice(3).join('/')), head: (window.__srv['data/users/u1/state'] || {}).stars, flag: (LT.store.get('cloudSync') || {}).replace || '' }));
    add('Sicherheitskopie wiederherstellen (mit Neuladen): der Stand der Kopie (100) gilt weiter – lokal, im Kern und im Konto; der höhere Kern eines anderen Geräts (150) kommt nicht zurück', adopted === 150 && r.stars === 100 && r.ls === 100 && r.core === 100 && r.head === 100 && r.docs.length === 1 && !r.flag, JSON.stringify({ adopted, r }));
    await page.context().close();
  }
  if (gehoert('runde2')) {
    // Datei-Import: ersetzt lokal UND den Kern im Konto (kein Zurückholen des höheren Kerns)
    const page = await fresh({ cfg: { coreDebounceMs: 60 }, local: { profile: profileWith(100, 5000) } });
    await waitFor(page, () => !!window.__srv['data/users/u1/state'] && window.__coreS() === 100, null, 6000);
    const file = await page.evaluate(() => JSON.stringify(LT.progress.profile));
    await injectDevice(page, 50, 'dB');
    await page.evaluate(() => LT.cloud._core.cycle());
    await waitFor(page, () => LT.progress.profile.stars === 150 && (window.__srv['data/users/u1/state'] || {}).stars === 150, null, 5000);
    await page.evaluate((f) => { LT.progress.importJSON(f); }, file); // Datei mit 100 Sternen
    await waitFor(page, () => window.__coreS() === 100 && !window.__srv['data/users/u1/core/d/dB'], null, 5000);
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, core: window.__coreS(), dB: !!window.__srv['data/users/u1/core/d/dB'], flag: (LT.store.get('cloudSync') || {}).replace || '' }));
    const head = await waitFor(page, () => (window.__srv['data/users/u1/state'] || {}).stars === 100, null, 5000);
    add('Datei-Import: der Kern im Konto wird ersetzt (100 statt 150), lokal bleibt 100, Marker danach gelöscht', r.stars === 100 && r.core === 100 && !r.dB && !r.flag && head, JSON.stringify(r));
    await page.context().close();
  }
  if (gehoert('runde2')) {
    // „Aus dem Konto laden“: das eigene Kerndokument folgt dem geladenen Stand (nicht seinem früheren höheren Inhalt); Dokumente anderer Geräte bleiben
    const page = await fresh({ cfg: { coreDebounceMs: 60 }, local: { profile: profileWith(100, 5000) } });
    await waitFor(page, () => !!window.__srv['data/users/u1/state'] && window.__coreS() === 100, null, 6000);
    await page.evaluate(() => {
      const keys = JSON.parse(JSON.stringify(LT.cloud._decideLocal().keys));
      keys.profile.stars = 90;
      const payload = JSON.stringify({ v: 1, keys }), hash = LT.cloud._hash(payload);
      window.__srv['data/users/u1/s-' + hash] = { i: 0, s: payload, t: Date.now() };
      window.__srv['data/users/u1/state'] = { v: 2, savedAt: Date.now() + 1000, rev: 9, hash, sig: 'sigX', bytes: payload.length, parts: ['s-' + hash], device: 'dX', writtenAt: Date.now(), progress: 90, stars: 90 };
    });
    const r0 = await page.evaluate(() => LT.cloud.loadNow().then((r) => r.result));
    await waitFor(page, () => window.__coreS() === 90, null, 5000);
    const r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, core: window.__coreDocs().map((d) => d.s) }));
    add('Aus dem Konto laden: lokal 90 (Konto), das eigene Kerndokument folgt (90, nicht der frühere höhere Stand 100)', r0 === 'imported' && r.stars === 90 && r.core.length === 1 && r.core[0] === 90, JSON.stringify({ r0, r }));
    await page.context().close();
  }
  if (gehoert('runde2')) {
    // M3: Kerndokument je Gerät – der Beacon eines Geräts kann das eines anderen nicht überschreiben; altes core wird gelesen; Aufräumen begrenzt
    const page = await fresh({ cfg: { coreDebounceMs: 60000, coreMaxWaitMs: 60000, debounceMs: 60000, maxWaitMs: 60000 }, local: { profile: profileWith(100, 5000) } });
    await waitFor(page, () => !!window.__srv['data/users/u1/state'], null, 6000);
    await page.evaluate(() => LT.cloud._core.cycle());
    await injectDevice(page, 20, 'dB'); // B: 120 im Konto, A weiß es noch nicht
    const r = await page.evaluate(async () => {
      LT.progress.addStars(5);
      window.dispatchEvent(new Event('pagehide')); // Beacon von A (ohne Lesen)
      await new Promise((r) => setTimeout(r, 300));
      const docs = Object.fromEntries(Object.keys(window.__srv).filter((k) => /\/core\/d\/[^/]+$/.test(k)).map((k) => [k.split('/').pop(), window.__srv[k].s]));
      return docs;
    });
    const mine = await page.evaluate(() => LT.progress.deviceId());
    add('Kern je Gerät: der Beacon von A (105) lässt das Dokument von B (120) unberührt – ein frisches Gerät sieht 120', r.dB === 120 && r[mine] === 105 && Math.max(...Object.values(r)) === 120, JSON.stringify({ r, mine }));
    // A liest B beim nächsten Zyklus und übernimmt (nur aufwärts)
    await page.evaluate(() => LT.progress.addStars(1));
    await page.evaluate(() => LT.cloud._core.cycle());
    const up = await page.evaluate(() => LT.progress.profile.stars);
    add('Kern je Gerät: A übernimmt das Mehrwissen von B (120 + eigene 6 = 126, nichts doppelt, nichts weniger)', up === 126, String(up));
    // das alte einzelne Dokument „core“ (ältere Programmstände) wird weiter gelesen
    await page.evaluate(() => { const p = JSON.parse(JSON.stringify(LT.progress.profile)); LT.merge.bump(p, 'stars', 'stars', 10, 'dOld.0'); window.__srv['data/users/u1/core'] = Object.assign(LT.merge.coreBuild({ profile: p }), { t: Date.now(), d: 'dOld' }); window.__coreCyc = 0; });
    await page.evaluate(() => { for (let i = 0; i < 5; i++) { LT.progress.addStars(0); } });
    let gotOld = false;
    for (let i = 0; i < 6 && !gotOld; i++) { await page.evaluate(() => LT.cloud._core.cycle()); gotOld = (await page.evaluate(() => LT.progress.profile.stars)) >= 136; }
    add('Kern je Gerät: das alte einzelne Dokument „core“ wird weiter mitgelesen (Altformat-Kompatibilität)', gotOld, String(await page.evaluate(() => LT.progress.profile.stars)));
    // Aufräumen: höchstens 8 Dokumente, die ältesten fremden gehen nach dem Übernehmen
    await page.evaluate(() => {
      for (let i = 0; i < 10; i++) { const p = JSON.parse(JSON.stringify(LT.progress.profile)); LT.merge.bump(p, 'stars', 'stars', 1, 'dZ' + i + '.0'); window.__srv['data/users/u1/core/d/dZ' + i] = Object.assign(LT.merge.coreBuild({ profile: p }), { t: 1000 + i, d: 'dZ' + i }); }
    });
    await page.evaluate(() => LT.cloud._core.cycle());
    const left = await page.evaluate(() => Object.keys(window.__srv).filter((k) => /\/core\/d\/[^/]+$/.test(k)).map((k) => k.split('/').pop()).sort());
    const st = await page.evaluate(() => LT.progress.profile.stars);
    add('Kern je Gerät: höchstens 8 Dokumente bleiben (die ältesten fremden gehen), ihr Inhalt ist vorher übernommen (alle 10 Beiträge im Stand)', left.length === 8 && left.includes('dZ9') && !left.includes('dZ0') && st >= 136 + 10, JSON.stringify({ left, st }));
    await page.context().close();
  }
  if (gehoert('tabs1')) {
    // L1: zwei Tabs, dichter Takt (wie ein Lost-Update-Test mit zwei echten Tabs): keine Sterne gehen verloren – jeder Tab hat einen eigenen Eintrag im Beitragsbuch
    const ctx = await env.newContext();
    const mk = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(env.url('/index.html?test')); await p.waitForFunction(() => window.LT && LT.app && LT.progress && LT.store && document.querySelector('#app').children.length); await p.evaluate(() => LT.store.ready); await p.waitForTimeout(150); return p; };
    const A = await mk();
    await A.evaluate(() => { LT.progress.setStars(50); LT.progress.settle(); LT.progress.addStars(1); });
    const B = await mk();
    let nA = 0, nB = 0;
    const loop = (pg, mod, off, base, jit, bonus) => (async () => { let n = 0; for (let i = 0; i < 40; i++) { const k = 1 + ((i + off) % mod); await pg.evaluate(`(() => { LT.progress.addStars(${k}); ${bonus && i % 10 === 0 ? 'LT.progress.giveBonusSticker();' : ''} })()`); n += k; await new Promise((r) => setTimeout(r, base + (i % 4) * jit)); } return n; })();
    [nA, nB] = await Promise.all([loop(A, 3, 0, 15, 10, true), loop(B, 3, 1, 12, 13, true)]);
    await A.waitForTimeout(1200);
    const rd = (p) => p.evaluate(() => ({ mem: LT.progress.profile.stars, ls: LT.store.get('profile').stars, bonus: LT.store.get('profile').bonusStickers, ids: Object.keys(((LT.store.get('profile').led || {}).stars || {}).d || {}) }));
    const [ra, rb] = [await rd(A), await rd(B)];
    const want = 51 + nA + nB;
    add('zwei Tabs im dichten Takt (2 × 40 Zuwächse im 12–45-ms-Takt): kein einziger Stern geht verloren, beide Tabs und der Speicher zeigen die Summe', ra.ls === want && rb.ls === want && ra.mem === want && rb.mem === want && ra.bonus === 8 && rb.bonus === 8, JSON.stringify({ want, ra, rb }));
    add('zwei Tabs: jeder Tab hat seinen eigenen Eintrag im Beitragsbuch (zwei Plätze, gleiche Geräte-Id), die Zahl der Schlüssel bleibt klein', ra.ids.length >= 2 && ra.ids.length <= 4 && new Set(ra.ids.map((x) => x.split('.')[0])).size === 1, JSON.stringify(ra.ids));
    await ctx.close();
  }
  if (gehoert('runde2')) {
    // Backups: zwei Geräte im Wechsel füllen den Ring nicht (verlustfreies Zusammenführen braucht keine Kopie)
    const page = await fresh({ cfg: { coreDebounceMs: 60000, coreMaxWaitMs: 60000, debounceMs: 60000, maxWaitMs: 60000 }, local: { profile: profileWith(100, 5000) } });
    await waitFor(page, () => !!window.__srv['data/users/u1/state'] && LT.cloud._decideLocal().hash === window.__srv['data/users/u1/state'].hash, null, 6000);
    const swaps = 8;
    for (let i = 0; i < swaps; i++) {
      // Gerät B schreibt einen neuen Stand ins Konto (eigene Sterne unter eigener Kennung) …
      await page.evaluate((i) => {
        const keys = JSON.parse(window.__srv['data/users/u1/' + window.__srv['data/users/u1/state'].parts[0]].s).keys;
        LT.merge.bump(keys.profile, 'stars', 'stars', 2, 'dB.0');
        keys.profile.daily = { '2026-01-01': 100 + i };
        const payload = JSON.stringify({ v: 1, keys }), hash = LT.cloud._hash(payload);
        window.__srv['data/users/u1/s-' + hash] = { i: 0, s: payload, t: Date.now() };
        window.__srv['data/users/u1/state'] = { v: 2, savedAt: Date.now() + 5000 + i, rev: 10 + i, hash, sig: 'sigB' + i, bytes: payload.length, parts: ['s-' + hash], device: 'dB', writtenAt: Date.now(), progress: 1, stars: keys.profile.stars };
      }, i);
      // … Gerät A spielt weiter und gleicht ab (Zusammenführen)
      await page.evaluate(() => LT.progress.addStars(1));
      await page.evaluate(() => LT.cloud.saveNow());
    }
    const r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, acct: (window.__srv['data/users/u1/state'] || {}).stars, backups: Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).length, merges: LT.cloud.stats.merges || 0 }));
    add('Zusammenführen: acht Wechsel zweier Geräte legen keine Sicherheitskopien an (nichts wurde ersetzt), nichts geht verloren (100 + 8 × 2 + 8 = 124)', r.stars === 124 && r.acct === 124 && r.backups === 0 && r.merges >= 6, JSON.stringify(r));
    // wirklich ersetzt (Wiederherstellen) → Kopie, Ring bleibt bei höchstens 10
    await page.evaluate(() => { for (let i = 0; i < 12; i++) { const ms = Date.now() - 100000 + i; const payload = JSON.stringify({ v: 1, keys: { profile: { version: 1, stars: i, stickers: [], games: {} } } }); window.__srv['data/users/u1/b' + ms + '-0'] = { i: 0, s: payload, t: ms }; window.__srv['data/users/u1/backup-' + ms] = { v: 1, kind: 'server', savedAt: ms, hash: LT.cloud._hash(payload), bytes: payload.length, parts: ['b' + ms + '-0'], writtenAt: ms, stars: i, progress: i }; } });
    const before = await page.evaluate(() => Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).length);
    const id = await page.evaluate(() => Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).sort()[3].split('/').pop());
    await page.evaluate((id) => LT.cloud.restoreBackup(id), id);
    const after = await page.evaluate(() => Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).length);
    add('Wiederherstellen ersetzt wirklich: der jetzige Stand kommt als Kopie ins Konto, der Ring bleibt bei höchstens 10', before === 12 && after <= 10 && after >= 1, JSON.stringify({ before, after }));
    await page.context().close();
  }
  if (gehoert('runde2')) {
    // Pausen (Backoff) bremsen wirklich: offline 5 Minuten (künstliche Uhr), das Kind spielt weiter → Versuche im Takt der Pausen, nicht im Takt des Spielens
    const prodCfg = { debounceMs: 5000, maxWaitMs: 15000, coreDebounceMs: 800, coreMaxWaitMs: 5000, timeoutMs: 10000, backoffMs: 2000, backoffMaxMs: 60000, budgetBackoffMs: 15000, budgetMaxMs: 300000 };
    const scenario = async (stub, secs, label) => {
      const page = await fresh({ clock: true, cfg: prodCfg, local: { profile: profileWith(10, 5000) } });
      const t0 = await page.evaluate(() => Date.now());
      await page.clock.pauseAt(t0 + 1000);
      const run = (ms) => page.clock.runFor(ms);
      for (let i = 0; i < 40; i++) { await run(500); if (await page.evaluate(() => !!window.__srv['data/users/u1/state'] && window.__coreS() >= 10)) break; }
      await run(6000);
      const n0 = await page.evaluate(() => window.__log.length);
      await page.evaluate((st) => Object.assign(window.__stub, st), stub);
      for (let t = 0; t < secs; t += 6) {
        await page.evaluate((t) => { LT.progress.recordTask('zaehlen', { firstTry: true, wrong: 0 }); if (t % 30 === 24) LT.progress.addStars(2); }, t);
        await run(6000);
      }
      const r = await page.evaluate((n0) => {
        const log = window.__log.slice(n0);
        return { req: log.length, full: log.filter((l) => l.op === 'set' && /\/(state|s-[^/]+)$/.test(l.path)).length, st: { f: LT.cloud.stats.failures, lb: LT.cloud.stats.lastBackoff, lbc: LT.cloud.stats.lastBackoff_core, lbf: LT.cloud.stats.lastBackoff_full }, local: LT.store.get('profile').stars };
      }, n0);
      await page.context().close();
      return r;
    };
    const off = await scenario({ failRead: true, failWrite: true, failCode: 'unavailable' }, 300, 'offline');
    add('Backoff bremst: 5 Minuten offline (Netz weg, Kind spielt weiter): höchstens 90 Anfragen (Takt der Pausen 2–60 s, nicht der des Spielens), lokal bleibt alles', off.req > 0 && off.req <= 90 && off.local >= 14 && off.st.lb >= 30000, JSON.stringify(off));
    const bud = await scenario({ failRead: true, failWrite: true, failCode: 'resource_exhausted' }, 300, 'budget');
    add('Aufrufbudget erschöpft (resource_exhausted): längere Pausen (15 s … 5 min), 5 Minuten höchstens 24 Anfragen', bud.req > 0 && bud.req <= 24 && bud.st.lb >= 60000, JSON.stringify(bud));
    const lane = await scenario({ failWrite: true, failPath: '/(state|s-[^/]+)$', failCode: 'resource_exhausted' }, 240, 'lane');
    add('Pausen je Spur getrennt: schlägt nur der ganze Stand fehl (Kerndokument gelingt), löscht der Erfolg der Kern-Spur dessen Pause nicht – höchstens 9 Schreibvorgänge in 4 Minuten (ohne getrennte Spuren wären es ≥ 16: alle 15 s)', lane.full > 0 && lane.full <= 9, JSON.stringify(lane));
  }
  if (gehoert('runde2')) {
    // Journal: Export ohne Runden-Journal; Import ignoriert es
    const pg = await fresh({});
    const r = await pg.evaluate(() => {
      const P = LT.progress;
      P.beginRound('zaehlen', { level: 1, total: 5 });
      for (let i = 0; i < 3; i++) P.recordTask('zaehlen', { firstTry: true, wrong: 0 });
      const text = P.exportJSON();
      const withRound = JSON.stringify(Object.assign({}, P.profile));
      const full = LT.profiles ? LT.profiles.exportFull(LT.store.profile()) : null;
      const exported = JSON.parse(text);
      const open = !!P.profile.round;
      P.importJSON(withRound);
      return { open, exportRound: 'round' in exported, fullRound: full ? 'round' in JSON.parse(full).keys.profile : null, afterImport: P.profile.round === undefined };
    });
    add('Export enthält kein Runden-Journal; ein Import (auch einer Datei, die eines enthält) öffnet es nicht wieder', r.open && !r.exportRound && r.fullRound === false && r.afterImport, JSON.stringify(r));
    await pg.context().close();
  }
  if (gehoert('runde2')) {
    // Journal ohne Web-Locks (file://, Sandbox-Rahmen): konservativ – erst anrechnen, wenn die letzte Aufgabe lange genug her ist (Tests: 3 s)
    const nolocks = () => { try { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); } catch (e) { /* egal */ } };
    const ctx = await env.newContext();
    const p1 = await ctx.newPage();
    p1.on('pageerror', (e) => errs.push(String(e)));
    await p1.addInitScript(noLifecycle);
    await p1.goto(env.url('/index.html?test'));
    await p1.waitForFunction(() => window.LT && window.LT.test && LT.app && document.querySelector('#app').children.length);
    await p1.evaluate(() => LT.test.start('zaehlen', 1));
    await p1.evaluate(`(${PLAY})({ stopAfterTasks: 3 })`);
    await p1.close();
    const p2 = await ctx.newPage();
    p2.on('pageerror', (e) => errs.push(String(e)));
    await p2.addInitScript(nolocks);
    // „Eben“ heißt: ungefähr dann, wenn diese Seite fertig geladen ist (Laden dauert im Zeitraffer etwa 4 s App-Zeit). Mitgeschrieben wird in der Seite,
    // wie alt die letzte Aufgabe beim Anrechnen ist – so ist das Ergebnis auch richtig, wenn der Rechner langsamer lädt
    await p2.addInitScript(() => {
      const k = Object.keys(localStorage).find((x) => /profile$/.test(x)), p = JSON.parse(localStorage.getItem(k)), t = Date.now() + (window.__tempo ? 4000 : 0);
      p.round.t = t; localStorage.setItem(k, JSON.stringify(p));
      const uhr = setInterval(() => {
        const q = window.LT && LT.app && LT.progress && LT.progress.profile;
        if (!q || !q.round) return;
        if (!window.__erst) window.__erst = { offen: !q.round.done, sterne: q.stars, alter: Date.now() - t };
        if (q.round.done) { window.__alt = Date.now() - t; clearInterval(uhr); }
      }, 4);
    });
    await p2.goto(env.url('/index.html?test'));
    await p2.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
    const later = await waitFor(p2, () => { const r = LT.progress.profile.round; return r && r.done && LT.progress.profile.stars >= 1 && window.__alt !== undefined; }, null, 9000);
    const early = await p2.evaluate(() => ({ erst: window.__erst, alt: window.__alt, locks: !!navigator.locks, grenze: LT.progress.RECOVER_AGE_MS }));
    const wartet = early.erst && (early.erst.alter >= 3000 || (early.erst.offen && early.erst.sterne === 0)) && early.alt >= 3000 && early.grenze === 3000;
    add('Journal ohne Web-Locks: eine frische Runde (letzte Aufgabe eben) wird NICHT sofort angerechnet, später (nach der Wartezeit) einmalig', !early.locks && wartet && later, JSON.stringify({ early, later }));
    await ctx.close();
  }
  if (gehoert('runde2')) {
    // Teilrunde: höchstens die Hälfte (aufgerundet) der Sterne einer vollen Runde, mindestens 1
    const pg = await fresh({});
    const r = await pg.evaluate(() => [1, 2, 3].map((full) => LT.progress.partialStars(full)));
    add('Teilrunde: Sterne = Hälfte der vollen Runde aufgerundet (3 → 2, 2 → 1, 1 → 1)', JSON.stringify(r) === '[1,1,2]', JSON.stringify(r));
    await pg.context().close();
  }
  if (gehoert('runde2')) {
    // Handy: das Auswahlfenster der Sicherheitskopien – „Abbrechen“ bleibt sichtbar (klebt unten), auch mit 10 Kopien
    const page = await fresh({ ctx: { viewport: { width: 375, height: 667 } }, local: { profile: profileWith(30, 5000) } });
    await waitFor(page, () => !!window.__srv['data/users/u1/state'], null, 6000);
    for (let i = 0; i < 10; i++) await backupDoc(page, 10 + i, Date.now() - 100000 + i * 1000);
    await page.evaluate(() => { LT.app.showParents('settings'); Array.from(document.querySelectorAll('.p-cloud button')).find((b) => /Sicherheitskopie wiederherstellen/.test(b.textContent)).click(); });
    await page.waitForSelector('.overlay .p-backup', { timeout: 6000 });
    await page.waitForTimeout(700);
    const r = await page.evaluate(() => { const rows = document.querySelectorAll('.overlay .p-backup').length; const c = Array.from(document.querySelectorAll('.overlay button')).find((b) => /Abbrechen/.test(b.textContent)).getBoundingClientRect(); return { rows, top: Math.round(c.top), bottom: Math.round(c.bottom), vh: innerHeight }; });
    add('Handy (375 × 667), 10 Sicherheitskopien: „Abbrechen“ ist ohne Scrollen sichtbar', r.rows === 10 && r.top >= 0 && r.bottom <= r.vh, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------------- 5. Nachbesserungen Runde 3 (zweite Prüfung): Tabs, Journal, Einstellungen im Konto-Pfad, Kern-Stumpf, Konto-Randfälle ---------------- */
  if (gehoert('tabs4')) {
    // A: 3 und 4 Tabs schreiben dicht (je Tab ein eigener Platz, Maximum je Schlüssel): keine Aufblähung UND kein Verlust, Beitrag je Platz exakt
    for (const NT of [3, 4]) {
      const N = 45;
      const ctx = await env.newContext();
      const mk = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(env.url('/index.html?test')); await p.waitForFunction(() => window.LT && LT.app && LT.progress && LT.store && document.querySelector('#app').children.length); await p.evaluate(() => LT.store.ready); await p.waitForTimeout(200); return p; };
      const tabs = [await mk()];
      await tabs[0].evaluate(() => { LT.progress.setStars(100); LT.progress.settle(); });
      await tabs[0].waitForTimeout(200);
      for (let i = 1; i < NT; i++) tabs.push(await mk());
      await Promise.all(tabs.map((pg) => pg.evaluate(async (n) => { for (let i = 0; i < n; i++) { LT.progress.addStars(1); LT.progress.giveBonusSticker(); await new Promise((r) => setTimeout(r, i % 3)); } LT.progress.flush(); }, N))); // flush: Hintergrund-Tabs drosseln Zeitgeber (250-ms-Entprellung dauert dort bis zu 1 s) – das letzte Vormerken sofort ablegen
      // Ein überschriebener Schreibvorgang (stale Lesen zwischen Prozessen) heilt sich beim nächsten Schreiben eines Tabs – in Hintergrund-Tabs mit gedrosselten Zeitgebern bis zu einigen Sekunden: auf den Endstand warten
      await tabs[NT - 1].waitForFunction(([w, b]) => { const l = LT.store.get('profile'); return l.stars === w && l.bonusStickers === b; }, [100 + NT * N, NT * N], { timeout: 9000 }).catch(() => {});
      await tabs[0].waitForTimeout(600);
      const rs = [];
      for (const pg of tabs) rs.push(await pg.evaluate(() => { const l = LT.store.get('profile'); return { mem: LT.progress.profile.stars, ls: l.stars, bonus: l.bonusStickers, bmem: LT.progress.profile.bonusStickers, d: Object.values(l.led.stars.d).sort((a, b) => a - b), bd: l.led.bonus.d, bb: l.led.bonus.b }; }));
      const want = 100 + NT * N;
      const ok = rs.every((r) => r.ls === want && r.mem === want && r.bonus === NT * N) && rs[0].d.length === NT && rs[0].d.every((v) => v === N);
      add(`${NT} Tabs schreiben dicht (je ${N} Sterne + Bonus-Sticker): genau ${want} Sterne und ${NT * N} Bonus-Sticker – keine Aufblähung, kein Verlust, Beitrag je Platz exakt`, ok, JSON.stringify(rs));
      await ctx.close();
    }
  }
  if (gehoert('tabs5')) {
    // A2: ohne Web-Locks (Fallback) und der 17. Tab nutzen einen eigenen Zufallsschlüssel <Gerät>.r<Zufall> (Einzelschreiber), nie die Geräte-Id allein
    const ctx = await env.newContext();
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.addInitScript(() => { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); });
    await pg.goto(env.url('/index.html?test'));
    await pg.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length);
    const id1 = await pg.evaluate(() => ({ tab: LT.progress.tabId(), dev: LT.progress.deviceId() }));
    add('ohne Web-Locks: der Tab nutzt einen eigenen Zufallsschlüssel <Gerät>.r<Zufall> (Einzelschreiber), nicht die Geräte-Id allein und keinen geteilten Platz', id1.tab.startsWith(id1.dev + '.r') && /^d[0-9a-z]+\.r[0-9a-z]{5}$/.test(id1.tab), JSON.stringify(id1));
    await pg.reload();
    await pg.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length);
    const id2 = await pg.evaluate(() => LT.progress.tabId());
    add('ohne Web-Locks: ein neu geladener Tab behält seinen Schlüssel (sessionStorage) – keine neue Zeile im Beitragsbuch je Neuladen', id2 === id1.tab, JSON.stringify([id1.tab, id2]));
    await ctx.close();
    const c2 = await env.newContext();
    const pgs = [];
    for (let i = 0; i < 17; i++) { const p = await c2.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(env.url('/index.html?test')); await p.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length); await p.evaluate(() => LT.store.ready); pgs.push(p); }
    await pgs[16].waitForTimeout(500);
    const ids = [];
    for (const p of pgs) ids.push(await p.evaluate(() => LT.progress.tabId()));
    const slots = ids.map((x) => (x.indexOf('.') < 0 ? '' : x.split('.')[1]));
    add('17 gleichzeitige Tabs: 16 belegen je einen eigenen Platz (kein Platz doppelt), der 17. nimmt einen eigenen Zufallsschlüssel (Einzelschreiber, kein geteilter Schlüssel)', new Set(slots.slice(0, 16)).size === 16 && slots.slice(0, 16).every((x) => /^[0-9a-f]$/.test(x)) && /^r[0-9a-z]{5}$/.test(slots[16]), JSON.stringify(slots));
    // alle 17 schreiben im dichten Takt: nichts geht verloren, nichts wird doppelt gezählt, das Buch hat genau 17 Schlüssel (keine Aufblähung)
    await pgs[0].evaluate(() => { LT.progress.setStars(10); LT.progress.settle(); });
    await Promise.all(pgs.map((p) => p.evaluate(async () => { for (let i = 0; i < 12; i++) { LT.progress.addStars(1); await new Promise((r) => setTimeout(r, i % 4)); } LT.progress.flush(); })));
    await pgs[16].waitForFunction(() => LT.store.get('profile').stars === 10 + 17 * 12, null, { timeout: 12000 }).catch(() => {});
    await pgs[0].waitForTimeout(500);
    const l17 = await pgs[16].evaluate(() => { const l = LT.store.get('profile'); return { s: l.stars, mem: LT.progress.profile.stars, n: Object.keys(l.led.stars.d).length }; });
    add('17 Tabs schreiben dicht (je 12 Sterne): genau 10 + 17 × 12 Sterne – auch der 17. Tab ohne Platz verliert nichts und zählt nichts doppelt, 17 Schlüssel im Buch', l17.s === 10 + 17 * 12 && l17.mem === l17.s && l17.n === 17, JSON.stringify(l17));
    await c2.close();
    // ohne Web-Locks: drei Tabs im dichten Takt (früher: gemeinsamer Schlüssel, Summenregel – Verluste/Doppelzählung)
    const c3 = await env.newContext();
    const nl = [];
    for (let i = 0; i < 3; i++) { const p = await c3.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.addInitScript(() => { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); }); await p.goto(env.url('/index.html?test')); await p.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length); await p.evaluate(() => LT.store.ready); nl.push(p); }
    await nl[0].evaluate(() => { LT.progress.setStars(10); LT.progress.settle(); });
    await Promise.all(nl.map((p) => p.evaluate(async () => { for (let i = 0; i < 40; i++) { LT.progress.addStars(1); LT.progress.giveBonusSticker(); await new Promise((r) => setTimeout(r, i % 3)); } LT.progress.flush(); })));
    await nl[2].waitForFunction(() => { const l = LT.store.get('profile'); return l.stars === 10 + 3 * 40 && l.bonusStickers === 3 * 40; }, null, { timeout: 12000 }).catch(() => {});
    await nl[0].waitForTimeout(500);
    const rnl = [];
    for (const p of nl) rnl.push(await p.evaluate(() => { const l = LT.store.get('profile'); return { s: l.stars, b: l.bonusStickers, mem: LT.progress.profile.stars, keys: Object.keys(l.led.stars.d).length }; }));
    add('ohne Web-Locks, 3 Tabs im dichten Takt (je 40 Sterne + Bonus-Sticker): kein Verlust, keine Doppelzählung (130 Sterne, 120 Bonus), je Tab ein Schlüssel', rnl.every((r) => r.s === 130 && r.b === 120 && r.mem === 130 && r.keys === 3), JSON.stringify(rnl));
    await c3.close();
    // Lock abgelehnt (Rahmen ohne Berechtigung: request() lehnt ab): nie still einen geteilten Platz behalten – eigener Zufallsschlüssel
    const c4 = await env.newContext();
    const rj = [];
    for (let i = 0; i < 2; i++) { const p = await c4.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.addInitScript(() => { navigator.locks.request = () => Promise.reject(new DOMException('denied', 'SecurityError')); }); await p.goto(env.url('/index.html?test')); await p.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length); rj.push(p); }
    await rj[1].waitForTimeout(300);
    const idr = [];
    for (const p of rj) idr.push(await p.evaluate(() => LT.progress.tabId()));
    add('Web-Lock wird abgelehnt (request() schlägt fehl): beide Tabs nehmen je einen eigenen Zufallsschlüssel, keiner bleibt auf einem gemeinsamen Platz „0“', idr.every((x) => /\.r[0-9a-z]{5}$/.test(x)) && idr[0] !== idr[1], JSON.stringify(idr));
    await c4.close();
  }
  if (gehoert('tabs2')) {
    // B: mehrere Tabs starten gleichzeitig nach einem harten Beenden mitten in einer Runde: die Teilrunde (4 richtige Aufgaben = 2 Sterne) wird genau einmal angerechnet
    for (const noLocks of [false, true]) {
      const trials = noLocks ? 1 : 3;
      for (let tr = 0; tr < trials; tr++) {
        const ctx = await env.newContext();
        const mkPage = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); if (noLocks) await p.addInitScript(() => { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); }); return p; };
        const go = async (p) => { await p.goto(env.url('/index.html?test')); await p.waitForFunction(() => window.LT && LT.progress && LT.store && document.querySelector('#app').children.length); };
        const p1 = await mkPage();
        await go(p1);
        await p1.evaluate(() => LT.store.ready);
        await p1.waitForTimeout(200);
        await p1.evaluate(() => { LT.progress.setStars(100); LT.progress.settle(); });
        await p1.evaluate(() => { const P = LT.progress; P.beginRound('zaehlen', { level: 1, total: 5 }); for (let i = 0; i < 4; i++) P.recordTask('zaehlen', { firstTry: true, wrong: 0 }); P.flush(); LT.store.flush(); });
        await p1.waitForTimeout(300);
        await p1.close();
        await new Promise((r) => setTimeout(r, 300));
        const pages = await Promise.all([mkPage(), mkPage(), mkPage()]);
        await Promise.all(pages.map(go));
        await pages[0].waitForTimeout(noLocks ? 6500 : 2500);
        const rs = [];
        for (const p of pages) rs.push(await p.evaluate(() => ({ mem: LT.progress.profile.stars, ls: LT.store.get('profile').stars, done: LT.store.get('profile').round && LT.store.get('profile').round.done })));
        add(`gleichzeitiger Start von 3 Tabs${noLocks ? ' (ohne Web-Locks)' : ''}: die offene Teilrunde wird genau einmal angerechnet (100 + 2), in jedem Tab${noLocks ? '' : ' (Lauf ' + (tr + 1) + ')'}`, rs.every((r) => r.ls === 102 && r.mem === 102 && r.done === 1), JSON.stringify(rs));
        await ctx.close();
      }
    }
  }
  if (gehoert('tabs1')) {
    // D: track(key, Rohtext) – hat ein anderer Tab zwischen Lesen und Merken geschrieben, gilt dessen Stand NICHT als bekannt; der nächste Schreibvorgang führt ihn zusammen
    const pg = await fresh({});
    const r = await pg.evaluate(() => {
      const P = LT.progress;
      P.addStars(3);
      P.flush();
      const k = 'lernwelt-test.profile';
      const s0 = JSON.parse(localStorage.getItem(k));
      const s1 = JSON.parse(JSON.stringify(s0));
      LT.merge.bump(s1, 'stars', 'stars', 7, 'dOther.1'); // „der andere Tab“
      const orig = LT.store.peek;
      LT.store.peek = function () { const out = orig.apply(this, arguments); localStorage.setItem(k, JSON.stringify(s1)); return out; }; // schreibt unmittelbar NACH dem Lesen
      P.adoptStored();
      LT.store.peek = orig;
      P.addStars(1); // schreibt: der Stand des anderen Tabs ist nicht eingearbeitet und darf nicht überschrieben werden
      const l = JSON.parse(localStorage.getItem(k));
      return { stars: l.stars, other: (l.led.stars.d || {})['dOther.1'], mem: P.profile.stars };
    });
    add('Lost-Update beim Übernehmen (adoptStored): der gelesene Rohtext ist der Vorgänger – ein dazwischen geschriebener Stand eines anderen Tabs geht nicht verloren (3 + 7 + 1 = 11)', r.stars === 11 && r.other === 7 && r.mem === 11, JSON.stringify(r));
    await pg.context().close();
  }
  if (gehoert('tabs1')) {
    // E (N2): Datei-Import und „Alles zurücksetzen“ in einem Tab werden von einem zweiten Tab desselben Profils nicht rückgängig gemacht – er lädt neu und zeigt den ersetzten Stand
    for (const how of ['import', 'reset']) {
      const ctx = await env.newContext();
      const mk = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(env.url('/index.html?test')); await p.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length); await p.evaluate(() => LT.store.ready); await p.waitForTimeout(150); return p; };
      const t1 = await mk();
      const t2 = await mk();
      await t1.evaluate(() => { LT.progress.setStars(120); LT.progress.giveBonusSticker(); LT.progress.flush(); });
      await t2.waitForFunction(() => LT.progress.profile.stars === 120, null, { timeout: 4000 });
      await t2.evaluate(() => { window.__keep = 1; LT.progress.addStars(1); }); // ungespeicherte Änderung im Hintergrund-Tab
      await t1.evaluate((h) => {
        if (h === 'reset') { LT.progress.reset(); return; }
        const p = JSON.parse(JSON.stringify(LT.progress.profile)); p.stars = 50; delete p.led; p.bonusStickers = 0; p.stickers = [];
        LT.progress.importJSON(JSON.stringify(p));
      }, how);
      const want = how === 'reset' ? 0 : 50;
      const reloaded = await t2.waitForFunction((w) => window.__keep === undefined && window.LT && LT.progress && LT.progress.profile.stars === w, want, { timeout: 6000 }).then(() => true, () => false);
      await t1.waitForTimeout(900);
      const rs = [];
      for (const p of [t1, t2]) rs.push(await p.evaluate(() => ({ mem: LT.progress.profile.stars, ls: LT.store.get('profile').stars })));
      add(`${how === 'import' ? 'Datei-Import (50 Sterne)' : '„Alles zurücksetzen“'} bei einem zweiten offenen Tab (120 Sterne): nach 1 s steht überall der ersetzte Stand (${want}), der zweite Tab hat neu geladen`, reloaded && rs.every((r) => r.mem === want && r.ls === want), JSON.stringify({ reloaded, rs }));
      await ctx.close();
    }
    // …ein Tab eines ANDEREN Kindes lädt dabei nicht neu
    const ctx = await env.newContext();
    const a = await ctx.newPage(), b = await ctx.newPage();
    for (const p of [a, b]) p.on('pageerror', (e) => errs.push(String(e)));
    await a.goto(env.url('/index.html?test'));
    await a.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length);
    await b.goto(env.url('/index.html?test&profile=p7'));
    await b.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length);
    await b.evaluate(() => { window.__keep = 1; });
    await a.evaluate(() => LT.progress.reset());
    await a.waitForTimeout(700);
    add('Zurücksetzen/Import betrifft nur Tabs desselben Kindes: der Tab eines anderen Kindes lädt nicht neu', (await b.evaluate(() => window.__keep)) === 1, '');
    await ctx.close();
  }
  if (gehoert('runde3')) {
    // C (M3): Einstellungen ohne Stempel im Konto-Pfad: das später gespeicherte Profil (savedAt) gewinnt, nicht der Text
    const LOW = { dailyLimit: 15, stage: 'klasse1', speechRate: 0.8 }, HIGH = { dailyLimit: 60, stage: 'vorschule', speechRate: 1 };
    const old = (settings, savedAt) => profileWith(30, savedAt, { settings, unlockVersion: 1, vocabVersion: 1 });
    for (const [label, sA, tA, sB, tB, want] of [['Gerät B (später gespeichert) behält seine Werte', HIGH, 100000, LOW, 200000, LOW]]) {
      const A = await fresh({ local: { profile: old(sA, tA) } });
      // der erste Konto-Stand, gleich im Browser abgegriffen (bis Node fragt, kann A schon weitergesichert haben)
      const srv = await (await A.waitForFunction(() => window.__srv['data/users/u1/state'] && JSON.parse(JSON.stringify(window.__srv)), null, { timeout: 6000, polling: 1 })).jsonValue();
      await A.context().close();
      // Gerät A hat zuletzt zur Zeit tA gespeichert. Beim Laden speichert es gleich noch einmal; im Konto stünde dann „jetzt“, und es käme auf Sekunden zwischen A und B an
      const kopf = srv['data/users/u1/state'];
      (kopf.data || kopf).savedAt = tA;
      const B = await fresh({ seed: srv, local: { profile: old(sB, tB) } });
      await B.waitForTimeout(1800);
      const got = await B.evaluate(() => { const st = LT.progress.profile.settings, ls = LT.store.get('profile').settings; return { mem: { dailyLimit: st.dailyLimit, stage: st.stage, speechRate: st.speechRate }, ls: { dailyLimit: ls.dailyLimit, stage: ls.stage, speechRate: ls.speechRate } }; });
      add('Konto-Pfad, Einstellungen ohne Stempel: ' + label + ' (das spätere savedAt gewinnt, nicht der „größere“ Text)', JSON.stringify(got.mem) === JSON.stringify(want) && JSON.stringify(got.ls) === JSON.stringify(want), JSON.stringify(got));
      await B.context().close();
    }
  }
  if (gehoert('runde3')) {
    // G: Spiel-Einträge aus dem Kerndokument sind vollständig – Spielen, Status und Startseite stürzen danach nicht ab
    const pg = await fresh({ local: { profile: profileWith(100, 5000, { games: {} }) } });
    await waitFor(pg, () => !!window.__srv['data/users/u1/state'], null, 6000);
    await pg.evaluate(() => LT.cloud._core.cycle());
    await pg.evaluate(() => {
      const p = JSON.parse(JSON.stringify(LT.progress.profile));
      p.games.reime = { level: 2, rounds: 3, tasks: 9, firstTry: 5, wrong: 1, maxLevelReached: 2, lastPlayed: 5, history: [], seconds: 5 };
      LT.merge.bump(p, 'stars', 'stars', 5, 'dB.0');
      window.__srv['data/users/u1/core/d/dB'] = Object.assign(LT.merge.coreBuild({ profile: p }), { t: Date.now(), d: 'dB' });
    });
    await pg.evaluate(() => { LT.progress.addStars(1); });
    await pg.evaluate(() => LT.cloud._core.cycle());
    const r = await pg.evaluate(() => {
      const g = LT.store.get('profile').games.reime || null;
      const out = { stub: g && { rounds: g.rounds, tasks: g.tasks, hist: Array.isArray(g.history) } };
      try { out.status = LT.progress.status('reime'); } catch (e) { out.status = 'THROWS ' + e.message; }
      try { LT.progress.recordTask('reime', { firstTry: true, wrong: 0 }); out.tasks = LT.progress.profile.games.reime.tasks; } catch (e) { out.tasks = 'THROWS ' + e.message; }
      try { out.fin = LT.progress.finishRound('reime', { score: 0.9 }).stars; } catch (e) { out.fin = 'THROWS ' + e.message; }
      try { LT.progress.profile.adventure = null; LT.app.showHome(); out.home = 'ok'; } catch (e) { out.home = 'THROWS ' + e.message; }
      // ein Stumpf von früher (nur Stufe und Runden): P.game / P.status machen ihn robust
      LT.progress.profile.games.silben = { level: 1, rounds: 2 };
      try { out.stubStatus = LT.progress.status('silben'); LT.progress.recordTask('silben', { firstTry: true, wrong: 0 }); out.stubTasks = LT.progress.profile.games.silben.tasks; out.stubFin = LT.progress.finishRound('silben', { score: 1 }).stars; } catch (e) { out.stubStatus = 'THROWS ' + e.message; }
      return out;
    });
    add('Kern-Übernahme legt vollständige Spiel-Einträge an: Status, Aufgabe, Rundenende, Startseite ohne Absturz; auch ein alter Stumpf wird robust gelesen', r.stub && r.stub.rounds === 3 && r.stub.tasks === 0 && r.stub.hist && r.status !== undefined && !/THROWS/.test(JSON.stringify(r)) && r.tasks === 1 && r.fin >= 1 && r.home === 'ok' && r.stubTasks === 1 && r.stubFin >= 1, JSON.stringify(r));
    await pg.context().close();
  }
  if (gehoert('runde3')) {
    // H1: „Alles zurücksetzen“ entfernt die Kerndokumente auch dann, wenn nie ein Kopf im Konto ankam
    const pg = await fresh({ local: { profile: profileWith(100, 5000) } });
    await waitFor(pg, () => !!window.__srv['data/users/u1/state'], null, 6000);
    await pg.evaluate(() => LT.cloud._core.cycle());
    await injectDevice(pg, 21, 'dB');
    await pg.evaluate(() => { for (const k of Object.keys(window.__srv)) if (/\/(state|s-[^/]+)$/.test(k)) delete window.__srv[k]; window.__srv['data/users/u1/core'] = { v: 2, s: 5, b: 0, k: 0, t: 1, d: 'dOld' }; });
    const before = await pg.evaluate(() => Object.keys(window.__srv).filter((k) => /\/core(\/d\/[^/]+)?$/.test(k)).length);
    const res2 = await pg.evaluate(async () => { LT.progress.reset(); LT.reise.reset(); const r = await LT.cloud.resetRemote(); return r; });
    const left = await pg.evaluate(() => Object.keys(window.__srv).filter((k) => /\/core(\/d\/[^/]+)?$/.test(k)));
    add('Zurücksetzen bei einem Konto mit nur Kerndokumenten (kein Kopf): alle Kerne und das alte core werden entfernt', before >= 3 && left.length === 0, JSON.stringify({ before, res2, left }));
    await pg.context().close();
  }
  if (gehoert('runde3')) {
    // H2: Aufräumen der Kerndokumente: nur alte, und nur wenn sie sich beim erneuten Lesen nicht verändert haben (Rennen mit dem Besitzer)
    const pg = await fresh({ cfg: { coreDebounceMs: 60000, coreMaxWaitMs: 60000, debounceMs: 60000, maxWaitMs: 60000 }, local: { profile: profileWith(100, 5000) } });
    await waitFor(pg, () => !!window.__srv['data/users/u1/state'], null, 6000);
    await pg.evaluate(() => LT.cloud._core.cycle());
    await pg.evaluate(() => {
      for (let i = 0; i < 10; i++) { const p = JSON.parse(JSON.stringify(LT.progress.profile)); LT.merge.bump(p, 'stars', 'stars', 1, 'dZ' + i + '.0'); window.__srv['data/users/u1/core/d/dZ' + i] = Object.assign(LT.merge.coreBuild({ profile: p }), { t: 1000 + i, d: 'dZ' + i }); }
      // Rennen: das älteste fremde Dokument (dZ0) wird vom Besitzer fortgeschrieben, genau zwischen Liste und Löschen (beim erneuten Lesen)
      return window.claude.use('db').then((db) => { const od = db.doc; db.doc = (path) => { const r = od(path); if (/core\/d\/dZ0$/.test(path)) { const og = r.get; r.get = async () => { window.__srv[path] = Object.assign({}, window.__srv[path], { t: Date.now(), s: 999 }); return og(); }; } return r; }; });
    });
    await pg.evaluate(() => LT.cloud._core.cycle());
    const left = await pg.evaluate(() => ({ ids: Object.keys(window.__srv).filter((k) => /\/core\/d\/[^/]+$/.test(k)).map((k) => k.split('/').pop()).sort(), z0: (window.__srv['data/users/u1/core/d/dZ0'] || {}).s }));
    add('Aufräumen: ein Kerndokument, das der Besitzer zwischen Liste und Löschen fortgeschrieben hat, bleibt erhalten (nur unveränderte, alte werden gelöscht)', left.ids.includes('dZ0') && left.z0 === 999 && !left.ids.includes('dZ1') && !left.ids.includes('dZ2'), JSON.stringify(left));
    // junge Dokumente (< 10 min) werden nie gelöscht, auch wenn es mehr als 8 sind
    await pg.evaluate(() => { for (let i = 0; i < 10; i++) { const p = JSON.parse(JSON.stringify(LT.progress.profile)); LT.merge.bump(p, 'stars', 'stars', 1, 'dY' + i + '.0'); window.__srv['data/users/u1/core/d/dY' + i] = Object.assign(LT.merge.coreBuild({ profile: p }), { t: Date.now() - 1000 + i, d: 'dY' + i }); } });
    await pg.evaluate(() => LT.cloud._core.cycle());
    const young = await pg.evaluate(() => Object.keys(window.__srv).filter((k) => /\/core\/d\/dY\d$/.test(k)).length);
    add('Aufräumen: Kerndokumente jünger als 10 Minuten werden nie gelöscht', young === 10, String(young));
    await pg.context().close();
  }
  if (gehoert('runde3')) {
    // H3: ein fehlgeschlagener Beacon zählt nicht als gesendet – nach „online“ holt die App das Kerndokument nach, ohne neue Änderung
    const pg = await fresh({ cfg: { coreDebounceMs: 60000, coreMaxWaitMs: 60000, debounceMs: 60000, maxWaitMs: 60000, backoffMs: 60000, backoffMaxMs: 60000 }, local: { profile: profileWith(10, 5000) } });
    await waitFor(pg, () => !!window.__srv['data/users/u1/state'], null, 6000);
    await pg.evaluate(() => LT.cloud._core.cycle());
    await pg.evaluate(() => { LT.progress.addStars(3); window.__stub.failWrite = true; window.dispatchEvent(new Event('pagehide')); });
    await pg.waitForTimeout(400);
    const mid = await pg.evaluate(() => ({ core: window.__coreS(), fail: LT.cloud.stats.failures || 0, beacons: LT.cloud.stats.beacons || 0 }));
    await pg.evaluate(() => { window.__stub.failWrite = false; window.dispatchEvent(new Event('online')); });
    const ok = await waitFor(pg, () => window.__coreS() === 13, null, 4000);
    add('Beacon scheitert (Netz weg): zählt nicht als gesendet; mit „online“ steht das Kerndokument (13) ohne weitere Änderung im Konto', mid.beacons === 1 && mid.core === 10 && mid.fail >= 1 && ok, JSON.stringify({ mid, ok }));
    await pg.context().close();
  }
  if (gehoert('runde3')) {
    // H4: frisches Gerät, Konto mit nur Kerndokumenten: der Start übernimmt sie (ohne etwas zu schreiben)
    const prof = { stars: 122, bonusStickers: 2, stickers: [], games: {}, led: { stars: { b: 100, d: { 'dB.0': 22 } }, bonus: { b: 0, d: { 'dB.0': 2 } } } };
    const seed = { 'data/users/u1/core/d/dB': Object.assign(M.coreBuild({ profile: prof }), { t: Date.now() - 60000, d: 'dB' }) };
    const pg = await fresh({ seed });
    const ok = await waitFor(pg, () => LT.progress.profile.stars === 122 && LT.progress.profile.bonusStickers === 2, null, 6000);
    await pg.waitForTimeout(500);
    const r = await pg.evaluate(() => ({ stars: LT.progress.profile.stars, bonus: LT.progress.profile.bonusStickers, cores: window.__coreDocs().length, coreWrites: window.__log.filter((l) => l.op === 'set' && /\/core\/d\//.test(l.path)).length }));
    add('Frisches Gerät + Konto mit nur Kerndokumenten: der Start übernimmt 122 Sterne und 2 Bonus-Sticker (ohne dass erst gespielt werden muss)', ok && r.stars === 122 && r.bonus === 2 && r.cores >= 1, JSON.stringify({ ok, r }));
    await pg.context().close();
  }
  if (gehoert('runde3')) {
    // H5: Datei-Import ersetzt den Konto-Stand – vorher liegt er als Sicherheitskopie im Konto
    const pg = await fresh({ local: { profile: profileWith(150, 5000) } });
    await waitFor(pg, () => !!window.__srv['data/users/u1/state'] && window.__srv['data/users/u1/state'].stars === 150, null, 6000);
    await pg.evaluate(() => { const p = JSON.parse(JSON.stringify(LT.progress.profile)); p.stars = 100; delete p.led; p.stickers = []; p.bonusStickers = 0; LT.progress.importJSON(JSON.stringify(p)); });
    const ok = await waitFor(pg, () => window.__srv['data/users/u1/state'].stars === 100 && window.__coreS() === 100, null, 6000);
    const bk = await pg.evaluate(() => Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).map((k) => ({ kind: window.__srv[k].kind, stars: window.__srv[k].stars })));
    add('Datei-Import (100) über einen Konto-Stand (150): Konto folgt dem Import, der frühere Konto-Stand liegt als Sicherheitskopie (Art „server“, 150 Sterne) im Konto', ok && bk.some((b) => b.kind === 'server' && b.stars === 150), JSON.stringify({ ok, bk }));
    await pg.context().close();
  }
  if (gehoert('runde3')) {
    // H6: Start-Abgleich scheitert (Netz weg) – die selbsttätige Wiederholung lädt den Konto-Stand (Start-Regeln), meldet nie „anderer Stand im Konto“ (behind)
    const A = await fresh({ local: { profile: profileWith(150, 5000) } });
    await waitFor(A, () => !!window.__srv['data/users/u1/state'], null, 6000);
    const srv = await A.evaluate(() => window.__srv);
    await A.context().close();
    const B = await fresh({ seed: srv, stub: { failRead: true } });
    await B.evaluate(() => { window.__ph = []; window.addEventListener('lt:cloud', (e) => window.__ph.push(e.detail.phase)); });
    await B.waitForTimeout(900);
    await B.evaluate(() => { window.__stub.failRead = false; });
    const ok = await waitFor(B, () => LT.progress.profile.stars === 150, null, 8000);
    const ph = await B.evaluate(() => window.__ph);
    add('Start-Abgleich scheitert, Wiederholung nach Pause: der Konto-Stand wird geladen (150), die Anzeige springt nie auf „anderer Stand im Konto“', ok && !ph.includes('behind'), JSON.stringify({ ok, ph }));
    await B.context().close();
  }

  /* ---------------- 6. Nachbesserungen Runde 4 (dritte Prüfung): Ersetzen mit zweitem Tab, Zurücksetzen mit zweitem Tab, hängende Marker, Start-Übernahme, Kopien, Zähler ---------------- */
  if (gehoert('tabs3')) {
    // R4-1: Sicherung (Datei) laden, während ein zweiter Tab desselben Kindes offen ist, ERSETZT Reise, Stationen, Karten – keine Vereinigung mit dem Arbeitsstand
    const ctx = await env.newContext();
    const mk = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(env.url('/index.html?test')); await p.waitForFunction(() => window.LT && LT.app && LT.progress && LT.profiles && LT.reise && LT.wissen && document.querySelector('#app').children.length); await p.evaluate(() => LT.store.ready); await p.waitForTimeout(250); return p; };
    const A = await mk();
    await A.evaluate(() => { LT.progress.setStars(20); LT.reise.test.completeChapter(0); LT.wissen.addCard(LT.wissen.units[0].id, 0); LT.progress.settle(); });
    await A.waitForTimeout(300);
    const text = await A.evaluate(() => LT.profiles.exportFull(LT.store.profile()));
    const B = await mk();
    await B.evaluate(() => { LT.progress.addStars(60); LT.reise.test.completeChapter(1); LT.wissen.addCard(LT.wissen.units[1].id, 1); });
    await A.waitForFunction(() => Object.keys((LT.store.get('reise') || {}).done || {}).length > 9 && LT.store.get('profile').stars === 80, null, { timeout: 6000 }).catch(() => {});
    const ch0 = await A.evaluate(() => LT.reise.test.chapters('reise')[0].stations.length);
    await A.evaluate((t) => { LT.profiles.applyBackup(LT.profiles.parseBackup(t)); }, text);
    await A.waitForTimeout(900);
    const sum = (p) => p.evaluate(() => { const r = LT.store.get('reise', {}) || {}; return { stars: LT.store.get('profile').stars, st: Object.keys(r.done || {}).length, cards: Object.values(LT.store.get('wissenKarten', {}) || {}).reduce((a, x) => a + x.length, 0) }; });
    const sA = await sum(A);
    await B.waitForFunction(() => window.LT && LT.progress && LT.store, null, { timeout: 8000 }).catch(() => {});
    const sB = await sum(B).catch(() => 'reload');
    add('Sicherung laden mit zweitem Tab: Sterne, Stationen und Forscherkarten der Datei ERSETZEN den Stand (20 Sterne, nur Kapitel 1, 1 Karte), keine Vereinigung mit dem zweiten Tab', sA.stars === 20 && sA.st === ch0 && sA.cards === 1, JSON.stringify({ sA, sB, ch0 }));
    add('Sicherung laden mit zweitem Tab: der zweite Tab lädt neu und zeigt denselben Stand (schreibt seinen älteren nicht wieder hinein)', sB !== 'reload' && sB.stars === 20 && sB.st === ch0 && sB.cards === 1, JSON.stringify({ sB }));
    await ctx.close();
  }
  if (gehoert('tabs3')) {
    // R4-1b: „Aus dem Konto laden“ mit zweitem Tab: ersetzt Reise/Karten (auch dort kein Vereinigen), der zweite Tab lädt neu
    const S = sharedAccount();
    const ctx = await env.newContext();
    const A = await S.open(ctx, errs, env, { coreDebounceMs: 60 });
    await A.evaluate(() => { LT.progress.setStars(20); LT.reise.test.completeChapter(0); LT.wissen.addCard(LT.wissen.units[0].id, 0); LT.progress.settle(); });
    for (let i = 0; i < 60 && !(S.has(/\/state$/) && JSON.stringify(S.acct).indexOf('"stars":20') >= 0); i++) await new Promise((r) => setTimeout(r, 100));
    const ch0 = await A.evaluate(() => LT.reise.test.chapters('reise')[0].stations.length);
    S.fail = true; // ab jetzt kommt nichts mehr im Konto an: es behält den Stand mit 20 Sternen
    const B = await S.open(ctx, errs, env, { coreDebounceMs: 60 });
    await B.evaluate(() => { LT.progress.addStars(60); LT.reise.test.completeChapter(1); LT.wissen.addCard(LT.wissen.units[1].id, 1); });
    await A.waitForFunction(() => LT.store.get('profile').stars === 80 && Object.keys((LT.store.get('reise') || {}).done || {}).length > 9, null, { timeout: 6000 }).catch(() => {});
    S.fail = false;
    const r0 = await A.evaluate(() => LT.cloud.loadNow().then((r) => r.result));
    await A.waitForTimeout(1200);
    const sum = (p) => p.evaluate(() => { const r = LT.store.get('reise', {}) || {}; return { stars: LT.store.get('profile').stars, st: Object.keys(r.done || {}).length, cards: Object.values(LT.store.get('wissenKarten', {}) || {}).reduce((a, x) => a + x.length, 0) }; });
    const sA = await sum(A);
    await B.waitForFunction(() => window.LT && LT.progress && LT.store, null, { timeout: 8000 }).catch(() => {});
    const sB = await sum(B).catch(() => 'reload');
    add('Aus dem Konto laden mit zweitem Tab: der Konto-Stand (20 Sterne, Kapitel 1, 1 Karte) ERSETZT den lokalen (80 Sterne, 2 Kapitel, 2 Karten) – keine Vereinigung', r0 === 'imported' && sA.stars === 20 && sA.st === ch0 && sA.cards === 1, JSON.stringify({ r0, sA, ch0 }));
    add('Aus dem Konto laden mit zweitem Tab: der zweite Tab lädt neu und zeigt denselben Stand', sB !== 'reload' && sB.stars === 20 && sB.st === ch0 && sB.cards === 1, JSON.stringify({ sB }));
    await ctx.close();
  }
  if (gehoert('tabs3')) {
    // R4-2: „Alles zurücksetzen“ mit zweitem Tab desselben Kindes und 150 ms Konto-Latenz wird nicht rückgängig gemacht (der zweite Tab lädt neu, sein Start-Abgleich darf das Konto nicht zurückholen)
    const S = sharedAccount();
    S.lat = 150;
    const ctx = await env.newContext();
    const A = await S.open(ctx, errs, env, { coreDebounceMs: 60 });
    await A.evaluate(() => { LT.progress.setStars(100); LT.progress.settle(); });
    for (let i = 0; i < 60 && !(S.has(/\/state$/) && S.has(/\/core\/d\//)); i++) await new Promise((r) => setTimeout(r, 100));
    const B = await S.open(ctx, errs, env, { coreDebounceMs: 60 });
    await Promise.all([A, B].map((p) => p.evaluate(() => { for (let i = 0; i < 5; i++) LT.progress.addStars(10); })));
    await A.waitForTimeout(1500);
    await A.evaluate(() => { LT.progress.reset(); LT.reise.reset(); window.__rr = LT.cloud.resetRemote(); });
    await A.waitForTimeout(7000);
    const rd = (p) => p.evaluate(() => ({ stars: LT.store.get('profile').stars, mem: LT.progress.profile.stars })).catch(() => 'reload');
    const a1 = await rd(A), b1 = await rd(B);
    const accountEmpty = !S.has(/\/state$/) && !S.has(/\/core(\/d\/[^/]+)?$/);
    const backup = Object.keys(S.acct).filter((k) => /\/backup-\d+$/.test(k)).map((k) => S.acct[k]).some((b) => b.kind === 'server' && b.stars >= 100);
    add('Alles zurücksetzen mit zweitem Tab und 150 ms Konto-Latenz: beide Tabs bleiben bei 0 Sternen, das Konto ist leer (Kopf und Kerne), der alte Stand liegt als Sicherheitskopie', a1.stars === 0 && b1 !== 'reload' && b1.stars === 0 && b1.mem === 0 && accountEmpty && backup, JSON.stringify({ a1, b1, accountEmpty, backup, keys: Object.keys(S.acct).map((k) => k.split('/').slice(3).join('/')) }));
    await A.evaluate(() => LT.progress.addStars(1));
    await A.waitForTimeout(3000);
    const a2 = await rd(A);
    add('… und danach läuft die Sicherung normal weiter (1 Stern im Konto, Marker „wipe“ weg)', a2.stars === 1 && !(await A.evaluate(() => (LT.store.get('cloudSync') || {}).wipe)), JSON.stringify(a2));
    await ctx.close();
  }
  if (gehoert('tabs3')) {
    // R4-2b: Konto nicht erreichbar beim Zurücksetzen: der lokale Reset gelingt trotzdem, der Marker „wipe“ bleibt stehen; kein Import des alten Kontos (auch nicht nach Neustart); sobald das Konto wieder da ist, wird es geleert
    const S = sharedAccount();
    const ctx = await env.newContext();
    const A = await S.open(ctx, errs, env, { coreDebounceMs: 60 });
    await A.evaluate(() => { LT.progress.setStars(100); LT.progress.settle(); });
    for (let i = 0; i < 60 && !(S.has(/\/state$/) && S.has(/\/core\/d\//)); i++) await new Promise((r) => setTimeout(r, 100));
    S.fail = true;
    const rr = await A.evaluate(() => { LT.progress.reset(); LT.reise.reset(); return LT.cloud.resetRemote().then((r) => r, () => 'rejected'); });
    const mid = await A.evaluate(() => ({ stars: LT.store.get('profile').stars, wipe: !!(LT.store.get('cloudSync') || {}).wipe, phase: LT.cloud.status().phase }));
    add('Zurücksetzen ohne Konto-Verbindung: lokal sofort auf 0, Marker „wipe“ bleibt (das Konto folgt später), Konto-Stand unverändert', mid.stars === 0 && mid.wipe && S.has(/\/state$/), JSON.stringify({ rr, mid }));
    // Neustart (Neuladen) bei noch fehlendem Konto-Zugriff und danach Konto wieder da: nichts wird geladen, das Konto wird geleert
    S.fail = false;
    await A.reload();
    await A.waitForFunction(() => window.LT && LT.app && LT.cloud && document.querySelector('#app').children.length);
    await waitFor(A, () => !!window.LT && !!LT.cloud, null, 3000);
    const okWipe = await new Promise(async (res) => { for (let i = 0; i < 60; i++) { if (!S.has(/\/state$/) && !S.has(/\/core(\/d\/[^/]+)?$/)) return res(true); await new Promise((r) => setTimeout(r, 150)); } res(false); });
    await waitFor(A, () => !(LT.store.get('cloudSync') || {}).wipe, null, 3000); // das Konto ist leer, bevor die App die Bestätigung hat und den Marker löscht
    const post = await A.evaluate(() => ({ stars: LT.store.get('profile').stars, mem: LT.progress.profile.stars, wipe: !!(LT.store.get('cloudSync') || {}).wipe }));
    add('Neustart nach fehlgeschlagenem Zurücksetzen: der alte Konto-Stand wird NICHT geladen (0 Sterne bleiben), das Konto wird geleert, der Marker verschwindet', okWipe && post.stars === 0 && post.mem === 0 && !post.wipe, JSON.stringify({ okWipe, post }));
    await ctx.close();
  }
  if (gehoert('runde4')) {
    // R4-3: identischer Datei-Import (Stand unverändert): die Marker replace/replHead bleiben nicht hängen
    const page = await fresh({ cfg: { coreDebounceMs: 60 }, local: { profile: profileWith(100, 5000) } });
    await waitFor(page, () => !!window.__srv['data/users/u1/state'] && window.__coreS() === 100, null, 6000);
    const same = await page.evaluate(() => LT.progress.exportJSON());
    await page.evaluate((t) => { LT.progress.importJSON(t); }, same);
    const gone = await waitFor(page, () => { const c = LT.store.get('cloudSync') || {}; return !c.replace && !c.replHead; }, null, 9000);
    add('identischer Import: die Marker „replace“/„replHead“ werden abgearbeitet und gelöscht (kein Hängenbleiben bei unverändertem Stand)', gone, JSON.stringify(await page.evaluate(() => LT.store.get('cloudSync'))));
    await page.context().close();
  }
  if (gehoert('runde4')) {
    // R4-3b: ein hängender 'all'-Marker löscht keine Kerne, die NACH dem Ersetzen geschrieben wurden; ältere gehen weg; ohne Zeitpunkt (rt) wird gar nichts gelöscht
    for (const variant of ['mit Zeitpunkt', 'ohne Zeitpunkt']) {
      const page = await fresh({ cfg: { coreDebounceMs: 60000, coreMaxWaitMs: 60000, debounceMs: 60000, maxWaitMs: 60000 }, local: { profile: profileWith(100, 5000) } });
      await waitFor(page, () => !!window.__srv['data/users/u1/state'], null, 6000);
      await page.evaluate(() => LT.cloud._core.cycle());
      await injectDevice(page, 30, 'dNew'); // jünger als das Ersetzen
      await injectDevice(page, 20, 'dOld'); // älter
      await page.evaluate((v) => {
        window.__srv['data/users/u1/core/d/dOld'].t = 1000;
        window.__srv['data/users/u1/core/d/dNew'].t = Date.now() + 60000;
        const rt = 5000;
        LT.store.set('cloudSync', Object.assign({}, LT.store.get('cloudSync') || {}, { uid: 'u1', replace: 'all', replHead: 1 }, v === 'mit Zeitpunkt' ? { rt } : {}));
      }, variant);
      await page.evaluate(() => LT.cloud._core.cycle());
      const r = await page.evaluate(() => ({ dNew: !!window.__srv['data/users/u1/core/d/dNew'], dOld: !!window.__srv['data/users/u1/core/d/dOld'], stars: LT.progress.profile.stars, flag: (LT.store.get('cloudSync') || {}).replace || '' }));
      if (variant === 'mit Zeitpunkt') add('hängender Marker „all“ (mit Zeitpunkt): das ältere Kerndokument eines anderen Geräts geht weg, das NEUERE bleibt und wird übernommen (100 + 30)', !r.dOld && r.dNew && r.stars === 130 && !r.flag, JSON.stringify(r));
      else add('hängender Marker „all“ ohne Zeitpunkt: wirkt wie „own“ – kein fremdes Kerndokument wird gelöscht, nichts geht verloren (100 + 30 + 20)', r.dOld && r.dNew && r.stars === 150 && !r.flag, JSON.stringify(r));
      await page.context().close();
    }
  }
  if (gehoert('runde4')) {
    // R4-5: Start-Übernahme (frisches Gerät, Konto nur mit Kerndokument): die schon gezeichnete Weltkarte zeigt den übernommenen Stand (nicht „⭐ 0“)
    const prof = { stars: 108, bonusStickers: 2, stickers: [], games: {}, led: { stars: { b: 100, d: { 'dB.0': 8 } }, bonus: { b: 0, d: { 'dB.0': 2 } } } };
    const seed = { 'data/users/u1/core/d/dB': Object.assign(M.coreBuild({ profile: prof }), { t: Date.now() - 60000, d: 'dB' }) };
    const pg = await fresh({ seed, stub: { latency: 300 } });
    await waitFor(pg, () => LT.progress.profile.stars === 108, null, 8000);
    await pg.waitForTimeout(400);
    const ui = await pg.evaluate(() => ({ screen: LT.app.screen, text: (document.querySelector('#app') || document.body).innerText.slice(0, 200).replace(/\s+/g, ' ') }));
    add('Start-Übernahme aus Kerndokumenten: die Weltkarte zeigt die 108 Sterne (neu gezeichnet), nicht „⭐ 0“', ui.screen !== 'home' || /108/.test(ui.text), JSON.stringify(ui));
    await pg.context().close();
  }
  if (gehoert('runde4')) {
    // R4-6: Sicherheitskopie „server“ beim Datei-Import nur, wenn wirklich etwas ersetzt wird: derselbe Stand noch einmal importiert (auch mit anderer Tageszeit) legt keine weitere an
    const page = await fresh({ local: { profile: profileWith(150, 5000) } });
    await waitFor(page, () => !!window.__srv['data/users/u1/state'] && window.__srv['data/users/u1/state'].stars === 150, null, 6000);
    const f100 = await page.evaluate(() => { const p = JSON.parse(JSON.stringify(LT.progress.profile)); p.stars = 100; delete p.led; p.stickers = []; p.bonusStickers = 0; return JSON.stringify(p); });
    for (let i = 0; i < 3; i++) {
      await page.evaluate((f) => { LT.progress.importJSON(f); }, f100);
      await waitFor(page, () => window.__srv['data/users/u1/state'].stars === 100 && !(LT.store.get('cloudSync') || {}).replHead, null, 6000);
      await page.evaluate(() => { LT.progress.addTime(5); }); // die Spielzeituhr läuft zwischen den Importen (Prüfsumme ändert sich, der Fingerabdruck nicht)
      await page.waitForTimeout(300);
    }
    const bk = await page.evaluate(() => Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).map((k) => window.__srv[k]).map((b) => b.kind + '/' + b.stars));
    add('wiederholter Datei-Import desselben Stands (3 ×): nur der ersetzte Konto-Stand (150) kommt als Sicherheitskopie ins Konto, der importierte Stand (100) nicht doppelt', bk.length === 1 && bk[0] === 'server/150', JSON.stringify(bk));
    // Dublettenprüfung der Kopien: derselbe Inhalt mit anderer Tageszeit (andere Prüfsumme, gleicher Fingerabdruck) unter den letzten Kopien wird nicht noch einmal abgelegt
    const dd = await page.evaluate(async () => {
      const mk = (stars, daily) => JSON.stringify({ v: 1, keys: { profile: { version: 1, name: '', createdAt: 1, stars, stickers: [], bonusStickers: 0, freshStickers: [], daily, adventure: null, games: {} } } });
      const list = () => Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).length;
      const n0 = list();
      await LT.cloud._backup(mk(77, {}));
      await new Promise((r) => setTimeout(r, 5));
      await LT.cloud._backup(mk(55, {}));
      await new Promise((r) => setTimeout(r, 5));
      await LT.cloud._backup(mk(77, { '2026-01-01': 300 })); // gleicher Inhalt wie die erste, andere Tageszeit
      const n1 = list();
      await LT.cloud._backup(mk(77, {})); // exakt die erste (gleiche Prüfsumme)
      return { added: n1 - n0, again: list() - n0 };
    });
    add('Sicherheitskopien: derselbe Stand (gleiche Prüfsumme oder gleicher Fingerabdruck ohne Tageszeit) unter den letzten 5 Kopien wird nicht noch einmal abgelegt', dd.added === 2 && dd.again === 2, JSON.stringify(dd));
    await page.context().close();
  }
  if (gehoert('runde4')) {
    // R4-7: Spielzähler mit Text/null (zusammengeführter oder importierter Stand) ergeben beim nächsten Spielen Zahlen, nie NaN; Elternansicht mit null im Verlauf stürzt nicht
    const pg = await fresh({});
    const r = await pg.evaluate(() => {
      const P = LT.progress;
      P.game('zaehlen');
      Object.assign(P.profile.games.zaehlen, { tasks: 'x', firstTry: null, wrong: '3' });
      P.recordTask('zaehlen', { firstTry: true, wrong: 'abc' });
      const g = P.profile.games.zaehlen;
      return { tasks: g.tasks, firstTry: g.firstTry, wrong: g.wrong, num: [g.tasks, g.firstTry, g.wrong].every((v) => typeof v === 'number' && isFinite(v)) };
    });
    add('recordTask: Zähler mit Text/null werden zu Zahlen (nie NaN oder „1undefined“)', r.num && r.tasks === 1 && r.firstTry === 1, JSON.stringify(r));
    const ui = await pg.evaluate(() => {
      const P = LT.progress;
      P.game('zaehlen');
      P.profile.games.zaehlen.history = [null, { t: 1, level: 1, score: 0.9 }, undefined, { t: 2, level: 1, score: null }];
      let err = null;
      try { LT.app.showParents('progress'); } catch (e) { err = String(e); }
      return { err, rows: document.querySelectorAll('.p-table tr, table tr').length };
    });
    add('Elternbereich: ein Verlauf mit null/undefined-Einträgen wird übersprungen (kein Absturz)', !ui.err && ui.rows > 0, JSON.stringify(ui));
    await pg.context().close();
  }

  if (teil !== 'merge') add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
module.exports.mergeTests = mergeTests; // nur für schnelle Läufe ohne Browser (Node)
