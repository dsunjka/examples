/* ==========================================================================
   Gespeicherte Fehlaufgaben früherer Fassungen (Klasse 4, Deutsch): deutsch4-altstaende.json enthält je Zeile
   [Modul in LT.k4, Fertigkeit, Art, Parameter p, richtige Antwort], erzeugt mit dem Stand vor den altersgemäßen Inhalten.
   Jede muss sich weiter aufbauen lassen und dieselbe Antwort haben, auch wenn die Art nicht mehr gezogen wird. Die Datei nicht neu erzeugen.
   ========================================================================== */
const ROWS = require('./deutsch4-altstaende.json');
exports.check = async (page, modul) => {
  const rows = ROWS.filter((r) => r[0] === modul);
  const bad = await page.evaluate((list) => list.map(([m, id, k, p, a]) => {
    try {
      const t = LT.k4[m].build(id, k, p);
      return JSON.stringify(t.a) === JSON.stringify(a) && (!Array.isArray(t.opts) || typeof a !== 'string' || t.opts.includes(a)) ? null : `${id}/${k} ${JSON.stringify(p)}: ${JSON.stringify(t.a)} statt ${JSON.stringify(a)}`;
    } catch (e) { return `${id}/${k} ${JSON.stringify(p)}: ${e.message}`; }
  }).filter(Boolean), rows);
  return { n: rows.length, bad };
};
