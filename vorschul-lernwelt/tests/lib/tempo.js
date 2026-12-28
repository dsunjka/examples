/* Zeitraffer für die Tests: Alle Wartezeiten der App (setTimeout, setInterval, Uhr, CSS-Animationen) und der Prüfungen
   (page.waitForTimeout) laufen um den Faktor k schneller. Reihenfolge und Verhältnis der Zeiten bleiben gleich, nur das Warten
   wird kürzer. Prüfungen, die echte Zeit brauchen, tragen am Job tempo: 1 (checks.js).
   window.__ruhe() (auch ohne Zeitraffer da) wartet, bis alle Einblendungen fertig sind: Vor dem Messen besser als eine feste Pause, denn auf
   einem ausgelasteten Rechner beginnt eine Animation erst mit dem nächsten Bild und ist nach der Pause vielleicht noch unterwegs. */
function inPage([k, E]) {
  if (window.__tempo) return;
  window.__tempo = k;
  const W = window, st = W.setTimeout.bind(W), si = W.setInterval.bind(W), raf = W.requestAnimationFrame.bind(W);
  const perf = W.performance, pn = perf.now.bind(perf), p0 = pn();
  // Datum: ab E (Beginn der Prüfung) schneller, für alle Seiten der Prüfung gleich. So läuft die Uhr auch beim Neuladen und von Gerät A zu Gerät B nie rückwärts
  const D0 = Date, d0 = E + (D0.now() - E) * k;
  const now = () => p0 + (pn() - p0) * k;
  const wall = () => Math.round(d0 + (pn() - p0) * k);
  W.setTimeout = (f, ms, ...a) => st(f, (Number(ms) || 0) / k, ...a);
  W.setInterval = (f, ms, ...a) => si(f, Math.max(4, (Number(ms) || 0) / k), ...a);
  // Bilder im selben Takt schneller: 60 je Sekunde App-Zeit (echte Bilder kämen für die geraffte Uhr zu selten); versteckte Seiten pausieren wie sonst
  const caf = W.cancelAnimationFrame.bind(W), ct = W.clearTimeout.bind(W), laufend = new Map();
  let nr = 1e6;
  W.requestAnimationFrame = (f) => { const id = ++nr; laufend.set(id, st(() => { laufend.delete(id); if (document.hidden) raf(() => f(now())); else f(now()); }, 16.7 / k)); return id; };
  W.cancelAnimationFrame = (id) => { if (laufend.has(id)) { ct(laufend.get(id)); laufend.delete(id); } else caf(id); };
  Object.defineProperty(perf, 'now', { configurable: true, writable: true, value: now });
  class TDate extends D0 { constructor(...a) { if (a.length) super(...a); else super(wall()); } static now() { return wall(); } }
  W.Date = new Proxy(TDate, { apply: () => new TDate().toString() });
  // Endlose Zier-Animationen (Startknopf leuchtet, Flo wippt) anhalten: Ohne Grafikkarte kosten sie dauernd einen ganzen Prozessorkern
  document.addEventListener('animationstart', (e) => {
    if (!e.target.getAnimations) return;
    e.target.getAnimations({ subtree: true }).forEach((a) => { if (a.effect && a.effect.getTiming().iterations === Infinity) a.pause(); });
  }, true);
  const ts = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp').get;
  Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get() { return p0 + (ts.call(this) - p0) * k; } });
}
/** Läuft in jeder Seite: warten, bis keine endliche Animation und keine Blende mehr läuft (höchstens etwa 6 s App-Zeit). */
function ruhe() {
  if (window.__ruhe) return;
  window.__ruhe = async () => {
    for (let i = 0; i < 20; i++) {
      const l = document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime < 1e5);
      if (!l.length) return true;
      await Promise.race([Promise.all(l.map((a) => a.finished.catch(() => null))), new Promise((r) => setTimeout(r, 300))]);
    }
    return false;
  };
}
/** Läuft vor jeder Seite: nichts malen. Ohne Grafikkarte kostet das Malen ein Drittel bis die Hälfte der Rechenzeit, und keine Prüfung sieht hin.
    Durchsichtig ist nur die Wurzel: Maße, Klickbarkeit, Animationen, Zeichenflächen (Canvas) und die berechneten Stile aller anderen Elemente bleiben.
    Nur wer die Deckkraft bis hinauf zu <html> verrechnet, muss <html> auslassen (tests/suites/schrift.js); Jobs mit Bildschirmfotos tragen malen: true. */
function unsichtbar() {
  const s = new CSSStyleSheet();
  s.replaceSync('html{opacity:0!important}');
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
}
module.exports = {
  inPage,
  unsichtbar,
  async context(ctx, k, beginn = Date.now()) {
    await ctx.addInitScript(ruhe);
    if (!(k > 1)) return ctx;
    await ctx.addInitScript(inPage, [k, beginn]);
    const np = ctx.newPage.bind(ctx);
    ctx.newPage = async (...a) => {
      const page = await np(...a);
      const wt = page.waitForTimeout.bind(page);
      page.waitForTimeout = (ms) => wt(ms / k);
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Animation.enable');
      await cdp.send('Animation.setPlaybackRate', { playbackRate: k });
      return page;
    };
    return ctx;
  },
};
