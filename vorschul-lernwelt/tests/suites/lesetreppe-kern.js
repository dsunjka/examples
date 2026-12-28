/* ==========================================================================
   Lese-Treppe: Eigenschaftstests der Kernlogik (js/games/lesen/treppe-kern.js, AP2) ohne Browser.
   Jobs (in checks.js eingetragen, Suite unit, Gruppe lesen-kern): haupt, startwerte1, startwerte2, nach
     haupt        10 000 zufällige Aufgaben je Stufe (Antworten, Ablenker, Anti-Raten), Sitzungsplan, Wertung je Tag und Schreiber,
                  Aufstieg, Teilung, Karteikasten-Modell, Schrift-Automatik, Simulationen (Raten, 95 %, 60 %, langsames Kind) –
                  Prüfer: tests/lib/lesetreppe-props.js (benutzt die unabhängigen Regeln aus tests/lib/lesetreppe-regeln.js).
     startwerte1, startwerte2   Zwei weitere Läufe mit anderen Startwerten und weniger Aufgaben (Konzept AP2: „bei drei verschiedenen Startwerten“).
     nach         Eigenschaften aus der Abschlussprüfung von Meilenstein 1 (tests/lib/lesetreppe-nachpruefung.js)
   Jeder Teil läuft im eigenen Prozess und wird nur neu gerechnet, wenn sich eine der gelesenen Dateien geändert hat (tests/lib/gemerkt.js).
   Aufruf: node tests/smoke.js --suite=unit --job=lesen-kern
   ========================================================================== */
const gemerkt = require('../lib/gemerkt');
const PROPS = 'tests/lib/lesetreppe-props.js';

module.exports = (teil) => async function lesenKern() {
  if (teil === 'haupt') return gemerkt(PROPS, 'run', { n: 10000, seeds: [101, 2027, 777777] });
  if (teil === 'nach') return gemerkt('tests/lib/lesetreppe-nachpruefung.js', null); // Abschlussprüfung Meilenstein 1
  // zwei weitere Startwertsätze: gleiche Eigenschaften, weniger Aufgaben (Rechenzeit)
  const seeds = { startwerte1: [7, 424242, 99], startwerte2: [31337, 5, 8675309] }[teil];
  if (!seeds) return [];
  const r = await gemerkt(PROPS, 'run', { n: 2500, seeds, kurz: true });
  const bad = r.filter((x) => !x.ok);
  return [{ name: `Lese-Treppe Kern: alle ${r.length} Eigenschaften auch mit Startwerten ${seeds.join(', ')}`, ok: !!r.length && !bad.length, gemerkt: r[0] && r[0].gemerkt, reason: bad.slice(0, 3).map((x) => x.name + ': ' + x.reason).join(' | ') }];
};
