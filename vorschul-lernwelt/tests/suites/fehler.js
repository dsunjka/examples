/* ==========================================================================
   Klasse 4 – Fehlerfahnder (js/games/klasse4/fehler-daten.js, fehler-texte.js, fehler-tasks.js, fehlerfahnder.js, css/k4-fehler.css).
   Teil der Suite „klasse4“ (Jobs „fehler-…“): node tests/smoke.js --suite=klasse4 --job=fehler-logik

   - Anmeldung (Bereich, Stufe, Lernstufen-Filter, Art, Fertigkeiten im gemeinsamen Verzeichnis, Elterntext, Stufentexte)
   - Daten- und Eigenschaftstests (tests/lib/fehler-props.js, auch tests/lint-fehler.js): Wortlisten, Sätze, Texte, Regelprüfer, je Fertigkeit und Stufe
     viele Aufgaben: Lint, eindeutige Lösung, unabhängiger Löser = Lösung, Wiederaufbau, falsche Antworten abgelehnt, Schwierigkeit steigt (Spearman ≥ 0,75)
   - Spielen durch Antippen (Auswählen, Lücke, Silbentrennung, Fehler-Lupe, Großschreibung, das/dass mit Ersatzprobe, wörtliche Rede): richtig, falsch mit Tipp,
     Lösung + „Weiter“, Fehlalarm ohne Ton und ohne Fehler, Hilfe, Fehler fließen ins Können, Wiederholung von gestern, Runde bis zum Ende, Zeitlimit
   - Layout in sieben Größen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   - Quelltext: kein Hover-Selektor, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen (ae/oe/ue) in Texten, Einbindung in index.html
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const props = require('../lib/fehler-props');
const altstaende = require('../lib/deutsch4-altstaende');

const ROOT = path.resolve(__dirname, '..', '..');
/** „Weiter“ antippen. Im Testlauf (Zeitraffer, Last) kann die Aufgabe schon von selbst weitergegangen sein; dann ist nichts mehr zu tippen. */
const tapNext = (page) => page.evaluate(() => { const b = document.querySelector('.k4-next'); if (b) b.click(); });
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

/** Läuft im Browser: erzwingt Aufgaben einer Fertigkeit, Art (und Stufe); wählt unter mehreren die mit dem meisten Text (ungünstigster Fall fürs Layout). */
function FORCE(f) {
  const F = LT.k4.fehler, g = F.__gen || (F.__gen = F.gen); // das Original merken: sonst verschachteln sich die Hüllen bei jedem Aufruf
  window.__ft = null;
  F.gen = (id, lv) => {
    if (!f) { const t = g(id, lv); window.__ft = t; return t; }
    let best = null, score = -1;
    for (let i = 0; i < (f.pool || 40); i++) {
      const t = g(f.skill, f.lv);
      if (f.kind && t.k !== f.kind) continue;
      if (f.errs && t.errs && t.errs.length !== f.errs) continue;
      const sc = JSON.stringify([t.q, t.opts, t.cards, t.toks, t.errs, t.before, t.after, t.ep]).length;
      if (sc > score) { best = t; score = sc; }
    }
    window.__ft = best || g(f.skill, f.lv);
    return window.__ft;
  };
}

/** Teile (damit die Läufe parallel laufen): 'logik' (Quelltext, Anmeldung, Daten, Eigenschaftstests), 'spielen' (Durchspielen, Fehler-Lupe, Wiederholung, Runde, Zeitlimit),
    'layout0' … 'layout6' (je eine Größe). */
module.exports = (part) => async function fehler(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Fehlerfahnder: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-fehler.css', 'js/games/klasse4/fehlerfahnder.js', 'js/games/klasse4/fehler-tasks.js', 'js/games/klasse4/fehler-texte.js', 'js/games/klasse4/fehler-daten.js', 'js/world3d/islands/deutsch4.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) && /\.css$/.test(f)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      if (/^js\/games/.test(f)) {
        const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf)\b/);
        if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      }
    }
    const idx = read('index.html');
    const pos = (p) => idx.indexOf(p);
    const order = ['js/games/klasse4/_k4.js', 'js/games/klasse4/fehler-daten.js', 'js/games/klasse4/fehler-texte.js', 'js/games/klasse4/fehler-tasks.js', 'js/games/klasse4/fehlerfahnder.js'].map(pos);
    if (!order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))) bad.push('index.html: Reihenfolge _k4 → Daten → Texte → Aufgaben → Oberfläche');
    for (const f of ['fehler-daten', 'fehler-texte', 'fehler-tasks', 'fehlerfahnder']) if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/deutsch4\.js">/.test(idx)) bad.push('index.html: Insel deutsch4');
    if (!/<link rel="stylesheet" href="css\/k4-fehler\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    add('Quelltext: kein :hover, keine endlose Animation im Stylesheet, keine Modellnamen, keine Umschreibungen (ue/oe/ae), in index.html eingebunden (Reihenfolge, charset)', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Anmeldung, Daten und Eigenschaftstests ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const R = await page.evaluate(() => {
      const g = LT.games.fehlerfahnder, K = LT.k4, F = K.fehler, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys,
        parent: g.parent && [g.parent.skill, g.parent.goal, g.parent.tip, (g.parent.levels || []).length, (g.parent.levels || []).every((s) => s.length > 20)] } : null;
      o.shown4 = LT.gameShown('fehlerfahnder'); o.shown1 = LT.gameShown('fehlerfahnder', 'klasse1');
      o.area = LT.shownGamesOfArea('deutsch4').map((x) => x.id);
      o.info = F.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.mathInfo = K.skillInfo('mal') && K.skillInfo('mal').title;
      o.lintSkill = F.SKILLS.map((s) => [s.id, (K.lint.skill ? K.lint.skill(s) : []).join()]).filter((x) => x[1]);
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Deutsch-Insel (deutsch4), Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, zehn Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'deutsch4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true
        && d.skillKeys.join() === 'dk,dehn,abl,ssz,gross,dass,bau,merk,rede,text' && d.parent[0].length > 20 && d.parent[1].length > 100 && d.parent[2].length > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && R.area.includes('fehlerfahnder'),
      JSON.stringify(R));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol, Missionen, Sammelkarten, Elternbereich) und in der Lernrunden-Auswahl; Mathe-Fertigkeiten unverändert',
      R.info.every((x) => x[1] && x[2]) && ['dk', 'dehn', 'abl', 'ssz', 'gross', 'dass', 'bau', 'merk', 'rede', 'text'].every((k) => R.learn.includes(k)) && R.learn.includes('mal') && R.mathInfo && R.lintSkill.length === 0,
      JSON.stringify([R.info, R.learn, R.lintSkill]));
    const D = await page.evaluate(`(${props.data})()`);
    add(`Wortlisten, Sätze, Texte (${D.info.words} Wörter, ${D.info.gross} Groß/klein-Sätze, ${D.info.dass} das/dass-Sätze): keine Doppelten, jede Fehlschreibung ist wirklich falsch und kein anderes gültiges Wort (Sperrliste), unabhängige Regelprüfer, Marken und Fehlerstellen stimmen, Belege (Verlängerung/Ableitung), Silbentrennung`,
      D.bad.length === 0, D.bad.slice(0, 3).join(' | '));
    const alte = await altstaende.check(page, 'fehler');
    add(`Gespeicherte Fehlaufgaben früherer Fassungen (${alte.n}) lassen sich weiter aufbauen und haben dieselbe Antwort`, alte.n >= 300 && alte.bad.length === 0, alte.bad.slice(0, 3).join(' | '));
    const P = await page.evaluate(`(${props.tasks})(120)`);
    const lowN = Object.entries(P.total).filter(([, n]) => n < 900);
    add(`Eigenschaftstests: je Fertigkeit ≥ 900 Aufgaben (${JSON.stringify(P.total)}), Lint, genau eine richtige Antwort, unabhängiger Löser stimmt, Wiederaufbau, falsche Antworten abgelehnt, keine ungewollten Änderungen am Text`,
      lowN.length === 0 && P.bad.filter((b) => !/Schwierigkeit|verschiedene/.test(b)).length === 0, JSON.stringify(lowN) + P.bad.filter((b) => !/Schwierigkeit|verschiedene/.test(b)).slice(0, 3).join(' | '));
    const bm = P.mono.filter((m) => m.rho < 0.75 || m.drop > 1 || m.span < 3);
    add('Schwierigkeit steigt je Fertigkeit mit der Stufe (Spearman ≥ 0,75, kein Rückgang > 1, Spanne ≥ 3): ' + P.mono.map((m) => `${m.id} ${m.rho}`).join(', '), bm.length === 0, JSON.stringify(bm));
    add('Vielfalt: je Stufe mindestens 15 verschiedene Aufgaben', !P.bad.some((b) => /verschiedene/.test(b)), P.bad.filter((b) => /verschiedene/.test(b)).slice(0, 3).join(' | '));
    // Prüfbefunde: (1) keine Fehlschreibung ist ein gültiges Wort (Duden: Pad, Folk, Mass, Fase …)  (2) Merkhilfen passen zur Regel  (3) obere Stufen wiederholen sich nicht ständig
    const Q = await page.evaluate(() => {
      const K = LT.k4, F = K.fehler, FD = K.fd, o = {};
      const valid = 'Sone Muter Pupe Wane Kin Pile Wehle muren Papel Rise Saane Ku Han Sal Stat Al Feh Lander Halse Graser Jager Fanger Sterke Klenge Hauser Laufer Beuche Krauter Bauerin Hunt Munt Dink Rink Fas Nus Sesel Grus Mass Straus Roße Eiß forteilen Folk Fase Plicht Pad Peiler Kamp hüfen Forte Hechse Fux'.split(' ');
      const wrong = new Set(); FD.all.forEach((w) => w.wrongWords.concat(FD.dritte.get(w.w) || []).forEach((x) => wrong.add(x)));
      o.valid = valid.filter((x) => wrong.has(x));
      const belegOf = (w) => { const it = FD.all.find((x) => x.w === w); return it ? it.beleg : null; };
      o.beleg = { Kompass: belegOf('Kompass'), Verständnis: belegOf('Verständnis'), Ernährung: belegOf('Ernährung'), Anhänger: belegOf('Anhänger'), Träumer: belegOf('Träumer'), sehr: belegOf('sehr'), Esel: belegOf('Esel'), Ecke: belegOf('Ecke') };
      const card = (skill, w, k) => { const it = FD.all.find((x) => x.w === w); if (!it) return null; const t = F.build(skill, k, { lv: 3, w: it.id, o: [it.w].concat(it.wrongWords.slice(0, 2)) }); return t; };
      const sz = card('ssz', 'Gruß', 'pick');
      o.szRule = sz && (sz.rule || sz.explain || JSON.stringify(sz)).toString();
      o.szTip = sz && sz.tip;
      o.verstaendnis = (() => { const t = card('abl', 'Verständnis', 'pick'); return t && (t.rule || JSON.stringify(t)); })();
      const dist = (skill, lv) => { const m = new Map(); for (let i = 0; i < 500; i++) { const t = F.gen(skill, lv); const k = t.k + '|' + JSON.stringify(t.p.w || t.p.s || t.p); m.set(k, (m.get(k) || 0) + 1); } return [m.size, Math.max(...m.values()) / 500]; };
      o.dist = { dk8: dist('dk', 8), dk7: dist('dk', 7), bau8: dist('bau', 8), text8: dist('text', 8) };
      return o;
    });
    add('Keine Fehlschreibung ist ein gültiges Wort laut Duden (Pad, Folk, Mass, Fase, Hunt, Plicht … ; 52 Fälle entfernt)', Q.valid.length === 0, Q.valid.join(' '));
    add('Merkhilfen passen zur Regel: Verständnis ~ Verstand, Ernährung ~ Nahrung, Anhänger ~ Anhang, Träumer ~ Traum, Kompass ohne „Kompässe“, „sehr viel“ kein Wortfamilienwort, kein abgetrenntes e-/E- (Esel, Ecke)',
      Q.beleg.Verständnis === 'Verstand' && Q.beleg.Ernährung === 'Nahrung' && Q.beleg.Anhänger === 'Anhang' && Q.beleg.Träumer === 'Traum' && !/päs/.test(Q.beleg.Kompass || '') && !Q.beleg.sehr && !/^[Ee]-/.test(Q.beleg.Esel || '') && !/^[Ee]-/.test(Q.beleg.Ecke || ''), JSON.stringify(Q.beleg));
    add('Regelkarte ß: nennt die Bedingung „s klingt scharf“ und die Verlängerungsprobe (nicht jede Länge/jeder Zwielaut ergibt ß: Haus, Eis, Preis)', !!Q.szRule && /scharf/.test(Q.szRule) && /Verlänger/.test(Q.szTip + Q.szRule), String(Q.szRule).slice(0, 200));
    add('Abwechslung auf den oberen Stufen: 500 Aufgaben je dk 7/8, bau 8 mit ≥ 100 verschiedenen und keiner Aufgabe über 20 %, text 8 mit ≥ 12 verschiedenen (mehr Texte gibt es auf dieser Stufe nicht) und keiner über 20 %',
      Q.dist.dk8[0] >= 100 && Q.dist.dk8[1] <= 0.2 && Q.dist.dk7[0] >= 100 && Q.dist.dk7[1] <= 0.2 && Q.dist.bau8[0] >= 100 && Q.dist.bau8[1] <= 0.2 && Q.dist.text8[0] >= 12 && Q.dist.text8[1] <= 0.2, JSON.stringify(Q.dist));
    await page.context().close();
  });

  /* ======================= Spielen durch Antippen ======================= */
  const START = async (page, f) => {
    await page.evaluate(`(${FORCE})(${JSON.stringify(f || null)})`);
    await page.evaluate(() => {
      window.__snd = [];
      if (!LT.sfx.__spy) { const p = LT.sfx.play; LT.sfx.__spy = true; LT.sfx.play = function (n) { window.__snd.push(n); return p.apply(this, arguments); }; }
      LT.ui.gateReset(); LT.app.screen = null; LT.test.start('fehlerfahnder');
    });
    await page.waitForSelector('.k4-skill');
    await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), f ? f.skill : 'dk');
    await page.waitForSelector('.fh-q');
    await page.waitForTimeout(250);
    await page.evaluate(() => { window.__snd.length = 0; }); // der Klang der Auswahl gehört nicht zur Aufgabe
  };
  /** Richtige oder falsche Antwort durch Antippen der Oberfläche geben (Fehler-Lupe: alle Fehler der Reihe nach, bei „falsch“ nur ein falscher Versuch am ersten offenen Fehler). */
  const ANSWER = (page, right) => page.evaluate(async (ok) => {
    const t = window.__ft, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    if (t.ui === 'pick' || t.ui === 'gap' || t.ui === 'das') {
      const forms = t.ui === 'gap' ? t.cards : t.opts;
      const o = ok ? t.a : forms.filter((x) => x !== t.a && !$$('.fh-opt.is-out').some((b) => b.dataset.opt === x))[0];
      if (o === undefined) return 'keine falsche Antwort mehr'; // bei zwei Antworten bleibt nach dem ersten Fehler nur die richtige
      click($('.fh-opt[data-opt="' + esc(o) + '"]'));
    } else if (t.ui === 'caps') {
      $$('.fh-w.is-on').forEach(click);
      const set = ok ? t.a : [t.toks.map((x) => x.i).filter((i) => !t.a.includes(i))[0]];
      set.forEach((i) => click($('.fh-w[data-i="' + i + '"]')));
      await wait(30);
      click($('[data-act="done"]'));
    } else if (ok) {
      for (let ei = 0; ei < t.errs.length; ei++) {
        const e = t.errs[ei];
        const w = $('.fh-w[data-test-err="' + ei + '"]');
        if (w.classList.contains('is-fixed')) continue;
        click(w);
        await wait(40);
        click($('.fh-fix .fh-opt[data-opt="' + esc(e.right) + '"]'));
        await wait(900);
      }
    } else {
      const ei = t.errs.findIndex((e, i) => !$('.fh-w[data-test-err="' + i + '"]').classList.contains('is-fixed'));
      const e = t.errs[ei];
      click($('.fh-w[data-test-err="' + ei + '"]'));
      await wait(40);
      const wrong = [...document.querySelectorAll('.fh-fix .fh-opt')].filter((b) => b.dataset.opt !== e.right && !b.classList.contains('is-out'))[0];
      click(wrong);
    }
    return t.ui;
  }, right);
  const KINDS = [['dk', 'pick', 4], ['dehn', 'gap', 4], ['ssz', 'trenn', 4], ['dk', 'fahnd', 5], ['bau', 'fahnd', 6], ['text', 'fahnd', 6], ['gross', 'caps', 4], ['dass', 'das', 4], ['rede', 'rede', 4], ['dk', 'falsch', 6]];
  if (only('spielen')) await guard('Spielen', async () => {
    const bad = [];
    for (const [skill, kind, lv] of KINDS) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
      try {
        // Fall 1: gleich richtig
        await START(page, { skill, kind, lv });
        const t1 = await page.evaluate(() => ({ ui: window.__ft.ui, k: window.__ft.k }));
        if (t1.k !== kind) bad.push(skill + kind + ' erzwungene Art ' + t1.k);
        await ANSWER(page, true);
        await page.waitForSelector('.k4-next', { timeout: 8000 });
        const fb1 = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        if (!/Richtig|gefunden/.test(fb1)) bad.push(skill + kind + ' keine Bestätigung ' + fb1.slice(0, 50));
        await tapNext(page);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 1; }, skill, { timeout: 8000 });
        const r1 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length }; }, skill);
        if (r1.n !== 1 || r1.ok !== 1 || r1.rep !== 0) bad.push(skill + kind + ' richtig: ' + JSON.stringify(r1));
        // Fall 2: falsch → Tipp (ohne „Weiter“), nochmal falsch → Lösung + „Weiter“, Fehler gemerkt
        await page.waitForFunction(() => document.querySelector('.fh-q') && !document.querySelector('.k4-fb.is-ok') && !document.querySelector('.k4-next'), null, { timeout: 8000 });
        await page.waitForTimeout(300);
        const t2 = await page.evaluate(() => ({ tip: window.__ft.tip, a: window.__ft.a, ui: window.__ft.ui, ntip: window.__ft.errs ? window.__ft.errs[0].tip : '' }));
        await ANSWER(page, false);
        await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
        const tip = await page.evaluate(() => document.querySelector('.k4-fb').textContent);
        const want = (t2.ui === 'fahnd' ? t2.ntip : t2.tip) || '';
        if (!/So geht/.test(tip) || (want && !tip.includes(want.slice(0, 20)))) bad.push(skill + kind + ' Tipp fehlt/abweichend: ' + tip.slice(0, 60));
        if (await page.$('.k4-next')) bad.push(skill + kind + ' „Weiter“ schon nach dem ersten Fehler');
        await page.waitForTimeout(200);
        const second = await ANSWER(page, false);
        if (second === 'keine falsche Antwort mehr') {
          // zwei Antworten: nach dem Tipp bleibt nur die richtige; das Fehlerzählen geht trotzdem weiter
          await ANSWER(page, true);
          await page.waitForSelector('.k4-next', { timeout: 8000 });
        } else if (t2.ui === 'fahnd') {
          // die Lösung wird gezeigt (Regelkarte „is-shown“); bei mehreren Fehlern geht es mit den übrigen weiter
          await page.waitForSelector('.fh-rulecard.is-shown', { timeout: 6000 });
          const left = await page.evaluate(() => [...document.querySelectorAll('.fh-w[data-test-err]')].filter((w) => !w.classList.contains('is-fixed')).length);
          for (let i = 0; i < left; i++) await ANSWER(page, true);
        } else {
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), right: !!document.querySelector('.fh-opt.is-right, .fh-w.is-right') }));
          if (!/Lösung|richtig/.test(miss.fb) || !miss.next || !miss.right) bad.push(skill + kind + ' Lösung/Weiter fehlt: ' + JSON.stringify(miss).slice(0, 100));
        }
        await page.waitForSelector('.k4-next', { timeout: 8000 });
        await tapNext(page);
        await page.waitForFunction((s) => { const x = LT.progress.profile.k4.skills[s]; return x && x.n === 2; }, skill, { timeout: 8000 });
        const r2 = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { n: x.n, ok: x.ok, rep: (x.rep || []).length, due: !!x.due, streak: x.streak }; }, skill);
        if (r2.n !== 2 || r2.ok !== 1 || r2.rep !== 1 || !r2.due || r2.streak !== -1) bad.push(skill + kind + ' Fehler gemerkt: ' + JSON.stringify(r2));
      } catch (e) { bad.push(skill + kind + ' abgebrochen: ' + String(e.message).split('\n')[0]); }
      await page.context().close();
    }
    add('Durchspielen je Art (' + KINDS.length + ' Arten: Auswahl, Lücke mit Buchstabenkarten, Silbentrennung, Fehler-Lupe in Sätzen und Texten, Großgeschriebenes, das/dass, wörtliche Rede): richtig zählt auf Anhieb; falsch → Tipp ohne „Weiter“; nochmal falsch → Lösung + „Weiter“; Fehler ist gezählt und für morgen vorgemerkt',
      bad.length === 0, bad.slice(0, 4).join(' | '));
  });

  if (only('spielen')) await guard('Kopfzeile', async () => {
    // Der Titel „Fehlerfahnder“ darf auf schmalen Handys nicht mitten im Wort umbrechen („Fehlerfahnde / r“) und nicht abgeschnitten sein
    const bad = [];
    for (const vp of [{ width: 375, height: 667 }, { width: 360, height: 640 }, { width: 390, height: 844 }]) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: vp });
      await START(page);
      const r = await page.evaluate(() => { const ss = [...document.querySelectorAll('.topbar .title > span')], s = ss[ss.length - 1]; const g = document.createRange(); g.selectNodeContents(s); const tops = new Set([...g.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))); return { t: s.textContent, lines: tops.size, clipped: s.scrollWidth > s.clientWidth + 1 }; });
      if (r.t !== 'Fehlerfahnder' || r.lines !== 1 || r.clipped) bad.push(vp.width + ': ' + JSON.stringify(r));
      await page.context().close();
    }
    add('Kopfzeile: „Fehlerfahnder“ steht auf 360, 375 und 390 px Breite in einer Zeile (kein Umbruch im Wort, nicht abgeschnitten)', bad.length === 0, bad.join(' | '));
  });
  if (only('spielen')) await guard('Fehler-Lupe', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    const bad = [];
    const S = (s) => page.evaluate((x) => LT.progress.profile.k4.skills[x] || null, s);
    // Aufgabe 1: zwei Fehlalarme (richtige Wörter antippen), dann alle Fehler richtig: zählt noch als auf Anhieb
    await START(page, { skill: 'dk', kind: 'fahnd', lv: 5, errs: 2 });
    const info = await page.evaluate(() => { const t = window.__ft; const errTi = t.errs.map((e) => e.ti); return { n: t.errs.length, ok: t.toks.filter((x) => !errTi.includes(x.i)).map((x) => x.i), q: document.querySelector('.fh-q').textContent }; });
    if (!/Fehler versteckt/.test(info.q)) bad.push('Aufgabentext ' + info.q);
    const tapOk = async (i) => { await page.evaluate((k) => document.querySelector('.fh-w[data-i="' + k + '"]').click(), i); };
    await tapOk(info.ok[0]);
    const fa = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, cls: document.querySelector('.k4-fb').className, snd: window.__snd.slice(), panel: !document.querySelector('.fh-fix').hidden, count: document.querySelector('.fh-count').textContent }));
    if (!/Dieses Wort ist richtig geschrieben/.test(fa.fb) || !/is-info/.test(fa.cls)) bad.push('Fehlalarm: kein freundlicher Hinweis ' + JSON.stringify(fa));
    if (fa.snd.length) bad.push('Fehlalarm macht Geräusche ' + fa.snd.join());
    if (fa.panel) bad.push('Fehlalarm öffnet das Auswahlfeld');
    if (!/Gefunden: 0 von 2/.test(fa.count)) bad.push('Zähler ' + fa.count);
    await tapOk(info.ok[0]); // dasselbe Wort noch einmal: zählt nur einmal als Fehlalarm
    if (info.ok[1] !== undefined) await tapOk(info.ok[1]);
    await page.evaluate(() => { window.__snd.length = 0; });
    // Hilfe in zwei Stufen
    await page.click('[data-act="help"]');
    const h1 = await page.evaluate(() => ({ near: document.querySelectorAll('.fh-w.is-near').length, hint: document.querySelectorAll('.fh-w.is-hint').length, fb: document.querySelector('.k4-fb').textContent }));
    await page.click('[data-act="help"]');
    const h2 = await page.evaluate(() => ({ near: document.querySelectorAll('.fh-w.is-near').length, hint: document.querySelectorAll('.fh-w.is-hint').length, err: !!document.querySelector('.fh-w.is-hint[data-test-err]') }));
    if (!(h1.near >= 1 && h1.hint === 0 && /Hilfe/.test(h1.fb))) bad.push('Hilfe Stufe 1 ' + JSON.stringify(h1));
    if (!(h2.hint === 1 && h2.near === 0 && h2.err)) bad.push('Hilfe Stufe 2 ' + JSON.stringify(h2));
    await ANSWER(page, true);
    await page.waitForSelector('.k4-next', { timeout: 8000 });
    const cards = await page.evaluate(() => ({ cards: document.querySelectorAll('.fh-rulecard').length, fixed: document.querySelectorAll('.fh-w.is-fixed').length, count: document.querySelector('.fh-count').textContent, help: document.querySelector('[data-act="help"]').hidden }));
    if (cards.cards !== 2 || cards.fixed !== 2 || !/Alle 2 Fehler/.test(cards.count) || !cards.help) bad.push('Regelkarten/Zähler nach dem Finden ' + JSON.stringify(cards));
    await tapNext(page);
    await page.waitForFunction(() => { const x = LT.progress.profile.k4.skills.dk; return x && x.n === 1; }, null, { timeout: 8000 });
    const s1 = await S('dk');
    if (s1.ok !== 0) bad.push('mit Hilfe gilt nicht als auf Anhieb ' + JSON.stringify(s1));
    // Aufgabe 2: zwei Fehlalarme, ohne Hilfe, dann richtig: auf Anhieb
    await page.waitForFunction(() => document.querySelector('.fh-q') && !document.querySelector('.k4-next'), null, { timeout: 8000 });
    await page.waitForTimeout(300);
    const i2 = await page.evaluate(() => { const t = window.__ft, errTi = t.errs.map((e) => e.ti); return t.toks.filter((x) => !errTi.includes(x.i)).map((x) => x.i); });
    await tapOk(i2[0]); await tapOk(i2[1]);
    await ANSWER(page, true);
    await page.waitForSelector('.k4-next', { timeout: 8000 });
    await tapNext(page);
    await page.waitForFunction(() => LT.progress.profile.k4.skills.dk.n === 2, null, { timeout: 8000 });
    const s2 = await S('dk');
    if (s2.ok !== 1) bad.push('zwei Fehlalarme sind kein Fehler ' + JSON.stringify(s2));
    // Aufgabe 3: drei Fehlalarme: nicht mehr auf Anhieb
    await page.waitForFunction(() => document.querySelector('.fh-q') && !document.querySelector('.k4-next'), null, { timeout: 8000 });
    await page.waitForTimeout(300);
    const i3 = await page.evaluate(() => { const t = window.__ft, errTi = t.errs.map((e) => e.ti); return t.toks.filter((x) => !errTi.includes(x.i)).map((x) => x.i); });
    for (const i of i3.slice(0, 3)) await tapOk(i);
    await ANSWER(page, true);
    await page.waitForSelector('.k4-next', { timeout: 8000 });
    await tapNext(page);
    await page.waitForFunction(() => LT.progress.profile.k4.skills.dk.n === 3, null, { timeout: 8000 });
    const s3 = await S('dk');
    if (s3.ok !== 1) bad.push('drei Fehlalarme zählen nicht als auf Anhieb ' + JSON.stringify(s3));
    // Ab Stufe 6 verraten weder Auftrag noch Zähler, wie viele Fehler es sind
    await START(page, { skill: 'dk', kind: 'fahnd', lv: 7 });
    const o1 = await page.evaluate(() => ({ q: document.querySelector('.fh-q').textContent, c: document.querySelector('.fh-count').textContent, n: window.__ft.errs.length }));
    if (/\d|\b(ein|zwei|drei|vier|fünf)\b/.test(o1.q) || o1.c.trim() !== 'Gefunden: 0' || o1.n < 2) bad.push('Stufe 7 verrät die Anzahl: ' + JSON.stringify(o1));
    add('Fehler-Lupe: Tippen auf ein richtiges Wort gibt nur den freundlichen Hinweis (kein Ton, kein Auswahlfeld, kein Fehlerpunkt); Hilfe in zwei Stufen; Regelkarten; „auf Anhieb“ gilt bei höchstens zwei Fehlalarmen und ohne Hilfe',
      bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Ersatzprobe', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await START(page, { skill: 'dass', kind: 'das', lv: 3 });
    const before = await page.evaluate(() => ({ ep: document.querySelector('.fh-ep').textContent, t: window.__ft.ep, a: window.__ft.a }));
    await page.click('[data-act="ersatz"]');
    const ep = await page.evaluate(() => document.querySelector('.fh-ep').textContent);
    const bad = [];
    if (before.ep) bad.push('Ersatzprobe steht schon vor dem Antippen');
    if (!/Ersatzprobe/.test(ep) || !ep.includes(before.t)) bad.push('Ersatzprobe-Text ' + ep.slice(0, 80));
    const lay = await page.evaluate(() => ({ gap: !!document.querySelector('.fh-gap'), opts: [...document.querySelectorAll('.fh-opt')].map((b) => b.dataset.opt) }));
    if (!lay.gap || lay.opts.sort().join() !== 'das,dass') bad.push('Lücke/Antworten ' + JSON.stringify(lay));
    await ANSWER(page, true);
    await page.waitForSelector('.k4-next', { timeout: 8000 });
    const done = await page.evaluate(() => ({ gap: document.querySelector('.fh-gap').textContent, fb: document.querySelector('.k4-fb').textContent }));
    if (done.gap !== before.a || !/Richtig/.test(done.fb)) bad.push('nach richtiger Antwort ' + JSON.stringify(done));
    add('das oder dass: die Ersatzprobe erscheint erst auf Antippen (Probe-Satz + Regel), Lücke wird mit der richtigen Antwort gefüllt, Regel nach der Antwort', bad.length === 0, bad.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung', async () => {
    // Fehlaufgabe von gestern: kommt zuerst wieder, mit Hinweis
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => {
      const F = LT.k4.fehler, t = F.gen('rede', 3);
      LT.progress.profile.k4.skills.rede = { lv: 3, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k: t.k, p: t.p }], mx: 3 };
      window.__rt = t;
    });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('fehlerfahnder'); });
    await page.waitForSelector('.k4-skill');
    await page.click('.k4-skill[data-skill="rede"]');
    await page.waitForSelector('.fh-q');
    const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.fh-q').textContent, want: window.__rt.q, opts: [...document.querySelectorAll('.fh-opt')].map((b) => b.dataset.opt).sort().join('|'), wantOpts: window.__rt.opts.slice().sort().join('|') }));
    add('Wiederholung von gestern: die vorgemerkte Fehlaufgabe kommt zuerst wieder (mit Hinweis „Wiederholung von gestern“), mit denselben Antworten', r.review && r.q === r.want && r.opts === r.wantOpts, JSON.stringify(r));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 1024, height: 768 } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('fehlerfahnder'); });
    await page.waitForSelector('.k4-mix');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'),
      small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)),
      names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent) }));
    add('Auswahl: zehn Fertigkeiten mit Stufe + „Gemischt“, Tippflächen ≥ 44 px', pick.skills === 10 && pick.mix && pick.small >= 44
      && pick.names.join() === 'Doppelte Mitlaute,Lange Selbstlaute,Ableiten,s, ss oder ß,Groß oder klein?,das oder dass?,Wortbausteine,Merkwörter,Wörtliche Rede,Fehlerfahnder-Texte', JSON.stringify(pick));
    await page.click('.k4-mix');
    await page.waitForSelector('.fh-q');
    const legs = new Set(), kinds = new Set();
    for (let i = 0; i < 90; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), leg: (document.querySelector('.fh-case-name') || {}).textContent || '', k: window.__lastK }));
      if (s.st.ended) break;
      if (s.leg) legs.add(s.leg);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('fehlerfahnder'), items: Object.keys((LT.progress.profile.items || {}).fehlerfahnder || {}), skills: Object.keys(LT.progress.profile.k4.skills) }));
    const ids = ['dk', 'dehn', 'abl', 'ssz', 'gross', 'dass', 'bau', 'merk', 'rede', 'text'];
    add('Runde „Gemischt“ mit dem Test-Löser: endet nach 8 Fällen, der Fall-Streifen zählt „Fall 1 bis 8 von 8“, Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe), Fertigkeiten bekommen Stand',
      end.ended && end.rec.rounds === 1 && legs.size >= 7 && end.items.length >= 1 && end.items.every((k) => ids.includes(k)) && end.skills.filter((k) => !['mal', 'geteilt', 'rest', 'gesetze', 'runden', 'stellen', 'million', 'plusminus'].includes(k)).every((k) => ids.includes(k)), JSON.stringify([[...legs], end]));
    kinds.clear();
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('fehlerfahnder', { from: 'area' }); });
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.fh-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.fh-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit: das Aufgabenspiel wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende, wie im Dojo)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame('fehlerfahnder', { from: 'area' }); });
    await page.waitForSelector('.k4-mix');
    for (let i = 0; i < 90; i++) {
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
    /* Bedienelement: groß genug und bei ganz oben, ganz unten oder in der Mitte gescrollter Bühne vollständig im Bild und nicht unter Flo (wie es das Kind beim Scrollen erreicht) */
    const reachable = (n, label) => {
      if (!n) { bad.push(label + ' fehlt'); return; }
      chk(n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5, label + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight);
      const st = stage(); let okPos = false, last = '';
      const sb = R(st);
      for (const y of [0, st.scrollHeight, -1]) {
        if (y < 0) { st.scrollTop = 0; const r0 = R(n); st.scrollTop = Math.max(0, Math.round(r0.top + r0.height / 2 - (sb.top + sb.height / 2))); } else st.scrollTop = y;
        const r = R(n); if (inV(r) && r.top >= sb.top - 1 && r.bottom <= sb.bottom + 1 && !floHit(n)) { okPos = true; break; } last = (inV(r) ? 'unter Flo oder aus der Bühne ' : 'nicht im Bild ') + box(n);
      }
      st.scrollTop = 0;
      chk(okPos, label + ' ' + last);
    };
    const part = (sel, label) => { $$(sel).forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' ' + i); }); };
    const inBox = (sel, label) => $$(sel).forEach((n, i) => chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + i + ' Text ragt heraus ' + n.scrollWidth + '>' + n.clientWidth));
    const check = async (label) => {
      stage().scrollTop = 0; await wait(60);
      const q = $('.fh-q'); const sb = R(stage());
      chk(q && R(q).left >= -1 && R(q).right <= W + 1, label + ': Frage seitlich ' + (q && box(q)));
      chk(q && R(q).top >= sb.top - 1, label + ': Frage oben abgeschnitten ' + (q && box(q)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part('.fh-opt, .fh-w, .fh-go, .fh-help, .fh-ersatz, .k4-next', label);
      inBox('.fh-opt, .fh-w, .fh-gap, .fh-word, .fh-sentence, .fh-rulecard, .fh-ep, .fh-fix', label);
      $$('.fh-text, .fh-word, .fh-sentence, .fh-fix, .fh-rulecard, .k4-fb, .fh-ep').forEach((n, i) => { if (n.offsetWidth > 0) { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': ' + n.className + ' ' + i + ' seitlich ' + box(n)); } });
      noHScroll(label); infinite($('.fh-wrap'), label);
      stage().scrollTop = 0;
    };
  `;
  const SCEN = [['dk', 'pick', 8], ['dehn', 'gap', 8], ['ssz', 'trenn', 8], ['dk', 'fahnd', 8], ['text', 'fahnd', 8], ['merk', 'fahnd', 8], ['gross', 'caps', 8], ['gross', 'caps', 3], ['dass', 'das', 8], ['rede', 'rede', 8], ['rede', 'rede', 3], ['abl', 'falsch', 8]];
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      // Auswahl
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('fehlerfahnder'); });
      await page.waitForSelector('.k4-skill');
      await run('Auswahl', `await wait(500); part('.k4-skill, .k4-mix', 'Auswahl'); noHScroll('Auswahl'); infinite($('.k4-pick'), 'Auswahl'); stage().scrollTop = 0; await wait(50); chk(R($('.k4-pick-title')).top >= R(stage()).top - 1, 'Titel oben abgeschnitten');`);
      for (const [skill, kind, lv] of SCEN) {
        const label = `${skill}/${kind}${lv}`;
        try {
          await page.evaluate(`(${FORCE})(${JSON.stringify({ skill, kind, lv, pool: 60 })})`);
          await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('fehlerfahnder'); });
          await page.waitForSelector('.k4-skill');
          await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), skill);
          await page.waitForSelector('.fh-q');
          await page.waitForTimeout(300);
          await run(label, `await check('${label}');`);
          if (kind === 'das') {
            await page.click('[data-act="ersatz"]');
            await run(label + ' Ersatzprobe', `await check('${label} Ersatzprobe'); chk($('.fh-ep').textContent.length > 20, 'Ersatzprobe leer');`);
          }
          if (kind === 'fahnd') {
            // Fehlalarm, dann das Auswahlfeld eines Fehlers
            await page.evaluate(() => { const t = window.__ft, e = t.errs.map((x) => x.ti); document.querySelector('.fh-w[data-i="' + t.toks.map((x) => x.i).find((i) => !e.includes(i)) + '"]').click(); });
            await run(label + ' Fehlalarm', `await check('${label} Fehlalarm'); chk(/richtig geschrieben/.test($('.k4-fb').textContent), 'Hinweis fehlt');`);
            await page.evaluate(() => document.querySelector('.fh-w[data-test-err="0"]').click());
            await run(label + ' Auswahlfeld', `await check('${label} Auswahlfeld'); chk(!$('.fh-fix').hidden, 'Auswahlfeld fehlt'); part('.fh-fix .fh-opt', 'Schreibweise');`);
          }
          // falsch → Tipp → Lösung
          await ANSWER(page, false);
          await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
          await run(label + ' nach Tipp', `await wait(600); await check('${label} Tipp'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); reachable($('.fh-opt, .fh-w, .fh-go'), 'Bedienung nach Tipp'); fb.scrollIntoView({block:'nearest'}); chk(R(fb).bottom <= H + 1 && R(fb).top >= -1 || R(fb).height > H - 60, 'Tipp nicht erreichbar ' + box(fb));`);
          await page.waitForTimeout(250);
          const second = await ANSWER(page, false);
          let auto = false;
          if (second === 'keine falsche Antwort mehr') {
            // richtig nach dem Tipp: „Weiter“ geht nach der Lesezeit von selbst weiter; im Testmodus laufen die Zeiten im Zeitraffer, hier in Echtzeit
            auto = true;
            await page.evaluate(() => { LT.config.speed = 1; });
            await ANSWER(page, true);
            await page.waitForSelector('.k4-next', { timeout: 8000 });
          } else if (kind === 'fahnd') {
            await page.waitForSelector('.fh-rulecard.is-shown', { timeout: 6000 });
            const left = await page.evaluate(() => [...document.querySelectorAll('.fh-w[data-test-err]')].filter((w) => !w.classList.contains('is-fixed')).length);
            for (let i = 0; i < left; i++) await ANSWER(page, true);
            await page.waitForSelector('.k4-next', { timeout: 8000 });
          } else await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          await run(label + ' nach Lösung', `await wait(${auto ? 100 : 700}); await check('${label} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
          if (auto) await page.evaluate(() => { LT.config.speed = 0.02; });
        } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Fehlerfahnder (Auswahl; Auswählen, Lücke, Silbentrennung, Fehler-Lupe in Sätzen und Texten mit Fehlalarm und Auswahlfeld, Großschreibung, das/dass mit Ersatzprobe, wörtliche Rede; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Frage oben nicht abgeschnitten, Ziele ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlose Animation`,
        bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }

  return out;
};
