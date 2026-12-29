/* ==========================================================================
   LT.merge – Zusammenführen zweier Spielstände (rein, ohne Zugriff auf Speicher oder Netz).

   Wozu: Zwei Geräte, zwei Tabs oder Konto + Gerät dürfen sich nie gegenseitig überschreiben. Statt „der höhere
   Fortschritt gewinnt“ (alles des anderen geht verloren) entsteht aus zwei Ständen ein dritter, der von beiden alles
   enthält. Dieselbe Funktion arbeitet
     - beim Einspielen aus dem Konto (LT.cloud),
     - vor dem Schreiben ins Konto (Lesen → Zusammenführen → Schreiben),
     - vor dem Schreiben in den lokalen Speicher (zweiter Tab, LT.store),
     - beim Zurückspielen aus der IndexedDB-Sicherung.

   Eigenschaften (getestet in tests/suites/speichern.js, auch als Zufallstest):
     idempotent   merge(a, a) = a
     kommutativ   merge(a, b) = merge(b, a)
     assoziativ   merge(merge(a, b), c) = merge(a, merge(b, c))
   (jeweils als Inhalt; die Reihenfolge der Schlüssel im JSON zählt nicht). Daraus folgt: es ist egal, in welcher
   Reihenfolge und wie oft Stände zusammengeführt werden – am Ende ist alles drin.

   Regeln je Datentyp
     Zähler Sterne / Bonus-Sticker   Beitragsbuch je Gerät (G-Zähler), siehe unten
     Sticker (Liste)                 Vereinigung (Reihenfolge wie im Katalog)
     Mengen (Stationen, Kisten, Karten, Vokabeln, Einführungen, Freischaltungen)   Vereinigung
     Stationen (done)                Rang pass > tries; nie zurück
     Spiele                          Stufe vom zuletzt gespielten Stand; Zähler (Runden, Aufgaben, Zeit …) je das Maximum;
                                     maxLevelReached das Maximum; Verlauf (history) vereinigt
     Lerninhalte (items)             je Inhalt: Kästchen/Fälligkeit vom jüngeren Stand (t, n); Zähler n, w = Maximum
     Einstellungen                   je Schlüssel der jüngere Stempel (profile.settingsT, ms); ohne Stempel gilt savedAt
                                     des Profils als Stempel (das Profil mit dem späteren savedAt gewinnt)
     Lese-Treppe (profile.lesen)     eigene Regel (mergeLesen, nur monotone Felder): Zähler je Schreiber (je Zahl Maximum, nie über Schreiber
                                     hinweg gemischt), sicher/seit/klein/kleinVoll/schatz der frühere Zeitpunkt, teilung (z, tag) das Maximum,
                                     check.maxStart das Höhere; nachweis/kleinProbe behalten je Stufe die 60 jüngsten Tage (Konzept 6.4); wertTage (Feld früherer
                                    Fassungen) wird vereinigt und nie gekürzt; Belege (nachweis…b) und gezeigt: je Zahl Maximum
     Ruhige Übungen (profile.fokus)  eigene Regel (mergeFokus): Einträge r[<Gerät>-<Start>] vereinigt; steht derselbe auf beiden Seiten, gilt „beendet“ vor
                                     „abgebrochen“, dann der längere; je Spiel die 40 jüngsten nach Startzeit, dazu eigens die 12 jüngsten Vergleichsrunden (m).
                                     a[spiel] (erste beendete Runde): die früheste
     Schreibheft (Schlüssel texte)   eigene Regel (M.texte): je Feld bleibt jede Fassung, die niemand gesehen und danach ersetzt oder gelöscht hat
     alles andere (unbekannte Felder) Zahlen Maximum, Wahrheitswerte ODER, Listen Vereinigung, Objekte rekursiv

   STERNE-MODELL (Entscheidung): Beitragsbuch je Gerät (profile.led.stars = { b, d: { <Geräte-Id>: Sterne } }).
     b ist die Basis (alles, was schon da war, als das Buch angelegt wurde, und nachträglich von Hand Gesetztes),
     d[g] zählt die Sterne, die Gerät g seither selbst gesammelt hat. Zusammenführen: b = Maximum, d[g] = Maximum je Gerät,
     Sterne = b + Summe(d). Das ist exakt: haben zwei Geräte von demselben Stand aus verschiedene Runden gespielt, zählen
     BEIDE Beiträge, ohne dass die gemeinsame Vorgeschichte doppelt zählt. Dasselbe für die Bonus-Sticker (led.bonus).
     Sticker selbst sind abgeleitet (floor(Sterne / 4) + Bonus-Sticker) und als Liste eine Vereinigung: es gehen nie
     Sticker verloren, und die Zähler sinken nie.
     Akzeptierte Ungenauigkeiten (immer zugunsten des Kindes):
       - Stände ohne Beitragsbuch (alte Version): der ganze Wert gilt als Basis, zwei solche Stände ergeben das Maximum
         (bei gleichzeitigem Spielen ohne Buch geht der kleinere Beitrag verloren, bis beide Geräte aktualisiert sind).
       - Setzen die Eltern die Sterne von Hand HÖHER, gilt das als neue Basis; ein Absenken hält nur auf diesem Gerät
         (ein anderes Gerät mit höherem Stand bringt den Wert zurück – Zähler sinken nie).
       - Zwei Tabs im selben Browser teilen die Geräte-Id, haben aber je einen eigenen Schlüssel im Buch (<Geräte-Id>.<Platz 0–f> per Web-Lock,
         oder <Geräte-Id>.r<Zufall> für einen Tab ohne Platz: ohne Web-Locks, abgelehnter Lock, 17. Tab; siehe LT.progress.tabId): jeder solche
         Schlüssel (er enthält einen Punkt) hat genau EINEN Schreiber, beim Zusammenführen gilt je Schlüssel das Maximum – zwei Tabs überschreiben
         sich nie und nichts wird doppelt gezählt (auch dann nicht, wenn ein Tab einen älteren Stand überschrieben hat). Nur Schlüssel OHNE Punkt
         (= die Geräte-Id allein: Bücher alter App-Versionen, in denen sich mehrere Tabs eines Geräts einen Schlüssel teilten) behandelt die
         Summenregel: dort kennt LT.store den gemeinsamen Vorgänger (zuletzt gelesen/geschrieben, o.base) und addiert die Zuwächse beider Tabs.
         Ohne Vorgänger (Konto) gilt immer das Maximum – nie zu viel gezählt. Die neue App schreibt nie mehr einen Schlüssel ohne Punkt.
       - Das Buch wächst mit jedem neuen Gerät/Platz um einen Schlüssel (ein Browser mit geleertem Speicher gilt je Sitzung als neues Gerät).
         Es wird bewusst NICHT kompaktiert: ein Falten alter Schlüssel in eine Sammelposition ließe sich zwischen Geräten, die noch die
         Einzelschlüssel kennen, nicht ohne Doppelzählung zusammenführen (Sicherheit vor Größe, siehe README).

   Dieses Modul läuft auch in Node (Tests): module.exports.
   ========================================================================== */
(function (root) {
  'use strict';
  const M = {};

  /* ---------------- Helfer ---------------- */
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const num = (x) => { const v = Number(x); return isFinite(v) ? v : 0; };
  const cmpNum = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  /** Kanonischer Text (Schlüssel sortiert): gleicher Inhalt = gleicher Text, unabhängig von der Schlüsselreihenfolge. */
  function canon(v) {
    if (v === undefined) return 'u';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  }
  M.canon = canon;
  M.same = (a, b) => canon(a) === canon(b);
  /** Schlüssel setzen, auch '__proto__' (als gewöhnlicher Schlüssel). */
  function put(o, k, v) {
    if (k === '__proto__') Object.defineProperty(o, k, { value: v, enumerable: true, configurable: true, writable: true });
    else o[k] = v;
    return o;
  }
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const keysOf = (o) => (isObj(o) ? Object.keys(o) : []);
  const union = (a, b) => { const s = new Set(keysOf(a)); keysOf(b).forEach((k) => s.add(k)); return Array.from(s).sort(); };
  /** Welche von zwei Seiten gilt, wenn nichts anderes entscheidet? Rein nach Inhalt (kanonischer Text, größerer gewinnt):
      symmetrisch UND assoziativ, anders als „der später gespeicherte“ (der Stempel eines zusammengeführten Stands wächst). */
  function prefer(a, b, ta, tb) {
    const c = cmpNum(num(ta), num(tb)) || cmpStr(canon(a), canon(b));
    return c >= 0 ? a : b;
  }

  /* ---------------- Allgemeine Vereinigung (unbekannte Felder) ---------------- */
  /**
   * Zahlen Maximum, Wahrheitswerte ODER, Listen Vereinigung (sortiert), Objekte je Schlüssel rekursiv,
   * Texte/Typenwechsel: der Nicht-leere bzw. nach prefer(). pa/pb = Rangstempel der Seiten (savedAt).
   */
  function deep(a, b) {
    if (a === undefined || a === null) return b === undefined ? a : b;
    if (b === undefined || b === null) return a;
    if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (typeof a === 'boolean' && typeof b === 'boolean') return a || b;
    if (Array.isArray(a) && Array.isArray(b)) {
      const seen = new Map();
      a.concat(b).forEach((x) => { const c = canon(x); if (!seen.has(c)) seen.set(c, x); });
      return Array.from(seen.keys()).sort().map((c) => seen.get(c));
    }
    if (isObj(a) && isObj(b)) {
      const out = {};
      union(a, b).forEach((k) => put(out, k, deep(a[k], b[k])));
      return out;
    }
    if (typeof a === 'string' && typeof b === 'string') { if (!a) return b; if (!b) return a; }
    return prefer(a, b);
  }
  M.deep = deep;

  /* ---------------- Beitragsbuch (Sterne, Bonus-Sticker) ---------------- */
  /** Buch eines Zählers: { b, d } – ohne Buch (alter Stand) gilt der ganze Wert als Basis. */
  function ledgerOf(p, name, value) {
    const l = p && isObj(p.led) && isObj(p.led[name]) ? p.led[name] : null;
    const d = {};
    let sum = 0;
    if (l && isObj(l.d)) {
      Object.keys(l.d).sort().forEach((k) => { const x = Math.max(0, Math.round(num(l.d[k]))); if (x) { put(d, k, x); sum += x; } });
    }
    const val = Math.max(0, num(value));
    let b = l ? Math.max(0, num(l.b)) : val;
    if (l && b + sum < val) b = val - sum; // Wert wurde außerhalb des Buchs erhöht (Elternbereich, alter Stand) → neue Basis
    return { b, d, has: !!l };
  }
  M.ledgerOf = ledgerOf;
  /** Hat dieser Beitragsbuch-Schlüssel genau einen Schreiber? <Gerät>.<Platz> bzw. <Gerät>.r<Zufall> (je Tab): ja → nur Maximum. Ohne Punkt = altes Buchformat. */
  const soleWriter = (k) => k.indexOf('.') >= 0;
  M.soleWriter = soleWriter;
  const ledgerTotal = (l) => Object.keys(l.d).reduce((s, k) => s + l.d[k], l.b);
  /** pbase (optional): gemeinsamer Vorgänger beider Seiten (zwei Tabs desselben Geräts: der zuletzt gelesene/geschriebene Stand).
      Ändern beide denselben Geräte-Eintrag, addieren sich die Zuwächse – ohne Vorgänger gilt Maximum (idempotent). */
  function mergeCounter(pa, pb, name, field, pbase) {
    const va = Math.max(0, num(pa && pa[field])), vb = Math.max(0, num(pb && pb[field]));
    const la = ledgerOf(pa, name, va), lb = ledgerOf(pb, name, vb);
    const l0 = isObj(pbase) ? ledgerOf(pbase, name, Math.max(0, num(pbase[field]))) : null;
    const d = {};
    union(la.d, lb.d).forEach((k) => {
      const xa = la.d[k] || 0, xb = lb.d[k] || 0;
      let v = Math.max(xa, xb);
      // Summenregel nur für das ALTE Buchformat (Schlüssel = Geräte-Id ohne Punkt, mehrere Tabs einer alten App-Version schreiben ihn gemeinsam).
      // Ein Schlüssel <Gerät>.<Platz oder Zufall> hat genau EINEN Schreiber (Web-Lock bzw. eigener Zufallsschlüssel): beide Seiten zeigen Kopien
      // desselben Beitrags, ein älterer Vorgänger (ein anderer Tab hat einen älteren Stand darübergeschrieben) würde ihn sonst doppelt zählen –
      // dort gilt nur das Maximum. Die neue App schreibt nie mehr einen Schlüssel ohne Punkt, auch ohne Web-Locks nicht.
      if (l0 && !soleWriter(k)) { const x0 = l0.d[k] || 0; if (xa > x0 && xb > x0) v = x0 + (xa - x0) + (xb - x0); }
      put(d, k, v);
    });
    const b = Math.max(la.b, lb.b);
    const total = Math.max(b + Object.keys(d).reduce((s, k) => s + d[k], 0), va, vb);
    const sumD = Object.keys(d).reduce((s, k) => s + d[k], 0);
    const hasBook = la.has || lb.has;
    return { value: total, led: hasBook ? { b: total - sumD, d } : null };
  }
  M.mergeCounter = mergeCounter;
  /** Zählerstand um n erhöhen (für LT.progress): legt das Buch bei Bedarf an. p = Profil (wird verändert), dev = Geräte-Id. */
  M.bump = function (p, name, field, n, dev) {
    n = Math.max(0, Math.round(num(n)));
    const val = Math.max(0, num(p[field]));
    const l = ledgerOf(p, name, val);
    let b = l.b;
    const d = l.d;
    const sum = Object.keys(d).reduce((s, k) => s + d[k], 0);
    if (l.has && b + sum > val) { b = val; Object.keys(d).forEach((k) => delete d[k]); } // ausdrücklich abgesenkt: Buch neu beginnen
    if (!isObj(p.led)) p.led = {};
    const sumNow = Object.keys(d).reduce((s, k) => s + d[k], 0);
    if (n) put(d, dev, (d[dev] || 0) + n);
    p[field] = val + n;
    p.led[name] = { b: p[field] - (sumNow + n), d };
    return p[field];
  };
  /** Zähler von Hand setzen (nur erhöhen wirkt über Geräte hinweg): Buch-Basis folgt dem Wert. */
  M.setCounter = function (p, name, field, v) {
    v = Math.max(0, Math.round(num(v)));
    p[field] = v;
    if (isObj(p.led) && isObj(p.led[name])) {
      const d = ledgerOf(p, name, v).d;
      const sum = Object.keys(d).reduce((s, k) => s + d[k], 0);
      if (sum > v) { p.led[name] = { b: v, d: {} }; } else p.led[name] = { b: v - sum, d };
    }
    return v;
  };

  /* ---------------- Katalog (Sticker-Reihenfolge) ---------------- */
  function stickerOrder(o) {
    if (o && Array.isArray(o.stickers)) return o.stickers;
    try { if (root.LT && typeof root.LT.stickersAll === 'function') return root.LT.stickersAll().map((s) => s.id); } catch (e) { /* egal */ } // alte 56, danach die neuen der Klasse 4
    try { if (root.LT && Array.isArray(root.LT.stickers)) return root.LT.stickers.map((s) => s.id); } catch (e) { /* egal */ }
    return [];
  }
  function mergeIdList(a, b, order) {
    const set = new Set((Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).map(String));
    const idx = new Map(order.map((id, i) => [id, i]));
    return Array.from(set).sort((x, y) => {
      const ix = idx.has(x) ? idx.get(x) : Infinity, iy = idx.has(y) ? idx.get(y) : Infinity;
      return ix === iy ? cmpStr(x, y) : ix - iy;
    });
  }

  /* ---------------- Teile des Profils ---------------- */
  const GAME_SUM = ['rounds', 'tasks', 'firstTry', 'wrong', 'seconds', 'maxLevelReached', 'lastPlayed'];
  function mergeHistory(a, b) {
    const seen = new Map();
    (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).forEach((h) => { const c = canon(h); if (!seen.has(c)) seen.set(c, h); });
    const all = Array.from(seen.keys()).map((c) => ({ c, h: seen.get(c) }));
    all.sort((x, y) => cmpNum(num(x.h && x.h.t), num(y.h && y.h.t)) || cmpStr(x.c, y.c));
    return all.slice(-30).map((x) => x.h);
  }
  function mergeGame(a, b) {
    if (!isObj(a)) return b;
    if (!isObj(b)) return a;
    // Stufe vom zuletzt gespielten Stand (bei gleichem Zeitpunkt die höhere): Rang nur aus lastPlayed und level – beide
    // bleiben im Ergebnis unverändert erhalten, daher assoziativ
    const win = num(a.lastPlayed) !== num(b.lastPlayed) ? (num(a.lastPlayed) > num(b.lastPlayed) ? a : b) : (num(a.level) >= num(b.level) ? a : b);
    const out = deep(a, b);
    out.level = win.level;
    GAME_SUM.forEach((k) => { if (has(a, k) || has(b, k)) out[k] = Math.max(num(a[k]), num(b[k])); });
    if (a.mastered || b.mastered) out.mastered = true;
    out.history = mergeHistory(a.history, b.history);
    return out;
  }
  function mergeGames(a, b) {
    const out = {};
    union(a, b).forEach((k) => put(out, k, mergeGame(isObj(a) ? a[k] : undefined, isObj(b) ? b[k] : undefined)));
    return out;
  }
  function mergeItem(a, b) {
    if (!isObj(a)) return b;
    if (!isObj(b)) return a;
    // Kästchen und Fälligkeit vom jüngeren Ergebnis (t); nur Werte, die im Ergebnis unverändert bleiben, entscheiden (assoziativ)
    const win = (cmpNum(num(a.t), num(b.t)) || cmpNum(num(a.b), num(b.b)) || cmpNum(num(a.d), num(b.d))) >= 0 ? a : b;
    const out = deep(a, b);
    out.b = win.b;
    out.d = win.d;
    // `u` (Lese-Treppe, 4.7): Kalendertag des letzten Aufstiegs; der spätere gewinnt (blockiert höchstens ein zweites Aufsteigen am selben Tag, nie ein Absinken).
    // `sg`/`sk` (0/1, Stufe 1: Laut groß/klein erkannt) wachsen nur: Maximum (deep).
    const ua = typeof a.u === 'string' ? a.u : '', ub = typeof b.u === 'string' ? b.u : '';
    if (ua || ub) out.u = ua >= ub ? ua : ub; else delete out.u;
    return out;
  }
  /** Obergrenzen je Spiel (Lerninhalte) bzw. insgesamt (Wörter): Parameter o.itemMax / o.vocabMax, sonst die Werte der App
      (LT.progress.ITEM_MAX / VOCAB_MAX – EINE Quelle, damit Zusammenführen nie stärker kappt als die App selbst), sonst 200 / 1500. */
  function limitOf(o, name, key, dflt) {
    const v = o && Number(o[name]);
    if (v > 0) return v;
    try { const P = root.LT && root.LT.progress; if (P && Number(P[key]) > 0) return Number(P[key]); } catch (e) { /* egal */ }
    return dflt;
  }
  /** Obergrenze der Lerninhalte EINES Spiels: Parameter o.itemMax, sonst LT.progress.itemMax(Spiel) (def.itemMax, bis 500), sonst wie oben. */
  function itemLimit(o, game) {
    const v = o && Number(o.itemMax);
    if (v > 0) return v;
    try { const P = root.LT && root.LT.progress; if (P && typeof P.itemMax === 'function') { const n = Number(P.itemMax(game)); if (n > 0) return n; } } catch (e) { /* egal */ }
    if (has(ITEM_MAX_FIXED, game)) return ITEM_MAX_FIXED[game];
    return limitOf(o, 'itemMax', 'ITEM_MAX', 200);
  }
  /** Feste Obergrenzen für Spiele, deren Definition (def.itemMax) nicht überall geladen ist (Node-Tests, Konto-Abgleich vor dem Spiel). EINE Quelle: LT.progress.itemMax liest sie auch. */
  const ITEM_MAX_FIXED = { lesetreppe: 400 };
  M.ITEM_MAX_FIXED = ITEM_MAX_FIXED;
  function mergeItems(a, b, o) {
    const out = {};
    union(a, b).forEach((game) => {
      const ga = isObj(a) ? a[game] : undefined, gb = isObj(b) ? b[game] : undefined;
      if (!isObj(ga) || !isObj(gb)) { put(out, game, isObj(ga) ? ga : gb); return; }
      const m = {};
      union(ga, gb).forEach((k) => put(m, k, mergeItem(ga[k], gb[k])));
      const keys = Object.keys(m);
      const max = itemLimit(o, game);
      if (keys.length > max) {
        keys.sort((x, y) => num(m[y].b) - num(m[x].b) || num(m[x].t) - num(m[y].t) || cmpStr(x, y));
        keys.slice(0, keys.length - max).forEach((k) => delete m[k]);
      }
      put(out, game, m);
    });
    return out;
  }
  function mergeVocab(a, b, o) {
    const out = Object.create(null);
    union(a, b).forEach((k) => {
      const x = isObj(a) ? a[k] : undefined, y = isObj(b) ? b[k] : undefined;
      if (!isObj(x) && !isObj(y)) return;
      put(out, k, !isObj(x) ? y : !isObj(y) ? x : { n: Math.max(num(x.n), num(y.n)), t: Math.max(num(x.t), num(y.t)) });
    });
    const keys = Object.keys(out);
    const max = limitOf(o, 'vocabMax', 'VOCAB_MAX', 1500);
    if (keys.length > max) keys.sort((x, y) => num(out[x].t) - num(out[y].t) || cmpStr(x, y)).slice(0, keys.length - max).forEach((k) => delete out[k]);
    return out;
  }
  /**
   * Einstellungen: je Schlüssel gewinnt der jüngere Stempel. Ohne Stempel (Stand von vor der Umstellung) gilt der Zeitpunkt der
   * letzten Inhaltsänderung des Profils (savedAt) als Stempel – „das Profil mit dem späteren savedAt“. Ein echter Stempel schlägt dabei immer einen fehlenden (der unbestempelte Wert ist ein Standardwert oder Altbestand). Nur bei gleichem Zeitpunkt
   * entscheidet der Inhalt (kanonischer Text), damit das Ergebnis nie von der Reihenfolge abhängt.
   * Damit das auch zusammengesetzt (assoziativ) stimmt, bekommt ein Schlüssel, bei dem wirklich etwas zu entscheiden war (Werte
   * verschieden, nur eine Seite kennt ihn, oder eine Seite hat einen Stempel), im Ergebnis den wirksamen Stempel; zwei Stände ohne Stempel
   * mit gleichem Wert bleiben ohne (Zusammenführen mit sich selbst ändert nichts).
   */
  const WEAK = 1e15; // savedAt − WEAK < 0 < jeder echte Stempel (Date.now()): ein bewusst gesetzter Wert schlägt immer einen unbestempelten (z. B. Standardwert eines anderen Tabs)
  function mergeSettings(a, b) {
    const sa = isObj(a.settings) ? a.settings : {}, sb = isObj(b.settings) ? b.settings : {};
    const ta = isObj(a.settingsT) ? a.settingsT : {}, tb = isObj(b.settingsT) ? b.settingsT : {};
    const Ta = num(a.savedAt), Tb = num(b.savedAt);
    const out = {}, outT = {}, Tm = Math.max(Ta, Tb); // (savedAt des Ergebnisses = das spätere)
    // Ein schwacher Stempel (ohne echten) ist überflüssig, wenn er ohnehin dem savedAt des Ergebnisses entspricht – so ändert sich beim Einspielen
    // eines Kontostands, der nur einen Schlüssel mehr/weniger kennt, nichts am Inhalt (kein Schreibvorgang, kein neues savedAt)
    const stamp = (k, e) => { if (e < 0 && e + WEAK === Tm) return; put(outT, k, e); };
    union(ta, tb).forEach((k) => { if (!has(sa, k) && !has(sb, k)) put(outT, k, Math.max(num(ta[k]), num(tb[k]))); }); // Stempel ohne Wert: wie bisher
    union(sa, sb).forEach((k) => {
      const ha = has(sa, k), hb = has(sb, k), stA = has(ta, k), stB = has(tb, k);
      const ea = stA ? num(ta[k]) : Ta - WEAK, eb = stB ? num(tb[k]) : Tb - WEAK; // wirksamer Stempel (ohne Stempel: „schwach“, unter jedem echten)
      if (ha && hb) {
        if (!stA && !stB && canon(sa[k]) === canon(sb[k])) { put(out, k, sa[k]); return; }
        const c = cmpNum(ea, eb) || cmpStr(canon(sa[k]), canon(sb[k]));
        put(out, k, c >= 0 ? sa[k] : sb[k]);
        stamp(k, Math.max(ea, eb));
      } else {
        put(out, k, ha ? sa[k] : sb[k]);
        stamp(k, ha ? ea : eb);
      }
    });
    return { settings: out, settingsT: outT };
  }
  function mergeStamps(a, b) { // { id: ms } – frühester Zeitpunkt (Freischaltung gilt ab dem ersten Mal)
    const out = {};
    union(a, b).forEach((k) => {
      const x = num(isObj(a) ? a[k] : 0), y = num(isObj(b) ? b[k] : 0);
      put(out, k, x && y ? Math.min(x, y) : x || y || (has(isObj(a) ? a : {}, k) ? a[k] : b[k]));
    });
    return out;
  }
  function mergeUnlockMap(a, b) {
    const out = {};
    ['games', 'islands', 'flags'].forEach((k) => { out[k] = mergeStamps(isObj(a) ? a[k] : {}, isObj(b) ? b[k] : {}); });
    union(a, b).filter((k) => ['games', 'islands', 'flags'].indexOf(k) < 0).forEach((k) => put(out, k, deep(isObj(a) ? a[k] : undefined, isObj(b) ? b[k] : undefined)));
    return out;
  }
  const bucketOf = (kind) => (kind === 'game' ? 'games' : kind === 'island' ? 'islands' : 'flags');
  function mergeQueue(a, b, seen) {
    const m = new Map();
    (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).forEach((q) => {
      if (!isObj(q)) return;
      const bk = bucketOf(q.kind);
      const key = bk === 'flags' ? q.kind : q.id;
      if (isObj(seen) && isObj(seen[bk]) && seen[bk][key]) return; // schon gefeiert
      const c = q.kind + '|' + q.id;
      if (!m.has(c) || canon(q) > canon(m.get(c))) m.set(c, q);
    });
    return Array.from(m.keys()).sort().map((c) => m.get(c));
  }
  /** Tagesabenteuer: die Auswahl nach mergeTag; v ('JJJJ-MM-TT Spiel', an welchen Tagen etwas Längeres dabei war) ist für sich eine Vereinigung, die 14 jüngsten. */
  function mergeAdventure(a, b) {
    if (!isObj(a)) return isObj(b) ? b : a === undefined ? b : a;
    if (!isObj(b)) return a;
    const ohneV = (x) => { const o = Object.assign({}, x); delete o.v; return o; };
    const v = Array.from(new Set([a, b].reduce((l, x) => l.concat(Array.isArray(x.v) ? x.v.map(String) : []), []))).sort().slice(-14);
    const out = Object.assign({}, mergeTag(ohneV(a), ohneV(b)));
    if (v.length) out.v = v;
    return out;
  }
  function mergeTag(a, b) {
    const da = String(a.date || ''), db = String(b.date || '');
    if (da !== db) return da > db ? a : b;
    const done = [];
    const n = Math.max((a.done || []).length, (b.done || []).length);
    // gleiche Tagesauswahl: erledigte Stationen vereinigen; verschiedene Auswahl: die mit mehr Erledigtem (sonst kanonisch)
    const sameGames = canon(a.games) === canon(b.games);
    const cnt = (x) => (x.done || []).filter(Boolean).length + (x.rewarded ? 100 : 0);
    if (!sameGames) { const c = cmpNum(cnt(a), cnt(b)) || cmpStr(canon(a), canon(b)); return c >= 0 ? a : b; }
    for (let i = 0; i < n; i++) done.push(!!((a.done || [])[i] || (b.done || [])[i]));
    const out = Object.assign({}, a, { done, rewarded: !!(a.rewarded || b.rewarded) });
    const lang = [a.lang, b.lang].filter(Boolean).map(String).sort().pop(); // die längere Station (gleiche Auswahl: praktisch immer dieselbe)
    if (lang) out.lang = lang; else delete out.lang;
    return out;
  }
  function mergeOnce(a, b) { // { art: { date, ids: [] } }
    const out = {};
    union(a, b).forEach((k) => {
      const x = isObj(a) ? a[k] : undefined, y = isObj(b) ? b[k] : undefined;
      if (!isObj(x) || !isObj(y)) { put(out, k, isObj(x) ? x : y); return; }
      if (x.date !== y.date) { put(out, k, String(x.date) > String(y.date) ? x : y); return; }
      put(out, k, { date: x.date, ids: Array.from(new Set((x.ids || []).concat(y.ids || []))).sort() });
    });
    return out;
  }
  function mergeRound(a, b) { // Runden-Journal: das jüngere (s = Startzeit); bei gleichem Start: beendet gewinnt, die längere Liste
    if (!isObj(a)) return b;
    if (!isObj(b)) return a;
    if (num(a.s) !== num(b.s)) return num(a.s) > num(b.s) ? a : b;
    const out = deep(a, b);
    out.done = (a.done || b.done) ? 1 : 0;
    out.r = (a.r || []).length >= (b.r || []).length ? (a.r || []) : (b.r || []);
    return out;
  }
  const minNonEmpty = (x, y) => (x && y ? Math.min(x, y) : x || y || 0);

  /* ---------------- Ruhige Übungen (profile.fokus, siehe js/core/fokus.js) ---------------- */
  /** Höchstzahl der Einträge je Spiel (auch in LT.fokus). */
  M.FOKUS_MAX = 40;
  M.FOKUS_MAX_VERGLEICH = 12; // Vergleichsrunden (m) zählen für sich: Häufiges Spielen verdrängt sie nicht, sonst fehlte nach vier Wochen der frühere Wert
  const fokusGruppe = (e) => e.g + (num(e.m) ? '|m' : '');
  const fokusGrenze = (e) => (num(e.m) ? M.FOKUS_MAX_VERGLEICH : M.FOKUS_MAX);
  /** Startzeit eines Eintrags: steht im Schlüssel (<Gerät>-<Start>), damit beide Seiten sie nie verschieden sehen. */
  const fokusStart = (k) => num(String(k).slice(String(k).lastIndexOf('-') + 1));
  const fokusOk = (e) => isObj(e) && typeof e.g === 'string' && !!e.g;
  /** Einträge je Spiel auf die jüngsten kürzen (nach Startzeit, bei Gleichstand nach Schlüssel; rein). */
  function capFokus(r) {
    const byGame = new Map();
    keysOf(r).filter((k) => fokusOk(r[k])).forEach((k) => { const g = fokusGruppe(r[k]); if (!byGame.has(g)) byGame.set(g, []); byGame.get(g).push(k); });
    const out = {};
    byGame.forEach((ks) => ks.sort((x, y) => cmpNum(fokusStart(y), fokusStart(x)) || cmpStr(x, y)).slice(0, fokusGrenze(r[ks[0]])).forEach((k) => put(out, k, r[k])));
    return out;
  }
  M.capFokus = capFokus;
  /** Derselbe Eintrag auf beiden Seiten: ganz oder gar nicht (keine Mischung) – beendet vor abgebrochen, dann der längere, dann der Inhalt. */
  const fokusRang = (x, y) => cmpNum(num(x.e), num(y.e)) || cmpNum(num(x.s), num(y.s)) || cmpStr(canon(x), canon(y));
  function mergeFokus(a, b) {
    if (!isObj(a) && !isObj(b)) return undefined;
    a = isObj(a) ? a : {}; b = isObj(b) ? b : {};
    const out = {};
    union(a, b).forEach((k) => { if (k !== 'r' && k !== 'a') put(out, k, deep(a[k], b[k])); }); // Felder späterer Fassungen
    const r = {};
    union(a.r, b.r).forEach((k) => {
      const x = isObj(a.r) ? a.r[k] : null, y = isObj(b.r) ? b.r[k] : null;
      if (!fokusOk(x)) { if (fokusOk(y)) put(r, k, y); return; }
      put(r, k, !fokusOk(y) || fokusRang(x, y) >= 0 ? x : y);
    });
    out.r = capFokus(r);
    const first = {};
    union(a.a, b.a).forEach((g) => {
      const x = isObj(a.a) ? a.a[g] : null, y = isObj(b.a) ? b.a[g] : null;
      if (!isObj(x)) { if (isObj(y)) put(first, g, y); return; }
      put(first, g, !isObj(y) || (cmpNum(num(x.t), num(y.t)) || cmpStr(canon(x), canon(y))) <= 0 ? x : y);
    });
    if (Object.keys(first).length) out.a = first;
    return clone(out);
  }
  M.mergeFokus = mergeFokus;

  /** Enthält die Galerie m alles von q (Arbeiten, gefärbte Flächen, nicht zurückgenommene oder gelöschte Striche)? */
  function galleryCovers(m, q) {
    m = isObj(m) ? m : {};
    for (const id of keysOf(q.rm)) {
      const y = q.rm[id], x = isObj(m.rm) ? m.rm[id] : null;
      if (!isObj(y)) continue;
      if (!isObj(x)) return false;
      const have = new Set(Array.isArray(x.f) ? x.f.map(Number) : []);
      if ((Array.isArray(y.f) ? y.f : []).some((i) => !have.has(Number(i)) && !(num(x.d) > 0))) return false;
      if (num(y.d) > 0 && !(num(x.d) > 0)) return false;
    }
    for (const k of keysOf(q.at)) {
      const y = q.at[k], x = isObj(m.at) ? m.at[k] : null;
      if (!isObj(y) || !isObj(y.s)) continue;
      const c = isObj(x) ? num(x.c) : 0;
      for (const id of Object.keys(y.s)) {
        if (!y.s[id] || strokeTs(id) <= num(y.c) || strokeTs(id) <= c) continue;
        if (!isObj(x) || !isObj(x.s) || !has(x.s, id)) return false;
      }
    }
    return true;
  }

  /** Zwei Profile zusammenführen. */
  /* ---------------- Klasse 4: Fertigkeiten (profile.k4.skills, siehe js/games/klasse4/_k4.js) ---------------- */
  /** Eine Fertigkeit { lv, n, ok, streak, t, due?, rep? }: die jüngere Änderung (t) gewinnt Stufe, Serie und Wiederholung;
      bei gleichem t entscheidet der Inhalt dieser Felder (kanonisch, symmetrisch + assoziativ); n und ok sind Zähler (Maximum). */
  function skillCore(s) { return canon({ lv: s.lv, streak: s.streak, due: s.due, rep: s.rep }); }
  function mergeSkill(x, y) {
    if (!isObj(x)) return clone(y);
    if (!isObj(y)) return clone(x);
    const c = cmpNum(num(x.t), num(y.t)) || cmpStr(skillCore(x), skillCore(y));
    const out = clone(c >= 0 ? x : y);
    out.n = Math.max(num(x.n), num(y.n));
    out.ok = Math.max(num(x.ok), num(y.ok));
    out.t = Math.max(num(x.t), num(y.t));
    if (has(x, 'mx') || has(y, 'mx')) out.mx = Math.max(num(x.mx), num(y.mx)); // höchste erreichte Stufe: Maximum
    return out;
  }
  /* ---------------- Klasse 4: Sammeln und Ziele (profile.k4.*, siehe js/games/klasse4/_sammeln.js) ----------------
     Alles, was ein Kind verdient, geht beim Zusammenführen nie verloren und zählt nie doppelt:
       cards  { Karte: Anzahl }      Maximum je Karte (Doppelte = Anzahl − 1)
       pk     { e: { Paket-Id: ms }, o: { Paket-Id: [Karten] } }   verdiente Pakete (Vereinigung) und geöffnete Pakete (Vereinigung der Karten);
                                     Paket-Ids sind aus Anlass und Datum bestimmt („m:2026-05-01“, „b:run10“): zwei Geräte verdienen dasselbe Paket nur einmal
       sh, ss, gr  { Schreiber: n }  Zähler je Schreiber (Glanzpunkte verdient / ausgegeben, gute Runden), Maximum je Schreiber, Summe zählt
       bd     { Abzeichen: Datum }   Vereinigung, bei beiden Seiten das frühere Datum
       rec    { Schlüssel: { v, d } } Bestleistung: der höhere Wert, bei Gleichstand das frühere Datum
       cnt    { Zähler: n }          Maximum (je Gerät allein exakt; mehrere Geräte: untere Schranke)
       act    [Tage]                  Vereinigung (die letzten 120 Tage)
       days   { Tag: { Schreiber: { l, p, a: {Bereich: s}, kt: {Art: s} } } }  Maximum je Feld, die letzten 21 Tage
       ms     { Tag: { defs, c, p, ok, rw } }  Tagesmissionen: gleiche Definition (der größere kanonische Text gewinnt), Fortschritt Maximum, erfüllt = früheste Zeit,
                                     Belohnung abgeholt = Vereinigung; die letzten 14 Tage
       sb     { s, b, k }             Sticker-Stand beim Wechsel zu Klasse 4: der mit den meisten Stickern (dann Sternen, Bonus) gewinnt  */
  const keepLast = (o, n) => { if (!isObj(o)) return o; const ks = Object.keys(o).sort(); while (ks.length > n) delete o[ks.shift()]; return o; };
  function mergeBests(a, b) { // { Schlüssel: { v, d } }
    const out = {};
    union(a, b).forEach((k) => {
      const x = isObj(a) ? a[k] : undefined, y = isObj(b) ? b[k] : undefined;
      if (!isObj(x)) { put(out, k, clone(y)); return; }
      if (!isObj(y)) { put(out, k, clone(x)); return; }
      const dx = String(x.d || ''), dy = String(y.d || '');
      const c = cmpNum(num(x.v), num(y.v)) || (dx === dy ? 0 : dx < dy ? 1 : -1) || cmpStr(canon(x), canon(y)); // höher gewinnt; bei Gleichstand das frühere Datum
      put(out, k, clone(c >= 0 ? x : y));
    });
    return out;
  }
  function mergeEarliest(a, b) { // { Schlüssel: Datum } – frühestes
    const out = {};
    union(a, b).forEach((k) => {
      const x = isObj(a) && has(a, k) ? String(a[k] || '') : '', y = isObj(b) && has(b, k) ? String(b[k] || '') : '';
      put(out, k, x && y ? (x < y ? x : y) : x || y);
    });
    return out;
  }
  function mergeMissionDay(x, y) {
    if (!isObj(x)) return clone(y);
    if (!isObj(y)) return clone(x);
    const out = {};
    if (has(x, 'defs') || has(y, 'defs')) out.defs = clone(prefer(x.defs, y.defs, 0, 0));
    if (has(x, 'c') && has(y, 'c')) out.c = Math.min(num(x.c), num(y.c)); else if (has(x, 'c') || has(y, 'c')) out.c = has(x, 'c') ? x.c : y.c;
    if (has(x, 'p') || has(y, 'p')) out.p = deep(isObj(x.p) ? x.p : {}, isObj(y.p) ? y.p : {});
    if (has(x, 'ok') || has(y, 'ok')) {
      const ok = {};
      union(x.ok, y.ok).forEach((k) => { const u = num(isObj(x.ok) ? x.ok[k] : 0), v = num(isObj(y.ok) ? y.ok[k] : 0); put(ok, k, u && v ? Math.min(u, v) : u || v); });
      out.ok = ok;
    }
    if (has(x, 'rw') || has(y, 'rw')) out.rw = deep(isObj(x.rw) ? x.rw : {}, isObj(y.rw) ? y.rw : {});
    union(x, y).filter((k) => ['defs', 'c', 'p', 'ok', 'rw'].indexOf(k) < 0).forEach((k) => put(out, k, deep(isObj(x) ? x[k] : undefined, isObj(y) ? y[k] : undefined)));
    return out;
  }
  function mergeMissions(a, b) {
    const out = {};
    union(a, b).forEach((d) => put(out, d, mergeMissionDay(isObj(a) ? a[d] : undefined, isObj(b) ? b[d] : undefined)));
    return keepLast(out, 14);
  }
  const sbRank = (s) => [num(s && s.k), num(s && s.s), num(s && s.b)];
  function mergeSb(a, b) {
    if (!isObj(a)) return clone(b);
    if (!isObj(b)) return clone(a);
    const ra = sbRank(a), rb = sbRank(b);
    const c = cmpNum(ra[0], rb[0]) || cmpNum(ra[1], rb[1]) || cmpNum(ra[2], rb[2]);
    return clone(c >= 0 ? a : b);
  }
  /* ---------------- Klasse 4: Mal-Spiele (profile.k4.gallery, siehe js/games/klasse4/_mal.js) ----------------
     gallery.rm  { Arbeit-Id: { m, t, b, a, f, d } }   „Rechne & male“: f = gefärbte Flächen (Vereinigung, wächst nur), d = fertig (früheste Zeit),
                                  a = zugewiesene Aufgaben je noch ungefärbter Fläche, b = Farbgrenzen (bei Streit gewinnt der größere kanonische Text:
                                  symmetrisch und zusammensetzbar); nach d entfallen a und b, gefärbte Flächen brauchen kein a mehr (Normalform)
     gallery.at  { Platz: { s, c, p, pt, t } }          „Spiegel-Atelier“: s = Striche { Id: Kurzcode | '' } (Vereinigung; '' = zurückgenommen gewinnt),
                                  c = Löschzeit (Maximum; Striche mit Zeit ≤ c sind weg – Normalform), p/pt = Papier mit Zeit (spätere Wahl gewinnt), t = Maximum
     Ein Strich geht nie verloren, außer das Kind nimmt ihn zurück oder löscht das Bild. */
  const strokeTs = (id) => parseInt(String(id).slice(0, 8), 36) || 0;
  const bigger = (x, y) => (cmpStr(canon(x), canon(y)) >= 0 ? x : y);
  function mergeSlot(x, y) {
    if (!isObj(x)) return clone(y);
    if (!isObj(y)) return clone(x);
    const out = {};
    const known = ['s', 'c', 'p', 'pt', 't'];
    union(x, y).filter((k) => known.indexOf(k) < 0).forEach((k) => put(out, k, deep(clone(x[k]), clone(y[k]))));
    const c = Math.max(num(x.c), num(y.c));
    const s = {};
    union(x.s, y.s).forEach((id) => {
      if (strokeTs(id) <= c) return;
      const u = isObj(x.s) && has(x.s, id) ? x.s[id] : undefined, v = isObj(y.s) && has(y.s, id) ? y.s[id] : undefined;
      put(s, id, u === undefined ? v : v === undefined ? u : (u === '' || v === '') ? '' : bigger(u, v));
    });
    if (has(x, 'c') || has(y, 'c')) out.c = c;
    if (has(x, 's') || has(y, 's')) out.s = s;
    const ta = num(x.pt), tb = num(y.pt);
    if (has(x, 'p') || has(y, 'p')) out.p = ta > tb ? (has(x, 'p') ? num(x.p) : num(y.p)) : tb > ta ? (has(y, 'p') ? num(y.p) : num(x.p)) : Math.max(num(x.p), num(y.p));
    if (has(x, 'pt') || has(y, 'pt')) out.pt = Math.max(ta, tb);
    if (has(x, 't') || has(y, 't')) out.t = Math.max(num(x.t), num(y.t));
    return out;
  }
  const normWork = (w) => {
    if (!isObj(w)) return w;
    const f = Array.isArray(w.f) ? w.f : [];
    if (isObj(w.a)) { f.forEach((i) => { delete w.a[i]; }); if (!Object.keys(w.a).length) delete w.a; }
    if (num(w.d) > 0) { delete w.a; delete w.b; }
    return w;
  };
  function mergeWork(x, y) {
    if (!isObj(x)) return normWork(clone(y));
    if (!isObj(y)) return normWork(clone(x));
    const out = {};
    const known = ['m', 't', 'b', 'a', 'f', 'd'];
    union(x, y).filter((k) => known.indexOf(k) < 0).forEach((k) => put(out, k, deep(clone(x[k]), clone(y[k]))));
    if (has(x, 'm') || has(y, 'm')) out.m = !has(x, 'm') ? y.m : !has(y, 'm') ? x.m : bigger(x.m, y.m);
    if (has(x, 't') || has(y, 't')) out.t = Math.max(num(x.t), num(y.t));
    if (has(x, 'b') || has(y, 'b')) out.b = clone(!has(x, 'b') ? y.b : !has(y, 'b') ? x.b : bigger(x.b, y.b));
    const f = new Set();
    [x.f, y.f].forEach((l) => { if (Array.isArray(l)) l.forEach((i) => { if (isFinite(Number(i))) f.add(Number(i)); }); });
    if (has(x, 'f') || has(y, 'f')) out.f = Array.from(f).sort((p, q) => p - q);
    const dd = [num(x.d), num(y.d)].filter((v) => v > 0);
    if (dd.length) out.d = Math.min(...dd);
    if (has(x, 'a') || has(y, 'a')) {
      const a = {};
      union(x.a, y.a).forEach((i) => {
        const u = isObj(x.a) && has(x.a, i) ? x.a[i] : undefined, v = isObj(y.a) && has(y.a, i) ? y.a[i] : undefined;
        put(a, i, clone(u === undefined ? v : v === undefined ? u : bigger(u, v)));
      });
      out.a = a;
    }
    return normWork(out);
  }
  function mergeGallery(a, b) {
    if (!isObj(a)) return clone(b);
    if (!isObj(b)) return clone(a);
    const out = {};
    union(a, b).filter((k) => k !== 'rm' && k !== 'at').forEach((k) => put(out, k, deep(clone(a[k]), clone(b[k]))));
    const each = (key, fn) => {
      if (!has(a, key) && !has(b, key)) return;
      const o = {};
      union(a[key], b[key]).forEach((id) => put(o, id, fn(isObj(a[key]) ? a[key][id] : undefined, isObj(b[key]) ? b[key][id] : undefined)));
      out[key] = o;
    };
    each('rm', mergeWork);
    each('at', mergeSlot);
    return out;
  }
  M.gallery = mergeGallery;
  /** Code-Labor (profile.k4.code: st { Level: Sterne }, hi, g, skins [Kennungen], sel): enthält m alles aus q? (Sterne, hi, g nicht kleiner; Roboter Obermenge; Wahl nicht älter) */
  function codeCovers(m, q) {
    if (!isObj(q)) return true;
    if (!isObj(m)) return false;
    const geq = (x, y) => num(x) >= num(y);
    if (!geq(m.hi, q.hi) || !geq(m.g, q.g)) return false;
    if (isObj(q.st)) for (const id of Object.keys(q.st)) { if (!isObj(m.st) || !geq(m.st[id], q.st[id])) return false; }
    const have = new Set(Array.isArray(m.skins) ? m.skins : []);
    if ((Array.isArray(q.skins) ? q.skins : []).some((id) => !have.has(id))) return false;
    if (typeof q.sel === 'string' && q.sel && !(typeof m.sel === 'string' && m.sel >= q.sel)) return false;
    return true;
  }
  M.codeCovers = codeCovers;
  /** Forscher-Labor (profile.k4.fo: { Einheit: { c: [gelesene Karten], x: [geschaffte Versuche], … } }): Vereinigung der Listen. Ein beschädigter Stand (z. B. x als Objekt
      statt Liste) verdrängt nie die gültige Liste der anderen Seite. */
  function mergeFo(a, b) {
    const out = {};
    union(isObj(a) ? a : {}, isObj(b) ? b : {}).forEach((u) => {
      const ua = isObj(a) && isObj(a[u]) ? a[u] : {}, ub = isObj(b) && isObj(b[u]) ? b[u] : {};
      const rest = (o) => { const r = {}; Object.keys(o).forEach((k) => { if (k !== 'c' && k !== 'x') r[k] = o[k]; }); return r; };
      const e = deep(rest(ua), rest(ub));
      ['c', 'x'].forEach((k) => {
        const la = Array.isArray(ua[k]) ? ua[k] : null, lb = Array.isArray(ub[k]) ? ub[k] : null;
        if (la || lb) e[k] = deep(la || [], lb || []);
      });
      put(out, u, isObj(e) ? e : {});
    });
    return out;
  }
  M.fo = mergeFo;
  function mergeK4(a, b) {
    if (!isObj(a)) return clone(b);
    if (!isObj(b)) return clone(a);
    const out = deep(a, b); // unbekannte Felder (v …), Zähler (cards, cnt, sh, ss, gr), pk (Vereinigung) wie üblich
    const sk = {};
    union(a.skills, b.skills).forEach((k) => put(sk, k, mergeSkill(isObj(a.skills) ? a.skills[k] : undefined, isObj(b.skills) ? b.skills[k] : undefined)));
    out.skills = sk;
    if (has(a, 'sb') || has(b, 'sb')) out.sb = mergeSb(a.sb, b.sb);
    if (has(a, 'bd') || has(b, 'bd')) out.bd = mergeEarliest(a.bd, b.bd);
    if (has(a, 'rec') || has(b, 'rec')) out.rec = mergeBests(a.rec, b.rec);
    if (has(a, 'act') || has(b, 'act')) { const s = Array.from(new Set((Array.isArray(a.act) ? a.act : []).concat(Array.isArray(b.act) ? b.act : []).map(String))).sort(); out.act = s.slice(-120); }
    if (has(a, 'days') || has(b, 'days')) out.days = keepLast(deep(isObj(a.days) ? a.days : {}, isObj(b.days) ? b.days : {}), 21);
    if (has(a, 'ms') || has(b, 'ms')) out.ms = mergeMissions(a.ms, b.ms);
    if (has(a, 'gallery') || has(b, 'gallery')) out.gallery = mergeGallery(a.gallery, b.gallery);
    if (has(a, 'fo') || has(b, 'fo')) out.fo = mergeFo(a.fo, b.fo);
    return out;
  }
  M.k4 = mergeK4;

  /* ---------------- Lese-Treppe (profile.lesen, Konzept 6.4, AP3) ----------------
     NUR monotone Felder, jeder Zähler je Schreiber: Ein Maximum über Zähler VERSCHIEDENER Schreiber könnte Wertepaare erzeugen, die nie
     vorkamen (Prüfbericht M1: 9 von 9 auf Gerät X, 3 von 10 auf Gerät Y ergäbe 9 von 10 = Wertung). Hier steht jeder Schreiber für sich
     (nachweis[stufe][tag][schreiber]); je Zahl eines Schreibers gilt das Maximum, weil alle Zahlen eines Schreibers nur wachsen. Die Flags
     w/wt (Wertung) werden nie neu berechnet, sondern nur übernommen: Das Zusammenführen erzeugt so weder eine Wertung noch einen Aufstieg,
     den nicht ein einzelner Schreiber erreicht hat. Die Stufe wird aus check.maxStart und sicher berechnet (beide wachsen nur): sie sinkt nie.
     Kürzen („die 60 jüngsten Tage je Stufe“) ist das Behalten der größten Schlüssel einer Vereinigung und verträgt sich daher mit
     Vertauschen und Zusammensetzen (top-k einer Vereinigung); der Aufstieg steht in `sicher` und geht dadurch nicht verloren.
     Belege (nachweis[stufe][tag][schreiber].b[sitzung]) und `gezeigt` { key: ms } folgen der allgemeinen Regel (Zahlen Maximum, Objekte rekursiv).
     Daten früherer Fassungen (Tage mit Wertung) gehen auch durch das Kürzen nicht verloren: jeder Stand führt die Liste
     `wertTage` { stufe: ['JJJJ-MM-TT', …] }: Vereinigung der Listen beider Seiten und aller Tage mit Wertung (ein Schreiber mit w = 1), die in nachweis stehen, BEVOR gekürzt
     wird. Eine reine Vereinigung (kommutativ, assoziativ, idempotent, wächst nur); sie hängt nie vom Inhalt eines gekürzten Zwischenstands ab. */
  /** Reihenfolge der Stufen (muss zu LT.lesenDaten.STUFEN passen: tests/suites/lesen-speichern.js prüft das). */
  const LESEN_STUFEN = ['1', '2', '3', '4a', '4b', '5a', '5b', '6', '7a', '7b', '8a', '8b', '9', '10'];
  M.LESEN_STUFEN = LESEN_STUFEN;
  const LESEN_TAGE = 60, LESEN_TAGE_GESAMT = 90; // LESEN_TAGE = SCHWELLEN.tage.hoechstensJeStufe (tests/suites/lesen-speichern.js prüft die Gleichheit)
  const lesenRang = (s) => LESEN_STUFEN.indexOf(String(s));
  /** Die höhere von zwei Stufen-Kennungen (unbekannte stehen unten, bei Gleichstand der Text). */
  const lesenHoeher = (x, y) => (cmpNum(lesenRang(x), lesenRang(y)) || cmpStr(String(x), String(y))) >= 0 ? x : y;
  /** Der frühere vorhandene (positive) Zeitpunkt; undefined, wenn keiner. */
  function minPos(x, y) {
    const px = num(x) > 0, py = num(y) > 0;
    return px && py ? Math.min(num(x), num(y)) : px ? num(x) : py ? num(y) : undefined;
  }
  /** Zeitpunkt-Karte { schlüssel: ms }: je Schlüssel der frühere Zeitpunkt (Vereinigung). */
  function mergeEarliestMs(a, b) {
    const out = {};
    union(a, b).forEach((k) => { const v = minPos(isObj(a) ? a[k] : undefined, isObj(b) ? b[k] : undefined); if (v !== undefined) put(out, k, v); });
    return out;
  }
  /** Zähler-Eintrag eines Schreibers: je Zahl Maximum, anderes (unbekannte Felder) wie üblich. */
  function mergeWriterRecord(x, y) {
    if (!isObj(x)) return isObj(y) ? clone(y) : undefined;
    if (!isObj(y)) return clone(x);
    const out = {};
    union(x, y).forEach((k) => put(out, k, deep(x[k], y[k])));
    return out;
  }
  /** Hat an diesem Tag (Einträge je Schreiber) ein Schreiber eine Wertung (w = 1)? */
  const lesenTagMitWertung = (rec) => isObj(rec) && Object.keys(rec).some((s) => isObj(rec[s]) && rec[s].w === 1);
  /** Tage mit Wertung einer Stufe eines Standes: die Liste wertTage[stufe] und alle Tage in nachweis[stufe] mit w = 1 (ungekürzt, wie der Stand sie gerade hat). */
  function lesenWertTage(l, st) {
    const out = [];
    if (isObj(l) && isObj(l.wertTage) && Array.isArray(l.wertTage[st])) l.wertTage[st].forEach((t) => { if (typeof t === 'string' && t) out.push(t); });
    if (isObj(l) && isObj(l.nachweis) && isObj(l.nachweis[st])) Object.keys(l.nachweis[st]).forEach((t) => { if (lesenTagMitWertung(l.nachweis[st][t])) out.push(t); });
    return out;
  }
  /** { tag: { schreiber: Eintrag } } mit den `keep` jüngsten Tagen (Schlüssel 'JJJJ-MM-TT' sortieren wie die Zeit). */
  function mergeDays(a, b, keep) {
    const out = {};
    union(a, b).forEach((tag) => {
      const x = isObj(a) && isObj(a[tag]) ? a[tag] : {}, y = isObj(b) && isObj(b[tag]) ? b[tag] : {};
      const w = {};
      union(x, y).forEach((s) => { const r = mergeWriterRecord(x[s], y[s]); if (r !== undefined) put(w, s, r); });
      put(out, tag, w);
    });
    Object.keys(out).sort().slice(0, Math.max(0, Object.keys(out).length - keep)).forEach((k) => delete out[k]);
    return out;
  }
  /** { schlüssel: { schreiber: Zahl } } (fehler, paare, tage-ähnlich): je Schreiber das Maximum. */
  function mergeWriterCounts(a, b) {
    const out = {};
    union(a, b).forEach((k) => {
      const x = isObj(a) && isObj(a[k]) ? a[k] : {}, y = isObj(b) && isObj(b[k]) ? b[k] : {};
      const w = {};
      union(x, y).forEach((s) => put(w, s, Math.max(num(x[s]), num(y[s]))));
      put(out, k, w);
    });
    return out;
  }
  function mergeLesenCheck(a, b) {
    if (!isObj(a)) return isObj(b) ? clone(b) : undefined;
    if (!isObj(b)) return clone(a);
    // t, start vom jüngeren Check; bei gleichem t die höhere Startstufe (ein völlig gleicher Rang entscheidet der Text)
    const win = (cmpNum(num(a.t), num(b.t)) || cmpNum(lesenRang(a.start), lesenRang(b.start)) || cmpStr(String(a.start), String(b.start))) >= 0 ? a : b;
    const rest = (c) => { const r = {}; Object.keys(c).forEach((k) => { if (k !== 't' && k !== 'start' && k !== 'maxStart') r[k] = c[k]; }); return r; };
    const out = deep(rest(a), rest(b));
    if (has(win, 't')) out.t = win.t;
    if (has(win, 'start')) out.start = win.start;
    const ms = [a.maxStart, b.maxStart].filter((v) => typeof v === 'string' && v);
    if (ms.length) out.maxStart = ms.reduce(lesenHoeher);
    return out;
  }
  function mergeLesen(a, b, o) {
    if (!isObj(a)) return isObj(b) ? clone(b) : undefined;
    if (!isObj(b)) return clone(a);
    const KNOWN = ['v', 'check', 'nachweis', 'sicher', 'teilung', 'seit', 'klein', 'kleinVoll', 'kleinProbe', 'fehler', 'paare', 'schatz', 'tage', 'reakt', 'wertTage'];
    const rest = (c) => { const r = {}; Object.keys(c).forEach((k) => { if (KNOWN.indexOf(k) < 0) put(r, k, c[k]); }); return r; };
    const out = deep(rest(a), rest(b)); // unbekannte Felder späterer Versionen: wie üblich (Zahlen Maximum, Listen Vereinigung …)
    const keep = (o && Number(o.lesenTage) > 0) ? Math.floor(Number(o.lesenTage)) : LESEN_TAGE;
    if (has(a, 'v') || has(b, 'v')) out.v = Math.max(num(a.v), num(b.v));
    const ck = mergeLesenCheck(a.check, b.check);
    if (ck) out.check = ck;
    const nw = {};
    union(a.nachweis, b.nachweis).forEach((st) => put(nw, st, mergeDays(isObj(a.nachweis) ? a.nachweis[st] : undefined, isObj(b.nachweis) ? b.nachweis[st] : undefined, keep)));
    out.nachweis = nw;
    // wertTage: Vereinigung (vor dem Kürzen von nachweis gebildet), nie gekürzt; nur Stufen mit mindestens einem Tag
    const wt = {};
    Array.from(new Set(union(a.wertTage, b.wertTage).concat(union(a.nachweis, b.nachweis)))).sort().forEach((st) => {
      const tage = Array.from(new Set(lesenWertTage(a, st).concat(lesenWertTage(b, st)))).sort();
      if (tage.length) put(wt, st, tage);
    });
    if (Object.keys(wt).length) out.wertTage = wt;
    out.sicher = mergeEarliestMs(a.sicher, b.sicher);
    out.seit = mergeEarliestMs(a.seit, b.seit);
    out.schatz = mergeEarliestMs(a.schatz, b.schatz);
    ['klein', 'kleinVoll'].forEach((k) => { const v = minPos(a[k], b[k]); if (v !== undefined) out[k] = v; });
    // Teilung: höherer Zustand gewinnt, bei gleichem Zustand der spätere Tag – der Zustand sinkt nie
    const tl = {};
    union(a.teilung, b.teilung).forEach((st) => {
      const x = isObj(a.teilung) && isObj(a.teilung[st]) ? a.teilung[st] : null, y = isObj(b.teilung) && isObj(b.teilung[st]) ? b.teilung[st] : null;
      if (!x || !y) { put(tl, st, clone(x || y)); return; }
      const c = cmpNum(num(x.z), num(y.z)) || cmpStr(String(x.tag || ''), String(y.tag || '')) || cmpStr(canon(x), canon(y));
      put(tl, st, clone(c >= 0 ? x : y));
    });
    out.teilung = tl;
    out.kleinProbe = mergeDays(a.kleinProbe, b.kleinProbe, keep);
    // reakt (Fehlerreaktion, 4.6): { tag: { schreiber: { 'V:a|o': n, … } } }, je Zahl Maximum, die 14 jüngsten Tage (wie nachweis: Kürzen verträgt sich mit Vereinigen)
    if (has(a, 'reakt') || has(b, 'reakt')) out.reakt = mergeDays(a.reakt, b.reakt, 14);
    out.fehler = mergeWriterCounts(a.fehler, b.fehler);
    out.paare = mergeWriterCounts(a.paare, b.paare);
    const tg = {};
    union(a.tage, b.tage).forEach((tag) => {
      const x = isObj(a.tage) && isObj(a.tage[tag]) ? a.tage[tag] : {}, y = isObj(b.tage) && isObj(b.tage[tag]) ? b.tage[tag] : {};
      const w = {};
      union(x, y).forEach((s) => put(w, s, Math.max(num(x[s]), num(y[s]))));
      put(tg, tag, w);
    });
    Object.keys(tg).sort().slice(0, Math.max(0, Object.keys(tg).length - LESEN_TAGE_GESAMT)).forEach((k) => delete tg[k]);
    out.tage = tg;
    return out;
  }
  M.lesen = mergeLesen;
  /** Stufe aus profile.lesen berechnen (Kopie der Regel in treppe-kern.js, K.stufeBerechnet – nur für Tests und den Abgleich ohne Kern): erste Stufe ab check.maxStart, die nicht in sicher steht. */
  M.lesenStufe = function (l) {
    const ab = isObj(l) && isObj(l.check) && l.check.maxStart ? Math.max(0, lesenRang(l.check.maxStart)) : 0;
    for (let i = ab; i < LESEN_STUFEN.length; i++) if (!(isObj(l) && isObj(l.sicher) && l.sicher[LESEN_STUFEN[i]])) return LESEN_STUFEN[i];
    return LESEN_STUFEN[LESEN_STUFEN.length - 1];
  };

  M.profile = function (a, b, o) {
    if (!isObj(a)) return clone(b);
    if (!isObj(b)) return clone(a);
    const out = deep(a, b);
    // Zähler (mit Beitragsbuch)
    const base = o && isObj(o.base) ? o.base : null;
    const st = mergeCounter(a, b, 'stars', 'stars', base);
    const bo = mergeCounter(a, b, 'bonus', 'bonusStickers', base);
    out.stars = st.value;
    out.bonusStickers = bo.value;
    if (st.led || bo.led || isObj(a.led) || isObj(b.led)) {
      out.led = {};
      if (st.led) out.led.stars = st.led;
      if (bo.led) out.led.bonus = bo.led;
      union(a.led, b.led).filter((k) => k !== 'stars' && k !== 'bonus').forEach((k) => put(out.led, k, deep(isObj(a.led) ? a.led[k] : undefined, isObj(b.led) ? b.led[k] : undefined)));
    } else delete out.led;
    // Sticker
    const order = stickerOrder(o);
    out.stickers = mergeIdList(a.stickers, b.stickers, order);
    out.freshStickers = mergeIdList(a.freshStickers, b.freshStickers, order).filter((id) => out.stickers.indexOf(id) >= 0);
    // Name, Anlage
    const nameA = String(a.name || '').trim(), nameB = String(b.name || '').trim();
    // Name: wie eine Einstellung behandelt (mergeSettings): der nicht-leere gewinnt, sonst der des später gespeicherten Profils (savedAt bzw. nameT),
    // erst bei Gleichstand der Text – nicht mehr das Alphabet. (Der Name im Kinderverzeichnis, LT.profiles, ist maßgeblich und gewinnt beim Start.)
    const nameSide = (p, nm) => ({ settings: nm ? { n: p.name } : {}, settingsT: nm && isObj(p) && has(p, 'nameT') ? { n: p.nameT } : {}, savedAt: p.savedAt });
    const ns = mergeSettings(nameSide(a, nameA), nameSide(b, nameB));
    out.name = has(ns.settings, 'n') ? ns.settings.n : (a.name || b.name || '');
    if (has(ns.settingsT, 'n')) out.nameT = ns.settingsT.n; else delete out.nameT;
    if (has(a, 'createdAt') || has(b, 'createdAt')) out.createdAt = minNonEmpty(num(a.createdAt), num(b.createdAt));
    // Spiele, Lerninhalte, Wörter
    out.games = mergeGames(a.games, b.games);
    if (has(a, 'items') || has(b, 'items')) out.items = mergeItems(a.items, b.items, o);
    if (has(a, 'vocab') || has(b, 'vocab')) out.vocab = mergeVocab(a.vocab, b.vocab, o);
    // Einstellungen
    if (has(a, 'settings') || has(b, 'settings')) {
      const s = mergeSettings(a, b);
      out.settings = s.settings;
      if (Object.keys(s.settingsT).length) out.settingsT = s.settingsT; else delete out.settingsT;
    }
    // Zeit, Tagesverwaltung
    if (has(a, 'daily') || has(b, 'daily')) {
      const d = {};
      union(a.daily, b.daily).forEach((k) => put(d, k, Math.max(num(isObj(a.daily) ? a.daily[k] : 0), num(isObj(b.daily) ? b.daily[k] : 0))));
      out.daily = d;
    }
    // Tageszeit je Schreiber (Tab/Gerät): Zähler mit Maximum je Schreiber, Summe = Zeit aller Geräte (zwei Geräte am selben Tag ergeben 40 + 45 = 85 Minuten, nicht 45)
    if (has(a, 'dailyDev') || has(b, 'dailyDev')) {
      const dd = {};
      union(a.dailyDev, b.dailyDev).forEach((day) => {
        const x = isObj(a.dailyDev) && isObj(a.dailyDev[day]) ? a.dailyDev[day] : {}, y = isObj(b.dailyDev) && isObj(b.dailyDev[day]) ? b.dailyDev[day] : {};
        const w = {};
        union(x, y).forEach((k) => put(w, k, Math.max(num(x[k]), num(y[k]))));
        put(dd, day, w);
      });
      const days = Object.keys(dd).sort();
      while (days.length > 14) delete dd[days.shift()];
      out.dailyDev = dd;
      const d = isObj(out.daily) ? out.daily : (out.daily = {});
      Object.keys(dd).forEach((day) => { const sum = Object.keys(dd[day]).reduce((t, k) => t + dd[day][k], 0); if (sum > num(d[day])) d[day] = sum; });
    }
    if (isObj(out.daily)) { const ks = Object.keys(out.daily).sort(); while (ks.length > 60) delete out.daily[ks.shift()]; }
    if (has(a, 'adventure') || has(b, 'adventure')) out.adventure = mergeAdventure(a.adventure, b.adventure);
    if (has(a, 'once') || has(b, 'once')) out.once = mergeOnce(a.once, b.once);
    // Freischaltung
    if (has(a, 'unlocked') || has(b, 'unlocked')) out.unlocked = mergeUnlockMap(a.unlocked, b.unlocked);
    if (has(a, 'unlockSeen') || has(b, 'unlockSeen')) out.unlockSeen = mergeUnlockMap(a.unlockSeen, b.unlockSeen);
    if (has(a, 'unlockQueue') || has(b, 'unlockQueue')) out.unlockQueue = mergeQueue(a.unlockQueue, b.unlockQueue, out.unlockSeen);
    if (has(a, 'k4') || has(b, 'k4')) out.k4 = mergeK4(a.k4, b.k4);
    if (has(a, 'lesen') || has(b, 'lesen')) { const l = mergeLesen(a.lesen, b.lesen, o); if (l === undefined) delete out.lesen; else out.lesen = l; }
    if (has(a, 'fokus') || has(b, 'fokus')) { const f = mergeFokus(a.fokus, b.fokus); if (f === undefined) delete out.fokus; else out.fokus = f; }
    // Runden-Journal
    if (has(a, 'round') || has(b, 'round')) { const r = mergeRound(a.round, b.round); if (r === undefined) delete out.round; else out.round = r; }
    return out;
  };

  /* ---------------- Reise, Forscherbuch, Ausmalen ---------------- */
  const rankOf = (v) => (v === 'pass' ? 3 : v === true ? 2 : v === 'tries' ? 1 : v ? 1 : 0);
  function mergeDone(a, b) {
    const out = {};
    union(a, b).forEach((k) => {
      const x = isObj(a) ? a[k] : undefined, y = isObj(b) ? b[k] : undefined;
      if (x === undefined) { put(out, k, y); return; }
      if (y === undefined) { put(out, k, x); return; }
      const c = rankOf(x) - rankOf(y) || cmpStr(canon(x), canon(y));
      put(out, k, c >= 0 ? x : y);
    });
    return out;
  }
  M.mergeDone = mergeDone;
  function mergeSet(a, b) { // { id: true }
    const out = {};
    union(a, b).forEach((k) => put(out, k, deep(isObj(a) ? a[k] : undefined, isObj(b) ? b[k] : undefined)));
    return out;
  }
  function mergeTips(a, b) {
    if (!isObj(a)) return b;
    if (!isObj(b)) return a;
    const da = String(a.date || ''), db = String(b.date || '');
    if (da !== db) return da > db ? a : b;
    return deep(a, b);
  }
  M.reise = function (a, b) {
    if (!isObj(a)) return clone(b);
    if (!isObj(b)) return clone(a);
    const out = deep(a, b);
    out.done = mergeDone(a.done, b.done);
    out.chests = mergeSet(a.chests, b.chests);
    out.intros = mergeSet(a.intros, b.intros);
    const t = {};
    union(a.tries, b.tries).forEach((k) => put(t, k, Math.max(num(isObj(a.tries) ? a.tries[k] : 0), num(isObj(b.tries) ? b.tries[k] : 0))));
    out.tries = t;
    if (has(a, 'tips') || has(b, 'tips')) { const tp = mergeTips(a.tips, b.tips); if (tp !== undefined) out.tips = tp; }
    return out;
  };
  M.cards = function (a, b) {
    if (!isObj(a)) return clone(b);
    if (!isObj(b)) return clone(a);
    const out = {};
    union(a, b).forEach((u) => {
      const x = a[u], y = b[u];
      if (Array.isArray(x) || Array.isArray(y)) put(out, u, Array.from(new Set((Array.isArray(x) ? x : []).concat(Array.isArray(y) ? y : []))).sort((p, q) => (typeof p === 'number' && typeof q === 'number' ? p - q : cmpStr(String(p), String(q)))));
      else put(out, u, deep(x, y));
    });
    return out;
  };
  M.picture = function (a, b) { // Ausmalbild { fills: { fläche: farbe }, t }
    if (!isObj(a)) return clone(b);
    if (!isObj(b)) return clone(a);
    const newer = prefer(a, b, a.t, b.t);
    const older = newer === a ? b : a;
    const fills = {};
    union(older.fills, newer.fills).forEach((k) => put(fills, k, isObj(newer.fills) && has(newer.fills, k) ? newer.fills[k] : older.fills[k]));
    const out = deep(a, b);
    out.fills = fills;
    out.t = Math.max(num(a.t), num(b.t));
    return out;
  };

  /* ---------------- Mein Schreibheft (Schlüssel 'texte', siehe js/games/klasse4/heft-kern.js) ----------------
     texte = { v: 1, d: { <Text>: {
       a: angelegt (ms), s: Textsorte,
       x: { <Schreiber>: Zeit },                        bis hierhin ist ALLES dieses Schreibers in diesem Text gesehen und ersetzt oder gelöscht
       f: { <Feld>: { g: { <Schreiber>: Zeit },         dasselbe nur für dieses Feld
                      d: { '<Zeit>|<Schreiber>': Text } } } } } }
     Schreiber = LT.progress.tabId(). Eine Fassung (Zeit t, Schreiber w) ist erledigt, wenn t ≤ g[w] oder t ≤ x[w]; Erledigtes steht nicht mehr da.
     Zusammenführen: g und x je Schreiber das Maximum, d die Vereinigung, dann Erledigtes weg. Das ist vertauschbar, wiederholbar und
     zusammensetzbar, und es fällt NUR weg, was jemand gesehen hat, bevor er es ersetzt oder gelöscht hat. Eine einzige Zeit für „gesehen“ reichte
     nicht: Ein drittes Gerät mit nachgehender Uhr verlöre still, was es ohne Verbindung geschrieben hat.
     Haben zwei Geräte ohne einander geschrieben, bleiben beide Fassungen stehen (M.texteVarianten), und das Kind wählt.
     Ein Text ist gelöscht, wenn keine Fassung mehr übrig ist; dann stehen nur noch a, s und x da, ohne Titel und Text.
     Ältere App-Fassungen kennen M.texte nicht und nehmen deep(): Maximum je Zahl, Vereinigung je Schlüssel, und derselbe Schlüssel trägt immer
     denselben Text. Es bleibt höchstens Erledigtes stehen, das hier beim nächsten Lesen wieder wegfällt.
     x fasst beim Schreiben zusammen, was in allen Feldern erledigt ist (sonst wüchse g mit jeder Sitzung). Das ist erlaubt, weil die Zeiten eines
     Schreibers nur steigen und Stände immer als Ganzes übertragen werden: Wer eine Fassung eines Schreibers kennt, kennt alle früheren von ihm. */
  const T_WER = /^[A-Za-z0-9-]{1,30}\.[A-Za-z0-9]{1,12}$/, T_ID = /^t[0-9a-z]{6,24}$/, T_FELD = /^[a-z]{1,12}(\.\d{1,2})?$/, T_FASSUNG = /^(\d{13})\|(.+)$/;
  const zeitOk = (t) => typeof t === 'number' && t >= 1e12 && t < 9e12 && Math.floor(t) === t;
  const mal = (o, k) => (isObj(o) && has(o, k) ? o[k] : undefined);
  function maxUhr(a, b) {
    const out = {};
    union(a, b).forEach((w) => {
      const x = mal(a, w), y = mal(b, w), t = Math.max(zeitOk(x) ? x : 0, zeitOk(y) ? y : 0);
      if (t && T_WER.test(w)) put(out, w, t);
    });
    return out;
  }
  /** '<Zeit>|<Schreiber>' → { t, w } oder null */
  function fassung(k) {
    const m = T_FASSUNG.exec(k), t = m ? Number(m[1]) : 0;
    return m && zeitOk(t) && T_WER.test(m[2]) ? { t, w: m[2] } : null;
  }
  const uebrig = (o, bekannt) => { const r = {}; keysOf(o).forEach((k) => { if (bekannt.indexOf(k) < 0) put(r, k, o[k]); }); return r; }; // Felder späterer App-Fassungen: wie üblich vereinigt
  function mergeText(p, q) {
    p = isObj(p) ? p : {}; q = isObj(q) ? q : {};
    const out = deep(uebrig(p, ['a', 's', 'x', 'f']), uebrig(q, ['a', 's', 'x', 'f']));
    const a = Math.max(zeitOk(p.a) ? p.a : 0, zeitOk(q.a) ? q.a : 0); // a und s ändern sich nie, beide Seiten haben dasselbe
    if (a) out.a = a;
    const s = [p.s, q.s].filter((v) => typeof v === 'string' && v).sort().pop();
    if (s) out.s = s;
    const x = maxUhr(p.x, q.x), f = {};
    if (Object.keys(x).length) out.x = x;
    union(p.f, q.f).forEach((feld) => {
      const u = mal(p.f, feld), v = mal(q.f, feld);
      if (!T_FELD.test(feld) || (!isObj(u) && !isObj(v))) return;
      const F = deep(uebrig(u, ['g', 'd']), uebrig(v, ['g', 'd']));
      const g = maxUhr(isObj(u) ? u.g : null, isObj(v) ? v.g : null), d = {};
      union(isObj(u) ? u.d : null, isObj(v) ? v.d : null).forEach((k) => {
        const e = fassung(k), t1 = isObj(u) ? mal(u.d, k) : undefined, t2 = isObj(v) ? mal(v.d, k) : undefined;
        if (!e || e.t <= (mal(g, e.w) || 0) || e.t <= (mal(x, e.w) || 0)) return;
        const t = [t1, t2].filter((z) => typeof z === 'string').sort().pop();
        if (t !== undefined) put(d, k, t);
      });
      Object.keys(g).forEach((w) => { if (g[w] <= (mal(x, w) || 0)) delete g[w]; }); // steckt schon in x
      if (Object.keys(g).length) F.g = g;
      if (Object.keys(d).length) F.d = d;
      if (Object.keys(F).length) put(f, feld, F);
    });
    if (Object.keys(f).length) out.f = f;
    return out;
  }
  /** Zwei Schreibhefte zusammenführen. Unlesbares fällt weg, statt zu stürzen. */
  M.texte = function (a, b) {
    a = isObj(a) ? a : {}; b = isObj(b) ? b : {};
    const out = deep(uebrig(a, ['v', 'd']), uebrig(b, ['v', 'd'])), d = {};
    union(a.d, b.d).forEach((id) => { const p = mal(a.d, id), q = mal(b.d, id); if (T_ID.test(id) && (isObj(p) || isObj(q))) put(d, id, mergeText(p, q)); });
    out.v = Math.max(1, num(a.v), num(b.v));
    out.d = d;
    return clone(out);
  };
  /** Ist von diesem Text noch etwas da? (sonst gelöscht: nur noch die Löschmarke) */
  M.texteLebt = (text) => isObj(text) && keysOf(text.f).some((k) => isObj(text.f[k]) && keysOf(text.f[k].d).length > 0);
  /** Kennungen der vorhandenen (nicht gelöschten) Texte, die ältesten zuerst */
  M.texteIds = function (st) {
    const d = M.texte(st, null).d;
    return Object.keys(d).filter((id) => M.texteLebt(d[id])).sort((p, q) => cmpNum(num(d[p].a), num(d[q].a)) || cmpStr(p, q));
  };
  M.texteZahl = (st) => M.texteIds(st).length;
  /** Alle Fassungen eines Felds, die jüngste zuerst: [{ k, t, w, text }] */
  function fassungen(feld) {
    return keysOf(isObj(feld) ? feld.d : null).map((k) => Object.assign({ k, text: feld.d[k] }, fassung(k))).sort((p, q) => cmpNum(q.t, p.t) || cmpStr(q.w, p.w));
  }
  M.texteFassungen = fassungen;
  /** Fassungen, zwischen denen jemand wählen müsste: ohne leere und ohne solche, die ganz in einer anderen stehen (da geht nichts verloren). */
  M.texteVarianten = function (feld) {
    const alle = fassungen(feld).filter((e) => e.text.trim());
    return alle.filter((e, i) => !alle.some((o, j) => i !== j && (o.text.trim() === e.text.trim() ? j < i : o.text.indexOf(e.text.trim()) >= 0)));
  };
  /** Größte Zeit, die irgendwo im Heft steht (0 = keine). Neue Fassungen liegen immer darüber, auch wenn die Uhr des Geräts nachgeht. */
  function groessteZeit(st) {
    let t = 0;
    const auf = (o) => keysOf(o).forEach((w) => { if (zeitOk(o[w])) t = Math.max(t, o[w]); });
    keysOf(st.d).forEach((id) => {
      auf(st.d[id].x);
      keysOf(st.d[id].f).forEach((k) => { auf(st.d[id].f[k].g); fassungen(st.d[id].f[k]).forEach((e) => { t = Math.max(t, e.t); }); });
    });
    return t;
  }
  M.texteZeit = (st, jetzt) => Math.max(zeitOk(jetzt) && jetzt < 8e12 ? jetzt : 0, groessteZeit(M.texte(st, null)) + 1, 1e12);
  /** Was es von einem Text gibt, als Löschmarke { Schreiber: Zeit }: damit löscht M.texteLoesche genau das und nichts, was später dazukommt. */
  M.texteStand = function (text) {
    let x = maxUhr(isObj(text) ? text.x : null, null);
    keysOf(isObj(text) ? text.f : null).forEach((k) => {
      x = maxUhr(x, text.f[k].g);
      fassungen(text.f[k]).forEach((e) => { put(x, e.w, Math.max(mal(x, e.w) || 0, e.t)); });
    });
    return x;
  };
  M.texteLoesche = (st, id, stand) => M.texte(st, { v: 1, d: { [id]: { x: stand } } });
  /**
   * Felder schreiben (rein). o = { id, a, s, w: Schreiber, jetzt, felder: [{ feld, text, g: { Schreiber: Zeit } }] }; g = was vor dem Schreiben zu sehen war
   * und jetzt ersetzt ist. → { st, neu: nur das eben Geschriebene (als Heft), t: letzte Zeit, k: { Feld: Fassung } }
   */
  M.texteSchreibe = function (st, o) {
    st = M.texte(st, null);
    let t = M.texteZeit(st, o.jetzt) - 1;
    o.felder.forEach((e) => keysOf(e.g).forEach((w) => { if (zeitOk(e.g[w])) t = Math.max(t, e.g[w]); })); // auch über allem Gesehenen, das nicht (mehr) im Heft steht: gescheitertes Schreiben, Entwurf
    const f = {}, k = {};
    o.felder.forEach((e) => { t++; k[e.feld] = String(t) + '|' + o.w; put(f, e.feld, { g: maxUhr(e.g, null), d: { [k[e.feld]]: String(e.text) } }); });
    const neu = { v: 1, d: { [o.id]: { a: o.a, s: o.s, f } } };
    st = M.texte(st, neu);
    // Zusammenfassen: Von jedem Schreiber ist alles vor seiner ältesten noch gültigen Fassung erledigt
    const text = st.d[o.id], erste = {}, x = {};
    keysOf(text.f).forEach((n) => fassungen(text.f[n]).forEach((e) => { put(erste, e.w, Math.min(mal(erste, e.w) || Infinity, e.t)); }));
    keysOf(text.f).forEach((n) => { const g = text.f[n].g; keysOf(g).forEach((w) => { if (g[w] < (mal(erste, w) || Infinity)) put(x, w, Math.max(mal(x, w) || 0, g[w])); }); });
    if (Object.keys(x).length) st = M.texte(st, { v: 1, d: { [o.id]: { x } } });
    return { st, neu, t, k };
  };
  /**
   * Liegen gebliebene Entwürfe (Schlüssel 'texteEntwurf', nur auf diesem Gerät) übernehmen: { Schreiber: { id, a, s, feld, g, t, text } }.
   * Jeder wird zu genau der Fassung (t, Schreiber), die er geworden wäre. Darum ist es gleich, wer ihn übernimmt und wie oft, und ein Entwurf, der längst
   * im Heft steht oder gelöscht ist, kommt nicht zurück.
   */
  M.texteEntwurf = function (st, entwuerfe) {
    st = M.texte(st, null);
    keysOf(entwuerfe).forEach((w) => {
      const e = entwuerfe[w];
      if (!T_WER.test(w) || !isObj(e) || !T_ID.test(String(e.id)) || !T_FELD.test(String(e.feld)) || typeof e.text !== 'string' || !zeitOk(e.t)) return;
      st = M.texte(st, { v: 1, d: { [e.id]: { a: e.a, s: e.s, f: { [e.feld]: { g: maxUhr(e.g, null), d: { [String(e.t) + '|' + w]: e.text } } } } } });
    });
    return st;
  };
  /**
   * Sicherungsdatei, Konto-Stand oder Sicherheitskopie DESSELBEN Kindes laden: zusammenführen statt ersetzen. Was auf dem Gerät gelöscht oder
   * leer ist, in der Sicherung aber steht, kommt zurück, und kein Text des Geräts verschwindet. Zurückgeholtes wird mit neuer Zeit geschrieben, sonst
   * löschte es die alte Marke sofort wieder.
   * o = { w: Schreiber, jetzt }
   */
  M.texteLaden = function (geraet, datei, o) {
    let st = M.texte(geraet, datei);
    const hol = (Q, nurTote) => M.texteIds(Q).forEach((id) => {
      const alt = Q.d[id], lebt = M.texteLebt(st.d[id]);
      if (lebt && nurTote) return;
      Object.keys(alt.f).forEach((feld) => {
        if (lebt && !/^(titel|gelungen|[pt]\.\d+)$/.test(feld)) return; // Schritt, Umschlag … gelten so, wie sie auf dem Gerät stehen
        const jetztDa = st.d[id].f && st.d[id].f[feld];
        if (lebt && fassungen(jetztDa).some((e) => e.text.trim())) return;
        const v = M.texteVarianten(alt.f[feld]);
        if (!v.length && !lebt) v.push(...fassungen(alt.f[feld]).slice(0, 1));
        const g = {};
        fassungen(jetztDa).forEach((e) => put(g, e.w, e.t));
        v.reverse().forEach((e) => { st = M.texteSchreibe(st, { id, a: alt.a, s: alt.s, w: o.w, jetzt: o.jetzt, felder: [{ feld, text: e.text, g }] }).st; });
      });
    });
    hol(M.texte(datei, null), false);
    hol(M.texte(geraet, null), true); // in der Sicherung gelöscht, auf dem Gerät noch da: Laden nimmt nie einen Text weg
    return st;
  };
  /** Steht jeder Text und jede noch nicht gesehene Fassung von q auch in m (oder wurde dort gesehen und ersetzt)? */
  function texteCovers(m, q) {
    q = M.texte(q, null); m = M.texte(m, null);
    return Object.keys(q.d).every((id) => {
      const y = q.d[id], x = m.d[id];
      return keysOf(y.f).every((feld) => fassungen(y.f[feld]).every((e) => {
        if (!x) return false;
        const F = mal(x.f, feld);
        return (isObj(F) && has(F.d || {}, e.k)) || e.t <= (mal(x.x, e.w) || 0) || (isObj(F) && e.t <= (mal(F.g, e.w) || 0));
      }));
    });
  }

  /** Ein Speicher-Schlüssel (profile, reise, reise-schule, wissenKarten, ausmalen-…, texte, sonst allgemein). */
  M.value = function (key, a, b, o) {
    if (a === undefined || a === null) return clone(b);
    if (b === undefined || b === null) return clone(a);
    let out;
    if (key === 'profile') out = M.profile(a, b, o);
    else if (key === 'reise' || key === 'reise-schule') out = M.reise(a, b);
    else if (key === 'wissenKarten') out = M.cards(a, b);
    else if (/^ausmalen-/.test(key)) out = M.picture(a, b);
    else if (key === 'texte') out = M.texte(a, b);
    else out = deep(a, b);
    return clone(out); // frische Kopie: nie dieselben Unterobjekte wie die Eingaben
  };
  /** Schlüssel, die M.value kennt (der Speicher führt nur diese beim Schreiben zusammen). */
  M.isMergeKey = (key) => key === 'profile' || key === 'reise' || key === 'reise-schule' || key === 'wissenKarten' || /^ausmalen-/.test(key) || key === 'nlHints' || key === 'texte';
  /** Zwei Stände { Schlüssel: Wert } zusammenführen (ein Schlüssel nur auf einer Seite bleibt, wie er ist). */
  M.keys = function (a, b, o) {
    const out = {};
    union(a, b).forEach((k) => {
      const v = M.value(k, isObj(a) ? a[k] : undefined, isObj(b) ? b[k] : undefined, o);
      if (v !== undefined) put(out, k, v);
    });
    return out;
  };

  /* ---------------- Kerndokument (Konto, < 3 KB) ---------------- */
  /**
   * Kompakte Zusammenfassung dessen, was nie verloren gehen darf: Sterne, Bonus-Sticker, Stickeranzahl, Stationen,
   * Kisten, Forscherkarten, Stufen. Eigene Namen (Stationen, Spiele) stehen als 5-stellige Prüfsumme in einer
   * Zeichenkette fester Breite – der Katalog der App ordnet sie beim Lesen wieder zu (Stationen, die der Katalog
   * nicht mehr kennt, bleiben im Dokument, werden aber nicht eingespielt).
   *   { v, s, b, k, ls?, lb?, j: { reise: { p, q, c }, 'reise-schule': { … } }, w: { einheit: [idx …] }, g }
   *   s Sterne, b Bonus-Sticker, k Anzahl Sticker, ls/lb Beitragsbücher, p bestandene Stationen (5 Zeichen je),
   *   q nur versuchte, c Kisten-Ids (Komma), w Forscherkarten, g Stufen: je 5 Zeichen Name + Stufe + höchste Stufe
   *   + 3 Zeichen Runden (Basis 36).
   */
  const JOURNEYS = ['reise', 'reise-schule'];
  const H = 60466176; // 36^5
  function h5(s) {
    s = String(s);
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const v = (4294967296 * (2097151 & h2) + (h1 >>> 0)) % H;
    return v.toString(36).padStart(5, '0');
  }
  M.h5 = h5;
  const chunks = (s, n) => { const out = []; for (let i = 0; i + n <= String(s || '').length; i += n) out.push(s.slice(i, i + n)); return out; };
  const l36 = (v, w) => Math.max(0, Math.min(Math.pow(36, w) - 1, Math.round(num(v)))).toString(36).padStart(w, '0');
  const d36 = (v) => Math.min(35, Math.max(0, Math.round(num(v)))).toString(36);

  M.coreBuild = function (keys) {
    keys = keys || {};
    const p = isObj(keys.profile) ? keys.profile : {};
    const c = { v: 2, s: Math.max(0, Math.round(num(p.stars))), b: Math.max(0, Math.round(num(p.bonusStickers))), k: Array.isArray(p.stickers) ? p.stickers.length : 0 };
    if (isObj(p.led) && isObj(p.led.stars)) { const l = ledgerOf(p, 'stars', p.stars); c.ls = { b: l.b, d: l.d }; }
    if (isObj(p.led) && isObj(p.led.bonus)) { const l = ledgerOf(p, 'bonus', p.bonusStickers); c.lb = { b: l.b, d: l.d }; }
    const j = {};
    JOURNEYS.forEach((jid) => {
      const r = keys[jid];
      if (!isObj(r)) return;
      const pass = [], tries = [];
      Object.keys(r.done || {}).sort().forEach((k) => { (r.done[k] === 'tries' ? tries : pass).push(h5(k)); });
      const ch = Object.keys(r.chests || {}).filter((k) => r.chests[k]).sort();
      if (pass.length || tries.length || ch.length) j[jid] = { p: pass.sort().join(''), q: tries.sort().join(''), c: ch.join(',') };
    });
    if (Object.keys(j).length) c.j = j;
    if (isObj(keys.wissenKarten)) {
      const w = {};
      Object.keys(keys.wissenKarten).sort().forEach((u) => { const l = keys.wissenKarten[u]; if (Array.isArray(l) && l.length) w[u] = l.slice().sort((x, y) => x - y); });
      if (Object.keys(w).length) c.w = w;
    }
    const g = [];
    Object.keys(p.games || {}).sort().forEach((id) => {
      const r = p.games[id];
      if (isObj(r) && num(r.rounds) > 0) g.push(h5(id) + d36(r.level || 1) + d36(r.maxLevelReached || r.level || 1) + l36(r.rounds, 3));
    });
    if (g.length) c.g = g.join('');
    // Klasse 4: Sammelkarten (id oder id*Anzahl), Abzeichen (ids) und die neuen Sticker (Bitmaske, 4 Stellen je 16 Sticker) – siehe js/games/klasse4/_sammeln.js
    const k4 = isObj(p.k4) ? p.k4 : null;
    if (k4) {
      const cs = [];
      Object.keys(isObj(k4.cards) ? k4.cards : {}).sort().forEach((id) => { const n = Math.round(num(k4.cards[id])); if (n >= 1 && /^[a-z0-9]{2,8}$/.test(id)) cs.push(n > 1 ? id + '*' + n : id); });
      const bd = Object.keys(isObj(k4.bd) ? k4.bd : {}).filter((id) => /^[a-z0-9]{2,12}$/.test(id)).sort();
      const mask = k4StickerMask(p.stickers);
      if (cs.length || bd.length || mask) { const x = {}; if (cs.length) x.c = cs.join(','); if (bd.length) x.b = bd.join(','); if (mask) x.m = mask; c.x = x; }
    }
    return c;
  };
  function k4StickerIds(o) {
    if (o && Array.isArray(o.k4Stickers)) return o.k4Stickers;
    try { if (root.LT && Array.isArray(root.LT.stickersK4)) return root.LT.stickersK4.map((s) => s.id); } catch (e) { /* egal */ }
    return [];
  }
  /** Bitmaske (Hex) der besessenen neuen Sticker in Katalog-Reihenfolge ('' wenn keiner). */
  function k4StickerMask(stickers, o) {
    const order = k4StickerIds(o), have = new Set(Array.isArray(stickers) ? stickers : []);
    let bits = 0n, any = false;
    order.forEach((id, i) => { if (have.has(id)) { bits |= 1n << BigInt(i); any = true; } });
    return any ? bits.toString(16) : '';
  }
  function maskIds(mask, o) {
    if (!/^[0-9a-f]{1,16}$/.test(String(mask || ''))) return [];
    const bits = BigInt('0x' + mask), order = k4StickerIds(o);
    return order.filter((id, i) => (bits >> BigInt(i)) & 1n);
  }
  M.coreStickersK4 = (core, o) => (isObj(core) && isObj(core.x) ? maskIds(core.x.m, o) : []);
  function parseCards(s) {
    const out = {};
    String(s || '').split(',').filter(Boolean).forEach((e) => { const [id, n] = e.split('*'); if (/^[a-z0-9]{2,8}$/.test(id)) out[id] = Math.max(1, Math.round(num(n) || 1)); });
    return out;
  }
  /** Zwei Kerndokumente zusammenführen (ohne Katalog: unbekannte Einträge bleiben erhalten). */
  M.coreMerge = function (a, b) {
    if (!isObj(a)) return clone(b);
    if (!isObj(b)) return clone(a);
    const pa = { stars: a.s, bonusStickers: a.b, led: { stars: a.ls, bonus: a.lb } };
    const pb = { stars: b.s, bonusStickers: b.b, led: { stars: b.ls, bonus: b.lb } };
    const st = mergeCounter(pa, pb, 'stars', 'stars'), bo = mergeCounter(pa, pb, 'bonus', 'bonusStickers');
    const out = { v: 2, s: st.value, b: bo.value, k: Math.max(num(a.k), num(b.k)) };
    if (st.led) out.ls = st.led;
    if (bo.led) out.lb = bo.led;
    const j = {};
    union(a.j, b.j).forEach((jid) => {
      const x = (isObj(a.j) && a.j[jid]) || {}, y = (isObj(b.j) && b.j[jid]) || {};
      const pass = new Set(chunks(x.p, 5).concat(chunks(y.p, 5)));
      const tries = new Set(chunks(x.q, 5).concat(chunks(y.q, 5)));
      pass.forEach((h) => tries.delete(h));
      const ch = new Set(String(x.c || '').split(',').concat(String(y.c || '').split(',')).filter(Boolean));
      j[jid] = { p: Array.from(pass).sort().join(''), q: Array.from(tries).sort().join(''), c: Array.from(ch).sort().join(',') };
    });
    if (Object.keys(j).length) out.j = j;
    const w = M.cards(a.w, b.w);
    if (isObj(w) && Object.keys(w).length) out.w = w;
    const gm = new Map();
    chunks(a.g, 10).concat(chunks(b.g, 10)).forEach((e) => {
      const h = e.slice(0, 5), cur = gm.get(h);
      if (!cur) { gm.set(h, e); return; }
      const rc = parseInt(cur.slice(7), 36), re = parseInt(e.slice(7), 36);
      const lvMax = Math.max(parseInt(cur[6], 36), parseInt(e[6], 36));
      const win = re > rc || (re === rc && cmpStr(e, cur) > 0) ? e : cur;
      gm.set(h, win.slice(0, 6) + d36(lvMax) + win.slice(7));
    });
    if (gm.size) out.g = Array.from(gm.keys()).sort().map((h) => gm.get(h)).join('');
    if (isObj(a.x) || isObj(b.x)) {
      const xa = isObj(a.x) ? a.x : {}, xb = isObj(b.x) ? b.x : {};
      const ca = parseCards(xa.c), cb = parseCards(xb.c), cm = {};
      union(ca, cb).forEach((id) => { cm[id] = Math.max(ca[id] || 0, cb[id] || 0); });
      const cs = Object.keys(cm).sort().map((id) => (cm[id] > 1 ? id + '*' + cm[id] : id));
      const bs = Array.from(new Set(String(xa.b || '').split(',').concat(String(xb.b || '').split(',')).filter(Boolean))).sort();
      let m = '';
      if (xa.m || xb.m) { const va = /^[0-9a-f]{1,16}$/.test(String(xa.m || '')) ? BigInt('0x' + xa.m) : 0n, vb = /^[0-9a-f]{1,16}$/.test(String(xb.m || '')) ? BigInt('0x' + xb.m) : 0n; const v = va | vb; m = v ? v.toString(16) : ''; }
      const x = {};
      if (cs.length) x.c = cs.join(',');
      if (bs.length) x.b = bs.join(',');
      if (m) x.m = m;
      if (Object.keys(x).length) out.x = x;
    }
    return out;
  };
  /**
   * Kerndokument als (Teil-)Stand lesen, den M.keys mit dem lokalen Stand vereinigt.
   * cat = { stations: { reise: [Schlüssel …], 'reise-schule': [...] }, games: [Spiel-Ids], stickers: [Sticker-Ids] }
   */
  M.coreToKeys = function (core, cat) {
    cat = cat || {};
    const out = {};
    if (!isObj(core)) return out;
    const p = { stars: Math.max(0, num(core.s)), bonusStickers: Math.max(0, num(core.b)) };
    if (isObj(core.ls) || isObj(core.lb)) {
      p.led = {};
      if (isObj(core.ls)) p.led.stars = core.ls;
      if (isObj(core.lb)) p.led.bonus = core.lb;
    }
    const order = Array.isArray(cat.stickers) ? cat.stickers : [];
    p.stickers = order.slice(0, Math.min(order.length, Math.max(0, Math.round(num(core.k)))));
    const games = {};
    const inv = new Map();
    (cat.games || []).forEach((id) => { const h = h5(id); if (!inv.has(h)) inv.set(h, []); inv.get(h).push(id); });
    chunks(core.g, 10).forEach((e) => {
      (inv.get(e.slice(0, 5)) || []).forEach((id) => {
        // vollständiger Eintrag mit den Standardwerten von LT.progress.game(): kein Stumpf, der später beim Spielen (history.push, tasks++) abstürzt
        games[id] = { level: parseInt(e[5], 36) || 1, rounds: parseInt(e.slice(7), 36) || 0, tasks: 0, firstTry: 0, wrong: 0, maxLevelReached: parseInt(e[6], 36) || 1, lastPlayed: 0, history: [], seconds: 0 };
      });
    });
    if (Object.keys(games).length) p.games = games;
    if (isObj(core.x)) {
      const k = { v: 1 };
      const cards = parseCards(core.x.c);
      if (Object.keys(cards).length) k.cards = cards;
      const bd = {};
      String(core.x.b || '').split(',').filter((id) => /^[a-z0-9]{2,12}$/.test(id)).forEach((id) => { bd[id] = ''; });
      if (Object.keys(bd).length) k.bd = bd;
      if (k.cards || k.bd) p.k4 = k;
      const ids = maskIds(core.x.m, cat);
      // core.k zählt ALLE Sticker; die neuen (Maske) stehen für sich, die Kita-Sticker sind die ersten k − n des Katalogs
      if (ids.length) p.stickers = order.slice(0, Math.min(order.length, Math.max(0, Math.round(num(core.k)) - ids.length))).concat(ids);
    }
    out.profile = p;
    JOURNEYS.forEach((jid) => {
      const c = isObj(core.j) ? core.j[jid] : null;
      if (!c) return;
      const map = new Map();
      ((cat.stations && cat.stations[jid]) || []).forEach((k) => { const h = h5(k); if (!map.has(h)) map.set(h, []); map.get(h).push(k); });
      const done = {};
      chunks(c.q, 5).forEach((h) => (map.get(h) || []).forEach((k) => { done[k] = 'tries'; }));
      chunks(c.p, 5).forEach((h) => (map.get(h) || []).forEach((k) => { done[k] = 'pass'; }));
      const chests = {};
      String(c.c || '').split(',').filter(Boolean).forEach((id) => { chests[id] = true; });
      out[jid] = { done, chests };
    });
    if (isObj(core.w)) out.wissenKarten = clone(core.w);
    return out;
  };

  /* ---------------- „Enthält das Ergebnis alles?“ (für Sicherheitskopien) ---------------- */
  /**
   * Enthält merged alles Wesentliche von side? Sterne/Bonus-Sticker/Zähler nicht kleiner, Sticker, Stationen (nicht schlechter), Kisten,
   * Karten, Wörter, Lerninhalte, Spiele vorhanden. Nur Dinge, die das Zusammenführen ausdrücklich nach „jünger gewinnt“ entscheidet
   * (Einstellungen, Stufe, Kästchen), zählen nicht als Verlust. Ein verlustfreies Zusammenführen braucht keine Sicherheitskopie des
   * Vorgängerstands; nur wenn hier etwas fehlt (z. B. Obergrenze, Typfehler), lohnt sie sich.
   */
  M.covers = function (merged, side) {
    if (!isObj(side)) return true;
    if (!isObj(merged)) return false;
    const geq = (x, y) => num(x) >= num(y);
    const subset = (x, y) => keysOf(x).every((k) => has(isObj(y) ? y : {}, k));
    const p = merged.profile, q = side.profile;
    if (isObj(q)) {
      if (!isObj(p)) return false;
      if (!geq(p.stars, q.stars) || !geq(p.bonusStickers, q.bonusStickers)) return false;
      const ms = new Set(Array.isArray(p.stickers) ? p.stickers : []);
      if ((Array.isArray(q.stickers) ? q.stickers : []).some((id) => !ms.has(id))) return false;
      if (isObj(q.games)) {
        for (const id of Object.keys(q.games)) {
          const x = isObj(p.games) ? p.games[id] : null, y = q.games[id];
          if (!isObj(x)) return false;
          if (isObj(y) && (!geq(x.rounds, y.rounds) || !geq(x.tasks, y.tasks) || !geq(x.maxLevelReached, y.maxLevelReached))) return false;
        }
      }
      if (isObj(q.k4) && isObj(q.k4.skills)) {
        for (const k of Object.keys(q.k4.skills)) {
          const x = isObj(p.k4) && isObj(p.k4.skills) ? p.k4.skills[k] : null, y = q.k4.skills[k];
          if (!isObj(x) || (isObj(y) && (!geq(x.n, y.n) || !geq(x.ok, y.ok)))) return false;
        }
      }
      if (isObj(q.k4)) {
        const pk = isObj(p.k4) ? p.k4 : {};
        if (isObj(q.k4.cards)) for (const id of Object.keys(q.k4.cards)) { if (!geq(isObj(pk.cards) ? pk.cards[id] : 0, q.k4.cards[id])) return false; }
        if (isObj(q.k4.bd) && !subset(q.k4.bd, pk.bd)) return false;
        if (isObj(q.k4.pk) && isObj(q.k4.pk.e) && !subset(q.k4.pk.e, isObj(pk.pk) ? pk.pk.e : null)) return false;
        if (isObj(q.k4.pk) && isObj(q.k4.pk.o)) {
          for (const id of Object.keys(q.k4.pk.o)) {
            const have = new Set(isObj(pk.pk) && isObj(pk.pk.o) && Array.isArray(pk.pk.o[id]) ? pk.pk.o[id] : []);
            if ((Array.isArray(q.k4.pk.o[id]) ? q.k4.pk.o[id] : []).some((c) => !have.has(c))) return false;
          }
        }
      }
      if (isObj(q.k4) && isObj(q.k4.fo)) { // Forscherwelt: gelesene Karten (c) und geschaffte Versuche (x) je Einheit bleiben erhalten
        const pf = isObj(p.k4) && isObj(p.k4.fo) ? p.k4.fo : {};
        for (const u of Object.keys(q.k4.fo)) {
          const qu = q.k4.fo[u], pu = isObj(pf[u]) ? pf[u] : {};
          if (!isObj(qu)) continue;
          for (const key of ['c', 'x']) {
            const have = new Set(Array.isArray(pu[key]) ? pu[key] : []);
            if ((Array.isArray(qu[key]) ? qu[key] : []).some((v) => !have.has(v))) return false;
          }
        }
      }
      if (isObj(q.k4) && isObj(q.k4.code) && !codeCovers(isObj(p.k4) ? p.k4.code : null, q.k4.code)) return false;
      if (isObj(q.k4) && isObj(q.k4.gallery) && !galleryCovers(isObj(p.k4) ? p.k4.gallery : null, q.k4.gallery)) return false;
      if (isObj(q.lesen)) { // Lese-Treppe: Aufstiege, Schatz, Teilungszustand und Startstufe gehen nie verloren (Zähler-Tage dürfen gekürzt werden)
        const pl = isObj(p.lesen) ? p.lesen : {};
        if (!subset(q.lesen.sicher, pl.sicher) || !subset(q.lesen.schatz, pl.schatz)) return false;
        for (const st of keysOf(q.lesen.teilung)) { if (!isObj(pl.teilung) || !isObj(pl.teilung[st]) || !geq(pl.teilung[st].z, q.lesen.teilung[st] && q.lesen.teilung[st].z)) return false; }
        if (isObj(q.lesen.check) && q.lesen.check.maxStart && !(isObj(pl.check) && pl.check.maxStart && lesenRang(pl.check.maxStart) >= lesenRang(q.lesen.check.maxStart))) return false;
        if (q.lesen.klein && !pl.klein) return false;
      }
      if (isObj(q.fokus)) { // Ruhige Übungen: fehlen darf ein Eintrag nur, wenn die Obergrenze seines Spiels erreicht ist
        const r = isObj(p.fokus) && isObj(p.fokus.r) ? p.fokus.r : {}, voll = {};
        keysOf(r).forEach((k) => { if (fokusOk(r[k])) voll[fokusGruppe(r[k])] = (voll[fokusGruppe(r[k])] || 0) + 1; });
        if (keysOf(q.fokus.r).some((k) => fokusOk(q.fokus.r[k]) && !(has(r, k) ? num(r[k].e) >= num(q.fokus.r[k].e) : voll[fokusGruppe(q.fokus.r[k])] >= fokusGrenze(q.fokus.r[k])))) return false;
      }
      if (isObj(q.vocab) && keysOf(p.vocab).length < limitOf(null, 'vocabMax', 'VOCAB_MAX', 1500) && !subset(q.vocab, p.vocab)) return false;
      if (isObj(q.items)) {
        for (const g of Object.keys(q.items)) {
          const mg = isObj(p.items) ? p.items[g] : null;
          if (!isObj(mg)) return false;
          if (keysOf(mg).length < itemLimit(null, g) && !subset(q.items[g], mg)) return false;
        }
      }
    }
    for (const jid of JOURNEYS) {
      const y = side[jid];
      if (!isObj(y)) continue;
      const x = merged[jid];
      if (!isObj(x)) return false;
      for (const k of Object.keys(y.done || {})) { if (!has(x.done || {}, k) || rankOf(x.done[k]) < rankOf(y.done[k])) return false; }
      for (const k of Object.keys(y.chests || {})) { if (y.chests[k] && !(x.chests && x.chests[k])) return false; }
    }
    if (isObj(side.wissenKarten)) {
      const x = merged.wissenKarten;
      if (!isObj(x)) return false;
      for (const u of Object.keys(side.wissenKarten)) {
        const have = new Set(Array.isArray(x[u]) ? x[u] : []);
        if ((Array.isArray(side.wissenKarten[u]) ? side.wissenKarten[u] : []).some((i) => !have.has(i))) return false;
      }
    }
    for (const k of Object.keys(side)) {
      if (/^ausmalen-/.test(k) && isObj(side[k])) {
        const x = merged[k];
        if (!isObj(x) || !subset(side[k].fills, x.fills)) return false;
      }
    }
    if (isObj(side.texte) && !texteCovers(merged.texte, side.texte)) return false;
    return true;
  };

  /* ---------------- Fingerabdruck für „hat sich etwas geändert?“ ---------------- */
  /** Teile des Profils, die den Abgleich nicht auslösen sollen (Tageszeit, Runden-Journal, Zeitstempel). */
  M.SIG_SKIP = ['savedAt', 'daily', 'dailyDev', 'round'];
  M.sigText = function (keys) {
    const k = {};
    Object.keys(keys || {}).sort().forEach((key) => {
      if (key === 'profile' && isObj(keys[key])) {
        const c = Object.assign({}, keys[key]);
        M.SIG_SKIP.forEach((s) => delete c[s]);
        if (isObj(c.k4) && c.k4.days !== undefined) { c.k4 = Object.assign({}, c.k4); delete c.k4.days; } // Lernzeit je Bereich: wächst sekündlich, löst keinen Abgleich aus
        k[key] = c;
      } else k[key] = keys[key];
    });
    return canon(k);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  if (root && root.LT) root.LT.merge = M;
})(typeof window !== 'undefined' ? window : globalThis);
