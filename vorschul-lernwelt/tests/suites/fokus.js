/* ==========================================================================
   Ruhige Übungen – Fundament (Suite unit, Job fokus): def.ruhig, festeStufe, setQuote, Zwischenstand, Beobachtung (profile.fokus samt
   Vereinigungsregel), LT.voice.need, Zeitregel und Klasse-4-Schalter. Die beiden Testspiele werden nur hier angemeldet.
   Einzeln: node tests/smoke.js --suite=unit --job=fokus
   ========================================================================== */
const path = require('path');
const res = (name, ok, reason = '') => ({ name: 'Ruhige Übungen: ' + name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 500) });

/* ---------- Vereinigungsregel: Gesetze mit Zufallsständen (ohne Browser) ---------- */
function gesetze() {
  const M = require(path.join(__dirname, '../../js/core/merge.js'));
  const out = [];
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  // Schlüssel aus kleinem Vorrat (Überschneidungen), je Spiel teils deutlich mehr als 40 Einträge; das Spiel hängt am Schlüssel
  const eintrag = (t) => { const e = { g: ['suchen', 'lese-expedition', 'geschichten'][t % 3], lv: 1 + rnd(3), s: 60 + rnd(5) * 60, e: rnd(2) }; if (rnd(2)) e.q = rnd(101); if (!e.e && rnd(3) === 0) e.z = 1; return e; };
  const stand = () => {
    const r = {}, a = {};
    const n = [0, 5, 60, 200][rnd(4)];
    for (let i = 0; i < n; i++) { const t = 1000 + rnd(300); r['d' + 'ab'[rnd(2)] + '-' + t] = eintrag(t); }
    ['suchen', 'geschichten'].forEach((g) => { if (rnd(2)) a[g] = { t: 1000 + rnd(3), lv: 1 + rnd(2), me: 10 + rnd(5) }; });
    const f = { r };
    if (Object.keys(a).length) f.a = a;
    return f;
  };
  let idem = 0, komm = 0, asso = 0, kappe = 0, verlust = 0;
  const N = 400;
  for (let i = 0; i < N; i++) {
    const a = stand(), b = stand(), c = stand(), m = M.mergeFokus;
    const ab = m(a, b), aa = m(a, a);
    if (!M.same(m(aa, aa), aa) || !M.same(m(ab, a), ab) || !M.same(m(ab, b), ab)) idem++;
    if (!M.same(ab, m(b, a))) komm++;
    if (!M.same(m(ab, c), m(a, m(b, c)))) asso++;
    const je = {};
    Object.keys(ab.r).forEach((k) => { je[ab.r[k].g] = (je[ab.r[k].g] || 0) + 1; });
    if (Object.values(je).some((x) => x > 40)) kappe++;
    // verlustarm: Es fehlt nur, was älter ist als alle 40 behaltenen desselben Spiels; „beendet“ geht nie verloren
    const start = (k) => Number(k.split('-')[1]);
    [a, b].forEach((x) => Object.keys(x.r).forEach((k) => {
      if (ab.r[k]) { if (x.r[k].e > ab.r[k].e) verlust++; return; }
      const g = x.r[k].g, bleibt = Object.keys(ab.r).filter((y) => ab.r[y].g === g);
      if (bleibt.length !== 40 || bleibt.some((y) => start(y) < start(k))) verlust++;
    }));
  }
  out.push(res(`Vereinigung: wiederholbar, reihenfolgeunabhängig (${N} Zufallsstände)`, !idem && !komm && !asso, `idempotent ${idem}, kommutativ ${komm}, assoziativ ${asso} Verstöße`));
  out.push(res('Vereinigung: höchstens 40 je Spiel, es fehlt nur Älteres, „beendet“ gewinnt', !kappe && !verlust, `Obergrenze ${kappe}, Verlust ${verlust}`));
  const p = (r, a) => ({ games: {}, fokus: { r, a } });
  const v = M.profile(p({ 'd1-5': { g: 'suchen', lv: 1, s: 300, e: 0 } }, { suchen: { t: 9, lv: 2, me: 20 } }), p({ 'd1-5': { g: 'suchen', lv: 1, s: 200, e: 1 }, 'd2-6': { g: 'suchen', lv: 1, s: 100, e: 1 } }, { suchen: { t: 5, lv: 1, me: 12 } }), {});
  out.push(res('Vereinigung im ganzen Profil (M.profile); die früheste erste Runde bleibt', v.fokus.r['d1-5'].e === 1 && v.fokus.r['d1-5'].s === 200 && v.fokus.r['d2-6'] && v.fokus.a.suchen.me === 12, JSON.stringify(v.fokus)));
  const voll = {}; for (let i = 0; i < 40; i++) voll['d1-' + (100 + i)] = { g: 'suchen', lv: 1, s: 1, e: 1 };
  const alt = p({ 'd1-5': { g: 'suchen', lv: 1, s: 1, e: 1 } });
  out.push(res('„Enthält alles“: fehlender Eintrag ist ein Verlust, außer die Obergrenze ist erreicht', !M.covers({ profile: p({}) }, { profile: alt }) && M.covers({ profile: p(voll) }, { profile: alt }), 'covers falsch'));
  return out;
}

module.exports = async function fokus(env, { boot }) {
  const out = gesetze();
  const page = await boot(env, { viewport: { width: 375, height: 667 } });
  const r = await page.evaluate(async () => {
    const LT = window.LT, P = LT.progress, E = LT.engine, F = LT.fokus, A = LT.app, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : typeof reason === 'string' ? reason : JSON.stringify(reason) });
    const sleep = (ms) => new Promise((r2) => setTimeout(r2, ms));
    const bis = async (f, ms = 4000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await sleep(10); return !!f(); };
    // Mitschrift aller Extras
    const log = { ton: [], jubel: 0, denk: 0, stern: 0, konfetti: [], sagt: [] };
    const leer = () => { log.ton = []; log.jubel = log.denk = log.stern = 0; log.konfetti = []; log.sagt = []; };
    const huelle = (o, k, f) => { const alt = o[k]; o[k] = function (...a) { f(...a); return alt.apply(this, a); }; };
    huelle(LT.sfx, 'play', (n) => log.ton.push(n));
    huelle(LT.ui, 'cheer', () => log.jubel++);
    huelle(LT.ui, 'think', () => log.denk++);
    huelle(LT.ui, 'flyStar', () => log.stern++);
    huelle(LT.ui, 'confetti', (n) => log.konfetti.push(n));
    huelle(LT.speech, 'say', (t) => log.sagt.push(t));

    let ctx = null, weiter = null; // laufende Aufgabe, von außen gesteuert
    const task = (c) => new Promise((ok) => { ctx = c; c.setInstruction('Schau genau hin!'); const b = LT.util.el('button.probe', 'X'); c.stage.appendChild(b); weiter = ok; });
    const basis = { area: 'denken', icon: '🔍', levels: 4, task, noDemo: true, parent: { skill: 'x', goal: 'x', levels: ['a', 'b', 'c', 'd'], tip: 'x' } };
    let deckel = 4, start = 1, laenge = 0;
    LT.registerGame(Object.assign({}, basis, { id: 't-normal', title: 'Normal', rounds: 5 }));
    LT.registerGame(Object.assign({}, basis, { id: 't-ruhig', title: 'Ruhig', ruhig: true, festeStufe: true, weitermachen: true, roundsFor: (l) => laenge || l + 2, startLevel: () => start, levelCap: () => deckel, dauer: (l) => (l + 2) * 2, fokus: { einheit: 'Dinge je Blatt' } }));
    const naechste = async (tu) => { const c = ctx; if (tu) await tu(c); weiter(); await bis(() => ctx !== c || document.querySelector('[data-test="round-end"]')); };
    const los = async (id, opts) => { ctx = null; E.start(id, Object.assign({ onExit: () => {} }, opts)); await bis(() => ctx || document.querySelector('[data-test="weitermachen"]')); };
    const ende = () => document.querySelector('[data-test="round-end"]');
    const zuEnde = () => { const o = ende(); if (o) o.remove(); E.stop(); };
    const neu = () => { zuEnde(); const w = document.querySelector('[data-test="weitermachen"]'); if (w) w.remove(); P.reset(); P.setSetting('stage', 'vorschule'); start = 1; deckel = 4; };
    const ruht = () => document.body.classList.contains('in-ruhe');
    const eintraege = () => F.liste(P.profile.fokus);

    /* ---------- gewöhnliche Spiele bleiben, wie sie sind ---------- */
    neu(); leer();
    await los('t-normal');
    add('gewöhnliches Spiel: 5 Aufgaben, keine Ruhe-Klasse', E.current.total === 5 && ctx.total === 5 && !ruht(), [E.current.total, ruht()]);
    await ctx.correct(ctx.stage.firstChild);
    add('gewöhnliches Spiel: Ton, Jubel, Stern-Flug und Lob wie bisher', log.ton.includes('correct') && log.jubel === 1 && log.stern === 1 && log.sagt.length === 1, log);
    await ctx.wrong(ctx.stage.firstChild);
    add('gewöhnliches Spiel: Fehler mit Ton und Ermutigung wie bisher', log.ton.includes('wrong') && log.denk === 1 && log.sagt.length === 2, log);
    await naechste(); await naechste();
    let sterne = P.profile.stars;
    E.stop();
    add('gewöhnliches Spiel: Teilrunde zählt nicht unter 3 Aufgaben, kein Eintrag für die Elternkarte', P.profile.stars === sterne && !P.profile.fokus, [P.profile.stars - sterne, P.profile.fokus]);
    await los('t-normal');
    for (let i = 0; i < 3; i++) await naechste();
    add('gewöhnliches Spiel: Knobel-Aufgabe nach drei richtigen wie bisher', ctx.flow === 1 && ctx.taskLevel === 2, [ctx.flow, ctx.taskLevel]);
    E.stop();
    add('gewöhnliches Spiel: Teilrunde ab 3 Aufgaben, Journal mit 1/0', P.profile.stars > sterne && P.profile.round.r.join() === '1,1,1' && P.profile.round.pm === undefined, P.profile.round);

    /* ---------- ruhig: keine Extras, nur Bestätigung am Ding ---------- */
    neu(); leer();
    await los('t-ruhig');
    add('ruhig: Körperklasse gesetzt, roundsFor(1) = 3 Aufgaben und 3 Punkte', ruht() && ctx.total === 3 && document.querySelectorAll('.topbar .dot').length === 3, [ruht(), ctx.total]);
    const b = ctx.stage.firstChild;
    await ctx.correct(b);
    add('ruhig: Treffer ohne Ton, Jubel, Stern-Flug, Lob – nur markiert', !log.ton.length && !log.jubel && !log.stern && !log.sagt.length && b.classList.contains('ist-gefunden'), log);
    await ctx.wrong(b);
    add('ruhig: Fehler ohne Ton, aber das Kind hört sofort die Anweisung', !log.ton.length && !log.denk && log.sagt.join() === 'Schau genau hin!' && ctx.wrongCount === 1 && b.classList.contains('ist-daneben'), log);
    await ctx.wrong(b, { say: 'Schau mal!' });
    add('ruhig: ein mitgegebener Satz ersetzt die Anweisung', log.sagt[1] === 'Schau mal!', log.sagt);
    ctx.hint(b);
    add('ruhig: Hilfe-Leuchten bleibt', b.classList.contains('hint-glow') && getComputedStyle(b).animationIterationCount === 'infinite', getComputedStyle(b).animationIterationCount);
    ctx.unhint(b);
    const dreh = document.createElement('i'); dreh.style.animation = 'tile-hint 1s infinite'; ctx.stage.appendChild(dreh);
    const auge = document.querySelector('.mascot .eye');
    add('ruhig: Dauerbewegungen laufen aus, 2D-Flo blinzelt nicht', getComputedStyle(dreh).animationIterationCount === '1' && (!auge || getComputedStyle(auge).animationName === 'none'), [getComputedStyle(dreh).animationIterationCount]);
    E.stop();
    add('ruhig: nach dem Abbruch ist die Ruhe-Klasse weg', !ruht());
    await los('t-ruhig'); A.showHome(); E.stop();
    add('ruhig: auch beim Verlassen über die Weltkarte', !ruht());

    /* ---------- setQuote durch die ganze Wertung ---------- */
    neu();
    await los('t-ruhig');
    await naechste((c) => { c.setQuote(0.5); c.beobachte({ gefunden: 4, gesamt: 8, fehltipps: 2, nachFertig: 1, menge: 20 }); });
    add('setQuote(0,5): nicht „auf Anhieb“, Punkt oben ohne Stern, Journal und Spielstand stimmen', !E.current.results[0].firstTry && document.querySelectorAll('.topbar .dot.done').length === 1 && !document.querySelector('.topbar .dot.star') && P.profile.round.r.join() === '0.5' && !P.game('t-ruhig').firstTry, [E.current.results, P.profile.round.r]);
    await naechste((c) => { c.setQuote(0.8); c.wrong(null, { say: '' }); c.beobachte({ gefunden: 8, gesamt: 8, menge: 20 }); });
    add('setQuote(0,8): „auf Anhieb“, auch mit Fehltipp', E.current.results[1].firstTry && document.querySelectorAll('.topbar .dot.star').length === 1 && P.game('t-ruhig').firstTry === 1, E.current.results);
    add('festeStufe: keine Knobel- oder leichtere Aufgabe', ctx.flow === 0 && ctx.taskLevel === 1 && ctx.capped, [ctx.flow, ctx.taskLevel]);
    leer();
    await naechste((c) => { c.setQuote(1); });
    await bis(ende); await sleep(60);
    const e1 = eintraege();
    add('Rundenwertung = Mittel der Anteile (0,77): 2 Sterne, Stufe bleibt', P.game('t-ruhig').history.slice(-1)[0].score === 0.77 && P.profile.stars === 2 && P.level('t-ruhig') === 1, [P.game('t-ruhig').history, P.profile.stars]);
    add('Eintrag für die Eltern: Stufe, gefunden/gesamt, Fehltipps, nach „fertig“, Menge, Quote, beendet', e1.length === 1 && e1[0].g === 't-ruhig' && e1[0].e === 1 && e1[0].gf === 12 && e1[0].gs === 16 && e1[0].x === 3 && e1[0].nf === 1 && e1[0].me === 20 && e1[0].q === 77 && e1[0].key.startsWith(P.deviceId() + '-'), e1);

    /* ---------- ruhiges Ende ---------- */
    const again = document.querySelector('.round-again'), back = document.querySelector('.round-back');
    const ra = again.getBoundingClientRect(), rb = back.getBoundingClientRect(), ca = getComputedStyle(again), cb = getComputedStyle(back);
    add('Ende: „Nochmal“ und „Zur Insel“ gleich groß und gleich gefärbt', Math.abs(ra.width - rb.width) < 1 && Math.abs(ra.height - rb.height) < 1 && ra.height >= 44 && ca.backgroundImage === cb.backgroundImage && ca.color === cb.color, [ra.width, rb.width, ra.height, rb.height, ca.color, cb.color]);
    add('Ende: ein Ton, höchstens 24 Konfettiteile, kein Jubel, Ruhe-Klasse weg', log.ton.filter((t) => t !== 'click').length === 1 && log.konfetti.length === 1 && log.konfetti[0] <= 24 && !log.jubel && !ruht(), log);
    add('Ende: sachliches Lob', log.sagt.includes('Geschafft! Du hast gut aufgepasst.') || log.sagt[0] === 'Geschafft! Du hast gut aufgepasst.', log.sagt);

    /* ---------- Stufen: Start und Deckel ---------- */
    neu(); start = 2; deckel = 2;
    await los('t-ruhig');
    add('startLevel: erster Start auf Stufe 2 mit 4 Aufgaben', ctx.level === 2 && ctx.total === 4, [ctx.level, ctx.total]);
    for (let i = 0; i < 4; i++) await naechste();
    await bis(ende);
    add('levelCap: kein Aufstieg über den Deckel, trotz fehlerfreier Runde', P.level('t-ruhig') === 2 && P.profile.stars === 3, [P.level('t-ruhig'), P.profile.stars]);
    zuEnde(); start = 3; deckel = 4;
    await los('t-ruhig');
    add('startLevel gilt nur beim ersten Mal', ctx.level === 2, ctx.level);
    for (let i = 0; i < 4; i++) await naechste();
    await bis(ende);
    add('Aufstieg von Runde zu Runde', P.level('t-ruhig') === 3, P.level('t-ruhig'));

    /* ---------- Teilrunde, Zwischenstand, Weitermachen ---------- */
    neu();
    await los('t-ruhig');
    await naechste((c) => { c.round.merkt = 'a'; c.setQuote(0.9); });
    ctx.vorEnde(() => ctx.merke({ halb: 3 }));
    E.stop();
    const st = F.zwischenstand.lesen('t-ruhig');
    add('Abbruch nach 1 Aufgabe zählt als Teilrunde (Sterne), Eintrag „abgebrochen“', P.profile.stars === 2 && eintraege().length === 1 && eintraege()[0].e === 0 && !eintraege()[0].z, [P.profile.stars, eintraege()]);
    add('Zwischenstand gespeichert: Aufgabe, Runde, Angefangenes', st && st.i === 1 && st.n === 3 && st.runde.merkt === 'a' && st.daten.halb === 3 && st.vs === 2, st);
    const schluessel = eintraege()[0].key;
    leer();
    await los('t-ruhig');
    const dlg = document.querySelector('[data-test="weitermachen"]');
    const kn = dlg ? Array.from(dlg.querySelectorAll('.btn')) : [];
    const kr = kn.map((k) => ({ width: k.offsetWidth, height: k.offsetHeight })); // ohne die Einblendung
    add('„Weitermachen?“: Weiter zuerst, groß und grün, Von vorn kleiner; Punkte zeigen den Stand', kn.length === 2 && kn[0].matches('.wm-weiter.btn-green.btn-big') && kn[1].matches('.wm-neu:not(.btn-green)') && kr[0].width > kr[1].width && kr[0].height > kr[1].height && kr.every((x) => x.height >= 44) && dlg.querySelectorAll('.wm-punkte .on').length === 1, kr.map((x) => [x.width, x.height]));
    await bis(() => log.sagt.length >= 3);
    add('… für Nichtleser angesagt: Frage, grüner Knopf, Pfeile', log.sagt.join('|') === 'Wie geht es weiter?|Tippe auf den grünen Knopf.|Nochmal spielen? Dann tipp auf die Pfeile.', log.sagt);
    add('… alle drei Sätze sind ganz aufgenommen', await LT.voice.need([F.SATZ_WEITER, F.SATZ_WEITER_JA, F.SATZ_WEITER_NEU]));
    dlg.querySelector('.wm-weiter').click();
    await bis(() => ctx);
    add('Weiter: Aufgabe 2 von 3 mit altem Ergebnis, Angefangenes in ctx.stand, ctx.round wieder da', ctx.index === 1 && ctx.stand.halb === 3 && ctx.round.merkt === 'a' && E.current.results.length === 1 && document.querySelectorAll('.topbar .dot.done').length === 1 && ruht(), [ctx.index, ctx.stand, ctx.round]);
    await naechste();
    add('ctx.stand gilt nur für die unterbrochene Aufgabe', ctx.index === 2 && ctx.stand === null, ctx.stand);
    await naechste();
    await bis(ende);
    add('fortgesetzte Runde: insgesamt 3 Sterne (nichts doppelt), derselbe Eintrag jetzt „beendet“', P.profile.stars === 3 && eintraege().length === 1 && eintraege()[0].key === schluessel && eintraege()[0].e === 1 && eintraege()[0].q === 97, [P.profile.stars, eintraege()]);
    add('nach dem Ende ist der Zwischenstand weg', F.zwischenstand.lesen('t-ruhig') === null && LT.store.get('fokusStand', null) === null);
    zuEnde();
    await los('t-ruhig'); await naechste(); E.stop();
    await los('t-ruhig');
    document.querySelector('[data-test="weitermachen"] .wm-neu').click();
    await bis(() => ctx);
    const vsAlt = F.zwischenstand.lesen('t-ruhig').vs;
    add('Von vorn: neue Runde; der alte Stand bleibt, bis etwas geschafft ist (Fehlgriff)', ctx.index === 0 && ctx.stand === null && F.zwischenstand.lesen('t-ruhig').i === 1 && vsAlt > 0, [ctx.index, vsAlt]);
    sterne = P.profile.stars;
    for (let i = 0; i < 9 && !ende(); i++) await naechste();
    add('Von vorn: Sterne der abgebrochenen Runde gibt es nicht noch einmal', P.profile.stars - sterne === 3 - vsAlt && F.zwischenstand.lesen('t-ruhig') === null, [P.profile.stars - sterne, vsAlt]);
    zuEnde();
    // Teilrunde erst ab einem Viertel der Aufgaben; langer Durchlauf mit zusammengefassten Punkten
    neu(); laenge = 12; LT.games['t-ruhig'].punkte = 4;
    await los('t-ruhig'); await naechste(); await naechste();
    add('def.punkte: 12 Aufgaben, 4 Punkte, erst nach 3 Aufgaben ist einer voll', document.querySelectorAll('.topbar .dot').length === 4 && !document.querySelector('.topbar .dot.done') && document.querySelectorAll('.topbar .dot.current').length === 1, document.querySelector('.topbar .dots').innerHTML);
    E.stop();
    add('Teilrunde: 2 von 12 Aufgaben geben noch keinen Stern, der Stand bleibt', P.profile.stars === 0 && F.zwischenstand.lesen('t-ruhig').i === 2, P.profile.stars);
    await los('t-ruhig');
    add('Dialog: dieselben 4 Punkte, noch keiner voll', document.querySelectorAll('[data-test="weitermachen"] .wm-punkte i').length === 4 && !document.querySelector('[data-test="weitermachen"] .wm-punkte .on'));
    document.querySelector('[data-test="weitermachen"] .wm-weiter').click(); await bis(() => ctx);
    await naechste();
    add('nach der dritten Aufgabe ist der erste Punkt voll (mit Stern)', document.querySelectorAll('.topbar .dot.done.star').length === 1);
    E.stop();
    add('Teilrunde: ab 3 von 12 Aufgaben zählt sie', P.profile.stars > 0, P.profile.stars);
    // andere Länge als beim Speichern (Gerät gedreht): Stand gilt weiter
    laenge = 9; await los('t-ruhig');
    const gedreht = document.querySelector('[data-test="weitermachen"] .wm-weiter');
    if (gedreht) { gedreht.click(); await bis(() => ctx); }
    add('Runde hätte jetzt eine andere Länge: Stand gilt mit seiner eigenen', gedreht && ctx.index === 3 && ctx.total === 12, ctx && [ctx.index, ctx.total]);
    E.stop(); laenge = 0; delete LT.games['t-ruhig'].punkte;
    // Haken für den Dialog
    neu(); P.setSetting('stage', 'klasse4');
    LT.games['t-ruhig'].geschafft = () => 1; LT.games['t-ruhig'].standText = () => 'Text 1 von 3 ist fertig.';
    await los('t-ruhig'); ctx.merke({ halb: 1 }); E.stop();
    leer(); await los('t-ruhig');
    { const w = document.querySelector('[data-test="weitermachen"]');
      add('Dialog mit def.geschafft und def.standText; lesende Kinder hören nichts', w.querySelector('.wm-text').textContent === 'Text 1 von 3 ist fertig.' && w.querySelectorAll('.wm-punkte .on').length === 1 && !log.sagt.length, w.textContent); }
    delete LT.games['t-ruhig'].geschafft; delete LT.games['t-ruhig'].standText;
    neu(); await los('t-ruhig'); await naechste(); E.stop(); F.zwischenstand.verwerfen('t-ruhig'); // ein Eintrag für das Folgende
    // Gültigkeit
    F.zwischenstand.speichern('x', { i: 1 });
    const roh = LT.store.get('fokusStand'), mitternacht = new Date(); mitternacht.setHours(0, 0, 0, 0);
    const gestern = new Date(mitternacht); gestern.setDate(gestern.getDate() - 1);
    roh.x.t = gestern.getTime(); LT.store.set('fokusStand', roh);
    const jung = !!F.zwischenstand.lesen('x');
    roh.x.t = gestern.getTime() - 1000; LT.store.set('fokusStand', roh);
    add('Zwischenstand gilt bis zum Ende des nächsten Kalendertags, danach ist er gelöscht', jung && F.zwischenstand.lesen('x') === null && LT.store.get('fokusStand', null) === null);
    F.zwischenstand.speichern('x', { i: 1 });
    const datei = JSON.parse(LT.profiles.exportFull(LT.store.profile()));
    add('Sicherungsdatei und Export: profile.fokus ja, Zwischenstand nein', datei.keys.fokusStand === undefined && Object.keys(datei.keys.profile.fokus.r).length > 0 && JSON.parse(P.exportJSON()).fokus.r, Object.keys(datei.keys));
    if (LT.cloud && LT.cloud._isFresh) add('Konto: ein Stand mit Einträgen gilt nicht als frisch', !LT.cloud._isFresh({ profile: { fokus: { r: { 'd1-1': { g: 'x' } } } } }) && LT.cloud._isFresh({ profile: { fokus: { r: {} } } }));
    P.reset();
    add('„Alles zurücksetzen“ verwirft auch den Zwischenstand', LT.store.get('fokusStand', null) === null && !P.profile.fokus);

    /* ---------- gewertet wird die gespielte Stufe ---------- */
    neu(); deckel = 2; P.setLevel('t-ruhig', 4);
    await los('t-ruhig');
    add('Deckel unter der gespeicherten Stufe: gespielt wird der Deckel', ctx.level === 2, ctx.level);
    for (let i = 0; i < 4; i++) await naechste((c) => c.setQuote(0.2));
    await bis(ende);
    const gw = P.game('t-ruhig');
    add('… die gespeicherte Stufe bleibt (kein Abstieg), im Verlauf steht die gespielte', gw.level === 4 && gw.history.slice(-1)[0].level === 2 && !gw.mastered, gw);
    zuEnde(); await los('t-ruhig'); for (let i = 0; i < 4; i++) await naechste();
    await bis(ende);
    add('… und eine fehlerfreie Runde darunter gilt nicht als höchste Stufe geschafft', gw.level === 4 && !gw.mastered && !F.selten(LT.games['t-ruhig']), gw);
    { const d2 = LT.games['t-ruhig'], alt = d2.fokus; let gefragt = 0;
      d2.fokus = { neues: (l) => { gefragt = l; return true; } }; F.selten(d2); d2.fokus = alt;
      add('„Gibt es Neues?“ fragt nach der gespielten Stufe', gefragt === 2, gefragt); }
    zuEnde();
    { const d2 = LT.games['t-ruhig'], nur = (d) => d.id === 't-ruhig';
      neu(); d2.geht = () => false; const ohne = F.vorschlag({ offen: nur }).spiel; d2.geht = () => true; const mit = F.vorschlag({ offen: nur }).spiel; delete d2.geht;
      add('Tagesabenteuer: was gerade nicht laufen kann (def.geht), wird nicht vorgeschlagen', ohne === null && mit === 't-ruhig', [ohne, mit]); }

    /* ---------- hart beendet: recoverRound ---------- */
    neu();
    await los('t-ruhig');
    await naechste((c) => c.setQuote(0.6));
    E.current.uhr.sum += 95000; ctx.merke({ halb: 1 }); // lange Etappe, dazwischen gesichert
    const journal = JSON.parse(JSON.stringify(P.profile.round));
    add('Journal kennt Dauer und Beobachtung auch zwischen zwei Aufgaben', journal.sek >= 95, journal);
    add('Zwischenstand zählt die Sekunden mit', F.zwischenstand.lesen('t-ruhig').sg >= 95, F.zwischenstand.lesen('t-ruhig'));
    E.current.finished = true; E.stop(); // nur den Bildschirm verlassen, das Journal bleibt offen wie nach einem Absturz
    P.profile.round = Object.assign(journal, { t: Date.now() - 1e6, done: 0 });
    P.dropRound('nichts'); // gibt nur den Web-Lock frei (wirkt erst gleich)
    await sleep(50);
    sterne = P.profile.stars;
    const rec = await P.recoverRound();
    add('hart beendet: 1 Aufgabe wird angerechnet, Eintrag „abgebrochen“, Sterne im Zwischenstand vermerkt', rec && rec.stars === 1 && P.profile.stars === sterne + 1 && eintraege().length === 1 && eintraege()[0].e === 0 && F.zwischenstand.lesen('t-ruhig').vs === 1, [rec, eintraege(), F.zwischenstand.lesen('t-ruhig')]);
    P.profile.round = { s: Date.now() - 1e6, id: 't-normal', lv: 1, n: 5, r: [1, 1], t: Date.now() - 1e6, dev: P.deviceId(), done: 0 };
    const rec2 = await P.recoverRound();
    add('hart beendet, gewöhnliches Spiel: 2 Aufgaben zählen weiterhin nicht', rec2 && rec2.stars === 0, rec2);

    /* ---------- Vergleichsrunde ---------- */
    neu(); P.setLevel('t-ruhig', 3);
    await los('t-ruhig', { level: 2, messung: true });
    for (let i = 0; i < 4; i++) await naechste();
    await bis(ende);
    add('Vergleichsrunde: Stufe bleibt, Eintrag mit m, kein Zwischenstand, keine „erste Runde“', P.level('t-ruhig') === 3 && eintraege()[0].m === 1 && !F.zwischenstand.lesen('t-ruhig') && !P.profile.fokus.a, [P.level('t-ruhig'), P.profile.fokus]);

    /* ---------- Zeitregel ---------- */
    neu();
    P.setSetting('dailyLimit', 10);
    P.addTime(10 * 60 - P.todaySeconds() - 200); // noch 200 s
    add('kurze Restzeit: still weniger Aufgaben (Stufe 2 mit 8 Minuten für 4 Aufgaben)', A.kurzeRunde(LT.games['t-ruhig'], 2, 4) === 1 && A.kurzeRunde(LT.games['t-normal'], 2, 4) === 4, A.kurzeRunde(LT.games['t-ruhig'], 2, 4));
    P.setLevel('t-ruhig', 2);
    ctx = null; A.startGame('t-ruhig', { from: 'area' }); await bis(() => ctx);
    add('… das Spiel startet ohne Sperre', ctx && ctx.total === 1 && A.screen === 'game', ctx && ctx.total);
    await naechste(); await bis(ende);
    add('… und die verkürzte Runde ändert die Stufe nicht', P.level('t-ruhig') === 2, P.level('t-ruhig'));
    zuEnde();
    P.setSetting('dailyLimit', 0); P.setLevel('t-ruhig', 1);
    ctx = null; A.startGame('t-ruhig', { from: 'area' }); await bis(() => ctx);
    await naechste();
    A.ruhigUeberzug = 3;
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    P.setSetting('dailyLimit', 1); P.addTime(600);
    await sleep(1500);
    add('Limit erreicht: die ruhige Übung läuft weiter, ohne Hinweis', E.current && E.current.id === 't-ruhig' && A.screen === 'game' && !document.querySelector('.toast'), [A.screen]);
    await bis(() => A.screen === 'limit', 5000);
    add('nach dem Überzug ist Schluss: Zwischenstand bleibt, Eintrag „Zeitlimit“', A.screen === 'limit' && !E.current && !ruht() && F.zwischenstand.lesen('t-ruhig').i === 1 && eintraege().slice(-1)[0].z === 1, [A.screen, eintraege()]);
    add('Überzug steht auf 5 Minuten', /A\.ruhigUeberzug = 300;/.test(await (await fetch('js/app.js')).text()));
    const aw = F.auswertung();
    add('Abbruch durch das Zeitlimit zählt nicht als „begonnen“', aw.begonnen === 1 && aw.beendet === 1, aw);
    A.ruhigUeberzug = 300;
    P.setSetting('dailyLimit', 0);

    /* ---------- Auswertung ---------- */
    const J = 1.8e12, tag = 864e5, rr = {};
    const e = (t, o) => { rr['d1-' + Math.round(J - t * tag)] = Object.assign({ g: 't-ruhig', lv: 2, s: 120, e: 1 }, o); };
    [[20, 60], [18, 64], [16, 70], [6, 80], [3, 82], [1, 84]].forEach(([t, q]) => e(t, { q, me: t > 10 ? 28 : 36 }));
    e(40, { q: 5, me: 20, s: 5000 }); e(2, { e: 0, s: 660 }); e(2.5, { e: 0, z: 1 }); e(4, { e: 0 }); e(5, { q: 0, m: 1, me: 99 });
    const w = F.auswertung({ jetzt: J, fokus: { r: rr, a: { 't-ruhig': { t: J - 90 * tag, lv: 1, me: 20 } } } });
    add('Auswertung: letzte 4 Wochen 7 von 9, längste 11 Minuten', w.begonnen === 9 && w.beendet === 7 && w.laengste === 660, w);
    add('Sätze für die Eltern', F.saetze(w).join(' ') === 'In den letzten 4 Wochen 7 von 9 langen Übungen zu Ende gebracht. Längste am Stück: 11 Minuten. Ruhig: heute 36 statt 20 Dinge je Blatt.', F.saetze(w).join(' '));
    const q = w.spiele['t-ruhig'].quote;
    add('Quote: erste gegen letzte Hälfte derselben Stufe, ab 15 Punkten ein Unterschied', q.runden === 7 && q.urteil === 'mehr' && q.frueher === 43 && q.heute === 82, q);
    const nur = (l) => { const r3 = {}; l.forEach(([lv, x], i) => { r3['d1-' + (J - (20 - i) * tag)] = { g: 'a', lv, s: 60, e: 1, q: x }; }); return F.auswertung({ jetzt: J, fokus: { r: r3 } }).spiele.a.quote; };
    add('Quote: unter 5 Runden derselben Stufe keine Aussage, unter 15 Punkten „gleich“', nur([[1, 50], [1, 50], [1, 90], [1, 90], [2, 90]]) === undefined && nur([[1, 70], [1, 70], [1, 70], [1, 84], [1, 84]]).urteil === 'gleich' && nur([[1, 85], [1, 85], [1, 70], [1, 70], [1, 70]]).urteil === 'weniger');
    add('Auswertung ohne Einträge', F.saetze(F.auswertung({ fokus: null })).length === 1 && F.minuten(59) === 'unter 1 Minute' && F.minuten(65) === '1 Minute');

    /* ---------- Klasse 4: keine Serie, kein Rekord; Marke nach Dauer ---------- */
    neu(); P.setSetting('stage', 'klasse4');
    const K = LT.k4s;
    const rek = () => JSON.stringify((P.profile.k4 || {}).rec || {});
    await los('t-ruhig');
    const vorher = rek();
    for (let i = 0; i < 6; i++) LT.k4.report('kopf-plus', true, { k: 'x', p: i });
    add('Klasse 4: Aufgaben in ruhigen Übungen erzeugen keine Serie und keinen Rekord', rek() === vorher, rek());
    leer();
    for (let i = 0; i < 3; i++) await naechste();
    await bis(ende);
    add('Klasse 4: kein Rundenrekord, keine Zusatzanzeige, Lob auch geschrieben', rek() === vorher && !document.querySelector('.round-end [class*="k4s-"]') && /aufgepasst/.test((document.querySelector('.round-lob') || {}).textContent), rek());
    zuEnde();
    const d = LT.games['t-ruhig'], n = LT.games['t-normal'];
    add('Klasse 4: Spielmarken nach Dauer (3, 6, 11, 40 Minuten), sonst je Runde 1', [180, 360, 660, 2400].map((sek) => K.rundenWert(d, { sek })).join() === '1,2,3,4' && K.rundenWert(n, { sek: 2400 }) === 1);
    await los('t-normal');
    for (let i = 0; i < 6; i++) LT.k4.report('kopf-plus', true, { k: 'x', p: i });
    add('Klasse 4: gewöhnliche Spiele zählen Serie und Rekorde wie bisher', rek() !== vorher && /series/.test(rek()), rek());
    E.stop();

    /* ---------- Spielmarken: alle Stücke einer fortgesetzten Runde ---------- */
    neu(); P.setSetting('stage', 'klasse4');
    { let sek = 0; const alt = K.onRound; K.onRound = function (d2, x) { sek = x.sek; return alt.apply(this, arguments); };
      await los('t-ruhig'); E.current.uhr.sum += 400000; await naechste(); E.stop();
      await los('t-ruhig'); document.querySelector('[data-test="weitermachen"] .wm-weiter').click(); await bis(() => ctx);
      E.current.uhr.sum += 300000; await naechste(); await naechste(); await bis(ende); K.onRound = alt;
      add('Klasse 4: fortgesetzte Runde zählt mit allen Stücken (400 + 300 s), die Elternkarte mit dem längsten', sek >= 700 && sek < 710 && eintraege()[0].s >= 400 && eintraege()[0].s < 410, [sek, eintraege()]); }
    zuEnde();

    /* ---------- LT.voice.need ---------- */
    const V = LT.voice, S1 = 'Weiter geht es!', S2 = 'Wie geht es weiter?';
    const pk = (s) => V.map[V.hash(V.key(s))];
    add('voice.need: ganz aufgenommene Sätze → true, genau ihre Pakete geladen', (await V.need([S1 + ' ' + S2, 'Geschafft!'])) === true && [S1, S2, 'Geschafft!'].every((s) => V.packs[pk(s)].clips[V.hash(V.key(s))]));
    const vorherP = Object.keys(V.packs).join();
    add('voice.need: ein nicht aufgenommener Satz → false, ohne etwas zu laden', (await V.need([S1, 'Diesen Satz gibt es ganz sicher nicht.'])) === false && Object.keys(V.packs).join() === vorherP);
    const eig = Object.keys(V.map).find((h) => !V.packs[V.map[h]]);
    if (eig) {
      const name = V.map[eig], h = V.hash(V.key('zz probe')), laden = V.load; // ein angeblicher Satz aus einem noch nicht geladenen Paket
      V.map[h] = name;
      V.load = () => Promise.resolve(false);
      const f1 = await V.need('zz probe');
      V.load = () => new Promise(() => {});
      const f3 = await V.need('zz probe', { warteMs: 50 });
      V.load = laden;
      const f2 = (await V.need('zz probe')) || f3; // Paket lädt jetzt, enthält den Satz aber nicht
      delete V.map[h];
      add('voice.need: Ladefehler, zu langes Laden oder fehlende Aufnahme im Paket → false', f1 === false && f2 === false && V.packs[name].clips, [f1, f2]);
    }
    V.enabled = false;
    add('voice.need: Aufnahmestimme aus → false', (await V.need(S1)) === false);
    V.enabled = true;

    /* ---------- Kinderwechsel: Stand und Einträge gehören dem Kind ---------- */
    neu();
    await los('t-ruhig'); await naechste();
    const erstes = LT.store.profile();
    const zweites = LT.profiles.create('Test', '🐻', 6);
    {
      await A.wechsleKind(zweites.id || zweites);
      add('Kinderwechsel: Übung sauber beendet, das andere Kind hat keinen Stand und keinen Eintrag', LT.store.profile() !== erstes && !ruht() && !E.current && F.zwischenstand.lesen('t-ruhig') === null && !eintraege().length, [LT.store.profile(), eintraege()]);
      await A.wechsleKind(erstes);
      add('… beim ersten Kind ist beides noch da', F.zwischenstand.lesen('t-ruhig') && eintraege().length === 1, eintraege());
    }
    return out;
  });
  r.forEach((x) => out.push(res(x.name, x.ok, x.reason)));
  // „Weitermachen?“ in allen Größen, für beide Kinder
  const eng = [];
  for (const [w, h] of [[320, 568], [375, 667], [390, 664], [667, 320], [820, 1180], [1180, 820]]) for (const stufe of ['vorschule', 'klasse4']) {
    await page.setViewportSize({ width: w, height: h });
    const x = await page.evaluate(async (s) => {
      LT.progress.setSetting('stage', s);
      const f = LT.fokus.frage({ icon: '📖', standText: () => 'Den ersten Text hast du gelesen und schon 2 Fragen beantwortet.' }, { n: 18, i: 5 });
      await new Promise((z) => setTimeout(z, 700));
      const p = document.querySelector('.weitermachen .panel'), R = p.getBoundingClientRect(), b = [...p.querySelectorAll('.btn')].map((k) => k.getBoundingClientRect());
      const ok = R.left >= 0 && R.top >= 0 && R.right <= innerWidth && R.bottom <= innerHeight && p.scrollHeight <= p.clientHeight + 1 && b.every((k) => k.height >= 43.9 && k.left >= R.left && k.right <= R.right && k.bottom <= R.bottom) && b[0].width > b[1].width;
      f.zu(); return ok ? '' : [innerWidth, s, R.top, R.bottom, p.scrollHeight - p.clientHeight, b.map((k) => [k.width, k.height])];
    }, stufe);
    if (x) eng.push(x);
  }
  out.push(res('„Weitermachen?“ passt in sechs Bildschirmgrößen ohne Schieben, Knöpfe mindestens 44 px', !eng.length, JSON.stringify(eng)));
  const teile = [];
  for (const m of ['no-preference', 'reduce']) { await page.emulateMedia({ reducedMotion: m }); teile.push(await page.evaluate(() => { const alt = LT.ui.confetti; let n = 0; LT.ui.confetti = (x) => { n += x; }; LT.engine.ruhigesKonfetti(); LT.ui.confetti = alt; return n; })); }
  out.push(res('leise Feier (Rundenende und Schatzkiste): höchstens 24 Teile, bei „Bewegung reduzieren“ keine', teile[0] > 0 && teile[0] <= 24 && teile[1] === 0, teile.join()));
  if (page.close) await page.close();
  return out;
};

/* ---------- 3D-Welt und 3D-Flo stehen während einer ruhigen Aufgabe still (Suite 3d, Job fokus3d) ---------- */
module.exports.drei = async function fokus3d(env) {
  const SLOW = { timeout: 120000 }, out = [];
  const add = (name, ok, reason) => out.push(res('3D: ' + name, ok, typeof reason === 'string' ? reason : JSON.stringify(reason)));
  const page = await env.newPage({ viewport: { width: 667, height: 375 } });
  await require('../lib/drei').blind(page); // gezählt werden die Bilder, angesehen keines
  await page.goto(env.url('/index.html?test&3d=1'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await page.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
  await page.evaluate(() => {
    const task = (c) => new Promise((ok) => { window.weiter = ok; c.stage.appendChild(LT.util.el('button', 'X')); });
    const g = { area: 'denken', icon: '🔍', levels: 2, rounds: 2, noDemo: true, task };
    LT.registerGame(Object.assign({}, g, { id: 't-ruhig', title: 'Ruhig', ruhig: true, festeStufe: true }));
    LT.registerGame(Object.assign({}, g, { id: 't-normal', title: 'Normal' }));
  });
  await require('../lib/drei').start(page);
  /** Wie viele Bilder der Welt entstehen in 900 ms (nach dem Einschwingen)? */
  const bilder = async (id) => {
    await page.evaluate((x) => LT.app.startGame(x, { from: 'area' }), id);
    await page.waitForFunction(() => LT.w3d.stats.frames > 3 && !LT.w3d.compiling, null, SLOW);
    if (id === 't-ruhig') await page.waitForFunction(() => LT.w3d.isSleeping() && (!LT.w3d.flo || LT.w3d.flo.steht()), null, { timeout: 30000 }).catch(() => {});
    return page.evaluate(async () => { const a = LT.w3d.stats.frames; await new Promise((r) => setTimeout(r, 900)); return { n: LT.w3d.stats.frames - a, schlaeft: LT.w3d.isSleeping(), flo: !LT.w3d.flo || LT.w3d.flo.steht() }; });
  };
  const normal = await bilder('t-normal');
  add('gewöhnliches Spiel: der Hintergrund lebt wie bisher', normal.n > 0 && !normal.schlaeft && !normal.flo, normal);
  const still = await bilder('t-ruhig');
  add('ruhige Übung: kein neues Bild, Flo steht still', still.n === 0 && still.schlaeft && still.flo, still);
  const geweckt = await page.evaluate(async () => { const a = LT.w3d.stats.frames; LT.w3d.wake(); await new Promise((r) => setTimeout(r, 1500)); return { n: LT.w3d.stats.frames - a, schlaeft: LT.w3d.isSleeping() }; });
  add('ruhige Übung: aufgeweckt zeichnet die Welt ein Bild und ruht wieder', geweckt.n === 1 && geweckt.schlaeft, geweckt);
  const danach = await page.evaluate(async () => {
    window.weiter(); await new Promise((r) => setTimeout(r, 400)); window.weiter();
    for (let i = 0; i < 100 && !document.querySelector('[data-test="round-end"]'); i++) await new Promise((r) => setTimeout(r, 50));
    const a = LT.w3d.stats.frames; await new Promise((r) => setTimeout(r, 1500));
    return { n: LT.w3d.stats.frames - a, schlaeft: LT.w3d.isSleeping(), klasse: document.body.classList.contains('in-ruhe') };
  });
  add('nach dem Ende bewegt sich die Welt wieder', danach.n > 0 && !danach.schlaeft && !danach.klasse, danach);
  await page.close();
  return out;
};
