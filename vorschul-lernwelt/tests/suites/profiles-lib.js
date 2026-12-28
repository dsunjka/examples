/* Gemeinsame Helfer der Prüfungen zu mehreren Kinderprofilen (profiles, profiles-ui, profiles-cloud). */
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 300) });

/** Läuft vor der App: legt (einmal je Tab) lokale Schlüssel an (physische Namen, JSON) und markiert „Wer spielt?“ als erledigt. */
function seedScript(o) {
  try {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    for (const k of Object.keys(o.local || {})) localStorage.setItem('lernwelt-test.' + k, JSON.stringify(o.local[k]));
    if (o.picked) sessionStorage.setItem('lt-picked', '1');
  } catch (e) { /* egal */ }
}

const kid = (stars, extra = {}) => Object.assign({
  version: 1, name: '', createdAt: 1, stars, stickers: [], bonusStickers: 0, freshStickers: [], daily: {}, adventure: null,
  games: stars ? { zaehlen: { level: 2, rounds: 3, tasks: 9, firstTry: 5, wrong: 1, maxLevelReached: 2, lastPlayed: 1, history: [], seconds: 5 } } : {},
  savedAt: 1000 + stars,
}, extra);
const entry = (id, name, avatar, created, u) => ({ id, name, avatar, created, u: u == null ? created : u });
const registry = (list, tombs = {}) => ({ v: 1, list, tombs, purged: {}, cpurged: {}, savedAt: 1 });

/** Seite öffnen. o.local (physische Schlüssel), o.picked, o.query, o.viewport. 3D-Seiten (&3d=1) starten blind (tests/lib/drei.js), bis sehend(page) kommt. */
async function open(env, o = {}) {
  const ctx = await env.newContext(o.viewport ? { viewport: o.viewport } : {});
  const page = await ctx.newPage();
  env.watch(page);
  await page.addInitScript(seedScript, o);
  if (/3d=1/.test(o.query || '')) await require('../lib/drei').blind(page);
  await page.goto(env.url('/index.html?test' + (o.query || '')));
  await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
  return page;
}
/** Alle lokalen Schlüssel (physisch, ohne Präfix) → Rohtext. */
const dump = (page) => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.indexOf('lernwelt-test.') === 0) o[k.slice(14)] = localStorage.getItem(k); } delete o.__saved; return o; });
/** Neu laden und auf die App warten. */
async function reload(page) {
  await page.reload();
  await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
}
/** Aktion, die neu lädt (z. B. switchTo), ausführen und auf die neu geladene App warten. */
async function viaReload(page, fn, arg) {
  await page.evaluate(() => { window.__before = 1; window.addEventListener('lt:kind', () => { window.__before = 0; }, { once: true }); /* Wechsel ohne Neuladen */ });
  await page.evaluate(fn, arg).catch(() => {});
  await page.waitForFunction(() => !window.__before && window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length, null, { timeout: 8000 });
}

module.exports = { res, seedScript, kid, entry, registry, open, dump, reload, viaReload };
