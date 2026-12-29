/* ==========================================================================
   LT.profiles – mehrere Kinderprofile auf einem Gerät / in einem Konto.

   Warum: Zwei Kinder spielen parallel auf zwei Geräten, die App läuft u. a. als Artefakt mit EINEM
   Konto (LT.cloud). Ohne Profile würden sich die Geräte im Konto gegenseitig überschreiben.

   Schlüssel-Schema (zentral in LT.store aufgelöst, siehe js/core/storage.js):
     Profil 'p1'      – die bisherigen, unpräfixierten Schlüssel (Bestandsstand ohne Migration)
     weitere Profile  – 'p:<id>:<schlüssel>' für ALLE Schlüssel (profile, reise, reise-schule, wissenKarten, ausmalen-*, texte, nlHints, cloudSync …)
     geräteweit       – voiceName, naturalVoiceOn, profiles (diese Liste), profileActive (aktives Profil),
                        profileDevice (Gerät gehört fest zu Profil X), setupHints (neue Kinder, deren Einstellungen Eltern noch prüfen
                        sollen): nie im Konto, nie je Kind
   Liste (Schlüssel 'profiles'):
     { v: 1, list: [{ id, name, avatar, age?, created, u }], extra: [ … ], tombs: { id: gelöscht-am-ms },
       purged: { id: ms }, cpurged: { id: ms }, savedAt }
     u = Zeitpunkt der letzten Änderung von Name/Tier/Alter (neueste gewinnt beim Abgleich);
     age = Alter in Jahren (ganze Zahl 3 bis 12; 13 und 14 werden gelesen und behalten, aber noch nicht angeboten), fehlt bei
           Bestandsprofilen und bleibt dann leer (ändert nie Einstellungen);
     extra = Überzählige: mehr als MAX Kinder (z. B. nach dem Vereinigen zweier Geräte) – die ältesten (created) bleiben in
             list, der Rest geht nie verloren, sondern liegt hier (Hinweis im Elternbereich; nach dem Löschen eines Kindes rücken sie nach);
     purged/cpurged = nur lokal: lokale Daten / Konto-Dokumente eines gelöschten Profils sind schon entfernt.
     Jedes Kind hat ein eigenes Tier (Duplikate werden beim Normalisieren auf ein freies Tier umgelegt: das ältere Kind behält seins).
   Ohne gespeicherte Liste gibt es genau ein Profil 'p1' (virtuell, nichts wird geschrieben:
   Bestandsnutzer merken nichts).

   Wechsel: LT.app.wechsleKind (Konto anhalten, Namensraum umschalten, Stand laden, Inseln tauschen); Neuladen nur als
   Notweg. switchTo() merkt das Profil SOFORT (profileActive): auch nach dem Notweg spielt das gewählte Kind.

   Start („Wer spielt?“ bei JEDEM Start, siehe startMode()):
     'play'  – Gerät fest einem Kind zugeordnet (Ausnahme, Standard aus), oder in dieser Sitzung schon gewählt
     'first' – frische Installation (ein unbenanntes p1, nie gespielt, auch keine Einstellung geändert): das Anlage-Formular für
               das erste Kind, OHNE Elternschranke (flüssige Einrichtung); „Später“ behält das unbenannte Standardprofil p1.
               Mit Konto erst, wenn die erste Konto-Lesung durch ist (accountState, höchstens WAIT_MS Wartezeit): sonst wüsste ein
               frisches Zweitgerät nicht, dass im Konto schon Kinder liegen. Ohne diese Gewissheit füllt „Fertig“ NIE p1,
               sondern legt ein neues Kind mit eigener Id an (canFillFirst)
     'pick'  – alle anderen: die vorhandenen Kinder als große Tierbilder + Kachel „➕ Neu“ (hinter der Elternschranke)
   Testmodus (?test): nur bei mehreren Kindern (wie bisher) oder mit &picker=1 (dann auch Erststart-Formular).

   Alter → Startvoreinstellungen eines NEUEN Kindes (AGE_PRESETS; gilt nur beim allerersten Laden des Spielstands bzw. im
   Erststart-Formular, alles bleibt im Elternbereich änderbar; ohne Alter ändert sich nichts).
   13 und 14 haben noch keine eigene Zeile: Legt dieses Gerät den Spielstand eines solchen Kindes an, gilt die Zeile 9–12.
     Alter | Lernstufe  | Bewegungspause nach | Tageslimit | Gedanke
       3   | Vorschule  | 10 Min.             | 15 Min.    | sehr kurze Einheiten
       4   | Vorschule  | 10 Min.             | 20 Min.    |
       5   | Vorschule  | 15 Min.             | 30 Min.    | Kita-Stoff, Reise Teil 1
       6   | Vorschule  | 15 Min.             | 30 Min.    | letztes Vorschuljahr: Reise Teil 1 (Teil 2 öffnet danach)
       7   | Klasse 1   | 20 Min.             | 30 Min.    | Schulkind: Kita-Inseln frei, Reise Teil 2 (mit „Startklar“)
       8   | Klasse 1   | 20 Min.             | 45 Min.    | Ende Klasse 1: höchste Stufe der Kita-/Schul-Inseln
     9–12  | Klasse 4   | 30 Min.             | 45 Min.    | Lesekind: Lesemodus „auf Tipp“, Text sichtbar, ohne Vormachen/Wort-Einführung/Zwei-Tipp-Vorschau
   Ist das Alter bekannt, entfällt der Hinweis „Lernstufe und Tageslimit prüfen“ (Pr.addHint nur ohne ableitbare Werte).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const S = LT.store;

  /** Tier-Bilder zur Auswahl (feste Liste, Nichtleser erkennen ihr Kind am Tier). */
  const AVATARS = ['🦊', '🐻', '🐼', '🐰', '🐱', '🐶', '🦁', '🐸', '🐵', '🐨', '🐯', '🦄'];
  const MAX = 6;
  const NAME_MAX = 20;
  const AGE_MIN = 3;
  const AGE_MAX = 12;
  /** Höchstes Alter, das gelesen und behalten wird: ein Gerät, das schon ältere Kinder anbietet, verliert sein Alter hier nicht. */
  const AGE_KNOWN_MAX = 14;
  /** Lesekind (Alter 9 bis 12, Lernstufe Klasse 4): 45 Min. pro Tag (Entscheidung der Eltern, „mehr“ nur mit Elternpasswort), Lesemodus „auf Tipp“,
      Text immer sichtbar; Vormachen, Wort-Einführung und Zwei-Tipp-Vorschau sind Nichtleser-Hilfen und aus. Auch der Knopf „Auf Lesekind-Einstellungen
      umstellen“ im Elternbereich setzt diese Werte (Pr.READER_PRESET). */
  function K4_PRESET() { return { stage: 'klasse4', breakMinutes: 30, dailyLimit: 45, speechMode: 'tap', showText: true, demoFirst: false, wordIntro: false, previewTap: false }; }
  /** Alter → Startvoreinstellungen (Lernstufe, Bewegungspause nach n Minuten, Tageslimit in Minuten); Tabelle siehe Kopfkommentar. */
  const AGE_PRESETS = {
    3: { stage: 'vorschule', breakMinutes: 10, dailyLimit: 15 },
    4: { stage: 'vorschule', breakMinutes: 10, dailyLimit: 20 },
    5: { stage: 'vorschule', breakMinutes: 15, dailyLimit: 30 },
    6: { stage: 'vorschule', breakMinutes: 15, dailyLimit: 30 },
    7: { stage: 'klasse1', breakMinutes: 20, dailyLimit: 30 },
    8: { stage: 'klasse1', breakMinutes: 20, dailyLimit: 45 },
    9: K4_PRESET(),
    10: K4_PRESET(),
    11: K4_PRESET(),
    12: K4_PRESET(),
  };
  const ID_RE = /^p[0-9a-z]{1,10}$/;
  const PICKED = 'lt-picked';

  const Pr = {};
  LT.profiles = Pr;
  Pr.AVATARS = AVATARS;
  Pr.MAX = MAX;
  Pr.NAME_MAX = NAME_MAX;
  Pr.AGE_MIN = AGE_MIN;
  Pr.AGE_MAX = AGE_MAX;
  Pr.AGES = Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => AGE_MIN + i);
  Pr.AGE_PRESETS = AGE_PRESETS;
  /** Einstellungen eines Lesekindes (Klasse 4): für den Umstell-Knopf im Elternbereich. */
  Pr.READER_PRESET = K4_PRESET;
  /** Startvoreinstellungen für ein Alter ({ stage, breakMinutes, dailyLimit }) oder null (Alter fehlt/unbekannt). */
  Pr.presetFor = (age) => { const a = cleanAge(age); return a && AGE_PRESETS[a] ? Object.assign({}, AGE_PRESETS[a]) : null; };

  /** Alter: ganze Zahl AGE_MIN..AGE_KNOWN_MAX, sonst 0 (= unbekannt). Angeboten werden nur AGE_MIN..AGE_MAX (Pr.AGES). */
  function cleanAge(a) { const n = Math.round(Number(a)); return n >= AGE_MIN && n <= AGE_KNOWN_MAX ? n : 0; }
  Pr.cleanAge = cleanAge;
  const cleanName = (n) => String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  const cleanAvatar = (a, fallback) => (AVATARS.indexOf(a) >= 0 ? a : fallback || AVATARS[0]);

  /* ---------------- Liste lesen / normalisieren ---------------- */
  /** Tiere eindeutig machen: das ältere Kind (created, dann Position) behält seins, jedes weitere mit gleichem Tier bekommt ein freies. */
  function uniqueAvatars(list) {
    const order = list.map((e, i) => ({ e, i })).sort((a, b) => a.e.created - b.e.created || a.i - b.i);
    const used = {};
    const dups = [];
    order.forEach((x) => { if (used[x.e.avatar]) dups.push(x.e); else used[x.e.avatar] = true; });
    dups.forEach((e) => {
      const free = AVATARS.filter((a) => !used[a])[0];
      if (free) e.avatar = free;
      used[e.avatar] = true;
    });
  }
  function normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const tombs = {};
    if (r.tombs && typeof r.tombs === 'object') Object.keys(r.tombs).forEach((id) => { if (ID_RE.test(id)) tombs[id] = Number(r.tombs[id]) || 1; });
    const seen = {};
    const all = [];
    [r.list, r.extra].forEach((src) => (Array.isArray(src) ? src : []).forEach((e) => {
      if (!e || typeof e !== 'object' || !ID_RE.test(String(e.id)) || seen[e.id] || tombs[e.id]) return;
      seen[e.id] = true;
      const o = { id: e.id, name: cleanName(e.name), avatar: cleanAvatar(e.avatar, AVATARS[all.length % AVATARS.length]), created: Number(e.created) || 0, u: Number(e.u) || 0 };
      const age = cleanAge(e.age);
      if (age) o.age = age; // ohne Alter bleibt das Feld ganz weg (Bestandsprofile, alte Konto-Listen)
      all.push(o);
    }));
    let list = all;
    let extra = [];
    if (all.length > MAX) { // Obergrenze auch beim Vereinigen: die ältesten bleiben, die übrigen werden aufgehoben
      const keep = {};
      all.map((e, i) => ({ e, i })).sort((a, b) => a.e.created - b.e.created || a.i - b.i).slice(0, MAX).forEach((x) => { keep[x.e.id] = true; });
      list = all.filter((e) => keep[e.id]);
      extra = all.filter((e) => !keep[e.id]);
    }
    uniqueAvatars(list);
    const map = (o) => { const m = {}; if (o && typeof o === 'object') Object.keys(o).forEach((id) => { if (ID_RE.test(id)) m[id] = Number(o[id]) || 1; }); return m; };
    const out = { v: 1, list, extra, tombs, purged: map(r.purged), cpurged: map(r.cpurged), savedAt: Number(r.savedAt) || 0 };
    if (!out.list.length) { // nie ohne Kind: Standardprofil p1 (nur wenn es nicht ausdrücklich gelöscht wurde, sonst ein neues – auf allen Geräten dieselbe Id)
      out.list.push({ id: fallbackId(out.tombs), name: '', avatar: AVATARS[0], created: 0, u: 0 });
    }
    return out;
  }
  /** Id des Ersatz-Kindes bei leerer Liste: deterministisch aus den Grabsteinen (gleich nach jedem Neuladen und auf jedem Gerät). */
  function fallbackId(tombs) {
    if (!tombs.p1) return 'p1';
    const t = Object.keys(tombs).reduce((m, k) => Math.max(m, tombs[k]), 1).toString(36);
    let id = 'pz' + t;
    for (let n = 1; tombs[id] && n < 10; n++) id = 'pz' + t + n;
    return id;
  }
  function newId(reg) {
    for (let i = 0; i < 50; i++) {
      const id = 'p' + Math.random().toString(36).slice(2, 6).padEnd(4, '0');
      if (id !== 'p1' && !reg.tombs[id] && !reg.list.some((e) => e.id === id) && !(reg.extra || []).some((e) => e.id === id) && !S.keysFor(id).length) return id;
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
  /** Name zum Anzeigen in der Auswahl: aus der Liste, sonst (Bestandsprofil p1 ohne Eintrag) aus dem Spielstand des Kindes; sonst leer. */
  Pr.shownName = (e) => {
    if (!e) return '';
    if (e.name) return e.name;
    const p = e.id === S.profile() && LT.progress && LT.progress.profile ? LT.progress.profile : S.getFor(e.id, 'profile', null);
    return p && typeof p.name === 'string' ? cleanName(p.name) : '';
  };
  Pr.canAdd = () => Pr.count() < MAX;
  /** Registry im Format für das Konto (ohne lokale Felder). */
  Pr.toRemote = () => { const r = read(); const o = { v: 1, list: clone(r.list), tombs: clone(r.tombs), savedAt: r.savedAt }; if (r.extra.length) o.extra = clone(r.extra); return o; };
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  const sigOf = (reg) => { const r = normalize(reg); return JSON.stringify([r.list.slice().sort(byId), Object.keys(r.tombs).sort().map((k) => [k, r.tombs[k]]), r.extra.slice().sort(byId)]); };
  Pr.sigOf = sigOf;
  Pr.snapshotHash = () => sigOf(read());
  Pr.raw = () => clone(read());
  Pr.isStored = () => S.get('profiles', null) != null;
  Pr.isDeleted = (id) => !!read().tombs[id];
  /** Überzählige Kinder (mehr als MAX im Konto/auf anderen Geräten): nicht gespielt, aber nicht verloren. */
  Pr.overflow = () => read().extra.map((e) => Object.assign({}, e));
  /** Gibt es gelöschte Kinder (Grabsteine)? */
  Pr.deletedIds = () => Object.keys(read().tombs);

  /* ---------------- Gerätebindung & Auswahl beim Start ---------------- */
  Pr.bound = () => { const b = S.get('profileDevice', null); return typeof b === 'string' && read().list.some((e) => e.id === b) ? b : null; };
  Pr.bind = function (id) {
    if (id == null) { S.remove('profileDevice'); return; }
    if (!Pr.get(id)) throw new Error('Profil unbekannt');
    S.set('profileDevice', id);
  };
  let memPicked = false; // gewählt in diesem Seitenlauf (auch wenn der Sitzungsspeicher fehlt: nie zweimal fragen)
  const pickedFlag = () => memPicked || S.sessionPicked();
  Pr.markPicked = function () {
    memPicked = true;
    let ok = false;
    try { window.sessionStorage.setItem(PICKED, '1'); ok = true; } catch (e) { /* egal */ }
    if (!ok) { try { if (!window.name) window.name = PICKED; } catch (e) { /* egal */ } }
    try { window.dispatchEvent(new CustomEvent('lt:picked')); } catch (e) { /* egal */ }
  };
  /** Test-Schalter &picker=1: zeigt im Testmodus auch bei nur einem Kind den echten Start (Auswahl bzw. Erststart-Formular). */
  const testPicker = () => { try { return /[?&]picker=1(&|$)/.test(location.search); } catch (e) { return false; } };
  /** Hat ein Elternteil schon Einstellungen dieses Spielstands geändert (irgendein Wert ≠ Vorgabe, LT.progress.DEFAULT_SETTINGS)? */
  function customSettings(p) {
    const def = LT.progress && LT.progress.DEFAULT_SETTINGS;
    const st = p && p.settings;
    if (!def || !st || typeof st !== 'object') return false;
    return Object.keys(def).some((k) => st[k] !== undefined && st[k] !== def[k]);
  }
  /**
   * Hat dieses Kind schon etwas gespielt oder eingerichtet? (Name, Sterne, Sticker, Spiele, Wörter, Reise, Forscherbuch, Texte im Schreibheft, geänderte Einstellungen …)
   * Dient dem Erststart: ein Bestandsprofil (209 Sterne, nur ein Name, nur Reise-Stand …) ist nie „frisch“.
   */
  Pr.hasPlayed = function (id) {
    const own = id == null || id === S.profile();
    const p = own ? (LT.progress && LT.progress.profile ? LT.progress.profile : S.get('profile', null)) : S.getFor(id, 'profile', null);
    const n = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);
    if (p && (cleanName(p.name) || p.stars > 0 || p.bonusStickers > 0 || n(p.games) || n(p.items) || n(p.vocab) || (p.stickers && p.stickers.length))) return true;
    if (p && customSettings(p)) return true; // Eltern haben schon eingerichtet (Lernstufe, Limit, Pause …): nie überschreiben, Auswahl statt Formular
    const keys = own ? S.keys() : S.keysFor(id);
    if (Pr.heftZahl(id)) return true;
    return keys.some((k) => k !== 'profile' && k !== 'nlHints' && k !== 'cloudSync' && !S.isGlobal(k) && n(own ? S.get(k, null) : S.getFor(id, k, null)) > 0 && /^(reise|reise-schule|wissenKarten|ausmalen-.*)$/.test(k));
  };
  /**
   * Platzhalter-Kind: das unbenannte, nie gespielte Standardprofil p1 ohne Alter, wenn es neben anderen Kindern in der Liste steht
   * (Rest einer Anlage bei offener/fehlgeschlagener Konto-Lesung: „Fertig“ legt dann ein neues Kind mit eigener Id an, p1 bleibt leer).
   * Es wird nur NICHT ANGEZEIGT (Auswahl, Wechsel, Kopfzeile) – nie gelöscht und nie mit Grabstein versehen: ein Grabstein p1 würde ein
   * Konto-p1 „Anna“ auf allen Geräten löschen. Bekommt p1 aus dem Konto einen Namen (neueres u), ist es kein Platzhalter mehr.
   */
  Pr.isGhost = function (e) {
    if (typeof e === 'string') e = Pr.get(e);
    if (!e || e.id !== 'p1' || e.name || e.age || Pr.count() < 2) return false;
    return !Pr.shownName(e) && !Pr.hasPlayed('p1');
  };
  /** Kinder, die Auswahl und Wechsel zeigen (ohne Platzhalter-p1; die Registry und die Obergrenze MAX zählen ihn mit). */
  Pr.shown = () => Pr.list().filter((e) => !Pr.isGhost(e));
  Pr.shownCount = () => Pr.shown().length;
  /**
   * Erststart: frische Installation – genau ein unbenanntes, nie gespieltes Standardprofil ohne Alter, Gerät nicht fest
   * zugeordnet. Dann gibt es nichts zum Auswählen: sofort das Anlage-Formular für das erste Kind.
   */
  Pr.firstRun = function () {
    if (Pr.count() !== 1 || Pr.bound()) return false;
    const e = read().list[0];
    return e.id === S.profile() && !e.name && !e.age && !Pr.hasPlayed();
  };
  /**
   * Wie startet diese Sitzung? 'play' (direkt spielen: Gerät fest zugeordnet oder schon gewählt), 'first' (Erststart:
   * Anlage-Formular) oder 'pick' („Wer spielt?“ mit den Kindern und „➕ Neu“) – bei JEDEM Start, auch mit nur einem Kind.
   * Testmodus: nur bei mehreren Kindern (wie bisher) oder mit &picker=1.
   */
  Pr.startMode = function () {
    if (pickedFlag() || Pr.bound()) return 'play';
    if (LT.config.test && !testPicker() && Pr.count() < 2) return 'play';
    return Pr.firstRun() ? 'first' : 'pick';
  };
  /** Wartezeit (ms) am Titelbild auf die erste Konto-Lesung, bevor das Erststart-Formular trotzdem erscheint (dann ohne p1 zu füllen). */
  Pr.WAIT_MS = 4000;
  Pr.waitMs = () => { const t = LT.config && Number(LT.config.profilesWaitMs); return t > 0 ? t : Pr.WAIT_MS; }; // LT.config.profilesWaitMs: nur für Tests
  /** Erste Konto-Lesung: 'none' (kein Konto), 'pending', 'read' (Kinderliste und Stand gelesen) oder 'failed' (nicht lesbar). */
  Pr.accountState = () => { try { return LT.cloud && LT.cloud.registryState ? LT.cloud.registryState() : 'none'; } catch (e) { return 'none'; } };
  Pr.accountPending = () => Pr.accountState() === 'pending';
  /**
   * Soll der Start auf die erste Konto-Lesung warten (Wartebildschirm)? Ja, solange sie läuft UND dieses Gerät noch nichts Eigenes
   * hat (frische Installation, nie gespielt): dann kennt es die Kinder des Kontos noch nicht (Erststart) bzw. der Start-Abgleich
   * spielt gleich den Konto-Stand ein und lädt neu – ein Tipp auf ein Kind träfe sonst auf diesen laufenden Import.
   */
  Pr.waitForAccount = () => Pr.accountPending() && (Pr.firstRun() || !Pr.hasPlayed());
  /**
   * Darf „Fertig“ im Erststart-Formular das Standardprofil p1 füllen? Nur wenn es wirklich frisch ist UND das Konto
   * nicht im Spiel ist oder schon gelesen wurde (dann steht fest, dass dort kein Kind liegt, das p1 gehört). Solange die
   * Lesung offen oder fehlgeschlagen ist, wäre p1 mit neuem Namen und neuerem u die Identität eines vorhandenen Kindes im Konto
   * überschrieben worden (Merge: neueres u gewinnt) – dann legt „Fertig“ ein NEUES Kind mit eigener Id an (robuster als p1
   * später „zurückzuholen“: nichts wird überschrieben, ein leeres p1 verliert gegen das Konto-p1 mit u > 0).
   */
  Pr.canFillFirst = () => Pr.firstRun() && (Pr.accountState() === 'none' || Pr.accountState() === 'read');
  /** „Wer spielt?“ bzw. das Erststart-Formular zeigen? */
  Pr.needPicker = () => Pr.startMode() !== 'play';
  /**
   * Ist unklar, WELCHES von mehreren Kindern an diesem Gerät spielt? (mehrere Kinder, nicht fest zugeordnet, noch nicht gewählt)
   * Nur dann hält LT.cloud Änderungen zurück; mit einem Kind gibt es nichts zu verwechseln.
   */
  Pr.ambiguous = () => Pr.count() > 1 && !Pr.bound() && !pickedFlag();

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
  /** Erstes Tier, das kein anderes Kind (exceptId) schon hat. */
  const freeAvatar = (reg, exceptId) => {
    const used = reg.list.filter((e) => e.id !== exceptId).map((e) => e.avatar);
    return AVATARS.filter((a) => used.indexOf(a) < 0)[0] || AVATARS[0];
  };
  /**
   * Neues Kind anlegen (Name, Tier, Alter). Das Alter (3 bis 10) steuert beim ersten Laden des Spielstands die
   * Startvoreinstellungen (AGE_PRESETS); ohne Alter bleibt der Hinweis „Lernstufe/Tageslimit prüfen“ für die Eltern.
   */
  Pr.create = function (name, avatar, age) {
    if (!Pr.canAdd()) throw new Error('Höchstens ' + MAX + ' Kinder');
    const a = cleanAge(age);
    const e = edit((reg) => {
      adoptName(reg);
      const taken = reg.list.some((x) => x.avatar === avatar);
      const e = { id: newId(reg), name: cleanName(name), avatar: AVATARS.indexOf(avatar) >= 0 && !taken ? avatar : freeAvatar(reg, null), created: Date.now(), u: Date.now() };
      if (a) e.age = a;
      reg.list.push(e);
      return Object.assign({}, e);
    });
    if (!Pr.presetFor(a)) Pr.addHint(e.id);
    return e;
  };
  /**
   * Alter eines Kindes ändern (0/leer = unbekannt). Ändert KEINE Einstellungen: die bleiben im Elternbereich in Elternhand.
   * Bekanntes Alter wieder auf „leer“ zu setzen wirkt nur lokal: Pr.merge behält ein bekanntes Alter (Schutz vor älteren
   * Geräten ohne Alter), das Konto stellt es zurück. Der Elternbereich bietet daher keinen leeren Eintrag an (ein Alter lässt sich nur ändern, nicht entfernen).
   */
  Pr.setAge = function (id, age) {
    return edit((reg) => {
      const e = reg.list.find((x) => x.id === id);
      if (!e) return false;
      const a = cleanAge(age);
      if (a) e.age = a; else delete e.age;
      e.u = Date.now();
      return true;
    });
  };
  /**
   * Erststart (frische Installation): das unbenannte Standardprofil mit Name, Tier und Alter füllen – ohne Neuladen.
   * Die Startvoreinstellungen zum Alter gelten sofort für das laufende Kind.
   */
  Pr.setupFirst = function (name, avatar, age) {
    const id = S.profile();
    const a = cleanAge(age);
    const e = edit((reg) => {
      let x = reg.list.find((y) => y.id === id) || reg.list[0];
      x.name = cleanName(name);
      x.avatar = cleanAvatar(avatar, x.avatar);
      if (a) x.age = a; else delete x.age;
      x.u = Date.now();
      return Object.assign({}, x);
    });
    const P = LT.progress;
    if (P && P.profile) {
      if (e.name) P.profile.name = e.name;
      const pre = Pr.presetFor(a);
      if (pre) {
        // nur Werte, die noch der Vorgabe entsprechen (nie eine Eltern-Einstellung überschreiben; firstRun lässt solche Profile ohnehin nicht zu)
        const st = P.profile.settings;
        const def = P.DEFAULT_SETTINGS || {};
        Object.keys(pre).forEach((k) => { if (st[k] === def[k]) st[k] = pre[k]; });
        P.applySettings();
        // Startstufe Klasse 1 (ab 7): Kita-Inseln und Teil 2 gelten als „schon da“ – keine Freischalt-Feier beim ersten Besuch der Weltkarte
        if (P.stageRank(st.stage) >= 1 && LT.unlock && LT.unlock.settleSilently) LT.unlock.settleSilently();
      }
      P.save(true);
    }
    return e;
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
  /** Name des AKTIVEN Kindes ändern (Namensfeld im Elternbereich): nur eintragen, wenn es mehrere gibt oder die Liste schon gespeichert ist (Erststart-Formular). */
  Pr.renameActive = function (name) {
    if (Pr.count() < 2 && !Pr.isStored()) return false;
    return Pr.rename(S.profile(), name);
  };
  /** Tier ändern; ist es schon vergeben, bekommt das Kind stattdessen ein freies (kein Kind verliert sein Tier). */
  Pr.setAvatar = function (id, avatar) {
    return edit((reg) => {
      const e = reg.list.find((x) => x.id === id);
      if (!e || AVATARS.indexOf(avatar) < 0) return false;
      e.avatar = reg.list.some((x) => x.id !== id && x.avatar === avatar) ? freeAvatar(reg, id) : avatar;
      e.u = Date.now();
      return true;
    });
  };
  /** Profil ohne Runden-Journal (gehört zu diesem Gerät und dieser Sitzung; wird beim Import ohnehin verworfen). */
  const noRound = (p) => { if (!p || typeof p !== 'object' || !('round' in p)) return p; const c = Object.assign({}, p); delete c.round; return c; };
  /** Nur das Profil (Sterne, Sticker, Lernstand) als Datei-Text (wie LT.progress.exportJSON); null, wenn es noch nichts gibt. */
  Pr.exportData = function (id) {
    const p = id === S.profile() && LT.progress ? LT.progress.profile : S.getFor(id, 'profile', null);
    return p ? JSON.stringify(noRound(p), null, 2) : null;
  };
  /** Dateiformat des kompletten Kind-Standes: { lernwelt: 'kind', v: 2, kid: { id, name, avatar }, exportedAt, keys: { profile, reise, … } }. */
  const BACKUP = 'kind';
  /** Schlüssel eines Kindes, die zu seinem Stand gehören (ohne geräteweite, ohne Abgleich-Marker und ohne den angefangenen Zwischenstand dieses Geräts). */
  const dataKeys = (id) => S.keysFor(id).filter((k) => k !== 'cloudSync' && k !== 'fokusStand' && k !== 'texteEntwurf');

  /* ---------------- Mein Schreibheft (Schlüssel texte, dazu texteEntwurf nur auf diesem Gerät; Regeln: LT.merge) ---------------- */
  /** Heft eines Kindes samt liegen gebliebenem Entwurf; null, wenn es keines gibt. Verändert nichts. */
  function heftVon(id) {
    const own = id == null || id === S.profile(), lies = (k) => (own ? S.get(k, null) : S.getFor(id, k, null));
    const heft = lies('texte'), entwurf = lies('texteEntwurf');
    return heft || entwurf ? LT.merge.texteEntwurf(heft, entwurf) : null;
  }
  /** Zahl der Texte im Schreibheft eines Kindes (Standard: das spielende), ohne gelöschte. */
  Pr.heftZahl = (id) => LT.merge.texteZahl(heftVon(id));
  /**
   * Das Heft aus einer Sicherung DESSELBEN Kindes laden (Datei, Konto, Sicherheitskopie): Sterne und Stufen werden ersetzt, Texte nie. Sie werden
   * zusammengeführt, und was auf dem Gerät gelöscht ist, kommt zurück (LT.merge.texteLaden). Ohne texte in der Sicherung bleibt das Heft, wie es ist.
   */
  Pr.texteLaden = function (datei) {
    const da = heftVon(null);
    if (!da && !datei) return;
    const neu = datei ? LT.merge.texteLaden(da, datei, { w: LT.progress.tabId(), jetzt: Date.now() }) : da;
    if (Object.keys(neu.d).length) S.set('texte', neu, { replace: true });
    if (S.get('texteEntwurf', null) && LT.merge.covers({ texte: S.get('texte', null) }, { texte: neu })) S.remove('texteEntwurf'); // Speicher voll: Der Entwurf bleibt, bis er wirklich im Heft steht
  };
  /** Stammt die Datei vom spielenden Kind? Das erste Kind heißt auf JEDEM Gerät p1: Stehen auf beiden Seiten verschiedene Namen, ist es ein anderes (dann wird gefragt). */
  function gleichesKind(parsed) {
    if (!parsed || !parsed.kid || parsed.kid.id !== S.profile()) return false;
    const da = cleanName((Pr.active() || {}).name || (LT.progress && LT.progress.profile && LT.progress.profile.name)).toLowerCase(), dort = cleanName(parsed.kid.name).toLowerCase();
    return !da || !dort || da === dort;
  }
  /** So viele Texte des spielenden Kindes gingen beim Laden dieser Datei verloren (0: gleiches Kind, reine Profildatei oder leeres Heft). Der Elternbereich fragt dann nach. */
  Pr.heftErsetzt = (parsed) => (parsed && parsed.full && !gleichesKind(parsed) ? Pr.heftZahl() : 0);
  /**
   * KOMPLETTER Stand eines Kindes als Datei-Text: profile, reise, reise-schule, wissenKarten, ausmalen-*, texte, nlHints …
   * (alles, was LT.store für dieses Kind hält). null, wenn es noch gar nichts gibt.
   */
  Pr.exportFull = function (id) {
    const active = id === S.profile();
    if (active) { try { if (LT.progress && LT.progress.flush) LT.progress.flush(); } catch (e) { /* egal */ } }
    const keys = {};
    dataKeys(id).sort().forEach((k) => {
      const v = k === 'profile' && active && LT.progress ? LT.progress.profile : k === 'texte' ? heftVon(id) : S.getFor(id, k, null);
      if (v !== null && v !== undefined) keys[k] = k === 'profile' ? noRound(v) : v;
    });
    if (active && LT.progress && !keys.profile) keys.profile = noRound(LT.progress.profile);
    if (!keys.texte && Pr.heftZahl(id)) keys.texte = heftVon(id); // bisher nur ein Entwurf
    if (!keys.profile) return null;
    const e = Pr.get(id) || { id, name: '', avatar: AVATARS[0] };
    return JSON.stringify({ lernwelt: BACKUP, v: 2, kid: { id: e.id, name: e.name || keys.profile.name || '', avatar: e.avatar }, exportedAt: Date.now(), keys }, null, 2);
  };
  /**
   * Sicherungsdatei lesen: komplett (exportFull) oder das bisherige reine Profil.
   * Liefert { full, profile, keys, kid }; wirft bei ungültigem Inhalt.
   */
  Pr.parseBackup = function (text) {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object') throw new Error('Ungültige Datei');
    if (data.lernwelt === BACKUP && data.keys && typeof data.keys === 'object') {
      const p = data.keys.profile;
      if (!p || typeof p !== 'object' || !p.games) throw new Error('Ungültige Datei');
      const kid = data.kid && typeof data.kid === 'object' ? { id: String(data.kid.id || ''), name: cleanName(data.kid.name), avatar: data.kid.avatar } : null;
      return { full: true, profile: p, keys: data.keys, kid };
    }
    if (!data.games) throw new Error('Ungültige Datei');
    return { full: false, profile: data, keys: null, kid: null };
  };
  const slug = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '');
  Pr.slug = slug;
  /**
   * Gehört die Datei erkennbar zu einem ANDEREN Kind als dem aktiven? Nur bei mehreren Kindern.
   * Inhalt (Kind-Kennung, Name) vor Dateiname. Liefert null (nichts Auffälliges) oder { name, avatar, id?, why }.
   */
  Pr.backupOwner = function (parsed, fileName) {
    if (Pr.count() < 2) return null;
    const act = Pr.active();
    const actName = cleanName(act.name).toLowerCase();
    const list = Pr.list();
    const byName = (n) => { const k = cleanName(n).toLowerCase(); return k ? list.find((e) => e.name.toLowerCase() === k) : null; };
    const asOther = (e, why) => ({ id: e.id, name: Pr.label(e), avatar: e.avatar, why });
    if (parsed && parsed.kid && parsed.kid.id) {
      if (parsed.kid.id !== act.id) {
        const e = Pr.get(parsed.kid.id) || byName(parsed.kid.name);
        if (e && e.id !== act.id) return asOther(e, 'inhalt');
        if (!e && parsed.kid.name && parsed.kid.name.toLowerCase() !== actName) return { id: '', name: parsed.kid.name, avatar: parsed.kid.avatar || '', why: 'inhalt' };
      }
      return null; // die Datei sagt ausdrücklich, zu wem sie gehört
    }
    const pn = parsed && parsed.profile ? cleanName(parsed.profile.name) : '';
    if (pn && actName && pn.toLowerCase() !== actName) { const e = byName(pn); return e ? asOther(e, 'inhalt') : { id: '', name: pn, avatar: '', why: 'inhalt' }; }
    const f = '-' + slug(String(fileName || '').replace(/\.[a-z0-9]+$/i, '')) + '-';
    if (fileName) {
      const mine = slug(Pr.label(act));
      if (!mine || f.indexOf('-' + mine + '-') < 0) {
        const hit = list.find((e) => e.id !== act.id && slug(Pr.label(e)) && f.indexOf('-' + slug(Pr.label(e)) + '-') >= 0);
        if (hit) return asOther(hit, 'datei');
      }
    }
    return null;
  };
  /** Datei für das AKTIVE Kind einspielen (komplett: alle Schlüssel; bisheriges Profil-Format: nur das Profil). Das Schreibheft wird nur durch das eines
      anderen Kindes ersetzt (vorher fragen: Pr.heftErsetzt); beim gleichen Kind geht nie ein Text verloren (Pr.texteLaden). */
  Pr.applyBackup = function (parsed) {
    const keep = (k) => k !== 'profile' && k !== 'cloudSync' && k !== 'texte' && k !== 'texteEntwurf' && !S.isGlobal(k);
    // Der Stand wird ERSETZT: andere offene Tabs desselben Kindes laden neu (Marker VOR dem ersten Schreiben) und die Schlüssel werden
    // ohne Zusammenführen geschrieben – sonst bliebe bei einem zweiten Tab die Vereinigung aus Datei und Arbeitsstand übrig (Stationen, Kisten, Karten)
    try { if (S.markReplaced) S.markReplaced(); } catch (e) { /* egal */ }
    if (parsed.full) {
      S.keys().filter(keep).forEach((k) => { if (!(k in parsed.keys)) S.remove(k); });
      Object.keys(parsed.keys).filter(keep).forEach((k) => S.set(k, parsed.keys[k], { replace: true }));
      if (!gleichesKind(parsed)) { S.remove('texte'); S.remove('texteEntwurf'); }
      Pr.texteLaden(parsed.keys.texte);
    }
    LT.progress.importJSON(JSON.stringify(parsed.profile));
    if (parsed.full && LT.reise && LT.reise.reloadState) LT.reise.reloadState();
    if (Pr.count() > 1) { // das Kind behält seinen Namen aus der Liste (auch wenn die Datei von einem anderen Kind stammt)
      const mine = Pr.active().name;
      if (mine) { if (LT.progress.profile.name !== mine) { LT.progress.profile.name = mine; LT.progress.save(true); } } else if (cleanName(LT.progress.profile.name)) Pr.rename(S.profile(), LT.progress.profile.name);
    }
  };
  /** Neues Kind aus gesicherten Schlüsseln anlegen (z. B. gelöschtes Kind aus der Konto-Kopie). Wirft bei voller Liste. */
  Pr.createFromKeys = function (name, avatar, keys) {
    const e = Pr.create(name, avatar);
    Object.keys(keys || {}).forEach((k) => { if (k !== 'cloudSync' && k !== 'texteEntwurf' && !S.isGlobal(k) && keys[k] !== null && keys[k] !== undefined) S.setFor(e.id, k, keys[k]); });
    const p = S.getFor(e.id, 'profile', null);
    if (p && p.name !== e.name && e.name) { p.name = e.name; S.setFor(e.id, 'profile', p); }
    return e;
  };

  /* ---------------- Hinweis „Einstellungen prüfen“ für neue Kinder (nur dieses Gerät) ---------------- */
  Pr.addHint = (id) => { const h = Object.assign({}, S.get('setupHints', null) || {}); h[id] = Date.now(); S.set('setupHints', h); };
  Pr.clearHint = (id) => { const h = Object.assign({}, S.get('setupHints', null) || {}); if (h[id]) { delete h[id]; if (Object.keys(h).length) S.set('setupHints', h); else S.remove('setupHints'); } };
  /** Kinder, deren Lernstufe/Tageslimit die Eltern noch prüfen sollen (neueste zuerst). */
  Pr.hints = () => { const h = S.get('setupHints', null) || {}; return read().list.filter((e) => h[e.id]).sort((a, b) => h[b.id] - h[a.id]).map((e) => Object.assign({}, e)); };
  /* ---------------- Passt die Lernstufe noch zum Alter? ---------------- */
  /** Einstellungen eines Kindes (aktives aus dem Arbeitsstand); null, solange es keinen Spielstand hat (dann gelten beim ersten Laden die Werte zum Alter). */
  const settingsOf = (id) => {
    const p = id === S.profile() && LT.progress ? LT.progress.profile : S.getFor(id, 'profile', null);
    return p && p.settings && typeof p.settings === 'object' ? p.settings : null;
  };
  /**
   * Spielt das Kind auf einer niedrigeren Lernstufe, als sein Alter nahelegt? (Das Alter wirkt sonst nur beim Anlegen.) → { ist, soll } oder null.
   * Höher eingestellte Kinder werden nie gemeldet. „So lassen“ (settings.stufeOk = Alter) gilt, bis Eltern ein anderes Alter eintragen.
   */
  Pr.stufeZuNiedrig = function (e) {
    const pre = e && e.age ? Pr.presetFor(Math.min(e.age, AGE_MAX)) : null;
    const st = pre && settingsOf(e.id);
    if (!st || st.stufeOk === e.age) return null;
    const ist = LT.stages.of(st);
    return LT.stages.rank(pre.stage) > LT.stages.rank(ist) ? { ist, soll: pre.stage } : null;
  };
  /** „So lassen“: für dieses Alter nicht mehr melden (mit Stempel, damit es den Abgleich zweier Geräte übersteht). */
  Pr.stufeLassen = function (id) {
    const e = Pr.get(id);
    if (!e || !e.age) return;
    if (id === S.profile()) { LT.progress.setSetting('stufeOk', e.age); return; }
    const p = S.getFor(id, 'profile', null);
    if (!p) return;
    p.settings = Object.assign({}, p.settings, { stufeOk: e.age });
    p.settingsT = Object.assign({}, p.settingsT, { stufeOk: Date.now() });
    S.setFor(id, 'profile', p);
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
    Pr.clearHint(id);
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
  /**
   * Sichern, Profil merken, neu laden. Bricht nichts ab: ohne Konto/ohne Antwort geht es nach kurzer Wartezeit trotzdem weiter.
   * Die Wahl wird SOFORT festgehalten (profileActive, vor dem Warten aufs Konto): läuft gerade der Start-Abgleich und spielt einen
   * Konto-Stand ein, lädt die Seite von dort aus neu – dann muss das gewählte Kind spielen, nicht das bisherige (nie vermischen).
   */
  let wechselt = null; // laufender Wechsel
  Pr.switchTo = function (id, opts) {
    opts = opts || {};
    if (!Pr.get(id)) return Promise.reject(new Error('Profil unbekannt'));
    if (wechselt) return wechselt; // zweiter Tipp während des Wechsels
    try { if (LT.progress && LT.progress.flush) LT.progress.flush(); } catch (e) { /* egal */ }
    if (id === S.profile()) { Pr.markPicked(); Pr.lastSwitch = id; return Promise.resolve(false); }
    // Regelfall: in der laufenden Seite wechseln (kein zweites Titelbild, Ton bleibt freigeschaltet). Misslingt das, lädt die Seite neu.
    if (opts.reload !== false && LT.app && LT.app.wechsleKind) {
      S.set('profileActive', id);
      Pr.lastSwitch = id;
      wechselt = LT.app.wechsleKind(id, opts).then(() => true, (e) => {
        console.warn('Kinderwechsel: lade neu', e);
        S.set('profileActive', id);
        Pr.markPicked();
        const neu = () => { try { location.reload(); } catch (x) { /* egal */ } return true; };
        return Promise.resolve(S.flush ? S.flush() : null).then(neu, neu);
      }).then((r) => { wechselt = null; return r; });
      return wechselt;
    }
    Pr.markPicked();
    S.set('profileActive', id);
    Pr.lastSwitch = id;
    const go = () => {
      S.set('profileActive', id); // erneut (Elternbereich: Löschen/Bereinigen darf die Wahl nicht überholt haben)
      const done = () => { if (opts.reload === false) return; try { location.reload(); } catch (e) { /* egal */ } };
      return Promise.resolve(S.flush ? S.flush() : null).then(done, done);
    };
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
    A.list.concat(A.extra, B.list, B.extra).forEach((e) => {
      if (tombs[e.id]) return;
      const cur = byId[e.id];
      if (!cur) { byId[e.id] = Object.assign({}, e); order.push(e.id); return; }
      const created = cur.created && e.created ? Math.min(cur.created, e.created) : cur.created || e.created;
      if (e.u > cur.u || (e.u === cur.u && !cur.name && e.name)) { byId[e.id] = Object.assign({}, e, { created }); if (!e.age && cur.age) byId[e.id].age = cur.age; } // ein Alter geht nie verloren (z. B. Zweitgerät mit älterer App)
      else { cur.created = created; if (!cur.age && e.age) cur.age = e.age; }
    });
    // Reihenfolge: nach Anlegezeit (p1 = 0 zuerst), stabil. Mehr als MAX: normalize() behält die ältesten, der Rest wandert nach extra.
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
