/* ==========================================================================
   Klasse 5 wählbar (Suite unit, Job klasse5): Insel Mathe-Sternwarte mit den drei Stationen, Auswahl im Elternbereich,
   Elternschalter „Frühere Jahrgänge zum Wiederholen zeigen“, Vorlesen nur auf Tipp, Abzeichen, Missionen, Tagesabenteuer –
   und: unter Klasse 5 ändert sich nichts Sichtbares. Einzeln: node tests/smoke.js --suite=unit --job=klasse5
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name: 'Klasse 5: ' + name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 400) });
const STATIONS = 'm5-zahlen,m5-strich,m5-groessen';

module.exports = async function klasse5(env, { boot }) {
  const page = await boot(env);
  const out = await page.evaluate(async (stations) => {
    const LT = window.LT, P = LT.progress, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : reason });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const areas = () => LT.orderedAreas().filter((a) => LT.areaShown(a.id) && LT.shownGamesOfArea(a.id).length).map((a) => a.id);
    const m5games = () => LT.gameOrder.filter((id) => LT.gameShown(id) && /^m5-/.test(id)).join();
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
      add(`${st}: keine Mathe-Sternwarte, keine Station, der Schalter wirkt nicht`, !list.includes('mathe5') && m5games() === '' && withOn === list.join() && !cards().includes('mathe5'), JSON.stringify([list, withOn]));
      const over = parents('overview').textContent;
      const hit = (over + parents('progress').textContent).match(/.{0,40}(Zahlen und Zahlenstrahl|Größen-Markt 5|Sternwarte).{0,40}/);
      add(`${st}: Überblick und Lernstand nennen keine Station der Klasse 5`, !hit, hit && hit[0]);
      parents('settings');
      add(`${st}: kein Schalter „Frühere Jahrgänge“`, !earlier(), 'Schalter sichtbar');
    }
    add('Klasse 4: Abzeichen ohne die der Klasse 5', K.badges.shown().length === K.badges.list.length && !K.badges.shown().some((b) => /^m5/.test(b.id)), String(K.badges.shown().length));

    /* ---------- Auswahl im Elternbereich ---------- */
    P.setSetting('speechMode', 'auto');
    parents('settings');
    const sel = document.querySelector('select[aria-label="Lernstufe"]');
    sel.value = 'klasse5';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    const s = P.settings();
    add('wählbar; gespeichert als klasse4 + jahrgang klasse5, mit Erklärung', P.stage() === 'klasse5' && s.stage === 'klasse4' && s.jahrgang === 'klasse5' && /Mathe-Sternwarte/.test(document.querySelector('#app').textContent), JSON.stringify([s.stage, s.jahrgang]));
    add('Schalter „Frühere Jahrgänge“ erscheint und ist aus', earlier() && !earlier().querySelector('.toggle.on, [aria-checked="true"], input:checked'), earlier() && earlier().innerHTML);
    const mode = document.querySelector('.p-reader select');
    add('Vorlesen nur auf Tipp: „auto“ wirkt wie „tap“ und wird nicht angeboten', P.speechMode() === 'tap' && s.speechMode === 'auto' && document.body.classList.contains('speech-tap') && Array.from(mode.options).map((o) => o.value).join() === 'tap,off' && mode.value === 'tap', JSON.stringify([P.speechMode(), s.speechMode]));

    /* ---------- Inseln und Stationen ---------- */
    const list = areas();
    add('Karte: nur Mathe-Sternwarte (vorn), Tüftler-Insel und Malwerkstatt', list[0] === 'mathe5' && list.slice().sort().join() === 'mathe5,tueftler,werkstatt' && cards().join() === list.join(), JSON.stringify([list, cards()]));
    add('die drei Stationen sind sichtbar und offen', m5games() === stations && stations.split(',').every((id) => LT.unlock.isGameOpen(id)), m5games());
    LT.app.showArea('mathe5');
    await sleep(100);
    const app = document.querySelector('#app').textContent;
    add('Insel zeigt die drei Stationen', /Zahlen und Zahlenstrahl/.test(app) && /Plus und Minus/.test(app) && /Größen-Markt 5/.test(app), app.slice(0, 200));

    /* ---------- Schalter an und aus ---------- */
    parents('settings');
    earlier().querySelector('button, input').click();
    const on = areas();
    add('Schalter an: Klasse-4-Inseln zum Wiederholen dazu, keine Kita- oder Klasse-1-Insel', P.settings().showEarlier === true && P.profile.settingsT.showEarlier > 0 && on[0] === 'mathe5'
      && ['mathe4', 'deutsch4', 'sach4', 'englisch4', 'tueftler', 'werkstatt'].every((id) => on.includes(id)) && on.length === 7 && LT.gameShown('kopfrechen-dojo') && !LT.gameShown('nachspuren') && LT.unlock.isGameOpen('kopfrechen-dojo'), JSON.stringify(on));
    earlier().querySelector('button, input').click();
    add('Schalter wieder aus: nur noch der Jahrgang, Tüftler und Malwerkstatt', P.settings().showEarlier === false && areas().slice().sort().join() === 'mathe5,tueftler,werkstatt', areas().join());

    /* ---------- Abzeichen, Missionen, Tagesabenteuer ---------- */
    add('Abzeichen: drei für die Stationen zusätzlich', K.badges.shown().length === K.badges.list.length + 3, String(K.badges.shown().length));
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
    const dojo = LT.k4.dojo.ids[0];
    P.profile.k4 = { v: 1, skills: { [dojo]: { lv: 1, n: 9, ok: 0, rep: [{}], due: 0 } } };
    const m = K.missions.ensure(LT.util.today()).defs;
    const learn = K.ui.learnGame();
    add('Tagesmissionen und „Lernrunde starten“ nur für sichtbare Spiele', m.length > 0 && m.every((x) => !x.k || (LT.k4.skillMeta[x.k] && LT.gameShown(LT.k4.skillMeta[x.k].game))) && K.missions.dueCount() === 0 && LT.gameShown(learn), JSON.stringify([m, learn]));
    P.profile.adventure = null;
    cards();
    const adv = (P.profile.adventure && P.profile.adventure.games) || [];
    add('Tagesabenteuer: drei sichtbare Spiele, obwohl es weniger als drei Inseln mit Lernspielen gibt', adv.length === 3 && new Set(adv).size === 3 && adv.every((id) => LT.gameShown(id)), JSON.stringify(adv));

    /* ---------- zurück ---------- */
    P.profile.k4 = { v: 1, skills: {}, bd: { m5zahlen: LT.util.today() } };
    P.setSetting('stage', 'klasse4');
    add('zurück zu Klasse 4: Inseln wie vorher, gespeicherter Lesemodus gilt wieder, Abzeichen bleibt sichtbar', !areas().includes('mathe5') && areas().includes('mathe4') && P.speechMode() === 'auto' && K.badges.shown().filter((b) => /^m5/.test(b.id)).map((b) => b.id).join() === 'm5zahlen', JSON.stringify([areas(), P.speechMode()]));
    return out;
  }, STATIONS);
  /* Quer und schmal: Karte und Elternbereich ohne seitliches Scrollen */
  for (const [w, h] of [[375, 667], [667, 320]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const where of ['home', 'area', 'settings']) {
      const wide = await page.evaluate(async (where) => {
        const LT = window.LT;
        LT.progress.setSetting('stage', 'klasse5');
        LT.progress.setSetting('showEarlier', true);
        if (where === 'home') LT.app.showHome(); else if (where === 'area') LT.app.showArea('mathe5'); else LT.app.showParents('settings');
        await new Promise((r) => setTimeout(r, 250));
        return document.documentElement.scrollWidth - window.innerWidth;
      }, where);
      out.push({ name: `${w}×${h} ${where}: kein seitliches Scrollen`, ok: wide <= 1, reason: 'Überstand ' + wide });
    }
  }
  await page.context().close();
  return out.map((x) => res(x.name, x.ok, x.reason));
};
