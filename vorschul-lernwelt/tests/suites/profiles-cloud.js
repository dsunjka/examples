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

  /* ---------- Schutzregeln je Profil ---------- */
  {
    // frisches Kind 2 auf neuem Gerät überschreibt nie sein Konto-Konto; Kind 1 im selben Konto bleibt unberührt
    const f = await device({ srv: afterB.srv, local: { profiles: REG2, profileActive: 'pk2' }, picked: true });
    await waitFor(f, () => LT.progress.profile.stars === 40);
    const wr = await writesTo(f, /./);
    add('frischer lokaler Stand eines Kindes überschreibt nie dessen Konto-Stand (Import statt Schreiben)', wr.length === 0, wr.join());
    await f.context().close();
  }
  {
    // Fortschritt entscheidet je Profil, Sicherheitskopie landet unter dem Präfix des Kindes
    const g = await device({ srv: afterB.srv, local: { profiles: REG2, profileActive: 'pk2', 'p:pk2:profile': profileWith(80, 9000, { name: 'Ben' }) }, picked: true });
    const ok = await waitFor(g, () => (window.__srv['data/users/u1/pk2.state'] || {}).stars === 80);
    const s = await snap(g);
    const bk = ids(s.srv).filter((d) => /backup-\d+$/.test(d));
    add('Fortschritt entscheidet je Kind: mehr Fortschritt lokal (80 > 40) gewinnt, alter Konto-Stand als pk2.backup-<ms> gesichert', ok && bk.length === 1 && /^pk2\.backup-/.test(bk[0]) && s.srv[U + bk[0]].stars === 40, bk.join());
    add('… und der Stand von Kind 1 bleibt dabei unberührt', JSON.stringify(stateOf(s.srv).meta) === JSON.stringify(stateOf(afterA.srv).meta) && !ids(s.srv).some((d) => /^backup-/.test(d)));
    const lst = await g.evaluate(() => LT.cloud.listBackups());
    add('Sicherheitskopien werden je Kind aufgelistet (nur die des aktiven Kindes)', lst.length === 1 && lst[0].stars === 40 && lst[0].id.indexOf('pk2') < 0, JSON.stringify(lst));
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
    add('Bestandsnutzer (ein Kind): im Konto nur state und s-<hash> (keine Präfixe, keine Liste)', d.every((x) => x === 'state' || /^s-/.test(x)) && d.includes('state'), d.join());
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
    add('Löschen: Kind 1 im Konto unverändert', JSON.stringify(stateOf(s.srv).meta) === JSON.stringify(stateOf(afterA.srv).meta));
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

  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
