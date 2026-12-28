/* Hilfen für die Prüfungen der Stationen (Klasse 4, Lese-Treppe …), damit sie im Zeitraffer schnell und sicher laufen:

   - einrichten(page):  merkt sich den Anfangszustand des Kindes; danach gibt frisch(page) ohne Neuladen (rund 2 s Rechenzeit) wieder genau dieses Kind.
   - spur(page, fn):    schreibt im Browser jeden Zustand mit, den fn liefert (nach jeder Änderung am Dokument). Rückmeldungen, die im Testlauf nur ein paar
                        Millisekunden stehen, gehen so nicht verloren: erst spur anlegen, dann tippen, dann warte() auf den Zustand.
   - lesezeit(page, an): hält das „geht nach der Lesezeit von selbst weiter“ an (Zeitgeber ab 2 s App-Zeit), solange etwas gemessen wird.
   - insel3d(env, …):    die 3D-Welt einmal aufbauen und für alle Stationen des Jobs k4-welt benutzen.
   - layout(page, views, LIB): eine Station einmal spielen (page kommt aus eineSeite), an jeder Stelle alle Größen messen (tests/lib/groessen.js) mit den Meldungen „Stelle: Fund“. */
const fs = require('fs');
const path = require('path');
const groessen = require('./groessen');

function EINRICHTEN() {
  const LT = window.LT, H = (window.__h = window.__h || {});
  H.anfang = JSON.stringify(LT.progress.profile);
  H.lokal = Object.keys(localStorage);
  H.speed = LT.config.speed; H.gnade = LT.app && LT.app.graceSeconds;
  H.frisch = (mehr) => {
    LT.engine.stop();
    if (H.zurueck) H.zurueck();
    H.halten = false; H.frost = false; H.warten.clear(); H.spur = null;
    const P = LT.progress.profile;
    Object.keys(P).forEach((k) => { delete P[k]; });
    Object.assign(P, JSON.parse(H.anfang), mehr || {});
    Object.keys(localStorage).forEach((k) => { if (!H.lokal.includes(k)) localStorage.removeItem(k); });
    LT.progress.save(true); LT.progress.applySettings();
    LT.config.speed = H.speed; if (LT.app) { LT.app.graceSeconds = H.gnade; LT.app.screen = null; }
    window.__ft = null;
  };
  // Was ein Abschnitt an der App umbaut (ersetzte Funktionen, Schalter, Listen), stellt frisch() wieder her: pfade = Objekte wie 'LT.speech' ('LT.progress()': nur Funktionen)
  H.merke = (pfade) => {
    const stand = pfade.map((x) => {
      const nurF = x.endsWith('()'), o = x.replace('()', '').split('.').reduce((a, k) => a[k], window);
      return { o, nurF, werte: Object.getOwnPropertyNames(o).filter((k) => { const d = Object.getOwnPropertyDescriptor(o, k); return d.writable && (!nurF || typeof d.value === 'function'); }).map((k) => [k, o[k], Array.isArray(o[k]) ? o[k].slice() : null]), alle: new Set(Object.getOwnPropertyNames(o)) };
    });
    const lokal = Object.keys(localStorage).filter((k) => !/profile/.test(k)).map((k) => [k, localStorage.getItem(k)]);
    H.zurueck = () => {
      stand.forEach(({ o, nurF, werte, alle }) => {
        Object.getOwnPropertyNames(o).forEach((k) => { if (!alle.has(k) && (!nurF || typeof o[k] === 'function')) delete o[k]; });
        werte.forEach(([k, v, liste]) => { o[k] = v; if (liste) v.splice(0, v.length, ...liste); });
      });
      lokal.forEach(([k, v]) => localStorage.setItem(k, v));
      document.querySelectorAll('[data-test="round-end"], .overlay').forEach((n) => n.remove());
    };
  };
  // Zeitgeber der App steuern: halten = lange (ab 2 s) laufen erst nach „ewig“ ab; frost = alle, die vor dem Messen gestellt wurden, warten bis zum Auftauen
  const st = window.setTimeout, ct = window.clearTimeout;
  H.warten = new Map();
  window.setTimeout = (f, ms, ...a) => {
    const vorFrost = !H.frost;
    const id = st(() => { if (H.frost && vorFrost) H.warten.set(id, () => f(...a)); else f(...a); }, H.halten && ms >= 2000 ? 1e8 : ms);
    return id;
  };
  window.clearTimeout = (id) => { H.warten.delete(id); ct(id); };
  H.auftauen = () => { H.frost = false; const w = [...H.warten.values()]; H.warten.clear(); w.forEach((f) => st(f, 0)); };
  new MutationObserver(() => { if (H.spur) H.spur(); }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  H.verfolge = (fn) => {
    H.liste = [];
    let alt;
    H.spur = () => { let z; try { z = fn(); } catch (e) { return; } const s = JSON.stringify(z); if (s !== alt) { alt = s; H.liste.push(z); } };
    H.spur();
  };
}

/** Rückmeldung der Klasse-4-Stationen (Klasse, Text, „Weiter“ schon da?) */
const RUECKMELDUNG = () => { const f = document.querySelector('.k4-fb'); return f && { cls: f.className, fb: f.textContent, next: !!document.querySelector('.k4-next') }; };

const einrichten = (page) => page.evaluate(EINRICHTEN);
/** Gleiches Kind wie am Anfang (mehr: Felder des Profils, die anders sein sollen); viewport: Bildschirmgröße dabei wechseln */
async function frisch(page, { mehr, viewport } = {}) {
  await page.evaluate((m) => window.__h.frisch(m), mehr || null);
  if (viewport) await page.setViewportSize(viewport);
  return page;
}
async function spur(page, fn = RUECKMELDUNG) {
  await page.evaluate(`window.__h.verfolge(${fn})`);
  return {
    /** wartet, bis ein Zustand vorkam, für den pruef(zustand) gilt, und liefert ihn (pruef läuft im Browser; arg wird mitgegeben) */
    async warte(pruef, { arg = null, timeout = 8000 } = {}) {
      const h = await page.waitForFunction(`(() => { const p = ${pruef}, z = window.__h.liste.find((x) => x && p(x, ${JSON.stringify(arg)})); return z ? { z } : null; })()`, null, { timeout });
      return (await h.jsonValue()).z;
    },
    alles: () => page.evaluate(() => window.__h.liste),
  };
}
/** Gibt eine Funktion seite(viewport, mehr): eine einzige geladene Seite, bei jedem Aufruf mit frischem Kind (für viele Abschnitte statt je Abschnitt neu zu laden);
    pfade: Objekte der App, an denen Abschnitte etwas umbauen (siehe merke) */
function eineSeite(oeffne, pfade) {
  let p = null;
  return async (viewport, mehr) => {
    if (!p) { p = await oeffne(viewport); await einrichten(p); if (pfade) await p.evaluate((x) => window.__h.merke(x), pfade); }
    return frisch(p, { viewport, mehr });
  };
}
/** Beruhigungszeit: Sobald der Eingabebereich (sel) mit der Sperre erscheint, wird im Browser nach 250 und nach 900 ms App-Zeit nachgesehen
    (die Reihenfolge der Zeitgeber stimmt auch unter Last). tun() baut die Aufgabe auf. Ergebnis: [Zustand nach 250 ms, Zustand nach 900 ms] */
async function beruhigung(page, sel, tun) {
  await page.evaluate((s) => {
    window.__ruhe = [];
    const sieh = () => { const n = document.querySelector(s); window.__ruhe.push(n && { cls: n.classList.contains('k4-settling'), pe: getComputedStyle(n).pointerEvents }); };
    const o = new MutationObserver(() => { if (!document.querySelector(s)) return; o.disconnect(); setTimeout(sieh, 250); setTimeout(sieh, 900); });
    o.observe(document.body, { subtree: true, childList: true });
  }, sel);
  await tun();
  await page.waitForFunction(() => window.__ruhe.length === 2, null, { timeout: 8000 });
  return page.evaluate(() => window.__ruhe);
}
/** Antippen: das erste Mal je Art von Bedienelement (Attribut oder Klasse) mit einem echten Klick (Playwright), danach im Browser – mit derselben Vorprüfung:
    vorhanden, sichtbar, nicht gesperrt und in der Mitte nicht von etwas anderem verdeckt */
function tipper(page) {
  const echt = new Set();
  return async (sel) => {
    const art = sel.replace(/="[^"]*"/g, '');
    if (!echt.has(art)) { echt.add(art); await page.click(sel); return; }
    const fehler = await page.evaluate(async (s) => {
      let grund = '';
      for (let i = 0; i < 200; i++) {
        const n = document.querySelector(s);
        if (!n) grund = 'fehlt';
        else if (n.disabled) grund = 'gesperrt';
        else {
          let r = n.getBoundingClientRect();
          if (r.top < 0 || r.bottom > innerHeight) { n.scrollIntoView({ block: 'center' }); r = n.getBoundingClientRect(); }
          const x = r.left + r.width / 2, y = r.top + r.height / 2, oben = document.elementFromPoint(x, y);
          if (r.width > 0 && oben && (n === oben || n.contains(oben))) { n.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); return ''; }
          grund = 'verdeckt oder unsichtbar';
        }
        await new Promise((f) => setTimeout(f, 50));
      }
      return grund;
    }, sel);
    if (fehler) throw new Error('Antippen ' + sel + ': ' + fehler);
  };
}
/** Eine Runde mit dem Test-Löser zu Ende spielen (im Browser, ohne Umweg über Playwright); liefert alle verschiedenen Zustände von fn */
async function loeseRunde(page, fn = () => null, sekunden = 40) {
  await page.evaluate(`window.__h.verfolge(${fn})`);
  return page.evaluate(async (max) => {
    const LT = window.LT, bis = Date.now() + max * 6000;
    while (!LT.test.state().ended && Date.now() < bis) { if (LT.test.state().hasSolver) LT.test.solve(); await new Promise((r) => setTimeout(r, 60)); }
    const l = window.__h.liste; window.__h.spur = null;
    return l;
  }, sekunden);
}
const lesezeit = (page, an) => page.evaluate((x) => { window.__h.halten = !x; }, an);

/** Aus „Ausdruck im Browser“ + Bezeichnung wird eine Messung in allen Größen. LIB legt bad, chk … an; der Rumpf (body) meldet nach bad. */
function layout(page, views, LIB, bilder) {
  const G = groessen(page, views), bad = G.bad;
  const lauf = (g) => async (label, body, vorher = 0) => {
    try {
      if (vorher) await page.waitForTimeout(vorher);
      await page.evaluate(() => { window.__h.frost = true; }); // solange gemessen wird, steht das Spiel still
      await g.jede(label, `(async () => { ${LIB}\n${body}\n return bad.map((m) => LABEL + ': ' + m); })()`);
    } catch (e) { g.bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } finally { await page.evaluate(() => window.__h.auftauen()).catch(() => {}); }
  };
  return {
    bad, naechste: G.naechste, ergebnis: G.ergebnis,
    /** run(label, body, vorher): vorher = App-Zeit, die einmal vor dem Messen vergeht (Bewegungen nach dem Tippen); danach wird je Größe nur noch gemessen */
    run: lauf(G),
    /** Nur ein Teil der Größen (Aufgaben, die je nach Größe anders aufgebaut werden): tun(run) spielt in der ersten dieser Größen, run misst in genau diesen */
    async teil(namen, tun) {
      const vs = namen.map((n) => views.find((v) => v[0] === n)), alt = page.viewportSize();
      await page.setViewportSize(vs[0][1]);
      const T = groessen(page, vs);
      try { await tun(lauf(T)); } finally {
        // Funde ohne Größe (Abbruch) gehören zu jeder Größe dieses Teils
        T.ergebnis((vname, funde) => funde.forEach((f) => bad.push(f.startsWith(vname + ' ') ? f : vname + ' ' + f)));
        await page.setViewportSize(alt);
      }
    },
    /** Bilder zum Ansehen in allen Größen, nur wenn ein Ordner angegeben ist; vorher: Ausdruck, der je Größe vor dem Bild läuft (z. B. hinscrollen) */
    async shot(n, vorher, nur = null) {
      if (!bilder) return;
      const alt = page.viewportSize();
      fs.mkdirSync(bilder, { recursive: true });
      for (const [vname, vp] of views) {
        if (nur && !nur.includes(vname)) continue;
        await page.setViewportSize(vp);
        if (vorher) await page.evaluate(vorher).catch(() => {});
        await page.screenshot({ path: path.join(bilder, `${vname.replace('×', 'x')}-${n}.png`) }).catch(() => {});
      }
      await page.setViewportSize(alt);
    },
  };
}
/** Lese-Treppe: spielt mit dem Test-Löser bis zum Ende der Runde. zustand (Browser) nennt die Aufgabe oder Karte auf der Bühne (id, …) oder { end }. Jede wird im
    Browser mitgeschrieben, auch wenn sie nur ein paar Millisekunden steht. hook(zustand, gesehen) darf sie zuerst selbst bedienen; 'stop' bricht ab. */
async function sitzung(page, zustand, { hook, maxMs = 90000 }) {
  const seen = [], t0 = Date.now();
  await page.evaluate(`(() => {
    if (window.__lauf) window.__lauf.o.disconnect();
    const L = (window.__lauf = { liste: [], zuletzt: null, st: ${zustand} });
    L.sieh = () => { const z = L.st(); if (z.id && z.id !== L.zuletzt) { L.zuletzt = z.id; L.liste.push(z); } return z; };
    L.o = new MutationObserver(L.sieh); L.o.observe(document.body, { subtree: true, childList: true, attributes: true }); L.sieh();
  })()`);
  for (;;) {
    if (Date.now() - t0 > maxMs) throw new Error('Zeitüberschreitung nach ' + seen.length + ' Aufgaben, zuletzt ' + JSON.stringify(seen.slice(-2)));
    const st = await page.evaluate(async () => {
      const L = window.__lauf;
      for (let i = 0; i < 300; i++) {
        const z = L.sieh();
        if (L.liste.length) return L.liste.shift();
        if (z.end) return z;
        const c = document.querySelector('[data-test-correct]');
        if (c && !c.disabled && !document.querySelector('[data-lt=urteil]')) c.click(); // Tandem-Karten bedient nur der Haken (hook), sonst drängt sich ein „gelesen“ vor
        await new Promise((r) => setTimeout(r, 30));
      }
      return null;
    });
    if (!st) continue;
    if (st.end) return { seen };
    seen.push(st);
    if (hook && await hook(st, seen) === 'stop') return { seen, stopped: true };
  }
}
const welten = new WeakMap();
/** 3D-Insel ansehen: Eine Seite baut die ganze Welt einmal auf (das Teure); laufen mehrere Stationen im selben Job (gleiches env), geht dieselbe Seite nur noch zur
    nächsten Insel. started = LT.w3d.start(), f0 = Bilderzähler nach dem Hingehen (danach kommen mindestens zwei Bilder), errs = alle Fehler seit dem Laden */
async function insel3d(env, oeffne, gebiet) {
  const SLOW = { timeout: 90000 };
  if (!welten.has(env)) welten.set(env, (async () => {
    const page = await oeffne(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
    const started = await require('./drei').start(page);
    await page.waitForFunction(() => LT.w3d.stats.frames >= 2, null, SLOW).catch(() => {});
    return { page, errs, started };
  })());
  const w = await welten.get(env);
  await w.page.evaluate((g) => { LT.app.screen = null; LT.app.showArea(g); }, gebiet);
  await require('./drei').sehend(w.page); // die Insel selbst wird gezeichnet
  await w.page.waitForSelector('.game-card');
  const f0 = await w.page.evaluate(() => LT.w3d.stats.frames);
  await w.page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW).catch(() => {});
  return Object.assign({ f0 }, w);
}
module.exports = { sitzung, insel3d, tipper, eineSeite, beruhigung, loeseRunde, einrichten, frisch, spur, lesezeit, layout, RUECKMELDUNG };
