/* ==========================================================================
   Mehrere Kinder – Konto-Sicherung je Profil (Stub window.claude wie in cloud.js). Der Stub-Server lebt im
   Seitenspeicher; „Geräte“ werden nacheinander geöffnet und geben Server-Stand und lokalen Speicher weiter.
   ========================================================================== */
const { initScript, profileWith } = require('./cloud');
const { res, entry, registry } = require('./profiles-lib');

const U = 'data/users/u1/';

module.exports = async function profilesCloud(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Kinder & Konto: ' + name, ok, reason));
  const errs = [];

  /** Ein Gerät starten: srv = Konto-Inhalt, local = lokaler Speicher (physische Schlüssel). */
  const device = async ({ srv = {}, local = {}, picked = true, cfg, stub } = {}) => {
    const ctx = await env.newContext();
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.addInitScript(initScript, { seed: srv, local, picked, cfg, stub });
    await page.goto(env.url('/index.html?test&cloud=stub'));
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
    await page.waitForFunction(() => window.LT.cloud && ['ok', 'error', 'off', 'anon', 'behind'].includes(window.LT.cloud.status().phase), null, { timeout: 8000 });
    return page;
  };
  /** Zustand zum Weitergeben: Konto + lokaler Speicher (wie nach einem Neustart des Geräts). */
  const snap = (page) => page.evaluate(() => {
    const local = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.indexOf('lernwelt-test.') === 0 && k !== 'lernwelt-test.__saved') local[k.slice(14)] = JSON.parse(localStorage.getItem(k)); }
    return { srv: JSON.parse(JSON.stringify(window.__srv)), local };
  });
  const writesTo = (page, re) => page.evaluate((src) => window.__log.filter((l) => (l.op === 'set' || l.op === 'delete') && new RegExp(src).test(l.path)).map((l) => l.op + ' ' + l.path.replace('data/users/u1/', '')), re.source);
  const waitFor = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 6000 }).then(() => true, () => false);
  const stateOf = (srv, prefix = '') => { const m = srv[U + prefix + 'state']; if (!m) return null; return { meta: m, data: JSON.parse(m.parts.map((id) => srv[U + prefix + id].s).join('')) }; };
  const ids = (srv) => Object.keys(srv).map((k) => k.slice(U.length)).sort();
  const REG2 = registry([entry('p1', 'Mia', '🦊', 0), entry('pk2', 'Ben', '🐻', 10)]);

  /* ---------- Zwei Geräte, zwei Kinder: überschreiben sich nie ---------- */
  let afterA, afterB;
  {
    const a = await device({ local: { profile: profileWith(100, 5000, { name: 'Mia' }), profiles: REG2 } });
    await a.evaluate(() => LT.progress.setStars(101));
    const ok = await waitFor(a, () => (window.__srv['data/users/u1/state'] || {}).stars === 101 && !!window.__srv['data/users/u1/profiles']);
    afterA = await snap(a);
    const st = stateOf(afterA.srv);
    const ds = ids(afterA.srv);
    add('Gerät A (Kind 1): Stand unter den bisherigen Namen (state, s-<hash>), dazu das Dokument „profiles“, nichts mit Präfix', ok && st.data.keys.profile.stars === 101 && ds.some((d) => /^s-/.test(d)) && ds.includes('profiles') && !ds.some((d) => /^pk2\./.test(d)), ds.join());
    const reg = afterA.srv[U + 'profiles'];
    add('Dokument „profiles“: Liste beider Kinder (id, name, avatar, created, u) und Grabsteine', reg && reg.list.length === 2 && reg.list[1].id === 'pk2' && reg.list[1].name === 'Ben' && typeof reg.tombs === 'object', JSON.stringify(reg));
    add('Stand enthält weder Liste noch Gerätebindung noch aktives Profil', !Object.keys(st.data.keys).some((k) => /^(profiles|profileActive|profileDevice|cloudSync)$/.test(k)), Object.keys(st.data.keys).join());
    await a.context().close();
  }
  {
    // Gerät B: frisch, im selben Konto. Es lernt Kind 2 kennen, wird fest Kind 2 zugeordnet und spielt.
    const b0 = await device({ srv: afterA.srv, local: {}, picked: true });
    const known = await b0.evaluate(() => LT.profiles.list().map((e) => e.id + ':' + e.name));
    add('Registry-Merge: Gerät B (frisch) kennt nach dem Start beide Kinder aus dem Konto', known.join() === 'p1:Mia,pk2:Ben', known.join());
    await b0.evaluate(() => { LT.profiles.bind('pk2'); return LT.profiles.switchTo('pk2', { reload: false }); });
    const s0 = await snap(b0);
    await b0.context().close();
    const b = await device({ srv: s0.srv, local: s0.local, picked: false });
    const r = await b.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars, picker: LT.profiles.needPicker(), screen: LT.app.screen }));
    add('Gerät B nach Neustart: fest dem zweiten Kind zugeordnet, startet direkt, ohne Stand von Kind 1', r.active === 'pk2' && r.stars === 0 && !r.picker && r.screen === 'home', JSON.stringify(r));
    await b.evaluate(() => LT.progress.setStars(40));
    await waitFor(b, () => !!window.__srv['data/users/u1/pk2.state']);
    afterB = await snap(b);
    const wr = await writesTo(b, /^data\/users\/u1\/(state|s-|backup-|b\d)/);
    const ds = ids(afterB.srv);
    const stB = stateOf(afterB.srv, 'pk2.');
    add('Kind 2 spielt auf Gerät B: Dokumente mit Präfix pk2.state / pk2.s-<hash>, Kopf mit Sternen und Fortschritt', stB && stB.data.keys.profile.stars === 40 && stB.meta.stars === 40 && ds.some((d) => /^pk2\.s-/.test(d)), ds.join());
    add('Kind 2 überschreibt nie Kind 1: kein Schreibvorgang auf state / s-* / backup-* von Kind 1; Stand von Kind 1 bleibt 101', !wr.length && stateOf(afterB.srv).data.keys.profile.stars === 101 && JSON.stringify(stateOf(afterB.srv).meta) === JSON.stringify(stateOf(afterA.srv).meta), wr.join());
    add('Stand von Kind 2 enthält nur Kind 2 (keine Sterne/Reise von Kind 1)', stB.data.keys.profile.stars === 40 && !stB.data.keys.reise, JSON.stringify(stB.data.keys));
    const loc = await b.evaluate(() => ({ k: Object.keys(localStorage).filter((k) => /cloudSync/.test(k)).sort(), p1: JSON.parse(localStorage.getItem('lernwelt-test.cloudSync') || 'null'), p2: JSON.parse(localStorage.getItem('lernwelt-test.p:pk2:cloudSync') || 'null') }));
    add('Marker cloudSync je Profil: Kind 2 hat seinen eigenen (Hash = pk2.state), der von Kind 1 bleibt der von Kind 1', loc.p2 && loc.p2.hash === afterB.srv[U + 'pk2.state'].hash && (!loc.p1 || loc.p1.hash === afterB.srv[U + 'state'].hash), JSON.stringify(loc));
    await b.context().close();
  }
  {
    // Gerät A erneut (Neustart): Kind 1 bleibt 101, A schreibt nichts von Kind 2
    const a2 = await device({ srv: afterB.srv, local: afterA.local, picked: true });
    await a2.waitForTimeout(500);
    const r = await a2.evaluate(() => ({ stars: LT.progress.profile.stars, active: LT.profiles.activeId() }));
    const wr = await writesTo(a2, /./);
    add('Gerät A nach Neustart: Kind 1 unverändert (101), keine Schreibvorgänge, Kind 2 nicht angefasst', r.stars === 101 && r.active === 'p1' && !wr.length, JSON.stringify(r) + wr.join());
    await a2.context().close();
  }
  {
    // ein Kind auf zwei Geräten: Gerät C (neu) mit Kind 2 → lädt 40, spielt, Gerät B bekommt 45
    const c = await device({ srv: afterB.srv, local: { profiles: REG2, profileDevice: 'pk2', profileActive: 'pk2' }, picked: false });
    const okC = await waitFor(c, () => LT.progress.profile.stars === 40);
    const rc = await c.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars }));
    add('ein Kind auf zwei Geräten: neues Gerät mit Kind 2 lädt dessen Stand (40 Sterne) aus dem Konto', okC && rc.active === 'pk2' && rc.stars === 40, JSON.stringify(rc));
    await c.evaluate(() => LT.progress.setStars(45));
    await waitFor(c, () => (window.__srv['data/users/u1/pk2.state'] || {}).stars === 45);
    const sc = await snap(c);
    await c.context().close();
    const b2 = await device({ srv: sc.srv, local: afterB.local, picked: false });
    const okB = await waitFor(b2, () => LT.progress.profile.stars === 45);
    add('ein Kind auf zwei Geräten: Gerät B übernimmt den neueren Stand (45) – nur das Konto hatte sich geändert', okB, String(await b2.evaluate(() => LT.progress.profile.stars)));
    await b2.context().close();
  }

  {
    // Lernstufe des Geschwisterkindes: auf Gerät A umgestellt, Gerät B kennt nur den alten Stand (abgeglichen wird das spielende Kind)
    const liste = registry([entry('p1', 'Mia', '🦊', 0), Object.assign(entry('pk2', 'Ben', '🐻', 10), { age: 10 })]);
    const ben = profileWith(20, 6000, { name: 'Ben' });
    ben.settings = Object.assign({}, ben.settings, { stage: 'klasse1' });
    const a = await device({ local: { profiles: liste, profileActive: 'pk2', 'p:pk2:profile': ben }, picked: true });
    await a.evaluate(async () => { LT.app.applyReaderPreset(); await LT.cloud.saveNow(); });
    const sa = await snap(a);
    await a.context().close();
    const b = await device({ srv: sa.srv, local: { profiles: liste, profile: profileWith(100, 5000, { name: 'Mia' }), 'p:pk2:profile': ben }, picked: true });
    const zeile = await b.evaluate(() => { LT.app.showParents('overview'); const z = document.querySelector('[data-stufe-kind=pk2]'); return z ? z.textContent : ''; });
    await b.evaluate(() => LT.profiles.switchTo('pk2', { reload: false }));
    const sb = await snap(b);
    await b.context().close();
    const b2 = await device({ srv: sb.srv, local: sb.local, picked: true });
    const okB = await waitFor(b2, () => LT.progress.stage() === 'klasse4');
    const nach = await b2.evaluate(() => { LT.app.showParents('overview'); return { aktiv: LT.profiles.activeId(), stufe: LT.progress.stage(), karte: !!document.querySelector('.p-stufe, .p-lesekind') }; });
    add('Lernstufe auf Gerät A umgestellt: Gerät B nennt den alten Stand ausdrücklich als seinen eigenen; nach dem Wechsel stimmt er, ohne Hinweis', /^Auf diesem Gerät steht Ben \(10 Jahre\) noch auf Lernstufe Klasse 1/.test(zeile) && okB && nach.aktiv === 'pk2' && !nach.karte, JSON.stringify([zeile, nach]));
  }

  /* ---------- Schutzregeln je Profil ---------- */
  {
    // frisches Kind 2 auf neuem Gerät überschreibt nie sein Konto-Konto; Kind 1 im selben Konto bleibt unberührt
    const f = await device({ srv: afterB.srv, local: { profiles: REG2, profileActive: 'pk2' }, picked: true });
    await waitFor(f, () => LT.progress.profile.stars === 40);
    const wr = await writesTo(f, /^(?!.*core\/d\/)/); // (das eigene Kerndokument dieses Geräts, core/d/<Gerät>, ist kein Konto-Stand)
    add('frischer lokaler Stand eines Kindes überschreibt nie dessen Konto-Stand (Import statt Schreiben)', wr.length === 0, wr.join());
    await f.context().close();
  }
  {
    // Fortschritt entscheidet je Profil, Sicherheitskopie landet unter dem Präfix des Kindes
    const g = await device({ srv: afterB.srv, local: { profiles: REG2, profileActive: 'pk2', 'p:pk2:profile': profileWith(80, 9000, { name: 'Ben' }) }, picked: true });
    const ok = await waitFor(g, () => (window.__srv['data/users/u1/pk2.state'] || {}).stars === 80);
    const s = await snap(g);
    const bk = ids(s.srv).filter((d) => /backup-\d+$/.test(d));
    add('Zusammenführen je Kind: lokal 80 und Konto 40 → 80 (verlustfrei: keine Sicherheitskopie, und keine unter dem Präfix von Kind 1)', ok && bk.length === 0 && stateOf(s.srv, 'pk2.').data.keys.profile.stars === 80, bk.join());
    add('… und der Stand von Kind 1 bleibt dabei unberührt', JSON.stringify(stateOf(s.srv).meta) === JSON.stringify(stateOf(afterA.srv).meta) && !ids(s.srv).some((d) => /^backup-/.test(d)));
    // vorhandene Kopien (z. B. von einer Wiederherstellung): je Kind getrennt aufgelistet
    await g.evaluate(() => {
      const keys = JSON.parse(JSON.stringify(LT.cloud._decideLocal().keys));
      const mk = (pre, stars, ms) => { keys.profile.stars = stars; const payload = JSON.stringify({ v: 1, keys }); window.__srv['data/users/u1/' + pre + 'b' + ms + '-0'] = { i: 0, s: payload, t: ms }; window.__srv['data/users/u1/' + pre + 'backup-' + ms] = { v: 1, kind: 'server', savedAt: ms, hash: LT.cloud._hash(payload), bytes: payload.length, parts: ['b' + ms + '-0'], writtenAt: ms, stars, progress: stars }; };
      mk('pk2.', 40, 111); mk('', 7, 222);
    });
    const lst = await g.evaluate(() => LT.cloud.listBackups());
    add('Sicherheitskopien werden je Kind aufgelistet (nur die des aktiven Kindes)', lst.length === 1 && lst[0].stars === 40 && lst.every((x) => x.id.indexOf('pk2') < 0), JSON.stringify(lst));
    await g.context().close();
  }
  {
    // Wechsel sichert zuerst ins Konto
    const w = await device({ local: { profile: profileWith(100, 5000), profiles: REG2 }, cfg: { debounceMs: 60000 } });
    await w.evaluate(() => LT.progress.setStars(123));
    const before = await w.evaluate(() => (window.__srv['data/users/u1/state'] || {}).stars || 0);
    await w.evaluate(() => LT.profiles.switchTo('pk2', { reload: false }));
    const after = await w.evaluate(() => ({ stars: (window.__srv['data/users/u1/state'] || {}).stars, active: JSON.parse(localStorage.getItem('lernwelt-test.profileActive')) }));
    add('Wechsel: erst Konto sichern (123 Sterne), dann Profil setzen', before !== 123 && after.stars === 123 && after.active === 'pk2', JSON.stringify([before, after]));
    await w.context().close();
  }

  /* ---------- Registry-Konflikte ---------- */
  {
    const R0 = registry([entry('p1', 'Mia', '🦊', 0), entry('pk2', 'Ben', '🐻', 10)]);
    const base = { [U + 'profiles']: { v: 1, list: R0.list, tombs: {}, savedAt: 1 } };
    const renamed = registry([entry('p1', 'Mia', '🦊', 0), Object.assign(entry('pk2', 'Benno', '🐻', 10), { u: 500 })]);
    const added = registry([entry('p1', 'Mia', '🦊', 0), entry('pk2', 'Ben', '🐻', 10), entry('pk3', 'Cleo', '🐼', 20)]);
    const a = await device({ srv: base, local: { profiles: renamed, profile: profileWith(3, 100) } });
    const s1 = await snap(a);
    await a.context().close();
    const b = await device({ srv: s1.srv, local: { profiles: added, profile: profileWith(2, 100) } });
    const sB = await snap(b);
    const regB = await b.evaluate(() => LT.profiles.list().map((e) => e.id + ':' + e.name));
    await b.context().close();
    const remote = sB.srv[U + 'profiles'];
    add('Registry-Konflikt: Gerät A benennt Kind 2 um, Gerät B legt Kind 3 an → Vereinigung (3 Kinder, neuer Name), nichts geht verloren', remote.list.map((e) => e.id + ':' + e.name).join() === 'p1:Mia,pk2:Benno,pk3:Cleo' && regB.join() === 'p1:Mia,pk2:Benno,pk3:Cleo', JSON.stringify([remote.list.map((e) => e.name), regB]));
    const a2 = await device({ srv: sB.srv, local: s1.local });
    const regA = await a2.evaluate(() => LT.profiles.list().map((e) => e.id + ':' + e.name));
    add('Registry-Konflikt: Gerät A sieht beim nächsten Abgleich auch Kind 3', regA.join() === 'p1:Mia,pk2:Benno,pk3:Cleo', regA.join());
    await a2.context().close();
  }
  {
    // Gerät A legt über die Oberfläche (API) Kind 2 an, Gerät B sieht es
    const a = await device({ local: { profile: profileWith(30, 100, { name: 'Mia' }) } });
    const ds0 = await a.evaluate(() => Object.keys(window.__srv));
    await a.evaluate(() => { LT.profiles.create('Ben', '🐯'); return LT.cloud.syncProfiles(); });
    const s = await snap(a);
    const remote = s.srv[U + 'profiles'];
    add('Bestandsnutzer mit einem Kind: schreibt keine Liste ins Konto; erst beim Anlegen von Kind 2 entsteht „profiles“ (p1 trägt seinen Namen)', ds0.indexOf(U + 'profiles') < 0 && remote && remote.list.length === 2 && remote.list[0].name === 'Mia' && remote.list[1].name === 'Ben', JSON.stringify([ds0, remote]));
    await a.context().close();
    const b = await device({ srv: s.srv });
    const l = await b.evaluate(() => LT.profiles.list().map((e) => e.name + e.avatar));
    add('Gerät A legt Kind 2 an, Gerät B (frisch) sieht es nach dem Start', l.join() === 'Mia🦊,Ben🐯', l.join());
    await b.context().close();
  }
  {
    // reiner Bestandsnutzer: keine neuen Dokumentnamen
    const a = await device({ local: { profile: profileWith(209, 5000) } });
    await a.evaluate(() => LT.progress.setStars(210));
    await waitFor(a, () => (window.__srv['data/users/u1/state'] || {}).stars === 210);
    const d = ids((await snap(a)).srv);
    add('Bestandsnutzer (ein Kind): im Konto nur state und s-<hash> (keine Präfixe, keine Liste)', d.every((x) => x === 'state' || x === 'core' || /^core\/d\//.test(x) || /^s-/.test(x)) && d.includes('state'), d.join());
    await a.context().close();
  }

  /* ---------- Löschen ---------- */
  {
    const delSrv = afterB.srv;
    const a = await device({ srv: delSrv, local: { profiles: REG2, profile: profileWith(101, 5000) } });
    await a.evaluate(() => { LT.profiles.remove('pk2'); return LT.cloud.syncProfiles(); });
    const s = await snap(a);
    const ds = ids(s.srv).filter((d) => /^pk2\./.test(d));
    const reg = s.srv[U + 'profiles'];
    add('Löschen: Grabstein im Konto, Kind 2 nicht mehr in der Liste', reg.list.length === 1 && !!reg.tombs.pk2, JSON.stringify(reg));
    const heads = ds.filter((d) => /^pk2\.backup-\d+$/.test(d));
    add('Löschen: Konto-Dokumente des Kindes weg, EINE letzte Sicherheitskopie bleibt (letzter Stand, 40 Sterne)', heads.length === 1 && s.srv[U + heads[0]].stars === 40 && !ds.some((d) => /^pk2\.(state|s-)/.test(d)) && s.srv[U + heads[0]].kind === 'deleted', ds.join());
    const k1 = stateOf(s.srv), k1a = stateOf(afterA.srv);
    add('Löschen: Kind 1 im Konto unverändert (gleiche Sterne, nichts verloren)', k1.data.keys.profile.stars === k1a.data.keys.profile.stars && Object.keys(k1a.data.keys).every((k) => k in k1.data.keys));
    await a.context().close();
    // Gerät B hat Kind 2 lokal (aktives Kind!) – erfährt vom Grabstein, schreibt nichts mehr, fällt beim Neustart zurück
    const b = await device({ srv: s.srv, local: afterB.local, picked: false });
    await b.waitForTimeout(400);
    const rb = await b.evaluate(() => ({ list: LT.profiles.list().map((e) => e.id), deleted: LT.profiles.isDeleted('pk2'), active: LT.profiles.activeId() }));
    const wr = await writesTo(b, /pk2\.(state|s-)/);
    add('Löschen auf Gerät A: Gerät B (spielt gerade dieses Kind) erfährt den Grabstein, schreibt es nicht wieder ins Konto', rb.list.join() === 'p1' && rb.deleted && !wr.length, JSON.stringify(rb) + wr.join());
    const sb = await snap(b);
    await b.context().close();
    const b2 = await device({ srv: sb.srv, local: sb.local, picked: false });
    const rb2 = await b2.evaluate(() => ({ active: LT.profiles.activeId(), left: Object.keys(localStorage).filter((k) => k.indexOf(':pk2:') >= 0), n: LT.profiles.count() }));
    add('nach Neustart: zurück bei Kind 1, lokale Reste des gelöschten Kindes entfernt, nie wieder aufgetaucht', rb2.active === 'p1' && !rb2.left.length && rb2.n === 1, JSON.stringify(rb2));
    const docs = ids((await snap(b2)).srv).filter((d) => /^pk2\.(state|s-)/.test(d));
    add('gelöschtes Kind taucht im Konto nicht wieder auf (kein state/s-* von Kind 2)', !docs.length, docs.join());
    await b2.context().close();
  }
  {
    // Zurücksetzen gilt nur für das aktive Kind (auch im Konto)
    const r = await device({ srv: afterB.srv, local: { profiles: REG2, profileActive: 'pk2', 'p:pk2:profile': profileWith(40, afterB.srv[U + 'pk2.state'].savedAt) }, picked: true });
    await r.evaluate(async () => { LT.progress.reset(); await LT.cloud.resetRemote(); });
    const s = await snap(r);
    add('„Alles zurücksetzen“ im Konto: nur der Stand des aktiven Kindes (Kopie als pk2.backup), Kind 1 bleibt', !s.srv[U + 'pk2.state'] && !!stateOf(s.srv) && ids(s.srv).some((d) => /^pk2\.backup-/.test(d)) && !ids(s.srv).some((d) => /^backup-/.test(d)), ids(s.srv).join());
    await r.context().close();
  }

  /* ---------- Zweitgerät: nie raten, wer spielt (Kernszenario: 2 Geräte, 2 Kinder, ein Konto) ---------- */
  {
    // Konto: beide Kinder, Kind 1 hat 101 Sterne. Gerät B ist frisch, kennt nur „p1“, niemand hat gewählt.
    const P1_DOCS = /^data\/users\/u1\/(state|s-|backup-|b\d)/;
    const b = await device({ srv: afterA.srv, local: {}, picked: false });
    const ok = await waitFor(b, () => LT.app.screen === 'who');
    const r = await b.evaluate(() => ({ screen: LT.app.screen, n: LT.profiles.count(), picker: LT.profiles.needPicker(), active: LT.profiles.activeId() }));
    add('Zweitgerät: die Kinderliste kommt aus dem Konto → „Wer spielt?“ erscheint noch vor dem Spielen (nicht die Weltkarte von Kind 1)', ok && r.screen === 'who' && r.n === 2 && r.picker, JSON.stringify(r));
    // auch wenn etwas nachläuft: das Gerät schreibt nichts von p1 ins Konto
    await b.evaluate(() => LT.progress.setStars(LT.progress.profile.stars + 3)); // schlimmster Fall: trotzdem eine Änderung an p1
    await b.waitForTimeout(700);
    const wr = await writesTo(b, P1_DOCS);
    const srvB = await b.evaluate(() => window.__srv['data/users/u1/state'].stars);
    add('Zweitgerät vor der Wahl: im Konto wird nichts von Kind 1 überschrieben (kein Schreiben auf state/s-*/backup-*, Sterne bleiben 101)', !wr.length && srvB === 101, wr.join() + ' ' + srvB);
    const held = await b.evaluate(() => LT.cloud.stats.held || 0);
    add('Zweitgerät vor der Wahl: die Änderung wird zurückgehalten (nicht verworfen)', held >= 1, String(held));
    // Kind 2 tippt sein Tier: Neuladen als Kind 2, es hängt nichts an Kind 1
    await b.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ });
    await b.click('.who-card[data-profile="pk2"]');
    await b.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 8000 });
    const r2 = await b.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars, picker: LT.profiles.needPicker(), screen: LT.app.screen }));
    add('Zweitgerät: Kind 2 wählt sein Tier → spielt als Kind 2 mit eigenem, leerem Stand (nicht die Sterne von Kind 1)', r2.active === 'pk2' && r2.stars === 0 && !r2.picker && r2.screen === 'home', JSON.stringify(r2));
    await b.context().close();
  }
  {
    // Die Liste trifft ein, während das Kind schon im Spiel ist: nicht unterbrechen; bei der Rückkehr zur Weltkarte erst „Wer spielt?“
    const base = Object.assign({}, afterA.srv);
    const reg0 = base[U + 'profiles'];
    delete base[U + 'profiles'];
    const local1 = Object.assign({}, afterA.local);
    delete local1.profiles; delete local1.profileActive; delete local1.profileDevice;
    const g = await device({ srv: base, local: local1, picked: false });
    const r0 = await g.evaluate(() => ({ n: LT.profiles.count(), screen: LT.app.screen, picker: LT.profiles.needPicker() }));
    await g.evaluate(() => { LT.app.showArea(LT.areas[0].id); });
    await g.evaluate((reg) => { window.__srv['data/users/u1/profiles'] = reg; return LT.cloud.syncProfiles(); }, reg0);
    await waitFor(g, () => LT.profiles.count() === 2);
    const mid = await g.evaluate(() => ({ screen: LT.app.screen, picker: LT.profiles.needPicker() }));
    add('Liste trifft im Spiel ein: das Kind wird nicht unterbrochen, aber vermerkt, dass noch nicht gewählt wurde', r0.n === 1 && r0.screen === 'home' && !r0.picker && mid.screen === 'area' && mid.picker, JSON.stringify([r0, mid]));
    await g.evaluate(() => LT.progress.setStars(160)); // im Spiel gesammelt (Kind unbekannt)
    await g.waitForTimeout(700);
    const wr = await writesTo(g, /^data\/users\/u1\/(state|s-|backup-|b\d)/);
    const stars = await g.evaluate(() => window.__srv['data/users/u1/state'].stars);
    add('… bis zur Wahl bleibt der Stand von Kind 1 im Konto unverändert (101 Sterne, nichts geschrieben)', !wr.length && stars === 101, wr.join() + ' ' + stars);
    await g.evaluate(() => LT.app.showHome());
    const back = await g.evaluate(() => LT.app.screen);
    add('… zurück auf der Weltkarte erscheint erst „Wer spielt?“', back === 'who', back);
    await g.click('.who-card[data-profile="p1"]'); // es war doch Kind 1
    const ok = await waitFor(g, () => window.__srv['data/users/u1/state'].stars === 160);
    const r2 = await g.evaluate(() => ({ screen: LT.app.screen, picker: LT.profiles.needPicker() }));
    add('… Kind 1 bestätigt: weiter zur Weltkarte, die zurückgehaltene Änderung wird jetzt gesichert (160 Sterne)', ok && r2.screen === 'home' && !r2.picker, JSON.stringify(r2));
    await g.context().close();
  }
  {
    // Gerät fest zugeordnet: kein „Wer spielt?“, nichts wird zurückgehalten
    const f = await device({ srv: afterA.srv, local: { profiles: REG2, profileDevice: 'p1', profile: afterA.local.profile }, picked: false });
    await f.evaluate(() => LT.progress.setStars(LT.progress.profile.stars + 1));
    const ok = await waitFor(f, () => window.__srv['data/users/u1/state'].stars === 102);
    const sc = await f.evaluate(() => LT.app.screen);
    add('Gerät fest zugeordnet: kein „Wer spielt?“ und der Stand wird normal gesichert', ok && sc === 'home', sc);
    await f.context().close();
  }

  /* ---------- Gelöschtes Kind wiederherstellen (Konto-Kopie) ---------- */
  {
    // Kind 2 hat Reise & Forscherbuch; Gerät A löscht es → Konto behält EINE Kopie; Wiederherstellen legt ein NEUES Kind an
    const full = {
      'p:pk2:profile': profileWith(40, 9000, { name: 'Ben' }),
      'p:pk2:reise': { done: { a: 1, b: 1 }, chests: {}, intros: {}, tries: {} }, 'p:pk2:wissenKarten': { x: [1] }, 'p:pk2:ausmalen-fisch': { fills: { a: '#f00' }, t: 1 },
    };
    // Kind 2 spielt auf einem Gerät mit allem, was dazugehört → der Konto-Stand enthält Reise, Forscherbuch, Ausmalbild
    const c = await device({ srv: afterA.srv, local: Object.assign({ profiles: REG2, profileActive: 'pk2' }, full), picked: true });
    await waitFor(c, () => { const m = window.__srv['data/users/u1/pk2.state']; return !!m && m.stars === 40; });
    const full2 = await snap(c);
    await c.context().close();
    const a = await device({ srv: full2.srv, local: Object.assign({ profile: profileWith(101, 5000, { name: 'Mia' }), profiles: REG2 }, full), picked: true });
    await a.evaluate(() => { LT.profiles.remove('pk2'); return LT.cloud.syncProfiles(); });
    const list = await a.evaluate(() => LT.cloud.listDeleted());
    add('Gelöschtes Kind: Konto-Kopie wird aufgelistet (Name, Sterne, Zeit)', list.length === 1 && list[0].id === 'pk2' && list[0].stars === 40 && list[0].name === 'Ben', JSON.stringify(list));
    await a.evaluate(() => LT.app.showParents('settings'));
    const btn = await a.evaluate(() => !!document.querySelector('[data-kid-restore]'));
    add('Elternbereich: „Gelöschtes Kind wiederherstellen“ erscheint (Konto vorhanden, Kopie da)', btn);
    await a.click('[data-kid-restore]');
    await a.waitForSelector('[data-deleted="pk2"]');
    const label = await a.evaluate(() => document.querySelector('[data-deleted="pk2"]').textContent);
    await a.click('[data-deleted="pk2"]');
    await a.waitForSelector('.overlay.ask');
    await a.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Wiederherstellen').click());
    await a.waitForFunction(() => LT.profiles.count() === 2, null, { timeout: 5000 });
    await a.waitForSelector('.overlay.ask');
    await a.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Später').click());
    const r = await a.evaluate(() => {
      const e = LT.profiles.list().find((x) => x.name === 'Ben');
      return { e, id: e && e.id, reise: e && LT.store.getFor(e.id, 'reise', null), cards: e && LT.store.getFor(e.id, 'wissenKarten', null), art: e && LT.store.getFor(e.id, 'ausmalen-fisch', null), stars: e && LT.store.getFor(e.id, 'profile', null).stars, old: LT.profiles.isDeleted('pk2'), tag: !!e && !!e.avatar, hint: LT.profiles.hints().map((x) => x.name) };
    });
    add('Wiederherstellen: kommt als NEUES Kind zurück (neue Id, Grabstein bleibt) mit Sternen, Reise, Forscherbuch, Ausmalbild', r.e && r.id !== 'pk2' && r.stars === 40 && r.reise && r.reise.done.a === 1 && r.cards && r.cards.x && r.art && r.art.fills.a === '#f00' && r.old, JSON.stringify(r));
    add('Wiederherstellen: Liste nennt Name und Sterne; neues Kind bekommt den Hinweis „Einstellungen prüfen“', /Ben/.test(label) && /40 Sterne/.test(label) && r.hint.join() === 'Ben', label + ' ' + r.hint);
    await a.context().close();
  }
  {
    // ohne gelöschtes Kind kein Knopf; Konto ohne Kopie → ehrliche Meldung
    const a = await device({ local: { profile: profileWith(5, 100, { name: 'Mia' }), profiles: REG2 }, picked: true });
    await a.evaluate(() => LT.app.showParents('settings'));
    const none = await a.evaluate(() => !document.querySelector('[data-kid-restore]'));
    add('Elternbereich ohne gelöschtes Kind: kein „Gelöschtes Kind wiederherstellen“', none);
    // Grabstein ohne Kopie (Kind hatte nie etwas im Konto)
    await a.evaluate(() => { LT.profiles.remove('pk2'); return LT.cloud.syncProfiles(); });
    await a.evaluate(() => LT.app.showParents('settings'));
    await a.click('[data-kid-restore]');
    await a.waitForSelector('.toast');
    const t = await a.evaluate(() => document.querySelector('.toast').textContent);
    add('Gelöschtes Kind ohne Konto-Kopie: ehrliche Meldung „keine Sicherheitskopie“, nichts angelegt', /keine Sicherheitskopie/.test(t) && (await a.evaluate(() => LT.profiles.count())) === 1, t);
    // Löschdialog mit Konto: Wahrheit über die Kopie
    await a.evaluate(() => { LT.profiles.create('Zoe'); LT.app.showParents('settings'); });
    const zid = await a.evaluate(() => LT.profiles.list()[1].id);
    await a.click(`[data-kid-delete="${zid}"]`);
    await a.waitForSelector('.overlay.ask');
    const s1 = await a.evaluate(() => document.querySelector('.overlay.ask').textContent);
    await a.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((x) => x.textContent === 'Weiter').click());
    await a.waitForTimeout(150);
    const s2 = await a.evaluate(() => document.querySelector('.overlay.ask').textContent);
    add('Löschdialog (mit Konto): nennt die Datei mit dem kompletten Stand und die letzte Konto-Kopie samt „Gelöschtes Kind wiederherstellen“', /kompletten Stand/.test(s1) && /Sicherheitskopie/.test(s2) && /Gelöschtes Kind wiederherstellen/.test(s2) && !/Ohne Konto/.test(s2), s1 + ' || ' + s2);
    await a.context().close();
  }
  {
    // Rückfragen im Konto-Bereich nennen Name + Tier
    const a = await device({ srv: afterA.srv, local: { profile: profileWith(101, afterA.srv[U + 'state'].savedAt, { name: 'Mia' }), profiles: REG2 }, picked: true });
    await a.evaluate(() => LT.app.showParents('settings'));
    const texts = [];
    for (const label of ['☁️ Aus dem Konto laden', '🗑 Alles zurücksetzen']) {
      await a.evaluate((l) => Array.from(document.querySelectorAll('.p-btn')).find((b) => b.textContent === l).click(), label);
      await a.waitForSelector('.overlay.ask');
      texts.push(await a.evaluate(() => document.querySelector('.overlay.ask .ask-text').textContent));
      await a.evaluate(() => Array.from(document.querySelectorAll('.overlay.ask .p-btn')).find((b) => b.textContent === 'Abbrechen').click());
      await a.waitForTimeout(100);
    }
    add('Rückfragen „Aus dem Konto laden“ und „Alles löschen“ nennen Name und Tier des Kindes', /🦊 Mia/.test(texts[0]) && /🦊 Mia/.test(texts[1]), texts.join(' || '));
    await a.context().close();
  }

  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
