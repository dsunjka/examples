/* ==========================================================================
   Klasse 4 – Regressionstests der Korrekturrunde (Sammeln, Mal-Atelier, Code-Labor).
   Teil der Suite „klasse4“ (Job „korrektur“): node tests/smoke.js --suite=klasse4 --job=korrektur

   Jede Prüfung hier ist zu einem Befund der unabhängigen Durchsicht entstanden und schlug vor der Korrektur fehl (Gegenprobe: Korrektur kurz ausbauen → die
   Prüfung muss rot werden). Die Namen beginnen mit dem Befund (S = Sammeln, M = Malen, R = Roboter; M1… = wesentlich, N1… = Nebensache, H1 = hoch).
   Die Spiellogik des Code-Labors läuft ohne Browser (Node), der Rest in der echten Seite (Chromium). Safari/WebKit ist damit NICHT geprüft.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const teile = require('../lib/teile');

const ROOT = path.resolve(__dirname, '../..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const TEILE = {
  // Abschnitte (guard) dieser Datei (siehe tests/lib/teile.js)
  logik: ['R-Logik', 'Sammeln-Logik', 'Sammeln-Sticker', 'Malen-Logik'],
  ablauf: ['R-UI', 'Malen-Atelier'],
  layout: ['R-Layout', 'Sammeln-Layout', 'Malen-Layout'],
};

module.exports = (teil) => async function korrektur(env) {
  const gehoert = teile(TEILE, teil);
  const out = [];
  const add = (name, ok, reason) => out.push(res('Korrektur: ' + name, ok, reason));
  const guard = async (n, fn) => { if (!gehoert(n)) return; try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Roboter: Spiellogik ohne Browser ======================= */
  await guard('R-Logik', async () => {
    const R = path.join(ROOT, 'js/games/klasse4');
    const C = require(R + '/code-core.js');
    require(R + '/code-gen.js');
    require(R + '/code-levels.js');

    // M1 (Roboter): leere oder tief verschachtelte Schleifen hielten die Seite an (Millionen Schritte)
    const nest = (d, n) => { let b = []; for (let i = 0; i < d; i++) b = [{ t: 'rep', n, b }]; return b; };
    const L1 = C.parse(C.CAMPAIGN[0]);
    const t0 = Date.now();
    const deep = C.run(L1, { main: nest(8, 3) });
    const wide = C.run(L1, { main: nest(8, 9) });
    add('R-M1 Hänger: acht ineinander liegende leere Schleifen enden mit „limit“ nach höchstens 3 000 Durchläufen (ohne Obergrenze gäbe es 3⁸ = 6 561 bzw. 9⁸ = 43 Mio.), in unter einer Sekunde',
      deep.res === 'limit' && wide.res === 'limit' && deep.steps.length <= 3100 && wide.steps.length <= 3100 && Date.now() - t0 < 1000 && C.OPS_LIMIT === 3000, JSON.stringify([deep.res, deep.steps.length, wide.res, wide.steps.length, Date.now() - t0]));
    // N7: höchstens 300 Befehle je Lauf (Standard)
    const many = C.run(L1, { main: [{ t: 'rep', n: 9, b: [{ t: 'rep', n: 9, b: [{ t: 'L' }, { t: 'R' }] }] }] });
    add('R-N7 Lauflänge: Standard-Obergrenze 300 Befehle (eine Endlosschleife aus Drehungen endet mit „limit“, nicht erst bei 1 000)', C.RUN_LIMIT === 300 && many.n <= 300, JSON.stringify([C.RUN_LIMIT, many.n, many.res]));

    // M4 (Roboter): Welt 7 ohne Wiederhole (nur Funktion); Stufe 7 hat tools.rep false
    const st7 = C.stage(7);
    add('R-M4 Welt 7 („Funktionen“): Werkzeug Wiederhole ist aus, Wenn aus, Funktion an – die Funktion ist der einzige Weg, Kartenzahl zu sparen', st7.tools.rep === false && st7.tools.fn === true && st7.tools.if === false && st7.tools.nest === false, JSON.stringify(st7.tools));
    const w7 = [];
    C.CAMPAIGN.forEach((d, i) => {
      if (d.stage !== 7 || st7.tools.rep !== false) return; // mit Wiederhole wäre die Suche sehr teuer – der Werkzeug-Test oben schlägt dann schon an
      const e = C.campaignLevel(i);
      const uses = /×/.test(d.sol);
      const cost = C.cost(e.sol);
      const better = C.solveFn(e.L, { fnMax: 6, maxItem: 4, bound: d.par });
      w7.push([d.id, d.par, cost, uses, !!better]);
    });
    add('R-M4 Welt 7: die vier Level lösen ohne Wiederhole, Lösung kostet genau „par“, und keine Funktion mit bis zu 6 Karten und 4 Elementen unterbietet par (par ist das Optimum, 3 Sterne sind erreichbar und nötig)',
      w7.length === 4 && w7.every((r) => r[1] === r[2] && !r[3] && !r[4]) && w7.map((r) => r[1]).join() === '8,8,9,9', JSON.stringify(w7));
    // erzeugte Stufe-7-Level: kein Wiederhole in der Lösung, Lösung benutzt die Funktion
    let gen7 = 0; const gen7bad = [];
    for (let seed = 1; seed <= 24 && st7.tools.rep === false; seed++) {
      const g = C.generate({ stage: 7, dif: 1 + (seed % 8), seed });
      gen7++;
      const txt = JSON.stringify(g.sol);
      if (/"t":"rep"/.test(txt) || !/"t":"call"/.test(txt) || C.cost(g.sol) !== g.par) gen7bad.push(g.id + ':' + C.fmt(g.sol) + ':' + g.par);
    }
    add(`R-M4 erzeugte Level der Stufe 7 (${gen7}): die Lösung enthält keine Wiederhole-Karte, ruft die Funktion auf und kostet genau „par“`, (gen7 === 24 || st7.tools.rep !== false) && gen7bad.length === 0, gen7bad.slice(0, 3).join(' | '));

    // Erzeugungszeit (Befund der Lint-Läufe): ein neues Level darf die Seite nicht lange anhalten – besonders in Welt 7 und im Meisterlabor (8), wo mit Funktion gesucht wird
    const gt = {};
    for (const stg of [6, 7, 8]) {
      let mx = 0, tot = 0, n = 0; const t00 = Date.now();
      for (let seed = 1; seed <= 12 && Date.now() - t00 < 20000; seed++) { const t = Date.now(); C.generate({ stage: stg, dif: 1 + (seed % 8), seed }); const d = Date.now() - t; mx = Math.max(mx, d); tot += d; n++; }
      gt[stg] = [n, Math.round(tot / n), mx];
    }
    add('R-N8 Erzeugungszeit: je Level im Mittel unter 0,5 s und höchstens 2 s in Welt 6, 7 und 8 (Welt 8 brauchte mit der Funktionssuche im Mittel 11 s, bis 112 s)', [6, 7, 8].every((k) => gt[k][0] === 12 && gt[k][1] < 500 && gt[k][2] < 2000), JSON.stringify(gt));

    // M1/M2 (Roboter) Bearbeitungsmodell: Verschachtelung nur, wo die Stufe sie erlaubt
    const tools3 = C.stage(3).tools, tools4 = C.stage(4).tools;
    const E = C.edit;
    const p3 = E.empty();
    const r1 = E.add(p3, { o: 'main', b: null, i: 0 }, { t: 'rep', n: 2, b: [] }, undefined, tools3);
    const rin = r1 && E.add(p3, { o: r1.o, b: r1.b, i: 0 }, { t: 'rep', n: 2, b: [] }, undefined, tools3);
    const why3 = E.why;
    const p4 = E.empty();
    const a1 = E.add(p4, { o: 'main', b: null, i: 0 }, { t: 'rep', n: 2, b: [] }, undefined, tools4);
    const a2 = a1 && E.add(p4, { o: a1.o, b: a1.b, i: 0 }, { t: 'rep', n: 2, b: [] }, undefined, tools4);
    const a3 = a2 && E.add(p4, { o: a2.o, b: a2.b, i: 0 }, { t: 'rep', n: 2, b: [] }, undefined, tools4);
    const p7 = E.empty();
    const s7 = E.add(p7, { o: 'main', b: null, i: 0 }, { t: 'rep', n: 2, b: [] }, undefined, C.stage(7).tools);
    // ein Wiederhole-Block ZUM Verschieben in einen anderen Wiederhole-Block (Stufe 3) ist ebenso verboten
    const p3b = E.empty();
    const x1 = E.add(p3b, { o: 'main', b: null, i: 0 }, { t: 'rep', n: 2, b: [] }, undefined, tools3);
    const x2 = E.add(p3b, { o: 'main', b: null, i: 1 }, { t: 'rep', n: 3, b: [] }, undefined, tools3);
    const moved = x1 && x2 && E.moveTo(p3b, x2.node.id, { o: x1.node.id, b: 'b', i: 0 }, tools3);
    add('R-M1 Verschachtelung: Stufe 3 lehnt Wiederhole in Wiederhole ab (E.why „nest“), Stufe 4 erlaubt Tiefe 2 und lehnt Tiefe 3 ab, Stufe 7 lehnt Wiederhole ganz ab; Verschieben in einen anderen Block wird ebenso abgelehnt',
      !!r1 && rin === null && why3 === 'nest' && !!a1 && !!a2 && a3 === null && E.why === 'nest' && s7 === null && moved === false, JSON.stringify([!!r1, rin, why3, !!a1, !!a2, a3, s7, moved]));

    // M2/M3 (Roboter) Tipp: nur eine Karte, Blöcke zuerst als Kopf; ein Anfang eines geraden Wegs wird nie als falsch gemeldet
    const bad = [];
    let heads = 0, prefixes = 0, fixes = 0;
    C.CAMPAIGN.forEach((d, i) => {
      const e = C.campaignLevel(i);
      const L = e.L, sol = e.sol;
      const h0 = C.hint(L, { main: [], fn: [] }, sol);
      if (!h0 || h0.why !== 'solution' || h0.index !== 0 || (h0.path || []).length) bad.push(d.id + ' leer');
      else {
        const f = sol.main[0];
        const hn = h0.node;
        if (hn.t !== f.t) bad.push(d.id + ' Art');
        if (hn.t === 'rep' && (hn.b || []).length) bad.push(d.id + ' Kopf mit Inhalt');
        if (hn.t === 'if' && ((hn.y || []).length || (hn.n || []).length)) bad.push(d.id + ' Wenn mit Inhalt');
        if (hn.t === 'rep' || hn.t === 'if') heads++;
      }
      // jede Anfangsfolge der Lösung (oberste Ebene): der Tipp ist die nächste Karte der Lösung, nie „fix“
      for (let k = 1; k < sol.main.length; k++) {
        const mine = { main: sol.main.slice(0, k).map((n) => JSON.parse(JSON.stringify(n))), fn: sol.fn };
        const h = C.hint(L, mine, sol);
        prefixes++;
        if (!h || h.why !== 'solution' || h.index !== k) bad.push(d.id + ' Anfang ' + k + ' ' + (h && h.why + '/' + h.index));
      }
      // ein gerader Weg (flach) darf nie als „fix“ gelten, solange er zum Ziel führt
      const tools = C.stage(L.stage).tools;
      const fl = C.flat(L, tools);
      if (fl) for (let k = 1; k < fl.prog.main.length; k++) {
        const h = C.hint(L, { main: fl.prog.main.slice(0, k).map((n) => ({ t: n.t })), fn: [] }, sol);
        prefixes++;
        if (h && h.why === 'fix') bad.push(d.id + ' flach ' + k + ' als fix');
      }
      // ein falscher erster Schritt (läuft gegen Wand oder ins Wasser) → „fix“ ab dieser Karte
      for (const cmd of ['F', 'J']) {
        const r = C.run(L, { main: [{ t: cmd }] });
        if ((r.res === 'bump' || r.res === 'fall') && tools.jump !== false || (r.res === 'bump' || r.res === 'fall') && cmd === 'F') {
          const h = C.hint(L, { main: [{ t: cmd }], fn: [] }, { main: [{ t: 'L' }, { t: 'F' }] });
          if (h && h.why === 'fix' && h.index === 0) fixes++;
          else if (h && h.why !== 'fix') bad.push(d.id + ' ' + cmd + ' sollte fix sein: ' + h.why);
          break;
        }
      }
    });
    add(`R-M2/M3 Tipp über alle 36 Level: bei leerem Programm genau eine Karte als Kopf (Wiederhole/Wenn ohne Inhalt, ${heads} Blöcke), jede der ${prefixes} Anfangsfolgen einer Lösung bekommt die nächste Karte der Lösung, kein gerader Weg gilt als falsch, ein Fehlschritt ergibt „fix“ ab Karte 0 (${fixes} Level)`,
      !bad.length && heads >= 1 && fixes >= 1, bad.slice(0, 5).join(' | '));
    // M2: Tipp hält sich an die Werkzeuge der Stufe (nie eine Wiederhole-Karte in Welt 1, 2 und 7)
    const wrongTool = [];
    C.CAMPAIGN.forEach((d, i) => {
      if (![1, 2, 7].includes(d.stage)) return;
      const e = C.campaignLevel(i);
      const h = C.hint(e.L, { main: [{ t: 'L' }], fn: [] }, { main: [{ t: 'R' }] });
      if (h && h.node && (h.node.t === 'rep' || h.node.t === 'if')) wrongTool.push(d.id);
    });
    add('R-M2 Tipp nennt nur Karten, die die Stufe kennt (Welt 1, 2, 7: nie Wiederhole oder Wenn)', !wrongTool.length, wrongTool.join());

    // N2: sprechende Bezeichnung statt „Wand“
    add('R-N2 Bedingung „Hindernis voraus“ (statt „Wand“): Beschriftung und Kurzform', C.COND.wall.label === 'Hindernis voraus' && C.COND.wall.short === 'Hindernis', JSON.stringify(C.COND.wall));

    // H1 (Roboter): Mauerhöhe in 3D – kein Weg-Feld der Kampagne mehr verdeckt (Lichtstrahl von der Kamera, Maße aus code-3d.js)
    const src = read('js/games/klasse4/code-3d.js');
    const wt = /const WALL_TOP = ([0-9.]+)/.exec(src);
    const tl = /const tilt = (\d+) \* Math\.PI \/ 180, az = (\d+) \* Math\.PI \/ 180/.exec(src);
    if (!wt || !tl) { add('H1 Mauerhöhe: Konstanten in code-3d.js gefunden', false, 'WALL_TOP/Kamera nicht lesbar'); } else {
      const WT = Number(wt[1]), tilt = Number(tl[1]) * Math.PI / 180, az = Number(tl[2]) * Math.PI / 180, U = 0.5;
      const dir = [Math.sin(az) * Math.cos(tilt), Math.sin(tilt), Math.cos(az) * Math.cos(tilt)];
      const boxes = (L) => { const b = []; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const t = L.ter[y * L.w + x]; if (t === C.WATER) continue; b.push({ x0: x - 0.49, x1: x + 0.49, z0: y - 0.49, z1: y + 0.49, y0: -0.62, y1: t === C.WALL ? WT : t * U, cell: x + ',' + y }); } return b; };
      const hit = (p, bx) => { let smin = 0, smax = 1e9; const lo = [bx.x0, bx.y0, bx.z0], hi = [bx.x1, bx.y1, bx.z1]; for (let i = 0; i < 3; i++) { const d = dir[i]; if (Math.abs(d) < 1e-9) { if (p[i] < lo[i] || p[i] > hi[i]) return false; } else { let s1 = (lo[i] - p[i]) / d, s2 = (hi[i] - p[i]) / d; if (s1 > s2) { const t = s1; s1 = s2; s2 = t; } smin = Math.max(smin, s1); smax = Math.min(smax, s2); if (smin > smax) return false; } } return smax > 1e-6; };
      const vis = (L, B, x, y) => { const top = Math.max(0, L.ter[y * L.w + x]) * U; let v = 0, n = 0; for (const h of [0.12, 0.3, 0.5, 0.7, 0.88]) for (const dx of [-0.15, 0.15]) for (const dz of [-0.1, 0.1]) { const p = [x + dx, top + h, y + dz]; n++; let occ = false; for (const bx of B) { if (bx.cell === x + ',' + y) continue; if (hit(p, bx)) { occ = true; break; } } if (!occ) v++; } return v / n; };
      let cells = 0, low = 0, worst = 1;
      C.CAMPAIGN.forEach((d, i) => {
        const e = C.campaignLevel(i), L = e.L, B = boxes(L);
        const run = C.run(L, e.sol);
        const set = new Set([L.start.x + ',' + L.start.y]);
        run.steps.forEach((s) => { if (s.k === 'cmd') set.add(s.s.x + ',' + s.s.y); });
        set.forEach((c) => { const [x, y] = c.split(',').map(Number); if (L.ter[y * L.w + x] < 0) return; cells++; const v = vis(L, B, x, y); worst = Math.min(worst, v); if (v < 0.5) low++; });
      });
      add(`H1 Mauerhöhe (${WT}): auf dem Lösungsweg der 36 Level ist der Roboter auf keinem der ${cells} Felder zu weniger als 50 % hinter Mauern verdeckt (schlechtester Wert ${Math.round(worst * 100)} %)`, cells > 100 && low === 0, JSON.stringify([WT, cells, low, worst]));
    }
  });

  /* ======================= Roboter: Oberfläche (flache Darstellung) ======================= */
  await guard('R-UI', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const errs = [];
    page.on('pageerror', (e) => errs.push(String((e && e.message) || e)));
    await page.evaluate(() => { const cd = LT.k4.code.codeOf(LT.progress.profile.k4 || (LT.progress.profile.k4 = { v: 1, skills: {} }), true); cd.hi = 35; LT.k4codeUI = () => LT.k4.codeUI.cur; });
    const START = async (id) => {
      await page.evaluate(() => { LT.app.screen = null; LT.app.startGame('code-labor', { from: 'area' }); });
      await page.waitForSelector('.cl-map');
      if (id) { await page.click(`.cl-tile[data-id="${id}"]`); await page.waitForSelector('.cl-play'); }
    };
    const back = async () => { await page.click('.cl-mapbtn'); await page.waitForSelector('.cl-map'); };

    // M7: Einführung und Zielhinweis verschwinden beim ersten Handgriff (Level mit und ohne Einführung)
    await START('1-1');
    const tut0 = await page.evaluate(() => { const m = document.querySelector('.cl-msg'); return [m.textContent.length, m.classList.contains('is-tut')]; });
    await page.click('.cl-pc[data-kind="F"]');
    const tut1 = await page.evaluate(() => { const m = document.querySelector('.cl-msg'); return [m.textContent, m.classList.contains('is-tut'), m.classList.contains('is-goal')]; });
    await back();
    const noTut = await page.evaluate(() => LT.k4.code.CAMPAIGN.find((d) => !d.tut && d.stage <= 3).id);
    await START(noTut);
    const goal0 = await page.evaluate(() => { const m = document.querySelector('.cl-msg'); return [m.textContent.length, m.classList.contains('is-goal')]; });
    await page.click('.cl-pc[data-kind="F"]');
    const goal1 = await page.evaluate(() => { const m = document.querySelector('.cl-msg'); return [m.textContent, m.classList.contains('is-goal')]; });
    add('R-M7 Zielhinweis und Einführung räumen beim ersten Handgriff das Spielfeld (mit Einführung: 1-1; ohne: ' + noTut + '); vorher waren sie da', tut0[0] > 20 && tut0[1] && tut1[0] === '' && !tut1[1] && !tut1[2] && goal0[0] > 5 && goal0[1] && goal1[0] === '' && !goal1[1], JSON.stringify([tut0, tut1, goal0, goal1]));
    // N1: Zähler nennt „3 ★ bis N Karten“
    const cnt = await page.evaluate(() => document.querySelector('.cl-count').textContent);
    add('R-N1 Kartenzähler: „Karten: n · 3 ★ bis N Karten“ (statt „ab 3“ ohne Sternzeichen)', /^Karten: \d+ · 3 ★ bis \d+ Karten$/.test(cnt.trim()), cnt);
    await back();

    // M1 (UI): Wiederhole in Wiederhole in Welt 3 – zweite Karte wird mit ruhigem Hinweis abgelehnt, nichts ändert sich
    await START('3-1');
    await page.click('.cl-pc[data-kind="rep"]');
    await page.click('.cl-pc[data-kind="rep"]');
    const ui = await page.evaluate(() => ({ msg: document.querySelector('.cl-msg').textContent, reps: LT.k4codeUI().prog.main.length, inner: LT.k4codeUI().prog.main.map((n) => (n.b || []).length).join() }));
    add('R-M1 Welt 3: eine zweite Wiederhole-Karte in der ersten wird abgelehnt („… gibt es hier noch nicht“), das Programm bleibt eine einzige Schleife', /Wiederhole-Karte in einer Wiederhole-Karte gibt es hier noch nicht/.test(ui.msg) && ui.reps === 1 && ui.inner === '0', JSON.stringify(ui));
    await back();
    // N2: Palette in Welt 5 nennt „Hindernis voraus“ (Bedingung), nie „Wand“
    await START('5-1');
    await page.click('.cl-pc[data-kind="if"]');
    const cond = await page.evaluate(() => { const t = [...document.querySelectorAll('.cl-cond, [data-cond]')].map((b) => b.textContent.trim()).join('|'); return { t, all: document.querySelector('.cl-play').textContent.replace(/\s+/g, ' ') }; });
    add('R-N2 Oberfläche: Bedingung heißt „Hindernis“/„Hindernis voraus“, das Wort „Wand voraus“ kommt nirgends vor', /Hindernis/.test(cond.all) && !/Wand voraus/.test(cond.all), JSON.stringify(cond).slice(0, 200));
    await back();

    // M7 (Halt): ein Doppeltipp auf „Los!“ hält den Lauf nicht sofort wieder an
    const longId = await page.evaluate(() => { const C = LT.k4.code; let best = null; C.CAMPAIGN.forEach((d, i) => { const e = C.campaignLevel(i); const n = C.run(e.L, e.sol).n; if (!best || n > best.n) best = { n, id: d.id }; }); return best.id; });
    await START(longId);
    await page.evaluate(() => { LT.k4codeUI().loadSolution(); });
    // im Testmodus laufen die Bewegungen sofort; darum zwei Tipps im selben Augenblick (wie ein Doppeltipp) und die Taste gleich danach lesen
    const dbl = await page.evaluate(() => { const ui = LT.k4codeUI(); ui.run(false); ui.run(false); const lbl = document.querySelector('.cl-run .cl-lbl').textContent; return { lbl, ctl: document.querySelector('.cl-run').dataset.act }; });
    add('R-N9 Doppeltipp auf „Los!“: der zweite Tipp innerhalb von 450 ms hält den Lauf nicht an (Taste zeigt weiter „Halt“)', dbl.lbl === 'Halt', JSON.stringify(dbl));
    await page.waitForSelector('.cl-win', { timeout: 8000 }).catch(() => {});
    add('Keine Seitenfehler (Roboter-Oberfläche)', !errs.length, errs.join(' | '));
    await page.context().close();
  });

  /* ======================= Roboter: Leiste „Bearbeiten“ im Querformat (M6) ======================= */
  await guard('R-Layout', async () => {
    for (const [w, h] of [[667, 320], [844, 340], [844, 390]]) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: w, height: h } });
      await page.evaluate(() => { const cd = LT.k4.code.codeOf(LT.progress.profile.k4 || (LT.progress.profile.k4 = { v: 1, skills: {} }), true); cd.hi = 35; LT.k4codeUI = () => LT.k4.codeUI.cur; });
      await page.evaluate(() => { LT.app.screen = null; LT.app.startGame('code-labor', { from: 'area' }); });
      await page.waitForSelector('.cl-map');
      await page.click('.cl-tile[data-id="3-1"]');
      await page.waitForSelector('.cl-play');
      for (const k of ['F', 'L', 'F', 'rep', 'F', 'F']) await page.click(`.cl-pc[data-kind="${k}"]`);
      const m = await page.evaluate(() => {
        const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        const bar = document.querySelector('.cl-edit'), panel = document.querySelector('.cl-panel');
        const btns = [...bar.querySelectorAll('button')].map((b) => { const r = R(b); return { w: Math.round(r.r - r.l), h: Math.round(r.b - r.t), in: r.l >= -1 && r.r <= innerWidth + 1 && r.t >= -1 && r.b <= innerHeight + 1 }; });
        const pr = R(panel), br = R(bar);
        return { hidden: bar.hidden, inPanel: br.l >= pr.l - 1 && br.r <= pr.r + 1, inView: br.l >= -1 && br.r <= innerWidth + 1 && br.b <= innerHeight + 1, btns, barH: Math.round(br.b - br.t), hs: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      add(`R-M6 Leiste „Bearbeiten“ ${w}×${h}: liegt im Programmfeld und im Bild, alle Knöpfe im Bild und ≥ 44 px hoch, kein seitliches Scrollen`, !m.hidden && m.inPanel && m.inView && m.btns.length >= 4 && m.btns.every((b) => b.in && b.h >= 44 && b.w >= 44) && m.hs, JSON.stringify(m));
      await page.context().close();
    }
  });

  /* ======================= Roboter in 3D: Anhalten stoppt wirklich (M5) – siehe tests/suites/code3d.js ======================= */

  /* ======================= Sammeln ======================= */
  await guard('Sammeln-Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const errs = [];
    page.on('pageerror', (e) => errs.push(String((e && e.message) || e)));
    const o = await page.evaluate(async () => {
      const S = LT.k4s, P = LT.progress, A = LT.app, o = {};
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const reset = () => { P.profile.k4 = { v: 1, skills: {} }; P.profile.stickers = []; S.msgs.length = 0; S.dayOverride = '2099-05-01'; S.testEnforce = true; S.allowOnce = false; P.setSetting('playShare', 'locker'); document.querySelectorAll('.overlay').forEach((x) => x.remove()); };
      const days = (rec) => { P.profile.k4.days = { '2099-05-01': { 'x.0': Object.assign({ l: 0, p: 0, n: 0, a: {}, kt: {} }, rec) } }; };
      const tickN = (n) => { for (let i = 0; i < n; i++) S.tick(); };
      const hintUp = () => !!document.querySelector('[data-test="k4s-hint"]');
      const start = async (id) => { A.screen = null; A.showHome(); await wait(150); A.startGame(id, { from: 'area' }); await wait(500); };

      // ---- H1/M1 (Sammeln) Kreativfenster: eine Marke kauft 15 Minuten, Wiedereinstieg ist frei, danach Marke oder ruhiger Hinweis
      reset();
      await start('ausmalen');
      const a1 = S.dayStats('2099-05-01');
      o.start = [!!LT.engine.current, a1.p, S.play.creativeLeft(), S.play.status().tokens];
      LT.engine.stop(); await wait(100);
      A.screen = null; A.showHome(); await wait(150);
      A.startGame('ausmalen', { from: 'area' }); await wait(500); // zweites Öffnen im selben Fenster
      o.reopen = [!!LT.engine.current, S.dayStats('2099-05-01').p, hintUp()];
      o.start[2] = S.play.creativeLeft();
      // bis eine Sekunde vor Ablauf des Fensters (die echte Uhr tickt mit, darum zählen wir nach, statt 899 anzunehmen); alles in einem Zug ohne Pause
      let before = null;
      for (let i = 0; i < 1500 && S.play.creativeLeft() > 1; i++) tickN(1);
      before = [S.play.creativeLeft(), hintUp()];
      tickN(1);
      o.before = before;
      await wait(100);
      const ov = document.querySelector('[data-test="k4s-hint"]');
      o.noToken = [hintUp(), ov ? ov.querySelector('h2').textContent : '', S.dayStats('2099-05-01').p, ov ? [...ov.querySelectorAll('button')].map((b) => b.textContent.trim()).join('|') : ''];
      document.querySelectorAll('.overlay').forEach((x) => x.remove());
      LT.engine.stop();
      // mit Marke: wird beim Ablauf des Fensters abgebucht (kein Hinweis)
      reset(); days({ l: 2 });
      await start('ausmalen');
      o.tok0 = [S.dayStats('2099-05-01').p, S.play.status().tokens];
      const p0 = S.dayStats('2099-05-01').p;
      for (let i = 0; i < 2000 && S.dayStats('2099-05-01').p === p0; i++) tickN(1);
      await wait(100);
      o.tok1 = [S.dayStats('2099-05-01').p, S.play.creativeLeft(), hintUp(), S.play.status().tokens, [...document.querySelectorAll('.toast')].map((t) => t.textContent).join('|')];
      LT.engine.stop();
      // Eltern: „Weiter malen“ verlängert, ohne Marke
      S.allowOnce = false; S.play.extend();
      o.extend = [S.play.creativeLeft() > 0, S.dayStats('2099-05-01').p];

      // ---- M1 (Sammeln) Tagespaket nach Zusammenführen zweier Geräte
      reset();
      const day = '2099-05-01';
      const defs = S.missions.define(day);
      P.profile.k4.ms = { [day]: { defs, p: {}, ok: { a: 1, b: 1, c: 1 }, rw: { a: 1, b: 1, c: 1 } } };
      S.missions.ensure(day);
      o.pack = [S.cards.pending().indexOf('m:' + day) >= 0, S.cnt('md'), P.profile.k4.ms[day].rw.all];
      S.missions.ensure(day);
      o.packOnce = [S.cards.pending().filter((x) => x === 'm:' + day).length, S.cnt('md')];

      // ---- N9 Mission A „Lernrunde“ und „Doppelrunde“ nie gemeinsam
      let rounds = 0, both = 0;
      for (let i = 0; i < 400; i++) {
        const d = new Date(Date.UTC(2099, 0, 1 + i)).toISOString().slice(0, 10);
        const df = S.missions.define(d);
        if (df[0].t === 'round') { rounds++; if (df.some((x) => x.t === 'rounds')) both++; }
      }
      o.n9 = [rounds, both, S.missions.describe({ t: 'round', n: 1 }).title];

      // ---- N7 Lernstreifen-Texte
      o.n7 = ['tage3', 'tage7', 'tage30'].map((id) => S.badges.byId(id).desc);
      // ---- N2 Abzeichen mit leerem Datum zählt als geschafft
      reset(); P.profile.k4.bd = { tage3: '' };
      o.n2 = [S.badges.has('tage3'), S.badges.count()];

      // ---- N3 Tauschen bei vollem Album: nichts wird abgebucht
      reset(); S.shine.add(60);
      const cat = LT.stickersFor().map((s) => s.id);
      P.profile.stickers = cat.slice();
      const bal = S.shine.balance();
      const tr = S.shine.trade();
      o.n3 = [S.shine.albumOpen(), S.shine.canTrade(), tr, S.shine.balance() === bal];
      P.profile.stickers = cat.slice(1);
      o.n3b = [S.shine.albumOpen(), S.shine.canTrade()];

      // ---- M4 (Hinweis) Rest bis zur nächsten Marke nach Eltern-Ausnahme: Zählung stimmt auch bei mehr Spielen als erlaubt
      reset(); days({ l: 0, p: 3 });
      o.left = [S.play.learnLeft()];
      days({ l: 5, p: 3 });
      o.left.push(S.play.learnLeft());
      reset(); days({ l: 0, p: 3 });
      const h = S.ui.playHint(LT.games.ausmalen, { go: () => {}, later: () => {} });
      o.leftText = h.textContent.replace(/\s+/g, ' ');
      h.remove();

      // ---- N1 (Hinweis) „Eltern: Trotzdem spielen“ gilt nur für diesen einen Start
      reset(); days({ l: 0, p: 3 });
      let during = null;
      const ask = LT.ui.askPassword; LT.ui.askPassword = () => Promise.resolve(true);
      const h2 = S.ui.playHint(LT.games.ausmalen, { go: () => { during = S.allowOnce; }, later: () => {} });
      h2.querySelector('[data-test="k4s-parent-allow"]').click(); await wait(200);
      LT.ui.askPassword = ask;
      o.once = [during, S.allowOnce];

      // ---- N4 „Lernrunde starten“ startet wirklich eine Lernrunde
      reset(); days({ l: 0, p: 3 });
      A.screen = null; A.showHome(); await wait(150);
      const h3 = S.ui.playHint(LT.games.ausmalen, { go: () => {}, later: () => {} });
      [...h3.querySelectorAll('button')].find((b) => /Lernrunde starten/.test(b.textContent)).click(); await wait(600);
      o.learn = [LT.engine.current && LT.engine.current.def && LT.engine.current.def.id, A.screen];
      LT.engine.stop(); A.screen = null; A.showHome();
      S.testEnforce = false; S.dayOverride = null;
      return o;
    });
    add('S-H1/M1 Kreativfenster: die Marke zum Start kauft 900 s (Start kostet 1 Marke, danach ≈ 900 s frei), erneutes Öffnen im Fenster kostet nichts und wird nicht abgewiesen', o.start[0] && o.start[1] === 1 && o.start[2] >= 890 && o.start[2] <= 900 && o.start[3] === 0 && o.reopen[0] && o.reopen[1] === 1 && !o.reopen[2], JSON.stringify([o.start, o.reopen]));
    add('S-H1 Fenster aufgebraucht, keine Marke: ruhiger Hinweis „Die Spielmarke ist aufgebraucht“ (Lernrunde / Später / Eltern: Weiter malen), nichts abgebucht, vor Ablauf kein Hinweis', o.before[0] === 1 && !o.before[1] && o.noToken[0] && /Die Spielmarke ist aufgebraucht/.test(o.noToken[1]) && o.noToken[2] === 1 && /Lernrunde starten/.test(o.noToken[3]) && /Später/.test(o.noToken[3]) && /Weiter malen/.test(o.noToken[3]), JSON.stringify([o.before, o.noToken]));
    add('S-H1 Fenster aufgebraucht, Marke da: die nächste Marke wird mit Hinweis „Eine weitere Spielmarke ist eingesetzt.“ abgebucht, ein neues Fenster beginnt, kein Hinweisfeld', o.tok0[0] === 1 && o.tok0[1] === 1 && o.tok1[0] === 2 && o.tok1[1] >= 890 && o.tok1[1] <= 900 && !o.tok1[2] && o.tok1[3] === 0 && /Spielmarke ist eingesetzt/.test(o.tok1[4]), JSON.stringify([o.tok0, o.tok1]));
    add('S-H1 Eltern „Weiter malen“ verlängert das Fenster ohne Marke (play.extend)', o.extend[0] && o.extend[1] === 2, JSON.stringify(o.extend));
    add('S-M1 Tagespaket: sind alle drei Missionen erfüllt (zwei Geräte zusammengeführt), wird das Kartenpaket „m:Tag“ genau einmal gutgeschrieben und der Zähler „volle Tage“ steigt um 1', o.pack[0] && o.pack[1] === 1 && o.pack[2] === 1 && o.packOnce[0] === 1 && o.packOnce[1] === 1, JSON.stringify([o.pack, o.packOnce]));
    add('S-N9 Mission A „Lernrunde“ (Titel „Lernrunde“) und die Wahl „Doppelrunde“ kommen an keinem von 400 Tagen zusammen', o.n9[0] > 5 && o.n9[1] === 0 && o.n9[2] === 'Lernrunde', JSON.stringify(o.n9));
    add('S-N7 Lernstreifen-Abzeichen erklären die Schonfrist („zwischen zwei Lerntagen darf ein Tag frei sein“)', o.n7.every((t) => /Lernstreifen von \d+ Lerntagen/.test(t) && /Tag frei sein/.test(t)), JSON.stringify(o.n7));
    add('S-N2 Abzeichen mit leerem Datum zählt als geschafft (nicht „noch nicht“)', o.n2[0] === true && o.n2[1] === 1, JSON.stringify(o.n2));
    add('S-N3 Tauschen bei komplettem Album: nichts zu tauschen, Glanzpunkte werden nicht abgebucht, Knopf aus; mit einem freien Platz wieder an', o.n3[0] === false && o.n3[1] === false && o.n3[2] === null && o.n3[3] === true && o.n3b[0] === true && o.n3b[1] === true, JSON.stringify([o.n3, o.n3b]));
    add('S-M4 „Noch N Lernrunden bis zur nächsten“ stimmt nach Eltern-Ausnahmen (3 Spiele, 0 Lernrunden → 6; 5 Lernrunden → 1) und steht im Hinweis', o.left[0] === 6 && o.left[1] === 1 && /Noch 6 Lernrunden bis zur nächsten/.test(o.leftText), JSON.stringify([o.left, o.leftText]));
    add('S-N1 „Eltern: Trotzdem spielen“ gilt genau für diesen einen Start: danach ist die Ausnahme wieder aus, auch wenn nichts gestartet wurde', o.once[0] === true && o.once[1] === false, JSON.stringify(o.once));
    add('S-N4 „Lernrunde starten“ startet wirklich eine Lernrunde (Kopfrechen-Dojo läuft), nicht nur die Startseite', o.learn[0] === 'kopfrechen-dojo', JSON.stringify(o.learn));
    add('Keine Seitenfehler (Sammeln)', !errs.length, errs.join(' | '));
    await page.context().close();
  });

  // M3 (Sammeln): Sticker-Zählung nach Stufenwechsel Klasse 4 → Klasse 1 (Sticker, die der kleinere Katalog nicht kennt, zählen nicht)
  await guard('Sammeln-Sticker', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const o = await page.evaluate(() => {
      const P = LT.progress;
      const k1 = new Set(LT.stickers.map((s) => s.id));
      const k4only = LT.stickersK4.map((s) => s.id).filter((id) => !k1.has(id)).slice(0, 10);
      P.profile.settings.stage = 'klasse1'; P.profile.k4 = undefined;
      P.profile.stars = 40; P.profile.bonusStickers = 0; P.profile.stickers = k4only.slice();
      P.syncStickers();
      const gained = P.profile.stickers.filter((id) => k1.has(id)).length;
      const next = P.starsToNextSticker();
      // Elternbereich zählt nur Sticker des Katalogs der Stufe
      P.profile.stickers = k4only.slice(0, 4).concat(LT.stickers.slice(0, 3).map((s) => s.id));
      LT.app.showParents('overview');
      const kpi = [...document.querySelectorAll('.p-kpi')].map((e) => e.textContent.replace(/\s+/g, ' ')).find((t) => /Sticker im Album/.test(t)) || '';
      return { only: k4only.length, gained, next, kpi };
    });
    add('S-M3 Von Klasse 4 zurück auf Klasse 1: zehn Sticker, die nur Klasse 4 kennt, füllen den kleinen Katalog nicht – bei 40 Sternen kommen die zehn zustehenden Sticker trotzdem dazu; der Elternbereich zeigt „3/56“ statt der Rohzahl 7', o.only === 10 && o.gained === 10 && /^3\/56\s*Sticker im Album$/.test(o.kpi.trim()), JSON.stringify(o));
    await page.context().close();
  });

  // M2/N5/N6 (Sammeln): Layout – Sternenleiste im Album, Tippflächen im Hinweis, Elterntabs
  await guard('Sammeln-Layout', async () => {
    const VIEWS = [[375, 667], [390, 844], [844, 390], [667, 320], [1024, 768]];
    const bad = [];
    for (const [w, h] of VIEWS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: w, height: h } });
      const r = await page.evaluate(async () => {
        const A = LT.app, S = LT.k4s, P = LT.progress, o = {};
        const wait = async (ms) => { await new Promise((r2) => setTimeout(r2, ms)); await window.__ruhe(); };
        P.profile.stars = 5; P.profile.stickers = LT.stickersFor().slice(0, 3).map((s) => s.id); P.profile.bonusStickers = 0;
        A.showAlbum(); await wait(300);
        const st = document.querySelector('.album-stars'), pr = document.querySelector('.album-progress');
        const R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
        const sr = st ? R(st) : null;
        o.album = st ? { compact: st.classList.contains('is-compact'), text: (st.querySelector('.album-star-n') || {}).textContent || '', n: document.querySelectorAll('.album-star').length, inView: sr.l >= -1 && sr.r <= innerWidth + 1, hs: document.documentElement.scrollWidth <= innerWidth + 1, h: Math.round(sr.b - sr.t), pr: pr ? R(pr).r <= innerWidth + 1 : null } : null;
        // Hinweis: alle Knöpfe ≥ 44 px und im Bild
        S.dayOverride = '2099-05-01'; P.profile.k4 = { v: 1, skills: {} };
        const ov = S.ui.playHint(LT.games.ausmalen, { go: () => {}, later: () => {} });
        await wait(700);
        o.btn = [...ov.querySelectorAll('button')].map((b) => { const q = R(b); return { t: b.textContent.trim().slice(0, 18), h: Math.round(q.b - q.t), w: Math.round(q.r - q.l), in: q.l >= -1 && q.r <= innerWidth + 1 && q.t >= -1 && q.b <= innerHeight + 1 }; });
        ov.remove(); S.dayOverride = null;
        // Elternbereich: Tableiste in einer Reihe, nicht über dem Inhalt festgeklebt
        A.showParents('klasse4'); await wait(300);
        const tabs = [...document.querySelectorAll('.parents .tabs .tab')];
        const tops = tabs.map((t) => Math.round(t.getBoundingClientRect().top));
        const bar = document.querySelector('.parents .tabs');
        o.tabs = { n: tabs.length, rows: new Set(tops).size, inView: tabs.every((t) => { const q = t.getBoundingClientRect(); return q.left >= -1 && q.right <= innerWidth + 1; }), h: tabs.map((t) => Math.round(t.getBoundingClientRect().height)), pos: bar ? getComputedStyle(bar).position : '', label: tabs.map((t) => t.textContent.trim()).join('|'), hs: document.documentElement.scrollWidth <= innerWidth + 1 };
        return o;
      });
      const v = `${w}×${h}`;
      if (!r.album || !r.album.compact || !/^⭐ \d+ \/ 24$/.test(r.album.text.trim()) || r.album.n !== 0 || !r.album.inView || !r.album.hs || r.album.h < 30) bad.push(v + ' Album ' + JSON.stringify(r.album));
      if (!r.btn.length || r.btn.some((b) => b.h < 44 || !b.in)) bad.push(v + ' Hinweis ' + JSON.stringify(r.btn));
      if (r.tabs.n < 5 || !r.tabs.inView || !r.tabs.hs || r.tabs.h.some((x) => x < 44) || !/Klasse 3\/4/.test(r.tabs.label)) bad.push(v + ' Tabs ' + JSON.stringify(r.tabs));
      if (h <= 500 && r.tabs.pos === 'sticky') bad.push(v + ' Tabs kleben');
      await page.context().close();
    }
    add('S-M2/N5/N6 Layout in fünf Größen: Album zeigt statt 24 Sternsymbolen eine ruhige Leiste „⭐ n / 24“ im Bild, Hinweis-Knöpfe ≥ 44 px, Elterntabs ≥ 44 px, im Bild, „Klasse 3/4“, niedrige Querformate ohne festklebende Tableiste', !bad.length, bad.slice(0, 3).join(' || '));
  });

  /* ======================= Malen ======================= */
  const SIDE = [[0.55, 0.15], [0.7, 0.3], [0.62, 0.5], [0.85, 0.62], [0.7, 0.85]];
  await guard('Malen-Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const o = await page.evaluate(() => {
      const RM = LT.k4.rm, o = {};
      // N3 Bereichstext bei einem einzigen Wert
      o.range = [RM.rangeText([3, 4, 9, 20, 50], 1), RM.rangeText([3, 6, 9, 20, 50], 1)];
      // N4 Umbruch des Aufgabentexts: nie innerhalb einer Klammer (Breiten durchprobieren, bis die Zeile umbrochen werden muss)
      const wraps = [];
      let two = 0;
      ['(12 + 8) · 3', '4 · (25 + 7) − 10', '(120 : 4) + 15 · 2', '1000 − (3 · 125)'].forEach((t) => {
        for (let w = 8; w <= 60; w += 2) { const r = RM.layoutLabel(t, w, 24); if (!r) continue; if (r.lines.length > 1) two++; wraps.push(r.lines.join(' / ')); }
      });
      o.wraps = [two, wraps.filter((l) => l.split(' / ').some((x) => (x.match(/\(/g) || []).length !== (x.match(/\)/g) || []).length))];
      // N2 Tipp beim Teilen durch 10 verrät das Ergebnis nicht
      const t = LT.k4.dojo.build('geteilt', 'div', { lv: 3, a: 120, b: 10 });
      o.tip = t.tip;
      return o;
    });
    add('M-N3 Bereichstext: bei einem einzigen Wert „genau 3“ statt „3 bis 3“', o.range[0] === 'genau 3' && o.range[1] === '3 bis 5', JSON.stringify(o.range));
    add('M-N4 Beschriftung der Flächen bricht nie innerhalb einer Klammer um (Beispiele mit Klammern, viele Breiten; mindestens einmal wird wirklich umbrochen)', o.wraps[0] > 0 && !o.wraps[1].length, JSON.stringify(o.wraps));
    add('M-N2 Tipp beim Teilen durch 10 fragt „Wie oft passt die 10 in die 120?“ und nennt das Ergebnis (12) nicht', /Wie oft passt die 10 in die 120\?/.test(o.tip) && !/\b12\b/.test(o.tip), o.tip);
    await page.context().close();
  });

  await guard('Malen-Atelier', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: { width: 844, height: 600 } });
    await page.evaluate(() => {
      window.__draw = 0;
      const P = CanvasRenderingContext2D.prototype;
      ['stroke', 'fill', 'arc', 'lineTo'].forEach((n) => { const f = P[n]; P[n] = function (...a) { window.__draw++; return f.apply(this, a); }; });
    });
    await page.evaluate(() => LT.test.start('spiegel-atelier'));
    await page.waitForSelector('.sa-card', { timeout: 8000 });
    await page.click('.sa-card[data-slot="0"]');
    await page.waitForSelector('.sa-canvas');
    await page.waitForTimeout(300);
    const strokeAt = async (pts) => {
      const r = await page.evaluate(() => { const b = document.querySelector('.sa-canvas').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
      const P = (f) => [r[0] + r[2] * f[0], r[1] + r[3] * f[1]];
      await page.mouse.move(...P(pts[0])); await page.mouse.down();
      for (const f of pts.slice(1)) await page.mouse.move(...P(f), { steps: 4 });
      await page.mouse.up();
    };
    // M3 Zurück ohne Neuzeichnen: Bild identisch zum Stand vor dem zweiten Strich
    await strokeAt(SIDE);
    const url1 = await page.evaluate(() => document.querySelector('.sa-canvas').toDataURL());
    await strokeAt([[0.2, 0.2], [0.35, 0.5], [0.3, 0.8]]);
    const url2 = await page.evaluate(() => document.querySelector('.sa-canvas').toDataURL());
    await page.evaluate(() => { window.__draw = 0; });
    await page.click('[data-act="undo"]');
    const undo = await page.evaluate(() => ({ url: document.querySelector('.sa-canvas').toDataURL(), draws: window.__draw }));
    add('M-M3 Zurück stellt das Bild aus dem gemerkten Stand wieder her: Pixel gleich dem Bild vor dem Strich, kein Neuzeichnen der Striche (0 Zeichenaufrufe)', url1 !== url2 && undo.url === url1 && undo.draws === 0, JSON.stringify([url1 === url2, undo.url === url1, undo.draws]));
    // Vor bringt es zurück
    await page.click('[data-act="redo"]');
    const redo = await page.evaluate(async ([a, b]) => {
      const ink = async (url) => { const im = new Image(); await new Promise((r) => { im.onload = r; im.src = url; }); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n; };
      const now = document.querySelector('.sa-canvas').toDataURL();
      return [await ink(now), await ink(b), await ink(a)];
    }, [url1, url2]);
    add('M-M3 Vor bringt den Strich zurück (Deckung wie vorher, höchstens 2 % Abweichung am Rand der Linie, deutlich mehr als nach dem Zurück)', Math.abs(redo[0] - redo[1]) <= redo[1] * 0.02 && redo[0] > redo[2] * 1.05, JSON.stringify(redo));

    // M3 Vorschauen: beim zweiten Besuch der Plätze nichts neu gezeichnet (Zwischenspeicher)
    await page.click('[data-act="slots"]');
    await page.waitForSelector('.sa-card');
    await page.waitForFunction(() => LT.k4.mal.at.thumbDraws >= 1, null, { timeout: 5000 });
    await page.waitForTimeout(400);
    const d1 = await page.evaluate(() => LT.k4.mal.at.thumbDraws);
    await page.click('.sa-card[data-slot="0"]');
    await page.waitForSelector('.sa-canvas');
    // Der Zwischenspeicher zeigt die Vorschau sofort (im selben Augenblick wie der Tipp), ohne leeres Bild und ohne Warteschlange
    const sync = await page.evaluate(() => {
      document.querySelector('[data-act="slots"]').click();
      const c = document.querySelector('.sa-card[data-slot="0"] canvas'); const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(c, 0, 0); const d = tg.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) n++;
      return n;
    });
    await page.waitForSelector('.sa-card');
    await page.waitForTimeout(500);
    const d2 = await page.evaluate(() => LT.k4.mal.at.thumbDraws);
    const ink = await page.evaluate(() => { const c = document.querySelector('.sa-card[data-slot="0"] canvas'); const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(c, 0, 0); const d = tg.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) n++; return n; });
    add('M-M3 Vorschauen der Plätze: werden nur gezeichnet, wenn sich ein Bild geändert hat (zweiter Besuch ohne Änderung: 0 neue Zeichnungen, Vorschau sofort da), und zeigen trotzdem die Striche', d1 >= 1 && d2 === d1 && ink > 100 && sync > 100, JSON.stringify([d1, d2, ink, sync]));

    // N1 Langer Strich: Fortsetzung bleibt eine Einheit (Regenbogen ohne Naht, ein Zurück nimmt den ganzen Zug)
    await page.click('.sa-card[data-slot="0"]');
    await page.waitForSelector('.sa-canvas');
    await page.click('.sa-tab[data-tab="brush"]').catch(() => {});
    await page.click('.sa-tool[data-tool="r"]').catch(() => {});
    const L = await page.evaluate(() => {
      const c = document.querySelector('.sa-canvas'), r = c.getBoundingClientRect();
      const ev = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: 9, isPrimary: true, pointerType: 'touch', clientX: r.left + r.width * x, clientY: r.top + r.height * y, bubbles: true, cancelable: true }));
      const A = LT.k4.mal.at, before = A.live(A.read(0)).length;
      ev('pointerdown', 0.1, 0.1);
      for (let i = 1; i <= 1500; i++) ev('pointermove', 0.1 + 0.8 * (i % 40) / 40 + 0.001 * i % 0.05, 0.1 + 0.8 * Math.floor(i / 40) / 40 + 0.01 * (i % 2));
      ev('pointerup', 0.5, 0.9);
      const slot = A.read(0), dec = A.decoded(slot), live = A.live(slot).length;
      const n = live - before;
      const tail = dec.slice(dec.length - n);
      const cont = tail.map((s) => !!s.cont);
      const seam = tail.slice(1).map((s, i) => Math.abs((s.arc[0] || 0) - (tail[i].arc[tail[i].arc.length - 1] || 0)));
      return { n, cont, seam, tool: tail[0] && tail[0].tool, before };
    });
    add(`M-N1 Langer Strich (Regenbogen): ${L.n} Teilstücke, jedes außer dem ersten gilt als Fortsetzung, der Farbverlauf läuft an den Nahtstellen ohne Sprung weiter (Abweichung ${L.seam.map((x) => x.toFixed(1)).join('/')})`, L.n >= 3 && L.cont[0] === false && L.cont.slice(1).every(Boolean) && L.seam.every((x) => x < 5), JSON.stringify(L));
    await page.click('[data-act="undo"]');
    const afterUndo = await page.evaluate(() => LT.k4.mal.at.live(LT.k4.mal.at.read(0)).length);
    await page.click('[data-act="redo"]');
    const afterRedo = await page.evaluate(() => LT.k4.mal.at.live(LT.k4.mal.at.read(0)).length);
    add('M-N1 Ein Zurück nimmt den ganzen langen Zug zurück (alle Teilstücke), Vor holt ihn komplett wieder', afterUndo === L.before && afterRedo === L.before + L.n, JSON.stringify([L.before, afterUndo, afterRedo, L.n]));

    // N6 Zoom-Gesten im ganzen Atelier verhindert, nicht nur auf der Zeichenfläche
    const gest = await page.evaluate(() => { const t = document.querySelector('.sa-panel') || document.querySelector('.sa-edit'); const g = new Event('gesturestart', { cancelable: true, bubbles: true }); t.dispatchEvent(g); return [g.defaultPrevented, getComputedStyle(document.querySelector('.stage')).touchAction]; });
    add('M-N6 Zwei-Finger-Zoom (gesturestart) wird im ganzen Atelier verhindert (auch auf der Werkzeugleiste), touch-action der Bühne erlaubt nur Wischen', gest[0] === true && /pan-x/.test(gest[1]) && /pan-y/.test(gest[1]), JSON.stringify(gest));
    await page.context().close();
  });

  // M2 (Malen): Zeichenfläche im Hochformat (iPad) groß – Werkzeugleiste als Reiter statt Seitenspalte
  await guard('Malen-Layout', async () => {
    const sizes = {};
    for (const [w, h] of [[768, 1024], [810, 1080], [1024, 768]]) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: { width: w, height: h } });
      await page.evaluate(() => LT.test.start('spiegel-atelier'));
      await page.waitForSelector('.sa-card');
      await page.click('.sa-card[data-slot="0"]');
      await page.waitForSelector('.sa-canvas');
      await page.waitForTimeout(400);
      await page.evaluate(() => window.__ruhe());
      sizes[w + 'x' + h] = await page.evaluate(() => { const c = document.querySelector('.sa-canvas').getBoundingClientRect(); const tabs = !!document.querySelector('.sa-tab'); return { w: Math.round(c.width), h: Math.round(c.height), tabs, hs: document.documentElement.scrollWidth <= innerWidth + 1, bottom: Math.round(c.bottom), vh: innerHeight }; });
      await page.context().close();
    }
    const a = sizes['768x1024'], b = sizes['810x1080'];
    add(`M-M2 Hochformat-iPad: Zeichenfläche ≥ 480 px breit (768×1024: ${a.w}, 810×1080: ${b.w}; vorher 316 px), Reiter statt Seitenspalte, nichts über den Rand`, a.w >= 480 && b.w >= 500 && a.tabs && b.tabs && a.hs && b.hs && a.bottom <= a.vh && b.bottom <= b.vh, JSON.stringify(sizes));
  });

  return out;
};
