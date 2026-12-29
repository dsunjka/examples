/* ==========================================================================
   LT.k4s – Sammeln und Ziele für die Lernstufe „klasse4“ (Rang ≥ 2).

   Alles liegt in profile.k4 (kein neuer LT.store-Schlüssel) und wird von LT.merge.k4 zusammengeführt (Gesetze: idempotent, vertauschbar,
   assoziativ – tests/suites/klasse4.js): Gewonnenes geht beim Zusammenführen zweier Geräte nie verloren und zählt nie doppelt.

     k4.cards  { Karte: Anzahl }            Forscher-Album (42 Karten, js/games/klasse4/karten-daten.js); Anzahl − 1 = Doppelte
     k4.pk     { e: {Paket: ms}, o: {Paket: [Karten]} }   verdiente / geöffnete Kartenpakete (Paket-Ids sind aus Anlass + Datum bestimmt)
     k4.sh/ss  { Schreiber: n }             Glanzpunkte ✨ verdient / ausgegeben (Doppelte werden zu Glanzpunkten; 20 ✨ = ein Sticker)
     k4.gr     { Schreiber: n }             gute Runden (alle 4 gibt es ein Kartenpaket)
     k4.bd     { Abzeichen: Datum }         Abzeichen mit Schwellen aus dem Spielstand
     k4.rec    { Schlüssel: { v, d } }      persönliche Bestleistungen („Du gegen dich“)
     k4.cnt    { lr, pr, rv, mm, md, pl, cr }  Zähler (Lernrunden, fehlerfreie Runden, Auffrischer, Missionen, volle Tage, Spiel-/Kreativrunden)
     k4.act    [Tage]                        Tage mit Lernen (für den Lernstreifen, ein freier Tag dazwischen ist erlaubt)
     k4.days   { Tag: { Schreiber: { l, p, n, a: {Bereich: s}, kt: {Art: s} } } }  Lernrunden, Spielmarken, Aufgaben, Zeit je Bereich und Art (letzte 21 Tage)
     k4.ms     { Tag: { defs, p, ok, rw, sk } }  Tagesmissionen (drei je Tag, deterministisch aus Datum + Kind)

   Ohne Druck: keine Strafen, keine Verlust-Serien (der Lernstreifen verzeiht einen Ausfalltag, Abzeichen und Karten bleiben für immer),
   Rekorde heißen „Du gegen dich“. Nichts hier läuft für Kinder der Vorschule/Klasse 1 (S.active() = Rang ≥ 2).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = (LT.k4 = LT.k4 || {});
  const S = (LT.k4s = {});

  /* ---------------- Einstellungen der Belohnungen (eine Stelle) ---------------- */
  S.CFG = {
    PACK_SIZE: 3, // Karten je Paket
    GOOD_SCORE: 0.75, // „gute Runde“: mindestens drei Viertel auf Anhieb
    GOOD_PER_PACK: 4, // jede vierte gute Runde ein Kartenpaket
    BADGES_PER_PACK: 2, // jedes zweite Abzeichen ein Kartenpaket
    SHINE_PER_STICKER: 20, // ✨ gegen einen Sticker
    MISSION_SHINE: { a: 2, b: 3, c: 3 }, // ✨ je erfüllter Mission
    PICK_FRESH: 0.6, // Wahrscheinlichkeit, bei der Ziehung eine noch fehlende Karte zu bevorzugen
    KEEP_DAYS: 21, KEEP_MISSION_DAYS: 14, KEEP_ACT: 120,
  };

  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const num = (x) => { const v = Number(x); return isFinite(v) ? v : 0; };
  const today = () => (LT.config && LT.config.test && S.dayOverride) || U.today();
  S.day = today; // Tests dürfen S.dayOverride = 'JJJJ-MM-TT' setzen (nur im Testmodus)
  S.active = () => { try { return LT.progress.stageRank() >= 2; } catch (e) { return false; } };
  const writer = () => { try { return LT.progress.tabId(); } catch (e) { return 'x.0'; } };
  const pkey = () => { try { return String(LT.store.profile()); } catch (e) { return 'p'; } };
  const dayNum = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d)); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : NaN; };
  S.dayNum = dayNum;
  /** Tag + n Tage als 'JJJJ-MM-TT'. */
  S.addDays = (d, n) => new Date((dayNum(d) + n) * 864e5 + 12 * 3600e3).toISOString().slice(0, 10);

  /* ---------------- Zufall mit Startwert (kein Math.random) ---------------- */
  function hash32(str) {
    let h = 2166136261 >>> 0;
    const s = String(str);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  S.hash32 = hash32;
  S.rng = (seed) => mulberry32(hash32(seed));

  /* ---------------- Zustand (profile.k4) ---------------- */
  /** Wurzel; legt sie an (mit Fertigkeiten-Gerüst). */
  function root() {
    const p = LT.progress.profile;
    if (!isObj(p.k4)) p.k4 = { v: 1, skills: {} };
    if (!isObj(p.k4.skills)) p.k4.skills = {};
    return p.k4;
  }
  /** Lesen ohne Anlegen. */
  const peek = () => { const p = LT.progress.profile; return isObj(p.k4) ? p.k4 : {}; };
  const sub = (k, key) => { if (!isObj(k[key])) k[key] = {}; return k[key]; };
  const save = () => { try { LT.progress.save(true); } catch (e) { /* egal */ } };
  const sum = (o) => (isObj(o) ? Object.keys(o).reduce((s, k) => s + Math.max(0, num(o[k])), 0) : 0);

  /* Meldungen für das Rundenende / die Weltkarte (ruhig, gesammelt) */
  S.msgs = [];
  /** uniq: gleiche Meldung nur einmal (die letzte gilt) – ein Rekord, der mehrmals in einer Runde steigt, steht einmal da. */
  const say = (kind, icon, text, uniq) => {
    const m = uniq ? S.msgs.find((x) => x.uniq === uniq) : null;
    if (m) { m.text = text; return; }
    S.msgs.push({ kind, icon, text, uniq });
  };
  /** Gleichartige Meldungen zählen zusammen („2 Missionen geschafft! +5 ✨“): eine Zeile statt vieler. */
  const tally = (uniq, kind, icon, add, text) => {
    let m = S.msgs.find((x) => x.uniq === uniq);
    if (!m) { m = { kind, icon, uniq, n: 0, v: 0, names: [] }; S.msgs.push(m); }
    m.n++;
    m.v += add.v || 0;
    if (add.name) m.names.push(add.name);
    m.text = text(m);
  };
  S.takeMsgs = () => S.msgs.splice(0);

  /* ============================== Karten und Pakete ============================== */
  const D = () => K.cardData;
  const cards = (S.cards = {});
  cards.all = () => D().CARDS;
  cards.owned = () => { const c = peek().cards; return isObj(c) ? c : {}; };
  cards.count = () => { const o = cards.owned(); return D().CARDS.filter((c) => num(o[c.id]) >= 1).length; };
  cards.total = () => D().CARDS.length;
  cards.copies = (id) => Math.max(0, Math.round(num(cards.owned()[id])));
  cards.byRarity = () => { const o = cards.owned(); const r = {}; Object.keys(D().RARITY).forEach((k) => { r[k] = { have: 0, total: 0 }; }); D().CARDS.forEach((c) => { r[c.r].total++; if (num(o[c.id]) >= 1) r[c.r].have++; }); return r; };
  /** Ungeöffnete Pakete (Ids, in der Reihenfolge ihrer Entstehung). */
  cards.pending = () => {
    const k = peek();
    const e = isObj(k.pk) && isObj(k.pk.e) ? k.pk.e : {}, o = isObj(k.pk) && isObj(k.pk.o) ? k.pk.o : {};
    return Object.keys(e).filter((id) => !Object.prototype.hasOwnProperty.call(o, id)).sort((a, b) => num(e[a]) - num(e[b]) || (a < b ? -1 : 1));
  };
  /** Eine bestimmte Karte als Belohnung ins Album legen (Forscherwelt: js/games/klasse4/forscher4.js). Ist sie schon da, passiert nichts (gleiche Karte nie doppelt aus dieser Quelle). → true, wenn neu. */
  cards.award = function (id, why) {
    const c = D().byId(id);
    if (!c) return false;
    const owned = sub(root(), 'cards');
    if (num(owned[id]) >= 1) return false;
    owned[id] = 1;
    say('card', c.i, why || `Neue Karte: ${c.t}`);
    check();
    save();
    return true;
  };
  /** Ein Paket verdienen. Gleiche Anlass-Id (z. B. 'm:2026-05-01') gibt es nur einmal – auch über zwei Geräte hinweg. */
  cards.grant = function (id, why) {
    const k = root();
    const pk = sub(k, 'pk');
    const e = sub(pk, 'e'), o = isObj(pk.o) ? pk.o : {};
    if (Object.prototype.hasOwnProperty.call(e, id) || Object.prototype.hasOwnProperty.call(o, id)) return false;
    e[id] = Date.now();
    say('pack', '🎁', why || 'Ein Kartenpaket wartet auf dich.');
    save();
    return true;
  };
  /** Die Ziehung eines Pakets: bestimmt aus Kind + Paket-Id (+ was schon im Album ist), ohne Math.random. Zeigt die Seltenheit zuerst: g 70 %, s 25 %, e 5 %. */
  cards.draw = function (packId, owned = cards.owned(), key = pkey()) {
    const rnd = S.rng(key + '|' + packId);
    const picks = [];
    const R = D().RARITY;
    for (let i = 0; i < S.CFG.PACK_SIZE; i++) {
      const roll = rnd() * 100;
      const r = roll < R.e.weight ? 'e' : roll < R.e.weight + R.s.weight ? 's' : 'g';
      const pool = D().CARDS.filter((c) => c.r === r && picks.indexOf(c.id) < 0 && !/^f\d+$/.test(c.id)); // die Forscherkarten gibt es nur im Forscher-Labor (cards.award), nicht aus Paketen
      const fresh = pool.filter((c) => !(num(owned[c.id]) >= 1));
      const from = fresh.length && rnd() < S.CFG.PICK_FRESH ? fresh : pool;
      picks.push(from[Math.floor(rnd() * from.length)].id);
    }
    return picks;
  };
  /**
   * Paket öffnen: die Karten kommen SOFORT ins Album (auch wenn das Kind das Fenster früher schließt). Ist es schon geöffnet, gibt es
   * dasselbe Ergebnis ohne Änderung. → { id, cards: [{ id, isNew, dupe, shine }], shine }
   */
  cards.open = function (packId) {
    const k = root();
    const pk = sub(k, 'pk');
    const e = sub(pk, 'e'), o = sub(pk, 'o');
    if (!Object.prototype.hasOwnProperty.call(e, packId)) return null;
    if (Array.isArray(o[packId])) return { id: packId, again: true, cards: o[packId].map((id) => ({ id, isNew: false, dupe: false, shine: 0 })), shine: 0 };
    const owned = sub(k, 'cards');
    const ids = cards.draw(packId, owned);
    let shine = 0;
    const out = ids.map((id) => {
      const had = num(owned[id]) >= 1;
      const c = D().byId(id);
      const s = had ? D().RARITY[c.r].shine : 0;
      owned[id] = Math.max(0, Math.round(num(owned[id]))) + 1;
      shine += s;
      return { id, isNew: !had, dupe: had, shine: s };
    });
    o[packId] = ids.slice().sort();
    if (shine) shine_.add(shine);
    check();
    save();
    try { LT.progress.flushMirror(); } catch (er) { /* egal */ }
    return { id: packId, cards: out, shine };
  };

  /* ============================== Glanzpunkte ============================== */
  const shine_ = (S.shine = {});
  shine_.earned = () => sum(peek().sh);
  shine_.spent = () => sum(peek().ss);
  /** Guthaben (nie unter 0, auch wenn zwei Geräte dasselbe ausgegeben haben). */
  shine_.balance = () => Math.max(0, shine_.earned() - shine_.spent());
  shine_.add = function (n) {
    n = Math.max(0, Math.round(num(n)));
    if (!n) return;
    const sh = sub(root(), 'sh'), w = writer();
    sh[w] = Math.max(0, num(sh[w])) + n;
    save();
  };
  /** 20 ✨ gegen einen Bonus-Sticker (der Sticker-Zähler des Kindes wächst, nichts geht verloren). → Liste neuer Sticker oder null. */
  /** Ist im Sticker-Album der Stufe noch ein Sticker frei? (Bei komplettem Album gibt es nichts zu tauschen – dann werden auch keine Glanzpunkte abgebucht.) */
  shine_.albumOpen = function () {
    try {
      const cat = LT.stickersFor().map((x) => x.id);
      const have = new Set(LT.progress.profile.stickers || []);
      return cat.some((id) => !have.has(id));
    } catch (e) { return true; }
  };
  shine_.canTrade = () => shine_.balance() >= S.CFG.SHINE_PER_STICKER && shine_.albumOpen();
  shine_.trade = function () {
    const cost = S.CFG.SHINE_PER_STICKER;
    if (shine_.balance() < cost || !shine_.albumOpen()) return null;
    const ss = sub(root(), 'ss'), w = writer();
    ss[w] = Math.max(0, num(ss[w])) + cost;
    let fresh = [];
    LT.progress.batch(() => { fresh = LT.progress.giveBonusSticker(); save(); });
    check();
    return fresh;
  };

  /* ============================== Zähler, Tage, Zeit ============================== */
  const cnt = (S.cnt = (key) => Math.max(0, Math.round(num((peek().cnt || {})[key]))));
  const bump = (key, n = 1) => { const c = sub(root(), 'cnt'); c[key] = Math.max(0, num(c[key])) + n; };
  const goodRounds = () => sum(peek().gr);

  /** Eintrag des heutigen Tages für diesen Tab (wird angelegt). */
  function dayRec(day) {
    const days = sub(root(), 'days');
    const d = isObj(days[day]) ? days[day] : (days[day] = {});
    const w = writer();
    const r = isObj(d[w]) ? d[w] : (d[w] = {});
    ['l', 'p', 'n'].forEach((f) => { if (!isFinite(Number(r[f]))) r[f] = 0; });
    if (!isObj(r.a)) r.a = {};
    if (!isObj(r.kt)) r.kt = {};
    const ks = Object.keys(days).sort();
    while (ks.length > S.CFG.KEEP_DAYS) delete days[ks.shift()];
    return r;
  }
  /** Zahlen eines Tages über alle Schreiber: { l, p, a: {Bereich: s}, kt: {Art: s} }. */
  S.dayStats = function (day = today()) {
    const days = peek().days;
    const out = { l: 0, p: 0, a: {}, kt: {} };
    const d = isObj(days) && isObj(days[day]) ? days[day] : {};
    Object.keys(d).forEach((w) => {
      const r = d[w];
      if (!isObj(r)) return;
      out.l += Math.max(0, Math.round(num(r.l)));
      out.p += Math.max(0, Math.round(num(r.p)));
      ['a', 'kt'].forEach((f) => { if (isObj(r[f])) Object.keys(r[f]).forEach((x) => { out[f][x] = (out[f][x] || 0) + Math.max(0, num(r[f][x])); }); });
    });
    return out;
  };
  /** Lernzeit der letzten 7 Tage (ältester zuerst): [{ day, label, a, kt, total }]. */
  S.week = function (endDay = today()) {
    const out = [];
    const n = dayNum(endDay);
    for (let i = 6; i >= 0; i--) {
      const dt = new Date((n - i) * 864e5 + 12 * 3600e3);
      const day = dt.toISOString().slice(0, 10);
      const st = S.dayStats(day);
      out.push({ day, label: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][dt.getUTCDay()], a: st.a, kt: st.kt, total: Object.keys(st.a).reduce((s, k) => s + st.a[k], 0) });
    }
    return out;
  };

  /* Zeit je Bereich und Art: jede Sekunde im Spiel zählt im Speicher, alle 10 Sekunden (und beim Verlassen) kommt sie in profile.k4.days. */
  let pend = { a: {}, kt: {}, n: 0 };
  S.kindOf = (def) => (def && (def.kind === 'spiel' || def.kind === 'kreativ') ? def.kind : 'lern');
  const KT = { lern: 'l', spiel: 's', kreativ: 'k' };
  S.tick = function () {
    if (!S.active()) return;
    const cur = LT.engine && LT.engine.current;
    if (!cur || !cur.def || cur.aborted) return;
    const area = cur.def.area || '?';
    pend.a[area] = (pend.a[area] || 0) + 1;
    const kt = KT[S.kindOf(cur.def)];
    pend.kt[kt] = (pend.kt[kt] || 0) + 1;
    if (kt === 'k') checkWindow(cur.def);
    if (++pend.n >= 10) S.flushTime();
  };
  /** Kinderwechsel: Zähler im Speicher gehören dem bisherigen Kind (vorher S.flushTime()). */
  S.neuesKind = function () { pend = { a: {}, kt: {}, n: 0 }; run = 0; windowHint = false; S.allowOnce = false; };
  S.flushTime = function () {
    if (!pend.n) return;
    const p = pend;
    pend = { a: {}, kt: {}, n: 0 };
    if (!S.active()) return;
    const r = dayRec(today());
    Object.keys(p.a).forEach((k) => { r.a[k] = num(r.a[k]) + p.a[k]; });
    Object.keys(p.kt).forEach((k) => { r.kt[k] = num(r.kt[k]) + p.kt[k]; });
    try { LT.progress.save(); } catch (e) { /* egal */ }
  };

  /* Lerntage und Lernstreifen: ein freier Tag dazwischen ist erlaubt (Schonfrist), zwei in Folge beenden ihn still – ohne Hinweis, ohne Verlust. */
  const act = (S.act = {});
  act.list = () => { const a = peek().act; return Array.isArray(a) ? a.filter((d) => isFinite(dayNum(d))) : []; };
  act.mark = function (day = today()) {
    const k = root();
    if (!Array.isArray(k.act)) k.act = [];
    if (k.act.indexOf(day) >= 0) return false;
    k.act.push(day);
    k.act = Array.from(new Set(k.act)).sort().slice(-S.CFG.KEEP_ACT);
    return true;
  };
  /** { cur, best }: Tage mit Lernen in der laufenden / der längsten Reihe, Lücken von höchstens einem Tag zählen nicht als Unterbrechung. */
  S.streak = function (day = today()) {
    const ds = Array.from(new Set(act.list())).sort();
    let best = 0, run = 0, prev = NaN;
    ds.forEach((d) => { const n = dayNum(d); run = isFinite(prev) && n - prev <= 2 ? run + 1 : 1; prev = n; best = Math.max(best, run); });
    const cur = ds.length && dayNum(day) - prev <= 2 ? run : 0;
    return { cur, best };
  };

  /* ============================== Rekorde („Du gegen dich“) ============================== */
  const rec = (S.rec = {});
  rec.all = () => { const r = peek().rec; return isObj(r) ? r : {}; };
  rec.get = (key) => { const r = rec.all()[key]; return isObj(r) ? { v: num(r.v), d: String(r.d || '') } : null; };
  /** Wert melden; nur ein höherer Wert ersetzt (bei Gleichstand bleibt das frühere Datum). → { improved, first, prev }. Meldet „Neuer Rekord!“ nur ab dem zweiten Wert. */
  rec.offer = function (key, v, label, day = today()) {
    v = num(v);
    if (!(v > 0)) return { improved: false, first: false, prev: null };
    const prev = rec.get(key);
    if (prev && v <= prev.v) return { improved: false, first: false, prev };
    sub(root(), 'rec')[key] = { v, d: day };
    if (prev && label) {
      const m = S.msgs.find((x) => x.uniq === 'rec:' + key);
      const before = m ? m.prev : prev.v; // „Vorher“ = der Stand vor dieser Runde, nicht vor dem letzten Schritt
      say('record', '🏅', `Neuer Rekord: ${label} – ${v} (vorher ${before})`, 'rec:' + key);
      S.msgs.find((x) => x.uniq === 'rec:' + key).prev = before;
    }
    return { improved: true, first: !prev, prev };
  };

  /* ============================== Abzeichen ============================== */
  const badges = (S.badges = {});
  const skillRows = () => { const s = peek().skills; return isObj(s) ? Object.keys(s).map((k) => s[k]).filter(isObj) : []; };
  const dojoPlayed = () => {
    const sk = peek().skills;
    const ids = K.dojo && K.dojo.ids ? K.dojo.ids : Object.keys(isObj(sk) ? sk : {});
    return ids.filter((id) => isObj(sk) && isObj(sk[id]) && num(sk[id].n) >= 5).length;
  };
  /** Wie viele Fertigkeiten einer Fertigkeitenliste (z. B. des Zahlen-Zeppelins) mindestens 5 Aufgaben haben. */
  const playedOf = (ids) => { const sk = peek().skills; return ids.filter((id) => isObj(sk) && isObj(sk[id]) && num(sk[id].n) >= 5).length; };
  /** Alle Fertigkeiten eines Spiels (gemeldet mit K.registerSkills) mindestens 5 Aufgaben geübt? */
  const stationDone = (game) => {
    const ids = Object.keys(K.skillMeta || {}).filter((id) => K.skillMeta[id].game === game);
    return ids.length > 0 && playedOf(ids) >= ids.length;
  };
  const facts = () => {
    const rows = skillRows();
    const mx = (r) => Math.max(num(r.mx), num(r.lv));
    // erreichte Stufen zählen, nicht der feste Startwert (Klasse 5: „Rechenstrecke“ und „Silben“ beginnen schon auf Stufe 6)
    const sk = peek().skills, weiter = Object.keys(isObj(sk) ? sk : {}).filter((k) => isObj(sk[k]) && mx(sk[k]) > ((K.FIXED_START || {})[k] || 0)).map((k) => mx(sk[k]));
    const dojoN = K.dojo && K.dojo.ids ? K.dojo.ids.length : 8;
    return {
      ok: rows.reduce((s, r) => s + Math.max(0, num(r.ok)), 0),
      lv: Math.max(0, ...weiter),
      lv8: rows.filter((r) => mx(r) >= 8).length,
      played: dojoPlayed(), // nur die Fertigkeiten des Kopfrechen-Dojos („Allrounder“); Code-Labor-Fertigkeiten zählen hier nicht mit
      dojoN,
      zepPlayed: K.zep && K.zep.ids ? playedOf(K.zep.ids) : 0, // Zahlen-Zeppelin (Abzeichen „Luftschiffer“)
      zepN: K.zep && K.zep.ids ? K.zep.ids.length : 0,
      fehPlayed: K.fehler && K.fehler.ids ? playedOf(K.fehler.ids) : 0, // Fehlerfahnder (Abzeichen „Fehlerfahnder“)
      fehN: K.fehler && K.fehler.ids ? K.fehler.ids.length : 0,
      zeitPlayed: K.zeit && K.zeit.ids ? playedOf(K.zeit.ids) : 0, // Zeitreise der Verben (Abzeichen „Zeitreisender“)
      zeitN: K.zeit && K.zeit.ids ? K.zeit.ids.length : 0,
      foPlayed: K.fo && K.fo.ids ? playedOf(K.fo.ids) : 0, // Forscherwelt (Abzeichen „Forscher-Profi“)
      foN: K.fo && K.fo.ids ? K.fo.ids.length : 0,
      grPlayed: K.gr && K.gr.ids ? playedOf(K.gr.ids) : 0, // Größen-Markt (Abzeichen „Markthändler“)
      grN: K.gr && K.gr.ids ? K.gr.ids.length : 0,
      spPlayed: K.sp && K.sp.ids ? playedOf(K.sp.ids) : 0, // Spaltenrechner (Abzeichen „Rechenmeister“)
      spN: K.sp && K.sp.ids ? K.sp.ids.length : 0,
      brPlayed: K.br && K.br.ids ? playedOf(K.br.ids) : 0, // Bruch-Bäckerei (Abzeichen „Bäckermeister“)
      brN: K.br && K.br.ids ? K.br.ids.length : 0,
      txPlayed: K.tx && K.tx.ids ? playedOf(K.tx.ids) : 0, // Rechen-Reporter (Abzeichen „Reporter“)
      txN: K.tx && K.tx.ids ? K.tx.ids.length : 0,
      knPlayed: K.kn && K.kn.ids ? playedOf(K.kn.ids) : 0, // Knobel-Labor (Abzeichen „Knobel-Profi“)
      knN: K.kn && K.kn.ids ? K.kn.ids.length : 0,
      sgPlayed: K.satz && K.satz.ids ? playedOf(K.satz.ids) : 0, // Satz-Werkstatt (Abzeichen „Satzbaumeister“)
      sgN: K.satz && K.satz.ids ? K.satz.ids.length : 0,
      lsPlayed: K.lese && K.lese.ids ? playedOf(K.lese.ids) : 0, // Lese-Labor (Abzeichen „Leseratte“)
      lsN: K.lese && K.lese.ids ? K.lese.ids.length : 0,
      atPlayed: K.at && K.at.ids ? playedOf(K.at.ids) : 0, // Kartenmeister (Abzeichen „Kartenmeister“)
      atN: K.at && K.at.ids ? K.at.ids.length : 0,
      frPlayed: K.rad && K.rad.ids ? playedOf(K.rad.ids) : 0, // Fahrrad-Profi (Abzeichen „Fahrrad-Profi“)
      frN: K.rad && K.rad.ids ? K.rad.ids.length : 0,
      enPlayed: K.en && K.en.ids ? playedOf(K.en.ids) : 0, // English Corner (Abzeichen „Englisch-Profi“)
      enN: K.en && K.en.ids ? K.en.ids.length : 0,
      series: (rec.get('series') || { v: 0 }).v,
      streak: Math.max(S.streak().best, (rec.get('streak') || { v: 0 }).v),
      cards: cards.count(), epic: cards.byRarity().e.have,
      stickers: Array.isArray(LT.progress.profile.stickers) ? LT.progress.profile.stickers.length : 0,
    };
  };
  /* Fertige Texte im Schreibheft. check() läuft nach jeder Aufgabe jedes Spiels: Gezählt wird nur neu, wenn sich im Heft etwas geändert hat. */
  let heftStand = null;
  function heftFertig() {
    const H = LT.k4 && LT.k4.heft, kind = LT.store.profile ? LT.store.profile() : '';
    if (!H || !H.mappe) return { n: 0, sorten: 0 };
    if (!heftStand || heftStand.kind !== kind) { const f = H.mappe().fertig; heftStand = { kind, n: f.length, sorten: new Set(f.map((t) => t.sorte)).size }; }
    return heftStand;
  }
  const heftNeu = (k) => { if (k === 'texte') heftStand = null; };
  if (LT.store && LT.store.onChange) LT.store.onChange(heftNeu);
  if (LT.store && LT.store.onExternal) LT.store.onExternal(heftNeu);
  /* id (a–z, 0–9, höchstens 12 Zeichen – steht im Kerndokument des Kontos), Symbol, Name, Bedingung (Text für die Eltern und das Kind), Prüfung */
  badges.list = [
    ['start', '🌱', 'Erster Schritt', 'Die erste Lernrunde geschafft.', () => cnt('lr') >= 1],
    ['ok100', '🎯', '100 Treffer', '100 Aufgaben auf Anhieb richtig gelöst.', (f) => f.ok >= 100],
    ['ok500', '🎯', '500 Treffer', '500 Aufgaben auf Anhieb richtig gelöst.', (f) => f.ok >= 500],
    ['ok1500', '🎯', '1500 Treffer', '1500 Aufgaben auf Anhieb richtig gelöst.', (f) => f.ok >= 1500],
    ['lv6', '📈', 'Stufe 6', 'In einer Fertigkeit Stufe 6 erreicht.', (f) => f.lv >= 6],
    ['lv8', '🏔️', 'Höchste Stufe', 'In einer Fertigkeit Stufe 8 erreicht.', (f) => f.lv >= 8],
    ['lv8x4', '🏆', 'Vier Gipfel', 'In vier Fertigkeiten Stufe 8 erreicht.', (f) => f.lv8 >= 4],
    ['allrounder', '🧩', 'Allrounder', 'Alle Fertigkeiten des Kopfrechen-Dojos geübt (je mindestens 5 Aufgaben).', (f) => f.played >= f.dojoN && f.dojoN > 0],
    ['zeppelin', '🎈', 'Luftschiffer', 'Alle fünf Fertigkeiten des Zahlen-Zeppelins geübt (je mindestens 5 Aufgaben).', (f) => f.zepPlayed >= f.zepN && f.zepN > 0],
    ['fahnder', '🕵️', 'Rechtschreib-Detektiv', 'Alle zehn Fertigkeiten des Fehlerfahnders geübt (je mindestens 5 Aufgaben).', (f) => f.fehPlayed >= f.fehN && f.fehN > 0],
    ['zeitreise', '⏳', 'Zeitreisender', 'Alle sechs Fertigkeiten der Zeitreise der Verben geübt (je mindestens 5 Aufgaben).', (f) => f.zeitPlayed >= f.zeitN && f.zeitN > 0],
    ['forscher', '🔬', 'Forscher-Profi', 'Alle vier Einheiten der Forscherwelt geübt (je mindestens 5 Aufgaben).', (f) => f.foPlayed >= f.foN && f.foN > 0],
    ['markt', '🧺', 'Markthändler', 'Alle sechs Fertigkeiten des Größen-Markts geübt (je mindestens 5 Aufgaben).', (f) => f.grPlayed >= f.grN && f.grN > 0],
    ['spalten', '⚙️', 'Rechenmeister', 'Alle sieben Fertigkeiten des Spaltenrechners geübt (je mindestens 5 Aufgaben).', (f) => f.spPlayed >= f.spN && f.spN > 0],
    ['baecker', '🥐', 'Bäckermeister', 'Alle sechs Fertigkeiten der Bruch-Bäckerei geübt (je mindestens 5 Aufgaben).', (f) => f.brPlayed >= f.brN && f.brN > 0],
    ['reporter', '📰', 'Reporter', 'Alle sechs Fertigkeiten des Rechen-Reporters geübt (je mindestens 5 Aufgaben).', (f) => f.txPlayed >= f.txN && f.txN > 0],
    ['knobler', '🧪', 'Knobel-Profi', 'Alle sechs Fertigkeiten des Knobel-Labors geübt (je mindestens 5 Aufgaben).', (f) => f.knPlayed >= f.knN && f.knN > 0],
    ['geometrie', '📐', 'Geometrie-Profi', 'Alle sieben Fertigkeiten der Station „Geometrie“ geübt (je mindestens 5 Aufgaben).', () => stationDone('geometrie')],
    ['satzbau', '🧱', 'Satzbaumeister', 'Alle sieben Fertigkeiten der Satz-Werkstatt geübt (je mindestens 5 Aufgaben).', (f) => f.sgPlayed >= f.sgN && f.sgN > 0],
    ['woerter4', '🗃️', 'Wort-Experte', 'Alle sechs Fertigkeiten der Station „Wortarten und Fälle“ geübt (je mindestens 5 Aufgaben).', () => stationDone('k4-wort')],
    ['schmied', '⚒️', 'Satz-Schmied', 'Alle sechs Fertigkeiten der Schreib-Schmiede geübt (je mindestens 5 Aufgaben).', () => stationDone('schreib-schmiede')],
    ['autor', '🪶', 'Erster eigener Text', 'Einen eigenen Text im Schreibheft fertig geschrieben.', () => heftFertig().n >= 1],
    ['textsorten', '🗞️', 'Vier Textsorten', 'Eine Erzählung, einen Bericht, eine Beschreibung oder Anleitung und einen Brief fertig geschrieben.', () => heftFertig().sorten >= 4],
    ['leseratte', '📖', 'Leseratte', 'Alle sieben Fertigkeiten des Lese-Labors geübt (je mindestens 5 Aufgaben).', (f) => f.lsPlayed >= f.lsN && f.lsN > 0],
    ['atlas', '🗺️', 'Kartenmeister', 'Alle fünf Fertigkeiten des Kartenmeisters geübt (je mindestens 5 Aufgaben).', (f) => f.atPlayed >= f.atN && f.atN > 0],
    ['radprofi', '🚲', 'Fahrrad-Profi', 'Alle sechs Fertigkeiten des Fahrrad-Profis geübt (je mindestens 5 Aufgaben).', (f) => f.frPlayed >= f.frN && f.frN > 0],
    ['englisch', '💬', 'Englisch-Profi', 'Alle sechs Fertigkeiten der English Corner geübt (je mindestens 5 Aufgaben).', (f) => f.enPlayed >= f.enN && f.enN > 0],
    ['run10', '🔥', 'Serie 10', '10 Aufgaben hintereinander auf Anhieb richtig.', (f) => f.series >= 10],
    ['run20', '🔥', 'Serie 20', '20 Aufgaben hintereinander auf Anhieb richtig.', (f) => f.series >= 20],
    ['run40', '🔥', 'Serie 40', '40 Aufgaben hintereinander auf Anhieb richtig.', (f) => f.series >= 40],
    ['perfekt1', '💎', 'Fehlerfrei', 'Eine ganze Runde ohne einen Fehler.', () => cnt('pr') >= 1],
    ['perfekt10', '💎', 'Zehnmal fehlerfrei', 'Zehn Runden ohne einen Fehler.', () => cnt('pr') >= 10],
    ['runden10', '🔁', '10 Runden', 'Zehn Lernrunden gespielt.', () => cnt('lr') >= 10],
    ['runden100', '🔁', '100 Runden', 'Hundert Lernrunden gespielt.', () => cnt('lr') >= 100],
    ['tage3', '📅', '3 Tage dabei', 'Lernstreifen von 3 Lerntagen (zwischen zwei Lerntagen darf ein Tag frei sein).', (f) => f.streak >= 3],
    ['tage7', '📅', '7 Tage dabei', 'Lernstreifen von 7 Lerntagen (zwischen zwei Lerntagen darf ein Tag frei sein).', (f) => f.streak >= 7],
    ['tage30', '📅', '30 Tage dabei', 'Lernstreifen von 30 Lerntagen (zwischen zwei Lerntagen darf ein Tag frei sein).', (f) => f.streak >= 30],
    ['auffr5', '🔄', 'Auffrischer', '5 Wiederholungsaufgaben von früheren Fehlern gelöst.', () => cnt('rv') >= 5],
    ['auffr30', '🔄', 'Dranbleiber', '30 Wiederholungsaufgaben von früheren Fehlern gelöst.', () => cnt('rv') >= 30],
    ['mission1', '☀️', 'Erste Mission', 'Eine Tagesmission erfüllt.', () => cnt('mm') >= 1],
    ['mission25', '☀️', '25 Missionen', '25 Tagesmissionen erfüllt.', () => cnt('mm') >= 25],
    ['tagesheld', '🌟', 'Volle Tage', 'An 5 Tagen alle drei Tagesmissionen erfüllt.', () => cnt('md') >= 5],
    ['karten10', '🃏', '10 Karten', '10 verschiedene Karten im Forscher-Album.', (f) => f.cards >= 10],
    ['karten25', '🃏', '25 Karten', '25 verschiedene Karten im Forscher-Album.', (f) => f.cards >= 25],
    ['kartenalle', '📚', 'Album komplett', 'Alle Karten des Forscher-Albums gesammelt.', (f) => f.cards >= cards.total()],
    ['episch1', '💜', 'Epische Karte', 'Die erste epische Karte gefunden.', (f) => f.epic >= 1],
    ['sticker25', '📒', '25 Sticker', '25 Sticker im Sticker-Album.', (f) => f.stickers >= 25],
  ].map(([id, icon, title, desc, test]) => ({ id, icon, title, desc, test }));
  /* Abzeichen ab Klasse 5: eigene Liste, damit sich für Klasse 4 nichts ändert (angezeigt ab Klasse 5 oder wenn geschafft) */
  badges.k5 = [
    ['m5zahlen', '🔭', 'Zahlenforscher', 'Alle Fertigkeiten der Station „Zahlen und Zahlenstrahl“ geübt (je mindestens 5 Aufgaben).', () => stationDone('m5-zahlen')],
    ['m5strich', '➕', 'Plus-Minus-Profi', 'Alle Fertigkeiten der Station „Plus und Minus“ geübt (je mindestens 5 Aufgaben).', () => stationDone('m5-strich')],
    ['m5groessen', '⚖️', 'Größen-Profi', 'Alle Fertigkeiten des Größen-Markts 5 geübt (je mindestens 5 Aufgaben).', () => stationDone('m5-groessen')],
    ['d5wort', '🧺', 'Wortarten-Kenner', 'Alle Fertigkeiten des Wortarten-Sortierers geübt (je mindestens 5 Aufgaben).', () => stationDone('d5-wort')],
    ['d5satz', '✂️', 'Satzglied-Profi', 'Alle Fertigkeiten der Satzglied-Werkstatt geübt (je mindestens 5 Aufgaben).', () => stationDone('d5-satz')],
    ['d5recht', '🔍', 'Rechtschreib-Profi', 'Alle Fertigkeiten des Rechtschreib-Detektivs 5 geübt (je mindestens 5 Aufgaben).', () => stationDone('d5-recht')],
    ['d5zeichen', '✒️', 'Komma-Meister', 'Alle Fertigkeiten des Zeichen-Setzers geübt (je mindestens 5 Aufgaben).', () => stationDone('d5-zeichen')],
    ['e5words', '📇', 'Wörter-Sammler', 'Alle Fertigkeiten der Station „Words“ geübt (je mindestens 5 Aufgaben).', () => stationDone('e5-words')],
    ['e5grammar', '🔧', 'Grammatik-Mechaniker', 'Alle Fertigkeiten des Grammar Workshop geübt (je mindestens 5 Aufgaben).', () => stationDone('e5-grammar')],
    ['e5time', '🕰️', 'Zeitmaschinist', 'Alle Fertigkeiten der Time Machine 5 geübt (je mindestens 5 Aufgaben).', () => stationDone('e5-time')],
  ].map(([id, icon, title, desc, test]) => ({ id, icon, title, desc, test }));
  const every = () => badges.list.concat(badges.k5);
  /** Die Abzeichen, die dieses Kind sieht. */
  badges.shown = () => {
    let high = false;
    try { high = LT.progress.stageRank() >= 3; } catch (e) { high = false; }
    return badges.list.concat(badges.k5.filter((b) => high || badges.has(b.id)));
  };
  badges.byId = (id) => every().find((b) => b.id === id) || null;
  badges.earned = () => { const b = peek().bd; return isObj(b) ? b : {}; };
  badges.has = (id) => Object.prototype.hasOwnProperty.call(badges.earned(), id);
  badges.count = () => every().filter((b) => badges.has(b.id)).length;
  /** Prüft alle Abzeichen; neue werden mit Datum eingetragen und bringen ein Kartenpaket. → Liste neuer Abzeichen. */
  function check() {
    if (!S.active()) return [];
    const f = facts();
    const got = [];
    every().forEach((b) => {
      if (badges.has(b.id)) return;
      let ok = false;
      try { ok = !!b.test(f); } catch (e) { ok = false; }
      if (!ok) return;
      sub(root(), 'bd')[b.id] = today();
      got.push(b);
      tally('badge', 'badge', b.icon, { name: b.title }, (m) => (m.n === 1 ? `Neues Abzeichen: ${m.names[0]}` : `${m.n} neue Abzeichen: ${m.names.join(', ')}`));
    });
    // Kartenpakete: für jedes zweite Abzeichen eines (Paket-Id aus der Zählung, nie doppelt – auch nach dem Zusammenführen zweier Geräte)
    const n = badges.count();
    for (let i = 1; i <= Math.floor(n / S.CFG.BADGES_PER_PACK); i++) cards.grant('b:' + i, 'Zwei neue Abzeichen: ein Kartenpaket für dich!');
    if (got.length) save();
    return got;
  }
  badges.check = check;

  /* ============================== Tagesmissionen ============================== */
  const ms = (S.missions = {});
  const POOL_C = [
    { t: 'tasks', n: 12, icon: '✏️', title: 'Fleißig', desc: 'Löse 12 Aufgaben.' },
    { t: 'good', n: 1, icon: '🛡️', title: 'Sichere Runde', desc: 'Schaffe eine Runde mit mindestens drei Vierteln auf Anhieb richtig.' },
    { t: 'series', n: 5, icon: '🔥', title: 'Fünf in Folge', desc: 'Löse 5 Aufgaben hintereinander auf Anhieb richtig.' },
    { t: 'mix', n: 3, icon: '🧩', title: 'Vielseitig', desc: 'Übe 3 verschiedene Fertigkeiten.' },
    { t: 'rounds', n: 2, icon: '🔁', title: 'Doppelrunde', desc: 'Spiele 2 Lernrunden.' },
  ];
  const skillTitle = (k) => { const i = K.skillInfo ? K.skillInfo(k) : null; return i ? i.title : String(k); };
  const skillIcon = (k) => { const i = K.skillInfo ? K.skillInfo(k) : null; return i ? i.icon : '📘'; };
  /** Spiel, zu dem die Fertigkeit gehört (das Dojo führt sein eigenes Verzeichnis), sonst null. */
  const gameOfSkill = (k) => { const m = K.skillMeta && K.skillMeta[k]; return m ? m.game : K.dojo && K.dojo.ids && K.dojo.ids.indexOf(k) >= 0 ? 'kopfrechen-dojo' : null; };
  /** Gehört die Fertigkeit zu einem Spiel, das in dieser Lernstufe ausgeblendet ist? (ab Klasse 5, sobald der Jahrgang eigene Spiele hat)
      Unter Klasse 4 wird nicht gefiltert: dort laufen keine Missionen, ein alter Klasse-4-Lernstand zählt wie bisher. */
  const hiddenSkill = (k) => {
    if (!S.active()) return false;
    const game = gameOfSkill(k);
    return !!(game && LT.games && LT.games[game] && LT.gameShown && !LT.gameShown(game));
  };
  const skillKeys = () => (K.learnSkillIds ? K.learnSkillIds() : K.dojo && K.dojo.ids ? K.dojo.ids.slice() : Object.keys(peek().skills || {})).filter((k) => !hiddenSkill(k));
  /** Anzahl heute fälliger Wiederholungsaufgaben (alle Fertigkeiten sichtbarer Spiele). */
  ms.dueCount = function (now = Date.now()) {
    const s = peek().skills;
    if (!isObj(s)) return 0;
    return Object.keys(s).reduce((n, k) => { const r = s[k]; return n + (!hiddenSkill(k) && isObj(r) && Array.isArray(r.rep) && r.rep.length && num(r.due) <= now ? r.rep.length : 0); }, 0);
  };
  /** Ab Klasse 5 wechselt die Mission „Stärken“ von Tag zu Tag das Fach (Mathe, Deutsch, Englisch …). → { keys: die sichtbaren Fertigkeiten des Fachs, das an diesem
      Tag dran ist (mit „Frühere Jahrgänge“ auch die älteren Klassen desselben Fachs), neu: davon die des eigenen Jahrgangs, falls noch nichts geübt ist }.
      Bis Klasse 4 und ohne eigene Insel des Jahrgangs bleiben alle Fertigkeiten; „neu“ sind dann die des Dojos. */
  const fachVon = (S.fachVon = (area) => String(area || '').replace(/\d+$/, '')); // auch für „Lernrunde starten“ (sammeln-ui.js)
  function fachDesTages(keys, day) {
    const areaOf = (k) => { const g = LT.games && LT.games[gameOfSkill(k)]; return g ? g.area : ''; };
    let own = [];
    try { if (LT.progress.stageRank() >= 3) { const n = LT.stages.grade(LT.contentStage()); own = LT.areas.filter((a) => a.grade === n && n >= 5 && keys.some((k) => areaOf(k) === a.id)).map((a) => a.id); } } catch (e) { own = []; }
    if (!own.length) return { keys, neu: K.dojo && K.dojo.ids ? K.dojo.ids.filter((k) => keys.indexOf(k) >= 0) : [] };
    const id = own[((dayNum(day) % own.length) + own.length) % own.length];
    return { keys: keys.filter((k) => fachVon(areaOf(k)) === fachVon(id)), neu: keys.filter((k) => areaOf(k) === id) };
  }
  /** Schwächste Fertigkeit: niedrigste Stufe unter den schon geübten (≥ 3 Aufgaben), bei Gleichstand die mit der geringeren Trefferquote; ohne Daten Auswahl nach Datum + Kind.
      Ab Klasse 5 nur aus dem Fach des Tages (fachDesTages). */
  ms.weakest = function (day = today(), key = pkey()) {
    const { keys, neu } = fachDesTages(skillKeys(), day);
    if (!keys.length) return null;
    const s = peek().skills || {};
    const played = keys.filter((k) => isObj(s[k]) && num(s[k].n) >= 3);
    if (!played.length) { const dj = neu.length ? neu : keys; return dj[Math.floor(S.rng(key + '|' + day + '|b')() * dj.length)]; } // ohne Daten: eine Fertigkeit des Dojos bzw. des Jahrgangs
    const lv = (k) => Math.round(num(s[k].lv)) || 1;
    const rate = (k) => (num(s[k].n) ? num(s[k].ok) / num(s[k].n) : 1);
    played.sort((a, b) => lv(a) - lv(b) || rate(a) - rate(b) || (a < b ? -1 : 1));
    return played[0];
  };
  /* Längere Sache (docs/konzentration/KONZEPT.md, 4): Lese-Expedition oder Schreibheft stehen zusammen an höchstens zwei von sieben Tagen als zweite
     Möglichkeit der Mission C, gewählt wird, was länger nicht dran war. Nie Pflicht, denn die andere Möglichkeit erfüllt die Mission genauso. */
  const LANG = ['lese-expedition', 'schreibheft'];
  /** → Kennung des Spiels für heute oder false */
  ms.langHeute = function (day = today()) {
    const F = LT.fokus;
    if (!LT.games || !F) return false;
    const heute = dayNum(day), all = peek().ms, tage = new Set(), zuletzt = {}; // Spiel → jüngster Tag
    const dazu = (n, g) => { if (n >= heute) return; tage.add(n); zuletzt[g] = Math.max(zuletzt[g] || 0, n); };
    if (isObj(all)) Object.keys(all).forEach((d) => { if (isObj(all[d]) && Array.isArray(all[d].defs)) all[d].defs.forEach((x) => { if (x && x.t === 'lang') dazu(dayNum(d), x.g); }); });
    F.gespielt().forEach((s, n) => LANG.forEach((g) => { if (s.has(g)) dazu(n, g); })); // von selbst gespielt zählt mit
    const vorher = Array.from(tage);
    if (vorher.filter((n) => n > heute - 7).length >= 2 || vorher.some((n) => n > heute - 3)) return false;
    const geht = LANG.filter((id) => {
      const def = LT.games[id];
      if (!def || !LT.gameShown(id)) return false;
      const rec = LT.progress.profile.games[id], lv = Math.max(1, Math.min(def.levels, Math.round(num(rec && rec.level)) || (def.startLevel ? def.startLevel() : 1)));
      if (def.fokus && def.fokus.neues && !def.fokus.neues(Math.min(lv, def.levelCap ? def.levelCap() : lv))) return false; // nichts Ungelesenes da
      return !F.selten(def) || !((zuletzt[id] || 0) > heute - F.WOCHE.seltenTage); // höchste Stufe sicher: nur noch alle zwei Wochen
    });
    return geht.sort((a, b) => (zuletzt[a] || 0) - (zuletzt[b] || 0))[0] || false;
  };
  /** Die Missionen des Tages festlegen (einmal je Tag und Kind; Auswahl bestimmt aus Datum + Kind, A und B hängen vom Lernstand ab). */
  ms.define = function (day = today(), key = pkey()) {
    const due = ms.dueCount();
    const a = due > 0 ? { t: 'rev', n: Math.min(3, due) } : { t: 'round', n: 1 };
    const wk = ms.weakest(day, key);
    const b = wk ? { t: 'skill', k: wk, n: 6 } : { t: 'tasks', n: 8 };
    const r = S.rng(key + '|' + day + '|c');
    // Eine Lernrunde als Mission A und „Doppelrunde“ als Wahl würden sich überschneiden (zwei Runden erfüllen beide): dann keine Doppelrunde zur Wahl
    const idx = POOL_C.map((_, i) => i).filter((i) => !(a.t === 'round' && POOL_C[i].t === 'rounds'));
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const x = idx[i]; idx[i] = idx[j]; idx[j] = x; }
    const lang = ms.langHeute(day), c0 = Object.assign({}, POOL_C[idx[0]]), c1 = lang ? { t: 'lang', g: lang, n: 1 } : Object.assign({}, POOL_C[idx[1]]);
    [c0, c1].forEach((c) => { delete c.icon; delete c.title; delete c.desc; });
    return [a, b, c0, c1];
  };
  /** Anzeige-Texte einer Definition. */
  ms.describe = function (def, slot) {
    if (!def) return { icon: '❔', title: '', desc: '' };
    switch (def.t) {
      case 'rev': return { icon: '🔄', title: 'Auffrischer', desc: `Wiederhole ${def.n} ${def.n === 1 ? 'Aufgabe' : 'Aufgaben'} von früheren Fehlern („Gemischt“ in einem Lernspiel bringt sie zuerst).` };
      case 'round': return { icon: '📘', title: 'Lernrunde', desc: 'Schließe eine Lernrunde ab. Es sind keine Fehler zum Wiederholen fällig.' };
      case 'lang': { const g = LT.games[def.g] || {}; return { icon: g.icon || '🧭', title: g.title || 'Lange Runde', desc: def.g === 'schreibheft' ? 'Schreib eine Sitzung im Schreibheft. Dein Text bleibt gespeichert.' : 'Bring eine Lese-Expedition zu Ende. Du kannst zwischendurch aufhören und bis morgen weitermachen.' }; }
      case 'skill': {
        const g = LT.games && LT.games[gameOfSkill(def.k)], r = (peek().skills || {})[def.k]; // wo die Fertigkeit zu finden ist: zwei Stationen können ähnliche haben
        const geuebt = isObj(r) && num(r.n) >= 3; // „Luft nach oben“ stimmt nur, wenn es schon Ergebnisse gibt
        return { icon: skillIcon(def.k), title: 'Stärken', desc: `Löse ${def.n} Aufgaben in „${skillTitle(def.k)}“${g ? ` (${g.title})` : ''}${geuebt ? ' – hier ist noch am meisten Luft nach oben' : ''}.` };
      }
      default: { const p = POOL_C.find((x) => x.t === def.t); return p ? { icon: p.icon, title: p.title, desc: p.desc.replace(/\d+/, String(def.n)) } : { icon: '✏️', title: 'Üben', desc: `Löse ${def.n} Aufgaben.` }; }
    }
  };
  /** Stufenwechsel am selben Tag: offene Missionen, die nur noch mit ausgeblendeten Spielen erfüllbar wären, neu bestimmen (der Fortschritt bleibt). */
  function replaceHidden(day, d) {
    const open = (i, slot) => d.defs[i] && !(num(d.ok && d.ok[slot]) > 0);
    const s = peek().skills || {};
    const rev = open(0, 'a') && d.defs[0].t === 'rev' && Object.keys(s).some((k) => hiddenSkill(k) && isObj(s[k]) && Array.isArray(s[k].rep) && s[k].rep.length)
      && ms.dueCount() < d.defs[0].n - num(d.p && d.p.a);
    const skill = open(1, 'b') && d.defs[1].t === 'skill' && hiddenSkill(d.defs[1].k);
    const lang = open(3, 'c') && d.defs[3].t === 'lang' && !LT.gameShown(d.defs[3].g);
    if (!rev && !skill && !lang) return false;
    const fresh = ms.define(day);
    const defs = d.defs.slice();
    if (rev) defs[0] = fresh[0];
    if (skill) defs[1] = fresh[1];
    if (lang) defs[3] = [fresh[3], fresh[2]].find((x) => x.t !== defs[2].t) || fresh[3]; // die andere Möglichkeit bleibt
    if (JSON.stringify(defs) === JSON.stringify(d.defs)) return false;
    d.defs = defs;
    return true;
  }
  /** Tag der Missionen anlegen, wenn nötig. */
  ms.ensure = function (day = today()) {
    if (!S.active()) return null;
    const all = sub(root(), 'ms');
    let d = all[day];
    if (!isObj(d) || !Array.isArray(d.defs) || d.defs.length < 4) {
      d = all[day] = Object.assign(isObj(d) ? d : {}, { defs: ms.define(day), p: isObj(d && d.p) ? d.p : {}, ok: isObj(d && d.ok) ? d.ok : {}, rw: isObj(d && d.rw) ? d.rw : {} });
      const ks = Object.keys(all).sort();
      while (ks.length > S.CFG.KEEP_MISSION_DAYS) delete all[ks.shift()];
      save();
    } else if (replaceHidden(day, d)) save();
    if (settleAll(day, d)) save(); // zwei Geräte haben je einen Teil erfüllt und wurden zusammengeführt: das Tagespaket gehört trotzdem dem Kind
    return d;
  };
  /** Drei Missionen des Tages: [{ slot: 'a'|'b'|'c', defs, p, n, done, shine }]; die dritte ist eine Wahl aus zwei (die zuerst erfüllte zählt). */
  ms.today = function (day = today()) {
    const d = ms.ensure(day);
    if (!d) return null;
    const P = (k) => Math.max(0, Math.round(num(d.p && d.p[k])));
    const mk = (slot, keys, defs) => ({ slot, defs: defs.map((x, i) => Object.assign({}, x, ms.describe(x), { key: keys[i], p: Math.min(P(keys[i]), x.n) })), done: num(d.ok && d.ok[slot]) > 0, shine: S.CFG.MISSION_SHINE[slot], rewarded: !!(d.rw && d.rw[slot]) });
    const list = [mk('a', ['a'], [d.defs[0]]), mk('b', ['b'], [d.defs[1]]), mk('c', ['c0', 'c1'], [d.defs[2], d.defs[3]])];
    return { day, list, doneCount: list.filter((m) => m.done).length, all: list.every((m) => m.done), pack: !!(d.rw && d.rw.all) };
  };
  /** Sind alle drei Missionen erfüllt (auch auf zwei Geräten verteilt), gibt es das Tagespaket – genau einmal je Tag. */
  function settleAll(day, d) {
    const dn = d && d.ok;
    if (!isObj(dn) || !(dn.a && dn.b && dn.c)) return false;
    const rw = sub(d, 'rw');
    if (rw.all) return false;
    rw.all = 1;
    bump('md');
    cards.grant('m:' + day, 'Alle drei Tagesmissionen geschafft: ein Kartenpaket für dich!');
    return true;
  }
  function complete(day, d, slot) {
    if (num(d.ok && d.ok[slot]) > 0) { settleAll(day, d); return; }
    sub(d, 'ok')[slot] = Date.now();
    bump('mm');
    const rw = sub(d, 'rw');
    if (!rw[slot]) {
      rw[slot] = 1;
      const n = S.CFG.MISSION_SHINE[slot];
      shine_.add(n);
      tally('mission', 'mission', '☀️', { v: n }, (m) => (m.n === 1 ? `Mission geschafft! +${m.v} ✨` : `${m.n} Missionen geschafft! +${m.v} ✨`));
    }
    settleAll(day, d);
  }
  /**
   * Fortschritt melden. ev: { type: 'task', skill, ok, review, run } | { type: 'round', score, kind, game }.
   * Zählt nur echte Ergebnisse (nie geschätzt); der Fortschritt wird nie kleiner.
   */
  ms.event = function (ev) {
    const day = today();
    const d = ms.ensure(day);
    if (!d) return;
    const defs = d.defs, p = sub(d, 'p');
    const up = (key, v) => { if (v > num(p[key])) p[key] = v; };
    const add = (key, n = 1) => { p[key] = num(p[key]) + n; };
    if (ev.type === 'task') {
      let sk = Array.isArray(d.sk) ? d.sk : (d.sk = []);
      if (ev.skill && sk.indexOf(ev.skill) < 0) sk.push(ev.skill);
      defs.forEach((def, i) => {
        const key = ['a', 'b', 'c0', 'c1'][i];
        if (def.t === 'rev') { if (ev.review) add(key); }
        else if (def.t === 'skill') { if (def.k === ev.skill) add(key); }
        else if (def.t === 'tasks') add(key);
        else if (def.t === 'series') up(key, ev.run || 0);
        else if (def.t === 'mix') up(key, sk.length);
      });
    } else if (ev.type === 'round') {
      defs.forEach((def, i) => {
        const key = ['a', 'b', 'c0', 'c1'][i];
        if (def.t === 'round' || def.t === 'rounds') add(key);
        else if (def.t === 'lang') { if (ev.game === def.g) add(key); }
        else if (def.t === 'good' && num(ev.score) >= S.CFG.GOOD_SCORE) add(key);
      });
    }
    const reached = (i) => num(p[['a', 'b', 'c0', 'c1'][i]]) >= num(defs[i].n);
    if (reached(0)) complete(day, d, 'a');
    if (reached(1)) complete(day, d, 'b');
    if (reached(2) || reached(3)) complete(day, d, 'c');
  };

  /* ============================== Spielanteil („nicht zu viel“) ============================== */
  /* Gewählt: SPIELMARKEN je Lernrunde statt eines Zeitanteils. Begründung (siehe README): Der Zähler hängt an beendeten Runden und gestarteten Spielen,
     nicht an der Uhr – er ist zwischen zwei Geräten exakt zusammenführbar (Maximum je Schreiber), unabhängig von Leerlauf, Pausen oder einem
     eingeschlafenen iPad, und für das Kind verständlich („nach zwei Lernrunden darf ich eine Runde malen“). Ein Zeitanteil müsste die Uhrzeit pro Insel
     messen, wäre am Tagesanfang immer 100 % und für freies Malen (ohne Rundenende) kaum zu erklären. Die Zeit zählt trotzdem voll für die 45 Minuten.
       locker (Standard)  1 Marke zum Start des Tages + 1 Marke je 2 Lernrunden   (≈ höchstens ein Drittel der Runden)
       streng             1 Marke je 3 Lernrunden, keine zum Start               (≈ ein Viertel)
       aus                keine Begrenzung
     Eine Spiel- oder Kreativrunde kostet 1 Marke beim Start; Nochmal kostet wieder eine. Am nächsten Tag beginnt es von vorn. */
  const play = (S.play = {});
  play.MODES = ['aus', 'streng', 'locker'];
  play.mode = () => { try { const m = LT.progress.settings().playShare; return play.MODES.indexOf(m) >= 0 ? m : 'locker'; } catch (e) { return 'locker'; } };
  /** Ist die Begrenzung für dieses Kind und dieses Spiel ein Thema? (nur Klasse 4, nur Spiel/Kreativ) */
  play.applies = (def) => S.active() && S.kindOf(def) !== 'lern';
  play.status = function (day = today()) {
    const mode = play.mode();
    const st = S.dayStats(day);
    const per = mode === 'streng' ? 3 : 2;
    const allowed = mode === 'aus' ? Infinity : (mode === 'locker' ? 1 : 0) + Math.floor(st.l / per);
    return { mode, learn: st.l, played: st.p, allowed, tokens: allowed === Infinity ? Infinity : Math.max(0, allowed - st.p), per };
  };
  /** Wie viele Lernrunden noch fehlen, bis wieder eine Marke frei ist (mindestens 1; stimmt auch, wenn mehr gespielt wurde als erlaubt, z. B. nach dem Elternpasswort). */
  play.learnLeft = function (day = today()) {
    const st = play.status(day);
    if (st.allowed === Infinity) return 0;
    const need = st.mode === 'locker' ? st.per * st.played : st.per * (st.played + 1);
    return Math.max(1, need - st.learn);
  };

  /* Kreatives (Malen, Spiegel-Atelier, Rechne & male) hat kein Rundenende und lässt sich versehentlich verlassen und wieder öffnen. Darum kauft eine Marke dort
     ein ZEITFENSTER von CREATIVE_WINDOW Sekunden Kreativzeit (Tagesfeld w je Schreiber, die Zeit steht schon in kt.k): Wer ein Bild nach drei Minuten
     schließt und gleich wieder öffnet, zahlt nichts mehr; wer das Fenster aufgebraucht hat, bekommt die nächste Marke abgebucht – oder, ohne Marke, den
     ruhigen Hinweis (Lernrunde / später / Eltern: weiter). Spiele mit Rundenende (kind „spiel“) kosten weiter eine Marke je Runde. */
  S.CFG.CREATIVE_WINDOW = 900;
  const winSum = (day) => { const d = (peek().days || {})[day]; return isObj(d) ? Object.keys(d).reduce((n, w) => n + (isObj(d[w]) ? Math.max(0, Math.round(num(d[w].w))) : 0), 0) : 0; };
  /** Noch freie Kreativzeit in Sekunden im bezahlten Fenster (0 = nächstes Fenster nötig). */
  play.creativeLeft = function (day = today()) {
    const used = num(S.dayStats(day).kt.k) + (day === today() ? num(pend.kt.k) : 0);
    return Math.max(0, winSum(day) * S.CFG.CREATIVE_WINDOW - used);
  };
  /** Darf das Spiel jetzt starten? */
  play.canStart = function (def) {
    if (!play.applies(def)) return true;
    if (S.allowOnce) return true;
    if (S.kindOf(def) === 'kreativ' && play.creativeLeft() > 0) return true; // dasselbe Fenster läuft noch: wieder öffnen kostet nichts
    return play.status().tokens > 0;
  };
  /** Wird der Start abgewiesen (Begrenzung aktiv)? Im Testmodus nur mit S.testEnforce = true. */
  play.blocked = function (def) {
    if (LT.config && LT.config.test && !S.testEnforce) return false;
    return play.applies(def) && !play.canStart(def);
  };
  /** Ein Spiel/Kreativrunde beginnt: eine Marke kostet (nur Klasse 4); ein noch laufendes Kreativfenster wird weitergenutzt. */
  play.onStart = function (def) {
    if (!play.applies(def)) return;
    const kreativ = S.kindOf(def) === 'kreativ';
    bump(kreativ ? 'cr' : 'pl');
    if (!(kreativ && play.creativeLeft() > 0)) {
      const r = dayRec(today());
      r.p++;
      if (kreativ) r.w = num(r.w) + 1;
    }
    S.allowOnce = false;
    windowHint = false; // ein neuer Start: ein früherer Hinweis, den etwas anderes weggeräumt hat, sperrt nichts
    save();
  };
  /** Eltern: dieses eine Mal trotzdem (nach dem Passwort). Gilt nur für den nächsten Start; S.play.clearOnce() beendet es sicher. */
  play.allowOnce = () => { S.allowOnce = true; };
  play.clearOnce = () => { S.allowOnce = false; };
  /** Eltern: das laufende Kreativfenster um ein weiteres verlängern (ohne Marke). */
  play.extend = function () {
    const r = dayRec(today());
    r.w = num(r.w) + 1;
    save();
  };
  /** Jede Sekunde im Kreativspiel: ist das Fenster aufgebraucht, kommt die nächste Marke dran – oder der ruhige Hinweis. */
  let windowHint = false;
  function checkWindow(def) {
    if (!play.applies(def) || S.kindOf(def) !== 'kreativ') return;
    if (LT.config && LT.config.test && !S.testEnforce) return;
    if (windowHint && typeof document !== 'undefined' && !document.querySelector('[data-test="k4s-hint"]')) windowHint = false; // Hinweis wurde anders geschlossen
    if (S.allowOnce || windowHint || play.creativeLeft() > 0) return;
    if (play.status().tokens > 0) {
      const r = dayRec(today());
      r.p++; r.w = num(r.w) + 1;
      save();
      try { LT.ui.toast('Eine weitere Spielmarke ist eingesetzt.', 3200, { say: false }); } catch (e) { /* egal */ }
      return;
    }
    if (!S.ui || !S.ui.windowHint) return;
    windowHint = true;
    S.ui.windowHint(def, () => { windowHint = false; });
  }

  /* ============================== Meldungen aus Spiel und Engine ============================== */
  let run = 0; // laufende Serie richtiger Aufgaben (nur im Speicher; die beste steht in k4.rec.series)
  /** Ruhige Übung (def.ruhig, docs/konzentration/KONZEPT.md): keine Serie, kein Rekord, keine Zusatzanzeige; Spielmarken nach Dauer statt je Runde. */
  const ruhigeLaeuft = () => { const c = LT.engine && LT.engine.current; return !!(c && c.def && c.def.ruhig); };
  const RUHIG_SEK = 240, RUHIG_MAX = 4; // so lang dauert eine gewöhnliche Lernrunde etwa; eine lange Übung zählt wie entsprechend viele, höchstens 4
  S.rundenWert = (def, result) => (def && def.ruhig ? Math.max(1, Math.min(RUHIG_MAX, Math.round(num(result && result.sek) / RUHIG_SEK))) : 1);
  /** Aus LT.k4.report: eine Aufgabe ist fertig. problem.review = Wiederholung früherer Fehler. */
  const batch = (fn) => { try { return LT.progress.batch(fn); } catch (e) { console.error(e); } };
  S.onTask = (skill, ok, problem) => batch(() => onTask(skill, ok, problem));
  function onTask(skill, ok, problem) {
    if (!S.active()) return;
    root();
    const still = ruhigeLaeuft(); // die Serie bleibt, wie sie war
    if (!still) run = ok ? run + 1 : 0;
    const d = today();
    if (act.mark(d)) { /* neuer Lerntag */ }
    if (problem && problem.review && ok !== undefined) bump('rv');
    ms.event({ type: 'task', skill, ok: !!ok, review: !!(problem && problem.review), run: still ? 0 : run });
    if (ok && !still) rec.offer('series', run, 'Serie richtiger Antworten', d);
    // Aufgaben heute (Summe aller Fertigkeiten): einfache Zählung im Tagesdatensatz
    const r = dayRec(d);
    r.n = num(r.n) + 1;
    if (still) { welcome(); check(); save(); return; }
    const total = (() => { const x = (peek().days || {})[d]; return isObj(x) ? Object.keys(x).reduce((s, w) => s + (isObj(x[w]) ? num(x[w].n) : 0), 0) : 0; })();
    rec.offer('daytasks', total, null, d);
    const s = (peek().skills || {})[skill];
    if (isObj(s)) rec.offer('s:' + skill, Math.max(num(s.mx), num(s.lv)), null, d);
    rec.offer('streak', S.streak(d).best, null, d);
    welcome();
    check();
    save();
  }
  /** Erstes Mal in Klasse 4: ein Willkommens-Kartenpaket (damit das Album nicht leer beginnt; die Paket-Id gibt es nur einmal je Kind). */
  const welcome = () => cards.grant('w:0', 'Willkommen im Forscher-Album! Ein erstes Kartenpaket wartet auf dich.');
  /** Aus der Engine: eine Runde ist beendet (result: stars, score …). */
  S.onRound = (def, result) => batch(() => onRound(def, result));
  function onRound(def, result) {
    if (!S.active() || !def) return;
    root();
    const kind = S.kindOf(def), d = today();
    S.lastRound = { id: def.id, kind, stars: result && result.stars, score: result && result.score };
    if (kind !== 'lern') { save(); return; }
    bump('lr');
    dayRec(d).l += S.rundenWert(def, result);
    act.mark(d);
    const score = result && typeof result.score === 'number' ? result.score : null;
    if (score === 1) bump('pr');
    if (def.type === 'tasks' && score != null) {
      if (!def.ruhig) rec.offer('g:' + def.id, Math.round(score * ((result && result.total) || def.rounds || 8)), `Beste Runde in „${def.title}“ (richtig auf Anhieb)`, d);
      if (score >= S.CFG.GOOD_SCORE) {
        const gr = sub(root(), 'gr'), w = writer();
        gr[w] = Math.max(0, num(gr[w])) + 1;
        const n = goodRounds();
        for (let i = 1; i <= Math.floor(n / S.CFG.GOOD_PER_PACK); i++) cards.grant('g:' + i, 'Gute Runden zahlen sich aus: ein Kartenpaket!');
      }
    }
    ms.event({ type: 'round', score: score == null ? 0 : score, kind, game: def.id });
    welcome();
    check();
    save();
  }
  /** Aus der Engine beim Start einer Runde. */
  S.onStart = function (def) { if (S.active() && def) play.onStart(def); };

  /** Beim Verlassen der Runde: Reihe richtiger Antworten endet nicht mit dem Bildschirm (Serie über Runden) – im Speicher bleiben. */
  S.resetRun = () => { run = 0; };

  S.facts = facts;
})();
