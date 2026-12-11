/* ==========================================================================
   Start mit Profil: „Wer spielt?“ bei JEDEM Start (auch mit einem Kind), Kachel „➕ Neu“ hinter der
   Eltern-Schranke, Anlage-Formular (Tier, Name, Alter 3–10), Anlage startet das Kind sofort,
   Alter → Startvoreinstellungen (Tabelle), Erststart-Formular, Bestandsnutzer, „Gerät fest“,
   Konto-Liste mit Alter, Layout (Handy, quer, Tablet) und Tastatur.
   Testmodus: Auswahl nur bei mehreren Kindern (wie bisher) oder mit &picker=1.
   ========================================================================== */
const { res, kid, entry, registry, open, dump, viaReload } = require('./profiles-lib');
const { initScript, profileWith } = require('./cloud');

const AV = ['🦊', '🐻', '🐼', '🐰', '🐱', '🐶'];
const PICK = '&picker=1';
/** Erwartete Tabelle Alter → [Lernstufe, Pause nach, Tageslimit] (README „Mehrere Kinder“, Kopf von js/core/profiles.js). */
const TABLE = { 3: ['vorschule', 10, 15], 4: ['vorschule', 10, 20], 5: ['vorschule', 15, 30], 6: ['vorschule', 15, 30], 7: ['klasse1', 20, 30], 8: ['klasse1', 20, 45], 9: ['klasse1', 30, 45], 10: ['klasse1', 30, 60] };

/** Eltern-Schranke im Testmodus lösen (die Antwort steht im DOM). */
const solveGate = (page) => page.evaluate(async () => {
  const ov = document.querySelector('.overlay.gate');
  if (!ov) return false;
  ov.dataset.answer.split('').forEach((d) => Array.from(ov.querySelectorAll('.keypad button')).find((b) => b.textContent === d).click());
  Array.from(ov.querySelectorAll('.keypad button')).find((b) => b.textContent === 'OK').click();
  return true;
});
const waitApp = (page) => page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
const reloadedApp = (page) => page.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 8000 });
const reg1 = (extra) => registry([Object.assign(entry('p1', 'Mia', '🦊', 0), extra || {})]);

module.exports = async function profilesStart(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Start & Anlage: ' + name, ok, reason));
  const errs = [];
  const watched = async (o) => { const p = await open(env, o); p.on('pageerror', (e) => errs.push(String(e))); return p; };

  /* ---------- Wer spielt? bei jedem Start, auch mit einem Kind ---------- */
  {
    const page = await watched({ local: { profile: kid(209, { name: 'Mia', stickers: ['a', 'b'] }), reise: { done: { s1: 1 }, chests: {}, intros: {}, tries: {} } }, query: PICK });
    const before = await dump(page);
    const r = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.who-card'));
      const rects = cards.map((c) => c.getBoundingClientRect());
      return { screen: LT.app.screen, n: cards.length, ids: cards.map((c) => c.dataset.profile || (c.dataset.whoNew ? 'new' : '?')), names: cards.map((c) => (c.querySelector('.who-name') || {}).textContent || ''), sizes: rects.map((b) => [Math.round(b.width), Math.round(b.height)]), picker: LT.profiles.needPicker(), mode: LT.profiles.startMode(), stored: LT.profiles.isStored(), amb: LT.profiles.ambiguous() };
    });
    add('Bestandsnutzer (209 Sterne, ein Kind, Name im Spielstand): „Wer spielt?“ mit seinem Kind und „➕ Neu“, nicht das Anlage-Formular', r.screen === 'who' && r.mode === 'pick' && r.n === 2 && r.ids.join() === 'p1,new' && r.names[0] === 'Mia' && r.names[1] === 'Neu', JSON.stringify(r));
    add('Kind-Kachel und „➕ Neu“ gleich groß, jede Tippfläche ≥ 96 px', r.sizes[0].join() === r.sizes[1].join() && r.sizes.every((s) => s[0] >= 96 && s[1] >= 96), JSON.stringify(r.sizes));
    add('mit einem Kind ist die Zuordnung nie unklar (Konto-Sicherung wird nicht zurückgehalten)', r.amb === false && r.stored === false, JSON.stringify(r));
    await page.evaluate(() => { window.__keep = 1; });
    await page.click('.who-card[data-profile="p1"]');
    await page.waitForTimeout(250);
    const after = await dump(page);
    const r2 = await page.evaluate(() => ({ kept: window.__keep === 1, screen: LT.app.screen, stars: LT.progress.profile.stars, active: LT.profiles.activeId(), picker: LT.profiles.needPicker(), stickers: LT.progress.profile.stickers.length }));
    const keysSame = Object.keys(before).filter((k) => k !== 'profile').every((k) => after[k] === before[k]) && Object.keys(after).every((k) => k in before || /^profileActive$/.test(k) || k === 'profile');
    add('eigenes Kind antippen: ohne Neuladen weiter zur Weltkarte, Spielstand (209 Sterne, Sticker, Reise) verlustfrei, keine neuen Schlüssel außer „profileActive“', r2.kept && r2.screen === 'home' && r2.stars === 209 && r2.stickers >= 2 && r2.active === 'p1' && !r2.picker && keysSame && JSON.parse(after.reise).done.s1 === 1 && !('profiles' in after), JSON.stringify(r2) + Object.keys(after).join());
    await page.context().close();
  }
  {
    // Testmodus ohne &picker=1: ein Kind startet unberührt direkt; mit &picker=1 zeigt er den echten Start
    const p0 = await watched({ local: { profile: kid(5, { name: 'Mia' }) } });
    const a = await p0.evaluate(() => ({ screen: LT.app.screen, mode: LT.profiles.startMode() }));
    add('Testmodus (?test) bleibt unberührt: ein Kind startet ohne Auswahl direkt auf der Weltkarte', a.screen === 'home' && a.mode === 'play', JSON.stringify(a));
    await p0.context().close();
    const p1 = await watched({ local: { profile: kid(5, { name: 'Mia' }) }, query: PICK });
    const b = await p1.evaluate(() => ({ screen: LT.app.screen, mode: LT.profiles.startMode() }));
    add('Test-Schalter &picker=1 zeigt „Wer spielt?“ auch bei einem Kind', b.screen === 'who' && b.mode === 'pick', JSON.stringify(b));
    await p1.context().close();
    const p2 = await watched({ local: { profile: kid(5, { name: 'Mia' }) }, query: '&profile=p1' });
    const c = await p2.evaluate(() => ({ screen: LT.app.screen, active: LT.profiles.activeId() }));
    add('Testmodus mit ?profile=<id> wie bisher (kein Picker)', c.screen === 'home' && c.active === 'p1', JSON.stringify(c));
    await p2.context().close();
  }
  {
    // Sitzung: einmal gewählt, danach (Neuladen derselben Sitzung) keine neue Frage; neue Sitzung fragt wieder
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }) }, query: PICK });
    await page.click('.who-card[data-profile="p1"]');
    await page.waitForTimeout(150);
    await page.reload();
    await waitApp(page);
    const same = await page.evaluate(() => ({ screen: LT.app.screen, picker: LT.profiles.needPicker() }));
    add('Neuladen in derselben Sitzung: nicht noch einmal fragen', same.screen === 'home' && !same.picker, JSON.stringify(same));
    await page.evaluate(() => { sessionStorage.clear(); window.name = ''; });
    await page.reload();
    await waitApp(page);
    const fresh = await page.evaluate(() => ({ screen: LT.app.screen, picker: LT.profiles.needPicker() }));
    add('neue Sitzung (Tab neu geöffnet): fragt wieder „Wer spielt?“ – auch mit einem Kind', fresh.screen === 'who' && fresh.picker, JSON.stringify(fresh));
    await page.context().close();
  }

  /* ---------- „➕ Neu“ hinter der Eltern-Schranke ---------- */
  {
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }) }, query: PICK });
    const noInput = await page.evaluate(() => !document.querySelector('.who input, .who textarea, .who select'));
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    const g = await page.evaluate(() => ({ screen: LT.app.screen, form: !!document.querySelector('.newkid'), count: LT.profiles.count() }));
    add('„➕ Neu“ öffnet zuerst die Eltern-Schranke; bis zur Lösung kein Formular, kein neues Profil; die Auswahl selbst hat keine Eingabefelder', noInput && g.screen === 'who' && !g.form && g.count === 1, JSON.stringify(g));
    // falsche Antwort lässt nicht durch
    await page.evaluate(() => { const ov = document.querySelector('.overlay.gate'); '1'.split('').forEach((d) => Array.from(ov.querySelectorAll('.keypad button')).find((b) => b.textContent === d).click()); Array.from(ov.querySelectorAll('.keypad button')).find((b) => b.textContent === 'OK').click(); });
    add('falsche Antwort an der Schranke: kein Formular', await page.evaluate(() => !document.querySelector('.newkid') && LT.app.screen === 'who'));
    await page.click('.overlay.gate .actions .p-btn'); // Abbrechen
    const back = await page.evaluate(() => ({ screen: LT.app.screen, gate: !!document.querySelector('.overlay.gate'), cards: document.querySelectorAll('.who-card').length }));
    add('Schranke abbrechen: zurück bei der Auswahl, nichts angelegt', back.screen === 'who' && !back.gate && back.cards === 2, JSON.stringify(back));
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    await solveGate(page);
    await page.waitForSelector('.newkid');
    const f = await page.evaluate(() => ({ screen: LT.app.screen, title: document.querySelector('.newkid h1').textContent, later: !!document.querySelector('[data-new-kid=later]'), cancel: !!document.querySelector('[data-new-kid=cancel]') }));
    add('Schranke gelöst: Anlage-Formular „Neues Kind“ mit „Abbrechen“ (kein „Später“)', f.screen === 'newkid' && f.title === 'Neues Kind' && f.cancel && !f.later, JSON.stringify(f));
    await page.click('[data-new-kid=cancel]');
    const c = await page.evaluate(() => ({ screen: LT.app.screen, n: LT.profiles.count(), cards: document.querySelectorAll('.who-card').length }));
    add('Formular „Abbrechen“: zurück zur Auswahl, nichts angelegt', c.screen === 'who' && c.n === 1 && c.cards === 2, JSON.stringify(c));
    await page.context().close();
  }

  /* ---------- Formular: Tier gesperrt, Name und Alter Pflicht ---------- */
  {
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, query: PICK });
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    await solveGate(page);
    await page.waitForSelector('.newkid');
    const f = await page.evaluate(() => {
      const opts = Array.from(document.querySelectorAll('.nk-avatars .kid-avatar-opt'));
      const taken = opts.filter((o) => o.disabled);
      const on = opts.filter((o) => o.classList.contains('on')).map((o) => o.dataset.avatar);
      const ages = Array.from(document.querySelectorAll('.nk-age'));
      const inp = document.querySelector('[data-new-kid=name]');
      const sizes = (n) => n.map((e) => { const b = e.getBoundingClientRect(); return Math.min(b.width, b.height); });
      return { n: opts.length, taken: taken.map((o) => o.dataset.avatar).join(''), takenName: (taken[0].querySelector('small') || {}).textContent, mark: !!taken[0].querySelector('.kid-taken-mark'), label: taken[0].getAttribute('aria-label'), on: on.join(), ages: ages.map((a) => a.textContent).join(','), pressed: ages.filter((a) => a.getAttribute('aria-pressed') === 'true').length, minAge: Math.round(Math.min(...sizes(ages))), minAv: Math.round(Math.min(...sizes(opts))), fs: parseFloat(getComputedStyle(inp).fontSize), type: inp.type, max: inp.maxLength, ac: inp.getAttribute('autocomplete'), ariaName: inp.getAttribute('aria-label') };
    });
    add('Formular: 12 Tiere, das Tier des vorhandenen Kindes gesperrt (✓, Name, Bildschirmleser-Text), ein freies vorgewählt', f.n === 12 && f.taken === '🦊' && f.takenName === 'Mia' && f.mark && /schon vergeben/.test(f.label) && f.on === '🐻', JSON.stringify(f));
    add('Formular: große Zahlenknöpfe 3 bis 10 (nichts vorgewählt, ≥ 56 px), Tier-Knöpfe ≥ 56 px', f.ages === '3,4,5,6,7,8,9,10' && f.pressed === 0 && f.minAge >= 56 && f.minAv >= 56, JSON.stringify(f));
    add('Formular: Eingabefeld für den Namen ≥ 16 px (kein Zoom auf dem iPhone), Text, höchstens 20 Zeichen, mit Beschriftung', f.fs >= 16 && f.type === 'text' && f.max === 20 && !!f.ariaName, JSON.stringify(f));
    // gesperrtes Tier lässt sich nicht wählen
    await page.evaluate(() => document.querySelector('.kid-avatar-opt:disabled').click());
    add('Formular: ein vergebenes Tier lässt sich nicht wählen', await page.evaluate(() => document.querySelector('.kid-avatar-opt.on').dataset.avatar) === '🐻');
    // Pflichtfelder
    await page.click('[data-new-kid=done]');
    let m = await page.evaluate(() => ({ msg: document.querySelector('[data-new-kid=msg]').textContent, n: LT.profiles.count(), screen: LT.app.screen, focus: document.activeElement && document.activeElement.dataset.newKid }));
    add('„Fertig“ ohne Name: Hinweis „Bitte einen Namen eingeben“, Fokus im Feld, nichts angelegt', /Namen/.test(m.msg) && m.n === 1 && m.screen === 'newkid' && m.focus === 'name', JSON.stringify(m));
    await page.fill('[data-new-kid=name]', '   ');
    await page.click('[data-new-kid=done]');
    m = await page.evaluate(() => ({ msg: document.querySelector('[data-new-kid=msg]').textContent, n: LT.profiles.count() }));
    add('nur Leerzeichen zählt nicht als Name', /Namen/.test(m.msg) && m.n === 1, JSON.stringify(m));
    await page.fill('[data-new-kid=name]', 'Ben');
    await page.click('[data-new-kid=done]');
    m = await page.evaluate(() => ({ msg: document.querySelector('[data-new-kid=msg]').textContent, n: LT.profiles.count(), screen: LT.app.screen }));
    add('Name, aber kein Alter: Hinweis „Bitte das Alter auswählen“ (Alter ist Pflicht), nichts angelegt', /Alter/.test(m.msg) && m.n === 1 && m.screen === 'newkid', JSON.stringify(m));
    await page.click('[data-age="7"]');
    const pre = await page.evaluate(() => ({ on: Array.from(document.querySelectorAll('.nk-age.on')).map((b) => b.textContent).join(), note: document.querySelector('[data-new-kid=preset]').textContent, msg: document.querySelector('[data-new-kid=msg]').textContent }));
    add('Alter gewählt: genau ein Knopf aktiv, die Voreinstellung steht in Worten (Klasse 1, Pause 20, Limit 30), Fehlertext weg', pre.on === '7' && /Klasse 1/.test(pre.note) && /20 Minuten/.test(pre.note) && /30 Minuten/.test(pre.note) && !pre.msg, JSON.stringify(pre));
    await page.context().close();
  }

  /* ---------- Anlage startet das Kind sofort (Wechsel + Neuladen), keine Zusatzfrage ---------- */
  {
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), reise: { done: { s1: 1 }, chests: {}, intros: {}, tries: {} }, profiles: reg1() }, query: PICK });
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    await solveGate(page);
    await page.waitForSelector('.newkid');
    await page.fill('[data-new-kid=name]', 'Ben');
    await page.click('.nk-avatars [data-avatar="🐯"]');
    await page.click('[data-age="7"]');
    await page.evaluate(() => { window.__before = 1; });
    await page.click('[data-new-kid=done]');
    const askShown = await page.evaluate(() => !!document.querySelector('.overlay.ask'));
    await reloadedApp(page);
    const r = await page.evaluate(() => {
      const e = LT.profiles.list().find((x) => x.name === 'Ben');
      const s = LT.progress.settings();
      return { screen: LT.app.screen, active: LT.profiles.activeId(), isBen: e && e.id === LT.profiles.activeId(), e, name: LT.progress.profile.name, stage: s.stage, brk: s.breakMinutes, lim: s.dailyLimit, n: LT.profiles.count(), picker: LT.profiles.needPicker(), hints: LT.profiles.hints().length, stars: LT.progress.profile.stars, chip: !!document.querySelector('.kid-chip') };
    });
    add('„Fertig“: legt das Kind (Tier, Name, Alter) an und startet es sofort (Neuladen, dann Weltkarte), ohne Zusatzfrage „Jetzt wechseln?“', !askShown && r.screen === 'home' && r.isBen && r.e.avatar === '🐯' && r.e.age === 7 && r.name === 'Ben' && r.n === 2 && !r.picker && r.stars === 0 && r.chip, JSON.stringify(r));
    add('Alter 7 → Lernstufe Klasse 1, Pause nach 20, Tageslimit 30 (Startvoreinstellung), kein Hinweis „prüfen“ (Werte aus dem Alter abgeleitet)', r.stage === 'klasse1' && r.brk === 20 && r.lim === 30 && r.hints === 0, JSON.stringify(r));
    const mia = await page.evaluate(() => ({ p: LT.store.getFor('p1', 'profile', null), reise: LT.store.getFor('p1', 'reise', null), reg: LT.profiles.get('p1') }));
    add('das bisherige Kind bleibt unverändert (Sterne, Reise, Name, Einstellungen)', mia.p.stars === 5 && mia.p.name === 'Mia' && mia.reise.done.s1 === 1 && mia.reg.name === 'Mia' && !mia.reg.age && (mia.p.settings || {}).stage !== 'klasse1', JSON.stringify(mia));
    await page.context().close();
  }
  {
    // zweimal schnell „Fertig“ → genau ein Kind
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, query: PICK });
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    await solveGate(page);
    await page.waitForSelector('.newkid');
    await page.fill('[data-new-kid=name]', 'Ben');
    await page.click('[data-age="5"]');
    await page.evaluate(() => { window.__before = 1; const b = document.querySelector('[data-new-kid=done]'); b.click(); b.click(); b.click(); });
    await reloadedApp(page);
    const n = await page.evaluate(() => LT.profiles.count());
    add('mehrfaches schnelles „Fertig“ legt nur ein Kind an', n === 2, String(n));
    await page.context().close();
  }

  /* ---------- Alter → Startvoreinstellungen (Tabelle) ---------- */
  {
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, picked: true });
    const r = await page.evaluate(() => {
      const Pr = LT.profiles, S = LT.store, P = LT.progress;
      const o = { table: {}, def: null, none: null, bad: [], ages: Pr.AGES.join() };
      for (let a = 3; a <= 10; a++) {
        const e = Pr.create('K' + a, Pr.AVATARS[a], a);
        S.useProfile(e.id);
        const pr = P.load();
        o.table[a] = [pr.settings.stage, pr.settings.breakMinutes, pr.settings.dailyLimit, e.age, Pr.hints().some((h) => h.id === e.id), pr.settings.showText, pr.settings.demoFirst];
        S.removeProfile(e.id);
        S.useProfile('p1');
        Pr.remove(e.id);
      }
      const e = Pr.create('Ohne', '🐼');
      S.useProfile(e.id);
      const pr = P.load();
      o.def = [pr.settings.stage, pr.settings.breakMinutes, pr.settings.dailyLimit, Pr.hints().some((h) => h.id === e.id), e.age === undefined];
      S.removeProfile(e.id); S.useProfile('p1'); Pr.remove(e.id);
      o.none = [Pr.presetFor(0), Pr.presetFor(2), Pr.presetFor(11), Pr.presetFor('x'), Pr.presetFor(null)].map((x) => x === null).join();
      o.rounded = Pr.presetFor('7').stage;
      P.load();
      return o;
    });
    const ok = Object.keys(TABLE).every((a) => { const t = r.table[a]; const x = TABLE[a]; return t && t[0] === x[0] && t[1] === x[1] && t[2] === x[2] && t[3] === Number(a) && t[4] === false && t[5] === false && t[6] === true; });
    add('Altersabbildung (Tabelle 3–10): Lernstufe, Bewegungspause, Tageslimit stimmen für jedes Alter; kein Hinweis „prüfen“; Nichtleser-Vorgaben (kein Text) und Vormachen bleiben', ok && r.ages === '3,4,5,6,7,8,9,10', JSON.stringify(r.table));
    add('Altersabbildung: Alter 3–6 Vorschule (6 = letztes Vorschuljahr, Reise Teil 1), ab 7 Klasse 1; jünger = kürzer (Pause und Limit nie kürzer bei Älteren)', [3, 4, 5, 6].every((a) => TABLE[a][0] === 'vorschule') && [7, 8, 9, 10].every((a) => TABLE[a][0] === 'klasse1') && Object.keys(TABLE).every((a, i, arr) => i === 0 || (TABLE[a][1] >= TABLE[arr[i - 1]][1] && TABLE[a][2] >= TABLE[arr[i - 1]][2])), '');
    add('ohne Alter: Vorgaben wie bisher (Vorschule, Pause 20, kein Limit) und der Hinweis „Lernstufe/Tageslimit prüfen“ bleibt', r.def[0] === 'vorschule' && r.def[1] === 20 && r.def[2] === 0 && r.def[3] === true && r.def[4] === true, JSON.stringify(r.def));
    add('ungültiges Alter (0, 2, 11, Text, leer) liefert keine Voreinstellung; „7“ als Text zählt als 7', r.none === 'true,true,true,true,true' && r.rounded === 'klasse1', JSON.stringify(r));
    await page.context().close();
  }
  {
    // Klasse 1 aus dem Alter: Reise Teil 2 ist freigeschaltet (Startklar), Alter 6 bleibt bei Teil 1
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, picked: true });
    const r = await page.evaluate(() => {
      const Pr = LT.profiles, S = LT.store, P = LT.progress, o = {};
      [6, 7].forEach((a) => {
        const e = Pr.create('K' + a, Pr.AVATARS[a % 6 + 1], a);
        S.useProfile(e.id);
        P.load();
        o[a] = { school: LT.reise.schoolUnlocked(), j: LT.reise.defaultJourney ? LT.reise.defaultJourney() : '' };
        S.removeProfile(e.id); S.useProfile('p1'); Pr.remove(e.id);
      });
      P.load();
      return o;
    });
    add('Alter 6 bleibt bei Flos Reise Teil 1 (Schule noch zu), Alter 7 öffnet Teil 2 („Startklar“) über Klasse 1', r[6].school === false && r[7].school === true && r[6].j !== r[7].j, JSON.stringify(r));
    await page.context().close();
  }
  {
    // Elternbereich: Alter ansehen und ändern (Einstellungen bleiben unverändert), Alter beim Hinzufügen
    const page = await watched({ local: { profile: kid(10, { name: 'Mia' }), profiles: reg1() }, picked: true });
    await page.evaluate(() => LT.app.showParents('settings'));
    const r0 = await page.evaluate(() => { const s = document.querySelector('[data-kid-age="p1"]'); return { ph: s.options[0].textContent, val: s.value, n: s.options.length }; });
    add('Karte „Kinder“: Alter-Auswahl je Kind; bei Bestandsprofil leer („Alter?“), nichts wird geraten', r0.ph === 'Alter?' && r0.val === '' && r0.n === 9, JSON.stringify(r0));
    await page.selectOption('[data-kid-age="p1"]', '8');
    await page.waitForTimeout(100);
    const r1 = await page.evaluate(() => ({ age: LT.profiles.get('p1').age, stage: LT.progress.settings().stage, lim: LT.progress.settings().dailyLimit, brk: LT.progress.settings().breakMinutes, stored: JSON.parse(localStorage.getItem('lernwelt-test.profiles')).list[0].age }));
    add('Alter im Elternbereich ändern: wird im Registry-Eintrag gespeichert, Lernstufe/Limit/Pause bleiben unverändert (Eltern-Hand)', r1.age === 8 && r1.stored === 8 && r1.stage === 'vorschule' && r1.lim === 0 && r1.brk === 20, JSON.stringify(r1));
    // Hinzufügen mit Alter: kein Hinweis „prüfen“
    await page.fill('[data-kid-new=name]', 'Ben');
    await page.selectOption('[data-kid-new=age]', '5');
    await page.click('[data-kid-new=add]');
    await page.waitForSelector('.overlay.ask');
    const ask = await page.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    await page.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Später').click());
    await page.waitForTimeout(150);
    const r2 = await page.evaluate(() => ({ age: LT.profiles.list()[1].age, hint: !!document.querySelector('[data-kid-hint]'), sel: document.querySelector('[data-kid-age="' + LT.profiles.list()[1].id + '"]').value }));
    add('Kind im Elternbereich mit Alter hinzufügen: Alter gespeichert, Hinweis „prüfen“ entfällt, die Rückfrage nennt die Voreinstellung', r2.age === 5 && !r2.hint && r2.sel === '5' && /Klasse|Vorschule/.test(ask) && /15 Minuten/.test(ask) && /30 Minuten/.test(ask), JSON.stringify(r2) + ask);
    await page.context().close();
  }

  /* ---------- Erststart: Formular statt Auswahl, ohne Schranke ---------- */
  {
    const page = await watched({ query: PICK });
    const r = await page.evaluate(() => ({ screen: LT.app.screen, mode: LT.profiles.startMode(), first: LT.profiles.firstRun(), gate: !!document.querySelector('.overlay.gate'), later: !!document.querySelector('[data-new-kid=later]'), title: document.querySelector('.newkid h1').textContent, who: !!document.querySelector('.who-card'), stored: LT.profiles.isStored(), taken: document.querySelectorAll('.kid-avatar-opt:disabled').length, on: (document.querySelector('.kid-avatar-opt.on') || {}).dataset.avatar }));
    add('Erststart (frische Installation, kein Name): sofort das Anlage-Formular, keine Eltern-Schranke, keine Auswahl, „Später“ vorhanden, alle 12 Tiere frei', r.screen === 'newkid' && r.mode === 'first' && r.first && !r.gate && r.later && r.title === 'Willkommen!' && !r.who && !r.stored && r.taken === 0 && r.on === '🦊', JSON.stringify(r));
    await page.fill('[data-new-kid=name]', 'Mia');
    await page.click('.nk-avatars [data-avatar="🐼"]');
    await page.click('[data-age="6"]');
    await page.evaluate(() => { window.__keep = 1; });
    await page.click('[data-new-kid=done]');
    await page.waitForTimeout(250);
    const d = await page.evaluate(() => ({ kept: window.__keep === 1, screen: LT.app.screen, active: LT.profiles.activeId(), e: LT.profiles.list()[0], n: LT.profiles.count(), name: LT.progress.profile.name, s: LT.progress.settings(), picker: LT.profiles.needPicker(), chip: !!document.querySelector('.kid-chip'), reg: JSON.parse(localStorage.getItem('lernwelt-test.profiles') || 'null') }));
    add('Erststart „Fertig“: das Standardprofil p1 bekommt Name, Tier, Alter – ohne Neuladen, direkt auf die Weltkarte (nur ein Kind: kein Chip)', d.kept && d.screen === 'home' && d.active === 'p1' && d.n === 1 && d.e.id === 'p1' && d.e.name === 'Mia' && d.e.avatar === '🐼' && d.e.age === 6 && d.name === 'Mia' && !d.picker && !d.chip && d.reg && d.reg.list[0].age === 6, JSON.stringify(d));
    add('Erststart mit Alter 6: Vorschule, Pause 15, Limit 30 sofort gesetzt', d.s.stage === 'vorschule' && d.s.breakMinutes === 15 && d.s.dailyLimit === 30, JSON.stringify(d.s));
    // der nächste Start (neue Sitzung): jetzt die Auswahl mit diesem Kind (Name steht in der Liste)
    await page.evaluate(() => { sessionStorage.clear(); window.name = ''; });
    await page.reload();
    await waitApp(page);
    const n = await page.evaluate(() => ({ screen: LT.app.screen, ids: Array.from(document.querySelectorAll('.who-card')).map((c) => c.dataset.profile || 'new').join(), name: (document.querySelector('.who-card .who-name') || {}).textContent, animal: (document.querySelector('.who-card .who-animal') || {}).textContent }));
    add('nächster Start nach dem Erststart: „Wer spielt?“ mit dem angelegten Kind (🐼 Mia) und „➕ Neu“', n.screen === 'who' && n.ids === 'p1,new' && n.name === 'Mia' && n.animal.trim() === '🐼', JSON.stringify(n));
    await page.context().close();
  }
  {
    // „Später“: unbenanntes Standardprofil p1 wie bisher (nichts gespeichert); erst nach dem Spielen gilt es als Bestand
    const page = await watched({ query: PICK });
    await page.evaluate(() => { window.__keep = 1; });
    await page.click('[data-new-kid=later]');
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => ({ kept: window.__keep === 1, screen: LT.app.screen, active: LT.profiles.activeId(), name: LT.progress.profile.name, stored: LT.profiles.isStored(), s: LT.progress.settings().stage + LT.progress.settings().dailyLimit }));
    add('Erststart „Später“: unbenanntes Standardprofil p1 spielt wie bisher (ohne Neuladen, nichts gespeichert, Einstellungen unverändert)', r.kept && r.screen === 'home' && r.active === 'p1' && !r.name && !r.stored && r.s === 'vorschule0', JSON.stringify(r));
    await page.evaluate(() => { sessionStorage.clear(); window.name = ''; });
    await page.reload();
    await waitApp(page);
    const again = await page.evaluate(() => LT.app.screen);
    add('nach „Später“ und noch nichts gespielt: der nächste Start zeigt das Formular wieder', again === 'newkid', again);
    await page.evaluate(() => { LT.progress.setStars(3); LT.progress.save(true); LT.store.flush && LT.store.flush(); sessionStorage.clear(); window.name = ''; });
    await page.reload();
    await waitApp(page);
    const played = await page.evaluate(() => ({ screen: LT.app.screen, cards: document.querySelectorAll('.who-card').length }));
    add('nach „Später“ und etwas gespielt: die Auswahl (unbenanntes Kind + Neu), kein Formular mehr', played.screen === 'who' && played.cards === 2, JSON.stringify(played));
    await page.context().close();
  }
  for (const [label, local] of [
    ['nur Name im Spielstand', { profile: kid(0, { name: 'Mia' }) }],
    ['nur Sterne', { profile: kid(209) }],
    ['nur Reise-Stand', { reise: { done: { s1: 1 }, chests: {}, intros: {}, tries: {} } }],
    ['Name in der Liste', { profiles: reg1() }],
  ]) {
    const page = await watched({ local, query: PICK });
    const r = await page.evaluate(() => ({ screen: LT.app.screen, first: LT.profiles.firstRun() }));
    add(`Bestandsnutzer (${label}): nie das Erststart-Formular, sondern die Auswahl`, r.screen === 'who' && !r.first, JSON.stringify(r));
    await page.context().close();
  }
  {
    // Erststart-Formular, während die Kinderliste aus dem Konto nachkommt (frisches Zweitgerät): wird zur Auswahl
    const page = await watched({ query: PICK });
    await page.evaluate(() => { LT.store.set('profiles', { v: 1, list: [{ id: 'p1', name: 'Mia', avatar: '🦊', created: 0, u: 5 }, { id: 'pk1', name: 'Ben', avatar: '🐻', created: 10, u: 10 }], tombs: {}, savedAt: 9 }); window.dispatchEvent(new CustomEvent('lt:profiles')); });
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ({ screen: LT.app.screen, cards: document.querySelectorAll('.who-card').length }));
    add('Erststart-Formular leer, Kinderliste kommt aus dem Konto: das Formular wird zur Auswahl (keine doppelten Kinder anlegen)', r.screen === 'who' && r.cards === 3, JSON.stringify(r));
    await page.context().close();
    const p2 = await watched({ query: PICK });
    await p2.fill('[data-new-kid=name]', 'Lena');
    await p2.evaluate(() => { LT.store.set('profiles', { v: 1, list: [{ id: 'p1', name: 'Mia', avatar: '🦊', created: 0, u: 5 }, { id: 'pk1', name: 'Ben', avatar: '🐻', created: 10, u: 10 }], tombs: {}, savedAt: 9 }); window.dispatchEvent(new CustomEvent('lt:profiles')); });
    await p2.waitForTimeout(150);
    add('Formular mit Eingabe bleibt stehen, auch wenn die Liste nachkommt (nichts geht verloren)', await p2.evaluate(() => LT.app.screen === 'newkid' && document.querySelector('[data-new-kid=name]').value === 'Lena'));
    await p2.context().close();
  }

  {
    // Auswahl offen, Kinderliste wächst aus dem Konto: die Auswahl baut sich neu auf (kein veralteter Stand)
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, query: PICK });
    await page.evaluate(() => { LT.store.set('profiles', { v: 1, list: [{ id: 'p1', name: 'Mia', avatar: '🦊', created: 0, u: 5 }, { id: 'pk1', name: 'Ben', avatar: '🐻', created: 10, u: 10 }], tombs: {}, savedAt: 9 }); window.dispatchEvent(new CustomEvent('lt:profiles')); });
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ({ screen: LT.app.screen, ids: Array.from(document.querySelectorAll('.who-card')).map((c) => c.dataset.profile || 'new').join() }));
    add('Auswahl offen und die Kinderliste wächst aus dem Konto: die Auswahl zeigt sofort alle Kinder', r.screen === 'who' && r.ids === 'p1,pk1,new', JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Gerät fest: Ausnahme, überspringt die Auswahl ---------- */
  {
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1(), profileDevice: 'p1' }, query: PICK });
    const r = await page.evaluate(() => ({ screen: LT.app.screen, mode: LT.profiles.startMode(), bound: LT.profiles.bound() }));
    add('Gerät fest (auch mit einem Kind, Standard aus): keine Auswahl, kein Formular, direkt die Weltkarte', r.screen === 'home' && r.mode === 'play' && r.bound === 'p1', JSON.stringify(r));
    await page.evaluate(() => LT.app.showParents('settings'));
    const t = await page.evaluate(() => document.querySelector('.kids-card').textContent);
    add('Elternbereich: Hinweis, dass „Gerät fest“ die Regel „beim Start immer fragen“ aufhebt', /Achtung/.test(t) && /immer fragen/.test(t) && /startet immer direkt/.test(t), t.slice(-420));
    await page.context().close();
    const p2 = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, picked: true });
    await p2.evaluate(() => LT.app.showParents('settings'));
    const def = await p2.evaluate(() => ({ val: document.querySelector('[data-bind]').value, text: document.querySelector('.kids-card').textContent, bound: LT.profiles.bound() }));
    add('Standard: Gerät nicht fest zugeordnet („Niemand“), der Text nennt „immer“ fragen', def.val === '' && def.bound === null && /bei jedem Start/.test(def.text) && /Ausnahme/.test(def.text), JSON.stringify(def).slice(0, 300));
    await p2.selectOption('[data-bind]', 'p1');
    await p2.waitForSelector('.overlay.ask');
    const ask = await p2.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent);
    await p2.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Festlegen').click());
    await p2.waitForTimeout(150);
    const b = await p2.evaluate(() => LT.profiles.bound());
    add('Gerät fest einschalten (bewusst, mit Rückfrage, die die „immer fragen“-Regel benennt)', b === 'p1' && /immer fragen/.test(ask), ask);
    await p2.context().close();
  }

  /* ---------- Konto-Registry mit Alter ---------- */
  {
    const r = await (async () => {
      const page = await watched({ picked: true });
      const o = await page.evaluate(() => {
        const Pr = LT.profiles;
        const e = (id, name, av, created, u, age) => Object.assign({ id, name, avatar: av, created, u }, age === undefined ? {} : { age });
        const norm = Pr.merge({ v: 1, list: [e('p1', 'Mia', '🦊', 0, 1, 6), e('pk1', 'Ben', '🐻', 5, 2, 99), e('pk2', 'Zoe', '🐼', 6, 2, 'x'), e('pk3', 'Max', '🐰', 7, 2, 4.4)], tombs: {} }, null);
        const a = { v: 1, list: [e('p1', 'Mia', '🦊', 0, 10, 6)], tombs: {} };
        const b = { v: 1, list: [e('p1', 'Mia', '🦊', 0, 20)], tombs: {} }; // neuere Änderung ohne Alter (ältere App)
        const m1 = Pr.merge(a, b).list[0];
        const c = { v: 1, list: [e('p1', 'Mia', '🦊', 0, 30, 8)], tombs: {} };
        const m2 = Pr.merge(a, c).list[0];
        const m3 = Pr.merge({ v: 1, list: [e('p1', 'Mia', '🦊', 0, 5)], tombs: {} }, { v: 1, list: [e('p1', '', '🦊', 0, 5, 9)], tombs: {} }).list[0];
        Pr.applyMerged(Pr.merge(a, null));
        return { ages: norm.list.map((x) => x.age === undefined ? '-' : x.age).join(), m1: m1.age, m2: m2.age, m3: m3.age, remote: Pr.toRemote().list[0].age, sigDiffers: Pr.sigOf(a) !== Pr.sigOf({ v: 1, list: [e('p1', 'Mia', '🦊', 0, 10)], tombs: {} }) };
      });
      await page.context().close();
      return o;
    })();
    add('Registry: gültiges Alter bleibt, ungültiges (99, Text) entfällt, 4.4 → 4; fehlendes Alter bleibt leer', r.ages === '6,-,-,4', JSON.stringify(r));
    add('Merge: die neuere Änderung gewinnt, ein bekanntes Alter geht nie verloren (neuere ohne Alter); neueres Alter ersetzt das ältere', r.m1 === 6 && r.m2 === 8 && r.m3 === 9 && r.sigDiffers, JSON.stringify(r));
    add('toRemote enthält das Alter (Konto-Dokument „profiles“)', r.remote === 6, JSON.stringify(r));
  }
  {
    // Ende-zu-Ende mit Stub-Konto: Alter im Konto-Dokument, zweites Gerät übernimmt Liste samt Alter
    const ctx = await env.newContext();
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.addInitScript(initScript, { seed: { 'data/users/u1/profiles': { v: 1, list: [{ id: 'p1', name: 'Mia', avatar: '🦊', created: 0, u: 1 }, { id: 'pk2', name: 'Ben', avatar: '🐻', created: 10, u: 10, age: 5 }], tombs: {}, savedAt: 10, device: 'x', writtenAt: 10 } }, local: { profile: profileWith(10, 1000, { name: 'Mia' }) }, picked: true });
    await page.goto(env.url('/index.html?test&cloud=stub'));
    await page.waitForFunction(() => window.LT && window.LT.cloud && ['ok', 'error', 'off', 'anon', 'behind'].includes(window.LT.cloud.status().phase), null, { timeout: 8000 });
    const known = await page.evaluate(() => LT.profiles.list().map((e) => e.id + ':' + (e.age || '-')).join());
    add('Konto-Liste mit Alter: ein frisches Gerät übernimmt das Alter von Kind 2 (Ben, 5) aus dem Konto', known === 'p1:-,pk2:5', known);
    await page.evaluate(() => { LT.profiles.setAge('p1', 7); LT.profiles.create('Zoe', '🐼', 9); return LT.cloud.syncProfiles(); });
    await page.waitForTimeout(300);
    const srv = await page.evaluate(() => (window.__srv['data/users/u1/profiles'] || {}).list.map((e) => e.id.slice(0, 2) + ':' + (e.age || '-')).join());
    add('Konto-Dokument „profiles“ enthält nach Änderung und Anlage die Alter (7, 5, 9)', srv === 'p1:7,pk:5,p:9' || /p1:7/.test(srv) && /pk:5/.test(srv) && /:9/.test(srv), srv);
    await ctx.close();
  }

  /* ---------- Layout und Tastatur ---------- */
  for (const [label, viewport] of [['Handy 390×780', { width: 390, height: 780 }], ['Handy klein 320×568', { width: 320, height: 568 }], ['quer 568×320', { width: 568, height: 320 }], ['quer 844×390', { width: 844, height: 390 }], ['Tablet 1024×768', { width: 1024, height: 768 }], ['Tablet hoch 768×1024', { width: 768, height: 1024 }]]) {
    const page = await watched({ viewport, query: PICK });
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      const box = (n) => { const b = n.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
      const root = document.querySelector('.who.newkid');
      const ctl = Array.from(document.querySelectorAll('.nk-age, .nk-avatars .kid-avatar-opt, .nk-btn, [data-new-kid=name]'));
      const bs = ctl.map(box);
      const o = {
        noHScroll: document.documentElement.scrollWidth <= window.innerWidth + 1,
        within: bs.every((b) => b.l >= -0.5 && b.r <= window.innerWidth + 0.5),
        minTouch: Math.round(Math.min(...ctl.filter((n) => n.matches('.nk-age, .kid-avatar-opt, .nk-btn')).map((n) => Math.min(n.getBoundingClientRect().width, n.getBoundingClientRect().height)))),
        fs: parseFloat(getComputedStyle(document.querySelector('[data-new-kid=name]')).fontSize),
        scrollable: root.scrollHeight > root.clientHeight + 1,
        headTop: Math.round(root.querySelector('.who-head').getBoundingClientRect().top),
      };
      root.scrollTop = root.scrollHeight;
      const done = document.querySelector('[data-new-kid=done]');
      const db = done.getBoundingClientRect();
      o.doneReach = db.bottom <= window.innerHeight + 1 && db.top >= 0 && done.contains(document.elementFromPoint(db.left + db.width / 2, db.top + db.height / 2));
      root.scrollTop = 0;
      o.headReach = root.querySelector('.who-head').getBoundingClientRect().top >= 0;
      // jeder Altersknopf erreichbar und tippbar
      o.agesReach = Array.from(document.querySelectorAll('.nk-age')).every((a) => { a.scrollIntoView({ block: 'center' }); const b = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); });
      return o;
    });
    add(`Formular ${label}: nichts ragt seitlich heraus, alle Knöpfe ≥ 56 px, Feld ≥ 16 px, „Fertig“ und Überschrift erreichbar, alle Altersknöpfe tippbar`, r.noHScroll && r.within && r.minTouch >= 56 && r.fs >= 16 && r.doneReach && r.headReach && r.agesReach, JSON.stringify(r));
    await page.context().close();
  }
  for (const [label, viewport, n] of [['Handy 390×780', { width: 390, height: 780 }, 1], ['Handy klein 320×568, 5 Kinder + Neu', { width: 320, height: 568 }, 5], ['quer 568×320, 5 Kinder + Neu', { width: 568, height: 320 }, 5], ['Tablet 1024×768', { width: 1024, height: 768 }, 2], ['Tablet hoch 768×1024, 5 Kinder + Neu', { width: 768, height: 1024 }, 5]]) {
    const list = Array.from({ length: n }, (_, i) => entry(i === 0 ? 'p1' : 'pk' + i, i === 0 ? 'Mia' : 'Kind' + i, AV[i], i * 10));
    const page = await watched({ viewport, local: { profile: kid(3, { name: 'Mia' }), profiles: registry(list) }, query: PICK });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.who-card'));
      const rects = cards.map((c) => c.getBoundingClientRect());
      const scr = document.querySelector('.who');
      const o = { n: cards.length, minW: Math.round(Math.min(...rects.map((b) => b.width))), minH: Math.round(Math.min(...rects.map((b) => b.height))), within: rects.every((b) => b.left >= 0 && b.right <= window.innerWidth + 1), noHScroll: document.documentElement.scrollWidth <= window.innerWidth + 1, same: new Set(rects.map((b) => Math.round(b.width) + 'x' + Math.round(b.height))).size <= 2 };
      o.allReach = cards.every((c) => { c.scrollIntoView({ block: 'center' }); const b = c.getBoundingClientRect(); return c.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); });
      scr.scrollTop = 0;
      o.headReach = document.querySelector('.who-head').getBoundingClientRect().top >= 0;
      o.newLast = cards[cards.length - 1].dataset.whoNew === '1';
      return o;
    });
    add(`Wer spielt? ${label}: ${n} Kind(er) + „➕ Neu“ gleich groß (≥ 96 px), alle erreichbar und tippbar, nichts ragt heraus`, r.n === n + 1 && r.minW >= 96 && r.minH >= 96 && r.within && r.noHScroll && r.allReach && r.headReach && r.newLast, JSON.stringify(r));
    await page.context().close();
  }
  {
    // Tastatur: Bildschirm halb verdeckt (niedriger Viewport): Feld und „Fertig“ bleiben erreichbar
    const page = await watched({ viewport: { width: 390, height: 780 }, query: PICK });
    await page.setViewportSize({ width: 390, height: 360 }); // wie bei offener Tastatur
    await page.click('[data-new-kid=name]');
    await page.waitForTimeout(700);
    const r = await page.evaluate(() => {
      const inp = document.querySelector('[data-new-kid=name]');
      const root = document.querySelector('.who.newkid');
      const b = inp.getBoundingClientRect();
      const o = { focused: document.activeElement === inp, kb: root.classList.contains('kb'), padBottom: parseFloat(getComputedStyle(root).paddingBottom), visible: b.top >= 0 && b.bottom <= window.innerHeight, fs: parseFloat(getComputedStyle(inp).fontSize) };
      root.scrollTop = root.scrollHeight;
      const d = document.querySelector('[data-new-kid=done]').getBoundingClientRect();
      o.doneReach = d.top >= 0 && d.bottom <= window.innerHeight + 1;
      return o;
    });
    add('Tastatur (Viewport verkleinert): das Namensfeld wird in den sichtbaren Bereich gerollt, Platz unten bleibt, „Fertig“ bleibt erreichbar, Schrift ≥ 16 px', r.focused && r.kb && r.padBottom > 100 && r.visible && r.doneReach && r.fs >= 16, JSON.stringify(r));
    await page.type('[data-new-kid=name]', 'Lena Sophie Maria Anna Extra Lang Name');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    const e = await page.evaluate(() => ({ len: document.querySelector('[data-new-kid=name]').value.length, focused: document.activeElement === document.querySelector('[data-new-kid=name]'), kb: document.querySelector('.who.newkid').classList.contains('kb') }));
    add('Name: höchstens 20 Zeichen, die Eingabetaste schließt die Tastatur (Feld verliert den Fokus)', e.len === 20 && !e.focused && !e.kb, JSON.stringify(e));
    await page.context().close();
  }

  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
