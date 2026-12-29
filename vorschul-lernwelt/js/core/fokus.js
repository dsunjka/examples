/* ==========================================================================
   LT.fokus – ruhige Übungen (docs/konzentration/KONZEPT.md): Beobachtung für die Eltern und Zwischenstand.

   BEOBACHTUNG  profile.fokus = {
       r: { '<Gerät>-<Start ms>': { g: Spiel, lv: Stufe, s: Sekunden am Stück, gf/gs: gefunden/gesamt, x: Fehltipps, nf: nach „fertig“ noch gefunden,
                                    me: Menge je Aufgabe, q: Trefferquote 0–100, e: 1 beendet | 0 abgebrochen, z: 1 durch das Zeitlimit beendet, m: 1 Vergleichsrunde } },
       a: { <Spiel>: { t, lv, me, q } }   – die erste beendete Runde (Vergleich „heute 36 statt 20“; die Liste r reicht nur 40 Runden zurück)
     }
     Geschrieben wird je Runde EIN Eintrag, von LT.progress in derselben P.batch wie die Runde (Abschluss, Abbruch, Anrechnen nach hartem Beenden).
     Keine Reaktionszeiten, kein Gesamtwert. Zusammenführen: LT.merge.mergeFokus. Das Kind sieht diese Zahlen nie.

   PLATZ IM ALLTAG  LT.fokus.vorschlag: an 2 bis 4 Tagen je Woche eine längere Sache im Tagesabenteuer (js/app.js) bzw. in den Missionen (Klasse 4).
   VERGLEICHSRUNDE  LT.fokus.vergleichHeute / vergleich: alle vier Wochen zwei gleich gebaute Runden „Suchen“ (abschaltbar: settings.vergleich).

   ZWISCHENSTAND  LT.store 'fokusStand' = { <Spiel>: { t: gespeichert um, … } } – je Kind, nur auf diesem Gerät (nicht im Konto, nicht in der Sicherungsdatei),
     gültig bis zum Ende des nächsten Kalendertags. Das Modul merkt sich nichts je Kind im Arbeitsspeicher, beim Kinderwechsel ist daher nichts zurückzusetzen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const F = {};
  const TAG = 24 * 60 * 60 * 1000;
  F.WOCHEN = 4; // Zeitraum der Auswertung
  F.QUOTE_AB = 5; // Trefferquote erst ab so vielen Runden derselben Stufe
  F.QUOTE_GLEICH = 15; // kleinere Unterschiede (Prozentpunkte) heißen „etwa gleich“
  F.MIN_SEKUNDEN = 30; // Abbruch ohne eine geschaffte Aufgabe zählt erst ab hier als „begonnen“ (sonst war es nur ein Fehlgriff)

  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const ganz = (x) => { const v = Math.round(Number(x)); return isFinite(v) && v > 0 ? v : 0; };

  /* ---------------- Eintrag ---------------- */
  /**
   * Eine Runde eintragen: { spiel, stufe, start (ms), dauer (Sekunden), gefunden, gesamt, fehltipps, nachFertig, menge, quote (0..1),
   *                         ende: 'fertig' | 'abbruch' | 'zeit', messung }.
   * Eine fortgesetzte Runde behält ihre Startzeit: Aus dem abgebrochenen Eintrag wird der beendete, dauer bleibt das längste Stück.
   * Rückgabe: Schlüssel des Eintrags oder null.
   */
  F.eintrag = function (o) {
    const P = LT.progress;
    if (!o || !o.spiel || !(Number(o.start) > 0)) return null;
    const key = P.deviceId() + '-' + Math.round(o.start);
    P.batch(() => {
      const p = P.profile;
      const f = isObj(p.fokus) ? p.fokus : (p.fokus = {});
      if (!isObj(f.r)) f.r = {};
      const alt = isObj(f.r[key]) ? f.r[key] : null;
      const e = { g: String(o.spiel), lv: ganz(o.stufe) || 1, s: Math.max(ganz(o.dauer), alt ? ganz(alt.s) : 0), e: o.ende === 'fertig' || (alt && alt.e) ? 1 : 0 };
      if (ganz(o.gesamt)) { e.gf = Math.min(ganz(o.gefunden), ganz(o.gesamt)); e.gs = ganz(o.gesamt); }
      if (ganz(o.fehltipps)) e.x = ganz(o.fehltipps);
      if (ganz(o.nachFertig)) e.nf = ganz(o.nachFertig);
      if (ganz(o.menge)) e.me = ganz(o.menge);
      if (o.quote != null && isFinite(Number(o.quote))) e.q = Math.round(Math.max(0, Math.min(1, Number(o.quote))) * 100);
      if (!e.e && o.ende === 'zeit') e.z = 1;
      if (o.messung) e.m = 1;
      f.r[key] = e;
      f.r = LT.merge.capFokus(f.r);
      if (e.e && !e.m) {
        if (!isObj(f.a)) f.a = {};
        if (!isObj(f.a[e.g])) { f.a[e.g] = { t: Math.round(o.start), lv: e.lv }; if (e.me) f.a[e.g].me = e.me; if (e.q != null) f.a[e.g].q = e.q; }
      }
      P.save(true);
    });
    return key;
  };

  /* ---------------- Auswertung (Elternkarte „Dranbleiben“) ---------------- */
  /** Alle Einträge als Liste, älteste zuerst: { key, t, …Eintrag }. */
  F.liste = function (fokus) {
    const r = isObj(fokus) && isObj(fokus.r) ? fokus.r : {};
    return Object.keys(r).filter((k) => isObj(r[k])).map((k) => Object.assign({ key: k, t: Number(k.slice(k.lastIndexOf('-') + 1)) || 0 }, r[k])).sort((a, b) => a.t - b.t || (a.key < b.key ? -1 : 1));
  };
  const mittel = (l) => Math.round(l.reduce((s, x) => s + x, 0) / l.length);
  /**
   * Auswertung (rein): { begonnen, beendet, laengste: Sekunden, laengsteSpiel, spiele: { id: { begonnen, beendet, laengste, menge?, quote? } } }.
   *   begonnen/beendet/laengste: die letzten 4 Wochen; Abbrüche durch das Zeitlimit zählen bei „begonnen“ nicht mit.
   *   menge: { frueher, heute } – erste gegen jüngste beendete Runde; fehlt, solange es nur eine gibt.
   *   quote: { stufe, runden, frueher, heute, urteil: 'gleich' | 'mehr' | 'weniger' } – jüngste Stufe mit mindestens 5 beendeten Runden,
   *          erste gegen letzte Hälfte; unter 15 Punkten Unterschied 'gleich'. Vergleichsrunden (m) bleiben bei menge und quote außen vor.
   */
  F.auswertung = function (o = {}) {
    const jetzt = o.jetzt || Date.now();
    const fokus = o.fokus !== undefined ? o.fokus : LT.progress.profile.fokus;
    const alle = F.liste(fokus).filter((e) => !o.spiel || e.g === o.spiel);
    const ab = jetzt - F.WOCHEN * 7 * TAG;
    const out = { begonnen: 0, beendet: 0, laengste: 0, laengsteSpiel: null, spiele: {} };
    const zu = (g) => out.spiele[g] || (out.spiele[g] = { begonnen: 0, beendet: 0, laengste: 0 });
    alle.forEach((e) => {
      const s = zu(e.g);
      if (e.t < ab) return;
      if (e.e || !e.z) { out.begonnen++; s.begonnen++; }
      if (e.e) { out.beendet++; s.beendet++; }
      s.laengste = Math.max(s.laengste, ganz(e.s));
      if (ganz(e.s) > out.laengste) { out.laengste = ganz(e.s); out.laengsteSpiel = e.g; }
    });
    Object.keys(out.spiele).forEach((g) => {
      const fertig = alle.filter((e) => e.g === g && e.e && !e.m);
      const mitMenge = fertig.filter((e) => e.me);
      const erste = isObj(fokus && fokus.a) && isObj(fokus.a[g]) && fokus.a[g].me ? fokus.a[g] : mitMenge[0];
      const letzte = mitMenge[mitMenge.length - 1];
      if (erste && letzte && letzte.t > erste.t) out.spiele[g].menge = { frueher: erste.me, heute: letzte.me };
      const stufen = {};
      fertig.filter((e) => e.q != null).forEach((e) => { (stufen[e.lv] = stufen[e.lv] || []).push(e); });
      const l = Object.keys(stufen).map((k) => stufen[k]).filter((x) => x.length >= F.QUOTE_AB).sort((a, b) => b[b.length - 1].t - a[a.length - 1].t)[0];
      if (l) {
        const h = Math.floor(l.length / 2);
        const frueher = mittel(l.slice(0, h).map((e) => e.q)), heute = mittel(l.slice(-h).map((e) => e.q));
        const d = heute - frueher;
        out.spiele[g].quote = { stufe: l[0].lv, runden: l.length, frueher, heute, urteil: Math.abs(d) < F.QUOTE_GLEICH ? 'gleich' : d > 0 ? 'mehr' : 'weniger' };
      }
    });
    return out;
  };
  /** Dauer für Erwachsene: „unter 1 Minute“, „1 Minute“, „11 Minuten“. */
  F.minuten = (sek) => { const m = Math.round(sek / 60); return sek < 60 ? 'unter 1 Minute' : m === 1 ? '1 Minute' : m + ' Minuten'; };
  /** Hauptaussage der Elternkarte als Sätze (def.fokus.einheit: „Dinge je Blatt“ – ohne Einheit kein Mengen-Satz). */
  F.saetze = function (a = F.auswertung()) {
    if (!a.begonnen && !a.laengste) return ['In den letzten 4 Wochen war noch keine lange Übung dabei.'];
    const out = [];
    if (a.begonnen) out.push(`In den letzten 4 Wochen ${a.beendet} von ${a.begonnen} langen Übungen zu Ende gebracht.`);
    if (a.laengste) out.push(`Längste am Stück: ${F.minuten(a.laengste)}.`);
    Object.keys(a.spiele).forEach((g) => {
      const m = a.spiele[g].menge, def = LT.games && LT.games[g], einheit = def && def.fokus && def.fokus.einheit;
      if (m && einheit && m.heute !== m.frueher) out.push(`${def.title}: heute ${m.heute} statt ${m.frueher} ${einheit}.`);
    });
    return out;
  };

  /* ---------------- Platz im Alltag (Tagesabenteuer, Konzept 4) ---------------- */
  /* Lange Sachen: ruhige Übungen, Wissensreisen und das hier Genannte. Alle zählen auf dieselbe Woche; vorgeschlagen werden zuerst die ruhigen Übungen. */
  const BESTAND = ['punkte-verbinden', 'nachspuren', 'lesetreppe'];
  const NUR_GEZAEHLT = ['lesetreppe']; // hat eine eigene Tagesgrenze und keinen Platz im Tagesabenteuer
  F.WOCHE = { hoechstens: 4, mindestens: 2, seltenTage: 14, wiederTage: 7 };
  /** Art einer längeren Sache oder null (alle Wissensreisen sind eine Art). */
  F.art = function (spiel) {
    const def = typeof spiel === 'string' ? LT.games[spiel] : spiel;
    return !def ? null : def.ruhig ? def.id : def.area === 'wissen' ? 'wissen' : BESTAND.includes(def.id) ? def.id : null;
  };
  const tagText = (t) => LT.util.today(new Date(t));
  const tagNr = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d)); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / TAG) : NaN; };
  /** An welchem Tag (Nummer) hat das Kind welche langen Sachen zu Ende gebracht? Map Tag → Set(Art). */
  F.gespielt = function () {
    const out = new Map(), games = LT.progress.profile.games || {};
    Object.keys(games).forEach((id) => {
      const art = F.art(id), h = games[id] && games[id].history;
      if (art && Array.isArray(h)) h.forEach((x) => { if (x && Number(x.t) > 0) { const n = tagNr(tagText(Number(x.t))); if (!out.has(n)) out.set(n, new Set()); out.get(n).add(art); } });
    });
    return out;
  };
  /** Höchste Stufe sicher geschafft oder nichts Neues da: nur noch selten vorschlagen. */
  F.selten = function (def) {
    if (def.fokus && def.fokus.immerNeu) return false; // Schreibheft: jeder Text ist neu, „fertig geübt“ gibt es nicht
    const rec = (LT.progress.profile.games || {})[def.id];
    const deckel = typeof def.levelCap === 'function' ? Number(def.levelCap()) || def.levels : def.levels; // z. B. Schuljahr: höher spielt das Kind nicht
    const lv = Math.min((rec && rec.level) || 1, deckel);
    if (def.fokus && typeof def.fokus.neues === 'function' && !def.fokus.neues(lv)) return true;
    const letzte = rec && Array.isArray(rec.history) ? rec.history[rec.history.length - 1] : null;
    return !!letzte && deckel >= def.levels && letzte.level >= def.levels && letzte.score >= 0.8;
  };
  /**
   * Gehört heute eine längere Sache ins Tagesabenteuer? offen(def): darf das Spiel drankommen? verlauf: ['JJJJ-MM-TT Spiel', …], bisher Vorgeschlagenes.
   * Rückgabe { spiel: id | null, erlaubt, eben }. erlaubt: false = auch zufällig heute keine (Woche voll); eben: Arten vom letzten Mal, heute nicht wieder.
   *   Vorgeschlagenes und Gespieltes zählt je Tag einmal: höchstens 4 von 7 Tagen, möglichst nicht zwei Tage hintereinander. Übt das Kind ohnehin
   *   viel Langes (Lese-Treppe), bleiben zwei Vorschläge je Woche für die ruhigen Übungen. Nie zweimal hintereinander dieselbe Art.
   */
  F.vorschlag = function ({ offen, verlauf = [], jetzt = Date.now() }) {
    const W = F.WOCHE, heute = tagNr(tagText(jetzt)), gespielt = F.gespielt(), tage = new Map();
    const dazu = (n, art) => { if (art && n < heute) { if (!tage.has(n)) tage.set(n, new Set()); tage.get(n).add(art); } };
    gespielt.forEach((s, n) => s.forEach((a) => dazu(n, a)));
    const vorschlaege = new Set();
    verlauf.forEach((x) => { const n = tagNr(x); if (n < heute) { dazu(n, F.art(String(x).slice(11))); vorschlaege.add(n); } });
    const inWoche = (n) => n >= heute - 6 && n < heute;
    const lang = [...tage.keys()].filter(inWoche), vor = [...vorschlaege].filter(inWoche).length;
    const zuletzt = {}; // Art → jüngster Tag
    tage.forEach((s, n) => s.forEach((a) => { zuletzt[a] = Math.max(zuletzt[a] || 0, n); }));
    const letzterTag = Math.max(0, ...tage.keys());
    const eben = letzterTag && heute - letzterTag < W.wiederTage ? [...tage.get(letzterTag)] : []; // dieselbe wie beim letzten Mal: nicht gleich wieder
    if (gespielt.has(heute) || vor >= W.hoechstens) return { spiel: null, erlaubt: false, eben }; // heute schon etwas Langes gemacht oder oft genug angeboten
    const erlaubt = lang.length < W.hoechstens;
    const frei = lang.length < W.mindestens || !tage.has(heute - 1);
    const istRuhig = (a) => !!(LT.games[a] && LT.games[a].ruhig);
    const ruhigTage = lang.filter((n) => [...tage.get(n)].some(istRuhig));
    const nurRuhig = !(erlaubt && frei);
    if (nurRuhig && !(ruhigTage.length < W.mindestens && !ruhigTage.some((n) => n > heute - 3))) return { spiel: null, erlaubt, eben };
    // Kandidaten je Art: noch nie oder am längsten nicht dran gewesen
    const arten = {};
    (LT.gameOrder || Object.keys(LT.games)).forEach((id) => {
      const def = LT.games[id], a = F.art(def);
      if (!a || NUR_GEZAEHLT.includes(a) || (nurRuhig && !def.ruhig) || !offen(def) || (typeof def.geht === 'function' && !def.geht())) return;
      const her = zuletzt[a] ? heute - zuletzt[a] : Infinity;
      if (eben.includes(a)) return;
      if (her < W.seltenTage && F.selten(def)) return;
      const rec = (LT.progress.profile.games || {})[id];
      (arten[a] = arten[a] || { a, her, l: [] }).l.push({ id, t: (rec && Number(rec.lastPlayed)) || 0 });
    });
    const wahl = LT.util.shuffle(Object.values(arten)).sort((x, y) => istRuhig(y.a) - istRuhig(x.a) || (y.her === x.her ? 0 : y.her > x.her ? 1 : -1))[0];
    if (!wahl) return { spiel: null, erlaubt, eben };
    return { spiel: LT.util.shuffle(wahl.l).sort((x, y) => x.t - y.t)[0].id, erlaubt: true, eben };
  };

  /* ---------------- Vergleichsrunde (nur „Suchen“, Konzept 5) ----------------
     Alle vier Wochen ein Zeitpunkt aus zwei gewöhnlichen Runden derselben Stufe an verschiedenen Tagen, ohne Stufenwechsel und ohne Ansage. Der Stand
     steckt ganz in profile.fokus.r (Einträge mit m: 1); es gibt keinen eigenen Zähler, zwei Geräte ergeben daher denselben Plan. */
  F.VERGLEICH = { spiel: 'suchen', abstand: 28, frist: 14, vorher: 3, gleich: 20 };
  F.vergleichImTest = false; // Testmodus: nur, wenn ein Test es einschaltet
  /** Zeitpunkte, älteste zuerst: [{ t, tag, lv, me (null: verschieden große Blätter), q, runden }]; runden 2 = vollständig. */
  F.zeitpunkte = function (fokus = LT.progress.profile.fokus) {
    const out = [];
    let letzterTag = null;
    F.liste(fokus).filter((e) => e.g === F.VERGLEICH.spiel && e.m && e.e && e.q != null).forEach((e) => {
      const tag = tagNr(tagText(e.t));
      if (tag === letzterTag) return; // zwei Geräte am selben Tag: die erste zählt
      letzterTag = tag;
      const p = out[out.length - 1];
      if (p && p.l.length < 2 && p.lv === e.lv && tag - p.tag <= F.VERGLEICH.frist) p.l.push(e);
      else out.push({ t: e.t, tag, lv: e.lv, l: [e] });
    });
    return out.map((p) => ({ t: p.t, tag: p.tag, lv: p.lv, me: p.l.every((e) => e.me === p.l[0].me) ? p.l[0].me || null : null, q: mittel(p.l.map((e) => e.q)), runden: p.l.length }));
  };
  /** Jüngster Vergleich zweier aufeinanderfolgender vollständiger Zeitpunkte derselben Stufe und Blattgröße: { damals, jetzt, urteil } oder null. */
  F.vergleich = function (fokus) {
    const l = F.zeitpunkte(fokus).filter((p) => p.runden === 2);
    for (let i = l.length - 1; i > 0; i--) {
      const damals = l[i - 1], jetzt = l[i], d = jetzt.q - damals.q;
      if (damals.lv === jetzt.lv && damals.me && damals.me === jetzt.me) return { damals, jetzt, urteil: Math.abs(d) < F.VERGLEICH.gleich ? 'gleich' : d > 0 ? 'mehr' : 'weniger' };
    }
    return null;
  };
  /** Ist jetzt eine Vergleichsrunde dran? → { stufe } oder null. Nach zwei Zeitpunkten auf einer Stufe beginnt auf der höheren Stufe des Kindes eine neue Reihe. */
  F.vergleichHeute = function (spiel, jetzt = Date.now()) {
    const V = F.VERGLEICH, P = LT.progress, def = LT.games[spiel];
    if (spiel !== V.spiel || !def || P.settings().vergleich === false || (LT.config.test && !F.vergleichImTest)) return null;
    const alle = F.liste(P.profile.fokus).filter((e) => e.g === spiel), heute = tagNr(tagText(jetzt));
    if (alle.some((e) => e.m && tagNr(tagText(e.t)) >= heute)) return null; // heute schon eine (auch abgebrochen)
    if (F.zwischenstand.lesen(spiel)) return null; // Angefangenes geht vor
    if (alle.filter((e) => e.m && !e.e && !e.z && heute - tagNr(tagText(e.t)) <= V.frist).length >= 2) return null; // zweimal abgebrochen: zwei Wochen Ruhe (die Vergleichsrunde hat keinen Zwischenstand)
    const stufe = LT.util.clamp(Number((P.profile.games[spiel] || {}).level) || 1, 1, def.levels);
    const l = F.zeitpunkte(), p = l[l.length - 1];
    if (!p) return alle.filter((e) => e.e && !e.m).length >= V.vorher ? { stufe } : null; // erst nach ein paar Runden Eingewöhnung
    if (p.runden < 2 && heute - p.tag <= V.frist) return { stufe: p.lv };
    if (p.runden < 2) return { stufe: l.length > 1 ? l[l.length - 2].lv : stufe }; // die zweite Runde kam nie: neu anfangen
    if (heute - p.tag < V.abstand) return null;
    const reihe = l.length > 1 && l[l.length - 2].runden === 2 && l[l.length - 2].lv === p.lv;
    return { stufe: reihe && stufe > p.lv ? stufe : p.lv };
  };

  /* ---------------- Zwischenstand ---------------- */
  const KEY = 'fokusStand';
  const alleStaende = () => { const s = LT.store.get(KEY, null); return isObj(s) ? s : {}; };
  F.zwischenstand = {
    /** Gestern Abend begonnen, heute Abend weiter: gültig am selben und am nächsten Kalendertag. */
    GILT_TAGE: 1,
    /** Stand eines Spiels ablegen (reine JSON-Daten); überschreibt den vorigen und gilt bis zum Ende des nächsten Tages. */
    speichern(spiel, daten) {
      try {
        const s = alleStaende();
        s[spiel] = Object.assign({}, daten, { t: Date.now() });
        LT.store.set(KEY, s);
        return true;
      } catch (e) { console.error(e); return false; }
    },
    /** Gültiger Stand oder null (abgelaufene werden dabei entfernt; ein Stempel aus der Zukunft gilt als abgelaufen). */
    lesen(spiel) {
      const s = alleStaende()[spiel];
      if (!isObj(s)) return null;
      const t = Number(s.t);
      if (t > 0 && t <= Date.now() + 60000 && tagNr(tagText(Date.now())) - tagNr(tagText(t)) <= F.zwischenstand.GILT_TAGE) return s;
      F.zwischenstand.verwerfen(spiel);
      return null;
    },
    /** Teilrunde angerechnet: Sterne merken, damit die Fortsetzung sie nicht noch einmal bekommt (start: Beginn der Runde). */
    angerechnet(spiel, start, sterne) {
      const s = alleStaende();
      if (!isObj(s[spiel]) || s[spiel].a !== start) return;
      s[spiel].vs = sterne;
      LT.store.set(KEY, s);
    },
    verwerfen(spiel) {
      const s = alleStaende();
      if (!(spiel in s)) return;
      delete s[spiel];
      if (Object.keys(s).length) LT.store.set(KEY, s); else LT.store.remove(KEY);
    },
  };

  /** Ansage für Kinder, die noch nicht lesen (alles ganz aufgenommen): der gemeinte Knopf ist dabei umrandet. */
  F.SATZ_WEITER = 'Wie geht es weiter?';
  F.SATZ_WEITER_JA = 'Tippe auf den grünen Knopf.';
  F.SATZ_WEITER_NEU = 'Nochmal spielen? Dann tipp auf die Pfeile.';
  /**
   * „Weitermachen?“ – ▶️ Weiter groß und grün, darunter kleiner 🔁 Von vorn; darüber das Spielbild und die schon geschafften Punkte.
   * def.geschafft(stand) → fertige Aufgaben (sonst stand.i), def.standText(stand) → Satz dazu für Kinder, die lesen,
   * def.neuKnopf: [Zeichen, Text] statt „Von vorn“.
   * Rückgabe: { wahl: Promise<'weiter' | 'neu'>, zu() }.
   */
  F.frage = function (def, stand) {
    const el = LT.util.el, liest = LT.progress.stageRank() >= 2;
    const n = ganz(stand.n);
    let i = ganz(stand.i), text = null;
    try { if (def.geschafft) i = Number(def.geschafft(stand)) || 0; if (def.standText) text = def.standText(stand); } catch (e) { console.error(e); }
    i = Math.min(i, n);
    let fertig, weg = false;
    const wahl = new Promise((res) => { fertig = res; });
    const knopf = (cls, icon, text, w) => LT.ui.button(text, () => { weg = true; LT.speech.stop(); ov.remove(); fertig(w); }, { icon, big: w === 'weiter', cls });
    const ja = knopf('btn-green wm-weiter', '▶️', 'Weiter', 'weiter'), neu = knopf('wm-neu', (def.neuKnopf || [])[0] || '🔁', (def.neuKnopf || [])[1] || 'Von vorn', 'neu');
    const punkte = el('div.wm-punkte', { 'aria-hidden': 'true' });
    const punkt = LT.engine.punkteZahl(def, n), an = Math.floor((i * punkt) / (n || 1));
    for (let k = 0; k < punkt; k++) punkte.appendChild(el('i' + (k < an ? '.on' : '')));
    const ov = LT.ui.overlay([
      el('h2', 'Weitermachen?'),
      el('div.wm-bild', { 'aria-hidden': 'true' }, LT.util.emoji(def.icon || '⭐')),
      n > 1 ? punkte : null,
      liest && (text || (n > 1 && i > 0)) ? el('p.wm-text', text || (i === 1 ? `Eine von ${n} Aufgaben ist schon geschafft.` : `${i} von ${n} Aufgaben sind schon geschafft.`)) : null,
      el('div.actions', ja, neu),
    ], { className: 'weitermachen' });
    ov.dataset.test = 'weitermachen';
    // keiner der beiden Knöpfe ist vorgewählt; der Tastaturfokus bleibt im Dialog
    const feld = ov.querySelector('.panel');
    if (ov.contains(document.activeElement)) { feld.tabIndex = -1; feld.style.outline = 'none'; try { feld.focus({ preventScroll: true }); } catch (e) { /* egal */ } }
    if (!liest) (async () => {
      for (const [satz, k] of [[F.SATZ_WEITER], [F.SATZ_WEITER_JA, ja], [F.SATZ_WEITER_NEU, neu]]) {
        if (weg || !ov.isConnected) return;
        if (k && LT.speech.mode() === 'auto') k.classList.add('wm-jetzt');
        await LT.speech.say(satz);
        if (k) k.classList.remove('wm-jetzt');
      }
    })();
    return { wahl, zu: () => { weg = true; ov.remove(); } };
  };

  LT.fokus = F;
})();
