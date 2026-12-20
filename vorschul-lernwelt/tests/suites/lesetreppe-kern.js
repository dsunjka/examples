/* ==========================================================================
   Lese-Treppe: Eigenschaftstests der Kernlogik (js/games/lesen/treppe-kern.js, AP2) ohne Browser.
   Job (in checks.js eingetragen, Suite unit):
     lesen-kern   10 000 zufällige Aufgaben je Stufe (Antworten, Ablenker, Anti-Raten), Sitzungsplan, Wertung je Tag und Schreiber,
                  Aufstieg, Teilung, Karteikasten-Modell, Schrift-Automatik, Simulationen (Raten, 95 %, 60 %, langsames Kind) –
                  Prüfer: tests/lib/lesetreppe-props.js (benutzt die unabhängigen Regeln aus tests/lib/lesetreppe-regeln.js).
                  Zwei weitere Läufe mit anderen Startwerten und weniger Aufgaben (Konzept AP2: „bei drei verschiedenen Startwerten“).
   Aufruf: node tests/smoke.js --suite=unit --job=lesen-kern
   ========================================================================== */
const props = require('../lib/lesetreppe-props');

module.exports = async function lesenKern() {
  const out = [];
  const lauf = (name, r) => r.forEach((x) => out.push({ name: x.name + (name ? ' [' + name + ']' : ''), ok: x.ok, reason: x.reason }));
  lauf('', props.run({ n: 10000, seeds: [101, 2027, 777777] }));
  // zwei weitere Startwertsätze: gleiche Eigenschaften, weniger Aufgaben (Rechenzeit)
  const zus = [[7, 424242, 99], [31337, 5, 8675309]].map((seeds, i) => props.run({ n: 2500, seeds, kurz: true }));
  zus.forEach((r, i) => {
    const bad = r.filter((x) => !x.ok);
    out.push({ name: `Lese-Treppe Kern: alle ${r.length} Eigenschaften auch mit Startwerten ${i === 0 ? '7, 424242, 99' : '31337, 5, 8675309'}`, ok: !bad.length, reason: bad.slice(0, 3).map((x) => x.name + ': ' + x.reason).join(' | ') });
  });
  require('../lib/lesetreppe-nachpruefung')().forEach((x) => out.push(x)); // Abschlussprüfung Meilenstein 1
  return out;
};
