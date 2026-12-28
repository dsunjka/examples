/* ==========================================================================
   Station „Geometrie“ (Klasse 4). Jobs in tests/suites/checks.js, Suite klasse4:
     node tests/smoke.js --suite=klasse4 --job=geo-logik,geo-spielen,geo-layout --workers=1
   - logik:   Eigenschaftsprüfung in Node (tests/lint-geo.js), ohne Browser. Was hier geprüft ist, wird im Browser nicht wiederholt.
   - spielen: Karte auf der Insel, Startstufe mit zehn Jahren; jede Bedienart mit echten Tippern richtig gelöst, falsch bis zur
              Lösung mit den Farben im Bild; dazu Ziehen, Säulen, Absetzen, Rückgängig, Leeren, Tastatur, Unterbrechungen, Hinweise ohne Fehlversuch
   - layout:  eine Seite, sieben Größen (tests/lib/groessen.js); Aufgaben direkt aus Fertigkeit, Stufe und Startwert
   Der 3D-Platz steht in tests/suites/knobel.js („welt“).
   ========================================================================== */
const groessen = require('../lib/groessen');
const { VIEWS, oeffne, starte, springe, richtig, pruefe } = require('../lib/k4-station');
const { res } = require('./profiles-lib');

const ID = 'geometrie';
/** Je Bedienart eine Aufgabe: [Fertigkeit, Stufe, Startwert, Art aus geo-tasks.js] */
const SPIEL = [
  ['geonetz', 3, 1, 'ergaenzen-reihe'], ['geobau', 3, 1, 'bauplan-3'], ['geobau', 4, 2, 'ansicht-rechts'], ['geobau', 7, 2, 'ansicht-plan'], ['geobau', 8, 2, 'plan-ansichten'],
  ['geosym', 1, 2, 'zellen-senkrecht'], ['geosym', 3, 1, 'ergaenzen-senkrecht'], ['geosym', 4, 2, 'achsen-zeichnen-4'], ['geosym', 7, 1, 'kaestchen-dazu'], ['geosym', 8, 1, 'zwei-achsen'], ['geosym', 8, 2, 'vieleck-achsen'],
  ['geomass', 3, 5, 'figur-gross'], ['geolage', 4, 1, 'parallele-diagonal'], ['geolage', 8, 1, 'rechteck-ergaenzen'], ['geoflaeche', 3, 3, 'rechteck-flaeche'], ['geoflaeche', 7, 1, 'ansetzen-gleich'],
  ['geonetz', 2, 2, 'gegen-reihe'], ['geolage', 3, 3, 'winkel-alle'], ['geonetz', 1, 1, 'netz-finden-1'], ['geolage', 7, 2, 'vierecke-wahl'], ['geobau', 5, 2, 'fehlende'], ['geomass', 7, 2, 'falsche-ecke'],
];
/** Fürs Layout: dazu die größten Felder, lange Fragen mit Bild, Namen am Rand, alle Formen von Bildantworten */
const LAYOUT = SPIEL.concat([
  ['geobau', 5, 1, 'bauplan-5'], ['geonetz', 5, 11, 'gegen-ecke'], ['geonetz', 5, 3, 'deckungsgleich'], ['geonetz', 8, 2, 'kante'], ['geonetz', 7, 2, 'wuerfelbild'], ['geonetz', 4, 12, 'ergaenzen-treppe'],
  ['geobau', 1, 2, 'plan-wahl'], ['geomass', 3, 1, 'figur-klein'], ['geomass', 1, 1, 'bild-wahl'], ['geomass', 4, 1, 'massstab'], ['geolage', 2, 4, 'parallel-gitter'],
  ['geolage', 6, 1, 'senkrechte-schraeg'], ['geokoerper', 7, 5, 'quadernetz'], ['geokoerper', 7, 28, 'quadernetz'], ['geokoerper', 2, 7, 'eigenschaft'], ['geokoerper', 6, 2, 'kanten-paar'], ['geoflaeche', 3, 1, 'flaeche-umfang'], ['geonetz', 8, 1, 'kippen-lang'], ['geosym', 2, 1, 'zellen-waagerecht'],
  ['geobau', 3, 2, 'ansicht-wahl'], ['geokoerper', 1, 11, 'benennen'], ['geokoerper', 5, 2, 'draht-quader'],
]);

/* ---------------- echte Bedienung: antippen wie das Kind (Maus an der Stelle auf dem Schirm, nicht click() am Element) ---------------- */
const stelle = (page, sel) => page.evaluate((s) => {
  const n = document.querySelector(s);
  n.scrollIntoView({ block: 'center' });
  const r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, oben = document.elementFromPoint(x, y);
  return { x, y, frei: !!oben && (oben === n || n.contains(oben) || oben.contains(n)) };
}, sel);
async function tipp(page, sel) {
  const p = await stelle(page, sel);
  if (!p.frei) throw new Error(sel + ' ist verdeckt');
  await page.mouse.click(p.x, p.y);
}
/** Antwort eingeben, ohne abzugeben */
async function eingeben(page, t, g) {
  if (t.type === 'geo-zellen') {
    if (await page.$('[data-act="leeren"]:not([disabled])')) await tipp(page, '[data-act="leeren"]');
    const z = g.split('/').map((s) => s.split('').map(Number));
    for (let y = 0; y < z.length; y++) for (let x = 0; x < z[y].length; x++) {
      if (t.saeulen) { if (z[y][x]) await tipp(page, `[data-zelle="${x},${z[y][x]}"]`); } else for (let i = 0; i < z[y][x]; i++) await tipp(page, `[data-zelle="${x},${y}"]`);
    }
  } else if (t.type === 'geo-punkte') {
    if (await page.$('[data-act="leeren"]:not([disabled])')) await tipp(page, '[data-act="leeren"]');
    const von = () => page.evaluate(() => { const n = document.querySelector('.geo-zeichenfeld .is-von'); return n && n.getAttribute('data-hit'); });
    for (const [a, b] of g) {
      const da = await von();
      if (da !== a.join()) { if (da) await tipp(page, `[data-hit="${da}"]`); await tipp(page, `[data-hit="${a}"]`); }
      await tipp(page, `[data-hit="${b}"]`);
    }
    const rest = await von();
    if (rest) await tipp(page, `[data-hit="${rest}"]`);
  } else if (t.type === 'geo-tippen') for (const k of [].concat(g)) await tipp(page, `[data-hit="${k}"]`);
  else if (t.type === 'input') for (const c of String([].concat(g)[0])) await page.keyboard.press(c);
  else for (const k of [].concat(g)) await tipp(page, `.gy-opt[data-v="${k}"]`);
}
const fertig = async (page, t) => { if (t.type === 'input') await page.keyboard.press('Enter'); else if (await page.$('.gy-side [data-act="done"]')) await tipp(page, '.gy-side [data-act="done"]'); };
/** Aufgabe lesen; falsch: eine Antwort, die wirklich als Fehler zählt (nicht nur ein Hinweis „noch nicht fertig“) */
const lies = (page) => page.evaluate(() => {
  const t = LT.gym.now.task, ty = LT.gym.types[t.type], A = LT.k4.geo.tasks, taugt = (g) => { const r = ty.check(t, g); return !r.ok && r.code !== 'leer' && r.code !== 'format' && !A.hinweis(t, g); };
  let falsch = ty.wrong(t);
  if (t.type === 'geo-zellen' && A.hinweis(t, falsch)) {
    const zu = [t.fest, t.gesperrt].filter(Boolean).map((s) => s.split('/'));
    for (let i = 0; i < t.spalten * t.zeilen; i++) {
      const x = i % t.spalten, y = (i - x) / t.spalten, g = Array.from({ length: t.zeilen }, (_, b) => Array.from({ length: t.spalten }, (__, a) => (a === x && b === y ? 1 : 0)).join('')).join('/');
      if (!zu.some((z) => z[y][x] === '#') && taugt(g)) { falsch = g; break; }
    }
  } else if (t.type === 'geo-punkte' && t.regel.art === 'vieleck') { const [p, q] = t.vorgabe[0], r = [[0, 0], [6, 6], [0, 6], [6, 0]].find((e) => (q[0] - p[0]) * (e[1] - p[1]) !== (q[1] - p[1]) * (e[0] - p[0])); falsch = [[q, r], [r, p]]; }
  return { type: t.type, k: t.k, saeulen: t.darstellung === 'saeulen', loesung: ty.solution(t), falsch, a: t.a, multi: Array.isArray(t.a), versuche: t.tries || (ty.tries ? ty.tries(t) : 2) };
});

module.exports = (part) => async (env) => {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Geometrie: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };
  const an = (s) => ({ id: ID, skill: s[0], lv: s[1], seed: s[2] });

  if (part === 'logik') await guard('Logik', async () => {
    const r = require('../lib/geo-props')(60);
    add(`${r.count} Aufgaben unabhängig nachgerechnet`, r.count > 2000 && !r.bad.length, r.bad.length + ' Funde: ' + r.bad.slice(0, 5).join(' | '));
  });

  if (part === 'spielen') await guard('Spielen', async () => {
    const page = await oeffne(env);
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('mathe4'); });
    await page.waitForSelector('.game-card');
    const karten = await page.$$eval('.game-card', (l) => l.map((n) => n.getAttribute('aria-label')));
    await starte(page, { id: ID });
    const stufen = await page.$$eval('.k4-skill', (l) => l.map((n) => n.getAttribute('aria-label').match(/Stufe (\d)/)[1]).join(''));
    add('Karte auf der Insel; mit zehn Jahren beginnt jede Fertigkeit auf Stufe 3', karten.includes('Geometrie') && /^3+$/.test(stufen), JSON.stringify([karten, stufen]));

    /* --- jede Bedienart: richtig, dann zweimal falsch bis zur Lösung --- */
    const bad = [];
    const bild = () => page.evaluate(() => { const n = (s) => document.querySelectorAll('.gy-side ' + s + ', .gy-main ' + s).length; return { eingabe: n('.geo-eingabe'), falsch: n('.is-bad'), loesung: n('.geo-loesung'), gruen: n('.is-right') + Array.from(document.querySelectorAll('.gy-tap .is-flag circle, .gy-tap .is-flag rect')).filter((x) => getComputedStyle(x).stroke === 'rgb(217, 72, 15)').length, knopf: n('.gy-go:not([hidden])') }; });
    for (const s of SPIEL) {
      const wo = s.slice(0, 3).join(' ');
      try {
        await springe(page, an(s));
        let t = await lies(page);
        if (t.k !== s[3]) bad.push(`${wo} ist ${t.k} statt ${s[3]}`);
        const eigen = /^geo-(zellen|punkte)$/.test(t.type);
        // die gegebene Figur ist zu sehen: jedes vorgegebene Kästchen blau, sonst mindestens eine Linie je Vorgabe
        const gegeben = await page.evaluate(() => { const x = LT.gym.now.task, n = document.querySelectorAll('.geo-zeichenfeld .geo-vorgabe').length; return x.type === 'geo-zellen' ? n === ((x.fest || '').match(/#/g) || []).length : x.type !== 'geo-punkte' || n >= (x.vorgabe || []).length; });
        if (!gegeben) bad.push(wo + ' die gegebene Figur fehlt im Feld');
        await richtig(page, s[0], async () => { await eingeben(page, t, t.loesung); await fertig(page, t); }).catch((e) => bad.push(wo + ' richtig nicht angenommen: ' + String(e.message).split('\n')[0]));
        await springe(page, an(s));
        t = await lies(page);
        await eingeben(page, t, t.falsch);
        await fertig(page, t);
        await page.waitForSelector('.gy-fb.is-tip', { timeout: 6000 }).catch(() => bad.push(wo + ' kein Tipp'));
        const nachher = await bild(), marke = eigen ? await page.evaluate((g) => { const x = LT.gym.now.task; return LT.gym.types[x.type].check(x, g).wrong.length; }, t.falsch) : 0;
        if (eigen && !nachher.eingabe) bad.push(wo + ' die Zeichnung ist nach dem ersten Fehler weg');
        if (eigen && !!marke !== !!nachher.falsch) bad.push(wo + ` orange gestrichelt: ${nachher.falsch}, erwartet ${marke}`);
        await page.waitForTimeout(700); // so lange nimmt der Rahmen nach dem Tipp absichtlich nichts an
        // Einzelauswahl: die erste falsche Antwort ist gesperrt, also eine andere falsche antippen
        if (t.type === 'geo-wahl' && !t.multi) await tipp(page, `.gy-opt:not([disabled]):not([data-v="${t.a}"])`);
        else { if (!eigen && !(t.type === 'geo-wahl')) await eingeben(page, t, t.falsch); await fertig(page, t); }
        await page.waitForSelector('.gy-wrap [data-act="next"]', { timeout: 6000 }).catch(() => bad.push(wo + ' keine Lösung mit „Weiter“'));
        const ende = await bild();
        if (eigen ? !ende.loesung || ende.knopf : t.type !== 'input' && !ende.gruen) bad.push(wo + ' Lösung nicht im Bild gezeigt ' + JSON.stringify(ende));
      } catch (e) { bad.push(wo + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
    }
    add(`${SPIEL.length} Aufgaben mit echten Tippern: richtig wird angenommen; ein Fehler lässt die Zeichnung stehen und markiert falsche Teile orange, der zweite zeigt die Lösung im Bild`, !bad.length, bad.join(' | '));

    /* --- Feinheiten der zwei eigenen Typen --- */
    const zahl = (sel) => page.$$eval(sel, (l) => l.length), text = (sel) => page.$eval(sel, (n) => n.textContent).catch(() => '');
    const ziehe = async (a, b) => { const p = await stelle(page, a), q = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, b); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(q.x, q.y, { steps: 2 }); await page.mouse.up(); };
    await springe(page, an(['geoflaeche', 3, 3]));
    await ziehe('[data-zelle="1,1"]', '[data-zelle="5,1"]');
    const voll = await zahl('.geo-zelle.geo-eingabe');
    await tipp(page, '[data-zelle="1,1"]');
    const eins = await zahl('.geo-zelle.geo-eingabe');
    await ziehe('[data-zelle="2,1"]', '[data-zelle="4,1"]');
    const rest = await zahl('.geo-zelle.geo-eingabe');
    add('Ziehen füllt eine Reihe ohne Lücke, Antippen leert eines, Ziehen ab einem vollen Kästchen leert', voll === 5 && eins === 4 && rest === 1, JSON.stringify([voll, eins, rest]));

    await springe(page, an(['geobau', 4, 2]));
    const hoehen = () => page.evaluate(() => [0, 1, 2].map((x) => document.querySelectorAll(`.geo-eingabe[data-zelle^="${x},"]`).length).join(''));
    await tipp(page, '[data-zelle="1,3"]'); const h1 = await hoehen();
    await tipp(page, '[data-zelle="1,3"]'); const h2 = await hoehen();
    await tipp(page, '[data-zelle="1,1"]'); const h3 = await hoehen();
    await ziehe('[data-zelle="0,1"]', '[data-zelle="2,3"]'); const h4 = await hoehen();
    add('Säulen: Antippen füllt bis dorthin, oben noch einmal nimmt eins weg, Ziehen zeichnet eine Treppe', h1 === '030' && h2 === '020' && h3 === '010' && h4 === '123', [h1, h2, h3, h4].join(' '));

    await springe(page, an(['geomass', 3, 5]));
    const linien = () => zahl('.geo-dyn .geo-eingabe'), von = () => page.evaluate(() => { const n = document.querySelector('.geo-zeichenfeld .is-von'); return n ? n.getAttribute('data-hit') : ''; });
    const hin = async (...l) => { for (const p of l) await tipp(page, `[data-hit="${p}"]`); };
    const aus = () => page.$$eval('.geo-knoepfe button', (l) => l.map((n) => (n.disabled ? 0 : 1)).join('')), k0 = await aus(); // Rückgängig, Leeren, Fertig
    await hin('1,1'); const s1 = [await linien(), await von()];
    await hin('3,1', '3,3'); const s2 = [await linien(), await von()], k2 = await aus();
    await hin('1,1'); const s3 = [await linien(), await von()]; // der Zug schließt sich: von selbst abgesetzt
    await hin('1,1', '3,1'); const s4 = [await linien(), await von()]; // dieselbe Strecke noch einmal: weg
    await tipp(page, '[data-act="zurueck"]'); const s5 = [await linien(), await von()];
    await tipp(page, '[data-act="leeren"]'); const s6 = [await linien(), await von()];
    await tipp(page, '[data-act="zurueck"]'); const s7 = [await linien(), await von()];
    await hin('5,5', '5,5'); const s8 = [await linien(), await von()];
    add('Strecken: erster Punkt markiert, der Zug läuft weiter und setzt beim Schließen ab, doppelte Strecke verschwindet, Rückgängig (auch nach Leeren), Leeren, Absetzen',
      k0 === '000' && k2 === '111' && JSON.stringify([s1, s2, s3, s4, s5, s6, s7, s8]) === JSON.stringify([[0, '1,1'], [2, '3,3'], [3, ''], [2, ''], [3, '1,1'], [0, ''], [3, '1,1'], [4, '']]), JSON.stringify([k0, k2, s1, s2, s3, s4, s5, s6, s7, s8]));

    await springe(page, an(['geolage', 4, 1]));
    await page.focus('.geo-zeichenfeld [tabindex="0"]');
    for (const k of ['Enter', 'ArrowRight', 'ArrowDown', 'Enter']) await page.keyboard.press(k);
    const eine = [await linien(), await page.evaluate(() => document.activeElement.getAttribute('data-hit')), await zahl('.geo-zeichenfeld [tabindex="0"]')];
    await hin('0,3', '6,3');
    add('Tastatur: Pfeile wandern, Enter setzt; bei „die Parallele“ ersetzt eine neue Gerade die alte', eine.join('|') === '1|1,1|1' && await linien() === 1, eine.join('|'));

    /* --- Unterbrechungen: Erklärung, Drehen, Vorlesen und ein doppelter Tipp auf „Fertig“ ändern an der Zeichnung und am Zählen nichts --- */
    await springe(page, an(['geoflaeche', 3, 3]));
    await ziehe('[data-zelle="1,1"]', '[data-zelle="5,1"]');
    const wisch = [await page.$eval('.geo-zelle', (n) => getComputedStyle(n).touchAction)]; // hier zieht der Finger, die Bühne rollt nicht mit
    await tipp(page, '[data-act="card"]');
    const erklaert = await text('.gy-card-title');
    await page.waitForFunction(() => !document.querySelector('.k4-settling'));
    await tipp(page, '.gy-card [data-act="start"]');
    const d1 = await zahl('.geo-zelle.geo-eingabe');
    await page.setViewportSize({ width: 1024, height: 768 });
    await tipp(page, '.gy-tools button:last-child'); // „Vorlesen“
    const blase = await page.evaluate(() => { const n = document.querySelector('.bubble'); return !n || getComputedStyle(n).visibility === 'hidden' || getComputedStyle(n).display === 'none'; });
    const d2 = await zahl('.geo-zelle.geo-eingabe');
    await page.setViewportSize(VIEWS[1][1]);
    const d3 = await zahl('.geo-zelle.geo-eingabe'), anzahl = () => page.evaluate(() => LT.k4.get('geoflaeche').n), vor = await anzahl();
    const ab = await stelle(page, '.gy-side [data-act="done"]');
    await page.mouse.dblclick(ab.x, ab.y);
    await page.waitForSelector('.gy-fb.is-tip', { timeout: 6000 }).catch(() => {});
    const d4 = [await zahl('.gy-foot'), await anzahl() - vor, await zahl('.geo-zelle.geo-eingabe')];
    await springe(page, an(['geobau', 5, 1]));
    wisch.push(await page.$eval('.geo-zelle', (n) => getComputedStyle(n).touchAction));
    add('Erklärung, Drehen und Vorlesen mitten in der Aufgabe lassen die Zeichnung stehen, die Sprechblase verdeckt nichts, ein doppelter Tipp auf „Fertig“ gibt nur einmal ab; Ziehen nur, wo gezeichnet wird',
      !!erklaert && [d1, d2, d3].join() === '5,5,5' && blase && d4.join() === '0,0,5' && wisch.join() === 'none,manipulation', JSON.stringify([erklaert, d1, d2, d3, blase, d4, wisch]));

    /* --- Hinweise zählen nicht als Fehler (sonst stünde „Noch nicht“ davor, und nach dem dritten Fall käme gleich die Lösung) --- */
    await springe(page, an(['geonetz', 3, 1]));
    const weg = await page.evaluate(() => { const t = LT.gym.now.task, K = LT.k4.geo.kern, f = K.lies(t.fest); for (let y = 0; y < t.zeilen; y++) for (let x = 0; x < t.spalten; x++) if (!f.some((p) => Math.abs(p[0] - x) + Math.abs(p[1] - y) < 2)) return x + ',' + y; return ''; });
    await tipp(page, `[data-zelle="${weg}"]`); await tipp(page, '.gy-side [data-act="done"]');
    const n1 = await text('.gy-fb');
    await springe(page, an(['geosym', 8, 2]));
    const offen = await page.evaluate(() => { const v = LT.gym.now.task.vorgabe[0][0]; return [v, v[0] ? [0, v[1]] : [6, v[1]]]; });
    await hin(...offen.map(String)); await tipp(page, '.gy-side [data-act="done"]');
    const n2 = await text('.gy-fb');
    await springe(page, an(['geobau', 8, 1]));
    const viele = await page.evaluate(() => { const r = LT.gym.now.task.regel, v = r.vorn.split('').map(Number), s = r.rechts.split('').map(Number); return s.slice().reverse().map((h) => v.map((w) => Math.min(h, w)).join('')).join('/'); });
    await eingeben(page, { type: 'geo-zellen' }, viele); await tipp(page, '.gy-side [data-act="done"]');
    const n3 = await text('.gy-fb');
    await tipp(page, '.gy-side [data-act="done"]');
    await page.waitForFunction(() => /Tipp:/.test((document.querySelector('.gy-fb') || {}).textContent || ''), null, { timeout: 6000 }).catch(() => {});
    const n4 = await text('.gy-fb');
    add('Hinweise ohne Fehlversuch: Kästchen liegt nicht an, Figur offen, es geht mit weniger Würfeln (beim zweiten Mal zählt es)',
      /^Das neue Quadrat.*ganzen Seite/.test(n1) && /^Die Figur.*geschlossen/.test(n2) && /^Passt.*weniger/.test(n3) && /^Noch nicht.*Tipp:/.test(n4) && !/Lösung/.test(n4), JSON.stringify([n1, n2, n3, n4]));

    /* --- Blickrichtungen: Bauplan und Gebäude nennen dieselben Seiten an der richtigen Stelle --- */
    await springe(page, an(['geobau', 3, 1]));
    const seiten = await page.evaluate(() => {
      const m = (n) => { const q = n.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, feld = m(document.querySelector('.geo-zellen')), bau = document.querySelector('.gy-pic svg'), mitte = m(bau);
      const wort = (l, t) => Array.from(l).filter((n) => n.textContent === t).map(m)[0] || [NaN, NaN], rand = document.querySelectorAll('.geo-rand'), im = bau.querySelectorAll('text');
      return [wort(rand, 'hinten')[1] < feld[1], wort(rand, 'vorn')[1] > feld[1], wort(im, 'vorn')[0] < mitte[0], wort(im, 'rechts')[0] > mitte[0]];
    });
    add('Bauplan: „hinten“ steht oben, „vorn“ unten; am Gebäude steht „vorn“ links und „rechts“ rechts', seiten.every(Boolean), seiten.join(' '));

    /* --- Vorlage und Zeichenfeld im selben Kästchenmaß --- */
    await springe(page, an(['geomass', 3, 1]));
    const mass = await page.evaluate(() => ['.gy-pic svg', '.geo-zeichenfeld svg'].map((s) => { const n = document.querySelector(s); return n.getBoundingClientRect().width / n.viewBox.baseVal.width * 40; }));
    add('Maßstab: Kästchen der Vorlage und des Zeichenfelds sind gleich groß', Math.abs(mass[0] - mass[1]) < 0.6 && mass[0] > 43, mass.join(' '));
    add('keine Fehler in der Konsole', !page.fehler.length, page.fehler.join(' | '));
    await page.context().close();
  });

  if (part === 'layout') await guard('Layout', async () => {
    const page = await oeffne(env, { viewport: VIEWS[0][1] });
    const G = groessen(page, VIEWS);
    // zusätzlich: Bilder sind groß genug, Zeichnungen ragen nicht aus dem Bild, kein Teil liegt auf einem anderen, weder oben noch ganz nach unten gerollt
    const mehr = `(() => {
      const bad = [], R = (n) => n.getBoundingClientRect(), st = document.querySelector('.stage'), W = innerWidth, label = LABEL;
      st.querySelectorAll('svg.geo-svg').forEach((n) => { const r = R(n); if (r.width < 1) return; if (r.left < -1 || r.right > W + 1) bad.push(label + ' Zeichnung ragt hinaus ' + Math.round(r.left) + ' bis ' + Math.round(r.right)); });
      st.querySelectorAll('.geo-wahl .gy-itpic svg').forEach((n) => { if (R(n).width < 60) bad.push(label + ' Antwortbild nur ' + Math.round(R(n).width) + ' px breit'); });
      st.querySelectorAll('.geo-wahl .gy-opt').forEach((n) => { const b = n.querySelector('.gy-ittext'), p = R(n), q = b && R(b); if (!b || q.left < p.left || q.top < p.top || q.right > p.left + p.width / 2 || q.bottom > p.top + p.height / 2) bad.push(label + ' Buchstabe nicht oben links an seinem Bild'); });
      const chip = st.querySelector('.k4-chip-name'), tool = st.querySelector('.gy-tools');
      if (chip && tool && R(chip).right > R(tool).left && R(chip).bottom > R(tool).top && R(chip).top < R(tool).bottom && R(chip).left < R(tool).right) bad.push(label + ' Titel und Werkzeuge überdecken sich');
      // Schrift in Zeichnungen bleibt lesbar, auch wenn das Bild auf dem Handy klein wird
      st.querySelectorAll('svg.geo-svg text').forEach((n) => { const v = n.ownerSVGElement, px = parseFloat(getComputedStyle(n).fontSize) * R(v).width / v.viewBox.baseVal.width; if (px && px < 10) bad.push(label + ' Beschriftung „' + n.textContent + '“ nur ' + px.toFixed(1) + ' px'); });
      // kein Umbruch mitten im Wort: ein Wort steht in genau einer Zeile
      st.querySelectorAll('.gy-q, .gy-opt, .gy-fb, .geo-hilfe, .gy-card p, .k4-skill').forEach((b) => {
        if (!R(b).width) return;
        const lauf = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), stueck = document.createRange();
        for (let n = lauf.nextNode(); n; n = lauf.nextNode()) for (const m of n.data.matchAll(/[A-Za-zÄÖÜäöüß]{4,}/g)) { stueck.setStart(n, m.index); stueck.setEnd(n, m.index + m[0].length); const z = Array.from(stueck.getClientRects()); if (z.length > 1 && z[z.length - 1].top > z[0].top + 4) bad.push(label + ' „' + m[0] + '“ bricht mitten im Wort um'); }
      });
      // Tablet: Lösung und „Weiter“ passen (fast) ohne Rollen ins Bild; Vorlagen im gleichen Maß dürfen länger sein
      if (W >= 760 && innerHeight >= 600 && st.querySelector('.gy-foot') && !/^geomass/.test(label) && st.scrollHeight - st.clientHeight > 60) bad.push(label + ' „Weiter“ verdeckt die Lösung, ' + (st.scrollHeight - st.clientHeight) + ' px zu rollen');
      const flo = document.querySelector('.mascot'), floDa = flo && getComputedStyle(flo).visibility !== 'hidden' && st.querySelector('.gy-wrap');
      const teile = ['.gy-head', '.gy-q', '.gy-pic', '.gy-fb', '.geo-zeichenfeld', '.gy-tap', '.geo-fuss', '.gy-opts', '.gy-pad'].map((s) => [s, st.querySelector('.gy-wrap ' + s)]).filter((x) => x[1] && R(x[1]).width > 1 && R(x[1]).height > 1);
      [0, 1e5].forEach((oben) => { st.scrollTop = oben; if (floDa) teile.forEach(([a, m]) => { const p = R(m), q = R(flo); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2) bad.push(label + ' Flo steht vor ' + a); }); teile.forEach(([a, m], i) => teile.slice(i + 1).forEach(([b, n]) => { const p = R(m), q = R(n), w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 2 && h > 2) bad.push(label + ' ' + a + ' und ' + b + ' überdecken sich ' + (oben ? '(unten) ' : '') + Math.round(w) + 'x' + Math.round(h)); })); });
      st.scrollTop = 0;
      return bad;
    })()`;
    const run = async (label) => { await G.jede(label, `(async () => (await ${pruefe('.geo-hilfe, .geo-knoepfe')}).concat(${mehr.replace('LABEL', JSON.stringify(label))}))()`); };
    await starte(page, { id: ID });
    await run('Auswahl');
    const karten = new Set();
    for (const s of LAYOUT) {
      const wo = s.join(' ');
      await G.naechste(); // jede Aufgabe beginnt in einer anderen Größe, danach werden alle gemessen
      if (!karten.has(s[0])) { karten.add(s[0]); await starte(page, an(s)); await page.waitForSelector('.gy-card'); await run(s[0] + ' Karte'); }
      await springe(page, an(s));
      const k = await page.evaluate(() => LT.gym.now.task.k);
      if (k !== s[3]) G.bad.push(wo + ' ist ' + k);
      await run(wo);
      if (!SPIEL.includes(s)) continue; // Tipp und Lösung: je Bedienart einmal
      const t = await lies(page), falsch = (g) => page.evaluate((x) => LT.gym.now.widget.auto(x), g);
      await falsch(t.falsch);
      await page.waitForSelector('.gy-fb.is-tip');
      await run(wo + ' nach Fehler');
      await page.waitForTimeout(700);
      await falsch(t.type === 'geo-wahl' && !t.multi ? await page.$$eval('.gy-opt:not([disabled])', (l, a) => l.map((n) => n.dataset.v).find((v) => v !== a), t.a) : t.falsch);
      await page.waitForSelector('.gy-wrap [data-act="next"]');
      await run(wo + ' Lösung');
    }
    G.ergebnis((name, b) => add(`Layout ${name}: Auswahl, ${karten.size} Karten und ${LAYOUT.length} Aufgaben, ${SPIEL.length} davon mit Tipp und Lösung: alles erreichbar, Ziele ≥ 44 px, nichts verdeckt, kein seitliches Scrollen`, !b.length, b.length + ' Funde: ' + Array.from(new Set(b)).slice(0, 8).join(' | ')));
    if (G.bad.length && process.env.GYM_DEBUG) console.log(Array.from(new Set(G.bad)).join('\n'));
    await page.context().close();
  });

  return out;
};
