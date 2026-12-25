/* ==========================================================================
   LT.stages – die Lernstufen: Rang, Jahrgang, Vergleiche und Speicherform.

   Stufen (aufsteigend): vorschule, klasse1, klasse4, klasse5, klasse6, klasse7.
   Wählbar in der Oberfläche sind die ersten vier (SELECTABLE, bis Klasse 5); Klasse 6 und 7 kennt die App schon (Filter,
   Freischaltung, Zusammenführen zweier Geräte), damit ein Gerät einen solchen Stand lesen kann, bevor er angeboten wird.

   Speicherform in profile.settings (wichtig für Geräte mit älterem App-Stand):
     Vorschule, Klasse 1, Klasse 4:  stage = die Stufe,  jahrgang = '' oder gar nicht vorhanden
     Klasse 5 bis 7:                 stage = 'klasse4',  jahrgang = 'klasse5' | 'klasse6' | 'klasse7'
   Eine ältere App kennt 'klasse5' nicht und würde das Kind wie ein Vorschulkind behandeln (Kita-Inseln, ein Sticker je
   4 Sterne aus dem kleinen Katalog – nicht umkehrbar). Mit stage = 'klasse4' verhält sie sich wie für Klasse 4 und
   behält den ihr unbekannten Schlüssel jahrgang beim Speichern und Zusammenführen. Ein roher Wert stage = 'klasse5' wird
   ebenso gelesen. jahrgang gilt nur zusammen mit stage = 'klasse4': wer danach Klasse 1 wählt, ist in Klasse 1.
   Geschrieben wird immer über encode() (LT.progress.setSetting('stage', …) tut das selbst).

   Dieses Modul läuft auch in Node (Tests): module.exports.
   ========================================================================== */
(function (root) {
  'use strict';

  const RANK = { vorschule: 0, klasse1: 1, klasse4: 2, klasse5: 3, klasse6: 4, klasse7: 5 };
  const GRADE = { vorschule: 0, klasse1: 1, klasse4: 4, klasse5: 5, klasse6: 6, klasse7: 7 };
  const LABEL = { vorschule: 'Vorschule', klasse1: 'Klasse 1', klasse4: 'Klasse 4', klasse5: 'Klasse 5', klasse6: 'Klasse 6', klasse7: 'Klasse 7' };
  const IDS = Object.keys(RANK);
  /** Stufen mit eigenem Schlüssel jahrgang (siehe Kopf). */
  const HIGH = ['klasse5', 'klasse6', 'klasse7'];

  const known = (stage) => typeof stage === 'string' && Object.prototype.hasOwnProperty.call(RANK, stage);

  const S = {
    RANK,
    IDS,
    LABEL,
    /** In der Oberfläche wählbare Stufen. */
    SELECTABLE: ['vorschule', 'klasse1', 'klasse4', 'klasse5'],
    known,
    /** Rang 0 bis 5; unbekannte Werte zählen als Vorschule. */
    rank: (stage) => (known(stage) ? RANK[stage] : 0),
    /** Klassenstufe 0 (Vorschule), 1, 4, 5, 6 oder 7. */
    grade: (stage) => (known(stage) ? GRADE[stage] : 0),
    /** Liegt die Stufe bei min oder darüber? */
    atLeast: (stage, min) => S.rank(stage) >= S.rank(min),
    /** Alle Stufen ab min (für Filterlisten „stages“). */
    from: (min) => IDS.slice(S.rank(min)),
    /** Die nächstniedrigere Stufe (unter vorschule gibt es keine: vorschule). */
    below: (stage) => IDS[Math.max(0, S.rank(stage) - 1)],
    /** Geltende Stufe aus profile.settings. */
    of(settings) {
      const s = settings || {};
      if (s.stage === 'klasse4' && HIGH.indexOf(s.jahrgang) >= 0) return s.jahrgang;
      return known(s.stage) ? s.stage : 'vorschule';
    },
    /** Speicherform einer gewählten Stufe: { stage, jahrgang }. */
    encode: (stage) => (HIGH.indexOf(stage) >= 0 ? { stage: 'klasse4', jahrgang: stage } : { stage, jahrgang: '' }),
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  if (root) {
    root.LT = root.LT || {};
    root.LT.stages = S;
  }
})(typeof window !== 'undefined' ? window : null);
