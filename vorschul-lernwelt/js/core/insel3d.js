/* ==========================================================================
   LT.insel3d – die Spielinsel als 3D-Wanderung: eine Landschaft mit Weg, jedes
   Spiel der Insel ist eine Station, Flo steht dort und läuft zum angetippten
   Spiel. Gezeichnet wird mit der Reise-Engine (js/world3d/reise/engine.js).

   app.js (A.showArea) baut die Spielkarten wie immer; diese Datei hängt
   dieselben Knöpfe als Schilder über die Stationen – Vorschau (1. Tippen nennt
   das Spiel, 2. startet), ✨ 👑 🌱 und Stufenpunkte bleiben, wie sie sind.
   Ohne 3D (aus, kein WebGL, Fehler, hängendes Laden) wandern die Karten
   zurück ins Raster: stiller Rückfall ohne zweite Ansage.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT) return;
  const U = LT.util;
  const el = U.el;

  /** Landschaft je Insel (js/world3d/reise/themen/<name>.js). Ohne Eintrag: Kartenraster. */
  const THEMA = {
    zahlen: 'hof', sprache: 'wald', formen: 'garten', denken: 'schloss', welt: 'meer', werkstatt: 'fest', wissen: 'weltall',
    mathe1: 'markt', deutsch1: 'buecherei', sach1: 'ausflug',
    mathe4: 'berge', tueftler: 'labor', deutsch4: 'schloss', sach4: 'ausflug', englisch4: 'eis', mathe5: 'weltall',
    deutsch5: 'buecherei', englisch5: 'garten',
  };
  /** Flos Station je Insel (nur für diese Sitzung): das zuletzt angetippte bzw. gespielte Spiel */
  const zuletzt = {};
  window.addEventListener('lt:kind', () => Object.keys(zuletzt).forEach((k) => { delete zuletzt[k]; }));
  const W3 = () => LT.w3d;

  /* Geht der WebGL-Kontext der offenen Insel verloren und kommt nicht gleich wieder, stünde die
     Landschaft still und die Spiele außerhalb des Bildes wären nicht erreichbar: dann Karten. */
  const KONTEXT_FRIST = 1500; // ms
  let offeneInsel = null, lauscht = null;
  function wache(rueckfall) {
    const leinwand = W3().renderer && W3().renderer.domElement;
    if (!leinwand) return;
    offeneInsel = rueckfall;
    const verloren = () => {
      const zurueck = offeneInsel;
      const pruefe = () => {
        if (!W3().lost || !zurueck) return;
        // im Hintergrund nicht umschalten: Beim Zurückkommen ist der Kontext meist wieder da
        if (document.hidden) document.addEventListener('visibilitychange', () => setTimeout(pruefe, KONTEXT_FRIST), { once: true });
        else zurueck();
      };
      setTimeout(pruefe, KONTEXT_FRIST);
    };
    if (lauscht !== leinwand) {
      lauscht = leinwand;
      leinwand.addEventListener('webglcontextlost', verloren);
    }
    if (W3().lost) verloren();
  }

  const buehne = (areaId) => {
    const R3 = LT.w3d && LT.w3d.reise;
    return R3 && R3.moeglich() && THEMA[areaId] && R3.hat(THEMA[areaId]) ? R3 : null;
  };

  const pfeil = (dreh) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5 18.5 12 8 19.5Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round" transform="rotate(${dreh} 12 12)"/></svg>`;

  /**
   * opts: { area (Insel), screen, content, grid (mit den Karten), spiele: [{ game, rec }] in
   *         Kartenreihenfolge, frisch: [Spiel-Ids, gerade freigeschaltet], vonKarte: kommt von
   *         der Weltkarte, bereit(): Bild steht (3D oder Raster) }
   * → true: 3D läuft an; false: Raster zeigen.
   */
  function zeige(opts) {
    const { area: a, screen, content, grid, spiele } = opts;
    const R3 = buehne(a.id);
    if (!R3 || !spiele.length) return false;

    const karten = spiele.map((x, i) => grid.children[i]);
    const flaeche = el('div.reise3d-feld', { 'aria-hidden': 'true' });
    const laden = el('div.reise3d-laden', { 'aria-hidden': 'true' }, U.emoji(a.icon, 'reise3d-laden-icon'), el('span.reise3d-punkte', el('i'), el('i'), el('i')));
    const ort = el('div.insel3d-schilder');
    const huellen = karten.map((karte, i) => {
      const h = el('div.insel3d-schild.reise3d-weg', { data: { game: spiele[i].game.id }, style: { '--area': a.color, '--area-soft': a.soft } }, karte);
      // nach dem Klick auf die Karte (sie nennt bzw. startet das Spiel): Flo läuft los, die
      // Kamera bleibt stehen – das zweite Tippen auf dieselbe Stelle startet
      h.addEventListener('click', () => { zuletzt[a.id] = spiele[i].game.id; R3.geheZu(i, { halten: true }); });
      return ort.appendChild(h);
    });
    // Fäden vom Schild zum Gegenstand, wenn das Schild ausweichen musste (hinter allen Schildern)
    const faeden = spiele.map(() => ort.appendChild(el('i.insel3d-faden', { 'aria-hidden': 'true', hidden: true, style: { '--area': a.color } })));
    const zurueck = el('button.reise3d-zurueck', { type: 'button', 'aria-label': 'Zurück zu Flo', title: 'Zurück zu Flo', hidden: true },
      el('span.reise3d-gesicht', { html: LT.ui.floSVG() }), el('span.reise3d-pfeil', { 'aria-hidden': 'true' }, '↩'));

    // große Pfeile: Flo läuft eine Station zurück bzw. weiter (für alle, die noch nicht wischen)
    const schritt = (d) => {
      const i = R3.fokus() + d;
      if (i < 0 || i >= spiele.length) return;
      LT.sfx.play('click');
      LT.ui.disarm();
      LT.ui.clearPoint();
      R3.geheZu(i);
    };
    const knopf = (cls, name, dreh, d) => el('button.insel3d-pfeil.' + cls, { type: 'button', 'aria-label': name, title: name, html: pfeil(dreh), on: { click: () => schritt(d) } });
    const vorher = knopf('is-zurueck', 'Vorige Station', 180, -1);
    const weiter = knopf('is-weiter', 'Nächste Station', 0, 1);
    const pfeile = el('div.insel3d-pfeile', vorher, weiter);
    if (spiele.length < 2) pfeile.hidden = true;
    // Punkte unten: so viele Spiele gibt es, und dort sind wir
    const punkte = el('div.insel3d-punkte', { 'aria-hidden': 'true' }, spiele.map(() => el('i')));
    if (spiele.length < 2) punkte.hidden = true;
    let stand = -2;
    const stellePfeile = () => {
      const i = R3.fokus();
      if (i === stand) return;
      stand = i;
      [...punkte.children].forEach((p, n) => p.classList.toggle('on', n === i));
      [[vorher, i <= 0], [weiter, i >= spiele.length - 1]].forEach(([b, aus]) => {
        b.classList.toggle('is-aus', aus);
        b.setAttribute('aria-disabled', aus ? 'true' : 'false');
      });
    };

    const hero = content.querySelector('.area-hero');
    screen.classList.add('insel3d', 'reise3d-warten');
    if (hero) hero.remove();
    grid.remove();
    screen.append(flaeche, ort, laden, punkte, pfeile, zurueck);
    LT.ui.setMascot({ hidden: true });

    const rueckfall = () => {
      if (!screen.isConnected || !screen.classList.contains('insel3d')) return;
      R3.pause();
      screen.classList.remove('insel3d', 'reise3d-warten');
      karten.forEach((k) => grid.appendChild(k));
      [flaeche, ort, laden, punkte, pfeile, zurueck].forEach((n) => n.remove());
      if (hero) content.insertBefore(hero, content.firstChild);
      content.appendChild(grid);
      LT.ui.setMascot({ big: false });
      opts.bereit(false);
    };

    // Flos Station: neu freigeschaltet, sonst zuletzt angetippt, sonst das erste ungespielte
    const stelle = (id) => spiele.findIndex((x) => x.game.id === id);
    const alt = stelle(zuletzt[a.id]);
    const neu = opts.frisch.length ? stelle(opts.frisch[0]) : -1;
    const offen = spiele.findIndex((x) => !x.rec || !x.rec.rounds);
    const ziel = neu >= 0 ? neu : alt >= 0 ? alt : Math.max(0, offen);
    // Er läuft hin: zum neuen Spiel vom letzten aus, beim Besuch von der Weltkarte ein Stück Weg
    const von = neu >= 0 && alt >= 0 && alt !== neu ? alt : opts.vonKarte ? ziel - 1 : null;

    // „Bild steht“ erst, wenn Flo angekommen ist: Vorher ist das Schild am Ziel noch nicht zu
    // sehen, und der Finger (👆 auf das neue Spiel) zeigte ins Leere
    const laeuftHin = von != null && !W3().reducedMotion;
    let gemeldet = false;
    const melde = () => {
      if (gemeldet || !screen.isConnected || !screen.classList.contains('insel3d')) return;
      gemeldet = true;
      opts.bereit(true);
    };

    const kopfUnten = () => {
      const buch = content.querySelector('.area-book-row');
      const k = buch || screen.querySelector('.topbar');
      return k ? k.getBoundingClientRect().bottom : 0;
    };
    R3.oeffne({
      kapitel: {
        id: 'insel-' + a.id,
        thema: THEMA[a.id],
        insel: true,
        color: a.color,
        stations: spiele.map(({ game: g, rec }) => ({
          key: g.id, game: g.id, kind: 'spiel', level: rec ? rec.level : 1, state: rec && rec.mastered ? 'done' : 'open',
          def: { title: g.title, icon: g.icon, area: a.id },
        })),
      },
      schilder: huellen,
      faeden,
      flaeche,
      zurueck,
      ziel,
      von,
      hud: kopfUnten,
      // Knöpfe und Punkte am unteren Rand: kein Schild darf darunter liegen
      sperr: () => [pfeile.hidden ? null : vorher, pfeile.hidden ? null : weiter, punkte.hidden ? null : punkte, zurueck.hidden ? null : zurueck].filter(Boolean).map((k) => k.getBoundingClientRect()),
      bild: stellePfeile,
      tippStation: (i) => karten[i].click(),
      tippFlo: () => { if (LT.ui.onMascotTap) LT.speech.forced(() => LT.ui.onMascotTap()); },
      erstesBild: () => { screen.classList.remove('reise3d-warten'); if (!laeuftHin) melde(); },
      angekommen: () => melde(),
      fehler: rueckfall,
    }).then((ok) => { if (!ok) rueckfall(); else wache(rueckfall); });
    return true;
  }

  LT.insel3d = {
    THEMA,
    zeige,
    /** Spiel von der Insel gestartet: dort steht Flo beim Zurückkommen */
    merke(areaId, gameId) { zuletzt[areaId] = gameId; },
  };
})();
