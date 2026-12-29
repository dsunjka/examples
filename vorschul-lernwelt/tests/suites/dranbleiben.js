/* ==========================================================================
   Dranbleiben im Alltag: Platz im Tagesabenteuer und in den Missionen, Vergleichsrunde, Elternkarte, Freischaltung der drei neuen Übungen
   (docs/konzentration/KONZEPT.md, Abschnitte 4 und 5).
     node tests/smoke.js --suite=unit --job=dranbleiben-plan,dranbleiben-frei,dranbleiben-karte
     node tests/smoke.js --suite=layout --job=dranbleiben-layout
   Die Tage werden mit einer gestellten Uhr durchgespielt (page.clock), nicht gewartet.
   ========================================================================== */
const path = require('path');
const res = (name, ok, reason = '') => ({ name: 'Dranbleiben: ' + name, ok: !!ok, reason: ok ? '' : String(typeof reason === 'string' ? reason : JSON.stringify(reason)).slice(0, 600) });
const TAG = 86400000;
const START = new Date(2027, 2, 1, 15, 0, 0).getTime(); // ein Montag, 15 Uhr Ortszeit
const NEU = ['suchen', 'geschichten', 'lese-expedition', 'schreibheft'];

/** Spielstand-Hilfen im Browser. */
const HILFE = () => {
  window.__d = {
    neu(stage = 'vorschule') { LT.engine.stop(); document.querySelectorAll('.overlay').forEach((o) => o.remove()); LT.progress.reset(); LT.progress.setSetting('stage', stage); },
    fertig(id, score = 0.7) { const r = LT.progress.finishRound(id, { score, seconds: 200 }); LT.app.onRoundFinished(id, Object.assign(r, { score, gameId: id })); },
    karte() { LT.app.screen = null; LT.app.showHome(); return LT.progress.profile.adventure; },
    // Vergleichsrunden und gewöhnliche Runden direkt eintragen
    runde(t, o = {}) { LT.fokus.eintrag(Object.assign({ spiel: 'suchen', stufe: 3, start: t, dauer: 240, gefunden: 60, gesamt: 80, menge: 24, quote: 0.7, ende: 'fertig' }, o)); },
  };
};

/* ---------- Vereinigung (ohne Browser) ---------- */
function gesetze() {
  const M = require(path.join(__dirname, '../../js/core/merge.js'));
  const out = [];
  let seed = 11;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  const P = (adventure) => ({ games: {}, adventure });
  const tage = ['2027-03-01', '2027-03-02', '2027-03-03'];
  const adv = () => { const d = tage[rnd(3)]; const a = { date: d, games: ['suchen', 'zaehlen', 'reime'], done: [!!rnd(2), !!rnd(2), !!rnd(2)], rewarded: !!rnd(2), lang: 'suchen' }; a.v = tage.filter(() => rnd(2)).map((x) => x + ' ' + NEU[rnd(2)]); return a; };
  let f = 0;
  const m = (a, b) => M.profile(P(a), P(b)).adventure;
  for (let i = 0; i < 300; i++) {
    const a = adv(), b = adv(), c = adv(), ab = m(a, b);
    if (!M.same(ab, m(b, a)) || !M.same(m(ab, b), ab) || !M.same(m(ab, c), m(a, m(b, c)))) f++;
    if ([...a.v, ...b.v].some((x) => !ab.v.includes(x))) f++;
  }
  out.push(res('Tagesabenteuer zusammenführen: reihenfolgeunabhängig, wiederholbar, kein Vorschlagstag geht verloren (300 Zufallsstände)', !f, f + ' Verstöße'));
  const alt = m({ date: tage[0], games: ['a'], done: [true], rewarded: false }, { date: tage[0], games: ['a'], done: [false], rewarded: true });
  out.push(res('… alte Stände ohne längere Station bleiben, wie sie waren', alt.done[0] === true && alt.rewarded === true && !('v' in alt) && !('lang' in alt), alt));
  const r = {};
  for (let i = 0; i < 60; i++) r['d1-' + (1000 + i)] = { g: 'suchen', lv: 1, s: 1, e: 1 };
  for (let i = 0; i < 15; i++) r['d1-' + (100 + i)] = { g: 'suchen', lv: 1, s: 1, e: 1, m: 1 };
  const k = M.mergeFokus({ r }, {}).r, mk = Object.keys(k).filter((x) => k[x].m);
  out.push(res('häufiges Spielen verdrängt die Vergleichsrunden nicht: 40 gewöhnliche und eigens die 12 jüngsten Vergleichsrunden', Object.keys(k).length === 52 && mk.length === 12 && !k['d1-102'] && k['d1-103'], Object.keys(k).length + '/' + mk.length));
  const g = (o) => ({ profile: { games: {}, fokus: { r: o } } });
  const voll = Object.fromEntries(Object.entries(k).filter(([, e]) => !e.m));
  out.push(res('„Enthält alles“: eine fehlende Vergleichsrunde ist auch bei vollen 40 gewöhnlichen Runden ein Verlust', !M.covers(g(voll), g({ 'd1-114': { g: 'suchen', lv: 1, s: 1, e: 1, m: 1 } })) && M.covers(g(voll), g({ 'd1-5': { g: 'suchen', lv: 1, s: 1, e: 1 } })), 'covers falsch'));
  return out;
}

/* ---------- Tagesabenteuer, Missionen, Vergleichsrunde ---------- */
async function plan(env, { boot }) {
  const out = gesetze();
  const add = (n, ok, r) => out.push(res(n, ok, r));
  const page = await boot(env, { viewport: { width: 390, height: 664 } });
  await page.clock.install({ time: START });
  await page.evaluate(HILFE);
  const stelle = (t) => page.clock.setFixedTime(t);

  /* Zehn Wochen Alltag, vier Kinder: spielt täglich / jeden Tag auch Lese-Treppe / nur am Wochenende / lässt die längere Station immer aus */
  const lauf = async (wochen, tu) => {
    const tage = [];
    await stelle(START - TAG); await page.evaluate(() => __d.neu());
    for (let i = 0; i < wochen * 7; i++) {
      await stelle(START + i * TAG);
      const t = await page.evaluate(tu, i);
      tage.push(t);
    }
    return tage;
  };
  const fenster = (l, f) => l.slice(6).map((_, i) => l.slice(i, i + 7).filter(f).length); // je sieben Tage hintereinander
  const doppelt = (l) => { const x = l.filter((t) => t && t.lang).map((t) => t.art); return x.filter((a, i) => i && a === x[i - 1]).length; };

  const taeglich = await lauf(10, () => { const a = __d.karte(); const o = { lang: a.lang || null, art: a.lang ? LT.fokus.art(a.lang) : null, games: a.games.slice() }; a.games.forEach((g) => __d.fertig(g)); return o; });
  let w = fenster(taeglich, (t) => t.lang);
  add('täglich spielendes Kind: in jeder Woche an 2 bis 4 Tagen eine längere Station, immer die erste von drei', Math.min(...w) >= 2 && Math.max(...w) <= 4 && taeglich.every((t) => t.games.length === 3 && (!t.lang || t.games[0] === t.lang)), w.join());
  add('nie zweimal hintereinander dieselbe Art', doppelt(taeglich) === 0, taeglich.map((t) => t.art).join());
  const arten = new Set(taeglich.map((t) => t.art));
  add('„Suchen“ und „Geschichten“ kommen beide dran, höchstens eine längere Sache je Tag, ruhige Übungen nie außer der Reihe', arten.has('suchen') && arten.has('geschichten')
    && (await page.evaluate((l) => l.every((t) => t.games.filter((g) => LT.fokus.art(g)).length === (t.lang ? 1 : 0)), taeglich)), [...arten].join());

  const treppe = await lauf(6, () => { const a = __d.karte(); const o = { lang: a.lang || null, art: a.lang ? LT.fokus.art(a.lang) : null, ruhig: !!(a.lang && LT.games[a.lang].ruhig) }; a.games.forEach((g) => __d.fertig(g)); __d.fertig('lesetreppe', null); return o; });
  w = fenster(treppe.slice(7), (t) => t.lang);
  add('Lese-Treppe jeden Tag zählt mit: nur noch 2 Vorschläge je Woche, und zwar ruhige Übungen', Math.min(...w) >= 1 && Math.max(...w) <= 3 && treppe.slice(7).filter((t) => t.lang).every((t) => t.ruhig) && treppe.slice(7).filter((t) => t.lang).length >= 8, w.join());

  const wochenende = await lauf(6, (i) => { if (i % 7 < 5) return null; const a = __d.karte(); const o = { lang: a.lang || null, art: a.lang ? LT.fokus.art(a.lang) : null }; a.games.forEach((g) => __d.fertig(g)); return o; });
  add('nur am Wochenende: an beiden Tagen eine, nie zweimal dieselbe', wochenende.filter(Boolean).every((t) => t.lang) && !doppelt(wochenende), wochenende.filter(Boolean).map((t) => t.art).join());

  const auslassen = await lauf(6, () => { const a = __d.karte(); const o = { lang: a.lang || null, art: a.lang ? LT.fokus.art(a.lang) : null }; a.games.forEach((g) => { if (g !== a.lang) __d.fertig(g); }); return o; });
  w = fenster(auslassen, (t) => t.lang);
  add('wer sie immer auslässt, wird nicht gedrängt: höchstens 4 je Woche, nie dieselbe nacheinander', Math.max(...w) <= 4 && !doppelt(auslassen), w.join());

  /* Höchste Stufe sicher: selten */
  const profi = await lauf(8, (i) => {
    const G = LT.progress.profile.games;
    if (!i) ['suchen', 'geschichten'].forEach((g) => { const r = LT.progress.game(g); r.level = r.maxLevelReached = LT.games[g].levels; r.rounds = 1; r.history = [{ t: Date.now() - 86400000, level: r.level, score: 1 }]; });
    const a = __d.karte(); const o = { lang: a.lang || null };
    a.games.forEach((g) => __d.fertig(g, 1)); return Object.assign(o, { lv: G.suchen.level });
  });
  const nr = profi.map((t, i) => (t.lang === 'suchen' ? i : -1)).filter((i) => i >= 0);
  add('auf der höchsten Stufe wird sie selten: „Suchen“ frühestens alle 14 Tage', nr.length >= 1 && nr.every((x, i) => !i || x - nr[i - 1] >= 14), nr.join());

  /* Überspringen, Mitzählen, Kiste */
  await stelle(START);
  let r = await page.evaluate(() => {
    const o = {}, P = LT.progress;
    const D = () => document.querySelector('#app .daily');
    const said = []; const say = LT.speech.say; LT.speech.say = function (t) { said.push(t); return Promise.resolve(); };
    const konfetti = []; const kf = LT.ui.confetti; LT.ui.confetti = (n) => konfetti.push(n);
    __d.neu();
    const a = __d.karte();
    o.lang = a.lang; o.games = a.games.slice();
    o.kisteVorher = !!D().querySelector('.chest'); o.stationen = D().querySelectorAll('.station').length;
    __d.fertig(a.games[1]);
    __d.karte();
    o.ringNachAuslassen = [...D().querySelectorAll('.station')].findIndex((s) => s.classList.contains('up') || s.classList.contains('next'));
    __d.fertig(a.games[2]);
    __d.karte();
    o.kisteAuf = !!D().querySelector('.chest.open'); o.langOffen = !P.profile.adventure.done[0];
    o.ringAmEnde = !!D().querySelector('.station.up, .station.next');
    said.length = 0;
    return new Promise((ok) => setTimeout(() => {
      o.ansage = said.slice();
      D().querySelector('.chest').click();
      o.belohnt = P.profile.adventure.rewarded; o.konfetti = konfetti.slice(); o.dialog = !!document.querySelector('.overlay .sticker-reveal');
      // Mitzählen: eine Wissensreise statt der vorgeschlagenen Übung
      __d.neu(); const b = __d.karte(); __d.fertig('w-wald' in LT.games ? 'w-wald' : Object.keys(LT.games).find((g) => LT.games[g].area === 'wissen'));
      o.mitgezaehlt = P.profile.adventure.done[0] && b.lang === P.profile.adventure.games[0];
      // Tag ohne längere Station: Kiste wie bisher von Anfang an, große Feier
      __d.neu(); P.profile.adventure = { date: LT.util.today(), games: ['zaehlen', 'reime', 'formen'], done: [true, true, false], rewarded: false };
      __d.karte(); o.normalKiste = !!D().querySelector('.chest') && !D().querySelector('.chest.open');
      D().querySelector('.chest').click(); o.normalSatz = said[said.length - 1];
      __d.fertig('formen'); __d.karte(); konfetti.length = 0; D().querySelector('.chest.open').click(); o.normalKonfetti = konfetti.slice();
      // Heute schon lange dabeigewesen, bevor die Karte zum ersten Mal erscheint: kein weiterer Vorschlag
      __d.neu(); __d.fertig('suchen'); o.schonHeute = !__d.karte().lang;
      LT.speech.say = say; LT.ui.confetti = kf;
      document.querySelectorAll('.overlay').forEach((x) => x.remove());
      ok(o);
    }, 900));
  });
  add('mit längerer Station: drei Stationen, die Kiste ist vorher nicht zu sehen', r.lang && r.stationen === 3 && !r.kisteVorher, r);
  add('ausgelassen: der Ring geht zur nächsten Station; nach den beiden anderen ist die Kiste da und offen', r.ringNachAuslassen === 2 && r.kisteAuf && r.langOffen && !r.ringAmEnde, r);
  add('Flo sagt dann nur „Tippe auf die Schatzkiste!“ (nicht „alle drei geschafft“)', r.ansage.includes('Tippe auf die Schatzkiste!') && !r.ansage.some((t) => /alle drei/.test(t)), r.ansage);
  add('Kiste öffnen: Sticker wie sonst, höchstens 24 Konfettiteile', r.belohnt && r.dialog && Math.max(...r.konfetti) <= 24, r);
  add('eine andere längere Sache (Wissensreise) zählt für die längere Station mit', r.mitgezaehlt, r);
  add('Tage ohne längere Station bleiben, wie sie waren (Kiste sichtbar, Satz, große Feier)', r.normalKiste && /^Schaffe alle drei/.test(r.normalSatz) && r.normalKonfetti.join() === '140', r);
  add('hat das Kind heute schon etwas Langes gemacht, kommt kein weiterer Vorschlag', r.schonHeute, r);

  /* Klasse 4: Missionen */
  const k4 = [];
  await stelle(START); await page.evaluate(() => __d.neu('klasse4'));
  for (let i = 0; i < 56; i++) {
    await stelle(START + i * TAG);
    k4.push(await page.evaluate((spielt) => {
      const S = LT.k4s, t = S.missions.today(), c = t.list[2], a = __d.karte();
      const l = c.defs.find((d) => d.t === 'lang'), o = { lang: !!l, g: l && l.g, nur: c.defs.length, abenteuer: (a ? a.games : []).some((g) => LT.games[g].ruhig) || !!(a && a.lang) };
      if (o.lang && spielt) { S.onRound(LT.games['kopfrechen-dojo'], { score: 0.5, stars: 2 }); const vor = S.missions.today().list[2].defs[1].p; S.onRound(LT.games[l.g], { score: 0.5, stars: 2, sek: 600 }); LT.progress.finishRound(l.g, { score: 0.5 }); const n = S.missions.today().list[2]; o.zaehlt = vor === 0 && n.done; }
      return o;
    }, i < 14));
  }
  w = fenster(k4, (t) => t.lang);
  add('Klasse 4: Lese-Expedition und Schreibheft zusammen an 1 bis 2 Tagen je Woche als eine von zwei Möglichkeiten', Math.max(...w) === 2 && Math.min(...w) >= 1 && k4.every((t) => t.nur === 2), w.join());
  const reihe = k4.slice(0, 14).filter((t) => t.lang).map((t) => t.g);
  add('Klasse 4: Wer beides macht, bekommt beides im Wechsel', reihe.length >= 3 && reihe.every((g, i) => !i || g !== reihe[i - 1]) && new Set(reihe).size === 2, reihe.join());
  add('Klasse 4: nur die genannte Übung erfüllt sie; im Tagesabenteuer kommt sie nicht zusätzlich', k4.slice(0, 14).filter((t) => t.lang).every((t) => t.zaehlt) && k4.every((t) => !t.abenteuer), k4.slice(0, 14));
  r = await page.evaluate(() => {
    const S = LT.k4s, X = LT.k4.expedition, o = {}, P = LT.progress;
    __d.neu('klasse4'); const day = LT.util.today();
    o.vorher = S.missions.langHeute(day);
    LT.k4s.ui.homeBox(); let ov = LT.k4s.ui.showMissions(); o.text = ov.textContent; ov.remove();
    o.farbe = S.missions.describe({ t: 'lang', g: 'lese-expedition', n: 1 });
    const alt = X.neuesDa; LT.games['lese-expedition'].fokus.neues = () => false; o.nichtsNeues = S.missions.langHeute(day); const da = LT.gameShown; LT.gameShown = (g) => g !== 'schreibheft' && da(g); o.garNichts = S.missions.langHeute(day); LT.gameShown = da; LT.games['lese-expedition'].fokus.neues = (lv) => alt(lv);
    P.setSetting('stage', 'klasse5'); o.klasse5 = S.missions.langHeute(day); o.ersetzt = !S.missions.ensure(day).defs.some((d) => d.t === 'lang');
    P.setSetting('stage', 'klasse4'); P.profile.k4 = { v: 1, skills: {} }; S.onRound(LT.games['kopfrechen-dojo'], { score: 1, stars: 3 }); P.finishRound('lese-expedition', { score: 0.6 }); o.selbst = S.missions.langHeute(S.addDays(day, 1));
    return o;
  });
  add('Klasse 4: ohne ungelesene Texte kommt das Schreibheft, ohne beides und in Klasse 5 kein Vorschlag, offene Mission wird beim Stufenwechsel ersetzt', r.vorher === 'lese-expedition' && r.nichtsNeues === 'schreibheft' && !r.garNichts && !r.klasse5 && r.ersetzt, r);
  add('Klasse 4: selbst gespielt zählt mit (am nächsten Tag kein Vorschlag)', r.selbst === false, r);
  add('Klasse 4: Mission ohne vorher angekündigte Belohnung für diese Wahl', /Lese-Expedition/.test(r.text) && !/Dann gibt es ein Kartenpaket/.test(r.text), r.text);

  /* Vergleichsrunde */
  r = await page.evaluate((T) => {
    const F = LT.fokus, P = LT.progress, o = {}, TAG = 86400000;
    const an = (tag, stufe) => { P.game('suchen').level = stufe || P.game('suchen').level || 1; const v = F.vergleichHeute('suchen', T + tag * TAG); return v ? v.stufe : 0; };
    __d.neu();
    o.imTest = F.vergleichHeute('suchen'); F.vergleichImTest = true;
    P.game('suchen').level = 3;
    __d.runde(T - 3 * TAG); __d.runde(T - 2 * TAG); o.zuFrueh = an(0); __d.runde(T - TAG);
    o.erste = an(0, 3);
    __d.runde(T, { messung: true, quote: 0.6 });
    o.selberTag = an(0); o.zweite = an(1, 5);
    __d.runde(T + TAG, { messung: true, quote: 0.62 });
    o.pause = [an(2, 5), an(20, 5), an(27, 5)]; o.wieder = an(28, 5);
    o.ohneVergleich = F.vergleich();
    __d.runde(T + 28 * TAG, { messung: true, quote: 0.8 }); __d.runde(T + 30 * TAG, { messung: true, quote: 0.76 });
    const g = F.vergleich(); o.gleich = [g.damals.q, g.jetzt.q, g.urteil];
    o.neueReihe = an(57, 5); // zwei Zeitpunkte auf Stufe 3, das Kind ist weiter
    o.punkte = F.zeitpunkte().map((p) => [p.lv, p.runden]);
    // 20 Punkte und mehr
    const m = JSON.parse(JSON.stringify(P.profile.fokus)); Object.values(m.r).forEach((e) => { if (e.m && e.q > 70) e.q = 85; });
    o.mehr = F.vergleich(m).urteil;
    Object.values(m.r).forEach((e) => { if (e.m && e.q > 70) e.me = 30; }); o.andereGroesse = F.vergleich(m);
    // abgebrochen: heute nicht noch einmal; zweimal: zwei Wochen Ruhe; abschaltbar; andere Spiele nie
    __d.runde(T + 57 * TAG, { messung: true, ende: 'abbruch' }); o.abbruch = [an(57), an(58, 5)];
    __d.runde(T + 58 * TAG, { messung: true, ende: 'abbruch' }); o.zweimal = [an(59), an(70), an(73, 5)];
    P.setSetting('vergleich', false); o.aus = an(73); P.setSetting('vergleich', true);
    o.andere = F.vergleichHeute('geschichten', T + 73 * TAG);
    o.auswertung = F.auswertung({ jetzt: T + 30 * TAG }).spiele.suchen.quote || null;
    // zweite Runde kam nie: neuer Anfang
    P.profile.fokus = { r: {} }; [-3, -2, -1].forEach((d) => __d.runde(T + d * TAG)); __d.runde(T, { messung: true }); o.verfallen = [an(14, 4), an(15, 4)];
    F.vergleichImTest = false;
    return o;
  }, START);
  add('Vergleichsrunde: erst nach drei gewöhnlichen Runden, im Testmodus nur auf Wunsch', r.imTest === null && r.zuFrueh === 0 && r.erste === 3, r);
  add('Vergleichsrunde: zweite Runde an einem anderen Tag auf derselben Stufe, dann vier Wochen Pause', r.selberTag === 0 && r.zweite === 3 && r.pause.join() === '0,0,0' && r.wieder === 3, r);
  add('Vergleichsrunde: ohne zweiten Zeitpunkt keine Aussage; 17 Punkte sind „etwa gleich“, 24 „mehr“', r.ohneVergleich === null && r.gleich.join() === '61,78,gleich' && r.mehr === 'mehr', r);
  add('Vergleichsrunde: verschieden große Blätter werden nicht verglichen', r.andereGroesse === null, r);
  add('Vergleichsrunde: nach zwei Zeitpunkten neue Reihe auf der höheren Stufe', r.neueReihe === 5 && JSON.stringify(r.punkte) === '[[3,2],[3,2]]', r);
  add('Vergleichsrunde: nach einem Abbruch heute nicht noch einmal, nach zweien zwei Wochen Ruhe', r.abbruch.join() === '0,5' && r.zweimal.join() === '0,0,5', r);
  add('Vergleichsrunde: abschaltbar, nur für „Suchen“, zählt nicht in die gewöhnliche Trefferquote', r.aus === 0 && r.andere === null && !r.auswertung, r);
  add('Vergleichsrunde: kam die zweite Runde nicht, beginnt nach zwei Wochen ein neuer Zeitpunkt', r.verfallen[0] === 3 && r.verfallen[1] === 4, r);

  /* Vergleichsrunde im Spiel: still gestartet, Stufe bleibt, „Nochmal“ ist wieder gewöhnlich */
  await page.close();
  const spiel = await boot(env, { viewport: { width: 390, height: 664 } }); // echte Uhr
  await spiel.evaluate(HILFE);
  r = await spiel.evaluate(async () => {
    const F = LT.fokus, P = LT.progress, A = LT.app, E = LT.engine, o = {};
    const bis = async (f, ms = 60000) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await new Promise((x) => setTimeout(x, 20)); return !!f(); };
    const ende = () => document.querySelector('[data-test="round-end"]');
    __d.neu(); F.vergleichImTest = true;
    P.game('suchen').level = 2; P.game('suchen').rounds = 3;
    [3, 2, 1].forEach((d) => __d.runde(Date.now() - d * 86400000, { stufe: 2 }));
    A.startGame('suchen', { from: 'home' });
    o.start = [E.current.opts.messung === true, E.current.level, document.querySelectorAll('.overlay').length];
    const t0 = performance.now();
    while (!ende() && performance.now() - t0 < 90000) {
      for (let n = 0, z; n < 60 && (z = document.querySelector('.su-ding[data-test-correct]')); n++) z.click();
      const h = document.querySelector('.su-haken'); if (h) h.click();
      await new Promise((x) => setTimeout(x, 40));
    }
    o.ende = !!ende(); o.stufe = P.profile.games.suchen.level;
    const l = F.liste(P.profile.fokus); o.eintrag = l[l.length - 1];
    if (!ende()) return Object.assign(o, { nochmal: [] });
    ende().querySelector('.round-again').click();
    await bis(() => E.current && !ende());
    o.nochmal = [!!E.current.opts.messung, E.current.level];
    E.stop();
    // zu wenig Restzeit: gewöhnliche (kürzere) Runde
    P.profile.fokus.r = {}; [3, 2, 1].forEach((d) => __d.runde(Date.now() - d * 86400000, { stufe: 2 }));
    P.setSetting('dailyLimit', 2); A.startGame('suchen', { from: 'home' }); o.knapp = !!(E.current && E.current.opts.messung); E.stop();
    P.setSetting('dailyLimit', 0); LT.fokus.vergleichImTest = false; A.showHome();
    return o;
  });
  add('Vergleichsrunde im Spiel: startet ohne Hinweis auf der Stufe des Kindes', r.start[0] && r.start[1] === 2 && r.start[2] === 0, r);
  add('… ganz gespielt bleibt die Stufe, der Eintrag trägt m: 1', r.ende && r.stufe === 2 && r.eintrag.m === 1 && r.eintrag.e === 1 && r.eintrag.lv === 2, r);
  add('… „Nochmal“ ist wieder eine gewöhnliche Runde; bei knapper Restzeit kommt keine Vergleichsrunde', r.nochmal[0] === false && r.nochmal[1] === 2 && !r.knapp, r);
  await spiel.close();
  return out;
}

/* ---------- Freischaltung: echte Regeln, Bestandskinder ---------- */
async function frei(env, { boot }) {
  const out = [];
  const add = (n, ok, r) => out.push(res(n, ok, r));
  const page = await boot(env, { url: env.url('/index.html?test&unlock=real') });
  await page.evaluate(HILFE);
  const r = await page.evaluate((NEU) => {
    const U = LT.unlock, P = LT.progress, o = {};
    const offen = () => NEU.map((g) => (U.isGameOpen(g) ? 1 : 0)).join('');
    const sichtbar = () => { LT.app.screen = null; LT.app.showHome(); return [...document.querySelectorAll('#app .home .area-card[data-area]:not(.is-fog):not(.is-pending)')].map((c) => c.dataset.area); };
    const aufInsel = (area) => { LT.app.showArea(area); return NEU.filter((g) => [...document.querySelectorAll('#app .area-screen .game-title')].some((c) => c.textContent === LT.games[g].title)); };
    const frisch = (stage) => { P.reset(); LT.reise.reset(); P.setSetting('stage', stage); U.refresh(); };
    const leeren = () => { while (U.queue().length) U.shift(); };
    // Vorschule: nacheinander
    frisch('vorschule'); o.v0 = offen();
    P.finishRound('formen', { score: 0.7 }); o.v1 = offen();
    P.finishRound('reihenfolge', { score: 0.7 }); o.v2 = offen();
    leeren(); o.vInseln = sichtbar(); o.vKarten = aufInsel('denken');
    // Klasse 1: beide frei, Expedition nie
    frisch('klasse1'); o.k1 = offen(); leeren(); o.k1Karten = aufInsel('denken');
    // Klasse 4: nur Expedition und Schreibheft, still
    frisch('klasse4'); o.k4 = offen(); o.k4Feier = U.queue().length; o.k4Inseln = sichtbar(); o.k4Karten = aufInsel('deutsch4');
    // Bestandskind Vorschule: Stand von vor diesem Update (freigeschaltet ohne die neuen Spiele, Sterne, Stufen, laufendes Tagesabenteuer)
    frisch('vorschule');
    const heute = LT.util.today();
    ['formen', 'reihenfolge', 'memory', 'zaehlen', 'reime'].forEach((g) => { P.finishRound(g, { score: 0.9 }); P.finishRound(g, { score: 0.9 }); });
    leeren();
    const p = P.profile;
    NEU.forEach((g) => { delete p.unlocked.games[g]; delete p.unlockSeen.games[g]; delete p.games[g]; });
    delete p.fokus; delete p.settings.vergleich;
    p.adventure = { date: heute, games: ['zaehlen', 'reime', 'memory'], done: [true, false, false], rewarded: false };
    P.save(true);
    const vor = JSON.parse(JSON.stringify({ stars: p.stars, stickers: p.stickers, games: p.games, frei: Object.keys(p.unlocked.games).sort(), inseln: Object.keys(p.unlocked.islands).sort(), adv: p.adventure }));
    P.load();
    const n = P.profile;
    o.b = {
      sterne: n.stars === vor.stars, sticker: JSON.stringify(n.stickers) === JSON.stringify(vor.stickers), spiele: JSON.stringify(n.games) === JSON.stringify(vor.games),
      frei: vor.frei.every((g) => n.unlocked.games[g]), inseln: vor.inseln.every((g) => n.unlocked.islands[g]), dazu: offen(), feiern: U.queue().map((q) => q.kind + ':' + q.id),
    };
    LT.app.showHome(); o.b.adv = JSON.stringify(P.profile.adventure) === JSON.stringify(vor.adv); o.b.vergleich = P.settings().vergleich;
    // Bestandskind Klasse 4
    frisch('klasse4'); P.finishRound('kopfrechen-dojo', { score: 0.9 }); P.profile.k4.cards = { x: 2 }; ['lese-expedition', 'schreibheft'].forEach((g) => { delete P.profile.unlocked.games[g]; delete P.profile.unlockSeen.games[g]; });
    P.profile.k4.ms = { [heute]: { defs: [{ t: 'round', n: 1 }, { t: 'tasks', n: 8 }, { t: 'series', n: 5 }, { t: 'good', n: 1 }], p: { a: 1, b: 3 }, ok: { a: 5 }, rw: { a: 1 } } };
    P.save(true); const k = JSON.stringify([P.profile.stars, P.profile.k4.cards, P.profile.k4.ms]); P.load(); LT.app.showHome();
    o.b4 = [JSON.stringify([P.profile.stars, P.profile.k4.cards, P.profile.k4.ms]) === k, offen(), U.queue().length];
    // erster Tag des Tagesabenteuers (Flo stellt es samt Kiste vor): keine längere Station
    frisch('vorschule'); ['formen', 'zaehlen', 'reime', 'reihenfolge', 'gefuehle'].forEach((g) => P.finishRound(g, { score: 0.7 }));
    P.profile.adventure = null; Object.values(P.profile.games).forEach((x) => { x.history.forEach((h) => { h.t -= 3 * 86400000; }); });
    LT.app.showHome(); o.ersterTag = P.profile.adventure && !P.profile.adventure.lang;
    leeren(); P.profile.unlocked.flags.adventure -= 86400000 * 2; P.profile.adventure = null; LT.app.showHome();
    const a = P.profile.adventure; o.spaeter = [a.lang, a.games.every((g) => U.isGameOpen(g))];
    return o;
  }, NEU);
  add('Vorschule: „Suchen“ kommt mit „Formen“, „Geschichten“ mit „Was passiert zuerst?“, Lese-Expedition und Schreibheft nie', r.v0 === '0000' && r.v1 === '1000' && r.v2 === '1100', r);
  add('Vorschule: Denk-Insel steht auf der Weltkarte und zeigt beide Karten', r.vInseln.includes('denken') && r.vKarten.join() === 'suchen,geschichten', r);
  add('Klasse 1: beide sofort frei und auf der Insel', r.k1 === '1100' && r.k1Karten.join() === 'suchen,geschichten', r);
  add('Klasse 4: nur Lese-Expedition und Schreibheft, ohne Feier, auf der Sprach-Werkstatt zu sehen', r.k4 === '0011' && r.k4Feier === 0 && r.k4Inseln.includes('deutsch4') && !r.k4Inseln.includes('denken') && r.k4Karten.join() === 'lese-expedition,schreibheft', r);
  add('Bestandskind Vorschule: Sterne, Sticker, Stufen, Inseln, Spiele und das laufende Tagesabenteuer bleiben', r.b.sterne && r.b.sticker && r.b.spiele && r.b.frei && r.b.inseln && r.b.adv, r.b);
  add('Bestandskind Vorschule: die neuen Übungen kommen dazu und werden vorgestellt; Vergleichsrunde steht auf „an“', r.b.dazu === '1100' && r.b.feiern.join() === 'game:suchen,game:geschichten' && r.b.vergleich === true, r.b);
  add('Bestandskind Klasse 4: Karten und die Missionen von heute bleiben, Expedition und Schreibheft sind still frei', r.b4[0] && r.b4[1] === '0011' && r.b4[2] === 0, r.b4);
  add('am ersten Tag des Tagesabenteuers noch keine längere Station (Flo erklärt da die Kiste), danach nur aus freien Spielen', r.ersterTag && r.spaeter[0] && r.spaeter[1], r);
  await page.close();
  return out;
}

/* ---------- Elternkarte ---------- */
/** Beispielstand für Karte und Bilder: neun Übungen in vier Wochen, eine Vergleichsrunde vor fünf Wochen und eine jetzt. */
const BEISPIEL = () => {
  const T = Date.now(), D = 86400000, r = __d.runde;
  LT.progress.game('suchen').level = 5; LT.progress.game('suchen').rounds = 11;
  LT.progress.game('geschichten').level = 2; LT.progress.game('geschichten').rounds = 2;
  r(T - 40 * D, { stufe: 2, menge: 20, quote: 0.6 });
  [36, 34].forEach((d) => r(T - d * D, { messung: true, quote: 0.62 }));
  [20, 18, 15, 12, 9].forEach((d, i) => r(T - d * D, { stufe: 5, menge: 36, quote: 0.66 + i * 0.02, dauer: 300 + i * 20 }));
  [7, 5].forEach((d) => r(T - d * D, { messung: true, quote: 0.7 }));
  r(T - 4 * D, { spiel: 'geschichten', stufe: 1, menge: 1, dauer: 660 });
  r(T - 3 * D, { spiel: 'geschichten', stufe: 2, menge: 1, dauer: 100, ende: 'abbruch' });
  r(T - 2 * D, { spiel: 'geschichten', stufe: 2, menge: 1, dauer: 100, ende: 'zeit' });
};
async function karte(env, { boot }) {
  const out = [];
  const add = (n, ok, r) => out.push(res(n, ok, r));
  const page = await boot(env, { viewport: { width: 390, height: 664 } });
  await page.evaluate(HILFE);
  const lies = () => page.evaluate(() => { LT.app.showParents('progress'); const c = document.querySelector('[data-test="dranbleiben"]'); return c ? c.textContent.replace(/\s+/g, ' ') : null; });
  await page.evaluate(() => __d.neu());
  let t = await lies();
  const satz = 'Hier übt Ihr Kind, bei einer Sache zu bleiben. Besser im Spiel heißt noch nicht konzentrierter im Alltag. Schlaf und Bewegung helfen der Aufmerksamkeit nachweislich mit.';
  const schluss = 'Das ist kein Test und keine Diagnose. Müdigkeit, Uhrzeit und Laune zählen mit.';
  add('leer: Begleitsatz, „noch keine lange Übung“, Schlusssatz', t && t.includes(satz) && t.includes('noch keine lange Übung') && t.trim().endsWith(schluss), t);
  await page.evaluate(BEISPIEL);
  t = await lies();
  add('Hauptaussage in Worten, Zeitlimit zählt nicht als Abbruch', t.includes('In den letzten 4 Wochen 8 von 9 langen Übungen zu Ende gebracht.') && t.includes('Längste am Stück: 11 Minuten.') && t.includes('Suchen: heute 36 statt 20 Dinge je Blatt.'), t);
  add('Trefferquote ab fünf Runden derselben Stufe, kleine Unterschiede „etwa gleich“', /Trefferquote auf Stufe 5 \(5 Runden\): etwa gleich/.test(t), t);
  add('Vergleichsrunde: „Ähnliche Aufgabe wie im …“, 8 Punkte sind „etwa gleich“, nächster Termin', /Ähnliche Aufgabe wie (im|am) .+\(Stufe 3\): etwa gleich viel gefunden \(Trefferquote damals 62 %, zuletzt 70 %\)\. Die nächste kommt frühestens am/.test(t), t);
  add('keine Diagnosewörter', !/auffällig|impulsiv|Konzentrationswert|ADHS|geübter/i.test(t) && t.includes(schluss), t);
  let r = await page.evaluate(() => {
    const c = document.querySelector('[data-test="dranbleiben"]'), cb = c.querySelector('.p-dran-vergleich input');
    const vor = cb.checked; cb.click();
    const n = c.querySelector('.p-dran-vergleich');
    return { vor, aus: LT.progress.settings().vergleich, text: n.textContent, an: n.querySelector('input').checked, stempel: LT.progress.profile.settingsT && LT.progress.profile.settingsT.vergleich > 0 };
  });
  add('Schalter: an → aus, gespeichert mit Zeitstempel fürs Konto, der Text sagt es', r.vor === true && r.aus === false && r.an === false && /Ausgeschaltet/.test(r.text) && r.stempel, r);
  r = await page.evaluate(() => {
    const o = {};
    __d.neu('klasse4'); LT.app.showParents('progress'); const c = document.querySelector('[data-test="dranbleiben"]'); o.k4 = c.textContent; o.schalter = !!c.querySelector('.p-dran-vergleich');
    LT.progress.reset(); LT.app.showHome(); o.kind = document.querySelector('#app').textContent;
    return o;
  });
  add('Klasse 4: Karte mit der Lese-Expedition, ohne Vergleichsrunde', /Lese-Expedition/.test(r.k4) && !/Suchen/.test(r.k4) && !r.schalter, r.k4);
  add('das Kind sieht davon nichts (Weltkarte)', !/Dranbleiben|Trefferquote/.test(r.kind), r.kind.slice(0, 200));
  await page.close();
  return out;
}

/* ---------- Layout: Karte und Tagesabenteuer mit längerer Station ---------- */
async function layout(env, { boot }) {
  const out = [];
  const bilder = process.env.DRAN_BILDER || '';
  for (const [w, h] of [[320, 568], [375, 667], [390, 664], [667, 320], [820, 1180], [1180, 820]]) {
    const page = await boot(env, { viewport: { width: w, height: h } });
    await page.evaluate(HILFE);
    await page.evaluate(() => __d.neu());
    for (const stand of ['anfang', 'kiste']) {
      const r = await page.evaluate((s) => {
        if (s === 'anfang') { LT.progress.profile.adventure = null; __d.karte(); } else { const a = LT.progress.profile.adventure; a.done = a.games.map((g) => g !== a.lang); __d.karte(); }
        const box = document.querySelector('#app .daily'), b = box.getBoundingClientRect(), st = [...box.querySelectorAll('.station, .chest, .daily-title')].map((n) => n.getBoundingClientRect());
        return { lang: LT.progress.profile.adventure.lang, kiste: !!box.querySelector('.chest'), klein: [...box.querySelectorAll('.station, .chest')].filter((n) => n.offsetWidth < 44 || n.offsetHeight < 44).map((n) => [n.className, n.offsetWidth, n.offsetHeight]), // offset*: ohne die laufende Einblendung
          raus: st.filter((x) => x.left < b.left - 1 || x.right > b.right + 1 || x.right > innerWidth + 1).length, breit: document.documentElement.scrollWidth > innerWidth + 1 };
      }, stand);
      if (bilder) await page.evaluate(() => { document.querySelector('#app .daily').scrollIntoView({ block: 'center' }); return new Promise((x) => setTimeout(x, 1800)); });
      if (bilder) await page.screenshot({ path: `${bilder}/abenteuer-${stand}-${w}x${h}.png` });
      out.push(res(`${w}×${h}: Tagesabenteuer mit längerer Station (${stand}) passt, Ziele ab 44 px`, r.lang && r.kiste === (stand === 'kiste') && !r.raus && !r.breit && !r.klein.length, r));
    }
    await page.evaluate(BEISPIEL);
    const k = await page.evaluate(() => {
      LT.app.showParents('progress');
      const c = document.querySelector('[data-test="dranbleiben"]'); c.scrollIntoView({ block: 'start' });
      const b = c.getBoundingClientRect(), s = c.querySelector('.p-dran-vergleich input').getBoundingClientRect(), z = c.querySelector('.p-dran-vergleich .p-row').getBoundingClientRect();
      return { raus: [...c.querySelectorAll('*')].filter((n) => { const x = n.getBoundingClientRect(); return x.width && (x.right > b.right + 1 || x.left < b.left - 1); }).length, rand: b.left < -1 || b.right > innerWidth + 1, schalter: [s.width, s.height], zeile: z.height };
    });
    if (bilder) {
      await page.evaluate(() => { const st = document.createElement('style'); st.textContent = '.parent-tabs, [role="tablist"] { position: static !important; }'; document.head.appendChild(st); });
      await page.setViewportSize({ width: w, height: Math.max(h, 1500) });
      await page.waitForTimeout(500);
      await (await page.$('[data-test="dranbleiben"]')).screenshot({ path: `${bilder}/karte-${w}x${h}.png` });
    }
    out.push(res(`${w}×${h}: Elternkarte „Dranbleiben“ bleibt im Bild`, !k.raus && !k.rand && Math.min(...k.schalter) >= 24, k));
    if (bilder) await page.setViewportSize({ width: w, height: h });
    const m = await page.evaluate(async () => {
      __d.neu('klasse4'); LT.app.showHome();
      const ov = LT.k4s.ui.showMissions(); await new Promise((x) => setTimeout(x, 700));
      const p = ov.querySelector('.panel') || ov.firstElementChild, b = p.getBoundingClientRect();
      const raus = [...p.querySelectorAll('*')].filter((n) => { const x = n.getBoundingClientRect(); return x.width && (x.right > b.right + 1 || x.left < b.left - 1); }).length;
      return { text: /Lese-Expedition/.test(ov.textContent), raus, rand: b.left < -1 || b.right > innerWidth + 1, klein: [...p.querySelectorAll('button')].filter((n) => n.offsetWidth < 44 || n.offsetHeight < 44).length };
    });
    if (bilder) await page.screenshot({ path: `${bilder}/missionen-${w}x${h}.png` });
    out.push(res(`${w}×${h}: Missionen mit der Lese-Expedition als Wahl passen`, m.text && !m.raus && !m.rand && !m.klein, m));
    await page.close();
  }
  return out;
}

module.exports = (teil) => ({ plan, frei, karte, layout })[teil];
