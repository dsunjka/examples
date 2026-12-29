/* Helfer für die Prüfungen der Klasse-4-Stationen Geometrie, Wortarten und Fälle, Schreib-Schmiede (tests/suites/{geometrie,wortarten4,schreiben}.js).
   Eine Aufgabe lässt sich ohne Runde direkt aufrufen: springe(page, { id, skill, lv, seed }) – in der Schreib-Schmiede zählt seed die Aufgaben der
   Stufe durch (S.liste). Danach steht sie in LT.gym.now bzw. LT.k4.schreib.now. */
const { kid, entry, registry, open } = require('../suites/profiles-lib');

const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

/** Seite mit einem zehnjährigen Kind der Lernstufe Klasse 4. page.fehler sammelt Fehler der Seite. */
async function oeffne(env, o = {}) {
  const page = await open(env, Object.assign({ picked: true, viewport: VIEWS[1][1],
    local: { profile: kid(7, { name: 'Mia', settings: SETTINGS_K4 }), profiles: registry([Object.assign(entry('p1', 'Mia', '🦊', 1), { age: 10 })]) } }, o));
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.fehler.push(m.text()); });
  await page.evaluate(() => {
    const S = LT.k4.schreib, gen = S.gen;
    S.gen = (skill, lv) => { const f = window.__f; if (!f) return gen(skill, lv); const l = S.liste(skill, f.lv), x = l[f.seed % l.length]; return S.build(skill, x.k, x.p); };
    Object.keys(LT.gym.stations).filter((id) => LT.gym.stations[id].grade === 4).forEach((id) => LT.gym.stations[id].skills.forEach((s) => {
      const g = s.gen;
      s.gen = (lv, R, fix) => (window.__f ? g(window.__f.lv, LT.gym.rng(window.__f.seed), fix) : g(lv, R, fix));
    }));
  });
  return page;
}
/** Spiel starten (Auswahl der Fertigkeit), optional gleich eine Fertigkeit wählen; e.lv und e.seed legen die Aufgaben fest */
async function starte(page, e) {
  await page.evaluate((x) => {
    window.__f = x.lv ? { lv: x.lv, seed: x.seed } : null;
    LT.gym.now = null; LT.k4.schreib.now = null;
    LT.ui.gateReset(); LT.app.screen = null; LT.test.start(x.id);
  }, e);
  await page.waitForSelector('.k4-pick');
  if (e.skill) await page.click(`.k4-skill[data-skill="${e.skill}"]`);
}
/** Direkt in eine Aufgabe: { id, skill, lv, seed }. Die Erklärkarte wird geschlossen. */
async function springe(page, e) {
  await starte(page, e);
  await page.waitForSelector('.gy-card, .gy-wrap, .ss-wrap');
  if (await page.$('.gy-card')) await page.click('.gy-card [data-act="start"]');
  await page.waitForSelector('.gy-wrap, .ss-wrap');
  await page.waitForFunction(() => !document.querySelector('.k4-settling'));
}

/** tun() gibt eine Antwort ab; wartet, bis sie für die Fertigkeit als richtig gezählt ist (die Rückmeldung selbst steht nur kurz da) */
async function richtig(page, skill, tun) {
  const ok = () => page.evaluate((k) => (((LT.progress.profile.k4 || {}).skills || {})[k] || { ok: 0 }).ok, skill);
  const vor = await ok();
  await tun();
  await page.waitForFunction(([k, n]) => (((LT.progress.profile.k4 || {}).skills || {})[k] || { ok: 0 }).ok > n, [skill, vor], { timeout: 8000 });
}

/** Prüfungen im Browser: alles erreichbar, Ziele ≥ 44 px, nichts scrollt seitlich. Für groessen().jede(label, PRUEFE). mehr: weitere Selektoren für „Inhalt ragt heraus“. */
const pruefe = (mehr = '') => `(async () => {
  const W = innerWidth, H = innerHeight, R = (n) => n.getBoundingClientRect(), bad = [], label = LABEL;
  const chk = (c, m) => { if (!c) bad.push(label + ' ' + m); };
  const bild = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  for (let i = 0; i < 40 && document.querySelector('.k4-settling'); i++) await bild();
  await bild();
  const st = document.querySelector('.stage'), sb = R(st), name = (n) => (n.getAttribute('class') || n.tagName) + ' ' + (n.textContent || '').trim().slice(0, 18);
  const sicht = (n) => R(n).width > 0 && getComputedStyle(n).visibility !== 'hidden';
  st.scrollTop = 0;
  chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1 && st.scrollWidth <= st.clientWidth + 1, 'scrollt seitlich');
  if (st.scrollHeight > st.clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(st).overflowY), 'ragt über die Bühne, ohne zu scrollen');
  [...st.querySelectorAll('button, input, textarea, [data-hit]')].filter(sicht).forEach((n) => {
    const s = R(n);
    chk(s.width >= 43.5 && s.height >= 43.5, name(n) + ' zu klein ' + Math.round(s.width) + 'x' + Math.round(s.height));
    const innen = n.closest('[data-rollt]'); // Kasten, der selbst rollt (Plan und Wörter im Schreibheft)
    if (innen) innen.scrollTop += R(n).top + s.height / 2 - (R(innen).top + R(innen).height / 2);
    const quer = n.closest('[data-rolltquer]'); // Zeile, die selbst seitlich rollt (Wortgruppen in der Klappe)
    if (quer) quer.scrollLeft += R(n).left + s.width / 2 - (R(quer).left + R(quer).width / 2);
    st.scrollTop = 0;
    st.scrollTop = Math.max(0, Math.round(R(n).top + s.height / 2 - (sb.top + sb.height / 2)));
    const r = R(n);
    chk(r.left >= -1 && r.right <= W + 1 && r.top >= sb.top - 1 && r.bottom <= Math.min(H, sb.bottom) + 1, name(n) + ' nicht erreichbar ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
  });
  st.scrollTop = 0;
  [...st.querySelectorAll('button, .k4-fb, .k4-chip, .k4-q, .gy-card${mehr ? ', ' + mehr : ''}')].filter(sicht).forEach((n) => chk(n.scrollWidth <= n.clientWidth + 1, name(n) + ' Inhalt ragt heraus'));
  [...st.querySelectorAll('input, textarea')].filter(sicht).forEach((n) => chk(parseFloat(getComputedStyle(n).fontSize) >= 16, name(n) + ' Schrift unter 16 px'));
  [...st.querySelectorAll('*')].forEach((e) => { const c = getComputedStyle(e); if (c.animationName !== 'none' && c.animationIterationCount.split(',').includes('infinite')) bad.push(label + ' endlose Animation ' + e.getAttribute('class')); });
  return bad;
})()`;

/** Fremde Eckpunkte über der Standfläche eines Wahrzeichens (plus 10 cm) → [Text]; leer = der Platz ist frei. Seite mit ?3d=1, Insel offen. */
const belegt = (page, insel, name) => page.evaluate(([id, wer]) => {
  const isl = LT.w3d.islands[id], root = isl && (isl.group || isl), T = LT.w3d.THREE || window.THREE;
  if (!root || !T) return ['keine Insel'];
  root.rotation.y = 0;
  root.updateMatrixWorld(true);
  const ich = root.children.filter((c) => c.name === wer);
  if (ich.length !== 1) return [ich.length + ' mal ' + wer];
  const b = new T.Box3().setFromObject(ich[0]), m = 0.1, out = [];
  root.children.forEach((c) => {
    if (c === ich[0] || c.name === 'wiese') return;
    let n = 0;
    c.traverse((o) => {
      const pos = o.isMesh && o.geometry && o.geometry.attributes.position, v = new T.Vector3();
      for (let i = 0; pos && i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (v.x > b.min.x - m && v.x < b.max.x + m && v.z > b.min.z - m && v.z < b.max.z + m && v.y > b.min.y + 0.15) n++; }
    });
    if (n) out.push((c.name || '?') + ' ' + n + ' Eckpunkte');
  });
  return out;
}, [insel, name]);
/** 3D-Welt starten und eine Insel zeigen (Seite mit query '&unlock=real&3d=1') → true, wenn Bilder laufen */
async function insel3d(page, id) {
  const SLOW = { timeout: 90000 };
  await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
  const an = await page.evaluate(() => LT.w3d.start());
  await page.waitForFunction(() => LT.w3d.stats.frames >= 2, null, SLOW);
  await page.evaluate((x) => { LT.app.screen = null; LT.app.showArea(x); }, id);
  await page.waitForSelector('.game-card');
  const f0 = await page.evaluate(() => LT.w3d.stats.frames);
  await page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW);
  return an === true;
}

module.exports = { VIEWS, oeffne, starte, springe, richtig, pruefe, belegt, insel3d };
