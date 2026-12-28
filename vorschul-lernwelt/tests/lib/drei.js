'use strict';
/* 3D-Welt in den Tests: SwiftShader rechnet jeden Bildpunkt und übersetzt jeden Shader auf dem Prozessor. Deshalb
     - wird mit weniger Bildpunkten gezeichnet (Fenstergröße, Schilder, Draw-Calls und Dreiecke bleiben gleich; ein Bild der Weltkarte kostet
       ein Sechstel). Die volle Auflösung prüft die Prüfung 3d (Bildinhalt der Weltkarte) selbst: __grob(LT.w3d.stats.dpr);
     - behält der Renderer übersetzte Shader, wenn eine Szene entsorgt wird. Jede Fassung wird weiter einmal echt übersetzt, nur nicht bei
       jeder Insel von vorn. Geometrien und Texturen werden wie im Betrieb freigegeben (das prüfen die Speicherprüfungen);
     - werden Bilder ausgelassen, die niemand ansieht: Kamera, Flo und Schilder bewegen sich in jedem Bild wie immer, gezeichnet werden aber nur die
       ersten drei Bilder einer Szene und nach jedem einfrieren(), alles bis zum ersten Bild einer Insel, neue Schatten, Zwischenbilder und sonst
       jedes fünfzehnte. __sparsam(false) zeichnet wieder jedes (Bildzeit, Schatten);
     - zeichnen Prüfungen, denen es um Schilder, Knöpfe, Speicher oder den Rückfall geht, die Welt gar nicht: blind(page) vor dem Laden lässt nur die
       Zeichenbefehle weg (vier Fünftel des Starts), Aufbau, Shader-Übersetzung, Texturen, Geometrien und Zählung laufen wie immer. sehend(page)
       schaltet sie ein, sobald es auf das Bild ankommt, sehend(page, false) wieder aus. Den Start der Welt mit echtem Bild prüfen 3d, reise3d-kapitel und reise3d-schatten. */
const DICHTE = 0.3;
/** Vor page.goto: die Leinwände der Welt (Welt, Flo, Effekte) zeichnen nichts, bis sehend(page) kommt */
exports.blind = (page) => page.addInitScript(() => {
  window.__blind = true;
  const P = WebGL2RenderingContext.prototype, welt = new WeakMap();
  const zu = (gl) => {
    if (!window.__blind) return false;
    if (!welt.has(gl)) welt.set(gl, gl.canvas.id === 'w3d-bg' || /w3d-layer/.test(gl.canvas.className));
    return welt.get(gl);
  };
  ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'].forEach((f) => { const echt = P[f]; P[f] = function (...a) { if (!zu(this)) echt.apply(this, a); }; });
  // Die App sieht nach, ob ihr erstes Bild leer geblieben ist: blind gilt es als gezeichnet
  const lies = P.readPixels;
  P.readPixels = function (...a) { if (zu(this) && this.getParameter(this.FRAMEBUFFER_BINDING) === null && a[6]) a[6].fill(255); else lies.apply(this, a); };
});
exports.sehend = (page, an = true) => page.evaluate((an) => { window.__blind = !an; }, an);
/** 3D-Welt starten und danach grob und sparsam zeichnen; liefert das Ergebnis von W.start() */
exports.start = (page, dichte = DICHTE) => page.evaluate(async (d) => {
  const an = await LT.w3d.start();
  if (!an) return an;
  const r = LT.w3d.renderer, liste = r.info.programs;
  if (!r.__dichte) {
    const setze = r.__dichte = r.setPixelRatio.bind(r), push = liste.push.bind(liste);
    // Ausgelassene Bilder rechnen nur die Lage aller Teile und behalten die Zählung des letzten gezeichneten
    const male = r.render.bind(r), zahl = r.info.render;
    let sparsam = true, warten = false, szene = null, n = 0, stand = null;
    window.__sparsam = (an) => { sparsam = an; n = 0; };
    // Beim Öffnen einer Insel oder Reise prüft die App ihr erstes Bild: bis dahin alles zeichnen
    const R = LT.w3d.reise, oeffne = R.oeffne, einfrieren = R.einfrieren;
    R.einfrieren = function (...a) { n = 0; return einfrieren.apply(this, a); };
    R.oeffne = function (o) { warten = true; return oeffne.call(this, Object.assign({}, o, { erstesBild() { warten = false; n = 0; if (o.erstesBild) o.erstesBild(); } })); };
    r.render = (s, k) => {
      if (s !== szene) { szene = s; n = 0; }
      if (sparsam && !warten && !r.shadowMap.needsUpdate && !r.getRenderTarget() && n++ > 2 && n % 15 !== 0) {
        if (s.matrixWorldAutoUpdate) s.updateMatrixWorld();
        if (!k.parent && k.matrixWorldAutoUpdate) k.updateMatrixWorld();
        Object.assign(zahl, stand);
        return;
      }
      male(s, k);
      stand = { calls: zahl.calls, triangles: zahl.triangles };
    };
    // Eigene Shader (ShaderMaterial) bekommen nach dem Entsorgen neue Nummern und würden trotzdem neu übersetzt: Der erste Stoff je Quelltext bleibt
    const quellen = new Set(), weg = LT.w3d.THREE.Material.prototype.dispose;
    LT.w3d.THREE.Material.prototype.dispose = function () {
      if (this.isShaderMaterial) { const q = this.vertexShader + this.fragmentShader; if (!quellen.has(q)) { quellen.add(q); return; } }
      weg.call(this);
    };
    window.__grob = (x) => { r.setPixelRatio = () => setze(x); setze(x); };
    liste.forEach((p) => { p.usedTimes++; });
    liste.push = (...neu) => { neu.forEach((p) => { p.usedTimes++; }); return push(...neu); };
  }
  window.__grob(d);
  return an;
}, dichte);
