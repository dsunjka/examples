/* ==========================================================================
   LT.unlock – Schritt-für-Schritt-Freischaltung für Kinder, die (noch) nicht lesen.

   Sichtbar ist nur, was das Kind schon kennengelernt hat. Neues kommt mit der
   Reise (Flo macht es auf der Station vor) und wird dann gefeiert.

   Regeln (Konzept „Nichtleser“, 2.1):
     U1  Spiel frei, sobald es eine Runde gespielt wurde (profile.games[id].rounds > 0)
         oder eine Reise-Station dieses Spiels geschafft ist (Teil 1 oder Teil 2).
         Freigeschaltetes wird NIE wieder entzogen (profile.unlocked).
     U2  Insel offen, wenn mindestens ein Spiel der Insel frei ist; Flos Insel (hub) immer.
     U3  Nebelinsel (höchstens eine): die Insel des ersten noch nicht freien Spiels in
         Reise-Reihenfolge ab der aktuellen Station, deren Insel noch nicht offen ist.
         In Teil 1 kommen nur Kita-Inseln in Frage; Teil 2 zählt erst, wenn er frei ist.
     U4  Ohne eigene Station: koerper kommt mit gefuehle, suchen mit formen, geschichten mit reihenfolge (GRANT_WITH), ausmalen mit dem
         geschafften Kapitel „Zauberwald“ (erste Schatzkiste).
     U5  Lernstufe „Klasse 1“: alle Kita-Spiele frei (Inseln ohne grade, ohne Kino).
         Schul-Inseln und Kino kommen weiter über Teil 2. Eine Sammelfeier ('stage').
     U6  Elternschalter settings.unlockAll: alles frei (🌱-Hinweise gelten wieder).
     U8  Lernstufe „Klasse 4“ (Rang 2, im Gesamtplan „U6“): alle Spiele mit grade:4 sind frei (kein Reise-Pfad, keine Nebelinsel, keine Feier;
         die Kita-/Klasse-1-Spiele gelten wie bei Rang 1 als frei, die Inseln blendet der Bereichsfilter LT.stageShows aus).
     U7  Testmodus (?test): unlockAll und kein previewTap als Standard; &unlock=real
         schaltet das echte Modell ein, &preview=1 die Zwei-Tipp-Vorschau.

   Gespeichert im Profil (LT.progress):
     unlocked   { games: {id: ms}, islands: {id: ms}, flags: {adventure, part2, stage} }
     unlockSeen dieselbe Form – schon vorgestellt (Karte gesehen bzw. gefeiert)
     unlockQueue [{kind: 'island'|'game'|'adventure'|'part2'|'stage', id, …}] – Feiern für showHome
     unlockVersion 1 – einmalige Migration alter Spielstände (alles Bekannte frei und
                      „gesehen“, Warteschlange leer: keine Feier-Flut)

   Ereignis: window 'lt:unlock' mit detail { games: [neu], islands: [neu], items: [neue Einträge] }.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const params = new URLSearchParams(location.search);
  const TEST = !!(LT.config && LT.config.test);
  const REAL = params.get('unlock') === 'real';
  const PREVIEW = params.get('preview') === '1';

  /** U4: Spiele ohne Reise-Station, die mit einem anderen Spiel frei werden. */
  const GRANT_WITH = { koerper: 'gefuehle', lesetreppe: 'buchstaben', suchen: 'formen', geschichten: 'reihenfolge' };
  /** U4: Spiele, die mit einem geschafften Kapitel frei werden. */
  const GRANT_CHAPTER = { ausmalen: 'wald' };
  const VERSION = 1;
  const JIDS = ['reise', 'schule'];

  const P = () => LT.progress;
  const prof = () => P().profile;
  const R = () => LT.reise;
  const settings = () => prof().settings || {};
  const now = () => Date.now();
  /** Rang der Lernstufe (vorschule 0, klasse1 1, klasse4 2): alle Stufen-Prüfungen laufen über LT.progress.stageRank. */
  const rank = () => P().stageRank();

  /** Kita-Insel: ohne grade, nicht das Kino, nicht Flos Insel. */
  const isKita = (areaId) => {
    const a = LT.areaById(areaId);
    return !!a && !a.grade && a.id !== 'kino';
  };
  const areaOf = (gameId) => (LT.games[gameId] ? LT.games[gameId].area : null);
  /** Klassenstufe der Insel eines Spiels (grade der Insel, def.grade des Spiels hat Vorrang; 0 = Kita). */
  const gradeOf = (gameId) => { const g = LT.games[gameId]; if (!g) return 0; if (g.grade) return g.grade; const a = LT.areaById(g.area); return (a && a.grade) || 0; };
  const allGames = () => (LT.gameOrder || Object.keys(LT.games)).filter((id) => LT.games[id]);
  const allIslands = () => LT.areas.map((a) => a.id);

  /* ---------------- Speicherform ---------------- */
  const blank = () => ({ games: {}, islands: {}, flags: {} });
  function norm(o) {
    const x = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    ['games', 'islands', 'flags'].forEach((k) => {
      if (Array.isArray(x[k])) { const m = {}; x[k].forEach((id) => { m[id] = 1; }); x[k] = m; }
      if (!x[k] || typeof x[k] !== 'object') x[k] = {};
    });
    return x;
  }
  const bucket = (kind) => (kind === 'game' ? 'games' : kind === 'island' ? 'islands' : 'flags');

  /* ---------------- Reise-Daten ---------------- */
  /** Alle Stationen beider Teile in Reise-Reihenfolge (mit Zustand). */
  function stations(jid) {
    const sum = R().summary(jid);
    return { sum, list: sum.chapters.flatMap((c) => c.stations.map((s) => Object.assign({}, s, { chapter: c.id, journey: jid }))) };
  }
  /** Reihenfolge-Index je Spiel (erste Station; Sonderfälle U4 dahinter). */
  let orderCache = null;
  function orderIndex() {
    if (orderCache && orderCache.n === allGames().length) return orderCache.map;
    const map = {};
    let i = 0;
    const chs = JIDS.flatMap((jid) => R().summary(jid).chapters);
    chs.forEach((c) => {
      c.stations.forEach((s) => { if (map[s.game] == null) map[s.game] = i; i++; });
      Object.keys(GRANT_CHAPTER).forEach((g) => { if (GRANT_CHAPTER[g] === c.id && map[g] == null) map[g] = i - 0.5; });
    });
    Object.keys(GRANT_WITH).forEach((g) => { const p = map[GRANT_WITH[g]]; if (map[g] == null && p != null) map[g] = p + 0.5; });
    allGames().forEach((id, k) => { if (map[id] == null) map[id] = 100000 + k; });
    orderCache = { n: allGames().length, map };
    return map;
  }
  const byOrder = (list) => { const m = orderIndex(); return list.slice().sort((a, b) => m[a] - m[b]); };

  /* ---------------- Regeln U1, U4, U5 ---------------- */
  /** Welche Spiele sind nach den Regeln frei? (ohne unlockAll, ohne Gespeichertes) */
  function computeGames() {
    const out = new Set();
    const recs = prof().games || {};
    Object.keys(recs).forEach((id) => { if (LT.games[id] && recs[id] && recs[id].rounds > 0) out.add(id); });
    const r = R();
    if (r && r.doneGames) r.doneGames().forEach((id) => { if (LT.games[id]) out.add(id); });
    Object.keys(GRANT_WITH).forEach((g) => { if (LT.games[g] && out.has(GRANT_WITH[g])) out.add(g); });
    Object.keys(GRANT_CHAPTER).forEach((g) => { if (LT.games[g] && r && r.chapterDone && r.chapterDone(GRANT_CHAPTER[g])) out.add(g); });
    if (rank() >= 1) allGames().forEach((id) => { if (isKita(areaOf(id))) out.add(id); });
    // U8: ab Klasse 4 sind alle Spiele von Klasse 4 bis zum eigenen Jahrgang frei
    if (rank() >= 2) {
      const own = LT.stages.grade(P().stage());
      allGames().forEach((id) => { if (gradeOf(id) >= 4 && gradeOf(id) <= own) out.add(id); });
    }
    return out;
  }

  /* ---------------- Zustand ---------------- */
  function state() {
    const p = prof();
    p.unlocked = norm(p.unlocked);
    p.unlockSeen = norm(p.unlockSeen);
    if (!Array.isArray(p.unlockQueue)) p.unlockQueue = [];
    return p;
  }
  let busy = false;
  /** Einmalige Migration (alter Spielstand bzw. Import): alles Bekannte frei und gesehen. */
  function ensure() {
    const p = prof();
    if (p.unlockVersion === VERSION) return state();
    if (busy || !R() || !R().summary || !LT.areas) return state();
    busy = true;
    try {
      const st = state();
      const t = now();
      computeGames().forEach((id) => { st.unlocked.games[id] = st.unlocked.games[id] || t; });
      Object.keys(st.unlocked.games).forEach((id) => { const a = areaOf(id); if (a) st.unlocked.islands[a] = st.unlocked.islands[a] || t; });
      if (openIslandsReal().length >= 3) st.unlocked.flags.adventure = st.unlocked.flags.adventure || t;
      if (R().part1Done && R().part1Done()) st.unlocked.flags.part2 = st.unlocked.flags.part2 || t;
      if (rank() >= 1) st.unlocked.flags.stage = st.unlocked.flags.stage || t;
      ['games', 'islands', 'flags'].forEach((k) => { Object.keys(st.unlocked[k]).forEach((id) => { st.unlockSeen[k][id] = st.unlockSeen[k][id] || t; }); });
      st.unlockQueue = [];
      st.unlockVersion = VERSION;
      P().save(true);
      return st;
    } finally { busy = false; }
  }

  function openIslandsReal() {
    const st = state();
    return allIslands().filter((a) => a !== 'hub' && st.unlocked.islands[a] && LT.areaShown(a));
  }

  const U = {};
  U.VERSION = VERSION;
  U.GRANT_WITH = GRANT_WITH;
  U.GRANT_CHAPTER = GRANT_CHAPTER;

  /** Alles frei? (Elternschalter oder Testmodus-Standard; &unlock=real = echtes Modell) */
  U.all = function () {
    if (TEST && !REAL) return true;
    return !!settings().unlockAll;
  };
  /** Zwei-Tipp-Vorschau an? (Standard an; Testmodus aus, &preview=1 an) */
  U.preview = function () {
    if (TEST) return PREVIEW;
    return settings().previewTap !== false;
  };

  U.isGameOpen = function (id) {
    if (!LT.games[id]) return false;
    if (!LT.gameShown(id)) return false; // Bereichsfilter „stages“: für diese Lernstufe ausgeblendet (nicht gesperrt)
    if (U.all()) return true;
    return !!ensure().unlocked.games[id];
  };
  U.isIslandOpen = function (areaId) {
    if (areaId === 'hub') return true;
    if (!LT.areaById(areaId) || !LT.areaShown(areaId)) return false;
    if (U.all()) return true;
    return !!ensure().unlocked.islands[areaId];
  };
  /** Freie Spiele in Reise-Reihenfolge (optional nur einer Insel). */
  U.openGames = function (areaId) {
    ensure();
    const list = allGames().filter((id) => (!areaId || areaOf(id) === areaId) && U.isGameOpen(id));
    return byOrder(list);
  };
  /** Offene Inseln (ohne Flos Insel) in Karten-Reihenfolge. */
  U.openIslands = function () {
    if (U.all()) return allIslands().filter((a) => a !== 'hub' && LT.areaShown(a));
    ensure();
    return openIslandsReal();
  };
  /** U3: die eine Nebelinsel (oder null). */
  U.fogIsland = function () {
    if (U.all() || rank() >= 2) return null; // Klasse 4: kein Reise-Pfad, keine Nebelinsel
    const st = ensure();
    const r = R();
    const school = r.schoolUnlocked ? r.schoolUnlocked() : false;
    const jid = school ? 'schule' : 'reise';
    const { sum, list } = stations(jid);
    let from = 0;
    if (sum.chapter) {
      from = list.findIndex((s) => s.chapter === sum.chapter.id && s.state !== 'done');
      if (from < 0) from = list.findIndex((s) => s.chapter === sum.chapter.id);
    } else if (!school) {
      return null; // Teil 1 fertig, Teil 2 noch nicht frei
    } else {
      from = list.length;
    }
    for (let i = Math.max(0, from); i < list.length; i++) {
      const s = list[i];
      if (s.state === 'done' || st.unlocked.games[s.game]) continue;
      const a = areaOf(s.game);
      if (!a || st.unlocked.islands[a]) continue;
      if (jid === 'reise' && !isKita(a)) continue;
      return a;
    }
    return null;
  };
  U.islandState = function (areaId) {
    if (areaId !== 'hub' && !LT.areaShown(areaId)) return 'hidden'; // Lernstufe: ausgeblendet
    if (U.isIslandOpen(areaId)) return 'open';
    return U.fogIsland() === areaId ? 'fog' : 'hidden';
  };
  /** Frei, aber noch nicht vorgestellt (Karte ✨, Insel noch nicht gefeiert). */
  U.isNew = function (kind, id) {
    const st = ensure();
    const b = bucket(kind);
    const key = b === 'flags' ? kind : id;
    return !!st.unlocked[b][key] && !st.unlockSeen[b][key];
  };
  U.markSeen = function (kind, id) {
    const st = ensure();
    const b = bucket(kind);
    const key = b === 'flags' ? kind : id;
    if (st.unlockSeen[b][key]) return;
    st.unlockSeen[b][key] = now();
    // eine schon vorgestellte Insel braucht keine Feier mehr
    if (b !== 'games') st.unlockQueue = st.unlockQueue.filter((q) => !(q.kind === kind && q.id === id));
    P().save();
  };
  U.queue = function () {
    return ensure().unlockQueue.map((q) => Object.assign({}, q));
  };
  /**
   * Nächsten Eintrag entnehmen und als gesehen markieren. Ausnahme 'game': Die Karte gilt
   * erst als gesehen, wenn sie auf der Insel erscheint (dort hüpft sie mit ✨, Konzept 2.4).
   */
  U.shift = function () {
    const st = ensure();
    const q = st.unlockQueue.shift() || null;
    if (q) {
      if (q.kind !== 'game') {
        const b = bucket(q.kind);
        const key = b === 'flags' ? q.kind : q.id;
        if (st.unlocked[b][key]) st.unlockSeen[b][key] = st.unlockSeen[b][key] || now();
      }
      P().save();
    }
    return q ? Object.assign({}, q) : null;
  };

  /**
   * Neu berechnen. Neues wird in profile.unlocked eingetragen, als Feier in die
   * Warteschlange gelegt und mit 'lt:unlock' gemeldet. Idempotent.
   * Bei unlockAll (bzw. im Testmodus-Standard) wird still mitgeschrieben und als gesehen
   * markiert – es gibt nichts zu feiern, weil ohnehin alles sichtbar ist.
   * Rückgabe: { games: [neu], islands: [neu], items: [neue Einträge] }
   */
  U.refresh = function () {
    const out = { games: [], islands: [], items: [] };
    if (!R() || !R().summary || !LT.areas) return out;
    const st = ensure();
    const silent = U.all();
    const t = now();
    const pendingIslands = new Set(st.unlockQueue.filter((q) => q.kind === 'island').map((q) => q.id));
    const before = new Set(Object.keys(st.unlocked.islands));
    const advBefore = openIslandsReal().length >= 3;
    const stageNow = rank() >= 1 && !st.unlocked.flags.stage;
    const quiet = silent || rank() >= 2; // Klasse 4: nichts feiern (keine Kleinkind-Feier „Teil eins offen“), alles gilt sofort als gesehen
    const fresh = byOrder(Array.from(computeGames()).filter((id) => !st.unlocked.games[id]));
    fresh.forEach((id) => {
      st.unlocked.games[id] = t;
      out.games.push(id);
      const a = areaOf(id);
      if (a && !st.unlocked.islands[a]) { st.unlocked.islands[a] = t; out.islands.push(a); }
    });
    const push = (item) => {
      if (st.unlockQueue.some((q) => q.kind === item.kind && q.id === item.id)) return;
      st.unlockQueue.push(item);
      out.items.push(Object.assign({}, item));
    };
    const seen = (kind, id) => { const b = bucket(kind); const key = b === 'flags' ? kind : id; st.unlockSeen[b][key] = st.unlockSeen[b][key] || t; };

    if (stageNow) {
      // U5: Sammelfeier statt vieler Einzelfeiern – alles dadurch Neue gilt als vorgestellt
      st.unlocked.flags.stage = t;
      if (!quiet) push({ kind: 'stage', id: 'klasse1', islands: out.islands.slice(), games: out.games.slice() });
      out.games.forEach((id) => seen('game', id));
      out.islands.forEach((id) => seen('island', id));
      seen('stage');
    } else if (quiet) {
      out.games.forEach((id) => seen('game', id));
      out.islands.forEach((id) => seen('island', id));
    } else {
      out.islands.forEach((id) => push({ kind: 'island', id }));
      out.games.forEach((id) => {
        const a = areaOf(id);
        // Spiele einer gerade auftauchenden Insel feiert die Insel mit (Karte hüpft dort mit ✨)
        if (a && (out.islands.includes(a) || pendingIslands.has(a) || !before.has(a))) return;
        push({ kind: 'game', id });
      });
    }
    // Tagesabenteuer (ab 3 offenen Inseln) und Teil 2 (für die Vorschul-Stufe nach Teil 1)
    if (!st.unlocked.flags.adventure && openIslandsReal().length >= 3) {
      st.unlocked.flags.adventure = t;
      if (quiet || advBefore) seen('adventure'); else push({ kind: 'adventure', id: 'adventure' });
    }
    if (!st.unlocked.flags.part2 && R().part1Done && R().part1Done()) {
      st.unlocked.flags.part2 = t;
      if (quiet || rank() >= 1) seen('part2'); else push({ kind: 'part2', id: 'schule' });
    }
    if (out.games.length || out.islands.length || out.items.length || stageNow) {
      P().save(true);
      try { window.dispatchEvent(new CustomEvent('lt:unlock', { detail: { games: out.games.slice(), islands: out.islands.slice(), items: out.items.slice() } })); } catch (e) { /* alte Browser */ }
    }
    return out;
  };

  /**
   * 2.5 Stufen-Deckel im freien Spiel – nur Spiralspiele (mehrere Reise-Stufen):
   * min(levels, max(maxLevelReached, höchste geschaffte Reise-Stufe + 1)). Sonst levels.
   */
  let spiralCache = null;
  function spiral() {
    if (spiralCache && spiralCache.n === allGames().length) return spiralCache.map;
    const map = {};
    JIDS.forEach((jid) => R().summary(jid).chapters.forEach((c) => c.stations.forEach((s) => {
      if (s.kind === 'film') return;
      (map[s.game] = map[s.game] || new Set()).add(s.level);
    })));
    Object.keys(map).forEach((g) => { if (map[g].size < 2) delete map[g]; });
    spiralCache = { n: allGames().length, map };
    return map;
  }
  U.spiralGames = () => Object.keys(spiral());
  U.levelCap = function (id) {
    const def = LT.games[id];
    const levels = (def && def.levels) || 1;
    if (U.all() || !spiral()[id]) return levels;
    const rec = (prof().games || {})[id];
    const reached = (rec && (rec.maxLevelReached || rec.level)) || 1;
    const done = R().doneLevels ? R().doneLevels(id) : [];
    const top = done.length ? Math.max.apply(null, done) : 0;
    return Math.max(1, Math.min(levels, Math.max(reached, top + 1)));
  };

  /**
   * Buchstaben aus bestandenen Reise-Stationen mit Paket (params.letters), in Lehrgangs-
   * Reihenfolge – für buchstaben/anlaut/erstes-lesen im freien Spiel (ctx.params.letters
   * erwartet eine Zeichenkette: learnedLetters().join('')). null: noch kein Paket bzw. unlockAll.
   */
  U.learnedLetters = function () {
    if (U.all()) return null;
    const seenL = [];
    JIDS.forEach((jid) => R().summary(jid).chapters.forEach((c) => c.stations.forEach((s) => {
      const L = s.params && s.params.letters;
      // nur BESTANDENE Stationen (nicht 'tries' = unter 60 % nur durchgespielt)
      if (!L || s.state !== 'done' || s.passed === false) return;
      Array.from(String(L).toUpperCase()).forEach((ch) => { if (/[A-ZÄÖÜ]/.test(ch) && !seenL.includes(ch)) seenL.push(ch); });
    })));
    return seenL.length ? seenL : null;
  };

  U.adventureVisible = () => U.openIslands().length >= 3;

  /** Für den Elternbereich: „17 von 80 Spielen, 7 von 11 Inseln“. */
  U.stats = function () {
    const games = allGames().filter((id) => LT.gameShown(id)); // nur, was die Lernstufe zeigt
    const isl = allIslands().filter((a) => a !== 'hub' && LT.areaShown(a));
    return {
      games: games.filter((id) => U.isGameOpen(id)).length,
      gamesTotal: games.length,
      islands: isl.filter((a) => U.isIslandOpen(a)).length,
      islandsTotal: isl.length,
    };
  };
  /**
   * Beim Laden (LT.progress.load ruft das auf): Migration sicherstellen und danach einmal
   * neu berechnen – falls der Reise-Stand gespeichert wurde, die Freischaltung aber nicht
   * (Abbruch zwischen beiden Speichervorgängen, Import nur des Reise-Speichers). Idempotent;
   * keine Feier-Flut, weil Bekanntes (und alles Migrierte) schon in unlocked steht.
   */
  U.ensure = function () { ensure(); U.refresh(); };
  /**
   * Neues Kind startet gleich in Klasse 1 (Alter ab 7, Startvoreinstellung): alles Freigeschaltete still als „gesehen“ und
   * ohne Feier eintragen – wie die einmalige Migration (ensure). Nur für einen Spielstand, der noch nichts gespielt hat.
   */
  U.settleSilently = function () {
    const p = prof();
    p.unlockVersion = null;
    p.unlockQueue = [];
    ensure();
    U.refresh();
  };
  /** Regel-Ergebnis ohne Speichern (für Tests und Elternbereich). */
  U.computeGames = () => byOrder(Array.from(computeGames()));

  LT.unlock = U;
})();
