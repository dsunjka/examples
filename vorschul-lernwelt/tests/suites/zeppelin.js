/* ==========================================================================
   Klasse 4 – Zahlen-Zeppelin (js/games/klasse4/zeppelin-tasks.js, zeppelin.js, css/k4-zeppelin.css).
   Teil der Suite „klasse4“ (Job „zeppelin“): node tests/smoke.js --suite=klasse4 --job=zeppelin

   - Anmeldung (Bereich, Stufe, Lernstufen-Filter, Art, Fertigkeiten im gemeinsamen Verzeichnis, Elterntext, Stufentexte)
   - Eigenschaftstests (tests/lib/zeppelin-props.js, auch tests/lint-zeppelin.js): je Fertigkeit und Stufe 140 Aufgaben (8 × 140 = 1120 je Fertigkeit):
     Lint, genau eine richtige Antwort, unabhängiger Löser = Lösung, Wiederaufbau, falsche Antworten werden abgelehnt, Schwierigkeit steigt (Spearman ≥ 0,75),
     Zahlwörter: Rundreise K.words ⇔ strenge Leseprüfung (20 000 + 1 200 Zahlen), von Hand geprüfte Beispiele, Falschschreibungen
   - Zahlenstrahl: Teilstriche mit ≥ 24 px Abstand, Ziel genau auf einem Teilstrich, Toleranz (Einrasten) kleiner als der Abstand zur nächsten Beschriftung
   - Spielen durch Antippen (Zahlenblock, Auswahl, Strahl, Ordnen, Vergleichen, Karten): richtig, falsch mit Tipp, Lösung + „Weiter“, Fehler fließen ins Können,
     Wiederholung von gestern, Strahl: Marke setzen/ziehen/nachstellen, Runde bis zum Ende, Zeitlimit (Gnadenfrist, Aufgabenspiel läuft bis zum Rundenende)
   - Layout in sieben Größen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen, Teilstriche/Beschriftungen
   - Quelltext: kein Hover-Selektor, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen (ae/oe/ue) in Texten, Einbindung in index.html
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open, seedScript } = require('./profiles-lib');
const props = require('../lib/zeppelin-props');

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

/** Läuft im Browser: erzwingt Aufgaben einer Art (und Stufe); wählt unter mehreren die mit dem längsten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const Z = LT.k4.zep, g = Z.__gen || (Z.__gen = Z.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__zt = null;
  Z.gen = (id, lv) => {
    if (!f) { const t = g(id, lv); window.__zt = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      const sc = JSON.stringify([t.q, t.opts, t.items, t.cmp, t.chips, t.seq, t.tab]).length;
      if (sc > score) { best = t; score = sc; }
    }
    window.__zt = best || g(f.skill, f.lv);
    return window.__zt;
  };
}

/** Teile (damit die Läufe parallel laufen): 'logik' (Quelltext, Anmeldung, Eigenschaftstests), 'spielen' (Durchspielen, Strahl, Wiederholung, Runde, Zeitlimit), 'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function zeppelin(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Zahlen-Zeppelin: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-zeppelin.css', 'js/games/klasse4/zeppelin.js', 'js/games/klasse4/zeppelin-tasks.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|kleiner als|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Maerz|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf|dreissig|Dreissig)\b/);
      if (m && m[1] !== 'kleiner als') bad.push(f + ' Umschreibung „' + m[1] + '“');
    }
    const idx = read('index.html');
    const a = idx.indexOf('js/games/klasse4/zeppelin-tasks.js'), b = idx.indexOf('js/games/klasse4/zeppelin.js'), k = idx.indexOf('js/games/klasse4/_k4.js');
    if (!(k > 0 && a > k && b > a)) bad.push('index.html: Reihenfolge _k4 → Aufgaben → Oberfläche');
    if (!/<script charset="utf-8" src="js\/games\/klasse4\/zeppelin-tasks\.js">/.test(idx) || !/<script charset="utf-8" src="js\/games\/klasse4\/zeppelin\.js">/.test(idx)) bad.push('index.html: charset');
    if (!/<link rel="stylesheet" href="css\/k4-zeppelin\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), in index.html eingebunden (Reihenfolge, charset)', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const g = LT.games['zahlen-zeppelin'], K = LT.k4, Z = K.zep, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length], title: g.title } : null;
      o.shown4 = LT.gameShown('zahlen-zeppelin'); o.shown1 = LT.gameShown('zahlen-zeppelin', 'klasse1');
      o.area = LT.shownGamesOfArea('mathe4').map((x) => x.id);
      o.info = Z.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.dojoInfo = K.skillInfo('mal') && K.skillInfo('mal').title;
      o.lintSkill = Z.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Mathe-Arena, Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, fünf Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'mathe4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true
        && d.skillKeys.join() === 'strahl,wort,ordnen,folge,tafel' && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && R.shown4 && !R.shown1 && R.area.includes('zahlen-zeppelin') && R.area.includes('kopfrechen-dojo'),
      JSON.stringify(R));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol für Elternbereich, Missionen, Sammelkarten) und in der Lernrunden-Auswahl; Dojo-Fertigkeiten unverändert',
      R.info.every((x) => x[1] && x[2]) && R.learn.includes('strahl') && R.learn.includes('mal') && R.dojoInfo && R.lintSkill.length === 0, JSON.stringify([R.info, R.learn, R.lintSkill]));
    const P = await page.evaluate(`(${props})(140)`);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 1000);
    add(`Eigenschaftstests: je Fertigkeit ≥ 1000 Aufgaben (${JSON.stringify(P.total)}), Lint, genau eine richtige Antwort, unabhängiger Löser stimmt, Wiederaufbau, falsche Antworten abgelehnt, Wortauswahl eindeutig`, lowN.length === 0 && P.bad.length === 0, P.bad.slice(0, 5).join(' | ') + JSON.stringify(lowN));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 3);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 3): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add(`Zahlwörter: ${P.roundTrips} Rundreisen K.words ⇔ strenge Leseprüfung, 30 von Hand geprüfte Beispiele, typische Falschschreibungen (Leerzeichen, fehlendes „und“, Zehner/Einer vertauscht, sechszehn/siebenzig …) gelten nicht als richtig`, P.vec.length === 0 && P.roundTrips > 20000, P.vec.slice(0, 5).join(' | '));
    add('Vielfalt: je Stufe mindestens 15 verschiedene Aufgaben (Zahlenstrahl-Ausschnitte, Zahlwörter, Zahlenfolgen, Tafeln)', !P.bad.some((b) => /verschiedene/.test(b)), P.bad.filter((b) => /verschiedene/.test(b)).join(' | '));
    // Zahlenstrahl: Teilstriche, Ziel auf einem Teilstrich, Toleranz kleiner als der Abstand zur nächsten Beschriftung
    const S = await page.evaluate(() => {
      const Z = LT.k4.zep, bad = [], N = Z.SC_N; let cnt = 0;
      for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < 300; i++) {
        const t = Z.gen('strahl', lv); cnt++;
        const [lo, step, lab] = t.sc;
        if (t.ti < 1 || t.ti > N - 1) bad.push(lv + ' Ziel am Rand ' + t.ti);
        if (lo + step * t.ti !== (t.k === 'pos' ? t.a : t.a)) bad.push(lv + ' Ziel nicht auf dem Teilstrich ' + JSON.stringify(t.sc) + ' ' + t.ti + ' ' + t.a);
        if (!(lab >= 2 && lab <= 5) || N % lab !== 0 && lab !== 3) bad.push(lv + ' Beschriftungsabstand ' + lab);
        // Das Einrasten nimmt nur ± ½ Schritt (0,5 Teilstriche) auf den Teilstrich: kleiner als der Abstand zur nächsten Beschriftung (≥ 2 Schritte)
        if (!(0.5 < lab)) bad.push(lv + ' Toleranz ≥ Beschriftungsabstand');
        if (t.k === 'rc' && t.opts.some((o) => (o - lo) % step !== 0 || o < lo || o > lo + step * N)) bad.push(lv + ' Auswahl nicht auf dem Strahl');
        if (t.k !== 'pos' && t.ti % lab === 0) bad.push(lv + ' Pfeil liegt auf einer Beschriftung (Ablesen wäre geschenkt)');
      }
      return { bad: bad.slice(0, 5), cnt };
    });
    add(`Zahlenstrahl (${S.cnt} Aufgaben): 10 Teilstriche, Ziel liegt auf einem Teilstrich (nie am Rand), Toleranz (Einrasten auf ± ½ Teilstrich) kleiner als der Abstand zur nächsten Beschriftung, Auswahl liegt auf dem Strahl`, S.bad.length === 0, JSON.stringify(S.bad));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f, view) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zahlen-zeppelin'); });
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'strahl');
    await page.waitForSelector('.zp-q');
    await page.waitForTimeout(250);
  };
  /** Richtige oder falsche Antwort durch Antippen der Oberfläche geben. */
  const ANSWER = (page, right, which) => page.evaluate(async ([rightAns, w]) => {
    const t = window.__zt, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const down = (n, x, y) => { const o = { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }; n.dispatchEvent(new PointerEvent('pointerdown', o)); n.dispatchEvent(new PointerEvent('pointerup', o)); }; // ein Tippen: Marke wird beim Loslassen gesetzt
    const nums = (vals) => { vals.forEach((v) => { String(v).split('').forEach((c) => click($('.k4-key[data-key="' + c + '"]'))); click($('.k4-ok')); }); };
    if (t.ui === 'pad') {
      const a = Array.isArray(t.a) ? t.a.slice() : [t.a];
      if (!rightAns) a[a.length - 1] = a[a.length - 1] + 1 + (w || 0);
      nums(a);
    } else if (t.ui === 'choice') {
      const o = rightAns ? t.a : t.opts.filter((x) => x !== t.a && !$$('.zp-opt.is-out').some((b) => b.dataset.opt === String(x)))[0];
      click($('.zp-opt[data-opt="' + String(o).replace(/"/g, '\\"') + '"]'));
    } else if (t.ui === 'line') {
      const idx = rightAns ? t.ti : (t.ti >= 5 ? t.ti - 2 - (w || 0) : t.ti + 2 + (w || 0));
      const tk = $('.zp-tick[data-i="' + idx + '"]').getBoundingClientRect(), line = $('.zp-line').getBoundingClientRect();
      down($('.zp-line'), tk.left + tk.width / 2, line.top + line.height / 2);
      await wait(30);
      click($('[data-act="done"]'));
    } else if (t.ui === 'sort') {
      const order = rightAns ? t.a : t.a.slice().reverse();
      $$('.zp-slot.is-filled').forEach(click);
      order.forEach((v) => click($('.zp-tile[data-v="' + v + '"]')));
      await wait(30);
      click($('[data-act="done"]'));
    } else if (t.ui === 'cmp') {
      const s = rightAns ? t.a : ['<', '=', '>'].filter((x) => x !== t.a && !$('.zp-sign[data-sign="' + x + '"]').disabled)[0];
      click($('.zp-sign[data-sign="' + s + '"]'));
    } else if (t.ui === 'chips') {
      $$('.zp-chip.is-on').forEach(click);
      const set = rightAns ? t.a : t.a.slice(1);
      set.forEach((c) => click($('.zp-chip[data-chip="' + c.replace(/"/g, '\\"') + '"]')));
      await wait(30);
      click($('[data-act="done"]'));
    }
    return t.ui;
  }, [right, which]);
  const KINDS = [['strahl', 'pos', 4], ['strahl', 'rc', 3], ['strahl', 'rk', 6], ['wort', 'z', 5], ['wort', 'w', 6], ['ordnen', 's', 5], ['ordnen', 'c', 6], ['folge', 'n2', 7], ['folge', 'f2', 7],
    ['folge', 'v', 5], ['tafel', 'lese', 3], ['tafel', 'chips', 5], ['tafel', 'buend', 4], ['tafel', 'anz', 6]];
  if (only('spielen')) await guard('Spielen', async () => {
    const bad = [], seen = {};
    for (const [skill, kind, lv] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      try {
        // Aufgabe 1: gleich richtig
        await START(page, { skill, kind, lv });
        const t1 = await page.evaluate(() => ({ ui: window.__zt.ui, k: window.__zt.k, tip: window.__zt.tip, q: window.__zt.q }));
        seen[skill + '/' + kind] = t1.ui;
        if (t1.k !== kind) bad.push(skill + kind + ' erzwungene Art ' + t1.k);
        await ANSWER(page, true);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 6000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(skill + kind + ' richtig: ' + JSON.stringify(r1));
        // Aufgabe 2: falsch → Tipp (verrät die Lösung nicht), nochmal falsch → Lösung + Weiter, Fehler gemerkt
        await page.waitForFunction(() => document.querySelector('.zp-q') && !document.querySelector('.k4-fb.is-ok'), null, { timeout: 6000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__zt.tip, a: window.__zt.a, q: window.__zt.q, ui: window.__zt.ui }));
        await ANSWER(page, false, 0);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/So geht/.test(tip) || !tip.includes(t2.tip.slice(0, 20))) bad.push(skill + kind + ' Tipp fehlt/abweichend: ' + tip.slice(0, 60));
        if (await page.$('.k4-next')) bad.push(skill + kind + ' „Weiter“ schon nach dem ersten Fehler');
        await page.waitForTimeout(200);
        await ANSWER(page, false, 1);
        await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
        const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next') }));
        if (!/Lösung/.test(miss.fb) || !miss.next) bad.push(skill + kind + ' Lösung/Weiter fehlt: ' + miss.fb.slice(0, 60));
        if (t2.ui === 'pad' && !Array.isArray(t2.a) && !miss.fb.replace(/\./g, '').includes(String(t2.a))) bad.push(skill + kind + ' Lösung nicht im Text ' + miss.fb.slice(0, 80));
        if (t2.ui === 'line' && !(await page.$('.zp-mark.is-solution'))) bad.push(skill + kind + ' Strahl: Lösungsmarke fehlt');
        await page.click('.k4-next');
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 6000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(skill + kind + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(skill + kind + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Durchspielen je Art (' + KINDS.length + ' Arten: Strahl setzen/ablesen, Zahlwort wählen/tippen, Ordnen, Vergleichen, Folgen, Tafel lesen/Karten/Bündeln/Anzahl): richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“; nochmal falsch → Lösung + „Weiter“; Fehler ist je Fertigkeit gezählt und für morgen vorgemerkt',
      bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  if (only('spielen')) await guard('Strahl', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 768, height: 1024 } });
    await START(page, { skill: 'strahl', kind: 'pos', lv: 6 });
    const bad = [];
    const st = () => page.evaluate(() => { const m = document.querySelector('.zp-mark'), r = document.querySelector('.zp-line'); return { hidden: m.hidden, left: m.style.left, now: r.getAttribute('aria-valuenow'), go: document.querySelector('[data-act="done"]').disabled }; });
    const s0 = await st();
    if (!s0.hidden || !s0.go) bad.push('Marke steht schon vor dem ersten Antippen / „Hier!“ aktiv ' + JSON.stringify(s0));
    const geom = await page.evaluate(() => { const l = document.querySelector('.zp-track').getBoundingClientRect(), r = document.querySelector('.zp-line').getBoundingClientRect(); return { x: l.left, w: l.width, top: r.top, h: r.height }; });
    if (geom.h < 80) bad.push('Berührfläche zu niedrig ' + geom.h);
    // Antippen irgendwo: rastet auf den nächsten Teilstrich ein (Teilstrich 3 bei ±0,4 Schritt daneben)
    await page.mouse.click(geom.x + geom.w * 0.3 + geom.w * 0.04, geom.top + geom.h / 2);
    let s1 = await st();
    if (s1.hidden || s1.left !== '30%' || s1.go) bad.push('Tippen setzt nicht auf Teilstrich 3 ' + JSON.stringify(s1));
    await page.click('.zp-nudge[data-dir="1"]');
    let s2 = await st();
    if (s2.left !== '40%') bad.push('▶ rückt nicht um einen Teilstrich ' + JSON.stringify(s2));
    await page.click('.zp-nudge[data-dir="-1"]'); await page.click('.zp-nudge[data-dir="-1"]');
    const s3 = await st();
    if (s3.left !== '20%') bad.push('◀ rückt nicht zurück ' + JSON.stringify(s3));
    // Ziehen
    await page.mouse.move(geom.x + geom.w * 0.2, geom.top + geom.h / 2);
    await page.mouse.down();
    await page.mouse.move(geom.x + geom.w * 0.55, geom.top + geom.h / 2, { steps: 5 });
    await page.mouse.move(geom.x + geom.w * 0.8 + 3, geom.top + geom.h / 2, { steps: 5 });
    await page.mouse.up();
    const s4 = await st();
    if (s4.left !== '80%') bad.push('Ziehen endet nicht auf Teilstrich 8 ' + JSON.stringify(s4));
    // über den Rand hinaus: bleibt am Rand
    await page.mouse.click(geom.x + geom.w + 30, geom.top + geom.h / 2);
    const s5 = await st();
    if (s5.left !== '100%') bad.push('Antippen hinter dem Ende rastet nicht am Ende ein ' + JSON.stringify(s5));
    // Zahlen der Marke: Wert aus aria-valuenow ist ein Teilstrichwert
    const v = await page.evaluate(() => { const t = window.__zt; return { now: Number(document.querySelector('.zp-line').getAttribute('aria-valuenow')), max: t.sc[0] + t.sc[1] * 10 }; });
    if (v.now !== v.max) bad.push('Wert am Ende ' + JSON.stringify(v));
    // der Wert der Marke wird nicht live angezeigt (sonst wäre das Setzen geschenkt)
    const live = await page.evaluate(() => /\d/.test(document.querySelector('.zp-mark').textContent));
    if (live) bad.push('Marke zeigt den Wert');
    add('Zahlenstrahl bedienen: Marke steht erst nach dem ersten Antippen, „Hier!“ erst dann aktiv; Antippen rastet auf den nächsten Teilstrich (± ½ Schritt), ◀ ▶ stellen genau, Ziehen, Antippen hinter dem Ende, Marke zeigt keinen Wert, Berührfläche ≥ 80 px hoch',
      bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  /* Prüfbefunde: Wischen zum Scrollen darf die Marke nicht umstellen (echte Touch-Ereignisse über das Entwicklerprotokoll); Doppeltippen nach einem Fehler trifft keine andere Antwort */
  if (only('spielen')) await guard('Strahl-Wischen', async () => {
    const ctx = await env.newContext({ viewport: { width: 667, height: 320 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    env.watch(page);
    await page.addInitScript(seedScript, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    await page.goto(env.url('/index.html?test&unlock=real'));
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
    await START(page, { skill: 'strahl', kind: 'pos', lv: 8 });
    const cdp = await ctx.newCDPSession(page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
    const geo = () => page.evaluate(() => { const t = document.querySelector('.zp-track').getBoundingClientRect(), l = document.querySelector('.zp-line').getBoundingClientRect(); return { x: t.left, w: t.width, y: l.top + l.height / 2 }; });
    const mk = () => page.evaluate(() => { const m = document.querySelector('.zp-mark'); return m.hidden ? null : Math.round(parseFloat(m.style.left) / 10); });
    const bad = [];
    let g = await geo();
    // senkrecht über den Strahl wischen (Scrollen der Bühne): die Marke darf nicht gesetzt werden
    await touch('touchStart', [[g.x + g.w * 0.9, g.y]]);
    for (let k = 1; k <= 10; k++) await touch('touchMove', [[g.x + g.w * 0.9, g.y - k * 12]]);
    await touch('touchEnd', []);
    await page.waitForTimeout(300);
    const afterSwipe = await mk();
    if (afterSwipe !== null) bad.push('Senkrechtes Wischen über den Strahl setzt die Marke auf Teilstrich ' + afterSwipe);
    g = await geo();
    // kurzes Tippen setzt die Marke auf den Teilstrich unter dem Finger
    await touch('touchStart', [[g.x + g.w * 0.3, g.y]]); await touch('touchEnd', []);
    await page.waitForTimeout(150);
    const afterTap = await mk();
    if (afterTap !== 3) bad.push('Tippen setzt nicht auf Teilstrich 3: ' + afterTap);
    // waagerecht ziehen: die Marke folgt dem Finger
    g = await geo();
    await touch('touchStart', [[g.x + g.w * 0.3, g.y]]);
    for (let k = 1; k <= 8; k++) await touch('touchMove', [[g.x + g.w * (0.3 + k * 0.05), g.y]]);
    await touch('touchEnd', []);
    await page.waitForTimeout(150);
    const afterDrag = await mk();
    if (afterDrag !== 7) bad.push('Ziehen endet nicht auf Teilstrich 7: ' + afterDrag);
    // senkrechtes Wischen NACH dem Setzen lässt die Marke stehen
    g = await geo();
    await touch('touchStart', [[g.x + g.w * 0.1, g.y]]);
    for (let k = 1; k <= 10; k++) await touch('touchMove', [[g.x + g.w * 0.1, g.y + k * 8]]);
    await touch('touchEnd', []);
    await page.waitForTimeout(250);
    const afterSwipe2 = await mk();
    if (afterSwipe2 !== 7) bad.push('Wischen nach dem Setzen verstellt die Marke: ' + afterSwipe2);
    add('Zahlenstrahl auf dem Handy (echte Touch-Ereignisse, 667×320): senkrechtes Wischen zum Scrollen setzt/verstellt die Marke nicht, kurzes Tippen setzt sie, waagerechtes Ziehen bewegt sie',
      bad.length === 0, bad.join(' | '));
    await ctx.close();
  });

  if (only('spielen')) await guard('Doppeltippen', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 844 } });
    await START(page, { skill: 'wort', kind: 'z', lv: 5 });
    await page.evaluate(() => { LT.config.speed = 1; }); // echte Zeiten: die Eingabesperre nach dem Tipp ist eine Zeitspanne
    const bad = [];
    // erste falsche Antwort → Tipp erscheint; ein sofortiger zweiter Tipp (Doppeltippen, Layoutsprung) auf eine andere Antwort wird ignoriert
    const r = await page.evaluate(async () => {
      const t = window.__zt, wait = (ms) => new Promise((x) => setTimeout(x, ms));
      const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const opts = [...document.querySelectorAll('.zp-opt')];
      const wrong = opts.filter((b) => b.dataset.opt !== String(t.a));
      const right = opts.find((b) => b.dataset.opt === String(t.a));
      click(wrong[0]);
      const t0 = Date.now();
      while (!document.querySelector('.k4-fb.is-tip') && Date.now() - t0 < 4000) await wait(10);
      const tipThere = !!document.querySelector('.k4-fb.is-tip');
      click(right); // sofort danach
      await wait(150);
      const fb1 = document.querySelector('.k4-fb').className;
      await wait(700); // nach der Sperre geht die Antwort wieder
      click(right);
      await wait(300);
      return { tipThere, fb1, fb2: document.querySelector('.k4-fb').className };
    });
    if (!r.tipThere) bad.push('kein Tipp nach dem ersten Fehler');
    if (/is-ok|is-miss/.test(r.fb1)) bad.push('Zweiter Tipp direkt nach dem Tipp wurde gewertet: ' + r.fb1);
    if (!/is-ok/.test(r.fb2)) bad.push('Nach der kurzen Sperre lässt sich die richtige Antwort nicht geben: ' + r.fb2);
    add('Doppeltippen nach einem Fehler: der Tipp verschiebt die Antworten, ein sofortiger zweiter Tipp wird ignoriert (500 ms Sperre), danach geht es normal weiter',
      bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    // Fehlaufgabe von gestern: kommt zuerst wieder, mit Hinweis
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const Z = LT.k4.zep, t = Z.gen('folge', 3);
      const sk = LT.progress.profile.k4.skills;
      sk.folge = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 3 };
      window.__rt = t;
    });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zahlen-zeppelin'); });
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="folge"]');
    await page.waitForSelector('.zp-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.zp-q').textContent, want: window.__rt.q }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“)', r.review && r.q === r.want, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zahlen-zeppelin'); });
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'), small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: fünf Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 5 && pick.mix && pick.small >= 44 && pick.names.join() === 'Zahlenstrahl,Zahlwörter,Ordnen und vergleichen,Nachbarn und Folgen,Stellenwerttafel', JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.zp-q');
    const pos = [];
    for (let i = 0; i < 60; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.zp-leg') || {}).textContent || '', left: (document.querySelector('.zp-ship') || { style: {} }).style.left }));
      if (s.st.ended) break;
      if (s.leg) pos.push(s.leg + '@' + s.left);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('zahlen-zeppelin'), items: Object.keys((LT.progress.profile.items || {})['zahlen-zeppelin'] || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    const legs = Array.from(new Set(pos.map((x) => x.split('@')[0])));
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Aufgaben, Luftschiff zählt die Etappen (1 bis 8 von 8), Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.length >= 6 && end.items.length >= 1 && end.items.every((k) => ['strahl', 'wort', 'ordnen', 'folge', 'tafel'].includes(k)) && end.skills.every((k) => ['strahl', 'wort', 'ordnen', 'folge', 'tafel'].includes(k)), JSON.stringify([legs, end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('zahlen-zeppelin', { from: 'area' }); });
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.zp-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.zp-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame('zahlen-zeppelin', { from: 'area' }); });
    await page.waitForSelector('.k4-mix');
    for (let i = 0; i < 80; i++) {
      const st = await page.evaluate(() => LT.test.state());
      if (st.ended) break;
      if (st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; LT.progress.save(true); });
    await page.click('.round-again');
    await page.waitForSelector('.limit-screen', { timeout: 5000 }).catch(() => {});
    const lim = await page.evaluate(() => ({ limit: !!document.querySelector('.limit-screen'), game: LT.engine.current && LT.engine.current.id, screen: LT.app.screen }));
    add('Zeitlimit: „Nochmal“ nach Ende der Zeit führt zum Limit-Bildschirm (keine neue Runde)', lim.limit && !lim.game && lim.screen === 'limit', JSON.stringify(lim));
    await page.context().close();
  });

  /* ======================= Layout in sieben Größen ======================= */
  const LIB = `
    const W = innerWidth, H = innerHeight, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const R = (n) => n.getBoundingClientRect();
    const bad = [];
    const chk = (c, m) => { if (!c) bad.push(m); };
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => [...document.querySelectorAll(sel)];
    const box = (n) => { const r = R(n); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); };
    const inV = (r) => r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1;
    const floHit = (n) => { const m = LT.ui.mascot && LT.ui.mascot(); if (!m || !n) return false; const mr = R(m), fr = { left: mr.left + mr.width * 0.08, right: mr.right - mr.width * 0.12, top: mr.top + mr.height * 0.04, bottom: mr.bottom }, r = R(n); return Math.min(r.right, fr.right) - Math.max(r.left, fr.left) > 2 && Math.min(r.bottom, fr.bottom, H) - Math.max(r.top, fr.top) > 2; };
    const noHScroll = (label) => chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1, label + ' scrollt seitlich ' + document.documentElement.scrollWidth);
    const infinite = (root, label) => { if (!root) return; const b2 = [...root.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' && c.animationIterationCount.split(',').indexOf('infinite') >= 0; }); chk(!b2.length, label + ' endlose Animation: ' + b2.slice(0, 2).map((e) => e.className)); };
    const stage = () => $('.stage');
    /* Bedienelement: groß genug und bei ganz oben oder ganz unten gescrollter Bühne vollständig im Bild und nicht unter Flo (wie es das Kind beim Scrollen erreicht) */
    const reachable = (n, label) => {
      if (!n) { bad.push(label + ' fehlt'); return; }
      chk(n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5, label + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight);
      const st = stage(); let okPos = false, last = '';
      const sb = R(st);
      for (const y of [0, st.scrollHeight, -1]) {
        if (y < 0) { st.scrollTop = 0; const r0 = R(n); st.scrollTop = Math.max(0, Math.round(r0.top + r0.height / 2 - (sb.top + sb.height / 2))); } else st.scrollTop = y; // −1: die Mitte der Bühne (so weit scrollt das Kind)
        const r = R(n); if (inV(r) && r.top >= sb.top - 1 && r.bottom <= sb.bottom + 1 && !floHit(n)) { okPos = true; break; } last = (inV(r) ? 'unter Flo oder aus der Bühne ' : 'nicht im Bild ') + box(n);
      }
      st.scrollTop = 0;
      chk(okPos, label + ' ' + last);
    };
    const part = (sel, label) => { $$(sel).forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' ' + i); }); };
    const inBox = (sel, label) => $$(sel).forEach((n, i) => chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + i + ' Text ragt heraus ' + n.scrollWidth + '>' + n.clientWidth));
    const check = async (label) => {
      stage().scrollTop = 0; await wait(60);
      const q = $('.zp-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.zp-opt, .zp-sign, .zp-chip, .zp-tile, .zp-slot, .zp-go, .zp-nudge, .k4-key, .k4-ok, .k4-field, .k4-next', label);
      inBox('.zp-opt, .zp-chip, .zp-tile, .zp-slot, .zp-term, .zp-sign, .zp-tcell, .k4-field', label);
      noHScroll(label); infinite($('.zp-wrap'), label);
      const line = $('.zp-line');
      if (line) {
        const ticks = $$('.zp-tick').map((t) => R(t).left + R(t).width / 2), labs = $$('.zp-lab').filter((l) => !l.hidden).map(R).sort((x, y) => x.left - y.left);
        chk(ticks.length === 11, label + ': Teilstriche ' + ticks.length);
        const gap = Math.min(...ticks.slice(1).map((x, i) => x - ticks[i]));
        const need = line.classList.contains('is-pos') ? 24 : 12; // zum Setzen ≥ 24 px; beim reinen Ablesen (kleinstes Querformat mit Zahlenblock) genügen 12 px
        chk(gap >= need, label + ': Teilstriche zu eng ' + gap.toFixed(1) + ' (nötig ' + need + ')');
        labs.slice(1).forEach((r, i) => chk(r.left - labs[i].right >= 4, label + ': Beschriftungen berühren sich ' + (r.left - labs[i].right).toFixed(1)));
        labs.forEach((r, i) => chk(r.left >= -1 && r.right <= W + 1, label + ': Beschriftung ' + i + ' am Rand abgeschnitten'));
        chk(labs.length >= 3, label + ': zu wenige sichtbare Beschriftungen ' + labs.length);
        const ar = $('.zp-arrow'); if (ar) chk(!$$('.zp-lab').some((l) => !l.hidden && l.dataset.i === ar.dataset.i), label + ': unter dem Pfeil steht eine Beschriftung');
        const lr = R(line); chk(lr.left >= -1 && lr.right <= W + 1, label + ': Strahl seitlich');
        const mk = $('.zp-mark'); if (mk && !mk.hidden) chk(mk.offsetWidth >= 44 && mk.offsetHeight >= 44, label + ': Griff der Marke ' + mk.offsetWidth + 'x' + mk.offsetHeight);
        chk(line.offsetHeight >= 80, label + ': Strahl zu niedrig ' + line.offsetHeight);
      }
      const sky = $('.zp-sky'); if (sky && sky.offsetWidth > 0) { const a = R(sky), s = R($('.zp-ship')); chk(s.left >= a.left - 1 && s.right <= a.right + 1 && s.top >= a.top - 1 && s.bottom <= a.bottom + 1, label + ': Luftschiff nicht im Himmel'); }
      stage().scrollTop = 0;
    };
  `;
  const SCEN = [['strahl', 'pos', 6], ['strahl', 'pos', 8], ['strahl', 'rk', 8], ['strahl', 'rk', 5], ['strahl', 'rc', 5], ['wort', 'z', 8], ['wort', 'w', 8], ['ordnen', 's', 8], ['ordnen', 'c', 8], ['folge', 'n2', 8], ['folge', 'f2', 8],
    ['tafel', 'lese', 3], ['tafel', 'chips', 8], ['tafel', 'buend', 8], ['tafel', 'anz', 8]];
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      // Auswahl
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zahlen-zeppelin'); });
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(300); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
      for (const [skill, kind, lv] of SCEN) {
        const label = `${skill}/${kind}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, pool: 60 })})`);
          await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('zahlen-zeppelin'); });
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.zp-q');
          await page.waitForTimeout(250);
          await run(label, `await check('${label}');`);
          if (['strahl/pos', 'wort/z', 'ordnen/s', 'tafel/chips', 'folge/n2', 'ordnen/c', 'strahl/rk'].includes(label) || kind === 'w') {
            await ANSWER(page, false, 0);
            await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 });
            await run(label + ' nach Tipp', `await wait(900); await check('${label} Tipp'); const fb = $('.k4-fb'); stage().scrollTop = 0; chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb));`);
            await page.waitForTimeout(250);
            await ANSWER(page, false, 1);
            await page.waitForSelector('.k4-fb.is-miss', { timeout: 5000 });
            await run(label + ' nach Lösung', `await wait(900); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          }
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Zahlen-Zeppelin (Auswahl; Zahlenstrahl setzen/ablesen, Zahlwörter, Ordnen, Vergleichen, Folgen, Tafel; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px, Teilstriche ≥ 24 px (Ablesen mit Zahlenblock ≥ 12 px), kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
