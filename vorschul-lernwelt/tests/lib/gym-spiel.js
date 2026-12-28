/* Gemeinsames Spielen und Messen der Stationsprüfungen (Suite „gym“).

   Die Bedienfunktionen einer Suite (start, play, clicks, wrongTwice …) sprechen nur mit `page`. Hier laufen sie wahlweise mit der echten
   Playwright-Seite oder ganz im Browser mit einer kleinen Nachbildung derselben Aufrufe (click, fill, $, $eval, waitForSelector …): Statt
   zwanzig Hin- und Rückwegen braucht eine Antwort dann einen. Der Klick der Nachbildung prüft wie Playwright, dass das Ziel sichtbar,
   bedienbar und an der Klickstelle nicht verdeckt ist, scrollt es sonst heran und wartet (Beruhigungszeit).

   const S = require('../lib/gym-spiel');
   await S.einbauen(page, { konstanten: { ID }, funktionen: { q, start, play, task, clicks } });
   await S.ruf(page, 'play', skill, lv, k)      läuft im Browser, gibt den Rückgabewert zurück
   const A = S.antworten(clicks); await A(page, t, given)   je Aufgabentyp und Lauf beim ersten Mal mit echten Klicks, danach im Browser
   const M = await S.messen(page, { knoepfe, ueberlauf, … }); await M.run('Auswahl');   alle sieben Größen
   const seite = S.eineSeite(() => openStation(env, HOCH)); const page = await seite.holen();   eine Seite für mehrere Abschnitte
   await S.fehlerweg(page, M, t, label)         falsch, messen, wieder falsch, Lösung messen

   Rückmeldungen stehen im Zeitraffer nur kurz da: Der Browser schreibt sie mit. S.rueckmeldung(page, 'ok') wartet auf die nächste nach
   der letzten Antwort (oder dem Start der Aufgabe) und gibt ihren Text zurück ('' = kam nicht). */
const groessen = require('./groessen');

const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

/* ======================= läuft im Browser ======================= */
function imBrowser() {
  if (window.__spiel) return;
  const S = (window.__spiel = { fb: [], ab: 0, f: {} });
  const k = window.__tempo || 1;
  const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
  const R = (n) => n.getBoundingClientRect();
  const GEDULD = 10000 * k; // zehn echte Sekunden
  const bis = async (fn, was, timeout) => {
    const ende = performance.now() + (timeout ? timeout * k : GEDULD);
    for (;;) {
      const x = fn();
      if (x) return x;
      if (performance.now() > ende) throw new Error('Zeit abgelaufen: ' + (typeof was === 'function' ? was() : was));
      await schlaf(12);
    }
  };
  S.bis = bis; S.schlaf = schlaf;

  /* ---- Rückmeldungen mitschreiben ---- */
  new MutationObserver((l) => {
    const n = l.map((m) => m.target).find((x) => x.classList && x.classList.contains('gy-fb'));
    if (!n || !n.firstChild) return;
    const art = /\bis-(ok|tip|miss)\b/.exec(n.className);
    if (!art) return;
    S.fb.push({ art: art[1], fehler: !!n.querySelector('b'), text: n.textContent, t: performance.now(), bild: art[1] === 'ok' && n.closest('.gy-wrap') && n.closest('.gy-wrap').cloneNode(true) });
    S.frisch = true;
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  /** nächste Rückmeldung einer der Arten seit der letzten Antwort */
  S.rueckmeldung = async (arten, timeout) => {
    const da = () => S.fb.slice(S.ab).find((x) => arten.includes(x.art));
    try { const x = await bis(da, 'Rückmeldung ' + arten, timeout); S.ab = S.fb.indexOf(x) + 1; S.letzte = x; return x.text; } catch (e) { return ''; } // jede zählt nur einmal
  };
  /** Texte der Teile sel, wie die Aufgabe bei der zuletzt abgeholten „Richtig“-Rückmeldung aussah (danach kommt schnell die nächste) */
  S.damals = (sel) => Array.from(S.letzte && S.letzte.bild ? S.letzte.bild.querySelectorAll(sel) : []).map((n) => n.textContent);
  /** wie rueckmeldung, mit der Art davor: 'is-ok Richtig!' */
  S.urteil = async () => { const x = await bis(() => S.fb[S.ab], 'Rückmeldung'); return 'is-' + x.art + ' ' + x.text; };
  /** Nach dem ersten Fehler nimmt der Rahmen 500 ms lang keine Antwort an (Doppeltippen) */
  S.zweiterVersuch = async () => {
    const x = S.fb[S.fb.length - 1];
    if (x) while (performance.now() < x.t + 620) await schlaf(15);
  };

  /* Der Rahmen holt die Rückmeldung einmal im nächsten Bild in die Ansicht (toView in _rahmen.js). Diese Funktion wird gemerkt, damit sie
     nach dem Umstellen der Größe noch einmal laufen kann – so wird das Verhalten der App in jeder Größe geprüft, nicht nachgebaut. */
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = (f) => { if (/is-stick/.test(f.toString())) S.zeigen = f; return raf(f); };

  /* ---- die Seite, wie Playwright sie anbietet ---- */
  const alle = (sel) => {
    const m = / >> nth=(\d+)$/.exec(sel), l = document.querySelectorAll(m ? sel.slice(0, m.index) : sel);
    return m ? Array.from(l).slice(Number(m[1]), Number(m[1]) + 1) : Array.from(l);
  };
  const sichtbar = (n) => { const r = R(n); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden'; };
  function druecke(ziel, x, y) {
    const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, pointerId: 99, isPrimary: true, pointerType: 'mouse', view: window };
    const unten = Object.assign({ buttons: 1 }, o);
    if (ziel.dispatchEvent(new PointerEvent('pointerdown', unten)) && ziel.dispatchEvent(new MouseEvent('mousedown', unten))) {
      const f = ziel.closest('button, input, textarea, [tabindex]');
      if (f) f.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur();
    }
    ziel.dispatchEvent(new PointerEvent('pointerup', o));
    ziel.dispatchEvent(new MouseEvent('mouseup', o));
    return (z) => z.dispatchEvent(new MouseEvent('click', o));
  }
  async function click(sel, o = {}) {
    let grund = '';
    const treffer = await bis(() => {
      const n = alle(sel)[0];
      if (!n) { grund = 'nicht da'; return null; }
      if (!sichtbar(n)) { grund = 'nicht sichtbar'; return null; }
      if (n.disabled) { grund = 'gesperrt'; return null; }
      for (const lage of [null, 'nearest', 'center', 'end', 'start']) {
        if (lage) n.scrollIntoView({ block: lage, inline: 'nearest' });
        const r = R(n), p = o.position, x = p ? r.left + n.clientLeft + p.x : r.left + r.width / 2, y = p ? r.top + n.clientTop + p.y : r.top + r.height / 2;
        const h = document.elementFromPoint(x, y);
        if (h && n.contains(h)) return { n, h, x, y };
        grund = 'verdeckt von ' + (h ? h.getAttribute('class') || h.tagName : 'nichts (nicht im Bild)');
        if (n.closest('.k4-settling')) return null;
      }
      return null;
    }, () => `Klick auf ${sel}: ${grund}`);
    const los = druecke(treffer.h, treffer.x, treffer.y);
    los(treffer.h.isConnected ? treffer.h : treffer.n);
    await Promise.resolve();
  }
  async function fill(sel, text) {
    const n = await bis(() => { const x = alle(sel)[0]; return x && sichtbar(x) && !x.disabled && !x.readOnly ? x : null; }, 'Feld ' + sel);
    n.focus({ preventScroll: true });
    Object.getOwnPropertyDescriptor(n.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(n, text);
    n.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
  }
  const eines = (sel) => { const n = alle(sel)[0]; if (!n) throw new Error('nicht da: ' + sel); return n; };
  const page = (S.seite = {
    click, fill,
    $: async (sel) => alle(sel)[0] || null,
    $eval: async (sel, fn, a) => fn(eines(sel), a),
    $$eval: async (sel, fn, a) => fn(alle(sel), a),
    evaluate: async (fn, a) => fn(a),
    isVisible: async (sel) => { const n = alle(sel)[0]; return !!n && sichtbar(n); },
    waitForSelector: (sel, o) => bis(() => alle(sel).find(sichtbar), sel, o && o.timeout),
    waitForFunction: (fn, a, o) => bis(() => fn(a), 'Bedingung ' + fn.toString().slice(0, 80), o && o.timeout),
    waitForTimeout: schlaf,
    locator: (sel) => ({ scrollIntoViewIfNeeded: async () => { const n = eines(sel), r = R(n); if (r.top < 0 || r.bottom > innerHeight) n.scrollIntoView({ block: 'center' }); } }),
    mouse: { click: async (x, y) => { const h = document.elementFromPoint(x, y); if (h) druecke(h, x, y)(h); } },
  });
  S.f.klick = (p, sel) => p.click(sel);
  /** Erklärkarte schließen und die Aufgabe zurückgeben */
  S.f.aufgabe = async (p) => { await p.click('.gy-card [data-act="start"]'); await p.waitForSelector('.gy-wrap'); return S.f.task(p); };
  S.ruf = async (name, args) => {
    if (/^(clicks|start|play)$/.test(name)) S.ab = S.fb.length;
    const w = await S.f[name](page, ...args);
    return w instanceof Node ? true : w;
  };

  /* ---- Stylesheets anderer Spiele abschalten ----
     Beim Umstellen der Größe wertet der Browser alle 77 Stylesheets neu aus; das ist die teuerste Arbeit beim Messen. Abgeschaltet wird nur,
     was hier nichts bewirken kann: Jeder Selektor des Blatts verlangt eine Klasse, die auf der Seite nicht vorkommt. Am Ende prüft
     S.gespart() das noch einmal gegen alle Klassen, die während der Messung vorgekommen sind. */
  const klassen = new Set();
  const merkeKlassen = () => { for (const n of document.getElementsByTagName('*')) { for (const c of n.classList) klassen.add('.' + c); if (n.id) klassen.add('#' + n.id); } };
  const wirkt = (blatt, bekannt = klassen) => { // Selektoren, die nur Bekanntes verlangen
    const treffer = [];
    const lies = (regeln) => { for (const r of regeln) {
      if (r.cssRules && !r.selectorText) lies(r.cssRules);
      if (r.type === CSSRule.FONT_FACE_RULE) treffer.push('@font-face');
      if (r.selectorText) r.selectorText.replace(/:not\([^)]*\)/g, '').split(',').forEach((x) => { if ((x.match(/[.#][A-Za-z_][\w-]*/g) || []).every((c) => bekannt.has(c))) treffer.push(x.trim()); });
    } };
    lies(blatt.cssRules);
    return treffer;
  };
  const namen = (blatt) => Array.from(blatt.cssRules).filter((r) => r.type === CSSRule.KEYFRAMES_RULE).map((r) => r.name);
  const text = (blatt) => Array.from(blatt.cssRules).map((r) => r.cssText).join('');
  let aus = [];
  S.sparen = (behalten) => {
    merkeKlassen();
    const alleB = Array.from(document.styleSheets), wie = (b) => (b.ownerNode && (b.ownerNode.getAttribute('data-href') || b.ownerNode.getAttribute('href'))) || '';
    // was kommen wird: alle Klassen aus den Blättern der Station und des Rahmens
    const kommt = new Set(klassen);
    alleB.filter((b) => /k4|gym/.test(wie(b)) && behalten.includes(wie(b))).forEach((b) => (text(b).replace(/\{[^{}]*\}/g, ' ').match(/[.#][A-Za-z_][\w-]*/g) || []).forEach((c) => kommt.add(c)));
    aus = alleB.filter((b) => wie(b) && !behalten.includes(wie(b)) && !wirkt(b, kommt).length);
    const rest = alleB.filter((b) => !aus.includes(b)).map(text).join('');
    aus = aus.filter((b) => !namen(b).some((n) => rest.includes(n)));
    aus.forEach((b) => { b.disabled = true; });
    return aus.length;
  };
  S.gespart = () => aus.map((b) => wirkt(b)[0]).filter(Boolean).map((x) => 'abgeschaltetes Stylesheet hätte gewirkt: ' + x);

  /* ---- Messen in der eingestellten Größe ---- */
  const bild = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  S.ruhe = async () => {
    // Einblenden, Wackeln und Übergänge ans Ende setzen: sonst wird mitten in der Bewegung gemessen
    await bild();
    document.getAnimations().forEach((a) => { const t = a.effect && a.effect.getTiming(); if (t && t.iterations !== Infinity && a.playState !== 'finished') try { a.finish(); } catch (e) { /* egal */ } });
  };
  /** S.mass: { css: Stylesheet der Station; knoepfe, ueberlauf: Selektoren; floAus: ausgeblendeter Flo zählt nicht; endlos: endlose Animationen melden; nurSichtbar: Überlauf nur bei
      Sichtbarem; ohneFelder: Überlauf nicht bei Eingabefeldern; treffer: vorher Beruhigungszeit abwarten; fbFrei: Rückmeldung darf nicht verdeckt sein } */
  S.pruefe = async (label) => {
    const M = S.mass, bad = [], W = innerWidth, H = innerHeight;
    if (M.treffer) for (let i = 0; i < 40 && document.querySelector('.k4-settling'); i++) await schlaf(50); // solange nimmt die Aufgabe keine Berührung an
    await S.ruhe();
    const $$ = (sel) => Array.from(document.querySelectorAll(sel)), chk = (c, m) => { if (!c) bad.push(label + ' ' + (typeof m === 'function' ? m() : m)); };
    const st = document.querySelector('.stage');
    const box = (n) => { const r = R(n); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); };
    st.scrollTop = 0;
    if (S.stelle !== label) { S.stelle = label; merkeKlassen(); }
    const sb = R(st);
    const kopf = document.querySelector('.gy-q') || document.querySelector('.gy-card-title') || document.querySelector('.k4-pick-title');
    chk(kopf && R(kopf).left >= -1 && R(kopf).right <= W + 1 && R(kopf).top >= sb.top - 1, () => 'Überschrift/Frage abgeschnitten ' + (kopf && box(kopf)) + ' Bühne ' + Math.round(sb.top));
    const rollt = st.scrollHeight > st.clientHeight + 1;
    if (rollt) chk(/auto|scroll/.test(getComputedStyle(st).overflowY), 'ragt über die Bühne, ohne zu scrollen');
    chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1 && st.scrollWidth <= st.clientWidth + 1, 'scrollt seitlich');
    /* Bedienelemente: groß genug und bei ganz oben, ganz unten oder mittig gescrollter Bühne vollständig im Bild und nicht unter Flo.
       Erst alle oben messen, dann den Rest unten, dann einzeln: gleiche Aussage, aber nicht für jeden Knopf dreimal scrollen. */
    const m = LT.ui.mascot && LT.ui.mascot();
    const flo = () => { if (!m || (M.floAus && getComputedStyle(m).visibility === 'hidden')) return null; const r = R(m); return { left: r.left + r.width * 0.08, right: r.right - r.width * 0.12, top: r.top + r.height * 0.04, bottom: Math.min(r.bottom, H) }; };
    const name = (n) => n.getAttribute('class') || n.getAttribute('data-hit') || n.tagName;
    let letzte = '';
    const gut = (n, f) => {
      const r = R(n), imBild = r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1;
      const unterFlo = f && Math.min(r.right, f.right) - Math.max(r.left, f.left) > 2 && Math.min(r.bottom, f.bottom) - Math.max(r.top, f.top) > 2;
      if (imBild && r.top >= sb.top - 1 && r.bottom <= sb.bottom + 1 && !unterFlo) return true;
      letzte = (imBild ? 'unter Flo oder aus der Bühne ' : 'nicht im Bild ') + box(n);
      return false;
    };
    const teile = $$(M.knoepfe).filter((n) => R(n).width > 0 && getComputedStyle(n).visibility !== 'hidden');
    teile.forEach((n) => { const r = R(n); chk(r.width >= 43.5 && r.height >= 43.5, () => name(n) + ' zu klein ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
    let f = flo(), rest = teile.filter((n) => !gut(n, f));
    if (rest.length) { st.scrollTop = st.scrollHeight; f = flo(); rest = rest.filter((n) => !gut(n, f)); }
    rest.forEach((n) => {
      st.scrollTop = 0;
      const r0 = R(n);
      st.scrollTop = Math.max(0, Math.round(r0.top + r0.height / 2 - (sb.top + sb.height / 2)));
      chk(gut(n, flo()), () => name(n) + ' ' + letzte);
    });
    st.scrollTop = 0;
    $$(M.ueberlauf).forEach((n) => { if (n.tagName !== 'INPUT' || !M.ohneFelder) if (!M.nurSichtbar || R(n).width > 0) chk(n.scrollWidth <= n.clientWidth + 1, () => (n.className || n.tagName) + ' Inhalt ragt heraus ' + n.scrollWidth + '>' + n.clientWidth); });
    if (M.endlos) $$('.stage *').forEach((e) => { const c = getComputedStyle(e); if (c.animationName !== 'none' && c.animationIterationCount.split(',').includes('infinite')) chk(false, 'endlose Animation ' + e.getAttribute('class')); });
    if (S.extra) S.extra({ $$, R, chk, box, st, W, H, label });
    st.scrollTop = 0;
    return bad;
  };
  /** Rückmeldung nach dem Fehler im Bild? Erst so, wie der Rahmen sie beim Antworten hingestellt hat, danach in jeder Größe von ganz oben und ganz unten aus neu geholt */
  S.fbImBild = async (label) => {
    const bad = [], st = document.querySelector('.stage');
    await S.ruhe();
    const schau = (wie) => {
      const n = document.querySelector('.gy-fb'), f = R(n), s = R(st);
      let m = f.top >= s.top - 2 && (f.bottom <= s.bottom + 2 || f.top <= s.top + 24 || f.height > s.height - 24) ? '' : [f.top, f.bottom, s.top, s.bottom].map(Math.round).join(',');
      if (!m && S.mass.fbFrei) {
        const y = [f.top + 6, Math.min(f.bottom, s.bottom - 70) - 6].filter((v) => v > f.top && v < f.bottom);
        const hit = y.map((v) => document.elementFromPoint(f.left + f.width / 2, v)).find((h) => h && !n.contains(h) && h !== n && !h.closest('.gy-foot'));
        if (hit) m = 'verdeckt von ' + (hit.getAttribute('class') || hit.tagName);
      }
      if (m) bad.push(`${label}: Rückmeldung nach dem Fehler nicht im Bild (${wie}) ${m}`);
    };
    if (S.frisch) { schau('wie gespielt'); S.frisch = false; }
    if (!S.zeigen) return bad.concat(label + ': Rahmen holt die Rückmeldung nicht in die Ansicht (toView nicht gefunden)');
    [[0, 'von oben'], [st.scrollHeight, 'von unten']].forEach(([y, wie]) => { st.scrollTop = y; S.zeigen(performance.now()); schau(wie); });
    return bad;
  };
}

/* ======================= in Node ======================= */
const quelle = (f) => `(${f.toString()})`;
/** Bedienfunktionen der Suite in die Seite legen. Sie dürfen nur `page`, ihre Argumente, die Konstanten und einander benutzen. */
async function einbauen(page, o = {}) {
  await page.evaluate(imBrowser);
  const c = Object.entries(o.konstanten || {}).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};`).join('\n');
  const f = Object.entries(o.funktionen || {}).map(([k, v]) => `const ${k} = ${quelle(v)};`).join('\n');
  await page.evaluate(`(() => { ${c}\n${f}\n Object.assign(window.__spiel.f, { ${Object.keys(o.funktionen || {}).join(', ')} }); })()`);
  return page;
}
const ruf = (page, name, ...args) => page.evaluate(([n, a]) => window.__spiel.ruf(n, a), [name, args]);
/** Antwort eingeben: je Aufgabentyp beim ersten Mal mit echten Klicks (echt: immer), danach im Browser */
function antworten(clicks) {
  const gesehen = new Set();
  const f = async function antwort(page, t, given, echt) {
    try {
      if (!echt && gesehen.has(t.type)) return await ruf(page, 'clicks', t, given);
      gesehen.add(t.type);
      await page.evaluate(() => { window.__spiel.ab = window.__spiel.fb.length; });
      await clicks(page, t, given);
    } catch (e) { throw new Error(`Eingabe ${t.type} „${t.q}“ → ${JSON.stringify(given)}: ${String(e.message || e).split('\n')[0]}`); }
  };
  f.neu = () => gesehen.clear(); // zu Beginn jedes Laufs: wieder zuerst echte Klicks
  return f;
}
const rueckmeldung = (page, arten, timeout) => page.evaluate(([a, z]) => window.__spiel.rueckmeldung(a, z), [[].concat(arten), timeout || 0]);
const damals = (page, sel) => page.evaluate((x) => window.__spiel.damals(x), sel);
const urteil = (page) => page.evaluate(() => window.__spiel.urteil());
const zweiterVersuch = (page) => page.evaluate(() => window.__spiel.zweiterVersuch());

/** Eine Seite für alle Abschnitte von „spielen“ (jeder Seitenaufruf kostet zwei Sekunden Rechenzeit). holen() setzt Lernstand und Vorgaben zurück;
    nach einem abgebrochenen Abschnitt weg() rufen, dann bekommt der nächste eine frische Seite. */
function eineSeite(oeffnen) {
  let p = null;
  return {
    async holen() {
      if (!p) p = await oeffnen();
      else await p.evaluate(() => { LT.progress.profile.k4.skills = {}; Object.assign(window, { __lv: 0, __k: null, __lang: 0, __f: null, __id: null, __seed: 0, __ton: false }); });
      return p;
    },
    async weg() { const x = p; p = null; if (x) await x.context().close().catch(() => {}); },
  };
}

/** Zweite falsche Antwort: Bei „eine Antwort“ ist die erste falsche jetzt gesperrt, also eine andere */
const andere = (page, t) => (/^choice$|-wahl$/.test(t.type) && !Array.isArray(t.solution) ? page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.solution) : t.wrong);
/** falsch → Rückmeldung und alles messen → noch einmal falsch → Lösung messen */
async function fehlerweg(page, M, t, label, o = {}) {
  await ruf(page, 'clicks', t, t.wrong);
  if (!(await rueckmeldung(page, ['tip', 'miss']))) throw new Error('keine Rückmeldung auf die falsche Antwort');
  await M.fehler(label, ' nach Fehler');
  if (!(await page.$('.gy-fb.is-tip'))) return;
  const noch = await (o.nochmal || andere)(page, t);
  await zweiterVersuch(page);
  await ruf(page, 'clicks', t, noch);
  if (!(await rueckmeldung(page, 'miss'))) throw new Error('keine Lösung nach dem zweiten Fehler');
  await M.fehler(label, ' Lösung');
}

/** Alle sieben Größen an jeder Stelle messen (tests/lib/groessen.js). mass: siehe S.pruefe; extra: Funktion, die im Browser läuft */
async function messen(page, mass, views = VIEWS) {
  const G = groessen(page, views), extra = mass.extra;
  await page.evaluate((m) => { window.__spiel.mass = m; }, Object.assign({}, mass, { extra: undefined }));
  if (extra) await page.evaluate(`window.__spiel.extra = ${quelle(extra)}`);
  // Nichts malen: Ohne Grafikkarte kostet das die meiste Rechenzeit. Durchsichtiges behält Maße und Klickbarkeit.
  if (!mass.malen) await page.addStyleTag({ content: 'html{opacity:0!important}' });
  await page.evaluate((b) => window.__spiel.sparen(b), ['css/base.css', 'css/theme.css', 'css/k4.css', 'css/gym.css', mass.css]);
  const ergebnis = G.ergebnis;
  return Object.assign(G, {
    async ergebnis(melde) { G.bad.push(...(await page.evaluate(() => window.__spiel.gespart()))); ergebnis(melde); },
    run: (label) => G.jede(label, 'window.__spiel.pruefe(LABEL)'),
    /** nach einer falschen Antwort: Rückmeldung im Bild, dann alles messen */
    fehler: (label, zusatz) => G.jede(label, `(async (l) => (await window.__spiel.fbImBild(l + ${JSON.stringify(zusatz)})).concat(await window.__spiel.pruefe(l + ${JSON.stringify(zusatz)})))(LABEL)`),
    /** eigener Ausdruck je Größe: Funktion (label, H) im Browser, liefert Funde */
    eigen: (label, fn) => G.jede(label, `(${fn.toString()})(LABEL, window.__spiel)`),
  });
}

/** Layoutprüfung einer Station in allen Größen: Auswahl, dann je Stelle Aufgabe (und Karte), Zusatz, Fehler und Lösung.
    o: { id, mass, stellen: [{ label, start: [Argumente für start()], karte, setze: {__lang: 25} }], views,
         art: (t) => Zusatz zum Namen der Stelle, zusatz: async (t, stelle, M), fehler: (t, stelle) => Fehlerweg spielen?, nochmal }.
    melde(Größe, Funde) */
async function layout(page, o, melde) {
  const M = await messen(page, o.mass, o.views);
  await page.evaluate((id) => { window.__lv = 0; LT.ui.gateReset(); LT.app.screen = null; LT.test.start(id); }, o.id);
  await page.waitForSelector('.gy-pick');
  await M.run('Auswahl');
  for (const s of o.stellen) {
    try {
      await M.naechste(); // jede Aufgabe beginnt in einer anderen Größe, danach werden alle gemessen
      if (s.setze) await page.evaluate((x) => { Object.assign(window, x); }, s.setze);
      await ruf(page, 'start', ...s.start);
      await page.waitForSelector('.gy-card');
      if (s.karte) await M.run(s.label + ' Karte');
      const t = await ruf(page, 'aufgabe'), name = s.label + (o.art ? ' ' + o.art(t) : '');
      await M.run(name);
      if (o.zusatz) await o.zusatz(t, s, M);
      if (o.fehler(t, s)) await fehlerweg(page, M, t, name, o);
    } catch (e) { M.bad.push(s.label + ' abgebrochen: ' + String(e.message || e).split('\n').slice(0, 3).join(' ')); }
  }
  await M.ergebnis((groesse, b) => melde(groesse, !b.length, b.length + ' Funde: ' + Array.from(new Set(b)).slice(0, 8).join(' | ')));
  if (M.bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(M.bad)).join('\n'));
}

module.exports = { VIEWS, einbauen, ruf, antworten, rueckmeldung, damals, urteil, zweiterVersuch, eineSeite, andere, fehlerweg, messen, layout };
