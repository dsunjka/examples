/* ==========================================================================
   Forscherwelt (Klasse 4): die Physik der Experimente als reine Funktionen (kein DOM, in Node prüfbar).
   LT.k4.fo.sim.{circuit, lamps, magnet, compass, earth, sound, thunder, echo, cycle, station}
   Geprüft gegen UNABHÄNGIGE Wahrheitstabellen in tests/lib/forscher-props.js (eigene Auswertung, nicht aus diesen Funktionen abgeleitet).

   Vereinfachungen (bewusst, kindgerecht, aber nicht falsch):
   - Stromkreis: Eine Reihenschaltung aus Teilen. Es leuchtet nur, wenn der Kreis geschlossen ist (kein Teil ist eine Lücke, ein offener Schalter
     oder ein Nichtleiter), eine Quelle und mindestens ein Verbraucher im Kreis liegen. Eine Quelle und ein Kreis ohne Verbraucher ist ein Kurzschluss.
     Zwei gleiche Lampen in Reihe teilen sich die Spannung: beide leuchten schwächer („dunkler“). Parallel leuchtet jede Lampe so hell wie allein.
   - Zustand: profile.k4.fo = { <Einheit>: { c: [gelesene Karten], x: [geschaffte Versuche] } } (K.fo.state, unten).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = (LT.k4 = LT.k4 || {});
  const FO = (K.fo = K.fo || {});
  const sim = (FO.sim = {});

  /* ---------------- Stromkreis ---------------- */
  /** Gegenstände für „Was leitet?“ (id, Name, leitet?, Gruppe). Nur eindeutige Fälle. */
  sim.MATERIALS = [
    { id: 'nagel', name: 'Eisennagel', leit: true, why: 'Eisen ist ein Metall, und Metalle leiten den Strom.' },
    { id: 'kupfer', name: 'Kupferdraht', leit: true, why: 'Kupfer ist ein Metall und leitet sehr gut. Darum bestehen Kabel innen aus Kupfer.' },
    { id: 'alu', name: 'Alufolie', leit: true, why: 'Aluminium ist ein Metall und leitet den Strom.' },
    { id: 'mine', name: 'Bleistiftmine', leit: true, why: 'Die Mine besteht aus Graphit. Graphit ist kein Metall, leitet aber den Strom.' },
    { id: 'salz', name: 'Salzwasser', leit: true, why: 'Im Salzwasser ist Salz gelöst. Dadurch leitet das Wasser den Strom. Darum: Wasser und Strom nie zusammenbringen!' },
    { id: 'holz', name: 'Holzstab', leit: false, why: 'Trockenes Holz leitet den Strom nicht: ein Nichtleiter.' },
    { id: 'glas', name: 'Glasstab', leit: false, why: 'Glas leitet den Strom nicht: ein Nichtleiter.' },
    { id: 'gummi', name: 'Gummiband', leit: false, why: 'Gummi leitet den Strom nicht. Darum ist die Hülle von Kabeln aus Gummi oder Kunststoff.' },
    { id: 'plastik', name: 'Kunststofflineal', leit: false, why: 'Kunststoff leitet den Strom nicht: ein Nichtleiter.' },
    { id: 'papier', name: 'Papierstreifen', leit: false, why: 'Trockenes Papier leitet den Strom nicht: ein Nichtleiter.' },
  ];
  const mat = (id) => sim.MATERIALS.find((m) => m.id === id) || null;
  sim.material = mat;
  /** Teile für den Kreis: 'draht', 'batterie', 'lampe', 'schalter-auf', 'schalter-zu', 'leer', 'obj:<id>' */
  sim.PARTS = ['draht', 'batterie', 'lampe', 'schalter-auf', 'schalter-zu', 'leer'];
  const conducts = (p) => {
    if (p === 'draht' || p === 'batterie' || p === 'lampe' || p === 'schalter-zu') return true;
    if (p === 'schalter-auf' || p === 'leer' || !p) return false;
    if (typeof p === 'string' && p.indexOf('obj:') === 0) { const m = mat(p.slice(4)); return !!(m && m.leit); }
    return false;
  };
  /**
   * Ring von Teilen auswerten.
   * → { closed, source, lamps, lit: [bool je Lampe], level: 'hell' | 'dunkel' | null, short, why: Kennung des Zustands }
   * why: 'luecke' | 'offen' | 'nichtleiter' | 'keine-quelle' | 'kurzschluss' | 'leuchtet' | 'kein-verbraucher' (ohne Quelle und Verbraucher)
   */
  sim.circuit = function (ring) {
    const parts = Array.isArray(ring) ? ring : [];
    const lamps = parts.filter((p) => p === 'lampe').length;
    const source = parts.filter((p) => p === 'batterie').length;
    const closed = parts.length > 0 && parts.every(conducts);
    const out = { closed, source, lamps, lit: parts.filter((p) => p === 'lampe').map(() => false), level: null, short: false, why: '' };
    if (!closed) {
      if (parts.some((p) => p === 'leer' || !p)) out.why = 'luecke';
      else if (parts.some((p) => p === 'schalter-auf')) out.why = 'offen';
      else out.why = 'nichtleiter';
      return out;
    }
    if (!source) { out.why = 'keine-quelle'; return out; }
    if (!lamps) { out.short = true; out.why = 'kurzschluss'; return out; }
    out.lit = out.lit.map(() => true);
    out.level = lamps / source > 1 ? 'dunkel' : 'hell';
    out.why = 'leuchtet';
    return out;
  };
  /** Zwei Lampen: mode 'reihe' | 'parallel', removed: 0 (keine), 1 oder 2 (diese Lampe herausgedreht). → { lit: [b, b], level: ['hell'|'dunkel'|null, …] } */
  sim.lamps = function (mode, removed) {
    const gone = [removed === 1, removed === 2];
    if (mode === 'parallel') return { lit: gone.map((g) => !g), level: gone.map((g) => (g ? null : 'hell')) };
    const any = gone[0] || gone[1];
    return { lit: [!any, !any], level: [any ? null : 'dunkel', any ? null : 'dunkel'] };
  };

  /* ---------------- Magnet ---------------- */
  sim.MAGNETIC = [
    { id: 'nagel', name: 'Eisennagel', mag: true },
    { id: 'klammer', name: 'Büroklammer aus Stahl', mag: true },
    { id: 'schraube', name: 'Eisenschraube', mag: true },
    { id: 'kette', name: 'Eisenkette', mag: true },
    { id: 'alu', name: 'Alufolie', mag: false },
    { id: 'kupfer', name: 'Kupferdraht', mag: false },
    { id: 'holz', name: 'Holzklotz', mag: false },
    { id: 'glas', name: 'Glaskugel', mag: false },
    { id: 'gummi', name: 'Radiergummi', mag: false },
    { id: 'plastik', name: 'Kunststoffbecher', mag: false },
  ];
  sim.magnet = {
    /** Zwei Pole (‚N‘ / ‚S‘), die sich nahe kommen: 'anziehen' oder 'abstossen'. */
    interaction: (a, b) => (a === b ? 'abstossen' : 'anziehen'),
    /** Zieht ein Magnet den Gegenstand an? */
    attracts: (id) => { const m = sim.MAGNETIC.find((x) => x.id === id); return !!(m && m.mag); },
  };

  /* ---------------- Kompass ---------------- */
  sim.DIRS = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
  sim.DIR_SHORT = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  sim.compass = {
    /** Bild-Winkel (Grad im Uhrzeigersinn, 0 = oben): Nadel zeigt nach Norden bei nordDeg, das Ziel liegt bei zielDeg → Index in DIRS. */
    cardinal(zielDeg, nordDeg) {
      const rel = (((zielDeg - nordDeg) % 360) + 360) % 360;
      return Math.round(rel / 45) % 8;
    },
  };

  /* ---------------- Erde, Sonne, Jahreszeiten ---------------- */
  const EPS = 23.44; // Neigung der Erdachse in Grad (23,4°)
  sim.EPS = EPS;
  sim.MONTHS = ['März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember', 'Januar', 'Februar'];
  sim.SEASONS = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
  sim.earth = {
    N: 12,
    /** Länge der Sonne am Himmel (Grad) bei Bahnstellung k: 0 = Frühlingsanfang (um den 20. März), 3 = Sommeranfang (21. Juni), 6 = Herbstanfang, 9 = Winteranfang. */
    phi: (k) => ((((k % 12) + 12) % 12) * 30),
    /** Sonnenhöhe über dem Äquator (Deklination) in Grad bei Stellung k. */
    declination: (k) => (Math.asin(Math.sin((EPS * Math.PI) / 180) * Math.sin((sim.earth.phi(k) * Math.PI) / 180)) * 180) / Math.PI,
    /** Jahreszeit der Nordhalbkugel (Index in SEASONS): Frühling k 0–2, Sommer 3–5, Herbst 6–8, Winter 9–11. */
    seasonN: (k) => Math.floor((((k % 12) + 12) % 12) / 3),
    /** Südhalbkugel: genau entgegengesetzt (Frühling ↔ Herbst, Sommer ↔ Winter). */
    seasonS: (k) => (sim.earth.seasonN(k) + 2) % 4,
    /** Höchster Sonnenstand am Mittag in Grad bei geografischer Breite lat (Bayern etwa 48° N: München 48,1°). */
    noonSun: (k, lat = 48.1) => Math.round(90 - lat + sim.earth.declination(k)),
    /** Ist die Nordhalbkugel der Sonne zugeneigt (Sommerhalbjahr: Frühling und Sommer)? */
    northTowardSun: (k) => sim.earth.declination(k) > 0.001,
    /** Bildposition der Erde auf der flachen Bahnellipse (Sonne bei cx, cy; Halbachse R; Stauchung sq). Die Neigung der Achse im Bild ist immer gleich. */
    screen(k, cx, cy, R, sq) {
      const p = (sim.earth.phi(k) * Math.PI) / 180;
      return { x: Math.round((cx - R * Math.sin(p)) * 10) / 10, y: Math.round((cy - sq * R * Math.cos(p)) * 10) / 10 };
    },
    /** Länge des hellen Tages in Bayern (Stunden, gerundet auf ganze Stunden) bei Stellung k – nur zur Anzeige, nicht für Aufgaben. */
    dayHours(k, lat = 48.1) {
      const d = (sim.earth.declination(k) * Math.PI) / 180, f = (lat * Math.PI) / 180;
      const c = -Math.tan(f) * Math.tan(d);
      return Math.round((2 * Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI / 15);
    },
  };

  /* ---------------- Schall ---------------- */
  /** Saite: Länge in cm (20–50), Spannung 1–5. Frequenz f = 262 Hz · (40 / Länge) · √(Spannung / 3); kürzer und straffer = höher. */
  sim.sound = {
    L_MIN: 20, L_MAX: 50, T_MIN: 1, T_MAX: 5,
    freq: (len, ten) => Math.round(262 * (40 / len) * Math.sqrt(ten / 3)),
    /** Amplitude 0..1 (Zupfstärke) → Lautstärke des Tons (Verstärkung 0..GAIN_MAX; nie lauter als das Maximum). */
    GAIN_MAX: 0.12,
    gain: (amp) => Math.max(0, Math.min(1, amp)) * 0.12,
    NOTES: [[262, 'c'], [294, 'd'], [330, 'e'], [349, 'f'], [392, 'g'], [440, 'a'], [494, 'h'], [523, 'c′']],
  };
  /** Gewitter: Sekunden zwischen Blitz und Donner → Entfernung in km (Faustregel: 3 s ≈ 1 km, Schall etwa 340 m/s). */
  sim.thunder = { km: (s) => Math.round((s / 3) * 10) / 10 };
  /** Echo: Schall legt etwa 340 m pro Sekunde zurück; hin und zurück. */
  sim.echo = { SPEED: 340, delay: (dist) => (2 * dist) / 340, dist: (delay) => (340 * delay) / 2 };

  /* ---------------- Wasserkreislauf ---------------- */
  sim.CYCLE = [
    { id: 'verdunsten', text: 'Die Sonne erwärmt das Wasser im Meer. Es verdunstet: Unsichtbarer Wasserdampf entsteht.' },
    { id: 'aufsteigen', text: 'Der Wasserdampf steigt mit warmer Luft nach oben und kühlt dabei ab.' },
    { id: 'kondensieren', text: 'In der Höhe kondensiert der Dampf zu winzigen Wassertröpfchen. Wolken entstehen.' },
    { id: 'niederschlag', text: 'Die Tröpfchen wachsen und fallen als Regen oder Schnee herab: Niederschlag.' },
    { id: 'abfluss', text: 'Das Wasser versickert oder fließt in Bächen und Flüssen zurück ins Meer. Der Kreislauf beginnt neu.' },
  ];
  sim.cycle = {
    /** Prüft eine Folge von Kennungen gegen die richtige Reihenfolge → Liste der Stellen, die stimmen (true/false). */
    check: (ids) => sim.CYCLE.map((c, i) => ids[i] === c.id),
  };

  /* ---------------- Wetterstation ---------------- */
  /** Handgeschriebene Wetterlagen: Temperatur °C (ganze Zahl), Niederschlag mm (ganze Zahl), Windrichtung (Index in DIRS: aus der der Wind kommt), Luftdruck-Zone. */
  sim.STATIONS = [
    { id: 'a', title: 'Sommertag', temp: 27, rain: 0, wind: 6, druck: 'hoch', text: 'Sonne pur, kaum eine Wolke.' },
    { id: 'b', title: 'Regentag', temp: 12, rain: 14, wind: 5, druck: 'tief', text: 'Dunkle Wolken, es regnet seit dem Morgen.' },
    { id: 'c', title: 'Wintermorgen', temp: -4, rain: 0, wind: 2, druck: 'hoch', text: 'Klar und eiskalt.' },
    { id: 'd', title: 'Sturmtief', temp: 9, rain: 22, wind: 7, druck: 'tief', text: 'Böiger Wind und kräftiger Regen.' },
    { id: 'e', title: 'Herbsttag', temp: 15, rain: 2, wind: 0, druck: 'tief', text: 'Wechselhaft mit einzelnen Schauern.' },
    { id: 'f', title: 'Hochsommer', temp: 33, rain: 0, wind: 4, druck: 'hoch', text: 'Heiß und trocken.' },
  ];
  /** Zeigerstellung → Messwert (Gegenstück der Zeichnung): Thermometer −10…40 °C auf 0…1, Regenmesser 0…30 mm auf 0…1. */
  sim.station = {
    TEMP_MIN: -10, TEMP_MAX: 40, RAIN_MAX: 30,
    tempFrac: (t) => (t - sim.station.TEMP_MIN) / (sim.station.TEMP_MAX - sim.station.TEMP_MIN),
    rainFrac: (mm) => mm / sim.station.RAIN_MAX,
    tempFromFrac: (f) => Math.round(sim.station.TEMP_MIN + f * (sim.station.TEMP_MAX - sim.station.TEMP_MIN)),
    rainFromFrac: (f) => Math.round(f * sim.station.RAIN_MAX),
    /** Barometer: Hoch ab 1015 hPa, Tief unter 1010; dazwischen wird im Spiel nicht gefragt. */
    hPa: { hoch: 1025, tief: 995 },
  };
})();
