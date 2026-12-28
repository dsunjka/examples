/* ==========================================================================
   Start mit Profil: „Wer spielt?“ bei JEDEM Start (auch mit einem Kind), Kachel „➕ Neu“ hinter der
   Eltern-Schranke, Anlage-Formular (Tier, Name, Alter 3–12), Anlage startet das Kind sofort,
   Alter → Startvoreinstellungen (Tabelle), Erststart-Formular, Bestandsnutzer, „Gerät fest“,
   Konto-Liste mit Alter, Layout (Handy, quer, Tablet) und Tastatur.
   Testmodus: Auswahl nur bei mehreren Kindern (wie bisher) oder mit &picker=1.
   ========================================================================== */
const { res, kid, entry, registry, open, dump, viaReload } = require('./profiles-lib');
const { initScript, profileWith } = require('./cloud');
const teile = require('../lib/teile');

const AV = ['🦊', '🐻', '🐼', '🐰', '🐱', '🐶'];
const PICK = '&picker=1';
/** Erwartete Tabelle Alter → [Lernstufe, Pause nach, Tageslimit] (README „Mehrere Kinder“, Kopf von js/core/profiles.js). */
const TABLE = { 3: ['vorschule', 10, 15], 4: ['vorschule', 10, 20], 5: ['vorschule', 15, 30], 6: ['vorschule', 15, 30], 7: ['klasse1', 20, 30], 8: ['klasse1', 20, 45], 9: ['klasse4', 30, 45], 10: ['klasse4', 30, 45], 11: ['klasse4', 30, 45], 12: ['klasse4', 30, 45] };

/** Eltern-Schranke im Testmodus lösen (das Passwort steht als Tipphilfe im DOM, geprüft wird echt über das Formular). */
const solveGate = (page) => page.evaluate(async () => {
  const ov = document.querySelector('.overlay.gate');
  if (!ov) return false;
  ov.querySelector('.gate-input').value = ov.dataset.answer;
  ov.querySelector('.gate-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  return true;
});
const waitApp = (page) => page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
const reloadedApp = (page) => page.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 8000 });
const reg1 = (extra) => registry([Object.assign(entry('p1', 'Mia', '🦊', 0), extra || {})]);

const TEILE = { start: ['start'], erststart: ['erststart'], konto: ['konto'], rest: ['rest'], layout: ['layout'] };
module.exports = (teil) => async function profilesStart(env) {
  const gehoert = teile(TEILE, teil);
  const out = [];
  const add = (name, ok, reason) => out.push(res('Start & Anlage: ' + name, ok, reason));
  const errs = [];
  const watched = async (o) => { const p = await open(env, o); p.on('pageerror', (e) => errs.push(String(e))); return p; };

  /* ---------- Wer spielt? bei jedem Start, auch mit einem Kind ---------- */
  if (gehoert('start')) {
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
  if (gehoert('start')) {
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
  if (gehoert('start')) {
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
  if (gehoert('start')) {
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }) }, query: PICK });
    const noInput = await page.evaluate(() => !document.querySelector('.who input, .who textarea, .who select'));
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    const g = await page.evaluate(() => ({ screen: LT.app.screen, form: !!document.querySelector('.newkid'), count: LT.profiles.count() }));
    add('„➕ Neu“ öffnet zuerst die Eltern-Schranke; bis zur Lösung kein Formular, kein neues Profil; die Auswahl selbst hat keine Eingabefelder', noInput && g.screen === 'who' && !g.form && g.count === 1, JSON.stringify(g));
    // falsche Antwort lässt nicht durch
    await page.evaluate(() => { const ov = document.querySelector('.overlay.gate'); ov.querySelector('.gate-input').value = 'falsch'; ov.querySelector('.gate-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    add('falsche Antwort an der Schranke: kein Formular', await page.evaluate(() => !document.querySelector('.newkid') && LT.app.screen === 'who'));
    await page.click('.overlay.gate .actions .p-btn.light'); // Abbrechen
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
  if (gehoert('start')) {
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
    add('Formular: große Zahlenknöpfe 3 bis 12 (nichts vorgewählt, ≥ 56 px), Tier-Knöpfe ≥ 56 px', f.ages === '3,4,5,6,7,8,9,10,11,12' && f.pressed === 0 && f.minAge >= 56 && f.minAv >= 56, JSON.stringify(f));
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
  if (gehoert('start')) {
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), reise: { done: { s1: 1 }, chests: {}, intros: {}, tries: {} }, profiles: reg1() }, query: PICK });
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    await solveGate(page);
    await page.waitForSelector('.newkid');
    await page.fill('[data-new-kid=name]', 'Ben');
    await page.click('.nk-avatars [data-avatar="🐯"]');
    await page.click('[data-age="7"]');
    await page.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ });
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
  if (gehoert('start')) {
    // zweimal schnell „Fertig“ → genau ein Kind
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, query: PICK });
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    await solveGate(page);
    await page.waitForSelector('.newkid');
    await page.fill('[data-new-kid=name]', 'Ben');
    await page.click('[data-age="5"]');
    await page.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ const b = document.querySelector('[data-new-kid=done]'); b.click(); b.click(); b.click(); });
    await reloadedApp(page);
    const n = await page.evaluate(() => LT.profiles.count());
    add('mehrfaches schnelles „Fertig“ legt nur ein Kind an', n === 2, String(n));
    await page.context().close();
  }

  /* ---------- Alter → Startvoreinstellungen (Tabelle) ---------- */
  if (gehoert('start')) {
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, picked: true });
    const r = await page.evaluate(() => {
      const Pr = LT.profiles, S = LT.store, P = LT.progress;
      const o = { table: {}, def: null, none: null, bad: [], ages: Pr.AGES.join() };
      for (let a = 3; a <= 12; a++) {
        const e = Pr.create('K' + a, Pr.AVATARS[a % Pr.AVATARS.length], a);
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
      o.none = [Pr.presetFor(0), Pr.presetFor(2), Pr.presetFor(13), Pr.presetFor('x'), Pr.presetFor(null)].map((x) => x === null).join();
      o.rounded = Pr.presetFor('7').stage;
      P.load();
      return o;
    });
    const ok = Object.keys(TABLE).every((a) => { const t = r.table[a]; const x = TABLE[a]; return t && t[0] === x[0] && t[1] === x[1] && t[2] === x[2] && t[3] === Number(a) && t[4] === false && t[5] === (x[0] === 'klasse4') && t[6] === (x[0] !== 'klasse4'); });
    add('Altersabbildung (Tabelle 3–12): Lernstufe, Bewegungspause, Tageslimit stimmen für jedes Alter; kein Hinweis „prüfen“; Nichtleser-Vorgaben (kein Text, Vormachen an) bis 8, Lesekind (Text sichtbar, kein Vormachen) ab 9', ok && r.ages === '3,4,5,6,7,8,9,10,11,12', JSON.stringify(r.table));
    add('Altersabbildung: Alter 3–6 Vorschule (6 = letztes Vorschuljahr, Reise Teil 1), 7–8 Klasse 1, ab 9 Klasse 4; jünger = kürzer (Pause und Limit nie kürzer bei Älteren)', [3, 4, 5, 6].every((a) => TABLE[a][0] === 'vorschule') && [7, 8].every((a) => TABLE[a][0] === 'klasse1') && [9, 10, 11, 12].every((a) => TABLE[a][0] === 'klasse4') && Object.keys(TABLE).every((a, i, arr) => i === 0 || (TABLE[a][1] >= TABLE[arr[i - 1]][1] && TABLE[a][2] >= TABLE[arr[i - 1]][2])), '');
    add('ohne Alter: Vorgaben wie bisher (Vorschule, Pause 20, kein Limit) und der Hinweis „Lernstufe/Tageslimit prüfen“ bleibt', r.def[0] === 'vorschule' && r.def[1] === 20 && r.def[2] === 0 && r.def[3] === true && r.def[4] === true, JSON.stringify(r.def));
    add('ungültiges Alter (0, 2, 11, Text, leer) liefert keine Voreinstellung; „7“ als Text zählt als 7', r.none === 'true,true,true,true,true' && r.rounded === 'klasse1', JSON.stringify(r));
    await page.context().close();
  }
  if (gehoert('start')) {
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
  if (gehoert('start')) {
    // Elternbereich: Alter ansehen und ändern (Einstellungen bleiben unverändert), Alter beim Hinzufügen
    const page = await watched({ local: { profile: kid(10, { name: 'Mia' }), profiles: reg1() }, picked: true });
    await page.evaluate(() => LT.app.showParents('settings'));
    const r0 = await page.evaluate(() => { const s = document.querySelector('[data-kid-age="p1"]'); return { ph: s.options[0].textContent, val: s.value, n: s.options.length }; });
    add('Karte „Kinder“: Alter-Auswahl je Kind; bei Bestandsprofil leer („Alter?“), nichts wird geraten', r0.ph === 'Alter?' && r0.val === '' && r0.n === 11, JSON.stringify(r0));
    await page.selectOption('[data-kid-age="p1"]', '8');
    // Vorschule mit 8 Jahren: die App fragt, ob die Lernstufe mitgehen soll; „So lassen“ ändert nichts
    await page.waitForSelector('.overlay.stufe-frage');
    const frage = await page.evaluate(() => document.querySelector('.stufe-frage .ask-text').textContent);
    await page.click('.stufe-frage [data-stufe=lassen]');
    await page.waitForTimeout(100);
    const r1 = await page.evaluate(() => ({ age: LT.profiles.get('p1').age, stage: LT.progress.settings().stage, lim: LT.progress.settings().dailyLimit, brk: LT.progress.settings().breakMinutes, stored: JSON.parse(localStorage.getItem('lernwelt-test.profiles')).list[0].age }));
    add('Alter im Elternbereich ändern: wird im Registry-Eintrag gespeichert, Lernstufe/Limit/Pause bleiben nach „So lassen“ unverändert (Eltern-Hand)', frage === 'Mia ist 8, spielt aber auf Lernstufe Vorschule und bekommt deshalb Kita-Aufgaben.' && r1.age === 8 && r1.stored === 8 && r1.stage === 'vorschule' && r1.lim === 0 && r1.brk === 20, JSON.stringify(r1) + frage);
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
  if (gehoert('erststart')) {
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
  if (gehoert('erststart')) {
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
  if (gehoert('erststart')) for (const [label, local] of [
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
  if (gehoert('erststart')) {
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

  if (gehoert('erststart')) {
    // Auswahl offen, Kinderliste wächst aus dem Konto: die Auswahl baut sich neu auf (kein veralteter Stand)
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, query: PICK });
    await page.evaluate(() => { LT.store.set('profiles', { v: 1, list: [{ id: 'p1', name: 'Mia', avatar: '🦊', created: 0, u: 5 }, { id: 'pk1', name: 'Ben', avatar: '🐻', created: 10, u: 10 }], tombs: {}, savedAt: 9 }); window.dispatchEvent(new CustomEvent('lt:profiles')); });
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ({ screen: LT.app.screen, ids: Array.from(document.querySelectorAll('.who-card')).map((c) => c.dataset.profile || 'new').join() }));
    add('Auswahl offen und die Kinderliste wächst aus dem Konto: die Auswahl zeigt sofort alle Kinder', r.screen === 'who' && r.ids === 'p1,pk1,new', JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Gerät fest: Ausnahme, überspringt die Auswahl ---------- */
  if (gehoert('erststart')) {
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
  if (gehoert('erststart')) {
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
  if (gehoert('erststart')) {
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

  /* ---------- Erststart mit Konto: erst die Konto-Lesung abwarten, p1 nie blind füllen ---------- */
  if (gehoert('konto')) {
    const reg = (list) => ({ v: 1, list, tombs: {}, savedAt: 50, device: 'x', writtenAt: 50 });
    const anna = { id: 'p1', name: 'Anna', avatar: '🦊', created: 0, u: 100, age: 8 };
    const ben = { id: 'pk2', name: 'Ben', avatar: '🐻', created: 10, u: 10, age: 5 };
    // Konto mit Kinderliste UND Spielstand von Anna (180 Sterne, wie im Befund 150–209): von einem „alten Gerät“ wirklich ins Stub geschrieben
    const seedAcc = async () => {
      const ctx = await env.newContext();
      const a = await ctx.newPage();
      a.on('pageerror', (e) => errs.push(String(e)));
      await a.addInitScript(initScript, { seed: {}, picked: true, cfg: { timeoutMs: 15000 }, local: { profile: profileWith(180, 5000, { name: 'Anna' }), profiles: reg([anna, ben]) } });
      await a.goto(env.url('/index.html?test&cloud=stub'));
      await a.waitForFunction(() => window.__srv && !!window.__srv['data/users/u1/state'] && !!window.__srv['data/users/u1/profiles'], null, { timeout: 12000 });
      await a.waitForTimeout(300);
      const srv = await a.evaluate(() => window.__srv);
      await ctx.close();
      return srv;
    };
    /** Frisches Gerät mit Stub-Konto; init.waitMs = Wartezeit am Titelbild, init.stub = Stub-Optionen. */
    const fresh = async (init) => {
      const ctx = await env.newContext();
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(String(e)));
      await page.addInitScript((w) => { window.LT = window.LT || {}; window.LT.config = Object.assign(window.LT.config || {}, { profilesWaitMs: w }); window.__sawForm = false; new MutationObserver(() => { if (document.querySelector('.newkid')) window.__sawForm = true; if (!window.__warte && document.querySelector('[data-who-wait]')) window.__warte = { wait: true, form: window.__sawForm, state: LT.profiles.accountState(), screen: LT.app.screen }; }).observe(document, { childList: true, subtree: true }); }, init.waitMs);
      await page.addInitScript(initScript, { seed: init.seed || {}, stub: init.stub || {}, cfg: Object.assign({ timeoutMs: 15000 }, init.cfg || {}), local: init.local });
      if (init.persist) {
        // Neuladen (Import) darf den Stub-Server nicht zurücksetzen: Stand in den Seitenspeicher spiegeln; je Seitenlauf zählen und merken, ob je eine Kachel zu sehen war
        await page.addInitScript(() => {
          try { const x = localStorage.getItem('__stubsrv'); if (x) window.__srv = JSON.parse(x); } catch (e) { /* egal */ }
          setInterval(() => { try { localStorage.setItem('__stubsrv', JSON.stringify(window.__srv)); } catch (e) { /* egal */ } }, 40);
          let n = 1;
          try { n = Number(sessionStorage.getItem('__load') || 0) + 1; sessionStorage.setItem('__load', String(n)); } catch (e) { /* egal */ }
          new MutationObserver(() => { if (document.querySelector('.who-card')) { try { sessionStorage.setItem('__cards' + n, '1'); } catch (e) { /* egal */ } } }).observe(document, { childList: true, subtree: true });
        });
      }
      await page.goto(env.url('/index.html?test&cloud=stub&picker=1' + (init.query || '')));
      await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
      return page;
    };
    // 1) Konto mit Kindern, langsame Antworten, lange Wartezeit: Wartebildschirm, nie das Formular; danach die Auswahl mit Anna und Ben
    {
      const page = await fresh({ seed: await seedAcc(), stub: { latency: 1500 }, waitMs: 20000 });
      // im Browser festgehalten, als der Wartebildschirm erschien (im Zeitraffer ist er vorbei, bis Node fragt)
      const w = await page.waitForFunction(() => window.__warte, null, { timeout: 12000 }).then((h) => h.jsonValue(), () => ({}));
      add('Erststart mit Konto: solange die erste Konto-Lesung läuft, erscheint ein Wartebildschirm statt des Formulars', w.wait && !w.form && w.state === 'pending', JSON.stringify(w));
      await page.waitForSelector('.who-card', { timeout: 12000 });
      await page.waitForFunction(() => LT.profiles.accountState() === 'read', null, { timeout: 25000 });
      const r = await page.evaluate(() => ({ sawForm: window.__sawForm, ids: Array.from(document.querySelectorAll('.who-card')).map((c) => c.dataset.profile || 'new').join(), names: Array.from(document.querySelectorAll('.who-name')).map((n) => n.textContent).join(), state: LT.profiles.accountState(), list: LT.profiles.list().map((e) => e.id + ':' + e.name).join(), wait: !!document.querySelector('[data-who-wait]') }));
      add('Zweitgerät, Konto hat Kinder: nach der Lesung die Auswahl (Anna, Ben, Neu) – das Formular war nie zu sehen, nichts überschrieben', !r.sawForm && !r.wait && r.ids === 'p1,pk2,new' && /Anna/.test(r.names) && /Ben/.test(r.names) && r.list === 'p1:Anna,pk2:Ben' && r.state === 'read', JSON.stringify(r));
      await page.waitForTimeout(600);
      const srv = await page.evaluate(() => window.__srv['data/users/u1/profiles'].list.map((e) => e.id + ':' + e.name + ':' + (e.age || '-')).join());
      add('… und die Kinderliste im Konto bleibt unverändert (p1 = Anna, Alter 8)', srv === 'p1:Anna:8,pk2:Ben:5', srv);
      await page.context().close();
    }
    // 2) Zeitlimit: Formular erscheint trotz offener Lesung; „Fertig“ füllt p1 NICHT, sondern legt ein neues Kind mit eigener Id an
    {
      const page = await fresh({ seed: await seedAcc(), stub: { latency: 2000 }, waitMs: 250 });
      await page.waitForSelector('.newkid', { timeout: 5000 });
      const f = await page.evaluate(() => ({ state: LT.profiles.accountState(), fill: LT.profiles.canFillFirst(), first: LT.profiles.firstRun() }));
      add('Zeitlimit am Wartebildschirm: das Formular erscheint trotzdem, aber p1 darf noch nicht gefüllt werden (Lesung offen)', f.state === 'pending' && f.first && !f.fill, JSON.stringify(f));
      await page.fill('[data-new-kid=name]', 'Zoe');
      await page.click('.nk-avatars [data-avatar="🐼"]');
      await page.click('[data-age="6"]');
      await page.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ });
      await page.click('[data-new-kid=done]');
      await page.waitForFunction(() => !window.__before && window.LT && window.LT.profiles && window.LT.profiles.accountState() === 'read', null, { timeout: 45000 }); // nach dem Neuladen: Konto-Lesung der neuen Sitzung
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => ({ list: LT.profiles.list().map((e) => e.id.slice(0, 2) + ':' + e.name + ':' + e.avatar).join(), active: LT.profiles.activeId(), name: LT.progress.profile.name, stars: LT.progress.profile.stars, srv: ((window.__srv['data/users/u1/profiles'] || {}).list || []).map((e) => e.id.slice(0, 2) + ':' + e.name).join() }));
      add('„Fertig“ bei offener Konto-Lesung: neues Kind Zoe mit eigener Id (nicht p1), Anna und Ben bleiben, Zoe spielt', /p1:Anna/.test(r.list) && /pk:Ben/.test(r.list) && /:Zoe:🐼/.test(r.list) && r.active !== 'p1' && r.name === 'Zoe' && r.stars === 0, JSON.stringify(r));
      add('… und im Konto bleibt p1 = Anna (die Identität des vorhandenen Kindes wird nicht überschrieben)', /^p1:Anna/.test(r.srv) && /pk:Ben/.test(r.srv), r.srv);
      await page.context().close();
    }
    // 3) Konto erreichbar, aber leer: nach der Lesung das Formular; „Fertig“ füllt p1 (wie ohne Konto) und schreibt die Liste ins Konto
    {
      const page = await fresh({ seed: {}, stub: { latency: 200 }, waitMs: 20000 });
      await page.waitForSelector('.newkid', { timeout: 8000 });
      const f = await page.evaluate(() => ({ state: LT.profiles.accountState(), fill: LT.profiles.canFillFirst(), later: !!document.querySelector('[data-new-kid=later]') }));
      add('Konto erreichbar, aber leer: nach der Lesung erscheint das Erststart-Formular (mit „Später“), p1 darf gefüllt werden', f.state === 'read' && f.fill && f.later, JSON.stringify(f));
      await page.fill('[data-new-kid=name]', 'Mia');
      await page.click('[data-age="5"]');
      await page.evaluate(() => { window.__keep = 1; });
      await page.click('[data-new-kid=done]');
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => ({ kept: window.__keep === 1, screen: LT.app.screen, list: LT.profiles.list().map((e) => e.id + ':' + e.name).join(), active: LT.profiles.activeId() }));
      add('… „Fertig“ füllt dort p1 (ohne Neuladen, direkt die Weltkarte)', r.kept && r.screen === 'home' && r.list === 'p1:Mia' && r.active === 'p1', JSON.stringify(r));
      await page.context().close();
    }
    // 4) Konto nicht lesbar (Fehler): Formular nach dem Fehlschlag, p1 wird nicht gefüllt; „Später“ geht wie immer
    {
      const page = await fresh({ seed: await seedAcc(), stub: { failRead: true }, waitMs: 20000 });
      await page.waitForSelector('.newkid', { timeout: 10000 });
      const f = await page.evaluate(() => ({ state: LT.profiles.accountState(), fill: LT.profiles.canFillFirst() }));
      add('Konto nicht lesbar: Formular nach dem Fehlschlag (kein endloses Warten), p1 bleibt geschützt', f.state === 'failed' && !f.fill, JSON.stringify(f));
      await page.click('[data-new-kid=later]');
      await page.waitForTimeout(200);
      const r = await page.evaluate(() => ({ screen: LT.app.screen, name: LT.progress.profile.name, active: LT.profiles.activeId() }));
      add('… „Später“ funktioniert unverändert (unbenanntes p1 spielt)', r.screen === 'home' && !r.name && r.active === 'p1', JSON.stringify(r));
      await page.context().close();
    }
    // 5) ohne Konto (kein window.claude): kein Wartebildschirm, p1 füllbar
    {
      const page = await watched({ query: PICK });
      const r = await page.evaluate(() => ({ state: LT.profiles.accountState(), fill: LT.profiles.canFillFirst(), wait: !!document.querySelector('[data-who-wait]'), form: !!document.querySelector('.newkid') }));
      add('ohne Konto: kein Wartebildschirm, sofort das Formular, p1 füllbar (unverändert)', r.state === 'none' && r.fill && !r.wait && r.form, JSON.stringify(r));
      await page.context().close();
    }

    // 6) Zweitgerät, zwei Kinder im Konto: Wartebildschirm, Auswahl, Tipp auf ein Kind – alles in EINEM Seitenlauf; jedes Kind bekommt seinen Stand
    for (const lat of [300, 1200]) for (const id of ['p1', 'pk2']) {
      const page = await fresh({ seed: await seedAcc(), stub: { latency: lat }, waitMs: 30000, cfg: { reload: true, timeoutMs: 15000 }, persist: true });
      const w = await page.evaluate(() => ({ wait: !!document.querySelector('[data-who-wait]'), cards: document.querySelectorAll('.who-card').length })); // langsame Prüfumgebung: die Auswahl kann schon stehen
      await page.waitForSelector('.who-card', { timeout: 20000 });
      const vor = await page.evaluate(() => ({ stars: LT.progress.profile.stars, reads: window.__log.filter((x) => /\/(pk2\.)?state$/.test(x.path)).length }));
      await page.click(`.who-card[data-profile="${id}"]`);
      await page.waitForFunction(() => LT.app.screen === 'home', null, { timeout: 30000 });
      const r = await page.evaluate(() => ({ load: sessionStorage.getItem('__load'), active: LT.profiles.activeId(), name: LT.progress.profile.name, stars: LT.progress.profile.stars, srvStars: (window.__srv['data/users/u1/state'] || {}).stars, srvList: window.__srv['data/users/u1/profiles'].list.map((e) => e.id + ':' + e.name).join() }));
      const soll = id === 'p1' ? ['Anna', 180] : ['Ben', 0];
      add(`Zweitgerät, ${lat} ms Latenz, Tipp auf ${soll[0]}: erst warten, dann Auswahl; bis zur Wahl wird kein Stand geladen; danach steht die Weltkarte gleich mit dem richtigen Stand (${soll[1]} Sterne), ohne Neuladen`, (w.wait !== w.cards > 0) && vor.stars === 0 && vor.reads === 0 && r.load === '1' && r.active === id && r.name === soll[0] && r.stars === soll[1] && r.srvStars === 180 && r.srvList === 'p1:Anna,pk2:Ben', JSON.stringify([w, vor, r]));
      await page.context().close();
    }
    // 6a) Wechsel mitten im Abgleich, viele Male in zufälligen Abständen: nie landet etwas beim falschen Kind (lokal und im Konto)
    for (const lat of [20, 250]) {
      const page = await fresh({ seed: {}, stub: { latency: lat }, waitMs: 3000, cfg: { reload: true, timeoutMs: 8000 }, persist: true, local: {
        profile: profileWith(100, 5000, { name: 'Anna' }), 'p:pk2:profile': profileWith(1000, 5000, { name: 'Ben' }),
        profiles: registry([entry('p1', 'Anna', '🦊', 0, 5), entry('pk2', 'Ben', '🐻', 10, 10)]) } });
      await page.waitForSelector('.who-card', { timeout: 20000 });
      await page.click('.who-card[data-profile="pk2"]');
      await page.waitForFunction(() => LT.app.screen === 'home', null, { timeout: 20000 });
      const r = await page.evaluate(async (l) => {
        const warte = (ms) => new Promise((x) => setTimeout(x, ms));
        const soll = { p1: 100, pk2: 1000 }, falsch = [];
        let seed = 7 + l;
        const zufall = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        const pruef = (wo) => Object.keys(window.__srv).forEach((k) => {
          const m = k.match(/u1\/(?:(pk2)\.)?(state|core\/d\/.+)$/);
          if (!m) return;
          const n = Number(window.__srv[k].stars != null ? window.__srv[k].stars : window.__srv[k].s);
          if (m[1] ? n < 1000 : n >= 1000) falsch.push(wo + ' ' + k + '=' + n);
        });
        for (let i = 0; i < 14; i++) {
          const id = LT.profiles.activeId();
          LT.progress.addStars(1); soll[id]++;
          await warte(zufall() * (l * 5 + 200));
          const p = LT.profiles.switchTo(id === 'p1' ? 'pk2' : 'p1', { cloudWaitMs: zufall() < 0.5 ? 0 : 400 });
          if (zufall() < 0.3) LT.profiles.switchTo(id); // Doppeltipp auf das andere Kind: zählt nicht
          await p;
          if (LT.progress.profile.name !== (LT.profiles.activeId() === 'p1' ? 'Anna' : 'Ben')) falsch.push('Name ' + i);
          pruef('Runde ' + i);
        }
        for (const id of ['p1', 'pk2']) { await LT.profiles.switchTo(id); for (let i = 0; i < 40 && LT.cloud.status().phase !== 'ok'; i++) await warte(200); await LT.cloud.saveNow(); await warte(l * 4 + 300); }
        pruef('Ende');
        const S = LT.store, st = (id) => (S.getFor(id, 'profile', {}) || {}).stars;
        return { falsch, soll, lokal: { p1: st('p1'), pk2: st('pk2') }, konto: { p1: (window.__srv['data/users/u1/state'] || {}).stars, pk2: (window.__srv['data/users/u1/pk2.state'] || {}).stars }, load: sessionStorage.getItem('__load'), overlap: window.__stub.overlap };
      }, lat);
      add(`14 Wechsel in zufälligen Abständen mitten im Abgleich (${lat} ms Latenz): jeder Stern bleibt bei seinem Kind, lokal und im Konto, ohne Neuladen`, !r.falsch.length && JSON.stringify(r.lokal) === JSON.stringify(r.soll) && JSON.stringify(r.konto) === JSON.stringify(r.soll) && r.load === '1' && !r.overlap, JSON.stringify(r));
      await page.context().close();
    }
    // 6b) Zeitlimit kürzer als die Lesung: erst das Formular, dann die Auswahl; ein sofortiger Tipp auf Ben endet nie als Anna
    {
      const page = await fresh({ seed: await seedAcc(), stub: { latency: 1500 }, waitMs: 300, cfg: { reload: true, timeoutMs: 15000 }, persist: true });
      await page.waitForSelector('.who-card', { timeout: 20000 }); // zuerst Formular (Liste fehlt), dann die Auswahl, sobald die Liste da ist
      await page.click('.who-card[data-profile="pk2"]');
      await page.waitForFunction(() => LT.app.screen === 'home', null, { timeout: 20000 });
      await page.waitForTimeout(6000);
      const r = await page.evaluate(() => ({ load: sessionStorage.getItem('__load'), picked: sessionStorage.getItem('lt-picked'), active: LT.profiles.activeId(), name: LT.progress.profile.name, stars: LT.progress.profile.stars, srvStars: (window.__srv['data/users/u1/state'] || {}).stars }));
      add('Auswahl gleich nach der Kinderliste (Zeitlimit kurz), sofort auf Ben getippt: Ben spielt mit eigenem Stand, Annas Konto-Stand bleibt', r.load === '1' && r.picked === '1' && r.active === 'pk2' && r.name === 'Ben' && r.stars === 0 && r.srvStars === 180, JSON.stringify(r));
      await page.context().close();
    }
    // 6b2) Tipp genau dann, wenn noch ein Neben-Abgleich läuft (App war kurz verborgen): der Start-Abgleich darf nicht verloren gehen
    for (const id of ['p1', 'pk2']) {
      const page = await fresh({ seed: await seedAcc(), stub: { latency: 400 }, waitMs: 6000, cfg: { reload: true, timeoutMs: 15000 }, persist: true });
      await page.waitForSelector('.who-card', { timeout: 20000 });
      await page.waitForFunction(() => LT.cloud.status().phase === 'ok', null, { timeout: 15000 });
      await page.evaluate((k) => { LT.cloud.syncNow ? LT.cloud.syncNow() : LT.cloud.saveNow(); setTimeout(() => document.querySelector(`.who-card[data-profile="${k}"]`).click(), 60); window.__t = performance.now(); }, id);
      await page.waitForFunction(() => LT.app.screen === 'home', null, { timeout: 20000 });
      const r = await page.evaluate(() => ({ ms: Math.round(performance.now() - window.__t), stars: LT.progress.profile.stars, name: LT.progress.profile.name, state: LT.profiles.accountState() }));
      add(`Tipp auf ${id} während eines laufenden Abgleichs: der Stand kommt trotzdem sofort`, r.ms < 5500 && r.stars === (id === 'p1' ? 180 : 0) && r.name === (id === 'p1' ? 'Anna' : 'Ben') && r.state === 'read', JSON.stringify(r));
      await page.context().close();
    }
    // 6b3) Konto-Stand trifft ein, während auf der Karte ein Dialog offen ist: der Dialog bleibt, die Karte wird danach erneuert
    {
      const page = await watched({ local: { profile: kid(5, { name: 'Mia' }) } });
      const r = await page.evaluate(async () => {
        const warte = (ms) => new Promise((x) => setTimeout(x, ms));
        LT.app.showHome(); await warte(600);
        const karte = document.querySelector('#app > .screen');
        const ov = document.createElement('div'); ov.className = 'overlay'; document.body.appendChild(ov);
        LT.app.karteErneuern(); await warte(900);
        const offen = ov.isConnected && karte.isConnected;
        ov.remove(); await warte(900);
        return { offen, neu: !karte.isConnected && LT.app.screen === 'home' };
      });
      add('Weltkarte wird nie unter einem offenen Dialog neu aufgebaut, sondern danach', r.offen && r.neu, JSON.stringify(r));
      await page.context().close();
    }
    // 6d) Misslingt der Wechsel in der Seite, lädt sie neu – und dann spielt das gewählte Kind
    {
      const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), 'p:pk1:profile': kid(9, { name: 'Ben' }), profiles: registry([entry('p1', 'Mia', '🦊', 0), entry('pk1', 'Ben', '🐻', 10)]) }, picked: true });
      await page.evaluate(() => { window.__alt = 1; console.warn = () => {}; /* die Meldung ist hier gewollt */ LT.app.inselnBereit = () => Promise.reject(new Error('Probe')); LT.profiles.switchTo('pk1'); }).catch(() => {});
      await page.waitForFunction(() => !window.__alt && window.LT && LT.app && LT.app.screen === 'home', null, { timeout: 15000 });
      const r = await page.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars, mia: LT.store.getFor('p1', 'profile', {}).stars }));
      add('Notweg: schlägt der Wechsel fehl, lädt die Seite neu und das gewählte Kind spielt mit seinem Stand', r.active === 'pk1' && r.stars === 9 && r.mia === 5, JSON.stringify(r));
      await page.context().close();
    }
    // 6e) Beim Wechsel im Betrieb zurückgesetzt: Lernstufe, Aussehen, Reise-Stand und Zeit gehören zum neuen Kind
    {
      const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), reise: { done: { s1: 1 }, chests: {}, intros: {}, tries: {} }, 'p:pk1:profile': kid(9, { name: 'Ben', settings: { stage: 'klasse4', speechMode: 'tap', showText: true, sound: false } }), profiles: registry([entry('p1', 'Mia', '🦊', 0), entry('pk1', 'Ben', '🐻', 10)]) }, picked: true });
      const lies = () => page.evaluate(() => ({ stage: LT.progress.stage(), k4: document.body.classList.contains('stage-k4'), gross: document.body.classList.contains('schrift-gross'), tap: document.body.classList.contains('speech-tap'), ton: LT.sfx.enabled, reise: Object.keys((LT.store.get('reise', {}) || {}).done || {}).join(), stars: document.querySelector('.home') ? document.querySelector('.home .star-counter, .home .stars') && document.querySelector('.home .star-counter, .home .stars').textContent.trim() : null }));
      await page.evaluate(() => LT.profiles.switchTo('pk1'));
      const b = await lies();
      await page.evaluate(() => LT.profiles.switchTo('p1'));
      const m = await lies();
      add('Wechsel in der Seite: Lernstufe, Schrift, Vorlesen auf Tipp, Ton und Reise-Stand sind sofort die des neuen Kindes, hin und zurück', b.stage === 'klasse4' && b.k4 && !b.gross && b.tap && b.ton === false && b.reise === '' && m.stage === 'vorschule' && !m.k4 && m.gross && !m.tap && m.ton && m.reise === 's1', JSON.stringify([b, m]));
      await page.context().close();
    }
    // 6c) switchTo selbst: die Wahl steht schon vor dem Warten aufs Konto fest (kein Zustand, in dem sie bei einem Neuladen verloren geht)
    {
      const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: registry([entry('p1', 'Mia', '🦊', 0), entry('pk1', 'Ben', '🐻', 10)]) }, picked: true });
      const r = await page.evaluate(() => { LT.cloud = { available: () => true, saveNow: () => new Promise(() => {}) }; LT.profiles.switchTo('pk1', { reload: false, cloudWaitMs: 60000 }); return { active: LT.store.get('profileActive', null), last: LT.profiles.lastSwitch, mem: LT.profiles.activeId() }; });
      add('switchTo: profileActive und „gewählt“ stehen sofort fest, auch wenn das Konto noch nicht geantwortet hat (läuft im Hintergrund ein Import-Neuladen, gilt die Wahl)', r.active === 'pk1' && r.last === 'pk1' && r.mem === 'p1', JSON.stringify(r));
      await page.context().close();
    }
    // 7) Wartebildschirm: Lebenszeichen, Kontrast, Querformat
    for (const [label, viewport] of [['Handy 390×780', { width: 390, height: 780 }], ['Handy klein 320×568', { width: 320, height: 568 }], ['quer 568×320', { width: 568, height: 320 }]]) {
      const ctx = await env.newContext({ viewport });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(String(e)));
      await page.addInitScript((w) => { window.LT = window.LT || {}; window.LT.config = Object.assign(window.LT.config || {}, { profilesWaitMs: w }); }, 30000);
      await page.addInitScript(initScript, { seed: await seedAcc(), stub: { latency: 4000 }, cfg: { timeoutMs: 15000 } });
      await page.goto(env.url('/index.html?test&cloud=stub&picker=1'));
      await page.waitForSelector('[data-who-wait]');
      const r = await page.evaluate(() => {
        const card = document.querySelector('.who-waitcard');
        const h = card.querySelector('h1');
        const note = card.querySelector('.who-waitnote');
        const dot = card.querySelector('.wait-dots i');
        const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
        const L = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const cb = card.getBoundingClientRect();
        const cs = getComputedStyle(card);
        return { bg: cs.backgroundColor, hRatio: ratio(getComputedStyle(h).color, cs.backgroundColor), nRatio: ratio(getComputedStyle(note).color, cs.backgroundColor), anim: getComputedStyle(dot).animationName, inside: cb.left >= 0 && cb.right <= innerWidth && cb.top >= 0 && cb.bottom <= innerHeight, noHScroll: document.documentElement.scrollWidth <= innerWidth + 1, top: Math.round(cb.top), bottom: Math.round(cb.bottom), fs: parseFloat(getComputedStyle(note).fontSize) };
      });
      add(`Wartebildschirm ${label}: heller Kartengrund mit dunkler Schrift (Kontrast ≥ 7), hüpfende Punkte (Animation), Karte vollständig im Bild, nichts ragt heraus`, r.hRatio >= 7 && r.nRatio >= 7 && /wait-hop/.test(r.anim) && r.inside && r.noHScroll, JSON.stringify(r));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const rm = await page.evaluate(() => getComputedStyle(document.querySelector('.wait-dots i')).animationName);
      add(`Wartebildschirm ${label}: bei „Bewegung reduzieren“ keine Animation`, rm === 'none', rm);
      await ctx.close();
    }
  }

  /* ---------- Platzhalter-p1 („Geisterkind“): unbenannt, nie gespielt, neben anderen Kindern ---------- */
  if (gehoert('rest')) {
    const e = (id, name, av, created, u, extra) => Object.assign(entry(id, name, av, created, u), extra || {});
    const local = { profileActive: 'pk3', 'p:pk3:profile': kid(2, { name: 'Cleo' }), profiles: registry([e('p1', '', '🦊', 0, 0), e('pk3', 'Cleo', '🐼', 10, 10, { age: 5 })]) };
    const page = await watched({ local, query: PICK });
    const g = await page.evaluate(() => ({ screen: LT.app.screen, active: LT.profiles.activeId(), ids: Array.from(document.querySelectorAll('.who-card')).map((c) => c.dataset.profile || 'new').join(), names: Array.from(document.querySelectorAll('.who-name')).map((n) => n.textContent).join(), ghost: LT.profiles.isGhost('p1'), count: LT.profiles.count(), shown: LT.profiles.shownCount(), tombs: Object.keys(LT.profiles.raw().tombs).length, inRemote: LT.profiles.toRemote().list.map((x) => x.id).join() }));
    add('Platzhalter-p1 (unbenannt, nie gespielt, kein Alter) neben Cleo: nicht in „Wer spielt?“ (nur Cleo + Neu), aber kein Grabstein und weiter in der Registry (Konto-Kopie bleibt)', g.screen === 'who' && g.ids === 'pk3,new' && g.names === 'Cleo,Neu' && g.ghost && g.count === 2 && g.shown === 1 && g.tombs === 0 && g.inRemote === 'p1,pk3', JSON.stringify(g));
    // Das Konto liefert p1 als „Anna“ (neueres u): Aus dem Platzhalter wird das echte Kind, die Auswahl zeigt es sofort
    await page.evaluate(() => { const Pr = LT.profiles; Pr.applyMerged(Pr.merge(Pr.raw(), { v: 1, list: [{ id: 'p1', name: 'Anna', avatar: '🦊', created: 0, u: 100, age: 8 }], tombs: {}, savedAt: 100 })); window.dispatchEvent(new CustomEvent('lt:profiles')); });
    await page.waitForTimeout(150);
    const a = await page.evaluate(() => ({ ids: Array.from(document.querySelectorAll('.who-card')).map((c) => c.dataset.profile || 'new').join(), names: Array.from(document.querySelectorAll('.who-name')).map((n) => n.textContent).join(), ghost: LT.profiles.isGhost('p1'), list: LT.profiles.list().map((x) => x.id + ':' + x.name).join(), tombs: Object.keys(LT.profiles.raw().tombs).length }));
    add('… kommt p1 danach als „Anna“ aus dem Konto, erscheint Anna sofort in der Auswahl (kein Platzhalter mehr, kein Grabstein, p1 behält seine Id)', a.ids === 'p1,pk3,new' && a.names === 'Anna,Cleo,Neu' && !a.ghost && a.list === 'p1:Anna,pk3:Cleo' && a.tombs === 0, JSON.stringify(a));
    await page.context().close();
    // Elternbereich und Zählung: der Platzhalter ist dort sichtbar (nichts versteckt), aber kein Wechsel/Sichern; Löschen (Grabstein p1) nur nach gelesenem Konto; Obergrenze zählt ihn mit
    const p2 = await watched({ local: Object.assign({}, local, { profiles: registry([e('p1', '', '🦊', 0, 0), e('pk3', 'Cleo', '🐼', 10, 10, { age: 5 }), e('pk4', 'Ben', '🐻', 11), e('pk5', 'Zoe', '🐰', 12), e('pk6', 'Max', '🐱', 13), e('pk7', 'Lea', '🐶', 14)]) }), picked: true });
    await p2.evaluate(() => LT.app.showParents('settings'));
    const q = await p2.evaluate(() => { const row = document.querySelector('.kid-row[data-kid="p1"]'); return { row: !!row, badge: !!document.querySelector('[data-kid-ghost="p1"]'), sw: !!document.querySelector('[data-kid-switch="p1"]'), ex: !!document.querySelector('[data-kid-export="p1"]'), del: !!document.querySelector('[data-kid-delete="p1"]'), rows: document.querySelectorAll('.kid-row').length, canAdd: LT.profiles.canAdd(), count: LT.profiles.count(), shown: LT.profiles.shownCount(), bind: Array.from(document.querySelector('[data-bind]').options).map((o) => o.value).join(), state: LT.profiles.accountState() }; });
    add('Elternbereich: der Platzhalter-p1 ist als Zeile sichtbar („Platzhalter, nie gespielt“), ohne Wechseln/Sichern; ohne Konto darf er gelöscht werden; die Obergrenze 6 zählt ihn mit (6 Einträge → „Neu“ gesperrt); „Gerät fest“ bietet ihn nicht an', q.row && q.badge && !q.sw && !q.ex && q.del && q.rows === 6 && !q.canAdd && q.count === 6 && q.shown === 5 && q.bind === ',pk3,pk4,pk5,pk6,pk7', JSON.stringify(q));
    await p2.context().close();
    // nicht gespeichert, aber gespielt / benannt / mit Alter / aktiv + einziges Kind: nie ein Platzhalter
    const p3 = await watched({ local: { 'p:pk3:profile': kid(2, { name: 'Cleo' }), profileActive: 'pk3', profiles: registry([e('p1', '', '🦊', 0, 0), e('pk3', 'Cleo', '🐼', 10)]), profile: kid(3) }, query: PICK });
    const n1 = await p3.evaluate(() => ({ played: LT.profiles.hasPlayed('p1'), ghost: LT.profiles.isGhost('p1'), ids: Array.from(document.querySelectorAll('.who-card')).map((c) => c.dataset.profile || 'new').join() }));
    add('p1 mit Sternen (gespielt) ist kein Platzhalter: bleibt in der Auswahl (auch ohne Namen)', n1.played && !n1.ghost && n1.ids === 'p1,pk3,new', JSON.stringify(n1));
    await p3.evaluate(() => { const Pr = LT.profiles; Pr.setAge('p1', 6); });
    const n2 = await p3.evaluate(() => LT.profiles.isGhost('p1'));
    add('p1 mit Alter ist kein Platzhalter; ein einziges Kind nie', n2 === false, String(n2));
    await p3.context().close();
    const p4 = await watched({ local: { profile: kid(0), profiles: registry([e('p1', '', '🦊', 0, 0)]) }, query: PICK });
    add('einziges (unbenanntes) Kind: kein Platzhalter', await p4.evaluate(() => !LT.profiles.isGhost('p1') && LT.profiles.shownCount() === 1));
    await p4.context().close();
  }

  /* ---------- Bestandsprofil mit geänderten Einstellungen, noch nichts gespielt ---------- */
  if (gehoert('rest')) {
    const settings = { speech: true, speechRate: 0.8, sound: true, showText: true, breakMinutes: 25, dailyLimit: 40, praiseName: true, stage: 'klasse1', graphics: 'auto', demoFirst: true, unlockAll: false, wordIntro: true, previewTap: true };
    const page = await watched({ local: { profile: kid(0, { settings }) }, query: PICK });
    const r = await page.evaluate(() => ({ screen: LT.app.screen, first: LT.profiles.firstRun(), played: LT.profiles.hasPlayed(), form: !!document.querySelector('.newkid') }));
    add('Bestandsprofil ohne Spiel, aber mit Eltern-Einstellungen (Klasse 1, Limit 40, Pause 25): Auswahl statt Erststart-Formular', r.screen === 'who' && !r.first && r.played && !r.form, JSON.stringify(r));
    // setupFirst (Direktaufruf) überschreibt nur Werte, die noch der Vorgabe entsprechen
    const s = await page.evaluate(() => { LT.profiles.setupFirst('Lea', '🐼', 4); const st = LT.progress.settings(); return { stage: st.stage, lim: st.dailyLimit, brk: st.breakMinutes, rate: st.speechRate, name: LT.progress.profile.name }; });
    add('setupFirst überschreibt keine geänderte Eltern-Einstellung (Lernstufe, Tageslimit bleiben; nur Vorgaben-Werte wie die Pause folgen dem Alter)', s.stage === 'klasse1' && s.lim === 40 && s.brk === 25 && s.rate === 0.8 && s.name === 'Lea', JSON.stringify(s));
    await page.context().close();
    // nur ein einziger geänderter Wert (Tageslimit) reicht: das Profil gilt als eingerichtet; die übrigen Vorgaben folgen dem Alter
    const p2 = await watched({ local: { profile: kid(0, { settings: Object.assign({}, settings, { stage: 'vorschule', breakMinutes: 20, dailyLimit: 40, showText: false, previewTap: true }) }) }, query: PICK });
    const t = await p2.evaluate(() => ({ screen: LT.app.screen, played: LT.profiles.hasPlayed() }));
    const u = await p2.evaluate(() => { LT.profiles.setupFirst('Lea', '🐼', 4); const st = LT.progress.settings(); return { lim: st.dailyLimit, brk: st.breakMinutes }; });
    add('schon ein geändertes Tageslimit zählt als „eingerichtet“; setupFirst lässt es stehen, die Pause (noch Vorgabe) folgt dem Alter 4 (10 Min.)', t.screen === 'who' && t.played && u.lim === 40 && u.brk === 10, JSON.stringify([t, u]));
    await p2.context().close();
  }

  /* ---------- Alter ab 7: keine Freischalt-Feier beim ersten Besuch der Weltkarte ---------- */
  if (gehoert('rest')) {
    // Erststart-Formular, Alter 7, echtes Freischaltmodell (&unlock=real)
    const page = await watched({ query: PICK + '&unlock=real' });
    await page.fill('[data-new-kid=name]', 'Max');
    await page.click('[data-age="7"]');
    await page.click('[data-new-kid=done]');
    await page.waitForTimeout(600);
    const r = await page.evaluate(() => ({ screen: LT.app.screen, stage: LT.progress.settings().stage, queue: LT.unlock.queue().map((q) => q.kind).join(), celeb: LT.app.celebrating(), isNew: LT.unlock.isNew('stage', 'klasse1'), islands: LT.unlock.openIslands().length, flag: !!LT.progress.profile.unlocked.flags.stage, overlay: !!document.querySelector('.overlay'), all: LT.unlock.all() }));
    add('Erststart mit Alter 7: Klasse 1, Kita-Inseln offen, aber keine Freischalt-Feier (Warteschlange leer, nichts gefeiert)', r.screen === 'home' && r.stage === 'klasse1' && r.islands >= 3 && r.flag && !r.queue && !r.celeb && !r.isNew && !r.overlay && !r.all, JSON.stringify(r));
    await page.context().close();
    // neues Kind mit Alter 7 (Spielstand wird geladen, wie nach „Fertig“ + Neuladen) und Alter 6 als Gegenprobe
    const p2 = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, picked: true, query: '&unlock=real' });
    const o = await p2.evaluate(() => {
      const Pr = LT.profiles, S = LT.store, P = LT.progress, res = {};
      [7, 6].forEach((a) => {
        const e = Pr.create('K' + a, Pr.AVATARS[a % 6 + 1], a);
        S.useProfile(e.id);
        P.load();
        LT.unlock.refresh();
        res[a] = { queue: LT.unlock.queue().length, islands: LT.unlock.openIslands().length, stage: P.settings().stage, seen: !!P.profile.unlockSeen.flags.stage, flag: !!P.profile.unlocked.flags.stage };
        S.removeProfile(e.id); S.useProfile('p1'); Pr.remove(e.id);
      });
      P.load();
      return res;
    });
    add('neues Kind Alter 7 (Spielstand laden): Inseln offen, Stufe still gesetzt und als gesehen markiert, Warteschlange leer; Alter 6 bleibt bei Vorschule ohne Inseln', o[7].queue === 0 && o[7].islands >= 3 && o[7].stage === 'klasse1' && o[7].seen && o[7].flag && o[6].stage === 'vorschule' && o[6].queue === 0 && o[6].islands === 0, JSON.stringify(o));
    await p2.context().close();
  }

  /* ---------- Kleinigkeiten: gleiche Namen im Formular, „Neu“-Kachel mit farbigem Plus ---------- */
  if (gehoert('rest')) {
    // p1 ohne Namen in der Liste, aber „Mia“ im Spielstand: das Formular nennt sie wie „Wer spielt?“ (nicht „Kind 1“)
    const page = await watched({ local: { profile: kid(5, { name: 'Mia' }), profiles: registry([entry('p1', '', '🦊', 0), entry('pk1', 'Ben', '🐻', 10)]) }, query: PICK });
    const pl = await page.evaluate(() => { const n = document.querySelector('[data-who-new] .who-animal'); const cs = getComputedStyle(n, '::before'); const b = n.getBoundingClientRect(); return { text: n.textContent, bg: cs.backgroundColor, w: Math.round(b.width), h: Math.round(b.height), who: Array.from(document.querySelectorAll('.who-card:not([data-who-new]) .who-name')).map((x) => x.textContent).join() }; });
    add('„Neu“-Kachel: Plus als CSS-Zeichen in der Akzentfarbe (kein ausgegrautes Emoji), gut sichtbar groß', pl.text === '' && pl.bg === 'rgb(255, 138, 61)' && pl.w >= 40 && pl.h >= 40, JSON.stringify(pl));
    await page.click('[data-who-new]');
    await page.waitForSelector('.overlay.gate');
    await solveGate(page);
    await page.waitForSelector('.newkid');
    const t = await page.evaluate(() => Array.from(document.querySelectorAll('.nk-avatars .kid-avatar-opt:disabled')).map((o) => o.dataset.avatar + '=' + (o.querySelector('small') || {}).textContent).join());
    add('Formular nennt vergebene Tiere mit demselben Namen wie „Wer spielt?“ (🦊 = Mia aus dem Spielstand, nicht „Kind 1“)', pl.who === 'Mia,Ben' && t === '🦊=Mia,🐻=Ben', t + ' / ' + pl.who);
    await page.context().close();
  }
  if (gehoert('rest')) {
    // Formular hinter „Neu“: „Fertig“ und „Abbrechen“ ohne Scrollen sichtbar (auch kleine Handys/quer)
    for (const [label, viewport] of [['Handy klein 320×568', { width: 320, height: 568 }], ['quer 568×320', { width: 568, height: 320 }]]) {
      const page = await watched({ viewport, local: { profile: kid(5, { name: 'Mia' }), profiles: reg1() }, query: PICK });
      await page.click('[data-who-new]');
      await page.waitForSelector('.overlay.gate');
      await solveGate(page);
      await page.waitForSelector('.newkid');
      const v = await page.evaluate(() => { const seen = (n) => { const b = n.getBoundingClientRect(); return b.top >= 0 && b.bottom <= window.innerHeight + 1 && n.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); }; return { done: seen(document.querySelector('[data-new-kid=done]')), cancel: seen(document.querySelector('[data-new-kid=cancel]')), top: document.querySelector('.who.newkid').scrollTop }; });
      add(`Formular „Neues Kind“ ${label}: „Fertig“ und „Abbrechen“ sofort sichtbar und tippbar (ohne Scrollen)`, v.done && v.cancel && v.top === 0, JSON.stringify(v));
      await page.context().close();
    }
  }

  /* ---------- Layout und Tastatur ---------- */
  if (gehoert('layout')) for (const [label, viewport] of [['Handy 390×780', { width: 390, height: 780 }], ['Handy klein 320×568', { width: 320, height: 568 }], ['quer 568×320', { width: 568, height: 320 }], ['quer 844×390', { width: 844, height: 390 }], ['Tablet 1024×768', { width: 1024, height: 768 }], ['Tablet hoch 768×1024', { width: 768, height: 1024 }]]) {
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
      // OHNE Scrollen (Anfangszustand): „Fertig“ und „Später“ liegen im sichtbaren Bereich und sind tippbar
      const seen = (n) => { const b = n.getBoundingClientRect(); return b.top >= 0 && b.bottom <= window.innerHeight + 1 && b.left >= 0 && b.right <= window.innerWidth + 1 && n.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); };
      o.barVisible = root.scrollTop === 0 && seen(document.querySelector('[data-new-kid=done]')) && seen(document.querySelector('[data-new-kid=later]'));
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
    add(`Formular ${label}: nichts ragt seitlich heraus, alle Knöpfe ≥ 56 px, Feld ≥ 16 px, „Fertig“ und Überschrift erreichbar, alle Altersknöpfe tippbar, „Fertig“ und „Später“ ohne Scrollen sichtbar`, r.noHScroll && r.within && r.minTouch >= 56 && r.fs >= 16 && r.doneReach && r.headReach && r.agesReach && r.barVisible, JSON.stringify(r));
    await page.context().close();
  }
  if (gehoert('layout')) for (const [label, viewport, n] of [['Handy 390×780', { width: 390, height: 780 }, 1], ['Handy klein 320×568, 5 Kinder + Neu', { width: 320, height: 568 }, 5], ['quer 568×320, 5 Kinder + Neu', { width: 568, height: 320 }, 5], ['Tablet 1024×768', { width: 1024, height: 768 }, 2], ['Tablet hoch 768×1024, 5 Kinder + Neu', { width: 768, height: 1024 }, 5]]) {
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
  if (gehoert('layout')) {
    // Tastatur: Bildschirm halb verdeckt (niedriger Viewport): Feld und „Fertig“ bleiben erreichbar
    const page = await watched({ viewport: { width: 390, height: 780 }, query: PICK });
    await page.setViewportSize({ width: 390, height: 360 }); // wie bei offener Tastatur
    await page.click('[data-new-kid=name]');
    await page.waitForTimeout(700);
    const r = await page.evaluate(() => {
      const inp = document.querySelector('[data-new-kid=name]');
      const root = document.querySelector('.who.newkid');
      const b = inp.getBoundingClientRect();
      const o = { focused: document.activeElement === inp, kb: root.classList.contains('kb'), padBottom: parseFloat(getComputedStyle(root).paddingBottom), cardMb: parseFloat(getComputedStyle(document.querySelector('.newkid-card')).marginBottom), visible: b.top >= 0 && b.bottom <= window.innerHeight, fs: parseFloat(getComputedStyle(inp).fontSize) };
      root.scrollTop = root.scrollHeight;
      const d = document.querySelector('[data-new-kid=done]').getBoundingClientRect();
      o.doneReach = d.top >= 0 && d.bottom <= window.innerHeight + 1;
      return o;
    });
    add('Tastatur (Viewport verkleinert): das Namensfeld wird in den sichtbaren Bereich gerollt, Platz unter der Karte (nicht als Innenabstand), „Fertig“ bleibt erreichbar, Schrift ≥ 16 px', r.focused && r.kb && r.padBottom === 0 && r.cardMb > 100 && r.visible && r.doneReach && r.fs >= 16, JSON.stringify(r));
    await page.type('[data-new-kid=name]', 'Lena Sophie Maria Anna Extra Lang Name');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    const e = await page.evaluate(() => ({ len: document.querySelector('[data-new-kid=name]').value.length, focused: document.activeElement === document.querySelector('[data-new-kid=name]'), kb: document.querySelector('.who.newkid').classList.contains('kb') }));
    add('Name: höchstens 20 Zeichen, die Eingabetaste schließt die Tastatur (Feld verliert den Fokus)', e.len === 20 && !e.focused && !e.kb, JSON.stringify(e));
    await page.context().close();
  }

  if (gehoert('layout')) {
    // Tastatur simuliert (niedriger Viewport): die angeheftete Leiste klebt am unteren Rand und überdeckt weder das Namensfeld noch
    // „Fertig“ ist verdeckt; jeder Altersknopf lässt sich in eine Lage ohne Überdeckung bringen (Befund: Leiste mitten auf dem Schirm)
    for (const [label, viewport, kbH] of [['Handy 390×780, Tastatur → 450 hoch', { width: 390, height: 780 }, 450], ['Handy klein 320×568 → 308', { width: 320, height: 568 }, 308], ['quer 568×320 → 170', { width: 568, height: 320 }, 170]]) {
      const page = await watched({ viewport, query: PICK });
      await page.click('[data-new-kid=name]');
      await page.setViewportSize({ width: viewport.width, height: kbH });
      await page.waitForTimeout(800);
      const r = await page.evaluate(() => {
        const root = document.querySelector('.who.newkid');
        const bar = document.querySelector('.nk-bar');
        const inp = document.querySelector('[data-new-kid=name]');
        const done = document.querySelector('[data-new-kid=done]');
        const hit = (n) => { const b = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); };
        const ov = (a, b) => a.bottom > b.top && a.top < b.bottom;
        const bb = bar.getBoundingClientRect();
        const o = {
          vh: innerHeight, focused: document.activeElement === inp,
          barAtBottom: Math.abs(bb.bottom - innerHeight) <= 1,
          fieldFree: !ov(inp.getBoundingClientRect(), bb) && inp.getBoundingClientRect().top >= 0 && hit(inp),
          doneTap: done.getBoundingClientRect().bottom <= innerHeight + 1 && hit(done),
        };
        // jeder Altersknopf: oben im Scrollbereich ausrichten, dann weder verdeckt noch von der Leiste überlagert
        o.agesFree = Array.from(document.querySelectorAll('.nk-age')).every((a) => { root.scrollTop += a.getBoundingClientRect().top - root.getBoundingClientRect().top - 8; return !ov(a.getBoundingClientRect(), bar.getBoundingClientRect()) && hit(a); });
        return o;
      });
      add(`Tastatur ${label}: die Leiste „Fertig“/„Abbrechen“ klebt unten, überdeckt das fokussierte Namensfeld nicht, „Fertig“ ist tippbar, alle Altersknöpfe erreichbar`, r.focused && r.barAtBottom && r.fieldFree && r.doneTap && r.agesFree, JSON.stringify(r));
      await page.context().close();
    }
  }

  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
