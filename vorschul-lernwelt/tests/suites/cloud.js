/* ==========================================================================
   Konto-Sicherung (LT.cloud) mit einem Stub für window.claude (db + user), über &cloud=stub.
   Der Stub ist ein Server im Seitenspeicher (window.__srv: Pfad → Dokument) mit Protokoll aller Schreibvorgänge,
   Erkennung überlappender Schreibvorgänge je Dokument und schaltbaren Fehlern (window.__stub).
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

/** Läuft vor der App in der Seite: legt window.claude (Stub) und optional lokalen Speicher/Serverinhalt an. */
function initScript(o) {
  window.__srv = o.seed ? JSON.parse(JSON.stringify(o.seed)) : {};
  // o.persist: der „Server“ überlebt das Neuladen der Seite (sessionStorage) – für Prüfungen mit echtem Neuladen (cfg.reload: true)
  if (o.persist) { try { const keep = sessionStorage.getItem('__srv'); if (keep) window.__srv = JSON.parse(keep); } catch (e) { /* egal */ } }
  const keepSrv = () => { if (o.persist) { try { sessionStorage.setItem('__srv', JSON.stringify(window.__srv)); } catch (e) { /* egal */ } } };
  window.__log = [];
  const S = (window.__stub = Object.assign({ latency: 0, failRead: false, hangRead: false, failWrite: false, cacheOnly: false, uid: 'u1', dbNull: false, userNull: false, overlap: 0, slowWrite: 0, failPath: '' }, o.stub || {}));
  // Kerndokumente (je Gerät core/d/<id>, früher ein einzelnes core): Hilfen für die Prüfungen
  window.__coreDocs = () => Object.keys(window.__srv).filter((k) => /\/core\/d\/[^/]+$/.test(k)).map((k) => window.__srv[k]);
  window.__coreS = () => Math.max(-1, ...window.__coreDocs().map((d) => Number(d.s) || 0));
  const inflight = {};
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const snap = (path) => {
    const d = window.__srv[path];
    return { id: path.split('/').pop(), exists: d !== undefined, data: () => (d === undefined ? undefined : JSON.parse(JSON.stringify(d))), metadata: { fromCache: !!S.cacheOnly, hasPendingWrites: false } };
  };
  const readGate = async () => {
    if (S.latency) await wait(S.latency);
    if (S.hangRead) await new Promise(() => {});
    if (S.failRead) throw Object.assign(new Error('boom'), { code: S.failCode || 'unavailable' });
  };
  const docRef = (path) => ({
    id: path.split('/').pop(), path,
    get: async () => { window.__log.push({ op: 'get', path }); await readGate(); return snap(path); },
    set: async (data) => {
      window.__log.push({ op: 'set', path, bytes: JSON.stringify(data).length, t: Date.now() });
      if (inflight[path]) S.overlap++;
      inflight[path] = true;
      try {
        if (S.latency) await wait(S.latency);
        if (S.slowWrite) { const w = S.slowWrite; S.slowWrite = 0; await wait(w); } // nur der erste Schreibvorgang ist langsam
        if (S.failWrite && (!S.failPath || new RegExp(S.failPath).test(path))) throw Object.assign(new Error('nope'), { code: S.failCode || 'resource_exhausted' });
        window.__srv[path] = JSON.parse(JSON.stringify(data));
        keepSrv();
      } finally { inflight[path] = false; }
    },
    delete: async () => { window.__log.push({ op: 'delete', path }); delete window.__srv[path]; keepSrv(); },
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
  if (o.picked) { try { sessionStorage.setItem('lt-picked', '1'); } catch (e) { /* egal */ } }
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
  // Schreibvorgänge ohne das Kerndokument (core: schnelle Spur, eigene Prüfungen in speichern.js)
  const writes = (page) => page.evaluate(() => window.__log.filter((l) => (l.op === 'set' || l.op === 'delete') && !/\/core(\/d\/[^/]+)?$/.test(l.path)).length);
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

  // ---------- Import beim Start: ohne Neuladen; ein alter Marker (von einem Neuladen aus dem Elternbereich) stört nicht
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
    add('Import beim Start: kein Neuladen (kein zweites Titelbild), der Stand ist da und im Abgleich', loads === 1 && (await stars(page)) === 209 && (await phase(page)) === 'ok', `loads ${loads}, stars ${await stars(page)}`);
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
    add('verlustfreies Zusammenführen (300 enthält alles vom Konto-Stand 209): keine Sicherheitskopie (sonst füllen zwei Geräte den Ring in Minuten)', bk.length === 0, JSON.stringify(bk));
    add('lokal neuer: lokaler Stand bleibt unverändert', (await c.evaluate(() => LT.cloud._relaunches)) === 0);
    await c.context().close();
  }
  // ---------- lokal älter (nicht leer) → Konto gewinnt, lokaler Stand als Kopie ins Konto
  {
    const older = profileWith(3, 1000);
    const d = await open({ seed, local: { profile: older } });
    const ok = await waitFor(d, () => LT.progress.profile.stars === 209);
    const bk = await backups(d);
    const lb0 = bk.find((b) => b.kind === 'local');
    const copy = lb0 ? await d.evaluate((b) => JSON.parse(b.parts.map((id) => window.__srv['data/users/u1/' + id].s).join('')).keys.profile.stars, lb0) : null;
    const localBk = bk.filter((b) => b.kind === 'local');
    add('lokal älter → Konto-Stand wird zusammengeführt (Sterne 209 kommen zurück)', ok, String(await stars(d)));
    add('verlustfreies Zusammenführen (209 enthält alles vom lokalen Stand mit 3 Sternen): keine Sicherheitskopie', bk.length === 0 && localBk.length === 0 && copy === null, JSON.stringify(bk) + ' ' + copy);
    const stOld = await stateOf(d);
    add('lokal älter: im Konto bleibt alles erhalten (209 Sterne, Reise, Forscherkarten) – nichts geht verloren', stOld.data.keys.profile.stars >= 209 && stOld.data.keys.reise.done.a === 1 && !!stOld.data.keys.wissenKarten, JSON.stringify(stOld.data.keys.profile.stars));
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
    const want = { beideLeer: 'noop', konfLeer: 'push', gleich: 'noop', frisch: 'import', nurLokal: 'push', nurKonto: 'merge', lokalNeuer: 'merge', kontoNeuer: 'merge', gleichstand: 'merge', beideGeaendert: 'merge', altprofil: 'merge' };
    add('Konfliktregel (Tabelle: leer, gleich, nur lokal geändert → hochladen; nur Konto/beide/unbekannt → zusammenführen; lokal leer → Konto)', JSON.stringify(t) === JSON.stringify(want), JSON.stringify(t));
    await pg.context().close();
  }

  // ---------- frisches Profil überschreibt nie einen vorhandenen Konto-Stand
  {
    const z = await open({ seed, stub: { failRead: true }, cfg: { backoffMs: 60000, backoffMaxMs: 60000 } }); // Start scheitert: lokal bleibt frisch (lange Pause: kein selbsttätiger Start-Retry, der den Stand laden würde – eigene Prüfung in speichern.js)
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
    add('Elternbereich: Knöpfe „Jetzt sichern“, „Aus dem Konto laden“, „Sicherheitskopie wiederherstellen“', ui.btns.length === 3 && /Jetzt sichern/.test(ui.btns[0]) && /Aus dem Konto laden/.test(ui.btns[1]) && /Sicherheitskopie wiederherstellen/.test(ui.btns[2]), JSON.stringify(ui.btns));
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
    // ganze Folge im Browser: Jedes Laden muss vor dem entprellten Sichern (150 ms) kommen, die Wege über Playwright wären dafür zu langsam
    await r.evaluate(async () => {
      const wait = (ms) => new Promise((f) => setTimeout(f, ms));
      for (let n = 1; n <= 12; n++) { LT.progress.setStars(100 + n); await wait(20); await LT.cloud.loadNow(); await wait(15); }
    });
    const bk = await backups(r);
    add('Sicherheitskopien: höchstens 10 bleiben (12 Überschreibungen)', bk.length === 10, String(bk.length));
    add('Sicherheitskopien: keine verwaisten Teile', await r.evaluate(() => { const heads = Object.keys(window.__srv).filter((k) => /\/backup-\d+$/.test(k)).map((k) => window.__srv[k]); const parts = new Set(heads.flatMap((h) => h.parts.map((p) => 'data/users/u1/' + p))); return Object.keys(window.__srv).filter((k) => /\/b\d+-\d+$/.test(k)).every((k) => parts.has(k)); }));
    await r.context().close();
  }


  // ---------- Fortschrittswert (reine Funktion) und Konflikt nach Fortschritt
  {
    const pg = await open({});
    const t = await pg.evaluate(() => {
      const P = LT.cloud._progress, pr = (stars, st = 0) => ({ stars, stickers: Array.from({ length: st }, (_, i) => 'x' + i) });
      const done = (n) => ({ done: Object.fromEntries(Array.from({ length: n }, (_, i) => ['s' + i, 'pass'])) });
      return [
        P({}), P({ profile: pr(10) }), P({ profile: pr(10, 3) }),
        P({ profile: pr(10), reise: done(2) }), P({ profile: pr(10, 1), reise: done(2), 'reise-schule': done(1) }),
        P({ profile: { stars: -5 }, reise: { done: null } }), P(null),
      ];
    });
    add('Fortschrittswert: Sterne + Stationen×10 + Sticker (Tabelle)', JSON.stringify(t) === JSON.stringify([0, 10, 13, 30, 41, 0, 0]), JSON.stringify(t));
    const d = await pg.evaluate(() => {
      const D = LT.cloud._decide, L = (progress, stamp) => ({ hash: 'a', stamp, fresh: false, progress }), S = (progress, savedAt) => ({ meta: { hash: 'b', savedAt, progress } });
      const x = (l, s, cs = null, guard) => D(l, s, cs, guard).action;
      return {
        lokalMehrAlt: x(L(500, 1), S(200, 9)),
        kontoMehrLokalNeu: x(L(200, 9), S(500, 1)),
        fastGleichLokalNeu: x(L(103, 9), S(100, 1)),
        unbekannt: x(L(500, 1), { meta: { hash: 'b', savedAt: 9 } }),
        beideNull: x(L(0, 9), S(0, 1)),
        nurLokalGeaendertMitFortschritt: x(L(10, 1), S(500, 9), { hash: 'b' }),
        startschutz: x(L(500, 9), S(10, 1), null, true),
      };
    });
    const want = { lokalMehrAlt: 'merge', kontoMehrLokalNeu: 'merge', fastGleichLokalNeu: 'merge', unbekannt: 'merge', beideNull: 'merge', nurLokalGeaendertMitFortschritt: 'push', startschutz: 'merge' };
    add('Konflikt: nie „höherer Fortschritt gewinnt“, immer zusammenführen (Tabelle; Startschutz ebenso)', JSON.stringify(d) === JSON.stringify(want), JSON.stringify(d));
    await pg.context().close();
    // Integration: lokal mehr Fortschritt, aber älterer Stempel → zusammengeführt; Konto-Stand vorher als Kopie
    const lp = profileWith(500, 1000);
    const c = await open({ seed, local: { profile: lp } });
    const ok = await waitFor(c, () => (window.__srv['data/users/u1/state'] || {}).stars === 500 && LT.cloud._decideLocal().hash === window.__srv['data/users/u1/state'].hash);
    const bk = await backups(c);
    const rc = await c.evaluate(() => ({ reise: (LT.store.get('reise', {}) || {}).done, cards: LT.store.get('wissenKarten', null) }));
    add('beide geändert: 500 Sterne bleiben, Reise und Forscherkarten aus dem Konto kommen dazu (verlustfrei: keine Kopie)', ok && (await stars(c)) === 500 && bk.length === 0 && rc.reise && rc.reise.a === 1 && !!rc.cards, JSON.stringify(bk.map((b) => [b.kind, b.stars])) + JSON.stringify(rc));
    await c.context().close();
    const e2 = await open({ seed, local: { profile: profileWith(5, Date.now() + 99999) } });
    await waitFor(e2, () => LT.progress.profile.stars === 209);
    const bk2 = await backups(e2);
    add('beide geändert: 209 im Konto bleiben trotz neuerem lokalem Stempel (verlustfrei: keine Kopie)', (await stars(e2)) === 209 && bk2.length === 0, JSON.stringify(bk2.map((b) => [b.kind, b.stars])));
    await e2.context().close();
  }

  // ---------- Startschutz: Start-Abgleich scheitert, Kind spielt auf frischem Stand → Konto (209) bleibt
  {
    const srvHash = seed['data/users/u1/state'].hash;
    const stateHash = (pg) => pg.evaluate(() => window.__srv['data/users/u1/state'].hash);
    // ohne Wiederholung: live/push führen zusammen – das Konto verliert nie etwas, die 209 Sterne kommen zurück
    const a = await open({ seed, stub: { failRead: true }, cfg: { retryMs: [] }, local: {} });
    await a.evaluate(() => { window.__stub.failRead = false; LT.progress.setStars(5); });
    await waitFor(a, () => LT.progress.profile.stars >= 209);
    await a.evaluate(() => LT.cloud.saveNow());
    const live = await a.evaluate(() => ({ ph: LT.cloud.status().phase, stars: LT.progress.profile.stars, reise: (LT.store.get('reise', {}) || {}).done }));
    const stA = await stateOf(a);
    const bkA = await backups(a);
    add('Startschutz: Lesen scheiterte, Kind verdient Sterne → live führt zusammen (209 bleiben), Konto verliert nichts', live.ph === 'ok' && live.stars >= 209 && live.reise && live.reise.a === 1 && stA.data.keys.profile.stars === live.stars && stA.data.keys.reise.done.a === 1, JSON.stringify({ live, srv: stA.data.keys.profile.stars, bk: bkA.map((x) => [x.kind, x.stars]) }));
    await a.context().close();
    // mit Wiederholung: nach dem Start-Fehler gelingt das Lesen → zusammengeführt (209 + 5), lokaler Stand als Kopie
    const b = await open({ seed, stub: { failRead: true }, cfg: { retryMs: [300, 300, 300, 300, 300] }, local: {} });
    await b.evaluate(() => { LT.progress.setStars(5); });
    await b.waitForTimeout(400);
    const mid = await b.evaluate(() => ({ stars: LT.progress.profile.stars, ph: LT.cloud.status().phase }));
    await b.evaluate(() => { window.__stub.failRead = false; });
    const ok = await waitFor(b, () => LT.progress.profile.stars >= 209);
    const bk = await backups(b);
    add('Startschutz: Wiederholung holt die 209 Sterne zurück, Konto behält alles', ok && mid.stars === 5 && (await stateOf(b)).data.keys.reise.done.a === 1, JSON.stringify({ mid, ok, bk: bk.map((x) => [x.kind, x.stars]) }));
    add('Startschutz: Wiederholung im Betrieb (Start-Wiederholung oder Backoff) ≥ 1, danach Zustand „ok“', (await b.evaluate(() => (LT.cloud.stats.retries || 0) + (LT.cloud.stats.retriesLive || 0))) >= 1 && (await waitFor(b, () => LT.cloud.status().phase === 'ok')), String(await b.evaluate(() => JSON.stringify(LT.cloud.stats))));
    await b.context().close();
    // im Spiel: der Stand wird still zusammengeführt (kein Neuladen, keine Oberfläche neu gebaut)
    const c = await open({ seed, stub: { failRead: true }, cfg: { retryMs: [250, 250, 250, 250, 250] }, local: {} });
    await c.evaluate(() => { LT.app.screen = 'game'; window.__stub.failRead = false; LT.progress.setStars(7); });
    const inGame = await waitFor(c, () => LT.progress.profile.stars >= 209);
    const gi = await c.evaluate(() => ({ stars: LT.progress.profile.stars, screen: LT.app.screen, relaunch: LT.cloud._relaunches }));
    add('im Spiel: Konto-Stand wird still zusammengeführt (kein Neuladen, Bildschirm bleibt)', inGame && gi.screen === 'game' && gi.relaunch === 0, JSON.stringify(gi));
    await c.evaluate(() => { LT.app.screen = 'home'; });
    await c.context().close();
    // Neustart (neue Seite, gleicher lokaler Speicher wäre leer): Konto liefert die 209
    const d = await open({ seed });
    await waitFor(d, () => LT.progress.profile.stars === 209);
    add('Startschutz: normaler Neustart lädt weiterhin den Konto-Stand', (await stars(d)) === 209);
    await d.context().close();
    // frisches Kind, Konto leer: Start gelingt nie-gelesen → nichts blockiert, Schreiben nach Lesen erlaubt
    const e = await open({ seed: {}, stub: { failRead: true }, cfg: { retryMs: [250] }, local: {} });
    await e.evaluate(() => { window.__stub.failRead = false; });
    await e.waitForTimeout(600);
    await e.evaluate(() => LT.progress.setStars(4));
    const wrote = await waitFor(e, () => (window.__srv['data/users/u1/state'] || {}).stars === 4);
    add('Startschutz: leeres Konto nach erfolgreichem Lesen → normales Sichern erlaubt', wrote);
    await e.context().close();
  }

  // ---------- Sicherheitskopie wiederherstellen (Elternbereich)
  {
    const q = await open({ seed });
    await waitFor(q, () => LT.progress.profile.stars === 209);
    // vier Kopien einspielen (jüngste zuerst anzeigen, höchstens 3)
    await q.evaluate(() => {
      const mk = (ms, stars, kind) => {
        const payload = JSON.stringify({ v: 1, keys: { profile: { version: 1, stars, stickers: [], bonusStickers: 0, games: { zaehlen: { level: 1, rounds: 1, tasks: 1, firstTry: 1, wrong: 0, maxLevelReached: 1, lastPlayed: 1, history: [], seconds: 1 } }, daily: {}, createdAt: 1 } } });
        window.__srv['data/users/u1/b' + ms + '-0'] = { i: 0, s: payload, t: ms };
        window.__srv['data/users/u1/backup-' + ms] = { v: 1, kind, savedAt: ms, hash: LT.cloud._hash(payload), bytes: payload.length, parts: ['b' + ms + '-0'], writtenAt: ms, stars, progress: stars };
      };
      const n = Date.now();
      mk(n - 4000, 11, 'local'); mk(n - 3000, 22, 'server'); mk(n - 2000, 33, 'local'); mk(n - 1000, 44, 'server');
    });
    await q.evaluate(() => LT.app.showParents('settings'));
    await q.evaluate(() => Array.from(document.querySelectorAll('.p-cloud button')).find((b) => /Sicherheitskopie wiederherstellen/.test(b.textContent)).click());
    await q.waitForSelector('.overlay .p-backup', { timeout: 4000 });
    const rows = await q.evaluate(() => Array.from(document.querySelectorAll('.overlay .p-backup')).map((b) => b.textContent));
    add('Sicherheitskopie wiederherstellen: bis zu 10 Kopien, neueste zuerst, mit Uhrzeit und Sternzahl', rows.length === 4 && /\d\d:\d\d Uhr – 44 Sterne/.test(rows[0]) && /33 Sterne/.test(rows[1]) && /22 Sterne/.test(rows[2]) && /11 Sterne/.test(rows[3]), JSON.stringify(rows));
    // Abbrechen im Auswahlfenster: nichts passiert
    await q.evaluate(() => Array.from(document.querySelectorAll('.overlay button')).find((b) => /Abbrechen/.test(b.textContent)).click());
    await q.waitForTimeout(200);
    add('Sicherheitskopie wiederherstellen: Abbrechen ändert nichts', (await stars(q)) === 209 && (await q.evaluate(() => !document.querySelector('.overlay'))));
    // Auswahl → Bestätigung → Abbrechen: nichts passiert
    await q.evaluate(() => Array.from(document.querySelectorAll('.p-cloud button')).find((b) => /Sicherheitskopie wiederherstellen/.test(b.textContent)).click());
    await q.waitForSelector('.overlay .p-backup');
    await q.evaluate(() => Array.from(document.querySelectorAll('.overlay .p-backup'))[1].click());
    await q.waitForFunction(() => Array.from(document.querySelectorAll('.overlay button')).some((b) => /Wiederherstellen/.test(b.textContent) && !/p-backup/.test(b.className)));
    const askText = await q.evaluate(() => document.querySelector('.overlay .ask-text').textContent);
    await q.evaluate(() => Array.from(document.querySelectorAll('.overlay button')).find((b) => /Abbrechen/.test(b.textContent)).click());
    await q.waitForTimeout(200);
    add('Sicherheitskopie wiederherstellen: Bestätigung nennt Stand, „Abbrechen“ lässt alles wie es ist', /33 Sterne/.test(askText) && (await stars(q)) === 209 && (await backups(q)).length === 4, askText);
    // bestätigen
    await q.evaluate(() => { LT.progress.setStars(250); });
    await q.waitForTimeout(500); // Konto = 250
    await q.evaluate(() => { LT.app.showParents('settings'); Array.from(document.querySelectorAll('.p-cloud button')).find((b) => /Sicherheitskopie wiederherstellen/.test(b.textContent)).click(); });
    await q.waitForSelector('.overlay .p-backup');
    const before = await backups(q);
    await q.evaluate(() => Array.from(document.querySelectorAll('.overlay .p-backup'))[1].click());
    await q.waitForFunction(() => document.querySelector('.overlay .ask-text') && /wiederherstellen\?/.test(document.querySelector('.overlay .ask-text').textContent));
    await q.evaluate(() => Array.from(document.querySelectorAll('.overlay button')).find((b) => /^Wiederherstellen$/.test(b.textContent.trim())).click());
    const ok = await waitFor(q, () => LT.progress.profile.stars === 33);
    const after = await backups(q);
    add('Wiederherstellen: Stand der gewählten Kopie (33 Sterne) ist lokal da', ok);
    add('Wiederherstellen: der vorherige Stand (250 Sterne) liegt vorher als neue Sicherheitskopie im Konto', after.some((b) => b.kind === 'local' && b.stars === 250) && after.length <= 10, JSON.stringify(after.map((b) => [b.kind, b.stars])));
    const synced = await waitFor(q, () => (window.__srv['data/users/u1/state'] || {}).stars === 33);
    add('Wiederherstellen: danach wird der wiederhergestellte Stand auch ins Konto gesichert', synced);
    await q.context().close();
  }

  // ---------- Aufräumen: nur Teile älter als 10 Minuten
  {
    const now = Date.now();
    const gseed = JSON.parse(JSON.stringify(seed));
    gseed['data/users/u1/s-fremdjung'] = { i: 0, s: 'x', t: now - 30000 };
    gseed['data/users/u1/s-fremdalt'] = { i: 0, s: 'y', t: now - 20 * 60000 };
    gseed['data/users/u1/s-ohnezeit'] = { i: 0, s: 'z' };
    const g = await open({ seed: gseed, local: { profile: profileWith(400, Date.now()) } });
    await waitFor(g, () => (window.__srv['data/users/u1/state'] || {}).stars === 400);
    await g.waitForTimeout(300);
    const left = await g.evaluate(() => Object.keys(window.__srv).filter((k) => /\/s-fremd|\/s-ohne/.test(k)).map((k) => k.split('/').pop()).sort());
    add('Aufräumen: nur Teile älter als 10 Minuten werden gelöscht (junge fremde und Teile ohne Zeitstempel bleiben)', JSON.stringify(left) === JSON.stringify(['s-fremdjung', 's-ohnezeit']), JSON.stringify(left));
    const st = await stateOf(g);
    add('Aufräumen: Teile des aktuellen Stands bleiben vollständig', !!st && st.data.keys.profile.stars === 400);
    await g.context().close();
  }

  // ---------- Verspäteter Schreibvorgang nach Zeitüberschreitung: Doc-Sperre, kein zweites paralleles Schreiben
  {
    const l = await open({ seed: {}, cfg: { timeoutMs: 500, debounceMs: 100 }, stub: { slowWrite: 1300 }, local: { profile: profileWith(10, 5000) } });
    // Start: Konto leer, lokal nicht frisch → Teil schreiben (langsam) → Zeitüberschreitung
    const ph = await phase(l);
    await l.evaluate(() => LT.progress.setStars(11)); // gleicher Teil wird erneut fällig, während der alte noch läuft
    const ok = await waitFor(l, () => { const m = window.__srv['data/users/u1/state']; return m && LT.cloud._decideLocal().hash === m.hash && LT.progress.profile.stars === 11; });
    add('Spätes Schreiben nach Zeitüberschreitung: erst Fehler, später Konto = lokaler Stand', (ph === 'error' || ph === 'ok') && ok, ph);
    add('Spätes Schreiben: nie zwei Schreibvorgänge gleichzeitig auf dasselbe Dokument (Doc-Sperre)', (await l.evaluate(() => window.__stub.overlap)) === 0, String(await l.evaluate(() => window.__stub.overlap)));
    await l.context().close();
  }

  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
};
module.exports.initScript = initScript;
module.exports.profileWith = profileWith;
