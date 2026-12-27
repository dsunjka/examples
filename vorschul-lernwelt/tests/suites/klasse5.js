/* ==========================================================================
   Klasse 5 wählbar (Suite unit, Job klasse5): Inseln Mathe-Sternwarte (drei Stationen) und Deutsch-Bibliothek (vier), Auswahl im Elternbereich,
   Elternschalter „Frühere Jahrgänge zum Wiederholen zeigen“, Vorlesen nur auf Tipp, Abzeichen, Missionen (Mathe und Deutsch im Wechsel), Tagesabenteuer –
   und: unter Klasse 5 ändert sich nichts Sichtbares. Einzeln: node tests/smoke.js --suite=unit --job=klasse5
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name: 'Klasse 5: ' + name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 400) });
const STATIONS = 'm5-zahlen,m5-strich,m5-groessen,d5-wort,d5-satz,d5-recht,d5-zeichen';

module.exports = async function klasse5(env, { boot }) {
  const page = await boot(env);
  const out = await page.evaluate(async (stations) => {
    const LT = window.LT, P = LT.progress, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : reason });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const areas = () => LT.orderedAreas().filter((a) => LT.areaShown(a.id) && LT.shownGamesOfArea(a.id).length).map((a) => a.id);
    const k5games = () => LT.gameOrder.filter((id) => LT.gameShown(id) && /^[md]5-/.test(id)).join();
    const cards = () => { LT.app.showHome(); return Array.from(document.querySelectorAll('#app .area-card[data-area]')).map((c) => c.dataset.area); };
    const parents = (tab) => { LT.app.showParents(tab); return document.querySelector('#app'); };
    const earlier = () => Array.from(document.querySelectorAll('.parents .p-row')).find((r) => /Frühere Jahrgänge/.test(r.textContent));
    const K = LT.k4s;

    /* ---------- unter Klasse 5 ---------- */
    P.reset();
    for (const st of ['vorschule', 'klasse1', 'klasse4']) {
      P.setSetting('stage', st);
      P.setSetting('showEarlier', true); // wirkt unter Klasse 5 nicht
      const withOn = areas().join();
      P.setSetting('showEarlier', false);
      const list = areas();
      add(`${st}: keine Mathe-Sternwarte, keine Deutsch-Bibliothek, keine Station, der Schalter wirkt nicht`, !list.some((x) => /5$/.test(x)) && k5games() === '' && withOn === list.join() && !cards().some((x) => /5$/.test(x)), JSON.stringify([list, withOn]));
      const over = parents('overview').textContent;
      const hit = (over + parents('progress').textContent).match(/.{0,40}(Zahlen und Zahlenstrahl|Größen-Markt 5|Sternwarte|Deutsch-Bibliothek|Wortarten-Sortierer|Satzglied-Werkstatt|Rechtschreib-Detektiv|Zeichen-Setzer).{0,40}/);
      add(`${st}: Überblick und Lernstand nennen keine Station der Klasse 5`, !hit, hit && hit[0]);
      parents('settings');
      add(`${st}: kein Schalter „Frühere Jahrgänge“`, !earlier(), 'Schalter sichtbar');
    }
    add('Klasse 4: Abzeichen ohne die der Klasse 5', K.badges.shown().length === K.badges.list.length && !K.badges.shown().some((b) => /^[md]5/.test(b.id)), String(K.badges.shown().length));

    /* ---------- Auswahl im Elternbereich ---------- */
    P.setSetting('speechMode', 'auto');
    parents('settings');
    const sel = document.querySelector('select[aria-label="Lernstufe"]');
    sel.value = 'klasse5';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    const s = P.settings();
    add('wählbar; gespeichert als klasse4 + jahrgang klasse5, mit Erklärung', P.stage() === 'klasse5' && s.stage === 'klasse4' && s.jahrgang === 'klasse5' && /Mathe-Sternwarte/.test(document.querySelector('#app').textContent) && /Deutsch-Bibliothek/.test(document.querySelector('#app').textContent) && /Mathe und Deutsch/.test(sel.selectedOptions[0].textContent), JSON.stringify([s.stage, s.jahrgang]));
    add('Schalter „Frühere Jahrgänge“ erscheint und ist aus', earlier() && !earlier().querySelector('.toggle.on, [aria-checked="true"], input:checked'), earlier() && earlier().innerHTML);
    const mode = document.querySelector('.p-reader select');
    add('Vorlesen nur auf Tipp: „auto“ wirkt wie „tap“ und wird nicht angeboten', P.speechMode() === 'tap' && s.speechMode === 'auto' && document.body.classList.contains('speech-tap') && Array.from(mode.options).map((o) => o.value).join() === 'tap,off' && mode.value === 'tap', JSON.stringify([P.speechMode(), s.speechMode]));

    /* ---------- Inseln und Stationen ---------- */
    const list = areas();
    add('Karte: Mathe-Sternwarte und Deutsch-Bibliothek (vorn), dazu nur Tüftler-Insel und Malwerkstatt', list.slice(0, 2).join() === 'mathe5,deutsch5' && list.slice().sort().join() === 'deutsch5,mathe5,tueftler,werkstatt' && cards().join() === list.join(), JSON.stringify([list, cards()]));
    add('die sieben Stationen sind sichtbar und offen', k5games() === stations && stations.split(',').every((id) => LT.unlock.isGameOpen(id)), k5games());
    LT.app.showArea('mathe5');
    await sleep(100);
    const app = document.querySelector('#app').textContent;
    add('Insel zeigt die drei Stationen', /Zahlen und Zahlenstrahl/.test(app) && /Plus und Minus/.test(app) && /Größen-Markt 5/.test(app), app.slice(0, 200));
    LT.app.showArea('deutsch5');
    await sleep(100);
    const dk = Array.from(document.querySelectorAll('#app .game-card')).map((c) => c.textContent.trim());
    add('Deutsch-Bibliothek zeigt ihre vier Stationen in der Reihenfolge der Insel', dk.length === 4 && ['Wortarten-Sortierer', 'Satzglied-Werkstatt', 'Rechtschreib-Detektiv 5', 'Zeichen-Setzer'].every((t, i) => dk[i].includes(t)), JSON.stringify(dk));
    LT.app.showParents('progress');
    const pt = document.querySelector('#app').textContent;
    add('Lernstand der Eltern nennt beide Inseln und alle Stationen', ['Mathe-Sternwarte', 'Deutsch-Bibliothek'].concat(stations.split(',').map((id) => LT.games[id].title)).every((t) => pt.includes(t)), pt.slice(0, 300));

    /* ---------- Schalter an und aus ---------- */
    parents('settings');
    earlier().querySelector('button, input').click();
    const on = areas();
    add('Schalter an: Klasse-4-Inseln zum Wiederholen dazu, keine Kita- oder Klasse-1-Insel', P.settings().showEarlier === true && P.profile.settingsT.showEarlier > 0 && on.slice(0, 2).join() === 'mathe5,deutsch5'
      && ['mathe4', 'deutsch4', 'sach4', 'englisch4', 'tueftler', 'werkstatt'].every((id) => on.includes(id)) && on.length === 8 && LT.gameShown('kopfrechen-dojo') && !LT.gameShown('nachspuren') && LT.unlock.isGameOpen('kopfrechen-dojo'), JSON.stringify(on));
    earlier().querySelector('button, input').click();
    add('Schalter wieder aus: nur noch der Jahrgang, Tüftler und Malwerkstatt', P.settings().showEarlier === false && areas().slice().sort().join() === 'deutsch5,mathe5,tueftler,werkstatt', areas().join());

    /* ---------- Abzeichen, Missionen, Tagesabenteuer ---------- */
    add('Abzeichen: eines je Station zusätzlich, Kennungen passen ins Konto-Kerndokument', K.badges.shown().length === K.badges.list.length + 7 && K.badges.k5.length === 7 && K.badges.k5.every((b) => /^[a-z0-9]{2,12}$/.test(b.id)), String(K.badges.shown().length));
    const ids = LT.games['m5-zahlen'].skillKeys;
    const skills = {};
    ids.forEach((id) => { skills[id] = { lv: 2, n: 5, ok: 3 }; });
    skills[ids[0]].n = 4;
    P.profile.k4 = { v: 1, skills };
    K.badges.check();
    const before = K.badges.has('m5zahlen');
    skills[ids[0]].n = 5;
    K.badges.check();
    add('Abzeichen „Zahlenforscher“ erst, wenn alle Fertigkeiten der Station je 5 Aufgaben haben', !before && K.badges.has('m5zahlen') && !K.badges.has('m5strich') && K.badges.count() >= 1, JSON.stringify([before, K.badges.earned()]));
    for (const [game, badge] of [['d5-wort', 'd5wort'], ['d5-satz', 'd5satz'], ['d5-recht', 'd5recht'], ['d5-zeichen', 'd5zeichen']]) {
      const sk = {}, own = LT.games[game].skillKeys;
      own.forEach((id) => { sk[id] = { lv: 2, n: 5, ok: 3 }; });
      sk[own[own.length - 1]].n = 4;
      P.profile.k4 = { v: 1, skills: sk };
      K.badges.check();
      const early = K.badges.has(badge);
      sk[own[own.length - 1]].n = 5;
      K.badges.check();
      add(`Abzeichen „${K.badges.byId(badge).title}“ erst, wenn alle Fertigkeiten von ${game} geübt sind`, !early && K.badges.has(badge) && K.badges.k5.filter((b) => K.badges.has(b.id)).length === 1, JSON.stringify([early, K.badges.earned()]));
    }
    /* Missionen: das Fach wechselt von Tag zu Tag, ohne und mit Lernstand, auch mit „Frühere Jahrgänge“ */
    const day0 = LT.util.today(), areaOf = (k) => { const x = LT.k4.skillMeta[k]; return x ? LT.games[x.game].area : LT.k4.dojo.ids.includes(k) ? 'mathe4' : ''; };
    const plan = () => Array.from({ length: 14 }, (_, i) => areaOf(K.missions.weakest(K.addDays(day0, i))));
    const alt = (l, re) => l.every((x, i) => (i ? x !== l[i - 1] : true) && re.test(x)) && new Set(l).size === 2;
    P.profile.k4 = { v: 1, skills: {} };
    const neu = plan();
    const ganz = new Set(Array.from({ length: 200 }, (_, i) => K.missions.weakest(K.addDays(day0, i))));
    add('Mission „Stärken“ ohne Lernstand: Mathe und Deutsch täglich im Wechsel, alle Stationen kommen vor', alt(neu, /^(mathe5|deutsch5)$/) && new Set(Array.from(ganz).map((k) => LT.k4.skillMeta[k].game)).size === 7, JSON.stringify(neu));
    const nurMathe = LT.games['m5-strich'].skillKeys[0], schwach = LT.games['d5-satz'].skillKeys[2], stark = LT.games['d5-wort'].skillKeys[0];
    P.profile.k4 = { v: 1, skills: { [nurMathe]: { lv: 1, n: 9, ok: 1 } } };
    const m1 = plan();
    P.profile.k4 = { v: 1, skills: { [nurMathe]: { lv: 1, n: 9, ok: 1 }, [stark]: { lv: 5, n: 9, ok: 8 }, [schwach]: { lv: 3, n: 9, ok: 4 } } };
    const m2 = Array.from({ length: 14 }, (_, i) => K.missions.weakest(K.addDays(day0, i)));
    add('Mission „Stärken“ mit Lernstand: Fach des Tages, darin die schwächste geübte Fertigkeit; auch wenn bisher nur Mathe geübt wurde', alt(m1, /^(mathe5|deutsch5)$/) && m2.every((k, i) => k === (m1[i] === 'mathe5' ? nurMathe : schwach)), JSON.stringify([m1, m2]));
    P.setSetting('showEarlier', true);
    const alt4 = LT.games['fehlerfahnder'].skillKeys[0];
    P.profile.k4 = { v: 1, skills: { [LT.k4.dojo.ids[0]]: { lv: 1, n: 9, ok: 1 }, [alt4]: { lv: 1, n: 9, ok: 1 }, [stark]: { lv: 5, n: 9, ok: 8 } } };
    const m3 = plan();
    P.profile.k4 = { v: 1, skills: {} };
    const m4 = plan();
    P.setSetting('showEarlier', false);
    add('Mission „Stärken“ mit „Frühere Jahrgänge“: ältere Fertigkeiten desselben Fachs zählen mit, ohne Lernstand die des Jahrgangs', alt(m3, /^(mathe4|deutsch4)$/) && alt(m4, /^(mathe5|deutsch5)$/), JSON.stringify([m3, m4]));
    /* „Lernrunde starten“: bei gleich vielen gespielten Runden wechseln die Fächer */
    const gespielt = P.profile.games;
    P.profile.games = {};
    const folge = [];
    for (let i = 0; i < 14; i++) { const id = K.ui.learnGame(); folge.push(id); P.game(id).rounds = (P.game(id).rounds || 0) + 1; }
    P.profile.games = gespielt;
    const kopf = folge.map((id) => id.slice(0, 2)).join('');
    add('„Lernrunde starten“: Mathe und Deutsch im Wechsel, in 14 Runden jede Station mindestens einmal', /^(m5d5)+$|^(d5m5)+$/.test(kopf) && new Set(folge).size === 7, folge.join());

    const dojo = LT.k4.dojo.ids[0];
    P.profile.k4 = { v: 1, skills: { [dojo]: { lv: 1, n: 9, ok: 0, rep: [{}], due: 0 } } };
    const m = K.missions.ensure(LT.util.today()).defs;
    const learn = K.ui.learnGame();
    add('Tagesmissionen und „Lernrunde starten“ nur für sichtbare Spiele', m.length > 0 && m.every((x) => !x.k || (LT.k4.skillMeta[x.k] && LT.gameShown(LT.k4.skillMeta[x.k].game))) && K.missions.dueCount() === 0 && LT.gameShown(learn), JSON.stringify([m, learn]));
    P.profile.adventure = null;
    cards();
    const adv = (P.profile.adventure && P.profile.adventure.games) || [];
    add('Tagesabenteuer: drei sichtbare Spiele', adv.length === 3 && new Set(adv).size === 3 && adv.every((id) => LT.gameShown(id)), JSON.stringify(adv));
    const misch = [];
    for (let i = 0; i < 30; i++) { P.profile.adventure = null; LT.app.showHome(); const l = P.profile.adventure.games.map((id) => LT.games[id].area); if (!l.includes('mathe5') || !l.includes('deutsch5') || new Set(l).size !== 3) misch.push(l.join()); }
    add('Tagesabenteuer (30 Mal gezogen): immer Mathe, Deutsch und etwas Drittes', !misch.length, misch.join(' | '));

    /* ---------- zurück ---------- */
    P.profile.k4 = { v: 1, skills: {}, bd: { m5zahlen: LT.util.today() } };
    P.setSetting('stage', 'klasse4');
    add('zurück zu Klasse 4: Inseln wie vorher, gespeicherter Lesemodus gilt wieder, Abzeichen bleibt sichtbar', !areas().includes('mathe5') && !areas().includes('deutsch5') && areas().includes('mathe4') && P.speechMode() === 'auto' && K.badges.shown().filter((b) => /^[md]5/.test(b.id)).map((b) => b.id).join() === 'm5zahlen', JSON.stringify([areas(), P.speechMode()]));
    return out;
  }, STATIONS);
  /* Quer und schmal: Karte und Elternbereich ohne seitliches Scrollen */
  for (const [w, h] of [[375, 667], [667, 320]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const where of ['home', 'area', 'deutsch', 'settings']) {
      const wide = await page.evaluate(async (where) => {
        const LT = window.LT;
        LT.progress.setSetting('stage', 'klasse5');
        LT.progress.setSetting('showEarlier', true);
        if (where === 'home') LT.app.showHome(); else if (where === 'area') LT.app.showArea('mathe5'); else if (where === 'deutsch') LT.app.showArea('deutsch5'); else LT.app.showParents('settings');
        await new Promise((r) => setTimeout(r, 250));
        return document.documentElement.scrollWidth - window.innerWidth;
      }, where);
      out.push({ name: `${w}×${h} ${where}: kein seitliches Scrollen`, ok: wide <= 1, reason: 'Überstand ' + wide });
    }
  }
  await page.context().close();
  return out.map((x) => res(x.name, x.ok, x.reason));
};
