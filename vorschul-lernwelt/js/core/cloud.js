/* ==========================================================================
   LT.cloud – zusätzliche Sicherung des Spielstands im Konto der angemeldeten Person.

   Warum: Als claude.ai-Artefakt läuft die App in einem eingebetteten Rahmen, in dem Browser den
   Speicher (localStorage UND IndexedDB, siehe LT.store) gern verwerfen. Die Artefakt-Fähigkeiten
   „db“ und „user“ legen den Stand deshalb zusätzlich serverseitig ab – privat im Teilbaum
   data/users/<id>/ des Betrachters (kein anderer, auch nicht die Besitzerin, kann ihn lesen).
   Ohne window.claude, ohne Anmeldung oder ohne die Fähigkeiten tut dieses Modul nichts: die App
   arbeitet dann wie bisher nur mit dem Gerätespeicher. Das Kind sieht davon nichts.

   Mehrere Kinder (js/core/profiles.js): Je Profil ein eigener Stand. Nur das AKTIVE Profil dieses Geräts wird
   abgeglichen (das Profil wechselt nie im Betrieb: Wechsel = Neuladen), zusätzlich die Liste der Profile.
     Profil p1 (Standard)  : Dokumente wie unten (state, s-<hash>, backup-<ms>, b<ms>-<i>) – unverändert
     weitere Profile       : dieselben Namen mit Präfix '<profil-id>.' (z. B. p3k9.state, p3k9.s-<hash>, p3k9.backup-<ms>)
     profiles              : die Liste der Kinder { v, list: [{ id, name, avatar, created, u }], tombs: { id: ms }, savedAt, device, writtenAt }
   Die Listen werden vereinigt (nie ein Kind verloren; gelöscht wird nur mit Grabstein; je Kind gewinnt die neuere
   Änderung u). Ein gelöschtes Profil verliert seine Konto-Dokumente bis auf EINE letzte Sicherheitskopie.
   Marker cloudSync, startedFresh/everSynced und alle Schutzregeln gelten je Profil (cloudSync liegt im Namensraum des Profils).

   Datenformat eines Profil-Stands (Sammlung data/users/<id>, Dokumente = gerade Segmentzahl):
     state              Kopf: { v, savedAt, rev, hash, bytes, parts: [id …], device, writtenAt, progress, stars }
     s-<hash>           Teil des Stands: { i, s: "<Textstück>", t: <Schreibzeit ms> } – Stand = JSON-Text, in Stücke ≤ 200 000 Byte
                        geteilt (Dokumentgrenze 256 KiB). Inhaltsadressiert: gleiche Stücke werden nicht neu geschrieben.
     backup-<ms>        Kopf einer Sicherheitskopie { v, kind: 'local'|'server', savedAt, hash, bytes, parts, writtenAt, stars, progress }
     b<ms>-<i>          Teile einer Sicherheitskopie (höchstens 3 Kopien bleiben)
   Der Stand-Text ist { v: 1, keys: { profile, reise, 'reise-schule', wissenKarten, ausmalen-… } } – alle LT.store-
   Schlüssel außer gerätebezogenen (EXCLUDE). Der Kopf wird ZULETZT geschrieben: ein halb geschriebener Stand ist nie sichtbar.

   Konfliktregel (decide): gleicher Inhalt (hash) → nichts. Lokal leer/frisch → Konto gewinnt. Seit der letzten
   Abstimmung (lokal gemerkt: cloudSync.hash) nur lokal geändert → hochladen; nur das Konto geändert → laden.
   Beide geändert oder unbekannt → der HÖHERE Fortschritt gewinnt (progressValue: Sterne + erledigte Reise-Stationen×10
   + Sticker); liegen beide Werte innerhalb von 5 % beieinander (oder ist ein Wert unbekannt), der NEUERE Zeitstempel
   (profile.savedAt), bei Gleichstand der lokale. Vor jedem Überschreiben (lokal oder Konto) wird der überschriebene
   Stand als backup-<ms> abgelegt; Eltern können eine der letzten 3 Kopien wiederherstellen (listBackups/restoreBackup).
   Startschutz: War der lokale Stand beim Start frisch und gab es noch nie einen erfolgreichen Abgleich
   (startedFresh && !everSynced), wird ein nicht-leeres Konto NIE überschrieben (Zustand „behind“); der Start-Abgleich
   wird mit Wartezeiten (cfg.retryMs) wiederholt, solange das Kind auf Titel/Weltkarte/Elternbereich ist, und
   importiert dann den Konto-Stand (lokaler Stand vorher als Sicherheitskopie).
   Teile anderer Geräte: Aufräumen löscht nur Teile, die älter als 10 Minuten sind (Zeitstempel t im Teil).
   Pro Dokument gibt es eine Schreibsperre im Modul: auch ein nach Zeitüberschreitung noch laufendes Schreiben
   blockiert ein zweites auf dasselbe Dokument, bis es fertig ist (landet es spät, gilt sein Stand als bekannt).
   Nie wird vor der ersten erfolgreichen Leseantwort des Servers (fromCache: false) geschrieben; jeder
   Schreibvorgang liest zuerst den Kopf neu (anderes Gerät dazwischen?). Pro Dokument höchstens ein Schreibvorgang
   gleichzeitig (ein einziger, nacheinander laufender Ablauf), nur bei geändertem Inhalt.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const TEST = !!(LT.config && LT.config.test);
  const params = new URLSearchParams(location.search);
  const STUB = params.get('cloud') === 'stub';
  const C = {};
  LT.cloud = C;

  /** Einstellungen (Tests dürfen sie ändern). */
  const cfg = (C._cfg = {
    debounceMs: TEST ? 120 : 5000, // Wartezeit nach der letzten Änderung bis zum Hochladen
    timeoutMs: TEST ? 1500 : 10000, // Zeitlimit je Abschnitt (Lesen / Schreiben)
    chunkBytes: 200000, // Größe eines Teil-Dokuments (Grenze der Datenbank: 256 KiB)
    keepBackups: 3,
    reload: true, // nach einem Import neu laden (Tests: false = nur neu aufbauen)
    retryMs: [15000, 30000, 60000, 60000, 60000], // Wiederholung des Start-Abgleichs (höchstens so viele Versuche)
    garbageMinAgeMs: 10 * 60 * 1000, // fremde Teile jünger als das werden nie gelöscht
  });
  if (TEST && LT.config.cloud && typeof LT.config.cloud === 'object') Object.assign(cfg, LT.config.cloud); // Tests: window.LT = { config: { cloud: {…} } } vor dem Laden
  /** Schlüssel, die nicht ins Konto gehören (gerätebezogen) bzw. nur Verwaltung sind. */
  const EXCLUDE = ['voiceName', 'naturalVoiceOn', 'cloudSync', 'profiles', 'profileActive', 'profileDevice', 'setupHints'];
  const MARK = 'lt-cloud';

  /* ---------------- Zustand ---------------- */
  const state = {
    phase: 'off', // off | loading | ok | anon | error | behind
    syncedAt: 0, // letzter bestätigter Abgleich / letztes Sichern (ms)
    message: '', // kurzer Hinweis für Erwachsene (Fehler, „anderer Stand im Konto“)
  };
  let db = null;
  let base = null; // 'data/users/<id>'
  let uid = null;
  let started = false;
  let importing = false; // wir schreiben selbst in LT.store (kein Hochladen auslösen)
  let known = null; // { hash } Stand, der laut letztem Abgleich im Konto liegt
  let timer = null;
  let syncing = null; // laufender Ablauf (nur einer)
  let again = false; // während des Ablaufs hat sich etwas geändert
  let startedFresh = null; // war der lokale Stand beim ersten Abgleich frisch? (null = noch unbekannt)
  let everSynced = false; // gab es schon einen erfolgreichen Abgleich (Konto gelesen UND Entscheidung ausgeführt)?
  let retryTimer = null;
  let retryCount = 0;
  const locks = new Map(); // Dokumentpfad → laufender Schreibvorgang (Doc-Sperre)
  let regKnown = null; // Signatur der Profilliste beim letzten erfolgreichen Abgleich
  /* Erste Lesung des Kontos für den Start („Wer spielt?“, siehe LT.profiles.accountState): 'pending' (läuft), 'read' (Kinderliste UND
     Stand gelesen, Entscheidung ausgeführt), 'failed' (Konto da, aber nicht lesbar/Abgleich unvollständig: ein Retry folgt), 'none' (kein Konto). */
  let regState = 'pending';
  let regOk = false; // die Kinderliste wurde im aktuellen Start-Abgleich wirklich vom Server gelesen
  const device = 'd' + Math.random().toString(36).slice(2, 10);
  const stats = (C.stats = { writes: 0, reads: 0, syncs: 0, imports: 0, backups: 0 });

  function setState(patch) {
    Object.assign(state, patch);
    try { window.dispatchEvent(new CustomEvent('lt:cloud', { detail: C.status() })); } catch (e) { /* egal */ }
  }
  /** Für den Elternbereich: Zustand und fertiger Text. */
  C.status = function () {
    const t = state.syncedAt ? new Date(state.syncedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '';
    let text;
    let icon = '☁️';
    switch (state.phase) {
      case 'ok': text = 'Im Konto gesichert' + (t ? ', ' + t + ' Uhr' : ''); break;
      case 'loading': text = 'Verbinde mit dem Konto …'; break;
      case 'behind': icon = '⚠️'; text = state.message || 'Im Konto liegt ein anderer Stand.'; break;
      case 'error': icon = '⚠️'; text = 'Konto-Sicherung gerade nicht möglich' + (state.message ? ' (' + state.message + ')' : '') + '. Der Spielstand bleibt auf diesem Gerät.'; break;
      default: icon = '📱'; text = 'Nur auf diesem Gerät (nicht angemeldet)';
    }
    return { phase: state.phase, syncedAt: state.syncedAt, message: state.message, icon, text };
  };
  /** Läuft die App in einer Umgebung mit Konto-Fähigkeiten (window.claude)? Nur dann zeigt der Elternbereich etwas. */
  C.available = () => (!TEST || STUB) && !!(window.claude && typeof window.claude.use === 'function');
  function setReg(v) {
    if (regState === v) return;
    regState = v;
    try { window.dispatchEvent(new CustomEvent('lt:cloudreg', { detail: v })); } catch (e) { /* egal */ }
  }
  /** Erste Konto-Lesung für den Start: 'none' (kein Konto), 'pending', 'read' oder 'failed' (siehe regState). */
  C.registryState = () => (C.available() ? regState : 'none');

  /* ---------------- Helfer ---------------- */
  /** 53-Bit-Prüfsumme (cyrb53) als Text – für Vergleich und Teil-Namen, keine Sicherheitsfunktion. */
  function hash53(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + '.' + str.length.toString(36);
  }
  const bytes = (s) => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).length : s.length * 3);
  /** Text in Stücke teilen, deren JSON-Form höchstens max Byte hat; trennt nie ein Ersatzzeichenpaar. */
  function split(str, max) {
    const out = [];
    let i = 0;
    while (i < str.length) {
      let n = Math.min(str.length - i, Math.max(8, Math.floor(max / 3)));
      let piece = str.substr(i, n);
      while (n > 1 && bytes(JSON.stringify(piece)) > max) {
        n = Math.max(1, Math.floor(n * 0.9));
        piece = str.substr(i, n);
      }
      const last = piece.charCodeAt(piece.length - 1);
      if (piece.length > 1 && last >= 0xd800 && last <= 0xdbff) piece = piece.slice(0, -1);
      out.push(piece);
      i += piece.length;
    }
    return out;
  }
  C._split = split;
  C._hash = hash53;
  const included = (k) => EXCLUDE.indexOf(k) < 0;

  /** Hat ein Reise-/Sammel-Wert echten Inhalt? (Leere Gerüste zählen nicht.) */
  function hasContent(k, v) {
    if (!v || typeof v !== 'object') return !!v;
    if (k === 'reise' || k === 'reise-schule') return Object.keys(v.done || {}).length > 0 || Object.keys(v.chests || {}).length > 0;
    return Object.keys(v).some((x) => hasContent(x, v[x]));
  }
  /** „Frisch“: noch nichts gespielt – darf nie einen vorhandenen Konto-Stand überschreiben. */
  function isFresh(keys) {
    const others = Object.keys(keys).filter((k) => k !== 'profile' && k !== 'nlHints');
    if (others.some((k) => hasContent(k, keys[k]))) return false;
    const p = keys.profile;
    if (!p) return true;
    const n = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);
    return !(p.stars > 0 || p.bonusStickers > 0 || n(p.games) || n(p.items) || n(p.vocab) || (p.stickers && p.stickers.length));
  }
  /** Fortschrittswert eines Stands (keys = { profile, reise, 'reise-schule', … }): Sterne + erledigte Stationen × 10 + Sticker. */
  function progressValue(keys) {
    keys = keys || {};
    const p = keys.profile || {};
    const n = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);
    const stars = Math.max(0, Number(p.stars) || 0);
    const stations = n(keys.reise && keys.reise.done) + n(keys['reise-schule'] && keys['reise-schule'].done);
    const stickers = Array.isArray(p.stickers) ? p.stickers.length : 0;
    return stars + stations * 10 + stickers;
  }
  C._progress = progressValue;
  /** Kurzdaten aus einem Stand-Text (für Kopf/Sicherheitskopie): { stars, progress } oder null. */
  function summarize(payload) {
    try { const k = JSON.parse(payload).keys || {}; return { stars: Math.max(0, Number((k.profile || {}).stars) || 0), progress: progressValue(k), name: String((k.profile || {}).name || '').slice(0, 20) }; } catch (e) { return null; }
  }
  /** Lokaler Stand als { payload, hash, stamp, fresh, keys, progress }. */
  function localSnapshot() {
    try { if (LT.progress && LT.progress.flush) LT.progress.flush(); } catch (e) { /* egal */ }
    const keys = {};
    LT.store.keys().filter(included).sort().forEach((k) => {
      const v = LT.store.get(k, null);
      if (v === null || v === undefined) return;
      if (k === 'profile' && v && typeof v === 'object') { const c = Object.assign({}, v); delete c.savedAt; keys[k] = c; } else keys[k] = v;
    });
    const payload = JSON.stringify({ v: 1, keys });
    const prof = LT.store.get('profile', null);
    // Altprofil ohne savedAt: Stempel 0 (gilt als ältester Stand; der Gerätezeitpunkt wäre durch jedes Speichern „neu“)
    const stamp = (prof && Number(prof.savedAt)) || 0;
    return { payload, hash: hash53(payload), stamp, fresh: isFresh(keys), keys, progress: progressValue(keys) };
  }
  function readSync() {
    const cs = LT.store.get('cloudSync', null);
    return cs && cs.uid === uid && cs.hash ? cs : null;
  }
  function writeSync(hash, savedAt) {
    importing = true;
    try { LT.store.set('cloudSync', { uid, hash, savedAt: savedAt || 0, t: Date.now() }); } finally { importing = false; }
  }

  /** Ein Abschnitt mit Zeitlimit; nach Ablauf gilt run.dead, und alles Weitere des Abschnitts bricht ab. */
  function timed(fn) {
    const run = { dead: false, subs: [] };
    run.deadP = new Promise((_, rej) => { run.kill = rej; });
    run.deadP.catch(() => {});
    return new Promise((resolve, reject) => {
      const to = setTimeout(() => {
        run.dead = true;
        const te = new Error('abgebrochen');
        te.code = 'timeout';
        run.kill(te);
        run.subs.forEach((off) => { try { off(); } catch (e) { /* egal */ } });
        const e = new Error('Zeitüberschreitung');
        e.code = 'timeout';
        reject(e);
      }, cfg.timeoutMs);
      Promise.resolve().then(() => fn(run)).then(
        (v) => { clearTimeout(to); run.subs.forEach((off) => { try { off(); } catch (e) { /* egal */ } }); resolve(v); },
        (e) => { clearTimeout(to); run.subs.forEach((off) => { try { off(); } catch (x) { /* egal */ } }); reject(e); }
      );
    });
  }
  const alive = (run) => { if (run.dead) { const e = new Error('abgebrochen'); e.code = 'timeout'; throw e; } };
  /** Aufruf an die Datenbank; bei „unavailable“ einmal nach kurzer Pause wiederholen. */
  async function call(run, fn) {
    try { alive(run); return await fn(); } catch (e) {
      if (e && e.code === 'unavailable' && !run.dead) {
        await new Promise((r) => setTimeout(r, 200 + Math.random() * 300));
        alive(run);
        return fn();
      }
      throw e;
    }
  }
  const myPid = () => (LT.store && LT.store.profile ? LT.store.profile() : 'p1');
  /** Dokumentname im Konto: Profil p1 unverändert, andere mit Präfix '<id>.'; die Profilliste ist geräteübergreifend. */
  const nm = (name, p) => { p = p || myPid(); return name === 'profiles' || p === 'p1' ? name : p + '.' + name; };
  const OTHER = /^p[0-9a-z]{1,10}\./;
  const ref = (name, p) => db.doc(base + '/' + nm(name, p));

  /** Dokument lesen; nur eine vom Server bestätigte Antwort (fromCache: false) zählt. */
  async function readDoc(run, name, p) {
    const r = ref(name, p);
    stats.reads++;
    let snap = await call(run, () => r.get());
    alive(run);
    if (snap && snap.metadata && snap.metadata.fromCache) {
      snap = await new Promise((resolve, reject) => {
        let done = false, off = null;
        const fin = () => { done = true; if (off) { try { off(); } catch (e) { /* egal */ } } };
        off = r.onSnapshot((s) => { if (!done && !(s.metadata && s.metadata.fromCache)) { fin(); resolve(s); } }, (e) => { if (!done) { fin(); reject(e); } });
        if (done) { try { off(); } catch (e) { /* egal */ } } else run.subs.push(off);
      });
      alive(run);
    }
    return snap;
  }
  /** Doc-Sperre: je Dokument höchstens ein Schreibvorgang. Ein nach Zeitüberschreitung noch laufender blockiert den nächsten. */
  async function locked(run, name, fn, p) {
    const path = base + '/' + nm(name, p);
    while (locks.has(path)) {
      await Promise.race([locks.get(path), run.deadP]);
      alive(run);
    }
    alive(run);
    const job = Promise.resolve().then(fn);
    const slot = job.then(() => {}, () => {}).then(() => { if (locks.get(path) === slot) locks.delete(path); });
    locks.set(path, slot);
    return job;
  }
  async function putDoc(run, name, data, p) {
    const myUid = uid;
    await locked(run, name, async () => {
      stats.writes++;
      await call({ dead: false }, () => ref(name, p).set(data)); // läuft zu Ende, auch wenn der Abschnitt abgelaufen ist
      if (run.dead && name === 'state' && (!p || p === myPid()) && data && data.hash && uid === myUid) {
        // Verspätet gelandet: der Kopf liegt jetzt im Konto – als bekannt zählen (kein zweites Schreiben desselben Stands)
        known = { hash: data.hash };
        writeSync(data.hash, data.savedAt);
        stats.late = (stats.late || 0) + 1;
      }
    }, p);
    alive(run);
  }
  async function delDoc(run, name, p) {
    await locked(run, name, () => call({ dead: false }, () => ref(name, p).delete()), p);
    alive(run);
  }
  /** Alle Dokumente EINES Profils (Standard: das aktive) mit Namen ohne Präfix – nur wenn der Server vollständig antwortet, sonst null. */
  async function listDocs(run, p) {
    p = p || myPid();
    const snap = await call(run, () => db.collection(base).get());
    alive(run);
    if (!snap || (snap.metadata && snap.metadata.fromCache)) return null;
    const out = [];
    snap.docs.forEach((d) => {
      let id = d.id;
      if (id === 'profiles') return;
      if (p === 'p1') { if (OTHER.test(id)) return; } else { if (id.indexOf(p + '.') !== 0) return; id = id.slice(p.length + 1); }
      out.push({ id, data: d.data() || {} });
    });
    return out;
  }

  /* ---------------- Konto-Stand lesen / schreiben ---------------- */
  /** Kopf (und mit full auch den Stand-Text) lesen. Rückgabe: { empty } | { meta, payload? }. */
  async function readServer(run, full, p) {
    const snap = await readDoc(run, 'state', p);
    if (!snap.exists) return { empty: true };
    const meta = snap.data() || {};
    if (!meta.hash || !Array.isArray(meta.parts)) throw new Error('Konto-Stand unlesbar');
    const out = { meta };
    if (full) out.payload = await readParts(run, meta, p);
    return out;
  }
  async function readParts(run, meta, p) {
    let text = '';
    for (const id of meta.parts) {
      const s = await readDoc(run, id, p);
      if (!s.exists || typeof (s.data() || {}).s !== 'string') throw new Error('Teil fehlt: ' + id);
      text += s.data().s;
    }
    if (hash53(text) !== meta.hash) throw new Error('Prüfsumme stimmt nicht');
    return text;
  }
  /** Stand ablegen: erst die fehlenden Teile, ganz zuletzt den Kopf. */
  async function pushState(run, snap, prevMeta) {
    const chunks = split(snap.payload, cfg.chunkBytes);
    const have = new Set((prevMeta && prevMeta.parts) || []);
    const ids = [];
    for (let i = 0; i < chunks.length; i++) {
      const id = 's-' + hash53(chunks[i]);
      ids.push(id);
      if (!have.has(id) && ids.indexOf(id) === ids.length - 1) await putDoc(run, id, { i, s: chunks[i], t: Date.now() });
    }
    const savedAt = snap.stamp || Date.now();
    await putDoc(run, 'state', { v: 1, savedAt, rev: ((prevMeta && prevMeta.rev) || 0) + 1, hash: snap.hash, bytes: bytes(snap.payload), parts: ids, device, writtenAt: Date.now(), progress: snap.progress, stars: Math.max(0, Number((snap.keys.profile || {}).stars) || 0) });
    return { savedAt, ids };
  }
  /** Sicherheitskopie ablegen (Kopf zuletzt); überzählige alte Kopien löschen. */
  async function writeBackup(run, payload, hash, savedAt, kind, p, keep) {
    keep = keep || cfg.keepBackups;
    const docs = await listDocs(run, p).catch((e) => { if (run.dead) throw e; return null; });
    const heads = docs ? docs.filter((d) => /^backup-\d+$/.test(d.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })) : [];
    if (heads.length && heads[heads.length - 1].data.hash === hash) return; // gleicher Stand schon gesichert
    const t = Date.now();
    const chunks = split(payload, cfg.chunkBytes);
    const ids = chunks.map((_, i) => 'b' + t + '-' + i);
    for (let i = 0; i < chunks.length; i++) await putDoc(run, ids[i], { i, s: chunks[i], t }, p);
    const sum = summarize(payload) || {};
    const head = { v: 1, kind, savedAt: savedAt || 0, hash, bytes: bytes(payload), parts: ids, writtenAt: t, stars: sum.stars, progress: sum.progress };
    if (kind === 'deleted' && sum.name) head.name = sum.name; // Name des gelöschten Kindes (für „Gelöschtes Kind wiederherstellen“)
    await putDoc(run, 'backup-' + t, head, p);
    stats.backups++;
    const old = heads.slice(0, Math.max(0, heads.length + 1 - keep));
    for (const h of old) {
      for (const id of h.data.parts || []) await delDoc(run, id, p).catch(() => {});
      await delDoc(run, h.id, p).catch(() => {});
    }
  }
  /** Verwaiste Teile des Stands entfernen (best effort). */
  async function collectGarbage(run, keepIds, force) {
    const docs = await listDocs(run).catch((e) => { if (run.dead) throw e; return null; });
    if (!docs) return;
    const keep = new Set(keepIds);
    if (!force) {
      // Hat ein anderes Gerät inzwischen einen neuen Kopf geschrieben, bleiben auch dessen Teile
      try { const head = await readServer(run, false); if (head.meta) head.meta.parts.forEach((id) => keep.add(id)); } catch (e) { if (run.dead) throw e; return; }
    }
    const now = Date.now();
    for (const d of docs) {
      if (!/^s-/.test(d.id) || keep.has(d.id)) continue;
      // Nur eigene/alte Teile: ein Teil ohne oder mit jungem Zeitstempel könnte gerade von einem anderen Gerät geschrieben sein
      if (!force && !(Number(d.data.t) > 0 && now - Number(d.data.t) > cfg.garbageMinAgeMs)) continue;
      await delDoc(run, d.id).catch(() => {});
    }
  }

  /* ---------------- Profilliste (Kinder) ---------------- */
  /** Liste der Kinder mit dem Konto vereinigen (Doc 'profiles'); bei Bedarf zurückschreiben. */
  async function syncRegistry(run) {
    const Pr = LT.profiles;
    if (!Pr) return;
    for (let round = 0; round < 2; round++) {
      const snap = await readDoc(run, 'profiles');
      regOk = true;
      const remote = snap.exists ? snap.data() : null;
      const merged = Pr.merge(Pr.raw(), remote);
      if (Pr.applyMerged(merged)) stats.regMerges = (stats.regMerges || 0) + 1;
      const remoteSig = remote ? Pr.sigOf(remote) : null;
      const mergedSig = Pr.sigOf(merged);
      // nur schreiben, wenn es etwas zu sagen gibt (Bestandsnutzer mit einem Kind schreiben nichts)
      if (remoteSig !== mergedSig && (remote || Pr.isStored() || merged.list.length > 1 || Object.keys(merged.tombs).length)) {
        const r = Pr.toRemote();
        await putDoc(run, 'profiles', { v: 1, list: r.list, tombs: r.tombs, savedAt: Date.now(), device, writtenAt: Date.now() });
        stats.regWrites = (stats.regWrites || 0) + 1;
        if (round === 0) continue; // kurz gegenprüfen: hat ein anderes Gerät gleichzeitig geschrieben?
      }
      break;
    }
    regKnown = Pr.snapshotHash();
    await purgeDeleted(run);
  }
  /** Konto-Dokumente gelöschter Kinder entfernen; EINE letzte Sicherheitskopie (der letzte Stand) bleibt. */
  async function purgeDeleted(run) {
    const Pr = LT.profiles;
    for (const id of Pr.pendingCloudPurge()) {
      if (id === myPid() && !Pr.isDeleted(id)) continue;
      const docs = await listDocs(run, id);
      if (!docs) continue; // Server hat nicht vollständig geantwortet: später
      const head = docs.find((d) => d.id === 'state');
      if (head && head.data.hash && Array.isArray(head.data.parts)) {
        let payload = null;
        try { payload = await readParts(run, head.data, id); } catch (e) { if (run.dead) throw e; }
        if (payload) await writeBackup(run, payload, head.data.hash, head.data.savedAt, 'deleted', id, 1);
      }
      const left = await listDocs(run, id);
      if (!left) continue;
      const backs = left.filter((d) => /^backup-\d+$/.test(d.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
      const keepDocs = new Set();
      if (backs.length) { const k = backs[backs.length - 1]; keepDocs.add(k.id); (k.data.parts || []).forEach((x) => keepDocs.add(x)); }
      for (const d of left) { if (!keepDocs.has(d.id)) await delDoc(run, d.id, id).catch((e) => { if (run.dead) throw e; }); }
      Pr.markCloudPurged(id);
      stats.purged = (stats.purged || 0) + 1;
    }
  }
  /** Mehrere Kinder und noch keine Wahl in dieser Sitzung (Gerät nicht fest zugeordnet): Wer spielt, ist offen (mit einem Kind nie). */
  const unconfirmedKid = () => !!LT.profiles && LT.profiles.ambiguous();
  const regDirty = () => !!LT.profiles && regKnown !== LT.profiles.snapshotHash();
  /** Abschnitt „Kinder-Liste“ eines Abgleichs: Fehler hier dürfen den Stand-Abgleich nicht verhindern. */
  async function regPhase() {
    if (!LT.profiles) return;
    try { await timed((run) => syncRegistry(run)); } catch (e) { stats.regErrors = (stats.regErrors || 0) + 1; }
  }

  /* ---------------- Entscheidung ---------------- */
  /** Reine Entscheidungsfunktion (testbar): welche Richtung gewinnt? Siehe Kopfkommentar.
      guard = true: Startschutz (startedFresh && !everSynced) – ein nicht-leeres Konto wird nie überschrieben. */
  function decide(local, server, cs, guard) {
    if (server.empty) return local.fresh ? { action: 'noop', why: 'beides leer' } : { action: 'push', why: 'Konto leer' };
    const sh = server.meta.hash;
    if (sh === local.hash) return { action: 'noop', why: 'gleicher Stand' };
    if (local.fresh) return { action: 'import', why: 'lokal leer' };
    if (guard) return { action: 'import', why: 'Konto noch nie gelesen', backupLocal: true, guarded: true };
    if (cs && cs.hash === sh) return { action: 'push', why: 'nur lokal geändert' };
    if (cs && cs.hash === local.hash) return { action: 'import', why: 'nur Konto geändert' };
    // Beide Seiten geändert (oder unbekannt): höherer Fortschritt gewinnt, bei fast gleichem Wert (±5 %) der neuere Zeitstempel
    const ss = Number(server.meta.savedAt) || 0;
    const lp = Number(local.progress), sp = Number(server.meta.progress);
    if (isFinite(lp) && isFinite(sp) && server.meta.progress != null && local.progress != null) {
      const hi = Math.max(lp, sp);
      if (hi > 0 && Math.abs(lp - sp) > 0.05 * hi) {
        return lp > sp ? { action: 'push', why: 'lokal mehr Fortschritt', backupServer: true } : { action: 'import', why: 'Konto mehr Fortschritt', backupLocal: true };
      }
    }
    if (local.stamp >= ss) return { action: 'push', why: 'lokal neuer', backupServer: true };
    return { action: 'import', why: 'Konto neuer', backupLocal: true };
  }
  C._decide = decide;

  /* ---------------- Ablauf ---------------- */
  async function connect() {
    if (db && base) return true;
    const claude = window.claude;
    if (!claude || typeof claude.use !== 'function') { setState({ phase: 'off', message: '' }); return false; }
    const got = await timed(async () => {
      const d = await claude.use('db');
      const u = await claude.use('user');
      const id = u && typeof u.id === 'function' ? await u.id() : null;
      return { d, id };
    });
    if (!got.d || !got.id) { setState({ phase: got.d ? 'anon' : 'off', message: '' }); return false; }
    db = got.d;
    uid = String(got.id);
    base = 'data/users/' + uid;
    return true;
  }

  /**
   * Ein Abgleich. mode:
   *  'start'  – Programmstart: darf laden (Import) und hochladen
   *  'retry'  – Wiederholung des Start-Abgleichs (wie 'start', ohne „Verbinde …“-Anzeige)
   *  'live'   – während des Spielens: lädt nie (kein Neuladen unter dem Kind), lädt hoch
   *  'push'   – Knopf „Jetzt sichern“: wie live, meldet aber, wenn das Konto einen anderen Stand hat
   *  'import' – Knopf „Aus dem Konto laden“: lädt den Konto-Stand (mit Sicherheitskopie)
   *  'reset'  – Elternbereich „Alles zurücksetzen“: Konto-Stand (nach Sicherheitskopie) entfernen
   *  'restore' – Elternbereich „Sicherheitskopie wiederherstellen“ (arg = Kopf-Name backup-<ms>)
   */
  async function runSync(mode, arg) {
    stats.syncs++;
    if (startedFresh === null) startedFresh = !!localSnapshot().fresh; // Zustand beim allerersten Abgleich
    if (!(await connect())) { if (mode === 'start' || mode === 'retry') setReg('none'); return state.phase; }
    if (mode === 'restore') return runRestore(arg);
    if (mode === 'start') setState({ phase: 'loading', message: '' });
    if (mode !== 'reset') await regPhase();
    if (mode === 'registry') { if (state.phase === 'loading') setState({ phase: 'ok', syncedAt: Date.now() }); return state.phase; }
    // Dieses Kind wurde (auf einem anderen Gerät) gelöscht: nichts mehr ins Konto schreiben
    if (LT.profiles && LT.profiles.isDeleted(myPid()) && !(LT.config.test && /[?&]profile=/.test(location.search))) { setState({ phase: 'ok', syncedAt: Date.now(), message: '' }); return 'ok'; }
    // Abschnitt 1: Konto lesen und entscheiden
    const plan = await timed(async (run) => {
      const local = localSnapshot();
      let server = await readServer(run, false);
      const cs = readSync();
      let d;
      if (mode === 'import') d = server.empty ? { action: 'none', why: 'Im Konto ist noch nichts gesichert.' } : { action: 'import', why: 'Knopf', backupLocal: !local.fresh };
      else if (mode === 'reset') d = server.empty ? { action: 'noop', why: 'schon leer' } : { action: 'wipe', why: 'zurückgesetzt' };
      else d = decide(local, server, cs, startedFresh && !everSynced);
      if (!server.empty && ((d.action === 'import' && mode !== 'live' && mode !== 'push') || d.backupServer || d.action === 'wipe')) {
        server = Object.assign(server, { payload: await readParts(run, server.meta) });
      }
      return { local, server, d };
    });
    const { server } = plan;
    let { local, d } = plan;
    if ((mode === 'live' || mode === 'push') && d.action === 'import') d = { action: 'hold', why: d.why };

    if (d.action === 'noop') {
      everSynced = true;
      known = { hash: local.hash };
      if (!server.empty) writeSync(server.meta.hash, server.meta.savedAt);
      setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return 'ok';
    }
    if (d.action === 'none') { setState({ phase: state.phase === 'loading' ? 'ok' : state.phase, message: d.why }); return 'none'; }
    if (d.action === 'hold') {
      known = null;
      setState({
        phase: 'behind',
        message: d.guarded
          ? 'Im Konto liegt ein Spielstand, der noch nicht geladen werden konnte. Er bleibt unverändert und wird beim nächsten Versuch geladen (oder mit „Aus dem Konto laden“).'
          : mode === 'push' ? 'Im Konto liegt ein neuerer Stand. Mit „Aus dem Konto laden“ übernehmen.' : 'Im Konto liegt ein anderer Stand (anderes Gerät). Beim nächsten Start wird er geprüft.',
      });
      return 'behind';
    }
    if (d.action === 'wipe') {
      await timed(async (run) => {
        await writeBackup(run, server.payload, server.meta.hash, server.meta.savedAt, 'server');
        await delDoc(run, 'state');
        await collectGarbage(run, [], true);
      });
      known = null;
      everSynced = true;
      try { LT.store.remove('cloudSync'); } catch (e) { /* egal */ }
      setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return 'ok';
    }
    if (d.action === 'push' && unconfirmedKid()) {
      // Mehrere Kinder, in dieser Sitzung hat noch niemand „Wer spielt?“ beantwortet: dieses Gerät weiß nicht, welches Kind spielt
      // (z. B. frisches Zweitgerät, die Kinderliste kam erst eben aus dem Konto). Bis dahin nie schreiben – sonst landen die
      // Sterne des falschen Kindes im Stand von Kind 1. Nach der Wahl (lt:picked) holt der nächste Abgleich es nach.
      stats.held = (stats.held || 0) + 1;
      if (state.phase === 'loading') setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return state.phase;
    }
    if (d.action === 'push') {
      // Schutz: ein frisches Profil überschreibt nie einen vorhandenen Konto-Stand
      if (local.fresh && !server.empty) { setState({ phase: 'ok', syncedAt: Date.now() }); return 'ok'; }
      // Startschutz: nie ein nicht-leeres Konto überschreiben, solange es keinen erfolgreichen Abgleich gab
      if (startedFresh && !everSynced && !server.empty) { setState({ phase: 'behind', message: 'Im Konto liegt ein Spielstand, der noch nicht geladen werden konnte. Er bleibt unverändert.' }); return 'behind'; }
      let pushed;
      await timed(async (run) => {
        if (d.backupServer && server.payload) await writeBackup(run, server.payload, server.meta.hash, server.meta.savedAt, 'server');
        local = localSnapshot(); // inzwischen Gespieltes gleich mitnehmen
        pushed = await pushState(run, local, server.meta);
        await collectGarbage(run, pushed.ids);
      });
      everSynced = true;
      known = { hash: local.hash };
      writeSync(local.hash, pushed.savedAt);
      setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return 'ok';
    }
    if (d.action === 'import') return doImport(mode, plan);
    return state.phase;
  }

  /** Sicherheitskopie lesen und einspielen (aktueller Stand wird vorher selbst als Kopie gesichert). */
  async function runRestore(id) {
    if (!/^backup-\d+$/.test(String(id))) throw new Error('Sicherheitskopie unbekannt');
    const plan = await timed(async (run) => {
      const local = localSnapshot();
      const server = await readServer(run, false);
      const snap = await readDoc(run, id);
      if (!snap.exists) throw new Error('Sicherheitskopie fehlt');
      const meta = snap.data() || {};
      if (!meta.hash || !Array.isArray(meta.parts)) throw new Error('Sicherheitskopie unlesbar');
      return { local, server, payload: await readParts(run, meta) };
    });
    const { server } = plan;
    let data;
    try { data = JSON.parse(plan.payload); } catch (e) { data = null; }
    if (!validState(data)) throw new Error('Sicherheitskopie unlesbar');
    const now = localSnapshot();
    if (!now.fresh) await timed((run) => writeBackup(run, now.payload, now.hash, now.stamp, 'local'));
    stats.imports++;
    stats.restores = (stats.restores || 0) + 1;
    // Gültig ab jetzt (neuerer Stempel); als „nur lokal geändert“ gegenüber dem Konto-Kopf merken → wird danach hochgeladen
    applyState(data, Date.now(), server.empty ? null : { hash: server.meta.hash, savedAt: Number(server.meta.savedAt) || 0 });
    known = null;
    everSynced = true;
    try { if (LT.store.flush) await LT.store.flush(); } catch (e) { /* egal */ }
    setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
    relaunch();
    return 'imported';
  }
  function validState(data) {
    return !!(data && data.keys && (!data.keys.profile || (typeof data.keys.profile === 'object' && data.keys.profile.games)));
  }
  /** Stand in LT.store einspielen (ersetzt alle Konto-Schlüssel); sync = Merker für den Abgleich (oder null). */
  function applyState(data, stamp, sync) {
    importing = true;
    try {
      LT.store.keys().filter(included).forEach((k) => { if (!(k in data.keys)) LT.store.remove(k); });
      Object.keys(data.keys).filter((k) => k !== 'profile' && included(k)).forEach((k) => LT.store.set(k, data.keys[k]));
      if (data.keys.profile) {
        const p = Object.assign({}, data.keys.profile, { savedAt: stamp });
        LT.progress.importJSON(JSON.stringify(p), { keepStamp: true });
      }
      if (sync) LT.store.set('cloudSync', { uid, hash: sync.hash, savedAt: sync.savedAt || 0, t: Date.now() });
      else LT.store.remove('cloudSync');
    } finally { importing = false; }
  }
  /** Die höchstens 3 Sicherheitskopien (neueste zuerst): [{ id, at, stars, kind }] – nur für den Elternbereich. */
  C.listBackups = async function () {
    if (!started || !(await connect())) return [];
    return timed(async (run) => {
      const docs = await listDocs(run);
      if (!docs) throw new Error('keine Antwort');
      return docs
        .filter((d) => /^backup-\d+$/.test(d.id))
        .map((d) => ({ id: d.id, at: Number(d.data.writtenAt) || Number(d.id.slice(7)) || 0, stars: d.data.stars == null ? null : Number(d.data.stars), kind: d.data.kind }))
        .sort((a, b) => b.at - a.at)
        .slice(0, cfg.keepBackups);
    });
  };
  /**
   * Gelöschte Kinder, von denen im Konto noch eine letzte Sicherheitskopie liegt (neueste zuerst):
   * [{ id, backup, at, stars, name }]. Nur Kinder, deren Konto-Dokumente schon aufgeräumt wurden (dann ist die Kopie die einzige).
   */
  C.listDeleted = async function () {
    if (!started || !LT.profiles || !(await connect())) return [];
    const reg = LT.profiles.raw();
    const ids = Object.keys(reg.tombs).filter((id) => reg.cpurged[id]);
    if (!ids.length) return [];
    return timed(async (run) => {
      const out = [];
      for (const id of ids) {
        const docs = await listDocs(run, id);
        if (!docs) throw new Error('keine Antwort');
        const heads = docs.filter((d) => /^backup-\d+$/.test(d.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
        if (!heads.length) continue;
        const h = heads[heads.length - 1];
        out.push({ id, backup: h.id, at: Number(h.data.writtenAt) || Number(h.id.slice(7)) || 0, stars: h.data.stars == null ? null : Number(h.data.stars), name: String(h.data.name || '') });
      }
      return out.sort((a, b) => b.at - a.at);
    });
  };
  /** Stand eines gelöschten Kindes aus seiner Konto-Kopie lesen: { name, keys } (Einspielen macht der Elternbereich als NEUES Kind). */
  C.readDeleted = async function (id, backup) {
    if (!started || !(await connect())) throw new Error('nicht verbunden');
    if (!/^backup-\d+$/.test(String(backup)) || !LT.profiles || !LT.profiles.isDeleted(id)) throw new Error('Sicherheitskopie unbekannt');
    const payload = await timed(async (run) => {
      const snap = await readDoc(run, backup, id);
      if (!snap.exists) throw new Error('Sicherheitskopie fehlt');
      const meta = snap.data() || {};
      if (!meta.hash || !Array.isArray(meta.parts)) throw new Error('Sicherheitskopie unlesbar');
      return readParts(run, meta, id);
    });
    let data;
    try { data = JSON.parse(payload); } catch (e) { data = null; }
    if (!validState(data)) throw new Error('Sicherheitskopie unlesbar');
    const keys = {};
    Object.keys(data.keys).filter(included).forEach((k) => { keys[k] = data.keys[k]; });
    return { name: String((keys.profile || {}).name || ''), keys };
  };
  /** Sicherheitskopie wiederherstellen (Rückfrage stellt der Elternbereich). */
  C.restoreBackup = function (id) {
    clearTimeout(timer);
    timer = null;
    return sync('restore', id).then((r) => ({ result: r, status: C.status() }));
  };

  /** Konto-Stand übernehmen: warten, bis das Kind nicht mitten im Spiel ist; lokalen Stand sichern; einspielen; neu aufbauen. */
  async function doImport(mode, plan) {
    let { local, server, d } = plan;
    let data;
    try { data = JSON.parse(server.payload); } catch (e) { data = null; }
    if (!validState(data)) throw new Error('Konto-Stand unlesbar');
    const startish = mode === 'start' || mode === 'retry';
    if (startish) await whenIdle();
    // Hat sich lokal inzwischen etwas getan, wird nichts überschrieben – der nächste Abgleich entscheidet neu.
    const now = localSnapshot();
    if (startish && !d.guarded && now.hash !== local.hash && !now.fresh) { again = true; return state.phase; }
    if (!now.fresh) {
      await timed((run) => writeBackup(run, now.payload, now.hash, now.stamp, 'local'));
    }
    stats.imports++;
    applyState(data, Number(server.meta.savedAt) || Date.now(), { hash: server.meta.hash, savedAt: Number(server.meta.savedAt) || 0 });
    everSynced = true;
    known = { hash: server.meta.hash };
    try { if (LT.store.flush) await LT.store.flush(); } catch (e) { /* egal */ }
    setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
    relaunch();
    return 'imported';
  }

  /** Wartet, bis das Kind nicht mitten im Spiel ist (Titel, Weltkarte, Elternbereich). */
  function whenIdle() {
    return new Promise((resolve) => {
      const A = LT.app;
      const check = () => {
        const s = A && A.screen;
        if (!A || s == null || s === 'splash' || s === 'who' || s === 'home' || s === 'parents') resolve();
        else setTimeout(check, 1000);
      };
      check();
    });
  }

  /** Nach einem Import die Oberfläche neu aufbauen: einmal neu laden (Marker gegen Schleifen), sonst im Seitenkontext. */
  function marked() {
    try { if (location.hash.indexOf(MARK) >= 0) return true; } catch (e) { /* egal */ }
    try { if (String(window.name).indexOf(MARK) === 0) return true; } catch (e) { /* egal */ }
    return false;
  }
  C._relaunches = 0;
  let reloading = false; // die Seite lädt nach einem Import gerade neu (die erste Lesung gilt erst danach als abgeschlossen)
  function relaunch() {
    C._relaunches++;
    if (cfg.reload && !marked()) {
      let set = false;
      try { history.replaceState(null, '', '#' + MARK); set = location.hash.indexOf(MARK) >= 0; } catch (e) { /* egal */ }
      if (!set) { try { if (!window.name) { window.name = MARK; set = true; } } catch (e) { /* egal */ } }
      if (set) { try { reloading = true; location.reload(); return; } catch (e) { reloading = false; /* weiter */ } }
    }
    rebuild();
  }
  /** Neu aufbauen ohne Neuladen (Notweg, wenn schon einmal neu geladen wurde). */
  function rebuild() {
    try {
      if (LT.reise && LT.reise.reloadState) LT.reise.reloadState();
      if (LT.progress) { LT.progress.applySettings(); LT.progress.syncStickers(); }
      if (LT.unlock && LT.unlock.refresh) LT.unlock.refresh();
      const A = LT.app;
      if (A && A.showHome && A.screen !== 'parents') A.showHome();
      else if (A && A.showParents) A.showParents('settings');
    } catch (e) { /* egal */ }
  }
  /** Marker wieder entfernen, sobald der erste Abgleich nach dem Neuladen fertig ist. */
  function clearMark() {
    try { if (location.hash.indexOf(MARK) >= 0) history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* egal */ }
    try { if (String(window.name).indexOf(MARK) === 0) window.name = ''; } catch (e) { /* egal */ }
  }

  /* ---------------- Steuerung ---------------- */
  /** Abgleich einreihen: immer nur einer gleichzeitig; Änderungen währenddessen lösen danach genau einen weiteren aus. */
  function sync(mode, arg) {
    if (syncing) {
      if (mode === 'import' || mode === 'reset' || mode === 'push' || mode === 'restore' || mode === 'registry') return syncing.then(() => sync(mode, arg)); // ausdrückliche Wünsche gehen nicht verloren
      if (mode === 'retry') return syncing;
      again = true;
      return syncing;
    }
    syncing = (async () => {
      let res;
      if (mode === 'start' || mode === 'retry') regOk = false;
      try { res = await runSync(mode, arg); } catch (e) {
        const msg = e && e.code === 'timeout' ? 'keine Antwort' : e && e.code === 'revoked' ? 'Zugriff beendet' : e && e.message ? String(e.message).slice(0, 60) : 'Fehler';
        setState({ phase: 'error', message: msg });
        res = 'error';
      }
      // Erste Lesung abgeschlossen? Nur ein vollständiger Start-Abgleich (Liste gelesen, Konto-Stand ohne Fehler/Halt) zählt als „gelesen“.
      // Nach einem Import mit Neuladen bleibt die Lesung „pending“: bis zum Neuladen darf keine Auswahl erscheinen oder gelten
      // (ein Tipp auf „Wer spielt?“ träfe sonst auf einen laufenden Import; siehe LT.profilesUI.showWait).
      if ((mode === 'start' || mode === 'retry') && regState !== 'none' && !(res === 'imported' && reloading)) setReg(regOk && (res === 'ok' || res === 'imported' || res === 'none') ? 'read' : 'failed');
      syncing = null;
      if (again && res !== 'imported') { again = false; schedule(); }
      if (res !== 'imported') scheduleRetry();
      return res;
    })();
    return syncing;
  }
  /* Start-Abgleich wiederholen, solange das Kind frisch gestartet ist und noch nie ein Abgleich gelang (Backoff cfg.retryMs). */
  const wantRetry = () => started && startedFresh === true && !everSynced && retryCount < (cfg.retryMs || []).length && state.phase !== 'off' && state.phase !== 'anon';
  const idleScreen = () => { const A = LT.app, sc = A && A.screen; return !A || sc == null || sc === 'splash' || sc === 'who' || sc === 'home' || sc === 'parents'; };
  function scheduleRetry() {
    if (retryTimer || !wantRetry()) return;
    retryTimer = setTimeout(function fire() {
      retryTimer = null;
      if (!wantRetry()) return;
      if (!idleScreen()) { retryTimer = setTimeout(fire, 3000); return; } // im Spiel wird nie geladen
      retryCount++;
      C.stats.retries = retryCount;
      sync('retry');
    }, cfg.retryMs[retryCount]);
  }
  function dirty() { return !known || known.hash !== localSnapshot().hash || regDirty(); }
  function schedule() {
    if (!started || importing) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (state.phase === 'off' || state.phase === 'anon') return;
      if (!dirty()) return; // nur bei geändertem Inhalt
      sync('live');
    }, cfg.debounceMs);
  }
  /** Sofort sichern, wenn sich etwas geändert hat (Seite wird verborgen / geschlossen). */
  function flushNow() {
    if (!started || importing || state.phase === 'off' || state.phase === 'anon') return;
    clearTimeout(timer);
    timer = null;
    if (dirty()) sync('live');
  }

  /** Beim Programmstart: einmal abgleichen. Gibt ein Versprechen mit dem Ergebnis zurück (nie abgelehnt). */
  C.start = function () {
    if (started) return Promise.resolve(state.phase);
    if (!C.available()) { setState({ phase: 'off' }); return Promise.resolve('off'); }
    started = true;
    setState({ phase: 'loading', message: '' });
    LT.store.onChange((key) => {
      if (key === 'profiles') { if (!importing) schedule(); return; } // Kinder-Liste geändert: beim nächsten Abgleich ins Konto
      if (importing || !included(key)) return;
      if (key !== 'profile' && state.phase !== 'off' && state.phase !== 'anon' && LT.progress && LT.progress.touch) { importing = true; try { LT.progress.touch(); } finally { importing = false; } }
      schedule();
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('lt:picked', () => schedule()); // Kind gewählt: zurückgehaltene Änderungen jetzt sichern
    return sync('start').then((r) => { clearMark(); return r; });
  };
  /** Knopf „Jetzt sichern“. */
  C.saveNow = function () {
    clearTimeout(timer);
    timer = null;
    return sync('push').then(() => C.status());
  };
  /** Knopf „Aus dem Konto laden“ (die Rückfrage stellt der Elternbereich). */
  C.loadNow = function () {
    clearTimeout(timer);
    timer = null;
    return sync('import').then((r) => ({ result: r, status: C.status() }));
  };
  /** „Alles zurücksetzen“ gilt auch fürs Konto (der Stand bleibt als Sicherheitskopie erhalten). */
  C.resetRemote = function () {
    clearTimeout(timer);
    timer = null;
    if (!started || state.phase === 'off' || state.phase === 'anon') return Promise.resolve('off');
    return sync('reset');
  };
  /** Kinder-Liste sofort abgleichen (nach Anlegen/Ändern/Löschen im Elternbereich); entfernt auch Konto-Dokumente gelöschter Kinder. */
  C.syncProfiles = function () {
    clearTimeout(timer);
    timer = null;
    if (!started || state.phase === 'off' || state.phase === 'anon') return Promise.resolve('off');
    return sync('registry');
  };
  /** Nur für Tests: Zustand vollständig zurücksetzen, damit C.start() erneut läuft. */
  C._reset = function () { startedFresh = null; regKnown = null; everSynced = false; retryCount = 0; clearTimeout(retryTimer); retryTimer = null; locks.clear(); started = false; db = null; base = null; uid = null; known = null; syncing = null; again = false; reloading = false; clearTimeout(timer); timer = null; regState = 'pending'; regOk = false; setState({ phase: 'off', syncedAt: 0, message: '' }); };
  C._decideLocal = localSnapshot;
  C._known = () => known;
})();
