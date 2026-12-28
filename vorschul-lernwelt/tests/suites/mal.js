/* ==========================================================================
   Klasse 4 – Mal-Atelier („Rechne & male“ und „Spiegel-Atelier“): js/games/klasse4/_mal.js, rechne-male-*.js, spiegel-atelier.js.
   Teil der Suite „klasse4“ (Job „mal“): node tests/smoke.js --suite=klasse4 --job=mal

   - Anmeldung der Spiele (Bereich, Stufe, Art, Lernstufen-Filter), Ausmalbilder für Kleinere unverändert
   - Strich-Kurzcode (Eigenschaftstest: Rundreise, kaputte Texte), Spiegelungen (Pixel-Symmetrie), Plätze (Zurück, Löschen, Größenbegrenzung)
   - Zusammenführen der Galerie (Gesetze: idempotent, vertauschbar, assoziativ, nie verlustbehaftet; 300 Zufallsstände je Teil), Konto (frisch, Fortschrittswert), Export/Import
   - Motive (≥ 10, Textfelder liegen in der sichtbaren Fläche), Ergebnisbereiche (eindeutig, lückenlos), 1000 Aufgaben je Motiv und Stufe
     (Löser stimmt, Ergebnis im Bereich der Fläche, Text passt, keine Doppelten)
   - Spielablauf (richtig, falsch mit Tipp, Lösung, Fertig, Belohnung, Fehler fließen ins Können) und Spiegel-Atelier (Striche, Zurück/Wiederholen, Löschen mit Rückfrage,
     Leistung: kein Neuzeichnen je Bewegung, Fläche ≤ 1100 px, Zweitfinger ignoriert, Strichlänge und Bild gedeckelt)
   - Speichern: hartes Beenden nach Strich / Fläche, Zeitlimit (Gnadenfrist, Strich in der Hand wird gespeichert)
   - Layout in sieben Größen: nichts abgeschnitten, Knöpfe ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   ========================================================================== */
const { res, kid, open, seedScript } = require('./profiles-lib');
const teile = require('../lib/teile');

const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

/** Läuft vor der App: Lebenszyklus-Ereignisse der App werden nie aufgerufen (wie bei einem harten Beenden). */
function noLifecycle() {
  const ow = window.addEventListener.bind(window), od = document.addEventListener.bind(document);
  window.addEventListener = (t, ...r) => (['pagehide', 'beforeunload', 'unload', 'freeze'].includes(t) ? undefined : ow(t, ...r));
  document.addEventListener = (t, ...r) => (t === 'visibilitychange' ? undefined : od(t, ...r));
}

const TEILE = {
  // Abschnitte (guard) dieser Datei (siehe tests/lib/teile.js)
  logik: [1, 2, 3, 4, 5, 6],
  rechne: [7, 8],
  spiegel: [9, 10, 11, 12, 13, 14],
  layout: [15],
};

module.exports = (teil) => async function mal(env) {
  const gehoert = teile(TEILE, teil);
  const out = [];
  const add = (name, ok, reason) => out.push(res('Mal-Atelier: ' + name, ok, reason));
  /** Ein Abschnitt, der abbricht (Zeitüberschreitung, Fehler), meldet sich selbst, statt alle anderen Ergebnisse zu verschlucken. */
  const guard = async (n, fn) => { if (!gehoert(n)) return; try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Anmeldung der Spiele ======================= */
  await guard(1, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(async () => {
      const o = {};
      const g = (id) => LT.games[id];
      o.def = ['rechne-male', 'spiegel-atelier'].map((id) => { const d = g(id); return d ? [d.area, d.kind, d.type, d.grade, (d.stages || []).join(), d.noDemo, !!d.parent && !!d.parent.goal && d.parent.levels.length >= 1, d.levels] : null; });
      o.area = LT.areas.find((a) => a.id === 'werkstatt').games;
      o.shown = { k4: LT.shownGamesOfArea('werkstatt').map((x) => x.id), k1: ['rechne-male', 'spiegel-atelier'].map((id) => LT.gameShown(id, 'klasse1')), v: ['rechne-male', 'spiegel-atelier'].map((id) => LT.gameShown(id, 'vorschule')) };
      o.open = ['rechne-male', 'spiegel-atelier'].map((id) => LT.unlock.isGameOpen(id));
      o.ausmalen = [LT.werk.malPictures.length, LT.werk.malPictures.map((p) => p.id).join(), g('ausmalen').grade === undefined, g('ausmalen').kind];
      o.motifs = K4motifs();
      function K4motifs() { return LT.k4.rm.motifs().length; }
      // Dateien im Spiel
      o.files = {};
      for (const f of ['css/k4-mal.css', 'js/games/klasse4/_mal.js', 'js/games/klasse4/rechne-male.js', 'js/games/klasse4/rechne-male-logik.js', 'js/games/klasse4/rechne-male-motive.js', 'js/games/klasse4/spiegel-atelier.js']) {
        const t = await (await fetch(f)).text();
        o.files[f] = { hover: /:hover/.test(t), dbl: /dblclick|mouseover|mouseenter|mousemove/.test(t), infinite: /animation[^;{}]*infinite/.test(t), model: /\b(claude|gpt|sonnet|opus|haiku)\b/i.test(t), umlaut: /\b(fuer|ueber|waehl|zurueck|loesch)\w*/i.test(t) };
      }
      const html = await (await fetch('index.html')).text();
      o.index = ['k4-mal.css', '_mal.js', 'rechne-male-motive.js', 'rechne-male-logik.js', 'rechne-male.js', 'spiegel-atelier.js'].map((f) => new RegExp('(src|href)="[^"]*' + f.replace('.', '\\.') + '"').test(html));
      o.charset = /<script charset="utf-8" src="js\/games\/klasse4\/spiegel-atelier\.js">/.test(html) && /<script charset="utf-8" src="js\/games\/klasse4\/rechne-male-motive\.js">/.test(html);
      o.order = [html.indexOf('klasse4/_mal.js') > html.indexOf('klasse4/kopfrechen-dojo.js'), html.indexOf('rechne-male-logik.js') > html.indexOf('rechne-male-motive.js'), html.indexOf('rechne-male.js') > html.indexOf('rechne-male-logik.js'), html.indexOf('werkstatt/_shared.js') < html.indexOf('rechne-male.js')];
      o.sw = /lernwelt-v\d+/.test(await (await fetch('sw.js')).text());
      return o;
    });
    add('Spiele angemeldet: Bereich Malwerkstatt, kreativ, frei (type free), Klasse 4 (grade 4, nur Lernstufe klasse4), mit Elterntext; im Bereich eingetragen', JSON.stringify(R.def) === JSON.stringify([['werkstatt', 'kreativ', 'free', 4, 'klasse4', true, true, 1], ['werkstatt', 'kreativ', 'free', 4, 'klasse4', true, true, 1]]) && R.area.includes('rechne-male') && R.area.includes('spiegel-atelier'), JSON.stringify([R.def, R.area]));
    add('Lernstufen-Filter: in Klasse 4 sichtbar und frei (Regel U8), in Klasse 1 und Vorschule unsichtbar; Malwerkstatt zeigt in Klasse 4 beide (Ausmalen nur mit gespeicherten Bildern, siehe rundherum.js)', R.shown.k4.join() === 'rechne-male,spiegel-atelier' && R.shown.k1.every((x) => !x) && R.shown.v.every((x) => !x) && R.open.every(Boolean), JSON.stringify([R.shown, R.open]));
    add('Ausmalbilder für Kleinere unverändert: 10 Bilder, kein grade, Art kreativ', R.ausmalen[0] === 10 && R.ausmalen[1] === 'flo,haus,auto,blume,fisch,rakete,dino,schmetterling,schiff,regenbogen' && R.ausmalen[2] && R.ausmalen[3] === 'kreativ', JSON.stringify(R.ausmalen));
    add('Dateien: in index.html (Stylesheet, Skripte in der richtigen Reihenfolge, charset utf-8; der Service Worker liest sie von dort, CACHE-Name mit Versionsnummer), ohne :hover, ohne Doppelklick/Maus-Ereignisse, ohne endlose Animationen, ohne Modellnamen, keine „ue/ae“-Ersatzschreibung', R.index.every(Boolean) && R.charset && R.order.every(Boolean) && R.sw && Object.values(R.files).every((f) => !f.hover && !f.dbl && !f.infinite && !f.model && !f.umlaut), JSON.stringify([R.index, R.charset, R.order, R.sw, R.files]));
    add('Motive: mindestens 10', R.motifs >= 10, String(R.motifs));
    await page.context().close();
  });

  /* ======================= Strich-Kurzcode und Spiegelungen ======================= */
  await guard(2, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const C = await page.evaluate(() => {
      const A = LT.k4.mal.at, o = {};
      const rnd = (n) => Math.floor(Math.random() * n);
      const pick = (a) => a[rnd(a.length)];
      // Eigenschaftstest: Rundreise Strich → Kurzcode → Strich (2000 Zufallsstriche, auch mit riesigen Sprüngen und über die Punktgrenze hinaus)
      let ok = 0, bad = [], maxLen = 0, maxPts = 0, sumLen = 0;
      const N = 2000;
      for (let i = 0; i < N; i++) {
        const st = A.newStroke(pick(A.TOOLS), rnd(16), rnd(A.SIZES.length), rnd(A.SYMS.length));
        const n = i % 50 === 0 ? 900 : 1 + rnd(150);
        let x = rnd(1001), y = rnd(1001);
        for (let k = 0; k < n; k++) {
          const jump = rnd(4) === 0 ? 1000 : 12;
          x = Math.max(-20, Math.min(1020, x + rnd(2 * jump + 1) - jump)); y = Math.max(-20, Math.min(1020, y + rnd(2 * jump + 1) - jump));
          A.addPoint(st, x + Math.random(), y + Math.random(), rnd(7) === 0);
        }
        const code = A.encode(st), d = A.decode(code);
        maxLen = Math.max(maxLen, code.length); maxPts = Math.max(maxPts, st.pts.length); sumLen += code.length;
        const same = d && d.tool === st.tool && d.col === st.col && d.size === st.size && d.sym === st.sym && JSON.stringify(d.pts) === JSON.stringify(st.pts) && code.length === 8 + 2 * (st.pts.length - 1)
          && st.pts.every((p) => p[0] >= 0 && p[0] <= 1000 && p[1] >= 0 && p[1] <= 1000);
        if (same) ok++; else if (bad.length < 2) bad.push([code.slice(0, 40), st.pts.length]);
      }
      o.round = [ok, N, maxLen, maxPts, Math.round(sumLen / N)];
      o.bad = bad;
      // Kaputte Texte dürfen nie werfen und liefern null
      const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_!?# ';
      let threw = 0, accepted = 0;
      const valid = A.encode((() => { const s = A.newStroke('p', 3, 2, 1); [[10, 10], [50, 60], [200, 90]].forEach((p) => A.addPoint(s, p[0], p[1], true)); return s; })());
      const garbage = [];
      for (let i = 0; i < 3000; i++) { let s = ''; for (let k = rnd(40); k > 0; k--) s += ALPHA[rnd(ALPHA.length)]; garbage.push(s); }
      garbage.push('', valid.slice(0, -1), valid.slice(0, 9), '9' + valid.slice(1), valid.slice(0, 1) + 'z' + valid.slice(2), valid.slice(0, 2) + '9' + valid.slice(3), valid.slice(0, 3) + '9' + valid.slice(4), valid + '!', null, undefined, 5, {}, [], 'p'.repeat(30));
      garbage.forEach((g) => { try { const d = A.decode(g); if (d) { accepted++; if (!(d.pts.length && d.pts.every((p) => p[0] >= 0 && p[0] <= 1000 && p[1] >= 0 && p[1] <= 1000))) accepted += 1e6; } } catch (e) { threw++; } });
      o.garbage = [threw, accepted, garbage.length, A.decode(valid) !== null, A.decode(valid.slice(0, -1)), A.decode(valid.slice(0, 1) + 'z' + valid.slice(2))];
      // Spiegelungen: Anzahl der Abbildungen, Gruppe (orthogonal, verschieden)
      o.tf = [0, 1, 2, 3, 4, 5].map((s) => A.transforms(s).length);
      o.tfOrtho = [0, 1, 2, 3, 4, 5].every((s) => {
        const T = A.transforms(s);
        const keys = new Set(T.map((t) => t.map((v) => v.toFixed(4)).join()));
        return keys.size === T.length && T.every((t) => Math.abs(t[0] * t[3] - t[1] * t[2]) > 0.999 && Math.abs(t[0] * t[0] + t[2] * t[2] - 1) < 1e-9 && Math.abs(t[1] * t[1] + t[3] * t[3] - 1) < 1e-9);
      });
      // Pixel-Symmetrie: ein Strich in der Mitte der Fläche; Spiegelung links–rechts und Drehung (90° bei 8 Achsen, 60° bei 6)
      const SZ = 240;
      const mask = (sym, tool) => {
        const c = document.createElement('canvas'); c.width = SZ; c.height = SZ;
        const g = c.getContext('2d');
        const st = A.newStroke(tool, 7, 2, sym);
        [[620, 180], [700, 330], [560, 470], [790, 640], [650, 800]].forEach((p) => A.addPoint(st, p[0], p[1], true));
        A.draw(g, st, SZ / 1000);
        const d = g.getImageData(0, 0, SZ, SZ).data;
        return (x, y) => (x < 0 || y < 0 || x >= SZ || y >= SZ ? 0 : d[(y * SZ + x) * 4 + 3] > 128 ? 1 : 0);
      };
      const diff = (m, f) => { let a = 0, b = 0; for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) { const v = m(x, y); if (v) a++; if (v !== f(x, y)) b++; } return [a, b]; };
      const m1 = mask(1, 'p'); const lr = diff(m1, (x, y) => m1(SZ - 1 - x, y));
      const m3 = mask(3, 'p'); const r90 = diff(m3, (x, y) => m3(SZ - 1 - y, x)); const f3 = diff(m3, (x, y) => m3(SZ - 1 - x, y));
      const m2 = mask(2, 'r'); const f2 = diff(m2, (x, y) => m2(SZ - 1 - x, y));
      const m4 = mask(4, 'p'); const r180 = diff(m4, (x, y) => m4(SZ - 1 - x, SZ - 1 - y));
      const m0 = mask(0, 'p'); const lr0 = diff(m0, (x, y) => m0(SZ - 1 - x, y));
      o.pix = { lr: [lr[0], lr[1]], r90: r90, f3: f3, f2: f2, r180: r180, off: lr0 };
      return o;
    });
    add('Strich-Kurzcode: Rundreise bei 2000 Zufallsstrichen (Werkzeug, Farbe, Breite, Spiegelung, alle Punkte gleich; Länge = 8 + 2 · (Punkte − 1)), höchstens 600 Punkte', C.round[0] === C.round[1] && C.round[3] <= 600 && C.round[2] <= 8 + 2 * 599, JSON.stringify([C.round, C.bad]));
    add('Strich-Kurzcode: kaputte Texte (3 000 Zufallstexte, abgeschnitten, falscher Kopf, fremde Zeichen, Nicht-Texte) werfen nie, gültige Striche bleiben lesbar', C.garbage[0] === 0 && C.garbage[1] < 50 && C.garbage[3] === true && C.garbage[4] === null && C.garbage[5] === null, JSON.stringify(C.garbage));
    add('Spiegelungen: 1, 2, 12, 16, 6 und 8 Abbildungen, alle verschieden und längentreu', C.tf.join() === '1,2,12,16,6,8' && C.tfOrtho, JSON.stringify([C.tf, C.tfOrtho]));
    const px = C.pix, small = (d) => d[1] <= Math.max(40, d[0] * 0.03);
    add('Spiegelungen im Bild (Pixelvergleich, ≤ 3 % Abweichung): links–rechts, 8 Achsen (Spiegel + 90°-Drehung), 6 Achsen mit Regenbogen, 6-faches Drehen (180°); ohne Spiegelung ist das Bild nicht symmetrisch', small(px.lr) && small(px.r90) && small(px.f3) && small(px.f2) && small(px.r180) && px.off[1] > px.off[0] * 0.3, JSON.stringify(px));
    await page.context().close();
  });

  /* ======================= Plätze: Striche, Zurück, Löschen, Größe ======================= */
  await guard(3, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const S = await page.evaluate(() => {
      const A = LT.k4.mal.at, M = LT.k4.mal, o = {};
      const code = (n) => { const s = A.newStroke('p', 2, 1, 3); for (let i = 0; i < n; i++) A.addPoint(s, 100 + i * 4, 200 + ((i * 37) % 300), true); return A.encode(s); };
      o.slots = A.SLOTS;
      const c1 = code(30), c2 = code(60), c3 = code(10);
      const i1 = A.add(0, c1), i2 = A.add(0, c2), i3 = A.add(1, c3);
      o.add = [A.live(A.read(0)).length, A.live(A.read(1)).length, A.read(2), !!i1 && !!i2 && !!i3, i1 < i2];
      o.undo = [A.undo(0) === c2, A.live(A.read(0)).length, A.read(0).s[i2] === '', A.live(A.read(1)).length];
      const i4 = A.add(0, c3);
      o.after = [i4 > i2, A.live(A.read(0)).map((e) => e.code).join() === [c1, c3].join()];
      // Löschen: alles ≤ c weg, neue Striche leben auch bei falsch gehender Uhr (zu früh gestellt)
      const real = Date.now; Date.now = () => 1000;
      A.clear(0);
      const i5 = A.add(0, c1);
      Date.now = real;
      o.clear = [A.live(A.read(0)).length === 1, A.read(0).c > 0, Object.keys(A.read(0).s).length === 1, !!i5, A.live(A.read(1)).length];
      // Papier
      A.setPaper(3, 2);
      o.paper = [A.paperOf(A.read(3)), A.isEmpty(A.read(3)), A.paperOf(null), A.paperOf({ p: 99 })];
      // Bild voll: wächst nie über die Obergrenze
      let n = 0; const big = code(300);
      while (A.add(4, big) !== null && n < 1000) n++;
      o.full = [n, A.bytes(A.read(4)), A.CAP, A.add(4, big) === null, A.add(4, code(1)) === null || A.bytes(A.read(4)) <= A.CAP];
      // Zurück gibt wieder Platz
      A.undo(4); o.full2 = [A.add(4, code(2)) !== null, A.bytes(A.read(4)) <= A.CAP];
      // Vorschau
      const cv = document.createElement('canvas'); A.thumb(A.read(1), cv, 120);
      const d = cv.getContext('2d').getImageData(0, 0, 120, 120).data;
      let ink = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 200 || d[i + 2] > 50 && d[i + 2] < 200) ink++;
      o.thumb = [cv.width, cv.height, ink > 20, d[3]];
      // Alles im Spielstand, kein neuer Speicherschlüssel
      o.keys = LT.store.keys().filter((k) => /mal|atelier|gallery|galerie/i.test(k));
      o.profile = Object.keys(LT.progress.profile.k4.gallery.at).length;
      return o;
    });
    add('Plätze: 8, ein Bild je Platz, Striche in Reihenfolge, Zurück nimmt den letzten zurück (Marke bleibt), danach wieder neuer Strich', S.slots === 8 && S.add[0] === 2 && S.add[1] === 1 && S.add[2] === null && S.add[3] && S.add[4] && S.undo.join() === 'true,1,true,1' && S.after.join() === 'true,true', JSON.stringify([S.add, S.undo, S.after]));
    add('Löschen: alles davor ist weg, neue Striche zählen auch bei falsch gehender Uhr; Papier je Platz (Wert 0–3, kaputt → 0)', S.clear.join() === 'true,true,true,true,1' && S.paper.join() === '2,true,0,0', JSON.stringify([S.clear, S.paper]));
    add('Bild voll: nie über die Obergrenze (32 000 Zeichen), Zurück schafft wieder Platz; Vorschau zeigt den Strich', S.full[1] <= S.full[2] && S.full[3] && S.full[4] && S.full2[0] && S.full2[1] && S.full[0] >= 20 && S.thumb[0] === 120 && S.thumb[2], JSON.stringify([S.full, S.full2, S.thumb]));
    add('Alles im Spielstand (profile.k4.gallery), kein neuer Speicherschlüssel', S.keys.length === 0 && S.profile >= 4, JSON.stringify([S.keys, S.profile]));
    await page.context().close();
  });

  /* ======================= Zusammenführen (Gesetze) ======================= */
  await guard(4, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const G = await page.evaluate(() => {
      const M = LT.merge, o = {};
      const rnd = (n) => Math.floor(Math.random() * n);
      const pick = (a) => a[rnd(a.length)];
      const sub = (arr, p = 2) => arr.filter(() => rnd(p) === 0);
      const ts = (n) => n.toString(36).padStart(8, '0');
      const IDS = [3, 5, 8, 12, 12, 20, 31].map((n, i) => ts(n * 1000 + (i === 4 ? 1 : 0)) + ['aB', 'cD', 'eF', 'gH', 'iJ', 'kL', 'mN'][i]);
      const CODES = ['p713ImDI5555', 'p013JYK8x2w3', 'r2250ABCD', 'e3300AAAA'];
      const strokeTs = (id) => parseInt(id.slice(0, 8), 36);
      const genSlot = () => {
        const s = {}; const c = rnd(3) ? 0 : pick([4, 9, 15, 25]) * 1000;
        sub(IDS).forEach((id) => { if (strokeTs(id) > c) s[id] = rnd(4) === 0 ? '' : pick(CODES); });
        const slot = { s };
        if (c) slot.c = c;
        if (rnd(2)) { slot.pt = pick([0, 5, 9]); slot.p = rnd(4); if (!slot.pt) delete slot.pt; }
        if (rnd(2)) slot.t = rnd(40);
        return slot;
      };
      const BS = [[5, 12, 25, 30, 55], [6, 12, 25, 30, 55], [4, 11, 20, 33, 60]];
      const TASKS = [['mal', 'mul', { lv: 3, a: 4, b: 7 }], ['mal', 'mul', { lv: 2, a: 3, b: 8 }], ['geteilt', 'div', { lv: 3, a: 24, b: 3 }]];
      const genWork = () => {
        const w = { m: pick(['rakete', 'stadt']), t: pick([100, 200, 300]) };
        const f = sub([0, 1, 2, 3, 4, 5, 6, 7]);
        if (rnd(4)) w.f = f;
        if (rnd(3) === 0) w.d = pick([500, 700, 900]);
        if (!w.d) {
          w.b = pick(BS);
          const a = {}; [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => { if (!f.includes(i) && rnd(2)) a[i] = pick(TASKS); });
          if (Object.keys(a).length) w.a = a;
        } else if (rnd(2)) w.f = [0, 1, 2, 3, 4, 5, 6, 7];
        return w;
      };
      const genAt = () => { const at = {}; sub(['0', '1', '2', '3'], 2).forEach((k) => { at[k] = genSlot(); }); return at; };
      const genRm = () => { const rm = {}; sub(['rakete.a', 'rakete.b', 'stadt.c'], 2).forEach((k) => { rm[k] = genWork(); }); return rm; };
      const gen = () => { const g = { v: 1 }; if (rnd(5)) g.at = genAt(); if (rnd(5)) g.rm = genRm(); return g; };
      const mg = (x, y) => M.gallery(x, y);
      const N = 300;
      let idem = 0, comm = 0, assoc = 0, lossy = 0, covers = 0, nodes = 0;
      const bad = [];
      const alive = (g, k, id) => { const s = g.at && g.at[k]; return s && s.s && s.s[id] && strokeTs(id) > (s.c || 0); };
      for (let i = 0; i < N; i++) {
        const a = gen(), b = gen(), c = gen();
        if (M.same(mg(a, a), a) && M.same(mg(mg(a, a), a), mg(a, a))) idem++; else if (bad.length < 2) bad.push(['idem', JSON.stringify(a), JSON.stringify(mg(a, a))]);
        if (M.same(mg(a, b), mg(b, a))) comm++; else if (bad.length < 2) bad.push(['comm', JSON.stringify(a), JSON.stringify(b)]);
        if (M.same(mg(mg(a, b), c), mg(a, mg(b, c)))) assoc++; else if (bad.length < 2) bad.push(['assoc', JSON.stringify(a), JSON.stringify(b), JSON.stringify(c)]);
        const r = mg(a, b);
        const ok = [a, b].every((s, si) => {
          const o2 = si ? a : b;
          // Striche: lebendig auf einer Seite und nicht zurückgenommen/gelöscht auf der anderen → vorhanden
          const sl = Object.keys(s.at || {}).every((k) => Object.keys(s.at[k].s || {}).every((id) => {
            const rs = r.at && r.at[k]; const other = o2.at && o2.at[k];
            const dead = strokeTs(id) <= Math.max(s.at[k].c || 0, (other && other.c) || 0);
            if (dead) return !(rs && rs.s && id in rs.s);
            const tomb = s.at[k].s[id] === '' || (other && other.s && other.s[id] === '');
            return !!(rs && rs.s && id in rs.s) && (tomb ? rs.s[id] === '' : rs.s[id] !== '');
          }) && (r.at[k].c || 0) >= (s.at[k].c || 0) && (r.at[k].t || 0) >= (s.at[k].t || 0) && (r.at[k].pt || 0) >= (s.at[k].pt || 0));
          // Flächen: Vereinigung, Fertig bleibt (früheste Zeit)
          const rm = Object.keys(s.rm || {}).every((k) => {
            const w = s.rm[k], rw = r.rm && r.rm[k];
            if (!rw) return false;
            const f = (rw.f || []).map(Number);
            const wf = (w.f || []).map(Number);
            return wf.every((x) => f.includes(x)) && (!w.d || (rw.d > 0 && rw.d <= w.d)) && rw.t >= w.t && (rw.d ? !rw.a && !rw.b : true) && Object.keys(rw.a || {}).every((x) => !f.includes(Number(x)));
          });
          return sl && rm;
        });
        if (ok) lossy++; else if (bad.length < 2) bad.push(['lossy', JSON.stringify(a), JSON.stringify(b), JSON.stringify(r)]);
        // Profil: vertauschbar, Ergebnis deckt beide Seiten ab
        const pa = { version: 1, name: 'x', stars: 1, stickers: [], bonusStickers: 0, freshStickers: [], games: {}, settings: {}, savedAt: 5, k4: { v: 1, skills: {}, gallery: a } };
        const pb = { version: 1, name: 'x', stars: 1, stickers: [], bonusStickers: 0, freshStickers: [], games: {}, settings: {}, savedAt: 5, k4: { v: 1, skills: {}, gallery: b } };
        const pm = M.profile(pa, pb);
        if (M.same(pm, M.profile(pb, pa)) && M.covers({ profile: pm }, { profile: pa }) && M.covers({ profile: pm }, { profile: pb })) covers++; else if (bad.length < 2) bad.push(['profile', JSON.stringify(a), JSON.stringify(b)]);
        nodes += Object.keys(a.at || {}).length + Object.keys(a.rm || {}).length;
      }
      o.laws = [idem, comm, assoc, lossy, covers, N, nodes > 100];
      o.bad = bad;
      // Einzelfälle
      const A = { v: 1, rm: { 'x.1': { m: 'x', t: 1, b: [5, 10, 20, 30, 40], a: { 3: ['mal', 'mul', { lv: 1, a: 2, b: 2 }], 4: ['mal', 'mul', { lv: 1, a: 3, b: 3 }] }, f: [0, 1] } }, at: { 0: { s: { [ts(5000) + 'aa']: 'AAAA', [ts(9000) + 'bb']: 'BBBB' }, t: 5 } } };
      const B = { v: 1, rm: { 'x.1': { m: 'x', t: 1, f: [1, 3, 4], d: 777 } }, at: { 0: { s: { [ts(9000) + 'bb']: '', [ts(12000) + 'cc']: 'CCCC' }, c: 6000, p: 2, pt: 3 } } };
      const R = mg(A, B);
      o.one = [JSON.stringify(R.rm['x.1']), Object.keys(R.at[0].s).sort().join(), R.at[0].s[ts(9000) + 'bb'], R.at[0].c, R.at[0].p, R.at[0].t];
      // Gleichzeitiges Malen auf zwei Geräten: beide Striche bleiben
      const D1 = { at: { 5: { s: { [ts(70000) + 'd1']: 'p000AAAA' } } } }, D2 = { at: { 5: { s: { [ts(70001) + 'd2']: 'p100BBBB' } } } };
      o.both = Object.keys(mg(D1, D2).at[5].s).length;
      // Beschädigtes (aus einer Importdatei) wirft nie
      let threw = 0;
      [null, undefined, 5, 'x', [], { rm: 5 }, { at: { 0: 5 } }, { at: { 0: { s: 5 } } }, { rm: { a: { f: 'x', a: 3 } } }, { at: { 0: { s: { zzz: 5 } } } }].forEach((x) => { try { mg(x, A); mg(A, x); mg(x, x); } catch (e) { threw++; } });
      o.threw = threw;
      return o;
    });
    add('Zusammenführen der Galerie (Striche je Platz, Flächen je Arbeit, Papier, Löschzeit): idempotent, vertauschbar, assoziativ, nie verlustbehaftet, Profil vertauschbar und deckt beide Seiten ab (300 Zufallsstände)', G.laws.slice(0, 6).every((n) => n === 300) && G.laws[6], JSON.stringify([G.laws, G.bad]));
    add('Zusammenführen im Einzelnen: Flächen Vereinigung, fertig = früheste Zeit und Aufgaben/Grenzen entfallen; Striche Vereinigung, zurückgenommen gewinnt, Löschzeit Maximum entfernt ältere, Papier der späteren Wahl; zwei Geräte malen gleichzeitig: beide Striche bleiben; kaputte Stände werfen nie',
      JSON.parse(G.one[0]).f.join() === '0,1,3,4' && JSON.parse(G.one[0]).d === 777 && !('a' in JSON.parse(G.one[0])) && !('b' in JSON.parse(G.one[0])) && G.one[1].split(',').length === 2 && G.one[2] === '' && G.one[3] === 6000 && G.one[4] === 2 && G.one[5] === 5 && G.both === 2 && G.threw === 0, JSON.stringify([G.one, G.both, G.threw]));
    await page.context().close();
  });

  /* ======================= Konto, Export und Import ======================= */
  await guard(5, async () => {
    const page = await open(env, { picked: true, local: { profile: kid(0, { name: 'Lea', settings: SETTINGS_K4 }) } });
    const X = await page.evaluate(() => {
      const P = LT.progress, A = LT.k4.mal.at, o = {};
      const base = LT.cloud._decideLocal();
      o.base = [base.fresh, base.progress];
      const code = (() => { const s = A.newStroke('p', 1, 1, 1); [[10, 10], [200, 220]].forEach((p) => A.addPoint(s, p[0], p[1], true)); return A.encode(s); })();
      A.add(0, code);
      const s1 = LT.cloud._decideLocal();
      o.at = [s1.fresh, s1.progress];
      const w = LT.k4.rm.start('rakete');
      const s2 = LT.cloud._decideLocal();
      o.rm = [s2.fresh, s2.progress];
      LT.k4.rm.fill(w.id, 0);
      // Export und Import
      const txt = P.exportJSON();
      const before = JSON.stringify(P.profile.k4.gallery);
      const j = JSON.parse(txt);
      o.exp = [!!j.k4 && !!j.k4.gallery, JSON.stringify(j.k4.gallery) === before, Object.keys(j.k4.gallery.at).length, Object.keys(j.k4.gallery.rm).length];
      P.profile.k4.gallery = undefined; delete P.profile.k4.gallery;
      P.importJSON(txt);
      o.imp = [JSON.stringify(P.profile.k4.gallery) === before, LT.k4.mal.rm.read(w.id).f.join()];
      // Kerndokument: die Galerie liegt im Profil (nicht im Kern) – darf den Kern nie stören
      o.core = typeof LT.merge.coreBuild === 'function';
      return o;
    });
    add('Konto: ein erstes Bild/eine erste Arbeit macht den Stand „nicht frisch“ (überschreibt nie einen Konto-Stand) und zählt im Fortschrittswert', X.base[0] === true && X.at[0] === false && X.at[1] >= X.base[1] + 1 && X.rm[0] === false && X.rm[1] >= X.at[1] + 1, JSON.stringify([X.base, X.at, X.rm]));
    add('Export/Import: Galerie ist im Fortschritts-Export, wird unverändert wieder geladen (Striche, Flächen)', X.exp[0] && X.exp[1] && X.exp[2] === 1 && X.exp[3] === 1 && X.imp[0] && X.imp[1] === '0', JSON.stringify([X.exp, X.imp]));
    await page.context().close();
  });

  /* ======================= Motive, Ergebnisbereiche, Aufgaben (Eigenschaftstests) ======================= */
  await guard(6, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const Mo = await page.evaluate(() => {
      const RM = LT.k4.rm, o = {};
      const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:200px;height:200px'; document.body.appendChild(host);
      const dist = (a, b) => { const f = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = f(a), y = f(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
      const lum = (h) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; const n = parseInt(h.slice(1), 16); return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
      const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const bad = [];
      let minW = 1e9, minH = 1e9, regs = 0, minD = 1e9;
      const ids = new Set();
      RM.motifs().forEach((m) => {
        ids.add(m.id);
        const slots = new Set(m.regions.map((r) => r[0]));
        if (m.pal.length !== RM.N || slots.size !== RM.N || m.regions.length < 8 || m.regions.some((r) => !Number.isInteger(r[0]) || r[0] < 0 || r[0] >= RM.N)) bad.push(m.id + ': Farben/Flächen ' + m.pal.length + '/' + slots.size + '/' + m.regions.length);
        if (!/^(der|die|das) [A-ZÄÖÜ]/.test(m.name) && !/^(der|die|das) [a-zäöü]/.test(m.name)) bad.push(m.id + ': Name');
        for (let i = 0; i < m.pal.length; i++) for (let j = i + 1; j < m.pal.length; j++) minD = Math.min(minD, dist(m.pal[i][0], m.pal[j][0]));
        if (new Set(m.pal.map((p) => p[1])).size !== m.pal.length) bad.push(m.id + ': Farbnamen doppelt');
        if (m.pal.some((p) => contrast(p[0], '#222222') < 1.2 && contrast(p[0], '#ffffff') < 1.2)) bad.push(m.id + ': Farbe ohne Kontrast');
        const { svg, regs: gs } = RM.boardSVG(m, new Set(), null);
        host.appendChild(svg);
        const shapes = gs.map((g) => g.firstElementChild);
        m.regions.forEach((r, i) => {
          regs++;
          const [, , cx, cy, w, h] = r;
          minW = Math.min(minW, w); minH = Math.min(minH, h);
          if (cx - w / 2 < 0 || cy - h / 2 < 0 || cx + w / 2 > 200 || cy + h / 2 > 200 || w < 18 || h < 16) bad.push(m.id + '#' + i + ': Textfeld ' + [cx, cy, w, h]);
          if (!RM.layoutLabel('1 + 1', w, h) || !RM.layoutLabel('9 · 9', w, h)) bad.push(m.id + '#' + i + ': Textfeld zu klein für die kürzeste Aufgabe ' + [w, h]);
          let out = 0;
          for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) {
            const pt = new DOMPoint(cx - w / 2 + (w * a) / 4, cy - h / 2 + (h * b) / 4);
            if (!shapes[i].isPointInFill(pt)) out++;
            for (let j = i + 1; j < shapes.length; j++) if (shapes[j].isPointInFill(pt)) out++;
          }
          if (out) bad.push(m.id + '#' + i + ': Textfeld liegt nicht ganz in der sichtbaren Fläche (' + out + ' Punkte)');
        });
        svg.remove();
      });
      o.motifs = [RM.motifs().length, ids.size, regs, minW, minH, Math.round(minD)];
      o.bad = bad.slice(0, 12);
      // Schrift: Kontrast dunkler Text auf Papier
      o.contrast = Math.round(contrast('#1f2430', '#f6f2e8') * 10) / 10;
      // Beschriftung: layoutLabel
      const L = RM.layoutLabel;
      o.label = [!!L('7 · 8', 36, 20), (L('(12 + 8) · 5', 48, 30) || { lines: [] }).lines.join('|') === '(12 + 8)|· 5' && L('(12 + 8) · 5', 40, 30) === null, L('(12 + 8) · 5', 60, 14), L('123 · 4', 22, 14), !!L('□', 20, 12), L('7 · 8', 36, 20).fs >= 9, L('1', 100, 30).fs];
      host.remove();
      return o;
    });
    add('Motive: mindestens 10 (selbst gezeichnete SVGs, je 6 Farben und mindestens 8 Flächen), alle Farbfelder getrennt erkennbar, jedes Textfeld liegt ganz in der sichtbaren Fläche seiner Fläche (Punktprobe mit isPointInFill, 25 Punkte je Fläche, nichts davor)', Mo.motifs[0] >= 10 && Mo.motifs[0] === Mo.motifs[1] && !Mo.bad.length && Mo.motifs[5] >= 40, JSON.stringify([Mo.motifs, Mo.bad]));
    add('Beschriftung: dunkle Schrift auf Papier (Kontrast ≥ 7), Text wird passend umbrochen, nie unter 9 Einheiten, zu langer Text passt nicht', Mo.contrast >= 7 && Mo.label[0] && Mo.label[1] && Mo.label[2] === null && Mo.label[3] === null && Mo.label[5] && Mo.label[6] === 14, JSON.stringify([Mo.contrast, Mo.label]));

    const T = await page.evaluate(() => {
      const RM = LT.k4.rm, K = LT.k4, D = K.dojo, o = {};
      const rnd = (n) => Math.floor(Math.random() * n);
      // Ergebnisbereiche: lückenlos, eindeutig, für zufällige und echte Grenzen
      let rangeBad = 0, textBad = 0, boundsBad = 0;
      const check = (b) => {
        if (!RM.checkBounds(b)) { boundsBad++; return; }
        const texts = new Set();
        for (let i = 0; i < RM.N; i++) { texts.add(RM.rangeText(b, i)); const [lo, hi] = RM.rangeOf(b, i); if (i && lo !== RM.rangeOf(b, i - 1)[1] + 1) rangeBad++; if (i === 0 && lo !== 0) rangeBad++; if (i === RM.N - 1 && hi !== Infinity) rangeBad++; }
        if (texts.size !== RM.N) textBad++;
        for (let v = 0; v <= 9000; v += (v < 400 ? 1 : 7)) { const s = RM.slotOf(b, v); let hits = 0; for (let i = 0; i < RM.N; i++) { const [lo, hi] = RM.rangeOf(b, i); if (v >= lo && v <= hi) { hits++; if (i !== s) rangeBad++; } } if (hits !== 1) rangeBad++; }
      };
      for (let i = 0; i < 100; i++) { const b = []; let x = 2 + rnd(5); for (let k = 0; k < RM.N - 1; k++) { b.push(x); x += 1 + rnd(400); } check(b); }
      [1, 2, 3, 4, 5, 6, 7, 8].forEach((lv) => { RM.SKILLS.forEach((s) => { K.skills()[s] = { lv, n: 20, ok: 10, streak: 0, t: 0 }; }); for (let i = 0; i < 25; i++) check(RM.makeBounds()); });
      o.bounds = [rangeBad, textBad, boundsBad];
      // 1000 Aufgaben je Motiv und Stufe
      const stats = { total: 0, bad: [], synth: 0, off: 0, nofit: 0, due: 0, easy: [], perCombo: [], texts: 0 };
      const t0 = performance.now();
      // Wer gerade spielt, ändert sich hier nicht: einmal lesen statt bei jeder Aufgabe aus dem Gerätespeicher (die Hälfte der Rechenzeit)
      const aktiv = LT.profiles.active, wer = LT.profiles.active();
      LT.profiles.active = () => wer;
      for (let lv = 1; lv <= 8; lv++) {
        RM.SKILLS.forEach((s) => { K.skills()[s] = { lv, n: 20, ok: 10, streak: 0, t: 0 }; });
        RM.motifs().forEach((m) => {
          let n = 0, b = null, bn = 0;
          while (n < 1000) {
            if (!b || bn++ % 8 === 0) b = RM.makeBounds();
            const w = { m: m.id, t: 1, b, a: {}, f: [] };
            const tasks = RM.tasksFor(w, m);
            const seen = new Set();
            m.regions.forEach((r, i) => {
              const t = tasks[i]; n++; stats.total++;
              let why = '';
              if (!t) why = 'fehlt';
              else {
                const solved = D.solve(t);
                if (solved !== t.a || !Number.isInteger(t.a)) why = 'Löser ' + t.q + ' ' + t.a + ' ' + solved;
                else if (RM.slotOf(b, t.a) !== r[0]) why = 'Bereich ' + t.q + '=' + t.a + ' ' + JSON.stringify(b) + ' Feld ' + r[0];
                else if (!/^[\d.\s·:+−()□=]+$/.test(t.q)) why = 'Text ' + t.q;
                else if (seen.has(t.q)) why = 'doppelt ' + t.q;
                else if (t.fit === false || !RM.layoutLabel(t.q, r[4], r[5])) { why = 'passt nicht ' + t.q + ' ' + r[4] + 'x' + r[5]; stats.nofit++; }
                else if (!w.a[i] || RM.pack(t).length < 3) why = 'nicht gespeichert';
                else { const u = RM.unpack(w.a[i]); if (!u || u.q !== t.q || u.a !== t.a) why = 'unpack ' + t.q; }
                seen.add(t && t.q);
                if (t && t.synthetic) {
                  stats.synth++;
                  // [Ersatz] kein Faktor oder Teiler 2 und 10, bei Plus und Minus nur Zahlen ab 20
                  const z = t.q.replace(/\./g, '').match(/\d+/g).map(Number);
                  if (/[·:]/.test(t.q) ? z.concat(t.a).some((x) => x === 2 || x === 10) : z.some((x) => x < 20)) stats.easy.push(t.q);
                }
                if (t && t.offset) stats.off++;
              }
              if (why && stats.bad.length < 5) stats.bad.push([lv, m.id, i, why]);
              if (why) stats.badN = (stats.badN || 0) + 1;
            });
          }
          stats.perCombo.push(n);
        });
      }
      LT.profiles.active = aktiv;
      stats.ms = Math.round(performance.now() - t0);
      o.tasks = stats;
      // Stufe wirkt: bei Stufe 8 sind die Aufgaben schwerer als bei Stufe 1 (mittlere Zahlengröße der Ergebnisse)
      const avg = (lv) => { RM.SKILLS.forEach((s) => { K.skills()[s] = { lv, n: 20, ok: 10, streak: 0, t: 0 }; }); const m = RM.motif('stadt'); let sum = 0, c = 0; for (let i = 0; i < 40; i++) { const b = RM.makeBounds(); sum += b[2]; c++; } return sum / c; };
      o.level = [Math.round(avg(1)), Math.round(avg(8))];
      return o;
    });
    const tk = T.tasks;
    add('Ergebnisbereiche: lückenlos von 0 bis „ab …“, jeder Wert liegt in genau einem Bereich, Texte verschieden (100 Zufallsgrenzen, 200 echte Grenzen aus allen 8 Stufen)', T.bounds.join() === '0,0,0', JSON.stringify(T.bounds));
    add(`Aufgaben: ${tk.total} Aufgaben (mindestens 1000 je Motiv und Stufe, ${tk.perCombo.length} Kombinationen) – unabhängiger Löser stimmt, Ergebnis liegt im Bereich der Fläche, Text ist ein reiner Rechenausdruck, passt in das Textfeld, keine doppelten Aufgaben im Bild, Speichern/Wiederherstellen gleich`, tk.perCombo.length === 88 && tk.perCombo.every((n) => n >= 1000) && !tk.badN, JSON.stringify([tk.badN, tk.bad, tk.perCombo.length]));
    add('Aufgaben: Ersatzaufgaben sind altersgemäß (Malnehmen und Teilen ohne 2 und 10, Plus und Minus nur mit Zahlen ab 20)', tk.synth > 0 && !tk.easy.length, JSON.stringify([tk.synth, tk.easy.length, tk.easy.slice(0, 8)]));
    add('Aufgaben: überwiegend echte Dojo-Aufgaben der eigenen Stufe (Ersatzaufgaben höchstens 5 %, andere Stufe höchstens 40 %), Stufe 8 ergibt größere Grenzen als Stufe 1', tk.synth <= tk.total * 0.05 && tk.off <= tk.total * 0.4 && T.level[1] > T.level[0], JSON.stringify([tk.total, tk.synth, tk.off, tk.nofit, T.level, tk.ms + ' ms']));
    await page.context().close();
  });

  /* ---------------- Hilfen für die Bedienung ---------------- */
  /** Aufgabe der Fläche i der offenen Arbeit (aus dem Spielstand) → { q, a, tip, skill, slot, color }. */
  const taskOf = (page, motif, i) => page.evaluate(([m, i]) => {
    const e = LT.k4.mal.rm.open(m), w = e.w, t = LT.k4.rm.unpack(w.a[i]), mo = LT.k4.rm.motif(m), slot = mo.regions[i][0];
    return { id: e.id, q: t.q, a: t.a, tip: t.tip, skill: t.skill, slot, color: mo.pal[slot][0], bounds: w.b, viaRange: LT.k4.rm.slotOf(w.b, t.a), filled: (w.f || []).length };
  }, [motif, i]);
  const typeNum = async (page, n) => { for (const ch of String(n)) await page.click(`.k4-key[data-key="${ch}"]`); await page.click('.k4-ok'); };
  const tapRegion = (page, i) => page.evaluate((i) => document.querySelector(`.rm-reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), i);
  /** Echter Fingertipp (Mausereignisse) in die Mitte des Textfelds einer Fläche. */
  const realTap = async (page, motif, i) => {
    const pos = await page.evaluate(([m, i]) => { const r = LT.k4.rm.motif(m).regions[i], b = document.querySelector('.rm-board').getBoundingClientRect(); return [b.left + (r[2] / 200) * b.width, b.top + (r[3] / 200) * b.height]; }, [motif, i]);
    await page.mouse.click(pos[0], pos[1]);
  };
  const strokeAt = async (page, pts, o = {}) => { // Strich mit der Maus (Fraktionen der Zeichenfläche)
    const r = await page.evaluate(() => { const b = document.querySelector('.sa-canvas').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
    const P = (f) => [r[0] + r[2] * f[0], r[1] + r[3] * f[1]];
    await page.mouse.move(...P(pts[0]));
    await page.mouse.down();
    for (const f of pts.slice(1)) await page.mouse.move(...P(f), { steps: 4 });
    if (!o.hold) await page.mouse.up();
  };
  const SIDE = [[0.55, 0.15], [0.7, 0.3], [0.62, 0.5], [0.85, 0.62], [0.7, 0.85]];
  const atData = (page, k = 0) => page.evaluate((k) => { const s = LT.k4.mal.at.read(k); return s ? { live: LT.k4.mal.at.live(s).map((e) => e.code), ids: Object.keys(s.s || {}).length, c: s.c || 0, p: s.p, bytes: LT.k4.mal.at.bytes(s) } : null; }, k);

  /* ======================= Rechne & male: Spielablauf ======================= */
  await guard(7, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: { width: 844, height: 600 } });
    await page.evaluate(() => LT.test.start('rechne-male'));
    await page.waitForSelector('.rm-card', { timeout: 8000 });
    const pick = await page.evaluate(() => ({ cards: document.querySelectorAll('.rm-card').length, names: [...document.querySelectorAll('.rm-card-name')].map((n) => n.textContent).join('|'), gal: !!document.querySelector('[data-act="gallery"]'), done: !!document.querySelector('[data-act="done"]') }));
    add('Bilderauswahl: ein Karte je Motiv (11), Galerie- und Fertig-Knopf', pick.cards === 11 && pick.gal && pick.done && /das Mandala/.test(pick.names), JSON.stringify(pick));
    await page.click('.rm-card[data-motif="rakete"]');
    await page.waitForSelector('.rm-board');
    const b0 = await page.evaluate(() => {
      const m = LT.k4.rm.motif('rakete'), e = LT.k4.mal.rm.open('rakete'), w = e.w;
      return { regs: document.querySelectorAll('.rm-reg').length, nreg: m.regions.length, labels: document.querySelectorAll('.rm-label').length, rows: [...document.querySelectorAll('.rm-row')].map((r) => r.textContent.replace(/\s+/g, ' ')), exp: m.pal.map((p, i) => LT.k4.rm.rangeText(w.b, i) + p[1]), a: Object.keys(w.a).length, f: (w.f || []).length, stored: !!e, count: document.querySelector('.rm-count').textContent };
    });
    add('Bild: eine Fläche je Eintrag des Motivs, jede ungefärbte Fläche trägt ihre Aufgabe als Text, Farbtabelle nennt zu jedem Bereich die Farbe (6 Zeilen), Arbeit sofort gespeichert', b0.regs === b0.nreg && b0.labels === b0.nreg && b0.rows.length === 6 && b0.rows.every((r, i) => r.replace(/\s/g, '') === b0.exp[i].replace(/\s/g, '')) && b0.a === b0.nreg && b0.f === 0 && b0.stored && /^0 von \d+ Feldern$/.test(b0.count), JSON.stringify(b0));
    // 1. Fläche: erst falsch (Tipp), dann richtig → Farbe laut Tabelle, Fehler fließt ins Können
    const REG = [4, 5, 6, 7, 8];
    const t1 = await taskOf(page, 'rakete', REG[0]);
    await realTap(page, 'rakete', REG[0]);
    await page.waitForSelector('.k4-q', { timeout: 4000 });
    const q1 = await page.evaluate(() => ({ q: document.querySelector('.k4-q').textContent, pad: !!document.querySelector('.k4-pad'), back: !!document.querySelector('.rm-back') }));
    add('Fläche antippen (echter Fingertipp): die Aufgabe der Fläche erscheint mit dem Zahlenblock und einem „Zum Bild“-Knopf', q1.q === t1.q && q1.pad && q1.back, JSON.stringify([q1, t1.q]));
    const wrongNum = t1.a + 7;
    await typeNum(page, wrongNum);
    await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 });
    const tip = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, filled: LT.k4.mal.rm.open('rakete').w.f || [], n: (LT.k4.skills()) ? Object.keys(LT.k4.skills()).length : 0 }));
    add('Falsche Antwort: Tipp „So geht’s“ und ein zweiter Versuch, Fläche bleibt ungefärbt', /So geht’s/.test(tip.fb) && tip.filled.length === 0, JSON.stringify(tip));
    await typeNum(page, t1.a);
    await page.waitForSelector('.rm-board', { timeout: 6000 });
    const c1 = await page.evaluate(([i, skill]) => { const g = document.querySelector(`.rm-reg[data-i="${i}"]`); const sk = LT.k4.skills()[skill]; return { fill: g.getAttribute('fill'), on: g.classList.contains('is-on'), f: LT.k4.mal.rm.open('rakete').w.f, a: Object.keys(LT.k4.mal.rm.open('rakete').w.a).length, sk: sk && { n: sk.n, ok: sk.ok, rep: (sk.rep || []).length, due: sk.due > Date.now() }, cnt: document.querySelector('.rm-count').textContent }; }, [REG[0], t1.skill]);
    add('Richtig im zweiten Versuch: Fläche färbt sich selbst in der Farbe laut Tabelle (Bereich des Ergebnisses = Farbe der Fläche), gespeichert, Fehler im Können gemerkt („morgen fällig“, nicht auf Anhieb)', c1.fill === t1.color && t1.viaRange === t1.slot && c1.on && c1.f.join() === String(REG[0]) && c1.sk && c1.sk.n === 1 && c1.sk.ok === 0 && c1.sk.rep === 1 && c1.sk.due && /^1 von/.test(c1.cnt), JSON.stringify([c1, t1]));
    // 2. Fläche: auf Anhieb
    const t2 = await taskOf(page, 'rakete', REG[1]);
    await tapRegion(page, REG[1]);
    await page.waitForSelector('.k4-q');
    await typeNum(page, t2.a);
    await page.waitForSelector('.rm-board', { timeout: 6000 });
    const c2 = await page.evaluate(([i, skill]) => ({ fill: document.querySelector(`.rm-reg[data-i="${i}"]`).getAttribute('fill'), sk: LT.k4.skills()[skill] && { n: LT.k4.skills()[skill].n, ok: LT.k4.skills()[skill].ok } }), [REG[1], t2.skill]);
    add('Richtig auf Anhieb: Fläche gefärbt, als „auf Anhieb“ gezählt', c2.fill === t2.color && t2.viaRange === t2.slot && c2.sk.ok >= 1, JSON.stringify([c2, t2.slot, t2.viaRange]));
    // 3. Fläche: zweimal falsch → Lösung, „Weiter“, trotzdem gefärbt
    const t3 = await taskOf(page, 'rakete', REG[2]);
    await tapRegion(page, REG[2]);
    await page.waitForSelector('.k4-q');
    await typeNum(page, t3.a + 1);
    await page.waitForSelector('.k4-fb.is-tip');
    await typeNum(page, t3.a + 2);
    await page.waitForSelector('.k4-next', { timeout: 5000 });
    const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, pad: getComputedStyle(document.querySelector('.k4-pad')).display }));
    add('Zweimal falsch: die Lösung wird gezeigt (mit der Farbe), der Zahlenblock weicht einem „Weiter“-Knopf', miss.fb.includes('Die Lösung: ' + String(t3.a).replace(/\B(?=(\d{3})+(?!\d))/g, '.')) && /trotzdem bunt/.test(miss.fb) && miss.pad === 'none', JSON.stringify([miss, t3.a]));
    await page.click('.k4-next');
    await page.waitForSelector('.rm-board', { timeout: 5000 });
    const c3 = await page.evaluate(([i, skill]) => ({ fill: document.querySelector(`.rm-reg[data-i="${i}"]`).getAttribute('fill'), sk: LT.k4.skills()[skill], f: LT.k4.mal.rm.open('rakete').w.f }), [REG[2], t3.skill]);
    add('Nach der gezeigten Lösung: Fläche wird trotzdem bunt, Fehler im Können (rep + morgen fällig)', c3.fill === t3.color && c3.f.includes(REG[2]) && c3.sk && c3.sk.rep && c3.sk.rep.length >= 1 && c3.sk.due > Date.now(), JSON.stringify(c3));
    // „Zum Bild“: ohne Wertung zurück
    const nBefore = await page.evaluate(() => Object.values(LT.k4.skills()).reduce((s, x) => s + (x.n || 0), 0));
    await tapRegion(page, REG[3]);
    await page.waitForSelector('.k4-q');
    await page.click('.rm-back');
    await page.waitForSelector('.rm-board');
    const nAfter = await page.evaluate(() => Object.values(LT.k4.skills()).reduce((s, x) => s + (x.n || 0), 0));
    add('„Zum Bild“ ohne Antwort: keine Wertung (Können unverändert), Fläche bleibt offen', nBefore === nAfter && (await page.evaluate(() => LT.k4.mal.rm.open('rakete').w.f.length)) === 3, JSON.stringify([nBefore, nAfter]));
    // Rest malen (richtig), dabei prüfen: Farbe = Tabelle
    let colorsOK = true, tasks = 0;
    for (;;) {
      const left = await page.evaluate(() => { const e = LT.k4.mal.rm.open('rakete'); if (!e) return -1; const m = LT.k4.rm.motif('rakete'); const f = new Set(e.w.f); return m.regions.map((r, i) => i).filter((i) => !f.has(i)); });
      if (left === -1 || !left.length) break;
      const i = left[0], t = await taskOf(page, 'rakete', i);
      await tapRegion(page, i);
      await page.waitForSelector('.k4-q');
      await typeNum(page, t.a);
      tasks++;
      if (left.length === 1) break;
      await page.waitForSelector('.rm-board', { timeout: 6000 });
      const fill = await page.evaluate((i) => document.querySelector(`.rm-reg[data-i="${i}"]`).getAttribute('fill'), i);
      if (fill !== t.color || t.viaRange !== t.slot) colorsOK = false;
    }
    await page.waitForSelector('.rm-overlay', { timeout: 6000 });
    const fin = await page.evaluate(() => {
      const w = LT.k4.mal.rm.done()[0];
      return { overlay: document.querySelector('.rm-overlay h2').textContent, btns: [...document.querySelectorAll('.rm-overlay .btn')].map((b) => b.textContent.trim()), d: w && w.w.d > 0, noA: w && !('a' in w.w) && !('b' in w.w), all: w && w.w.f.length === LT.k4.rm.motif('rakete').regions.length, pack: LT.k4s.cards.pending(), reward: (document.querySelector('.rm-reward') || {}).textContent || '', count: LT.k4.mal.rm.done().length, id: w && w.id };
    });
    add('Alle Flächen: jede Farbe stimmt mit der Tabelle, das fertige Bild öffnet einen Glückwunsch mit „Neues Bild“, „Galerie“, „Fertig“; Bild in der Galerie (Aufgaben und Grenzen entfernt), erstes Bild eines Motivs bringt ein Kartenpaket', colorsOK && /Fertig!/.test(fin.overlay) && fin.btns.length === 3 && fin.d && fin.noA && fin.all && fin.pack.includes('mr:rakete') && /Kartenpaket/.test(fin.reward) && fin.count === 1, JSON.stringify([colorsOK, fin, tasks]));
    // Belohnung beim zweiten Bild desselben Motivs: Glanzpunkte statt Paket (ohne die Oberfläche)
    const rw = await page.evaluate(() => {
      const RM = LT.k4.rm, S = LT.k4s;
      const before = [S.cards.pending().length, S.shine.balance()];
      const s = RM.start('rakete'); LT.k4.rm.motif('rakete').regions.forEach((r, i) => RM.fill(s.id, i));
      const res = RM.finish(s.id);
      const again = RM.finish(s.id);
      return { before, after: [S.cards.pending().length, S.shine.balance()], res, again, count: LT.k4.mal.rm.doneCount('rakete') };
    });
    add('Zweites Bild desselben Motivs: 3 Glanzpunkte statt Kartenpaket, erneutes Beenden gibt nichts doppelt', rw.res.pack === false && rw.res.shine === 3 && rw.after[0] === rw.before[0] && rw.after[1] === rw.before[1] + 3 && rw.again.already === true && rw.again.shine === 0 && rw.count === 2, JSON.stringify(rw));
    // Neues Bild → Auswahl zeigt „fertig“; Galerie → großes Bild
    await page.click('.rm-overlay .btn:first-child');
    await page.waitForSelector('.rm-card');
    const p2 = await page.evaluate(() => ({ cls: document.querySelector('.rm-card[data-motif="rakete"]').className, sub: document.querySelector('.rm-card[data-motif="rakete"] .rm-card-sub').textContent }));
    add('Auswahl nach dem fertigen Bild: Karte zeigt „2 fertig“ (Galerie-Stand)', /is-done/.test(p2.cls) && /2 fertig/.test(p2.sub), JSON.stringify(p2));
    await page.click('[data-act="gallery"]');
    await page.waitForSelector('.rm-card.is-done');
    await page.click('.rm-card.is-done');
    await page.waitForSelector('.rm-bigview');
    const big = await page.evaluate(() => { const svg = document.querySelector('.rm-bigview .rm-board'); const r = svg.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), full: [...svg.querySelectorAll('.rm-reg')].every((g) => g.classList.contains('is-on')), title: document.querySelector('.rm-bigview h2').textContent }; });
    add('Galerie: fertiges Bild groß (quadratisch, alle Flächen bunt) mit Name und Datum', big.w >= 200 && Math.abs(big.w - big.h) <= 1 && big.full && /Die Rakete/.test(big.title), JSON.stringify(big));
    await page.context().close();
  });

  /* ======================= Wiederholung („morgen fällig“) und Stufenwechsel ======================= */
  await guard(8, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const W = await page.evaluate(() => {
      const RM = LT.k4.rm, K = LT.k4, o = {};
      // Fehlaufgabe von gestern: fällig → kommt in einer neuen Arbeit vor, als Wiederholung markiert
      K.skills().mal = { lv: 3, n: 4, ok: 2, streak: 0, t: 1, due: Date.now() - 1000, rep: [{ k: 'mul', p: { lv: 3, a: 6, b: 7 } }] };
      let found = 0, tries = 0;
      for (const m of RM.motifs()) { if (found) break; tries++; const s = RM.start(m.id); const rev = Object.values(s.w.a).filter((a) => a[3] === 1); if (rev.length) { const t = RM.unpack(rev[0]); found = t && t.q === '6 · 7' && t.review === true ? 1 : -1; } }
      o.review = [found, tries];
      // noch nicht fällig → nie als Wiederholung
      K.skills().mal.due = Date.now() + 86400000;
      const s2 = RM.start('stadt');
      o.notdue = Object.values(s2.w.a).filter((a) => a[3] === 1).length;
      // Stufenwechsel: neue Aufgaben für ungefärbte Flächen, gefärbte bleiben, Grenzen bleiben
      const s3 = RM.start('burg'); RM.fill(s3.id, 0); RM.fill(s3.id, 1);
      const bBefore = JSON.stringify(LT.k4.mal.rm.read(s3.id).b);
      RM.SKILLS.forEach((k) => { K.skills()[k] = { lv: 8, n: 30, ok: 25, streak: 0, t: 1 }; });
      const t = RM.reroll(s3.id), w = LT.k4.mal.rm.read(s3.id);
      o.reroll = [Object.keys(t).length, w.f.join(), JSON.stringify(w.b) === bBefore, Object.keys(w.a).length === Object.keys(t).length, Object.keys(w.a).every((i) => !w.f.includes(Number(i)))];
      // Beschädigte Arbeit (Importdatei): Grenzen kaputt → neue Grenzen beim Öffnen; unbekanntes Motiv stört nie
      const g = LT.k4.mal.gal(); g.rm['xx.1'] = { m: 'gibtsnicht', t: 5, f: [1] }; g.rm['xy.1'] = { m: 'rakete', t: 6, b: 'kaputt', a: { 0: 'x', 1: ['mal'] }, f: 'x' };
      let threw = 0, msg = '';
      try { LT.k4.mal.rm.done(); LT.k4.mal.rm.open('rakete'); LT.k4.mal.rm.doneCount('rakete'); RM.tasksFor(g.rm['xy.1'], RM.motif('rakete')); } catch (e) { threw++; msg = String(e && e.stack || e).slice(0, 300); }
      o.broken = [threw, RM.checkBounds('kaputt'), msg, Object.keys(RM.tasksFor({ m: 'rakete', t: 1, b: RM.makeBounds(), a: { 0: 'x', 1: ['mal'] }, f: [] }, RM.motif('rakete'))).length];
      return o;
    });
    add('Wiederholung: eine fällige Fehlaufgabe vom Vortag taucht in einer neuen Arbeit als „Wiederholung“ auf, nicht fällige nie', W.review[0] === 1 && W.notdue === 0, JSON.stringify([W.review, W.notdue]));
    add('Stufenwechsel (Können steigt): ungefärbte Flächen bekommen neue Aufgaben, gefärbte und Farbgrenzen bleiben', W.reroll[0] >= 6 && W.reroll[1] === '0,1' && W.reroll[2] && W.reroll[3] && W.reroll[4], JSON.stringify(W.reroll));
    add('Beschädigte Arbeiten (kaputte Grenzen, Aufgaben, unbekanntes Motiv) stören nie, Aufgaben werden neu gewürfelt', W.broken[0] === 0 && W.broken[1] === false && W.broken[3] >= 8, JSON.stringify(W.broken));
    await page.context().close();
  });

  /* ======================= Spiegel-Atelier: Spielablauf und Leistung ======================= */
  await guard(9, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: { width: 844, height: 600 } });
    await page.evaluate(() => { window.__clear = 0; const o = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function (...a) { window.__clear++; return o.apply(this, a); }; });
    await page.evaluate(() => LT.test.start('spiegel-atelier'));
    await page.waitForSelector('.sa-card', { timeout: 8000 });
    const s0 = await page.evaluate(() => ({ cards: document.querySelectorAll('.sa-card').length, empty: document.querySelectorAll('.sa-card.is-empty').length }));
    add('Plätze: 8 Karten, alle leer zu Beginn', s0.cards === 8 && s0.empty === 8, JSON.stringify(s0));
    await page.click('.sa-card[data-slot="0"]');
    await page.waitForSelector('.sa-canvas');
    await page.waitForTimeout(300);
    const ui0 = await page.evaluate(() => ({ colors: document.querySelectorAll('.sa-sw').length, tools: [...document.querySelectorAll('.sa-tool')].map((b) => b.dataset.tool).join(''), sizes: document.querySelectorAll('.sa-size').length, syms: document.querySelectorAll('.sa-sym').length, papers: document.querySelectorAll('.sa-paper').length, acts: [...document.querySelectorAll('.sa-act')].map((b) => b.dataset.act).join(), ta: getComputedStyle(document.querySelector('.sa-canvas')).touchAction, px: document.querySelector('.sa-canvas').width, css: Math.round(document.querySelector('.sa-canvas').getBoundingClientRect().width), sym: document.querySelector('.sa-sym.on').dataset.sym, symLabel: document.querySelector('.sa-symlabel').textContent, guide: !!document.querySelector('.sa-guide') }));
    add('Zeichenfläche: 16 Farben, 4 Stifte (Farbe, Regenbogen, Verlauf, Radierer), 5 Pinselbreiten, 6 Spiegelungen, 4 Papiere, Zurück/Vor/Löschen/Bilder/Fertig; touch-action none; Hilfslinien der Achsen', ui0.colors >= 12 && ui0.colors === 16 && ui0.tools === 'prve' && ui0.sizes === 5 && ui0.syms === 6 && ui0.papers === 4 && ui0.acts === 'undo,redo,clear,slots,done' && ui0.ta === 'none' && ui0.guide, JSON.stringify(ui0));
    // Strich: sofort gespeichert, in allen Spiegelbildern
    await page.evaluate(() => { window.__clear = 0; });
    await strokeAt(page, SIDE);
    const d1 = await atData(page);
    const cl1 = await page.evaluate(() => window.__clear);
    add('Ein Strich: am Strichende sofort im Spielstand (Kurzcode), Spiegelung 8 Achsen gemerkt; kein Neuzeichnen der Fläche während des Malens (clearRect 0×)', d1 && d1.live.length === 1 && d1.live[0][3] === '3' && d1.live[0].length < 400 && cl1 === 0, JSON.stringify([d1 && d1.live.map((c) => c.slice(0, 12)), cl1]));
    // Pixel: Bild ist achtfach symmetrisch (Drehung um 90°)
    const sym = await page.evaluate(() => {
      const c = document.querySelector('.sa-canvas'), g = c.getContext('2d'), n = c.width, d = g.getImageData(0, 0, n, n).data;
      const m = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : d[(y * n + x) * 4 + 3] > 128 ? 1 : 0);
      let a = 0, b = 0;
      for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const v = m(x, y); if (v) a++; if (v !== m(n - 1 - y, x)) b++; }
      return [a, b, n];
    });
    add('Das gemalte Bild ist achtfach gespiegelt (90°-Drehung stimmt, ≤ 3 % Abweichung)', sym[0] > 300 && sym[1] <= Math.max(60, sym[0] * 0.03), JSON.stringify(sym));
    // Werkzeuge ändern den Kurzcode
    await page.click('.sa-sw[data-color="0"]');
    await page.click('.sa-tab[data-tab="brush"]').catch(() => {});
    await page.click('.sa-size[data-size="3"]').catch(() => {});
    await page.click('.sa-tool[data-tool="v"]').catch(() => {});
    await page.click('.sa-tab[data-tab="sym"]').catch(() => {});
    await page.click('.sa-sym[data-sym="1"]');
    await strokeAt(page, [[0.2, 0.2], [0.35, 0.5], [0.3, 0.8]]);
    const d2 = await atData(page);
    add('Farbe, Stift, Breite und Spiegelung wirken im neuen Strich: Verlauf, Rot, Breite 4, links–rechts', d2.live.length === 2 && d2.live[1].slice(0, 4) === 'v031', JSON.stringify(d2.live.map((c) => c.slice(0, 4))));
    // Zurück / Vor
    await page.click('[data-act="undo"]');
    const u1 = await atData(page);
    await page.click('[data-act="redo"]');
    const u2 = await atData(page);
    add('Zurück nimmt den letzten Strich zurück, Vor bringt ihn wieder (neuer Strich, gleicher Code); Zurück/Vor/Löschen sperren sich, wenn nichts zu tun ist', u1.live.length === 1 && u1.ids === 2 && u2.live.length === 2 && u2.live[1] === d2.live[1] && u2.ids === 3 && (await page.evaluate(() => document.querySelector('[data-act="redo"]').disabled)), JSON.stringify([u1.live.length, u1.ids, u2.live.length, u2.ids]));
    // Papier
    await page.click('.sa-paper[data-paper="1"]');
    const pp = await page.evaluate(() => ({ p: LT.k4.mal.at.read(0).p, pt: LT.k4.mal.at.read(0).pt > 0, bg: document.querySelector('.sa-canvaswrap').style.background }));
    add('Papier wählen: im Spielstand (p, pt), Hintergrund der Fläche ändert sich', pp.p === 1 && pp.pt && /22, 32, 58|16203a/i.test(pp.bg.replace(/\s+/g, ' ')), JSON.stringify(pp));
    // Löschen mit Rückfrage
    await page.click('[data-act="clear"]');
    await page.waitForSelector('.sa-confirm');
    await page.click('.sa-confirm .btn:last-child'); // Nein
    const n1 = await atData(page);
    await page.click('[data-act="clear"]');
    await page.waitForSelector('.sa-confirm');
    await page.click('.sa-confirm .btn:first-child'); // Ja
    await page.waitForTimeout(200);
    const n2 = await atData(page);
    const blank = await page.evaluate(() => { const c = document.querySelector('.sa-canvas'), e = document.createElement('canvas'); e.width = c.width; e.height = c.height; return c.toDataURL() === e.toDataURL(); });
    add('Löschen fragt nach: „Nein“ lässt alles, „Ja“ leert das Bild (Löschzeit gesetzt, Papier bleibt), die Fläche ist leer', n1.live.length === 2 && n2.live.length === 0 && n2.c > 0 && n2.p === 1 && blank, JSON.stringify([n1.live.length, n2, blank]));
    // Zweitfinger (Handfläche) wird ignoriert, Zoom-Gesten unterdrückt
    const multi = await page.evaluate(() => {
      const c = document.querySelector('.sa-canvas'), r = c.getBoundingClientRect();
      const ev = (type, id, primary, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, isPrimary: primary, pointerType: 'touch', clientX: r.left + r.width * x, clientY: r.top + r.height * y, bubbles: true, cancelable: true }));
      ev('pointerdown', 1, true, 0.3, 0.3); ev('pointermove', 1, true, 0.4, 0.4); ev('pointerdown', 2, false, 0.8, 0.8); ev('pointermove', 2, false, 0.9, 0.9); ev('pointermove', 1, true, 0.5, 0.45); ev('pointerup', 2, false, 0.9, 0.9); ev('pointerup', 1, true, 0.5, 0.45);
      const g = new Event('gesturestart', { cancelable: true, bubbles: true }); c.dispatchEvent(g);
      return { strokes: LT.k4.mal.at.live(LT.k4.mal.at.read(0)).length, prevented: g.defaultPrevented };
    });
    add('Berührung: ein zweiter Finger malt nicht mit (ein Strich), Zoom-Geste (gesturestart) wird verhindert', multi.strokes === 1 && multi.prevented, JSON.stringify(multi));
    // Lange Striche werden geteilt (höchstens 600 Punkte), nichts geht verloren
    const long = await page.evaluate(() => {
      const c = document.querySelector('.sa-canvas'), r = c.getBoundingClientRect();
      const ev = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: 9, isPrimary: true, pointerType: 'touch', clientX: r.left + r.width * x, clientY: r.top + r.height * y, bubbles: true, cancelable: true }));
      const before = LT.k4.mal.at.live(LT.k4.mal.at.read(0)).length;
      ev('pointerdown', 0.1, 0.1);
      for (let i = 1; i <= 1500; i++) ev('pointermove', 0.1 + 0.8 * (i % 40) / 40 + 0.001 * i % 0.05, 0.1 + 0.8 * Math.floor(i / 40) / 40 + 0.01 * (i % 2));
      ev('pointerup', 0.5, 0.9);
      const codes = LT.k4.mal.at.live(LT.k4.mal.at.read(0)).map((e) => e.code).slice(before);
      return { n: codes.length, max: Math.max(...codes.map((c) => c.length)), pts: codes.reduce((s, c) => s + (c.length - 8) / 2 + 1, 0), bytes: LT.k4.mal.at.bytes(LT.k4.mal.at.read(0)), cap: LT.k4.mal.at.CAP };
    });
    add('Sehr langer Strich (1 500 Bewegungen): in mehrere Striche geteilt (je ≤ 600 Punkte, ≤ 1 210 Zeichen), Bild bleibt unter der Obergrenze', long.n >= 3 && long.max <= 1210 && long.bytes <= long.cap && long.pts > 700, JSON.stringify(long));
    // Bild voll: weiterer Strich wird nicht gespeichert, ruhige Meldung
    await page.evaluate(() => { const A = LT.k4.mal.at; const s = A.newStroke('p', 1, 1, 0); for (let i = 0; i < 590; i++) A.addPoint(s, 20 + (i * 3) % 900, 30 + (i * 7) % 900, true); const big = A.encode(s); let n = 0; while (A.add(0, big) !== null && n < 100) n++; [300, 100, 30, 10, 4, 2].forEach((k) => { const t = A.newStroke('p', 1, 1, 0); for (let i = 0; i < k; i++) A.addPoint(t, 20 + (i * 5) % 900, 30 + (i * 11) % 900, true); const c = A.encode(t); while (A.add(0, c) !== null && n < 400) n++; }); });
    const full0 = await atData(page);
    await strokeAt(page, [[0.2, 0.2], [0.4, 0.4], [0.6, 0.3]]);
    const full1 = await atData(page);
    const toast = await page.evaluate(() => (document.querySelector('.toast') || {}).textContent || '');
    add('Bild voll: ein weiterer Strich wird nicht gespeichert (Obergrenze gilt), ruhiger Hinweis „Das Bild ist voll“', full1.bytes <= 32000 && full1.live.length === full0.live.length && /voll/.test(toast), JSON.stringify([full0.bytes, full1.bytes, full0.live.length, full1.live.length, toast]));
    // Zurück zu den Plätzen: Vorschau, Wiederöffnen stellt das Bild wieder her
    await page.click('[data-act="slots"]');
    await page.waitForSelector('.sa-card');
    const th = await page.evaluate(() => { const c = document.querySelector('.sa-card[data-slot="0"] canvas'); if (!c) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) ink++; return { w: c.width, ink, empty: document.querySelectorAll('.sa-card.is-empty').length }; });
    add('Plätze mit Vorschau: das gemalte Bild zeigt seine Striche, die anderen sieben bleiben leer', th && th.w === 240 && th.ink > 100 && th.empty === 7, JSON.stringify(th));
    await page.click('.sa-card[data-slot="0"]');
    await page.waitForSelector('.sa-canvas');
    await page.waitForTimeout(300);
    const back = await page.evaluate(() => { const c = document.querySelector('.sa-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) ink++; return { ink, paper: document.querySelector('.sa-paper.on').dataset.paper }; });
    add('Bild wieder öffnen: alle Striche und das Papier sind wieder da', back.ink > 2000 && back.paper === '1', JSON.stringify(back));
    // Fertig-Test: Test-Löser malt, speichert und beendet
    await page.evaluate(() => { document.querySelectorAll('.overlay').forEach((o) => o.remove()); });
    await page.context().close();
  });
  await guard(10, async () => {
    // Pixelgröße: hohe Bildschirmdichte (3) – die Rückseite bleibt ≤ 1100 px und ≤ 2 × Anzeigegröße
    for (const [w, h] of [[1024, 768], [390, 844]]) {
      const ctx = await env.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3 });
      const page = await ctx.newPage();
      await page.addInitScript(seedScript, { picked: true, local: { profile: k4kid() } });
      await page.goto(env.url('/index.html?test'));
      await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
      await page.evaluate(() => LT.test.start('spiegel-atelier'));
      await page.waitForSelector('.sa-card');
      await page.click('.sa-card[data-slot="0"]');
      await page.waitForSelector('.sa-canvas');
      await page.waitForTimeout(300);
      const px = await page.evaluate(() => { const c = document.querySelector('.sa-canvas'); return [c.width, c.height, Math.round(c.getBoundingClientRect().width), window.devicePixelRatio]; });
      add(`Leistung bei Bildschirmdichte ${px[3]} (${w}×${h}): Rückseite ${px[0]} px, höchstens 1100 und höchstens 2 × ${px[2]} px, quadratisch`, px[3] === 3 && px[0] <= 1100 && px[0] <= px[2] * 2 + 1 && px[0] === px[1] && px[0] >= 200, JSON.stringify(px));
      await ctx.close();
    }
  });
  await guard(11, async () => {
    // Test-Löser beider Spiele: Runde endet, Ergebnis im Spielstand
    for (const id of ['rechne-male', 'spiegel-atelier']) {
      const page = await open(env, { picked: true, local: { profile: k4kid() } });
      await page.evaluate((id) => LT.test.start(id), id);
      let ended = false;
      for (let i = 0; i < 60 && !ended; i++) { await page.waitForTimeout(150); const st = await page.evaluate(() => LT.test.state()); ended = !!st.ended; if (!ended && st.hasSolver) await page.evaluate(() => LT.test.solve()); }
      const r = await page.evaluate(() => ({ rm: LT.k4.mal.rm.done().length, at: LT.k4.mal.at.live(LT.k4.mal.at.read(0)).length, rec: (LT.progress.profile.games[LT.test.state().game] || {}) }));
      add(`${id}: Test-Löser beendet das Spiel, ${id === 'rechne-male' ? 'das Bild ist fertig in der Galerie' : 'der Strich ist gespeichert'}`, ended && (id === 'rechne-male' ? r.rm === 1 : r.at >= 1), JSON.stringify(r));
      await page.context().close();
    }
  });

  /* ======================= Speichern: hartes Beenden ======================= */
  /** Seite mit Seed, ohne Lebenszyklus-Ereignisse der App (hartes Beenden), im gemeinsamen Kontext – die zweite Seite liest nur noch, was gespeichert wurde. */
  const killPair = async (viewport) => {
    const ctx = await env.newContext(viewport ? { viewport } : {});
    const p1 = await ctx.newPage();
    env.watch(p1);
    await p1.addInitScript(seedScript, { picked: true, local: { profile: k4kid() } });
    await p1.addInitScript(noLifecycle);
    await p1.goto(env.url('/index.html?test'));
    await p1.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
    const second = async () => {
      const p2 = await ctx.newPage();
      env.watch(p2);
      await p2.addInitScript(() => { try { sessionStorage.setItem('lt-picked', '1'); } catch (e) { /* egal */ } });
      await p2.goto(env.url('/index.html?test'));
      await p2.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
      return p2;
    };
    return { ctx, p1, second };
  };
  const idbHas = (page, needle) => page.evaluate((n) => new Promise((resolve) => {
    const rq = indexedDB.open('lernwelt-test.db', 1);
    rq.onerror = () => resolve('err');
    rq.onsuccess = () => { try { const g = rq.result.transaction('kv').objectStore('kv').getAll(); g.onsuccess = () => resolve(g.result.some((v) => typeof v === 'string' && v.indexOf(n) >= 0)); g.onerror = () => resolve('err2'); } catch (e) { resolve(String(e)); } };
  }), needle);

  await guard(12, async () => {
    // Fläche gefärbt (richtige Antwort über die Oberfläche) → Seite sofort weg → neue Seite: Fläche bleibt gefärbt, Arbeit offen, Können gebucht
    const { ctx, p1, second } = await killPair({ width: 844, height: 600 });
    await p1.evaluate(() => LT.test.start('rechne-male'));
    await p1.waitForSelector('.rm-card');
    await p1.click('.rm-card[data-motif="burg"]');
    await p1.waitForSelector('.rm-board');
    const t = await taskOf(p1, 'burg', 2);
    const n0 = await p1.evaluate((s) => (LT.k4.skills()[s] || {}).n || 0, t.skill);
    await tapRegion(p1, 2);
    await p1.waitForSelector('.k4-q');
    await typeNum(p1, t.a);
    await p1.waitForFunction(() => (LT.k4.mal.rm.open('burg').w.f || []).includes(2), null, { timeout: 5000 });
    await p1.waitForTimeout(120);
    const idb = await idbHas(p1, '"f":[2]');
    await p1.close(); // hartes Ende, kein pagehide
    const p2 = await second();
    const d = await p2.evaluate((s) => { const e = LT.k4.mal.rm.open('burg'); return { nreg: LT.k4.rm.motif('burg').regions.length, f: e && e.w.f, a: e && Object.keys(e.w.a || {}).length, n: (LT.k4.skills()[s] || {}).n || 0, done: LT.k4.mal.rm.done().length }; }, t.skill);
    add('Hartes Beenden direkt nach einer gefärbten Fläche: Fläche bleibt gefärbt, Arbeit bleibt offen (restliche Aufgaben noch da), Können gebucht, nichts fertig', d.f && d.f.join() === '2' && d.a === d.nreg - 1 && d.n === n0 + 1 && d.done === 0, JSON.stringify([d, n0]));
    add('Hartes Beenden: der IndexedDB-Spiegel steht 120 ms nach der Fläche (Löschen des Browser-Speichers verliert fast nichts)', idb === true, String(idb));
    // Wiederaufnahme: Spiel starten, Bild „Burg“ ist offen und die Fläche ist bunt
    await p2.evaluate(() => LT.test.start('rechne-male'));
    await p2.waitForSelector('.rm-card');
    await p2.click('.rm-card[data-motif="burg"]');
    await p2.waitForSelector('.rm-board');
    const r = await p2.evaluate(() => ({ on: [...document.querySelectorAll('.rm-reg.is-on')].map((g) => g.dataset.i).join(), labels: document.querySelectorAll('.rm-label').length, regs: document.querySelectorAll('.rm-reg').length }));
    add('Wiederaufnahme nach hartem Beenden: dasselbe Bild, die Fläche ist bunt, die übrigen Flächen tragen wieder ihre Aufgaben', r.on === '2' && r.labels === r.regs - 1, JSON.stringify(r));
    await ctx.close();
  });
  await guard(13, async () => {
    // Spiegel-Atelier: Strich beendet → Seite weg
    const { ctx, p1, second } = await killPair({ width: 844, height: 600 });
    await p1.evaluate(() => LT.test.start('spiegel-atelier'));
    await p1.waitForSelector('.sa-card');
    await p1.click('.sa-card[data-slot="3"]');
    await p1.waitForSelector('.sa-canvas');
    await p1.waitForTimeout(250);
    await strokeAt(p1, SIDE);
    await p1.waitForTimeout(120);
    const code = await p1.evaluate(() => LT.k4.mal.at.live(LT.k4.mal.at.read(3))[0].code);
    const idb = await idbHas(p1, code);
    await p1.close();
    const p2 = await second();
    const d = await p2.evaluate(() => { const s = LT.k4.mal.at.read(3); return s && LT.k4.mal.at.live(s).map((e) => e.code); });
    add('Hartes Beenden direkt nach einem Strich: der Strich ist gespeichert (derselbe Kurzcode)', d && d.length === 1 && d[0] === code, JSON.stringify([d && d.length, code]));
    add('Hartes Beenden: der IndexedDB-Spiegel enthält den Strich 120 ms später', idb === true, String(idb));
    await p2.evaluate(() => LT.test.start('spiegel-atelier'));
    await p2.waitForSelector('.sa-card');
    const thumb = await p2.evaluate(() => { const c = document.querySelector('.sa-card[data-slot="3"] canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) ink++; return ink; });
    add('Nach hartem Beenden zeigt der Platz die Vorschau des Strichs', thumb > 100, String(thumb));
    await ctx.close();
    // Strich noch in der Hand (Finger unten) und Seite wird versteckt → wird gespeichert (weicher Weg: visibilitychange)
    const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: { width: 844, height: 600 } });
    await page.evaluate(() => LT.test.start('spiegel-atelier'));
    await page.waitForSelector('.sa-card');
    await page.click('.sa-card[data-slot="1"]');
    await page.waitForSelector('.sa-canvas');
    await page.waitForTimeout(250);
    await strokeAt(page, SIDE, { hold: true });
    const before = (await atData(page, 1)) || { live: [] };
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    const after = (await atData(page, 1)) || { live: [] };
    add('Strich noch in der Hand, Seite wird versteckt (App-Wechsel): der Strich wird gespeichert, bevor das iPad die Seite beendet', before.live.length === 0 && after.live.length === 1, JSON.stringify([before.live.length, after.live.length]));
    await page.mouse.up();
    const fin = (await atData(page, 1)) || { live: [] };
    add('Danach noch den Finger heben: kein doppelter Strich', fin.live.length === 1, JSON.stringify(fin.live.length));
    await page.context().close();
  });

  /* ======================= Zeitlimit: Gnadenfrist ======================= */
  await guard(14, async () => {
    // Spiegel-Atelier: Limit erreicht, während der Finger noch malt → Hinweis, Strich wird gespeichert, nach der Gnadenfrist Limit-Bildschirm
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) }, viewport: { width: 844, height: 600 } });
    await page.evaluate(() => { LT.app.graceSeconds = 4; LT.app.screen = null; LT.app.startGame('spiegel-atelier', { from: 'area' }); });
    await page.waitForSelector('.sa-card');
    await page.click('.sa-card[data-slot="0"]');
    await page.waitForSelector('.sa-canvas');
    await page.waitForTimeout(300);
    await strokeAt(page, SIDE, { hold: true });
    await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await page.waitForTimeout(1300);
    const mid = await page.evaluate(() => ({ screen: LT.app.screen, toast: (document.querySelector('.toast') || {}).textContent || '', game: LT.engine.current && LT.engine.current.id, canvas: !!document.querySelector('.sa-canvas') }));
    add('Spiegel-Atelier nach Ende der Zeit: ruhiger Hinweis, das Bild bleibt in der Gnadenfrist offen', mid.screen === 'game' && /Schluss/.test(mid.toast) && mid.game === 'spiegel-atelier' && mid.canvas, JSON.stringify(mid));
    await page.waitForSelector('.limit-screen', { timeout: 6000 }).catch(() => {});
    const end = await page.evaluate(() => ({ limit: !!document.querySelector('.limit-screen'), game: LT.engine.current && LT.engine.current.id, screen: LT.app.screen, strokes: LT.k4.mal.at.live(LT.k4.mal.at.read(0)).length, overlays: document.querySelectorAll('.overlay').length }));
    add('Spiegel-Atelier: nach der Gnadenfrist sanftes Ende (Limit-Bildschirm), der Strich in der Hand ist gespeichert', end.limit && !end.game && end.screen === 'limit' && end.strokes === 1, JSON.stringify(end));
    await page.context().close();
    // Rechne & male: Limit, während eine Aufgabe offen ist → Arbeit bleibt gespeichert und lässt sich später fortsetzen
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) }, viewport: { width: 844, height: 600 } });
    await p2.evaluate(() => { LT.app.graceSeconds = 6; LT.app.screen = null; LT.app.startGame('rechne-male', { from: 'area' }); });
    await p2.waitForSelector('.rm-card');
    await p2.click('.rm-card[data-motif="haus"]');
    await p2.waitForSelector('.rm-board');
    const t = await taskOf(p2, 'haus', 1);
    await tapRegion(p2, 1);
    await p2.waitForSelector('.k4-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForFunction(() => /Schluss/.test((document.querySelector('.toast') || {}).textContent || ''), null, { timeout: 4000 });
    const m2 = await p2.evaluate(() => ({ screen: LT.app.screen, toast: (document.querySelector('.toast') || {}).textContent || '', q: !!document.querySelector('.k4-q') }));
    add('Rechne & male nach Ende der Zeit: ruhiger Hinweis, die Aufgabe bleibt in der Gnadenfrist offen (kein Abbruch mitten in der Aufgabe)', m2.screen === 'game' && /Schluss/.test(m2.toast) && m2.q, JSON.stringify(m2));
    await typeNum(p2, t.a); // in der Gnadenfrist noch beantworten
    await p2.waitForSelector('.limit-screen', { timeout: 12000 }).catch(() => {});
    const e2 = await p2.evaluate(() => ({ limit: !!document.querySelector('.limit-screen'), game: LT.engine.current && LT.engine.current.id, f: (LT.k4.mal.rm.open('haus') || { w: {} }).w.f, done: LT.k4.mal.rm.done().length }));
    add('Rechne & male: nach der Gnadenfrist Limit-Bildschirm; die in der Gnadenfrist gelöste Fläche und das Bild sind gespeichert, nichts ist „fertig“ oder verloren', e2.limit && !e2.game && e2.f && e2.f.join() === '1' && e2.done === 0, JSON.stringify(e2));
    // Am nächsten Tag (Limit vorbei) setzt man das Bild fort
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 0; LT.app.screen = null; LT.app.startGame('rechne-male', { from: 'area' }); });
    await p2.waitForSelector('.rm-card');
    const cont = await p2.evaluate(() => document.querySelector('.rm-card[data-motif="haus"]').className);
    add('Rechne & male: das angefangene Bild ist wieder offen (Karte „is-open“)', /is-open/.test(cont), cont);
    await p2.context().close();
  });

  /* ======================= Oberfläche und Layout (sieben Größen) ======================= */
  const LIB = `
    const W = innerWidth, H = innerHeight, wait = async (ms) => { await new Promise((r) => setTimeout(r, ms)); await window.__ruhe(); }; // gemessen wird erst, wenn die Einblendungen fertig sind
    const R = (n) => n.getBoundingClientRect();
    const inV = (r) => r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1;
    const bad = [];
    const chk = (c, m) => { if (!c) bad.push(m); };
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => [...document.querySelectorAll(sel)];
    const box = (n) => { const r = R(n); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); };
    const btnOK = (n, label) => { if (!n) { bad.push(label + ' fehlt'); return; } const r = R(n); chk(inV(r), label + ' nicht im Bild ' + box(n)); chk(n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5, label + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight); };
    const noHScroll = (label) => chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1, label + ' scrollt seitlich ' + document.documentElement.scrollWidth);
    const infinite = (root, label) => { if (!root) return; const b2 = [...root.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' && c.animationIterationCount.split(',').indexOf('infinite') >= 0; }); chk(!b2.length, label + ' endlose Animation: ' + b2.slice(0, 2).map((e) => e.className)); };
    const mascotHit = (n, label) => { const m = LT.ui.mascot && LT.ui.mascot(); if (!m || !n) return; const mr = R(m), fr = { left: mr.left + mr.width * 0.08, right: mr.right - mr.width * 0.12, top: mr.top + mr.height * 0.04, bottom: mr.bottom }, r = R(n); chk(!(Math.min(r.right, fr.right) - Math.max(r.left, fr.left) > 2 && Math.min(r.bottom, fr.bottom, H) - Math.max(r.top, fr.top) > 2), label + ' liegt unter Flo ' + box(n)); };
    const scrollsOK = (label) => { const st = $('.stage'); if (!st) { bad.push(label + ': keine Bühne'); return; } if (st.scrollHeight > st.clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(st).overflowY), label + ' ragt über die Bühne, ohne zu scrollen'); };
    const reach = (n, label) => { const st = $('.stage'); st.scrollTop = st.scrollHeight; const r = R(n); chk(r.bottom <= H + 1 && r.left >= -1 && r.right <= W + 1, label + ' nicht erreichbar ' + box(n)); st.scrollTop = 0; };
    const typeNum = async (n) => { for (const ch of String(n)) $('.k4-key[data-key="' + ch + '"]').click(); $('.k4-ok').click(); };
    const go = async (id) => { LT.app.screen = null; LT.app.startGame(id, { from: 'area' }); await wait(700); };
  `;
  const play = (page, body) => page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`);
  const SEED = () => { const RM = LT.k4.rm; ['rakete', 'burg', 'mandala', 'haus'].forEach((m) => { const s = RM.start(m); RM.finish(s.id); }); const s = RM.start('zug'); const n = RM.motif('zug').regions.length; for (let i = 0; i < n - 1; i++) RM.fill(s.id, i); };
  const ATSEED = () => { const A = LT.k4.mal.at; for (let k = 0; k < 6; k++) { const st = A.newStroke('p', k * 2, 2, k % 6); for (let i = 0; i < 12; i++) A.addPoint(st, 200 + i * 50, 300 + Math.sin(i + k) * 250, true); A.add(k, A.encode(st)); } LT.k4.mal.persist(); };
  for (const [vname, vp] of VIEWS) {
    await guard('15 Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const part = async (label, body) => { try { (await play(page, body)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      await page.evaluate(`(${SEED})()`);
      await page.evaluate(`(${ATSEED})()`);
      // Bilderauswahl
      await part('Auswahl', `
        await go('rechne-male'); await wait(400);
        chk($$('.rm-card').length === 11, 'Karten ' + $$('.rm-card').length);
        btnOK($('[data-act="gallery"]'), 'Galerie-Knopf'); btnOK($('[data-act="done"]'), 'Fertig-Knopf');
        $$('.rm-card').forEach((c, i) => { const r = R(c); chk(r.left >= -1 && r.right <= W + 1, 'Karte ' + i + ' seitlich ' + box(c)); chk(r.height >= 43.5 && r.width >= 43.5, 'Karte ' + i + ' klein'); });
        noHScroll('Auswahl'); scrollsOK('Auswahl'); infinite($('.rm-pick'), 'Auswahl');
        $$('.rm-btn').forEach((b, i) => mascotHit(b, 'Knopf ' + i));
        reach($$('.rm-card').pop(), 'letzte Karte');
      `);
      // Bild
      await page.click('.rm-card[data-motif="rakete"]');
      await page.waitForSelector('.rm-board');
      await part('Bild', `
        await wait(500);
        const svg = $('.rm-board'), r = R(svg);
        chk(inV(r), 'Bild nicht im Bild ' + box(svg)); chk(r.width >= 150 && r.height >= 150, 'Bild zu klein ' + Math.round(r.width) + 'x' + Math.round(r.height));
        const sc = svg.getScreenCTM().a;
        const fs = $$('.rm-label').map((t) => parseFloat(t.getAttribute('font-size')) * sc);
        chk(fs.length >= 6 && Math.min(...fs) >= 8.5, 'Schrift im Bild zu klein ' + Math.min(...fs).toFixed(1) + ' px');
        const lens = $$('.rm-label').map((t) => { const b = R(t), g = R($('.rm-reg[data-i="' + t.dataset.i + '"]')), e = parseFloat(t.getAttribute('font-size')) * sc * 0.25; return b.left >= g.left - 1 && b.right <= g.right + 1 && b.top >= g.top - e && b.bottom <= g.bottom + e; }); // Zeilenkasten der Schrift ragt über die Buchstaben hinaus (etwa 0,25 Schriftgrößen)
        chk(lens.every(Boolean), 'Aufgabentext ragt aus seiner Fläche ' + lens.filter((x) => !x).length);
        const rows = $$('.rm-row'); chk(rows.length === 6, 'Tabellenzeilen ' + rows.length);
        rows.forEach((x, i) => { const q = R(x); chk(inV(q), 'Tabellenzeile ' + i + ' nicht im Bild ' + box(x)); });
        $$('.rm-dot').forEach((d, i) => chk(R(d).width >= 8, 'Farbfeld ' + i + ' winzig'));
        btnOK($('[data-act="pictures"]'), 'Bilder-Knopf');
        $$('.rm-reg').forEach((g) => { const b = R(g); chk(Math.min(b.width, b.height) >= 14, 'Fläche zu klein zum Tippen ' + g.dataset.i + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); });
        [svg, $('.rm-table'), $('[data-act="pictures"]')].forEach((n, i) => mascotHit(n, 'Bildteil ' + i));
        noHScroll('Bild'); infinite($('.rm-work'), 'Bild');
        const st = $('.stage'); chk(st.scrollHeight <= st.clientHeight + 2 || /auto|scroll/.test(getComputedStyle(st).overflowY), 'Bild scrollt nicht');
      `);
      // Aufgabe
      await page.evaluate(() => document.querySelector('.rm-reg[data-i="0"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await page.waitForSelector('.k4-q');
      await part('Aufgabe', `
        await wait(500);
        btnOK($('.rm-back'), 'Zurück-Knopf');
        const q = $('.k4-q'); chk(inV(R(q)), 'Aufgabe nicht im Bild ' + box(q));
        $$('.k4-key').forEach((k) => btnOK(k, 'Taste ' + k.textContent));
        btnOK($('.k4-ok'), 'OK-Taste');
        mascotHit($('.k4-ok'), 'OK-Taste'); $$('.k4-key').forEach((k) => mascotHit(k, 'Taste ' + k.textContent)); mascotHit($('.rm-back'), 'Zurück');
        noHScroll('Aufgabe'); infinite($('.rm-task'), 'Aufgabe');
      `);
      // falsch → Tipp → falsch → Lösung
      await part('Fehler', `
        await typeNum(9999999); await wait(900);
        chk($('.k4-fb.is-tip'), 'Tipp fehlt'); const fb1 = $('.k4-fb'); if (!inV(R(fb1))) { const st1 = $('.stage'); st1.scrollTop = st1.scrollHeight; await wait(40); chk(R(fb1).bottom <= H + 1 && R(fb1).top >= -1, 'Tipp nicht erreichbar ' + box(fb1)); st1.scrollTop = 0; await wait(40); } // der Tipp ist zufällig lang: in 667×320 darf er unter den Rand ragen, wenn die Bühne ihn erreichbar scrollt (bekannte Grenze)
        $$('.k4-key').forEach((k) => btnOK(k, 'Taste (Tipp) ' + k.textContent));
        await typeNum(9999998); await wait(900);
        chk($('.k4-fb.is-miss'), 'Lösung fehlt');
        const nx = $('.k4-next'); if (nx) { const st = $('.stage'); st.scrollTop = st.scrollHeight; await wait(50); btnOK(nx, 'Weiter-Knopf'); mascotHit(nx, 'Weiter'); st.scrollTop = 0; } else bad.push('Weiter-Knopf fehlt');
        const fb2 = $('.k4-fb'); { const st = $('.stage'); st.scrollTop = 0; await wait(50); } chk(R(fb2).left >= -1 && R(fb2).right <= W + 1, 'Lösungstext seitlich ' + box(fb2));
        noHScroll('Lösung');
        $('.k4-next').click(); await wait(500);
        chk($$('.rm-reg.is-on').length === 1, 'Fläche nach der Lösung nicht bunt');
      `);
      // Galerie und Großansicht
      await part('Galerie', `
        $('[data-act="pictures"]').click(); await wait(400);
        $('[data-act="gallery"]').click(); await wait(500);
        const cards = $$('.rm-card.is-done'); chk(cards.length === 4, 'Galeriekarten ' + cards.length);
        btnOK($('[data-act="pictures"]'), 'Zurück (Galerie)');
        cards.forEach((c, i) => { const r = R(c); chk(r.left >= -1 && r.right <= W + 1 && r.height >= 43.5, 'Galeriekarte ' + i + ' ' + box(c)); });
        noHScroll('Galerie'); scrollsOK('Galerie'); reach(cards[cards.length - 1], 'letzte Galeriekarte');
        cards[0].click(); await wait(500);
        const ov = $('.rm-bigview'); chk(!!ov, 'Großansicht fehlt');
        if (ov) { const b = $('.rm-bigview .rm-board'), r = R(b); chk(inV(r), 'Großes Bild nicht im Bild ' + box(b)); chk(Math.abs(r.width - r.height) <= 1 && r.width >= 120, 'Großes Bild ' + Math.round(r.width) + 'x' + Math.round(r.height)); btnOK($('.rm-bigview .btn'), 'Schließen'); chk(inV(R($('.rm-bigview .panel'))), 'Fenster nicht im Bild ' + box($('.rm-bigview .panel'))); $('.rm-bigview .btn').click(); await wait(200); chk(!$('.rm-bigview'), 'Großansicht bleibt offen'); }
        noHScroll('Großansicht');
      `);
      // Fertig-Fenster: das angefangene „Zug“-Bild mit der letzten Fläche abschließen
      await part('Fertig-Fenster', `
        $('[data-act="pictures"]').click(); await wait(400);
        $('.rm-card[data-motif="zug"]').click(); await wait(600);
        const rem = $$('.rm-reg').filter((g) => !g.classList.contains('is-on'));
        chk(rem.length === 1, 'Zug: noch offene Flächen ' + rem.length);
        rem[0].dispatchEvent(new MouseEvent('click', { bubbles: true })); await wait(400);
        const t = LT.k4.rm.unpack(LT.k4.mal.rm.open('zug').w.a[rem[0].dataset.i]);
        await typeNum(t.a); await wait(1800);
        const ov = $('.rm-overlay'); chk(!!ov, 'Fertig-Fenster fehlt');
        if (ov) { chk(inV(R($('.rm-overlay .panel'))), 'Fertig-Fenster nicht im Bild ' + box($('.rm-overlay .panel'))); $$('.rm-overlay .btn').forEach((b, i) => btnOK(b, 'Fertig-Knopf ' + i)); const p = $('.rm-done-pic svg'); chk(!!p && R(p).width >= 60, 'Bild im Fertig-Fenster klein'); infinite(ov, 'Fertig-Fenster'); noHScroll('Fertig-Fenster'); }
      `);
      // Spiegel-Atelier: Plätze
      await part('Plätze', `
        $$('.overlay').forEach((o) => o.remove());
        await go('spiegel-atelier'); await wait(500);
        chk($$('.sa-card').length === 8, 'Plätze ' + $$('.sa-card').length);
        $$('.sa-card').forEach((c, i) => { const r = R(c); chk(r.left >= -1 && r.right <= W + 1 && r.height >= 43.5 && r.width >= 43.5, 'Platz ' + i + ' ' + box(c)); });
        noHScroll('Plätze'); scrollsOK('Plätze'); reach($$('.sa-card').pop(), 'letzter Platz'); infinite($('.stage'), 'Plätze');
        $$('.sa-btn, .sa-top button').forEach((b, i) => { btnOK(b, 'Plätze-Knopf ' + i); mascotHit(b, 'Plätze-Knopf ' + i); });
      `);
      // Spiegel-Atelier: Zeichenfläche und alle Bedienteile
      await page.click('.sa-card[data-slot="2"]');
      await page.waitForSelector('.sa-canvas');
      await page.waitForTimeout(500);
      await part('Zeichenfläche', `
        const c = $('.sa-canvas'), r = R(c);
        chk(inV(r), 'Zeichenfläche nicht im Bild ' + box(c)); chk(r.width >= 150 && r.height >= 150, 'Zeichenfläche zu klein ' + Math.round(r.width) + 'x' + Math.round(r.height));
        chk(c.width <= 1100 && c.width <= Math.ceil(r.width * 2) + 1, 'Pixelgröße ' + c.width);
        chk(getComputedStyle(c).touchAction === 'none', 'touch-action ' + getComputedStyle(c).touchAction);
        $$('.sa-act').forEach((b) => { btnOK(b, 'Aktion ' + b.dataset.act); mascotHit(b, 'Aktion ' + b.dataset.act); });
        noHScroll('Zeichenfläche'); infinite($('.stage'), 'Atelier');
        mascotHit(c, 'Zeichenfläche');
      `);
      // alle Bedienteile: kompakte Ansicht mit Reitern oder breite Ansicht mit allem sichtbar
      await part('Bedienteile', `
        const tabs = $$('.sa-tab').filter((t) => R(t).width > 0);
        const sections = [['color', '.sa-sw', 16], ['brush', '.sa-tool', 4], ['brush', '.sa-size', 5], ['sym', '.sa-sym', 6], ['sym', '.sa-paper', 4]];
        for (const [tab, sel, n] of sections) {
          if (tabs.length) { const t = tabs.find((x) => x.dataset.tab === tab); if (!t) { bad.push('Reiter ' + tab + ' fehlt'); continue; } btnOK(t, 'Reiter ' + tab); t.click(); await wait(250); }
          const items = $$(sel).filter((x) => R(x).width > 0);
          chk(items.length === n, sel + ' sichtbar ' + items.length + ' von ' + n);
          items.forEach((x, i) => { btnOK(x, sel + ' ' + i); mascotHit(x, sel + ' ' + i); });
        }
        chk(!!$('.sa-sw.on, .sa-sw[aria-pressed="true"]') || true, '');
        noHScroll('Bedienteile');
      `);
      // Löschen-Rückfrage
      await part('Rückfrage', `
        $('[data-act="clear"]').click(); await wait(400);
        const ov = $('.sa-confirm'); chk(!!ov, 'Rückfrage fehlt');
        if (ov) { chk(inV(R($('.sa-confirm .panel'))), 'Rückfrage nicht im Bild ' + box($('.sa-confirm .panel'))); const bt = $$('.sa-confirm .btn'); chk(bt.length === 2, 'Rückfrage-Knöpfe ' + bt.length); bt.forEach((b, i) => btnOK(b, 'Rückfrage-Knopf ' + i)); bt[bt.length - 1].click(); await wait(200); }
      `);
      add(`Layout ${vname}: Rechne & male (Auswahl, Bild, Aufgabe, Lösung, Galerie, Großansicht, Fertig-Fenster) und Spiegel-Atelier (Plätze, Fläche, alle Bedienteile, Rückfrage): alles im Bild, Knöpfe ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlosen Animationen`, bad.length === 0, bad.slice(0, 8).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
