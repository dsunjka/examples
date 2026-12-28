/* Zeitraffer für die Tests: Alle Wartezeiten der App (setTimeout, setInterval, Uhr, CSS-Animationen) und der Prüfungen
   (page.waitForTimeout) laufen um den Faktor k schneller. Reihenfolge und Verhältnis der Zeiten bleiben gleich, nur das Warten
   wird kürzer. Prüfungen, die echte Zeit brauchen, melden sich in smoke.js ab (ECHTZEIT). */
function inPage(k) {
  if (window.__tempo) return;
  window.__tempo = k;
  const W = window, st = W.setTimeout.bind(W), si = W.setInterval.bind(W), raf = W.requestAnimationFrame.bind(W);
  const perf = W.performance, pn = perf.now.bind(perf), p0 = pn();
  const D0 = Date, d0 = D0.now();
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
module.exports = {
  inPage,
  async context(ctx, k) {
    if (!(k > 1)) return ctx;
    await ctx.addInitScript(inPage, k);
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
