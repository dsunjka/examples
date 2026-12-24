/* ==========================================================================
   LT.schrift – welche Schrift sieht das Kind?

   Vorschule und Klasse 1 (LT.progress.stageRank() < 2): AUSSCHLIESSLICH Großbuchstaben
   in Druckschrift – auf jedem Bildschirm, in jedem Spiel, Dialog und 3D-Schild.
   Ab Klasse 4 bleibt die übliche Schreibweise. Der Elternbereich (für Erwachsene,
   samt seinen Dialogen) bleibt immer normal geschrieben.

   - HTML und SVG: Klasse 'schrift-gross' auf <body>, Regeln in css/schrift.css.
   - Canvas (3D-Schilder, Würfel, Bilder): reagiert nicht auf CSS, deshalb schreibt
     dieser Helfer fillText/strokeText/measureText an EINER Stelle groß.
   - Spiele, deren Aufgabe von Kleinbuchstaben lebt, fragen LT.schrift.nurGross()
     und bauen die Aufgabe auf Großbuchstaben um (nicht nur anders anzeigen).

   Die Sprachausgabe ist davon unberührt: gesprochen wird der unveränderte Text
   (die Aufnahmen werden ohne Rücksicht auf Groß/klein gefunden).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const S = (LT.schrift = {});

  /** Sieht das Kind dieser Lernstufe (ohne Angabe: die aktuelle) nur Großbuchstaben? */
  S.nurGross = (stage) => LT.progress.stageRank(stage) < 2;
  /**
   * Schrift-Einstellung der Lese-Treppe (settings.lesenSchrift), so wie sie wirkt: Vorschule und
   * Klasse 1 sehen immer nur Großbuchstaben, auch wenn früher „automatisch“ gewählt wurde.
   */
  S.lesen = (einstellung) => (S.nurGross() ? 'gross' : einstellung);
  /** Wie CSS text-transform: uppercase (ß wird SS). */
  S.gross = (text) => String(text == null ? '' : text).toLocaleUpperCase('de-DE');

  // Canvas: Stand beim letzten apply() (beim Start vor dem Bau der 3D-Welt, danach bei jeder Einstellung).
  // Vorher gilt die vorsichtige Vorgabe „groß“. Ein Wechsel von/zu Klasse 4 lädt die 3D-Welt ohnehin neu.
  let canvasGross = true;
  S.apply = () => {
    canvasGross = S.nurGross();
    document.body.classList.toggle('schrift-gross', canvasGross);
  };

  /**
   * Bildschirme, die sich alle Kinder des Geräts teilen (Titelbild, „Wer spielt?“): groß, sobald
   * auch nur eines der Kinder noch in Vorschule oder Klasse 1 ist – auch wenn gerade das
   * Profil eines älteren Geschwisters geladen ist.
   */
  S.geteilt = function (screen) {
    let klein = false;
    try {
      const Pr = LT.profiles;
      klein = !!Pr && Pr.shown().some((e) => {
        const p = e.id === LT.store.profile() ? LT.progress.profile : LT.store.getFor(e.id, 'profile', null);
        return !!(p && p.settings) && S.nurGross(p.settings.stage);
      });
    } catch (e) { klein = false; }
    if (screen) screen.classList.toggle('schrift-kind', klein);
    return klein;
  };

  const C = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
  if (C && !C.ltSchrift) {
    C.ltSchrift = true;
    ['fillText', 'strokeText', 'measureText'].forEach((name) => {
      const original = C[name];
      C[name] = function (text, ...rest) {
        return original.call(this, canvasGross ? S.gross(text) : text, ...rest);
      };
    });
  }
})();
