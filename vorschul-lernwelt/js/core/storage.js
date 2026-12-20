/* ==========================================================================
   LT.store – robuste Speicherung im Browser.
   - Hauptspeicher: localStorage (synchron, sofort verfügbar).
   - Sicherungskopie: IndexedDB. Jeder Schreibvorgang wird gespiegelt.
     Beim Start wird die neuere der beiden Kopien verwendet. So bleibt der
     Fortschritt erhalten, auch wenn ein Browser (z. B. Safari oder eine
     eingebettete Ansicht) den localStorage leert.
   - Der Browser wird um dauerhaften Speicher gebeten (storage.persist).
   Ist gar nichts erlaubt (privater Modus), läuft die App trotzdem – dann eben
   nur für diese Sitzung.

   Mehrere Kinder (Profile, siehe js/core/profiles.js): Alle Schlüssel gehören zum AKTIVEN
   Profil und werden hier zentral aufgelöst – kein Spiel-Code kennt das Schema.
     - Profil 'p1' (Standard) nutzt die bisherigen, unpräfixierten Schlüssel (keine Migration).
     - Jedes weitere Profil nutzt 'p:<id>:<schlüssel>' für ALLE Schlüssel.
     - Geräteweit (immer unpräfixiert, gehören zu keinem Kind): GLOBAL_KEYS – Stimme, Profilliste,
       aktives Profil, Gerätebindung.
   Das aktive Profil wird beim Start gewählt (Gerätebindung > zuletzt aktives; im Testmodus
   zusätzlich ?profile=<id>) und wechselt nie live: Wechsel = speichern, merken, Seite neu laden.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const PREFIX = LT.config.test ? 'lernwelt-test.' : 'lernwelt.';
  const STAMP = PREFIX + '__saved'; // Zeitpunkt des letzten Schreibens (localStorage)
  const DB_NAME = PREFIX + 'db';
  const memory = {};

  /* ---------------- Profile (Namensraum der Schlüssel) ---------------- */
  /** Geräteweite Schlüssel: gehören keinem Kind und werden nie präfixiert. */
  const GLOBAL_KEYS = ['voiceName', 'naturalVoiceOn', 'profiles', 'profileActive', 'profileDevice', 'setupHints', 'deviceId', 'lesenHoerprobe'];
  const ID_RE = /^p[0-9a-z]{1,10}$/;
  const nsOf = (id) => 'p:' + id + ':';
  let pid = 'p1';
  const isGlobal = (key) => GLOBAL_KEYS.indexOf(key) >= 0;
  const physFor = (id, key) => (id === 'p1' || isGlobal(key) ? key : nsOf(id) + key);
  const phys = (key) => physFor(pid, key);

  function backend() {
    try {
      const k = '__lt_probe__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }
  const ls = backend();

  /** Rohwert eines Schlüssels (physisch, ohne Präfix der Anwendung) lesen. */
  function rawGet(physKey) {
    try { const raw = ls ? ls.getItem(PREFIX + physKey) : memory[physKey]; return raw === null || raw === undefined ? null : JSON.parse(raw); } catch (e) { return null; }
  }
  /** Hat diese Sitzung (Tab) schon ein Kind gewählt oder gewechselt? (sessionStorage, ersatzweise window.name) */
  function sessionPicked() {
    try { if (window.sessionStorage.getItem('lt-picked') === '1') return true; } catch (e) { /* egal */ }
    try { if (String(window.name).indexOf('lt-picked') === 0) return true; } catch (e) { /* egal */ }
    return false;
  }
  /** Profil dieser Sitzung: Testmodus ?profile=<id> > (Kind in dieser Sitzung gewählt) > Gerätebindung > zuletzt aktives Profil > p1. */
  function pickProfile() {
    try {
      if (LT.config.test) {
        const q = new URLSearchParams(location.search).get('profile');
        if (q && ID_RE.test(q)) return q;
      }
    } catch (e) { /* egal */ }
    const bound = rawGet('profileDevice'), active = rawGet('profileActive');
    const okId = (v) => typeof v === 'string' && ID_RE.test(v);
    if (okId(active) && sessionPicked()) return active; // Wechsel im Elternbereich gilt für diese Sitzung, auch auf einem fest zugeordneten Gerät
    return okId(bound) ? bound : okId(active) ? active : 'p1';
  }
  pid = pickProfile();

  /* ---------------- IndexedDB-Spiegel ---------------- */
  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        if (!window.indexedDB) return resolve(null);
        const req = window.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
    return dbPromise;
  }
  // Schreibvorgänge sammeln und gebündelt in einer Transaktion ablegen.
  const pending = {};
  let flushTimer = null;
  function idbFlush() {
    clearTimeout(flushTimer);
    flushTimer = null;
    const keys = Object.keys(pending);
    if (!keys.length) return Promise.resolve();
    const batch = {};
    keys.forEach((k) => { batch[k] = pending[k]; delete pending[k]; });
    return openDB().then((db) => {
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction('kv', 'readwrite');
          const st = tx.objectStore('kv');
          const now = Date.now();
          for (const k of Object.keys(batch)) {
            if (batch[k] === null) st.delete(k);
            else st.put(batch[k], k);
          }
          st.put(now, '__saved');
          tx.oncomplete = tx.onerror = tx.onabort = () => resolve();
        } catch (e) {
          resolve();
        }
      });
    });
  }
  const IDB_DELAY = 50; // Sammelzeit für die Sicherung (ms): kurz genug, dass ein hartes Beenden praktisch nichts verliert
  function idbQueue(key, raw) {
    pending[key] = raw;
    if (!flushTimer) flushTimer = setTimeout(idbFlush, IDB_DELAY);
  }
  function idbReadAll() {
    return openDB().then((db) => {
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const out = {};
          const tx = db.transaction('kv', 'readonly');
          const req = tx.objectStore('kv').openCursor();
          req.onsuccess = () => {
            const c = req.result;
            if (c) { out[c.key] = c.value; c.continue(); } else resolve(out);
          };
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    });
  }

  function lsStamp() {
    try { return Number(ls && ls.getItem(STAMP)) || 0; } catch (e) { return 0; }
  }
  function lsHasData() {
    try {
      if (!ls) return false;
      for (let i = 0; i < ls.length; i++) {
        const k = ls.key(i);
        if (k && k.indexOf(PREFIX) === 0 && k !== STAMP) return true;
      }
    } catch (e) { /* egal */ }
    return false;
  }

  /* Ersetzungs-Epoche (Datei-Import, „Alles zurücksetzen“, Konto laden): Wer den Stand ausdrücklich ersetzt, legt einen Marker ab
     (localStorage 'lt-rep-<Profil>', außerhalb des Namensraums der Daten: weder Sicherung noch Konto sehen ihn). Ein ANDERER offener Tab
     desselben Profils würde sonst seinen älteren Arbeitsstand wieder hineinführen (Zusammenführen kennt keine Ersetzung) und das Ersetzen
     innerhalb von Millisekunden rückgängig machen. Er bemerkt den Marker (storage-Ereignis oder beim nächsten Schreiben), schreibt
     NICHTS mehr und lädt neu: danach zeigt er den ersetzten Stand. */
  const REP = 'lt-rep-' + (LT.config.test ? 't-' : '');
  const repKey = () => REP + pid;
  function readRep() { try { return ls ? ls.getItem(repKey()) : null; } catch (e) { return null; } }
  let repSeen = readRep(); // vor dem ersten Lesen der Daten bestimmt: ein Ersetzen zwischen Marker und Lesen führt höchstens zu einem überflüssigen Neuladen
  let replacedElsewhere = false;
  function checkReplaced() {
    if (replacedElsewhere) return true;
    if (!ls) return false;
    const cur = readRep();
    if (cur === repSeen) return false;
    repSeen = cur;
    replacedElsewhere = true;
    Object.keys(pending).forEach((k) => { delete pending[k]; }); // gespiegelte Schreibvorgänge dieses (veralteten) Tabs verwerfen
    let reloaded = false;
    try { location.reload(); reloaded = true; } catch (e) { /* egal */ }
    // Neuladen nicht möglich: nach kurzer Zeit wieder normal arbeiten (dann gilt das Zusammenführen wie früher) statt dauerhaft nichts zu speichern
    setTimeout(() => { replacedElsewhere = false; }, reloaded ? 5000 : 500);
    return true;
  }

  function writeRaw(physKey, raw) {
    if (checkReplaced()) return;
    try {
      if (ls) { ls.setItem(PREFIX + physKey, raw); ls.setItem(STAMP, String(Date.now())); }
      else memory[physKey] = raw;
    } catch (e) {
      memory[physKey] = raw;
    }
    idbQueue(physKey, raw);
  }
  function removeRaw(physKey) {
    if (checkReplaced()) return;
    try { if (ls) { ls.removeItem(PREFIX + physKey); ls.setItem(STAMP, String(Date.now())); } } catch (e) { /* egal */ }
    delete memory[physKey];
    idbQueue(physKey, null);
  }
  /** Logische Schlüssel eines Profils (+ geräteweite): fremde Profile bleiben unsichtbar. */
  function logicalKeys(id) {
    const all = new Set(Object.keys(memory));
    try {
      if (ls) {
        for (let i = 0; i < ls.length; i++) {
          const k = ls.key(i);
          if (k && k.indexOf(PREFIX) === 0 && k !== STAMP) all.add(k.slice(PREFIX.length));
        }
      }
    } catch (e) { /* egal */ }
    const out = [];
    const ns = nsOf(id);
    all.forEach((k) => {
      if (k.indexOf('p:') === 0) { if (id !== 'p1' && k.indexOf(ns) === 0) out.push(k.slice(ns.length)); } // 'p:<id>:…'
      else if (id === 'p1' || isGlobal(k)) out.push(k);
    });
    return out;
  }

  const tracked = {}; // physischer Schlüssel → Rohtext, den diese Seite zuletzt gelesen/geschrieben hat (siehe LT.store.track)
  let mergedWrites = 0;
  const parseRaw = (raw) => { try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; } };
  const externals = [];
  function readLS(physKey) {
    try { const raw = ls ? ls.getItem(PREFIX + physKey) : memory[physKey]; return raw === null || raw === undefined ? null : raw; } catch (e) { return null; }
  }
  // Ein anderer Tab hat geschrieben: Schlüssel des aktiven Profils den Beobachtern melden (LT.progress, LT.reise gleichen ab)
  window.addEventListener('storage', (e) => {
    try {
      if (e.key === repKey()) { checkReplaced(); return; }
      if (replacedElsewhere) return; // dieser Tab lädt gleich neu: nichts mehr zusammenführen
      if (!e.key || e.key.indexOf(PREFIX) !== 0 || e.key === STAMP) return;
      const pk = e.key.slice(PREFIX.length);
      let logical = null;
      if (pk.indexOf('p:') === 0) { const ns = nsOf(pid); if (pk.indexOf(ns) === 0 && pid !== 'p1') logical = pk.slice(ns.length); }
      else if (pid === 'p1' || isGlobal(pk)) logical = pk;
      if (logical) externals.forEach((fn) => { try { fn(logical); } catch (x) { /* egal */ } });
    } catch (x) { /* egal */ }
  });

  /* Beobachter (z. B. LT.cloud): werden nach jedem set/remove mit dem Schlüssel gerufen. */
  const listeners = [];
  function emit(key) {
    for (const fn of listeners) { try { fn(key); } catch (e) { /* egal */ } }
  }

  /* ---------------- öffentliche Schnittstelle ---------------- */
  LT.store = {
    persistent: !!ls,
    get(key, fallback) {
      try {
        const pk = phys(key);
        const raw = ls ? ls.getItem(PREFIX + pk) : memory[pk];
        // Schlüssel ohne Arbeitsspeicher-Kopie (Forscherkarten, Ausmalbilder …): jedes Lesen ist der Ausgangspunkt des folgenden
        // Schreibens – hat ein anderer Tab dazwischen geschrieben, führt set() zusammen
        if (LT.merge && !/^(profile|reise|reise-schule)$/.test(key) && LT.merge.isMergeKey(key)) tracked[pk] = raw === undefined ? null : raw;
        if (raw === null || raw === undefined) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    /**
     * Schreiben. Für Schlüssel, die der Arbeitsspeicher einer Seite zwischenhält (profile, reise …) und die LT.store.track
     * vorgemerkt hat: Hat inzwischen ein anderer Tab denselben Schlüssel geschrieben, wird zusammengeführt (LT.merge),
     * nie überschrieben. opts.replace schreibt ausdrücklich ohne Zusammenführen (Zurücksetzen, Import, Wiederherstellen).
     * Rückgabe: der tatsächlich geschriebene Wert (bei Zusammenführung ein neues Objekt, sonst value).
     */
    set(key, value, opts) {
      const pk = phys(key);
      let raw = JSON.stringify(value);
      const M = LT.merge;
      if (M && !(opts && opts.replace) && tracked[pk] !== undefined && M.isMergeKey(key)) {
        const cur = readLS(pk);
        if (cur !== null && cur !== tracked[pk] && cur !== raw) {
          try { const merged = M.value(key, JSON.parse(cur), value, { base: parseRaw(tracked[pk]) }); value = merged; raw = JSON.stringify(merged); mergedWrites++; } catch (e) { /* wie gehabt schreiben */ }
        }
      }
      writeRaw(pk, raw);
      if (tracked[pk] !== undefined) tracked[pk] = raw;
      emit(key);
      return value;
    },
    remove(key) { const pk = phys(key); removeRaw(pk); if (tracked[pk] !== undefined) tracked[pk] = null; emit(key); },
    /** Merkt den jetzigen Inhalt eines Schlüssels als „so weit hat diese Seite ihn gelesen“ (Grundlage für die Zusammenführung in set). */
    track(key, raw) { const pk = phys(key); tracked[pk] = raw === undefined ? readLS(pk) : raw; },
    /** Lesen mit Rohtext: { value, raw } (raw = null, wenn nichts gespeichert ist). Für track(key, raw): der gelesene Text ist der Vorgänger, kein zweites Lesen. */
    peek(key) {
      const raw = readLS(phys(key));
      let value = null;
      try { value = raw === null ? null : JSON.parse(raw); } catch (e) { value = null; }
      return { value, raw };
    },
    /** Der Stand dieses Profils wird ausdrücklich ersetzt (Import, Zurücksetzen): andere offene Tabs desselben Profils laden neu, statt ihren älteren
        Stand wieder hineinzuführen. Vor dem ersten Schreibvorgang des Ersetzens aufrufen. */
    markReplaced() {
      try { if (!ls) return; const v = Date.now() + '.' + Math.random().toString(36).slice(2, 8); ls.setItem(repKey(), v); repSeen = v; } catch (e) { /* egal */ }
    },
    /** Hat ein anderer Tab diesen Stand ausdrücklich ersetzt (dieser Tab lädt gleich neu und schreibt nichts mehr)? */
    replaced() { return checkReplaced(); },
    /** Der zuletzt von dieser Seite gelesene/geschriebene Wert (gemeinsamer Vorgänger bei zwei Tabs) oder null. */
    base(key) { return parseRaw(tracked[phys(key)]); },
    /** Beobachter für Änderungen durch einen ANDEREN Tab (storage-Ereignis): fn(Schlüssel) für Schlüssel des aktiven Profils. */
    onExternal(fn) { if (typeof fn === 'function') externals.push(fn); },
    /** Wie oft hat set() einen fremden Stand eines anderen Tabs zusammengeführt (Tests). */
    mergedWrites() { return mergedWrites; },
    /** Alle gespeicherten Schlüssel des aktiven Profils (ohne Präfix) plus die geräteweiten. */
    keys() { return logicalKeys(pid); },

    /* ---- Profile: Namensraum ---- */
    /** Id des aktiven Profils. */
    profile() { return pid; },
    /** Aktives Profil setzen (nur beim Start, vor dem Laden des Spielstands; Wechsel im Betrieb = Neuladen). */
    useProfile(id) { pid = ID_RE.test(String(id)) ? String(id) : 'p1'; repSeen = readRep(); return pid; },
    /** Profil nach einer Wiederherstellung aus der Sicherung (IndexedDB) neu bestimmen. */
    reselect() { pid = pickProfile(); repSeen = readRep(); return pid; },
    isGlobal,
    sessionPicked,
    /** Lesen/Schreiben im Namensraum eines ANDEREN Profils (Export, Anlegen, Löschen); löst keine Beobachter aus. */
    getFor(id, key, fallback) {
      try { const raw = ls ? ls.getItem(PREFIX + physFor(id, key)) : memory[physFor(id, key)]; return raw === null || raw === undefined ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
    },
    setFor(id, key, value) { writeRaw(physFor(id, key), JSON.stringify(value)); },
    keysFor(id) { return logicalKeys(id).filter((k) => !isGlobal(k)); },
    /** Alle Daten eines Profils löschen (nie die geräteweiten Schlüssel, nie ein anderes Profil). */
    removeProfile(id) {
      logicalKeys(id).filter((k) => !isGlobal(k)).forEach((k) => removeRaw(physFor(id, k)));
    },
    /** Zeitpunkt (ms) des letzten Schreibens in diesem Browser, 0 = unbekannt. */
    stamp: lsStamp,
    /** Beobachter anmelden: fn(key) nach jedem set/remove. */
    onChange(fn) { if (typeof fn === 'function') listeners.push(fn); },
    /** Ausstehende Sicherungen sofort schreiben (z. B. beim Schließen). */
    flush: idbFlush,
    /** Wird erfüllt, sobald eine ggf. neuere Sicherung aus IndexedDB übernommen wurde. */
    ready: null,
    restored: false,
  };

  // Beim Start: IndexedDB lesen; ist sie neuer als localStorage (oder
  // localStorage leer), wird ihr Inhalt zurückgespielt. Sonst wird die
  // Sicherung einmal vollständig aus localStorage aufgefrischt.
  LT.store.ready = new Promise((resolve) => {
    const timer = setTimeout(resolve, 2500); // nie ewig warten
    idbReadAll().then((data) => {
      try {
        if (data) {
          const idbT = Number(data.__saved) || 0;
          const keys = Object.keys(data).filter((k) => k !== '__saved');
          const idbNewer = idbT > lsStamp() || !lsHasData();
          // Ein ausdrückliches Ersetzen (Zurücksetzen, Import, Wiederherstellen, Konto laden) ist NEUER als der Spiegel (der Spiegel wurde vor dem Ersetzen oder nicht mehr bis
          // zum Ende geschrieben, z. B. Neuladen unmittelbar danach): dann gilt für die Schlüssel dieses Profils der Hauptspeicher, nicht der Spiegel – sonst würde das
          // Zusammenführen mit dem veralteten Spiegel den ersetzten Stand sofort wieder aufblähen (der Spiegel wird danach aus dem Hauptspeicher aufgefrischt)
          const repT = parseFloat(readRep() || '') || 0;
          const staleMine = ls && repT > 0 && repT > idbT;
          const isMine = (k) => (pid === 'p1' ? k.indexOf('p:') !== 0 : k.indexOf(nsOf(pid)) === 0);
          // Schlüssel aus der Sicherung übernehmen, wenn sie neuer ist oder
          // der Schlüssel im localStorage fehlt (teilweise geleert).
          for (const k of keys) {
            let cur = null;
            try { cur = ls ? ls.getItem(PREFIX + k) : (k in memory ? memory[k] : null); } catch (e) { cur = null; }
            if (cur === data[k]) continue;
            if (staleMine && isMine(k)) { if (cur === null) pending[k] = null; continue; } // ersetzt: der Spiegel ist veraltet (fehlende Schlüssel dort auch entfernen)
            const logical = k.replace(/^p:[^:]+:/, '');
            const mergeable = cur !== null && !!LT.merge && LT.merge.isMergeKey(logical);
            if (cur === null || idbNewer || mergeable) {
              let raw = data[k];
              // beide Kopien vorhanden und verschieden: zusammenführen statt „die neuere gewinnt“ (nichts geht verloren)
              if (mergeable) {
                // Einstellungen ohne Stempel (Stand vor der Umstellung): das Profil mit dem späteren savedAt gewinnt (LT.merge) – nach einem
                // harten Beenden ist der localStorage veraltet, die neuere IndexedDB-Kopie liefert die jüngere Einstellung
                try {
                  const curObj = JSON.parse(cur), merged = LT.merge.value(logical, curObj, JSON.parse(data[k]));
                  if (LT.merge.same(merged, curObj)) continue; // der Hauptspeicher hat schon alles (Schlüsselreihenfolge egal)
                  raw = JSON.stringify(merged);
                } catch (e) { raw = idbNewer ? data[k] : cur; }
                if (raw === cur) continue;
              }
              try {
                if (ls) ls.setItem(PREFIX + k, raw);
                else memory[k] = raw;
              } catch (e) { memory[k] = raw; }
              LT.store.restored = true;
            }
          }
          if (LT.store.restored && idbNewer) { try { if (ls) ls.setItem(STAMP, String(idbT)); } catch (e) { /* egal */ } }
          // Umgekehrt: alles, was nur im localStorage steht, in die Sicherung schreiben.
          if (ls) {
            for (let i = 0; i < ls.length; i++) {
              const k = ls.key(i);
              if (!k || k.indexOf(PREFIX) !== 0 || k === STAMP) continue;
              const key = k.slice(PREFIX.length), v = ls.getItem(k);
              if (data[key] !== v) pending[key] = v;
            }
            if (Object.keys(pending).length) idbFlush();
          }
          if (!ls) LT.store.persistent = true; // nur IndexedDB, aber dauerhaft
        }
      } catch (e) { /* egal */ }
      clearTimeout(timer);
      resolve();
    });
  });

  // Browser um dauerhaften Speicher bitten (verhindert automatisches Leeren).
  try {
    if (!LT.config.test && navigator.storage && navigator.storage.persist) {
      navigator.storage.persisted().then((p) => p || navigator.storage.persist()).catch(() => {});
    }
  } catch (e) { /* egal */ }

  // Beim Verlassen / Wegwechseln sofort sichern.
  const flushNow = () => { try { if (LT.progress && LT.progress.flush) LT.progress.flush(); } catch (e) { /* egal */ } idbFlush(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
  window.addEventListener('pagehide', flushNow);
})();
