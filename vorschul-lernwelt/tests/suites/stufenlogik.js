/* ==========================================================================
   Stufenlogik ab Klasse 4 (js/games/klasse4/_k4.js, Startwerte der Stationen in js/games/gym/):
     node tests/smoke.js --suite=klasse4 --job=stufenlogik
   Startwerte nach Fach und Alter, schneller Start in „Gemischt“ und in Deutsch, Untergrenze beim Zurückstufen, alte Datensätze unter dem neuen
   Startwert, alte Fehlaufgaben. Der Durchlauf mit gewürfelten Antworten nimmt feste Zufallszahlen: Er ist bei jedem Lauf gleich.
   ========================================================================== */
const { res, kid, entry, registry, open } = require('./profiles-lib');

const K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const mitAlter = (age) => ({ profile: kid(7, { name: 'Mia', settings: K4 }), profiles: registry([Object.assign(entry('p1', 'Mia', '🦊', 1), { age })]) });
/* Startwerte der Stationen ab Klasse 5, die vom Standard 2 abweichen */
const START5 = { 'm5-strich-strecke': 6, 'm5-strich-gleichung': 3, 'm5-strich-spalten': 3, 'm5-strich-ueberschlag': 3, 'm5-strich-vorteil': 3, 'd5-recht-silben': 6, 'd5-zeichen-schluss': 4, 'd5-wort-arten': 3, 'm5-zahlen-strahl': 3 };

module.exports = async function stufenlogik(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Stufenlogik: ' + name, ok, typeof reason === 'string' ? reason : JSON.stringify(reason)));

  /* ======================= zehn Jahre ======================= */
  {
    const page = await open(env, { picked: true, local: mitAlter(10) });
    const R = await page.evaluate((START5) => {
      const K = LT.k4, P = LT.progress, o = {};
      const set = (skills) => { P.profile.k4 = { v: 1, skills }; };
      const rec = (lv, n, ok, more) => Object.assign({ lv, n, ok, streak: 0, t: 1000, mx: lv }, more);
      const mal = (key, folge) => folge.split('').map((c) => K.report(key, c === '+').lv).join('');
      const BR = ['brsehen', 'brfaerben', 'brvergl', 'brmenge', 'brganz', 'brstrahl'], EN = ['enwort', 'enhoer', 'ensatz', 'endialog', 'enzahl', 'enlesen'];
      set({});
      o.neu = { mal: K.level('mal'), en: EN.map(K.level).join(''), br: BR.map(K.level).join('') };
      // Übertrag: Mathe auf 7 hebt neue Mathe-Fertigkeiten auf 6, Brüche höchstens auf 3, Englisch gar nicht; Englisch auf 7 hebt nur Englisch
      set({ mal: rec(7, 20, 19), geteilt: rec(7, 20, 19) });
      o.matheStark = { rest: K.level('rest'), en: EN.map(K.level).join(''), br: BR.map(K.level).join(''), strecke: K.level('m5-strich-gleichung') };
      set({ enwort: rec(7, 20, 19), enhoer: rec(7, 20, 19) });
      o.enStark = { ensatz: K.level('ensatz'), rest: K.level('rest') };
      // alle Stationen ab Klasse 5 (Klasse 4 steigt nach Alter und Können ein): Startwert und Untergrenze (Stufe 2, bei Start 2 Stufe 1)
      set({});
      o.starts = {}; o.floor = {};
      Object.keys(LT.gym.stations).filter((id) => LT.gym.stations[id].grade >= 5).forEach((id) => LT.gym.stations[id].skills.forEach((s) => {
        const lv = K.level(s.id);
        if (lv !== 2) o.starts[s.id] = lv;
        for (let i = 0; i < 12; i++) K.report(s.id, false);
        o.floor[s.id] = K.level(s.id);
      }));
      for (let i = 0; i < 12; i++) K.report('brsehen', false);
      o.brFloor = K.level('brsehen');
      set({}); o.zehn = ['m5-strich-strecke', 'd5-recht-silben'].map((k) => mal(k, '----------')); // zehn Fehler in Folge führen vom Start 6 in die Einführung
      set({ 'm5-strich-strecke': rec(1, 20, 8, { mx: 5 }) }); // wer schon darunter steht, bleibt dort und kann wieder steigen
      const tief = K.level('m5-strich-strecke'); mal('m5-strich-strecke', '----');
      o.tief = [tief, K.level('m5-strich-strecke'), mal('m5-strich-strecke', '+++')];
      // Deutsch der Klasse 4: nach zwei richtigen +2, höchstens bis 5; Mathe braucht weiter drei
      const de = Object.keys(LT.games).filter((g) => LT.games[g].area === 'deutsch4').map((g) => (LT.games[g].skillKeys || [])[0]).filter(Boolean);
      o.de = de.map((k) => { set({}); return k + ':' + mal(k, '++') + '/' + mal(k, '+++'); }).join(' '); o.deN = de.length;
      set({ mal: rec(5, 20, 19) }); o.deCap = mal(de[0], '++'); set({ [de[0]]: rec(4, 2, 2) }); o.deUeber = mal(de[0], '++');
      set({ [de[0]]: rec(3, 6, 5) }); o.deLate = mal(de[0], '+++');
      set({}); o.mathe = mal('mal', '+++');
      return o;
    }, START5);
    add('10 Jahre, neu: Mathe und Englisch beginnen auf Stufe 3, Brüche auf Stufe 2', R.neu.mal === 3 && R.neu.en === '333333' && R.neu.br === '222222', R.neu);
    add('Übertrag: gutes Rechnen hebt neue Mathe-Fertigkeiten (Mittel − 1), Brüche höchstens auf 3, Englisch und Klasse 5 nicht; gutes Englisch hebt nur Englisch',
      R.matheStark.rest === 6 && R.matheStark.en === '333333' && R.matheStark.br === '333333' && R.matheStark.strecke === 3 && R.enStark.ensatz === 6 && R.enStark.rest === 3, [R.matheStark, R.enStark]);
    const nurMathe = Object.keys(R.starts).filter((k) => /^(m5|d5)-/.test(k));
    add('Klasse 5: Startwerte je Fertigkeit, alle übrigen auf Stufe 2', nurMathe.length === Object.keys(START5).length && nurMathe.every((k) => R.starts[k] === START5[k]) && Object.keys(R.starts).length === nurMathe.length, R.starts);
    add('Zurückstufen: auch bei festem Start bis Stufe 2 (Start 2: bis 1), zehn Fehler in Folge führen von 6 auf 2; wer schon tiefer steht, wird nicht gesenkt und steigt wieder',
      Object.keys(R.floor).length > 30 && Object.keys(R.floor).every((k) => R.floor[k] === (START5[k] ? 2 : 1)) && R.brFloor === 1 && R.zehn.join() === '6554433222,6554433222' && JSON.stringify(R.tief) === '[1,1,"112"]', [R.floor, R.brFloor, R.zehn, R.tief]);
    add('Deutsch Klasse 4: schon zwei richtige heben am Anfang um zwei Stufen (höchstens auf 5), danach wieder drei für eine; Mathe wie bisher nach drei',
      R.deN >= 3 && R.de.split(' ').every((x) => /:35\/556$/.test(x)) && R.deCap === '45' && R.deUeber === '44' && R.deLate === '334' && R.mathe === '335', [R.de, R.deCap, R.deUeber, R.deLate, R.mathe]);

    /* ---- „Gemischt“ ---- */
    const G = await page.evaluate(() => {
      const K = LT.k4, P = LT.progress, D = K.dojo, o = {};
      const set = (skills) => { P.profile.k4 = { v: 1, skills }; K.pick(['mal', 'rest'], {}); }; // eine andere Auswahl beendet die laufende Serie
      const runde = (keys, folge) => { let last = null; folge.split('').forEach((c) => { last = K.pick(keys, { last }); K.report(last, c === '+'); }); };
      const stufen = (keys) => keys.map(K.level);
      const neu = (keys) => stufen(keys.filter((k) => !(K.get(k).n)));
      const BR = ['brsehen', 'brfaerben', 'brvergl', 'brmenge', 'brganz', 'brstrahl'];
      // 100 Runden mit festen Zufallszahlen; geprüft wird der gespeicherte Wert (n 0), nicht der Übertrag aus inzwischen geübten Fertigkeiten
      const alt = Math.random, nurGehoben = () => Object.keys(K.skills()).filter((k) => !K.skills()[k].n).map((k) => K.skills()[k].lv);
      let a = 0;
      Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      o.runden = 0; o.schlecht = [];
      try {
        for (let nr = 1; nr <= 100; nr++) {
          a = nr * 7919;
          const soll = (ok, was) => { if (!ok) o.schlecht.push(nr + ': ' + was + ' ' + JSON.stringify(K.skills())); };
          set({}); runde(D.ids, '+++'); const drei = neu(D.ids);
          soll(drei.length > 3 && drei.every((l) => l === 4), 'nach drei'); soll(K.level('enwort') === 3 && K.level('brsehen') <= 3, 'andere Spiele');
          runde(D.ids, '+++'); soll(neu(D.ids).concat(stufen(D.ids).sort().slice(0, 1)).every((l) => l >= 5), 'nach sechs');
          runde(D.ids, '+++++++++'); soll(Math.max(...nurGehoben(), 0) <= 5, 'nach fünfzehn');
          set({}); runde(D.ids, '-'); soll(stufen(D.ids).every((l) => l === 3), 'Fehler davor');
          runde(D.ids, '-+-++-+-++'); soll(!nurGehoben().length && Object.keys(K.skills()).every((k) => K.skills()[k].n), 'mit vielen Fehlern');
          o.runden++;
        }
      } finally { Math.random = alt; }
      set({}); runde(BR, '+++++++++'); o.br = Math.max(...neu(BR).concat(...BR.filter((k) => K.get(k).n < 3).map(K.level)));
      // geübte Fertigkeiten (ab drei Aufgaben) und einzeln gewählte bleiben unberührt; t und n des Zusammenführens bleiben stehen
      set({ geteilt: { lv: 2, n: 9, ok: 5, streak: 0, t: 7, mx: 3 } });
      let i = 0; const pick = K.pick; K.pick = (keys, o2) => { pick(keys, o2); return ['mal', 'rest', 'runden'][i++]; }; runde(D.ids, '+++'); K.pick = pick; o.geuebt = [K.level('geteilt'), K.level('stellen')];
      set({}); runde(D.ids, '+++');
      o.leer = D.ids.map((k) => K.skills()[k]).filter((r) => r && !r.n).every((r) => r.t === 0 && r.ok === 0);
      const einzel = () => { K.pick(['mal'], {}); K.report('mal', true); };
      set({}); einzel(); einzel(); einzel(); o.einzel = K.level('geteilt') === K.initialLevel('geteilt') && !K.skills().geteilt;
      // Klasse 5 bleibt außen vor: Dort gelten die festen Startwerte
      const st = LT.gym.stations['m5-strich'].skills.map((s) => s.id); set({}); const vor = stufen(st).join(''); runde(st, '+++'); o.gym = [vor, st.map((k) => (K.get(k).n ? '' : K.level(k))).join('').length > 0 && st.every((k) => K.get(k).n || K.level(k) === K.FIXED_START[k])];
      return o;
    });
    add('„Gemischt“: drei richtige in Folge heben alle neuen Fertigkeiten dieses Spiels um eine Stufe, sechs um zwei, mehr nicht; andere Spiele bleiben', G.runden === 100 && !G.schlecht.length, [G.runden, G.schlecht.length, G.schlecht[0]]);
    add('„Gemischt“: mit vielen Fehlern steigt nichts; Brüche höchstens auf 3; Geübtes, einzeln gewählte Fertigkeiten und Klasse 5 unberührt', !G.schlecht.length && G.br <= 3 && G.geuebt.join() === '2,4' && G.leer && G.einzel && G.gym[1], G);

    /* ---- gewürfelte Kinder: Stufe je Aufgabe über 48 gemischte Aufgaben ---- */
    const S = await page.evaluate(() => {
      const K = LT.k4, P = LT.progress, D = K.dojo, EN = ['enwort', 'enhoer', 'ensatz', 'endialog', 'enzahl', 'enlesen'];
      const alt = Math.random;
      let a = 0;
      Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const kind = (keys, p) => { // → mittlere Stufe der Aufgaben 1 bis 16 und 33 bis 48
        let s1 = 0, s2 = 0;
        for (let run = 0; run < 60; run++) {
          a = run * 7919 + 1; P.profile.k4 = { v: 1, skills: {} };
          let last = null;
          for (let i = 0; i < 48; i++) { last = K.pick(keys, { last }); const lv = K.level(last); if (i < 16) s1 += lv; if (i >= 32) s2 += lv; K.report(last, Math.random() < p); }
        }
        return [s1, s2].map((x) => Math.round(x / 96) / 10);
      };
      const o = {};
      try { [['dojo', D.ids], ['en', EN]].forEach(([n, keys]) => { o[n] = [0.95, 0.85, 0.6].map((p) => kind(keys, p)); }); } finally { Math.random = alt; }
      P.profile.k4 = { v: 1, skills: {} };
      return o;
    });
    add('Durchlauf „Gemischt“ (48 Aufgaben): mit 95 % richtig schon in den ersten 16 Aufgaben im Mittel über Stufe 4 und am Ende über 6; mit 60 % richtig bleibt es bis zum Schluss unter Stufe 4',
      ['dojo', 'en'].every((g) => S[g][0][0] >= 4 && S[g][0][1] >= 6 && S[g][1][0] >= 3.7 && S[g][2][0] < 3.7 && S[g][2][1] < 4), S);

    /* ---- Datensätze unter dem neuen Startwert, Zusammenführen ---- */
    const A = await page.evaluate(() => {
      const K = LT.k4, P = LT.progress, M = LT.merge, o = {};
      const lies = (key, r) => { P.profile.k4 = { v: 1, skills: { [key]: Object.assign({ streak: 0, t: 5000 }, r) } }; return K.level(key); };
      o.hebt = [lies('enwort', { lv: 1, n: 6, ok: 6, mx: 1 }), lies('m5-strich-strecke', { lv: 2, n: 7, ok: 6, mx: 2 }), lies('brsehen', { lv: 1, n: 2, ok: 2, mx: 1 })];
      o.bleibt = [lies('enwort', { lv: 1, n: 6, ok: 3, mx: 1 }), lies('enwort', { lv: 2, n: 30, ok: 29, mx: 2 }), lies('enwort', { lv: 2, n: 8, ok: 7, mx: 4 }), lies('m5-strich-strecke', { lv: 7, n: 9, ok: 9, mx: 7 }),
        lies('m5-strich-strecke', { lv: 3, n: 12, ok: 9, mx: 3 }), lies('d5-recht-silben', { lv: 2, n: 4, ok: 3, mx: 2 })]; // eingependelt: kein Sprung von 3 auf 6
      // Lesen ändert den Speicher nicht; erst die nächste Aufgabe schreibt die angehobene Stufe
      lies('enwort', { lv: 1, n: 6, ok: 6, mx: 1 }); const roh = JSON.stringify(P.profile.k4); K.get('enwort'); K.level('enwort'); K.pick(['enwort', 'enhoer', 'ensatz'], {}); o.still = JSON.stringify(P.profile.k4) === roh;
      const r = K.report('enwort', true); o.meldet = [r.before, r.lv, K.skills().enwort.n];
      // danach ist Zurückstufen möglich
      K.report('enwort', false); K.report('enwort', false); o.zurueck = K.level('enwort');
      // zwei Geräte: Der echte Übungsstand gewinnt gegen den nur angehobenen, in beiden Richtungen; nichts wird gesenkt
      const sk = (x) => ({ v: 1, skills: { mal: x } }), echt = { lv: 3, n: 2, ok: 1, streak: 1, t: 900, mx: 3 }, leer = { lv: 5, n: 0, ok: 0, streak: 0, t: 0 };
      const ab = M.k4(sk(echt), sk(leer)), ba = M.k4(sk(leer), sk(echt));
      o.merge = [M.same(ab, ba), ab.skills.mal.lv, ab.skills.mal.n, M.same(M.k4(ab, ab), ab)];
      return o;
    });
    add('alte Stände unter dem neuen Startwert: mit wenigen, überwiegend richtigen Aufgaben gilt der Startwert; schlechte Quote, viele Aufgaben oder schon einmal höher: bleibt', A.hebt.join() === '3,6,2' && A.bleibt.join() === '1,2,2,7,3,2', [A.hebt, A.bleibt]);
    add('Anheben nur beim Lesen: Speicher bleibt bis zur nächsten Aufgabe gleich, danach ist Zurückstufen möglich; zwei Geräte ergeben in beiden Richtungen denselben Stand', A.still && A.meldet.join() === '3,3,7' && A.zurueck === 2 && A.merge.join() === 'true,3,2,true', A);

    const B = await page.evaluate(() => {
      const F = LT.k4s.facts, setz = (id, lv) => { LT.progress.profile.k4 = { v: 1, skills: { [id]: { lv, n: 2, ok: 2, streak: 2, t: 5, mx: lv } } }; return F().lv; };
      return [setz('m5-strich-strecke', 6), setz('m5-strich-strecke', 7), setz('d5-recht-silben', 6), setz('m5-strich-gleichung', 6), setz('mal', 6)];
    });
    add('Abzeichen „Stufe 6“: Der feste Startwert 6 (Klasse 5) zählt nicht als erreicht, erst eine Stufe darüber', B.join() === '0,7,0,6,6', B);

    /* ---- gespeicherte Fehlaufgaben abgelöster Arten ---- */
    const W = await page.evaluate(() => {
      const G = LT.gym, bad = [];
      let n = 0;
      Object.keys(G.stations).forEach((id) => G.stations[id].skills.filter((s) => s.frueher).forEach((s) => Object.keys(s.frueher).forEach((k) => {
        for (let seed = 1; seed <= 5; seed++) for (const lv of [1, 5]) {
          const t = G.build(id, s.id, lv, seed, { lv, s: seed, k });
          n++;
          if (G.lintTask(t).length || !G.check(t, G.types[t.type].solution(t)).ok) bad.push(s.id + '/' + k);
          if (JSON.stringify(G.build(id, s.id, lv, seed, { lv, s: seed, k }).q) !== JSON.stringify(t.q)) bad.push(s.id + '/' + k + ' anders');
          if (G.build(id, s.id, lv, seed).k === k) bad.push(s.id + '/' + k + ' wird noch gezogen');
        }
      })));
      return { n, bad };
    });
    add('Klasse 5: abgelöste Aufgabenarten werden nicht mehr gezogen, gespeicherte Fehlaufgaben bauen sie weiter auf', W.n >= 100 && !W.bad.length, W);

    // echte Runde: Die Fehlaufgabe von gestern (alte Art) kommt genau so wieder
    await page.evaluate(() => {
      LT.progress.profile.k4 = { v: 1, skills: { 'm5-strich-gleichung': { lv: 4, n: 5, ok: 4, streak: 0, t: 5, mx: 4, due: 1, rep: [{ k: 'platz-plus', p: { lv: 1, s: 11 } }] } } };
      LT.app.startGame('m5-strich', { chosen: true });
    });
    await page.click('[data-skill="m5-strich-gleichung"]');
    await page.click('.gy-card [data-act="start"]');
    await page.waitForSelector('.gy-wrap');
    const alt = await page.evaluate(() => ({ k: LT.gym.now.task.k, q: LT.gym.now.task.q, kopf: document.querySelector('.gy-head').textContent }));
    add('Fehlaufgabe einer abgelösten Art kommt am nächsten Tag unverändert als „Wiederholung“', alt.k === 'platz-plus' && /^(□ \+ \d{1,2}|\d{1,2} \+ □) = \d{1,2}\n/.test(alt.q) && /Wiederholung/.test(alt.kopf), alt);
    await page.context().close();
  }

  /* ======================= andere Alter ======================= */
  for (const [age, mathe, en] of [[8, 2, 1], [9, 3, 3], [11, 4, 4]]) {
    const page = await open(env, { picked: true, local: mitAlter(age) });
    const r = await page.evaluate(() => { const K = LT.k4, EN = ['enwort', 'enhoer', 'ensatz', 'endialog', 'enzahl', 'enlesen']; LT.progress.profile.k4 = { v: 1, skills: {} }; return [K.level('mal'), Math.min(...EN.map(K.level)), Math.max(...EN.map(K.level)), K.level('brsehen')]; });
    add(`${age} Jahre: Mathe beginnt auf Stufe ${mathe}, Englisch auf Stufe ${en}, Brüche auf Stufe 2`, r.join() === [mathe, en, en, 2].join(), r);
    await page.context().close();
  }
  return out;
};
