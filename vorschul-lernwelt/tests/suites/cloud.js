/* ==========================================================================
   Konto-Sicherung (LT.cloud) mit einem Stub für window.claude (db + user), über &cloud=stub.
   Der Stub ist ein Server im Seitenspeicher (window.__srv: Pfad → Dokument) mit Protokoll aller Schreibvorgänge,
   Erkennung überlappender Schreibvorgänge je Dokument und schaltbaren Fehlern (window.__stub).
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

/** Läuft vor der App in der Seite: legt window.claude (Stub) und optional lokalen Speicher/Serverinhalt an. */
function initScript(o) {
  window.__srv = o.seed ? JSON.parse(JSON.stringify(o.seed)) : {};
  window.__log = [];
  const S = (window.__stub = Object.assign({ latency: 0, failRead: false, hangRead: false, failWrite: false, cacheOnly: false, uid: 'u1', dbNull: false, userNull: false, overlap: 0 }, o.stub || {}));
  const inflight = {};
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const snap = (path) => {
    const d = window.__srv[path];
    return { id: path.split('/').pop(), exists: d !== undefined, data: () => (d === undefined ? undefined : JSON.parse(JSON.stringify(d))), metadata: { fromCache: !!S.cacheOnly, hasPendingWrites: false } };
  };
  const readGate = async () => {
    if (S.latency) await wait(S.latency);
    if (S.hangRead) await new Promise(() => {});
    if (S.failRead) throw Object.assign(new Error('boom'), { code: 'unavailable' });
  };
  const docRef = (path) => ({
    id: path.split('/').pop(), path,
    get: async () => { window.__log.push({ op: 'get', path }); await readGate(); return snap(path); },
    set: async (data) => {
      window.__log.push({ op: 'set', path, bytes: JSON.stringify(data).length });
      if (inflight[path]) S.overlap++;
      inflight[path] = true;
      try {
        if (S.latency) await wait(S.latency);
        if (S.failWrite) throw Object.assign(new Error('nope'), { code: 'resource_exhausted' });
        window.__srv[path] = JSON.parse(JSON.stringify(data));
      } finally { inflight[path] = false; }
    },
    delete: async () => { window.__log.push({ op: 'delete', path }); delete window.__srv[path]; },
    onSnapshot: (next, err) => { let on = true; readGate().then(() => { if (on) next(snap(path)); }, (e) => { if (on && err) err(e); }); return () => { on = false; }; },
  });
  const db = {
    doc: (p) => docRef(p),
    collection: (cp) => ({
      path: cp,
      get: async () => {
        window.__log.push({ op: 'list', path: cp });
        await readGate();
        const docs = Object.keys(window.__srv).filter((k) => k.indexOf(cp + '/') === 0 && k.slice(cp.length + 1).indexOf('/') < 0).sort().map(snap);
        return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: !!S.cacheOnly } };
      },
    }),
  };
  if (!o.noClaude) {
    window.claude = {
      use: async (n) => (n === 'db' ? (S.dbNull ? null : db) : n === 'user' ? (S.userNull ? null : { id: async () => S.uid }) : null),
    };
  }
  window.LT = window.LT || {};
  window.LT.config = Object.assign({ cloud: Object.assign({ reload: false, debounceMs: 150, timeoutMs: 1200 }, o.cfg || {}) }, window.LT.config || {});
  if (o.local) {
    try { for (const k of Object.keys(o.local)) if (localStorage.getItem('lernwelt-test.' + k) === null) localStorage.setItem('lernwelt-test.' + k, JSON.stringify(o.local[k])); } catch (e) { /* egal */ }
  }
}

const profileWith = (stars, savedAt, extra = {}) => Object.assign({
  version: 1, name: '', createdAt: 1, stars, stickers: [], bonusStickers: 0, freshStickers: [], daily: {}, adventure: null,
  games: stars ? { zaehlen: { level: 2, rounds: 3, tasks: 9, firstTry: 5, wrong: 1, maxLevelReached: 2, lastPlayed: 1, history: [], seconds: 5 } } : {},
  savedAt,
}, extra);

module.exports = async function cloud(env, { boot }) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Konto-Sicherung: ' + name, ok, reason));
  const errs = [];

  /** Neue Seite mit Stub; wartet (wenn wait) bis LT.cloud einen Zustand ≠ loading hat. */
  const open = async (o = {}, query = '&cloud=stub') => {
    const ctx = await env.newContext();
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.addInitScript(initScript, o);
    await page.goto(env.url('/index.html?test' + query));
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
    if (o.wait !== false) await page.waitForFunction(() => window.LT.cloud && ['ok', 'error', 'off', 'anon', 'behind'].includes(window.LT.cloud.status().phase), null, { timeout: 8000 });
    return page;
  };
  const phase = (page) => page.evaluate(() => LT.cloud.status().phase);
  const writes = (page) => page.evaluate(() => window.__log.filter((l) => l.op === 'set' || l.op === 'delete').length);
  const stateOf = (page) => page.evaluate(() => { const m = window.__srv['data/users/u1/state']; if (!m) return null; const text = m.parts.map((id) => window.__srv['data/users/u1/' + id].s).join(''); return { meta: m, data: JSON.parse(text) }; });
  const backups = (page) => page.evaluate(() => Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).map((k) => window.__srv[k]));
  const stars = (page) => page.evaluate(() => LT.progress.profile.stars);
  const waitFor = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 6000 }).then(() => true, () => false);
  const home = (page) => page.evaluate(() => LT.app.screen);

  // ---------- Quelle: ein „erstes Gerät“ spielt und sichert (liefert den Server-Stand für die weiteren Tests)
  let seed;
  {
    const a = await open({});
    add('Erstladen: Konto leer, lokal frisch → nichts wird geschrieben', (await phase(a)) === 'ok' && (await writes(a)) === 0, `phase ${await phase(a)}, writes ${await writes(a)}`);
    await a.evaluate(() => {
      LT.progress.setStars(209);
      LT.store.set('reise', { done: { a: 1, b: 1 }, chests: { c: 1 }, intros: {}, tries: {} });
      LT.store.set('wissenKarten', { x: [0, 1] });
      LT.store.set('voiceName', 'Gerätestimme');
    });
    const ok = await waitFor(a, () => !!window.__srv['data/users/u1/state']);
    const st = await stateOf(a);
    add('Schreiben nach Änderung (entprellt): Kopf + Teile im privaten Pfad data/users/<id>', ok && st && st.meta.parts.length >= 1 && st.data.keys.profile.stars === 209 && st.data.keys.reise.done.a === 1, JSON.stringify(st && st.meta));
    add('Stand enthält Reise und Forscherbuch, aber keine gerätebezogenen Schlüssel', st && st.data.keys.wissenKarten && !('voiceName' in st.data.keys) && !('cloudSync' in st.data.keys) && !('savedAt' in st.data.keys.profile), st && Object.keys(st.data.keys).join(','));
    const w1 = await writes(a);
    await a.waitForTimeout(700);
    const w2 = await writes(a);
    add('nur bei geändertem Inhalt: ohne Änderung kein weiterer Schreibvorgang', w1 === w2 && w1 > 0, `${w1} → ${w2}`);
    await a.evaluate(() => { LT.progress.save(); LT.progress.save(true); LT.progress.syncStickers(); });
    await a.waitForTimeout(600);
    add('erneutes Speichern ohne Inhaltsänderung schreibt nichts', (await writes(a)) === w1, `${w1} → ${await writes(a)}`);
    add('Zeitstempel profile.savedAt nur bei echter Änderung', await a.evaluate(() => { const s = LT.progress.profile.savedAt; LT.progress.save(true); const same = LT.progress.profile.savedAt === s; return same && s > 0; }), 'Stempel verändert');
    seed = await a.evaluate(() => window.__srv);
    add('keine überlappenden Schreibvorgänge je Dokument', (await a.evaluate(() => window.__stub.overlap)) === 0);
    await a.context().close();
  }

  // ---------- lokal leer + Konto voll → Import
  {
    const b = await open({ seed });
    const okImport = await waitFor(b, () => LT.progress.profile.stars === 209);
    const r = await b.evaluate(() => ({ reise: (LT.store.get('reise', {}) || {}).done, cards: LT.store.get('wissenKarten', null), screen: LT.app.screen, ph: LT.cloud.status().phase, stamp: LT.progress.profile.savedAt, relaunch: LT.cloud._relaunches }));
    add('lokal leer + Konto voll → Sterne (209) kommen zurück', okImport && (await stars(b)) === 209, String(await stars(b)));
    add('Import: Reise und Forscherbuch zurück, Oberfläche neu aufgebaut', r.reise && r.reise.a === 1 && r.cards && r.cards.x && r.screen === 'home' && r.relaunch === 1, JSON.stringify(r));
    add('Import: Zeitstempel des Kontos übernommen', r.stamp === seed['data/users/u1/state'].savedAt, `${r.stamp} ≠ ${seed['data/users/u1/state'].savedAt}`);
    add('Import überschreibt das Konto nicht (kein Schreiben)', (await writes(b)) === 0 && r.ph === 'ok', `writes ${await writes(b)}`);
    add('Import: lokal war frisch → keine Sicherheitskopie nötig', (await backups(b)).length === 0);
    await b.waitForTimeout(500);
    add('Import nur einmal (kein Neuaufbau-Schleife)', (await b.evaluate(() => LT.cloud._relaunches)) === 1);
    await b.context().close();
  }

  // ---------- Import mit echtem Neuladen: genau einmal, Marker verhindert Schleife
  {
    const ctx = await env.newContext();
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    let loads = 0;
    page.on('domcontentloaded', () => { loads++; });
    await page.addInitScript(initScript, { seed, cfg: { reload: true } });
    await page.goto(env.url('/index.html?test&cloud=stub'));
    await page.waitForFunction(() => window.LT && window.LT.progress && window.LT.progress.profile.stars === 209 && window.LT.cloud.status().phase === 'ok', null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1500);
    add('Import mit Neuladen: genau ein Neuladen, danach Stand da und im Abgleich', loads === 2 && (await stars(page)) === 209 && (await phase(page)) === 'ok', `loads ${loads}, stars ${await stars(page)}`);
    await ctx.close();
    // Marker schon gesetzt (z. B. Speicher wurde nach dem Neuladen wieder verworfen) → kein zweites Neuladen, aber Import
    const ctx2 = await env.newContext();
    const p2 = await ctx2.newPage();
    p2.on('pageerror', (e) => errs.push(String(e)));
    let loads2 = 0;
    p2.on('domcontentloaded', () => { loads2++; });
    await p2.addInitScript(initScript, { seed, cfg: { reload: true } });
    await p2.goto(env.url('/index.html?test&cloud=stub#lt-cloud'));
    await p2.waitForFunction(() => window.LT && window.LT.progress && window.LT.progress.profile.stars === 209, null, { timeout: 15000 }).catch(() => {});
    await p2.waitForTimeout(1200);
    add('Marker gesetzt → Import ohne zweites Neuladen (keine Schleife)', loads2 === 1 && (await stars(p2)) === 209 && (await p2.evaluate(() => location.hash)) === '', `loads ${loads2}, stars ${await stars(p2)}, hash "${await p2.evaluate(() => location.hash)}"`);
    await ctx2.close();
  }

  // ---------- lokal neuer → Konto wird aktualisiert (mit Sicherheitskopie des Konto-Stands)
  {
    const newer = profileWith(300, Date.now() + 60000);
    const c = await open({ seed, local: { profile: newer } });
    const ok = await waitFor(c, () => (window.__srv['data/users/u1/state'] || {}).hash && LT.cloud._decideLocal().hash === window.__srv['data/users/u1/state'].hash);
    const st = await stateOf(c);
    add('lokal neuer → Konto wird aktualisiert', ok && st.data.keys.profile.stars === 300 && (await stars(c)) === 300, `server ${st && st.data.keys.profile.stars}, lokal ${await stars(c)}`);
    const bk = await backups(c);
    add('vor dem Überschreiben: Konto-Stand als Sicherheitskopie (kind server)', bk.length === 1 && bk[0].kind === 'server' && bk[0].hash === seed['data/users/u1/state'].hash, JSON.stringify(bk));
    add('lokal neuer: lokaler Stand bleibt unverändert', (await c.evaluate(() => LT.cloud._relaunches)) === 0);
    await c.context().close();
  }
  // ---------- lokal älter (nicht leer) → Konto gewinnt, lokaler Stand als Kopie ins Konto
  {
    const older = profileWith(3, 1000);
    const d = await open({ seed, local: { profile: older } });
    const ok = await waitFor(d, () => LT.progress.profile.stars === 209);
    const bk = await backups(d);
    const copy = bk[0] ? await d.evaluate((b) => JSON.parse(b.parts.map((id) => window.__srv['data/users/u1/' + id].s).join('')).keys.profile.stars, bk[0]) : null;
    add('lokal älter → Konto-Stand wird geladen', ok, String(await stars(d)));
    add('vor dem Überschreiben: lokaler Stand als Sicherheitskopie im Konto (kind local, 50 Sterne)', bk.length === 1 && bk[0].kind === 'local' && copy === 3, JSON.stringify(bk) + ' ' + copy);
    add('lokal älter: Konto-Stand bleibt unverändert', (await stateOf(d)).meta.hash === seed['data/users/u1/state'].hash);
    await d.context().close();
  }

  // ---------- Fehler: Lesen schlägt fehl / hängt / nur Zwischenspeicher → nie schreiben, App läuft
  for (const [label, stub] of [['Server-Fehler beim Lesen', { failRead: true }], ['Zeitüberschreitung (Antwort kommt nie)', { hangRead: true }], ['nur Zwischenspeicher (fromCache: true)', { cacheOnly: true }]]) {
    const e = await open({ seed, stub, local: { profile: profileWith(77, 5000) } });
    await e.evaluate(() => LT.progress.setStars(78));
    await e.waitForTimeout(900);
    const st = await e.evaluate(() => LT.cloud.status());
    add(`${label}: Zustand „Fehler“, kein Schreiben, App läuft`, st.phase === 'error' && (await writes(e)) === 0 && (await stars(e)) === 78 && (await home(e)) === 'home', `${st.phase}, writes ${await writes(e)}, stars ${await stars(e)}`);
    add(`${label}: Statuszeile ohne Absturz`, /gerade nicht möglich/.test(st.text) && /Gerät/.test(st.text), st.text);
    await e.context().close();
  }
  {
    // Server erholt sich: später gelingt das Lesen, dann (und erst dann) wird geschrieben
    const e = await open({ seed: {}, stub: { failRead: true }, local: { profile: profileWith(10, 5000) } });
    await e.evaluate(() => { window.__stub.failRead = false; LT.progress.setStars(11); });
    const ok = await waitFor(e, () => !!window.__srv['data/users/u1/state']);
    const firstOp = await e.evaluate(() => window.__log.findIndex((l) => l.op === 'set') > window.__log.findIndex((l, i, a) => l.op === 'get' && i > a.findIndex((x) => x.op === 'get')));
    add('nach Fehler: erst nach einer erfolgreichen Leseantwort wird geschrieben', ok && firstOp, 'Reihenfolge');
    await e.context().close();
  }
  // Schreiben schlägt fehl → Fehler, Spiel läuft weiter, lokaler Stand heil
  {
    const f = await open({ seed: {}, stub: { failWrite: true }, local: { profile: profileWith(10, 5000) } });
    await f.evaluate(() => LT.progress.setStars(12));
    await f.waitForTimeout(900);
    add('Schreibfehler: Zustand „Fehler“, lokaler Stand unversehrt', (await phase(f)) === 'error' && (await stars(f)) === 12, await phase(f));
    await f.context().close();
  }

  // ---------- db = null / nicht angemeldet / kein window.claude → nichts tun
  {
    const g = await open({ stub: { dbNull: true } });
    await g.evaluate(() => LT.progress.setStars(5));
    await g.waitForTimeout(500);
    add('db = null → nichts tun, App läuft', (await phase(g)) === 'off' && (await g.evaluate(() => window.__log.length)) === 0 && (await stars(g)) === 5);
    await g.context().close();
    const h = await open({ stub: { userNull: true } });
    await h.evaluate(() => LT.progress.setStars(5));
    await h.waitForTimeout(500);
    add('nicht angemeldet (user.id = null) → nichts tun, Text „Nur auf diesem Gerät“', (await phase(h)) === 'anon' && (await h.evaluate(() => window.__log.length)) === 0 && /Nur auf diesem Gerät/.test(await h.evaluate(() => LT.cloud.status().text)));
    await h.context().close();
    const i = await open({ noClaude: true });
    add('kein window.claude → aus, keine Konto-Zeile im Elternbereich', (await phase(i)) === 'off' && !(await i.evaluate(() => { LT.app.showParents('settings'); return !!document.querySelector('.p-cloud'); })));
    await i.context().close();
    const j = await open({}, ''); // ohne &cloud=stub im Testmodus: nie starten
    add('Testmodus ohne &cloud=stub → startet nicht', (await j.evaluate(() => ({ ph: LT.cloud.status().phase, log: window.__log.length }))).log === 0);
    await j.context().close();
  }

  // ---------- Schreibdrosselung
  {
    const k = await open({ cfg: { debounceMs: 400 }, stub: { latency: 60 }, local: { profile: profileWith(20, 5000) } });
    await k.evaluate(async () => { for (let n = 21; n <= 60; n++) { LT.progress.setStars(n); await new Promise((r) => setTimeout(r, 15)); } });
    await waitFor(k, () => LT.cloud._decideLocal().hash === (window.__srv['data/users/u1/state'] || {}).hash);
    const nState = await k.evaluate(() => window.__log.filter((l) => l.op === 'set' && /\/state$/.test(l.path)).length);
    add('Schreibdrosselung: 40 Änderungen in 0,6 s → höchstens 2 Kopf-Schreibvorgänge', nState >= 1 && nState <= 2, String(nState));
    add('Schreibdrosselung: Konto hat den letzten Stand (60 Sterne), keine Überlappung', (await stateOf(k)).data.keys.profile.stars === 60 && (await k.evaluate(() => window.__stub.overlap)) === 0);
    // Änderung während eines laufenden Schreibens → danach genau ein weiterer Lauf
    await k.evaluate(() => { LT.progress.setStars(61); });
    await k.waitForTimeout(450);
    await k.evaluate(() => { LT.progress.setStars(62); });
    const ok = await waitFor(k, () => { const m = window.__srv['data/users/u1/state']; return m && LT.cloud._decideLocal().hash === m.hash && LT.progress.profile.stars === 62; });
    add('Änderung während des Schreibens wird nachgezogen, nie zwei Schreibvorgänge je Dokument gleichzeitig', ok && (await k.evaluate(() => window.__stub.overlap)) === 0 && (await stateOf(k)).data.keys.profile.stars === 62);
    // Verbergen der Seite sichert sofort
    await k.evaluate(() => { LT.progress.setStars(63); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const ok2 = await waitFor(k, () => { const m = window.__srv['data/users/u1/state']; return m && LT.cloud._decideLocal().hash === m.hash && LT.progress.profile.stars === 63; });
    add('visibilitychange hidden sichert ohne Wartezeit', ok2);
    await k.context().close();
  }

  // ---------- Doc-Aufteilung
  {
    const pg = await open({});
    const u = await pg.evaluate(() => {
      const C = LT.cloud, mk = (n) => ('a"é😀\n' + 'x'.repeat(7)).repeat(n);
      const text = mk(5000), res = {};
      for (const max of [200, 1000, 200000]) {
        const parts = C._split(text, max);
        res[max] = { n: parts.length, ok: parts.join('') === text, big: Math.max(...parts.map((p) => new TextEncoder().encode(JSON.stringify(p)).length)) <= max, lone: parts.some((p) => /[\ud800-\udbff]$/.test(p) || /^[\udc00-\udfff]/.test(p)) };
      }
      return res;
    });
    add('Aufteilung: Teile ≤ Grenze, verlustfrei, kein Ersatzzeichenpaar getrennt', [200, 1000, 200000].every((m) => u[m].ok && u[m].big && !u[m].lone) && u[200].n > u[1000].n && u[1000].n > u[200000].n, JSON.stringify(u));
    await pg.context().close();
    // großer Stand: mehrere Dokumente (Grenze 256 KiB je Dokument), Rundreise über zweites Gerät
    const big = await open({ cfg: { chunkBytes: 4000 } });
    await big.evaluate(() => {
      const P = LT.progress; P.setStars(33);
      const items = P.items('zaehlen');
      for (let i = 0; i < 150; i++) items['wort' + i] = { b: 2, d: 1, n: 3, w: 0, t: 5 };
      LT.store.set('wissenKarten', { x: 'é😀'.repeat(3000) });
      P.save(true);
    });
    await waitFor(big, () => { const m = window.__srv['data/users/u1/state']; return m && m.parts.length > 3 && LT.cloud._decideLocal().hash === m.hash; });
    const st = await stateOf(big);
    const sizes = await big.evaluate(() => Object.keys(window.__srv).filter((k) => /\/s-/.test(k)).map((k) => JSON.stringify(window.__srv[k]).length));
    add('Doc-Aufteilung: großer Stand wird auf mehrere Dokumente verteilt, jedes unter der Grenze', st && st.meta.parts.length > 3 && Math.max(...sizes) < 4400 && st.data.keys.profile.items.zaehlen.wort149, JSON.stringify({ parts: st && st.meta.parts.length, max: Math.max(...sizes) }));
    const seed2 = await big.evaluate(() => window.__srv);
    await big.context().close();
    const rt = await open({ seed: seed2, cfg: { chunkBytes: 4000 } });
    await waitFor(rt, () => LT.progress.profile.stars === 33);
    add('Doc-Aufteilung: Rundreise über ein zweites Gerät (Teile werden zusammengesetzt)', await rt.evaluate(() => !!LT.progress.profile.items.zaehlen.wort149 && LT.store.get('wissenKarten').x.length === 9000), 'Daten fehlen');
    // beschädigtes Teil → Fehler, kein Überschreiben
    const broken = JSON.parse(JSON.stringify(seed2));
    delete broken[Object.keys(broken).find((k) => /\/s-/.test(k))];
    await rt.context().close();
    const bp = await open({ seed: broken, cfg: { chunkBytes: 4000 } });
    add('fehlendes Teil im Konto → Fehler, lokal bleibt, kein Schreiben', ['error', 'behind'].includes(await phase(bp)) && (await stars(bp)) === 0 && (await writes(bp)) === 0, await phase(bp));
    await bp.context().close();
    // Standardgrenze: 450 kB-Stand → Teile unter 256 KiB
    const huge = await open({});
    await huge.evaluate(() => { LT.progress.setStars(1); LT.store.set('wissenKarten', { x: 'abc"def'.repeat(65000) }); LT.progress.save(true); });
    await waitFor(huge, () => { const m = window.__srv['data/users/u1/state']; return m && m.parts.length >= 3 && LT.cloud._decideLocal().hash === m.hash; });
    const hs = await huge.evaluate(() => Object.keys(window.__srv).filter((k) => /\/s-/.test(k)).map((k) => new TextEncoder().encode(JSON.stringify(window.__srv[k])).length));
    add('Standardgrenze: 450-kB-Stand in ≥ 3 Dokumente, jedes unter 256 KiB', hs.length >= 3 && Math.max(...hs) < 262144, JSON.stringify(hs));
    await huge.context().close();
  }

  // ---------- Entscheidungstabelle (reine Funktion)
  {
    const pg = await open({});
    const t = await pg.evaluate(() => {
      const D = LT.cloud._decide, L = (hash, stamp, fresh) => ({ hash, stamp, fresh: !!fresh }), S = (hash, savedAt) => ({ meta: { hash, savedAt } });
      return {
        beideLeer: D(L('a', 0, true), { empty: true }, null).action,
        konfLeer: D(L('a', 5, false), { empty: true }, null).action,
        gleich: D(L('a', 5, false), S('a', 9), null).action,
        frisch: D(L('a', 0, true), S('b', 9), null).action,
        nurLokal: D(L('a', 5, false), S('b', 1), { hash: 'b' }).action,
        nurKonto: D(L('a', 5, false), S('b', 9), { hash: 'a' }).action,
        lokalNeuer: D(L('a', 9, false), S('b', 5), null).action,
        kontoNeuer: D(L('a', 5, false), S('b', 9), null).action,
        gleichstand: D(L('a', 5, false), S('b', 5), null).action,
        beideGeaendert: D(L('a', 9, false), S('b', 5), { hash: 'z' }).action,
        altprofil: D(L('a', 0, false), S('b', 5), null).action,
      };
    });
    const want = { beideLeer: 'noop', konfLeer: 'push', gleich: 'noop', frisch: 'import', nurLokal: 'push', nurKonto: 'import', lokalNeuer: 'push', kontoNeuer: 'import', gleichstand: 'push', beideGeaendert: 'push', altprofil: 'import' };
    add('Konfliktregel (Tabelle: leer, gleich, nur lokal/nur Konto geändert, neuer Zeitstempel, Gleichstand lokal, Altprofil → Konto)', JSON.stringify(t) === JSON.stringify(want), JSON.stringify(t));
    await pg.context().close();
  }

  // ---------- frisches Profil überschreibt nie einen vorhandenen Konto-Stand
  {
    const z = await open({ seed, stub: { failRead: true } }); // Start scheitert: lokal bleibt frisch
    await z.evaluate(() => { window.__stub.failRead = false; });
    const r = await z.evaluate(async () => { const a = await LT.cloud.saveNow(); return { ph: a.phase, fresh: LT.cloud._decideLocal().fresh }; });
    await z.evaluate(() => { LT.progress.setSetting('sound', false); LT.progress.save(true); });
    await z.waitForTimeout(700);
    const same = await z.evaluate((h) => window.__srv['data/users/u1/state'].hash === h, seed['data/users/u1/state'].hash);
    add('frisches Profil überschreibt nie das Konto („Jetzt sichern“, Einstellungen ändern)', r.fresh && same && (await writes(z)) === 0, JSON.stringify(r) + ' writes ' + (await writes(z)));
    await z.context().close();
  }

  // ---------- Fremder Stand im Konto während des Spielens: nie unter dem Kind laden
  {
    const m = await open({ seed });
    await waitFor(m, () => LT.progress.profile.stars === 209);
    await m.waitForTimeout(400);
    const rel0 = await m.evaluate(() => LT.cloud._relaunches);
    // „anderes Gerät“ schreibt (Kopf im Konto ändert sich), das Kind spielt weiter
    await m.evaluate(() => { const k = 'data/users/u1/state'; window.__srv[k] = Object.assign({}, window.__srv[k], { hash: 'fremd', savedAt: Date.now() + 99999 }); LT.progress.setStars(210); });
    await m.waitForTimeout(1000);
    const ph = await phase(m), s = await stars(m);
    add('anderes Gerät hat im Konto geändert: live wird nie geladen („behind“), lokal bleibt', (ph === 'behind' || ph === 'error') && s === 210 && (await m.evaluate(() => LT.cloud._relaunches)) === rel0, `${ph} ${s}`);
    await m.context().close();
  }

  // ---------- Elternbereich: Statuszeile, Knöpfe, Laden mit Bestätigung, Zurücksetzen
  {
    const q = await open({ seed });
    await waitFor(q, () => LT.progress.profile.stars === 209);
    await q.evaluate(() => LT.app.showParents('settings'));
    const ui = await q.evaluate(() => ({ line: (document.querySelector('.p-cloud-status') || {}).textContent, btns: Array.from(document.querySelectorAll('.p-cloud button')).map((b) => b.textContent) }));
    add('Elternbereich: Statuszeile „☁️ Im Konto gesichert, <Uhrzeit>“', /^☁️ Im Konto gesichert, \d\d:\d\d Uhr$/.test(ui.line || ''), ui.line);
    add('Elternbereich: Knöpfe „Jetzt sichern“ und „Aus dem Konto laden“', ui.btns.length === 2 && /Jetzt sichern/.test(ui.btns[0]) && /Aus dem Konto laden/.test(ui.btns[1]), JSON.stringify(ui.btns));
    // „Aus dem Konto laden“: erst Rückfrage; bei „Abbrechen“ passiert nichts
    await q.evaluate(() => { LT.progress.setStars(15); });
    await q.waitForTimeout(100);
    await q.evaluate(() => { LT.app.showParents('settings'); Array.from(document.querySelectorAll('.p-cloud button')).find((b) => /Konto laden/.test(b.textContent)).click(); });
    await q.waitForSelector('.overlay button', { timeout: 3000 });
    const labels = await q.evaluate(() => Array.from(document.querySelectorAll('.overlay button')).map((b) => b.textContent.trim()));
    add('„Aus dem Konto laden“ fragt zuerst nach', labels.some((l) => /Aus dem Konto laden/.test(l)) && labels.length >= 2, JSON.stringify(labels));
    await q.evaluate(() => { const b = Array.from(document.querySelectorAll('.overlay button')).find((x) => /Aus dem Konto laden/.test(x.textContent)); b.click(); });
    const ok = await waitFor(q, () => LT.progress.profile.stars === 209 || LT.cloud.stats.imports > 1);
    add('Laden bestätigt → Stand aus dem Konto, lokaler Stand vorher als Kopie im Konto', ok && (await backups(q)).some((b) => b.kind === 'local'), `stars ${await stars(q)}`);
    // Jetzt sichern
    await q.evaluate(() => { LT.progress.setStars(220); LT.app.showParents('settings'); Array.from(document.querySelectorAll('.p-cloud button')).find((b) => /Jetzt sichern/.test(b.textContent)).click(); });
    const ok2 = await waitFor(q, () => { const m = window.__srv['data/users/u1/state']; return m && LT.cloud._decideLocal().hash === m.hash && LT.progress.profile.stars === 220; });
    add('„Jetzt sichern“ schreibt sofort', ok2 && (await stateOf(q)).data.keys.profile.stars === 220);
    // Zurücksetzen gilt auch fürs Konto (Kopie bleibt)
    await q.evaluate(async () => { LT.progress.reset(); LT.reise.reset(); await LT.cloud.resetRemote(); });
    const gone = await q.evaluate(() => !window.__srv['data/users/u1/state'] && Object.keys(window.__srv).filter((k) => /\/s-/.test(k)).length === 0);
    add('Alles zurücksetzen: Konto-Stand entfernt, Sicherheitskopie bleibt', gone && (await backups(q)).some((b) => b.kind === 'server'));
    await q.waitForTimeout(600);
    add('nach Zurücksetzen: ins Konto kommt kein Spielstand zurück (Sterne 0)', await q.evaluate(() => { const m = window.__srv['data/users/u1/state']; if (!m) return true; return JSON.parse(m.parts.map((id) => window.__srv['data/users/u1/' + id].s).join('')).keys.profile.stars === 0; }), JSON.stringify(await q.evaluate(() => window.__log.slice(-8))));
    await q.context().close();
    const q2 = await open({ stub: { userNull: true } });
    await q2.evaluate(() => LT.app.showParents('settings'));
    add('Elternbereich: nicht angemeldet → „Nur auf diesem Gerät (nicht angemeldet)“', /Nur auf diesem Gerät \(nicht angemeldet\)/.test(await q2.evaluate(() => (document.querySelector('.p-cloud-status') || {}).textContent)));
    await q2.context().close();
    const kid = await open({ seed });
    add('Kind sieht nichts davon: keine Konto-Elemente auf Weltkarte/Spielen', await kid.evaluate(() => !/Konto|sichern|nicht angemeldet/.test(document.querySelector('#app').innerText)));
    await kid.context().close();
  }

  // ---------- Sicherheitskopien: höchstens 3
  {
    const r = await open({ seed });
    await waitFor(r, () => LT.progress.profile.stars === 209);
    for (let n = 1; n <= 5; n++) {
      await r.evaluate((n) => { LT.progress.setStars(100 + n); }, n);
      await r.waitForTimeout(20);
      await r.evaluate(() => LT.cloud.loadNow());
      await r.waitForTimeout(15);
    }
    const bk = await backups(r);
    add('Sicherheitskopien: höchstens 3 bleiben (5 Überschreibungen)', bk.length === 3, String(bk.length));
    add('Sicherheitskopien: keine verwaisten Teile', await r.evaluate(() => { const heads = Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).map((k) => window.__srv[k]); const parts = new Set(heads.flatMap((h) => h.parts.map((p) => 'data/users/u1/' + p))); return Object.keys(window.__srv).filter((k) => /\/b\d+-\d+$/.test(k)).every((k) => parts.has(k)); }));
    await r.context().close();
  }

  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
