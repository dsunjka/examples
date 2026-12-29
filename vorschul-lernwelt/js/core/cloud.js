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
     core/d/<Geräte-Id> Kerndokument je Gerät (< 3 KB, schnelle Spur): { v: 2, s, b, k, ls?, lb?, j?, w?, g?, t, d } – Sterne,
                        Bonus-Sticker, Stickeranzahl, bestandene Stationen, Kisten, Forscherkarten, Stufen (LT.merge.coreBuild). EIN
                        Schreibvorgang; jedes Gerät schreibt nur sein eigenes (Untersammlung core/d, höchstens 8 Geräte, ältere werden
                        nach dem Übernehmen aufgeräumt). Ältere Programmstände schrieben ein einzelnes Dokument 'core': es wird
                        weiter gelesen (und beim ausdrücklichen Ersetzen entfernt), nicht mehr geschrieben.
     state              Kopf: { v, savedAt, rev, hash, sig, bytes, parts: [id …], device, writtenAt, progress, stars }
                        (v 1 ohne sig = älterer Stand; er wird gelesen wie jeder andere – kein Datenverlust, keine Umstellung nötig)
     s-<hash>           Teil des Stands: { i, s: "<Textstück>", t: <Schreibzeit ms> } – Stand = JSON-Text, in Stücke ≤ 200 000 Byte
                        geteilt (Dokumentgrenze 256 KiB). Inhaltsadressiert: gleiche Stücke werden nicht neu geschrieben.
     backup-<ms>        Kopf einer Sicherheitskopie { v, kind: 'local'|'server', savedAt, hash, bytes, parts, writtenAt, stars, progress }
     b<ms>-<i>          Teile einer Sicherheitskopie (höchstens 10 Kopien bleiben)
   Der Stand-Text ist { v: 1, keys: { profile, reise, 'reise-schule', wissenKarten, ausmalen-… } } – alle LT.store-
   Schlüssel (auch texte, das Schreibheft) außer gerätebezogenen (EXCLUDE). Der Kopf wird ZULETZT geschrieben: ein halb geschriebener Stand ist nie sichtbar.
   sig = Fingerabdruck des Stands ohne Tageszeit (profile.daily), Zeitstempel und Runden-Journal: nur echte Änderungen zählen.

   Zwei Spuren: (1) Kerndokument – nach cfg.coreDebounceMs (0,8 s), spätestens nach coreMaxWaitMs; beim Verbergen/Schließen der Seite
   genau EINE Anfrage (ohne Lesen). (2) Ganzer Stand – nach cfg.debounceMs, spätestens nach maxWaitMs (Dauerereignisse hungern ihn nicht
   aus). Bei Fehlern (Netz weg) wiederholt das Modul im Betrieb mit wachsender Pause (backoffMs·2ⁿ bis backoffMaxMs; bei
   „Aufrufbudget erschöpft“ länger: budgetBackoffMs·2ⁿ bis budgetMaxMs) und sofort beim Ereignis „online“. Pausen gelten je Spur
   (Kerndokument / ganzer Stand) getrennt, und während einer Pause stößt kein Spielereignis neue Versuche an (nur Vormerken). Kinderwechsel/„Jetzt sichern“: erst Kerndokument, dann ganzer Stand (saveNow).

   Abgleich (decide): gleicher Inhalt (hash oder sig) → nichts. Lokal leer/frisch → Konto laden (Import). Seit der letzten Abstimmung
   (lokal gemerkt: cloudSync.hash/sig) nur lokal geändert → hochladen. Sonst (beide Seiten geändert, nur das Konto geändert, oder
   unbekannt) → ZUSAMMENFÜHREN (LT.merge, js/core/merge.js): kein „höherer Fortschritt gewinnt“ mehr, nichts geht verloren. Das Ergebnis
   wird lokal übernommen (still, auch mitten im Spiel) und ins Konto geschrieben; vor dem Schreiben wird der Kopf neu gelesen (hat ein
   anderes Gerät inzwischen geschrieben: noch einmal zusammenführen, höchstens 3 Durchgänge). Ein verlustfreies Zusammenführen legt
   KEINE Kopie an; nur wenn der Vorgängerstand wirklich ersetzt wird (sein Fingerabdruck ändert sich und das Ergebnis enthält nicht alles
   davon, LT.merge.covers) – oder beim allerersten Kontakt eines Geräts mit einem vorhandenen Konto (Startschutz) – kommt er als
   backup-<ms> ins Konto (lokal bzw. Konto). Der Ring bleibt bei 10 Kopien; Eltern können eine davon wiederherstellen.
   Ausdrückliche Knöpfe behalten Ersetzen: „Aus dem Konto laden“ (import), „Sicherheitskopie wiederherstellen“ (restore) und der
   Datei-Import. Sie ersetzen auch das Kerndokument im Konto (Marker cloudSync.replace: 'all' bzw. 'own'; er überlebt das Neuladen und
   wird erst nach dem erfolgreichen Schreiben gelöscht).
   Startschutz: War der lokale Stand beim Start frisch und gab es noch nie einen erfolgreichen Abgleich (startedFresh && !everSynced),
   wird ein nicht-leeres Konto NIE überschrieben (es wird geladen/zusammengeführt); der Start-Abgleich wird mit Wartezeiten
   (cfg.retryMs) wiederholt, solange das Kind auf Titel/Weltkarte/Elternbereich ist.
   Teile anderer Geräte: Aufräumen löscht nur Teile, die älter als 10 Minuten sind (Zeitstempel t im Teil).
   Pro Dokument gibt es eine Schreibsperre im Modul: auch ein nach Zeitüberschreitung noch laufendes Schreiben
   blockiert ein zweites auf dasselbe Dokument, bis es fertig ist (landet es spät, gilt sein Stand als bekannt).
   Nie wird vor der ersten erfolgreichen Leseantwort des Servers (fromCache: false) geschrieben (Ausnahme: die eine Anfrage beim
   Schließen der Seite, nur nach einem erfolgreichen Abgleich); jeder Schreibvorgang des ganzen Stands liest zuerst den Kopf neu.
   Pro Dokument höchstens ein Schreibvorgang gleichzeitig, nur bei geändertem Inhalt.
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
    debounceMs: TEST ? 120 : 5000, // Wartezeit nach der letzten Änderung bis zum Hochladen des ganzen Stands
    maxWaitMs: TEST ? 1500 : 15000, // …spätestens so lange (Dauerereignisse dürfen das Hochladen nicht aushungern)
    coreDebounceMs: TEST ? 60 : 800, // Kerndokument (Sterne, Sticker, Stationen, Kisten, Karten, Stufen): kurze Wartezeit
    coreMaxWaitMs: TEST ? 600 : 5000,
    backoffMs: TEST ? 200 : 2000, // Wiederholung im Betrieb nach einem Fehler: Anfang, verdoppelt sich …
    backoffMaxMs: TEST ? 2000 : 60000, // … bis höchstens
    timeoutMs: TEST ? 1500 : 10000, // Zeitlimit je Abschnitt (Lesen / Schreiben)
    chunkBytes: 200000, // Größe eines Teil-Dokuments (Grenze der Datenbank: 256 KiB)
    keepBackups: 10,
    keepCores: 8, // Kerndokumente je Gerät (core/d/<Geräte-Id>): höchstens so viele bleiben (die ältesten gehen zuerst; ihr Inhalt steckt längst in den neueren)
    budgetBackoffMs: TEST ? 1500 : 15000, // Fehler „Aufrufbudget“ (resource_exhausted) / „voll“ (quota_exceeded): engmaschiges Wiederholen kann nicht gelingen → längere Pause
    budgetMaxMs: TEST ? 12000 : 300000,
    reload: true, // nach einem Import neu laden (Tests: false = nur neu aufbauen)
    retryMs: [15000, 30000, 60000, 60000, 60000], // Wiederholung des Start-Abgleichs (höchstens so viele Versuche)
    garbageMinAgeMs: 10 * 60 * 1000, // fremde Teile jünger als das werden nie gelöscht
  });
  if (TEST && LT.config.cloud && typeof LT.config.cloud === 'object') Object.assign(cfg, LT.config.cloud); // Tests: window.LT = { config: { cloud: {…} } } vor dem Laden
  /** Schlüssel, die nicht ins Konto gehören (gerätebezogen) bzw. nur Verwaltung sind. */
  const EXCLUDE = ['voiceName', 'naturalVoiceOn', 'cloudSync', 'profiles', 'profileActive', 'profileDevice', 'setupHints', 'deviceId', 'lesenHoerprobe', 'fokusStand', 'texteEntwurf'];
  const MARK = 'lt-cloud';

  /** Dieser Tab wurde von einem anderen für ersetzt erklärt (Import, Zurücksetzen) und lädt neu: er schreibt weder lokal noch ins Konto. */
  const storeReplaced = () => { try { return !!(LT.store.replaced && LT.store.replaced()); } catch (e) { return false; } };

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
  let known = null; // { hash, sig } Stand, der laut letztem Abgleich im Konto liegt
  let timer = null;
  let pendingSince = 0; // seit wann ist etwas unabgeglichen (für die Höchstwartezeit)
  let syncing = null; // laufender Ablauf (nur einer)
  let again = false; // während des Ablaufs hat sich etwas geändert
  let startedFresh = null; // war der lokale Stand beim ersten Abgleich frisch? (null = noch unbekannt)
  let everSynced = false; // gab es schon einen erfolgreichen Abgleich (Konto gelesen UND Entscheidung ausgeführt)?
  let retryTimer = null;
  let retryCount = 0;
  const locks = new Map(); // Dokumentpfad → laufender Schreibvorgang (Doc-Sperre)
  let angehalten = false; // Kinderwechsel läuft: nichts lesen, nichts schreiben (C.halt … C.kidStart)
  let wartetAufWahl = false; // Kinderliste gelesen, der Stand wartet auf die Antwort zu „Wer spielt?“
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
    if (k === 'texte') return !!v.d && typeof v.d === 'object' && Object.keys(v.d).length > 0; // Schreibheft: ein leerer Rahmen zählt nicht, eine Löschmarke schon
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
    return !(p.stars > 0 || p.bonusStickers > 0 || n(p.games) || n(p.items) || n(p.vocab) || n(p.k4 && p.k4.skills) || n(p.k4 && p.k4.cards) || n(p.k4 && p.k4.bd) || n(p.k4 && p.k4.fo) || n(p.k4 && p.k4.gallery && p.k4.gallery.rm) || n(p.k4 && p.k4.gallery && p.k4.gallery.at) || n(p.k4 && p.k4.code && p.k4.code.st) || (p.k4 && p.k4.code && p.k4.code.g > 0) || n(p.lesen && p.lesen.nachweis) || n(p.lesen && p.lesen.sicher) || (p.lesen && p.lesen.check) || n(p.fokus && p.fokus.r) || (p.stickers && p.stickers.length));
  }
  /** Forscherwelt (profile.k4.fo: { Einheit: { c: [Karten], x: [Versuche] } }): gelesene Karten + geschaffte Versuche */
  function foCount(fo) {
    if (!fo || typeof fo !== 'object') return 0;
    return Object.keys(fo).reduce((t, u) => t + (fo[u] && Array.isArray(fo[u].c) ? fo[u].c.length : 0) + (fo[u] && Array.isArray(fo[u].x) ? fo[u].x.length : 0), 0);
  }
  /** Fortschrittswert eines Stands (keys = { profile, reise, 'reise-schule', … }): Sterne + erledigte Stationen × 10 + Sticker. */
  function progressValue(keys) {
    keys = keys || {};
    const p = keys.profile || {};
    const n = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);
    const stars = Math.max(0, Number(p.stars) || 0);
    const stations = n(keys.reise && keys.reise.done) + n(keys['reise-schule'] && keys['reise-schule'].done);
    const stickers = Array.isArray(p.stickers) ? p.stickers.length : 0;
    const k4 = p.k4 && typeof p.k4 === 'object' ? n(p.k4.cards) + n(p.k4.bd) + foCount(p.k4.fo) + (p.k4.gallery && typeof p.k4.gallery === 'object' ? n(p.k4.gallery.rm) + n(p.k4.gallery.at) : 0) + (p.k4.code && typeof p.k4.code === 'object' ? n(p.k4.code.st) + (Array.isArray(p.k4.code.skins) ? Math.max(0, p.k4.code.skins.length - 1) : 0) : 0) : 0; // Klasse 4: verschiedene Sammelkarten + Abzeichen + Mal-Bilder (Arbeiten, Plätze) + gelöste Code-Labor-Level und Roboter
    const lesen = p.lesen && typeof p.lesen === 'object' ? n(p.lesen.sicher) : 0; // Lese-Treppe: sicher gekonnte Stufen (wachsen nur)
    return stars + stations * 10 + stickers + k4 + lesen;
  }
  C._progress = progressValue;
  C._isFresh = isFresh;
  /** Fingerabdruck eines Stand-Textes wie localSnapshot().sig (ohne Tageszeit): gleich bei gleichem Inhalt, egal wie die Spielzeituhr steht. '' wenn unlesbar. */
  function payloadSig(payload) {
    try {
      const keys = JSON.parse(payload).keys;
      if (!keys || typeof keys !== 'object') return '';
      if (keys.profile && typeof keys.profile === 'object' && (keys.profile.daily !== undefined || keys.profile.dailyDev !== undefined)) { keys.profile = Object.assign({}, keys.profile); delete keys.profile.daily; delete keys.profile.dailyDev; }
      if (keys.profile && keys.profile.k4 && typeof keys.profile.k4 === 'object' && keys.profile.k4.days !== undefined) { keys.profile = Object.assign({}, keys.profile); keys.profile.k4 = Object.assign({}, keys.profile.k4); delete keys.profile.k4.days; }
      return hash53(JSON.stringify(keys));
    } catch (e) { return ''; }
  }
  /** Kurzdaten aus einem Stand-Text (für Kopf/Sicherheitskopie): { stars, progress } oder null. */
  function summarize(payload) {
    try { const k = JSON.parse(payload).keys || {}; return { stars: Math.max(0, Number((k.profile || {}).stars) || 0), progress: progressValue(k), name: String((k.profile || {}).name || '').slice(0, 20) }; } catch (e) { return null; }
  }
  /** Lokaler Stand als { payload, hash, sig, stamp, fresh, keys, progress }.
      hash = Prüfsumme des Textes (Kopf prüft damit die Teile); sig = Fingerabdruck ohne Tageszeit (daily) und Journal: ändert sich
      nur, wenn sich wirklich etwas Sicherungswürdiges ändert (sonst wäre der Stand durch die Spielzeituhr „dauernd geändert“). */
  function localSnapshot() {
    try { if (LT.progress && LT.progress.flush) LT.progress.flush(); } catch (e) { /* egal */ }
    const keys = {};
    LT.store.keys().filter(included).sort().forEach((k) => {
      const v = LT.store.get(k, null);
      if (v === null || v === undefined) return;
      if (k === 'profile' && v && typeof v === 'object') { const c = Object.assign({}, v); delete c.savedAt; delete c.round; keys[k] = c; } else keys[k] = v;
    });
    const payload = JSON.stringify({ v: 1, keys });
    const prof = LT.store.get('profile', null);
    // Altprofil ohne savedAt: Stempel 0 (gilt als ältester Stand; der Gerätezeitpunkt wäre durch jedes Speichern „neu“)
    const stamp = (prof && Number(prof.savedAt)) || 0;
    let sig;
    const k4days = keys.profile && keys.profile.k4 && typeof keys.profile.k4 === 'object' && keys.profile.k4.days !== undefined;
    if (keys.profile && (keys.profile.daily !== undefined || keys.profile.dailyDev !== undefined || k4days)) {
      // Tageszeit (daily) und Klasse-4-Lernzeit (k4.days) wachsen laufend und zählen nicht als Änderung
      const d = keys.profile.daily, dv = keys.profile.dailyDev, k4 = keys.profile.k4;
      delete keys.profile.daily;
      delete keys.profile.dailyDev;
      if (k4days) { keys.profile.k4 = Object.assign({}, k4); delete keys.profile.k4.days; }
      sig = hash53(JSON.stringify(keys));
      if (d !== undefined) keys.profile.daily = d;
      if (dv !== undefined) keys.profile.dailyDev = dv;
      if (k4days) keys.profile.k4 = k4;
    } else sig = hash53(payload.slice(8)); // ohne „{"v":1,“
    return { payload, hash: hash53(payload), sig, stamp, fresh: isFresh(keys), keys, progress: progressValue(keys) };
  }
  function readSync() {
    const cs = LT.store.get('cloudSync', null);
    return cs && cs.uid === uid && cs.hash ? cs : null;
  }
  function writeSync(hash, savedAt, sig) {
    const rep = replaceMode();
    const cs = LT.store.get('cloudSync', null) || {};
    importing = true;
    try {
      LT.store.set('cloudSync', Object.assign({ uid, hash, sig: sig || '', savedAt: savedAt || 0, t: Date.now() },
        rep ? { replace: rep, rt: Number(cs.rt) || 0 } : {}, wipePending() ? { wipe: Number(cs.wipe) || 1 } : {}));
    } finally { importing = false; }
  }
  /* „Kerndokument ersetzen“ (nach Wiederherstellen einer Sicherheitskopie, Datei-Import, „Aus dem Konto laden“): überlebt das Neuladen und das
     Schließen des Tabs, weil es im Marker cloudSync steht (je Kind, nie in Sicherungsdateien). 'all' = der ganze Konto-Kern wird durch den
     lokalen ersetzt (Dokumente anderer Geräte und das alte core werden entfernt); 'own' = nur das eigene Kerndokument wird durch den lokalen
     Stand ersetzt (statt mit seinem früheren, höheren Inhalt zusammengeführt zu werden). Gelöscht wird es erst nach dem erfolgreichen Schreiben. */
  function replaceMode() {
    try { const cs = LT.store.get('cloudSync', null); return cs && cs.replace && (!cs.uid || !uid || cs.uid === uid) ? String(cs.replace) : ''; } catch (e) { return ''; }
  }
  /* Zweiter Marker replHead: der KOPF im Konto wird gleich durch den lokalen Stand ersetzt (Datei-Import, Wiederherstellen) – dann liegt der bisherige Konto-Stand
     vorher als Sicherheitskopie im Konto. Getrennt von replace, weil die schnelle Kern-Spur replace längst gelöscht haben kann, wenn der ganze Stand folgt;
     er verschwindet mit dem nächsten erfolgreichen Abgleich des Kopfes (writeSync schreibt cloudSync neu). */
  function replaceHead() {
    try { const cs = LT.store.get('cloudSync', null); return !!(cs && cs.replHead && (!cs.uid || !uid || cs.uid === uid)); } catch (e) { return false; }
  }
  function setReplaceMode(mode) {
    importing = true;
    try {
      const cs = LT.store.get('cloudSync', null) || {};
      const next = Object.assign({}, cs);
      if (uid) next.uid = uid;
      // rt = Zeitpunkt des Ersetzens: 'all' räumt nur Kerndokumente anderer Geräte ab, die NICHT NEUER sind (ein hängender Marker löscht nie später geschriebene Kerne)
      if (mode) { next.replace = mode; next.rt = Date.now(); if (mode === 'all') next.replHead = 1; } else { delete next.replace; delete next.rt; }
      if (!next.hash && !next.replace && !next.replHead && !next.wipe) LT.store.remove('cloudSync'); else LT.store.set('cloudSync', next);
    } catch (e) { /* egal */ } finally { importing = false; }
    // Der Marker verlangt einen Durchlauf auch dann, wenn sich am Stand nichts geändert hat (identischer Import): sonst bliebe er für immer hängen
    if (mode) { try { scheduleCore(); schedule(); } catch (e) { /* egal */ } }
  }
  /** Zeitpunkt (ms) des letzten ausdrücklichen Ersetzens; 0 = unbekannt (Marker ohne Zeitpunkt gilt dann nur wie 'own'). */
  function replaceTime() {
    try { const cs = LT.store.get('cloudSync', null); return cs && cs.replace ? Number(cs.rt) || 0 : 0; } catch (e) { return 0; }
  }
  /** Der lokale Stand wurde ausdrücklich durch einen anderen ersetzt (Datei-Import): auch das Kerndokument im Konto wird ersetzt, nicht zusammengeführt. */
  C.replaceCore = function () { if (C.available()) setReplaceMode('all'); };
  /* Dritter Marker wipe: „Alles zurücksetzen“ gilt auch für das Konto. Er wird VOR dem lokalen Zurücksetzen gesetzt (LT.progress.reset) und erst gelöscht,
     wenn das Konto wirklich geleert ist (Zweig 'wipe' in runSync entfernt cloudSync). Solange er steht, lädt und übernimmt NIEMAND (auch kein zweiter Tab
     desselben Kindes nach dem Neuladen, auch nicht nach einem Netzfehler oder einem Neustart) den alten Konto-Stand: der nächste Abgleich (Start, live, push)
     leert zuerst das Konto und macht dann normal weiter. Ein ausdrückliches „Aus dem Konto laden“ / „Wiederherstellen“ hebt ihn auf. */
  function wipePending() {
    try { const cs = LT.store.get('cloudSync', null); return !!(cs && cs.wipe && (!cs.uid || !uid || cs.uid === uid)); } catch (e) { return false; }
  }
  C.markWipe = function () {
    if (!C.available()) return false;
    importing = true;
    try {
      const cs = LT.store.get('cloudSync', null) || {};
      const next = Object.assign({}, cs, { wipe: Date.now() });
      if (uid) next.uid = uid;
      LT.store.set('cloudSync', next);
      return true;
    } catch (e) { return false; } finally { importing = false; }
  };

  /** Ein Abschnitt mit Zeitlimit; nach Ablauf gilt run.dead, und alles Weitere des Abschnitts bricht ab. */
  const runs = new Set(); // laufende Abschnitte (C.halt bricht sie ab)
  function timed(fn) {
    if (angehalten) { const e = new Error('angehalten'); e.code = 'halt'; return Promise.reject(e); }
    const run = { dead: false, subs: [] };
    runs.add(run);
    run.deadP = new Promise((_, rej) => { run.kill = rej; });
    run.deadP.catch(() => {});
    return new Promise((resolve, reject) => {
      run.halt = () => {
        clearTimeout(to);
        run.dead = true;
        const he = new Error('angehalten');
        he.code = 'halt';
        run.kill(he);
        run.subs.forEach((off) => { try { off(); } catch (e) { /* egal */ } });
        reject(he);
      };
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
    }).then((v) => { runs.delete(run); return v; }, (e) => { runs.delete(run); throw e; });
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
    p = p || myPid(); // festhalten: ein wartender oder wiederholter Schreibvorgang darf nach einem Kinderwechsel nie beim neuen Kind landen
    const myUid = uid;
    await locked(run, name, async () => {
      stats.writes++;
      await call({ dead: false }, () => ref(name, p).set(data)); // läuft zu Ende, auch wenn der Abschnitt abgelaufen ist
      if (run.dead && name === 'state' && p === myPid() && data && data.hash && uid === myUid) {
        // Verspätet gelandet: der Kopf liegt jetzt im Konto – als bekannt zählen (kein zweites Schreiben desselben Stands)
        known = { hash: data.hash, sig: data.sig || '' };
        writeSync(data.hash, data.savedAt, data.sig);
        stats.late = (stats.late || 0) + 1;
      }
    }, p);
    alive(run);
  }
  async function delDoc(run, name, p) {
    p = p || myPid();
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
  /** Teile eines Stands ablegen (nur fehlende, inhaltsadressiert); Rückgabe: Liste der Teil-Namen. Der Kopf kommt separat, zuletzt. */
  async function pushParts(run, snap, prevMeta) {
    const chunks = split(snap.payload, cfg.chunkBytes);
    const have = new Set((prevMeta && prevMeta.parts) || []);
    const ids = [];
    for (let i = 0; i < chunks.length; i++) {
      const id = 's-' + hash53(chunks[i]);
      ids.push(id);
      if (!have.has(id) && ids.indexOf(id) === ids.length - 1) await putDoc(run, id, { i, s: chunks[i], t: Date.now() });
    }
    return ids;
  }
  /** Kopf schreiben. v 2: mit sig (Fingerabdruck ohne Tageszeit); ältere Programme lesen nur hash/parts und stören sich nicht daran. */
  async function pushHead(run, snap, ids, prevMeta) {
    const savedAt = snap.stamp || Date.now();
    await putDoc(run, 'state', { v: 2, savedAt, rev: ((prevMeta && prevMeta.rev) || 0) + 1, hash: snap.hash, sig: snap.sig, bytes: bytes(snap.payload), parts: ids, device, writtenAt: Date.now(), progress: snap.progress, stars: Math.max(0, Number((snap.keys.profile || {}).stars) || 0) });
    return { savedAt, ids };
  }
  /** Stand ablegen: erst die fehlenden Teile, ganz zuletzt den Kopf. */
  async function pushState(run, snap, prevMeta) {
    const ids = await pushParts(run, snap, prevMeta);
    return pushHead(run, snap, ids, prevMeta);
  }
  /** Sicherheitskopie ablegen (Kopf zuletzt); überzählige alte Kopien löschen. */
  async function writeBackup(run, payload, hash, savedAt, kind, p, keep) {
    keep = keep || cfg.keepBackups;
    const docs = await listDocs(run, p).catch((e) => { if (run.dead) throw e; return null; });
    const heads = docs ? docs.filter((d) => /^backup-\d+$/.test(d.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })) : [];
    // Gleicher Stand schon gesichert (gleiche Prüfsumme oder gleicher Fingerabdruck ohne Tageszeit) – in den letzten 5 Kopien: ein wiederholter Import desselben
    // Stands (oder derselbe Stand mit anderer Spielzeituhr) darf den Ring der 10 Kopien nicht mit Doppelten füllen und echte Kopien verdrängen
    const sig = payloadSig(payload);
    if (heads.slice(-5).some((h) => h.data.hash === hash || (sig && h.data.sig === sig))) return;
    const t = Date.now();
    const chunks = split(payload, cfg.chunkBytes);
    const ids = chunks.map((_, i) => 'b' + t + '-' + i);
    for (let i = 0; i < chunks.length; i++) await putDoc(run, ids[i], { i, s: chunks[i], t }, p);
    const sum = summarize(payload) || {};
    const head = { v: 1, kind, savedAt: savedAt || 0, hash, bytes: bytes(payload), parts: ids, writtenAt: t, stars: sum.stars, progress: sum.progress };
    if (sig) head.sig = sig;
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
      await wipeCores(run, id).catch((e) => { if (run.dead) throw e; });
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
  /** Gleicher Stand? Der Kopf trägt (ab v 2) einen Fingerabdruck ohne Tageszeit; ältere Köpfe nur die Textprüfsumme. */
  const sameAsLocal = (meta, local) => !!meta && (meta.hash === local.hash || (!!meta.sig && meta.sig === local.sig));
  /** Reine Entscheidungsfunktion (testbar): was ist zu tun? Siehe Kopfkommentar.
      guard = true: Startschutz (startedFresh && !everSynced) – ein nicht-leeres Konto wird nie überschrieben (es wird zusammengeführt). */
  function decide(local, server, cs, guard) {
    if (server.empty) return local.fresh ? { action: 'noop', why: 'beides leer' } : { action: 'push', why: 'Konto leer' };
    const sh = server.meta.hash;
    if (sameAsLocal(server.meta, local)) return { action: 'noop', why: 'gleicher Stand' };
    if (local.fresh) return { action: 'import', why: 'lokal leer' };
    if (guard) return { action: 'merge', why: 'Konto noch nie gelesen', guarded: true };
    if (cs && cs.hash === sh) return { action: 'push', why: 'nur lokal geändert' };
    if (cs && (cs.hash === local.hash || (cs.sig && cs.sig === local.sig))) return { action: 'merge', why: 'nur Konto geändert' };
    // Beide Seiten geändert (oder unbekannt): zusammenführen – nichts geht verloren (LT.merge)
    return { action: 'merge', why: 'beide geändert' };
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
    if (storeReplaced() && (mode === 'live' || mode === 'push' || mode === 'registry')) return state.phase; // veralteter Tab (lädt gleich neu): nichts mehr ins Konto
    if (mode === 'restore') return runRestore(arg);
    if (mode === 'start') setState({ phase: 'loading', message: '' });
    if (mode !== 'reset') await regPhase();
    if (mode === 'registry') { if (state.phase === 'loading') setState({ phase: 'ok', syncedAt: Date.now() }); return state.phase; }
    // Mehrere Kinder und noch keine Wahl: nur die Kinderliste ist gelesen. Der Stand wird erst abgeglichen, wenn feststeht, WER spielt (lt:picked / C.kidStart)
    if ((mode === 'start' || mode === 'retry' || mode === 'live') && regOk && unconfirmedKid()) { wartetAufWahl = true; if (mode === 'live') stats.held = (stats.held || 0) + 1; setState({ phase: 'ok', syncedAt: Date.now(), message: '' }); return 'wahl'; }
    // Dieses Kind wurde (auf einem anderen Gerät) gelöscht: nichts mehr ins Konto schreiben
    if (LT.profiles && LT.profiles.isDeleted(myPid()) && !(LT.config.test && /[?&]profile=/.test(location.search))) { setState({ phase: 'ok', syncedAt: Date.now(), message: '' }); return 'ok'; }
    // „Alles zurücksetzen“ ist noch nicht im Konto angekommen (Netz weg, anderer Tab war schneller): ZUERST das Konto leeren, dann normal weiter –
    // sonst käme der alte Konto-Stand zurück (frisches lokales Profil + gefülltes Konto = Import)
    if (mode !== 'reset' && mode !== 'import' && mode !== 'registry' && wipePending()) await runSync('reset');
    // Abschnitt 1: Konto lesen und entscheiden
    const plan = await timed(async (run) => {
      const local = localSnapshot();
      let server = await readServer(run, false);
      const cs = readSync();
      let d;
      if (mode === 'import') d = server.empty ? { action: 'none', why: 'Im Konto ist noch nichts gesichert.' } : { action: 'import', why: 'Knopf', backupLocal: !local.fresh };
      else if (mode === 'reset') d = { action: 'wipe', why: 'zurückgesetzt' }; // auch ohne Kopf (nur Kerndokumente im Konto): die Kerne gehen immer mit, sonst kämen sie nach dem Zurücksetzen zurück
      else d = decide(local, server, cs, startedFresh && !everSynced);
      // (push mit Ersetzen-Marker: der Konto-Stand wird gleich überschrieben und vorher als Sicherheitskopie abgelegt)
      if (!server.empty && ((d.action === 'import' && mode !== 'live' && mode !== 'push') || d.action === 'merge' || d.action === 'wipe' || (d.action === 'push' && replaceHead()))) {
        server = Object.assign(server, { payload: await readParts(run, server.meta) });
      }
      return { local, server, d };
    });
    const { server } = plan;
    let { local, d } = plan;
    if ((mode === 'live' || mode === 'push') && d.action === 'import') d = { action: 'hold', why: d.why };

    if (d.action === 'noop') {
      everSynced = true;
      known = { hash: local.hash, sig: local.sig };
      if (!server.empty) writeSync(server.meta.hash, server.meta.savedAt, local.sig);
      setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return 'ok';
    }
    if (d.action === 'none') { setState({ phase: state.phase === 'loading' ? 'ok' : state.phase, message: d.why }); return 'none'; }
    if (d.action === 'hold') {
      known = null;
      setState({
        phase: 'behind',
        message: mode === 'push' ? 'Im Konto liegt ein anderer Stand. Mit „Aus dem Konto laden“ übernehmen.' : 'Im Konto liegt ein anderer Stand (anderes Gerät). Beim nächsten Start wird er geprüft.',
      });
      return 'behind';
    }
    if (d.action === 'wipe') {
      await timed(async (run) => {
        if (!server.empty) {
          await writeBackup(run, server.payload, server.meta.hash, server.meta.savedAt, 'server');
          await delDoc(run, 'state');
        }
        await wipeCores(run); // Kerndokumente (und das alte core) immer, auch wenn nie ein Kopf ankam
        await collectGarbage(run, [], true);
      });
      known = null;
      coreKnown = null;
      everSynced = true;
      try { LT.store.remove('cloudSync'); } catch (e) { /* egal */ }
      setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return 'ok';
    }
    if ((d.action === 'push' || d.action === 'merge') && unconfirmedKid()) {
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
      let pushed;
      await timed(async (run) => {
        // Ausdrückliches Ersetzen (Datei-Import, Wiederherstellen: Marker): der Konto-Stand geht verloren – vorher als Sicherheitskopie ablegen
        // (Nichts geht verloren, wenn der Konto-Stand dem lokalen gleicht – gleiche Prüfsumme oder gleicher Fingerabdruck: dann keine Kopie; writeBackup überspringt außerdem Stände, die schon unter den letzten Kopien liegen)
        if (!server.empty && server.payload && replaceHead() && server.meta.hash !== local.hash && !(server.meta.sig && server.meta.sig === local.sig)) await writeBackup(run, server.payload, server.meta.hash, server.meta.savedAt, 'server');
        local = localSnapshot(); // inzwischen Gespieltes gleich mitnehmen
        pushed = await pushState(run, local, server.empty ? null : server.meta);
        await collectGarbage(run, pushed.ids);
      });
      everSynced = true;
      known = { hash: local.hash, sig: local.sig };
      writeSync(local.hash, pushed.savedAt, local.sig);
      setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
      return 'ok';
    }
    if (d.action === 'merge') return doMerge(mode, plan);
    if (d.action === 'import') return doImport(mode, plan);
    return state.phase;
  }

  /** Teile eines Konto-Stands lesen und prüfen: { meta, payload, keys }. */
  function parseServer(server) {
    let data;
    try { data = JSON.parse(server.payload); } catch (e) { data = null; }
    if (!validState(data)) throw new Error('Konto-Stand unlesbar');
    return { meta: server.meta, payload: server.payload, keys: data.keys };
  }
  /** Zwei Mengen { Schlüssel: Wert } gleich? (nur die Konto-Schlüssel) */
  function sameKeys(a, b) {
    const M = LT.merge;
    const ks = new Set(Object.keys(a).concat(Object.keys(b)).filter(included));
    for (const k of ks) { if (!M.same(a[k], b[k])) return false; }
    return true;
  }
  /* profile.savedAt (Zeitpunkt der letzten Inhaltsänderung) steht NICHT im Konto-Text (localSnapshot entfernt es, sonst änderte jedes Speichern den
     Fingerabdruck), entscheidet aber beim Zusammenführen ungestempelte Einstellungen (Stand von vor der Umstellung: das später gespeicherte Profil gewinnt)
     und gleichstempelige Namen. Deshalb fließt es in die Merge-Eingabe BEIDER Seiten wieder ein (lokal cur.stamp, Konto meta.savedAt) und wird aus
     dem Ergebnis wieder entfernt (es ist kein Inhalt; P.adoptMerged setzt es neu). */
  function withStamp(keys, stamp) {
    stamp = Number(stamp) || 0;
    if (!keys || !keys.profile || typeof keys.profile !== 'object' || !(stamp > 0)) return keys;
    return Object.assign({}, keys, { profile: Object.assign({}, keys.profile, { savedAt: stamp }) });
  }
  function noStamp(keys) {
    if (!keys || !keys.profile || typeof keys.profile !== 'object' || !('savedAt' in keys.profile)) return keys;
    const p = Object.assign({}, keys.profile);
    delete p.savedAt;
    return Object.assign({}, keys, { profile: p });
  }
  /** Lokalen Stand (cur = localSnapshot) mit dem Konto-Stand (srv = parseServer) zusammenführen – mit den Stempeln beider Seiten, ohne Stempel im Ergebnis. */
  const mergeStamped = (cur, srv) => noStamp(LT.merge.keys(withStamp(cur.keys, cur.stamp), withStamp(srv.keys, (srv.meta && srv.meta.savedAt) || (srv.keys.profile && srv.keys.profile.savedAt))));
  /** Zusammengeführte Schlüssel in den lokalen Speicher und den Arbeitsstand übernehmen (nur, was sich ändert). */
  function applyMerged(merged, now) {
    const M = LT.merge;
    let changed = false;
    importing = true;
    try {
      Object.keys(merged).filter(included).forEach((k) => {
        if (M.same(merged[k], now[k])) return;
        changed = true;
        if (k === 'profile' && LT.progress && LT.progress.adoptMerged) LT.progress.adoptMerged(merged[k]);
        else LT.store.set(k, merged[k], { replace: true });
      });
    } finally { importing = false; }
    if (changed) {
      try {
        if (LT.reise && LT.reise.dropStates) LT.reise.dropStates();
        if (LT.progress && LT.progress.applySettings) LT.progress.applySettings();
        if (LT.unlock && LT.unlock.refresh) LT.unlock.refresh();
      } catch (e) { /* egal */ }
    }
    return changed;
  }
  /**
   * Beide Seiten geändert (oder nur das Konto): zusammenführen (LT.merge) – nichts geht verloren, nichts wird „gewonnen“.
   * Ergebnis lokal übernehmen (still, auch mitten im Spiel) und ins Konto schreiben. Vor dem Schreiben wird der Kopf neu gelesen;
   * hat ein anderes Gerät inzwischen geschrieben, wird noch einmal zusammengeführt (höchstens 3 Durchgänge).
   * Wer etwas ändert, legt vorher den überschriebenen Stand als Sicherheitskopie ab (lokal bzw. Konto).
   */
  async function doMerge(mode, plan) {
    const startish = mode === 'start' || mode === 'retry';
    let srv = parseServer(plan.server);
    let backedL = false, backedS = false, pushed = null, local = null, localChanged = false;
    for (let attempt = 0; attempt < 3 && !pushed; attempt++) {
      let cur = localSnapshot();
      let merged = mergeStamped(cur, srv);
      // Sicherheitskopie des Vorgängerstands nur, wenn er wirklich ersetzt wird: der Fingerabdruck (ohne Tageszeit, Zeitstempel, Journal)
      // ändert sich UND das Ergebnis enthält nicht alles davon (LT.merge.covers) – oder es ist der allererste Kontakt (Startschutz).
      // Ein verlustfreies Zusammenführen braucht keine Kopie (sonst füllen zwei Geräte im Wechsel den Ring der 10 Kopien in Minuten).
      const need = (side) => LT.merge.sigText(merged) !== LT.merge.sigText(side) && (!!plan.d.guarded || !LT.merge.covers(merged, side));
      if (!cur.fresh && !backedL && need(cur.keys)) { await timed((run) => writeBackup(run, cur.payload, cur.hash, cur.stamp, 'local')); backedL = true; }
      if (!backedS && need(srv.keys)) { await timed((run) => writeBackup(run, srv.payload, srv.meta.hash, srv.meta.savedAt, 'server')); backedS = true; }
      cur = localSnapshot(); // die Sicherung hat gedauert: Gespieltes dazwischen einbeziehen
      merged = mergeStamped(cur, srv);
      if (applyMerged(merged, cur.keys)) { localChanged = true; stats.merges = (stats.merges || 0) + 1; }
      local = localSnapshot();
      const res = await timed(async (run) => {
        const head = await readServer(run, false);
        if (!head.empty && head.meta.hash !== srv.meta.hash) return { moved: head };
        const p = await pushState(run, local, head.empty ? null : head.meta);
        await collectGarbage(run, p.ids);
        return { pushed: p };
      });
      if (res.moved) {
        stats.remerges = (stats.remerges || 0) + 1;
        const payload = await timed((run) => readParts(run, res.moved.meta));
        srv = parseServer({ meta: res.moved.meta, payload });
      } else pushed = res.pushed;
    }
    if (!pushed) throw new Error('Konto wird gerade geändert');
    everSynced = true;
    known = { hash: local.hash, sig: local.sig };
    writeSync(local.hash, pushed.savedAt, local.sig);
    setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
    if (localChanged) {
      scheduleCore();
      if (startish && idleScreen()) rebuild();
    }
    return 'ok';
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
    setReplaceMode('all'); // der Konto-Kern wird ersetzt (nicht mit dem höheren Stand von vorher zusammengeführt) – auch nach dem Neuladen
    everSynced = true;
    try { if (LT.store.flush) await LT.store.flush(); } catch (e) { /* egal */ }
    setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
    relaunch();
    return 'imported';
  }
  function validState(data) {
    return !!(data && data.keys && (!data.keys.profile || (typeof data.keys.profile === 'object' && data.keys.profile.games)));
  }
  /** Stand in LT.store einspielen (ersetzt alle Konto-Schlüssel, nur das Schreibheft wird zusammengeführt: LT.profiles.texteLaden); sync = Merker für den Abgleich (oder null). */
  function applyState(data, stamp, sync) {
    importing = true;
    try {
      // ERSETZEN: Marker vor dem ersten Schreiben (andere Tabs desselben Kindes laden neu), Schlüssel ohne Zusammenführen mit dem Arbeitsstand
      try { if (LT.store.markReplaced) LT.store.markReplaced(); } catch (e) { /* egal */ }
      LT.store.keys().filter(included).forEach((k) => { if (!(k in data.keys) && k !== 'texte') LT.store.remove(k); });
      if (LT.profiles) LT.profiles.texteLaden(data.keys.texte);
      Object.keys(data.keys).filter((k) => k !== 'profile' && k !== 'texte' && included(k)).forEach((k) => LT.store.set(k, data.keys[k], { replace: true }));
      if (data.keys.profile) {
        const p = Object.assign({}, data.keys.profile, { savedAt: stamp });
        LT.progress.importJSON(JSON.stringify(p), { keepStamp: true });
      }
      if (sync) LT.store.set('cloudSync', { uid, hash: sync.hash, savedAt: sync.savedAt || 0, t: Date.now() });
      else LT.store.remove('cloudSync');
    } finally { importing = false; }
  }
  /** Die höchstens 10 Sicherheitskopien (neueste zuerst): [{ id, at, stars, kind }] – nur für den Elternbereich. */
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

  /** Konto-Stand übernehmen (ersetzt den lokalen: nur bei leerem lokalem Stand oder auf ausdrücklichen Wunsch):
      warten, bis das Kind nicht mitten im Spiel ist; lokalen Stand sichern; einspielen; neu aufbauen. */
  async function doImport(mode, plan) {
    let { local, server, d } = plan;
    let data;
    try { data = JSON.parse(server.payload); } catch (e) { data = null; }
    if (!validState(data)) throw new Error('Konto-Stand unlesbar');
    const startish = mode === 'start' || mode === 'retry';
    if (startish) await whenIdle();
    // Hat sich lokal inzwischen etwas getan, wird nichts überschrieben – der nächste Abgleich entscheidet neu.
    const now = localSnapshot();
    if (startish && now.sig !== local.sig && !now.fresh) { again = true; return state.phase; }
    if (!now.fresh) {
      await timed((run) => writeBackup(run, now.payload, now.hash, now.stamp, 'local'));
    }
    stats.imports++;
    applyState(data, Number(server.meta.savedAt) || Date.now(), { hash: server.meta.hash, savedAt: Number(server.meta.savedAt) || 0 });
    if (mode === 'import') setReplaceMode('own'); // „Aus dem Konto laden“: das eigene Kerndokument folgt dem geladenen Stand (nicht seinem früheren, höheren)
    everSynced = true;
    const after = localSnapshot();
    known = { hash: after.hash, sig: after.sig };
    writeSync(server.meta.hash, Number(server.meta.savedAt) || 0, after.sig);
    if (!LT.merge.same(after.keys.texte, data.keys.texte)) { known = null; schedule(); } // das Heft hatte hier mehr als das Konto: gleich hinterher
    try { if (LT.store.flush) await LT.store.flush(); } catch (e) { /* egal */ }
    setState({ phase: 'ok', syncedAt: Date.now(), message: '' });
    relaunch(startish);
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
  function relaunch(startish) {
    C._relaunches++;
    // Beim Start nie neu laden: das Titelbild käme noch einmal. Neu geladen wird nur nach einer ausdrücklichen Handlung im Elternbereich.
    // Einzige Ausnahme: der Konto-Stand verlangt eine andere Grafik (3D an/aus), das geht nur mit neuer Seite.
    if ((!startish || grafikAnders()) && cfg.reload && !marked()) {
      let set = false;
      try { history.replaceState(null, '', '#' + MARK); set = location.hash.indexOf(MARK) >= 0; } catch (e) { /* egal */ }
      if (!set) { try { if (!window.name) { window.name = MARK; set = true; } } catch (e) { /* egal */ } }
      if (set) { try { reloading = true; location.reload(); return; } catch (e) { reloading = false; /* weiter */ } }
    }
    rebuild();
  }
  const grafikAnders = () => { try { LT.progress.load(); return !!LT.app.grafikAnders(); } catch (e) { return false; } };
  /** Neu aufbauen ohne Neuladen. */
  function rebuild() {
    try {
      if (LT.reise && LT.reise.reloadState) LT.reise.reloadState();
      if (LT.progress) { LT.progress.applySettings(); LT.progress.syncStickers(); }
      if (LT.unlock && LT.unlock.refresh) LT.unlock.refresh();
      const A = LT.app;
      // Titelbild, „Wer spielt?“ und Anlage-Formular bleiben stehen (der Tipp dort schaltet den Ton frei); sie lesen den Stand beim Weitergehen
      if (A && (A.screen === 'splash' || A.screen === 'who' || A.screen === 'newkid')) { /* bleibt */ }
      else if (A && A.screen === 'home' && A.karteErneuern) A.karteErneuern(); // offene Karte: leise, nie unter einem offenen Dialog
      else if (A && A.showHome && A.screen !== 'parents') A.showHome();
      else if (A && A.showParents) A.showParents('settings');
    } catch (e) { /* egal */ }
    scheduleCore(); // der lokale Stand wurde ersetzt/zusammengeführt: das eigene Kerndokument folgt (auch ohne Neuladen)
  }
  /** Marker wieder entfernen, sobald der erste Abgleich nach dem Neuladen fertig ist. */
  function clearMark() {
    try { if (location.hash.indexOf(MARK) >= 0) history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* egal */ }
    try { if (String(window.name).indexOf(MARK) === 0) window.name = ''; } catch (e) { /* egal */ }
  }

  /* ---------------- Kerndokument (schnelle Spur) ---------------- */
  /* Je Gerät ein eigenes Kerndokument core/d/<Geräte-Id> (< 3 KB): Sterne, Bonus-Sticker, Sticker-Anzahl, bestandene Stationen, Kisten,
     Forscherkarten, Stufen – siehe LT.merge.coreBuild. Jedes Gerät schreibt NUR sein eigenes Dokument (nie das eines anderen), und sein
     Inhalt wächst nur (Zusammenführung mit dem eigenen früheren Stand): ein Schreiben ohne vorheriges Lesen – der Beacon beim Schließen der
     Seite – kann daher nichts überschreiben, was ein anderes Gerät weiß. Gelesen werden bei jedem Zyklus ALLE Kerndokumente (eine kleine
     Liste, nie die großen Stand-Teile), zusammengeführt und nur aufwärts in den Stand übernommen. Das frühere einzelne Dokument 'core'
     (ältere Programmstände) wird weiter mitgelesen (beim ersten Zyklus und alle paar Zyklen), aber nicht mehr geschrieben. Höchstens
     cfg.keepCores Dokumente bleiben: ein Gerät räumt erst NACH dem Übernehmen und dem eigenen Schreiben die ältesten fremden auf – ihr
     Inhalt steckt dann in seinem Stand und in seinem Dokument. Ein Schreibvorgang nach kurzer Wartezeit (cfg.coreDebounceMs); beim
     Verbergen/Schließen der Seite genau EINE Anfrage ohne vorheriges Lesen. Was das Konto mehr weiß, kommt nie sinkend zurück in den Stand. */
  const CORE_KEYS = ['profile', 'reise', 'reise-schule', 'wissenKarten'];
  let coreKnown = null; // { mine, doc } – zuletzt gelesenes/geschriebenes EIGENES Kerndokument; mine = Kern des lokalen Stands dazu (Text)
  let coreBusy = null;
  let coreAgain = false;
  let coreTimer = null;
  let coreSince = 0;
  let coreCycles = 0;
  /* Fehler im Betrieb (Netz weg, Zeitüberschreitung, Aufrufbudget) – je Spur getrennt (core = Kerndokument, full = ganzer Stand):
     eine gelingende Spur löscht nie die Pause der anderen. Läuft die Pause einer Spur, wird dort nichts Neues angestoßen (nur vorgemerkt;
     dirty-Prüfung beim Wiederholen), sonst hielte jedes Spielereignis die Wiederholungen eng. */
  const lanes = { core: { failures: 0, timer: null }, full: { failures: 0, timer: null } };
  const backingOff = (lane) => !!lanes[lane].timer;
  const totalFailures = () => lanes.core.failures + lanes.full.failures;
  const coreStrip = (c) => { if (!c || typeof c !== 'object') return c; const o = Object.assign({}, c); delete o.t; delete o.d; return o; };
  function localCoreKeys() { const k = {}; CORE_KEYS.forEach((key) => { const v = LT.store.get(key, null); if (v !== null && v !== undefined) k[key] = v; }); return k; }
  const localCore = () => LT.merge.coreBuild(localCoreKeys());
  // Ein Ersetzen-Marker verlangt einen Durchlauf auch bei unverändertem Inhalt (identischer Import), sonst bliebe er hängen
  const coreDirty = () => !coreKnown || LT.merge.canon(localCore()) !== coreKnown.mine || !!replaceMode();
  /** Kennung dieses Geräts (Browsers) für das eigene Kerndokument; bleibt über Neustarts gleich (höchstens cfg.keepCores Geräte-Dokumente). */
  const coreDev = () => { try { return LT.progress.deviceId(); } catch (e) { return device; } };
  const coreName = (id) => 'core/d/' + (id || coreDev());
  /** Katalog der App, mit dem Kürzel des Kerndokuments wieder zu Stationen, Spielen und Stickern werden. */
  function catalog() {
    return { stations: LT.reise && LT.reise.stationCatalog ? LT.reise.stationCatalog() : {}, games: Object.keys(LT.games || {}), stickers: (LT.stickers || []).map((s) => s.id), k4Stickers: (LT.stickersK4 || []).map((s) => s.id) };
  }
  /** Alle Kerndokumente dieses Kindes: [{ id, data }]; nur eine vollständige Serverantwort zählt. */
  async function listCores(run, p) {
    const snap = await call(run, () => db.collection(base + '/' + nm('core/d', p)).get());
    alive(run);
    if (!snap || (snap.metadata && snap.metadata.fromCache)) throw new Error('keine Antwort');
    stats.reads++;
    return snap.docs.map((d) => ({ id: d.id, data: d.data() || {} }));
  }
  /** Alle Kerndokumente (und das alte core) eines Kindes löschen (Zurücksetzen, gelöschtes Kind). */
  async function wipeCores(run, p) {
    const docs = await listCores(run, p).catch((e) => { if (run.dead) throw e; return []; });
    for (const d of docs) await delDoc(run, 'core/d/' + d.id, p).catch((e) => { if (run.dead) throw e; });
    await delDoc(run, 'core', p).catch((e) => { if (run.dead) throw e; });
  }
  /** Darf das Kerndokument gelesen/geschrieben werden? (aktives, bekanntes, nicht gelöschtes Kind, Konto verbunden, lokal nicht leer) */
  function coreReady(allowFresh) {
    if (!started || !db || !base || importing) return false;
    if (state.phase === 'off' || state.phase === 'anon') return false;
    if (wipePending() || storeReplaced()) return false; // Konto wird erst geleert (nie den alten Stand übernehmen) / dieser Tab ist veraltet und lädt gleich neu
    if (unconfirmedKid()) return false;
    if (LT.profiles && LT.profiles.isDeleted(myPid()) && !(LT.config.test && /[?&]profile=/.test(location.search))) return false;
    return !!allowFresh || !isFresh(localCoreKeys());
  }
  /** Ein Durchlauf: Kerndokumente lesen, Mehrwissen des Kontos übernehmen (nur aufwärts), bei Änderung das eigene in EINEM Schreibvorgang ablegen. */
  async function coreCycle(opts) {
    // Nur beim Start (opts.adopt): auch ein frisches Gerät liest die Kerndokumente und übernimmt sie (Konto mit nur Kerndokumenten, der Kopf kam nie an).
    // Es schreibt dabei NICHTS (das eigene Dokument erst nach dem ersten Spielen) und räumt nichts auf.
    if (!coreReady(!!(opts && opts.adopt))) return 'skip';
    const adoptOnly = !!(opts && opts.adopt) && isFresh(localCoreKeys());
    const M = LT.merge;
    let adopted = false;
    await timed(async (run) => {
      let mode = replaceMode(); // '' | 'own' | 'all' (überlebt das Neuladen)
      // 'all' ohne Zeitpunkt (Marker ohne rt) gilt nur wie 'own': nie Kerne anderer Geräte entfernen, deren Alter unbekannt ist
      const rt = mode === 'all' ? replaceTime() : 0;
      const markerMode = mode;
      if (mode === 'all' && !rt) mode = 'own';
      const myId = coreDev();
      const docs = await listCores(run);
      coreCycles++;
      let legacy = null;
      if (coreCycles === 1 || coreCycles % 5 === 0 || mode === 'all') { const snap = await readDoc(run, 'core'); legacy = snap.exists ? snap.data() : null; }
      const others = docs.filter((d) => d.id !== myId);
      const own = docs.find((d) => d.id === myId);
      const ownRemote = own ? coreStrip(own.data) : null;
      // 'all': nur Dokumente, die NICHT NEUER sind als das Ersetzen, gehören zum ersetzten Stand (werden nicht übernommen und gehen weg);
      // ein später geschriebenes (anderes Gerät, nach dem Import weitergespielt) ist neuer Inhalt: übernehmen, nie löschen
      const stale = (d) => mode === 'all' && num0(d.t) <= rt;
      const keepOthers = others.filter((d) => !stale(d.data));
      const keepLegacy = legacy && !stale(legacy) ? legacy : null;
      let remote = null;
      keepOthers.map((d) => coreStrip(d.data)).concat(keepLegacy ? [coreStrip(keepLegacy)] : []).forEach((c) => { remote = remote ? M.coreMerge(remote, c) : c; });
      if (remote) {
        const part = M.coreToKeys(remote, catalog());
        const mine = localCoreKeys();
        // Sticker: nur so viele ergänzen, wie das Konto mehr zählt (nach Katalog-Reihenfolge, lieber zu viel als zu wenig)
        // Klasse 4: die neuen Sticker kommen genau (Bitmaske im Kern), die alten nach Anzahl
        const have = new Set((mine.profile && mine.profile.stickers) || []);
        const k4new = M.coreStickersK4 ? M.coreStickersK4(remote, catalog()).filter((id) => !have.has(id)) : [];
        const want = Math.max(0, Math.round(Number(remote.k) || 0) - have.size - k4new.length);
        part.profile.stickers = (catalog().stickers || []).filter((id) => !have.has(id)).slice(0, want).concat(k4new);
        // Stationen/Kisten, die lokal schon bekannt sind, nicht noch einmal anfassen (kein „Änderung“ nur wegen true ↔ 'pass')
        ['reise', 'reise-schule'].forEach((jid) => {
          const mj = mine[jid], pj = part[jid];
          if (!pj || !mj) return;
          Object.keys(pj.done || {}).forEach((k) => { const l = mj.done && mj.done[k]; if (l && l !== 'tries') delete pj.done[k]; else if (l === 'tries' && pj.done[k] !== 'pass') delete pj.done[k]; });
          Object.keys(pj.chests || {}).forEach((k) => { if (mj.chests && mj.chests[k]) delete pj.chests[k]; });
        });
        const merged = M.keys(mine, part);
        const cur = {};
        CORE_KEYS.forEach((k) => { if (mine[k] !== undefined) cur[k] = mine[k]; });
        if (applyMerged(merged, cur)) { adopted = true; stats.coreAdopted = (stats.coreAdopted || 0) + 1; }
      }
      if (adoptOnly) return;
      const mineNow = localCore();
      const doc = mode || !ownRemote ? mineNow : M.coreMerge(mineNow, ownRemote);
      let out = own ? own.data : null;
      if (!ownRemote || M.canon(doc) !== M.canon(ownRemote)) {
        out = Object.assign({}, doc, { t: Date.now(), d: myId });
        await putDoc(run, coreName(), out);
        stats.coreWrites = (stats.coreWrites || 0) + 1;
      }
      coreKnown = { mine: M.canon(mineNow), doc: out };
      if (mode === 'all') { // ausdrücklich ersetzt: ältere Dokumente anderer Geräte und das alte core gehen weg
        const gone = async (name) => { // unmittelbar vor dem Löschen noch einmal lesen: hat sein Gerät inzwischen weitergeschrieben, bleibt es
          try {
            const snap = await readDoc(run, name);
            if (snap.exists && !stale(snap.data() || {})) return;
            await delDoc(run, name);
          } catch (e) { if (run.dead) throw e; }
        };
        for (const d of others) if (stale(d.data)) await gone(coreName(d.id));
        if (legacy && !keepLegacy) await gone('core');
      } else if (others.length + 1 > cfg.keepCores) { // aufräumen NACH dem Übernehmen und dem eigenen Schreiben
        const old = others.slice().sort((a, b) => num0(a.data.t) - num0(b.data.t) || a.id.localeCompare(b.id)).slice(0, others.length + 1 - cfg.keepCores);
        const now = Date.now();
        for (const d of old) {
          // Nur Dokumente, die schon lange nicht mehr geschrieben wurden (ein junges könnte gerade von seinem Gerät fortgeschrieben werden), und nur, wenn
          // es sich beim erneuten Lesen unmittelbar vor dem Löschen nicht verändert hat (Rennen mit dem Besitzer: dessen neuerer Inhalt ginge sonst verloren)
          if (!(num0(d.data.t) > 0 && now - num0(d.data.t) > cfg.garbageMinAgeMs)) continue;
          try {
            const snap = await readDoc(run, coreName(d.id));
            if (!snap.exists || num0((snap.data() || {}).t) > num0(d.data.t)) continue;
            await delDoc(run, coreName(d.id));
            stats.corePruned = (stats.corePruned || 0) + 1;
          } catch (e) { if (run.dead) throw e; }
        }
      }
      if (markerMode) setReplaceMode('');
    });
    stats.coreCycles = (stats.coreCycles || 0) + 1;
    if (adopted) schedule(); // der lokale Stand hat sich geändert: ganzer Stand folgt
    // Start-Übernahme (frisches Gerät, Konto mit nur Kerndokumenten): ein schon gezeichneter Startbildschirm zeigt sonst „⭐ 0“ – neu zeichnen.
    // Nur Weltkarte/Elternbereich: Titelbild (Tipp schaltet den Ton frei) und „Wer spielt?“ bleiben stehen, sie lesen den Stand beim Weitergehen
    if (adopted && opts && opts.adopt) { try { const sc = LT.app && LT.app.screen; if (sc === 'home' || sc === 'parents') rebuild(); } catch (e) { /* egal */ } }
    return 'ok';
  }
  const num0 = (x) => { const v = Number(x); return isFinite(v) ? v : 0; };
  /** Kerndurchlauf einreihen (immer nur einer; Änderungen währenddessen lösen genau einen weiteren aus). force: auch während einer Pause (ausdrücklicher Wunsch). */
  function runCore(force, opts) {
    if (angehalten) return Promise.resolve('halt');
    if (coreBusy) { coreAgain = true; return coreBusy; }
    if (!force && backingOff('core')) return Promise.resolve('wait'); // Pause läuft: bei ihrem Ende wird geprüft (retryLane)
    coreBusy = coreCycle(opts).then((r) => { succeeded('core'); return r; }, (e) => { failed(e, 'core'); return 'error'; }).then((r) => {
      coreBusy = null;
      if (coreAgain) { coreAgain = false; scheduleCore(); }
      return r;
    });
    return coreBusy;
  }
  /** Kerndokument bald schreiben: kurze Wartezeit nach der letzten Änderung, aber spätestens nach coreMaxWaitMs seit der ersten. */
  function scheduleCore() {
    if (!started || angehalten || importing || backingOff('core')) return;
    const now = Date.now();
    if (!coreSince) coreSince = now;
    clearTimeout(coreTimer);
    coreTimer = setTimeout(() => {
      coreTimer = null;
      coreSince = 0;
      if (!coreDirty() && coreKnown) return;
      runCore();
    }, Math.max(0, Math.min(cfg.coreDebounceMs, coreSince + cfg.coreMaxWaitMs - now)));
  }
  /** Seite wird verborgen/geschlossen: das eigene Kerndokument in EINER Anfrage absetzen (ohne Lesen, ohne Warten). Sicher, weil es nur
      dem eigenen Dokument gilt und dessen Inhalt nur wächst (Zusammenführung mit dem zuletzt bekannten eigenen Stand). */
  function beacon() {
    try {
      if (!coreReady() || !(everSynced || coreKnown) || !coreDirty()) return false;
      const M = LT.merge;
      const mine = localCore();
      const mode = replaceMode();
      const doc = Object.assign({}, coreKnown && !mode ? M.coreMerge(mine, coreStrip(coreKnown.doc)) : mine, { t: Date.now(), d: coreDev() });
      stats.beacons = (stats.beacons || 0) + 1;
      const prev = coreKnown;
      const kn = { mine: M.canon(mine), doc };
      const r = ref(coreName()).set(doc);
      coreKnown = kn; // sofort (ein zweites Ereignis – visibilitychange und pagehide – sendet nicht noch einmal) …
      if (r && typeof r.catch === 'function') {
        r.catch((e) => { // … aber ein Fehlschlag zählt nicht als gesendet: zurücknehmen, die langsame Spur holt es nach (Pause, „online“)
          if (coreKnown === kn) coreKnown = prev;
          failed(e, 'core');
        });
      }
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- Steuerung ---------------- */
  /** Abgleich einreihen: immer nur einer gleichzeitig; Änderungen währenddessen lösen danach genau einen weiteren aus. */
  function sync(mode, arg) {
    if (angehalten) return Promise.resolve('halt');
    if (syncing) {
      if (mode === 'import' || mode === 'reset' || mode === 'push' || mode === 'restore' || mode === 'registry') return syncing.then(() => sync(mode, arg)); // ausdrückliche Wünsche gehen nicht verloren
      if (mode === 'retry') return syncing;
      again = true;
      return syncing;
    }
    syncing = (async () => {
      let res;
      if (mode === 'start' || mode === 'retry') regOk = false;
      try { res = await runSync(mode, arg); succeeded('full'); } catch (e) {
        if (angehalten) { syncing = null; return 'halt'; } // Kinderwechsel: kein Fehler, keine Wiederholung
        const msg = e && e.code === 'timeout' ? 'keine Antwort' : e && e.code === 'revoked' ? 'Zugriff beendet' : e && e.message ? String(e.message).slice(0, 60) : 'Fehler';
        setState({ phase: 'error', message: msg });
        res = 'error';
        failed(e, mode);
      }
      // Erste Lesung abgeschlossen? Nur ein vollständiger Start-Abgleich (Liste gelesen, Konto-Stand ohne Fehler/Halt) zählt als „gelesen“.
      // Nach einem Import mit Neuladen bleibt die Lesung „pending“: bis zum Neuladen darf keine Auswahl erscheinen oder gelten
      // (ein Tipp auf „Wer spielt?“ träfe sonst auf einen laufenden Import; siehe LT.profilesUI.showWait).
      if ((mode === 'start' || mode === 'retry') && regState !== 'none' && !(res === 'imported' && reloading)) setReg(regOk && (res === 'ok' || res === 'imported' || res === 'none' || res === 'wahl') ? 'read' : 'failed');
      syncing = null;
      if (res === 'ok' && (mode === 'start' || mode === 'retry')) runCore(true, { adopt: true }); // gleich danach: die Kerndokumente des Kontos lesen (auch auf einem frischen Gerät)
      if (again && res !== 'imported') { again = false; schedule(); }
      if (res !== 'imported') scheduleRetry();
      return res;
    })();
    return syncing;
  }
  /* Start-Abgleich wiederholen, solange das Kind frisch gestartet ist und noch nie ein Abgleich gelang (Backoff cfg.retryMs). */
  const wantRetry = () => started && !angehalten && !wartetAufWahl && startedFresh === true && !everSynced && retryCount < (cfg.retryMs || []).length && state.phase !== 'off' && state.phase !== 'anon';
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
  /** Fehler im Betrieb (Netz weg, Zeitüberschreitung): wiederholen mit wachsender Pause (cfg.backoffMs·2ⁿ, höchstens backoffMaxMs).
      Aufrufbudget erschöpft (resource_exhausted) oder Konto voll (quota_exceeded): engeres Wiederholen kann nicht gelingen – längere Pause
      (cfg.budgetBackoffMs·2ⁿ, höchstens budgetMaxMs). Je Spur (core / full) getrennt. */
  function failed(e, what) {
    if (angehalten) return;
    const lane = what === 'core' ? 'core' : 'full';
    const L = lanes[lane];
    L.failures++;
    stats.failures = (stats.failures || 0) + 1;
    if (!started || L.timer || state.phase === 'off' || state.phase === 'anon') return;
    const budget = !!e && (e.code === 'resource_exhausted' || e.code === 'quota_exceeded');
    const n = Math.pow(2, Math.min(L.failures - 1, 10));
    const wait = budget ? Math.min(cfg.budgetMaxMs, cfg.budgetBackoffMs * n) : Math.min(cfg.backoffMaxMs, cfg.backoffMs * n);
    L.timer = setTimeout(() => { L.timer = null; retryLane(lane); }, wait);
    stats.lastBackoff = wait;
    stats['lastBackoff_' + lane] = wait;
  }
  function succeeded(lane) { const L = lanes[lane]; L.failures = 0; if (L.timer) { clearTimeout(L.timer); L.timer = null; } }
  /** Offenes einer Spur jetzt noch einmal versuchen (nach der Pause). */
  function retryLane(lane) {
    if (!started || state.phase === 'off' || state.phase === 'anon') return;
    stats.retriesLive = (stats.retriesLive || 0) + 1;
    // Start noch nicht gelungen (frisches Gerät, nie ein Abgleich): Wiederholung wie der Start-Abgleich ('retry': darf laden), nicht 'live' – das meldete fälschlich „anderer Stand im Konto“
    if (lane === 'core') { if (!coreKnown || coreDirty()) runCore(); } else if (dirty()) sync(startedFresh === true && !everSynced ? 'retry' : 'live');
  }
  /** Alles Offene jetzt noch einmal versuchen (Netz zurück: Pausen aufheben). */
  function retryNow() {
    ['core', 'full'].forEach((lane) => { const L = lanes[lane]; if (L.timer) { clearTimeout(L.timer); L.timer = null; } });
    retryLane('core');
    retryLane('full');
  }
  function dirty() { return !known || known.sig !== localSnapshot().sig || regDirty() || replaceHead() || wipePending(); }
  /** Ganzen Stand bald abgleichen: Wartezeit nach der letzten Änderung (debounceMs), spätestens aber maxWaitMs nach der ersten
      unabgeglichenen – Dauerereignisse (Spielzeituhr, Folge von Antworten) dürfen das Sichern nicht aushungern. */
  function schedule() {
    if (!started || angehalten || importing || backingOff('full')) return;
    const now = Date.now();
    if (!pendingSince) pendingSince = now;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      pendingSince = 0;
      if (state.phase === 'off' || state.phase === 'anon') return;
      if (!dirty()) return; // nur bei geändertem Inhalt
      sync('live');
    }, Math.max(0, Math.min(cfg.debounceMs, pendingSince + cfg.maxWaitMs - now)));
  }
  /** Seite wird verborgen / geschlossen: zuerst das Kerndokument in einer Anfrage (kommt fast immer an), dann – wenn noch Zeit ist – der ganze Stand. */
  function flushNow(full) {
    if (!started || angehalten || importing || state.phase === 'off' || state.phase === 'anon') return;
    clearTimeout(coreTimer);
    coreTimer = null;
    coreSince = 0;
    beacon();
    if (!full) return;
    clearTimeout(timer);
    timer = null;
    pendingSince = 0;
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
      if (CORE_KEYS.indexOf(key) >= 0) scheduleCore();
      schedule();
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(true); });
    window.addEventListener('pagehide', () => flushNow(false));
    window.addEventListener('online', () => { if (totalFailures() || (started && (dirty() || coreDirty()))) retryNow(); });
    window.addEventListener('lt:picked', () => {
      if (angehalten) return; // Wechsel läuft: C.kidStart gleicht danach ab
      if (wartetAufWahl) { C.kidStart(); return; }
      schedule(); scheduleCore(); // Kind gewählt: zurückgehaltene Änderungen jetzt sichern
    });
    return sync('start').then((r) => { clearMark(); return r; });
  };
  /* ---- Kinderwechsel ohne Neuladen (LT.app.wechsleKind) ---- */
  /**
   * Alles anhalten, was für das bisherige Kind noch läuft, und warten, bis es wirklich steht. Erst danach darf LT.store das Kind wechseln:
   * jeder Ablauf liest und schreibt „das aktive Kind“ und würde sonst Stände zweier Kinder vermischen.
   */
  C.halt = async function () {
    if (!started) return;
    angehalten = true;
    [timer, coreTimer, retryTimer].forEach((t) => clearTimeout(t));
    timer = coreTimer = retryTimer = null;
    ['core', 'full'].forEach((l) => { clearTimeout(lanes[l].timer); lanes[l].timer = null; lanes[l].failures = 0; });
    while (syncing || coreBusy) {
      Array.from(runs).forEach((r) => { if (r.halt) r.halt(); });
      await Promise.race([Promise.all([syncing, coreBusy].map((x) => Promise.resolve(x).catch(() => null))), new Promise((r) => setTimeout(r, 50))]);
    }
  };
  /** Das jetzt aktive Kind von vorn abgleichen (nach C.halt und dem Wechsel in LT.store bzw. nach der Wahl). → Ergebnis des Abgleichs */
  C.kidStart = function () {
    if (!started) return Promise.resolve(state.phase);
    wartetAufWahl = false;
    if (regState !== 'none') setReg('pending');
    // Läuft gerade noch ein Abgleich (z. B. nach kurzem Verbergen der App), ihn erst beenden: an ihn angehängt ginge der Start-Abgleich verloren
    return syncing || coreBusy ? C.halt().then(vonVorn) : vonVorn();
  };
  function vonVorn() {
    angehalten = false;
    startedFresh = null; everSynced = false; known = null; again = false; retryCount = 0; pendingSince = 0; reloading = false;
    coreKnown = null; coreAgain = false; coreSince = 0; coreCycles = 0;
    return sync('start');
  }
  /** Hat das spielende Kind auf diesem Gerät noch keinen eigenen Stand? (dann lohnt es sich, den Konto-Stand abzuwarten) */
  C.frisch = () => { try { return !!localSnapshot().fresh; } catch (e) { return false; } };
  /** Knopf „Jetzt sichern“ und Kinderwechsel: erst das Kerndokument (schnell), dann der ganze Stand. */
  C.saveNow = function () {
    clearTimeout(timer);
    timer = null;
    pendingSince = 0;
    clearTimeout(coreTimer);
    coreTimer = null;
    coreSince = 0;
    const core = started && db ? runCore(true).catch(() => null) : Promise.resolve();
    return core.then(() => sync('push')).then(() => C.status());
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
  C._reset = function () {
    startedFresh = null; regKnown = null; everSynced = false; retryCount = 0; clearTimeout(retryTimer); retryTimer = null; locks.clear(); started = false; db = null; base = null; uid = null; known = null; syncing = null; again = false; reloading = false;
    clearTimeout(timer); timer = null; pendingSince = 0; clearTimeout(coreTimer); coreTimer = null; coreSince = 0; coreKnown = null; coreBusy = null; coreAgain = false;
    ['core', 'full'].forEach((l) => { clearTimeout(lanes[l].timer); lanes[l].timer = null; lanes[l].failures = 0; }); coreCycles = 0;
    angehalten = false; wartetAufWahl = false; runs.clear();
    regState = 'pending'; regOk = false; setState({ phase: 'off', syncedAt: 0, message: '' });
  };
  C._decideLocal = localSnapshot;
  /** Nur für Tests: eine Sicherheitskopie wie beim Ersetzen ablegen (mit der Dublettenprüfung von writeBackup). */
  C._backup = (payload, kind) => connect().then(() => timed((run) => writeBackup(run, payload, hash53(payload), 0, kind || 'server')));
  C._known = () => known;
  C._core = { local: localCore, known: () => coreKnown, cycle: runCore };
})();
