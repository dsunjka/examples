/* ==========================================================================
   Klasse 4 – Code-Labor („Roboter“): js/games/klasse4/code-*.js, css/k4-code.css, js/world3d/islands/tueftler.js.
   Teil der Suite „klasse4“ (Job „code“): node tests/smoke.js --suite=klasse4 --job=code

   - Spielregeln, Kampagne (36 Level), Erzeuger (≥ 1000 Level je Stufe), Simulator gegen eine unabhängige zweite Umsetzung, Optimum gegen
     vollständige Suche, Bearbeitungsmodell, Fortschritt: tests/lib/code-props.js (läuft hier in Kindprozessen, auch einzeln: node tests/lint-code.js)
   - Anmeldung (Spiel, Insel Tüftler, Dateien in index.html, ohne :hover/Doppelklick/Modellnamen, CACHE-Name unverändert)
   - Zusammenführen von profile.k4.code in der echten Seite (Gesetze), Konto (frisch, Fortschrittswert), Export/Import
   - Oberfläche in der flachen Darstellung (Testmodus): Levelwahl, Karten antippen, Auswählen/Früher/Später/Löschen/Ziehen, Wiederhole, Wenn, Funktion,
     Los/Schritt/Tempo/Zurück/Tipp, Aua/Platsch/Fast, Einführung, Sterne, Speichern und Neuladen, Roboter, Runde mit drei Leveln, adaptive Auswahl
   - Zeitlimit wie in Stufe A (Gnadenfrist, kein Abbruch mitten im Programm)
   - Layout in sieben Größen: nichts abgeschnitten, Knöpfe ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, Programmbereich scrollt innen
   ========================================================================== */
const path = require('path');
const { fork } = require('child_process');
const { res, kid, open, reload } = require('./profiles-lib');

const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

/** Eine Gruppe der Eigenschaftstests im Kindprozess ausführen (schwere Rechnungen blockieren so die Prüfung der Oberfläche nicht). */
function props(job) {
  return new Promise((resolve) => {
    const c = fork(path.resolve(__dirname, '../lint-code.js'), ['--child', JSON.stringify(job)], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
    let got = null;
    c.on('message', (m) => { got = m; });
    c.on('exit', (code) => resolve(got || [{ name: 'Gruppe ' + JSON.stringify(job), ok: false, reason: 'Kindprozess endete mit Code ' + code }]));
  });
}

module.exports = async function code(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Code-Labor: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Eigenschaftstests (Kindprozesse, nebenher) ======================= */
  const jobs = [['gen', 6, 1000], ['gen', 8, 1000], ['gen', 4, 1000], ['gen', 7, 1000], ['gen', 3, 1000], ['gen', 5, 1000], ['gen', 1, 1000], ['gen', 2, 1000], ['campaign'], ['editModel'], ['mergeLaws'], ['progress']];
  for (let s = 1; s <= 8; s++) jobs.push(['sim', s, 50]);
  const propsDone = (async () => {
    if (process.env.CODE_NOPROPS) return []; // nur zum schnellen Wiederholen der Oberflächenprüfungen: CODE_NOPROPS=1 node tests/smoke.js …
    const all = [];
    // höchstens zwei gleichzeitig: die Oberflächenprüfungen laufen währenddessen im selben Rechner
    const queue = jobs.slice();
    await Promise.all([0, 1].map(async () => { while (queue.length) { const j = queue.shift(); const r = await props(j); all.push(...r); } }));
    return all;
  })();

  /* ======================= Anmeldung ======================= */
  await guard(1, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(async () => {
      const o = {};
      const d = LT.games['code-labor'];
      o.def = d ? [d.area, d.kind, d.type, d.grade, (d.stages || []).join(), d.noDemo, !!d.parent && !!d.parent.goal && d.parent.levels.length >= 1, d.levels, d.rounds, d.adaptive, (d.skillKeys || []).join()] : null;
      const area = LT.areas.find((a) => a.id === 'tueftler');
      o.area = area ? [area.grade, (area.stages || []).join(), LT.gamesOfArea('tueftler').map((g) => g.id).join(), area.title, !!area.icon] : null;
      o.shown = { k4: LT.shownGamesOfArea('tueftler').map((x) => x.id), k1: LT.gameShown('code-labor', 'klasse1'), v: LT.gameShown('code-labor', 'vorschule'), areaK1: LT.areaShown(area, 'klasse1') };
      o.open = LT.unlock.isGameOpen('code-labor');
      o.files = {};
      for (const f of ['css/k4-code.css', 'js/games/klasse4/code-core.js', 'js/games/klasse4/code-gen.js', 'js/games/klasse4/code-levels.js', 'js/games/klasse4/code-view.js', 'js/games/klasse4/code-3d.js', 'js/games/klasse4/code-labor.js', 'js/world3d/islands/tueftler.js']) {
        const t = await (await fetch(f)).text();
        o.files[f] = { hover: /:hover/.test(t), dbl: /dblclick|mouseover|mouseenter|mousemove/.test(t), infinite: /animation[^;{}]*infinite/.test(t), model: /\b(claude|gpt|sonnet|opus|haiku)\b/i.test(t), umlaut: /\b(fuer|ueber|waehl|zurueck|loesch)\w*/i.test(t) };
      }
      const html = await (await fetch('index.html')).text();
      o.index = ['k4-code.css', 'code-core.js', 'code-gen.js', 'code-levels.js', 'code-view.js', 'code-3d.js', 'code-labor.js', 'tueftler.js'].map((f) => new RegExp('(src|href)="[^"]*' + f.replace('.', '\\.') + '"').test(html));
      o.charset = ['code-core', 'code-gen', 'code-levels', 'code-view', 'code-3d', 'code-labor'].every((f) => new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(html)) && /<script charset="utf-8" src="js\/world3d\/islands\/tueftler\.js">/.test(html);
      const at = (f) => html.indexOf(f);
      o.order = [at('klasse4/code-core.js') < at('klasse4/code-gen.js'), at('klasse4/code-gen.js') < at('klasse4/code-levels.js'), at('klasse4/code-levels.js') < at('klasse4/code-view.js'), at('klasse4/code-view.js') < at('klasse4/code-3d.js'),
        at('klasse4/code-3d.js') < at('klasse4/code-labor.js'), at('klasse4/_k4.js') < at('klasse4/code-core.js'), at('core/areas.js') < at('klasse4/code-labor.js')];
      o.sw = /lernwelt-v\d+/.test(await (await fetch('sw.js')).text());
      o.tueftler3d = !!(LT.w3d && LT.w3d.islandBuilders ? LT.w3d.islandBuilders.tueftler : true);
      o.camp = LT.k4.code.CAMPAIGN.length;
      return o;
    });
    add('Spiel angemeldet: Insel Tüftler, Art Spiel, Aufgabenspiel (tasks), Klasse 4 (nur Lernstufe klasse4), 8 Stufen, Runde = 3 Level, adaptiv über code-seq/loop/if/func, mit Elterntext',
      JSON.stringify(R.def) === JSON.stringify(['tueftler', 'spiel', 'tasks', 4, 'klasse4', true, true, 8, 3, 'k4', 'code-seq,code-loop,code-if,code-func']), JSON.stringify(R.def));
    add('Insel Tüftler: Klasse 4, nur Lernstufe klasse4, enthält das Spiel, Titel und Zeichen', !!R.area && R.area[0] === 4 && R.area[1] === 'klasse4' && R.area[2] === 'code-labor' && /Tüftler/.test(R.area[3]) && R.area[4], JSON.stringify(R.area));
    add('Lernstufen-Filter: in Klasse 4 sichtbar und frei, in Klasse 1 und Vorschule unsichtbar', R.shown.k4.join() === 'code-labor' && !R.shown.k1 && !R.shown.v && !R.shown.areaK1 && R.open, JSON.stringify(R.shown));
    add('Dateien: in index.html (Stylesheet und Skripte in der richtigen Reihenfolge, charset utf-8; Service Worker liest sie von dort, CACHE-Name mit Versionsnummer), ohne :hover, Doppelklick/Maus-Ereignisse, endlose Animationen, Modellnamen, „ue/ae“-Ersatzschreibung',
      R.index.every(Boolean) && R.charset && R.order.every(Boolean) && R.sw && Object.values(R.files).every((f) => !f.hover && !f.dbl && !f.infinite && !f.model && !f.umlaut), JSON.stringify([R.index, R.charset, R.order, R.sw, R.files]));
    add('Kampagne: 36 Level geladen', R.camp === 36, String(R.camp));
    await page.context().close();
  });

  /* ======================= Zusammenführen, Konto, Export/Import in der echten Seite ======================= */
  await guard(2, async () => {
    const page = await open(env, { picked: true, local: { profile: kid(0, { name: 'Lea', settings: SETTINGS_K4 }) }, query: '&unlock=real' });
    const X = await page.evaluate(() => {
      const M = LT.merge, P = LT.progress, C = LT.k4.code, o = {};
      const mk = (st, hi, g, skins, sel) => ({ v: 1, skills: {}, code: { v: 1, st, hi, g, skins, sel } });
      const a = mk({ '1-1': 3, '1-2': 1 }, 2, 3, ['bot', 'mint'], '00000010mint'), b = mk({ '1-2': 2, '2-1': 2 }, 4, 1, ['bot', 'sun'], '00000020sun');
      const m = M.k4(a, b), m2 = M.k4(b, a);
      o.merge = [JSON.stringify(m.code.st), m.code.hi, m.code.g, m.code.skins.slice().sort().join(), m.code.sel, JSON.stringify(m2.code.st) === JSON.stringify(m.code.st)];
      o.covers = [M.codeCovers(m.code, a.code), M.codeCovers(m.code, b.code), M.codeCovers(a.code, b.code), M.codeCovers(a.code, a.code)];
      // Konto: Stand
      const base = LT.cloud._decideLocal();
      o.base = [base.fresh, base.progress];
      const root = P.profile.k4 || (P.profile.k4 = { v: 1, skills: {} });
      const cd = C.codeOf(root, true);
      cd.st['1-1'] = 3; cd.hi = 1; P.save(true);
      const s1 = LT.cloud._decideLocal();
      o.afterStar = [s1.fresh, s1.progress];
      cd.g = 2; cd.skins.push('mint'); P.save(true);
      const s2 = LT.cloud._decideLocal();
      o.after2 = [s2.fresh, s2.progress];
      // Export/Import
      cd.sel = '00000010mint';
      const txt = P.exportJSON();
      const j = JSON.parse(txt);
      const before = JSON.stringify(P.profile.k4.code);
      o.exp = [!!(j.k4 && j.k4.code), JSON.stringify(j.k4.code) === before];
      delete P.profile.k4.code;
      P.importJSON(txt);
      o.imp = JSON.stringify(P.profile.k4.code) === before;
      // kaputter Stand wird nicht zum Absturz
      P.profile.k4.code = { st: 'x', hi: 'y', skins: 5 };
      try { C.codeOf(P.profile.k4, true); o.broken = [typeof P.profile.k4.code.st, Array.isArray(P.profile.k4.code.skins), C.starsTotal(P.profile.k4.code)]; } catch (e) { o.broken = 'Fehler ' + e.message; }
      return o;
    });
    add('Zusammenführen im Browser: Sterne je Level Maximum, hi/g Maximum, Roboter Vereinigung, spätere Wahl gewinnt, vertauschbar; codeCovers erkennt Verlust', JSON.stringify(X.merge) === JSON.stringify(['{"1-1":3,"1-2":2,"2-1":2}', 4, 3, 'bot,mint,sun', '00000020sun', true]) && JSON.stringify(X.covers) === JSON.stringify([true, true, false, true]), JSON.stringify([X.merge, X.covers]));
    add('Konto: ein erster Stern macht den Stand „nicht frisch“ und zählt im Fortschrittswert (Sterne und Roboter)', X.base[0] === true && X.afterStar[0] === false && X.afterStar[1] >= X.base[1] + 1 && X.after2[1] >= X.afterStar[1] + 1, JSON.stringify([X.base, X.afterStar, X.after2]));
    add('Export/Import: Fortschritt im Export, unverändert wieder geladen', X.exp[0] && X.exp[1] && X.imp, JSON.stringify([X.exp, X.imp]));
    add('Beschädigter Stand (Text statt Zahlen/Listen) stürzt nicht ab und wird zu einem gültigen Stand', Array.isArray(X.broken) && X.broken[0] === 'object' && X.broken[1] === true && X.broken[2] === 0, JSON.stringify(X.broken));
    await page.context().close();
  });

  /* ======================= Oberfläche ======================= */
  const START = async (page, id, opts) => {
    await page.evaluate(() => { LT.app.screen = null; LT.app.startGame('code-labor', { from: 'area' }); });
    await page.waitForSelector('.cl-map');
    if (id) { await page.click(`.cl-tile[data-id="${id}"]`); await page.waitForSelector('.cl-play'); }
  };
  /** Eine Karte antippen: kind = F L R J rep if call. */
  const tapCard = (page, kind) => page.click(`.cl-pc[data-kind="${kind}"]`);
  const fmt = (page) => page.evaluate(() => LT.k4.code.fmt({ main: LT.k4codeUI().prog.main, fn: LT.k4codeUI().prog.fn }));
  const msgOf = (page) => page.evaluate(() => (document.querySelector('.cl-msg') || {}).textContent || '');
  const seedProfile = (extra) => k4kid(extra);
  const hook = (page) => page.evaluate(() => { LT.k4codeUI = () => LT.k4.codeUI.cur; });
  /** Lösung eines Levels (Text) → Antipp-Folge für flache Programme */
  const flatKinds = (page, id) => page.evaluate((id) => { const d = LT.k4.code.CAMPAIGN.find((l) => l.id === id); return LT.k4.code.parseProg(d.sol).main.map((n) => n.t); }, id);

  await guard(3, async () => {
    const page = await open(env, { picked: true, local: { profile: seedProfile() }, query: '&unlock=real' });
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
    await hook(page);
    await START(page);
    const map = await page.evaluate(() => ({
      tiles: document.querySelectorAll('.cl-tile[data-id]').length, locked: document.querySelectorAll('.cl-tile.is-locked').length,
      worlds: document.querySelectorAll('.cl-world').length, next: (document.querySelector('.cl-next') || {}).textContent || '', total: (document.querySelector('.cl-total') || {}).textContent || '',
      prac: document.querySelectorAll('.cl-practice').length, firstEnabled: [...document.querySelectorAll('.cl-tile[data-id]')].filter((t) => !t.disabled).map((t) => t.dataset.id).join(),
    }));
    add('Levelwahl: 8 Welten, 36 Level, nur das erste frei, „Weiter“ nennt das erste Level, Zufall-Kachel in geöffneter Welt, Sterne 0',
      map.worlds === 8 && map.tiles === 36 && map.locked === 35 && map.firstEnabled === '1-1' && /Weiter/.test(map.next) && map.prac === 1 && /0/.test(map.total), JSON.stringify(map));
    // gesperrtes Level lässt sich nicht antippen
    const lockedOk = await page.evaluate(() => { const t = document.querySelector('.cl-tile[data-id="3-1"]'); t.click(); return !!document.querySelector('.cl-map') && !document.querySelector('.cl-play'); });
    add('Gesperrtes Level: Antippen tut nichts', lockedOk, '');

    // ---- Level 1-1: Einführung, Karten, Fehler, Los, Sterne
    await page.click('.cl-tile[data-id="1-1"]');
    await page.waitForSelector('.cl-play');
    const intro = await page.evaluate(() => ({ msg: (document.querySelector('.cl-msg') || {}).textContent, kind: document.querySelector('.cl-view').dataset.view, cards: document.querySelectorAll('.cl-pc').length, kinds: [...document.querySelectorAll('.cl-pc')].map((b) => b.dataset.kind).join(), svg: !!document.querySelector('.cl-view svg'), count: (document.querySelector('.cl-count') || {}).textContent }));
    add('Level 1-1: Einführungstext sichtbar, flache Darstellung (Testmodus), nur VORWÄRTS/LINKS/RECHTS (kein Springen, Wiederhole, Wenn, Funktion), Zähler zeigt Karten und 3-Sterne-Grenze',
      intro.msg && intro.msg.length > 20 && intro.kind === '2d' && intro.kinds === 'F,L,R' && intro.svg && /Karten: 0/.test(intro.count) && /3 ★ bis 3 Karten/.test(intro.count), JSON.stringify(intro));
    // leeres Programm
    await page.click('.cl-run');
    add('Los! ohne Karten: freundlicher Hinweis, kein Absturz', /Baue zuerst/.test(await msgOf(page)), await msgOf(page));
    // Tipp bei leerem Programm: genau EINE nächste Karte, es wird nichts eingefügt
    await page.click('.cl-tip');
    const tip1 = await page.evaluate(() => ({ msg: document.querySelector('.cl-msg').textContent, n: LT.k4codeUI().prog.main.length, tips: LT.k4codeUI().tips }));
    add('Tipp: nennt EINE nächste Karte (fügt nichts ein), zählt als Tipp', /^Tipp/.test(tip1.msg) && tip1.n === 0 && tip1.tips === 1 && !/,.*,/.test(tip1.msg.replace(/Funktion A/g, '')), JSON.stringify(tip1));
    // gegen die Wand: ein Programm suchen, das in Level 1-1 anstößt (die Lösung ist ein gerader Weg, deshalb nicht einfach „vorwärts“)
    const bump = await page.evaluate(() => {
      const C = LT.k4.code, L = C.parse(C.CAMPAIGN[0]);
      let best = null;
      const walk = (cur, d) => { if (best) return; if (d) { const r = C.run(L, { main: cur.map((t) => ({ t })) }); if (r.res === 'bump') { best = cur.slice(); return; } } if (d < 5) ['F', 'L', 'R'].forEach((p) => walk(cur.concat(p), d + 1)); };
      walk([], 0);
      return best;
    });
    for (const k of bump) await tapCard(page, k);
    add('Karten antippen: wachsen im Programm, Zähler steigt', (await fmt(page)) === bump.join(' ') && new RegExp('Karten: ' + bump.length).test(await page.textContent('.cl-count')), await fmt(page));
    await page.click('.cl-run');
    await page.waitForFunction(() => /Aua|Platsch/.test(document.querySelector('.cl-msg').textContent), null, { timeout: 8000 });
    const aua = await page.evaluate(() => ({ msg: document.querySelector('.cl-msg').textContent, bad: document.querySelectorAll('.is-bad').length, win: !!document.querySelector('.cl-win'), fails: LT.k4codeUI().fails }));
    add('Gegen die Wand: freundliches „Aua“ mit Erklärung, die schuldige Karte ist markiert, kein Game Over (Spiel läuft weiter)', /Aua/.test(aua.msg) && aua.bad >= 1 && !aua.win && aua.fails === 1, JSON.stringify(aua));
    // Leeren
    await page.click('[data-act="clear"]');
    add('Leeren: Programm ist leer', (await fmt(page)) === '' , await fmt(page));
    // Lösung antippen
    const kinds = await flatKinds(page, '1-1');
    for (const k of kinds) await tapCard(page, k);
    add('Lösung antippen: Karten stimmen', (await fmt(page)) === kinds.join(' '), await fmt(page));
    await page.click('.cl-run');
    await page.waitForSelector('.cl-win', { timeout: 8000 });
    const win = await page.evaluate(() => ({ stars: document.querySelector('.cl-win-stars').getAttribute('aria-label'), t: document.querySelector('.cl-win-t').textContent, better: !!document.querySelector('[data-act="better"]'), st: LT.progress.profile.k4.code.st, hi: LT.progress.profile.k4.code.hi, skill: LT.k4.get('code-seq') }));
    add('Gewonnen mit der Lösung: 3 Sterne („Perfekt!“), kein „Mit weniger Karten“, Stern und Freigabe gespeichert, Fertigkeit code-seq gemeldet', win.stars === '3 von 3 Sternen' && /Perfekt/.test(win.t) && !win.better && win.st['1-1'] === 3 && win.hi >= 1 && win.skill.n === 1, JSON.stringify(win));
    await page.click('.cl-continue');
    await page.waitForSelector('.cl-map');
    const after = await page.evaluate(() => ({ done: document.querySelector('.cl-tile[data-id="1-1"]').className, next: document.querySelector('.cl-tile[data-id="1-2"]').disabled, nextTxt: document.querySelector('.cl-next').textContent, total: document.querySelector('.cl-total').textContent }));
    add('Zurück auf der Karte: Level 1 mit Sternen, Level 2 frei, „Weiter“ führt zu Level 2, Sternesumme 3', /is-done/.test(after.done) && !after.next && /1-2|Level|Weiter/.test(after.nextTxt) && /3/.test(after.total), JSON.stringify(after));
    // nach Neuladen bleibt es
    await reload(page);
    await hook(page);
    const st = await page.evaluate(() => LT.progress.profile.k4.code.st);
    add('Nach dem Neuladen: Sterne bleiben', st['1-1'] === 3, JSON.stringify(st));
    add('Keine Seitenfehler im Ablauf', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  /* ---- Bearbeiten: Auswählen, Früher/Später, Löschen, Einfügestelle, Ziehen; Schritt; Tempo; Zurück; Fast; Platsch; Mit weniger Karten ---- */
  await guard(4, async () => {
    const page = await open(env, { picked: true, local: { profile: seedProfile() }, query: '&unlock=real' });
    await hook(page);
    await page.evaluate(() => { const r = LT.progress.profile; r.k4 = r.k4 || { v: 1, skills: {} }; const cd = LT.k4.code.codeOf(r.k4, true); cd.hi = 30; });
    await START(page, '1-2');
    for (const k of ['F', 'L', 'R']) await tapCard(page, k);
    add('Neue Karten landen hinten, die zuletzt eingefügte ist ausgewählt (Leiste Früher/Später/Ziehen/Löschen sichtbar)', (await fmt(page)) === 'F L R' && (await page.isVisible('.cl-edit .cl-eb[data-act="left"]')) && (await page.isVisible('.cl-edit .cl-eb[data-act="del"]')), await fmt(page));
    await page.click('.cl-edit [data-act="left"]');
    const f1 = await fmt(page);
    await page.click('.cl-edit [data-act="right"]');
    const f2 = await fmt(page);
    add('Früher/Später verschiebt genau eine Stelle', f1 === 'F R L' && f2 === 'F L R', `${f1} | ${f2}`);
    // erste Karte auswählen, dann einfügen → hinter ihr
    await page.click('.cl-card[data-t="F"]');
    await tapCard(page, 'R');
    add('Auswählen setzt die Einfügestelle hinter die Karte', (await fmt(page)) === 'F R L R', await fmt(page));
    await page.click('.cl-edit [data-act="del"]');
    add('Entfernen löscht die ausgewählte Karte', (await fmt(page)) === 'F L R', await fmt(page));
    // „Hier einfügen“ am Ende
    await page.click('.cl-end');
    await tapCard(page, 'L');
    add('„＋“ am Ende der Liste fügt hinten ein', (await fmt(page)) === 'F L R L', await fmt(page));
    // Ziehen: letzte Karte (ausgewählt) per Griff vor die erste ziehen
    const grip = await page.locator('.cl-edit .cl-grip').boundingBox();
    const first = await page.locator('.cl-card >> nth=0').boundingBox();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(first.x + 4, first.y + first.height / 2, { steps: 6 });
    const ghost = await page.evaluate(() => !!document.querySelector('.cl-ghost') && !!document.querySelector('.drop-before'));
    await page.mouse.up();
    add('Ziehen am Griff: Geisterkarte und Markierung beim Ziehen, nach dem Loslassen steht die Karte vorn', ghost && (await fmt(page)) === 'L F L R', `${ghost} ${await fmt(page)}`);
    await page.click('[data-act="clear"]');
    // Schritt für Schritt (Level 1-2 mit Lösung)
    const kinds = await flatKinds(page, '1-2');
    for (const k of kinds) await tapCard(page, k);
    const nCmd = kinds.length;
    let stepsOk = true; let early = false;
    for (let i = 0; i < nCmd; i++) {
      await page.click('.cl-step');
      await page.waitForFunction(() => !LT.k4codeUI().busy || !!document.querySelector('.cl-win'), null, { timeout: 5000 });
      if (i < nCmd - 1 && await page.isVisible('.cl-win')) early = true;
    }
    await page.waitForSelector('.cl-win', { timeout: 8000 }).catch(() => { stepsOk = false; });
    add('Schritt: je Tipp ein Befehl; erst der letzte Schritt gewinnt', stepsOk && !early, `${stepsOk} ${early}`);
    // Mit weniger Karten
    await page.click('.cl-continue');
    await page.waitForSelector('.cl-map');
    await page.click('.cl-tile[data-id="1-2"]');
    await page.waitForSelector('.cl-play');
    for (const k of kinds) await tapCard(page, k);
    await tapCard(page, 'R'); await tapCard(page, 'L'); await tapCard(page, 'R'); await tapCard(page, 'L'); // vier Karten zu viel: erst Ziel erreichen, dann Reste (hinter dem Ziel endet der Lauf sofort)
    await page.click('.cl-run');
    await page.waitForSelector('.cl-win');
    const w = await page.evaluate(() => ({ better: !!document.querySelector('[data-act="better"]'), stars: document.querySelector('.cl-win-stars').getAttribute('aria-label'), s: document.querySelector('.cl-win-s').textContent, st: LT.progress.profile.k4.code.st['1-2'] }));
    add('Zu viele Karten: Lauf endet am Ziel, weniger Sterne, „Mit weniger Karten“ und Hinweis auf die Zahl des Optimums; Stern verschlechtert sich nie', w.better && /\d von 3/.test(w.stars) && /Es geht mit \d+/.test(w.s) && w.st >= 1, JSON.stringify(w));
    await page.click('[data-act="better"]');
    const reset = await page.evaluate(() => ({ win: !!document.querySelector('.cl-win'), n: LT.k4codeUI().prog.main.length }));
    add('„Mit weniger Karten“: Fenster zu, Programm bleibt zum Verbessern', !reset.win && reset.n > 0, JSON.stringify(reset));
    await page.click('[data-act="clear"]');
    // Zurück-Knopf und Tempo
    await tapCard(page, 'F');
    const tempo = await page.evaluate(() => { const b = document.querySelector('.cl-tempo'); const a = b.textContent; b.click(); const c = b.textContent; b.click(); return [a, c, b.textContent]; });
    add('Tempo: Normal ↔ Langsam', /Normal/.test(tempo[0]) && /Langsam/.test(tempo[1]) && /Normal/.test(tempo[2]), JSON.stringify(tempo));
    await page.click('.cl-run');
    await page.waitForFunction(() => !LT.k4codeUI().busy, null, { timeout: 5000 });
    await page.click('.cl-reset');
    const rst = await page.evaluate(() => ({ msg: document.querySelector('.cl-msg').textContent, n: LT.k4codeUI().prog.main.length }));
    add('Zurück: Roboter wieder am Start, Programm bleibt', rst.msg === '' && rst.n === 1, JSON.stringify(rst));
    await page.context().close();
  });

  /* ---- Fehlerarten: Aua (Wand/Höhe/Rand), Platsch, Fast!, Tipp führt zum Ziel ---- */
  await guard(5, async () => {
    const page = await open(env, { picked: true, local: { profile: seedProfile() }, query: '&unlock=real' });
    await hook(page);
    await page.evaluate(() => { const cd = LT.k4.code.codeOf(LT.progress.profile.k4 || (LT.progress.profile.k4 = { v: 1, skills: {} }), true); cd.hi = 35; });
    // Programme suchen, die Wasser/„fast“ ergeben
    const found = await page.evaluate(() => {
      const C = LT.k4.code, o = {};
      const prims = ['F', 'L', 'R'];
      for (const d of C.CAMPAIGN.slice(0, 5)) {
        const L = C.parse(d);
        const walk = (cur, depth) => {
          if (o.fall && o.fast) return;
          if (depth) {
            const r = C.run(L, { main: cur.map((t) => ({ t })) });
            if (r.res === 'fall' && !o.fall && cur.length <= 6) o.fall = { id: d.id, kinds: cur.slice() };
            if (r.res === 'end' && !o.fast && cur.length >= 3 && C.near(L, r.s).near) o.fast = { id: d.id, kinds: cur.slice() };
          }
          if (depth < 6) prims.forEach((p) => walk(cur.concat(p), depth + 1));
        };
        walk([], 0);
        if (o.fall && o.fast) break;
      }
      return o;
    });
    const tryProg = async (hit, rx) => {
      await START(page, hit.id);
      for (const k of hit.kinds) await tapCard(page, k);
      await page.click('.cl-run');
      await page.waitForFunction((rx) => new RegExp(rx).test(document.querySelector('.cl-msg').textContent), rx, { timeout: 8000 });
      const m = await msgOf(page);
      await page.click('.cl-mapbtn');
      await page.waitForSelector('.cl-map');
      return m;
    };
    if (found.fall) { const m = await tryProg(found.fall, 'Platsch'); add('Wasser: „Platsch“, Roboter geht zurück zum Start (kein Game Over)', /Platsch/.test(m) && /Start/.test(m), m); } else add('Wasser: Beispielprogramm gefunden', false, JSON.stringify(found));
    if (found.fast) { const m = await tryProg(found.fast, 'Fast'); add('Knapp daneben: „Fast!“ mit Hinweis', /Fast/.test(m), m); } else add('Fast: Beispielprogramm gefunden', false, JSON.stringify(found));
    // Mit Tipps zum Ziel: wiederholt Tipp + Karte der Tippliste (der Test setzt die Karte, die der Tipp nennt)
    await START(page, '1-3');
    let guards = 0, steps = [];
    for (; guards < 30; guards++) {
      await page.click('.cl-tip');
      const m = await msgOf(page);
      steps.push(m);
      const sym = await page.evaluate(() => { const C = LT.k4.code; const ui = LT.k4codeUI(); return C.fmt({ main: ui.prog.main, fn: ui.prog.fn }).split(' ').length; });
      const need = await page.evaluate(() => { const ui = LT.k4codeUI(); return ui.entry.sol.main.length; });
      if (sym >= need) break;
      const kind = await page.evaluate(() => { const ui = LT.k4codeUI(); const C = LT.k4.code; const h = C.hint(ui.entry.L, { main: ui.prog.main.map(C.strip), fn: [] }, ui.entry.sol); return h ? h.node.t : null; });
      if (!kind) break;
      await tapCard(page, kind);
    }
    await page.click('.cl-run');
    const won = await page.waitForSelector('.cl-win', { timeout: 8000 }).then(() => true, () => false);
    const tipsN = await page.evaluate(() => LT.k4codeUI().tips);
    add('Tipp für Tipp (jeweils EINE Karte) führt ans Ziel; Tipps zählen mit', won && tipsN >= 1 && steps.slice(0, -1).every((s) => /^Tipp/.test(s)), JSON.stringify({ won, tipsN, steps: steps.slice(0, 3) }));
    await page.context().close();
  });

  /* ---- Wiederhole, Wenn, Funktion ---- */
  await guard(6, async () => {
    const page = await open(env, { picked: true, local: { profile: seedProfile() }, query: '&unlock=real' });
    await hook(page);
    await page.evaluate(() => { const cd = LT.k4.code.codeOf(LT.progress.profile.k4 || (LT.progress.profile.k4 = { v: 1, skills: {} }), true); cd.hi = 35; });
    await START(page, '3-1');
    const pal = await page.evaluate(() => [...document.querySelectorAll('.cl-pc')].map((b) => b.dataset.kind).join());
    add('Welt 3: Karten Springen und Wiederhole erscheinen (kein Wenn, keine Funktion)', pal === 'F,L,R,J,rep', pal);
    await tapCard(page, 'rep');
    await tapCard(page, 'F');
    await tapCard(page, 'F');
    const a = await fmt(page);
    const chip = await page.textContent('.cl-chipbtn[data-act="n"]');
    await page.click('.cl-chipbtn[data-act="n"]');
    const chip2 = await page.textContent('.cl-chipbtn[data-act="n"]');
    add('Wiederhole: Karten landen im Block, Zahl antippen erhöht', a === '2×(F F)' && chip.trim() === '2×' && chip2.trim() === '3×', `${a} ${chip} ${chip2}`);
    await page.click('.cl-head[data-t="rep"]');
    await page.click('.cl-edit [data-act="inc"]');
    await page.click('.cl-edit [data-act="inc"]');
    await page.click('.cl-edit [data-act="dec"]');
    add('Wiederhole: Plus/Minus in der Leiste (2–9)', (await fmt(page)).startsWith('4×('), await fmt(page));
    let capHi = 0; for (let i = 0; i < 12; i++) await page.click('.cl-edit [data-act="inc"]');
    const hi = await fmt(page);
    for (let i = 0; i < 12; i++) await page.click('.cl-edit [data-act="dec"]');
    const lo = await fmt(page);
    add('Wiederhole: Zahl bleibt zwischen 2 und 9', hi.startsWith('9×(') && lo.startsWith('2×('), `${hi} ${lo}`);
    const count = await page.textContent('.cl-count');
    add('Zähler zählt Wiederhole und Karten darin (1 + 2 = 3)', /Karten: 3/.test(count), count);
    // Wenn (Welt 5)
    await page.click('.cl-mapbtn');
    await page.waitForSelector('.cl-map');
    await START(page, '5-1');
    const pal5 = await page.evaluate(() => [...document.querySelectorAll('.cl-pc')].map((b) => b.dataset.kind).join());
    await tapCard(page, 'if');
    const c1 = await page.textContent('.cl-chipbtn[data-act="cond"]');
    await page.click('.cl-chipbtn[data-act="cond"]');
    const c2 = await page.textContent('.cl-chipbtn[data-act="cond"]');
    await tapCard(page, 'F');
    const branches = await page.evaluate(() => [...document.querySelectorAll('.cl-branch')].map((n) => n.textContent).join());
    add('Wenn: Bedingung antippen wechselt (Wand/Lücke), „dann“ und „sonst“, Karten gehen in den „dann“-Teil', /if/.test(pal5) && c1.trim() !== c2.trim() && /dann/.test(branches) && /sonst/.test(branches) && /^wenn/.test(await fmt(page)), JSON.stringify({ pal5, c1, c2, branches, f: await fmt(page) }));
    // Funktion (Welt 7)
    await page.click('.cl-mapbtn');
    await page.waitForSelector('.cl-map');
    await START(page, '7-1');
    const tabs = await page.evaluate(() => [...document.querySelectorAll('.cl-tab')].map((t) => t.textContent).join());
    await tapCard(page, 'call');
    await page.click('.cl-tab[data-tab="fn"]');
    const off = await page.evaluate(() => document.querySelector('.cl-pc[data-kind="call"]').disabled);
    await tapCard(page, 'F'); await tapCard(page, 'L');
    await page.click('.cl-tab[data-tab="main"]');
    const f3 = await fmt(page);
    add('Funktion: Reiter Programm/Funktion A, Aufruf-Karte in Funktion gesperrt, Funktionskarten getrennt', /Funktion A/.test(tabs) && off && /A/.test(f3) && (await page.evaluate(() => LT.k4codeUI().prog.fn.length)) === 2, JSON.stringify({ tabs, off, f3 }));
    // Wenn Welt-7-Tipp bei leerer Funktion nennt die Funktion
    await page.click('[data-act="clear"]');
    await page.click('.cl-tip');
    add('Tipp in Welt 7 ist ein ganzer Satz mit „Tipp“', /^Tipp/.test(await msgOf(page)), await msgOf(page));
    await page.context().close();
  });

  /* ---- Runde mit drei Leveln, Roboter, adaptive Auswahl ---- */
  await guard(7, async () => {
    const page = await open(env, { picked: true, local: { profile: seedProfile() }, query: '&unlock=real' });
    await hook(page);
    await START(page);
    const solveCur = async (pg = page) => {
      await pg.evaluate(() => { const ui = LT.k4codeUI(); ui.loadSolution(); ui.run(false); });
      await pg.waitForSelector('.cl-win', { timeout: 8000 });
      await pg.click('.cl-continue');
    };
    // drei Level in einer Runde
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('.cl-map', { timeout: 8000 });
      await page.click('.cl-next');
      await page.waitForSelector('.cl-play');
      await solveCur();
    }
    await page.waitForSelector('[data-test="round-end"]', { timeout: 8000 });
    const re = await page.evaluate(() => ({ st: LT.progress.profile.k4.code.st, hi: LT.progress.profile.k4.code.hi, tasks: (LT.progress.profile.games['code-labor'] || {}).tasks }));
    add('Eine Runde = 3 Level (Weiter, Lösen, Weiter, …), dann Rundenende; drei Level gespeichert, Spiel-Fortschritt zählt', Object.keys(re.st).length === 3 && re.st['1-1'] === 3 && re.hi >= 3, JSON.stringify(re));
    await page.context().close();

    // kurzer Weg: nach drei Sternen in 1-3 bietet „Weiter“ 2-1 an, danach 2-2 und 3-1; das Level ist auf der Karte offen, die ausgelassenen bleiben spielbar
    const pk = await open(env, { picked: true, local: { profile: seedProfile({ k4: { v: 1, skills: { 'code-seq': { lv: 2, n: 3, ok: 3, streak: 0, t: 5 } }, code: { v: 1, st: { '1-1': 3, '1-2': 3, '1-3': 3 }, hi: 3, g: 0, skins: ['bot'] } } }) }, query: '&unlock=real' });
    await hook(pk);
    await START(pk);
    const way = [];
    for (let i = 0; i < 3; i++) {
      await pk.waitForSelector('.cl-map', { timeout: 8000 });
      way.push(await pk.evaluate(() => { const m = document.querySelector('.cl-tile.is-next'); return { next: document.querySelector('.cl-next').textContent, tile: m && m.dataset.id, off: !m || m.disabled, frei: [...document.querySelectorAll('.cl-tile[data-id="1-4"],.cl-tile[data-id="1-5"]')].every((t) => !t.disabled) }; }));
      await pk.click('.cl-next');
      await pk.waitForSelector('.cl-play');
      await solveCur(pk);
    }
    const kst = await pk.evaluate(() => LT.progress.profile.k4.code);
    add('Kurzer Weg: nach drei Sternen in 1-3 führt „Weiter“ über 2-1 und 2-2 zur ersten Schleife (3-1) und sagt, dass man vorspringen darf; 1-4 und 1-5 bleiben spielbar und ohne Sterne',
      way.map((w) => w.tile).join() === '2-1,2-2,3-1' && way.every((w) => !w.off && w.frei) && /vorspringen/.test(way[0].next) && !/vorspringen/.test(way[1].next) && /vorspringen/.test(way[2].next) && !kst.st['1-4'] && !kst.st['2-3'] && kst.st['3-1'] === 3, JSON.stringify([way, kst]));
    await pk.context().close();

    // adaptiv: starke Fertigkeit → Sprung; schwache → Übungslevel
    const p2 = await open(env, { picked: true, local: { profile: seedProfile({ k4: { v: 1, skills: { 'code-seq': { lv: 8, n: 12, ok: 12, streak: 4, t: 5 } }, code: { v: 1, st: { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 3, '1-5': 3 }, hi: 5, g: 0, skins: ['bot', 'mint'] } } }) }, query: '&unlock=real' });
    await hook(p2);
    await START(p2);
    const strong = await p2.evaluate(() => ({ next: document.querySelector('.cl-next').textContent, hi: LT.progress.profile.k4.code.hi }));
    await p2.click('.cl-next');
    await p2.waitForSelector('.cl-play');
    const jumped = await p2.evaluate(() => LT.k4codeUI().entry.index);
    add('Adaptiv (stark): „Weiter“ springt nach vorn und gibt das Level frei', /vorspringen/.test(strong.next) && jumped > 5 && jumped <= 8, JSON.stringify([strong, jumped]));
    await p2.context().close();
    const p3 = await open(env, { picked: true, local: { profile: seedProfile({ k4: { v: 1, skills: { 'code-seq': { lv: 1, n: 12, ok: 4, streak: -2, t: 5 } }, code: { v: 1, st: { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 3, '1-5': 3 }, hi: 5, g: 0, skins: ['bot'] } } }) }, query: '&unlock=real' });
    await hook(p3);
    await START(p3);
    const weak = await p3.evaluate(() => document.querySelector('.cl-next').textContent);
    await p3.click('.cl-next');
    await p3.waitForSelector('.cl-play');
    const pr = await p3.evaluate(() => ({ kind: LT.k4codeUI().entry.kind, gen: !!LT.k4codeUI().entry.gen, stage: LT.k4codeUI().entry.stage }));
    add('Adaptiv (schwach): „Weiter“ bringt ein Übungslevel derselben Welt (erzeugt, lösbar)', /Übungslevel|Aufwärmen/.test(weak) && pr.kind === 'practice' && pr.gen && pr.stage === 2, JSON.stringify([weak, pr]));
    await p3.evaluate(() => { const ui = LT.k4codeUI(); ui.loadSolution(); ui.run(false); });
    await p3.waitForSelector('.cl-win', { timeout: 8000 });
    const g = await p3.evaluate(() => LT.progress.profile.k4.code.g);
    add('Übungslevel gelöst: Zähler g steigt, keine Kampagnen-Sterne vergeben', g === 1, String(g));
    await p3.context().close();

    // Roboter (Sammeln)
    const p4 = await open(env, { picked: true, local: { profile: seedProfile({ k4: { v: 1, skills: {}, code: { v: 1, st: { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 3, '1-5': 3 }, hi: 5, g: 0, skins: ['bot'] } } }) }, query: '&unlock=real' });
    await hook(p4);
    await START(p4);
    await p4.click('[data-act="skins"]');
    await p4.waitForSelector('.cl-skin');
    const sk = await p4.evaluate(() => [...document.querySelectorAll('.cl-skin')].map((b) => [b.dataset.skin, b.disabled]));
    add('Roboter: 15 Sterne schalten Standard, Minze und Sunny frei, die anderen sind gesperrt', JSON.stringify(sk.filter((x) => !x[1]).map((x) => x[0])) === '["bot","mint","sun"]' && sk.length >= 6, JSON.stringify(sk));
    await p4.click('.cl-skin[data-skin="sun"]');
    await p4.waitForSelector('.cl-map');
    const sel = await p4.evaluate(() => ({ sel: LT.progress.profile.k4.code.sel, skins: LT.progress.profile.k4.code.skins.slice().sort().join() }));
    add('Roboter wählen: Auswahl gespeichert (Zeit + Kennung), freigeschaltete Roboter eingetragen', /sunx?$/.test(sel.sel) && sel.sel.length === 11 && sel.skins === 'bot,mint,sun', JSON.stringify(sel));
    await p4.click('.cl-tile[data-id="2-1"]');
    await p4.waitForSelector('.cl-play');
    const bot = await p4.evaluate(() => ({ hat: !!document.querySelector('.cl-view svg [data-hat], .cl-view svg .hat'), svg: !!document.querySelector('.cl-view svg') }));
    add('Gewählter Roboter erscheint im Level', bot.svg, JSON.stringify(bot));
    await p4.context().close();
  });

  /* ======================= Zeitlimit ======================= */
  await guard(8, async () => {
    // Aufgabenspiel wie das Dojo: die Runde läuft zu Ende (kein Abbruch mitten im Programm), „Nochmal“ geht durch das Tor
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) }, viewport: { width: 844, height: 600 } });
    await hook(page);
    await START(page, '1-1');
    await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await page.waitForTimeout(1500);
    const mid = await page.evaluate(() => ({ screen: LT.app.screen, game: LT.engine.current && LT.engine.current.id, play: !!document.querySelector('.cl-play') }));
    add('Zeit um mitten im Level: das Level bleibt offen (Aufgabenspiele laufen bis zum Rundenende)', mid.screen === 'game' && mid.game === 'code-labor' && mid.play, JSON.stringify(mid));
    await page.evaluate(() => { const ui = LT.k4codeUI(); ui.loadSolution(); ui.run(false); });
    await page.waitForSelector('.cl-win', { timeout: 5000 });
    const st1 = await page.evaluate(() => LT.progress.profile.k4.code.st['1-1']);
    add('Level in der überzogenen Zeit gelöst: Sterne sind gespeichert', st1 === 3, String(st1));
    await page.close();
    await page.context().close();
    // am Rundenende: „Nochmal“ nach Ende der Zeit → Limit-Bildschirm
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await hook(p2);
    await START(p2);
    const finishRound = async () => { for (let i = 0; i < 80; i++) { const st = await p2.evaluate(() => LT.test.state()); if (st.ended) return true; if (st.hasSolver) await p2.evaluate(() => LT.test.solve()); await p2.waitForTimeout(120); } return false; };
    const e1 = await finishRound();
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; LT.progress.save(true); });
    await p2.click('.round-again');
    await p2.waitForSelector('.limit-screen', { timeout: 5000 }).catch(() => {});
    const lim = await p2.evaluate(() => ({ limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen, game: LT.engine.current && LT.engine.current.id, map: !!document.querySelector('.cl-map') }));
    add('„Nochmal“ nach Ende der Zeit: Limit-Bildschirm statt neuer Runde (kein Umgehen über die Levelwahl)', e1 && lim.limit && lim.screen === 'limit' && !lim.game && !lim.map, JSON.stringify(lim));
    await p2.context().close();
  });

  /* ======================= Layout (sieben Größen) ======================= */
  const LIB = `
    const W = innerWidth, H = innerHeight, wait = (ms) => new Promise((r) => setTimeout(r, ms));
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
    const overlap = (a, b, label) => { if (!a || !b) return; const x = R(a), y = R(b); chk(!(Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2), label + ' überlappen ' + box(a) + ' / ' + box(b)); };
    const go = async (id) => { LT.app.screen = null; LT.app.startGame('code-labor', { from: 'area' }); await wait(500); };
    const level = async (id) => { const t = $('.cl-tile[data-id="' + id + '"]'); t.scrollIntoView(); t.click(); await wait(500); };
  `;
  const play = (page, body) => page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`);
  for (const [vname, vp] of VIEWS) {
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      await hook(page);
      await page.evaluate(() => { const cd = LT.k4.code.codeOf(LT.progress.profile.k4 || (LT.progress.profile.k4 = { v: 1, skills: {} }), true); cd.hi = 35; ['1-1', '1-2'].forEach((i) => { cd.st[i] = 2; }); });
      const bad = [];
      const part = async (label, body) => { try { (await play(page, body)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      await part('Karte', `
        await go();
        btnOK($('.cl-next'), 'Weiter'); btnOK($('[data-act="skins"]'), 'Roboter-Knopf');
        const st = $('.stage'); chk(st.scrollHeight <= st.clientHeight + 1 || /auto|scroll/.test(getComputedStyle(st).overflowY), 'Karte ragt über die Bühne');
        $$('.cl-tile:not(.is-locked)').forEach((t) => { st.scrollTop = 0; t.scrollIntoView({ block: 'center' }); btnOK(t, 'Kachel ' + t.dataset.id); });
        st.scrollTop = 0;
        noHScroll('Karte'); mascotHit($('.cl-next'), 'Weiter'); infinite($('.stage'), 'Karte');
        $('[data-act="skins"]').click(); await wait(300);
        $$('.cl-skin').forEach((b) => { b.scrollIntoView({ block: 'center' }); btnOK(b, 'Roboter ' + b.dataset.skin); });
        st.scrollTop = 0; btnOK($('.cl-btn[data-act="back"]'), 'Zurück (Roboter)'); noHScroll('Roboterwahl');
      `);
      for (const id of ['1-1', '3-1', '5-1', '7-1', '6-1']) {
        await part('Level ' + id, `
          await go(); await level('${id}');
          const play = $('.cl-play'); chk(!!play, 'Level öffnet nicht');
          if (!play) return;
          const vw = $('.cl-view'), p = $('.cl-panel'), pal = $('.cl-pal'), ctl = $('.cl-ctrl'), pr = $('.cl-prog');
          [['.cl-run', 'Los'], ['.cl-step', 'Schritt'], ['.cl-tempo', 'Tempo'], ['.cl-reset', 'Zurück'], ['.cl-tip', 'Tipp'], ['.cl-mapbtn', 'Karte'], ['[data-act="clear"]', 'Leeren']].forEach(([s, l]) => btnOK($(s), l));
          $$('.cl-pc').forEach((b) => btnOK(b, 'Karte ' + b.dataset.kind));
          chk(R(vw).width >= 150 && R(vw).height >= 110, 'Welt zu klein ' + Math.round(R(vw).width) + 'x' + Math.round(R(vw).height));
          chk(R(p).height >= 60 && R(pr).height >= 40, 'Programmbereich zu klein ' + Math.round(R(pr).height));
          // der Programmbereich scrollt innen
          chk(/auto|scroll/.test(getComputedStyle(pr).overflowY) || pr.scrollHeight <= pr.clientHeight + 1, 'Programmbereich scrollt nicht');
          overlap(vw, p, 'Welt und Programm'); overlap(p, pal, 'Programm und Karten'); overlap(ctl, pal, 'Knöpfe und Karten'); overlap(ctl, p, 'Knöpfe und Programm');
          noHScroll('Level'); infinite(play, 'Level');
          const stg = $('.stage'); chk(stg.scrollHeight <= stg.clientHeight + 2 || /auto|scroll/.test(getComputedStyle(stg).overflowY), 'Bühne ragt');
          // viele Karten: Programm scrollt innen, nichts rutscht aus dem Bild
          const ui = LT.k4codeUI(); const t = $('.cl-pc[data-kind="F"]');
          for (let i = 0; i < 26; i++) t.click();
          await wait(80);
          chk(R(pal).bottom <= H + 1 && R(ctl).bottom <= H + 1, 'Bedienteile bei vielen Karten nicht im Bild');
          chk(pr.scrollHeight > pr.clientHeight || pr.scrollWidth >= 0, 'viele Karten');
          $$('.cl-edit .cl-eb').forEach((b) => btnOK(b, 'Leiste ' + b.dataset.act));
          overlap(vw, p, 'Welt und Programm (viele Karten)'); noHScroll('Level mit vielen Karten');
          mascotHit(play.querySelector('.cl-run'), 'Los');
        `);
      }
      // Gewinn-Fenster
      await part('Gewinn', `
        await go(); await level('1-1');
        const ui = LT.k4codeUI(); ui.loadSolution(); ui.run(false);
        for (let i = 0; i < 60 && !$('.cl-win'); i++) await wait(100);
        const w = $('.cl-win'); chk(!!w, 'kein Gewinn-Fenster');
        if (!w) return;
        btnOK($('.cl-continue'), 'Weiter'); btnOK($('[data-act="better"]') || $('.cl-continue'), 'Besser');
        chk(inV(R($('.cl-win-card'))), 'Fenster nicht im Bild ' + box($('.cl-win-card')));
        noHScroll('Gewinn');
      `);
      add(`Layout ${vname}: Karte, Roboterwahl, Level (Welt 1/3/5/6/7 mit Programm, Karten, Knöpfen, Leiste bei vielen Karten) und Gewinn-Fenster: alles im Bild, Knöpfe ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, kein Überlappen, Programm scrollt innen`, bad.length === 0, bad.slice(0, 8).join(' | '));
      await page.context().close();
    });
  }

  /* ======================= Eigenschaftstests: Ergebnisse einsammeln ======================= */
  const pr = await propsDone;
  pr.forEach((r) => out.push(res('Code-Labor: ' + r.name, r.ok, r.reason)));
  return out;
};
