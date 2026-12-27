/* ==========================================================================
   Lernstufen klasse5 bis klasse7 (js/core/stages.js, Konzept docs/gymnasium/KONZEPT.md, Paket P0).
   Drei Teile:
     daten     (Suite data)     rein in Node: Ränge, Jahrgang, Speicherform, Zusammenführen zweier Geräte
     unit      (Suite unit)     in der App: Ränge, Filter, Freischaltung, Sticker, Lesekind-Knopf, Alter, Auswahl im Elternbereich
     speichern (Suite storage)  Export/Import und zwei Geräte über das Konto (Stub)
   Einzeln: node tests/smoke.js --suite=unit --job=stufen
   ========================================================================== */
const S = require('../../js/core/stages.js');
const M = require('../../js/core/merge.js');
const { initScript, profileWith } = require('./cloud');
const res = (name, ok, reason = '') => ({ name: 'Stufen: ' + name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 400) });

/* ---------------- daten (Node) ---------------- */
function daten() {
  const out = [];
  const add = (name, ok, reason) => out.push(res(name, ok, reason));
  const ids = ['vorschule', 'klasse1', 'klasse4', 'klasse5', 'klasse6', 'klasse7'];
  add('Ränge 0 bis 5, Klassenstufen 0, 1, 4, 5, 6, 7; unbekannt zählt als Vorschule',
    S.IDS.join() === ids.join() && ids.map(S.rank).join() === '0,1,2,3,4,5' && ids.map(S.grade).join() === '0,1,4,5,6,7'
      && [undefined, '', 'klasse2', 'klasse9', 'toString', '__proto__'].every((x) => S.rank(x) === 0 && S.grade(x) === 0 && !S.known(x)),
    JSON.stringify([S.IDS, ids.map(S.rank), ids.map(S.grade)]));
  add('from/atLeast/below', S.from('klasse4').join() === 'klasse4,klasse5,klasse6,klasse7' && S.atLeast('klasse6', 'klasse4') && !S.atLeast('klasse1', 'klasse4')
    && S.below('klasse5') === 'klasse4' && S.below('vorschule') === 'vorschule', JSON.stringify([S.from('klasse4'), S.below('klasse5')]));
  add('Oberfläche bietet Vorschule, Klasse 1, 4 und 5 an (6 und 7 noch nicht)', S.SELECTABLE.join() === 'vorschule,klasse1,klasse4,klasse5', S.SELECTABLE.join());
  add('Speicherform: Klasse 5 bis 7 als stage klasse4 + jahrgang (für ältere Apps), Hin und zurück, roher Wert wird gelesen',
    ids.every((x) => S.of(S.encode(x)) === x) && ['klasse5', 'klasse6', 'klasse7'].every((x) => S.encode(x).stage === 'klasse4' && S.encode(x).jahrgang === x)
      && ['vorschule', 'klasse1', 'klasse4'].every((x) => S.encode(x).stage === x && S.encode(x).jahrgang === '')
      && S.of({ stage: 'klasse6' }) === 'klasse6' && S.of({ stage: 'klasse1', jahrgang: 'klasse5' }) === 'klasse1'
      && S.of({ stage: 'klasse4', jahrgang: 'klasse9' }) === 'klasse4' && S.of({ stage: 'klasse8' }) === 'vorschule' && S.of(null) === 'vorschule',
    JSON.stringify(ids.map(S.encode)));

  /* Zwei Geräte: Einstellungen werden je Schlüssel nach Stempel zusammengeführt */
  const dev = (settings, stamps, savedAt) => ({ profile: profileWith(8, savedAt, { settings, settingsT: stamps }) });
  const chosen = (stage, t, savedAt = t) => dev(S.encode(stage), { stage: t, jahrgang: t }, savedAt);
  const oldApp = (stage, t, savedAt = t) => dev({ stage }, { stage: t }, savedAt); // ältere App: kennt jahrgang nicht
  const both = (a, b) => [M.keys(a, b, { stickers: [] }), M.keys(b, a, { stickers: [] })].map((m) => S.of(m.profile.settings));
  const cases = [
    ['Klasse 5 (neuer) gegen Klasse 1 auf dem anderen Gerät (älter): Klasse 5', chosen('klasse5', 200), oldApp('klasse1', 100), 'klasse5'],
    ['danach wählt das andere Gerät Klasse 1 (neuer): Klasse 1', chosen('klasse5', 200), oldApp('klasse1', 300), 'klasse1'],
    ['das andere Gerät hat nie etwas eingestellt, speichert aber später: Klasse 5 bleibt', chosen('klasse5', 200), { profile: profileWith(12, 900, { settings: { stage: 'vorschule' } }) }, 'klasse5'],
    ['neuer App-Stand wählt später Klasse 4: Klasse 4 (jahrgang leer mit gleichem Stempel)', chosen('klasse5', 200), chosen('klasse4', 300), 'klasse4'],
    ['neuer App-Stand: Klasse 6 nach Klasse 5', chosen('klasse5', 200), chosen('klasse6', 300), 'klasse6'],
    ['Grenze: eine ältere App kann „zurück zu Klasse 4“ nicht ausdrücken, der Jahrgang bleibt', chosen('klasse5', 200), oldApp('klasse4', 300), 'klasse5'],
    ['Grenze: ältere App wählt nach Klasse 1 wieder Klasse 4: der Jahrgang gilt erneut', chosen('klasse5', 200), oldApp('klasse4', 400), 'klasse5'],
  ];
  cases.forEach(([name, a, b, want]) => { const got = both(a, b); add(name, got.join() === `${want},${want}`, JSON.stringify(got)); });
  const kept = M.keys(oldApp('klasse4', 300), chosen('klasse7', 200), { stickers: [] });
  add('Zusammenführen behält jahrgang samt Stempel, auch wenn nur eine Seite ihn kennt', kept.profile.settings.jahrgang === 'klasse7' && kept.profile.settingsT.jahrgang === 200
    && M.canon(M.keys(kept, kept, { stickers: [] })) === M.canon(kept), JSON.stringify([kept.profile.settings, kept.profile.settingsT]));
  return out;
}

/* ---------------- unit (in der App) ---------------- */
async function unit(env, { boot }) {
  const page = await boot(env);
  const r = await page.evaluate(async () => {
    const LT = window.LT, P = LT.progress, St = LT.stages, Pr = LT.profiles, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : reason });
    const shownAreas = (st) => LT.areas.filter((a) => LT.areaShown(a.id, st) && LT.shownGamesOfArea(a.id, st).length).map((a) => a.id).join();
    const shownGames = (st) => LT.gameOrder.filter((id) => LT.gameShown(id, st)).join();
    const open = () => LT.gameOrder.filter((id) => LT.unlock.computeGames().indexOf(id) >= 0);
    P.reset();
    const before = ['vorschule', 'klasse1', 'klasse4'].map((s) => [shownAreas(s), shownGames(s)]);
    add('Vorschule und Klasse 1 unverändert: kein K4-Inhalt; Klasse 4: nur K4-Inseln und Malwerkstatt',
      before[0][0] === before[1][0] && !/mathe4|tueftler/.test(before[0][0]) && /mathe4/.test(before[2][0]) && /werkstatt/.test(before[2][0]) && !/zahlen|mathe1/.test(before[2][0]), JSON.stringify(before.map((b) => b[0])));

    /* Die echten Stationen ab Klasse 5 für diesen Abschnitt herausnehmen: geprüft wird der Rückfall, solange ein Jahrgang keine
       eigenen Spiele hat, und die Probe-Insel für sich. Mit Stationen prüft tests/suites/klasse5.js. */
    const real5 = LT.gameOrder.map((id, i) => [i, LT.games[id]]).filter((x) => x[1].grade >= 5);
    real5.slice().reverse().forEach(([i, g]) => { LT.gameOrder.splice(i, 1); delete LT.games[g.id]; });
    for (const st of ['klasse5', 'klasse6', 'klasse7']) {
      P.setSetting('stage', st);
      const s = P.settings(), t = P.profile.settingsT;
      add(`${st}: gespeichert als klasse4 + jahrgang mit gleichem Stempel; P.stage, Rang und LT.stageNow stimmen`,
        s.stage === 'klasse4' && s.jahrgang === st && t.stage === t.jahrgang && P.stage() === st && LT.stageNow() === st && P.stageRank() === St.rank(st),
        JSON.stringify([s.stage, s.jahrgang, P.stage(), P.stageRank()]));
      add(`${st}: verhält sich mindestens wie Klasse 4 (ruhiges Aussehen, 24 Sterne je Sticker, großer Katalog, gemischte Schrift, Schule frei)`,
        document.body.classList.contains('stage-k4') && P.starsPerSticker() === P.STARS_PER_STICKER_K4 && LT.stickersFor().length === 80 && LT.stickersFor(st).length === 80
          && LT.stickerThemesFor(st).length === 10 && !LT.schrift.nurGross() && LT.reise.schoolUnlocked(),
        JSON.stringify([document.body.className, P.starsPerSticker(), LT.stickersFor().length]));
      add(`${st} ohne eigene Spiele: dieselben Inseln und Spiele wie Klasse 4 (keine leere Karte), alle frei`,
        shownAreas() === before[2][0] && shownGames() === before[2][1] && LT.gameShown('kopfrechen-dojo') && open().indexOf('kopfrechen-dojo') >= 0 && !LT.unlock.fogIsland(),
        shownAreas());
    }
    P.setSetting('stage', 'klasse4');
    add('zurück auf Klasse 4: jahrgang leer', P.settings().stage === 'klasse4' && P.settings().jahrgang === '' && P.stage() === 'klasse4', JSON.stringify(P.settings()));
    P.settings().stage = 'klasse6'; P.settings().jahrgang = '';
    add('roher Wert stage „klasse6“ wird gelesen', P.stage() === 'klasse6' && P.stageRank() === 4, P.stage());
    P.settings().stage = 'klasse9';
    add('unbekannte Stufe zählt als Vorschule', P.stage() === 'vorschule' && P.stageRank() === 0, P.stage());

    /* Probe-Insel Klasse 5: erst der Inhalt eines Jahrgangs blendet Klasse 4 aus (Tüftler und Malwerkstatt bleiben) */
    LT.areaDefs.probe5 = { id: 'probe5', grade: 5, stages: St.from('klasse5'), title: 'Probe', icon: '🧪', deco: ['1'], color: '#000', soft: '#fff', hello: 'Probe.', parent: 'Probe.', games: [] };
    LT.registerGame({ id: 'probe5-spiel', area: 'probe5', title: 'Probespiel', icon: '🧪', grade: 5, levels: 1, rounds: 1, task: async () => {} });
    const five = shownAreas('klasse5').split(',').sort().join();
    add('mit eigenem Spiel zeigt Klasse 5 den Jahrgang, Tüftler und Malwerkstatt', five === 'probe5,tueftler,werkstatt' && LT.gameShown('code-labor', 'klasse5') && LT.gameShown('rechne-male', 'klasse5')
      && !LT.gameShown('nachspuren', 'klasse5') && !LT.gameShown('kopfrechen-dojo', 'klasse5'), five + ' / ' + shownGames('klasse5'));
    add('Klasse 7 ohne eigenes Spiel nimmt den höchsten Jahrgang darunter', shownAreas('klasse7') === shownAreas('klasse5'), shownAreas('klasse7'));
    add('Vorschule, Klasse 1 und Klasse 4 sehen die Probe nicht und bleiben unverändert', ['vorschule', 'klasse1', 'klasse4'].every((s, i) => shownAreas(s) === before[i][0] && shownGames(s) === before[i][1]),
      JSON.stringify(['vorschule', 'klasse1', 'klasse4'].map((s) => shownAreas(s))));
    P.reset(); P.setSetting('stage', 'klasse4');
    const o4 = open();
    P.setSetting('stage', 'klasse5');
    const o5 = open();
    add('Freischaltung: Klasse 4 bis zum eigenen Jahrgang', o4.indexOf('probe5-spiel') < 0 && o4.indexOf('kopfrechen-dojo') >= 0 && o5.indexOf('probe5-spiel') >= 0 && o5.indexOf('kopfrechen-dojo') >= 0, JSON.stringify([o4.length, o5.length]));
    const K = LT.k4s, sk = LT.k4.dojo.ids[0];
    P.profile.k4 = { v: 1, skills: { [sk]: { lv: 1, n: 5, ok: 0, rep: [{}], due: 0 } } };
    const dueFive = K.missions.dueCount(), weakFive = K.missions.weakest('2099-01-01');
    P.setSetting('stage', 'klasse4');
    const dueFour = K.missions.dueCount(), weakFour = K.missions.weakest('2099-01-01');
    add('Tagesmissionen: nur Fertigkeiten sichtbarer Spiele (Klasse 4 unverändert)', dueFive === 0 && LT.k4.dojo.ids.indexOf(weakFive) < 0 && dueFour === 1 && weakFour === sk,
      JSON.stringify([dueFive, weakFive, dueFour, weakFour]));
    /* Stufenwechsel am selben Tag: die gespeicherten Missionen */
    LT.games['probe5-spiel'].skillKeys = []; // Probespiel ohne Fertigkeiten (nicht adaptiv)
    const day = LT.util.today();
    P.setSetting('stage', 'klasse4');
    P.profile.k4 = { v: 1, skills: { [sk]: { lv: 1, n: 5, ok: 0, rep: [{}], due: 0 } } };
    const m4 = JSON.parse(JSON.stringify(K.missions.ensure(day).defs));
    P.setSetting('stage', 'klasse5');
    const m5 = K.missions.ensure(day).defs;
    add('Stufenwechsel am selben Tag: offene Missionen zu ausgeblendeten Spielen werden ersetzt, der Rest bleibt',
      m4[0].t === 'rev' && m4[1].t === 'skill' && m4[1].k === sk && m5[0].t === 'round' && !(m5[1].t === 'skill' && LT.k4.dojo.ids.indexOf(m5[1].k) >= 0)
        && JSON.stringify(m5[2]) === JSON.stringify(m4[2]) && m4[3].t === 'lang' && m5[3].t !== 'lang' && m5[3].t !== m5[2].t, JSON.stringify([m4, m5])); // die Lese-Expedition gibt es nur in Klasse 4
    add('„Lernrunde starten“ findet auch ohne adaptives Spiel ein sichtbares Lernspiel', K.ui.learnGame() === 'probe5-spiel', String(K.ui.learnGame()));
    P.setSetting('stage', 'vorschule');
    P.profile.k4 = { v: 1, skills: { [sk]: { lv: 1, n: 5, ok: 0, rep: [{}], due: 0 } } };
    const low = [K.missions.dueCount(), K.missions.weakest('2099-01-01'), K.ui.learnGame()];
    add('unter Klasse 4 wird ein alter Klasse-4-Lernstand nicht gefiltert', low.join() === [1, sk, 'kopfrechen-dojo'].join(), JSON.stringify(low));
    P.profile.k4 = undefined;
    real5.forEach(([i, g]) => { LT.games[g.id] = g; LT.gameOrder.splice(i, 0, g.id); });

    /* „Auf Lesekind-Einstellungen umstellen“ */
    P.setSetting('stage', 'klasse6'); P.setSetting('speechMode', 'auto');
    LT.app.applyReaderPreset();
    add('Lesekind-Knopf stellt einen höheren Jahrgang nicht zurück', P.stage() === 'klasse6' && P.settings().speechMode === 'tap' && P.settings().dailyLimit === 45, JSON.stringify(P.settings()));
    P.setSetting('stage', 'klasse1');
    LT.app.applyReaderPreset();
    add('Lesekind-Knopf aus Klasse 1: Klasse 4', P.stage() === 'klasse4' && P.settings().jahrgang === '', JSON.stringify(P.settings()));

    /* Alter */
    add('Alter 13/14 wird gelesen und behalten, aber nicht angeboten und ohne Voreinstellung; 15 bleibt unbekannt',
      Pr.cleanAge(13) === 13 && Pr.cleanAge(14) === 14 && Pr.cleanAge(15) === 0 && Pr.presetFor(13) === null && Pr.presetFor(14) === null && Pr.AGES.join() === '3,4,5,6,7,8,9,10,11,12'
        && Pr.merge && Pr.AGE_MAX === 12, JSON.stringify([Pr.cleanAge(13), Pr.presetFor(13), Pr.AGES]));

    /* Kind mit Alter 13 aus einem neueren Gerät, der Spielstand entsteht erst hier */
    Pr.setAge(LT.store.profile(), 13);
    P.reset();
    const own = { stage: P.settings().stage, jahrgang: P.settings().jahrgang || '', t: (P.profile.settingsT || {}).stage || 0 };
    const newer = { settings: { stage: 'klasse4', jahrgang: 'klasse7' }, savedAt: P.profile.savedAt - 60000 };
    const merged = LT.merge.keys({ profile: JSON.parse(JSON.stringify(P.profile)) }, { profile: newer }, { stickers: [] }).profile.settings;
    add('Alter 13: neuer Spielstand ist Klasse 4 (ungestempelt), nicht Vorschule; der Jahrgang des neueren Geräts überlebt',
      own.stage === 'klasse4' && own.jahrgang === '' && own.t === 0 && St.of(merged) === 'klasse7', JSON.stringify([own, merged]));
    Pr.setAge(LT.store.profile(), 0);
    P.reset();

    /* Elternbereich */
    const options = () => { LT.app.showParents('settings'); const sel = document.querySelector('select[aria-label="Lernstufe"]'); return [Array.from(sel.options).map((o) => o.value).join(), sel.value]; };
    P.setSetting('stage', 'klasse4');
    const a4 = options();
    add('Auswahl im Elternbereich: vier Stufen', a4[0] === 'vorschule,klasse1,klasse4,klasse5' && a4[1] === 'klasse4', JSON.stringify(a4));
    P.setSetting('stage', 'klasse6');
    const a5 = options();
    add('Stand mit Klasse 6 (von einem neueren Gerät): wird angezeigt statt „Vorschule“, Rückweg zu Klasse 4 möglich', a5[0] === 'vorschule,klasse1,klasse4,klasse5,klasse6' && a5[1] === 'klasse6' && /„Klasse 6“ lässt sich in diesem App-Stand noch nicht auswählen/.test(document.querySelector('#app').textContent), JSON.stringify(a5));
    const sel = document.querySelector('select[aria-label="Lernstufe"]');
    sel.value = 'klasse4'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    add('Rückweg: Klasse 4 gewählt, jahrgang leer, Zusatz-Eintrag weg', P.stage() === 'klasse4' && P.settings().jahrgang === '' && options()[0] === 'vorschule,klasse1,klasse4,klasse5', JSON.stringify([P.settings().stage, P.settings().jahrgang]));
    return out;
  });
  await page.context().close();
  return r.map((x) => res(x.name, x.ok, x.reason));
}

/* ---------------- speichern (Export/Import, zwei Geräte über das Konto) ---------------- */
async function speichern(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res(name, ok, reason));
  const open = async (o) => {
    const ctx = await env.newContext();
    const page = await ctx.newPage();
    env.watch(page);
    await page.addInitScript(initScript, o);
    await page.goto(env.url('/index.html?test&cloud=stub'));
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
    await page.waitForFunction(() => window.LT.cloud && ['ok', 'error', 'off', 'anon', 'behind'].includes(window.LT.cloud.status().phase), null, { timeout: 8000 });
    return page;
  };
  const state = (page) => page.evaluate(() => ({ stage: LT.progress.stage(), raw: [LT.progress.settings().stage, LT.progress.settings().jahrgang], stars: LT.progress.profile.stars }));

  const a = await open({});
  await a.evaluate(() => { LT.progress.setStars(96); LT.progress.setSetting('stage', 'klasse5'); });
  const json = await a.evaluate(() => LT.progress.exportJSON());
  const synced = await a.waitForFunction(() => { const m = window.__srv['data/users/u1/state']; if (!m) return false; const k = JSON.parse(m.parts.map((id) => window.__srv['data/users/u1/' + id].s).join('')).keys.profile; return k.settings.jahrgang === 'klasse5' && k.stars === 96; }, null, { timeout: 8000 }).then(() => true, () => false);
  add('Konto erhält Klasse 5 (stage klasse4 + jahrgang)', synced);
  const seed = await a.evaluate(() => window.__srv);
  await a.context().close();

  const b = await open({ seed });
  await b.waitForFunction(() => LT.progress.profile.stars === 96, null, { timeout: 8000 }).catch(() => {});
  const sb = await state(b);
  add('zweites Gerät lädt aus dem Konto: Klasse 5', sb.stage === 'klasse5' && sb.stars === 96 && sb.raw.join() === 'klasse4,klasse5', JSON.stringify(sb));
  await b.context().close();

  const c = await open({ noClaude: true });
  const sc = await c.evaluate((text) => { LT.progress.importJSON(text); return { stage: LT.progress.stage(), rank: LT.progress.stageRank(), k4: document.body.classList.contains('stage-k4') }; }, json);
  add('Export/Import: Klasse 5 bleibt', sc.stage === 'klasse5' && sc.rank === 3 && sc.k4, JSON.stringify(sc));
  await c.context().close();
  return out;
}

module.exports = (part) => (part === 'daten' ? () => daten() : part === 'unit' ? unit : speichern);
