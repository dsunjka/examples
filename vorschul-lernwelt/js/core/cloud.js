/* ==========================================================================
   LT.cloud – zusätzliche Sicherung des Spielstands im Konto der angemeldeten Person.

   Warum: Als claude.ai-Artefakt läuft die App in einem eingebetteten Rahmen, in dem Browser den
   Speicher (localStorage UND IndexedDB, siehe LT.store) gern verwerfen. Die Artefakt-Fähigkeiten
   „db“ und „user“ legen den Stand deshalb zusätzlich serverseitig ab – privat im Teilbaum
   data/users/<id>/ des Betrachters (kein anderer, auch nicht die Besitzerin, kann ihn lesen).
   Ohne window.claude, ohne Anmeldung oder ohne die Fähigkeiten tut dieses Modul nichts: die App
   arbeitet dann wie bisher nur mit dem Gerätespeicher. Das Kind sieht davon nichts.

   Datenformat (Sammlung data/users/<id>, Dokumente = gerade Segmentzahl):
     state              Kopf: { v, savedAt, rev, hash, bytes, parts: [id …], device, writtenAt }
     s-<hash>           Teil des Stands: { i, s: "<Textstück>" } – Stand = JSON-Text, in Stücke ≤ 200 000 Byte
                        geteilt (Dokumentgrenze 256 KiB). Inhaltsadressiert: gleiche Stücke werden nicht neu geschrieben.
     backup-<ms>        Kopf einer Sicherheitskopie { v, kind: 'local'|'server', savedAt, hash, bytes, parts, writtenAt }
     b<ms>-<i>          Teile einer Sicherheitskopie (höchstens 3 Kopien bleiben)
   Der Stand-Text ist { v: 1, keys: { profile, reise, 'reise-schule', wissenKarten, ausmalen-… } } – alle LT.store-
   Schlüssel außer gerätebezogenen (EXCLUDE). Der Kopf wird ZULETZT geschrieben: ein halb geschriebener Stand ist nie sichtbar.

   Konfliktregel (decide): gleicher Inhalt (hash) → nichts. Lokal leer/frisch → Konto gewinnt. Seit der letzten
   Abstimmung (lokal gemerkt: cloudSync.hash) nur lokal geändert → hochladen; nur das Konto geändert → laden.
   Beide geändert oder unbekannt → der NEUERE Zeitstempel (profile.savedAt) gewinnt, bei Gleichstand der lokale.
   Vor jedem Überschreiben (lokal oder Konto) wird der überschriebene Stand als backup-<ms> abgelegt.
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
  });
  if (TEST && LT.config.cloud && typeof LT.config.cloud === 'object') Object.assign(cfg, LT.config.cloud); // Tests: window.LT = { config: { cloud: {…} } } vor dem Laden
  /** Schlüssel, die nicht ins Konto gehören (gerätebezogen) bzw. nur Verwaltung sind. */
  const EXCLUDE = ['voiceName', 'naturalVoiceOn', 'cloudSync'];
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
  /** Lokaler Stand als { payload, hash, stamp, fresh, keys }. */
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
    return { payload, hash: hash53(payload), stamp, fresh: isFresh(keys), keys };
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
    return new Promise((resolve, reject) => {
      const to = setTimeout(() => {
        run.dead = true;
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
  const ref = (name) => db.doc(base + '/' + name);

  /** Dokument lesen; nur eine vom Server bestätigte Antwort (fromCache: false) zählt. */
  async function readDoc(run, name) {
    const r = ref(name);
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
  async function putDoc(run, name, data) {
    alive(run);
    stats.writes++;
    await call(run, () => ref(name).set(data));
    alive(run);
  }
  async function delDoc(run, name) {
    alive(run);
    await call(run, () => ref(name).delete());
  }
  /** Alle Dokumente der privaten Sammlung (nur wenn der Server vollständig antwortet) – sonst null. */
  async function listDocs(run) {
    const snap = await call(run, () => db.collection(base).get());
    alive(run);
    if (!snap || (snap.metadata && snap.metadata.fromCache)) return null;
    return snap.docs.map((d) => ({ id: d.id, data: d.data() || {} }));
  }

  /* ---------------- Konto-Stand lesen / schreiben ---------------- */
  /** Kopf (und mit full auch den Stand-Text) lesen. Rückgabe: { empty } | { meta, payload? }. */
  async function readServer(run, full) {
    const snap = await readDoc(run, 'state');
    if (!snap.exists) return { empty: true };
    const meta = snap.data() || {};
    if (!meta.hash || !Array.isArray(meta.parts)) throw new Error('Konto-Stand unlesbar');
    const out = { meta };
    if (full) out.payload = await readParts(run, meta);
    return out;
  }
  async function readParts(run, meta) {
    let text = '';
    for (const id of meta.parts) {
      const s = await readDoc(run, id);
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
      if (!have.has(id) && ids.indexOf(id) === ids.length - 1) await putDoc(run, id, { i, s: chunks[i] });
    }
    const savedAt = snap.stamp || Date.now();
    await putDoc(run, 'state', { v: 1, savedAt, rev: ((prevMeta && prevMeta.rev) || 0) + 1, hash: snap.hash, bytes: bytes(snap.payload), parts: ids, device, writtenAt: Date.now() });
    return { savedAt, ids };
  }
  /** Sicherheitskopie ablegen (Kopf zuletzt); überzählige alte Kopien löschen. */
  async function writeBackup(run, payload, hash, savedAt, kind) {
    const docs = await listDocs(run).catch((e) => { if (run.dead) throw e; return null; });
    const heads = docs ? docs.filter((d) => /^backup-\d+$/.test(d.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })) : [];
    if (heads.length && heads[heads.length - 1].data.hash === hash) return; // gleicher Stand schon gesichert
    const t = Date.now();
    const chunks = split(payload, cfg.chunkBytes);
    const ids = chunks.map((_, i) => 'b' + t + '-' + i);
    for (let i = 0; i < chunks.length; i++) await putDoc(run, ids[i], { i, s: chunks[i] });
    await putDoc(run, 'backup-' + t, { v: 1, kind, savedAt: savedAt || 0, hash, bytes: bytes(payload), parts: ids, writtenAt: t });
    stats.backups++;
    const old = heads.slice(0, Math.max(0, heads.length + 1 - cfg.keepBackups));
    for (const h of old) {
      for (const id of h.data.parts || []) await delDoc(run, id).catch(() => {});
      await delDoc(run, h.id).catch(() => {});
    }
  }
  /** Verwaiste Teile des Stands entfernen (best effort). */
  async function collectGarbage(run, keepIds) {
    const docs = await listDocs(run).catch((e) => { if (run.dead) throw e; return null; });
    if (!docs) return;
    const keep = new Set(keepIds);
    for (const d of docs) if (/^s-/.test(d.id) && !keep.has(d.id)) await delDoc(run, d.id).catch(() => {});
  }

  /* ---------------- Entscheidung ---------------- */
  /** Reine Entscheidungsfunktion (testbar): welche Richtung gewinnt? Siehe Kopfkommentar. */
  function decide(local, server, cs) {
    if (server.empty) return local.fresh ? { action: 'noop', why: 'beides leer' } : { action: 'push', why: 'Konto leer' };
    const sh = server.meta.hash;
    if (sh === local.hash) return { action: 'noop', why: 'gleicher Stand' };
    if (local.fresh) return { action: 'import', why: 'lokal leer' };
    if (cs && cs.hash === sh) return { action: 'push', why: 'nur lokal geändert' };
    if (cs && cs.hash === local.hash) return { action: 'import', why: 'nur Konto geändert' };
    const ss = Number(server.meta.savedAt) || 0;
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
   *  'live'   – während des Spielens: lädt nie (kein Neuladen unter dem Kind), lädt hoch
   *  'push'   – Knopf „Jetzt sichern“: wie live, meldet aber, wenn das Konto einen anderen Stand hat
   *  'import' – Knopf „Aus dem Konto laden“: lädt den Konto-Stand (mit Sicherheitskopie)
   *  'reset'  – Elternbereich „Alles zurücksetzen“: Konto-Stand (nach Sicherheitskopie) entfernen
   */
  async function runSync(mode) {
    stats.syncs++;
    if (!(await connect())) return state.phase;
    if (mode === 'start') setState({ phase: 'loading', message: '' });
    // Abschnitt 1: Konto lesen und entscheiden
    const plan = await timed(async (run) => {
      const local = localSnapshot();
      let server = await readServer(run, false);
      const cs = readSync();
      let d;
      if (mode === 'import') d = server.empty ? { action: 'none', why: 'Im Konto ist noch nichts gesichert.' } : { action: 'import', why: 'Knopf', backupLocal: !local.fresh };
      else if (mode === 'reset') d = server.empty ? { action: 'noop', why: 'schon leer' } : { action: 'wipe', why: 'zurückgesetzt' };
      else d = decide(local, server, cs);
      if (!server.empty && ((d.action === 'import' && mode !== 'live' && mode !== 'push') || d.backupServer || d.action === 'wipe')) {
        server = Object.assign(server, { payload: await readParts(run, server.meta) });
      }
      return { local, server, d };
    });
    const { server } = plan;
    let { local, d } = plan;
    if ((mode === 'live' || mode === 'push') && d.action === 'import') d = { action: 'hold', why: d.why };

    if (d.action === 'noop') {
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
        message: mode === 'push' ? 'Im Konto liegt ein neuerer Stand. Mit „Aus dem Konto laden“ übernehmen.' : 'Im Konto liegt ein anderer Stand (anderes Gerät). Beim nächsten Start wird er geprüft.',
      });
      return 'behind';
    }
    if (d.action === 'wipe') {
      await timed(async (run) => {
        await writeBackup(run, server.payload, server.meta.hash, server.meta.savedAt, 'server');
        await delDoc(run, 'state');
        await collectGarbage(run, []);
      });
      known = null;
      try { LT.store.remove('cloudSync'); } catch (e) { /* egal */ }
      setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return 'ok';
    }
    if (d.action === 'push') {
      // Schutz: ein frisches Profil überschreibt nie einen vorhandenen Konto-Stand
      if (local.fresh && !server.empty) { setState({ phase: 'ok', syncedAt: Date.now() }); return 'ok'; }
      let pushed;
      await timed(async (run) => {
        if (d.backupServer && server.payload) await writeBackup(run, server.payload, server.meta.hash, server.meta.savedAt, 'server');
        local = localSnapshot(); // inzwischen Gespieltes gleich mitnehmen
        pushed = await pushState(run, local, server.meta);
        await collectGarbage(run, pushed.ids);
      });
      known = { hash: local.hash };
      writeSync(local.hash, pushed.savedAt);
      setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return 'ok';
    }
    if (d.action === 'import') return doImport(mode, plan);
    return state.phase;
  }

  /** Konto-Stand übernehmen: warten, bis das Kind nicht mitten im Spiel ist; lokalen Stand sichern; einspielen; neu aufbauen. */
  async function doImport(mode, plan) {
    let { local, server, d } = plan;
    let data;
    try { data = JSON.parse(server.payload); } catch (e) { data = null; }
    if (!data || !data.keys || (data.keys.profile && (typeof data.keys.profile !== 'object' || !data.keys.profile.games))) throw new Error('Konto-Stand unlesbar');
    if (mode === 'start') await whenIdle();
    // Hat sich lokal inzwischen etwas getan, wird nichts überschrieben – der nächste Abgleich entscheidet neu.
    const now = localSnapshot();
    if (mode === 'start' && now.hash !== local.hash && !now.fresh) { again = true; return state.phase; }
    if (!now.fresh) {
      await timed((run) => writeBackup(run, now.payload, now.hash, now.stamp, 'local'));
    }
    stats.imports++;
    importing = true;
    try {
      LT.store.keys().filter(included).forEach((k) => { if (!(k in data.keys)) LT.store.remove(k); });
      Object.keys(data.keys).filter((k) => k !== 'profile' && included(k)).forEach((k) => LT.store.set(k, data.keys[k]));
      if (data.keys.profile) {
        const p = Object.assign({}, data.keys.profile, { savedAt: Number(server.meta.savedAt) || Date.now() });
        LT.progress.importJSON(JSON.stringify(p), { keepStamp: true });
      }
      LT.store.set('cloudSync', { uid, hash: server.meta.hash, savedAt: Number(server.meta.savedAt) || 0, t: Date.now() });
    } finally { importing = false; }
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
        if (!A || s == null || s === 'splash' || s === 'home' || s === 'parents') resolve();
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
  function relaunch() {
    C._relaunches++;
    if (cfg.reload && !marked()) {
      let set = false;
      try { history.replaceState(null, '', '#' + MARK); set = location.hash.indexOf(MARK) >= 0; } catch (e) { /* egal */ }
      if (!set) { try { if (!window.name) { window.name = MARK; set = true; } } catch (e) { /* egal */ } }
      if (set) { try { location.reload(); return; } catch (e) { /* weiter */ } }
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
  function sync(mode) {
    if (syncing) {
      if (mode === 'import' || mode === 'reset' || mode === 'push') return syncing.then(() => sync(mode)); // ausdrückliche Wünsche gehen nicht verloren
      again = true;
      return syncing;
    }
    syncing = (async () => {
      let res;
      try { res = await runSync(mode); } catch (e) {
        const msg = e && e.code === 'timeout' ? 'keine Antwort' : e && e.code === 'revoked' ? 'Zugriff beendet' : e && e.message ? String(e.message).slice(0, 60) : 'Fehler';
        setState({ phase: 'error', message: msg });
        res = 'error';
      }
      syncing = null;
      if (again && res !== 'imported') { again = false; schedule(); }
      return res;
    })();
    return syncing;
  }
  function dirty() { return !known || known.hash !== localSnapshot().hash; }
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
      if (importing || !included(key)) return;
      if (key !== 'profile' && state.phase !== 'off' && state.phase !== 'anon' && LT.progress && LT.progress.touch) { importing = true; try { LT.progress.touch(); } finally { importing = false; } }
      schedule();
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
    window.addEventListener('pagehide', flushNow);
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
  /** Nur für Tests: Zustand vollständig zurücksetzen, damit C.start() erneut läuft. */
  C._reset = function () { started = false; db = null; base = null; uid = null; known = null; syncing = null; again = false; clearTimeout(timer); timer = null; setState({ phase: 'off', syncedAt: 0, message: '' }); };
  C._decideLocal = localSnapshot;
  C._known = () => known;
})();
