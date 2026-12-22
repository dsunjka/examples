/* ==========================================================================
   Flos Lese-Treppe – Kernlogik OHNE Oberfläche (AP2)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, Abschnitt 7 „AP2“ sowie 4.2 (Begriffe), 4.4 (Stufen), 4.6 (Hilfe-Leiter, Fehlerdiagnose),
   4.7 (Aufstieg, Karteikasten, Anti-Raten), 4.9 (Sitzung), 6.4 (Datenmodell, nur soweit die Logik es braucht).

   Namensraum: LT.leseTreppe.kern  (Daten: LT.lesenDaten aus js/data/lesen-daten.js, muss vorher geladen sein).
   REINE FUNKTIONEN: kein DOM, kein Speichern, kein Date.now()/Math.random() im Inneren. Zufall kommt als Generator `rnd()` (0 <= x < 1, z. B.
   K.rng(seed)), die Zeit als Zahl `now` (ms) bzw. Kalendertag `tag` ('JJJJ-MM-TT'). Läuft im Browser und in Node (vm mit { window: { LT } }).
   Zustände (profile.lesen, Karteikasten) werden nie verändert: jede Funktion liefert einen neuen Wert.

   Aufbau (Reihenfolge der Abschnitte unten)
     1  Grundlagen          rng, STUFEN, GEBAUT_BIS, SCHWELLEN, Stufen-Rechnung, Klangschrift, Dialekt-Regel
     2  Material            ziele(stufe, uebung, z), stoff, Schrift (Groß/klein, Ma → ma)
     3  Ablenker            ablenker(...) mit den Arten V K D E A T G B S und den Anti-Rate-Regeln (4.7)
     4  Aufgaben            aufgabe(stufe, uebung, rnd, opts) für Ü1 bis Ü11, Hör-Silbe (HS), Satz-Bild (SB) und Tandem (T), pruefeAufgabe(a)
     5  Hilfe, Diagnose     Hilfe-Leiter H0 bis H4, bewerte(), diagnose() (V K D E A T S), ratemuster()
     6  Karteikasten        kastenSchritt(), faelligeKarten(), schreibtKasten() (Regeln aus 4.7, Erweiterung von P.itemResult nur als Modell)
     7  Belege, Aufstieg    beleg() und verbuche() je Sitzung, stand(), sicher (sinkt nie), Stand für Eltern, Lese-Check, Hinweise
     8  Sitzung             neueElemente(), sitzungsplan(), tandemPlan(), naechsterSchritt() (8 bis 10 Min / 24 Aufgaben, Prüfaufgaben früh), Quoten-Steuerung

   Nachbesserung AP2 (Prüfbericht): Aufnahme-Pflicht (K.CLIP_PFLICHT_BIS, kein Ziel und keine Hör-Antwort ohne Clip außerhalb des Tandems), Ma → ma erst
   an einem späteren Tag, Kleinschrift-Aufgaben reserviert (fünf je Sitzung, auf zehn am Tag aufgefüllt), Aufwärmen nach Zeit begrenzt,
   Ausklang nur mit zugelassenen Graphemen, Wiederholungen früherer Stufen im Zähler an/aok (Auffrischen), Stufe 1 groß UND klein (Karteikasten sg/sk).

   Schrift (Elternwunsch „nur Druckbuchstaben“, das Kind geht noch nicht zur Schule): Standard ist die Einstellung „gross“ (settings.lesenSchrift).
   Dann zeigt JEDE Stufe nur GROSSBUCHSTABEN, Stufe 1 nur die Großform (Aufstieg verlangt nur sg), das Aufwärmen enthält keine Kleinschrift-Aufgaben,
   und `klein`/`kleinVoll` werden weder verlangt noch gesetzt. „auto“ (später kleine Buchstaben) und „buch“ verhalten sich wie vor dieser Änderung.

   Aufstieg allein nach Können (keine Wartezeiten, Elternwunsch): siehe Abschnitt 7 und D.SCHWELLEN.aufstieg.
   ========================================================================== */
(function () {
  'use strict';
  const LT = (window.LT = window.LT || {});
  const D = LT.lesenDaten;
  if (!D || !D.STUFEN || !D.helfer) throw new Error('treppe-kern.js: js/data/lesen-daten.js muss vorher geladen sein');
  const K = (LT.leseTreppe = LT.leseTreppe || {}).kern = {};

  /* ======================================================================
     1  Grundlagen
     ====================================================================== */
  const STUFEN = D.STUFEN;
  const SW = D.SCHWELLEN;
  const H = D.helfer;
  /** Höchste Stufe, deren Oberfläche gebaut ist (4.2): nach AP6 `4b`, nach AP7 `7b`, nach AP11 `10`. */
  const GEBAUT_BIS = '4b';
  K.STUFEN = STUFEN;
  K.GEBAUT_BIS = GEBAUT_BIS;
  /**
   * Aufnahme-Pflicht (4.4 Stufe 4b „Material mit vorhandenen Aufnahmen“, 4.7 Anti-Raten Nr. 2, AP4 „nur Tandem“): In den gebauten Stufen
   * (bis einschließlich K.CLIP_PFLICHT_BIS, Standard GEBAUT_BIS) wird außerhalb des Tandems nie ein Item ohne Aufnahme (`nurTandem`) Ziel einer
   * Aufgabe, und bei Hör-Antworten hat jede Antwort einen Clip. Ohne diese Pflicht wäre eine Hör-Antwort nicht hörbar, die Aufgabe nicht lösbar.
   * Für die Stufen darüber gibt es noch keine Oberfläche und bis AP10 keine Aufnahmen: dort bleibt das Material unverändert.
   */
  K.CLIP_PFLICHT_BIS = GEBAUT_BIS;
  /** Alle Schwellen stehen an EINER Stelle: D.SCHWELLEN (4.1 Nr. 10, Startwerte, nach AP-P anzupassen). */
  K.SCHWELLEN = SW;
  K.UEBUNGEN = ['U1', 'U2', 'U3', 'U4', 'HS', 'U5', 'U6', 'U7', 'U8', 'U9', 'U10', 'U11', 'SB', 'T'];

  const sIdx = (s) => STUFEN.indexOf(String(s));
  K.stufeIndex = sIdx;
  /** −1, 0, 1 nach Position in STUFEN */
  K.vergleiche = (a, b) => Math.sign(sIdx(a) - sIdx(b));
  K.hoehere = (a, b) => (sIdx(a) >= sIdx(b) ? a : b);
  K.niedrigere = (a, b) => (sIdx(a) <= sIdx(b) ? a : b);
  K.naechsteStufe = (s) => STUFEN[Math.min(STUFEN.length - 1, sIdx(s) + 1)];
  const spaeter = (a, b) => sIdx(a) >= sIdx(b);

  /* ---- Zufall: mulberry32, Zustand nur im Generator ---- */
  K.rng = function (seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const teilRng = (rnd) => K.rng(Math.floor(rnd() * 4294967296));
  K.teilRng = teilRng;
  const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];
  function mische(rnd, a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  const uniq = (a) => a.filter((x, i) => a.indexOf(x) === i);
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const kopie = (o) => JSON.parse(JSON.stringify(o));

  /* ---- Kalendertag (Ortszeit) ---- */
  const p2 = (n) => (n < 10 ? '0' : '') + n;
  K.tagVon = function (ms) { const d = new Date(ms); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const TAG_MS = 86400000;

  /* ---- Klangschrift (4.10 Nr. 6/8): gleich klingende Antworten erkennen. Nutzt die Normalisierung aus D.SPERRLISTE.klang. ---- */
  function klangschrift(text) {
    let s = String(text).toLowerCase().replace(/[^a-zäöüß]+/g, ' ').trim().replace(/ä/g, 'e').replace(/ö/g, 'o').replace(/ü/g, 'u');
    D.SPERRLISTE.klang.forEach((p) => { s = s.split(p[0]).join(p[1]); });
    s = s.replace(/x/g, 'ks').replace(/qu/g, 'kw');
    return s.split(' ').map((w) => {
      w = w.replace(/(.)\1+/g, '$1').replace(/h(?=[^aeiou])/g, '');
      return w.replace(/b$/, 'p').replace(/d$/, 't').replace(/g$/, 'k');
    }).join(' ');
  }
  K.klangschrift = klangschrift;
  const FALTE = { d: 't', b: 'p', g: 'k' };
  const zerlege = (t) => H.zerlege(String(t).replace(/-/g, ''));
  /** Dialekt (4.6): Zwei Hör-Antworten dürfen sich nie allein in d/t, b/p oder g/k unterscheiden (auch nicht mehrfach). */
  K.nurDialektUnterschied = function (a, b) {
    const zh = (t) => [].concat.apply([], String(t).split('-').map((p, i) => (i ? ['-'] : []).concat(H.zerlege(p)))); // Bindestrich bleibt als Trenner (zerlegte Teams: Ba-um ≠ Baum)
    const x = zh(a), y = zh(b);
    if (x.join('|') === y.join('|')) return true;
    if (x.length !== y.length) return false;
    const f = (l) => l.map((g) => FALTE[g] || g).join('|');
    return f(x) === f(y);
  };
  K.gleichKlang = (a, b) => klangschrift(a) === klangschrift(b);

  /* ---- Anzahl Antworten (4.7 Anti-Raten Nr. 1): drei bis Stufe 5, vier ab Stufe 6; Prüfaufgaben mit Wahl (Ü2, HS, Ü5) immer vier ---- */
  const BELEG_WAHL = { U2: 1, HS: 1, U5: 1 };
  /** beleg: die Aufgabe ist eine Prüfaufgabe (oder soll genauso aussehen). */
  K.anzahlAntworten = function (stufe, uebung, beleg) {
    if (uebung === 'SB') return 4;
    if (uebung === 'U11') return 3;
    if (beleg && BELEG_WAHL[uebung]) return SW.antworten.beleg;
    return spaeter(stufe, '6') ? SW.antworten.abStufe6 : SW.antworten.bisStufe5;
  };

  /* ---- Schrift (4.3): Standard „nur Großbuchstaben“, Automatik für die Stufen 2 bis 4b nur auf Wunsch ---- */
  /** Standard der Einstellung `settings.lesenSchrift` (fehlt sie oder ist sie unbekannt, gilt „gross“). */
  K.SCHRIFT_STANDARD = 'gross';
  /** Die Einstellung der Eltern bereinigen: 'gross' (nur Großbuchstaben, Standard) | 'auto' (später kleine Buchstaben) | 'buch' (wie im Buch). */
  K.schriftEinst = function (einst) { return einst === 'auto' || einst === 'buch' || einst === 'gross' ? einst : K.SCHRIFT_STANDARD; };
  /**
   * 'gross' (nur Großbuchstaben, alle Stufen), 'beide' (Stufe 1 zeigt Groß und Klein), 'Ma' (großer Anfang), 'buch' (wie im Buch).
   * einst: 'gross' (Standard, auch ohne Angabe) | 'auto' | 'buch' (Elternbereich, E4). Nur mit 'gross' zeigt Stufe 1 keine Kleinbuchstaben und gilt die Großschrift ab 5a.
   */
  K.schriftModus = function (stufe, lesen, einst) {
    const e = K.schriftEinst(einst);
    if (e === 'gross') return 'gross';
    if (String(stufe) === '1') return 'beide';
    if (spaeter(stufe, SW.schrift.buchAb)) return 'buch';
    if (e === 'buch') return 'buch';
    const l = lesen || {};
    if (!l.klein) return 'gross';
    return l.kleinVoll ? 'buch' : 'Ma';
  };
  /**
   * Text für die Anzeige. Silben und Quatschwörter stehen klein im Buch, Wörter mit großem Anfang (so liefern es die Daten).
   * 'gross': alles in Großbuchstaben (ä → Ä …). Das ß gibt es in den gebauten Stufen 1 bis 4b nicht (Test); in späteren Stufen wird es zu „SS“
   * (so schreibt man ß in Großschrift; das Zeichen ẞ lernt in der Schule niemand), UI.teile gibt „SS“ als eine Karte.
   */
  K.zeige = function (text, modus) {
    const t = String(text);
    if (modus === 'gross') return t.toUpperCase();
    if (modus === 'Ma') return cap(t.toLowerCase());
    return t;
  };

  /* ======================================================================
     2  Material
     ====================================================================== */
  const erlaubt = (stufe) => D.STUFEN_INFO[stufe].erlaubt;
  const istV = H.istVokal;
  const flach = (it) => {
    if (it.graphem) return [it.graphem];
    return Array.isArray(it.grapheme && it.grapheme[0]) ? [].concat.apply([], it.grapheme) : (it.grapheme || zerlege(it.text)).slice();
  };
  /** Einheitliche Sicht auf ein Item der Daten: { key, text, art ('g','s','w','q','z'), stufe, gr (flache Graphemliste), silben } */
  function info(it) {
    if (!it) return null;
    const art = it.key.charAt(0);
    return { key: it.key, text: it.text, art, stufe: it.stufe, gr: art === 'z' ? [] : flach(it), silben: it.silben || null, it };
  }
  K.itemInfo = info;
  const itemZuKey = (key) => H.item(key, undefined) || null;
  const cache = { stoff: {}, ablPool: {} };

  /** Material einer Stufe, bei Stufenteilung (z = 1 oder 2) nur die Teilmenge T1/T2 (4.7). z = 0, 3 oder fehlend: volle Stufe. */
  function stoff(stufe, z) {
    const ck = stufe + '|' + (z === 1 || z === 2 ? z : 0);
    if (cache.stoff[ck]) return cache.stoff[ck];
    const m = H.material(stufe);
    const out = {};
    const keys = z === 1 || z === 2 ? new Set(D.T1T2Keys[stufe]['T' + z]) : null;
    Object.keys(m).forEach((k) => { out[k] = keys ? m[k].filter((it) => keys.has(it.key)) : m[k].slice(); });
    return (cache.stoff[ck] = out);
  }
  K.stoff = stoff;

  /** Ü9-Ziele: Wörter mit eigenem Bild (Daten: ue9). */
  const ue9Woerter = (stufe) => H.material(stufe).woerter.filter((w) => w.ue9);

  /**
   * Zielitems einer Übung in einer Stufe (Prüfaufgaben und Aufgaben der Stufe).
   * kasten: nur für Stufe 9 (Wörter des Lese-Schatzes gelten dort als Items der aktuellen Stufe, 4.4).
   */
  const clipPflicht = (stufe, uebung) => uebung !== 'T' && sIdx(stufe) <= sIdx(K.CLIP_PFLICHT_BIS);
  K.clipPflicht = clipPflicht;
  /** Item ohne jede Aufnahme (Markierung `nurTandem` oder kein Eintrag im Verzeichnis, z. B. ein Stopp-Laut für sich allein). */
  const ohneAufnahme = (it) => !!it.nurTandem || !['l', 'n', 'g', 't'].some((art) => H.clip(it.key, art));
  K.ohneAufnahme = ohneAufnahme;
  /**
   * Freigabe-Hook (5.3, 5.5): Die Oberfläche setzt K.freigabe = (key, art) => darf der Clip jetzt gespielt werden (Hörprobe, Stimme an)?
   * Ohne Hook (Tests des Kerns, Tandem) gilt nur die Datenlage. Mit Hook wählt der Kern Ziele und Ablenker nur aus freigegebenen Clips und
   * rechnet die Zusatzbedingungen nur mit Items, die allein spielbar sind: Was die Hörprobe nicht besteht, bleibt „nur Tandem“.
   */
  K.freigabe = null;
  const frei = (key, art) => !K.freigabe || !!K.freigabe(key, art);
  const normalArt = (key) => (String(key).charAt(0) === 'g' ? 'l' : 'n');
  /** Welche Clips (Schlüssel, Art) braucht die Aufgabe? Fehlt einer, wird sie übersprungen (4.6, 5.4). */
  K.clipBedarf = function (a) {
    const k = a.ziel.key, L = [];
    switch (a.uebung) {
      case 'U1': case 'U2': L.push([k, 'l']); break;
      case 'U3': L.push([k, 'g']); break;
      case 'U4': L.push([k, 'g']); (a.antworten || []).forEach((x) => L.push([x.key, 'n'])); break;
      case 'HS': L.push([k, 'n']); break; // die geschriebenen Antworten klingen vor der Wahl nicht
      case 'U5': (a.antworten || []).forEach((x) => L.push([x.key, 'n'])); break;
      case 'U6': if (a.vorlesen) L.push([k, normalArt(k)]); break;
      case 'U7': case 'U10': L.push([k, normalArt(k)]); break;
      case 'U11': L.push([k, 'g']); break;
      default: break;
    }
    return L;
  };
  /** Kann das Item allein gespielt werden (irgendein vorhandener, freigegebener Clip)? */
  const alleinSpielbar = (key) => !K.freigabe || ['l', 'n', 'g'].some((art) => H.clip(key, art) && K.freigabe(key, art));
  /** Ziel einer Übung: der Clip, den die Aufgabe für das Ziel selbst braucht, ist freigegeben. */
  const zielFrei = (uebung, it) => K.clipBedarf({ uebung, ziel: { key: it.key }, vorlesen: true, antworten: [{ key: it.key }] }).every(([k, art]) => frei(k, art));
  function ziele(stufe, uebung, z, kasten) {
    const l = ziele0(stufe, uebung, z, kasten);
    return clipPflicht(stufe, uebung) ? l.filter((it) => !ohneAufnahme(it) && zielFrei(uebung, it)) : l;
  }
  function ziele0(stufe, uebung, z, kasten) {
    const st = stoff(stufe, z);
    const i = sIdx(stufe);
    const ab5 = i >= sIdx('5a');
    const saetzeMit = st.saetze.filter((s) => s.familie);
    switch (uebung) {
      case 'U1': return st.laute;
      case 'U2': return st.laute;
      case 'U3': case 'U4': case 'HS': case 'U7': return st.silben;
      case 'U5': return st.silben.concat(st.quatsch, ab5 ? st.woerter : [], String(stufe) === '9' ? st.blitz : []);
      case 'U6': return ab5 ? st.woerter.concat(st.quatsch) : st.silben;
      case 'U8': return st.woerter.concat(st.quatsch);
      case 'U9': {
        let w = st.woerter.filter((x) => x.ue9);
        if (String(stufe) === '9' && kasten && !(z === 1 || z === 2)) {
          K.schatz(kasten).forEach((key) => { const it = H.item(key); if (it && it.ue9 && !w.some((x) => x.key === key)) w = w.concat(it); });
        }
        return w;
      }
      case 'U10': return st.laute.concat(st.silben, st.quatsch, st.woerter);
      case 'U11': return D.bild1b;
      case 'SB': return saetzeMit;
      case 'T': return String(stufe) === '1' ? st.laute : st.silben.concat(st.woerter, st.quatsch, st.blitz, st.saetze);
      default: return [];
    }
  }
  K.ziele = ziele;
  /** Items, die als „Items der aktuellen Stufe“ zählen (Prüfaufgaben). */
  K.stufenItems = function (stufe, z, kasten) {
    const out = [];
    const seen = new Set();
    (D.STUFEN_INFO[stufe].pruef || []).concat(['T']).forEach((u) => ziele(stufe, u, z, kasten).forEach((it) => { if (!seen.has(it.key)) { seen.add(it.key); out.push(it); } }));
    return out;
  };

  /* ======================================================================
     3  Ablenker (4.4, 4.6, 4.7 Anti-Raten, 4.10 Nr. 8)
     ====================================================================== */
  const AEHNLICH = D.ABLENKER.aehnlich;
  const aehnlichZu = (g, h) => AEHNLICH.some((p) => (p[0] === g && p[1] === h) || (p[0] === h && p[1] === g));
  const KOPF_VERBOTEN = { r: 1, h: 1, w: 1, b: 1, d: 1, g: 1, j: 1, v: 1, z: 1 }; // nie am Silbenende (4.10 Nr. 2)
  const sperrNorm = (() => {
    const s = new Set();
    /* Ergänzung für Ablenker (Hör-Antworten, die das Kind sieht): auch Wörter, die ein Kind nicht lesen soll oder die Angst machen */
    const ZUSATZ = ['kot', 'kotz', 'rotz', 'pupu', 'lulu', 'fick', 'nutte', 'tod', 'tot', 'wut', 'hass', 'mord', 'blut', 'nazi', 'hitler', 'bumsen', 'schlampe'];
    D.SPERRLISTE.woerter.concat(D.SPERRLISTE.marken, ZUSATZ).forEach((w) => s.add(klangschrift(w)));
    return s;
  })();
  const sperrSilbe = (text) => sperrNorm.has(klangschrift(text));
  const sperrMemo = new Map();
  const sperrNah = (text) => {
    let r = sperrMemo.get(text);
    if (r === undefined) { r = sperrNah0(text); sperrMemo.set(text, r); }
    return r;
  };
  const sperrNah0 = (text) => {
    const k = klangschrift(text);
    if (sperrNorm.has(k)) return true;
    const p = D.SPERRLISTE.nahe || [];
    for (const w of sperrNorm) {
      if (w.length !== k.length) continue;
      let diff = 0, okp = false;
      for (let i = 0; i < k.length; i++) if (k[i] !== w[i]) { diff++; okp = p.some((q) => (q[0] === k[i] && q[1] === w[i]) || (q[1] === k[i] && q[0] === w[i])); }
      if (diff === 1 && okp) return true;
    }
    return false;
  };

  function textAus(gr, vorlage) {
    const t = gr.join('');
    return /^[A-ZÄÖÜ]/.test(vorlage) ? cap(t) : t;
  }
  const kons = (g) => !istV(g);
  /** Stellt sicher, dass der Kandidat wieder in genau diese Grapheme zerfällt (keine zufälligen Teams) und kein Doppelmitlaut entsteht. */
  function sauber(gr, vorlage) {
    const t = gr.join('');
    const z = zerlege(t);
    if (z.length !== gr.length || z.join('|') !== gr.join('|')) return null;
    for (let i = 1; i < gr.length; i++) if (kons(gr[i]) && gr[i] === gr[i - 1]) return null;
    return textAus(gr, vorlage);
  }
  const TEAM_TEILE = { ei: ['e', 'i'], au: ['a', 'u'], eu: ['e', 'u'], ie: ['i', 'e'], sch: ['s', 'ch'], ch: ['c', 'h'] };

  /**
   * Kandidaten einer Art für ein Ziel (nach Vorzug geordnet, noch nicht gegen die anderen Antworten geprüft).
   * art: V anderer Selbstlaut | K anderer Mitlaut | D gedrehte Silbe | E Ende fehlt oder anders | T Team zerlegt
   */
  let zugAktiv = null; // Grapheme, die in dieser Sitzung zugelassen sind (K.aufgabe, opts.zugelassen): Ablenker und Karten nehmen keine noch nicht eingeführten
  const erlaubtZug = (poolStufe, ziel) => {
    const l = erlaubt(poolStufe);
    return zugAktiv ? l.filter((g) => zugAktiv.indexOf(g) >= 0 || (ziel && ziel.gr && ziel.gr.indexOf(g) >= 0)) : l;
  };
  function kandidaten(art, ziel, poolStufe, rnd) {
    const gr = ziel.gr, vorl = ziel.text;
    const erl = erlaubtZug(poolStufe, ziel);
    const vokale = erl.filter((g) => istV(g) && g.length === 1);
    const konsonanten = erl.filter((g) => !istV(g));
    const out = [];
    const nimm = (g2) => { const t = sauber(g2, vorl); if (t && t.toLowerCase() !== vorl.toLowerCase()) out.push({ text: t, grundGr: g2 }); };
    if (art === 'V') {
      gr.forEach((g, i) => {
        if (!istV(g)) return;
        mische(rnd, vokale.filter((v) => v !== g)).sort((a, b) => (aehnlichZu(g, b) ? 0 : 1) - (aehnlichZu(g, a) ? 0 : 1)).forEach((v) => { const g2 = gr.slice(); g2[i] = v; nimm(g2); });
      });
    } else if (art === 'K') {
      gr.forEach((g, i) => {
        if (istV(g)) return;
        const vorn = i > 0 && kons(gr[i - 1]), hinten = i + 1 < gr.length && kons(gr[i + 1]);
        const coda = i > 0 && istV(gr[i - 1]) && (i + 1 === gr.length || kons(gr[i + 1]));
        let wahl;
        if (vorn || hinten) {
          // Häufung (Stufe 8b): nur das zweite Glied bl/br/fl/fr/kl/kr/gl/gr/pl/pr tauschen, sonst klingt es unaussprechbar
          if (vorn && !hinten && (g === 'l' || g === 'r') && ['b', 'f', 'k', 'g', 'p'].indexOf(gr[i - 1]) >= 0) wahl = [g === 'l' ? 'r' : 'l'].filter((x) => erl.indexOf(x) >= 0);
          else return;
        } else wahl = konsonanten.filter((k) => k !== g && !(coda && KOPF_VERBOTEN[k]) && !(k === 'h' && i > 0 && istV(gr[i - 1]))); // h nach Selbstlaut läse sich als Dehnungs-h
        if (coda && i + 1 < gr.length) wahl = wahl.filter((k) => !kons(gr[i + 1]) || k !== gr[i + 1]); // kein Doppelmitlaut über die Silbengrenze
        mische(rnd, wahl).sort((a, b) => (aehnlichZu(g, b) ? 0 : 1) - (aehnlichZu(g, a) ? 0 : 1)).forEach((k) => { const g2 = gr.slice(); g2[i] = k; nimm(g2); });
      });
    } else if (art === 'E') {
      const last = gr[gr.length - 1];
      if (kons(last) && gr.length > 2) nimm(gr.slice(0, -1)); // Mus → Mu
      if (kons(last)) mische(rnd, konsonanten.filter((k) => k !== last && !KOPF_VERBOTEN[k] && !(gr.length > 1 && kons(gr[gr.length - 2])))).forEach((k) => { const g2 = gr.slice(); g2[g2.length - 1] = k; nimm(g2); });
      else mische(rnd, konsonanten.filter((k) => !KOPF_VERBOTEN[k])).forEach((k) => nimm(gr.concat(k))); // ta → tas
      if (kons(last) && gr.length === 2) nimm(gr.slice(0, -1)); // am → a (nur wenn nichts anderes bleibt, kommt zuletzt)
    } else if (art === 'D') {
      if (gr.length === 2) nimm([gr[1], gr[0]]);
    } else if (art === 'T') {
      gr.forEach((g, i) => {
        if (!TEAM_TEILE[g]) return;
        const teil = TEAM_TEILE[g];
        const t = gr.slice(0, i).join('') + teil.join('-') + gr.slice(i + 1).join('');
        out.push({ text: /^[A-ZÄÖÜ]/.test(vorl) ? cap(t) : t, grundGr: gr.slice(0, i).concat(teil, gr.slice(i + 1)), zerlegt: true });
      });
    }
    // Duplikate nach Text entfernen
    const seen = new Set();
    return out.filter((c) => (seen.has(c.text) ? false : seen.add(c.text)));
  }

  /** Gibt es zu dieser Aufgabe (Clip-Vorgabe) eine Aufnahme? Für Texte, die als Item vorkommen, nach den Daten; sonst unbekannt (false). */
  function clipDa(text) {
    const t = String(text).replace(/-/g, '');
    const low = t.toLowerCase();
    const it = H.item('s:' + low) || H.item('w:' + low) || H.item('q:' + low);
    return !!it && !it.nurTandem && frei(it.key, 'n');
  }
  K.clipDa = clipDa;

  /** Passt der Kandidat zu den schon gewählten Antworten? (kein Gleichklang, bei Hörantworten keine nur-d/t-b/p-g/k-Paare, keine Sperrnähe) */
  function vertraeglich(text, vorhanden, hoer) {
    const k = klangschrift(text);
    if (sperrNah(text)) return false;
    for (const v of vorhanden) {
      if (klangschrift(v) === k) return false;
      if (hoer && K.nurDialektUnterschied(v, text)) return false;
    }
    return true;
  }
  K.vertraeglich = vertraeglich;

  const WORT_RANG = D.ABLENKER.wortAblenker; // ['erste-silbe','erster-buchstabe','gleiche-stufe','stufe-davor']

  /** Welche Ablenker-Arten fordert die Stufe? (D.ABLENKER.stufen; fehlt der Eintrag, gilt eine sinnvolle Vorgabe). */
  function artenFuer(stufe, uebung, n, rnd) {
    const e = D.ABLENKER.stufen[stufe] && D.ABLENKER.stufen[stufe][uebung];
    let arten;
    if (e && e.arten && e.arten.length) arten = (e.alternativ && rnd && rnd() < 0.5 ? e.alternativ : e.arten).slice();
    else if (uebung === 'U9') arten = ['A', 'A', 'A'];
    else if (uebung === 'U2') arten = ['G', 'G', 'G'];
    else if (uebung === 'U11') arten = ['B', 'B'];
    else if (sIdx(stufe) >= sIdx('6')) arten = ['E', 'V', 'K'];
    else if (stufe === '4b') arten = ['D', 'V'];
    else arten = ['V', 'K'];
    while (arten.length < n - 1) arten.push(uebung === 'U9' ? 'A' : arten.length % 2 ? 'K' : 'V');
    return arten.slice(0, n - 1);
  }
  K.artenFuer = artenFuer;

  /** Ablenker für Wörter mit Bild (Ü9): Rang 1 gleiche erste Silbe, 2 gleicher erster Buchstabe, 3 gleiche Stufe, 4 Stufe davor. */
  function bildAblenker(ziel, poolStufe, n, rnd) {
    const zi = ziel.it;
    const pool = [];
    STUFEN.slice(0, sIdx(poolStufe) + 1).forEach((s) => ue9Woerter(s).forEach((w) => { if (!pool.some((x) => x.key === w.key)) pool.push(w); }));
    const erste = (w) => w.silben[0].toLowerCase();
    const buch = (w) => w.text.charAt(0).toLowerCase();
    const rangVon = (w) => (erste(w) === erste(zi) ? 0 : buch(w) === buch(zi) ? 1 : w.stufe === poolStufe ? 2 : 3);
    const kand = mische(rnd, pool.filter((w) => w.key !== zi.key && w.bild && w.bild !== zi.bild)).sort((a, b) => rangVon(a) - rangVon(b));
    const gew = [];
    for (const w of kand) {
      if (gew.length >= n) break;
      if (gew.some((x) => x.w.bild === w.bild)) continue;
      if (!vertraeglich(w.text, [zi.text].concat(gew.map((x) => x.w.text)), false)) continue;
      gew.push({ w, rang: WORT_RANG[rangVon(w)] });
    }
    return gew.length === n ? gew : null;
  }

  /**
   * Ablenker zu einem Ziel. ziel = info(Item). Liefert { antworten: [ { text, art, rang?, key?, bild? } ], arten } oder null.
   * opts: { hoer, nurMitClip, arten (vorgegeben) }
   * Fehlt für eine geforderte Art ein Kandidat, wird auf V, K, E ausgewichen (fallback:true); die Prüfung zählt solche Fälle.
   */
  function ablenker(ziel, uebung, poolStufe, rnd, opts) {
    const o = opts || {};
    const n = (o.anzahl || K.anzahlAntworten(poolStufe, uebung, o.beleg));
    const hoer = o.hoer !== undefined ? o.hoer : uebung === 'U4' || uebung === 'HS' || uebung === 'U5' || uebung === 'U11';
    const arten = o.arten || artenFuer(poolStufe, uebung, n, rnd);
    const gewaehlt = [];
    const texte = [ziel.text];
    if (uebung === 'U9') {
      const g = bildAblenker(ziel, poolStufe, n - 1, rnd);
      if (!g) return null;
      return { arten: arten.slice(), antworten: g.map((x) => ({ text: x.w.text, art: 'A', rang: x.rang, key: x.w.key, bild: x.w.bild })) };
    }
    if (uebung === 'U11') {
      const kand = mische(rnd, D.bild1b.filter((b) => b.key !== ziel.key && b.bild && b.bild !== ziel.it.bild));
      for (const b of kand) {
        if (gewaehlt.length >= n - 1) break;
        if (gewaehlt.some((x) => x.bild === b.bild) || !vertraeglich(b.text, texte, true)) continue;
        gewaehlt.push({ text: b.text, art: 'B', key: b.key, bild: b.bild }); texte.push(b.text);
      }
      return gewaehlt.length === n - 1 ? { arten: arten.slice(), antworten: gewaehlt } : null;
    }
    if (uebung === 'SB') {
      const fam = D.saetze.filter((s) => s.familie === ziel.it.familie && s.key !== ziel.key);
      if (fam.length < n - 1) return null;
      return { arten: ['S', 'S', 'S'], antworten: fam.slice(0, n - 1).map((s) => ({ text: s.text, art: 'S', key: s.key, bild: s.bild })) };
    }
    if (ziel.art === 'g') {
      // Ü2: Buchstaben, ähnliche zuerst (4.4 Stufe 1)
      const alle = erlaubtZug(poolStufe, ziel).filter((g) => g !== ziel.text && g.length <= 3);
      // o.bevorzugt (Fehlerreaktion K, 4.6): das verwechselte Partner-Graphem ist immer unter den Antworten, wenn es zugelassen ist
      // in Prüfaufgaben ohne Vorzug für ähnliche Buchstaben: sonst wäre die Antwortmenge jedes Mal dieselbe
      const ok = mische(rnd, alle).sort((a, b) => (b === o.bevorzugt ? 1 : 0) - (a === o.bevorzugt ? 1 : 0) || (o.beleg ? 0 : (aehnlichZu(ziel.text, a) ? 0 : 1) - (aehnlichZu(ziel.text, b) ? 0 : 1)));
      ok.slice(0, n - 1).forEach((g) => gewaehlt.push({ text: g, art: 'G', key: 'g:' + g }));
      return gewaehlt.length === n - 1 ? { arten: arten.slice(), antworten: gewaehlt } : null;
    }
    const fallbackFolge = ['V', 'K', 'E'];
    for (let a = 0; a < arten.length; a++) {
      let art = arten[a];
      let kand = kandidaten(art, ziel, poolStufe, rnd);
      let c = null;
      const probiere = (liste, art2) => {
        for (const k of liste) {
          if (!vertraeglich(k.text, texte, hoer)) continue;
          if (o.nurMitClip && hoer && !clipDa(k.text)) continue;
          c = { text: k.text, art: art2, key: (H.item('s:' + k.text.toLowerCase()) || H.item('w:' + k.text.toLowerCase()) || H.item('q:' + k.text.toLowerCase()) || {}).key || null };
          if (k.zerlegt) c.zerlegt = true;
          return true;
        }
        return false;
      };
      if (!probiere(kand, art)) {
        // Ausweichen: nur für Arten, die mit den Daten dieser Stufe nicht darstellbar sind
        let ok2 = false;
        for (const fb of fallbackFolge) {
          if (fb === art) continue;
          if (probiere(kandidaten(fb, ziel, poolStufe, rnd), fb)) { c.fallback = true; c.gefordert = art; ok2 = true; break; }
        }
        if (!ok2) return null;
      }
      gewaehlt.push(c); texte.push(c.text);
    }
    return { arten: arten.slice(), antworten: gewaehlt };
  }
  K.ablenker = ablenker;

  /**
   * 2×2-Raster für Silben (Prüfaufgaben Ü5 und HS), z. B. MA MO LA LO: jede Antwort teilt mit genau zwei anderen je eine Eigenschaft, die richtige ist
   * also nicht an der Ähnlichkeit zu erkennen. Ab 4b auch über die Leserichtung (am ma im mi). Arten: V, K, D, X (zwei Unterschiede).
   * o: { nurClip (jede Antwort braucht eine freigegebene Aufnahme: Ü5) }. Liefert { antworten, arten } oder null (dann drei Antworten).
   */
  function raster(ziel, poolStufe, rnd, o) {
    const gr = ziel.gr;
    if (ziel.art === 'g' || gr.length !== 2 || istV(gr[0]) === istV(gr[1])) return null;
    const cv = !istV(gr[0]);
    const C = cv ? gr[0] : gr[1], V = cv ? gr[1] : gr[0];
    const pool = erlaubtZug(poolStufe, ziel).filter((g) => g.length === 1);
    const vok = pool.filter((g) => istV(g) && g !== V), kon = pool.filter((g) => !istV(g) && g !== C);
    const silbe = (c, v, vorn) => (vorn ? [c, v] : [v, c]);
    const gruppen = [[]];
    kon.forEach((c2) => vok.forEach((v2) => gruppen[0].push([[silbe(C, v2, cv), 'V'], [silbe(c2, V, cv), 'K'], [silbe(c2, v2, cv), 'X']])));
    if (String(poolStufe) === '4b') {
      gruppen.push(vok.map((v2) => [[silbe(C, V, !cv), 'D'], [silbe(C, v2, cv), 'V'], [silbe(C, v2, !cv), 'X']]));
      gruppen.push(kon.map((c2) => [[silbe(C, V, !cv), 'D'], [silbe(c2, V, cv), 'K'], [silbe(c2, V, !cv), 'X']]));
    }
    for (const gruppe of mische(rnd, gruppen)) {
      for (const variante of mische(rnd, gruppe)) {
        const texte = [ziel.text];
        const antworten = [];
        for (const [g2, art] of variante) {
          const t = sauber(g2, ziel.text);
          if (!t || !vertraeglich(t, texte, true) || (o && o.nurClip && !clipDa(t))) break;
          const low = t.toLowerCase();
          texte.push(t);
          antworten.push({ text: t, art, key: (H.item('s:' + low) || H.item('w:' + low) || H.item('q:' + low) || {}).key || null });
        }
        if (antworten.length === 3) return { antworten, arten: antworten.map((x) => x.art) };
      }
    }
    return null;
  }

  /* ======================================================================
     4  Aufgaben
     ====================================================================== */
  /** Geschätzte Sekunden je Übung (für den Sitzungsplan, Konzept 4.7: eine Ü5 dauert leicht 30 Sekunden und mehr). */
  K.SEKUNDEN = { U1: 10, U2: 12, U3: 15, U4: 15, HS: 15, U5: 30, U6: 30, U7: 20, U8: 25, U9: 30, U10: 25, U11: 15, SB: 35, T: 30 };
  /** Welche Übungen sind Auswahlaufgaben (hier gilt Anti-Raten), welche Leseaufgaben (4.2), welche zählen als Prüfaufgabe der Stufe (4.5). */
  const AUSWAHL = { U2: 1, U4: 1, HS: 1, U5: 1, U9: 1, U11: 1, SB: 1 };
  const LESEAUF = { HS: 1, U5: 1, U9: 1, SB: 1 };
  K.istAuswahl = (u) => !!AUSWAHL[u];
  K.istLeseaufgabe = (u) => !!LESEAUF[u];
  /** Prüfaufgaben der Stufe (D.STUFEN_INFO[stufe].pruef). Ü11, Ü3, Ü10, Ü8, Ü7 (allein), Ü1 allein zählen nie. */
  K.pruefUebungen = (stufe) => D.STUFEN_INFO[stufe].pruef.slice();

  const BAUKARTEN = [4, 6];

  /** Schriftart der Antworten einer Ü2: 'gross' oder 'klein' (Stufe 1 zeigt beides). */
  function aufgabeGrund(stufe, uebung, ziel, opts) {
    return {
      stufe, uebung, ziel: { key: ziel.key, text: ziel.text, art: ziel.art, stufe: ziel.stufe },
      pruef: false, lese: !!LESEAUF[uebung], hoer: uebung === 'U4' || uebung === 'HS' || uebung === 'U5' || uebung === 'U11', auswahl: !!AUSWAHL[uebung],
      nurGross: K.schriftEinst(opts && opts.schriftEinst) === 'gross', // Einstellung der Eltern „nur Großbuchstaben“: die Oberfläche zeigt nie Kleinbuchstaben
      kasten: K.schreibtKasten(uebung, ziel.key),
      vorlesen: uebung !== 'U1' && uebung !== 'U5' && uebung !== 'U9' && uebung !== 'U10' && uebung !== 'SB',
      sekunden: K.SEKUNDEN[uebung],
    };
  }

  /**
   * Baut eine Aufgabe.
   *   stufe   Stufe, deren Regeln (Anzahl Antworten, Ablenker, erlaubte Grapheme) gelten
   *   uebung  'U1' … 'U11' | 'SB' | 'T'
   *   rnd     Zufallsgenerator
   *   opts    { ziel (Item der Daten), z (Teilungszustand), kasten, schrift ('gross'|'klein' für Ü2), nurMitClip, pruef, poolStufe,
   *             vermeide (Schlüssel, die jetzt nicht Ziel sein dürfen: „nie dasselbe Item zweimal direkt hintereinander“), kleinProbe,
   *             belegForm (Übungsaufgabe, die wie eine Prüfaufgabe aussieht: Zwilling) }
   * Prüfaufgaben (pruef oder belegForm): Ü2, HS, Ü5 haben vier Antworten (anzahlSoll; Silben als 2×2-Raster, sonst drei, dann rueckfall: true). HS: die Antworten
   * sind geschrieben (geschrieben: true) und klingen vor der Wahl nie. Ü6: tonProKarte false (Karten stumm vor der Antwort). Ü5 als Prüfaufgabe: verdecken: true
   * (nach „Fertig gelesen“ verschwindet die Schrift; wieder zeigen nur über die Hilfe-Leiter, das zählt als Hilfe).
   * Ergebnis (Auswahlaufgabe): { stufe, uebung, ziel, antworten: [ { text, art, … } ], loesung (Index), arten, anzahl, pruef, lese, hoer, … } oder null.
   */
  K.aufgabe = function (stufe, uebung, rnd, opts) {
    const o = opts || {};
    // Kleinschrift-Aufgaben gibt es nur, wenn die Eltern später kleine Buchstaben wollen („auto“ oder „buch“), nie bei „nur Großbuchstaben“
    if (o.kleinProbe && K.schriftEinst(o.schriftEinst) === 'gross') return null;
    // Ziele und Ablenker nur aus den in dieser Sitzung eingeführten Graphemen (4.3, 4.9); gelingt das nicht, wie bisher aus der ganzen Stufe
    if (o.zugelassen && !o.kleinProbe) {
      zugAktiv = o.zugelassen;
      let a = null;
      try { a = aufgabe0(stufe, uebung, rnd, o); } finally { zugAktiv = null; }
      if (a) return a;
    }
    return aufgabe0(stufe, uebung, rnd, o);
  };
  function aufgabe0(stufe, uebung, rnd, o) {
    const poolStufe = o.poolStufe || stufe;
    let kandZiele;
    // ein vorgegebenes Ziel ohne Aufnahme gibt es außerhalb des Tandems nicht (Aufnahme-Pflicht, siehe K.CLIP_PFLICHT_BIS)
    if (o.ziel && ohneAufnahme(o.ziel) && clipPflicht(K.niedrigere(stufe, poolStufe), uebung)) return null;
    if (o.ziel) kandZiele = [o.ziel];
    else if (o.kleinProbe) kandZiele = null;
    else kandZiele = ziele(stufe, uebung, o.z, o.kasten);
    if (!o.kleinProbe && (!kandZiele || !kandZiele.length)) return null;

    /* Ü2 mit Kleinbuchstaben (Aufwärmen, 4.3 Kriterium 3) */
    if (o.kleinProbe) {
      const gs = uniq(erlaubt(poolStufe)).filter((g) => g.length <= 3 && (!o.zugelassen || o.zugelassen.indexOf(g) >= 0) && frei('g:' + g, 'l'));
      if (!gs.length) return null;
      const g = pick(rnd, gs.filter((x) => !o.vermeide || o.vermeide.indexOf('g:' + x) < 0).length ? gs.filter((x) => !o.vermeide || o.vermeide.indexOf('g:' + x) < 0) : gs);
      const lautItem = { key: 'g:' + g, text: g, graphem: g, stufe: poolStufe };
      const zi = { key: lautItem.key, text: g, art: 'g', stufe: poolStufe, gr: [g], it: lautItem };
      let abl = null;
      if (o.zugelassen) { zugAktiv = o.zugelassen; try { abl = ablenker(zi, 'U2', poolStufe, rnd, { hoer: false }); } finally { zugAktiv = null; } }
      if (!abl) abl = ablenker(zi, 'U2', poolStufe, rnd, { hoer: false });
      if (!abl) return null;
      const a = aufgabeGrund(stufe, 'U2', zi, o);
      return fertigAuswahl(a, zi, abl, rnd, { schrift: 'klein', kleinProbe: true, pruef: false });
    }

    const vermeide = o.vermeide || [];
    let versuche = mische(rnd, kandZiele);
    const ohneV = versuche.filter((it) => vermeide.indexOf(it.key) < 0);
    if (ohneV.length) versuche = ohneV;
    // Ziele bevorzugen, bei denen die geforderten Ablenker-Arten ohne Ausweichen gebildet werden können
    let beste = null;
    for (let t = 0; t < Math.min(versuche.length, 40); t++) {
      const zi = info(versuche[t]);
      const a = bauAufgabe(stufe, uebung, zi, rnd, o, poolStufe);
      if (!a) continue;
      if (K.freigabe && clipPflicht(K.niedrigere(stufe, poolStufe), uebung) && !K.clipBedarf(a).every(([k, art]) => frei(k, art))) continue;
      const fb = (a.antworten || []).some((x) => x.fallback);
      if (!fb) return a;
      if (!beste) beste = a;
    }
    return beste;
  }

  function fertigAuswahl(a, zi, abl, rnd, extra) {
    const alle = [{ text: zi.text, art: 'ziel', key: zi.key, bild: zi.it.bild || null }].concat(abl.antworten);
    const reihe = mische(rnd, alle);
    reihe.forEach((x, i) => { x.position = i; });
    a.antworten = reihe;
    a.loesung = reihe.findIndex((x) => x.art === 'ziel');
    a.arten = abl.arten;
    a.anzahl = reihe.length;
    Object.keys(extra || {}).forEach((k) => { a[k] = extra[k]; });
    return a;
  }

  function bauAufgabe(stufe, uebung, zi, rnd, o, poolStufe) {
    const a = aufgabeGrund(stufe, uebung, zi, o);
    a.pruef = o.pruef !== undefined ? !!o.pruef : false;
    a.poolStufe = poolStufe;
    a.schriftModus = K.schriftModus(poolStufe, o.lesen, o.schriftEinst);
    switch (uebung) {
      case 'U2': case 'U4': case 'HS': case 'U5': case 'U9': case 'U11': case 'SB': {
        // Hör-Antworten brauchen eine Aufnahme: Standard „an“ in den Stufen mit Aufnahme-Pflicht (o.nurMitClip === false schaltet es aus); HS-Antworten sind geschrieben
        const nurClip = uebung !== 'HS' && (o.nurMitClip !== undefined ? !!o.nurMitClip : clipPflicht(K.niedrigere(stufe, poolStufe), uebung));
        const beleg = !!(a.pruef || o.belegForm) && !!BELEG_WAHL[uebung];
        const opt = { nurMitClip: nurClip, bevorzugt: o.bevorzugt };
        let abl = !beleg ? ablenker(zi, uebung, poolStufe, rnd, opt)
          : uebung === 'U2' ? ablenker(zi, uebung, poolStufe, rnd, Object.assign({ beleg: true }, opt)) : raster(zi, poolStufe, rnd, { nurClip });
        const extra = {};
        if (beleg) {
          if (!abl) { abl = ablenker(zi, uebung, poolStufe, rnd, Object.assign({ anzahl: SW.antworten.rueckfall }, opt)); extra.rueckfall = true; }
          if (abl) extra.anzahlSoll = abl.antworten.length + 1;
        }
        if (!abl) return null;
        if (uebung === 'HS') extra.geschrieben = true;
        if (uebung === 'U5' && a.pruef) extra.verdecken = true;
        if (uebung === 'U2') extra.schrift = a.nurGross ? 'gross' : o.schrift || (zi.stufe === '1' ? pick(rnd, ['gross', 'klein']) : 'klein');
        if (uebung === 'U5') extra.blasenNachLesen = true; // Blasen erscheinen erst nach „Fertig gelesen“ (4.5)
        if (uebung === 'U9') extra.bilderUnbenannt = true; // Bilder werden nicht vorab benannt (4.7 Anti-Raten Nr. 4)
        return fertigAuswahl(a, zi, abl, rnd, extra);
      }
      case 'U6': {
        const wort = zi.art === 'w' || zi.art === 'q';
        let teile, extrasPool;
        if (wort && zi.silben && zi.silben.length) {
          teile = zi.silben.map((s) => s.toLowerCase());
          extrasPool = [];
          teile.forEach((s) => {
            const si = info({ key: 's:' + s, text: s, grapheme: zerlege(s), stufe: zi.stufe });
            ['V', 'K'].forEach((art) => kandidaten(art, si, poolStufe, rnd).forEach((c) => extrasPool.push(c.text)));
          });
        } else {
          teile = zi.gr.slice();
          extrasPool = erlaubtZug(poolStufe, zi).filter((g) => g.length <= 3);
        }
        const beleg = !!(a.pruef || o.belegForm);
        const gesamt = BAUKARTEN[0] + Math.floor(rnd() * (BAUKARTEN[1] - BAUKARTEN[0] + 1));
        const anzahl = Math.max(teile.length + 1, Math.min(gesamt, teile.length + 3));
        const extra = [];
        const kandEx = mische(rnd, uniq(extrasPool.filter((g) => teile.indexOf(g) < 0 || wort)));
        if (!beleg) kandEx.sort((x, y) => (teile.some((t) => aehnlichZu(t, x)) ? 0 : 1) - (teile.some((t) => aehnlichZu(t, y)) ? 0 : 1));
        for (const g of kandEx) { if (teile.length + extra.length >= anzahl) break; if (teile.indexOf(g) < 0 || wort) extra.push(g); }
        const karten = mische(rnd, teile.concat(extra.filter((g, i, ar) => ar.indexOf(g) === i && teile.indexOf(g) < 0).slice(0, anzahl - teile.length)));
        if (karten.length < teile.length + 1) return null;
        a.karten = karten.map((t, i) => ({ id: i, text: t }));
        a.bauWort = wort;
        a.bauSoll = teile.slice();
        a.pruefText = zi.text.toLowerCase();
        a.tonProKarte = !wort && !beleg; // Buchstabenkarten klingen als Laut (nur Laute mit Clip); in Prüfaufgaben nie vor der Antwort
        a.anzahl = karten.length;
        return a;
      }
      case 'U7': {
        const pool = ziele(stufe, 'U7', o.z).map((x) => x.text).filter((t) => t !== zi.text);
        const n = 6 + Math.floor(rnd() * 4);
        const rest = mische(rnd, pool).slice(0, n - 1);
        if (rest.length < 5) return null;
        a.raster = mische(rnd, [zi.text].concat(rest));
        a.zeilen = a.raster.length <= 6 ? 2 : 3;
        return a;
      }
      case 'U8': {
        if (!zi.silben) return null;
        a.silben = zi.silben.slice();
        return a;
      }
      case 'U1': case 'U3': case 'U10': case 'T': return a;
      default: return null;
    }
  }

  /** Bauaufgabe (Ü6) prüfen: reiht die Karten (ids) zusammen und vergleicht mit dem Ziel. */
  K.pruefeBau = function (a, ids) {
    const kt = (id) => (a.karten.find((k) => k.id === id) || {}).text;
    if (!ids || !ids.length || ids.some((i) => kt(i) === undefined) || new Set(ids).size !== ids.length) return false;
    return ids.map(kt).join('').toLowerCase() === a.pruefText;
  };
  /** Eine mögliche Lösung (Kartenfolge als ids) – Löser für die Tests und für H4. */
  K.loeseBau = function (a) {
    const frei = a.karten.slice();
    const ids = [];
    for (const t of a.bauSoll) {
      const j = frei.findIndex((k) => k.text === t);
      if (j < 0) return null;
      ids.push(frei[j].id); frei.splice(j, 1);
    }
    return ids;
  };
  /** Prüft eine Antwort (Index bei Auswahl). */
  K.pruefeAntwort = function (a, antwort) {
    if (a.auswahl) return antwort === a.loesung;
    if (a.uebung === 'U6') return K.pruefeBau(a, antwort);
    return true;
  };

  /** Unabhängig von der Erzeugung: prüft die Regeln aus 4.7/4.10 an einer Aufgabe. Liefert eine Liste von Meldungen (leer = in Ordnung). */
  K.pruefeAufgabe = function (a) {
    const bad = [];
    if (!a) return ['keine Aufgabe'];
    if (a.auswahl) {
      const n = a.anzahlSoll || K.anzahlAntworten(a.poolStufe || a.stufe, a.uebung);
      if (a.antworten.length !== n) bad.push(`Antwortzahl ${a.antworten.length} statt ${n}`);
      if (a.antworten.filter((x) => x.art === 'ziel').length !== 1) bad.push('nicht genau eine richtige Antwort');
      if (!a.antworten[a.loesung] || a.antworten[a.loesung].art !== 'ziel') bad.push('loesung zeigt nicht auf die richtige Antwort');
      a.antworten.forEach((x, i) => { if (x.position !== i) bad.push('Position falsch'); });
      for (let i = 0; i < a.antworten.length; i++) for (let j = i + 1; j < a.antworten.length; j++) {
        const x = a.antworten[i], y = a.antworten[j];
        if (a.uebung !== 'SB' && klangschrift(x.text) === klangschrift(y.text)) bad.push(`gleich klingend: ${x.text} / ${y.text}`);
        if (a.hoer && K.nurDialektUnterschied(x.text, y.text)) bad.push(`nur d/t, b/p oder g/k: ${x.text} / ${y.text}`);
        if (x.bild && y.bild && x.bild === y.bild) bad.push(`gleiches Bild: ${x.text} / ${y.text}`);
      }
    }
    return bad;
  };

  /** Ob die Aufgabe als Prüfaufgabe der Stufe zählen darf (Ziel gehört zum Material der Stufe, Übung gehört zu pruef). */
  K.istPruefaufgabe = function (stufe, uebung, key, z, kasten) {
    if (K.pruefUebungen(stufe).indexOf(uebung) < 0) return false;
    return ziele(stufe, uebung, z, kasten).some((it) => it.key === key);
  };

  /* ======================================================================
     5  Hilfe-Leiter, Bewertung, Fehlerdiagnose, Ratemuster
     ====================================================================== */
  /** Welche Hilfe-Stufen gibt es für ein Item (4.6): fehlt der Clip, wird die Stufe übersprungen. */
  K.verfuegbareHilfen = function (it) {
    const i = it && it.it ? it.it : it;
    const out = ['H1', 'H2'];
    // H3 braucht die gedehnte Verbindung (Silben mit f, w, r und alle VK-Silben in 4b bis AP10 haben keinen Clip) oder die Teilverbindung (Stopp-Laute)
    if (i && (i.gedehnt || i.teil || i.key.charAt(0) === 'g')) out.push('H3');
    out.push('H4');
    return out;
  };
  K.hilfeNeu = () => ({ stufe: 0, genutzt: [], knopfVorher: false, ersteAntwort: null, antworten: 0 });
  /**
   * Nächste Hilfe-Stufe (jede Stufe nur einmal je Aufgabe, übersprungene Stufen nie). anlass: 'knopf' | 'falsch'.
   * Liefert { stand, hilfe: 'H1'..'H4' | null }.
   */
  K.hilfeSchritt = function (stand, item, anlass) {
    const s = kopie(stand);
    if (anlass === 'knopf' && s.antworten === 0) s.knopfVorher = true;
    const v = K.verfuegbareHilfen(item);
    const nxt = v.find((h) => +h.charAt(1) > s.stufe);
    if (!nxt) return { stand: s, hilfe: null };
    s.stufe = +nxt.charAt(1);
    s.genutzt.push(nxt);
    return { stand: s, hilfe: nxt };
  };
  K.hilfeAntwort = function (stand, richtig) {
    const s = kopie(stand);
    if (s.ersteAntwort === null) s.ersteAntwort = !!richtig;
    s.antworten++;
    return s;
  };

  /** Was der Karteikasten aus dem Ausgang lernt (4.7): 'richtig' | 'keep' | 'falsch'. */
  K.kastenAktion = function (stand) {
    if (stand.ersteAntwort === false) return 'falsch';
    if (stand.stufe >= 3) return 'falsch'; // H3/H4 → Fach 0
    if (stand.stufe === 0) return 'richtig';
    return stand.knopfVorher ? 'keep' : 'falsch';
  };

  /**
   * Bewertet eine abgeschlossene Aufgabe.
   *   a      die Aufgabe (K.aufgabe)
   *   stand  Hilfe-Stand (hilfeNeu + Schritte + hilfeAntwort), nach der ersten Antwort und eventueller Hilfe
   *   x      { gewaehlt (Index der ERSTEN Antwort, bei Auswahl), sek (Antwortzeit der ersten Antwort), lauteSicher: Ü2 sicher? | kasten: Karteikasten, daraus K.lauteSicher }
   * Ergebnis: Datensatz für Belege und Zähler (siehe K.belegZahlen, K.zahlen).
   */
  /** Laute sicher (4.6, Fehlerart S): alle Grapheme des Ziels als g:-Karte mindestens in Fach 2 (Ü2 sicher). */
  K.lauteSicher = function (ziel, kasten) {
    const gr = (ziel && ziel.gr) || [];
    return gr.length > 0 && gr.every((g) => !!(kasten && kasten['g:' + g] && kasten['g:' + g].b >= 2));
  };
  K.bewerte = function (a, stand, x) {
    const o = x || {};
    const erstRichtig = stand.ersteAntwort === true;
    const hilfe = stand.stufe;
    const ohneHilfe = erstRichtig && hilfe === 0;
    const r = {
      key: a.ziel.key, art: a.ziel.art, uebung: a.uebung, stufe: a.stufe, itemStufe: a.ziel.stufe, schrift: a.schrift || null,
      pruef: !!a.pruef, lese: !!a.lese, auswahl: !!a.auswahl, gr: H.item(a.ziel.key) ? flach(H.item(a.ziel.key)) : (a.ziel.text ? zerlege(a.ziel.text) : []),
      erstRichtig, hilfe, knopfVorher: !!stand.knopfVorher, ohneHilfe,
      kasten: a.kasten ? K.kastenAktion(stand) : null,
      zwilling: hilfe >= 3,
      sek: o.sek === undefined ? null : o.sek, position: o.gewaehlt === undefined ? null : o.gewaehlt,
      kleinProbe: !!a.kleinProbe, fehler: null, tandem: false,
    };
    if (a.auswahl && !erstRichtig && o.gewaehlt !== undefined) r.fehler = K.diagnose(a, o.gewaehlt, { lauteSicher: o.lauteSicher !== undefined ? o.lauteSicher : (o.kasten ? K.lauteSicher(a.ziel, o.kasten) : undefined), hilfe });
    return r;
  };
  /** Tandem-Urteil (4.8): gelesen = ohne Hilfe, mit Hilfe = wie H2 nach Hilfe-Knopf (Fach bleibt), noch nicht = wie H4. */
  K.bewerteTandem = function (item, urteil, extra) {
    const i = item.it ? item : info(item);
    const e = extra || {};
    // Prüfaufgabe nur, wenn das Item zur aktuellen Stufe gehört (4.7): ausdrücklich e.pruef, sonst aus item.stufe === e.stufe, ohne Angabe nie
    const pruef = e.pruef !== undefined ? !!e.pruef : !!(e.stufe && i.stufe === e.stufe);
    const r = {
      key: i.key, art: i.art, uebung: 'T', stufe: e.stufe || i.stufe, itemStufe: i.stufe, schrift: e.schrift || null, pruef, lese: true, auswahl: false, gr: i.gr.slice(),
      erstRichtig: urteil === 'gelesen', hilfe: urteil === 'gelesen' ? 0 : urteil === 'mitHilfe' ? 2 : 4, knopfVorher: urteil === 'mitHilfe',
      ohneHilfe: urteil === 'gelesen', kasten: urteil === 'gelesen' ? 'richtig' : urteil === 'mitHilfe' ? 'keep' : 'falsch',
      zwilling: urteil === 'nochNicht', sek: null, position: null, kleinProbe: false, fehler: null, tandem: true, urteil,
    };
    return r;
  };

  /** Verwechslungspaar aus zwei Texten (genau eine Stelle anders): 'a|o' alphabetisch, sonst null. */
  function paarVon(a, b) {
    const x = zerlege(a), y = zerlege(b);
    if (x.length !== y.length) return null;
    const d = [];
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) d.push(i);
    if (d.length !== 1) return null;
    return [x[d[0]], y[d[0]]].sort().join('|');
  }
  K.paarVon = paarVon;
  const DIALEKT = { 'b|p': 1, 'd|t': 1, 'g|k': 1 };
  /**
   * Fehlerdiagnose (4.6) aus dem gewählten Ablenker: { art: V|K|D|E|A|T|S|null, paar, zaehlen, melden, zusatz }.
   * Dialekt-Paare d|t, b|p, g|k werden gezählt, aber nicht gemeldet und lösen keine Zusatzübungen aus.
   */
  K.diagnose = function (a, gewaehlt, ctx) {
    const c = ctx || {};
    const x = a.antworten && a.antworten[gewaehlt];
    if (!x || x.art === 'ziel') return null;
    const roh = x.art;
    let art = roh;
    if (art === 'G' || art === 'B' || art === 'S') art = null;
    const paar = roh === 'V' || roh === 'K' ? paarVon(a.ziel.text, x.text) : roh === 'G' ? [a.ziel.text, x.text].map((t) => t.toLowerCase()).sort().join('|') : null;
    const dialekt = !!(paar && DIALEKT[paar]);
    // S: Laute einzeln sicher, aber die Silbe wird auch nach H2 nicht erlesen
    if (c.lauteSicher && a.uebung === 'U5' && c.hilfe >= 3) art = 'S';
    return { art, paar, dialekt, zaehlen: !!art || !!paar, melden: !!art && !dialekt, zusatz: !dialekt };
  };

  /**
   * Ratemuster R (4.6) aus dem Verlauf der Auswahlaufgaben einer Sitzung: drei falsche Antworten in Folge in unter 2 Sekunden je Aufgabe,
   * oder immer dieselbe Position (acht Auswahlaufgaben in Folge dieselbe gewählte Position, davon mindestens drei falsch).
   */
  K.RATE = { falscheInFolge: SW.ratemuster.falscheInFolge, sekunden: SW.ratemuster.sekundenJeAufgabe, gleichePositionLaenge: 8, gleichePositionMinFalsch: 3 };
  K.ratemuster = function (erg) {
    const l = erg.filter((r) => r.auswahl && !r.tandem && r.position !== null);
    let folge = 0;
    for (const r of l) {
      if (!r.erstRichtig && r.sek !== null && r.sek < K.RATE.sekunden) { folge++; if (folge >= K.RATE.falscheInFolge) return true; } else folge = 0;
    }
    const L = K.RATE.gleichePositionLaenge;
    for (let i = 0; i + L <= l.length; i++) {
      const f = l.slice(i, i + L);
      if (f.every((r) => r.position === f[0].position) && f.filter((r) => !r.erstRichtig).length >= K.RATE.gleichePositionMinFalsch) return true;
    }
    return false;
  };

  /* ======================================================================
     6  Karteikasten (4.7) – Modell der Erweiterung von P.itemResult (AP3 baut sie in js/core/progress.js ein)
     ====================================================================== */
  /** Welche Übungen den Karteikasten fortschreiben: g: nur Ü2 (und Tandem-Ü1), s:/w:/q: nur Ü5, Ü9, Tandem; z: nur Satz-Bild und Satz-Tandem. */
  K.schreibtKasten = function (uebung, key) {
    const art = String(key).charAt(0);
    if (art === 'g') return uebung === 'U2' || uebung === 'U1T' || uebung === 'T';
    if (art === 's' || art === 'w' || art === 'q') return uebung === 'U5' || uebung === 'U9' || uebung === 'T';
    if (art === 'z') return uebung === 'SB' || uebung === 'T';
    return false;
  };
  /**
   * Ein Karteikasten-Eintrag nach einem Ergebnis ('richtig' | 'keep' | 'falsch').
   * Eintrag { b (Fach, −1 = neu), d (fällig ab, ms), n, w, t, u (Kalendertag des letzten Aufstiegs) }. Gibt einen NEUEN Eintrag zurück.
   * richtig: neuer Inhalt → Fach 1, sonst ein Fach höher, aber höchstens ein Fach je Kalendertag (Feld u).
   * keep: Fach bleibt (neuer Inhalt: Fach 0). falsch: Fach 0, w + 1.
   * extra.schrift ('gross' | 'klein', nur Laute, Stufe 1): ein Laut ohne Hilfe richtig wird in `sg` bzw. `sk` (0/1) vermerkt; die Zusatzbedingung
   * der Stufe 1 verlangt jedes Graphem groß UND klein (4.4). 0/1-Felder lassen sich beim Zusammenführen mit dem Maximum vereinigen.
   */
  K.kastenSchritt = function (eintrag, aktion, now, extra) {
    const tage = SW.karteikasten.fachAbstandTage;
    const it = eintrag ? Object.assign({}, eintrag) : { b: -1, d: 0, n: 0, w: 0, t: 0 };
    const frisch = it.b < 0;
    const heute = K.tagVon(now);
    if (aktion === 'falsch') { it.b = 0; it.w++; }
    else if (aktion === 'keep') { if (frisch) it.b = 0; }
    else if (frisch) { it.b = SW.karteikasten.startFach; it.u = heute; }
    else if (it.u !== heute && it.b < tage.length - 1) { it.b++; it.u = heute; }
    it.d = now + tage[it.b] * TAG_MS;
    it.n++;
    it.t = now;
    if (aktion === 'richtig' && extra && (extra.schrift === 'gross' || extra.schrift === 'klein')) it[extra.schrift === 'klein' ? 'sk' : 'sg'] = 1;
    return it;
  };
  /** Karteikasten (Objekt key → Eintrag) nach einem Ergebnis. */
  K.kastenNach = function (kasten, r, now) {
    if (!r.kasten) return kasten;
    const k = Object.assign({}, kasten);
    k[r.key] = K.kastenSchritt(k[r.key], r.kasten, now, r.schrift ? { schrift: r.schrift } : undefined);
    return k;
  };
  /** Fällige Karten, schwächste und am längsten überfällige zuerst (höchstens max, Standard 6). */
  K.faelligeKarten = function (kasten, now, max) {
    const lim = max === undefined ? SW.sitzung.maxFaelligeKarten : max;
    return Object.keys(kasten || {}).filter((k) => kasten[k].d <= now && /^[gswqz]:/.test(k) && H.item(k))
      .sort((a, b) => kasten[a].b - kasten[b].b || kasten[a].d - kasten[b].d || (a < b ? -1 : 1)).slice(0, lim);
  };
  const fachAb = (kasten, key, f) => !!(kasten && kasten[key] && kasten[key].b >= f);
  /** Lese-Schatz (4.9): Wörter, die an zwei Tagen ohne Hilfe erlesen wurden (Karteikasten w: ab Fach 2, nur aus Ü5, Ü9, Tandem). */
  K.schatz = function (kasten) {
    return Object.keys(kasten || {}).filter((k) => k.charAt(0) === 'w' && fachAb(kasten, k, SW.karteikasten.aufstiegAbFach)).sort();
  };

  /* ======================================================================
     7  Belege, Aufstieg, Stufe, Stand für Eltern, Lese-Check (4.4 Stufe 0, 4.7, 6.4)
     Aufstieg allein nach Können: Gezählt wird jede ERSTE Antwort auf eine Prüfaufgabe der Stufe (ein „Beleg“, Hilfe davor = Fehler); Übungsaufgaben,
     Zwillinge und zweite Versuche zählen nie. Keine Wartezeiten, keine Kalendertage. Die Zahlen stehen in SCHWELLEN.aufstieg.
     Gespeichert wird je Sitzung: nachweis[stufe][tag][schreiber].b[sitzung] = { n, ok, g: { graphem: { n, ok } } } (sitzung = Beginn in ms).
     Jede Zahl wächst nur (Zusammenführen: Maximum), dieselbe Sitzung darf beliebig oft gebucht werden (nach jeder Antwort und am Ende).
     ====================================================================== */
  /** Leerer Stand profile.lesen (6.4). Dazu kommt `gezeigt` { Item-Schlüssel: Beginn der letzten Sitzung, in der es dran war }. */
  K.leerLesen = () => ({ v: 1, nachweis: {}, sicher: {}, teilung: {}, seit: {}, fehler: {}, paare: {}, schatz: {}, tage: {}, kleinProbe: {} });
  /** an/aok: Wiederholungen (Aufwärmen, Auffrischen) von Items dieser SICHEREN Stufe in einer Sitzung einer höheren Stufe. Sie sind nie Belege (4.7). */
  const NA = () => ({ n: 0, ok: 0, nl: 0, tn: 0, tok: 0, s: 0, rs: 0, an: 0, aok: 0 });

  const REAKT_ARTEN = ['V', 'K', 'D', 'S'];
  /** Fasst Ergebnisse einer Sitzung zu den Zählern zusammen (Fehlerarten, Kleinschrift, Wiederholungen; n/ok/nl/tn/tok: Prüfaufgaben, für die Quoten-Steuerung). */
  K.zahlen = function (erg) {
    const z = { n: 0, ok: 0, nl: 0, tn: 0, tok: 0, fehler: {}, paare: {}, reakt: {}, kleinN: 0, kleinOk: 0, wh: {} };
    erg.forEach((r) => {
      if (r.kleinProbe) { z.kleinN++; if (r.ohneHilfe) z.kleinOk++; return; }
      // Wiederholung einer früheren Stufe (Karteikarte, Auffrischen): eigener Zähler je Stufe des Items
      if (!r.pruef && r.kasten && r.itemStufe && sIdx(r.itemStufe) >= 0 && sIdx(r.itemStufe) < sIdx(r.stufe)) {
        const w = (z.wh[r.itemStufe] = z.wh[r.itemStufe] || { n: 0, ok: 0 });
        w.n++; if (r.ohneHilfe) w.ok++;
      }
      if (r.fehler && r.fehler.zaehlen) {
        if (r.fehler.art) z.fehler[r.fehler.art] = (z.fehler[r.fehler.art] || 0) + 1;
        if (r.fehler.paar) z.paare[r.fehler.paar] = (z.paare[r.fehler.paar] || 0) + 1;
        // Fehlerreaktion (4.6): nur Fehler, die Zusatzübungen auslösen dürfen (nie die Dialekt-Paare d|t, b|p, g|k) und nur V, K, D, S
        if (r.fehler.zusatz && REAKT_ARTEN.indexOf(r.fehler.art) >= 0) {
          const k = (r.fehler.art === 'V' || r.fehler.art === 'K') && r.fehler.paar ? r.fehler.art + ':' + r.fehler.paar : r.fehler.art;
          z.reakt[k] = (z.reakt[k] || 0) + 1;
        }
      }
      if (!r.pruef) return;
      if (r.tandem) { z.tn++; if (r.ohneHilfe) z.tok++; } else { z.n++; if (r.ohneHilfe) z.ok++; if (r.lese) z.nl++; }
    });
    return z;
  };

  /* ---- Belege ---- */
  const grapheVon = (r) => (r.gr && r.gr.length ? r.gr : H.item(r.key) ? flach(H.item(r.key)) : []);
  /**
   * Die Belege einer Ergebnisliste: { n, ok, g: { graphem: { n, ok } } }. Nur Prüfaufgaben (r.pruef); richtig = erste Antwort richtig und ohne Hilfe davor.
   * Bei Kleinbuchstaben (Stufe 1, Schrift „auto“/„buch“) zählt das Graphem zusätzlich unter 'k.<graphem>'.
   */
  K.belegZahlen = function (erg) {
    const z = { n: 0, ok: 0, g: {} };
    (erg || []).forEach((r) => {
      if (!r || !r.pruef || r.kleinProbe) return;
      const gut = r.ohneHilfe ? 1 : 0;
      z.n++; z.ok += gut;
      uniq(grapheVon(r)).forEach((g) => (r.schrift === 'klein' ? [g, 'k.' + g] : [g]).forEach((k) => {
        const e = z.g[k] || (z.g[k] = { n: 0, ok: 0 });
        e.n++; e.ok += gut;
      }));
    });
    return z;
  };
  const maxZahl = (a, b) => Math.max(Number(a) || 0, Number(b) || 0);
  /** Schreibt Belege und „zuletzt gezeigt“ einer Sitzung in `lesen` (verändert lesen). Idempotent: je Zahl das Maximum. */
  function bucheBelege(lesen, stufe, tag, schreiber, sid, erg) {
    const zeit = Number(sid) || 0;
    (erg || []).forEach((r) => {
      if (!r || !r.key) return;
      lesen.gezeigt = lesen.gezeigt || {};
      lesen.gezeigt[r.key] = maxZahl(lesen.gezeigt[r.key], zeit);
    });
    const c = K.belegZahlen(erg);
    if (!c.n) return;
    lesen.nachweis = lesen.nachweis || {};
    const jeTag = (lesen.nachweis[stufe] = lesen.nachweis[stufe] || {});
    const jeSch = (jeTag[tag] = jeTag[tag] || {});
    const rec = jeSch[schreiber] || (jeSch[schreiber] = NA());
    rec.b = rec.b || {};
    const s = (rec.b[sid] = rec.b[sid] || { n: 0, ok: 0, g: {} });
    s.g = s.g || {};
    s.n = maxZahl(s.n, c.n); s.ok = maxZahl(s.ok, c.ok);
    Object.keys(c.g).forEach((k) => { const e = s.g[k] || { n: 0, ok: 0 }; s.g[k] = { n: maxZahl(e.n, c.g[k].n), ok: maxZahl(e.ok, c.g[k].ok) }; });
  }
  /**
   * Belege sofort sichern (nach jeder Antwort; Abbruch, Schließen der App oder Ratemuster verlieren so keinen Fehler).
   *   sitz: { stufe, schreiber, sitzung (Beginn der Sitzung in ms), tag (Kalendertag des Beginns; ohne Angabe daraus), ergebnisse (ALLE bisherigen der Sitzung) }
   * Liefert { lesen (neu) }. Stuft nie auf (das tun verbuche und nachholen).
   */
  K.beleg = function (lesen0, sitz) {
    const lesen = kopie(lesen0 || K.leerLesen());
    const sid = String(sitz.sitzung || sitz.now);
    bucheBelege(lesen, sitz.stufe, sitz.tag || K.tagVon(Number(sid)), sitz.schreiber, sid, sitz.ergebnisse);
    return { lesen: kuerze(lesen) };
  };
  /**
   * Alle Sitzungen mit Belegen einer Stufe, die jüngste zuerst: [ { tag, schreiber, sitzung, n, ok, g } ]. Tage nach `heute` (falsch gestellte Uhr) zählen nicht.
   */
  K.belege = function (lesen, stufe, heute) {
    const t = (lesen && lesen.nachweis && lesen.nachweis[stufe]) || {};
    const out = [];
    Object.keys(t).forEach((tag) => {
      if (heute && tag > heute) return;
      Object.keys(t[tag]).forEach((w) => {
        const b = t[tag][w].b || {};
        Object.keys(b).forEach((sid) => {
          const x = b[sid];
          if (x && x.n > 0) out.push({ tag, schreiber: w, sitzung: sid, n: x.n, ok: Math.min(x.ok || 0, x.n), g: x.g || {} });
        });
      });
    });
    return out.sort((a, b) => (a.tag !== b.tag ? (a.tag < b.tag ? 1 : -1) : (Number(b.sitzung) - Number(a.sitzung)) || (a.schreiber < b.schreiber ? -1 : a.schreiber > b.schreiber ? 1 : 0)));
  };
  /** „Die jüngsten `mindestens` Belege“: ganze Sitzungen, die jüngsten zuerst. von(sitzung) → { n, ok } (z. B. eines Graphems). Liefert { n, ok, fehler }. */
  function juengste(liste, mindestens, von) {
    let n = 0, ok = 0;
    for (let i = 0; i < liste.length && n < mindestens; i++) {
      const x = von ? von(liste[i]) : liste[i];
      if (!x || !x.n) continue;
      n += x.n; ok += Math.min(x.ok || 0, x.n);
    }
    return { n, ok, fehler: n - ok };
  }
  const hoechstensFehler = (n, anteil) => Math.floor(n * anteil + 1e-9);
  /** Die Grapheme, die in dieser Stufe neu dazukommen. */
  const neuInStufe = (stufe) => { const i = sIdx(stufe); const vorher = i > 0 ? erlaubt(STUFEN[i - 1]) : []; return erlaubt(stufe).filter((g) => vorher.indexOf(g) < 0); };
  /** Die Prüfziele der Stufe (verschiedene Items aller Prüfübungen), die jetzt gespielt werden dürfen (Aufnahme vorhanden und freigegeben, K.freigabe). */
  function pruefZiele(stufe) {
    const m = new Map();
    K.pruefUebungen(stufe).forEach((u) => ziele(stufe, u, 0).forEach((it) => m.set(it.key, it)));
    return Array.from(m.values());
  }
  /** Weniger als zwei Prüfziele freigegeben: Eine Aufgabe mit immer derselben Lösung prüft nichts, allein mit Flo gibt es dann keine Belege. */
  const zuWenigFrei = (stufe) => !!K.freigabe && pruefZiele(stufe).length < 2;
  /**
   * Grapheme der Stufe, die eingeführt und verlangt werden: die früheren und jeder neue, für den es ein freigegebenes Prüf-Item gibt, dessen Grapheme alle aus
   * früheren Stufen oder aus Schritten der Reihenfolge bis einschließlich seinem eigenen stammen (ein „S“, das es nur in SE und SU gibt, käme sonst nie dran und
   * hielte die Stufe für immer auf). Sind weniger als zwei Prüfziele freigegeben (Stimme aus, gesperrte Aufnahmen), gilt die Datenlage: „Zu zweit“ braucht
   * keine Aufnahmen, und ein einzelner freigegebener Buchstabe darf nicht für die ganze Stufe stehen.
   */
  function spielbareGrapheme(stufe) {
    let liste = pruefZiele(stufe);
    if (K.freigabe && liste.length < 2) { const f = K.freigabe; K.freigabe = null; try { liste = pruefZiele(stufe); } finally { K.freigabe = f; } }
    const neu = neuInStufe(stufe);
    const da = new Set(erlaubt(stufe).filter((g) => neu.indexOf(g) < 0));
    uniq(FOLGE.filter((g) => neu.indexOf(g) >= 0).map((g) => SCHRITT[g])).forEach((schritt) => {
      const bisHier = new Set(Array.from(da).concat(neu.filter((g) => SCHRITT[g] === schritt)));
      liste.map(flach).filter((gr) => gr.every((g) => bisHier.has(g))).forEach((gr) => gr.forEach((g) => da.add(g)));
    });
    return da;
  }
  K.spielbareGrapheme = spielbareGrapheme;

  /**
   * Stand einer Stufe nach den Belegen. opts: { now | heute, schriftEinst }.
   * { stufe, geschafft, sitzungen, fenster: { n, ok, fehler } (die jüngsten SCHWELLEN.aufstieg.fenster Belege), erlaubtFehler, schnell, imFenster,
   *   wenige: { n, ok, fehler } (Schnellweg), zuletzt: { n, ok, fehler }, zuletztGut, buchstaben: { g: { n, ok, fehler, erfuellt } }, fehlendeBuchstaben: [g],
   *   fehlendeBelege (so viele richtige erste Antworten sind mindestens noch nötig), bereit, gesperrt (zu wenige Aufnahmen freigegeben) }
   */
  K.stand = function (lesen, stufe, opts) {
    const o = opts || {};
    const A = SW.aufstieg;
    const heute = o.heute || (o.now ? K.tagVon(o.now) : null);
    const liste = K.belege(lesen, stufe, heute);
    const fenster = juengste(liste, A.fenster);
    const wenige = juengste(liste, A.schnell.belege);
    const reichtSchnell = (x) => x.n >= A.schnell.belege && x.fehler <= A.schnell.fehlerMax;
    const reichtFenster = (x) => x.n >= A.fenster && x.fehler <= hoechstensFehler(x.n, A.fehlerMax);
    const schnell = reichtSchnell(wenige);
    const imFenster = reichtFenster(fenster);
    const zuletzt = juengste(liste, A.letzteSitzung.belege);
    const zuletztGut = zuletzt.n > 0 && zuletzt.ok + 1e-9 >= A.letzteSitzung.quote * zuletzt.n;
    const spiel = spielbareGrapheme(stufe);
    const klein = String(stufe) === '1' && K.schriftEinst(o.schriftEinst) !== 'gross';
    const buchstaben = {};
    neuInStufe(stufe).filter((g) => spiel.has(g)).forEach((g) => {
      const x = juengste(liste, A.buchstabe.fenster, (s) => s.g[g]);
      // Stufe 1 mit kleinen Buchstaben: jedes Graphem auch klein mindestens einmal richtig (4.4)
      const kleinDa = !klein || liste.some((s) => s.g['k.' + g] && s.g['k.' + g].ok > 0);
      x.erfuellt = x.n >= A.buchstabe.min && x.fehler <= hoechstensFehler(x.n, A.buchstabe.fehlerMax) && kleinDa;
      buchstaben[g] = x;
    });
    const fehlendeBuchstaben = Object.keys(buchstaben).filter((g) => !buchstaben[g].erfuellt);
    const sitzungen = liste.length;
    const geschafft = !!(lesen && lesen.sicher && lesen.sicher[stufe]);
    const bereit = !geschafft && sitzungen >= A.sitzungenMin && (schnell || imFenster) && zuletztGut && !fehlendeBuchstaben.length;
    // so viele weitere, alle richtige erste Antworten braucht es mindestens, bis einer der beiden Wege reicht (nachgerechnet, höchstens A.schnell.belege)
    let fehlendeBelege = 0;
    if (!schnell && !imFenster) {
      const mit = (m, mindestens) => juengste([{ n: m, ok: m }].concat(liste), mindestens);
      for (fehlendeBelege = 1; fehlendeBelege < A.schnell.belege && !reichtSchnell(mit(fehlendeBelege, A.schnell.belege)) && !reichtFenster(mit(fehlendeBelege, A.fenster));) fehlendeBelege++;
    }
    return {
      stufe, geschafft, sitzungen, fenster, erlaubtFehler: hoechstensFehler(Math.max(fenster.n, A.fenster), A.fehlerMax), schnell, imFenster, wenige, zuletzt, zuletztGut,
      buchstaben, fehlendeBuchstaben, fehlendeBelege, bereit, gesperrt: zuWenigFrei(stufe),
    };
  };
  /** Stuft auf, wenn die Belege reichen (verändert lesen). `sicher` wird nie zurückgenommen. */
  function aufsteigen(lesen, stufe, now, heute, einst, ev) {
    const st = K.stand(lesen, stufe, { heute, schriftEinst: einst });
    if (!st.bereit) return;
    lesen.sicher = lesen.sicher || {};
    lesen.sicher[stufe] = now;
    ev.push({ art: 'aufstieg', stufe, detail: `${st.fenster.ok} von ${st.fenster.n} richtig, ${st.sitzungen} Sitzungen` });
    if (String(stufe) === '1' && K.schriftEinst(einst) !== 'gross' && !lesen.klein) { lesen.klein = now; ev.push({ art: 'klein', now }); }
  }
  /**
   * Aufstieg nachholen, ohne dass eine Sitzung gebucht wird (App wurde vor dem Ende geschlossen; zwei Geräte haben ihre Belege erst zusammengeführt).
   * opts: { now, gebautBis, schriftEinst }. Liefert { lesen, ereignisse }.
   */
  K.nachholen = function (lesen0, opts) {
    const o = opts || {};
    const lesen = kopie(lesen0 || K.leerLesen());
    const ev = [];
    aufsteigen(lesen, K.stufeAngezeigt(lesen, o.gebautBis).angezeigt, o.now, K.tagVon(o.now), o.schriftEinst, ev);
    return { lesen, ereignisse: ev };
  };

  const loeschAlt = (obj, behalten) => {
    const ks = Object.keys(obj).sort();
    ks.slice(0, Math.max(0, ks.length - behalten)).forEach((k) => { delete obj[k]; });
  };
  /**
   * Bucht eine Sitzung (4.7, 6.4). Liefert { lesen (neu), ereignisse: [ { art: 'ratemuster' | 'aufstieg' | 'klein' | 'kleinVoll', … } ] }.
   *   sitz: { stufe, tag, now, schreiber, sitzung (Beginn der Sitzung in ms, ohne Angabe now), ergebnisse: [ bewerte()/bewerteTandem()-Datensätze ],
   *           vollstaendig, ratemuster (optional, sonst berechnet), schriftEinst (ohne Angabe 'gross') }
   *   kasten: Karteikasten (key → Eintrag) NACH der Sitzung, für den Lese-Schatz
   * Die ersten Antworten auf Prüfaufgaben zählen IMMER, auch bei Abbruch und Ratemuster. Eine Sitzung mit Ratemuster bucht sonst nur rs.
   */
  K.verbuche = function (lesen0, sitz, kasten) {
    const lesen = kopie(lesen0 || K.leerLesen());
    ['nachweis', 'sicher', 'teilung', 'seit', 'fehler', 'paare', 'schatz', 'tage', 'kleinProbe', 'reakt'].forEach((f) => { lesen[f] = lesen[f] || {}; });
    const kleinVorher = !!lesen.klein; // `kleinVoll` kann erst auf einen Stand folgen, der VOR diesem Aufruf schon `klein` hatte (4.3: erst „Ma“)
    const ev = [];
    const { stufe, tag, schreiber, now } = sitz;
    const sid = String(sitz.sitzung || now);
    const einstV = K.schriftEinst(sitz.schriftEinst);
    const nurGross = einstV === 'gross'; // „nur Großbuchstaben“: `klein` und `kleinVoll` werden nicht verlangt und nicht gesetzt
    const nw = ((lesen.nachweis[stufe] = lesen.nachweis[stufe] || {})[tag] = lesen.nachweis[stufe][tag] || {});
    const z = (nw[schreiber] = Object.assign(NA(), nw[schreiber]));
    (lesen.tage[tag] = lesen.tage[tag] || {})[schreiber] = (lesen.tage[tag][schreiber] || 0) + 1;
    // `seit` (erste Sitzung der Stufe, nur für den Elternhinweis) darf nie in der Zukunft liegen (falsch gestellte Uhr)
    if (!lesen.seit[stufe] || lesen.seit[stufe] > now) lesen.seit[stufe] = now;
    bucheBelege(lesen, stufe, tag, schreiber, sid, sitz.ergebnisse);
    const rate = sitz.ratemuster !== undefined ? !!sitz.ratemuster : K.ratemuster(sitz.ergebnisse);
    const c = K.zahlen(sitz.ergebnisse);
    if (rate) {
      z.rs++;
      ev.push({ art: 'ratemuster', stufe, tag });
    } else {
      z.n += c.n; z.ok += c.ok; z.nl += c.nl; z.tn += c.tn; z.tok += c.tok;
      if (sitz.vollstaendig) z.s++;
      Object.keys(c.fehler).forEach((a) => { lesen.fehler[a] = lesen.fehler[a] || {}; lesen.fehler[a][schreiber] = (lesen.fehler[a][schreiber] || 0) + c.fehler[a]; });
      Object.keys(c.paare).forEach((p) => { lesen.paare[p] = lesen.paare[p] || {}; lesen.paare[p][schreiber] = (lesen.paare[p][schreiber] || 0) + c.paare[p]; });
      // Fehlerreaktion: Fehler dieser Sitzung je Tag und Schreiber (Schlüssel 'V:a|o', 'K:l|m', 'D', 'S'); sie steuern nur den nächsten Sitzungsplan (K.reaktionStand)
      if (Object.keys(c.reakt).length) {
        const rk = ((lesen.reakt[tag] = lesen.reakt[tag] || {})[schreiber] = lesen.reakt[tag][schreiber] || {});
        Object.keys(c.reakt).forEach((k) => { rk[k] = (rk[k] || 0) + c.reakt[k]; });
      }
      if (c.kleinN) {
        const kp = ((lesen.kleinProbe[tag] = lesen.kleinProbe[tag] || {})[schreiber] = lesen.kleinProbe[tag][schreiber] || { n: 0, ok: 0 });
        kp.n += c.kleinN; kp.ok += c.kleinOk;
      }
      // Wiederholungen früherer, sicherer Stufen: eigener Zähler (an/aok) in nachweis[Stufe des Items], nie Beleg
      Object.keys(c.wh).forEach((st) => {
        if (!lesen.sicher[st] || st === stufe) return;
        const t = ((lesen.nachweis[st] = lesen.nachweis[st] || {})[tag] = lesen.nachweis[st][tag] || {});
        const w = (t[schreiber] = Object.assign(NA(), t[schreiber]));
        w.an += c.wh[st].n; w.aok += c.wh[st].ok;
      });
    }
    // Lese-Schatz: Wörter mit Karteikasten ab Fach 2
    K.schatz(kasten).forEach((k) => { const w = k.slice(2); if (!lesen.schatz[w]) lesen.schatz[w] = now; });

    aufsteigen(lesen, stufe, now, tag, einstV, ev);
    if (!nurGross) {
      /* Schrift: klein sicher (4.3): die jüngsten Kleinschrift-Aufgaben (über Tage und Geräte) zu 90 % richtig, oder Aufstieg aus Stufe 1 (aufsteigen) */
      const KP = SW.schrift.klein.ueberpruefungKleinProbe;
      let n = 0, ok = 0;
      Object.keys(lesen.kleinProbe).filter((t) => t <= tag).sort().reverse().forEach((t) => {
        if (n >= KP[1]) return;
        Object.keys(lesen.kleinProbe[t]).forEach((w) => { n += lesen.kleinProbe[t][w].n || 0; ok += lesen.kleinProbe[t][w].ok || 0; });
      });
      if (!lesen.klein && n >= KP[1] && ok * KP[1] >= KP[0] * n) { lesen.klein = now; ev.push({ art: 'klein', now }); }
      /* Ma → ma: in einer SPÄTEREN Sitzung, die fast fehlerfrei war oder aufsteigt, nie im selben Aufruf wie klein (4.3) */
      const gut = ev.some((e) => e.art === 'aufstieg') || (c.n + c.tn >= 8 && (c.ok + c.tok) * 100 >= 90 * (c.n + c.tn));
      if (kleinVorher && lesen.klein && !lesen.kleinVoll && SW.schrift.stufenAutomatik.indexOf(String(stufe)) >= 0 && lesen.klein < Number(sid) && gut) {
        lesen.kleinVoll = now; ev.push({ art: 'kleinVoll', now });
      }
    }
    return { lesen: kuerze(lesen), ereignisse: ev };
  };

  /**
   * 6.4: nachweis und kleinProbe behalten je Stufe die 60 jüngsten Tage (SCHWELLEN.tage.hoechstensJeStufe); sicher ist davon unabhängig.
   * `wertTage` ist ein Feld früherer Fassungen: Seine Daten bleiben erhalten (Tage alter Stände mit w = 1 werden vor dem Kürzen darin vermerkt, wie in js/core/merge.js).
   */
  function kuerze(lesen) {
    Object.keys(lesen.nachweis || {}).forEach((s) => {
      const t = lesen.nachweis[s];
      const alt = Object.keys(t).filter((tag) => Object.keys(t[tag]).some((w) => t[tag][w].w === 1));
      if (alt.length) {
        lesen.wertTage = lesen.wertTage || {};
        lesen.wertTage[s] = uniq(alt.concat(lesen.wertTage[s] || [])).sort();
      }
      loeschAlt(t, SW.tage.hoechstensJeStufe);
    });
    if (lesen.kleinProbe) loeschAlt(lesen.kleinProbe, SW.tage.hoechstensJeStufe);
    if (lesen.reakt) loeschAlt(lesen.reakt, SW.reaktion.tageAufbewahren);
    if (lesen.tage) loeschAlt(lesen.tage, 90);
    return lesen;
  }
  K.kuerze = kuerze;

  /** Die Stufe wird berechnet (6.4): erste Kennung ab check.maxStart (ohne Check ab 1), die nicht in sicher steht. Sinkt nie. */
  K.stufeBerechnet = function (lesen) {
    const l = lesen || {};
    const ab = l.check && l.check.maxStart ? Math.max(0, sIdx(l.check.maxStart)) : 0;
    for (let i = ab; i < STUFEN.length; i++) if (!(l.sicher && l.sicher[STUFEN[i]])) return STUFEN[i];
    return STUFEN[STUFEN.length - 1];
  };
  /** Angezeigt und geübt wird die berechnete Stufe, höchstens aber GEBAUT_BIS (4.2, Stufe 0). */
  K.stufeAngezeigt = function (lesen, gebautBis) {
    const gb = gebautBis || GEBAUT_BIS;
    const b = K.stufeBerechnet(lesen);
    const a = K.niedrigere(b, gb);
    return { berechnet: b, angezeigt: a, ueberGebaut: sIdx(b) > sIdx(gb) };
  };
  /**
   * Teilungszustand (4.7): Die App teilt eine Stufe nicht mehr. Ein gespeicherter Zustand `teilung` früherer Fassungen bleibt als Daten erhalten,
   * verengt aber das Material nicht mehr.
   */
  K.teilungsZustand = () => 0;

  /** Startstufe aus dem Lese-Check (Tabelle in 4.4): teile = { a, b, c, d, e, f } (true = fehlerfrei). Leseteile bauen aufeinander auf. */
  K.startstufeAusCheck = function (teile) {
    const t = teile || {};
    const T = D.LESECHECK.startstufe;
    if (t.d && t.e && t.f) return T.f;
    if (t.d && t.e) return T.e;
    if (t.d) return T.d;
    if (t.c) return T.c;
    if (t.a) return T.a;
    return T.keiner;
  };
  /** Check anwenden: maxStart wächst nur; ein wiederholter Check kann die Startstufe nur anheben, nie senken. */
  K.checkAnwenden = function (lesen0, teile, now, optionen) {
    const lesen = kopie(lesen0 || K.leerLesen());
    const start = K.startstufeAusCheck(teile);
    const alt = lesen.check || {};
    const max = alt.maxStart ? K.hoehere(alt.maxStart, start) : start;
    lesen.check = { t: now, start, maxStart: max };
    // Kriterium 1 für `klein`: alle vier Kleinbuchstaben im Lese-Check Teil (a) richtig
    if (teile && teile.aKlein && !lesen.klein) lesen.klein = now;
    void optionen;
    return lesen;
  };
  /** Gehört das Item zum Prüfmaterial der Stufe? (Tandem und Lese-Check „zu zweit“: nur dann ist das Urteil ein Beleg.) */
  K.gehoertZurStufe = (stufe, key) => K.stufenItems(stufe, 0).some((it) => it.key === key);

  /**
   * Stand für den Elternbereich: K.stand der angezeigten Stufe, dazu rat (so viele Sitzungen ohne Aufstieg, dass die Eltern einmal selbst zuhören sollten).
   */
  K.elternStand = function (lesen, now, gebautBis, einst) {
    const x = K.stand(lesen || K.leerLesen(), K.stufeAngezeigt(lesen, gebautBis).angezeigt, { now, schriftEinst: einst });
    x.rat = !x.geschafft && !x.bereit && x.sitzungen >= SW.aufstieg.ratNachSitzungen;
    return x;
  };
  /** Sätze zum Stand (Texte: D.treppe.stand): { zeilen: [ … ], rat: Text | null }. */
  K.elternText = function (x) {
    const T = D.treppe.stand;
    const fuelle = (t, w) => t.replace(/\{(\w+)\}/g, (m, k) => (w[k] === undefined ? m : String(w[k])));
    const A = SW.aufstieg;
    const zeilen = [];
    if (x.geschafft) zeilen.push(T.geschafft);
    else if (!x.fenster.n) zeilen.push(T.keine);
    else {
      // Der Satz nennt die Zahlen des Weges, der gerade reicht; reicht noch keiner, beide Wege
      const weg = x.schnell ? x.wenige : x.imFenster ? x.fenster : null;
      if (weg) zeilen.push(fuelle(T.erfuellt, { n: weg.n, k: weg.ok, e: x.schnell ? A.schnell.fehlerMax : x.erlaubtFehler }));
      else {
        const w = {
          n: x.fenster.n, k: x.fenster.ok, richtig: x.fenster.ok ? 'richtig' : 'falsch', e: x.erlaubtFehler, f: Math.max(x.fenster.n, A.fenster),
          s: Math.max(x.wenige.n, A.schnell.belege), se: A.schnell.fehlerMax,
        };
        zeilen.push(fuelle(x.fenster.n === 1 ? T.standEins : T.stand, w));
      }
      if (x.bereit) zeilen.push(T.bereit);
      else {
        if (x.fehlendeBelege) zeilen.push(fuelle(x.fehlendeBelege === 1 ? T.mehrEins : T.mehr, { m: x.fehlendeBelege }));
        else if (x.sitzungen < SW.aufstieg.sitzungenMin) zeilen.push(T.sitzung);
        if (x.fehlendeBuchstaben.length) zeilen.push(fuelle(T.buchstaben, { b: x.fehlendeBuchstaben.map((g) => g.toUpperCase()).join(', ') }));
        if (!x.zuletztGut) zeilen.push(T.zuletzt);
      }
    }
    if (x.gesperrt && !x.geschafft) zeilen.push(x.stimmeAus ? T.stimmeAus : T.gesperrt);
    return { zeilen, rat: x.rat ? fuelle(T.rat, { s: x.sitzungen }) : null };
  };

  /**
   * Hinweise für den Elternbereich (4.4 Stufe 0, 4.7): lauter Texte-Schlüssel, die Oberfläche (AP9) formuliert sie.
   * einst: Schrift-Einstellung. `eltern` { stufe, sitzungen }: viele Sitzungen ohne Aufstieg.
   */
  K.hinweise = function (lesen, now, gebautBis, einst) {
    const out = [];
    const st = K.stufeAngezeigt(lesen, gebautBis);
    const s = st.angezeigt;
    const stand = K.elternStand(lesen, now, gebautBis, einst);
    if (stand.rat) out.push({ art: 'eltern', stufe: s, sitzungen: stand.sitzungen });
    const A = SW.abklaerung;
    if (s === A.stufe && lesen.seit && lesen.seit[A.stufe] && !(lesen.sicher && lesen.sicher[A.stufe])) {
      const wochen = (now - lesen.seit[A.stufe]) / (7 * TAG_MS);
      let sitz = 0;
      const t = (lesen.nachweis && lesen.nachweis[A.stufe]) || {};
      Object.keys(t).forEach((tag) => Object.keys(t[tag]).forEach((w) => { sitz += t[tag][w].s || 0; }));
      if (wochen >= A.wochenVon && sitz >= A.mindestSitzungen) out.push({ art: 'abklaerung', stufe: A.stufe, wochen: Math.floor(wochen), sitzungen: sitz });
    }
    if (st.ueberGebaut) out.push({ art: 'checkUeberGebaut', berechnet: st.berechnet, angezeigt: st.angezeigt });
    if (K.schriftEinst(einst) !== 'gross' && sIdx(s) >= sIdx(SW.schrift.buchAb) && !lesen.klein) out.push({ art: 'kleinFehlt', stufe: s }); // bei „nur Großbuchstaben“ gibt es den Hinweis nicht
    if (sIdx(s) >= sIdx('5a')) {
      const t = (lesen.nachweis && lesen.nachweis[s]) || {};
      const tandem = Object.keys(t).some((tag) => Object.keys(t[tag]).some((w) => t[tag][w].tn > 0));
      if (!tandem && stand.sitzungen >= SW.aufstieg.sitzungenMin) out.push({ art: 'tandemBitten', stufe: s });
    }
    return out;
  };
  /**
   * Auffrisch-Aufgaben nötig? Zwei Wiederholungstage in Folge unter 60 % an einer sicheren Stufe (4.7, kein Abstieg). Grundlage ist der eigene
   * Zähler der Wiederholungen (an/aok in nachweis[Stufe][Tag][Schreiber], gebucht von verbuche für Karten dieser Stufe, die in einer Sitzung einer höheren
   * Stufe gespielt wurden). Ein Tag zählt erst mit mindestens SW.abstieg.mindestensAufgabenJeTag Wiederholungen.
   */
  K.auffrischNoetig = function (lesen, stufe) {
    const t = (lesen.nachweis && lesen.nachweis[stufe]) || {};
    const ab = lesen.sicher && lesen.sicher[stufe];
    if (!ab) return false;
    const minAuf = SW.abstieg.mindestensAufgabenJeTag;
    const tage = Object.keys(t).filter((tag) => tag > K.tagVon(ab)).sort();
    const quote = (tag) => { let n = 0, ok = 0; Object.keys(t[tag]).forEach((s) => { n += t[tag][s].an || 0; ok += t[tag][s].aok || 0; }); return n >= minAuf ? ok / n : null; };
    const q = tage.map(quote).filter((x) => x !== null).slice(-SW.abstieg.wiederholungenInFolge);
    return q.length === SW.abstieg.wiederholungenInFolge && q.every((x) => x < SW.abstieg.auffrischNachWiederholungenUnter);
  };
  /** Wie viele Sitzungen sind an diesem Tag auf diesem Gerät schon gebucht? (lesen.tage[tag][schreiber]; alle Tabs desselben Geräts zählen zusammen.) */
  K.sitzungenHeute = (lesen, tag, schreiber) => {
    const t = (lesen && lesen.tage && lesen.tage[tag]) || {};
    const s = String(schreiber);
    const pre = s.indexOf('.') >= 0 ? s.slice(0, s.lastIndexOf('.') + 1) : null; // „<Geräte-Id>.“: alle Tabs desselben Geräts zählen zusammen
    let n = t[s] || 0;
    if (pre) Object.keys(t).forEach((k) => { if (k !== s && k.indexOf(pre) === 0) n += t[k] || 0; });
    return n;
  };
  /** Darf an diesem Tag noch eine Sitzung angeboten werden? Höchstens zwei je Gerät (4.9). */
  K.darfSitzung = (lesen, tag, schreiber) => K.sitzungenHeute(lesen, tag, schreiber) < SW.sitzung.sitzungenProTagAngeboten;

  /** Wahrscheinlichkeit, bei lauter Zufallsantworten (Wahrscheinlichkeit p je Aufgabe) mit n Belegen die 90-%-Bedingung zu erfüllen: exakt (Binomial). */
  K.ratenWahrscheinlichkeit = function (n, p, quote) {
    const q = quote === undefined ? 1 - SW.aufstieg.fehlerMax : quote;
    const need = Math.ceil(q * n - 1e-9);
    let lc = 0; // log C(n,k) iterativ
    let sum = 0;
    const logC = (nn, k) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.log(nn - k + i) - Math.log(i); return s; };
    for (let k = need; k <= n; k++) { lc = logC(n, k); sum += Math.exp(lc + k * Math.log(p) + (n - k) * Math.log(1 - p)); }
    return sum;
  };

  /* ======================================================================
     8  Sitzung (4.9) und Tandem (4.8)
     ====================================================================== */
  /** Zählt die Grapheme, die noch NICHT eingeführt sind: Reihenfolge der Einführung (G1 bis G9, G3/G8 nach D.schritte). */
  const FOLGE = (() => {
    const f = [];
    D.GRUPPEN.forEach((g) => {
      const sch = g.id === 'G8' ? D.schritte['8a'] : g.schritte;
      (sch ? [].concat.apply([], sch) : g.grapheme).forEach((x) => { if (f.indexOf(x) < 0) f.push(x); });
    });
    return f;
  })();
  K.FOLGE = FOLGE;
  /** Grapheme, die das Kind aus dem Karteikasten schon kennt (g:, s:, w:, q: mit mindestens einmal gesehen). */
  function gesehene(kasten) {
    const s = new Set();
    Object.keys(kasten || {}).forEach((k) => {
      const e = kasten[k];
      if (!e || e.n < 1) return;
      const it = H.item(k);
      if (it) flach(it).forEach((g) => s.add(g));
    });
    return s;
  }
  K.gesehene = gesehene;
  /** Schritt einer Gruppe, zu dem ein Graphem gehört (4.3: G2 „s i“ dann „e u“, G8 in drei Schritten, G7 einzeln d, g, b); Grapheme ohne Schritte: einer. */
  const SCHRITT = (() => {
    const m = {};
    D.GRUPPEN.forEach((g) => {
      const sch = g.id === 'G8' ? D.schritte['8a'] : g.schritte;
      g.grapheme.forEach((x) => {
        let i = 0;
        if (sch) i = Math.max(0, sch.findIndex((t) => [].concat(t).indexOf(x) >= 0));
        else if (g.reihenfolge) i = Math.max(0, g.reihenfolge.indexOf(x));
        m[x] = g.id + ':' + i;
      });
    });
    return m;
  })();
  /**
   * Neue Buchstaben (4.3): Sobald jeder schon eingeführte neue Buchstabe der Stufe in seinen jüngsten SCHWELLEN.einfuehrung.belege Belegen zu 75 % richtig ist,
   * kommen die nächsten dazu, höchstens zwei je Sitzung, nur aus dem Schritt der Reihenfolge des ersten fehlenden (Stufe 1 beginnt so mit M und A; Stufe 3: erst
   * S und I, dann E und U). Kein Warten auf den nächsten Tag. Eingeführt ist, was im Karteikasten gesehen wurde oder Belege hat; verlangt und eingeführt
   * werden nur spielbare Buchstaben. Liefert { neu, zugelassen (Grapheme für die Zielitems), alle (neue der Stufe) }.
   * opts: { lesen (Belege; ohne sie gilt jeder schon eingeführte als noch nicht belegt), heute, fibel (E5: Grapheme der Schul-Fibel, innerhalb desselben Schritts zuerst) }
   */
  K.neueElemente = function (stufe, kasten, opts) {
    const o = opts || {};
    const E = SW.einfuehrung;
    const fibel = o.fibel || [];
    const jetzt = erlaubt(stufe);
    const neuHier = neuInStufe(stufe);
    const gesehen = gesehene(kasten);
    const alleStufen = (o.lesen && o.lesen.nachweis) || {};
    Object.keys(alleStufen).forEach((s) => (sIdx(s) >= 0 ? K.belege(o.lesen, s, o.heute) : []).forEach((x) => Object.keys(x.g).forEach((g) => gesehen.add(g))));
    const spiel = spielbareGrapheme(stufe);
    let ungesehen = FOLGE.filter((g) => neuHier.indexOf(g) >= 0 && !gesehen.has(g) && spiel.has(g));
    if (fibel.length && ungesehen.length) {
      const schritt = SCHRITT[ungesehen[0]];
      const imSchritt = ungesehen.filter((g) => SCHRITT[g] === schritt);
      ungesehen = imSchritt.filter((g) => fibel.indexOf(g) >= 0).concat(imSchritt.filter((g) => fibel.indexOf(g) < 0), ungesehen.filter((g) => SCHRITT[g] !== schritt));
    }
    const liste = o.lesen ? K.belege(o.lesen, stufe, o.heute) : [];
    const sicherDa = (g) => {
      const x = juengste(liste, E.belege, (s) => s.g[g]);
      return x.n >= E.belege && x.ok + 1e-9 >= E.quote * x.n;
    };
    // Solange noch kein neuer Buchstabe dieser Stufe eingeführt ist, gibt es nichts abzuwarten (Stufe 3: ma mo la lo sind durch Stufe 2 bzw. den Lese-Check belegt)
    const reif = neuHier.filter((g) => gesehen.has(g) && spiel.has(g)).every(sicherDa);
    const schritt0 = ungesehen.length ? SCHRITT[ungesehen[0]] : null;
    const neu = reif ? ungesehen.filter((g) => SCHRITT[g] === schritt0).slice(0, E.maxNeu) : [];
    // Stufe 1: nie nur ein Buchstabe als einzig mögliche Lösung (auch bei einem älteren Stand, der erst M kennt)
    if (String(stufe) === '1') {
      const schon = neuHier.filter((g) => gesehen.has(g) && spiel.has(g)).length;
      ungesehen.forEach((g) => { if (schon + neu.length < 2 && neu.indexOf(g) < 0) neu.push(g); });
    }
    const bekannt = jetzt.filter((g) => neuHier.indexOf(g) < 0 || gesehen.has(g));
    return { neu, zugelassen: bekannt.concat(neu), alle: neuHier };
  };

  /**
   * Ziele auf zugelassene Grapheme beschränken (nie weniger als zwei Items; sonst unverändert). In Stufe 1 genügt EIN Item (`mindest` = 1): dort ist ein Item ein
   * Buchstabe; ein Rückfall auf die ganze Liste zeigte Buchstaben als Ziel, bevor sie eingeführt sind. Ablenker dürfen noch nicht eingeführte Buchstaben sein, Ziele nie.
   */
  function beschraenke(liste, zugelassen, mindest) {
    const ok = liste.filter((it) => flach(it).every((g) => zugelassen.indexOf(g) >= 0));
    return ok.length >= (mindest || 2) ? ok : liste;
  }
  /** Mindestzahl der Ziele nach `beschraenke`: Stufe 1 einer (ein Buchstabe), sonst zwei. */
  const mindestZiele = (stufe) => (String(stufe) === '1' ? 1 : 2);

  /** Aufteilung der Prüfaufgaben einer Stufe auf die Übungen: Lese- bzw. Hör-Wahl-Aufgaben und Bauaufgaben (Anteil: SCHWELLEN.sitzung.bauAnteil). */
  K.pruefMix = function (stufe, anzahl, z, kasten) {
    const info2 = D.STUFEN_INFO[stufe];
    let uebungen = info2.pruef.filter((u) => AUSWAHL[u] || u === 'U6');
    // zu wenige Bildwörter für Ü9 (Daten, bis AP7; Stufe 9 mit Teilmenge aus Blitzwörtern): Ü5 als Ersatz-Leseaufgabe
    let ersatz = false;
    if (uebungen.indexOf('U9') >= 0 && ziele(stufe, 'U9', z, kasten).length < 6 && ziele(stufe, 'U5', z, kasten).length) {
      if (uebungen.indexOf('U5') < 0) { uebungen = uebungen.concat('U5'); ersatz = true; }
    }
    // ein einziges Ü9-Ziel würde ständig wiederholt: dann nur Ü5
    if (uebungen.indexOf('U9') >= 0 && uebungen.indexOf('U5') >= 0 && ziele(stufe, 'U9', z, kasten).length < 2) uebungen = uebungen.filter((u) => u !== 'U9');
    uebungen = uebungen.filter((u) => ziele(stufe, u, z, kasten).length);
    const lese = uebungen.filter((u) => LESEAUF[u]);
    const bau = uebungen.filter((u) => !LESEAUF[u]);
    const B = SW.sitzung.bauAnteil;
    const mix = [];
    let nLese = anzahl, nBau = 0;
    if (bau.length && lese.length) { nBau = Math.floor(anzahl * (B[String(stufe)] !== undefined ? B[String(stufe)] : B.standard)); nLese = anzahl - nBau; }
    else if (!lese.length) { nBau = anzahl; nLese = 0; }
    for (let i = 0; i < nLese; i++) mix.push(lese[i % lese.length]);
    for (let i = 0; i < nBau; i++) mix.push(bau[i % bau.length]);
    return { mix, ersatz };
  };

  /* ---- Abwechslung ---- */
  /**
   * „Zuletzt gezeigt“ für die Auswahl (lesen.gezeigt). Ein Zeitstempel aus der Zukunft (falsch gestellte Uhr, mehr als einen Tag nach `now`) sperrte das Item
   * sonst aus: dann gilt die Zeit im Karteikasten, ist auch die in der Zukunft, „noch nie“. Die gespeicherten Daten bleiben unverändert.
   */
  function zuletztGezeigt(lesen, kasten, now) {
    const g = lesen.gezeigt || {};
    if (!now) return g;
    const gilt = (t) => (t && t <= now + TAG_MS ? t : 0);
    const out = {};
    Object.keys(g).forEach((k) => { out[k] = gilt(g[k]) || gilt(kasten[k] && kasten[k].t); });
    return out;
  }
  /** Kennzeichen einer Aufgabe: Übung, Ziel und Antwortmenge (bzw. Karten). In einer Sitzung kommt keine zweimal vor, soweit der Vorrat es zulässt. */
  K.signatur = function (a) {
    const l = a.antworten ? a.antworten.map((x) => x.text) : a.karten ? a.karten.map((x) => x.text) : [];
    return a.uebung + '|' + a.ziel.key + '|' + l.map((t) => String(t).toLowerCase()).sort().join(',');
  };
  /**
   * Zielitems in der Reihenfolge der Wahl: nie zuerst das eben gezeigte; dann die, die noch fehlende Buchstaben bringen (bedarf), dann die in dieser Sitzung
   * seltensten, dann die am längsten nicht gezeigten (gezeigt: lesen.gezeigt); Gleichstände zufällig.
   */
  function rangfolge(rnd, liste, st) {
    const b = st.bedarf || (() => 0);
    return mische(rnd, liste).sort((x, y) => (x.key === st.letzte ? 1 : 0) - (y.key === st.letzte ? 1 : 0) || b(y) - b(x)
      || (st.benutzt[x.key] || 0) - (st.benutzt[y.key] || 0) || (st.gezeigt[x.key] || 0) - (st.gezeigt[y.key] || 0));
  }
  /** Baut eine Aufgabe aus der Liste, die es in dieser Sitzung noch nicht gab (andere Ablenker, sonst anderes Ziel); ist der Vorrat erschöpft, die erste. */
  function abwechselnd(stufe, uebung, rnd, liste, st, opts) {
    let ersatz = null;
    for (const it of rangfolge(rnd, liste, st)) {
      if (ersatz && it.key === st.letzte) continue;
      // zu diesem Ziel gab es zuletzt nichts Neues (kleiner Vorrat: immer dieselben Antworten): dann höchstens noch als Ersatz bauen
      const merk = uebung + '|' + it.key;
      st.voll = st.voll || new Set();
      if (ersatz && st.voll.has(merk)) continue;
      const probiert = new Set();
      for (let v = 0, ohneNeues = 0; v < (st.voll.has(merk) ? 1 : 12) && ohneNeues < 3; v++) {
        const a = K.aufgabe(stufe, uebung, rnd, Object.assign({ ziel: it }, opts, opts && opts.schriftVon ? { schrift: opts.schriftVon(it) } : null));
        if (!a) break;
        const sig = K.signatur(a);
        if (!st.signaturen.has(sig)) return a;
        ersatz = ersatz || a;
        ohneNeues = probiert.has(sig) ? ohneNeues + 1 : 0;
        probiert.add(sig);
      }
      st.voll.add(merk);
    }
    return ersatz;
  }
  function gebraucht(st, a) {
    st.letzte = a.ziel.key;
    st.benutzt[st.letzte] = (st.benutzt[st.letzte] || 0) + 1;
    st.signaturen.add(K.signatur(a));
  }

  /* ----------------------------------------------------------------------
     Fehlerreaktion (4.6 Tabelle „Reaktion der App“)
     ---------------------------------------------------------------------- */
  const tageZwischen = (von, bis) => Math.round((Date.parse(bis + 'T00:00:00Z') - Date.parse(von + 'T00:00:00Z')) / TAG_MS);
  /**
   * Fehler der letzten Sitzungstage, aus lesen.reakt (von K.verbuche gebucht, ohne Dialekt-Paare und ohne Ratemuster-Sitzungen): der heutige Tag und der
   * LETZTE frühere Sitzungstag (lesen.tage), wenn er höchstens SW.reaktion.fensterTage zurückliegt. So wirkt ein Fehler im „nächsten“ Plan und
   * nicht für immer: war der letzte Sitzungstag fehlerfrei, gibt es keine Reaktion. Ergebnis { V, K, D, S (Anzahl), paare: { V: {'a|o': n}, K: {'l|m': n} }, tage }.
   */
  K.reaktionStand = function (lesen, tag) {
    const R = (lesen && lesen.reakt) || {}, T = (lesen && lesen.tage) || {};
    const tage = [tag];
    const frueher = Object.keys(T).filter((t) => t < tag).sort().pop();
    if (frueher && tageZwischen(frueher, tag) <= SW.reaktion.fensterTage) tage.push(frueher);
    const out = { V: 0, K: 0, D: 0, S: 0, paare: { V: {}, K: {} }, tage };
    tage.forEach((t) => Object.keys(R[t] || {}).forEach((w) => Object.keys(R[t][w] || {}).forEach((k) => {
      const n = Number(R[t][w][k]) || 0;
      const x = k.split(':'), art = x[0], paar = x[1];
      if (!n || !(art in out) || art === 'paare' || art === 'tage') return;
      if (paar && DIALEKT[paar]) return; // Dialekt-Paare lösen nie Zusatzübungen aus (4.6)
      out[art] += n;
      if (paar && out.paare[art]) out.paare[art][paar] = (out.paare[art][paar] || 0) + n;
    })));
    return out;
  };
  /** Welche Reaktionen sind nach dem Stand fällig? [ { art, paar?, n } ], Reihenfolge der Dringlichkeit S, D, K, V; K je Paar (das häufigste zuerst). */
  K.reaktionen = function (stand, stufe) {
    const W = SW.reaktion.schwelle, out = [];
    if (sIdx(stufe) < sIdx('2')) return out; // Stufe 1 kennt keine Silben: nur Laute (G-Fehler lösen nichts aus)
    if (stand.S >= W.S && sIdx(stufe) >= sIdx('3')) out.push({ art: 'S', n: stand.S });
    if (stand.D >= W.D && String(stufe) === '4b') out.push({ art: 'D', n: stand.D });
    Object.keys(stand.paare.K).filter((p) => stand.paare.K[p] >= W.K).sort((a, b) => stand.paare.K[b] - stand.paare.K[a] || (a < b ? -1 : 1)).forEach((p) => out.push({ art: 'K', paar: p, n: stand.paare.K[p] }));
    if (stand.V >= W.V) out.push({ art: 'V', n: stand.V, paare: stand.paare.V });
    return out;
  };
  /**
   * Die Zusatzaufgaben der Reaktionen (nie Beleg, Rolle 'reaktion', Phase „Neues“ hinter den Prüfaufgaben). Eigener Zufallsstrom rR.
   *   V  Selbstlaut verwechselt → Aufgaben mit festem Mitlaut und wechselndem Selbstlaut (Ü4 in Stufe 2, sonst Ü5)
   *   K  Mitlaut verwechselt    → Ü2 für das verwechselte Paar (beide Buchstaben, der Partner ist unter den Antworten)
   *   D  Dreher (nur 4b)        → Ü6 und Ü10 mit umgekehrten Silben (Leserichtung; die Rutsche mit Pfeil gibt es in Ü3/H1)
   *   S  Synthese               → zurück zu Ü3/Ü4 und Ü11 mit einer schmaleren Teilmenge (T1, wenn die Stufe eine hat)
   * Zusammen höchstens SW.reaktion.maxGesamt Aufgaben. Prüfaufgaben, Ausklang und die Grenze von 24 Aufgaben bleiben unberührt.
   */
  function baueReaktion(stufe, z, kasten, lesen, tag, ne, o, rR, grund, letzteKey) {
    const R = SW.reaktion;
    const stand = K.reaktionStand(lesen, tag);
    const faellig = K.reaktionen(stand, stufe);
    const eintraege = [];
    const aktiv = [];
    const poolFuer = (it) => K.hoehere(stufe, it.stufe || stufe);
    // das erste Ziel ist nie das der letzten Prüfaufgabe (nie dasselbe Item direkt hintereinander)
    const vorn = (liste) => (liste.length > 1 && liste[0] && liste[0].key === letzteKey ? liste.slice(1).concat(liste[0]) : liste);
    const zwei = (it) => { const g = info(it).gr; return g.length === 2 && istV(g[0]) !== istV(g[1]); }; // KV oder VK (4b)
    const mitl = (it) => info(it).gr.filter((g) => !istV(g))[0], selbst = (it) => info(it).gr.filter((g) => istV(g))[0];
    const vk = (it) => { const g = info(it).gr; return g.length === 2 && istV(g[0]) && !istV(g[1]); };
    const neu = (art, uebung, it, extra) => {
      const a = K.aufgabe(stufe, uebung, rR, Object.assign({ ziel: it, pruef: false, poolStufe: poolFuer(it) }, grund, extra || {}));
      if (!a) return false;
      eintraege.push({ phase: 'neues', rolle: 'reaktion', reaktion: art, uebung, aufgabe: a, pruef: false, lese: !!LESEAUF[uebung] });
      return true;
    };
    faellig.forEach((f) => {
      const platz = R.maxGesamt - eintraege.length;
      if (platz <= 0) return;
      const vorher = eintraege.length;
      const max = Math.min(platz, R.anzahl[f.art] || 0);
      const nimm = (uebung, items, extra) => { for (const it of items) { if (eintraege.length - vorher >= max) break; if (it && neu(f.art, uebung, it, extra)) { /* weiter */ } } };
      if (f.art === 'V') {
        const u = sIdx(stufe) >= sIdx('3') ? 'U5' : 'U4';
        const liste = beschraenke(ziele(stufe, u, z, kasten), ne.zugelassen, mindestZiele(stufe)).filter(zwei);
        const vok = {};
        Object.keys(f.paare || {}).forEach((p) => p.split('|').forEach((v) => { vok[v] = (vok[v] || 0) + f.paare[p]; }));
        const nachMit = {};
        liste.forEach((it) => { (nachMit[mitl(it)] = nachMit[mitl(it)] || []).push(it); });
        const moeglich = Object.keys(nachMit).filter((c) => nachMit[c].length >= 2).sort();
        if (!moeglich.length) return;
        const punkte = (c) => nachMit[c].reduce((t, it) => t + (vok[selbst(it)] || 0), 0);
        const best = Math.max.apply(null, moeglich.map(punkte));
        const c = pick(rR, moeglich.filter((x) => punkte(x) === best));
        // die verwechselten Selbstlaute zuerst, dann die übrigen; reihum, nie zweimal dasselbe direkt hintereinander
        const reihum = nachMit[c].slice().sort((a, b) => (vok[selbst(b)] || 0) - (vok[selbst(a)] || 0) || (a.key < b.key ? -1 : 1));
        const folge = [];
        const start = reihum.length > 1 && reihum[0].key === letzteKey ? 1 : 0;
        for (let i = 0; i < max; i++) folge.push(reihum[(i + start) % reihum.length]);
        nimm(u, folge);
      } else if (f.art === 'K') {
        const gr = f.paar.split('|');
        if (!gr.every((g) => ne.zugelassen.indexOf(g) >= 0)) return;
        gr.forEach((g, i) => { const it = H.item('g:' + g); if (it) nimm('U2', [it], { bevorzugt: gr[1 - i], poolStufe: poolFuer(it), schrift: 'klein' }); });
      } else if (f.art === 'D') {
        const l6 = beschraenke(ziele(stufe, 'U6', z, kasten), ne.zugelassen, mindestZiele(stufe)).filter(vk);
        const l10 = beschraenke(ziele(stufe, 'U10', z, kasten), ne.zugelassen, mindestZiele(stufe)).filter(vk);
        const m6 = vorn(mische(rR, l6)), m10 = mische(rR, l10);
        nimm('U6', m6.slice(0, 2));
        nimm('U10', m10.filter((it) => !m6.slice(0, 2).some((x) => x.key === it.key)).slice(0, 1));
      } else if (f.art === 'S') {
        const quelle = String(stufe) === '4b' ? '4a' : stufe; // VK-Silben haben bis AP10 keine gedehnte Verbindung: zurück zu den KV-Silben
        const alle = ziele(quelle, 'U3', 0, kasten);
        const t1 = D.T1T2Keys[quelle] && D.T1T2Keys[quelle].T1 ? new Set(D.T1T2Keys[quelle].T1) : null;
        let l3 = beschraenke(alle, ne.zugelassen, mindestZiele(stufe));
        if (t1 && l3.some((it) => t1.has(it.key))) l3 = l3.filter((it) => t1.has(it.key)); // Teilmenge T1 vorziehen
        const m3 = vorn(mische(rR, l3));
        nimm('U3', m3.slice(0, 1));
        nimm('U4', [m3[m3.length > 2 ? 2 : 1] || m3[0]]);
        nimm('U3', [m3.length > 2 ? m3[1] : m3[0]]);
        const robo = mische(rR, D.bild1b.filter((b) => b.bild));
        nimm('U11', robo.slice(0, 1));
      }
      if (eintraege.length > vorher) aktiv.push(f.art + (f.paar ? ':' + f.paar : ''));
    });
    return { eintraege, info: { stand: { V: stand.V, K: stand.K, D: stand.D, S: stand.S }, faellig: faellig.map((f) => f.art + (f.paar ? ':' + f.paar : '')), aktiv, anzahl: eintraege.length } };
  }

  /**
   * Sitzungsplan (allein), 4.9.
   *   zust: { lesen, kasten, now, tag, schreiber }   opts: { rnd, quote (Quote ohne Hilfe, optional), nurMitClip (Standard: an in den Stufen mit Aufnahme-Pflicht), gebautBis, schriftEinst, stufe (erzwingen), fibel (E5: Grapheme der Schul-Fibel) }
   * Ergebnis: { stufe, z, modus:'allein', eintraege: [ { phase, rolle, uebung, aufgabe, pruef, lese } ], pruefAnzahl, neueGrapheme, sekunden, … }
   * Prüfaufgaben der Stufe stehen früh in der Phase „Neues“. Die Quoten-Steuerung ändert nur, was um sie herum liegt.
   */
  K.sitzungsplan = function (zust, opts) {
    const o = opts || {};
    const rnd = o.rnd || K.rng(1);
    const lesen = zust.lesen || K.leerLesen();
    const kasten = zust.kasten || {};
    const now = zust.now || 0;
    const tag = zust.tag || K.tagVon(now);
    const st = K.stufeAngezeigt(lesen, o.gebautBis);
    const stufe = o.stufe || st.angezeigt;
    const z = K.teilungsZustand(lesen, stufe);
    const S = SW.sitzung;
    // getrennte Zufallsströme: die Prüfaufgaben hängen nicht davon ab, was um sie herum geplant wird (Quoten-Steuerung ändert sie nie)
    const rP = teilRng(rnd), rF = teilRng(rnd), rQ = teilRng(rnd), rR = teilRng(rnd); // rR: nur die Fehlerreaktion (4.6), eigener Strom wie rQ
    const ne = K.neueElemente(stufe, kasten, { fibel: o.fibel || zust.fibel, lesen, heute: tag });
    const einst = K.schriftEinst(o.schriftEinst);
    const grund = { z, kasten, lesen, schriftEinst: einst, nurMitClip: o.nurMitClip, zugelassen: ne.zugelassen };
    const eintraege = [];

    /* ---- Neues: Prüfaufgaben zuerst ---- */
    // Höchstens SCHWELLEN.sitzung.belege Prüfaufgaben. Nur mit Kleinschrift-Probe (Schrift „auto“/„buch“) weichen in Stufe 2 einige den reservierten Aufgaben.
    const reserviert = !lesen.klein && sIdx(stufe) >= sIdx('2') && einst !== 'gross' ? SW.schrift.klein.ueberpruefungAufwaermenAufgaben[0] : 0;
    const modellZahl = String(stufe) === '2' ? S.modellStufe2.vor.filter((v) => v < S.belege).length : 0;
    const warmModell = sIdx(stufe) >= sIdx('3') && D.STUFEN_INFO[stufe].uebungen.indexOf('U3') >= 0 ? 1 : 0;
    const weichen = !reserviert ? 0 : reserviert + (String(stufe) === '2' ? 1 : warmModell + 1 + S.zwillingPlaetze); // Stufe 2: die eingeflochtenen Modelle weichen Zwillingen
    const pm = K.pruefMix(stufe, Math.min(S.belege, S.maxAufgaben - 2 - modellZahl - weichen), z, kasten);
    const mix = pm.mix.slice();
    // Abwechslung: Leseaufgaben und Bauaufgaben mischen, Lese zuerst bevorzugt (damit sie vor der Zeitgrenze drankommen)
    const bauAn = mix.filter((u) => !LESEAUF[u]);
    const leseAn = mix.filter((u) => LESEAUF[u]);
    const reihe = [];
    while (leseAn.length || bauAn.length) {
      if (leseAn.length) reihe.push(leseAn.shift());
      if (leseAn.length) reihe.push(leseAn.shift());
      if (bauAn.length) reihe.push(bauAn.shift());
    }
    // neue Buchstaben, denen noch sichere Belege fehlen, kommen in jeder Sitzung mindestens fünfmal dran
    const fehlt = K.stand(lesen, stufe, { heute: tag, schriftEinst: einst }).fehlendeBuchstaben;
    const offen = uniq(ne.neu.concat(fehlt.filter((g) => ne.zugelassen.indexOf(g) >= 0)));
    const jeG = {};
    const bedarf = (it) => flach(it).filter((g) => offen.indexOf(g) >= 0 && (jeG[g] || 0) <= SW.einfuehrung.belege).length;
    const wahl = { letzte: null, benutzt: {}, gezeigt: zuletztGezeigt(lesen, kasten, now), signaturen: new Set(), bedarf };
    // Stufe 1 mit kleinen Buchstaben: jedes Graphem abwechselnd groß und klein
    const formZahl = {};
    const schriftVon = String(stufe) === '1' && einst !== 'gross' ? (it) => ((formZahl[it.key] || 0) % 2 ? 'klein' : 'gross') : null;
    // Lehrreihe Stufe 3 (4.4 Material): innerhalb der freigegebenen Silben zuerst fester Mitlaut mit wechselndem Selbstlaut (ma mo mi), dann fester Selbstlaut
    // mit wechselndem Mitlaut (ma la sa), dann gemischt. Die Ablenker-Regel (ein anderer Selbstlaut, ein anderer Mitlaut) bleibt: sie ändert sich nicht mit dem Block.
    const blockAnker = {};
    const blockListe = (liste, idx) => {
      if (String(stufe) !== '3' || !reihe.length) return liste;
      const art = idx < reihe.length / 3 ? 'mitlaut' : idx < 2 * reihe.length / 3 ? 'vokal' : 'gemischt';
      if (art === 'gemischt') return liste;
      const kv = liste.filter((it) => { const g = info(it).gr; return g.length === 2 && !istV(g[0]) && istV(g[1]); });
      const stelle = art === 'mitlaut' ? 0 : 1;
      if (blockAnker[art] === undefined) {
        const gr = {};
        kv.forEach((it) => { const g = info(it).gr[stelle]; (gr[g] = gr[g] || []).push(it); });
        const moeglich = Object.keys(gr).filter((g) => gr[g].length >= 2).sort();
        const punkte = (g) => gr[g].reduce((t, it) => t + bedarf(it), 0);
        const best = Math.max.apply(null, moeglich.map(punkte));
        blockAnker[art] = moeglich.length ? pick(rP, moeglich.filter((g) => punkte(g) === best)) : null;
      }
      const anker = blockAnker[art];
      const gef = anker ? kv.filter((it) => info(it).gr[stelle] === anker) : [];
      return gef.length >= 2 ? gef : liste;
    };
    // Weniger als zwei freigegebene Prüfziele: keine Prüfaufgaben (die Oberfläche zeigt dann den Hinweis für Erwachsene)
    (zuWenigFrei(stufe) ? [] : reihe).forEach((u, idx) => {
      let liste = ziele(stufe, u, z, kasten);
      if (!liste.length) return;
      liste = blockListe(beschraenke(liste, ne.zugelassen, mindestZiele(stufe)), idx);
      const a = abwechselnd(stufe, u, rP, liste, wahl, Object.assign({ pruef: true, schriftVon }, grund))
        || abwechselnd(stufe, u, rP, beschraenke(ziele(stufe, u, z, kasten), ne.zugelassen, mindestZiele(stufe)), wahl, Object.assign({ pruef: true, schriftVon }, grund));
      if (!a) return;
      a.ersatzLese = pm.ersatz && u === 'U5' && (D.STUFEN_INFO[stufe].pruef.indexOf('U5') < 0);
      gebraucht(wahl, a);
      flach(H.item(a.ziel.key)).forEach((g) => { jeG[g] = (jeG[g] || 0) + 1; });
      formZahl[a.ziel.key] = (formZahl[a.ziel.key] || 0) + 1;
      eintraege.push({ phase: 'neues', rolle: 'pruef', uebung: u, aufgabe: a, pruef: true, lese: !!LESEAUF[u] });
    });
    wahl.bedarf = null;
    // Stufe 2 (4.4, 4.9 „Wechsel aus Modell (Ü3), Selbstkontrolle (Ü10) und Prüfaufgaben“): Das Kind soll das Mitsprechen erst SEHEN. Ein Modell (Ü3) steht
    // vor der ersten Prüfaufgabe, danach je eines nach fünf Prüfaufgaben: so bleibt die Sitzung abwechslungsreich, und alle Prüfaufgaben und der Ausklang
    // liegen weiter vor der Grenze (die Modelle zählen beim Platz mit, siehe `block`). Ziel nie dasselbe wie das der Nachbarn.
    const eingeflochten = [];
    if (String(stufe) === '2' && D.STUFEN_INFO[stufe].uebungen.indexOf('U3') >= 0) {
      const l3 = beschraenke(ziele(stufe, 'U3', z, kasten), ne.zugelassen, mindestZiele(stufe));
      const pe = eintraege.filter((e) => e.rolle === 'pruef');
      let vorigeM = null;
      S.modellStufe2.vor.forEach((vor) => {
        if (vor >= pe.length || !l3.length) return;
        const nachbar = [vor > 0 ? pe[vor - 1].aufgabe.ziel.key : null, pe[vor].aufgabe.ziel.key, vorigeM];
        let kand = l3.filter((it) => nachbar.indexOf(it.key) < 0);
        // bleibt kein Item (zwei, drei Silben): dann darf das Modell dem vorigen Modell gleichen, nie aber einer benachbarten Prüfaufgabe; sonst entfällt es
        if (!kand.length) kand = l3.filter((it) => nachbar.slice(0, 2).indexOf(it.key) < 0);
        if (!kand.length) return;
        const a = K.aufgabe(stufe, 'U3', rF, Object.assign({ ziel: pick(rF, kand), pruef: false }, grund));
        if (!a) return;
        vorigeM = a.ziel.key;
        eingeflochten.push({ vor, eintrag: { phase: 'neues', rolle: 'modell', uebung: 'U3', aufgabe: a, pruef: false, lese: false, eingeflochten: true, fuehrend: vor === 0 } });
      });
    }
    // Ü3 (Modell) und Ü10 (Selbstkontrolle) kommen NACH den Prüfaufgaben
    const fuellU = D.STUFEN_INFO[stufe].uebungen.filter((u) => u === 'U3' || u === 'U10' || u === 'U8');
    const modellImAufwaermen = sIdx(stufe) >= sIdx('3') && fuellU.indexOf('U3') >= 0; // siehe Aufwärmen (didaktik-4)
    const fuellAnz = sIdx(stufe) >= sIdx('3') ? 4 : 2;
    for (let i = 0; i < fuellAnz && fuellU.length; i++) {
      const u = fuellU[(i + (modellImAufwaermen && fuellU.length > 1 ? 1 : 0)) % fuellU.length]; // Ü3 steht schon im Aufwärmen: Ü10 beginnt
      const liste = beschraenke(ziele(stufe, u, z, kasten), ne.zugelassen, mindestZiele(stufe));
      if (!liste.length) continue;
      const a = abwechselnd(stufe, u, rF, liste, wahl, Object.assign({ pruef: false }, grund));
      if (!a) continue;
      gebraucht(wahl, a);
      eintraege.push({ phase: 'neues', rolle: u === 'U3' ? 'modell' : 'selbst', uebung: u, aufgabe: a, pruef: false, lese: false });
    }

    // Ü7 Silben-Teppich (ohne Wertung): eine Aufgabe in der Phase „Neues“, in den Stufen, deren Übungen sie führen (4a)
    if (D.STUFEN_INFO[stufe].uebungen.indexOf('U7') >= 0) {
      const liste = beschraenke(ziele(stufe, 'U7', z, kasten), ne.zugelassen, mindestZiele(stufe));
      const a = liste.length ? abwechselnd(stufe, 'U7', rF, liste, wahl, Object.assign({ pruef: false }, grund)) : null;
      if (a) { gebraucht(wahl, a); eintraege.push({ phase: 'neues', rolle: 'teppich', uebung: 'U7', aufgabe: a, pruef: false, lese: false }); }
    }

    /* ---- Fehlerreaktion (4.6 Tabelle „Reaktion der App“, 4.9): ändert nur, was UM die Prüfaufgaben liegt ---- */
    const reakt = baueReaktion(stufe, z, kasten, lesen, tag, ne, o, rR, grund, (eintraege.filter((e) => e.rolle === 'pruef').pop() || { aufgabe: { ziel: {} } }).aufgabe.ziel.key);

    /* ---- Aufwärmen (2 Minuten, 4.9): Einträge mit Vorrang, dann nach der geschätzten Zeit begrenzt ---- */
    const aufw = [];
    // Vorrang bei knapper Zeit: Kleinschrift (reserviert, nie gestrichen) · Auffrischen · sichere Karten (Quote) · Laut-Roboter · fällige Karten
    const PRIO = { kleinProbe: 0, auffrisch: 1, sicher: 2, modell: 2, faellig: 3, roboter: 4 }; // fällige Karten vor dem Laut-Roboter (4.7: jede Sitzung beginnt mit fälligen Karten)
    const poolFuer = (it) => K.hoehere(stufe, it.stufe || stufe);
    K.faelligeKarten(kasten, now, S.maxFaelligeKarten).forEach((key) => {
      const it = H.item(key);
      if (!it) return;
      const art = key.charAt(0);
      const u = art === 'g' ? 'U2' : art === 'z' ? 'SB' : (art === 'w' && it.ue9 && spaeter(stufe, '5a')) ? 'U9' : 'U5';
      const a = K.aufgabe(stufe, u, rF, { ziel: it, pruef: false, poolStufe: poolFuer(it), z: 0, lesen, kasten, nurMitClip: o.nurMitClip, zugelassen: ne.zugelassen, schriftEinst: einst }); // Ablenker nur aus eingeführten Graphemen (4.3)
      if (a) aufw.push({ phase: 'aufwaermen', rolle: 'faellig', uebung: u, aufgabe: a, pruef: false, lese: !!LESEAUF[u] });
    });
    // Auffrisch-Aufgaben einer geschwächten sicheren Stufe an den Anfang der nächsten Sitzungen (4.7); ihre Ergebnisse zählen wieder als Wiederholung
    STUFEN.slice(0, sIdx(stufe)).filter((s2) => lesen.sicher && lesen.sicher[s2] && K.auffrischNoetig(lesen, s2)).slice(0, 1).forEach((s2) => {
      const alle2 = stufenZiele(s2, 'U5');
      const liste = alle2.filter((it) => it.stufe === s2).length >= 2 ? alle2.filter((it) => it.stufe === s2) : alle2; // Karten, die zu dieser Stufe gehören
      mische(rF, liste).slice(0, 3).forEach((it) => {
        const a = K.aufgabe(s2, 'U5', rF, { ziel: it, pruef: false, nurMitClip: o.nurMitClip, schriftEinst: einst });
        if (a) aufw.unshift({ phase: 'aufwaermen', rolle: 'auffrisch', uebung: 'U5', aufgabe: Object.assign(a, { stufe, poolStufe: s2 }), pruef: false, lese: true });
      });
    });
    // Kleinschrift (4.3 Kriterium 3): 9 der jüngsten 10 Ü2 mit Kleinbuchstaben. Reserviert, fünf je Sitzung. Bei „nur Großbuchstaben“ gibt es keine.
    if (!lesen.klein && sIdx(stufe) >= sIdx('2') && einst !== 'gross') {
      const anz = SW.schrift.klein.ueberpruefungAufwaermenAufgaben[0];
      let vor = null;
      for (let i = 0; i < anz; i++) {
        const a = K.aufgabe(stufe, 'U2', rF, { kleinProbe: true, poolStufe: stufe, zugelassen: ne.zugelassen, vermeide: vor ? ['g:' + vor] : [], schriftEinst: einst });
        if (!a) continue;
        vor = a.ziel.text;
        aufw.push({ phase: 'aufwaermen', rolle: 'kleinProbe', uebung: 'U2', aufgabe: a, pruef: false, lese: false, reserviert: true });
      }
    }
    // Stufe 3 und höher: ein vorgemachtes Verbinden (Ü3) gehört ins Aufwärmen (4.4), nicht erst hinter die Prüfaufgaben
    if (sIdx(stufe) >= sIdx('3') && fuellU.indexOf('U3') >= 0) {
      const l3 = beschraenke(ziele(stufe, 'U3', z, kasten), ne.zugelassen, mindestZiele(stufe));
      const a3 = l3.length && K.aufgabe(stufe, 'U3', rF, Object.assign({ ziel: pick(rF, l3), pruef: false }, grund));
      if (a3) aufw.push({ phase: 'aufwaermen', rolle: 'modell', uebung: 'U3', aufgabe: a3, pruef: false, lese: false });
    }
    const k1 = ['1', '2', '3'].indexOf(String(stufe)) >= 0 ? S.lautRoboterAufgaben[0] + Math.floor(rF() * (S.lautRoboterAufgaben[1] - S.lautRoboterAufgaben[0] + 1)) : 0;
    const robo = mische(rF, D.bild1b.filter((b) => b.bild));
    for (let i = 0; i < k1; i++) {
      const zi = robo[i];
      const a = K.aufgabe(stufe, 'U11', rF, { ziel: zi, pruef: false, schriftEinst: einst });
      if (a) aufw.push({ phase: 'aufwaermen', rolle: 'roboter', uebung: 'U11', aufgabe: a, pruef: false, lese: false });
    }

    /* ---- Ausklang: zwei sichere Aufgaben (Ende mit Erfolg), nur mit zugelassenen Graphemen ---- */
    const aus = [];
    const sicherKeys = Object.keys(kasten).filter((k) => kasten[k].b >= 3 && /^[sqw]:/.test(k) && H.item(k)).sort((a, b) => kasten[b].b - kasten[a].b || (a < b ? -1 : 1));
    // Ohne sichere Karten: in Stufe 3 aus der Stufe darunter (Hör-Rutsche Ü4 mit ma, mo, la, lo), nie mit dem Material, an dem das Kind gerade lernt (4.9)
    const aus3 = !sicherKeys.length && String(stufe) === '3';
    const leicht = sicherKeys.length ? sicherKeys.map((k) => H.item(k)) : stufenZiele(aus3 ? '2' : sIdx(stufe) > 0 ? STUFEN[Math.min(sIdx(stufe), 2)] : stufe, aus3 ? 'U4' : 'U5');
    const ausU = String(stufe) === '1' ? 'U2' : aus3 ? 'U4' : sIdx(stufe) >= sIdx('3') ? 'U5' : 'U4';
    const nurErlaubt = (l) => l.filter((it) => flach(it).every((g) => ne.zugelassen.indexOf(g) >= 0));
    // nie das Ziel der letzten Prüfaufgabe: stünden beide nebeneinander, entfiele sonst eine Ausklang-Aufgabe
    const ausGenommen = eintraege.filter((e) => e.rolle === 'pruef').slice(-1).map((e) => e.aufgabe.ziel.key);
    for (let i = 0; i < 2; i++) {
      let liste = nurErlaubt(String(stufe) === '1' ? ziele('1', 'U2', 0) : leicht);
      const neuHier = (l) => l.filter((x) => ausGenommen.indexOf(x.key) < 0);
      // kein (weiteres) sicheres Item mit erlaubten Graphemen: Material der Stufe, ebenfalls nur erlaubte
      if (!neuHier(liste).length) liste = neuHier(nurErlaubt(ziele(stufe, ausU, 0))).length ? nurErlaubt(ziele(stufe, ausU, 0)) : liste;
      if (!liste.length) break;
      if (neuHier(liste).length) liste = neuHier(liste);
      const zi = pick(rF, liste);
      ausGenommen.push(zi.key);
      const a = K.aufgabe(stufe, ausU, rF, { ziel: zi, pruef: false, poolStufe: String(stufe) === '1' ? '1' : poolFuer(zi), lesen, nurMitClip: o.nurMitClip, zugelassen: ne.zugelassen, schriftEinst: einst });
      if (a) aus.push({ phase: 'ausklang', rolle: 'sicher', uebung: ausU, aufgabe: a, pruef: false, lese: false });
    }

    /* ---- Quoten-Steuerung (4.9): ändert nur, was um die Prüfaufgaben liegt ---- */
    const mehrNeu = [];
    const wahlQ = { letzte: wahl.letzte, benutzt: Object.assign({}, wahl.benutzt), gezeigt: wahl.gezeigt, signaturen: new Set(wahl.signaturen) };
    if (o.quote !== undefined && o.quote !== null) {
      if (o.quote < S.quoteMischtSichereKartenUnter) {
        // mehr sichere Karten einmischen (nur Aufwärmen, nie Prüfaufgaben)
        for (let i = 0; i < 2; i++) {
          const key = sicherKeys[i];
          const it = key && H.item(key);
          const a = it && K.aufgabe(stufe, 'U5', rF, { ziel: it, pruef: false, poolStufe: poolFuer(it), nurMitClip: o.nurMitClip, schriftEinst: einst });
          if (a) aufw.push({ phase: 'aufwaermen', rolle: 'sicher', uebung: 'U5', aufgabe: a, pruef: false, lese: true });
        }
      } else if (o.quote > S.quoteMischtNeueKartenUeber) {
        // mehr Neues: zwei zusätzliche Aufgaben mit Material der Stufe, das im Karteikasten noch fehlt (ohne Wertung, nach den Prüfaufgaben)
        const u = fuellU.length ? fuellU[0] : D.STUFEN_INFO[stufe].pruef[0];
        const alleZ = beschraenke(ziele(stufe, u, z, kasten), ne.zugelassen, mindestZiele(stufe));
        const unbekannt = alleZ.filter((it) => !kasten[it.key]);
        for (let i = 0; i < 2 && alleZ.length; i++) {
          const a = abwechselnd(stufe, u, rQ, unbekannt.length ? unbekannt : alleZ, wahlQ, Object.assign({ pruef: false }, grund));
          if (a) gebraucht(wahlQ, a);
          if (a) mehrNeu.push({ phase: 'neues', rolle: 'neu', uebung: u, aufgabe: a, pruef: false, lese: false });
        }
      }
    }
    // Zeitrahmen des Aufwärmens: nach Vorrang auswählen, solange die geschätzten Sekunden in S.aufwaermenMinuten passen; Reserviertes (Kleinschrift) immer
    // Platz: Prüfaufgaben samt eingeflochtenen Modellen (Stufe 2), Ausklang und Reaktionsaufgaben sind gesichert; das Aufwärmen bekommt den Rest
    const frei24 = Math.max(0, S.maxAufgaben - eintraege.filter((e) => e.rolle === 'pruef').length - eingeflochten.length - aus.length);
    // Die Fehlerreaktion nimmt dem Aufwärmen Plätze weg, nie aber den Auffrisch-Aufgaben (4.7) und den reservierten Aufgaben der Kleinschrift
    // (mit Kleinschrift-Probe zwei weitere Plätze für das vorgemachte Verbinden und fällige Karten; dafür gibt es oben weniger Prüfaufgaben)
    const fest = aufw.filter((e) => e.rolle === 'auffrisch' || e.reserviert).length + (reserviert && !reakt.eintraege.length ? 2 : 0);
    // Ebenso bleiben hinter den Prüfaufgaben Plätze für Übungsaufgaben, die einer Zwillingsaufgabe weichen können
    const uebungen = eintraege.filter((e) => e.rolle !== 'pruef').length + mehrNeu.length;
    const platzAufw = Math.max(Math.min(fest, frei24), frei24 - Math.max(reakt.eintraege.length, Math.min(S.zwillingPlaetze, uebungen)));
    let budget = S.aufwaermenMinuten * 60, nWarm = 0;
    const gewaehlt = new Set();
    aufw.map((e, i) => ({ e, i })).sort((x, y) => (y.e.reserviert ? 1 : 0) - (x.e.reserviert ? 1 : 0) || PRIO[x.e.rolle] - PRIO[y.e.rolle] || x.i - y.i).forEach((x) => {
      if (nWarm >= platzAufw) return;
      if (!x.e.reserviert && x.e.aufgabe.sekunden > budget) return;
      budget -= x.e.aufgabe.sekunden; nWarm++; gewaehlt.add(x.e);
    });
    const warm = aufw.filter((e) => gewaehlt.has(e));

    /* ---- Zusammenbau: Aufwärmen · Neues (Prüfaufgaben zuerst) · Ausklang, höchstens 24 Aufgaben ---- */
    const pflicht = eintraege.filter((e) => e.rolle === 'pruef');
    const block = [];
    pflicht.forEach((e, i) => { eingeflochten.filter((x) => x.vor === i).forEach((x) => block.push(x.eintrag)); block.push(e); });
    const rest = reakt.eintraege.concat(eintraege.filter((e) => e.rolle !== 'pruef'), mehrNeu);
    let platz = S.maxAufgaben - block.length - aus.length - warm.length;
    const fuell = rest.slice(0, Math.max(0, platz));
    // Die letzte Übungsaufgabe hat nie das Ziel der ersten Ausklang-Aufgabe (sonst entfiele sie unten): dann tauscht sie den Platz mit einer früheren
    const schluessel = (e) => e && e.aufgabe.ziel.key;
    const ende = fuell.length - 1;
    if (ende > 0 && aus.length && schluessel(fuell[ende]) === schluessel(aus[0])) {
      for (let j = ende - 1; j >= 0; j--) {
        const t = fuell.slice();
        t[j] = fuell[ende]; t[ende] = fuell[j];
        const reihe2 = [block[block.length - 1]].concat(t, aus[0]);
        if (reihe2.every((e, i) => !i || schluessel(e) !== schluessel(reihe2[i - 1]))) { fuell.splice(0, fuell.length, ...t); break; }
      }
    }
    const alle = warm.concat(block, fuell, aus);
    // nie dasselbe Item zweimal direkt hintereinander (an den Nahtstellen der Phasen): die Aufgabe ohne Wertung entfällt, Reserviertes (Kleinschrift) zuletzt
    const schutz = (e) => (e.pruef ? 3 : e.phase === 'ausklang' ? 2 : e.reserviert || e.eingeflochten || e.rolle === 'reaktion' ? 1 : 0);
    for (let changed = true; changed;) {
      changed = false;
      for (let i = 1; i < alle.length; i++) {
        if (alle[i].aufgabe.ziel.key !== alle[i - 1].aufgabe.ziel.key) continue;
        const weg = schutz(alle[i]) <= schutz(alle[i - 1]) ? i : i - 1;
        if (alle[weg].pruef) continue;
        alle.splice(weg, 1); changed = true; break;
      }
    }
    alle.forEach((e, i) => { e.nr = i; });
    return {
      stufe, z, modus: 'allein', angezeigt: st, eintraege: alle, neueGrapheme: ne.neu, schriftEinst: einst,
      reaktion: reakt.info,
      pruefAnzahl: pflicht.length, leseAnteil: pflicht.length ? pflicht.filter((e) => e.lese).length / pflicht.length : 0,
      sekunden: alle.reduce((s, e) => s + e.aufgabe.sekunden, 0), ersatzLese: pm.ersatz,
      schrift: K.schriftModus(stufe, lesen, einst),
    };
  };
  function stufenZiele(stufe, uebung) { return ziele(stufe, uebung, 0); }

  /**
   * Weiter in der Sitzung? idx = Nummer der nächsten Aufgabe, elapsed = Sekunden seit Beginn.
   * Ende nach 24 Aufgaben oder 10 Minuten; ab 8 Minuten entfallen die Übungsaufgaben: es folgen nur noch Prüfaufgaben und der Ausklang.
   * Liefert { ende, idx } (idx = nächste Aufgabe).
   */
  K.naechsterSchritt = function (plan, idx, elapsed) {
    const S = SW.sitzung;
    if (idx >= plan.eintraege.length || idx >= S.maxAufgaben || elapsed >= S.minutenMax * 60) return { ende: true, idx };
    const spaet = (e) => e.phase === 'ausklang' || e.pruef;
    if (elapsed >= S.minutenMin * 60 && !spaet(plan.eintraege[idx])) {
      const j = plan.eintraege.findIndex((e, k) => k >= idx && spaet(e));
      return j < 0 ? { ende: true, idx } : { ende: false, idx: j };
    }
    return { ende: false, idx };
  };
  /** Eine vollständige Sitzung (4.2): regulär bis zum Ende gelaufen (Plan, Zeit- oder Aufgabengrenze; nicht vom Kind beendet oder abgebrochen) und ohne Ratemuster. */
  K.vollstaendig = (regulaerEnde, ratemuster) => !!regulaerEnde && !ratemuster;
  /** Zwillingsaufgabe: das Item kommt nach ein bis zwei anderen Aufgaben noch einmal (4.6), zählt nicht für die Wertung, schreibt aber den Karteikasten. */
  K.zwillingEinfuegen = function (plan, idx, r, rnd) {
    const e = plan.eintraege[idx];
    const it = H.item(r.key);
    if (!e || !it) return plan;
    // Je Item und Sitzung höchstens ein Zwilling (kein Zwilling eines Zwillings): sonst kehrt ein schwieriges Item bis zum Ende der Sitzung zurück
    if (e.rolle === 'zwilling' || plan.eintraege.some((x) => x.rolle === 'zwilling' && x.aufgabe.ziel.key === r.key)) return plan;
    const a = K.aufgabe(e.aufgabe.stufe, e.uebung, rnd, { ziel: it, pruef: false, belegForm: e.pruef, poolStufe: e.aufgabe.poolStufe, schriftEinst: plan.schriftEinst });
    if (!a) return plan;
    const luecke = SW.hilfe.zwillingsaufgabeNachAufgaben;
    const pos = Math.min(plan.eintraege.length, idx + 1 + luecke[0] + Math.floor(rnd() * (luecke[1] - luecke[0] + 1)));
    const neu = Object.assign({}, plan, { eintraege: plan.eintraege.slice() });
    neu.eintraege.splice(pos, 0, { phase: e.phase, rolle: 'zwilling', uebung: e.uebung, aufgabe: a, pruef: false, lese: !!LESEAUF[e.uebung] });
    // Prüfaufgaben und Ausklang dürfen nie hinter die Grenze von maxAufgaben geraten (4.9): ein Eintrag ohne Wertung aus „Neues“ weicht dem Zwilling
    while (neu.eintraege.length > SW.sitzung.maxAufgaben) {
      let w = -1;
      for (let k = neu.eintraege.length - 1; k > idx; k--) { const x = neu.eintraege[k]; if (x.phase === 'neues' && (x.rolle === 'reaktion' || x.rolle === 'neu' || x.rolle === 'selbst' || (x.rolle === 'modell' && !x.eingeflochten))) { w = k; break; } }
      // zuletzt ein eingeflochtenes Ü3-Modell (nie das führende vor der ersten Prüfaufgabe): die Prüfaufgaben bleiben unberührt
      if (w < 0) for (let k = neu.eintraege.length - 1; k > idx; k--) { const x = neu.eintraege[k]; if (x.eingeflochten && !x.fuehrend) { w = k; break; } }
      if (w < 0) return plan; // kein Platz mehr, ohne eine Prüfaufgabe oder den Ausklang zu verdrängen: dieser Zwilling entfällt
      neu.eintraege.splice(w, 1);
    }
    neu.eintraege = neu.eintraege.map((x, i) => (x.nr === i ? x : Object.assign({}, x, { nr: i })));
    return neu;
  };
  /** Nach einem Ratemuster (4.6): Pause, eine leichte Aufgabe, dann weiter (die ersten Antworten bleiben Belege). */
  K.leichteAufgabe = function (plan, rnd) {
    const sicher = ziele(plan.stufe === '1' ? '1' : STUFEN[Math.min(sIdx(plan.stufe), 2)], plan.stufe === '1' ? 'U2' : 'U4', 0);
    const zi = pick(rnd, sicher);
    const u = plan.stufe === '1' ? 'U2' : 'U4';
    return K.aufgabe(plan.stufe === '1' ? '1' : STUFEN[Math.min(sIdx(plan.stufe), 2)], u, rnd, { ziel: zi, pruef: false, schriftEinst: plan.schriftEinst });
  };

  /**
   * Tandem-Sitzung (4.8): 15 Items, davon mindestens 12 der aktuellen Stufe, keine Auswahlaufgaben.
   * Stufe 1: jedes Item mit Schriftform (`schrift`: 'gross' | 'klein'), alle Grapheme in beiden Formen (bei „nur Großbuchstaben“, opts.schriftEinst, nur groß),
   * nie dasselbe Graphem zweimal direkt hintereinander.
   * Stufe 9: Wörter, die an diesem Tag schon im Tandem dran waren, kommen nur vor, wenn sonst zu wenige bleiben (4.4: verschiedene Wörter).
   * opts.fibel: wie bei sitzungsplan (E5).
   */
  K.tandemPlan = function (zust, opts) {
    const o = opts || {};
    const rnd = o.rnd || K.rng(2);
    const einst = K.schriftEinst(o.schriftEinst);
    const lesen = zust.lesen || K.leerLesen();
    const kasten = zust.kasten || {};
    const stufe = o.stufe || K.stufeAngezeigt(lesen, o.gebautBis).angezeigt;
    const z = K.teilungsZustand(lesen, stufe);
    const S = SW.sitzung;
    const aktuell = K.stufenItems(stufe, z, kasten);
    const ne = K.neueElemente(stufe, kasten, { fibel: o.fibel || zust.fibel, lesen, heute: zust.tag || K.tagVon(zust.now || 0) });
    const gezeigt = zuletztGezeigt(lesen, kasten, zust.now || 0);
    const waehle = (liste) => rangfolge(rnd, liste, { letzte, benutzt, gezeigt })[0];
    let pool = beschraenke(aktuell, ne.zugelassen, mindestZiele(stufe));
    const heute = K.tagVon(zust.now || 0);
    const heute9 = (it) => !!(kasten[it.key] && kasten[it.key].t && K.tagVon(kasten[it.key].t) === heute);
    if (String(stufe) === '9') {
      const frisch = pool.filter((it) => !heute9(it));
      if (frisch.length >= S.tandemItems) pool = frisch;
    }
    const items = [];
    const benutzt = {};
    let letzte = null;
    // Stufe 1: feste Folge aller Grapheme in beiden Schriftformen (bei „nur Großbuchstaben“ nur groß)
    const lauteFolge = [];
    const formenT = einst === 'gross' ? ['gross'] : ['gross', 'klein'];
    if (String(stufe) === '1') pool.forEach((it) => formenT.forEach((sf) => lauteFolge.push({ it, sf })));
    let lauteReste = mische(rnd, lauteFolge);
    const naechsterLaut = () => {
      let j = lauteReste.findIndex((e) => e.it.key !== letzte);
      if (j < 0) { lauteReste = lauteReste.concat(mische(rnd, lauteFolge)); j = lauteReste.findIndex((e) => e.it.key !== letzte); }
      return lauteReste.splice(Math.max(0, j), 1)[0];
    };
    for (let i = 0; i < S.tandemItems; i++) {
      const lst = pool.length >= mindestZiele(stufe) ? pool : aktuell;
      let zi, sf = null;
      if (lauteFolge.length) { const e = naechsterLaut(); zi = e.it; sf = e.sf; }
      else if (i >= S.tandemAusAktuellerStufe) {
        // höchstens drei Items aus fälligen Karten, sonst weiter aus der Stufe
        const f = K.faelligeKarten(kasten, zust.now || 0, 3).map((k) => H.item(k)).filter((x) => x && !benutzt[x.key] && (String(stufe) !== '9' || pool.indexOf(x) >= 0 || !heute9(x)));
        zi = f.length ? f[0] : waehle(lst);
      } else zi = waehle(lst);
      letzte = zi.key; benutzt[letzte] = (benutzt[letzte] || 0) + 1;
      const e = { item: zi, aktuelleStufe: aktuell.some((x) => x.key === zi.key) };
      if (sf) e.schrift = sf;
      items.push(e);
    }
    return {
      stufe, z, modus: 'tandem', items, anzahl: items.length, schriftEinst: einst, ausAktuellerStufe: items.filter((x) => x.aktuelleStufe).length,
      knopfVerzoegerungMs: SW.tandem.knopfVerzoegerungMs, auswahlAufgaben: 0,
    };
  };
  /** Coaching-Satz (4.8) passend zum Item. */
  K.coaching = function (stufe, item, rnd) {
    const art = item && item.key ? item.key.charAt(0) : '';
    const passend = D.COACHING.je.filter((c) => (!c.stufen || c.stufen.indexOf(stufe) >= 0) && (!c.art || c.art.indexOf(art) >= 0));
    const alle = passend.concat(D.COACHING.allgemein);
    return pick(rnd, passend.length && rnd() < 0.7 ? passend : alle).text;
  };

  K.version = 1;
})();
