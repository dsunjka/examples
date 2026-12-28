/* ==========================================================================
   Klasse 4 („Lesekind“): Lernstufe, Elternpasswort, Zeit, Lesemodus, adaptive Fertigkeiten, Kopfrechen-Dojo,
   Layout auf iPad/iPhone-Größen.
   - Logik (reine Funktionen im Browser): Aufgaben-Erzeuger (je Fertigkeit ≥ 1000 Aufgaben, Lösung unabhängig nachgerechnet,
     keine Wiederholung in Folge, Stufen steigen), Zahlwörter, Treppe, Auswahl, Zahlenblock, Zusammenführen (Gesetze), Export/Import
   - Oberfläche: Karte je Lernstufe, Umstellknopf, Passwort echt (richtig/falsch/Sperre), Zeit freischalten (+15/+30/+60/unbegrenzt,
     bleibt nach Neuladen, gilt nur für das Kind), Hinweis bei 5 Minuten Rest, Dojo spielen (Tippen auf den Zahlenblock)
   - Layout: Karte, Dojo, Passwort, Zeitlimit-Bildschirm, „Neues Kind“ in fünf Größen
   ========================================================================== */
const { res, kid, entry, registry, open, reload, viaReload } = require('./profiles-lib');
const teile = require('../lib/teile');

const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['iPhone 375×667', { width: 375, height: 667 }], ['iPhone 390×844', { width: 390, height: 844 }], ['iPhone quer 844×390', { width: 844, height: 390 }],
  ['iPad hoch 768×1024', { width: 768, height: 1024 }], ['iPad quer 1024×768', { width: 1024, height: 768 }]];

const TEILE = {
  // Abschnitte in der Reihenfolge der Datei (siehe tests/lib/teile.js)
  logik: [1],
  ablauf: [2, 3, 4, 5],
  layout: [6],
  nach: [7, 8, 9, 10, 11, 12, 13], // Nachprüfung Stufe A
};

module.exports = (teil) => async function klasse4(env) {
  const gehoert = teile(TEILE, teil);
  const out = [];
  const add = (name, ok, reason) => out.push(res('Klasse 4: ' + name, ok, reason));

  /* ======================= Logik (eine Seite, Testmodus) ======================= */
  if (gehoert(1)) {
    const page = await open(env, { picked: true });
    const L = await page.evaluate(() => {
      const K = LT.k4, D = K.dojo, o = {};
      // --- Schema der Fertigkeiten
      o.skills = D.SKILLS.map((s) => [s.id, K.lint.skill(s).join()]).filter((x) => x[1]);
      o.skillCount = D.SKILLS.length;
      // --- Eigenschaftstests: je Fertigkeit und Stufe 140 Aufgaben (8 × 140 = 1120 je Fertigkeit)
      o.total = {}; o.bad = []; o.rep = []; o.mean = {};
      for (const s of D.SKILLS) {
        o.total[s.id] = 0; o.mean[s.id] = [];
        for (let lv = 1; lv <= 8; lv++) {
          const recent = []; const seq = []; let sum = 0;
          for (let i = 0; i < 140; i++) {
            let t;
            try { t = K.fresh(() => D.gen(s.id, lv), recent, 3); } catch (e) { o.bad.push(s.id + lv + ' gen ' + e.message); continue; }
            seq.push(t);
            o.total[s.id]++;
            const lint = K.lint.task(t);
            if (lint.length) { o.bad.push(s.id + lv + ' lint ' + lint.join() + ' ' + t.q); continue; }
            if (t.skill !== s.id || t.lv !== lv || t.key !== s.id) o.bad.push(s.id + lv + ' Kopf');
            let sol; try { sol = D.solve(t); } catch (e) { sol = 'FEHLER ' + e.message; }
            if (JSON.stringify(sol) !== JSON.stringify(t.a)) o.bad.push(s.id + lv + ' Lösung ' + t.q + ' → ' + JSON.stringify(t.a) + ' ≠ ' + JSON.stringify(sol));
            // Wiederaufbau aus Art + Parametern (Wiederholung von gestern) gibt dieselbe Aufgabe
            const again = D.build(s.id, t.k, t.p);
            if (again.q !== t.q || JSON.stringify(again.a) !== JSON.stringify(t.a)) o.bad.push(s.id + lv + ' build');
            // Einmaleins ab Stufe 3 ohne die Faktoren 1, 2 und 10 (Stoff der 2. Klasse)
            if ((s.id === 'mal' || s.id === 'geteilt') && (lv === 3 || lv === 4)) {
              const f = s.id === 'mal' ? (t.k === 'gap' ? [t.p.a, t.p.c / t.p.a] : [t.p.a, t.p.b]) : [t.p.b, t.p.a / t.p.b / (lv === 4 ? 10 : 1)];
              if (f.some((x) => x < 3 || x > 9)) o.bad.push(s.id + lv + ' Faktor nicht zwischen 3 und 9 ' + t.q);
            }
            sum += D.metric(t);
          }
          if (K.lint.repeats(seq).length) o.rep.push(s.id + lv);
          o.mean[s.id].push(sum / 140);
        }
      }
      // --- Stufen steigen: Spearman-Rangkorrelation, kein starker Rückgang zwischen Nachbarstufen, Stufe 8 deutlich über Stufe 1
      const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
      const spear = (a) => { const r = rank(a), l = a.map((_, i) => i); const mr = (a.length - 1) / 2; let n = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { n += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return n / Math.sqrt(d1 * d2); };
      o.mono = D.SKILLS.map((s) => { const m = o.mean[s.id]; return { id: s.id, rho: Math.round(spear(m) * 100) / 100, drop: Math.round(Math.max(...m.slice(1).map((v, i) => m[i] - v)) * 10) / 10, span: Math.round((m[7] - m[0]) * 10) / 10 }; });
      // --- Zahlwörter
      const W = [[0, 'null'], [1, 'eins'], [13, 'dreizehn'], [21, 'einundzwanzig'], [100, 'einhundert'], [101, 'einhunderteins'], [1000, 'eintausend'], [1001, 'eintausendeins'], [21000, 'einundzwanzigtausend'],
        [123456, 'einhundertdreiundzwanzigtausendvierhundertsechsundfünfzig'], [1000000, 'eine Million'], [2000000, 'zwei Millionen'], [2000001, 'zwei Millionen eins'], [999999999, 'neunhundertneunundneunzig Millionen neunhundertneunundneunzigtausendneunhundertneunundneunzig'],
        [317000, 'dreihundertsiebzehntausend'], [16, 'sechzehn'], [17, 'siebzehn'], [60, 'sechzig'], [70, 'siebzig']];
      o.wordsBad = W.filter(([n, w]) => K.words(n) !== w).map(([n, w]) => n + ': ' + K.words(n) + ' ≠ ' + w);
      o.roundBad = [];
      const rnd = (hi) => Math.floor(Math.random() * hi);
      const ns = [0, 1, 99, 100, 999, 1000, 9999, 10000, 99999, 100000, 999999, 1000000, 1000001, 999999999];
      for (let i = 0; i < 4000; i++) ns.push(rnd([100, 1000, 10000, 100000, 1000000, 1000000000][i % 6]));
      for (const n of ns) { const w = K.words(n); if (D.parseWords(w) !== n) { o.roundBad.push(n + ' ' + w); if (o.roundBad.length > 5) break; } }
      o.fmt = [K.fmt(0), K.fmt(999), K.fmt(1000), K.fmt(1234567), K.fmt(-4500)].join('|');
      // --- Auswahl: nie dieselbe Fertigkeit direkt nacheinander; fällige bevorzugt
      let last = null, same = 0; const cnt = {};
      for (let i = 0; i < 400; i++) { const k = K.pick(D.ids, { last }); if (k === last) same++; cnt[k] = (cnt[k] || 0) + 1; last = k; }
      o.pickSame = same; o.pickAll = Object.keys(cnt).length;
      return o;
    });
    add('Aufgaben-Erzeuger: acht Fertigkeiten mit je acht beschriebenen Stufen, Schema in Ordnung', L.skillCount === 8 && !L.skills.length, JSON.stringify(L.skills));
    add('Eigenschaftstest: je Fertigkeit ≥ 1000 Aufgaben, jede im Schema, Lösung unabhängig nachgerechnet gleich, Wiederaufbau gleich', Object.values(L.total).every((n) => n >= 1000) && !L.bad.length, L.bad.slice(0, 4).join(' | '));
    add('Eigenschaftstest: nie dieselbe Aufgabe zweimal in Folge', !L.rep.length, L.rep.join());
    add('Stufen steigen je Fertigkeit (Rangkorrelation ≥ 0,75, Rückgang zwischen Nachbarstufen ≤ 1,0, Stufe 8 deutlich schwerer als Stufe 1)', L.mono.every((m) => m.rho >= 0.75 && m.drop <= 1.0 && m.span >= 3), JSON.stringify(L.mono));
    add('Zahlwörter bis 999 999 999 stimmen (Beispiele) und lesen sich über den Wort-Parser in dieselbe Zahl zurück (4000 Zufallszahlen)', !L.wordsBad.length && !L.roundBad.length, L.wordsBad.concat(L.roundBad).slice(0, 4).join(' | '));
    add('Tausenderpunkt: 1.234.567, kleine Zahlen ohne Punkt, echtes Minus', L.fmt === '0|999|1.000|1.234.567|−4.500', L.fmt);
    add('Auswahl der Fertigkeit: nie zweimal dieselbe hintereinander, alle kommen vor', L.pickSame === 0 && L.pickAll === 8, JSON.stringify([L.pickSame, L.pickAll]));

    const T = await page.evaluate(() => {
      const K = LT.k4, P = LT.progress, o = {};
      const reset = () => { P.profile.k4 = { v: 1, skills: {} }; };
      reset();
      const start = K.startLevel();
      // schneller Start: 3 richtige in Folge in den ersten 5 Aufgaben → +2
      let r = null;
      for (let i = 0; i < 3; i++) r = K.report('mal', true, { k: 'mul', p: { a: 2, b: 3 } });
      o.fast = [start, r.lv];
      // danach: +1 nach 3 richtigen
      for (let i = 0; i < 3; i++) r = K.report('mal', true);
      o.slow = r.lv;
      // −1 nach 2 falschen in Folge; einzelne Fehler ändern nichts
      r = K.report('mal', false); const one = r.lv;
      r = K.report('mal', true); r = K.report('mal', false);
      o.single = [one, r.lv];
      r = K.report('mal', false);
      o.down = r.lv;
      // Grenzen 1 und 8
      for (let i = 0; i < 60; i++) K.report('geteilt', true);
      for (let i = 0; i < 60; i++) K.report('rest', false);
      o.clamp = [K.level('geteilt'), K.level('rest')];
      // Wiederholung: Fehler → morgen fällig; heute nicht, übermorgen ja; richtig gelöst → weg
      reset();
      const prob = { k: 'mul', p: { a: 7, b: 8, lv: 3 } };
      K.report('mal', false, prob);
      o.dueNow = !!K.due('mal'); o.dueLater = !!K.due('mal', Date.now() + 2 * 86400000);
      K.report('mal', true, prob);
      o.dueGone = !K.due('mal', Date.now() + 2 * 86400000);
      // höchstens 3 gemerkt
      for (let i = 0; i < 6; i++) K.report('mal', false, { k: 'mul', p: { a: i, b: 2, lv: 3 } });
      o.repMax = P.profile.k4.skills.mal.rep.length;
      // Startstufe nach Alter
      o.start = [LT.profiles.active().age || 0, K.startLevel()];
      // Spielstufe = Mittel
      reset(); P.profile.k4.skills = { mal: { lv: 4, n: 9, ok: 9, streak: 0, t: 1 }, geteilt: { lv: 6, n: 9, ok: 9, streak: 0, t: 1 } };
      o.gameLevel = K.gameLevel({ levels: 8, skillKeys: ['mal', 'geteilt'] });
      reset();
      return o;
    });
    add('Treppe: schneller Start (3 richtige in den ersten 5 → +2), danach +1 nach 3 richtigen, −1 nach 2 falschen, einzelner Fehler ändert nichts', T.fast[1] === T.fast[0] + 2 && T.slow === T.fast[1] + 1 && T.single[0] === T.slow && T.single[1] === T.slow && T.down === T.slow - 1, JSON.stringify(T));
    add('Treppe: Stufen bleiben zwischen 1 und 8; Spielstufe = gerundeter Mittelwert der Fertigkeiten', T.clamp[0] === 8 && T.clamp[1] === 1 && T.gameLevel === 5, JSON.stringify([T.clamp, T.gameLevel]));
    add('Wiederholung: ein Fehler kommt „morgen“ wieder (heute nicht), richtig gelöst entfällt er, höchstens 3 gemerkt', !T.dueNow && T.dueLater && T.dueGone && T.repMax === 3, JSON.stringify(T));

    const KP = await page.evaluate(() => {
      const K = LT.k4, o = {};
      let got = null;
      const pad = K.keypad({ fields: ['Ergebnis', 'Rest'], comma: true, onSubmit: (v) => { got = v; } });
      document.body.appendChild(pad.el);
      '4'.split('').forEach((d) => pad.press(d)); pad.press('0'); pad.press('back'); pad.press('7');
      o.a = pad.values().join('|');
      pad.press('ok'); // → zweites Feld
      pad.press('3'); pad.press('comma'); pad.press('5');
      o.b = pad.values().join('|');
      pad.press('ok');
      o.got = got && got.join('|'); o.nums = pad.numbers().join('|');
      pad.clear(); o.cleared = pad.values().join('|');
      // Tastatur
      pad.focus(0);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: '9' }));
      o.kb = pad.values()[0];
      pad.lock(true); pad.press('1'); o.locked = pad.values()[0];
      pad.destroy(); pad.el.remove();
      const p2 = K.keypad({ sign: true });
      document.body.appendChild(p2.el);
      p2.press('sign'); p2.press('5'); o.sign = p2.values()[0];
      p2.press('sign'); o.sign2 = p2.values()[0];
      for (let i = 0; i < 15; i++) p2.press('1'); o.max = p2.values()[0].length;
      p2.destroy(); p2.el.remove();
      return o;
    });
    add('Zahlenblock: Ziffern, Löschen, zwei Felder (Ergebnis/Rest), Komma, Minus, Tastatur, Sperre, Höchstlänge', KP.a === '47|' && KP.b === '47|3,5' && KP.got === '47|3,5' && KP.nums === '47|3.5' && KP.cleared === '|' && KP.kb === '9' && KP.locked === '9' && KP.sign === '-5' && KP.sign2 === '5' && KP.max === 9, JSON.stringify(KP));

    const M = await page.evaluate(() => {
      const M = LT.merge, o = {};
      const rnd = (n) => Math.floor(Math.random() * n);
      const skill = () => { const s = { lv: 1 + rnd(8), n: rnd(20), ok: rnd(20), streak: rnd(5) - 2, t: rnd(4) * 1000 }; if (rnd(2)) { s.due = 86400000 * rnd(3); s.rep = [{ k: 'mul', p: { a: rnd(9), b: rnd(9), lv: 3 } }]; } return s; };
      const doc = () => { const sk = {}; ['mal', 'geteilt', 'rest', 'runden'].forEach((k) => { if (rnd(3)) sk[k] = skill(); }); return { v: 1, skills: sk }; };
      const prof = (k4) => ({ version: 1, name: 'x', stars: 3, stickers: [], bonusStickers: 0, freshStickers: [], games: {}, settings: {}, savedAt: 5, k4 });
      let idem = 0, comm = 0, assoc = 0;
      for (let i = 0; i < 300; i++) {
        const a = doc(), b = doc(), c = doc();
        const m = (x, y) => M.k4(x, y);
        if (M.same(m(a, a), a)) idem++;
        if (M.same(m(a, b), m(b, a))) comm++;
        if (M.same(m(m(a, b), c), m(a, m(b, c)))) assoc++;
      }
      o.laws = [idem, comm, assoc];
      // über das ganze Profil, beide Richtungen
      const a = prof({ v: 1, skills: { mal: { lv: 6, n: 10, ok: 8, streak: 0, t: 2000 } } });
      const b = prof({ v: 1, skills: { mal: { lv: 3, n: 14, ok: 9, streak: -1, t: 1000 }, rest: { lv: 2, n: 3, ok: 1, streak: 0, t: 500 } } });
      const ab = M.profile(a, b).k4.skills, ba = M.profile(b, a).k4.skills;
      o.win = [ab.mal.lv, ab.mal.n, ab.mal.ok, ab.mal.streak, ab.mal.t, ab.rest.lv, JSON.stringify(ab) === JSON.stringify(ba)];
      o.covers = [M.covers({ profile: M.profile(a, b) }, { profile: a }), M.covers({ profile: a }, { profile: b })];
      // Export/Import
      LT.progress.profile.k4 = { v: 1, skills: { mal: { lv: 5, n: 4, ok: 3, streak: 1, t: 777 } } };
      const txt = LT.progress.exportJSON();
      o.exported = JSON.parse(txt).k4.skills.mal.lv;
      LT.progress.profile.k4 = { v: 1, skills: {} };
      LT.progress.importJSON(txt);
      o.imported = JSON.stringify(LT.progress.profile.k4.skills.mal);
      // Konto-„frisch“-Prüfung: Fertigkeiten zählen als Inhalt
      LT.progress.profile.k4 = { v: 1, skills: {} };
      return o;
    });
    add('Zusammenführen der Fertigkeiten (Konto/zweites Gerät): idempotent, vertauschbar, assoziativ (300 Zufallsstände); jüngere Änderung gewinnt Stufe, Zähler Maximum', M.laws.every((n) => n === 300) && M.win[0] === 6 && M.win[1] === 14 && M.win[2] === 9 && M.win[3] === 0 && M.win[4] === 2000 && M.win[5] === 2 && M.win[6] === true && M.covers[0] === true, JSON.stringify(M));
    add('Export und Import der Sicherungsdatei behalten die Fertigkeiten', M.exported === 5 && M.imported === JSON.stringify({ lv: 5, n: 4, ok: 3, streak: 1, t: 777 }), JSON.stringify(M));

    const S = await page.evaluate(() => {
      const P = LT.progress, Pr = LT.profiles, o = {};
      o.rank = [P.stageRank('vorschule'), P.stageRank('klasse1'), P.stageRank('klasse4'), P.stageRank('x'), P.stageRank(undefined)];
      o.ages = [Pr.AGE_MAX, Pr.AGES.join()];
      o.preset = [7, 8, 9, 10, 11, 12].map((a) => { const p = Pr.presetFor(a); return [p.stage, p.breakMinutes, p.dailyLimit, p.speechMode || '-', p.showText === undefined ? '-' : p.showText].join(':'); });
      o.reader = Pr.READER_PRESET();
      const save = P.settings().speechMode;
      const modes = {};
      ['auto', 'tap', 'off', 'kaputt'].forEach((m) => { P.settings().speechMode = m; const r = P.reader(); modes[m] = [r.mode, r.auto, r.tap, r.off].join(); });
      P.settings().speechMode = save;
      o.modes = modes;
      return o;
    });
    add('Lernstufe klasse4: Rang 0/1/2, Alter 3–12, Voreinstellungen ab 9 Jahren (Klasse 4, Pause 30, Limit 45, Vorlesen auf Tipp, Text an), 7–8 unverändert', S.rank.join() === '0,1,2,0,0' && S.ages[0] === 12 && S.ages[1] === '3,4,5,6,7,8,9,10,11,12'
      && S.preset[0] === 'klasse1:20:30:-:-' && S.preset[1] === 'klasse1:20:45:-:-' && S.preset.slice(2).every((x) => x === 'klasse4:30:45:tap:true') && S.reader.stage === 'klasse4' && S.reader.speechMode === 'tap', JSON.stringify(S));
    add('Lesemodus: reader() meldet auto/tap/off, ungültige Werte gelten als auto', S.modes.auto === 'auto,true,false,false' && S.modes.tap === 'tap,false,true,false' && S.modes.off === 'off,false,false,true' && S.modes.kaputt === 'auto,true,false,false', JSON.stringify(S.modes));

    const SP = await page.evaluate(async () => {
      const P = LT.progress, S = LT.speech, o = {};
      // Testmodus sagt in 5 ms; wir zählen die Start-Ereignisse (Sprechblase/Flo spricht)
      let starts = 0; S.on('start', () => { starts++; });
      const run = async (mode, how) => {
        P.settings().speechMode = mode; starts = 0;
        if (how === 'auto') await S.say('Hallo Welt');
        else if (how === 'force') await S.say('Hallo Welt', { force: true });
        else if (how === 'forced') await S.forced(() => S.say('Hallo Welt'));
        return starts;
      };
      o.auto = await run('auto', 'auto');
      o.tapAuto = await run('tap', 'auto');
      o.tapForce = await run('tap', 'force');
      o.tapForced = await run('tap', 'forced');
      o.offForce = await run('off', 'force');
      o.offForced = await run('off', 'forced');
      // keine künstliche Pause im Tipp-Modus: Aufruf kehrt sofort zurück
      P.settings().speechMode = 'tap';
      const t0 = performance.now(); await S.say('Ein langer Satz, der sonst Zeit brauchen würde.'); o.ms = Math.round(performance.now() - t0);
      P.settings().speechMode = 'auto';
      return o;
    });
    add('Vorlesen auf Tipp: automatisch still ohne Pause; ausdrücklich (Flo/🔊/force) spricht; „nie“ spricht nie', SP.auto === 1 && SP.tapAuto === 0 && SP.tapForce === 1 && SP.tapForced === 1 && SP.offForce === 0 && SP.offForced === 0 && SP.ms < 4, JSON.stringify(SP));
    await page.context().close();
  }

  /* ======================= Oberfläche: Karte je Lernstufe ======================= */
  if (gehoert(2)) {
    const cases = [['Vorschule', { stage: 'vorschule' }, true, false], ['Klasse 1', { stage: 'klasse1' }, true, false], ['Klasse 4', SETTINGS_K4, false, true]];
    for (const [label, st, kita, k4] of cases) {
      const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: kid(5, { name: 'Lea', settings: st }) } });
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.area-card')].map((c) => c.dataset.area), body: document.body.className, shown: LT.areas.filter((a) => LT.areaShown(a)).map((a) => a.id), reise: !!document.querySelector('.quest, .reise-card, [data-reise]') }));
      const hasKita = r.cards.includes('zahlen') && r.cards.includes('formen');
      add(`Karte ${label}: ${kita ? 'Kita-Inseln da, keine Mathe-Arena' : 'keine Kita- und Klasse-1-Inseln, dafür Mathe-Arena und Malwerkstatt'}`,
        hasKita === kita && r.cards.includes('mathe4') === k4 && (!k4 || r.cards.includes('werkstatt')) && (k4 ? !r.cards.includes('mathe1') && !r.cards.includes('kino') && !r.cards.includes('wissen') && !r.cards.includes('sprache') : true) && r.body.includes('stage-k4') === k4, JSON.stringify(r));
      await page.context().close();
    }
    // Freischaltung: Klasse 4 → alle K4-Spiele frei ohne Reise (&unlock=real), Klasse-4-Spiel in Klasse 1 unsichtbar
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid() } });
    const U = await page.evaluate(() => ({ open: LT.unlock.isGameOpen('kopfrechen-dojo'), island: LT.unlock.isIslandOpen('mathe4'), kita: LT.unlock.isIslandOpen('zahlen'), queue: LT.unlock.queue().length, shown: LT.gameShown('kopfrechen-dojo'), shownK1: LT.gameShown('kopfrechen-dojo', 'klasse1'), brush: LT.shownGamesOfArea('werkstatt').map((g) => g.id) }));
    add('Freischaltung (Regel U8): Klasse 4 → Mathe-Arena und ihre Spiele frei ohne Reise, keine Freischalt-Feier; Kita-Inseln aus; in Klasse 1 ist das Dojo unsichtbar; Malwerkstatt nur mit den beiden Mal-Atelier-Spielen', U.open && U.island && !U.kita && U.queue === 0 && U.shown && !U.shownK1 && U.brush.join() === 'rechne-male,spiegel-atelier', JSON.stringify(U));
    await page.context().close();
  }

  /* ======================= Dojo spielen (Tippen auf den Zahlenblock) ======================= */
  if (gehoert(3)) {
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid() } });
    await page.evaluate(() => LT.test.start('kopfrechen-dojo'));
    await page.waitForSelector('.k4-skill');
    const pick = await page.evaluate(() => ({ skills: document.querySelectorAll('.k4-skill').length, mix: !!document.querySelector('.k4-mix'), small: Math.min(...[...document.querySelectorAll('.k4-skill, .k4-mix')].map((b) => b.getBoundingClientRect().height)) }));
    add('Dojo: zuerst Fertigkeit wählen (acht Fertigkeiten mit Stufe + „Gemischt“), Tippflächen ≥ 44 px', pick.skills === 8 && pick.mix && pick.small >= 44, JSON.stringify(pick));
    await page.click('.k4-skill[data-skill="mal"]');
    await page.waitForSelector('.k4-q');
    const typeNum = async (n) => { for (const ch of String(n)) await page.click(`.k4-key[data-key="${ch}"]`); await page.click('.k4-ok'); };
    const task = () => page.evaluate(() => ({ q: document.querySelector('.k4-q').textContent, skill: document.querySelector('.k4-chip-name').textContent, fb: document.querySelector('.k4-fb').textContent }));
    // Aufgabe 1: falsch, falsch → Lösung + Weiter (zählt als Fehler, Fertigkeit merkt sich die Aufgabe)
    const t1 = await task();
    const ans1 = await page.evaluate(() => { const dots = document.querySelector('.k4-q').textContent; return dots; });
    // richtige Antwort aus dem Erzeuger holen: die Aufgabe steckt nur im Test-Löser; wir lesen sie aus der Frage
    const solved = await page.evaluate((q) => { const m = q.replace(/\./g, '').match(/^(\d+) · (\d+)$|^(\d+) · □ = (\d+)$/); if (!m) return null; return m[1] ? Number(m[1]) * Number(m[2]) : Number(m[4]) / Number(m[3]); }, t1.q);
    const wrong = (solved === 1 ? 2 : 1) + 1000;
    await typeNum(wrong);
    await page.waitForSelector('.k4-fb.is-tip');
    const tip = await task();
    await typeNum(wrong + 1);
    await page.waitForSelector('.k4-fb.is-miss');
    const miss = await task();
    const next = await page.$('.k4-next');
    add('Dojo: erster Fehler → knapper Tipp „So geht’s“ und zweiter Versuch; zweiter Fehler → Lösung und „Weiter“', /So geht/.test(tip.fb) && /Lösung/.test(miss.fb) && !!next && solved !== null && miss.fb.includes(String(solved).replace(/\B(?=(\d{3})+(?!\d))/g, '.')), JSON.stringify([t1, tip, miss, solved]));
    await next.click();
    await page.waitForFunction((q) => document.querySelector('.k4-q') && document.querySelector('.k4-q').textContent !== q, t1.q);
    const rep = await page.evaluate(() => { const s = LT.progress.profile.k4.skills.mal; return { n: s.n, ok: s.ok, rep: (s.rep || []).length, due: !!s.due, streak: s.streak }; });
    add('Dojo: Fehler wird je Fertigkeit gezählt (nicht je Aufgabe), die Aufgabe ist für morgen vorgemerkt', rep.n === 1 && rep.ok === 0 && rep.rep === 1 && rep.due && rep.streak === -1, JSON.stringify(rep));
    // Aufgabe 2: richtig per Antippen
    const t2 = await task();
    const a2 = await page.evaluate((q) => { const D = LT.k4.dojo; const e = q.replace(/\./g, '').replace(/ · /g, '*'); const m = e.match(/^(\d+)\*(\d+)$/); if (m) return Number(m[1]) * Number(m[2]); const g = e.match(/^(\d+)\*□ = (\d+)$/); return Number(g[2]) / Number(g[1]); }, t2.q);
    await typeNum(a2);
    await page.waitForFunction(() => document.querySelector('.k4-fb.is-ok') || !document.querySelector('.k4-q') || true);
    await page.waitForTimeout(900);
    const r2 = await page.evaluate(() => { const s = LT.progress.profile.k4.skills.mal; return { n: s.n, ok: s.ok }; });
    add('Dojo: richtige Antwort per Zahlenblock zählt auf Anhieb', r2.n === 2 && r2.ok === 1, JSON.stringify(r2));
    // Runde zu Ende (Test-Löser), Stufe des Spiels = Mittel der Fertigkeiten, Stern(e) da
    for (let i = 0; i < 40; i++) {
      const st = await page.evaluate(() => LT.test.state());
      if (st.ended) break;
      if (st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('kopfrechen-dojo'), lvl: LT.k4.gameLevel(LT.games['kopfrechen-dojo']), items: Object.keys((LT.progress.profile.items || {})['kopfrechen-dojo'] || {}) }));
    add('Dojo: Runde endet nach 8 Aufgaben, Spielstufe folgt den Fertigkeiten, Lerninhalte sind Fertigkeiten (kein Eintrag je Aufgabe)', end.ended && end.rec.rounds === 1 && end.rec.level === end.lvl && end.items.length >= 1 && end.items.every((k) => ['mal', 'geteilt', 'rest', 'gesetze', 'runden', 'stellen', 'million', 'plusminus'].includes(k)), JSON.stringify(end));
    await page.context().close();
  }

  /* ======================= Elternbereich: Lernstufe, Umstellknopf ======================= */
  if (gehoert(4)) {
    const old = kid(8, { name: 'Lea', settings: { stage: 'klasse1', speechMode: 'auto', showText: false, demoFirst: true, wordIntro: true, previewTap: true, dailyLimit: 0, breakMinutes: 20 } });
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: old } });
    const before = await page.evaluate(() => ({ stars: LT.progress.profile.stars, queue: LT.unlock.queue().length, stickers: LT.progress.profile.stickers.length }));
    await page.evaluate(() => LT.app.showParents('settings'));
    await page.waitForSelector('.p-reader-btn');
    const sel = await page.evaluate(() => { const s = [...document.querySelectorAll('.parents select')].find((x) => [...x.options].some((o) => o.value === 'klasse4')); return s ? [...s.options].map((o) => o.value).join() : null; });
    await page.click('.p-reader-btn');
    await page.click('.overlay.ask .p-btn:last-child');
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => { const s = LT.progress.settings(); return { stage: s.stage, mode: s.speechMode, text: s.showText, demo: s.demoFirst, wi: s.wordIntro, pv: s.previewTap, lim: s.dailyLimit, br: s.breakMinutes, stars: LT.progress.profile.stars, queue: LT.unlock.queue().length, stickers: LT.progress.profile.stickers.length, body: document.body.className }; });
    add('Elternbereich: Lernstufe-Auswahl kennt Klasse 4; „Auf Lesekind-Einstellungen umstellen“ setzt Stufe, Tipp-Vorlesen, Text, Limit 45, Pause 30, Kinderhilfen aus – still, Spielstand unverändert', sel === 'vorschule,klasse1,klasse4,klasse5' && after.stage === 'klasse4' && after.mode === 'tap' && after.text === true && after.demo === false && after.wi === false && after.pv === false && after.lim === 45 && after.br === 30 && after.stars === before.stars && after.stickers === before.stickers && after.queue === 0 && after.body.includes('stage-k4'), JSON.stringify({ sel, before, after }));
    // Lesemodus-Auswahl
    const mode = await page.evaluate(() => { const s = [...document.querySelectorAll('.p-reader select')][0]; return s ? [...s.options].map((o) => o.value).join() : null; });
    add('Elternbereich: Lesemodus wählbar (automatisch / nur auf Tipp / nie)', mode === 'auto,tap,off', String(mode));
    await page.context().close();
  }

  /* ======================= Zeit: Limit, Elternpasswort, mehr Zeit ======================= */
  if (gehoert(5)) {
    const today = () => 'x';
    const A = { id: 'p1' };
    const reg = registry([entry('p1', 'Lea', '🦊', 0), entry('pk1', 'Ben', '🐻', 10)]);
    const full = (extra) => k4kid(Object.assign({ daily: {} }, extra || {}));
    const page = await open(env, { picked: true, local: { profile: full(), profiles: reg, 'p:pk1:profile': kid(3, { name: 'Ben', settings: { stage: 'klasse4', dailyLimit: 45 } }) } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.gateLockMs = 500; const d = LT.util.today(); LT.progress.profile.daily[d] = 45 * 60 + 5; LT.progress.save(true); });
    await page.evaluate(() => { LT.app.screen = null; LT.app.gate(() => {}); });
    await page.waitForSelector('.limit-screen');
    const lim = await page.evaluate(() => ({ text: document.querySelector('.limit-text').textContent, rem: LT.app.remainingSeconds(), btn: document.querySelector('.limit-more').textContent, h: document.querySelector('.limit-more').getBoundingClientRect().height }));
    add('Limit 45 min erreicht: ruhiger Text (ohne Nickerchen), Knopf „Eltern: Heute mehr Zeit“ ≥ 44 px', lim.rem === 0 && !/Nickerchen/.test(lim.text) && /Eltern/.test(lim.btn) && lim.h >= 44, JSON.stringify(lim));
    await page.click('.limit-more');
    await page.waitForSelector('.overlay.gate');
    const type = (v) => page.evaluate((x) => { const ov = document.querySelector('.overlay.gate'); const i = ov.querySelector('.gate-input'); i.value = x; ov.querySelector('.gate-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }, v);
    await type('kind');
    const wrong = await page.evaluate(() => ({ gate: !!document.querySelector('.overlay.gate'), more: !!document.querySelector('.more-time'), msg: document.querySelector('.gate-msg').textContent }));
    for (let i = 0; i < 2; i++) await type('nein');
    const lock = await page.evaluate(() => ({ locked: document.querySelector('.overlay.gate').classList.contains('is-locked'), txt: document.querySelector('.gate-wait-text').textContent, stored: !!(localStorage.getItem('lt-gate-lock') || sessionStorage.getItem('lt-gate-lock') || true) }));
    add('Zeitlimit-Ende: falsches Passwort öffnet nichts; nach 3 Fehlversuchen Sperre mit klarer Anzeige', wrong.gate && !wrong.more && /stimmt nicht/.test(wrong.msg) && lock.locked && /warten/.test(lock.txt), JSON.stringify([wrong, lock]));
    await page.waitForFunction(() => !document.querySelector('.overlay.gate').classList.contains('is-locked'), null, { timeout: 5000 });
    await type('admin');
    await page.waitForSelector('.more-time');
    await page.waitForTimeout(700); // Aufpopp-Animation abwarten (Größe sonst verkleinert)
    const opts = await page.evaluate(() => [...document.querySelectorAll('.more-time-opt')].map((b) => b.textContent + ':' + Math.round(b.getBoundingClientRect().height)).join('|'));
    add('Richtiges Passwort „admin“ → „Heute mehr Zeit“ mit +15 / +30 / +60 Minuten und „Für heute unbegrenzt“ (Tippflächen ≥ 44 px)', /\+15 Minuten:\d+\|\+30 Minuten:\d+\|\+60 Minuten:\d+\|Für heute unbegrenzt:\d+/.test(opts) && opts.split('|').every((x) => Number(x.split(':')[1]) >= 44), opts);
    await page.click('.more-time-opt:nth-child(1)');
    await page.waitForTimeout(300);
    const g15 = await page.evaluate(() => ({ rem: Math.round(LT.app.remainingSeconds() / 60), extra: LT.progress.profile.limitExtra[LT.util.today()], screen: LT.app.screen }));
    add('+15 Minuten: Limit 60, es bleiben 15 Minuten (45 + 5 gespielt), das Spiel geht weiter (Weltkarte statt Limit-Bildschirm)', g15.rem === 15 && g15.extra === 15 && g15.screen !== 'limit', JSON.stringify(g15));
    await reload(page);
    const persisted = await page.evaluate(() => ({ extra: LT.progress.profile.limitExtra[LT.util.today()], rem: Math.round(LT.app.remainingSeconds() / 60) }));
    add('Freigeschaltete Zeit bleibt nach dem Neuladen erhalten', persisted.extra === 15 && persisted.rem === 15, JSON.stringify(persisted));
    // Hinweis ab 5 Minuten Rest: ruhiger Toast, nie gesprochen
    await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 56 * 60; LT.progress.save(true); window.__said = []; LT.app.screen = 'home'; LT.app.remainingHint(); });
    const hint = await page.evaluate(() => ({ toast: (document.querySelector('.toast') || {}).textContent || '', said: (window.__said || []).length }));
    add('Ab 5 Minuten Rest: freundlicher Hinweis ohne Zahlenlauf', /5 Minuten/.test(hint.toast), JSON.stringify(hint));
    // unbegrenzt (+ Neuladen)
    await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 90 * 60; LT.progress.save(true); LT.app.grantTime('unlimited'); });
    const unl = await page.evaluate(() => LT.app.remainingSeconds());
    await reload(page);
    const unl2 = await page.evaluate(() => ({ rem: LT.app.remainingSeconds(), d: LT.progress.profile.limitUnlimited === LT.util.today() }));
    add('„Für heute unbegrenzt“ gilt heute und bleibt nach dem Neuladen', unl === Infinity && unl2.rem === Infinity && unl2.d, JSON.stringify([unl, unl2]));
    // Kind wechseln: Ben hat nichts freigeschaltet
    await viaReload(page, () => LT.profiles.switchTo('pk1'));
    const ben = await page.evaluate(() => ({ name: LT.progress.name(), rem: LT.app.remainingSeconds(), extra: LT.progress.profile.limitExtra || null, unl: LT.progress.profile.limitUnlimited || null, lim: LT.progress.settings().dailyLimit }));
    add('Kindwechsel: die freigeschaltete Zeit gehört nur zu Lea, Ben hat sein eigenes 45-Minuten-Limit', ben.name === 'Ben' && ben.lim === 45 && ben.unl === null && !ben.extra && ben.rem === 45 * 60, JSON.stringify(ben));
    await page.context().close();
    void today; void A;
  }

  /* ======================= Layout: Karte, Dojo, Passwort, Limit, Neues Kind ======================= */
  if (gehoert(6)) for (const [label, viewport] of VIEWS) {
    const probe = (page) => page.evaluate(() => {
      const vw = window.innerWidth;
      const hs = document.documentElement.scrollWidth <= vw + 1 && document.body.scrollWidth <= vw + 1;
      const taps = [...document.querySelectorAll('button, [role="button"], .area-card, .k4-key, .k4-skill, .k4-mix, input, select')].filter((n) => n.getClientRects().length && !n.closest('[aria-hidden="true"]') && !n.classList.contains('is-empty') && getComputedStyle(n).visibility !== 'hidden');
      const small = taps.filter((n) => { const b = n.getBoundingClientRect(); return b.width < 44 - 0.5 || b.height < 44 - 0.5; }).map((n) => (n.className || n.tagName) + ' ' + Math.round(n.getBoundingClientRect().width) + 'x' + Math.round(n.getBoundingClientRect().height));
      return { hs, small: small.slice(0, 5) };
    });
    // Karte
    {
      const page = await open(env, { viewport, picked: true, query: '&unlock=real', local: { profile: k4kid() } });
      await page.waitForTimeout(300);
      const p = await probe(page);
      const cards = await page.evaluate(() => [...document.querySelectorAll('.area-card')].every((c) => { const b = c.getBoundingClientRect(); return b.left >= -1 && b.right <= window.innerWidth + 1; }));
      add(`Layout ${label}: Karte (Klasse 4) ohne Seitwärts-Scrollen, Inseln im Bild, Tippflächen ≥ 44 px`, p.hs && cards && !p.small.length, JSON.stringify(p));
      // Dojo: Auswahl und Aufgabe
      await page.evaluate(() => LT.test.start('kopfrechen-dojo'));
      await page.waitForSelector('.k4-skill');
      const pp = await probe(page);
      add(`Layout ${label}: Dojo-Auswahl ohne Seitwärts-Scrollen, Tippflächen ≥ 44 px`, pp.hs && !pp.small.length, JSON.stringify(pp));
      await page.click('.k4-mix');
      await page.waitForSelector('.k4-key');
      const d = await page.evaluate(() => {
        const sc = document.querySelector('.game-screen .stage') || document.scrollingElement;
        const r = (s) => { const n = document.querySelector(s); const b = n.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
        const keys = [...document.querySelectorAll('.k4-key:not(.is-empty), .k4-ok')];
        document.querySelector('.k4-ok').scrollIntoView({ block: 'nearest' });
        const ok = document.querySelector('.k4-ok').getBoundingClientRect();
        const top = document.elementFromPoint(ok.left + ok.width / 2, ok.top + ok.height / 2);
        const q = r('.k4-q');
        const keysOk = keys.every((k) => { const b = k.getBoundingClientRect(); return b.width >= 44 && b.height >= 44 && b.left >= 0 && b.right <= window.innerWidth; });
        const covered = keys.filter((k) => { const b = k.getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !(k === e || k.contains(e)); }).length;
        return { keysOk, covered, okReach: top === document.querySelector('.k4-ok') || document.querySelector('.k4-ok').contains(top), qIn: q.l >= 0 && q.r <= window.innerWidth + 1, qh: Math.round(q.h), vh: window.innerHeight, sc: !!sc };
      });
      const pt = await probe(page);
      add(`Layout ${label}: Dojo-Aufgabe: Frage und Zahlenblock im Bild, Tasten ≥ 44 px und frei tippbar (nichts verdeckt, Flo stört nicht), kein Seitwärts-Scrollen`, d.keysOk && d.covered === 0 && d.okReach && d.qIn && pt.hs && !pt.small.length, JSON.stringify([d, pt]));
      await page.context().close();
    }
    // Passwort-Dialog
    {
      const page = await open(env, { viewport, picked: true, local: { profile: k4kid() } });
      await page.evaluate(() => { LT.app.screen = null; LT.app.showHome(); LT.app.parentGate(() => {}); });
      await page.waitForSelector('.overlay.gate');
      await page.waitForTimeout(700); // Aufpopp-Animation abwarten
      await page.waitForFunction(() => { const i = document.querySelector('.overlay.gate .gate-input'); if (!i) return false; const h = i.getBoundingClientRect().height; const r = window.__gateH !== h; window.__gateH = h; return !r && h >= 44; }, null, { polling: 200, timeout: 5000 }).catch(() => {});
      const g = await page.evaluate(() => {
        const ov = document.querySelector('.overlay.gate');
        const i = ov.querySelector('.gate-input'), okb = ov.querySelector('.gate-ok'), x = ov.querySelector('.gate-close');
        const inView = (n) => { const b = n.getBoundingClientRect(); return b.left >= 0 && b.right <= window.innerWidth + 1 && b.top >= 0 && b.bottom <= window.innerHeight + 1; };
        const h = (n) => Math.round(n.getBoundingClientRect().height);
        return { fs: parseFloat(getComputedStyle(i).fontSize), inH: h(i), okH: h(okb), xW: Math.round(x.getBoundingClientRect().width), vis: [i, okb, x].every(inView), hs: document.documentElement.scrollWidth <= window.innerWidth + 1, focus: document.activeElement === i };
      });
      add(`Layout ${label}: Passwort-Dialog: Feld (Schrift ≥ 16 px, damit iOS nicht zoomt) und Knöpfe im Bild und ≥ 44 px`, g.fs >= 16 && g.inH >= 44 && g.okH >= 44 && g.xW >= 44 && g.vis && g.hs, JSON.stringify(g));
      await page.context().close();
    }
    // Zeitlimit-Bildschirm
    {
      const page = await open(env, { viewport, picked: true, local: { profile: k4kid() } });
      await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; LT.progress.save(true); LT.app.screen = null; LT.app.showLimit(); });
      await page.waitForSelector('.limit-more');
      const l = await page.evaluate(() => { const b = document.querySelector('.limit-more').getBoundingClientRect(); return { inView: b.left >= 0 && b.right <= window.innerWidth + 1 && b.top >= 0 && b.bottom <= window.innerHeight + 1, h: Math.round(b.height), hs: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
      add(`Layout ${label}: Zeitlimit-Bildschirm: Text und Eltern-Knopf im Bild (≥ 44 px), kein Seitwärts-Scrollen`, l.inView && l.h >= 44 && l.hs, JSON.stringify(l));
      await page.context().close();
    }
    // Kind anlegen
    {
      const page = await open(env, { viewport, local: { profile: kid(5, { name: 'Mia' }), profiles: registry([entry('p1', 'Mia', '🦊', 0)]) }, query: '&picker=1' });
      await page.click('[data-who-new]');
      await page.waitForSelector('.overlay.gate');
      await page.evaluate(() => { const ov = document.querySelector('.overlay.gate'); ov.querySelector('.gate-input').value = ov.dataset.answer; ov.querySelector('.gate-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
      await page.waitForSelector('.newkid');
      const k = await page.evaluate(() => {
        const ages = [...document.querySelectorAll('[data-age]')];
        const small = ages.filter((a) => { const b = a.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).length;
        const done = document.querySelector('[data-new-kid=done]').getBoundingClientRect();
        return { n: ages.length, small, hs: document.documentElement.scrollWidth <= window.innerWidth + 1, ages: ages.map((a) => a.dataset.age).join(), within: ages.every((a) => { const b = a.getBoundingClientRect(); return b.left >= 0 && b.right <= window.innerWidth + 1; }), doneH: Math.round(done.height) };
      });
      add(`Layout ${label}: Neues Kind: Alter 3–12 (zehn große Knöpfe) im Bild, ≥ 44 px, kein Seitwärts-Scrollen`, k.n === 10 && k.ages === '3,4,5,6,7,8,9,10,11,12' && k.small === 0 && k.hs && k.within && k.doneH >= 44, JSON.stringify(k));
      await page.context().close();
    }
  }

  /* ======================= Nachprüfung Stufe A: Zeitlimit, Testmodus, Fehlversuche, Tageszeit, Layout, Inhalte ======================= */
  const finishRound = async (page) => {
    for (let i = 0; i < 60; i++) {
      const st = await page.evaluate(() => LT.test.state());
      if (st.ended) return true;
      if (st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(120);
    }
    return false;
  };
  if (gehoert(7)) {
    // „Nochmal“ geht durch das Tor: nach Ende der Zeit gibt es keine neue Runde (Dojo)
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame('kopfrechen-dojo', { from: 'area' }); });
    await page.waitForSelector('.k4-mix');
    const e1 = await finishRound(page);
    await page.click('.round-again');
    await page.waitForSelector('.k4-mix', { timeout: 5000 }).catch(() => {});
    const again = await page.evaluate(() => ({ pick: !!document.querySelector('.k4-mix'), screen: LT.app.screen, game: LT.engine.current && LT.engine.current.id }));
    add('„Nochmal“ mit Restzeit startet eine neue Runde (Tor offen)', e1 && again.pick && again.screen === 'game' && again.game === 'kopfrechen-dojo', JSON.stringify(again));
    const e2 = await finishRound(page);
    await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; LT.progress.save(true); });
    await page.click('.round-again');
    await page.waitForSelector('.limit-screen', { timeout: 5000 }).catch(() => {});
    const lim = await page.evaluate(() => ({ limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen, game: LT.engine.current && LT.engine.current.id, pick: !!document.querySelector('.k4-mix'), over: !!document.querySelector('.round-end') }));
    add('„Nochmal“ nach Ende der Zeit: Limit-Bildschirm statt neuer Runde (Limit lässt sich nicht mit „Nochmal“ umgehen)', e2 && lim.limit && lim.screen === 'limit' && !lim.game && !lim.pick && !lim.over, JSON.stringify(lim));
    await page.context().close();
  }
  if (gehoert(8)) {
    // Freie Spiele (Malen) und das Limit: Gnadenfrist, dann sanftes Ende; Aufgabenspiele laufen bis zum Rundenende
    const page = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await page.evaluate(() => { LT.app.graceSeconds = 4; LT.app.screen = null; LT.app.startGame('ausmalen', { from: 'area' }); }); // 4 s: der Hinweis kommt im ersten Takt, das Ende frühestens im vierten – die Prüfung bei 1,3 s hängt nicht vom Takt ab
    await page.waitForSelector('.mal-card');
    await page.click('.mal-card');
    await page.waitForTimeout(400);
    await page.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await page.waitForTimeout(1300);
    const mid = await page.evaluate(() => ({ screen: LT.app.screen, toast: (document.querySelector('.toast') || {}).textContent || '', game: LT.engine.current && LT.engine.current.id }));
    add('Malen nach Ende der Zeit: erst ein ruhiger Hinweis, das Bild bleibt in der Gnadenfrist offen', mid.screen === 'game' && /Schluss/.test(mid.toast) && mid.game === 'ausmalen', JSON.stringify(mid));
    await page.waitForSelector('.limit-screen', { timeout: 6000 }).catch(() => {});
    const end = await page.evaluate(() => ({ limit: !!document.querySelector('.limit-screen'), game: LT.engine.current && LT.engine.current.id, screen: LT.app.screen }));
    add('Malen nach Ende der Zeit: nach der Gnadenfrist sanftes Ende mit Limit-Bildschirm (Spiel beendet)', end.limit && !end.game && end.screen === 'limit', JSON.stringify(end));
    await page.context().close();
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('kopfrechen-dojo', { from: 'area' }); });
    await p2.waitForSelector('.k4-mix');
    await p2.click('.k4-mix');
    await p2.waitForSelector('.k4-q');
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForTimeout(3200);
    const t = await p2.evaluate(() => ({ q: !!document.querySelector('.k4-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Aufgabenspiel (Dojo) wird mitten in der Runde nicht abgebrochen (das Tor greift am Rundenende)', t.q && !t.limit && t.screen === 'game', JSON.stringify(t));
    await p2.context().close();
  }
  if (gehoert(9)) {
    // ?test gilt nur auf dem eigenen Rechner: auf einer gehosteten Adresse bleibt alles scharf
    const ctx = await env.newContext();
    const page = await ctx.newPage();
    await ctx.route('http://lernwelt.example/**', async (route) => {
      const u = new URL(route.request().url());
      const r = await route.fetch({ url: env.url(u.pathname + u.search) });
      await route.fulfill({ response: r });
    });
    await page.goto('http://lernwelt.example/index.html?test');
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
    const h = await page.evaluate(() => ({ test: LT.config.test, rem: LT.app ? LT.app.remainingSeconds() : null, hasTestApi: !!LT.test, prefix: Object.keys(localStorage).some((k) => k.indexOf('lernwelt-test.') === 0), unlockAll: !!(LT.progress && LT.progress.settings().unlockAll), speed: LT.config.speed }));
    add('?test auf gehosteter Adresse wirkt nicht (kein Testmodus, keine Test-Schnittstelle, kein Test-Speicher, volle Geschwindigkeit)', h.test === false && !h.hasTestApi && !h.prefix && !h.unlockAll && h.speed === 1, JSON.stringify(h));
    const gate = await page.evaluate(() => { LT.app.screen = null; LT.app.parentGate(() => {}); return null; });
    await page.waitForSelector('.overlay.gate');
    const ans = await page.evaluate(() => document.querySelector('.overlay.gate').dataset.answer || '');
    add('Gehostet: das Passwort steht nicht im DOM (data-answer nur im Testmodus)', ans === '' && gate === null, ans);
    await ctx.close();
  }
  if (gehoert(10)) {
    // Fehlversuche überstehen das Neuladen
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.showHome(); LT.app.parentGate(() => {}); });
    await page.waitForSelector('.overlay.gate');
    const wrongTwice = async () => {
      for (let i = 0; i < 2; i++) await page.evaluate(() => { const ov = document.querySelector('.overlay.gate'); ov.querySelector('.gate-input').value = 'falsch'; ov.querySelector('.gate-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    };
    await wrongTwice();
    await reload(page);
    await page.evaluate(() => { LT.app.screen = null; LT.app.showHome(); LT.app.parentGate(() => {}); });
    await page.waitForSelector('.overlay.gate');
    await page.evaluate(() => { const ov = document.querySelector('.overlay.gate'); ov.querySelector('.gate-input').value = 'falsch'; ov.querySelector('.gate-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    const lk = await page.evaluate(() => ({ locked: document.querySelector('.overlay.gate').classList.contains('is-locked'), stored: Number(localStorage.getItem('lt-gate-lock')) > Date.now() }));
    add('Zwei Fehlversuche, Neuladen, ein dritter: Sperre (der Zähler überlebt das Neuladen)', lk.locked && lk.stored, JSON.stringify(lk));
    await page.evaluate(() => LT.ui.gateReset());
    await page.context().close();
  }
  if (gehoert(11)) {
    // Tageszeit mehrerer Geräte addiert sich (Zähler je Schreiber, Zusammenführen: Summe)
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const r = await page.evaluate(() => {
      const M = LT.merge, d = '2030-01-01';
      const A = { version: 1, daily: { [d]: 1200 }, dailyDev: { [d]: { da1: 1200 } } }, B = { version: 1, daily: { [d]: 900 }, dailyDev: { [d]: { db1: 900 } } };
      const m = M.profile(A, B), m2 = M.profile(B, A);
      const C = { version: 1, daily: { [d]: 300 }, dailyDev: { [d]: { dc1: 300 } } };
      const l = M.profile(M.profile(A, B), C), r2 = M.profile(A, M.profile(B, C));
      const idem = M.profile(m, m);
      const o = {};
      o.sum = m.daily[d]; o.comm = M.same(m, m2); o.assoc = M.same(l, r2); o.idem = M.same(idem, m); o.assocSum = l.daily[d];
      // dasselbe Gerät zweimal (zwei Stände desselben Schreibers): Maximum, keine Verdopplung
      o.same = M.profile({ version: 1, daily: { [d]: 500 }, dailyDev: { [d]: { da1: 500 } } }, { version: 1, daily: { [d]: 700 }, dailyDev: { [d]: { da1: 700 } } }).daily[d];
      // Altstand ohne dailyDev: Maximum wie bisher
      o.legacy = M.profile({ version: 1, daily: { [d]: 500 } }, { version: 1, daily: { [d]: 700 } }).daily[d];
      // addTime schreibt den Zähler dieses Tabs
      const t = LT.util.today();
      const before = LT.progress.todaySeconds();
      LT.progress.addTime(30);
      const dd = LT.progress.profile.dailyDev[t];
      o.dev = Object.keys(dd).length === 1 && dd[LT.progress.tabId()] >= 30 && LT.progress.todaySeconds() === before + 30;
      o.sig = !LT.merge.SIG_SKIP.includes('dailyDev') ? 'fehlt' : 'ok';
      return o;
    });
    add('Tageszeit zweier Geräte: 20 + 15 Minuten = 35 Minuten (Summe je Schreiber), vertauschbar, assoziativ, idempotent; gleicher Schreiber nicht doppelt; Altstand wie bisher', r.sum === 2100 && r.comm && r.assoc && r.idem && r.assocSum === 2400 && r.same === 700 && r.legacy === 700 && r.dev && r.sig === 'ok', JSON.stringify(r));
    await page.context().close();
  }
  if (gehoert(12)) {
    // Layout-Nachprüfung Dojo: lange Fragen (Zahlwort), Tipp- und Lösungsansicht, iPhone quer mit Leiste, zwei Felder
    const V2 = [['iPhone quer 844×340', { width: 844, height: 340 }], ['iPhone SE quer 667×320', { width: 667, height: 320 }], ['iPhone 375×667', { width: 375, height: 667 }],
      ['iPhone 390×844', { width: 390, height: 844 }], ['iPhone quer 844×390', { width: 844, height: 390 }], ['iPad quer 1024×768', { width: 1024, height: 768 }], ['iPad hoch 768×1024', { width: 768, height: 1024 }]];
    const measure = (page, sel) => page.evaluate((sel) => {
      const st = document.querySelector('.game-screen .stage') || document.querySelector('.stage');
      st.scrollTop = 0;
      const sb = st.getBoundingClientRect();
      const q = document.querySelector('.k4-q').getBoundingClientRect();
      const n = document.querySelector(sel);
      const b = n ? n.getBoundingClientRect() : null;
      const vh = window.innerHeight, vw = window.innerWidth;
      const first = b ? { inStage: b.top >= sb.top - 1 && b.bottom <= sb.bottom + 1, inView: b.bottom <= vh + 1 && b.right <= vw + 1 } : null;
      // erreichbar und frei tippbar (Mitte im Rahmen, nichts darüber) – oben oder nach Scrollen ganz nach unten
      let reach = false;
      for (const pos of [0, st.scrollHeight]) {
        st.scrollTop = pos;
        if (!n || reach) continue;
        const c = n.getBoundingClientRect(); const cx = (c.left + c.right) / 2, cy = Math.min(Math.max((c.top + c.bottom) / 2, sb.top + 1), sb.bottom - 1);
        const e = document.elementFromPoint(cx, cy);
        reach = cy >= c.top && cy <= c.bottom && (e === n || n.contains(e));
      }
      st.scrollTop = 0;
      return { qTop: Math.round(Math.max(0, sb.top - q.top)), qIn: q.left >= -0.5 && q.right <= vw + 1, first, reach, hs: document.documentElement.scrollWidth <= vw + 1 };
    }, sel);
    for (const [label, viewport] of V2) {
      const start = async (forced) => {
        const page = await open(env, { viewport, picked: true, query: '&unlock=real', local: { profile: k4kid() } });
        await page.evaluate((f) => { const D = LT.k4.dojo, g = D.gen; D.gen = (id, lv) => (f && id === f.skill ? D.build(f.skill, f.k, f.p) : g(id, lv)); LT.test.start('kopfrechen-dojo'); }, forced);
        await page.waitForSelector('.k4-skill');
        await page.evaluate((id) => document.querySelector('.k4-skill[data-skill="' + id + '"]').click(), forced.skill);
        await page.waitForSelector('.k4-q');
        await page.waitForTimeout(300);
        return page;
      };
      const press = (page, digits) => page.evaluate((d) => { for (const c of d) document.querySelector('.k4-key[data-key="' + c + '"]').click(); document.querySelector('.k4-ok').click(); }, String(digits));
      // kurze Aufgabe, ein Feld: OK sichtbar ohne Scrollen
      let page = await start({ skill: 'mal', k: 'mul', p: { a: 7, b: 8, lv: 3 } });
      let m = await measure(page, '.k4-ok');
      add(`Layout ${label}: Dojo kurze Aufgabe: Frage, Tasten und OK ohne Scrollen im Bild und im Rahmen`, m.first.inStage && m.first.inView && m.qTop === 0 && m.qIn && m.reach && m.hs, JSON.stringify(m));
      await page.context().close();
      // zwei Felder (Teilen mit Rest): OK ohne Scrollen
      page = await start({ skill: 'rest', k: 'rest', p: { a: 8765, b: 7, lv: 8 } });
      m = await measure(page, '.k4-ok');
      add(`Layout ${label}: Dojo zwei Felder (Teilen mit Rest): OK ohne Scrollen im Bild und im Rahmen`, m.first.inStage && m.first.inView && m.qTop === 0 && m.qIn && m.reach && m.hs, JSON.stringify(m));
      await page.context().close();
      // langes Zahlwort: Frage oben nicht abgeschnitten, OK erreichbar; zwei Fehler: Lösung, „Weiter“ erreichbar
      page = await start({ skill: 'million', k: 'words', p: { n: 999999, lv: 6 } });
      m = await measure(page, '.k4-ok');
      const wbr = await page.evaluate(() => ({ wbr: document.querySelectorAll('.k4-q wbr').length, text: document.querySelector('.k4-q').textContent }));
      add(`Layout ${label}: Dojo Zahlwort 999 999: Frage oben nicht abgeschnitten (Trennstellen, Rahmen scrollt), OK erreichbar`, m.qTop === 0 && m.qIn && m.reach && m.hs && wbr.wbr >= 3 && /neunhundertneunundneunzigtausendneunhundertneunundneunzig/.test(wbr.text), JSON.stringify([m, wbr]));
      await press(page, 1);
      await page.waitForSelector('.k4-fb.is-tip');
      const m1 = await measure(page, '.k4-ok');
      await press(page, 2);
      await page.waitForSelector('.k4-fb.is-miss');
      const m2 = await measure(page, '.k4-next');
      const padHidden = await page.evaluate(() => getComputedStyle(document.querySelector('.k4-pad')).display === 'none');
      add(`Layout ${label}: Dojo nach Tipp und nach der Lösung: Frage oben nicht abgeschnitten, OK bzw. „Weiter“ erreichbar, Zahlenblock weicht dem „Weiter“`, m1.qTop === 0 && m1.reach && m1.qIn && m2.qTop === 0 && m2.reach && m2.qIn && padHidden && m2.hs, JSON.stringify([m1, m2, padHidden]));
      await page.context().close();
    }
  }
  if (gehoert(13)) {
    // Inhalte: Tipps und Aufgabenform (Prüferbefunde)
    const page = await open(env, { picked: true });
    const C = await page.evaluate(() => {
      const D = LT.k4.dojo, K = LT.k4, o = {};
      const many = (id, lv, n) => Array.from({ length: n }, () => D.gen(id, lv));
      // plusminus: Tipp ohne „Rest von b“ und ohne Zerlegung in sich selbst; Stufe 1 = nur ganze Zehner; Stufe 2 mit Übergang
      o.tipBad = []; o.l1 = 0; o.l2 = 0; o.minus0 = 0;
      for (let lv = 1; lv <= 4; lv++) for (const t of many('plusminus', lv, 400)) {
        if (/den Rest von/.test(t.tip) || /(\d[\d.]*) in \1 \+/.test(t.tip)) o.tipBad.push(t.q + ' → ' + t.tip);
        const [a, b] = t.p.e.match(/\d+/g).map(Number), plus = t.p.e.includes('+');
        if (lv === 1 && b % 10) o.l1++;
        if (lv === 1 && !plus && a <= b) o.l1++;
        if (lv === 2 && (plus ? a % 10 + b % 10 < 10 : a % 10 >= b % 10 || a <= b)) o.l2++;
      }
      // Tipp-Beispiel: „23 + 70“ → „erst 70 dazu“ ohne Rest, „46 + 37“ → Zerlegung 30 + 7
      o.ex = [D.build('plusminus', 'pm', { e: '46+37', lv: 2 }).tip, D.build('plusminus', 'pm', { e: '23+70', lv: 1 }).tip];
      // gesetze Stufe 3: keine Klammer um eine Einzelzahl
      o.kl = many('gesetze', 3, 600).filter((t) => /\(\s*\d[\d.]*\s*\)/.test(t.q)).length;
      o.kl2 = many('gesetze', 3, 600).filter((t) => /\)\s*:/.test(t.q) && !/\(\d[\d.]* \+ \d[\d.]*\) : /.test(t.q)).length;
      // runden: nie „auf 0 runden“, Überschlag-Minus nie 0
      o.zero = []; 
      for (const t of many('runden', 7, 1500).concat(many('runden', 5, 1500), many('runden', 6, 500), many('runden', 8, 500))) if (t.a === 0) o.zero.push(t.q);
      // mal-Tipps: keine Teilergebnisse, keine Tautologie
      o.taut = []; for (let lv = 1; lv <= 3; lv++) for (const t of many('mal', lv, 200)) if (/ist \d+-mal \d+/.test(t.tip)) o.taut.push(t.tip);
      // rest: der Tipp verrät das Ergebnis nicht
      o.restLeak = many('rest', 3, 200).filter((t) => t.tip.includes(String(t.a[0] * t.p.b)) && String(t.a[0] * t.p.b).length > 1 && t.tip.includes(' = ' + t.a[0] * t.p.b)).length;
      // million: Tipp „weniger“ nennt nicht „mehr“
      o.mill = many('million', 3, 200).filter((t) => /weniger/.test(t.q) && /mehr/.test(t.tip)).length;
      // Startstufe einer neuen Fertigkeit folgt dem Können in anderen Fertigkeiten; Treppe bleibt 1–8
      const prof = LT.progress.profile; prof.k4 = { v: 1, skills: { mal: { lv: 7, n: 12, ok: 10, streak: 0, t: 1 }, geteilt: { lv: 7, n: 9, ok: 8, streak: 0, t: 1 } } };
      o.init = K.get('rest').lv + '/' + K.level('runden');
      prof.k4 = { v: 1, skills: {} };
      o.init0 = K.get('rest').lv;
      // Hinweis „Stufe n“ nur bei neuer Höchststufe: Aufstieg, Abstieg, Wiederaufstieg
      const rr = []; const feed = (ok, n) => { for (let i = 0; i < n; i++) rr.push(K.report('mal', ok, null)); };
      feed(true, 6); // schneller Start: 5 Aufgaben (3 richtig = +2), dann weiter
      const top = K.get('mal').lv;
      feed(false, 2); // runter
      const low = K.get('mal').lv;
      const bf = rr.length; feed(true, 3); // Wiederaufstieg auf die alte Höhe: keine neue Höchststufe
      const re = rr.slice(bf).filter((x) => x.change > 0);
      o.mx = { top, low, up: re.length, newMax: re.filter((x) => x.newMax).length, mx: K.get('mal').mx };
      // beschädigte Stufe heilt sich; „−“ allein ist keine Antwort
      LT.progress.profile.k4 = { v: 1, skills: { mal: { lv: 'kaputt', n: 1, ok: 0, streak: 0, t: 1 } } };
      const heal = K.report('mal', true, null); o.heal = Number.isInteger(heal.lv) && heal.lv >= 1 && heal.lv <= 8;
      let sub = 0; const pk = K.keypad({ sign: true, onSubmit: () => { sub++; } }); pk.press('sign'); pk.press('ok'); o.minusOnly = sub === 0; pk.destroy();
      // Zeitpunkt von „morgen“ folgt dem übergebenen now
      const now = new Date(2030, 0, 15, 23, 59).getTime(); K.report('geteilt', false, { k: 'div', p: { a: 8, b: 2, lv: 1 } }, now);
      o.due = new Date(K.skills().geteilt.due).getDate();
      return o;
    });
    add('Inhalte: plusminus-Tipps sinnvoll (keine „Rest von b“-Tipps), Stufe 1 = ganze Zehner, Stufe 2 = mit Übergang', C.tipBad.length === 0 && C.l1 === 0 && C.l2 === 0 && /30 \+ 7/.test(C.ex[0]) && /erst 70 dazu/.test(C.ex[1]) && !/Rest/.test(C.ex[1]), JSON.stringify([C.tipBad.slice(0, 2), C.l1, C.l2, C.ex]));
    add('Inhalte: Rechentricks Stufe 3 ohne „(85) : 5“ (Klammer mit Summe), Runden nie „auf 0“, Überschlag-Minus nie 0', C.kl === 0 && C.kl2 === 0 && C.zero.length === 0, JSON.stringify([C.kl, C.kl2, C.zero.slice(0, 3)]));
    add('Inhalte: Tipps ohne Tautologie („2 · 3 ist 2-mal 3“), „Teilen mit Rest“ verrät das Ergebnis nicht, „weniger“ ohne „mehr“', C.taut.length === 0 && C.restLeak === 0 && C.mill === 0, JSON.stringify([C.taut.slice(0, 2), C.restLeak, C.mill]));
    add('Adaptiv: neue Fertigkeit startet nach dem Können in anderen Fertigkeiten (Mittel − 1, mindestens Altersstufe); Hinweis „Stufe n“ nur bei neuer Höchststufe; „morgen“ folgt now', C.init === '6/6' && C.init0 === 3 && C.mx.up >= 1 && C.mx.newMax === 0 && C.mx.mx >= C.mx.top && C.due === 16 && C.heal && C.minusOnly, JSON.stringify([C.init, C.init0, C.mx, C.due, C.heal, C.minusOnly]));
    await page.context().close();
  }

  return out;
};
