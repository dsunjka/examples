/* Eine lange Prüfdatei in mehrere Jobs teilen, ohne sie umzubauen: Die Abschnitte bleiben, wo sie sind, und jeder Job führt nur seine aus.

     const TEILE = { logik: [1, 2, 3], layout: ['Layout'] };
     module.exports = (teil) => async (env) => { const gehoert = teile(TEILE, teil); … if (gehoert(n)) await … };

   n ist die Nummer oder der Name des Abschnitts; „Layout 375×667“ gehört zu „Layout“ (erstes Wort genügt). Ein Abschnitt, der in keinem
   Teil steht, ist ein Fehler: So geht beim Teilen oder beim Ergänzen nichts verloren. */
module.exports = function teile(TEILE, teil) {
  if (!TEILE[teil]) throw new Error('unbekannter Teil ' + teil);
  const wo = new Map();
  for (const [t, liste] of Object.entries(TEILE)) for (const n of liste) { if (wo.has(String(n))) throw new Error(`Abschnitt ${n} steht in ${wo.get(String(n))} und ${t}`); wo.set(String(n), t); }
  return (n) => {
    const k = String(n), t = wo.has(k) ? wo.get(k) : wo.get(k.split(' ')[0]);
    if (!t) throw new Error(`Abschnitt „${k}“ gehört zu keinem Teil (TEILE am Dateianfang ergänzen)`);
    return t === teil;
  };
};
