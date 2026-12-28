/* Eine Station einmal spielen, an jeder Stelle alle Bildschirmgrößen messen (statt je Größe einmal ganz durchspielen).
   naechste() dreht die Größe weiter, in der die nächste Aufgabe aufgebaut wird: So wird jede Größe auch frisch aufgebaut geprüft
   und nicht nur nach dem Umstellen. bad sammelt Funde mit der Größe; Abbrüche ohne Größe zählen für alle. */
module.exports = function groessen(page, views) {
  const bad = [];
  let n = 0, jetzt = 0;
  // Schatten und Verläufe ändern keine Maße, das Malen kostet ohne Grafikkarte aber die Hälfte der Rechenzeit
  const schlicht = page.addStyleTag({ content: '*,*::before,*::after{box-shadow:none!important;text-shadow:none!important;background-image:none!important;filter:none!important;backdrop-filter:none!important}' });
  const stelle = async (i) => {
    await schlicht;
    if (i === jetzt) return;
    jetzt = i;
    await page.setViewportSize(views[i][1]);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  };
  return {
    bad,
    naechste: () => stelle(n++ % views.length),
    /** quelle: Ausdruck, der im Browser läuft und eine Liste von Funden liefert; LABEL wird durch die Bezeichnung ersetzt */
    async jede(label, quelle) {
      const anfang = jetzt;
      const code = quelle.replace('LABEL', JSON.stringify(label));
      for (let k = 0; k < views.length; k++) {
        const i = (anfang + k) % views.length;
        await stelle(i);
        (await page.evaluate(code)).forEach((m) => bad.push(views[i][0] + ' ' + m));
      }
      await stelle(anfang);
    },
    /** Ergebnis je Größe */
    ergebnis(melde) {
      const namen = views.map((v) => v[0] + ' ');
      const alle = bad.filter((b) => !namen.some((x) => b.startsWith(x)));
      views.forEach((v, i) => melde(v[0], alle.concat(bad.filter((b) => b.startsWith(namen[i])))));
    },
  };
};
