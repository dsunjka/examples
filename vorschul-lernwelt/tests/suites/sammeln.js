/* ==========================================================================
   Klasse 4 – Sammeln und Ziele (js/games/klasse4/_sammeln.js, sammeln-ui.js, karten-daten.js).
   Teil der Suite „klasse4“ (Job „sammeln“): node tests/smoke.js --suite=klasse4 --job=sammeln

   - Sticker: drei neue Themen mit je 8, Kita-Katalog und -Reihenfolge unverändert (Prüfsumme), Tempo in Klasse 4 (alle ~2 Tage einer)
   - Karten: Katalog (50, Schema, Seltenheit), Ziehung bestimmt (Startwert), Paket öffnen (sofort gespeichert, nur einmal), Doppelte → Glanzpunkte
   - Zusammenführen: Gesetze (idempotent, vertauschbar, assoziativ; 300 Zufallsstände je Feld), nie verlustbehaftet, Kerndokument, „frisch“,
     Fortschrittswert, Export/Import, Fingerabdruck ohne Lernzeit
   - Abzeichen (20–40, aus dem Spielstand), Rekorde („Du gegen dich“), Tagesmissionen (bestimmt aus Datum + Kind, echte Ergebnisse, Lernstreifen mit Schonfrist)
   - Spielanteil (Spielmarken: aus/streng/locker, Elternpasswort, Nochmal, neuer Tag), Vorschule/Klasse 1 unverändert
   - Oberfläche: Weltkarte, Sammlung, Kartenpaket, Missionen, Hinweis, Rundenende, Elternbereich; Layout in sieben Größen
   ========================================================================== */
const { res, kid, open } = require('./profiles-lib');
const teile = require('../lib/teile');

const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const k1kid = (extra = {}) => kid(5, Object.assign({ name: 'Mia', settings: { stage: 'klasse1' } }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];

const TEILE = {
  // Abschnitte in der Reihenfolge der Datei (siehe tests/lib/teile.js)
  logik: [1, 2, 3, 4],
  anteil: [5, 6, 7, 9, 10],
  layout: [8],
};

module.exports = (teil) => async function sammeln(env) {
  const gehoert = teile(TEILE, teil);
  const out = [];
  const add = (name, ok, reason) => out.push(res('Sammeln: ' + name, ok, reason));

  /* ======================= Sticker, Karten, Pakete (Logik) ======================= */
  if (gehoert(1)) {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const A = await page.evaluate(() => {
      const P = LT.progress, o = {};
      const h = (s) => { let x = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); };
      // --- Katalog
      o.kita = [LT.stickers.length, LT.stickerThemes.length, h(LT.stickers.map((s) => [s.id, s.theme, s.e, s.name].join('|')).join('\n')), h(LT.stickerThemes.map((t) => t.id + t.title + t.icon).join())];
      o.k4themes = LT.stickerThemesK4.map((t) => [t.id, LT.stickersK4.filter((s) => s.theme === t.id).length]);
      const all = LT.stickersAll();
      o.unique = [new Set(all.map((s) => s.id)).size, all.length];
      o.forStage = ['vorschule', 'klasse1'].map((s) => LT.stickersFor(s).length === 56 && LT.stickersFor(s).every((x, i) => x === LT.stickers[i]) && LT.stickerThemesFor(s).length === 7);
      o.forK4 = [LT.stickersFor('klasse4').length, LT.stickerThemesFor('klasse4').length, LT.stickersFor('klasse4').slice(0, 24).every((s) => /^(erfinder|zeitreise|natur)-\d$/.test(s.id))];
      o.byId = LT.stickerById('erfinder-3') && LT.stickerById('erfinder-3').name;
      const brands = /pok[eé]mon|lego|disney|nintendo|mario|minecraft|fortnite|barbie|marvel|youtube|tiktok|apple|google|coca|nike|adidas/i;
      o.brand = LT.stickersK4.filter((s) => brands.test(s.name) || !s.name || !s.e).map((s) => s.id);
      o.names = LT.stickersK4.every((s) => /^[A-ZÄÖÜ]/.test(s.name));
      // --- Tempo: 12 Sterne am Tag (etwa sechs Runden)
      const sim = (stage, days, perDay) => {
        P.profile.stars = 0; P.profile.stickers = []; P.profile.bonusStickers = 0; P.profile.k4 = { v: 1, skills: {} }; P.profile.settings.stage = stage;
        const gain = [];
        let last = 0;
        for (let d = 1; d <= days; d++) { P.addStars(perDay); gain.push(P.profile.stickers.length - last); last = P.profile.stickers.length; }
        return gain;
      };
      const k4 = sim('klasse4', 14, 12);
      const k1 = sim('klasse1', 7, 12);
      o.k4gain = k4;
      o.k1total = k1.reduce((s, x) => s + x, 0);
      // erster Sticker nach höchstens 2 Tagen, nie zwei an einem Tag, Abstand höchstens 2 Tage, nach 7 Tagen 3–4 Sticker
      const dayOf = []; k4.forEach((g, i) => { if (g) dayOf.push(i + 1); });
      o.k4first = dayOf[0]; o.k4gap = Math.max(...dayOf.slice(1).map((d, i) => d - dayOf[i])); o.k4week = k4.slice(0, 7).reduce((s, x) => s + x, 0);
      // Stand beim Wechsel Klasse 1 → 4: nichts geht verloren, nichts fließt sofort nach
      P.profile.settings.stage = 'klasse1'; P.profile.stars = 100; P.profile.stickers = LT.stickers.slice(0, 25).map((s) => s.id); P.profile.bonusStickers = 0; P.profile.k4 = undefined;
      P.setSetting('stage', 'klasse4');
      const before = P.profile.stickers.length;
      P.addStars(23); const mid = P.profile.stickers.length; P.addStars(1); const after = P.profile.stickers.length;
      o.switch = [before, mid, after, P.starsToNextSticker(), P.starsPerSticker()];
      // Zurück auf Klasse 1: nichts geht verloren, der Katalog ist wieder der alte
      P.setSetting('stage', 'klasse1');
      o.back = [P.profile.stickers.length, P.starsPerSticker()];
      P.setSetting('stage', 'klasse4');
      return o;
    });
    add('Sticker: drei neue Themen für Klasse 4 mit je genau 8 Stickern, Ids eindeutig, Namen groß geschrieben, keine Marken', A.k4themes.length === 3 && A.k4themes.every((t) => t[1] === 8) && A.unique[0] === 80 && A.unique[1] === 80 && A.names && !A.brand.length && A.byId, JSON.stringify([A.k4themes, A.unique, A.brand, A.byId]));
    add('Sticker: Kita-Katalog und -Reihenfolge bleiben Byte für Byte gleich (56 Sticker, 7 Themen, Prüfsumme), Vorschule/Klasse 1 sehen nur diese', A.kita.join() === '56,7,5c78dda3,9612dc19' && A.forStage.every(Boolean), JSON.stringify([A.kita, A.forStage]));
    add('Sticker: Klasse 4 sieht 80 Sticker, die neuen Themen zuerst', A.forK4.join() === '80,10,true', JSON.stringify(A.forK4));
    add('Sticker-Tempo Klasse 4 (12 Sterne am Tag): erster nach ≤ 2 Tagen, nie zwei an einem Tag, Abstand ≤ 2 Tage, 3–4 in der ersten Woche; Klasse 1 unverändert (84 Sterne = 21 Sticker)', A.k4first <= 2 && A.k4gap <= 2 && A.k4gain.every((g) => g <= 1) && A.k4week >= 3 && A.k4week <= 4 && A.k1total === 21, JSON.stringify([A.k4gain, A.k4first, A.k4gap, A.k4week, A.k1total]));
    add('Stufenwechsel Klasse 1 → 4: Sticker bleiben, neues Tempo (24 Sterne) zählt ab dem Wechsel, zurück gilt wieder 4 Sterne', A.switch.join() === '25,25,26,24,24' && A.back.join() === '26,4', JSON.stringify([A.switch, A.back]));

    const C = await page.evaluate(() => {
      const D = LT.k4.cardData, o = {};
      const C = D.CARDS;
      o.n = C.length;
      o.ids = new Set(C.map((c) => c.id)).size;
      o.schema = C.filter((c) => !/^[ntwgmf]\d\d$/.test(c.id) || !D.catById(c.cat) || !D.RARITY[c.r] || !c.i || !c.t || !c.f || c.id[0] !== c.cat).map((c) => c.id);
      o.rar = { g: C.filter((c) => c.r === 'g').length, s: C.filter((c) => c.r === 's').length, e: C.filter((c) => c.r === 'e').length };
      o.cats = D.CATS.map((c) => C.filter((x) => x.cat === c.id).length);
      o.len = C.filter((c) => c.f.length < 25 || c.f.length > 220 || !/[.!?…]$/.test(c.f) || c.t.length > 22).map((c) => c.id);
      o.dup = C.length - new Set(C.map((c) => c.t)).size;
      o.txt = C.filter((c) => /\b(ae|oe|ue)\b|[\u0000-\u0008]|  |\s[.,!?]|([a-zäöüß])\2\2/i.test(c.f + c.t) || /pok[eé]mon|lego|disney|nintendo|youtube|tiktok/i.test(c.f + c.t)).map((c) => c.id);
      return o;
    });
    add('Karten-Katalog: 50 Karten in 6 Reihen (8–9 je Reihe), Ids eindeutig und zur Reihe passend, Seltenheit 25/19/6, Schema vollständig', C.n === 50 && C.ids === 50 && !C.schema.length && C.rar.g === 25 && C.rar.s === 19 && C.rar.e === 6 && C.cats.every((n) => n >= 8 && n <= 9) && C.dup === 0, JSON.stringify(C));
    add('Karten-Katalog: Fakten 25–220 Zeichen mit Satzzeichen, Titel ≤ 22, keine Marken, keine Tippfehler-Muster (doppelte Leerzeichen, „ae/oe/ue“)', !C.len.length && !C.txt.length, JSON.stringify([C.len, C.txt]));

    const R = await page.evaluate(() => {
      const S = LT.k4s, D = LT.k4.cardData, o = {};
      LT.progress.profile.k4 = { v: 1, skills: {} };
      // Ziehung bestimmt, ohne Math.random
      const mr = Math.random; let calls = 0; Math.random = () => { calls++; return 0.5; };
      const d1 = S.cards.draw('m:2026-05-01', {}, 'p7'), d2 = S.cards.draw('m:2026-05-01', {}, 'p7'), d3 = S.cards.draw('m:2026-05-02', {}, 'p7'), d4 = S.cards.draw('m:2026-05-01', {}, 'p8');
      Math.random = mr;
      o.det = [JSON.stringify(d1) === JSON.stringify(d2), JSON.stringify(d1) !== JSON.stringify(d3) || JSON.stringify(d1) !== JSON.stringify(d4), d1.length === 3, new Set(d1).size === 3, calls];
      // Verteilung der Seltenheiten (leeres Album): 70/25/5 ±3
      const cnt = { g: 0, s: 0, e: 0 }; let tot = 0;
      for (let i = 0; i < 3000; i++) S.cards.draw('x:' + i, {}, 'kid').forEach((id) => { cnt[D.byId(id).r]++; tot++; });
      o.dist = [cnt.g / tot * 100, cnt.s / tot * 100, cnt.e / tot * 100].map((x) => Math.round(x * 10) / 10);
      // mit vielen schon gesammelten Karten kommen eher neue (Bevorzugung), aber Doppelte bleiben möglich
      const owned = {}; D.CARDS.filter((c) => c.r === 'g').slice(0, 15).forEach((c) => { owned[c.id] = 1; });
      let fresh = 0, n = 0; for (let i = 0; i < 1500; i++) S.cards.draw('y:' + i, owned, 'kid').forEach((id) => { const c = D.byId(id); if (c.r === 'g') { n++; if (!owned[id]) fresh++; } });
      o.fresh = [Math.round(fresh / n * 100), n > 0];
      // Paket verdienen und öffnen
      const pid = 'm:2099-01-01';
      o.grant = [S.cards.grant(pid), S.cards.grant(pid), S.cards.pending().join()];
      const before = JSON.stringify(S.cards.owned());
      const r1 = S.cards.open(pid);
      const after = JSON.stringify(S.cards.owned());
      o.open = [r1.cards.length, r1.cards.every((c) => c.isNew), before !== after, S.cards.count(), JSON.stringify(LT.progress.profile.k4.pk.o[pid]) === JSON.stringify(r1.cards.map((c) => c.id).sort()), S.cards.pending().length];
      const r2 = S.cards.open(pid);
      o.again = [r2.again === true, JSON.stringify(S.cards.owned()) === after, S.cards.grant(pid), S.cards.open('gibt-es-nicht')];
      // Doppelte → Glanzpunkte
      const pid2 = 'm:2099-01-02'; S.cards.grant(pid2);
      const picks = D.CARDS.map((c) => c.id);
      picks.forEach((id) => { LT.progress.profile.k4.cards[id] = 1; }); // alle schon da: jede gezogene Karte ist doppelt
      const sh0 = S.shine.balance();
      const r3 = S.cards.open(pid2);
      const want = r3.cards.reduce((s, c) => s + D.RARITY[D.byId(c.id).r].shine, 0);
      o.dupes = [r3.cards.every((c) => c.dupe && !c.isNew), r3.shine === want && want >= 3, S.shine.balance() - sh0 === want, r3.cards.every((c) => S.cards.copies(c.id) === 2)];
      // Bonus-Sticker ohne gemerkten Stand (neues Klasse-4-Profil, Import): zählt trotzdem
      LT.progress.profile.k4 = { v: 1, skills: {} }; const bs0 = LT.progress.profile.stickers.length; const bg = LT.progress.giveBonusSticker();
      o.bonus = [bg.length, LT.progress.profile.stickers.length - bs0];
      // 20 ✨ → ein Sticker; Guthaben sinkt, Sticker kommt dazu, doppelt ausgeben geht nicht
      S.shine.add(40); const st0 = LT.progress.profile.stickers.length; const b0 = S.shine.balance();
      const t = S.shine.trade();
      o.trade = [Array.isArray(t) && t.length === 1, S.shine.balance() === b0 - 20, LT.progress.profile.stickers.length === st0 + 1]; o.tradeDbg = JSON.stringify({ t, st0, st1: LT.progress.profile.stickers.length, sb: LT.progress.profile.k4.sb, bonus: LT.progress.profile.bonusStickers, stars: LT.progress.profile.stars });
      LT.progress.profile.k4.ss = { [LT.progress.tabId()]: 10 ** 6 };
      o.trade2 = [S.shine.balance(), S.shine.trade()];
      return o;
    });
    add('Ziehung: nur aus Kind + Paket-Id (kein Math.random), drei verschiedene Karten, andere Pakete/Kinder andere Karten', R.det[0] && R.det[1] && R.det[2] && R.det[3] && R.det[4] === 0, JSON.stringify(R.det));
    add('Ziehung: Seltenheit 70/25/5 ±3 Punkte (3000 Pakete); fehlende Karten werden bevorzugt, ohne Doppelte auszuschließen', Math.abs(R.dist[0] - 70) <= 3 && Math.abs(R.dist[1] - 25) <= 3 && Math.abs(R.dist[2] - 5) <= 2.5 && R.fresh[0] > 40 && R.fresh[0] < 90, JSON.stringify([R.dist, R.fresh]));
    add('Paket verdienen: dieselbe Anlass-Id nur einmal; öffnen schreibt die Karten SOFORT ins Album und merkt das Paket; zweites Öffnen ändert nichts', R.grant[0] === true && R.grant[1] === false && R.grant[2] === 'm:2099-01-01' && R.open.slice(0, 5).every((x) => x === true || x === 3) && R.open[5] === 0 && R.again[0] && R.again[1] && R.again[2] === false && R.again[3] === null, JSON.stringify([R.grant, R.open, R.again]));
    add('Doppelte Karten: Anzahl steigt, Glanzpunkte nach Seltenheit (1/2/4), Guthaben stimmt; 20 ✨ = ein Sticker; Guthaben nie unter 0', R.dupes.every(Boolean) && R.bonus.join() === '1,1' && R.trade.every(Boolean) && R.trade2[0] === 0 && R.trade2[1] === null, JSON.stringify([R.dupes, R.trade, R.trade2, R.tradeDbg]));
    await page.context().close();
  }

  /* ======================= Zusammenführen (Gesetze) ======================= */
  if (gehoert(2)) {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const M = await page.evaluate(() => {
      const M = LT.merge, o = {};
      const rnd = (n) => Math.floor(Math.random() * n);
      const pick = (a) => a[rnd(a.length)];
      const IDS = ['n01', 'n02', 't01', 'w01', 'g01', 'm01', 'm02'];
      const PK = ['m:2026-05-01', 'm:2026-05-02', 'g:1', 'b:1', 'w:0'];
      const DAYS = ['2026-05-01', '2026-05-02', '2026-05-03', '2026-05-04', '2026-05-06'];
      const WR = ['d1.0', 'd2.0', 'd3.1'];
      const BD = ['start', 'ok100', 'run10', 'lv6'];
      const DEFS = [[{ t: 'round', n: 1 }, { t: 'skill', k: 'mal', n: 6 }, { t: 'tasks', n: 12 }, { t: 'good', n: 1 }], [{ t: 'rev', n: 2 }, { t: 'skill', k: 'rest', n: 6 }, { t: 'mix', n: 3 }, { t: 'series', n: 5 }]];
      const sub = (arr, p = 2) => arr.filter(() => rnd(p) === 0);
      const gen = () => {
        const k = { v: 1, skills: {} };
        if (rnd(2)) k.skills.mal = { lv: 1 + rnd(8), n: rnd(20), ok: rnd(20), streak: rnd(5) - 2, t: rnd(4) * 1000 };
        if (rnd(3)) { k.cards = {}; sub(IDS).forEach((i) => { k.cards[i] = 1 + rnd(3); }); }
        if (rnd(3)) { k.pk = { e: {}, o: {} }; sub(PK).forEach((p) => { k.pk.e[p] = 1000 * (1 + rnd(5)); }); sub(PK, 3).forEach((p) => { k.pk.o[p] = sub(IDS, 2).sort(); }); }
        ['sh', 'ss', 'gr'].forEach((f) => { if (rnd(3) === 0) { k[f] = {}; sub(WR).forEach((w) => { k[f][w] = rnd(30); }); } });
        if (rnd(3)) { k.bd = {}; sub(BD).forEach((b) => { k.bd[b] = pick(DAYS); }); }
        if (rnd(3)) { k.rec = {}; sub(['series', 'daytasks', 'streak']).forEach((r) => { k.rec[r] = { v: 1 + rnd(5), d: pick(DAYS) }; }); }
        if (rnd(3)) { k.cnt = {}; sub(['lr', 'pr', 'mm']).forEach((c) => { k.cnt[c] = rnd(9); }); }
        if (rnd(3)) k.act = sub(DAYS).sort();
        if (rnd(3)) { k.days = {}; sub(DAYS).forEach((d) => { k.days[d] = {}; sub(WR).forEach((w) => { k.days[d][w] = { l: rnd(5), p: rnd(4), n: rnd(30), a: { mathe4: rnd(900) }, kt: { l: rnd(900), k: rnd(300) } }; }); }); }
        if (rnd(3)) {
          k.ms = {};
          sub(DAYS).forEach((d) => {
            const m = { defs: pick(DEFS) };
            if (rnd(2)) m.p = { a: rnd(3), b: rnd(7), c0: rnd(5) };
            if (rnd(2)) m.ok = { a: 1000 * (1 + rnd(5)) };
            if (rnd(2)) m.rw = { a: 1, all: 1 };
            if (rnd(2)) m.sk = sub(['mal', 'rest', 'geteilt']).sort();
            k.ms[d] = m;
          });
        }
        if (rnd(3)) k.sb = { s: rnd(100), b: rnd(4), k: rnd(30) };
        return k;
      };
      const N = 300;
      let idem = 0, comm = 0, assoc = 0, lossy = 0;
      const bad = [];
      for (let i = 0; i < N; i++) {
        const a = gen(), b = gen(), c = gen();
        const m = (x, y) => M.k4(x, y);
        const aa = m(a, a);
        if (M.same(m(aa, a), aa) && M.same(m(a, a), m(m(a, a), a))) idem++; else if (bad.length < 2) bad.push(['idem', JSON.stringify(a)]);
        if (M.same(m(a, b), m(b, a))) comm++; else if (bad.length < 2) bad.push(['comm', JSON.stringify(a), JSON.stringify(b)]);
        if (M.same(m(m(a, b), c), m(a, m(b, c)))) assoc++; else if (bad.length < 2) bad.push(['assoc', JSON.stringify(a), JSON.stringify(b), JSON.stringify(c)]);
        // nie verlustbehaftet: Karten, Pakete, Abzeichen, Glanzpunkte, Rekorde des Ergebnisses sind nie weniger als je Seite
        const r = m(a, b);
        const ok = [a, b].every((s) => {
          const cards = Object.keys(s.cards || {}).every((id) => ((r.cards || {})[id] || 0) >= s.cards[id]);
          const pk = Object.keys((s.pk && s.pk.e) || {}).every((p) => r.pk && r.pk.e && p in r.pk.e) && Object.keys((s.pk && s.pk.o) || {}).every((p) => r.pk && r.pk.o && (s.pk.o[p] || []).every((id) => r.pk.o[p].indexOf(id) >= 0));
          const bd = Object.keys(s.bd || {}).every((x) => r.bd && r.bd[x] && r.bd[x] <= s.bd[x]);
          const sh = ['sh', 'ss', 'gr'].every((f) => Object.keys(s[f] || {}).every((w) => ((r[f] || {})[w] || 0) >= s[f][w]));
          const rec = Object.keys(s.rec || {}).every((x) => r.rec && r.rec[x] && r.rec[x].v >= s.rec[x].v);
          const act = (s.act || []).every((d) => r.act && r.act.indexOf(d) >= 0);
          const days = Object.keys(s.days || {}).every((d) => Object.keys(s.days[d]).every((w) => r.days && r.days[d] && r.days[d][w] && r.days[d][w].l >= s.days[d][w].l && r.days[d][w].p >= s.days[d][w].p));
          const ms = Object.keys(s.ms || {}).every((d) => r.ms && r.ms[d] && Object.keys((s.ms[d].p) || {}).every((x) => ((r.ms[d].p || {})[x] || 0) >= s.ms[d].p[x]) && Object.keys((s.ms[d].rw) || {}).every((x) => (r.ms[d].rw || {})[x]));
          return cards && pk && bd && sh && rec && act && days && ms;
        });
        if (ok) lossy++; else if (bad.length < 2) bad.push(['lossy', JSON.stringify(a), JSON.stringify(b)]);
      }
      o.laws = [idem, comm, assoc, lossy, N]; o.bad = bad;
      // Einzelheiten
      const A = { v: 1, skills: {}, cards: { n01: 2, t01: 1 }, pk: { e: { 'm:1': 5 }, o: { 'm:1': ['n01', 'n02'] } }, sh: { 'd1.0': 4 }, bd: { start: '2026-05-03' }, rec: { series: { v: 7, d: '2026-05-04' } }, cnt: { lr: 5 }, act: ['2026-05-01'] };
      const B = { v: 1, skills: {}, cards: { n01: 3, n02: 1 }, pk: { e: { 'm:1': 5, 'm:2': 9 }, o: { 'm:1': ['n01', 'w01'] } }, sh: { 'd1.0': 2, 'd2.0': 6 }, bd: { start: '2026-05-01', ok100: '2026-05-05' }, rec: { series: { v: 7, d: '2026-05-02' } }, cnt: { lr: 3 }, act: ['2026-05-02'] };
      const R = M.k4(A, B);
      o.det = [JSON.stringify(R.cards), JSON.stringify(R.pk.o['m:1']), Object.keys(R.pk.e).join(), JSON.stringify(R.sh), JSON.stringify(R.bd), JSON.stringify(R.rec.series), R.cnt.lr, R.act.join()];
      // Rekord: höher gewinnt, bei Gleichstand das frühere Datum
      const hi = M.k4({ v: 1, skills: {}, rec: { x: { v: 9, d: '2026-05-09' } } }, { v: 1, skills: {}, rec: { x: { v: 8, d: '2026-05-01' } } }).rec.x;
      o.rec = [hi.v, hi.d];
      // Die Summe der Glanzpunkte zählt je Schreiber (zwei Geräte verdienen verschieden, nichts doppelt)
      o.sumSh = Object.keys(R.sh).reduce((s, w) => s + R.sh[w], 0);
      // Über das ganze Profil und mit Kerndokument
      const prof = (k4) => ({ version: 1, name: 'x', stars: 3, stickers: [], bonusStickers: 0, freshStickers: [], games: {}, settings: {}, savedAt: 5, k4 });
      const PA = prof(A), PB = prof(B);
      const PM = M.profile(PA, PB);
      o.profile = [M.same(PM, M.profile(PB, PA)), M.covers({ profile: PM }, { profile: PA }), M.covers({ profile: PM }, { profile: PB }), M.covers({ profile: PA }, { profile: PB })];
      return o;
    });
    add('Zusammenführen (profile.k4 mit Karten, Paketen, Glanzpunkten, Abzeichen, Rekorden, Zählern, Tagen, Lernzeit, Missionen, Sticker-Stand): idempotent, vertauschbar, assoziativ und nie verlustbehaftet (300 Zufallsstände)', M.laws.every((n) => n === 300), JSON.stringify([M.laws, M.bad]));
    add('Zusammenführen im Einzelnen: Karten Maximum (nie Summe), geöffnete und verdiente Pakete Vereinigung, Glanzpunkte je Schreiber, Abzeichen früheres Datum, Rekord höher / bei Gleichstand früher, Zähler Maximum, Lerntage Vereinigung', JSON.parse(M.det[0]).n01 === 3 && JSON.parse(M.det[0]).t01 === 1 && JSON.parse(M.det[0]).n02 === 1 && JSON.stringify(JSON.parse(M.det[1])) === '["n01","n02","w01"]' && M.det[2] === 'm:1,m:2' && JSON.parse(M.det[3])['d1.0'] === 4 && JSON.parse(M.det[3])['d2.0'] === 6 && JSON.parse(M.det[4]).start === '2026-05-01' && JSON.parse(M.det[4]).ok100 === '2026-05-05' && JSON.parse(M.det[5]).d === '2026-05-02' && M.det[6] === 5 && M.det[7] === '2026-05-01,2026-05-02' && M.rec.join() === '9,2026-05-09' && M.sumSh === 10, JSON.stringify([M.det, M.rec, M.sumSh]));
    add('Profil-Zusammenführung mit k4: vertauschbar, Ergebnis deckt beide Seiten ab (covers), eine Seite deckt die andere nicht', M.profile[0] && M.profile[1] && M.profile[2] && !M.profile[3], JSON.stringify(M.profile));
    await page.context().close();
  }


  /* ======================= Kerndokument, „frisch“, Fortschrittswert, Fingerabdruck, Export/Import ======================= */
  if (gehoert(3)) {
    const page = await open(env, { picked: true, local: { profile: kid(0, { name: 'Lea', settings: SETTINGS_K4 }) } });
    const X = await page.evaluate(() => {
      const M = LT.merge, C = LT.cloud, P = LT.progress, o = {};
      const cat = { stations: {}, games: [], stickers: LT.stickers.map((s) => s.id), k4Stickers: LT.stickersK4.map((s) => s.id) };
      const kita = LT.stickers.slice(0, 10).map((s) => s.id);
      const prof = { version: 1, stars: 60, bonusStickers: 0, stickers: kita.concat(['erfinder-0', 'natur-7']), games: {}, k4: { v: 1, skills: {}, cards: { n01: 2, t01: 1 }, bd: { start: '2026-05-01', ok100: '2026-05-02' } } };
      const core = M.coreBuild({ profile: prof });
      o.core = [core.k, core.x.c, core.x.b, core.x.m, JSON.stringify(core).length];
      const back = M.coreToKeys(core, cat).profile;
      o.back = [back.stickers.length, back.stickers.includes('erfinder-0'), back.stickers.includes('natur-7'), back.stickers.filter((id) => kita.includes(id)).length, back.k4.cards.n01, back.k4.cards.t01, Object.keys(back.k4.bd).join()];
      const prof2 = { version: 1, stars: 20, bonusStickers: 0, stickers: LT.stickers.slice(0, 5).map((s) => s.id).concat(['zeitreise-0']), games: {}, k4: { v: 1, skills: {}, cards: { n01: 1, w01: 3 }, bd: { run10: '2026-05-04' } } };
      const m = M.coreMerge(core, M.coreBuild({ profile: prof2 }));
      o.merge = [m.x.c, m.x.b, M.coreStickersK4(m, cat).join(), m.k];
      // Gesetze für das Kerndokument mit x (100 Zufallsstände)
      const rnd = (n) => Math.floor(Math.random() * n);
      const IDS = ['n01', 'n02', 't01', 'w01', 'g01', 'm01'], BD = ['start', 'ok100', 'run10', 'lv6'], K4S = cat.k4Stickers;
      const doc = () => {
        const k4 = { v: 1, skills: {}, cards: {}, bd: {} };
        IDS.forEach((id) => { if (rnd(2)) k4.cards[id] = 1 + rnd(3); });
        BD.forEach((id) => { if (rnd(2)) k4.bd[id] = '2026-05-0' + (1 + rnd(5)); });
        const st = kita.slice(0, rnd(10)).concat(K4S.filter(() => rnd(4) === 0));
        return M.coreBuild({ profile: { version: 1, stars: rnd(100), bonusStickers: rnd(3), stickers: st, games: {}, k4 } });
      };
      let idem = 0, comm = 0, assoc = 0;
      for (let i = 0; i < 100; i++) {
        const a = doc(), b = doc(), c = doc();
        if (M.same(M.coreMerge(a, a), a)) idem++;
        if (M.same(M.coreMerge(a, b), M.coreMerge(b, a))) comm++;
        if (M.same(M.coreMerge(M.coreMerge(a, b), c), M.coreMerge(a, M.coreMerge(b, c)))) assoc++;
      }
      o.laws = [idem, comm, assoc];
      // „frisch“: Karten und Abzeichen sind Inhalt
      P.profile.stars = 0; P.profile.stickers = []; P.profile.games = {}; P.profile.items = {}; P.profile.vocab = {};
      P.profile.k4 = { v: 1, skills: {} }; P.save(true);
      const f0 = C._decideLocal().fresh;
      P.profile.k4 = { v: 1, skills: {}, cards: { n01: 1 } }; P.save(true);
      const f1 = C._decideLocal().fresh;
      P.profile.k4 = { v: 1, skills: {}, bd: { start: '2026-05-01' } }; P.save(true);
      const f2 = C._decideLocal().fresh;
      o.fresh = [f0, f1, f2];
      // Fortschrittswert
      o.progress = [C._progress({ profile: { stars: 3, stickers: ['a'] } }), C._progress({ profile: { stars: 3, stickers: [], k4: { cards: { a: 1, b: 2 }, bd: { x: '' } } } })];
      // Fingerabdruck: Lernzeit (k4.days) ändert ihn nicht, Karten schon; savedAt bleibt stehen
      P.profile.k4 = { v: 1, skills: {}, cards: { n01: 1 }, days: { '2026-05-01': { 'd.0': { l: 1, p: 0, n: 3, a: { mathe4: 5 }, kt: { l: 5 } } } } };
      P.save(true);
      const s1 = C._decideLocal().sig, t1 = P.profile.savedAt;
      P.profile.k4.days['2026-05-01']['d.0'].a.mathe4 = 999; P.profile.k4.days['2026-05-02'] = { 'd.0': { l: 2, p: 1, n: 9, a: { mathe4: 50 }, kt: { l: 50 } } };
      P.save(true);
      const s2 = C._decideLocal().sig, t2 = P.profile.savedAt;
      P.profile.k4.cards.n02 = 1; P.save(true);
      const s3 = C._decideLocal().sig;
      o.sig = [s1 === s2, s1 !== s3, t1 === t2, P.profile.savedAt >= t2];
      const ka = { profile: { version: 1, k4: { v: 1, skills: {}, days: { a: { w: { l: 1 } } } } } }, kb = { profile: { version: 1, k4: { v: 1, skills: {}, days: { b: { w: { l: 7 } } } } } };
      o.sigText = [M.sigText(ka) === M.sigText(kb), M.sigText({ profile: { version: 1, k4: { v: 1, skills: {}, cards: { n01: 1 } } } }) !== M.sigText(ka)];
      // Export / Import
      const full = { v: 1, skills: { mal: { lv: 5, n: 4, ok: 3, streak: 1, t: 777 } }, cards: { n01: 2, w05: 1 }, pk: { e: { 'm:1': 5, 'g:1': 6 }, o: { 'm:1': ['n01', 'w05'] } }, sh: { 'd.0': 7 }, ss: { 'd.0': 2 }, gr: { 'd.0': 5 }, bd: { start: '2026-05-01' }, rec: { series: { v: 8, d: '2026-05-02' } }, cnt: { lr: 3, pr: 1 }, act: ['2026-05-01', '2026-05-02'], days: { '2026-05-02': { 'd.0': { l: 2, p: 1, n: 16, a: { mathe4: 600 }, kt: { l: 600 } } } }, ms: { '2026-05-02': { defs: [{ t: 'round', n: 1 }], p: { a: 1 }, ok: { a: 5 }, rw: { a: 1 } } }, sb: { s: 20, b: 1, k: 6 } };
      P.profile.k4 = JSON.parse(JSON.stringify(full));
      const txt = P.exportJSON();
      P.profile.k4 = { v: 1, skills: {} };
      P.importJSON(txt);
      o.exp = [M.same(P.profile.k4, full), JSON.parse(txt).k4.cards.w05];
      return o;
    });
    add('Kerndokument (schneller Konto-Weg): Karten (id*Anzahl), Abzeichen und neue Sticker (Maske) hinein und wieder heraus; Sticker-Anzahl stimmt (Kita-Teil + neue Sticker); Dokument bleibt klein', X.core[1] === 'n01*2,t01' && X.core[2] === 'ok100,start' && X.core[0] === 12 && X.core[4] < 400 && X.back[0] === 12 && X.back[1] && X.back[2] && X.back[3] === 10 && X.back[4] === 2 && X.back[5] === 1 && X.back[6] === 'ok100,start', JSON.stringify([X.core, X.back]));
    add('Kerndokument zusammenführen: Karten Maximum, Abzeichen Vereinigung, neue Sticker Vereinigung; idempotent, vertauschbar, assoziativ (100 Zufallsstände)', X.merge[0] === 'n01*2,t01,w01*3' && X.merge[1] === 'ok100,run10,start' && X.merge[2].split(',').sort().join() === 'erfinder-0,natur-7,zeitreise-0' && X.laws.every((n) => n === 100), JSON.stringify([X.merge, X.laws]));
    add('Konto: „frisch“ nur ohne Karten und Abzeichen; Fortschrittswert zählt Karten + Abzeichen (alte Tabelle unverändert)', X.fresh[0] === true && X.fresh[1] === false && X.fresh[2] === false && X.progress[0] === 4 && X.progress[1] === 6, JSON.stringify([X.fresh, X.progress]));
    add('Fingerabdruck (Abgleich/Sicherung): Lernzeit je Bereich (k4.days) ändert ihn und savedAt nicht, neue Karte ändert ihn; gilt auch für LT.merge.sigText', X.sig.every(Boolean) && X.sigText.every(Boolean), JSON.stringify([X.sig, X.sigText]));
    add('Export und Import der Sicherungsdatei behalten alles aus profile.k4 (Karten, Pakete, Glanzpunkte, Abzeichen, Rekorde, Zähler, Tage, Zeiten, Missionen, Sticker-Stand)', X.exp[0] && X.exp[1] === 1, JSON.stringify(X.exp));
    await page.context().close();
  }

  /* ======================= Abzeichen, Rekorde, Missionen, Lernstreifen ======================= */
  if (gehoert(4)) {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const B = await page.evaluate(() => {
      const S = LT.k4s, P = LT.progress, D = LT.k4.cardData, o = {};
      const reset = () => { P.profile.k4 = { v: 1, skills: {} }; P.profile.stickers = []; LT.store.remove('texte'); S.msgs.length = 0; S.dayOverride = null; S.testEnforce = false; };
      const today = () => S.day();
      reset();
      const list = S.badges.list;
      o.n = list.length;
      o.ids = list.every((b) => /^[a-z0-9]{1,12}$/.test(b.id) && b.title && b.desc && b.icon) && new Set(list.map((b) => b.id)).size === list.length;
      o.fresh = S.badges.check().map((b) => b.id).join();
      // jedes Abzeichen aus dem Spielstand erreichbar; knapp darunter noch nicht
      const days = (n) => Array.from({ length: n }, (_, i) => S.addDays(today(), -(n - 1 - i)));
      const sk = (n, ok, lv) => { const s = {}; for (let i = 0; i < n; i++) s['s' + i] = { lv: lv || 3, n: 6, ok: Math.floor(ok / n), streak: 0, t: 1, mx: lv || 3 }; return s; };
      const all8 = ['mal', 'geteilt', 'rest', 'gesetze', 'runden', 'stellen', 'million', 'plusminus'];
      // eigene Texte im Schreibheft: je Textsorte einer, fertig oder noch in Arbeit
      const texte = (sorten, offen) => sorten.forEach((x, n) => { const b = LT.k4.heft.blatt({ sorte: x, thema: x + '.' + n }); b.tippe('t.0', 'Ein Satz.'); if (offen) b.geheZu(8); else for (let i = 0; i < 9; i++) b.weiter(true); b.ende(); });
      const setups = {
        start: [(k) => { k.cnt = { lr: 1 }; }, (k) => { k.cnt = { lr: 0 }; }],
        ok100: [(k) => { k.skills = sk(2, 100); }, (k) => { k.skills = sk(1, 99); }],
        ok500: [(k) => { k.skills = sk(2, 500); }, (k) => { k.skills = sk(2, 498); }],
        ok1500: [(k) => { k.skills = sk(3, 1500); }, (k) => { k.skills = sk(3, 1497); }],
        lv6: [(k) => { k.skills = sk(1, 0, 6); }, (k) => { k.skills = sk(1, 0, 5); }],
        lv8: [(k) => { k.skills = sk(1, 0, 8); }, (k) => { k.skills = sk(1, 0, 7); }],
        lv8x4: [(k) => { k.skills = sk(4, 0, 8); }, (k) => { k.skills = sk(3, 0, 8); }],
        allrounder: [(k) => { all8.forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { all8.forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        zeppelin: [(k) => { ['strahl', 'wort', 'ordnen', 'folge', 'tafel'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['strahl', 'wort', 'ordnen', 'folge', 'tafel'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        fahnder: [(k) => { ['dk', 'dehn', 'abl', 'ssz', 'gross', 'dass', 'bau', 'merk', 'rede', 'text'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['dk', 'dehn', 'abl', 'ssz', 'gross', 'dass', 'bau', 'merk', 'rede', 'text'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        zeitreise: [(k) => { ['zeit', 'bild', 'stamm', 'hilf', 'trenn', 'reise'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['zeit', 'bild', 'stamm', 'hilf', 'trenn', 'reise'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        forscher: [(k) => { ['f-strom', 'f-magnet', 'f-schall', 'f-wetter'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['f-strom', 'f-magnet', 'f-schall', 'f-wetter'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        markt: [(k) => { ['grgeld', 'grlaenge', 'grgewicht', 'grhohl', 'grzeit', 'grsach'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['grgeld', 'grlaenge', 'grgewicht', 'grhohl', 'grzeit', 'grsach'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        spalten: [(k) => { ['spadd', 'spsub', 'spmal', 'spgeteilt', 'spfehler', 'spluecke', 'spschaetz'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['spadd', 'spsub', 'spmal', 'spgeteilt', 'spfehler', 'spluecke', 'spschaetz'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        baecker: [(k) => { ['brsehen', 'brfaerben', 'brvergl', 'brmenge', 'brganz', 'brstrahl'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['brsehen', 'brfaerben', 'brvergl', 'brmenge', 'brganz', 'brstrahl'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        reporter: [(k) => { ['txfrage', 'txrechnung', 'txangabe', 'txdiagramm', 'txschritt', 'txmehr'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['txfrage', 'txrechnung', 'txangabe', 'txdiagramm', 'txschritt', 'txmehr'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        knobler: [(k) => { ['knkombi', 'knzufall', 'knmuster', 'knlogik', 'knwaage', 'knzahl'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['knkombi', 'knzufall', 'knmuster', 'knlogik', 'knwaage', 'knzahl'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        satzbau: [(k) => { ['sgart', 'sgumstell', 'sgsubj', 'sgprae', 'sgobj', 'sgadv', 'sgfrage'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['sgart', 'sgumstell', 'sgsubj', 'sgprae', 'sgobj', 'sgadv', 'sgfrage'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        leseratte: [(k) => { ['lsinfo', 'lsbeleg', 'lsschluss', 'lswort', 'lsfolge', 'lstitel', 'lssorte'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['lsinfo', 'lsbeleg', 'lsschluss', 'lswort', 'lsfolge', 'lstitel', 'lssorte'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        atlas: [(k) => { ['atrichtung', 'atkarte', 'atbayern', 'atland', 'ateuropa'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['atrichtung', 'atkarte', 'atbayern', 'atland', 'ateuropa'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        radprofi: [(k) => { ['frzeichen', 'frvorfahrt', 'frabbiegen', 'frrad', 'frregeln', 'frszene'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['frzeichen', 'frvorfahrt', 'frabbiegen', 'frrad', 'frregeln', 'frszene'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        englisch: [(k) => { ['enwort', 'enhoer', 'ensatz', 'endialog', 'enzahl', 'enlesen'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['enwort', 'enhoer', 'ensatz', 'endialog', 'enzahl', 'enlesen'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        geometrie: [(k) => { ['geonetz', 'geobau', 'geosym', 'geomass', 'geolage', 'geoflaeche', 'geokoerper'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['geonetz', 'geobau', 'geosym', 'geomass', 'geolage', 'geoflaeche', 'geokoerper'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        woerter4: [(k) => { ['k4-wort-arten', 'k4-wort-pron', 'k4-wort-faelle', 'k4-wort-form', 'k4-wort-steigern', 'k4-wort-bau'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['k4-wort-arten', 'k4-wort-pron', 'k4-wort-faelle', 'k4-wort-form', 'k4-wort-steigern', 'k4-wort-bau'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        schmied: [(k) => { ['swverb', 'swanfang', 'swwort', 'swrede', 'swkurz', 'swstich'].forEach((a) => { k.skills[a] = { lv: 2, n: 5, ok: 3, streak: 0, t: 1 }; }); }, (k) => { ['swverb', 'swanfang', 'swwort', 'swrede', 'swkurz', 'swstich'].forEach((a, i) => { k.skills[a] = { lv: 2, n: i ? 5 : 4, ok: 3, streak: 0, t: 1 }; }); }],
        autor: [() => texte(['erz']), () => texte(['erz'], true)],
        textsorten: [() => texte(['erz', 'ber', 'bes', 'bri']), () => texte(['erz', 'ber', 'bes', 'erz'])],
        run10: [(k) => { k.rec = { series: { v: 10, d: today() } }; }, (k) => { k.rec = { series: { v: 9, d: today() } }; }],
        run20: [(k) => { k.rec = { series: { v: 20, d: today() } }; }, (k) => { k.rec = { series: { v: 19, d: today() } }; }],
        run40: [(k) => { k.rec = { series: { v: 40, d: today() } }; }, (k) => { k.rec = { series: { v: 39, d: today() } }; }],
        perfekt1: [(k) => { k.cnt = { pr: 1 }; }, (k) => { k.cnt = { pr: 0 }; }],
        perfekt10: [(k) => { k.cnt = { pr: 10 }; }, (k) => { k.cnt = { pr: 9 }; }],
        runden10: [(k) => { k.cnt = { lr: 10 }; }, (k) => { k.cnt = { lr: 9 }; }],
        runden100: [(k) => { k.cnt = { lr: 100 }; }, (k) => { k.cnt = { lr: 99 }; }],
        tage3: [(k) => { k.act = days(3); }, (k) => { k.act = [S.addDays(today(), -5), S.addDays(today(), -1), today()]; }],
        tage7: [(k) => { k.act = days(7); }, (k) => { k.act = days(6); }],
        tage30: [(k) => { k.act = days(30); }, (k) => { k.act = days(29); }],
        auffr5: [(k) => { k.cnt = { rv: 5 }; }, (k) => { k.cnt = { rv: 4 }; }],
        auffr30: [(k) => { k.cnt = { rv: 30 }; }, (k) => { k.cnt = { rv: 29 }; }],
        mission1: [(k) => { k.cnt = { mm: 1 }; }, (k) => { k.cnt = { mm: 0 }; }],
        mission25: [(k) => { k.cnt = { mm: 25 }; }, (k) => { k.cnt = { mm: 24 }; }],
        tagesheld: [(k) => { k.cnt = { md: 5 }; }, (k) => { k.cnt = { md: 4 }; }],
        karten10: [(k) => { k.cards = {}; D.CARDS.slice(0, 10).forEach((c) => { k.cards[c.id] = 1; }); }, (k) => { k.cards = {}; D.CARDS.slice(0, 9).forEach((c) => { k.cards[c.id] = 1; }); }],
        karten25: [(k) => { k.cards = {}; D.CARDS.slice(0, 25).forEach((c) => { k.cards[c.id] = 1; }); }, (k) => { k.cards = {}; D.CARDS.slice(0, 24).forEach((c) => { k.cards[c.id] = 1; }); }],
        kartenalle: [(k) => { k.cards = {}; D.CARDS.forEach((c) => { k.cards[c.id] = 1; }); }, (k) => { k.cards = {}; D.CARDS.slice(1).forEach((c) => { k.cards[c.id] = 1; }); }],
        episch1: [(k) => { k.cards = { [D.CARDS.find((c) => c.r === 'e').id]: 1 }; }, (k) => { k.cards = { [D.CARDS.find((c) => c.r === 's').id]: 3 }; }],
        sticker25: [() => { P.profile.stickers = LT.stickers.slice(0, 25).map((s) => s.id); }, () => { P.profile.stickers = LT.stickers.slice(0, 24).map((s) => s.id); }],
      };
      o.missing = list.map((b) => b.id).filter((id) => !setups[id]).concat(Object.keys(setups).filter((id) => !list.find((b) => b.id === id)));
      o.badReach = []; o.badEdge = [];
      list.forEach((b) => {
        const st = setups[b.id]; if (!st) return;
        reset(); st[0](P.profile.k4); const got = S.badges.check().map((x) => x.id);
        if (got.indexOf(b.id) < 0) o.badReach.push(b.id);
        reset(); st[1](P.profile.k4); const got2 = S.badges.check().map((x) => x.id);
        if (got2.indexOf(b.id) >= 0) o.badEdge.push(b.id);
      });
      // früheres Datum bleibt; nichts doppelt; Pakete: jedes zweite Abzeichen eins, nie doppelt
      reset(); P.profile.k4.bd = { start: '2020-01-01' }; P.profile.k4.cnt = { lr: 1, pr: 1, mm: 1 };
      const g1 = S.badges.check().map((x) => x.id); const g2 = S.badges.check().map((x) => x.id);
      o.keep = [P.profile.k4.bd.start, g1.sort().join(), g2.length, S.cards.pending().join()];
      reset(); P.profile.k4.cnt = { lr: 1, pr: 1, mm: 1, rv: 5 }; S.badges.check(); const p4 = S.cards.pending().join();
      o.packs = p4;
      // Abzeichen verschwinden nie (auch wenn die Bedingung später nicht mehr gilt)
      P.profile.k4.cnt = {}; S.badges.check();
      o.stay = S.badges.count() >= 4;
      // --- Rekorde
      reset(); const d = today();
      const r1 = S.rec.offer('series', 5, 'Serie', d); const m1 = S.msgs.length;
      const r2 = S.rec.offer('series', 5, 'Serie', '2099-01-01'); const r3 = S.rec.offer('series', 4, 'Serie', d);
      const r4 = S.rec.offer('series', 7, 'Serie', d); const r5 = S.rec.offer('series', 9, 'Serie', d);
      const msg = S.msgs.filter((m) => m.kind === 'record');
      o.rec = [r1.improved && r1.first, m1 === 0, r2.improved, r3.improved, r4.improved && !r4.first, msg.length, /Neuer Rekord/.test(msg[0].text) && /vorher 5/.test(msg[0].text) && /9/.test(msg[0].text), S.rec.get('series').v, S.rec.get('series').d === d, S.rec.offer('x', 0, 'x').improved, S.rec.offer('x', -3, 'x').improved];
      return o;
    });
    // Grenze bewusst von 40 auf 60 angehoben (Stufe E: Satz-Werkstatt bringt Abzeichen 39, Kartenmeister 41, Fahrrad-Profi 42, Englisch-Profi 43, Geometrie, Wort-Experte und Satz-Schmied 46, Autor und Textsorten 48; weitere Spiele sollen nicht an der Obergrenze scheitern)
    add('Abzeichen: 20–60 Stück, Ids (a–z, 0–9, ≤ 12 Zeichen) eindeutig, Titel und Bedingung als Text', B.n >= 20 && B.n <= 60 && B.ids && !B.missing.length, JSON.stringify([B.n, B.ids, B.missing]));
    add('Abzeichen: jedes folgt aus dem Spielstand (erreichbar) und gilt knapp darunter noch nicht; ein frischer Stand bekommt keins', !B.badReach.length && !B.badEdge.length && B.fresh === '', JSON.stringify([B.badReach, B.badEdge, B.fresh]));
    add('Abzeichen: früheres Datum bleibt, nichts doppelt, Kartenpaket für jedes zweite (nie doppelt), Abzeichen verschwinden nie', B.keep[0] === '2020-01-01' && B.keep[1] === 'mission1,perfekt1' && B.keep[2] === 0 && B.keep[3] === 'b:1' && /b:1/.test(B.packs) && B.stay, JSON.stringify([B.keep, B.packs, B.stay]));
    add('Rekorde „Du gegen dich“: erster Wert ohne Meldung, nur ein höherer Wert ersetzt, Gleichstand behält das frühere Datum, „Neuer Rekord“ einmal je Runde mit dem Stand davor, 0 und negativ zählen nicht', B.rec[0] && B.rec[1] && !B.rec[2] && !B.rec[3] && B.rec[4] && B.rec[5] === 1 && B.rec[6] && B.rec[7] === 9 && B.rec[8] && !B.rec[9] && !B.rec[10], JSON.stringify(B.rec));

    const Mi = await page.evaluate(() => {
      const S = LT.k4s, P = LT.progress, o = {};
      const reset = () => { P.profile.k4 = { v: 1, skills: {} }; P.profile.stickers = []; S.msgs.length = 0; S.dayOverride = null; S.testEnforce = false; };
      reset();
      // bestimmt aus Datum + Kind, ohne Math.random
      const mr = Math.random; let calls = 0; Math.random = () => { calls++; return 0.3; };
      const day = (n) => S.addDays('2099-03-01', n);
      const j = (d, k) => JSON.stringify(S.missions.define(d, k));
      let diffKid = 0, diffDay = 0, same = 0;
      for (let i = 0; i < 30; i++) { if (j(day(i), 'p1') === j(day(i), 'p1')) same++; if (j(day(i), 'p1') !== j(day(i), 'p2')) diffKid++; if (j(day(i), 'p1') !== j(day(i + 1), 'p1')) diffDay++; }
      Math.random = mr;
      const defs = S.missions.define(day(0), 'p1');
      o.det = [same, diffKid, diffDay, calls, defs.length, defs[2].t !== defs[3].t, defs.every((x) => x.t && x.n > 0)];
      // A: Auffrischer = fällige Fehler, sonst eine Lernrunde; B: schwächste Fertigkeit
      P.profile.k4.skills = { mal: { lv: 5, n: 10, ok: 9, streak: 0, t: 1 }, rest: { lv: 2, n: 10, ok: 3, streak: 0, t: 1, due: 0, rep: [{ k: 'x', p: 1 }, { k: 'x', p: 2 }, { k: 'x', p: 3 }, { k: 'x', p: 4 }] }, geteilt: { lv: 2, n: 10, ok: 8, streak: 0, t: 1 }, runden: { lv: 1, n: 2, ok: 0, streak: 0, t: 1 } };
      const dd = S.missions.define(day(1), 'p1');
      o.ab = [dd[0].t, dd[0].n, dd[1].t, dd[1].k];
      P.profile.k4.skills.rest.due = Date.now() + 5 * 86400000;
      o.a2 = S.missions.define(day(1), 'p1')[0].t;
      // Fortschritt nur aus echten Ergebnissen; Belohnungen einmalig; alle drei → Kartenpaket des Tages
      reset(); S.dayOverride = '2099-03-05';
      const t = S.missions.ensure();
      t.defs = [{ t: 'rev', n: 2 }, { t: 'skill', k: 'mal', n: 3 }, { t: 'series', n: 5 }, { t: 'good', n: 1 }];
      const prog = () => JSON.stringify(S.missions.today().list.map((m) => m.defs.map((x) => x.p)));
      S.onTask('rest', true, { k: 'a', p: 1, review: true });
      const p1 = prog();
      S.onTask('mal', true, { k: 'a', p: 2 });
      S.onTask('rest', false, { k: 'b', p: 2, review: true });
      const p2 = prog();
      const sh2 = S.shine.balance();
      for (let i = 0; i < 2; i++) S.onTask('mal', true, { k: 'a', p: 3 });
      const sh3 = S.shine.balance();
      for (let i = 0; i < 5; i++) S.onTask('rest', true, { k: 'q', p: i });
      const m = S.missions.today();
      const sh4 = S.shine.balance();
      o.prog = [p1, p2, sh2, sh3, m.list.map((x) => x.done).join(), sh4, S.cnt('mm'), S.cards.pending().join()];
      S.onRound(LT.games['kopfrechen-dojo'], { score: 0.9, stars: 3 });
      for (let i = 0; i < 4; i++) S.onRound(LT.games['kopfrechen-dojo'], { score: 0.6, stars: 2 });
      const m2 = S.missions.today();
      o.done = [m2.all, S.cnt('md'), S.cards.pending().filter((x) => x === 'm:2099-03-05').length, S.shine.balance() - sh4, S.cnt('lr'), S.cnt('mm')];
      // Spiel/Kreatives zählt nicht als Lernrunde
      const lr = S.cnt('lr'); S.onRound(LT.games.ausmalen, { score: null, stars: 0 });
      o.kind = [S.cnt('lr') === lr, S.cnt('pl') + S.cnt('cr') >= 0, S.dayStats().l];
      // Lernstreifen: ein freier Tag ist erlaubt, zwei in Folge beenden still; nichts geht verloren
      const st = (acts, d) => { P.profile.k4.act = acts; const r = S.streak(d); return r.cur + '/' + r.best; };
      const A = S.addDays;
      o.streak = [st(['2099-05-01', '2099-05-03'], '2099-05-03'), st(['2099-05-01', '2099-05-03'], '2099-05-04'), st(['2099-05-01', '2099-05-03'], '2099-05-05'), st(['2099-05-01', '2099-05-03'], '2099-05-06'),
        st(['2099-05-01', '2099-05-04'], '2099-05-04'), st(['2099-05-01', '2099-05-02', '2099-05-04', '2099-05-05', '2099-05-07'], '2099-05-07'), st([], '2099-05-07'), A('2099-05-31', 1)];
      const bd0 = JSON.stringify(P.profile.k4.bd || {}), c0 = JSON.stringify(P.profile.k4.cards || {});
      st(['2099-05-01'], '2099-08-01');
      o.nopunish = [JSON.stringify(P.profile.k4.bd || {}) === bd0, JSON.stringify(P.profile.k4.cards || {}) === c0];
      // neuer Tag: neue Missionen, der alte Tag bleibt
      S.dayOverride = '2099-03-06'; const t2 = S.missions.today();
      o.newday = [t2.day, t2.doneCount, !!P.profile.k4.ms['2099-03-05'], Object.keys(P.profile.k4.ms).length];
      return o;
    });
    add('Tagesmissionen: drei je Tag (A Auffrischer, B Stärken, C zur Wahl aus zwei), bestimmt aus Datum + Kind (30 Tage gleich, andere Kinder/Tage anders, kein Math.random)', Mi.det[0] === 30 && Mi.det[1] >= 12 && Mi.det[2] >= 12 && Mi.det[3] === 0 && Mi.det[4] === 4 && Mi.det[5] && Mi.det[6], JSON.stringify(Mi.det));
    add('Tagesmissionen: Auffrischer = fällige Fehler (höchstens 3), sonst eine Lernrunde; Stärken = schwächste geübte Fertigkeit (niedrigste Stufe, dann Trefferquote)', Mi.ab.join() === 'rev,3,skill,rest' && Mi.a2 === 'round', JSON.stringify([Mi.ab, Mi.a2]));
    add('Tagesmissionen: Fortschritt nur aus echten Aufgaben/Runden, Belohnung (✨) je Mission einmal, alle drei → genau ein Kartenpaket „m:Datum“, Zähler stimmen', Mi.prog[0] === '[[1],[0],[1,0]]' && Mi.prog[1] === '[[2],[1],[2,0]]' && Mi.prog[2] === 2 && Mi.prog[3] === 5 && Mi.prog[4] === 'true,true,true' && Mi.prog[5] === 8 && Mi.prog[6] === 3 && /m:2099-03-05/.test(Mi.prog[7]) && Mi.done[0] && Mi.done[1] === 1 && Mi.done[2] === 1 && Mi.done[3] === 0, JSON.stringify([Mi.prog, Mi.done]));
    add('Spiel- und Kreativrunden zählen nicht als Lernrunde; Lernstreifen mit Schonfrist (ein freier Tag erlaubt, zwei beenden still), keine Strafen (Abzeichen/Karten bleiben); neuer Tag = neue Missionen', Mi.kind[0] && Mi.streak[0] === '2/2' && Mi.streak[1] === '2/2' && Mi.streak[2] === '2/2' && Mi.streak[3] === '0/2' && Mi.streak[4] === '1/1' && Mi.streak[5] === '5/5' && Mi.streak[6] === '0/0' && Mi.streak[7] === '2099-06-01' && Mi.nopunish.every(Boolean) && Mi.newday[0] === '2099-03-06' && Mi.newday[1] === 0 && Mi.newday[2] && Mi.newday[3] === 2, JSON.stringify([Mi.kind, Mi.streak, Mi.nopunish, Mi.newday]));
    await page.context().close();
  }


  /* ======================= Spielanteil (Spielmarken), Vorschule/Klasse 1 unverändert ======================= */
  if (gehoert(5)) {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const G = await page.evaluate(() => {
      const S = LT.k4s, P = LT.progress, o = {};
      const reset = () => { P.profile.k4 = { v: 1, skills: {} }; S.msgs.length = 0; S.dayOverride = null; S.testEnforce = true; S.allowOnce = false; P.setSetting('playShare', 'locker'); };
      // Kreativspiele kaufen mit der Marke ein Zeitfenster (900 s, Tests dazu: tests/suites/korrektur.js): hier die Zeit als verbraucht ansehen, damit jeder Start eine Marke kostet
      const burn = () => Object.values(P.profile.k4.days || {}).forEach((d) => Object.values(d).forEach((r) => { r.kt = r.kt || {}; r.kt.k = (r.kt.k || 0) + 900; }));
      const dojo = LT.games['kopfrechen-dojo'], paint = LT.games.ausmalen;
      o.kinds = [dojo.kind, paint.kind, LT.games['werkstatt'] ? 1 : 0, Object.values(LT.games).every((g) => ['lern', 'spiel', 'kreativ'].includes(g.kind)), LT.games.zaehlen.kind];
      reset();
      // locker: 1 Marke zum Start, +1 je 2 Lernrunden
      const st0 = S.play.status();
      o.locker0 = [st0.mode, st0.allowed, st0.tokens, S.play.blocked(paint), S.play.blocked(dojo)];
      S.play.onStart(paint); burn();
      o.locker1 = [S.play.status().tokens, S.play.blocked(paint), S.play.blocked(dojo), S.dayStats().p];
      S.onRound(dojo, { score: 0.5, stars: 1 }); const a1 = S.play.status().tokens;
      S.onRound(dojo, { score: 0.5, stars: 1 }); const a2 = S.play.status().tokens;
      S.onRound(dojo, { score: 0.5, stars: 1 }); const a3 = S.play.status().tokens;
      S.onRound(dojo, { score: 0.5, stars: 1 }); const a4 = S.play.status().tokens;
      o.locker2 = [a1, a2, a3, a4, S.play.blocked(paint)];
      // höchstens etwa ein Drittel der Runden: nach n Lernrunden höchstens 1 + n/2 Spielrunden
      // streng
      reset(); P.setSetting('playShare', 'streng');
      const s0 = S.play.status();
      for (let i = 0; i < 2; i++) S.onRound(dojo, { score: 1, stars: 3 });
      const s2 = S.play.status().tokens; S.onRound(dojo, { score: 1, stars: 3 }); const s3 = S.play.status().tokens;
      o.streng = [s0.tokens, s2, s3, S.play.blocked(paint)];
      // aus
      reset(); P.setSetting('playShare', 'aus');
      for (let i = 0; i < 20; i++) { S.play.onStart(paint); burn(); }
      o.aus = [S.play.status().tokens === Infinity, S.play.blocked(paint), S.dayStats().p];
      // ungültiger Wert gilt als locker; Eltern-Ausnahme gilt einmal
      reset(); P.profile.settings.playShare = 'kaputt';
      o.bad = S.play.mode();
      P.setSetting('playShare', 'locker');
      S.play.onStart(paint); burn(); const blockedNow = S.play.blocked(paint);
      S.play.allowOnce(); const open1 = !S.play.blocked(paint); S.play.onStart(paint); burn(); const again = S.play.blocked(paint);
      o.once = [blockedNow, open1, again, S.dayStats().p];
      // neuer Tag: Marken beginnen von vorn (Zeit-Überschreibung)
      S.dayOverride = '2099-06-01'; const nd = S.play.status();
      o.newday = [nd.played, nd.tokens, S.play.blocked(paint)];
      // ohne Testschalter prüft der Testmodus nichts (die anderen Suiten starten Spiele frei)
      S.testEnforce = false; S.play.onStart(paint); S.play.onStart(paint);
      o.testfree = S.play.blocked(paint);
      S.testEnforce = true;
      // Zähler ist je Schreiber ein Maximum: zwei Geräte desselben Tages (merge) → Summe der Schreiber
      reset(); S.dayOverride = '2099-07-01';
      P.profile.k4.days = { '2099-07-01': { 'a.0': { l: 2, p: 1, n: 0, a: {}, kt: {} }, 'b.0': { l: 1, p: 1, n: 0, a: {}, kt: {} } } };
      const sm = S.play.status();
      o.multi = [sm.learn, sm.played, sm.allowed, sm.tokens];
      return o;
    });
    add('Spielart: kind je Spiel (Standard „lern“, freies Malen „kreativ“), nur drei zulässige Werte', G.kinds[0] === 'lern' && G.kinds[1] === 'kreativ' && G.kinds[3] && G.kinds[4] === 'lern', JSON.stringify(G.kinds));
    add('Spielmarken „locker“: 1 zum Tagesstart, 1 je 2 Lernrunden, Spiel/Kreatives kostet 1, Lernen nie gesperrt', G.locker0.join() === 'locker,1,1,false,false' && G.locker1.join() === '0,true,false,1' && G.locker2.join() === '0,1,1,2,false', JSON.stringify([G.locker0, G.locker1, G.locker2]));
    add('Spielmarken „streng“ (1 je 3 Lernrunden, keine zum Start), „aus“ (keine Begrenzung), ungültige Einstellung gilt als „locker“', G.streng.join() === '0,0,1,false' || (G.streng[0] === 0 && G.streng[1] === 0 && G.streng[2] === 1), JSON.stringify(G.streng));
    add('Spielmarken „aus“ und Eltern-Ausnahme: aus = nie gesperrt; ungültiger Wert = locker; „Trotzdem spielen“ (allowOnce) gilt genau einmal; neuer Tag beginnt von vorn; Testmodus prüft nur mit Schalter', G.aus[0] && !G.aus[1] && G.aus[2] === 20 && G.bad === 'locker' && G.once.join() === 'true,true,true,2' && G.newday.join() === '0,1,false' && G.testfree === false, JSON.stringify([G.aus, G.bad, G.once, G.newday, G.testfree]));
    add('Spielmarken zählen Lernrunden und Spielrunden aller Geräte eines Tages (Summe der Schreiber)', G.multi.join() === '3,2,2,0', JSON.stringify(G.multi));

    // ---- Oberfläche des Tors: Hinweis, Später, Eltern-Passwort, Nochmal
    const H = await page.evaluate(async () => {
      const S = LT.k4s, P = LT.progress, A = LT.app, o = {};
      P.profile.k4 = { v: 1, skills: {} }; S.dayOverride = null; S.testEnforce = true; S.allowOnce = false; P.setSetting('playShare', 'locker');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      // Kreativspiele kaufen mit der Marke ein Zeitfenster (900 s, siehe Korrektur-Tests): „aufgebraucht“ simulieren, sonst wäre das Wiederöffnen frei
      const burn = () => Object.values(P.profile.k4.days || {}).forEach((d) => Object.values(d).forEach((r) => { r.kt = r.kt || {}; r.kt.k = (r.kt.k || 0) + 900; }));
      A.screen = null; A.showHome(); await wait(200);
      A.startGame('ausmalen', { from: 'area' }); await wait(200);
      o.first = [!!LT.engine.current, A.screen, S.dayStats().p]; // Marke ist da: das Spiel startet
      LT.engine.stop(); A.showHome(); await wait(200); burn();
      A.startGame('ausmalen', { from: 'area' }); await wait(700); // Einblend-Animation abwarten, sonst messen wir den Skalierungsrahmen
      const ov = document.querySelector('[data-test="k4s-hint"]');
      o.hint = [!!ov, !LT.engine.current, A.screen, ov ? ov.textContent.replace(/\s+/g, ' ') : ''];
      o.btns = ov ? [...ov.querySelectorAll('button')].map((b) => b.textContent.trim()) : [];
      o.sizes = ov ? [...ov.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().height)) : [];
      // Später: Hinweis weg, nichts gestartet
      [...ov.querySelectorAll('button')].find((b) => /Später/.test(b.textContent)).click(); await wait(100);
      o.later = [!document.querySelector('[data-test="k4s-hint"]'), !LT.engine.current];
      // Eltern: falsches Passwort → nichts; richtiges → Spiel startet einmal
      const ask = LT.ui.askPassword;
      A.startGame('ausmalen', { from: 'area' }); await wait(100);
      LT.ui.askPassword = () => Promise.resolve(false);
      document.querySelector('[data-test="k4s-parent-allow"]').click(); await wait(150);
      o.wrong = [!LT.engine.current, !!document.querySelector('[data-test="k4s-hint"]')];
      LT.ui.askPassword = () => Promise.resolve(true);
      document.querySelector('[data-test="k4s-parent-allow"]').click(); await wait(250);
      o.right = [!!LT.engine.current, !document.querySelector('[data-test="k4s-hint"]'), S.dayStats().p];
      LT.ui.askPassword = ask;
      LT.engine.stop(); A.screen = null; A.showHome(); await wait(150); burn();
      A.startGame('ausmalen', { from: 'area' }); await wait(150);
      o.afterOnce = [!!document.querySelector('[data-test="k4s-hint"]'), !LT.engine.current];
      document.querySelectorAll('.overlay').forEach((x) => x.remove());
      // Nochmal: ein Spiel der Art „spiel“ – nach der ersten Runde ohne Marke kommt der Hinweis statt der neuen Runde
      LT.registerGame({ id: 'k4-spielprobe', area: 'mathe4', kind: 'spiel', title: 'Spielprobe', icon: '🎲', levels: 1, rounds: 1, stages: ['klasse4'], task: async (ctx) => { await ctx.sleep(10); } });
      P.profile.k4 = { v: 1, skills: {} }; S.dayOverride = '2099-08-01';
      A.screen = null; A.showHome(); await wait(150);
      A.startGame('k4-spielprobe', { from: 'area' });
      for (let i = 0; i < 60 && !document.querySelector('[data-test="round-end"]'); i++) await wait(100);
      o.round = [!!document.querySelector('[data-test="round-end"]'), S.dayStats().p];
      const again = document.querySelector('.round-again'); again && again.click(); await wait(250);
      o.nochmal = [!!document.querySelector('[data-test="k4s-hint"]'), !document.querySelector('[data-test="round-end"]'), S.dayStats().p];
      return o;
    });
    add('Tor: mit Marke startet das Spiel; ohne Marke ruhiger Hinweis „Erst noch eine Lernrunde, dann geht es weiter.“ mit „Lernrunde starten“, „Später“ und klein „Eltern: Trotzdem spielen“ (Tippflächen ≥ 44 px), nichts gestartet', H.first[0] && H.first[1] === 'game' && H.first[2] === 1 && H.hint[0] && H.hint[1] && /Erst noch eine Lernrunde, dann geht es weiter\./.test(H.hint[3]) && H.btns.some((b) => /Lernrunde starten/.test(b)) && H.btns.some((b) => /Später/.test(b)) && H.btns.some((b) => /Eltern: Trotzdem spielen/.test(b)) && H.sizes.every((x) => x >= 44) && !/verboten|nicht erlaubt|Strafe/i.test(H.hint[3]), JSON.stringify([H.sizes, H.first, H.hint.slice(0, 3), H.btns.length]));
    add('Tor: „Später“ schließt, „Trotzdem spielen“ nur hinter dem Passwort (falsch = nichts, richtig = ein Spiel, danach wieder der Hinweis)', H.later.every(Boolean) && H.wrong.join() === 'true,true' && H.right.join() === 'true,true,2' && H.afterOnce.join() === 'true,true', JSON.stringify([H.later, H.wrong, H.right, H.afterOnce]));
    add('Tor: auch „Nochmal“ am Rundenende kostet eine Marke – ohne Marke kommt der Hinweis', H.round[0] && H.round[1] === 1 && H.nochmal.join() === 'true,true,1', JSON.stringify([H.round, H.nochmal]));
    await page.context().close();
  }

  // Spielzeit zählt für die 45 Minuten, auch Kreatives; Lernzeit/Spielzeit/Kreativzeit getrennt für den Elternbereich
  if (gehoert(6)) {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    await page.evaluate(() => { LT.k4s.testEnforce = false; LT.app.screen = null; LT.app.showHome(); });
    const t0 = await page.evaluate(() => ({ today: LT.progress.todaySeconds(), rem: LT.app.remainingSeconds() }));
    await page.evaluate(() => { LT.app.startGame('ausmalen', { from: 'area' }); });
    await page.waitForTimeout(11500);
    const t1 = await page.evaluate(() => { const s = LT.k4s.dayStats(); LT.k4s.flushTime(); const s2 = LT.k4s.dayStats(); return { today: LT.progress.todaySeconds(), rem: LT.app.remainingSeconds(), kt: s2.kt, a: s2.a, w: LT.k4s.week().slice(-1)[0].total, pre: s.kt }; });
    add('Spielzeit zählt voll für das Tageslimit (45 Minuten) und wird als Kreatives gemessen: Restzeit sinkt, Zeit je Bereich + Art im Tag', t1.today - t0.today >= 9 && t0.rem - t1.rem >= 9 && (t1.kt.k || 0) >= 9 && (t1.a.werkstatt || 0) >= 9 && t1.w >= 9, JSON.stringify([t0, t1]));
    await page.context().close();
  }

  // Vorschule und Klasse 1: nichts davon
  if (gehoert(7)) for (const [label, prof] of [['Klasse 1', k1kid()], ['Vorschule', kid(5, { name: 'Kim' })]]) {
    const page = await open(env, { picked: true, local: { profile: prof } });
    const V = await page.evaluate(async () => {
      const S = LT.k4s, P = LT.progress, A = LT.app, o = {};
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      S.testEnforce = true;
      o.active = [S.active(), S.play.applies(LT.games.ausmalen), S.play.blocked(LT.games.ausmalen), S.play.canStart(LT.games.ausmalen)];
      A.screen = null; A.showHome(); await wait(300);
      o.home = [!!document.querySelector('[data-test="k4s-home"]'), !!document.querySelector('[data-test="k4s-open"]'), LT.stickersFor().length, P.starsPerSticker(), A.k4Tab()];
      // zehnmal Malen starten: nie ein Hinweis
      let hint = 0, started = 0;
      for (let i = 0; i < 4; i++) { A.screen = null; A.startGame('ausmalen', { from: 'area' }); await wait(80); if (document.querySelector('[data-test="k4s-hint"]')) hint++; if (LT.engine.current) started++; LT.engine.stop(); }
      o.paint = [hint, started];
      // eine Lernrunde (Test-Löser)
      LT.test.start('zaehlen'); await wait(200);
      for (let i = 0; i < 120 && !document.querySelector('[data-test="round-end"]'); i++) { const m = document.querySelector('[data-test-correct]'); if (m) m.click(); LT.test.solve(); await wait(120); }
      o.round = [!!document.querySelector('[data-test="round-end"]'), !!document.querySelector('[data-test="k4s-extras"]'), P.profile.k4 === undefined, S.msgs.length];
      const stars0 = P.profile.stars, st0 = P.profile.stickers.length;
      P.addStars(8); o.pace = [P.profile.stickers.length - st0 >= 2, P.profile.stars - stars0];
      A.showParents('overview'); await wait(150);
      o.tabs = [...document.querySelectorAll('.parents .tab')].map((t) => t.textContent.trim());
      o.keys = Object.keys(P.profile).filter((k) => k === 'k4');
      return o;
    });
    add(`${label}: ohne Sammeln und Ziele – keine Karte/Knopf auf der Weltkarte, Spielmarken greifen nie (Malen startet immer), Katalog 56, 4 Sterne je Sticker, kein profile.k4, kein Tab „Klasse 3/4“, keine Rundenende-Zusatzzeilen`, V.active.join() === 'false,false,false,true' && V.home.join() === 'false,false,56,4,false' && V.paint.join() === '0,4' && V.round[0] && !V.round[1] && V.round[2] && V.round[3] === 0 && V.pace[0] && !V.tabs.some((t) => /Klasse 3\/4/.test(t)) && !V.keys.length, JSON.stringify(V));
    await page.context().close();
  }


  /* ======================= Oberfläche und Layout (sieben Größen) ======================= */
  const LIB = `
    const W = innerWidth, H = innerHeight, wait = async (ms) => { await new Promise((r) => setTimeout(r, ms)); await window.__ruhe(); }; // gemessen wird erst, wenn die Einblendungen fertig sind
    const R = (n) => n.getBoundingClientRect();
    const inV = (r) => r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1;
    const bad = [];
    const chk = (c, m) => { if (!c) bad.push(m); };
    const btnOK = (n, label) => { if (!n) { bad.push(label + ' fehlt'); return; } const r = R(n); chk(inV(r), label + ' nicht im Bild ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); chk(n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5, label + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight); }; // Layoutgröße: unabhängig von der Einblend-Skalierung
    const noHScroll = (label) => chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1, label + ' scrollt seitlich ' + document.documentElement.scrollWidth);
    const infinite = (root, label) => { const bad2 = [...root.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' && c.animationIterationCount.split(',').indexOf('infinite') >= 0; }); chk(!bad2.length, label + ' endlose Animation: ' + bad2.slice(0, 2).map((e) => e.className)); };
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => [...document.querySelectorAll(sel)];
  `;
  const play = (page, body) => page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`);
  if (gehoert(8)) for (const [vname, vp] of VIEWS) {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
    const out1 = [];
    // Weltkarte
    out1.push(...await play(page, `
      LT.app.screen = null; LT.app.showHome(); await wait(500);
      btnOK($('[data-test="k4s-open"]'), 'Sammlung-Knopf');
      const box = $('[data-test="k4s-home"]'); chk(!!box, 'Missionen-Karte fehlt');
      if (box) { const r = R(box); chk(r.left >= -1 && r.right <= W + 1, 'Missionen-Karte seitlich ' + Math.round(r.left) + '/' + Math.round(r.right)); chk(r.height >= 43.5, 'Missionen-Karte flach ' + Math.round(r.height)); chk(r.top < H, 'Missionen-Karte unter dem Bild'); }
      $$('.screen.home .topbar button').forEach((b, i) => { const r = R(b); chk(r.left >= -1 && r.right <= W + 1, 'Kopfzeile Knopf ' + i + ' seitlich ' + Math.round(r.right)); });
      noHScroll('Weltkarte');
      infinite($('.k4h'), 'Missionen-Karte');
    `));
    // Missionen
    out1.push(...await play(page, `
      $('[data-test="k4s-home"]').click(); await wait(250);
      const ov = $('[data-test="k4s-missions"]'); chk(!!ov, 'Missionen-Fenster fehlt');
      if (ov) {
        const pr = R(ov.querySelector('.panel')); chk(inV(pr), 'Missionen-Fenster nicht im Bild ' + [pr.left, pr.top, pr.right, pr.bottom].map(Math.round));
        $$('.k4s-missions .actions .btn').forEach((b, i) => btnOK(b, 'Missionen-Knopf ' + i));
        chk($$('.k4m').length === 3, 'drei Missionen erwartet');
        infinite(ov, 'Missionen');
        $('.k4s-missions .actions .btn:last-child').click(); await wait(100);
      }
    `));
    // Kartenpaket
    out1.push(...await play(page, `
      LT.k4s.cards.grant('t:1'); LT.k4s.cards.grant('t:2');
      LT.k4s.ui.openPack('t:1'); await wait(250);
      btnOK($('[data-test="k4s-pack"]'), 'Paket');
      $$('.k4s-pack-ov .actions .btn').forEach((b, i) => btnOK(b, 'Paket-Knopf ' + i));
      const pr0 = R($('.k4s-pack-ov .panel')); chk(inV(pr0), 'Paket-Fenster (zu) nicht im Bild');
      $('[data-test="k4s-pack"]').click(); await wait(200);
      const flips = $$('[data-test="k4s-flip"]'); chk(flips.length === 3, 'drei Karten erwartet');
      flips.forEach((b, i) => btnOK(b, 'Karte ' + i));
      $$('.k4s-pack-ov .actions .btn').forEach((b, i) => btnOK(b, 'Alle-Knopf ' + i));
      flips.forEach((b) => b.click()); await wait(600);
      const pr = R($('.k4s-pack-ov .panel')); chk(inV(pr), 'Paket-Fenster (offen) nicht im Bild ' + [pr.left, pr.top, pr.right, pr.bottom].map(Math.round));
      $$('.k4s-pack-ov .actions .btn').forEach((b, i) => btnOK(b, 'Paket-Ende-Knopf ' + i));
      const flag = $('.k4s-flip .k4c-flag'); if (flag) { const fr = R(flag), pp = R($('.k4s-pack-ov .panel')); chk(fr.left >= pp.left - 1 && fr.right <= pp.right + 1 && fr.top >= pp.top - 1, '„Neu!“ abgeschnitten'); }
      chk($$('.k4s-flip.is-up').length === 3, 'alle drei umgedreht');
      infinite($('.k4s-pack-ov'), 'Paket');
      $$('.overlay').forEach((o) => o.remove());
    `));
    // Sammlung
    out1.push(...await play(page, `
      LT.k4s.ui.show('karten'); await wait(300);
      noHScroll('Sammlung');
      $$('.k4s-tab').forEach((b, i) => btnOK(b, 'Tab ' + i));
      const banner = $('[data-test="k4s-banner"]'); btnOK(banner, 'Paket-Hinweis');
      const chips = $$('.k4s-chip'); chk(chips.length >= 9, 'Filter fehlen');
      chips.forEach((b, i) => { const r = R(b); chk(r.height >= 43.5, 'Filter ' + i + ' flach ' + Math.round(r.height)); });
      $$('.k4s-filters').forEach((f, i) => { const r = R(f); chk(r.left >= -1 && r.right <= W + 1, 'Filterzeile ' + i + ' seitlich'); });
      const tiles = $$('.k4c'); chk(tiles.length === 50, '50 Kacheln erwartet, ' + tiles.length);
      tiles.forEach((b, i) => { const r = R(b); if (r.width < 43.5 || r.height < 43.5 || r.right > W + 1 || r.left < -1) bad.push('Kachel ' + i + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' @' + Math.round(r.left) + '-' + Math.round(r.right)); });
      infinite($('.k4s-screen'), 'Sammlung');
      // Karte antippen
      const own = $('.k4c:not(.is-locked)'); chk(!!own, 'keine Karte im Album'); if (own) { own.click(); await wait(200); const d = $('[data-test="k4s-card"]'); chk(!!d, 'Karte groß fehlt'); if (d) { const pr = R(d.querySelector('.panel')); chk(inV(pr), 'Karte groß nicht im Bild ' + [pr.left, pr.top, pr.right, pr.bottom].map(Math.round)); $$('.k4s-detail .actions .btn').forEach((b, i) => btnOK(b, 'Karte-Knopf ' + i)); d.remove(); } }
      // Abzeichen, Rekorde
      $('[data-tab="abzeichen"]').click(); await wait(200);
      noHScroll('Abzeichen'); const bt = $$('.k4b'); chk(bt.length >= 20, 'Abzeichen fehlen'); bt.forEach((b, i) => { const r = R(b); if (r.width < 43.5 || r.height < 43.5 || r.right > W + 1) bad.push('Abzeichen ' + i + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
      $('[data-tab="rekorde"]').click(); await wait(200);
      noHScroll('Rekorde');
      // Filter benutzen: Reihe Weltall + selten → nur passende Karten, Knöpfe bleiben ≥ 44
      $('[data-tab="karten"]').click(); await wait(150);
      $('[data-chip="cat-w"]').click(); await wait(150); $('[data-chip="r-s"]').click(); await wait(150);
      const f = $$('.k4c'); chk(f.length >= 1 && f.length <= 8, 'Filter Weltall+selten ergibt ' + f.length);
      view = null;
    `.replace('view = null;', '')));
    // Hinweis
    out1.push(...await play(page, `
      LT.k4s.dayOverride = '2099-09-01'; LT.k4s.testEnforce = true; LT.k4s.play.onStart(LT.games.ausmalen);
      Object.values(LT.progress.profile.k4.days || {}).forEach((d) => Object.values(d).forEach((r) => { r.kt = r.kt || {}; r.kt.k = (r.kt.k || 0) + 900; })); // Zeitfenster der Marke verbraucht
      LT.app.screen = null; LT.app.showHome(); await wait(300);
      LT.app.startGame('ausmalen', { from: 'area' }); await wait(250);
      const ov = $('[data-test="k4s-hint"]'); chk(!!ov, 'Hinweis fehlt');
      if (ov) { const pr = R(ov.querySelector('.panel')); chk(inV(pr), 'Hinweis nicht im Bild ' + [pr.left, pr.top, pr.right, pr.bottom].map(Math.round)); [...ov.querySelectorAll('button')].forEach((b, i) => btnOK(b, 'Hinweis-Knopf ' + i)); infinite(ov, 'Hinweis'); ov.remove(); }
      LT.k4s.testEnforce = false; LT.k4s.dayOverride = null;
    `));
    // Rundenende mit Zusatzzeilen (Dojo-Runde per Test-Löser)
    out1.push(...await play(page, `
      LT.progress.profile.k4 = { v: 1, skills: {} };
      LT.app.screen = null; LT.app.showHome(); await wait(200);
      LT.test.start('kopfrechen-dojo'); await wait(300);
      const sk = $('.k4-skill[data-skill="mal"]'); if (sk) sk.click(); await wait(300);
      for (let i = 0; i < 90 && !$('[data-test="round-end"]'); i++) { LT.test.solve(); await wait(120); }
      await wait(700);
      const re = $('[data-test="round-end"]'); chk(!!re, 'Rundenende fehlt');
      if (re) {
        const pr = R(re.querySelector('.panel')); chk(inV(pr), 'Rundenende nicht im Bild ' + [pr.left, pr.top, pr.right, pr.bottom].map(Math.round));
        $$('.round-end .actions .btn').forEach((b, i) => btnOK(b, 'Rundenende-Knopf ' + i));
        const ex = $('[data-test="k4s-extras"]'); chk(!!ex, 'Zusatzzeilen fehlen');
        if (ex) { const er = R(ex); chk(er.left >= pr.left - 1 && er.right <= pr.right + 1, 'Zusatzzeilen seitlich ' + Math.round(er.left) + '/' + Math.round(er.right)); infinite(ex, 'Zusatzzeilen'); const pk = $('[data-test="k4s-extras-pack"]'); if (pk) btnOK(pk, 'Rundenende-Paket'); }
        chk(!$('.round-end .hint-glow'), 'leuchtender Knopf im Rundenende');
        // Knöpfe müssen im Bild liegen, auch wenn der Inhalt scrollt
        const panel = re.querySelector('.panel'); chk(panel.scrollHeight <= panel.clientHeight + 2 || $$('.round-end .actions .btn').every((b) => inV(R(b))), 'Rundenende: Knöpfe nicht erreichbar');
        re.remove();
      }
    `));
    // Elternbereich
    out1.push(...await play(page, `
      LT.app.showParents('klasse4'); await wait(300);
      noHScroll('Elternbereich');
      const tabs = $$('.parents .tab').map((t) => t.textContent.trim()); chk(tabs.some((t) => /Klasse 3\\/4/.test(t)), 'Tab Klasse 3/4 fehlt');
      const sel = $('[data-test="k4s-playshare"]'); chk(!!sel, 'Spielanteil-Auswahl fehlt'); if (sel) { sel.scrollIntoView({ block: 'center' }); const r = R(sel); chk(r.left >= -1 && r.right <= W + 1, 'Auswahl seitlich ' + Math.round(r.right)); }
      $$('.parents .tabs .tab').forEach((t, i) => { const r = R(t); chk(r.left >= -1 && r.right <= W + 1, 'Tab ' + i + ' seitlich'); });
    `));
    const errs = page.__errs || [];
    add(`Layout ${vname}: Weltkarte (🃏 + „Heute dran“), Missionen, Kartenpaket, Sammlung (Karten/Abzeichen/Rekorde, Filter), Hinweis, Rundenende mit Zusatzzeilen, Elternbereich: nichts abgeschnitten, alle Knöpfe im Bild, Tippflächen ≥ 44 px, kein seitliches Scrollen, nichts blinkt endlos`, !out1.length && !errs.length, out1.concat(errs).slice(0, 6).join(' | '));
    await page.context().close();
  }

  // Elternbereich: Tab nur für Klasse 4, Spielanteil einstellbar, Lernzeit je Bereich der letzten sieben Tage
  if (gehoert(9)) {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const E = await page.evaluate(async () => {
      const S = LT.k4s, P = LT.progress, A = LT.app, o = {};
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      P.profile.k4 = { v: 1, skills: {}, days: {} };
      for (let i = 0; i < 7; i++) { const d = S.addDays(S.day(), -i); P.profile.k4.days[d] = { 'x.0': { l: 1, p: 0, n: 5, a: { mathe4: 600, werkstatt: 120 }, kt: { l: 600, k: 120 } } }; }
      P.profile.k4.days[S.addDays(S.day(), -9)] = { 'x.0': { l: 9, p: 0, n: 5, a: { mathe4: 99999 }, kt: { l: 99999 } } }; // zu alt: nicht in den sieben Tagen
      A.showParents('overview'); await wait(150);
      o.tabs = [...document.querySelectorAll('.parents .tab')].map((t) => t.textContent.trim());
      A.showParents('klasse4'); await wait(200);
      const tbl = document.querySelector('[data-test="k4s-week"]');
      o.tbl = tbl ? [...tbl.querySelectorAll('tr')].map((r) => [...r.children].map((c) => c.textContent.trim()).join('|')) : null;
      const w = S.week(); o.week = [w.length, w[6].day === S.day(), w.map((d) => d.total).join()];
      const sel = document.querySelector('[data-test="k4s-playshare"]');
      o.sel = [sel.value, [...sel.options].map((x) => x.value).join()];
      const t0 = P.profile.settingsT && P.profile.settingsT.playShare;
      sel.value = 'streng'; sel.dispatchEvent(new Event('change')); await wait(200);
      o.set = [P.settings().playShare, S.play.mode(), !!(P.profile.settingsT && P.profile.settingsT.playShare > (t0 || 0)), document.querySelector('[data-test="k4s-playshare"]').value];
      const txt = document.querySelector('.screen.parents').textContent;
      o.txt = [/Abzeichen \(\d+ von \d+\)/.test(txt), /Tagesmissionen heute/.test(txt), /Forscher-Album/.test(txt), /Lernstreifen/.test(txt), /Spielanteil/.test(txt)];
      return o;
    });
    add('Elternbereich: Tab „Klasse 3/4“ (Abzeichen, Kartenfortschritt, Missionen, Spielanteil, Lernzeit der letzten 7 Tage je Bereich); Auswahl aus/streng/locker wird gespeichert (mit Stempel)', E.tabs.some((t) => /Klasse 3\/4/.test(t)) && E.tbl && E.tbl.some((r) => /^🥋? ?Mathe-Arena|Mathe-Arena/.test(r) && r.split('|').filter((c) => c === '10 Min.').length === 7 && /1 Std\. 10 Min\./.test(r)) && E.tbl.some((r) => /Malwerkstatt/.test(r) && /14 Min\./.test(r)) && E.week[0] === 7 && E.week[1] && !E.week[2].includes('99999') && E.sel[0] === 'locker' && E.sel[1] === 'locker,streng,aus' && E.set.join() === 'streng,streng,true,streng' && E.txt.every(Boolean), JSON.stringify([E.week, E.sel, E.set, E.txt, E.tbl && E.tbl.slice(1, 3).map((r) => r.replace(/ Min\.\|/g, '|'))]));
    await page.context().close();
  }

  // Ruhe: Konfetti in Klasse 4 gedeckelt, keine Leuchtkette; Rundenende kürzer
  if (gehoert(10)) {
    const page = await open(env, { picked: true, local: { profile: k4kid() } });
    const Q = await page.evaluate(async () => {
      const o = {};
      const cfg = LT.config; const was = cfg.test; cfg.test = false;
      document.querySelectorAll('.fx-layer').forEach((x) => x.remove());
      LT.ui.confetti(110); const n = document.querySelectorAll('.confetti').length;
      document.querySelectorAll('.fx-layer').forEach((x) => x.remove());
      document.body.classList.remove('stage-k4'); LT.ui.confetti(110); const n0 = document.querySelectorAll('.confetti').length;
      document.querySelectorAll('.fx-layer').forEach((x) => x.remove());
      document.body.classList.add('stage-k4');
      cfg.test = was;
      o.conf = [n, n0];
      // CSS: die Sammeln-Dateien enthalten keine endlose Animation
      const sheets = [...document.styleSheets].filter((s) => /k4-sammeln\.css/.test(s.href || s.ownerNode.dataset.href || ''));
      let inf = 0, rules = 0; sheets.forEach((s) => [...s.cssRules].forEach((r) => { rules++; if (r.style && /infinite/.test(r.style.animation || '') ) inf++; }));
      o.css = [sheets.length, rules > 20, inf];
      return o;
    });
    add('Ruhe: Konfetti in Klasse 4 höchstens 24 Stücke (Kita 110), keine endlosen Animationen in css/k4-sammeln.css', Q.conf[0] <= 24 && Q.conf[1] === 110 && Q.css[0] === 1 && Q.css[1] && Q.css[2] === 0, JSON.stringify(Q));
    await page.context().close();
  }

  return out;
};
