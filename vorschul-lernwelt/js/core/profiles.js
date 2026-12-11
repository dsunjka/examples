/* ==========================================================================
   LT.profiles – mehrere Kinderprofile auf einem Gerät / in einem Konto.

   Warum: Zwei Kinder spielen parallel auf zwei Geräten, die App läuft u. a. als Artefakt mit EINEM
   Konto (LT.cloud). Ohne Profile würden sich die Geräte im Konto gegenseitig überschreiben.

   Schlüssel-Schema (zentral in LT.store aufgelöst, siehe js/core/storage.js):
     Profil 'p1'      – die bisherigen, unpräfixierten Schlüssel (Bestandsstand ohne Migration)
     weitere Profile  – 'p:<id>:<schlüssel>' für ALLE Schlüssel (profile, reise, reise-schule, wissenKarten, ausmalen-*, nlHints, cloudSync …)
     geräteweit       – voiceName, naturalVoiceOn, profiles (diese Liste), profileActive (aktives Profil),
                        profileDevice (Gerät gehört fest zu Profil X): nie im Konto, nie je Kind
   Liste (Schlüssel 'profiles'):
     { v: 1, list: [{ id, name, avatar, created, u }], tombs: { id: gelöscht-am-ms },
       purged: { id: ms }, cpurged: { id: ms }, savedAt }
     u = Zeitpunkt der letzten Änderung von Name/Tier (neueste gewinnt beim Abgleich);
     purged/cpurged = nur lokal: lokale Daten / Konto-Dokumente eines gelöschten Profils sind schon entfernt.
   Ohne gespeicherte Liste gibt es genau ein Profil 'p1' (virtuell, nichts wird geschrieben:
   Bestandsnutzer merken nichts).

   Wechsel: nie live umbauen. switchTo() sichert, merkt das Profil (profileActive) und lädt die Seite neu.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const S = LT.store;

  /** Tier-Bilder zur Auswahl (feste Liste, Nichtleser erkennen ihr Kind am Tier). */
  const AVATARS = ['🦊', '🐻', '🐼', '🐰', '🐱', '🐶', '🦁', '🐸', '🐵', '🐨', '🐯', '🦄'];
  const MAX = 6;
  const NAME_MAX = 20;
  const ID_RE = /^p[0-9a-z]{1,10}$/;
  const PICKED = 'lt-picked';

  const Pr = {};
  LT.profiles = Pr;
  Pr.AVATARS = AVATARS;
  Pr.MAX = MAX;
  Pr.NAME_MAX = NAME_MAX;

  const cleanName = (n) => String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  const cleanAvatar = (a, fallback) => (AVATARS.indexOf(a) >= 0 ? a : fallback || AVATARS[0]);

  /* ---------------- Liste lesen / normalisieren ---------------- */
  function normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const tombs = {};
    if (r.tombs && typeof r.tombs === 'object') Object.keys(r.tombs).forEach((id) => { if (ID_RE.test(id)) tombs[id] = Number(r.tombs[id]) || 1; });
    const seen = {};
    const list = [];
    (Array.isArray(r.list) ? r.list : []).forEach((e) => {
      if (!e || typeof e !== 'object' || !ID_RE.test(String(e.id)) || seen[e.id] || tombs[e.id]) return;
      seen[e.id] = true;
      list.push({ id: e.id, name: cleanName(e.name), avatar: cleanAvatar(e.avatar, AVATARS[list.length % AVATARS.length]), created: Number(e.created) || 0, u: Number(e.u) || 0 });
    });
    const map = (o) => { const m = {}; if (o && typeof o === 'object') Object.keys(o).forEach((id) => { if (ID_RE.test(id)) m[id] = Number(o[id]) || 1; }); return m; };
    const out = { v: 1, list, tombs, purged: map(r.purged), cpurged: map(r.cpurged), savedAt: Number(r.savedAt) || 0 };
    if (!out.list.length) { // nie ohne Kind: Standardprofil (nur wenn es nicht ausdrücklich gelöscht wurde, sonst ein neues)
      const id = out.tombs.p1 ? newId(out) : 'p1';
      out.list.push({ id, name: '', avatar: AVATARS[0], created: 0, u: 0 });
    }
    return out;
  }
  function newId(reg) {
    for (let i = 0; i < 50; i++) {
      const id = 'p' + Math.random().toString(36).slice(2, 6).padEnd(4, '0');
      if (id !== 'p1' && !reg.tombs[id] && !reg.list.some((e) => e.id === id) && !S.keysFor(id).length) return id;
    }
    return 'p' + Date.now().toString(36);
  }
  let cache = null;
  function read() {
    const raw = S.get('profiles', null);
    if (cache && cache.raw === raw) return cache.reg;
    const reg = normalize(raw);
    cache = { raw, reg };
    return reg;
  }
  function write(reg, touch) {
    reg.savedAt = touch === false ? reg.savedAt : Date.now();
    cache = null;
    S.set('profiles', reg);
    try { window.dispatchEvent(new CustomEvent('lt:profiles')); } catch (e) { /* egal */ }
  }
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const edit = (fn) => { const reg = clone(read()); const r = fn(reg); write(reg); return r; };

  /* ---------------- Abfragen ---------------- */
  Pr.list = () => read().list.map((e) => Object.assign({}, e));
  Pr.count = () => read().list.length;
  Pr.get = (id) => { const e = read().list.find((x) => x.id === id); return e ? Object.assign({}, e) : null; };
  Pr.activeId = () => S.profile();
  Pr.active = () => Pr.get(S.profile()) || { id: S.profile(), name: '', avatar: AVATARS[0], created: 0, u: 0 };
  /** Anzeigename für Erwachsene (nie leer). */
  Pr.label = (e) => { if (!e) return ''; if (e.name) return e.name; const i = read().list.findIndex((x) => x.id === e.id); return 'Kind ' + (i < 0 ? '?' : i + 1); };
  Pr.canAdd = () => Pr.count() < MAX;
  /** Registry im Format für das Konto (ohne lokale Felder). */
  Pr.toRemote = () => { const r = read(); return { v: 1, list: clone(r.list), tombs: clone(r.tombs), savedAt: r.savedAt }; };
  const sigOf = (reg) => { const r = normalize(reg); return JSON.stringify([r.list.slice().sort((a, b) => (a.id < b.id ? -1 : 1)), Object.keys(r.tombs).sort().map((k) => [k, r.tombs[k]])]); };
  Pr.sigOf = sigOf;
  Pr.snapshotHash = () => sigOf(read());
  Pr.raw = () => clone(read());
  Pr.isStored = () => S.get('profiles', null) != null;
  Pr.isDeleted = (id) => !!read().tombs[id];

  /* ---------------- Gerätebindung & Auswahl beim Start ---------------- */
  Pr.bound = () => { const b = S.get('profileDevice', null); return typeof b === 'string' && read().list.some((e) => e.id === b) ? b : null; };
  Pr.bind = function (id) {
    if (id == null) { S.remove('profileDevice'); return; }
    if (!Pr.get(id)) throw new Error('Profil unbekannt');
    S.set('profileDevice', id);
  };
  const pickedFlag = () => S.sessionPicked();
  Pr.markPicked = function () {
    let ok = false;
    try { window.sessionStorage.setItem(PICKED, '1'); ok = true; } catch (e) { /* egal */ }
    if (!ok) { try { if (!window.name) window.name = PICKED; } catch (e) { /* egal */ } }
  };
  /** „Wer spielt?“ zeigen? Nur bei mehreren Kindern, ohne feste Gerätebindung und einmal je Sitzung. */
  Pr.needPicker = () => Pr.count() > 1 && !Pr.bound() && !pickedFlag();

  /* ---------------- Start ---------------- */
  /**
   * Nach dem Start (nach LT.store.ready, vor LT.progress.load): Profil prüfen, Reste gelöschter Profile entfernen.
   * Gibt true zurück, wenn das aktive Profil gewechselt wurde.
   */
  Pr.init = function () {
    S.reselect();
    const reg = read();
    let active = S.profile();
    let changed = false;
    const testParam = LT.config.test && /[?&]profile=/.test(location.search);
    if (!testParam && !reg.list.some((e) => e.id === active)) {
      const b = Pr.bound();
      active = b || reg.list[0].id;
      S.useProfile(active);
      changed = true;
    }
    if (S.get('profileActive', null) !== active && (reg.list.length > 1 || S.get('profileActive', null) != null)) S.set('profileActive', active);
    purgeTombs();
    return changed;
  };
  /** Lokale Daten gelöschter Profile (auch von anderen Geräten gelöscht) entfernen – nie die des aktiven. */
  function purgeTombs() {
    const reg = read();
    const todo = Object.keys(reg.tombs).filter((id) => !reg.purged[id] && id !== S.profile());
    if (!todo.length) return;
    todo.forEach((id) => S.removeProfile(id));
    edit((r) => { todo.forEach((id) => { r.purged[id] = Date.now(); }); });
  }
  Pr.purgeTombs = purgeTombs;

  /* ---------------- Änderungen (nur über den Elternbereich) ---------------- */
  /** Name des laufenden Kindes in die Liste übernehmen, falls dort noch keiner steht (Bestandsprofil p1). */
  function adoptName(reg) {
    const e = reg.list.find((x) => x.id === S.profile());
    if (!e || e.name) return;
    const p = S.get('profile', null);
    if (p && typeof p.name === 'string' && cleanName(p.name)) { e.name = cleanName(p.name); e.u = Date.now(); }
  }
  Pr.create = function (name, avatar) {
    if (!Pr.canAdd()) throw new Error('Höchstens ' + MAX + ' Kinder');
    return edit((reg) => {
      adoptName(reg);
      const used = reg.list.map((e) => e.avatar);
      const free = AVATARS.filter((a) => used.indexOf(a) < 0);
      const e = { id: newId(reg), name: cleanName(name), avatar: cleanAvatar(avatar, free[0] || AVATARS[reg.list.length % AVATARS.length]), created: Date.now(), u: Date.now() };
      reg.list.push(e);
      return Object.assign({}, e);
    });
  };
  Pr.rename = function (id, name) {
    const ok = edit((reg) => {
      const e = reg.list.find((x) => x.id === id);
      if (!e) return false;
      e.name = cleanName(name); e.u = Date.now();
      return true;
    });
    if (ok) { // der Name steht auch im Spielstand des Kindes (wird beim Loben vorgelesen)
      const n = cleanName(name);
      if (id === S.profile()) { if (LT.progress && LT.progress.profile.name !== n) { LT.progress.profile.name = n; LT.progress.save(true); } }
      else { const pr = S.getFor(id, 'profile', null); if (pr && pr.name !== n) { pr.name = n; S.setFor(id, 'profile', pr); } }
    }
    return ok;
  };
  /** Name des AKTIVEN Kindes ändern (Namensfeld im Elternbereich): nur eintragen, wenn es überhaupt mehrere gibt. */
  Pr.renameActive = function (name) {
    if (Pr.count() < 2) return false;
    return Pr.rename(S.profile(), name);
  };
  Pr.setAvatar = function (id, avatar) {
    return edit((reg) => {
      const e = reg.list.find((x) => x.id === id);
      if (!e || AVATARS.indexOf(avatar) < 0) return false;
      e.avatar = avatar; e.u = Date.now();
      return true;
    });
  };
  /** Spielstand eines Profils als Datei-Text (wie LT.progress.exportJSON); null, wenn es noch nichts gibt. */
  Pr.exportData = function (id) {
    const p = id === S.profile() && LT.progress ? LT.progress.profile : S.getFor(id, 'profile', null);
    return p ? JSON.stringify(p, null, 2) : null;
  };
  /**
   * Profil löschen (Rückfragen stellt der Elternbereich): Grabstein in der Liste, lokale Daten weg.
   * Das letzte Kind kann nicht gelöscht werden. Ist es das aktive, muss danach neu geladen werden (Pr.afterRemoveActive).
   * Konto-Dokumente entfernt LT.cloud beim nächsten Abgleich (cpurged), eine letzte Sicherheitskopie bleibt.
   */
  Pr.remove = function (id) {
    if (Pr.count() < 2 || !Pr.get(id)) return false;
    const wasActive = id === S.profile();
    edit((reg) => {
      reg.list = reg.list.filter((e) => e.id !== id);
      reg.tombs[id] = Date.now();
    });
    if (S.get('profileDevice', null) === id) S.remove('profileDevice');
    if (!wasActive) {
      S.removeProfile(id);
      edit((r) => { r.purged[id] = Date.now(); });
    } else {
      // das gespielte Profil: Daten erst nach dem Wechsel entfernen (Pr.init beim nächsten Start)
      const first = read().list[0].id;
      S.set('profileActive', first);
    }
    return wasActive ? 'active' : true;
  };

  /* ---------------- Wechsel ---------------- */
  /** Sichern, Profil merken, neu laden. Bricht nichts ab: ohne Konto/ohne Antwort geht es nach kurzer Wartezeit trotzdem weiter. */
  Pr.switchTo = function (id, opts) {
    opts = opts || {};
    if (!Pr.get(id)) return Promise.reject(new Error('Profil unbekannt'));
    try { if (LT.progress && LT.progress.flush) LT.progress.flush(); } catch (e) { /* egal */ }
    Pr.markPicked();
    const go = () => {
      S.set('profileActive', id);
      Pr.lastSwitch = id;
      const done = () => { if (opts.reload === false) return; try { location.reload(); } catch (e) { /* egal */ } };
      return Promise.resolve(S.flush ? S.flush() : null).then(done, done);
    };
    if (id === S.profile()) { Pr.lastSwitch = id; return Promise.resolve(false); }
    const cloud = LT.cloud && LT.cloud.available && LT.cloud.available() && LT.cloud.saveNow;
    const wait = cloud ? Promise.race([LT.cloud.saveNow().catch(() => null), new Promise((r) => setTimeout(r, opts.cloudWaitMs == null ? 3000 : opts.cloudWaitMs))]) : Promise.resolve();
    return wait.then(go).then(() => true);
  };

  /* ---------------- Abgleich mit dem Konto (LT.cloud) ---------------- */
  /**
   * Vereinigung zweier Listen (rein, testbar): nie ein Kind verlieren; gelöscht wird nur mit Grabstein
   * (eine Seite hat ausdrücklich gelöscht); je Kind gewinnt die neuere Änderung von Name/Tier (u).
   */
  Pr.merge = function (a, b) {
    const A = normalize(a), B = b ? normalize(b) : null;
    if (!B) return A;
    const tombs = Object.assign({}, A.tombs);
    Object.keys(B.tombs).forEach((id) => { tombs[id] = Math.max(tombs[id] || 0, B.tombs[id]); });
    const byId = {};
    const order = [];
    A.list.concat(B.list).forEach((e) => {
      if (tombs[e.id]) return;
      const cur = byId[e.id];
      if (!cur) { byId[e.id] = Object.assign({}, e); order.push(e.id); return; }
      if (e.u > cur.u || (e.u === cur.u && !cur.name && e.name)) byId[e.id] = Object.assign({}, e, { created: cur.created && e.created ? Math.min(cur.created, e.created) : cur.created || e.created });
      else cur.created = cur.created && e.created ? Math.min(cur.created, e.created) : cur.created || e.created;
    });
    // Reihenfolge: nach Anlegezeit (p1 = 0 zuerst), stabil
    const list = order.map((id) => byId[id]).sort((x, y) => x.created - y.created);
    return normalize({ list, tombs, purged: A.purged, cpurged: A.cpurged, savedAt: Math.max(A.savedAt, B.savedAt) });
  };
  /** Zusammengeführte Liste lokal übernehmen (aus dem Konto); ohne Änderung wird nichts geschrieben. */
  Pr.applyMerged = function (merged) {
    const cur = read();
    const next = normalize(merged);
    if (sigOf(cur) === sigOf(next)) return false;
    write(next, false);
    purgeTombs();
    return true;
  };
  /** Konto-Dokumente gelöschter Profile: welche müssen noch entfernt werden? */
  Pr.pendingCloudPurge = () => { const r = read(); return Object.keys(r.tombs).filter((id) => !r.cpurged[id]); };
  Pr.markCloudPurged = (id) => edit((r) => { r.cpurged[id] = Date.now(); });
  /** Registry nur für Tests/Konto neu lesen (Zwischenspeicher verwerfen). */
  Pr._reset = () => { cache = null; };
})();
