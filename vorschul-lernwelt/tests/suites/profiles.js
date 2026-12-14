/* ==========================================================================
   Mehrere Kinder – Speicher: Namensraum der Schlüssel, Liste der Kinder, Wechsel mit Neuladen,
   Export/Import/Zurücksetzen je Profil, Bestandsspielstand (209 Sterne) ohne Verlust.
   ========================================================================== */
const { res, kid, entry, registry, open, dump, reload, viaReload } = require('./profiles-lib');

module.exports = async function profiles(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Kinder: ' + name, ok, reason));

  /* ---------- Schlüssel-Schema, Isolation, alle Schlüssel ---------- */
  {
    const page = await open(env);
    const r = await page.evaluate(() => {
      const S = LT.store;
      const phys = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.indexOf('lernwelt-test.') === 0 && k !== 'lernwelt-test.__saved') o[k.slice(14)] = localStorage.getItem(k); } return o; };
      const KEYS = ['profile', 'reise', 'reise-schule', 'wissenKarten', 'ausmalen-tier1', 'nlHints', 'cloudSync', 'irgendwas'];
      const GLOBAL = ['voiceName', 'naturalVoiceOn'];
      const o = { p1: S.profile() };
      KEYS.forEach((k) => S.set(k, { who: 'p1', k }));
      GLOBAL.forEach((k) => S.set(k, 'g'));
      const before = phys();
      o.p1Plain = KEYS.concat(GLOBAL).every((k) => k in before) && !Object.keys(before).some((k) => k.indexOf('p:') === 0);
      S.useProfile('p2a');
      o.isolatedRead = KEYS.every((k) => S.get(k, 'leer') === 'leer');
      o.keysEmptyOther = S.keys().filter((k) => KEYS.indexOf(k) >= 0).length === 0;
      o.globalVisible = S.get('voiceName', '') === 'g' && S.get('naturalVoiceOn', '') === 'g';
      KEYS.forEach((k) => S.set(k, { who: 'p2a', k }));
      S.set('voiceName', 'neu'); // geräteweit: gilt für alle Kinder
      const after = phys();
      o.allPrefixed = KEYS.every((k) => ('p:p2a:' + k) in after);
      o.globalsPlain = GLOBAL.every((k) => k in after) && !Object.keys(after).some((k) => /^p:p2a:(voiceName|naturalVoiceOn)$/.test(k));
      o.p1Unchanged = KEYS.every((k) => after[k] === before[k]);
      o.ownKeys = S.keys().filter((k) => KEYS.indexOf(k) >= 0).sort().join() === KEYS.slice().sort().join();
      S.useProfile('p1');
      o.p1Read = KEYS.every((k) => S.get(k).who === 'p1');
      o.globalShared = S.get('voiceName') === 'neu';
      o.p1KeysNoLeak = !S.keys().some((k) => k.indexOf('p:') === 0);
      o.getFor = S.getFor('p2a', 'reise').who === 'p2a';
      S.removeProfile('p2a');
      const gone = phys();
      o.removed = !Object.keys(gone).some((k) => k.indexOf('p:p2a:') === 0) && KEYS.every((k) => gone[k] === before[k]) && gone.voiceName;
      return o;
    });
    add('p1 nutzt weiter die bisherigen, unpräfixierten Schlüssel (keine Migration)', r.p1 === 'p1' && r.p1Plain, JSON.stringify(r));
    add('anderes Profil: kein Datenleck beim Lesen (alle Schlüssel isoliert, keys() zeigt nur eigene)', r.isolatedRead && r.keysEmptyOther && r.ownKeys && r.p1KeysNoLeak, JSON.stringify(r));
    add('anderes Profil: ALLE Schlüssel (profile, reise, reise-schule, wissenKarten, ausmalen-*, nlHints, cloudSync …) mit Präfix p:<id>:', r.allPrefixed, JSON.stringify(r));
    add('geräteweite Schlüssel (voiceName, naturalVoiceOn) bleiben global und gelten für alle Kinder', r.globalVisible && r.globalsPlain && r.globalShared, JSON.stringify(r));
    add('Schreiben im anderen Profil ändert p1 nicht (Rohwerte identisch)', r.p1Unchanged && r.p1Read, JSON.stringify(r));
    add('Profil-Daten löschen entfernt nur dieses Profil (p1 und geräteweite bleiben)', r.getFor && r.removed, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- ohne Liste: wie bisher ---------- */
  {
    const page = await open(env);
    const r = await page.evaluate(() => ({ n: LT.profiles.count(), id: LT.profiles.list()[0].id, active: LT.profiles.activeId(), picker: LT.profiles.needPicker(), screen: LT.app.screen, keys: Object.keys(localStorage).filter((k) => /profiles|profileActive|profileDevice|p:/.test(k)) }));
    add('ohne Liste: genau ein Profil p1, kein „Wer spielt?“, es wird nichts Neues gespeichert', r.n === 1 && r.id === 'p1' && r.active === 'p1' && !r.picker && r.screen === 'home' && !r.keys.length, JSON.stringify(r));
    // Anlegen, Persistenz, Neuladen
    const c = await page.evaluate(() => { const e = LT.profiles.create('Mia', '🐰'); return { id: e.id, ok: /^p[0-9a-z]+$/.test(e.id) && e.id !== 'p1' }; });
    await reload(page);
    const r2 = await page.evaluate(() => ({ list: LT.profiles.list().map((e) => [e.id, e.name, e.avatar]), active: LT.profiles.activeId(), raw: !!localStorage.getItem('lernwelt-test.profiles') }));
    add('Liste der Kinder bleibt nach Neuladen erhalten (Name, Tier), p1 bleibt aktiv', c.ok && r2.raw && r2.list.length === 2 && r2.list[0][0] === 'p1' && r2.list[1][1] === 'Mia' && r2.list[1][2] === '🐰' && r2.active === 'p1', JSON.stringify(r2));
    const mx = await page.evaluate(() => {
      const o = {};
      while (LT.profiles.canAdd()) LT.profiles.create('K' + LT.profiles.count());
      o.n = LT.profiles.count();
      try { LT.profiles.create('zuviel'); o.threw = false; } catch (e) { o.threw = true; }
      o.n2 = LT.profiles.count();
      o.avatars = new Set(LT.profiles.list().map((e) => e.avatar)).size;
      return o;
    });
    add('höchstens 6 Profile (siebtes wird abgelehnt), Tiere werden automatisch verschieden vergeben', mx.n === 6 && mx.threw && mx.n2 === 6 && mx.avatars === 6, JSON.stringify(mx));
    const bad = await page.evaluate(() => { LT.store.set('profiles', { list: [{ id: 'p1', name: 'A'.repeat(99), avatar: 'x' }, { id: '../x' }, { id: 'p1' }, null], tombs: 5 }); LT.profiles._reset(); const l = LT.profiles.list(); return { n: l.length, name: l[0].name.length, av: l[0].avatar }; });
    add('beschädigte Liste wird bereinigt (ungültige Ids, doppelte, lange Namen, unbekanntes Tier)', bad.n === 1 && bad.name <= 20 && bad.av === '🦊', JSON.stringify(bad));
    await page.context().close();
  }

  /* ---------- Liste: Vereinigung (rein) ---------- */
  {
    const page = await open(env);
    const r = await page.evaluate(() => {
      const Pr = LT.profiles;
      const E = (id, name, created, u, tomb) => ({ id, name, avatar: '🦊', created, u });
      const o = {};
      let m = Pr.merge({ list: [E('p1', '', 0, 0), E('pa', 'Ann', 10, 10)], tombs: {} }, { list: [E('p1', '', 0, 0), E('pb', 'Ben', 20, 20)], tombs: {} });
      o.union = m.list.map((e) => e.id).join();
      m = Pr.merge({ list: [E('p1', '', 0, 0), E('pa', 'Anna', 10, 50)], tombs: {} }, { list: [E('p1', '', 0, 0), E('pa', 'Ann', 10, 40)], tombs: {} });
      o.newest = m.list.find((e) => e.id === 'pa').name;
      m = Pr.merge({ list: [E('p1', '', 0, 0), E('pa', 'Ann', 10, 10)], tombs: {} }, { list: [E('p1', '', 0, 0), E('pa', 'Anni', 10, 60)], tombs: {} });
      o.newestRemote = m.list.find((e) => e.id === 'pa').name;
      m = Pr.merge({ list: [E('p1', '', 0, 0), E('pa', 'Ann', 10, 10)], tombs: {} }, { list: [E('p1', '', 0, 0)], tombs: { pa: 99 } });
      o.tomb = m.list.map((e) => e.id).join() + '|' + Object.keys(m.tombs).join();
      m = Pr.merge({ list: [E('p1', '', 0, 0)], tombs: {} }, { list: [E('p1', '', 0, 0)], tombs: {} });
      o.same = Pr.sigOf(m) === Pr.sigOf({ list: [E('p1', '', 0, 0)], tombs: {} });
      m = Pr.merge({ list: [E('pa', 'A', 10, 10)], tombs: { p1: 5 } }, { list: [E('pb', 'B', 20, 20)], tombs: { pa: 6, pb: 7 } });
      o.never_empty = m.list.length >= 1;
      m = Pr.merge(null, { list: [E('p1', '', 0, 0), E('pa', 'Ann', 10, 10)], tombs: {} });
      o.fresh = m.list.map((e) => e.id).join();
      return o;
    });
    add('Liste vereinigen: Vereinigung nach id, nie ein Kind verloren', r.union === 'p1,pa,pb' && r.fresh === 'p1,pa', JSON.stringify(r));
    add('Liste vereinigen: neueste Namensänderung gewinnt (lokal wie im Konto)', r.newest === 'Anna' && r.newestRemote === 'Anni', JSON.stringify(r));
    add('Liste vereinigen: gelöscht wird nur mit Grabstein; nie eine leere Liste', r.tomb === 'p1|pa' && r.same && r.never_empty, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Liste: Obergrenze beim Vereinigen, stabile Id, eindeutige Tiere ---------- */
  {
    const page = await open(env);
    const r = await page.evaluate(() => {
      const Pr = LT.profiles;
      const AV = Pr.AVATARS;
      const E = (id, name, created, avatar) => ({ id, name, avatar: avatar || AV[parseInt(id.slice(2), 10) % 12 || 0], created, u: created });
      const o = {};
      // Gerät A: 4 Kinder, Gerät B: 4 andere Kinder (p1 gemeinsam) → 7 verschiedene
      const A = { list: [E('p1', 'Eins', 0, AV[0]), E('pa1', 'A1', 10, AV[1]), E('pa2', 'A2', 20, AV[2]), E('pa3', 'A3', 30, AV[3])], tombs: {} };
      const B = { list: [E('p1', 'Eins', 0, AV[0]), E('pb1', 'B1', 15, AV[4]), E('pb2', 'B2', 25, AV[5]), E('pb3', 'B3', 35, AV[6])], tombs: {} };
      const m = Pr.merge(A, B);
      o.keep = m.list.map((e) => e.id).join();
      o.extra = (m.extra || []).map((e) => e.id).join();
      o.max = m.list.length <= Pr.MAX;
      // gleiches Ergebnis in beide Richtungen (beide Geräte sehen dasselbe)
      const m2 = Pr.merge(B, A);
      o.sym = Pr.sigOf(m) === Pr.sigOf(m2);
      // nichts geht verloren: Konto-Format enthält die Überzähligen
      Pr.applyMerged(m);
      const rem = Pr.toRemote();
      o.remote = rem.list.length + '+' + (rem.extra || []).length;
      o.overflow = Pr.overflow().map((e) => e.id).join();
      o.count = Pr.count();
      o.canAdd = Pr.canAdd();
      // Löschen eines Kindes lässt den ältesten Überzähligen nachrücken
      Pr.remove('pa1');
      o.after = Pr.list().map((e) => e.id).join() + '|' + Pr.overflow().map((e) => e.id).join();
      // über das Konto-Format hin und zurück (anderes Gerät) bleibt die Menge gleich
      const back = Pr.merge(Pr.raw(), rem);
      o.roundtrip = back.list.length + back.extra.length;
      return o;
    });
    add('Vereinigen: Obergrenze 6 gilt auch hier – die ältesten (created) bleiben, die übrigen liegen in „extra“', r.keep === 'p1,pa1,pb1,pa2,pb2,pa3' && r.extra === 'pb3' && r.max, JSON.stringify(r));
    add('Vereinigen: Ergebnis ist von der Reihenfolge unabhängig (beide Geräte sehen dasselbe)', r.sym, JSON.stringify(r));
    add('Überzählige gehen nicht verloren: im Konto-Format, als Hinweis abrufbar; kein weiteres Kind anlegbar', r.remote === '6+1' && r.overflow === 'pb3' && r.count === 6 && !r.canAdd, JSON.stringify(r));
    add('Nach dem Löschen eines Kindes rückt der älteste Überzählige nach (nie 7 sichtbar)', r.after === 'p1,pb1,pa2,pb2,pa3,pb3|' && r.roundtrip >= 5, JSON.stringify(r));
    await page.context().close();
  }
  {
    const page = await open(env);
    const r = await page.evaluate(() => {
      const Pr = LT.profiles;
      const o = {};
      // alle Kinder gelöscht (zwei Geräte löschen gleichzeitig verschiedene): Ersatzkind hat auf jedem Gerät und nach jedem Neuladen dieselbe Id
      const a = { list: [], tombs: { p1: 1700000000000, pk2: 1700000005000 } };
      const m1 = Pr.merge(a, null), m2 = Pr.merge({ list: [], tombs: { pk2: 1700000005000, p1: 1700000000000 } }, null);
      o.id1 = m1.list[0].id; o.id2 = m2.list[0].id;
      o.valid = /^p[0-9a-z]{1,10}$/.test(o.id1) && o.id1 !== 'p1' && !a.tombs[o.id1];
      o.count = m1.list.length;
      LT.store.set('profiles', a);
      Pr._reset();
      o.read1 = Pr.list()[0].id;
      Pr._reset();
      o.read2 = Pr.list()[0].id;
      // ohne Grabstein p1 bleibt es p1
      o.plain = Pr.merge({ list: [], tombs: {} }, null).list[0].id;
      return o;
    });
    add('leere Liste mit gelöschtem p1: Ersatz-Id ist stabil (gleich auf jedem Gerät, nach jedem Neuladen), gültig und nicht gelöscht', r.id1 === r.id2 && r.id1 === r.read1 && r.read1 === r.read2 && r.valid && r.count === 1, JSON.stringify(r));
    add('leere Liste ohne Grabstein: weiter Standardprofil p1', r.plain === 'p1', JSON.stringify(r));
    await page.context().close();
  }
  {
    const page = await open(env);
    const r = await page.evaluate(() => {
      const Pr = LT.profiles;
      const AV = Pr.AVATARS;
      const E = (id, name, created, avatar) => ({ id, name, avatar, created, u: created });
      const o = {};
      // zwei Geräte vergeben dasselbe Tier: das ältere Kind behält es, das jüngere bekommt ein freies – auf beiden Seiten gleich
      const A = { list: [E('p1', 'Mia', 0, '🦊'), E('pa', 'Ann', 10, '🐻')], tombs: {} };
      const B = { list: [E('p1', 'Mia', 0, '🦊'), E('pb', 'Ben', 20, '🐻')], tombs: {} };
      const m = Pr.merge(A, B), m2 = Pr.merge(B, A);
      o.av = m.list.map((e) => e.id + e.avatar).join();
      o.unique = new Set(m.list.map((e) => e.avatar)).size === 3;
      o.sym = Pr.sigOf(m) === Pr.sigOf(m2);
      o.kept = m.list.find((e) => e.id === 'pa').avatar === '🐻' && m.list.find((e) => e.id === 'pb').avatar !== '🐻';
      // Anlegen mit vergebenem Tier → freies; Tier ändern auf ein vergebenes → freies (nie dem anderen Kind wegnehmen)
      Pr.applyMerged(m);
      const c = Pr.create('Cleo', '🦊');
      o.createTaken = c.avatar !== '🦊' && Pr.AVATARS.indexOf(c.avatar) >= 0;
      const first = Pr.get('p1').avatar;
      Pr.setAvatar(c.id, first);
      o.setTaken = Pr.get(c.id).avatar !== first && Pr.get('p1').avatar === first;
      Pr.setAvatar(c.id, '🦄');
      o.setFree = Pr.get(c.id).avatar === '🦄';
      o.allUnique = new Set(Pr.list().map((e) => e.avatar)).size === Pr.count();
      // beschädigte Liste mit doppelten Tieren wird beim Lesen bereinigt
      LT.store.set('profiles', { list: [E('p1', 'A', 0, '🐱'), E('pz', 'B', 5, '🐱'), E('py', 'C', 6, '🐱')], tombs: {} });
      Pr._reset();
      o.stored = new Set(Pr.list().map((e) => e.avatar)).size === 3 && Pr.list()[0].avatar === '🐱';
      return o;
    });
    add('Tiere eindeutig beim Vereinigen: das ältere Kind behält sein Tier, das jüngere bekommt ein freies (beide Geräte gleich)', r.unique && r.kept && r.sym, JSON.stringify(r));
    add('Tiere eindeutig beim Anlegen und Ändern (vergebenes Tier → freies, nie einem anderen Kind weggenommen) und beim Lesen', r.createTaken && r.setTaken && r.setFree && r.allUnique && r.stored, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Export des KOMPLETTEN Standes, Import (auch das bisherige reine Profil) ---------- */
  {
    const reg = registry([entry('p1', 'Mia', '🐰', 0), entry('pb2', 'Ben', '🐻', 5)]);
    const bens = {
      'p:pb2:profile': kid(20, { name: 'Ben' }), 'p:pb2:reise': { done: { x: 1, y: 1 }, chests: { c: 1 }, intros: {}, tries: {} }, 'p:pb2:reise-schule': { done: { s: 1 }, chests: {}, intros: {}, tries: {} },
      'p:pb2:wissenKarten': { tiere: [1, 2] }, 'p:pb2:ausmalen-fisch': { fills: { a: '#f00' }, t: 3 }, 'p:pb2:nlHints': { a: 1 }, 'p:pb2:cloudSync': { uid: 'u', hash: 'h' },
    };
    const page = await open(env, { local: Object.assign({ profile: kid(50, { name: 'Mia' }), profiles: reg, 'reise': { done: { m: 1 }, chests: {}, intros: {}, tries: {} } }, bens), picked: true });
    const r = await page.evaluate(() => {
      const Pr = LT.profiles, o = {};
      const full = JSON.parse(Pr.exportFull('pb2'));
      o.fmt = full.lernwelt === 'kind' && full.v === 2 && full.kid.id === 'pb2' && full.kid.name === 'Ben';
      o.keys = Object.keys(full.keys).sort().join();
      o.noSync = !('cloudSync' in full.keys);
      o.other = JSON.parse(Pr.exportFull('p1')).keys.reise.done.m === 1;
      o.legacy = JSON.parse(Pr.exportData('pb2')).stars === 20 && !('keys' in JSON.parse(Pr.exportData('pb2')));
      o.none = Pr.exportFull('pnone') === null;
      // Datei von Ben in ein neues Kind einspielen (Löschen → neu anlegen → laden)
      const text = Pr.exportFull('pb2');
      const parsed = Pr.parseBackup(text);
      o.parsedFull = parsed.full && parsed.kid.id === 'pb2' && !!parsed.keys.reise;
      const e = Pr.create('Neu', '🐼');
      LT.store.useProfile(e.id); // wie nach dem Wechsel (ohne Neuladen)
      LT.progress.load();
      Pr.applyBackup(parsed);
      o.restored = LT.progress.profile.stars === 20 && LT.store.get('reise').done.y === 1 && LT.store.get('reise-schule').done.s === 1 && LT.store.get('wissenKarten').tiere.length === 2 && LT.store.get('ausmalen-fisch').fills.a === '#f00' && LT.store.get('nlHints').a === 1;
      o.name = LT.progress.profile.name; // das Kind behält seinen Namen aus der Liste
      o.cloudSync = LT.store.get('cloudSync', null);
      o.p1Intact = LT.store.getFor('p1', 'profile').stars === 50 && LT.store.getFor('p1', 'reise').done.m === 1 && LT.store.getFor('pb2', 'profile').stars === 20;
      // bisheriger Profil-Export (nur Profil) wird weiter gelesen und lässt die übrigen Schlüssel in Ruhe
      LT.store.set('wissenKarten', { z: [9] });
      const legacy = Pr.parseBackup(JSON.stringify(kidLegacy()));
      o.legacyParsed = !legacy.full && legacy.profile.stars === 7;
      Pr.applyBackup(legacy);
      o.legacyApplied = LT.progress.profile.stars === 7 && LT.store.get('wissenKarten').z[0] === 9 && LT.store.get('reise').done.x === 1;
      let bad = 0;
      ['{}', '[]', 'x', JSON.stringify({ lernwelt: 'kind', keys: { profile: {} } }), JSON.stringify({ lernwelt: 'kind', keys: {} })].forEach((t) => { try { Pr.parseBackup(t); } catch (x) { bad++; } });
      o.bad = bad;
      return o;
      function kidLegacy() { return { version: 1, name: 'Fremd', stars: 7, stickers: [], games: { zaehlen: {} }, daily: {}, savedAt: 1 }; }
    });
    add('Export komplett: profile, reise, reise-schule, wissenKarten, ausmalen-*, nlHints (ohne Abgleich-Marker), Kennung des Kindes', r.fmt && r.keys === 'ausmalen-fisch,nlHints,profile,reise,reise-schule,wissenKarten' && r.noSync && r.other && r.none, JSON.stringify(r));
    add('Import komplett: alle Schlüssel kommen wieder (Sterne, Reise, Schul-Reise, Forscherbuch, Ausmalbild, Hinweise); das Kind behält seinen Namen; andere Kinder unberührt', r.parsedFull && r.restored && r.name === 'Neu' && r.p1Intact && r.cloudSync === null, JSON.stringify(r));
    add('Rückwärtskompatibel: bisheriger reiner Profil-Export wird gelesen (exportData bleibt), übrige Schlüssel bleiben unverändert; ungültige Dateien werden abgelehnt', r.legacy && r.legacyParsed && r.legacyApplied && r.bad === 5, JSON.stringify(r));
    await page.context().close();
  }
  {
    // Datei gehört erkennbar zu einem anderen Kind
    const reg = registry([entry('p1', 'Mia', '🐰', 0), entry('pb2', 'Ben', '🐻', 5)]);
    const page = await open(env, { local: { profile: kid(5, { name: 'Mia' }), profiles: reg }, picked: true });
    const r = await page.evaluate(() => {
      const Pr = LT.profiles, o = {};
      const full = (id, name) => Pr.parseBackup(JSON.stringify({ lernwelt: 'kind', v: 2, kid: { id, name, avatar: '🐻' }, keys: { profile: { games: {}, stars: 1, name } } }));
      const legacy = (name) => Pr.parseBackup(JSON.stringify({ games: {}, stars: 1, name }));
      o.sameKid = Pr.backupOwner(full('p1', 'Mia'), 'x.json');
      o.otherId = Pr.backupOwner(full('pb2', 'Ben'), 'lernwelt-fortschritt-mia-2026-01-01.json');
      o.unknownKid = Pr.backupOwner(full('pxx', 'Cleo'), null);
      o.legacyName = Pr.backupOwner(legacy('Ben'), null);
      o.legacySame = Pr.backupOwner(legacy('Mia'), 'lernwelt-fortschritt-2026.json');
      o.legacyNone = Pr.backupOwner(legacy(''), 'lernwelt-fortschritt-2026.json');
      o.fileOther = Pr.backupOwner(legacy(''), 'lernwelt-fortschritt-ben-2026-12-11.json');
      o.fileMine = Pr.backupOwner(legacy(''), 'lernwelt-fortschritt-mia-2026-12-11.json');
      o.fileBoth = Pr.backupOwner(legacy(''), 'lernwelt-fortschritt-mia-ben-2026-12-11.json');
      return o;
    });
    add('Datei-Prüfung: gleiches Kind / kein Hinweis → keine Warnung', !r.sameKid && !r.legacySame && !r.legacyNone && !r.fileMine && !r.fileBoth, JSON.stringify(r));
    add('Datei-Prüfung: Inhalt (Kind-Kennung, Name) oder Dateiname weist auf ein anderes Kind → Warnung mit Name', r.otherId && r.otherId.name === 'Ben' && r.unknownKid && r.unknownKid.name === 'Cleo' && r.legacyName && r.legacyName.name === 'Ben' && r.fileOther && r.fileOther.name === 'Ben' && r.fileOther.why === 'datei', JSON.stringify(r));
    await page.context().close();
  }
  {
    // Hinweis „Einstellungen prüfen“ für neue Kinder (nur dieses Gerät, nicht im Konto-Stand)
    const page = await open(env, { local: { profile: kid(5, { name: 'Mia' }) } });
    const r = await page.evaluate(() => {
      const Pr = LT.profiles, o = {};
      const e = Pr.create('Ben', '🐻');
      o.hinted = Pr.hints().map((x) => x.id).join() === e.id;
      o.global = LT.store.isGlobal('setupHints') && !!localStorage.getItem('lernwelt-test.setupHints') && !localStorage.getItem('lernwelt-test.p:' + e.id + ':setupHints');
      Pr.clearHint(e.id);
      o.cleared = Pr.hints().length === 0 && localStorage.getItem('lernwelt-test.setupHints') === null;
      const f = Pr.create('Cleo');
      Pr.remove(f.id);
      o.removed = Pr.hints().length === 0;
      return o;
    });
    add('neues Kind: Hinweis „Einstellungen prüfen“ gemerkt (nur geräteweit, nicht im Konto), löschbar, verschwindet mit dem Kind', r.hinted && r.global && r.cleared && r.removed, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Wechsel: erst speichern, dann Profil setzen, neu laden ---------- */
  {
    const page = await open(env, { local: { profile: kid(0), profiles: registry([entry('p1', 'Mia', '🐰', 0), entry('pb2', 'Ben', '🐻', 5)]) }, picked: true });
    await page.evaluate(() => { LT.progress.profile.stars = 12; LT.progress.save(); /* nur vorgemerkt (250 ms) */ });
    await viaReload(page, () => LT.profiles.switchTo('pb2'));
    let r = await page.evaluate(() => ({ active: LT.profiles.activeId(), prof: LT.store.profile(), stars: LT.progress.profile.stars, screen: LT.app.screen, stored: JSON.parse(localStorage.getItem('lernwelt-test.profileActive')), p1stars: (LT.store.getFor('p1', 'profile') || {}).stars }));
    add('Wechsel: speichert zuerst (vorgemerkter Stand von p1 geht nicht verloren), setzt das Profil, lädt neu', r.active === 'pb2' && r.prof === 'pb2' && r.stored === 'pb2' && r.p1stars === 12 && r.stars === 0 && r.screen === 'home', JSON.stringify(r));
    await page.evaluate(() => { LT.progress.setStars(5); LT.store.set('reise', { done: { a: 1 }, chests: {}, intros: {}, tries: {} }); LT.store.set('wissenKarten', { x: [1] }); LT.store.set('ausmalen-pic', { fills: { a: 1 }, t: 1 }); LT.store.set('nlHints', { a: 1 }); });
    const d = await dump(page);
    add('zweites Kind: Sterne, Reise, Forscherbuch, Ausmalbild, Hinweise liegen unter p:pb2:… und nicht bei p1', ['profile', 'reise', 'wissenKarten', 'ausmalen-pic', 'nlHints'].every((k) => ('p:pb2:' + k) in d) && JSON.parse(d.profile).stars === 12 && !('reise' in d) && !('wissenKarten' in d) && !('ausmalen-pic' in d) && !('nlHints' in d), Object.keys(d).join());
    await viaReload(page, () => LT.profiles.switchTo('p1'));
    r = await page.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars, reise: LT.store.get('reise', null), name: LT.progress.profile.name }));
    add('Rückwechsel: p1 hat seinen Stand, das zweite Kind hat nichts davon verändert', r.active === 'p1' && r.stars === 12 && !r.reise, JSON.stringify(r));
    await viaReload(page, () => LT.profiles.switchTo('pb2'));
    r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, reise: (LT.store.get('reise', {}) || {}).done, name: LT.progress.profile.name, cards: LT.store.get('wissenKarten', null) }));
    add('zweites Kind: Stand nach erneutem Wechsel vollständig da (Sterne, Reise, Forscherbuch, Name aus der Liste)', r.stars === 5 && r.reise && r.reise.a === 1 && r.cards && r.name === 'Ben', JSON.stringify(r));
    // Sicherung (IndexedDB) stellt Profil und Namensraum wieder her
    await page.waitForTimeout(450);
    await page.goto(env.url('/assets/icon.svg'));
    await page.evaluate(() => localStorage.clear());
    await page.goto(env.url('/index.html?test'));
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
    r = await page.evaluate(() => ({ active: LT.profiles.activeId(), stars: LT.progress.profile.stars, n: LT.profiles.count(), restored: LT.store.restored }));
    add('localStorage geleert: IndexedDB-Sicherung bringt Liste, aktives Profil und dessen Stand zurück', r.restored && r.n === 2 && r.active === 'pb2' && r.stars === 5, JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Export / Import / Zurücksetzen / Sterne nur für das aktive Profil ---------- */
  {
    const reg = registry([entry('p1', 'Mia', '🐰', 0), entry('pb2', 'Ben', '🐻', 5)]);
    const page = await open(env, { local: { profile: kid(50, { name: 'Mia' }), 'p:pb2:profile': kid(20, { name: 'Ben' }), profiles: reg, 'p:pb2:reise': { done: { x: 1 }, chests: {}, intros: {}, tries: {} } }, picked: true, query: '&profile=pb2' });
    const r = await page.evaluate(() => {
      const P = LT.progress, o = {};
      o.active = LT.store.profile();
      const exp = JSON.parse(P.exportJSON());
      o.exportStars = exp.stars;
      const other = LT.profiles.exportData('p1');
      o.otherStars = JSON.parse(other).stars;
      P.importJSON(other); // Datei von Mia in Bens Profil einspielen
      o.afterImport = P.profile.stars;
      o.p1After = LT.store.getFor('p1', 'profile').stars;
      P.setStars(33);
      o.p1AfterStars = LT.store.getFor('p1', 'profile').stars;
      P.reset();
      if (LT.reise) LT.reise.reset();
      o.afterReset = P.profile.stars;
      o.p1AfterReset = LT.store.getFor('p1', 'profile').stars;
      o.p1Name = LT.store.getFor('p1', 'profile').name;
      return o;
    });
    add('Export wirkt nur auf das aktive Kind; Export eines anderen Kindes liefert dessen Stand', r.exportStars === 20 && r.otherStars === 50, JSON.stringify(r));
    add('Import und Sterne-Einlesen wirken nur auf das aktive Kind (das andere bleibt unverändert)', r.afterImport === 50 && r.p1After === 50 && r.p1AfterStars === 50, JSON.stringify(r));
    add('„Alles zurücksetzen“ wirkt nur auf das aktive Kind', r.afterReset === 0 && r.p1AfterReset === 50 && r.p1Name === 'Mia', JSON.stringify(r));
    await page.context().close();
  }

  /* ---------- Testmodus: ?profile=<id> ---------- */
  {
    const page = await open(env, { query: '&profile=pt9' });
    const r = await page.evaluate(() => { LT.store.set('x', 1); return { p: LT.store.profile(), raw: localStorage.getItem('lernwelt-test.p:pt9:x'), plain: localStorage.getItem('lernwelt-test.x'), n: LT.profiles.count() }; });
    add('Testmodus: ?profile=<id> wählt den Namensraum (ohne Liste, Schlüssel mit Präfix)', r.p === 'pt9' && r.raw === '1' && r.plain === null && r.n === 1, JSON.stringify(r));
    await page.context().close();
    const p2 = await open(env, { query: '&profile=nix!' });
    add('Testmodus: ungültige Profil-Id wird ignoriert (p1)', (await p2.evaluate(() => LT.store.profile())) === 'p1');
    await p2.context().close();
  }

  /* ---------- Bestandsstand: 209 Sterne verlustfrei ---------- */
  {
    const legacy = {
      profile: kid(209, { name: 'Max', stickers: ['s1', 's2'], items: { zaehlen: { 3: { b: 3, d: 1, n: 4, w: 0, t: 1 } } } }),
      reise: { done: { a: 1, b: 1, c: 1 }, chests: { k: 1 }, intros: { wald: 1 }, tries: {} },
      'reise-schule': { done: {}, chests: {}, intros: {}, tries: {} },
      wissenKarten: { tiere: [1, 2] },
      'ausmalen-fisch': { fills: { a: '#f00' }, t: 5 },
      nlHints: { x: 1 },
      voiceName: 'Katja',
    };
    const page = await open(env, { local: legacy });
    const before = await dump(page);
    const r = await page.evaluate(() => ({ stars: LT.progress.profile.stars, name: LT.progress.profile.name, active: LT.profiles.activeId(), n: LT.profiles.count(), picker: LT.profiles.needPicker(), screen: LT.app.screen, reise: Object.keys((LT.store.get('reise', {}) || {}).done || {}).length }));
    add('Bestandsnutzer (209 Sterne, p1): startet wie bisher, ein Profil, kein „Wer spielt?“, nichts umgezogen', r.stars === 209 && r.name === 'Max' && r.active === 'p1' && r.n === 1 && !r.picker && r.screen === 'home' && r.reise === 3 && !Object.keys(before).some((k) => /^p:|^profiles$|^profileActive$|^profileDevice$/.test(k)), JSON.stringify(r) + Object.keys(before).join());
    const snapRaw = { profile: before.profile, reise: before.reise, wissenKarten: before.wissenKarten, 'ausmalen-fisch': before['ausmalen-fisch'], nlHints: before.nlHints, voiceName: before.voiceName };
    await page.evaluate(() => { LT.profiles.create('Lea', '🐱'); });
    const mid = await dump(page);
    add('zweites Kind anlegen berührt den Spielstand von p1 nicht (Rohwerte byte-gleich)', Object.keys(snapRaw).every((k) => mid[k] === snapRaw[k]) && JSON.parse(mid.profiles).list.find((e) => e.id === 'p1').name === 'Max', Object.keys(mid).join());
    const lea = await page.evaluate(() => LT.profiles.list().find((e) => e.name === 'Lea').id);
    await viaReload(page, (id) => LT.profiles.switchTo(id), lea);
    const r2 = await page.evaluate(() => ({ stars: LT.progress.profile.stars, name: LT.progress.profile.name, reise: Object.keys((LT.store.get('reise', {}) || {}).done || {}).length, cards: LT.store.get('wissenKarten', null) }));
    add('zweites Kind startet leer (kein Stand von p1, Name aus der Liste)', r2.stars === 0 && r2.name === 'Lea' && !r2.reise && !r2.cards, JSON.stringify(r2));
    await viaReload(page, () => LT.profiles.switchTo('p1'));
    const r3 = await page.evaluate(() => ({ stars: LT.progress.profile.stars, name: LT.progress.profile.name, stickers: LT.progress.profile.stickers.length, reise: Object.keys((LT.store.get('reise', {}) || {}).done || {}).length, cards: LT.store.get('wissenKarten', null), art: LT.store.get('ausmalen-fisch', null), items: Object.keys(LT.progress.profile.items.zaehlen).length }));
    const after = await dump(page);
    add('zurück zu p1: 209 Sterne, 54 Sticker (2 alte + 52 aus den Sternen), Reise, Forscherbuch, Ausmalbild, Lernstand vollständig', r3.stars === 209 && r3.name === 'Max' && r3.stickers === 54 && r3.reise === 3 && r3.cards && r3.cards.tiere.length === 2 && r3.art && r3.items === 1, JSON.stringify(r3));
    add('p1-Schlüssel bleiben nach Anlegen/Wechseln/Rückwechsel unpräfixiert und unverändert (außer Sticker-Abgleich ohne Inhalt)', ['reise', 'wissenKarten', 'ausmalen-fisch', 'nlHints', 'voiceName'].every((k) => after[k] === snapRaw[k]) && JSON.parse(after.profile).stars === 209, Object.keys(after).join());
    await page.context().close();
  }

  return out;
};
