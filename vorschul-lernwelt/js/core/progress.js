/* ==========================================================================
   LT.progress – Lernstand, adaptive Schwierigkeit, Sterne & Sticker, Zeit.

   Didaktik der Anpassung (Zone der nächsten Entwicklung):
   - Eine Runde besteht aus mehreren Aufgaben (Standard 5).
   - Gewertet wird, ob eine Aufgabe beim ERSTEN Versuch gelöst wurde.
   - ≥ 80 % auf Anhieb  → nächste Stufe (wenn vorhanden)
   - < 50 % auf Anhieb  → eine Stufe leichter (Erfolgserlebnis sichern)
   - dazwischen          → Stufe bleibt (festigen)
   - Für jede beendete Runde gibt es mindestens 1 Stern: Dranbleiben zählt!
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;

  const DEFAULT_SETTINGS = {
    speech: true,
    speechRate: 0.9,
    sound: true,
    showText: false, // Text in Flos Sprechblase: für Kinder, die nicht lesen, aus (Bestandsprofile behalten ihren Wert, siehe P.load)
    breakMinutes: 20, // 0 = aus
    dailyLimit: 0, // Minuten, 0 = aus
    praiseName: true,
    stage: 'vorschule', // Lernstufe: 'vorschule' | 'klasse1' | 'klasse4' (Rang 0/1/2): Klasse 1 schaltet Schule + Reise Teil 2 frei, Klasse 4 die K4-Inseln. Klasse 5 bis 7 (Rang 3 bis 5): siehe js/core/stages.js
    speechMode: 'auto', // Lesemodus: 'auto' (Flo spricht alles) | 'tap' (nur auf Tipp: Flo / 🔊) | 'off' (nie) – siehe P.reader()
    graphics: 'auto', // 3D-Welt (js/world3d): 'auto' | 'on' | 'off' – wirkt nach dem Neuladen
    demoFirst: true, // Erste Aufgabe eines neuen Spiels vormachen (LT.engine, im Testmodus aus)
    unlockAll: false, // Elternschalter „Alles freischalten (mit 🌱-Hinweisen)“ (LT.unlock, im Testmodus Standard)
    wordIntro: true, // Neue Bildwörter vor der ersten Abfrage vorstellen (LT.vocab, im Testmodus aus, &words=1 an)
    vergleich: true, // Vergleichsrunde „Suchen“ alle vier Wochen (LT.fokus.vergleichHeute; abschaltbar auf der Elternkarte „Dranbleiben“)
    previewTap: true, // „Erst vorlesen, dann starten“: 1. Tippen = Flo sagt, was es ist; 2. Tippen = los (LT.unlock.preview)
  };

  /** Ränge der Lernstufen (js/core/stages.js); unbekannte Werte zählen als Vorschule. */
  const STAGE_RANK = LT.stages.RANK;

  /** Gibt es schon Reise-Daten (Teil 1 oder 2: Stationen geschafft oder Schatzkiste auf)? */
  function hasJourney() {
    return ['reise', 'reise-schule'].some((k) => {
      const j = LT.store.get(k, null);
      const filled = (o) => !!o && typeof o === 'object' && Object.keys(o).length > 0;
      return !!j && typeof j === 'object' && (filled(j.done) || filled(j.chests));
    });
  }

  function freshProfile() {
    return {
      version: 1,
      name: '',
      createdAt: Date.now(),
      stars: 0,
      stickers: [],
      bonusStickers: 0,
      freshStickers: [],
      games: {},
      daily: {}, // 'YYYY-MM-DD' -> Sekunden
      adventure: null, // Tagesabenteuer
      settings: Object.assign({}, DEFAULT_SETTINGS),
      // Freischaltung (js/core/unlock.js): neue Profile starten leer, ohne Migration
      unlocked: { games: {}, islands: {}, flags: {} },
      unlockSeen: { games: {}, islands: {}, flags: {} },
      unlockQueue: [],
      unlockVersion: 1,
      // Wort-Einführung (js/core/vocab.js): { 'wort': { n: Begegnungen, t: zuletzt (ms) } }
      vocab: {},
      vocabVersion: 1,
    };
  }

  /**
   * Neuer Spielstand (neues Kind, Zurücksetzen): Name aus der Profilliste (LT.profiles) und – wenn dort ein Alter steht –
   * die Startvoreinstellungen zum Alter (Lernstufe, Bewegungspause, Tageslimit; Tabelle in js/core/profiles.js).
   * Bestandsprofile haben schon einen Spielstand und kommen hier nie vorbei; ohne Alter bleibt alles wie die Vorgaben.
   */
  function seedName(p) {
    try {
      const Pr = LT.profiles;
      if (!Pr) return;
      const e = Pr.get(LT.store.profile());
      if (!p.name && Pr.count() > 1 && e && e.name) p.name = e.name;
      // Alter über dem hier angebotenen (13/14, Kind von einem neueren Gerät): wie das höchste angebotene, nie Vorschule.
      // Ungestempelt, damit der jahrgang des neueren Geräts beim Zusammenführen bleibt.
      const pre = e && e.age ? Pr.presetFor(Math.min(e.age, Pr.AGE_MAX)) : null;
      if (pre) {
        Object.assign(p.settings, pre); // p ist ein frischer Spielstand: alle Werte sind noch Vorgaben
        // Startstufe Klasse 1/4 (ab 7): die Migration in js/core/unlock.js (unlockVersion fehlt) setzt Freischaltung und „gesehen“
        // still – sonst feiert die Weltkarte beim ersten Besuch „Hurra, jetzt sind alle Inseln aus Teil eins offen!“
        if (STAGE_RANK[p.settings.stage] >= 1) delete p.unlockVersion;
      }
    } catch (e) { /* egal */ }
  }

  /** Schlüssel eines Wortes für profile.vocab: Kleinbuchstaben, Umlaute bleiben (LT.vocab.key). */
  const vocabKey = (w) => String(w == null ? '' : w).trim().replace(/\s+/g, ' ').toLowerCase();
  const VOCAB_MAX = 1500;

  /**
   * profile.vocab bereinigen (Import, Altdaten) und einmalig aus dem Lernstand füllen:
   * Wörter, die das Kind laut profile.items schon gekonnt hat, gelten als bekannt – keine
   * Einführungsflut bei Altprofilen. Läuft einmal (vocabVersion), danach nur noch Bereinigung.
   */
  function migrateVocab(p) {
    const clean = Object.create(null); // prototypsicher ('__proto__', 'constructor' sind normale Schlüssel)
    const src = p.vocab && typeof p.vocab === 'object' && !Array.isArray(p.vocab) ? p.vocab : {};
    Object.keys(src).forEach((k) => {
      const v = Object.prototype.hasOwnProperty.call(src, k) ? src[k] : null;
      const key = vocabKey(k);
      if (!key || !v || typeof v !== 'object') return;
      clean[key] = { n: Math.max(1, Math.round(Number(v.n) || 1)), t: Number(v.t) || 0 };
    });
    if (p.vocabVersion == null) {
      const items = p.items && typeof p.items === 'object' ? p.items : {};
      Object.keys(items).forEach((game) => {
        const g = items[game];
        if (!g || typeof g !== 'object') return;
        Object.keys(g).forEach((k) => {
          const it = g[k];
          // nur Wörter (Buchstaben/Zahlen/Paare sind keine Bildwörter), die schon einmal richtig waren
          if (!it || !(it.b >= 1) || !/^[A-Za-zÄÖÜäöüß]{2,}$/.test(k)) return;
          const key = vocabKey(k);
          if (!Object.prototype.hasOwnProperty.call(clean, key)) clean[key] = { n: Math.max(1, it.n || 1), t: it.t || 0 };
        });
      });
      p.vocabVersion = 1;
    }
    const keys = Object.keys(clean);
    if (keys.length > VOCAB_MAX) keys.sort((a, b) => clean[a].t - clean[b].t).slice(0, keys.length - VOCAB_MAX).forEach((k) => delete clean[k]);
    p.vocab = clean;
  }

  let profile = null;
  let saveTimer = null;
  /* Zeitstempel profile.savedAt (ms): wann sich der INHALT des Profils zuletzt geändert hat. Er dient der
     Konto-Sicherung (LT.cloud) als Vergleichsgröße zwischen Geräten. Bewusst nur bei echter Änderung (Inhalt
     ohne savedAt), damit bloßes Speichern oder Öffnen eines alten Standes ihn nicht „frischer“ macht.
     Fehlt er (Altprofil), ist er 0 – kein Migrationsschritt nötig. */
  let sig = '';
  // Nicht zählen: reine Tages-/Anzeigeverwaltung, die schon beim bloßen Öffnen der App wechselt (Lernzeit, Tagesmerker, Feier-Warteschlange)
  // und das Runden-Journal (ändert sich mit jeder Aufgabe)
  const SIG_SKIP = ['savedAt', 'once', 'daily', 'dailyDev', 'adventure', 'freshStickers', 'unlockSeen', 'unlockQueue', 'round'];
  // Flache Kopie ohne die ausgenommenen Schlüssel, dann EIN JSON.stringify ohne Ersetzungsfunktion (die würde für jeden Wert im Baum laufen –
  // bei großen Profilen mehrfach so teuer); Ergebnis wie zuvor
  // Klasse 4: k4.days (Lernzeit je Bereich, Spielmarken – wächst sekündlich) zählt ebenfalls nicht als Änderung; gespeichert wird es trotzdem
  const contentSig = () => {
    const c = Object.assign({}, profile);
    SIG_SKIP.forEach((k) => { delete c[k]; });
    if (c.k4 && typeof c.k4 === 'object' && c.k4.days !== undefined) { c.k4 = Object.assign({}, c.k4); delete c.k4.days; }
    return JSON.stringify(c);
  };
  let loading = false; // P.load läuft: Migrationen speichern schon, zählen aber nicht als Änderung
  let batching = 0; // P.batch: mehrere Änderungen, ein Schreibvorgang am Ende
  let batchDirty = false;
  const merger = () => LT.merge || null;
  /** Fremde Änderungen (zweiter Tab) in den Arbeitsstand übernehmen: je Schlüssel zusammengeführt, am Objekt selbst (Verweise bleiben gültig). */
  function adopt(m) {
    if (!profile || !m || typeof m !== 'object') return;
    Object.keys(m).forEach((k) => { profile[k] = m[k]; });
    sig = contentSig();
  }
  function persist(replace) {
    if (!loading) {
      const s = contentSig();
      if (s !== sig) { sig = s; profile.savedAt = Date.now(); }
    }
    // Schreibt der Speicher einen Stand, den inzwischen ein anderer Tab verändert hat, führt er beide zusammen (LT.store.set)
    const w = LT.store.set('profile', profile, replace ? { replace: true } : undefined);
    if (w && w !== profile) adopt(w);
  }

  const P = {};

  P.load = function () {
    loading = true;
    try { return load(); } finally { loading = false; sig = contentSig(); }
  };
  function load() {
    const stored = LT.store.get('profile', null);
    profile = stored && typeof stored === 'object' ? stored : freshProfile();
    if (!stored) seedName(profile);
    // Nur der Profil-Eintrag fehlt, die Reise ist aber da: unlockVersion weglassen, damit die
    // einmalige Migration alles Bekannte still als gesehen markiert (keine Feier-Flut).
    if (!stored && hasJourney()) { delete profile.unlockVersion; delete profile.vocabVersion; }
    // Bestandsprofil (vor der Freischaltung): Sprechblasen-Text wie bisher (an), wenn nie gesetzt
    if (stored && stored.unlockVersion == null && (!stored.settings || stored.settings.showText == null)) {
      profile.settings = Object.assign({}, profile.settings || {}, { showText: true });
    }
    // Bestandsprofil: Zwei-Tipp-Vorschau nicht ungefragt einführen (Eltern können sie einschalten)
    if (stored && stored.unlockVersion == null && (!stored.settings || stored.settings.previewTap == null)) {
      profile.settings = Object.assign({}, profile.settings || {}, { previewTap: false });
    }
    profile.settings = Object.assign({}, DEFAULT_SETTINGS, profile.settings || {});
    profile.games = profile.games || {};
    Object.keys(profile.games).forEach((id) => { if (profile.games[id] && typeof profile.games[id] === 'object' && !Array.isArray(profile.games[id].history)) fillGame(profile.games[id]); });
    profile.daily = profile.daily || {};
    profile.stickers = profile.stickers || [];
    profile.freshStickers = profile.freshStickers || [];
    migrateVocab(profile);
    // Einmalige Migration der Freischaltung (alter Spielstand, Import); braucht LT.reise –
    // ist es noch nicht geladen, holt LT.unlock das beim ersten Aufruf nach.
    if (LT.unlock && LT.unlock.ensure) LT.unlock.ensure();
    // Frisch-Regel: ein neues Profil (Name, Alter, Lernstufe und Einstellungen aus dem Alters-Preset) wird sofort gesichert –
    // nicht erst mit der ersten Runde. Wirkt nur, wenn noch nichts gespeichert war; Bestandsprofile bleiben unberührt.
    if (!stored) { try { LT.store.set('profile', profile, { replace: true }); } catch (e) { /* egal */ } }
    if (LT.store.track) LT.store.track('profile');
    try { P.tabId(); } catch (e) { /* egal */ } // Platz im Beitragsbuch gleich beim Start belegen (Web-Lock), nicht erst mit dem ersten Stern
    return profile;
  }
  P.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  P.save = function (immediate) {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (immediate) {
      if (batching) { batchDirty = true; return; }
      persist();
    } else saveTimer = setTimeout(() => { saveTimer = null; persist(); }, 250);
  };
  /** Mehrere Änderungen zusammen, ein sofortiger Schreibvorgang am Ende (z. B. Inhalte + Aufgabe nach einer Aufgabe). */
  P.batch = function (fn) {
    batching++;
    try { return fn(); } finally {
      batching--;
      if (!batching && batchDirty) { batchDirty = false; persist(); }
    }
  };
  /** Ein zweiter Tab hat das Profil im Speicher verändert: zusammenführen und übernehmen (storage-Ereignis). */
  P.adoptStored = function () {
    if (!profile || !merger()) return false;
    // Der Rohtext, der gelesen wird, ist auch der neue Vorgänger – ohne erneutes Lesen (hat ein anderer Tab dazwischen geschrieben,
    // gilt dessen Stand NICHT als bekannt, und der nächste Schreibvorgang führt ihn zusammen)
    const pk = LT.store.peek ? LT.store.peek('profile') : { value: LT.store.get('profile', null), raw: undefined };
    const stored = pk.value;
    if (!stored || typeof stored !== 'object') return false;
    const m = merger().value('profile', stored, profile, { base: LT.store.base ? LT.store.base('profile') : null });
    if (LT.store.track) LT.store.track('profile', pk.raw);
    const neu = !merger().same(m, profile);
    if (neu) adopt(m);
    // Dem Speicher fehlt etwas, das dieser Tab weiß (Ungespeichertes, oder der andere Tab hat im selben Augenblick mit einem älteren Stand überschrieben):
    // zusammen ablegen – auch dann, wenn für diesen Tab selbst nichts neu war. Geschrieben wird immer die Vereinigung, deshalb kommen die Tabs zur Ruhe.
    if (!merger().same(m, stored)) P.save();
    return neu;
  };
  /** Zusammengeführter Stand (Konto, LT.cloud): in den Arbeitsstand übernehmen und sofort ablegen. Das Runden-Journal bleibt. */
  P.adoptMerged = function (m) {
    if (!profile || !m || typeof m !== 'object') return false;
    adopt(m);
    profile.savedAt = Date.now();
    sig = contentSig();
    try { P.syncStickers(); } catch (e) { /* egal */ }
    persist(true);
    return true;
  };
  /** Nach dem Start (Laden, Sticker-Abgleich): bisheriger Stand gilt als Ausgangspunkt, ohne savedAt zu verändern. */
  P.settle = function () { if (profile) sig = contentSig(); };
  /** Stempel auf „jetzt“ setzen (Änderung außerhalb des Profils, z. B. Reise-Stand; LT.cloud). */
  P.touch = function () {
    P.profile.savedAt = Date.now();
    P.save();
  };
  /** Ausstehendes Speichern sofort ausführen (z. B. wenn die App geschlossen wird). */
  P.flush = function () {
    const had = !!saveTimer;
    clearTimeout(saveTimer);
    saveTimer = null;
    if (had && profile) persist();
  };
  /** Vor einem Kinderwechsel: Offenes für das bisherige Kind schreiben und den Arbeitsstand loslassen (danach LT.store.useProfile und P.load). */
  P.entlade = function () {
    P.flush();
    releaseRoundLock();
    batching = 0;
    batchDirty = false;
    profile = null;
  };
  Object.defineProperty(P, 'profile', { get: () => profile || P.load() });
  P.settings = () => P.profile.settings;
  P.setSetting = (k, v) => {
    const p = P.profile;
    // Die Lernstufe wird als stage + jahrgang gespeichert (js/core/stages.js), beide mit demselben Stempel
    const set = k === 'stage' ? LT.stages.encode(v) : { [k]: v };
    // Stempel je Einstellung: beim Zusammenführen (zweites Gerät, zweiter Tab) gewinnt die jüngere Änderung
    if (!p.settingsT || typeof p.settingsT !== 'object') p.settingsT = {};
    const now = Date.now();
    Object.keys(set).forEach((key) => { p.settings[key] = set[key]; p.settingsT[key] = now; });
    P.save(true);
    P.applySettings();
    if (k === 'stage' && P.stageRank() >= 2) { try { P.ensureStickerBase(); P.save(true); } catch (e) { /* egal */ } } // Stufenwechsel: Sticker-Stand merken
    if ((k === 'stage' || k === 'unlockAll') && LT.unlock) LT.unlock.refresh();
  };
  P.applySettings = () => {
    const s = P.profile.settings;
    LT.speech.enabled = !!s.speech;
    LT.speech.rate = s.speechRate || 0.9;
    LT.sfx.enabled = !!s.sound;
    document.body.classList.toggle('no-bubble', !s.showText);
    document.body.classList.toggle('stage-k4', P.stageRank(s.stage) >= 2); // Klasse 4: ruhiges Aussehen (css/k4.css)
    const mode = P.speechMode();
    document.body.classList.toggle('speech-tap', mode === 'tap');
    document.body.classList.toggle('speech-off', mode === 'off'); // kein 🔊-Knopf, wenn nie vorgelesen wird
    if (LT.schrift) LT.schrift.apply(); // Vorschule/Klasse 1: nur Großbuchstaben (css/schrift.css, Canvas)
  };
  P.name = () => (P.profile.name || '').trim();

  /* ---------------- Lernstufe (Rang) und Lesemodus ---------------- */
  P.STAGE_RANK = STAGE_RANK;
  /** Geltende Lernstufe des spielenden Kindes (auch 'klasse5' bis 'klasse7', siehe js/core/stages.js). */
  P.stage = () => LT.stages.of((profile || P.profile).settings);
  /** Rang einer Lernstufe (vorschule 0, klasse1 1, klasse4 2, klasse5 3 …); ohne Angabe die des spielenden Kindes. Alle Stufen-Prüfungen der App laufen hierüber. */
  P.stageRank = function (stage) {
    return LT.stages.rank(stage === undefined ? P.stage() : stage);
  };
  /** Lesemodus des Kindes: 'auto' | 'tap' | 'off' (ungültige Werte gelten als 'auto'). Ab Klasse 5 liest das Kind selbst:
      'auto' wirkt dort wie 'tap' (vorgelesen wird höchstens auf Antippen); der gespeicherte Wert bleibt unverändert. */
  P.speechMode = function () {
    const s = (profile || P.profile).settings;
    if (s.speechMode === 'tap' || s.speechMode === 'off') return s.speechMode;
    return LT.stages.rank(LT.stages.of(s)) >= 3 ? 'tap' : 'auto';
  };
  /**
   * Lese-Hilfe für Spiele und Bildschirme: { mode, auto, tap, off, text }
   *   auto  Flo spricht alles von selbst (Nichtleser, Vorgabe bis Klasse 1)
   *   tap   Flo und der 🔊-Knopf lesen auf Tipp vor, sonst ist es still (Lesekinder, Klasse 4) – dann braucht jede Aufgabe ihren Text auf dem Schirm
   *   off   nie vorlesen
   *   text  true, wenn die Aufgabe auf dem Schirm stehen muss (alles außer auto, oder „Text in Sprechblase zeigen“)
   * Das Vorlesen selbst regelt LT.speech.say (Option force = auf Tipp, device = Gerätestimme für dynamische Texte).
   */
  P.reader = function () {
    const s = (profile || P.profile).settings;
    const mode = P.speechMode();
    return { mode, auto: mode === 'auto', tap: mode === 'tap', off: mode === 'off', text: mode !== 'auto' || !!s.showText };
  };

  /** Spiel-Eintrag vollständig machen (Stumpf aus einem Kerndokument, Altbestand, Import): fehlende Zähler 0, Verlauf []. */
  function fillGame(rec) {
    if (!rec || typeof rec !== 'object') return rec;
    ['rounds', 'tasks', 'firstTry', 'wrong', 'lastPlayed', 'seconds'].forEach((k) => { if (!isFinite(Number(rec[k]))) rec[k] = 0; });
    if (!(Number(rec.level) >= 1)) rec.level = 1;
    if (!(Number(rec.maxLevelReached) >= 1)) rec.maxLevelReached = rec.level;
    if (!Array.isArray(rec.history)) rec.history = [];
    return rec;
  }
  /** Datensatz eines Spiels (wird bei Bedarf angelegt). */
  P.game = function (id) {
    const g = P.profile.games;
    if (!g[id]) {
      g[id] = { level: 1, rounds: 0, tasks: 0, firstTry: 0, wrong: 0, maxLevelReached: 1, lastPlayed: 0, history: [], seconds: 0 };
    } else if (!Array.isArray(g[id].history) || !isFinite(Number(g[id].tasks)) || !isFinite(Number(g[id].firstTry)) || !isFinite(Number(g[id].wrong))) fillGame(g[id]);
    return g[id];
  };
  P.level = (id) => P.game(id).level || 1;
  P.setLevel = function (id, lvl) {
    const def = LT.games[id];
    const max = (def && def.levels) || 1;
    const rec = P.game(id);
    rec.level = U.clamp(lvl, 1, max);
    rec.maxLevelReached = Math.max(rec.maxLevelReached || 1, rec.level);
    P.save(true);
  };

  /** Eine Aufgabe protokollieren. */
  P.recordTask = function (id, { firstTry, wrong, quote, sek, fk }) {
    const rec = P.game(id);
    // Zähler erzwingen: ein importierter/zusammengeführter Stand mit Text oder null in einem Zähler ergäbe sonst „NaN“ oder „1undefined“ (und wäre danach nie wieder reparierbar)
    rec.tasks = (Number(rec.tasks) || 0) + 1;
    if (firstTry) rec.firstTry = (Number(rec.firstTry) || 0) + 1;
    rec.wrong = (Number(rec.wrong) || 0) + (Number(wrong) || 0);
    // Runden-Journal (S4): jede Aufgabe steht sofort im Speicher – nach hartem Beenden zählt die Runde beim Neustart
    const r = P.profile.round;
    if (r && r.id === id && !r.done) {
      r.r.push(quote == null ? (firstTry ? 1 : 0) : quote); // ruhige Übung mit ctx.setQuote: Anteil 0..1
      r.t = Date.now();
      if (r.pm) { r.sek = sek || 0; r.fk = fk || {}; } // Beobachtung bis hierher (LT.fokus), auch für das Anrechnen nach hartem Beenden
    }
    P.save(true);
  };

  /**
   * Runde abschließen. score = Anteil auf Anhieb gelöster Aufgaben (0..1) oder null (freies Spiel).
   * level (ruhige Übungen): die wirklich gespielte Stufe. War sie leichter als die gespeicherte (def.levelCap, Fortsetzung), bleibt die gespeicherte.
   * Rückgabe: { stars, levelBefore, levelAfter, levelChange, newStickers: [...] }
   */
  P.finishRound = function (id, { score, level, adaptive = true, seconds = 0, beob }) {
    let out;
    // EIN Schreibvorgang für Spiel-Stand, Journal, Sterne und Sticker (statt je einem pro Schritt – bei großen Profilen spürbar)
    P.batch(() => { out = finishRoundCore(id, score, level, adaptive, seconds, beob); });
    flushMirror(); // Sicherung (IndexedDB) sofort: ein Gewinn wird nie nur im Hauptspeicher gehalten
    if (LT.unlock) LT.unlock.refresh();
    return out;
  };
  function finishRoundCore(id, score, level, adaptive, seconds, beob) {
    const def = LT.games[id] || {};
    const rec = P.game(id);
    const max = def.levels || 1;
    const levelBefore = rec.level || 1;
    const gespielt = level || levelBefore;
    if (gespielt < levelBefore) adaptive = false;
    let stars;
    if (score == null) stars = 1;
    else stars = score >= 0.8 ? 3 : score >= 0.5 ? 2 : 1;

    let levelAfter = levelBefore;
    // def.adaptive 'k4': eigene Stufensteuerung je Fertigkeit (LT.k4) – die Spiel-Stufe setzt das Spiel selbst (Durchschnitt der Fertigkeiten)
    if (adaptive && score != null && def.adaptive !== 'k4') {
      if (score >= 0.8 && levelBefore < max) levelAfter = levelBefore + 1;
      else if (score < 0.5 && levelBefore > 1) levelAfter = levelBefore - 1;
    }
    if (def.adaptive === 'k4' && LT.k4 && LT.k4.gameLevel) levelAfter = LT.k4.gameLevel(def); // Spiel-Stufe = Mittel der Fertigkeiten
    // Stufen-Deckel im freien Spiel (Spiralspiele: höchstens eine Stufe über der Reise);
    // nie unter die Stufe davor absenken
    if (levelAfter > levelBefore && LT.unlock && LT.unlock.levelCap) {
      levelAfter = Math.max(levelBefore, Math.min(levelAfter, LT.unlock.levelCap(id)));
    }
    if (levelAfter > levelBefore && typeof def.levelCap === 'function') levelAfter = Math.max(levelBefore, Math.min(levelAfter, Number(def.levelCap()) || max)); // eigener Deckel des Spiels
    rec.level = levelAfter;
    rec.maxLevelReached = Math.max(rec.maxLevelReached || 1, levelAfter);
    rec.rounds++;
    rec.lastPlayed = Date.now();
    rec.seconds = (rec.seconds || 0) + Math.round(seconds);
    rec.history.push({ t: Date.now(), level: gespielt, score: score == null ? null : Math.round(score * 100) / 100 });
    if (rec.history.length > 30) rec.history.splice(0, rec.history.length - 30);
    if (score === 1 && gespielt === max && !def.ohneQuote) rec.mastered = true; // ohne Quote (Schreibheft) gibt es nichts zu meistern: keine Krone
    const r = P.profile.round;
    let schon = 0; // Sterne, die eine fortgesetzte Runde bei früheren Abbrüchen schon bekommen hat (nie doppelt)
    if (r && r.id === id && !r.done) {
      r.done = 1; // Journal: Runde regulär beendet (nicht mehr anzurechnen)
      schon = Number(r.vs) || 0;
      if (r.pm) beobachte(r, 'fertig', score, beob);
    }

    const newStickers = P.addStars(Math.max(0, stars - schon));
    P.save(true);
    return { stars, levelBefore, levelAfter, levelChange: levelAfter - levelBefore, newStickers };
  }
  /** Ruhige Übung: Eintrag für die Elternkarte aus dem Journal (läuft immer in der P.batch der Runde). */
  function beobachte(r, ende, score, o) {
    if (!LT.fokus) return;
    if (o && o.sek != null) r.sek = o.sek;
    if (o && o.fk) r.fk = o.fk;
    if (ende !== 'fertig' && !r.r.length && !(Number(r.sek) >= LT.fokus.MIN_SEKUNDEN)) return; // nur kurz hineingeschaut
    LT.fokus.eintrag(Object.assign({}, r.fk, { spiel: r.id, stufe: r.lv, start: r.a || r.s, dauer: r.sek, quote: score, ende, messung: r.m === 1 }));
  }
  /** Sicherungskopie (IndexedDB) sofort schreiben statt erst nach der kurzen Sammelzeit. */
  function flushMirror() { try { if (LT.store && LT.store.flush) LT.store.flush(); } catch (e) { /* egal */ } }
  P.flushMirror = flushMirror;

  /* ---------------- Runden-Journal (S4) ----------------
     profile.round = { s: Start (ms), id: Spiel, lv: Stufe, n: Aufgaben der Runde, r: [1|0 …] auf Anhieb je beendeter Aufgabe,
                       t: letzte Aufgabe, dev: Gerät, done: 1 wenn abgeschlossen oder angerechnet }.
     Ruhige Übungen (def.ruhig) zusätzlich: pm: 1 (Teilrunde zählt ab einem Viertel der Aufgaben, siehe teilAb), r auch mit Anteilen 0..1 (ctx.setQuote),
     a: Start der zuerst begonnenen Runde (Fortsetzung), vs: dafür schon vergebene Sterne, sek/fk: Beobachtung (LT.fokus), m: 1 Vergleichsrunde.
     Jede Aufgabe landet über recordTask sofort im Speicher. Wird die App hart beendet (oder verlässt das Kind die Runde),
     rechnet P.recoverRound / P.abortRound die angefangene Runde als TEILRUNDE an – ab 3 Aufgaben: Sterne ja (nach der
     bisherigen Trefferquote), Stufe und Reise-Station nein. Das Journal gehört dem Gerät (dev); ein zweites Gerät rechnet
     nie die Runde des ersten an. Ob der Besitzer noch lebt (zweiter Tab), entscheidet eine Web-Lock (siehe recoverRound). */
  const PARTIAL_MIN = 3;
  P.PARTIAL_MIN = PARTIAL_MIN;
  let roundLockRelease = null;
  function holdRoundLock(round) {
    releaseRoundLock();
    try {
      if (!navigator.locks || !navigator.locks.request) return;
      navigator.locks.request(roundLockName(round.s), () => new Promise((res) => { roundLockRelease = res; })).catch(() => {});
    } catch (e) { /* egal */ }
  }
  function releaseRoundLock() { if (roundLockRelease) { try { roundLockRelease(); } catch (e) { /* egal */ } roundLockRelease = null; } }
  const roundLockName = (s) => 'lt-round-' + (LT.config && LT.config.test ? 't-' : '') + LT.store.profile() + '-' + s;
  /** Beginn einer Runde (nur Spiele mit Aufgaben). */
  P.beginRound = function (id, { level, total, ruhig }) {
    const p = P.profile;
    p.round = { s: Date.now(), id, lv: level || 1, n: total || 0, r: [], t: 0, dev: P.deviceId(), done: 0 };
    if (ruhig) Object.assign(p.round, { pm: 1, sek: 0, fk: {} }, ruhig); // { a, vs, r, fk, m } einer fortgesetzten Runde
    holdRoundLock(p.round);
    P.save(true);
  };
  /** Sterne einer Teilrunde: höchstens die Hälfte (aufgerundet, „lieber zu viel“) der Sterne einer vollen Runde mit derselben Trefferquote –
      ein Kind soll nicht mit Teilrunden mehr verdienen als mit ganzen. Mindestens 1 Stern. */
  P.partialStars = (full) => Math.max(1, Math.ceil(full / 2));
  /** Ab so vielen Aufgaben zählt eine Teilrunde. Ruhige Übungen: ein Viertel, mindestens eine – 3 bis 5 lange Etappen sind etwas anderes als 12 kurze Blätter. */
  const teilAb = (r) => (r.pm ? Math.max(1, Math.floor((Number(r.n) || 0) / 4)) : PARTIAL_MIN);
  function creditPartial(r, o) {
    const done = r.r.length;
    r.done = 1;
    let res = { stars: 0, newStickers: [], tasks: done };
    P.batch(() => { // ein Schreibvorgang für Journal, Spiel-Stand, Sterne und Sticker
      const score = done ? Math.round((r.r.reduce((s, x) => s + (Number(x) || 0), 0) / done) * 1e6) / 1e6 : null;
      if (done >= teilAb(r)) {
        const stars = Math.max(0, P.partialStars(score >= 0.8 ? 3 : score >= 0.5 ? 2 : 1) - (Number(r.vs) || 0));
        const rec = P.game(r.id);
        rec.lastPlayed = Math.max(rec.lastPlayed || 0, r.t || Date.now());
        res = { stars, newStickers: P.addStars(stars), tasks: done, score };
        if (r.pm && LT.fokus) LT.fokus.zwischenstand.angerechnet(r.id, r.a || r.s, (Number(r.vs) || 0) + stars);
      }
      if (r.pm) beobachte(r, o && o.zeit ? 'zeit' : 'abbruch', score, o);
      P.save(true);
    });
    flushMirror();
    return res;
  }
  /** Das Kind verlässt die laufende Runde: Teilrunde anrechnen (ab 3 Aufgaben, ruhige Übungen ab einem Viertel), Journal schließen. null = nichts zu tun. */
  P.abortRound = function (id, o) {
    const r = profile && profile.round;
    releaseRoundLock();
    if (!r || r.done || r.id !== id) return null;
    return creditPartial(r, o); // o: { sek, fk, zeit } – nur ruhige Übungen
  };
  /** Ruhige Übung, zwischen zwei Aufgaben: Dauer und Beobachtung bis hierher festhalten (LT.engine: Zwischenstand, App im Hintergrund). */
  P.rundeDauer = function (id, { sek, fk }) {
    const r = profile && profile.round;
    if (!r || !r.pm || r.done || r.id !== id) return;
    r.sek = sek || 0;
    r.fk = fk || {};
    P.save(true);
  };
  /** Ruhige Übung, in der nichts Wertbares lief (ohneRunde): Journal schließen, ohne etwas anzurechnen. */
  P.dropRound = function (id) {
    const r = profile && profile.round;
    releaseRoundLock();
    if (r && r.id === id && !r.done) { r.done = 1; P.save(true); }
  };
  /** Ohne Web-Locks (file://, Sandbox-Rahmen, alter Safari) weiß ein Neustart nicht, ob die Runde in einem zweiten Tab noch läuft:
      dann wird nur angerechnet, wenn die letzte Aufgabe länger her ist (Tests: kurz). */
  P.RECOVER_AGE_MS = LT.config && LT.config.test ? 3000 : 120000;
  /**
   * Beim Start: eine nicht abgeschlossene Runde dieses Geräts (App hart beendet) anrechnen. Läuft die Runde noch in einem
   * anderen Tab (dessen Web-Lock ist belegt), bleibt sie unberührt. Ohne Web-Locks gilt die konservative Regel: nur anrechnen, wenn
   * seit der letzten Aufgabe mindestens RECOVER_AGE_MS vergangen sind; sonst später noch einmal prüfen (Timer, wenn sich nichts
   * mehr getan hat). Rückgabe: Versprechen mit { stars, newStickers, tasks } oder null.
   */
  P.recoverRound = function () {
    const r = P.profile.round;
    if (!r || r.done || r.dev !== P.deviceId()) return Promise.resolve(null);
    // Idempotenz-Marker, getrennt vom Profil (das ein anderer Tab überschreiben kann): localStorage 'lt-rc-<Profil>' = Start (s) der zuletzt
    // angerechneten Runde. Wird unter dem Web-Lock gesetzt und geprüft – wer ihn schon findet, rechnet nichts an (mehrere Tabs, die
    // gleichzeitig starten, rechnen eine Runde genau einmal an).
    const mk = 'lt-rc-' + (LT.config && LT.config.test ? 't-' : '') + LT.store.profile();
    const marked = () => { try { return window.localStorage.getItem(mk) === String(r.s); } catch (e) { return false; } };
    const go = () => {
      if (marked()) { try { P.adoptStored(); } catch (e) { /* egal */ } return null; } // ein anderer Tab war schneller
      const cur = P.profile.round;
      if (!cur || cur.done || cur.s !== r.s) return null;
      try { window.localStorage.setItem(mk, String(r.s)); } catch (e) { /* egal */ }
      return creditPartial(cur);
    };
    try {
      if (navigator.locks && navigator.locks.request) {
        return navigator.locks.request(roundLockName(r.s), { ifAvailable: true }, (lock) => (lock ? go() : null)).catch(() => go());
      }
    } catch (e) { /* ohne Web-Locks: konservativ */ }
    // Ohne Web-Locks: zufälliger Versatz (0–500 ms), dann erneut lesen (ein anderer Tab hat inzwischen vielleicht schon angerechnet) und erst dann prüfen
    const later = () => new Promise((resolve) => {
      setTimeout(() => { try { P.adoptStored(); } catch (e) { /* egal */ } resolve(go()); }, Math.floor(Math.random() * 500));
    });
    const age = Date.now() - (r.t || r.s || 0);
    if (age >= P.RECOVER_AGE_MS) return later();
    return new Promise((resolve) => {
      const check = () => {
        const cur = P.profile.round;
        if (!cur || cur.done || cur.s !== r.s) return resolve(null); // abgeschlossen, ersetzt oder von jemand anderem angerechnet
        const a = Date.now() - (cur.t || cur.s || 0);
        if (a >= P.RECOVER_AGE_MS) resolve(later());
        else setTimeout(check, P.RECOVER_AGE_MS - a + 50); // der andere Tab spielt noch: später wieder nachsehen
      };
      setTimeout(check, P.RECOVER_AGE_MS - age + 50);
    });
  };

  /* ---------------- Sterne & Sticker ---------------- */
  P.STARS_PER_STICKER = 4;
  /** Sterne gutschreiben, ggf. neue Sticker freischalten. */
  P.addStars = function (n) {
    const prof = P.profile;
    if (P.stageRank() >= 2) P.ensureStickerBase(); // Klasse 4: Stand vor den neuen Sternen merken (siehe stickerTarget)
    // Beitragsbuch je Gerät (siehe js/core/merge.js): zwei Geräte, die verschiedene Runden spielen, verlieren beim
    // Zusammenführen keine Sterne. Ein Altprofil ohne Buch bekommt es hier – erst mit dem ersten neuen Stern.
    if (merger() && n > 0) merger().bump(prof, 'stars', 'stars', n, P.tabId());
    else prof.stars += n;
    const fresh = P.syncStickers();
    if (n > 0) P.save(true); // Sterne gehen nie verloren: sofort ablegen (kein 250-ms-Fenster)
    return fresh;
  };
  /* Klasse 4: Ein Kind dieser Lernstufe verdient ein langsameres Sammeln (alle 24 statt alle 4 Sterne), damit der Sticker-Katalog (80) Monate trägt und
     etwa alle ein bis zwei Tage ein neuer Sticker kommt. Vorschule/Klasse 1 bleiben bei 4 Sternen (Katalog und Reihenfolge unverändert).
     Wechselt ein Kind mitten im Spiel die Stufe (Elternschalter „Lesekind“), zählt es ab dem Wechsel neu: profile.k4.sb = { s: Sterne, b: Bonus, k: Sticker }
     merkt den Stand beim Wechsel, das Ziel ist k + (Sterne − s) / 24 + (Bonus − b) – es gehen nie Sticker verloren und es kommt keine Sticker-Flut. */
  P.STARS_PER_STICKER_K4 = 24;
  /** Sterne je Sticker in der aktuellen Lernstufe. */
  P.starsPerSticker = () => (P.stageRank() >= 2 ? P.STARS_PER_STICKER_K4 : P.STARS_PER_STICKER);
  /** Klasse 4: Stand beim Wechsel der Lernstufe merken (einmal; höchster Stand gewinnt beim Zusammenführen, LT.merge.k4). */
  P.ensureStickerBase = function () {
    const prof = P.profile;
    if (P.stageRank() < 2) return null;
    if (!prof.k4 || typeof prof.k4 !== 'object') prof.k4 = { v: 1, skills: {} };
    const sb = prof.k4.sb;
    if (sb && typeof sb === 'object' && isFinite(Number(sb.k))) return sb;
    prof.k4.sb = { s: Math.max(0, Number(prof.stars) || 0), b: Math.max(0, Number(prof.bonusStickers) || 0), k: Array.isArray(prof.stickers) ? prof.stickers.length : 0 };
    return prof.k4.sb;
  };
  /** Anzahl Sticker, die laut Sternen + Bonus freigeschaltet sein sollten (Klasse 4: ab dem Wechsel, siehe oben). */
  P.stickerTarget = function () {
    const prof = P.profile;
    if (P.stageRank() >= 2) {
      const sb = P.ensureStickerBase();
      const n = Number(sb.k) + Math.floor(Math.max(0, (Number(prof.stars) || 0) - Number(sb.s)) / P.STARS_PER_STICKER_K4) + Math.max(0, (Number(prof.bonusStickers) || 0) - Number(sb.b));
      return Math.max(0, Math.round(n));
    }
    return Math.floor(prof.stars / P.STARS_PER_STICKER) + (prof.bonusStickers || 0);
  };
  /** Anzahl Sticker, die laut Sternen + Bonus freigeschaltet sein sollten. */
  P.syncStickers = function () {
    const prof = P.profile;
    const all = (LT.stickersFor ? LT.stickersFor() : LT.stickers || []).map((s) => s.id);
    const target = Math.min(all.length, P.stickerTarget());
    const fresh = [];
    // Gezählt werden nur Sticker des Katalogs der Stufe: Wer von Klasse 4 zurück auf Klasse 1 gestellt wird, hat K4-Sticker im Album, die den 56er-Katalog nicht füllen
    const inCat = new Set(all);
    let have = prof.stickers.filter((id) => inCat.has(id)).length;
    for (const id of all) {
      if (have >= target) break;
      if (!prof.stickers.includes(id)) {
        prof.stickers.push(id);
        prof.freshStickers.push(id);
        fresh.push(id);
        have++;
      }
    }
    P.save(fresh.length > 0);
    return fresh;
  };
  /** Sterne auf einen festen Wert setzen (Elternbereich, z. B. nach Datenverlust). */
  P.setStars = function (n) {
    const v = Math.max(0, Math.min(99999, Math.round(Number(n) || 0)));
    if (merger()) merger().setCounter(P.profile, 'stars', 'stars', v);
    else P.profile.stars = v;
    const fresh = P.syncStickers();
    P.save(true);
    return fresh;
  };
  P.giveBonusSticker = function () {
    if (P.stageRank() >= 2) P.ensureStickerBase(); // Klasse 4: Stand vor dem Bonus merken (sonst ginge der erste Bonus im Basiswert auf)
    if (merger()) merger().bump(P.profile, 'bonus', 'bonusStickers', 1, P.tabId());
    else P.profile.bonusStickers = (P.profile.bonusStickers || 0) + 1;
    return P.syncStickers();
  };
  /** Kennung dieses Geräts (Beitragsbuch, Runden-Journal): bleibt bei diesem Browser, gehört keinem Kind und geht nie ins Konto. */
  let devId = null;
  P.deviceId = function () {
    if (devId) return devId;
    let v = null;
    try { v = LT.store.get('deviceId', null); } catch (e) { v = null; }
    if (typeof v !== 'string' || !/^d[0-9a-z]{6,12}$/.test(v)) {
      v = 'd' + Math.random().toString(36).slice(2, 10).padEnd(8, '0');
      try { LT.store.set('deviceId', v); } catch (e) { /* egal */ }
    }
    return (devId = v);
  };
  /**
   * Kennung dieses TABS im Beitragsbuch (Sterne, Bonus-Sticker): Geräte-Id + Tab-Schlüssel. JEDER Tab hat einen eigenen Schlüssel mit genau EINEM
   * Schreiber – zwei Tabs überschreiben sich nie, beim Zusammenführen gilt je Schlüssel das Maximum (LT.merge), ein überschriebener Schreibvorgang heilt
   * sich beim nächsten Abgleich (jeder Tab hält seinen Eintrag fest). Es gibt zwei Arten von Schlüsseln, beide „Einzelschreiber“ (enthalten einen Punkt):
   *   - Platz 0–f: per Web-Lock belegt (Lock je Platz), höchstens 16 gleichzeitig; ein neu geladener Tab behält ihn über sessionStorage,
   *     Plätze werden wiederverwendet (das Buch bleibt klein).
   *   - Zufallsschlüssel r<5 Zeichen>: für einen Tab OHNE Platz – ohne Web-Locks (file://, Sandbox-Rahmen, alter Safari), mit abgelehntem/fehlgeschlagenem
   *     Lock oder als 17. gleichzeitiger Tab. Er wird in sessionStorage gehalten, ein neu geladener Tab nutzt also denselben (keine neue Zeile pro Neuladen).
   *     Mit Web-Locks wird er zusätzlich per Lock gesichert (ein „Tab duplizieren“ kopiert sessionStorage: dann nimmt der Zweite einen neuen).
   * Nie mehr teilen sich Tabs einen Schlüssel (früher: Schlüssel = Geräte-Id, Summenregel über den Vorgänger – verlor/verdoppelte im dichten Takt).
   * Das Buch wächst nur um einen Schlüssel je neu geöffnetem Tab OHNE Platz (Neuladen: kein Wachstum); ein Falten alter Schlüssel ist wegen der Doppelzählung
   * zwischen Geräten mit altem Buch nicht erlaubt (siehe README „Bekannte Grenzen“). Schlüssel ohne Punkt (= Geräte-Id) gibt es nur noch in Ständen alter Versionen.
   */
  const SLOTS = 16;
  const SLOT_RE = /^(?:[0-9a-f]|r[0-9a-z]{5})$/;
  let slot = null; // null = noch nicht bestimmt, sonst 0–f (Web-Lock) oder r<zufall> (Zufallsschlüssel)
  const locksOk = () => { try { return !!(navigator.locks && navigator.locks.request); } catch (e) { return false; } };
  const randSlot = () => 'r' + Math.random().toString(36).slice(2, 7).padEnd(5, '0');
  const lockName = (id) => 'lt-slot-' + (LT.config && LT.config.test ? 't-' : '') + P.deviceId() + '-' + id;
  function saveSlot() { try { if (slot) window.sessionStorage.setItem('lt-slot', slot); else window.sessionStorage.removeItem('lt-slot'); } catch (e) { /* egal */ } }
  /** Dieser Tab bekommt keinen Platz: eigener Zufallsschlüssel (bei Web-Locks zusätzlich per Lock als einzigartig gesichert, höchstens 4 Versuche). */
  function claimRandom(candidate, n, viaLocks) {
    slot = candidate || randSlot();
    saveSlot();
    if (!viaLocks || !locksOk() || n >= 4) return;
    const mine = slot;
    let granted = false;
    try {
      navigator.locks.request(lockName(mine), { ifAvailable: true }, (lock) => {
        if (!lock) return null;
        granted = true;
        return new Promise(() => {}); // gehalten, bis der Tab schließt
      }).then(() => { if (!granted && slot === mine) claimRandom(null, n + 1, true); }, () => {});
    } catch (e) { /* egal */ }
  }
  function claimSlot(order, n) {
    if (n >= order.length) { claimRandom(null, 0, true); return; } // alle 16 Plätze belegt: eigener Zufallsschlüssel
    const i = order[n];
    let granted = false;
    try {
      navigator.locks.request(lockName(i), { ifAvailable: true }, (lock) => {
        if (!lock) return null;
        granted = true;
        slot = i.toString(16);
        saveSlot();
        return new Promise(() => {}); // gehalten, bis der Tab schließt
      }).then(() => { if (!granted) claimSlot(order, n + 1); }, () => { if (!granted) claimRandom(null, 0, false); }); // Lock abgelehnt/nicht erlaubt (SecurityError …): nie still einen geteilten Platz behalten
    } catch (e) { claimRandom(null, 0, false); }
  }
  P.tabId = function () {
    if (slot === null) {
      let hint = null;
      try { hint = window.sessionStorage.getItem('lt-slot'); } catch (e) { hint = null; }
      if (!SLOT_RE.test(String(hint))) hint = null;
      if (!locksOk()) {
        // ohne Web-Locks lässt sich ein Platz nicht belegen: eigener Zufallsschlüssel (ein Neuladen desselben Tabs nimmt ihn über sessionStorage wieder)
        claimRandom(hint && hint.charAt(0) === 'r' ? hint : null, 0, false);
      } else if (hint && hint.charAt(0) === 'r') {
        claimRandom(hint, 0, true);
      } else {
        slot = hint !== null ? hint : randSlot(); // vorläufig (nie ein fremder Platz), bis der Web-Lock belegt ist (Beginn in P.load)
        const order = [];
        if (hint !== null) order.push(parseInt(hint, 16));
        for (let i = 0; i < SLOTS; i++) if (order.indexOf(i) < 0) order.push(i);
        claimSlot(order, 0);
        saveSlot();
      }
    }
    return P.deviceId() + '.' + slot;
  };
  P.starsToNextSticker = function () {
    const prof = P.profile;
    const cat = LT.stickersFor ? LT.stickersFor() : LT.stickers || [];
    const inCat = new Set(cat.map((x) => x.id));
    if (prof.stickers.filter((id) => inCat.has(id)).length >= cat.length) return null;
    if (P.stageRank() >= 2) {
      const sb = P.ensureStickerBase();
      const per = P.STARS_PER_STICKER_K4;
      return per - (Math.max(0, (Number(prof.stars) || 0) - Number(sb.s)) % per);
    }
    return P.STARS_PER_STICKER - (prof.stars % P.STARS_PER_STICKER);
  };

  /* ---------------- Zeit ---------------- */
  P.addTime = function (seconds) {
    const d = U.today();
    P.profile.daily[d] = (P.profile.daily[d] || 0) + seconds;
    // nur die letzten 60 Tage behalten
    const keys = Object.keys(P.profile.daily).sort();
    while (keys.length > 60) delete P.profile.daily[keys.shift()];
    // Zeit je Schreiber (dieser Tab): beim Zusammenführen mit einem anderen Gerät addieren sich die Zeiten (LT.merge, dailyDev)
    try {
      const dd = P.profile.dailyDev && typeof P.profile.dailyDev === 'object' ? P.profile.dailyDev : (P.profile.dailyDev = {});
      const w = dd[d] && typeof dd[d] === 'object' ? dd[d] : (dd[d] = {});
      const me = P.tabId();
      w[me] = (Number(w[me]) || 0) + seconds;
      const days = Object.keys(dd).sort();
      while (days.length > 14) delete dd[days.shift()];
    } catch (e) { /* egal */ }
    P.save();
  };
  P.todaySeconds = () => P.profile.daily[U.today()] || 0;

  /**
   * Einmal-pro-Tag-Merker (z. B. Flos 🌱-Tipp je Spiel): true, wenn kind/id heute
   * noch NICHT dran war – und merkt es sich dann. Gespeichert im Profil (nur der heutige Tag).
   */
  P.oncePerDay = function (kind, id) {
    const prof = P.profile;
    const today = U.today();
    const all = (prof.once && typeof prof.once === 'object') ? prof.once : (prof.once = {});
    let m = all[kind];
    if (!m || m.date !== today) m = all[kind] = { date: today, ids: [] };
    if (m.ids.includes(id)) return false;
    m.ids.push(id);
    P.save();
    return true;
  };

  /* ---------------- Auswertung für Eltern ---------------- */
  /** Status eines Spiels: 'new' | 'practice' | 'grow' | 'solid' */
  P.status = function (id) {
    const def = LT.games[id] || {};
    const rec = P.profile.games[id];
    if (!rec || !rec.rounds) return 'new';
    const recent = (Array.isArray(rec.history) ? rec.history : []).slice(-4).filter((h) => h && h.score != null);
    const acc = recent.length ? U.sum(recent.map((h) => h.score)) / recent.length : null;
    const max = def.levels || 1;
    if (acc == null) return 'grow';
    if (acc >= 0.8 && rec.level >= max - (max > 2 ? 1 : 0)) return 'solid';
    if (acc < 0.5) return 'practice';
    return 'grow';
  };
  P.accuracy = function (id) {
    const rec = P.profile.games[id];
    if (!rec || !rec.tasks) return null;
    return rec.firstTry / rec.tasks;
  };

  /* ---------------- Gedächtnis für einzelne Lerninhalte (verteiltes Wiederholen) ----------------
     Jedes Spiel meldet über ctx.item/ctx.track, WELCHER Inhalt geübt wurde (Buchstabe „b“, Zahl 7,
     Reimpaar „Haus – Maus“ …). Leitner-Kästchen 0–5:
       - Fehler            → Kästchen 0, sofort wieder fällig (in derselben Runde noch einmal)
       - auf Anhieb richtig → ein Kästchen weiter; neu & gleich richtig → Kästchen 2
       - fällig nach        0 / 1 / 2 / 4 / 8 / 16 Tagen  (Kästchen 5 = sicher gelernt)
     Gespeichert pro Spiel: { key: { b, d (fällig ab, ms), n (gesehen), w (Fehler), t (zuletzt) } } */
  const DAY = 86400000;
  P.ITEM_DAYS = [0, 1, 2, 4, 8, 16];
  P.ITEM_MAX = 200; // pro Spiel (Standard)
  P.ITEM_MAX_CAP = 500; // höchstens, auch für Spiele mit def.itemMax (Klasse 4: viele Fertigkeiten/Regeln je Spiel)
  /** Obergrenze der Lerninhalte eines Spiels: def.itemMax (bis 500) oder der Standard. */
  P.itemMax = function (id) {
    const d = LT.games && LT.games[id];
    const v = Math.round(Number(d && d.itemMax));
    if (v > 0) return Math.min(P.ITEM_MAX_CAP, v);
    // feste Grenzen für Spiele, deren Definition (noch) nicht geladen ist: eine Quelle in LT.merge (dort gilt dieselbe Grenze beim Zusammenführen)
    const f = merger() && merger().ITEM_MAX_FIXED, fv = Math.round(Number(f && f[id]));
    return fv > 0 ? Math.min(P.ITEM_MAX_CAP, fv) : P.ITEM_MAX;
  };
  P.items = function (id) {
    const all = (P.profile.items = P.profile.items || {});
    return (all[id] = all[id] || {});
  };
  /**
   * Ergebnis zu einem Lerninhalt buchen. Ohne `opts` (alle bestehenden Spiele): wie immer (neu & richtig → Kästchen 2, Fehler → 0).
   * `opts` (Lese-Treppe, Konzept 4.7; jede Option ist einzeln wirksam, ohne `opts` ändert sich nichts):
   *   keep: true       richtig mit Hilfe vor der Antwort: Kästchen bleibt (nur t, d, n ändern sich); ein neuer Inhalt kommt in Kästchen 0. Bei ok = false ohne Wirkung.
   *   startBox: 1      Startkästchen eines neuen Inhalts nach richtiger Antwort (statt 2)
   *   maxPerDay: 1     höchstens ein Kästchen Aufstieg je Kalendertag (Ortszeit): verglichen wird mit `u`, dem Tag des letzten Aufstiegs, nicht mit `t`
   *   mark: 'sg'|'sk'  vermerkt bei richtiger Antwort das 0/1-Feld (Stufe 1: Laut groß bzw. klein erkannt); wächst nur, beim Zusammenführen Maximum
   * Neues Eintragsfeld `u` ('JJJJ-MM-TT'): wird nur bei einem Aufstieg gesetzt (bei jedem `opts`-Objekt, auch einem leeren: dann gelten die neuen Regeln mit Startkästchen 2 und ohne Tagesgrenze); Einträge ohne `u` gelten als „heute noch nicht aufgestiegen“.
   */
  P.itemResult = function (id, key, ok, now = Date.now(), opts) {
    key = String(key);
    const items = P.items(id);
    const it = items[key] || { b: -1, d: 0, n: 0, w: 0, t: 0 };
    const fresh = it.b < 0;
    const o = opts && typeof opts === 'object' ? opts : null;
    if (!o) {
      if (ok) it.b = fresh ? 2 : Math.min(5, it.b + 1);
      else { it.b = 0; it.w++; }
    } else if (ok) {
      const day = U.today(new Date(now));
      const top = P.ITEM_DAYS.length - 1;
      if (o.keep) { if (fresh) it.b = 0; }
      else if (fresh) { const sb = o.startBox == null ? NaN : Math.round(Number(o.startBox)); it.b = Number.isFinite(sb) ? Math.max(0, Math.min(top, sb)) : 2; it.u = day; }
      else if (!(o.maxPerDay && it.u === day) && it.b < top) { it.b++; it.u = day; }
      if (o.mark === 'sg' || o.mark === 'sk') it[o.mark] = 1;
    } else { it.b = 0; it.w++; }
    it.d = now + P.ITEM_DAYS[it.b] * DAY;
    it.n++;
    it.t = now;
    items[key] = it;
    const keys = Object.keys(items);
    const max = P.itemMax(id);
    if (keys.length > max) {
      // die am besten gelernten, am längsten nicht gesehenen zuerst vergessen
      keys.sort((a, b) => items[b].b - items[a].b || items[a].t - items[b].t);
      for (const k of keys.slice(0, keys.length - max)) delete items[k];
    }
    P.save(true);
    return it;
  };
  /** Fällige Inhalte eines Spiels: schwächste und am längsten überfällige zuerst. */
  P.dueItems = function (id, now = Date.now()) {
    const items = (P.profile.items && P.profile.items[id]) || {};
    return Object.keys(items).filter((k) => items[k].d <= now)
      .sort((a, b) => items[a].b - items[b].b || items[a].d - items[b].d);
  };
  /** Sicher gekonnte Inhalte (zum Aufwärmen). */
  P.knownItems = function (id) {
    const items = (P.profile.items && P.profile.items[id]) || {};
    return Object.keys(items).filter((k) => items[k].b >= 3);
  };
  /** Überblick für Eltern und Reise: { total, due, learned, tricky: [key …] } */
  P.itemSummary = function (id, now = Date.now()) {
    const items = (P.profile.items && P.profile.items[id]) || {}; // nur lesen, nichts anlegen
    const keys = Object.keys(items);
    return {
      total: keys.length,
      due: keys.filter((k) => items[k].d <= now).length,
      learned: keys.filter((k) => items[k].b >= 4).length,
      tricky: keys.filter((k) => items[k].b <= 1 && items[k].w > 0).sort((a, b) => items[b].w - items[a].w || items[b].t - items[a].t).slice(0, 6),
    };
  };

  /* ---------------- Lese-Treppe: profile.lesen (Konzept 6.4, AP3) ----------------
     Daten: profile.lesen = { v, check, nachweis, sicher, teilung, seit, klein, kleinVoll, kleinProbe, fehler, paare, schatz, tage, gezeigt?, reakt?, wertTage? }.
     Belege (erste Antworten auf Prüfaufgaben): nachweis[stufe][tag][schreiber].b[sitzung] = { n, ok, g: { graphem: { n, ok } } }.
     Alle Zähler stehen je Schreiber (P.tabId()), nie als Summe; Zusammenführen: LT.merge.lesen (nur monotone Regeln).
     `teilung`, `wertTage` und die Felder w/wt in nachweis stammen aus früheren Fassungen und bleiben als Daten erhalten.
     Die Rechenregeln (Belege, Aufstieg, Stufe) liegen in LT.leseTreppe.kern (reine Funktionen, js/games/lesen/treppe-kern.js);
     hier steht nur das Speichern. Ohne geladenen Kern liefern die Schreibfunktionen null (nichts wird verändert).
     Schreiber-Schlüssel: P.tabId() = <Geräte-Id>.<Platz 0–f> bzw. <Geräte-Id>.r<Zufall>. Er hat die nötige Eigenschaft (ein Schreiber erhöht nur
     seine eigenen Zähler): ein Platz gehört per Web-Lock genau einem offenen Tab, ohne Lock gilt ein Zufallsschlüssel (tests/suites/speichern.js:
     17 Tabs, ohne Locks, abgelehnter Lock). Zwei Tabs nacheinander auf demselben Platz setzen denselben Zähler fort (Zahlen wachsen nur). */
  const lesenKern = () => (LT.leseTreppe && LT.leseTreppe.kern) || null;
  /** profile.lesen (nur lesen!) oder ein leerer Stand; legt nichts im Profil an (ein Profil ohne Lese-Treppe bleibt unverändert). */
  P.lesen = function () {
    const l = P.profile && P.profile.lesen;
    if (l && typeof l === 'object' && !Array.isArray(l)) return l;
    const k = lesenKern();
    return k ? k.leerLesen() : { v: 1, nachweis: {}, sicher: {}, teilung: {}, seit: {}, fehler: {}, paare: {}, schatz: {}, tage: {}, kleinProbe: {} };
  };
  /** Neuen Stand von profile.lesen ablegen und sofort speichern. */
  P.lesenSetzen = function (lesen) {
    if (!lesen || typeof lesen !== 'object') return null;
    P.profile.lesen = lesen;
    P.save(true);
    return lesen;
  };
  /** Berechnete Stufe, angezeigte Stufe (höchstens GEBAUT_BIS) und ob die Berechnete darüber liegt (6.4). Sinkt nie. */
  P.lesenStufe = function (gebautBis) {
    const k = lesenKern();
    return k ? k.stufeAngezeigt(P.lesen(), gebautBis) : null;
  };
  const schriftEinstVon = (k, sitz) => k.schriftEinst(sitz.schriftEinst !== undefined ? sitz.schriftEinst : (LT.schrift ? LT.schrift.lesen((P.settings() || {}).lesenSchrift) : (P.settings() || {}).lesenSchrift));
  /** Nur spielbare Buchstaben verlangen: Hat niemand eine Freigabe gesetzt, gilt für diesen Aufruf die der Oberfläche (Stimme an, Aufnahme da). */
  const mitFreigabe = (k, fn) => {
    const ui = LT.leseTreppe && LT.leseTreppe.ui;
    if (k.freigabe || !ui || !ui.spielbar) return fn();
    k.freigabe = (key, art) => ui.spielbar(key, art);
    try { return fn(); } finally { k.freigabe = null; }
  };
  /**
   * Die ersten Antworten einer laufenden Sitzung sofort sichern (nach jeder Antwort aufrufen; Abbruch oder Schließen der App verlieren so keinen Fehler).
   *   sitz: { stufe, sitzung (Beginn der Sitzung in ms, Pflicht), ergebnisse (alle bisherigen der Sitzung) }. Mehrfaches Aufrufen zählt nichts doppelt.
   * Stuft nie auf. Liefert { lesen } oder null.
   */
  P.lesenBeleg = function (sitz) {
    const k = lesenKern();
    if (!k || !sitz || !sitz.sitzung) return null;
    const r = k.beleg(P.lesen(), Object.assign({}, sitz, { tag: sitz.tag || U.today(new Date(sitz.sitzung)), schreiber: sitz.schreiber || P.tabId() }));
    P.lesenSetzen(r.lesen);
    return r;
  };
  /**
   * Aufstieg prüfen, ohne eine Sitzung zu buchen (vor dem Planen: die App wurde vor dem Ende geschlossen, oder zwei Geräte haben ihre Belege
   * zusammengeführt). Speichert nur, wenn etwas geschieht. Liefert { lesen, ereignisse } oder null.
   */
  P.lesenAufstiegPruefen = function (opts) {
    const k = lesenKern();
    if (!k) return null;
    const o = opts || {};
    const r = mitFreigabe(k, () => k.nachholen(P.lesen(), { now: o.now || Date.now(), gebautBis: o.gebautBis, schriftEinst: schriftEinstVon(k, o) }));
    if (r.ereignisse.length) P.lesenSetzen(r.lesen);
    return r;
  };
  /**
   * Eine Sitzung der Lese-Treppe buchen (je Tag und Schreiber = dieses Gerät bzw. dieser Tab) und den Aufstieg prüfen.
   *   sitz: { stufe, ergebnisse, vollstaendig, ratemuster?, now?, sitzung?, schriftEinst? }  (tag und schreiber setzt diese Funktion; schriftEinst kommt
   *   sonst aus settings.lesenSchrift, ohne Einstellung gilt „gross“). `sitzung` ist dieselbe Zahl wie bei P.lesenBeleg, sonst zählten die Belege doppelt.
   *   Ein früher gespeichertes settings.lesenTempo wird nicht mehr gelesen.
   * Der Karteikasten (profile.items.lesetreppe) muss schon fortgeschrieben sein (P.lesenKarte). Liefert { lesen, ereignisse } oder null.
   */
  P.lesenSitzungBuchen = function (sitz) {
    const k = lesenKern();
    if (!k || !sitz) return null;
    const now = sitz.now || Date.now();
    const sitzung = sitz.sitzung || now;
    const r = mitFreigabe(k, () => k.verbuche(P.lesen(), Object.assign({}, sitz, {
      now, sitzung, tag: sitz.tag || U.today(new Date(sitzung)), schreiber: sitz.schreiber || P.tabId(), schriftEinst: schriftEinstVon(k, sitz),
    }), P.items('lesetreppe')));
    P.lesenSetzen(r.lesen);
    return r;
  };
  /** Lese-Check anwenden (maxStart wächst nur). teile: { a … f, aKlein } (Kern: startstufeAusCheck). */
  P.lesenCheck = function (teile, now) {
    const k = lesenKern();
    if (!k) return null;
    return P.lesenSetzen(k.checkAnwenden(P.lesen(), teile, now || Date.now()));
  };
  /** Ein Ergebnis in den Karteikasten der Lese-Treppe schreiben (Regeln 4.7). aktion: 'richtig' | 'keep' | 'falsch'; schrift ('gross'|'klein'): nur Laute der Stufe 1. */
  P.lesenKarte = function (key, aktion, now, schrift) {
    const o = { startBox: 1, maxPerDay: 1 };
    if (aktion === 'keep') o.keep = true;
    if (aktion === 'richtig' && (schrift === 'gross' || schrift === 'klein')) o.mark = schrift === 'klein' ? 'sk' : 'sg';
    return P.itemResult('lesetreppe', key, aktion !== 'falsch', now || Date.now(), o);
  };

  /* ---------------- Wort-Einführung (LT.vocab) ---------------- */
  P.vocabKey = vocabKey;
  P.VOCAB_MAX = VOCAB_MAX;
  P.vocab = function () {
    const p = P.profile;
    const v = p.vocab;
    if (!v || typeof v !== 'object' || Array.isArray(v)) p.vocab = Object.create(null);
    else if (Object.getPrototypeOf(v) !== null) { // z. B. von Hand gesetztes {}: prototypsicher umbauen
      const m = Object.create(null);
      Object.keys(v).forEach((k) => { m[k] = v[k]; });
      p.vocab = m;
    }
    return p.vocab;
  };

  P.reset = function () {
    profile = freshProfile();
    seedName(profile);
    sig = '';
    clearTimeout(saveTimer);
    saveTimer = null;
    // Konto: „Alles zurücksetzen“ gilt auch dort. Marker VOR dem Ersetzen-Marker: ein anderer Tab desselben Kindes lädt danach neu und würde sonst
    // den noch nicht geleerten Konto-Stand zurückholen (LT.cloud leert das Konto zuerst, auch nach Netzfehler/Neustart)
    try { if (LT.cloud && LT.cloud.markWipe) LT.cloud.markWipe(); } catch (e) { /* egal */ }
    try { if (LT.store.markReplaced) LT.store.markReplaced(); } catch (e) { /* egal */ } // andere offene Tabs: neu laden statt ihren Stand wieder hineinzuführen
    persist(true); // Zurücksetzen gilt: nichts mit dem alten Stand zusammenführen
    try { LT.store.remove('fokusStand'); } catch (e) { /* egal */ }
    if (LT.store.track) LT.store.track('profile');
    flushMirror(); // Spiegel (IndexedDB) sofort: ein Neuladen (zweiter Tab) darf den alten Stand nicht aus dem Spiegel zurückholen
    P.applySettings();
  };
  /** Export ohne Runden-Journal (gehört zu diesem Gerät und dieser Sitzung; ein Import würde es sonst wieder öffnen und anrechnen). */
  P.exportJSON = () => { const c = Object.assign({}, P.profile); delete c.round; return JSON.stringify(c, null, 2); };
  /** opts.keepStamp: savedAt der Daten behalten (Import aus dem Konto); sonst gilt der Import als „jetzt“ geändert. */
  P.importJSON = function (text, opts) {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || !data.games) throw new Error('Ungültige Datei');
    if (!(opts && opts.keepStamp) || !(data.savedAt > 0)) data.savedAt = Date.now();
    delete data.round; // das Runden-Journal einer Datei/eines Kontos gehört nicht zu dieser Sitzung (kein Anrechnen beim nächsten Start)
    // Datei-Import: der Stand wird ausdrücklich ersetzt – auch das Kerndokument im Konto (nicht mit dem höheren Stand von vorher zusammenführen)
    if (!(opts && opts.keepStamp)) { try { if (LT.cloud && LT.cloud.replaceCore) LT.cloud.replaceCore(); } catch (e) { /* egal */ } }
    try { if (LT.store.markReplaced) LT.store.markReplaced(); } catch (e) { /* egal */ } // andere offene Tabs: neu laden statt ihren Stand wieder hineinzuführen
    LT.store.set('profile', data, { replace: true });
    P.load();
    flushMirror(); // Spiegel sofort (siehe reset)
    P.applySettings();
  };

  // Ein anderer Tab hat das Profil geschrieben: zusammenführen (nie unser Stand gegen seinen)
  if (LT.store && LT.store.onExternal) LT.store.onExternal((k) => { if (k === 'profile') { try { P.adoptStored(); } catch (e) { /* egal */ } } });

  LT.progress = P;
})();
