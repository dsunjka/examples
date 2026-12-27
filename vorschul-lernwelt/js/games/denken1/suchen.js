/* ==========================================================================
   Spiel „Suchen“ 🔍 – ruhige Übung (docs/konzentration/KONZEPT.md, 3.1)   →  LT.suchen (Erzeuger, für Tests)

   Didaktik:
   - Ein großes Suchblatt, oben die Zielkarte. Das Kind tippt alle passenden Dinge an und entscheidet SELBST, wann es fertig ist (grüner Haken).
     Es gibt keinen Zähler, keine Uhr und kein Lob je Treffer: Ob noch etwas fehlt, soll das Kind prüfen.
   - Geordnet suchen: Zeilenstreifen auf dem Blatt; beim allerersten Blatt (und wenn etwas Neues dazukommt: Farbe UND Form, zwei Ziele)
     wandert Flos Lupe Reihe für Reihe und macht das erste Ziel vor. Es zählt nicht mit. Ein Tipp beendet das Zeigen sofort.
   - Nach dem Haken: erst das Gefundene bestätigen, dann „Was fehlt noch?“ – die Blatthälfte mit dem Fehlenden wird hinterlegt (falls es in einer
     Hälfte liegt), die Lupe geht sie einmal ab. Jetzt Gefundenes zählt halb. Beim zweiten Haken leuchtet der Rest („Schau, hier!“) und zählt nicht.
   - Fehltipp: kurz wackeln und eine Sekunde blass, dazu sofort, was es war und was gesucht ist („Das ist ein Quadrat. Finde alle Kreise.“).
   - Anteil je Blatt = (vor dem Haken gefunden + halbe Nachfunde) / (Ziele + Fehltipps vor dem Haken).
   - Schwerer heißt mehr, dichter, ähnlicher – nie schneller. Formen und Bilder wechseln von Blatt zu Blatt.
   - Eindeutigkeit: Ablenker nur über FM.safeDistractors (Quadrat ist auch ein Rechteck, Kreis auch ein Oval), Raute nie auf einem Blatt mit einem
     Quadrat, Quadrat höchstens 15 Grad gedreht. Entscheidet die Farbe, sind es klar verschiedene Farben (auch bei Rot-Grün-Schwäche).
     Bilder, die ein Kind zu Recht gleich nennen könnte (Huhn/Hahn), kommen nie zusammen vor (MEIDE).
   - Menge: So viele Dinge, wie mit mindestens 44 px auf die gemessene Bühne passen, höchstens die der Stufe; ctx.beobachte bekommt die echte Zahl.
     Reicht der Platz nicht, hat die Runde ein Blatt mehr.
   - Sprache: nur ganz aufgenommene Sätze (tests/voice-required.json).
   Das Modul merkt sich nichts je Kind (alles steht in ctx.round bzw. im Profil), beim Kinderwechsel ist nichts zurückzusetzen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const FM = LT.fm;
  const D = LT.d1;

  const MIN = 44; // kleinstes Feld in px
  const MAX = 200; // größtes Feld in px

  /* ------------------------------------------------------------------
     Stufen: n Dinge, z Ziele je Zielkarte, karten Zielkarten, blaetter je Runde
     (Blattzahl nach gemessener Dauer, siehe DAUER), nah = Anteil ähnlicher Ablenker
     ------------------------------------------------------------------ */
  const STUFEN = [
    { n: 15, z: 5, karten: 1, blaetter: 13, nah: 0, sorten: 4 },
    { n: 20, z: 6, karten: 1, blaetter: 12, nah: 0, sorten: 6, bunt: true },
    { n: 24, z: 7, karten: 1, blaetter: 13, nah: 0.3, sorten: 6, bunt: true, gross: true },
    { n: 30, z: 8, karten: 1, blaetter: 12, nah: 0.5, sorten: 7, bunt: true, gross: true, dreh: true },
    { n: 36, z: 9, karten: 1, blaetter: 12, nah: 0.65, sorten: 7, farbe: true, gross: true, dreh: true },
    { n: 42, z: 10, karten: 1, blaetter: 12, nah: 0.9, sorten: 7, farbe: true, gross: true, dreh: true },
    { n: 42, z: 6, karten: 2, blaetter: 11, nah: 0.5, sorten: 8, bunt: true, gross: true, dreh: true },
    { n: 48, z: 6, karten: 2, blaetter: 11, nah: 0.9, sorten: 8, bunt: true, gross: true, dreh: true },
  ];
  /** Minuten einer ganzen Runde: 1,5 bis 2 s je Fund und einzelne Fehler, je Blatt am laufenden Spiel gemessen und auf die Blattzahl gerechnet (Test: suchen-dauer). */
  const DAUER = [3, 4, 4, 5, 5, 5, 6, 6];
  const stufe = (lv) => STUFEN[U.clamp(lv, 1, STUFEN.length) - 1];

  /* ------------------------------------------------------------------
     Formen
     ------------------------------------------------------------------ */
  const FORMEN = ['kreis', 'dreieck', 'quadrat', 'stern', 'herz', 'rechteck', 'oval', 'raute'];
  /** Ziele mit eigenem Satz „Finde alle …“; die anderen: „Wir suchen das Herz.“ */
  const ALLE_SATZ = ['kreis', 'dreieck', 'quadrat', 'stern'];
  /** Ähnliche Formen (nur, was wirklich nicht die gesuchte Form ist). */
  const NAH = { kreis: ['oval'], oval: ['rechteck', 'herz'], quadrat: ['rechteck'], rechteck: ['oval', 'raute', 'dreieck'], raute: ['dreieck', 'stern', 'rechteck'], dreieck: ['raute', 'stern', 'rechteck'], stern: ['dreieck', 'raute'], herz: ['kreis', 'dreieck', 'oval'] };
  /** Gesuchte Farbe → Farben, die daneben eindeutig anders aussehen. */
  const FARBE_ANDERS = { rot: ['blau', 'gelb'], blau: ['rot', 'gelb', 'orange'], gelb: ['blau', 'rot', 'lila'], gruen: ['blau', 'lila', 'gelb'] };
  const DREIECKE = ['gleich', 'recht', 'spitz', 'flach'];

  /* ------------------------------------------------------------------
     Bilder: Gruppen ähnlicher Dinge (Lexikon-Kennungen). ziel = Name ganz aufgenommen, darf gesucht werden; dazu = nur Ablenker.
     ------------------------------------------------------------------ */
  const GRUPPEN = {
    gesichter: { ziel: ['hund', 'katze', 'hase', 'schwein', 'pferd', 'affe'], dazu: ['maus', 'baer', 'fuchs', 'loewe', 'tiger', 'panda', 'koala', 'hamster'] },
    voegel: { ziel: ['ente', 'pinguin', 'flamingo', 'papagei', 'schwan', 'huhn', 'kueken'], dazu: ['eule', 'hahn'] },
    grosse: { ziel: ['elefant', 'giraffe', 'kamel', 'nashorn', 'dino', 'kaenguru', 'hirsch'], dazu: ['nilpferd', 'zebra', 'krokodil', 'kuh', 'ziege', 'schaf'] },
    kleine: { ziel: ['schnecke', 'biene', 'spinne', 'schildkroete', 'eichhoernchen'], dazu: ['marienkaefer', 'schmetterling', 'ameise', 'raupe', 'frosch', 'igel', 'krabbe'] },
    obst: { ziel: ['banane', 'kirsche', 'orange', 'zitrone', 'melone', 'ananas', 'gurke', 'kartoffel', 'zwiebel'], dazu: ['apfel', 'tomate', 'erdbeere', 'traube', 'birne', 'kiwi', 'karotte'] },
    fahren: { ziel: ['bus', 'zug', 'traktor', 'feuerwehrauto', 'krankenwagen', 'lastwagen', 'motorrad', 'fahrrad'], dazu: ['auto', 'taxi', 'polizeiauto', 'roller'] },
    fliegen: { ziel: ['flugzeug', 'hubschrauber', 'rakete', 'segelboot', 'luftballon'], dazu: ['schiff', 'kanu', 'drachen'] },
    naschen: { ziel: ['eis', 'torte', 'brezel', 'lutscher', 'donut', 'pizza', 'hamburger'], dazu: ['keks', 'muffin', 'bonbon', 'wuerstchen'] },
    anziehen: { ziel: ['hose', 'kleid', 'socke', 'stiefel', 'jacke', 'brille'], dazu: ['hemd', 'schal', 'hut', 'kappe', 'schuh', 'handschuh'] },
    natur: { ziel: ['schneeflocke', 'baum', 'tulpe', 'kaktus', 'kleeblatt'], dazu: ['tanne', 'sonnenblume', 'rose', 'blatt', 'pilz'] },
    dinge: { ziel: ['kerze', 'wecker', 'hammer', 'loeffel', 'regenschirm', 'geschenk', 'trompete', 'geige'], dazu: ['schere', 'schluessel', 'buch', 'gitarre', 'besen'] },
  };
  /** Paare, die ein Kind zu Recht mit demselben Wort nennen oder kaum unterscheiden könnte: nie auf einem Blatt, wenn eines davon gesucht ist. */
  const MEIDE = [['hund', 'fuchs'], ['katze', 'tiger'], ['katze', 'loewe'], ['maus', 'hamster'], ['hase', 'maus'], ['huhn', 'hahn'], ['huhn', 'kueken'], ['ente', 'schwan'],
    ['kamel', 'giraffe'], ['nashorn', 'nilpferd'], ['hirsch', 'ziege'], ['orange', 'apfel'], ['orange', 'tomate'], ['kartoffel', 'kiwi'], ['banane', 'zitrone'], ['kirsche', 'apfel'], ['kirsche', 'tomate'],
    ['gurke', 'karotte'], ['feuerwehrauto', 'lastwagen'], ['krankenwagen', 'lastwagen'], ['bus', 'zug'], ['bus', 'taxi'], ['fahrrad', 'motorrad'], ['fahrrad', 'roller'], ['segelboot', 'schiff'], ['luftballon', 'drachen'],
    ['donut', 'keks'], ['torte', 'muffin'], ['lutscher', 'bonbon'], ['hamburger', 'wuerstchen'], ['stiefel', 'schuh'], ['jacke', 'hemd'], ['kleid', 'hemd'], ['baum', 'tanne'], ['tulpe', 'rose'], ['tulpe', 'sonnenblume'],
    ['kleeblatt', 'blatt'], ['geige', 'gitarre'], ['trompete', 'gitarre'], ['biene', 'marienkaefer'], ['kleeblatt', 'baum']];
  const meide = (a, b) => MEIDE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const wort = (id) => D.word(id);
  const gruppeVon = (id) => Object.keys(GRUPPEN).find((g) => GRUPPEN[g].ziel.includes(id) || GRUPPEN[g].dazu.includes(id));
  const BILDZIELE = Object.keys(GRUPPEN).flatMap((g) => GRUPPEN[g].ziel);

  /* ------------------------------------------------------------------
     Erzeuger: ein Blatt als reine Daten
       { art: 'form' | 'bild', lv, z: [{ k, c? }], d: [{ k, c?, r, g, v?, s? }], w: [Anzahl der Ziele je Karte] }
       k Form oder Bild, c Farbe, r Drehung (Grad), g Größe 0..1, v Dreiecks-Art, s gespiegelt
     ------------------------------------------------------------------ */
  const passt = (b, x) => b.z.findIndex((z) => z.k === x.k && (!z.c || !b.farbe || z.c === x.c));

  /** Aussehen eines Dings (Drehung, Größe, Dreiecks-Art). */
  function aussehen(x, cfg, art) {
    x.g = cfg.gross ? U.randInt(0, 4) / 4 : 1;
    x.r = 0;
    if (cfg.dreh) {
      if (art === 'bild') { x.r = U.randInt(-20, 20); if (U.chance(0.5)) x.s = 1; }
      else if (x.k === 'dreieck') { x.r = U.randInt(-180, 180); x.v = U.pick(DREIECKE); }
      else if (x.k === 'quadrat' || x.k === 'raute') x.r = U.randInt(-12, 12);
      else if (x.k === 'rechteck' || x.k === 'oval') x.r = U.randInt(-90, 90);
      else if (x.k !== 'kreis') x.r = U.randInt(-35, 35);
    }
    return x;
  }

  /** anzahl Plätze möglichst gleichmäßig auf die Sorten verteilen. */
  const verteile = (sorten, anzahl) => { const l = U.shuffle(sorten); return !l.length ? [] : Array.from({ length: anzahl }, (_, i) => l[i % l.length]); };

  function formZiele(cfg, meideZiele) {
    const frei = FORMEN.filter((k) => !meideZiele.includes(k));
    const a = U.pick(frei.length ? frei : FORMEN);
    if (cfg.karten < 2) return [a];
    // zwei Ziele: keines ist ein Sonderfall des anderen, Raute und Quadrat nie zusammen
    const b = U.pick(FORMEN.filter((k) => k !== a && !FM.alsoIs(k, a) && !FM.alsoIs(a, k) && !(NAH[a] || []).includes(k)));
    return [a, b];
  }

  function formBlatt(cfg, lv, n, zahl, meideZiele) {
    const ziele = formZiele(cfg, meideZiele);
    let sorten = FORMEN.filter((k) => ziele.every((z) => FM.safeDistractors(z, [k]).length) && !ziele.includes(k));
    // Raute und Quadrat nie auf einem Blatt (ein gedrehtes Quadrat sieht aus wie eine Raute)
    if (ziele.includes('quadrat')) sorten = sorten.filter((k) => k !== 'raute');
    else if (sorten.includes('raute') && sorten.includes('quadrat')) { const weg = U.pick(['raute', 'quadrat']); sorten = sorten.filter((k) => k !== weg); }
    const nah = sorten.filter((k) => ziele.some((z) => (NAH[z] || []).includes(k)));
    const fern = sorten.filter((k) => !nah.includes(k));
    const rest = n - zahl * ziele.length;
    const b = { art: 'form', lv, farbe: cfg.farbe ? 1 : 0, z: [], d: [] };
    const liste = [];
    if (cfg.farbe) {
      // Farbe UND Form: gleiche Form in anderer Farbe, andere Form in derselben Farbe, wenige ganz andere
      const c = U.pick(Object.keys(FARBE_ANDERS)), andere = FARBE_ANDERS[c];
      b.z = [{ k: ziele[0], c }];
      const halb = Math.round((rest * cfg.nah) / 2);
      const formen = U.sample(nah.concat(fern), Math.min(5, sorten.length));
      verteile(andere, halb).forEach((f) => liste.push({ k: ziele[0], c: f }));
      verteile(formen, halb).forEach((k) => liste.push({ k, c }));
      verteile(formen, rest - 2 * halb).forEach((k) => liste.push({ k, c: U.pick(andere) }));
      for (let i = 0; i < zahl; i++) liste.push({ k: ziele[0], c });
    } else {
      const farben = cfg.bunt ? FM.VIVID : null;
      // Stufe 1: jede Form hat ihre eigene Farbe, Ziel und Rest unterscheiden sich doppelt
      const fest = farben ? {} : (() => { const o = {}, l = FM.distinctColors(4); ziele.concat(U.shuffle(sorten)).forEach((k, i) => { o[k] = i ? l[1 + ((i - 1) % (l.length - 1))] : l[0]; }); return o; })();
      const f = (k) => (farben ? U.pick(farben) : fest[k]);
      const naheZahl = !nah.length ? 0 : !fern.length ? rest : Math.round(rest * cfg.nah);
      const wahl = cfg.nah ? fern : U.sample(fern, Math.min(cfg.sorten, fern.length)); // leichte Stufen: nichts Ähnliches
      ziele.forEach((k) => { b.z.push(farben ? { k } : { k, c: fest[k] }); for (let i = 0; i < zahl; i++) liste.push({ k, c: f(k) }); });
      verteile(nah, naheZahl).concat(verteile(wahl, rest - naheZahl)).forEach((k) => liste.push({ k, c: f(k) }));
      if (cfg.bunt) { // jedes Ziel kommt immer in mehreren Farben vor: Farbe hilft nicht
        ziele.forEach((k) => { const z = liste.filter((x) => x.k === k); verteile(farben, z.length).forEach((c, i) => { z[i].c = c; }); });
      }
    }
    b.d = U.shuffle(liste).map((x) => aussehen(x, cfg, 'form'));
    return b;
  }

  function bildBlatt(cfg, lv, n, zahl, meideZiele) {
    const frei = BILDZIELE.filter((k) => !meideZiele.includes(k));
    const a = U.pick(frei.length ? frei : BILDZIELE);
    const ziele = [a];
    if (cfg.karten === 2) {
      // Stufe 7: zwei Ziele aus verschiedenen Gruppen; Stufe 8: aus derselben
      const g = gruppeVon(a);
      const pool = cfg.nah > 0.8 ? GRUPPEN[g].ziel : BILDZIELE.filter((k) => gruppeVon(k) !== g);
      ziele.push(U.pick(pool.filter((k) => k !== a && !meide(a, k))));
    }
    const ok = (k) => !ziele.includes(k) && !ziele.some((z) => meide(z, k));
    const eigene = Array.from(new Set(ziele.map(gruppeVon)));
    const nah = U.shuffle(eigene.flatMap((g) => GRUPPEN[g].ziel.concat(GRUPPEN[g].dazu)).filter(ok));
    const fern = U.shuffle(Object.keys(GRUPPEN).filter((g) => !eigene.includes(g))).map((g) => U.pick(GRUPPEN[g].ziel.concat(GRUPPEN[g].dazu))).filter(ok); // je Gruppe höchstens eins: klar verschieden
    const rest = n - zahl * ziele.length;
    const naheZahl = Math.round(rest * cfg.nah);
    const naheSorten = Math.max(cfg.nah > 0.8 ? 6 : 3, Math.round(cfg.sorten * cfg.nah));
    const liste = [];
    ziele.forEach((k) => { for (let i = 0; i < zahl; i++) liste.push({ k }); });
    verteile(nah.slice(0, naheSorten), naheZahl).concat(verteile(fern.slice(0, Math.max(3, cfg.sorten - (cfg.nah ? naheSorten : 0))), rest - naheZahl)).forEach((k) => liste.push({ k }));
    return { art: 'bild', lv, farbe: 0, z: ziele.map((k) => ({ k })), d: U.shuffle(liste).map((x) => aussehen(x, cfg, 'bild')) };
  }

  /**
   * Ein Suchblatt. o: { art: 'form'|'bild', platz: so viele Dinge passen, meide: [zuletzt gesuchte Kennungen] }
   * Weniger Platz als die Stufe will: weniger Dinge, Ziele im gleichen Verhältnis.
   */
  function blatt(lv, o = {}) {
    const cfg = stufe(lv);
    const n = U.clamp(Math.floor(o.platz || cfg.n), 12, cfg.n);
    const zahl = n === cfg.n ? cfg.z : Math.max(3, Math.round((cfg.z * n) / cfg.n));
    const art = o.art || U.pick(['form', 'bild']);
    const b = (art === 'form' ? formBlatt : bildBlatt)(cfg, lv, n, zahl, o.meide || []);
    b.w = b.z.map((z, i) => b.d.filter((x) => passt(b, x) === i).length);
    return b;
  }

  /* ------------------------------------------------------------------
     Raster: Spalten und Feldgröße für n Dinge auf w × h (Felder mindestens MIN, volle Reihen bevorzugt)
     ------------------------------------------------------------------ */
  function raster(n, w, h) {
    let best = null;
    for (let sp = 2; sp <= n; sp++) {
      const zl = Math.ceil(n / sp);
      const fw = w / sp, fh = h / zl, s = Math.min(fw, fh);
      const wertung = Math.min(s, MAX) * (n % sp ? 0.9 : 1);
      if (!best || (s >= MIN && best.s < MIN) || ((s >= MIN) === (best.s >= MIN) && wertung > best.wertung)) best = { sp, zl, s, fw: Math.min(fw, s * 1.3, MAX), fh: Math.min(fh, s * 1.3, MAX), wertung };
    }
    return best;
  }
  /** So viele Dinge passen mit mindestens 44 px auf w × h. */
  const platz = (w, h) => Math.max(0, Math.floor(w / MIN)) * Math.max(0, Math.floor(h / MIN));
  /** Grobe Schätzung vor dem Start (für die Blattzahl): Fenster ohne Kopfleiste, Zielkarte und Haken. */
  function platzImFenster() {
    const w = window.innerWidth || 800, h = window.innerHeight || 600;
    return w > h ? platz(w - 210, h - 86) : platz(w - 24, h - 240);
  }
  const blaetter = (lv) => stufe(lv).blaetter + (platzImFenster() < stufe(lv).n ? 1 : 0);

  /* ------------------------------------------------------------------
     Sätze (nur ganz Aufgenommenes)
     ------------------------------------------------------------------ */
  const SATZ = {
    haken: 'Tippe auf den Haken, wenn du fertig bist.',
    zeigen: 'Schau, ich zeige es dir einmal.',
    jetztDu: 'Jetzt du!',
    genau: 'Schau genau hin!',
    nochmal: 'Schau nochmal genau hin.',
    fehlt: 'Was fehlt noch?',
    gut: 'Gut gemacht!',
    hier: 'Schau, hier!',
    knifflig: 'Achtung, jetzt wird es knifflig!',
    mehr: 'Such weiter!', // Bildblatt: „Das ist die Ente.“ sagt nicht, dass es mehrere sind
  };
  const dasIst = (x) => (FM.SHAPES[x.k] ? `Das ist ${FM.indef(x.k)}.` : `Das ist ${D.art(wort(x.k))}.`);
  const dasIstFarbe = (c) => `Das ist ${FM.color(c).name}.`;
  /** Ansage je Zielkarte. */
  function zielSatz(b, z) {
    if (b.art === 'bild') return dasIst(z);
    if (b.farbe) return `${dasIst(z)} ${dasIstFarbe(z.c)}`;
    return ALLE_SATZ.includes(z.k) ? `Finde alle ${FM.plural(z.k)}.` : `Wir suchen ${FM.acc(z.k)}.`;
  }
  /** „Schau genau hin!“ dazu, wenn der Satz nur sagt, was auf der Karte ist. */
  const ansage = (b) => b.z.map((z) => zielSatz(b, z)).concat(b.art === 'bild' || b.farbe ? [SATZ.genau] : []).join(' ');
  /** Liegt jeder Satz als ganze Aufnahme schon geladen bereit? (sonst nur der allgemeine Satz, nie Gestückeltes) */
  function bereit(text) {
    const V = LT.voice;
    if (LT.config.test || !V || !V.available || !V.available() || !V.map) return true;
    return V.split(text).every((s) => { const h = V.hash(V.key(s)), p = V.packs[V.map[h]]; return !!(p && p.clips && p.clips[h]); });
  }
  /** Antwort auf einen Fehltipp in Teilen: [was es ist, was gesucht wird]. */
  function fehlTeile(b, x) {
    let was = dasIst(x), sucht = SATZ.nochmal;
    if (b.art === 'form') {
      const z = b.z[0];
      if (b.farbe && x.k === z.k) { was = dasIstFarbe(x.c); sucht = `Wir suchen ${FM.color(z.c).name}.`; } // richtige Form, andere Farbe
      else if (b.farbe) sucht = ALLE_SATZ.includes(z.k) ? `Finde alle ${FM.plural(z.k)}.` : `Wir suchen ${FM.acc(z.k)}.`;
      else if (b.z.length === 1) sucht = zielSatz(b, z);
    }
    return [was, sucht];
  }
  const fehlSatz = (b, x) => fehlTeile(b, x).filter(bereit).join(' ') || SATZ.nochmal;
  /** Alles, was auf diesem Blatt gesagt werden kann. Einzeln anfordern: LT.voice.need lädt gar nichts, sobald ein Satz einer Liste fehlt. */
  const vorrat = (b) => Array.from(new Set(b.z.map((z) => zielSatz(b, z)).concat(b.d.filter((x) => passt(b, x) < 0).flatMap((x) => fehlTeile(b, x)), Object.values(SATZ))));
  const lade = (b) => (LT.voice && LT.voice.need ? Promise.all(vorrat(b).map((t) => LT.voice.need(t).catch(() => false))) : Promise.resolve([]));
  function alleSaetze() {
    const out = new Set(Object.values(SATZ));
    FORMEN.forEach((k) => { out.add(zielSatz({ art: 'form' }, { k })); out.add(dasIst({ k })); out.add(`Wir suchen ${FM.acc(k)}.`); });
    FM.VIVID.forEach((c) => out.add(dasIstFarbe(c)));
    Object.keys(FARBE_ANDERS).forEach((c) => out.add(`Wir suchen ${FM.color(c).name}.`));
    BILDZIELE.forEach((k) => out.add(dasIst({ k })));
    return Array.from(out);
  }

  /* ------------------------------------------------------------------
     Zeichnen
     ------------------------------------------------------------------ */
  function bild(b, x, karte) {
    // Zählt nur die Form, ist die Zielkarte farblos: Eine rote Karte hieße für ein Kind „nur die roten“
    if (b.art === 'form') return karte ? FM.shape(x.k, x.c || 'weiss', { cls: 'su-form' + (x.c ? '' : ' su-farblos') }) : FM.shape(x.k, x.c, { rot: x.r, variant: x.v, cls: 'su-form' });
    const e = U.emoji(wort(x.k).e, 'su-emoji');
    if (!karte && (x.r || x.s)) e.style.transform = `rotate(${x.r}deg)${x.s ? ' scaleX(-1)' : ''}`;
    return e;
  }
  /** Hörname für Bedienhilfen */
  const name = (b, x) => (b.art === 'bild' ? wort(x.k).w : FM.SHAPES[x.k].name + (x.c ? ' ' + FM.color(x.c).name : ''));
  /** Kennung im Lernstand der Eltern: „Formen, 12 Dinge“ */
  const kennung = (b, cfg) => `${b.art === 'bild' ? 'Bilder' : b.farbe ? 'Form und Farbe' : 'Formen'}, ${cfg.karten > 1 ? 'zwei Ziele, ' : ''}${cfg.n} Dinge`;
  const HAKEN = () => el('svg', { viewBox: '0 0 48 48', class: 'su-haken-bild', 'aria-hidden': 'true', focusable: 'false' }, el('path', { d: 'M11 25 L21 35 L38 14', fill: 'none', stroke: 'currentColor', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  const ruhigeBewegung = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  /** Hat das Kind auf dieser Stufe (oder überhaupt) schon eine Runde beendet? */
  const gespielt = (lv) => { const r = LT.progress.game('suchen'); return lv ? (r.history || []).some((h) => h && h.level === lv) || r.level > lv : r.rounds > 0; };

  LT.registerGame({
    id: 'suchen',
    area: 'denken',
    title: 'Suchen',
    icon: '🔍',
    levels: STUFEN.length,
    type: 'tasks',
    noDemo: true, // Flo zeigt den Suchweg selbst (siehe zeigeWeg)
    ruhig: true,
    festeStufe: true,
    roundsFor: blaetter,
    punkte: 6, // oben sechs Etappen statt eines Punkts je Blatt: Die Runde sieht nicht endlos aus
    dauer: (lv) => DAUER[U.clamp(lv, 1, DAUER.length) - 1],
    weitermachen: true,
    standOk(stand) {
      const b = stand.daten && stand.daten.b;
      return !b || (Array.isArray(b.d) && b.d.concat(b.z).every((x) => (b.art === 'form' ? !!FM.SHAPES[x.k] : !!gruppeVon(x.k))));
    },
    fokus: { einheit: 'Dinge je Blatt' },
    parent: {
      skill: 'Ausdauer: sorgfältig und geordnet suchen',
      goal: 'Ein großes Suchblatt: Ihr Kind findet alle gesuchten Dinge und entscheidet selbst, wann es fertig ist. Es gibt keinen Zähler und keine Uhr. Fehlt noch etwas, darf es ein zweites Mal suchen, danach zeigt Flo den Rest. Mit der Stufe werden die Blätter voller und die Dinge ähnlicher, nie das Tempo höher. Geübt wird sorgfältiges Suchen – besser im Spiel heißt noch nicht konzentrierter im Alltag.',
      levels: [
        '15 Dinge, 5 gesuchte: Form und Farbe helfen beim Finden',
        '20 Dinge, 6 gesuchte: bunt gemischt, die Farbe hilft nicht mehr',
        '24 Dinge, 7 gesuchte: verschieden groß',
        '30 Dinge, 8 gesuchte: gedreht, mit ähnlichen Formen und Bildern',
        '36 Dinge, 9 gesuchte: Farbe und Form müssen stimmen',
        '42 Dinge, 10 gesuchte: fast alles sieht ähnlich aus',
        '42 Dinge: zwei Ziele zugleich, je 6',
        '48 Dinge: zwei ähnliche Ziele zugleich, je 6',
      ],
      tip: 'Fragen Sie nach einem Blatt: „Wie hast du gesucht?“ Reihe für Reihe klappt oft besser als kreuz und quer. Wimmelbücher und „Ich sehe was, was du nicht siehst“ üben dasselbe ohne Bildschirm.',
    },
    speechTexts: alleSaetze,

    async task(ctx) {
      const cfg = stufe(ctx.level);
      const st = ctx.stand;
      const runde = ctx.round;

      /* ---------- Bühne ---------- */
      const karten = el('div.su-karten');
      const papier = el('div.su-papier');
      const feld = el('div.su-feld', papier);
      const haken = el('button.su-haken', { type: 'button', 'aria-label': 'Fertig' }, HAKEN());
      const buehne = el('div.su-buehne', karten, feld, el('div.su-fuss', haken));
      ctx.stage.classList.add('su-stage');
      ctx.stage.appendChild(buehne);
      const mass = () => { const cs = getComputedStyle(feld); return { w: feld.clientWidth - parseFloat(cs.paddingLeft) * 2, h: feld.clientHeight - parseFloat(cs.paddingTop) * 2 }; };

      /* ---------- Blatt: gemerktes oder neues ---------- */
      let b, stand;
      if (st && st.b) { b = st.b; stand = st; } else {
        const m = mass();
        // Formen und Bilder im Wechsel; ganz am Anfang Formen, weil es dafür den klaren Satz „Finde alle Kreise.“ gibt
        const art = runde.art ? (runde.art === 'form' ? 'bild' : 'form') : gespielt() ? U.pick(['form', 'bild']) : 'form';
        const erstes = ctx.index === 0 && !gespielt(ctx.level);
        b = blatt(ctx.level, { art: erstes ? 'form' : art, platz: platz(m.w, m.h), meide: (runde.ziele || []).concat(erstes ? FORMEN.filter((k) => !ALLE_SATZ.includes(k)) : []) });
        runde.art = b.art;
        runde.ziele = (runde.ziele || []).concat(b.z.map((z) => z.k)).slice(-5);
        stand = { b, gef: [], vor: 0, nach: 0, x: 0, xVor: 0, phase: 1 }; // gef: gefundene Plätze; phase 1 suchen, 2 noch einmal, 3 gezeigt
      }
      ctx.track(kennung(b, cfg));
      // Noch nichts getan: nichts merken, sonst fragt „Weitermachen?“ nach einer leeren Runde
      ctx.vorEnde(() => { if (ctx.index || stand.gef.length || stand.x || stand.phase > 1) ctx.merke(stand); });
      const text = ansage(b);
      ctx.setInstruction(text);
      lade(b); // im Hintergrund, nichts wartet darauf

      b.z.forEach((z) => karten.appendChild(el('button.su-karte', { type: 'button', 'aria-label': 'Gesucht: ' + name(b, z), on: { click: () => LT.speech.forced(() => sage(text)) } }, bild(b, z, true), HAKEN())));

      const plaetze = b.d.map((x, i) => {
        const n = el('button.su-ding', { type: 'button', 'aria-label': name(b, x) }, el('span.su-bild', { style: { '--g': x.g } }, bild(b, x)), el('i.su-ok', HAKEN()));
        n.addEventListener('click', () => tippe(i));
        return n;
      });
      const ziel = b.d.map((x) => passt(b, x) >= 0);
      const offen = () => plaetze.map((_, i) => i).filter((i) => ziel[i] && !stand.gef.includes(i) && i !== stand.gezeigt);

      /* ---------- Raster und Reihen ---------- */
      let r = null;
      function lege() {
        const m = mass();
        r = raster(b.d.length, m.w, m.h);
        const eng = r.s < MIN; // nach dem Drehen eines sehr kleinen Geräts: Felder bleiben groß genug, das Blatt lässt sich schieben
        const sp = eng ? Math.max(2, Math.floor(m.w / MIN)) : r.sp;
        if (eng) r = { sp, zl: Math.ceil(b.d.length / sp), s: MIN, fw: m.w / sp, fh: MIN };
        feld.classList.toggle('su-eng', eng);
        papier.style.setProperty('--sp', sp);
        papier.style.setProperty('--fw', Math.floor(r.fw * 10) / 10 + 'px');
        papier.style.setProperty('--fh', Math.floor(r.fh * 10) / 10 + 'px');
        papier.style.setProperty('--s', Math.floor(Math.min(r.fw, r.fh)) + 'px');
        // Zeilenstreifen führen das Auge Reihe für Reihe
        papier.querySelectorAll('.su-reihe').forEach((x) => x.remove());
        for (let z = 0; z < r.zl; z++) papier.insertBefore(el('i.su-reihe', { class: z % 2 ? 'odd' : '', style: { gridRow: z + 1, gridColumn: '1 / -1' } }), papier.firstChild);
        plaetze.forEach((n, i) => { n.style.gridRow = Math.floor(i / sp) + 1; n.style.gridColumn = (i % sp) + 1; });
        zeigeHaelfte();
      }
      plaetze.forEach((n) => papier.appendChild(n));

      /* ---------- Sprechen: der jeweils letzte Satz gilt ---------- */
      const sage = (t) => ctx.say(t);
      const pulsKarte = (i, an) => { if (karten.children[i]) karten.children[i].classList.toggle('su-jetzt', an); };
      let ansageLauf = 0;
      /** Ziele nacheinander nennen, die Karte dazu tritt hervor. false, wenn das Kind inzwischen etwas anderes ausgelöst hat. */
      async function nenneZiele() {
        const lauf = ++ansageLauf;
        for (let i = 0; i < b.z.length; i++) {
          pulsKarte(i, true);
          await sage(zielSatz(b, b.z[i]));
          pulsKarte(i, false);
          if (!ctx.active || lauf !== ansageLauf) return false;
        }
        if (b.art === 'bild' || b.farbe) await sage(SATZ.genau);
        return ctx.active && lauf === ansageLauf;
      }

      /* ---------- Suchweg: Flos Lupe geht Reihe für Reihe ---------- */
      let weg = null; // laufende Vorführung
      const stoppeWeg = () => { if (weg) { weg.lupe.remove(); papier.querySelectorAll('.su-blick').forEach((x) => x.classList.remove('su-blick')); weg = null; } };
      /** bis: Platz, an dem die Lupe stehen bleibt (sonst alle Reihen von … bis). Rückgabe: false, wenn das Kind schon selbst sucht. */
      async function gehe(von, nach, bis) {
        stoppeWeg();
        const lupe = U.emoji('🔍', 'su-lupe');
        const ich = weg = { lupe };
        papier.appendChild(lupe);
        const still = ruhigeBewegung();
        const setze = (sp, zl, ms) => { lupe.style.transitionDuration = ms * LT.config.speed + 'ms'; lupe.style.transform = `translate(${(sp + 0.5) * r.fw}px, ${(zl + 0.5) * r.fh}px)`; };
        for (let z = von; z <= nach; z++) {
          const ende = bis != null && Math.floor(bis / r.sp) === z ? bis % r.sp : r.sp - 1;
          papier.querySelectorAll('.su-reihe').forEach((x) => x.classList.toggle('su-blick', x.style.gridRow.split(' ')[0] === String(z + 1)));
          setze(still ? ende : 0, z, 0);
          void lupe.offsetWidth;
          await ctx.sleep(60);
          if (weg !== ich) return false;
          const ms = Math.max(350, Math.min(1100, (ende + 1) * 150));
          if (!still) setze(ende, z, ms);
          await ctx.sleep(ms + 80);
          if (weg !== ich) return false;
          if (bis != null && Math.floor(bis / r.sp) === z) break;
        }
        return true;
      }
      /** Allererstes Blatt (oder neue Art zu suchen): ein Ziel vormachen. Es zählt nicht mit. */
      async function zeigeWeg() {
        const erstes = offen()[0];
        await sage(SATZ.zeigen);
        if (!ctx.active || beruehrt) return;
        if (!(await gehe(0, r.zl - 1, erstes))) return;
        stand.gezeigt = erstes;
        plaetze[erstes].classList.add('ist-gefunden');
        ctx.markTest(plaetze[erstes], false);
        await ctx.sleep(700);
        stoppeWeg();
        if (ctx.active && !beruehrt) await sage(SATZ.jetztDu);
      }
      let beruehrt = false;
      ctx.listen(buehne, 'pointerdown', () => { beruehrt = true; stoppeWeg(); }, true);
      ctx.listen(window, 'resize', () => { stoppeWeg(); lege(); });

      /** Zweiter Durchgang: Liegt alles Fehlende in einer Blatthälfte, wird sie hinterlegt. */
      function bereich() {
        const zeilen = offen().map((i) => Math.floor(i / r.sp)), mitte = Math.ceil(r.zl / 2);
        if (!zeilen.length || zeilen.every((z) => z < mitte)) return [0, mitte - 1];
        return zeilen.every((z) => z >= mitte) ? [mitte, r.zl - 1] : [0, r.zl - 1];
      }
      function zeigeHaelfte() {
        const an = stand.phase === 2 && offen().length && r.zl > 1;
        const [v, n] = an ? bereich() : [0, r.zl - 1];
        const teil = an && n - v + 1 < r.zl;
        papier.querySelectorAll('.su-reihe').forEach((x) => { const z = parseInt(x.style.gridRow, 10) - 1; x.classList.toggle('su-hier', teil && z >= v && z <= n); });
      }

      /* ---------- Antippen ---------- */
      let fertig = null, kartenUhr = 0;
      const zuEnde = new Promise((ok) => { fertig = ok; });
      let vorbei = false;
      function markiere() { // Testmodus: nächster richtiger Tipp
        const o = offen();
        plaetze.forEach((n, i) => ctx.markTest(n, o[0] === i));
        ctx.markTest(haken, !o.length);
      }
      function tippe(i) {
        if (vorbei || !ctx.active) return;
        const n = plaetze[i];
        if (stand.gef.includes(i) || i === stand.gezeigt || n.classList.contains('ist-daneben')) return;
        if (ziel[i]) {
          stand.gef.push(i);
          if (stand.phase === 1) stand.vor++; else if (stand.phase === 2) stand.nach++;
          ctx.unhint(n);
          ctx.correct(n, { pause: 0 });
          markiere();
          if (stand.phase === 3 && !offen().length) schliesse();
          else if (b.art === 'bild' && stand.phase === 1 && stand.gef.length === 1 && offen().length && !runde.mehr && (ctx.index || gespielt())) { runde.mehr = 1; ansageLauf++; sage(SATZ.mehr); }
          return;
        }
        stand.x++;
        if (stand.phase === 1) stand.xVor++;
        ansageLauf++;
        Array.from(karten.children).forEach((k) => { k.classList.add('su-jetzt'); }); // Blick zurück zur Zielkarte
        clearTimeout(kartenUhr);
        kartenUhr = ctx.timeout(() => Array.from(karten.children).forEach((k) => k.classList.remove('su-jetzt')), 1300);
        ctx.wrong(n, { keep: true, say: fehlSatz(b, b.d[i]) });
      }
      let leer = 0;
      async function pruefe() {
        if (vorbei || !ctx.active) return;
        ansageLauf++;
        stoppeWeg();
        const o = offen();
        if (!o.length || stand.phase === 3) { schliesse(); return; }
        if (stand.phase === 1 && !stand.gef.length && !leer++) { nenneZiele(); return; } // aus Versehen auf den Haken: die Aufgabe noch einmal hören
        stand.phase++;
        if (stand.phase === 2) {
          // erst das Gefundene bestätigen, dann „Was fehlt noch?“
          papier.classList.add('su-bestaetigt');
          ctx.timeout(() => papier.classList.remove('su-bestaetigt'), 900);
          zeigeHaelfte();
          markiere();
          beruehrt = false;
          await sage((stand.gef.length ? SATZ.gut + ' ' : '') + SATZ.fehlt);
          if (ctx.active && !beruehrt && stand.phase === 2 && !vorbei) { const [v, n] = bereich(); if (await gehe(v, n)) stoppeWeg(); }
        } else {
          zeigeHaelfte();
          o.forEach((i) => ctx.hint(plaetze[i]));
          markiere();
          sage(SATZ.hier);
        }
      }
      haken.addEventListener('click', pruefe);
      function schliesse() {
        if (vorbei) return;
        vorbei = true;
        stoppeWeg();
        haken.classList.add('su-fertig');
        karten.classList.add('su-fertig');
        papier.classList.add('su-zu');
        plaetze.forEach((n) => { ctx.markTest(n, false); ctx.unhint(n); });
        ctx.markTest(haken, false);
        fertig();
      }

      /* ---------- Los ---------- */
      lege();
      stand.gef.forEach((i) => plaetze[i].classList.add('ist-gefunden'));
      if (stand.gezeigt != null) plaetze[stand.gezeigt].classList.add('ist-gefunden');
      if (stand.phase === 3) offen().forEach((i) => ctx.hint(plaetze[i]));
      markiere();
      (async () => {
        const neu = !st && ctx.index === 0 && LT.progress.settings().demoFirst !== false && (!gespielt() || ([5, 7].includes(ctx.level) && !gespielt(ctx.level)));
        if (neu && gespielt()) { await sage(SATZ.knifflig); if (!ctx.active || beruehrt) { if (ctx.active) nenneZiele(); return; } }
        if (!(await nenneZiele())) return;
        if (neu && !beruehrt && !LT.config.test) { await zeigeWeg(); markiere(); } else if (neu && LT.config.test && LT.suchen.zeigenImTest) { await zeigeWeg(); markiere(); }
        // den Haken erklären, bis das Kind ein paar Runden kennt
        if (ctx.active && !vorbei && ctx.index === 0 && !st && LT.progress.game('suchen').rounds < 3) {
          haken.classList.add('su-jetzt');
          await sage(SATZ.haken);
          haken.classList.remove('su-jetzt');
        }
      })();

      await zuEnde;
      if (!ctx.active) return;
      const gesamt = b.w.reduce((s, x) => s + x, 0) - (stand.gezeigt != null ? 1 : 0);
      ctx.setQuote((stand.vor + stand.nach / 2) / (gesamt + stand.xVor));
      ctx.beobachte({ gefunden: stand.vor, gesamt, fehltipps: stand.x, nachFertig: stand.nach, menge: b.d.length });
      await ctx.sleep(700); // das fertige Blatt kurz ansehen, dann das nächste
    },
  });

  LT.suchen = { STUFEN, DAUER, GRUPPEN, MEIDE, FORMEN, BILDZIELE, FARBE_ANDERS, MIN, blatt, passt, raster, platz, platzImFenster, saetze: alleSaetze, ansage, fehlSatz, vorrat, lade, bereit, zeigenImTest: false };
})();
