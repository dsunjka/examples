/* ==========================================================================
   Flos Lese-Treppe, Oberfläche der Stufen 1 bis 4b (AP5)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, Abschnitt 7 „AP5“, 4.4, 4.5, 4.6, 4.9, 5.4, 6.1
   Dateien: js/games/lesen/treppe-ui.js, js/games/lesen/lesetreppe.js, css/lesen-treppe.css
   Aufruf:  node tests/smoke.js --suite=klasse4,layout --job=lesetreppe-logik,lesetreppe-spielen,lesetreppe-layout0 …
            (die Durchläufe aller Stufen im Spiele-Test: node tests/smoke.js --suite=games --game=lesetreppe)

   - logik:    Quelltext (kein :hover, nichts Endloses, touch-action, dvh, keine Modellnamen, keine neuen Sprachmittel), EIN Sprechweg (nur UI.sag),
               nie die Gerätestimme, Eintragung (Bereich sprache, Stufen, free), index.html (Reihenfolge), Satz-Aufnahmen, Schrift-Automatik
   - spielen:  jede Stufe 1, 2, 3, 4a, 4b durchgespielt (Übungsformen, Buchen in profile.lesen, Karteikasten, Feier), Anti-Raten in der Oberfläche
               (Ü5: nichts hören und keine Antworten im Dokument vor „Fertig gelesen“, danach ist die Schrift weg, Sprechblasen ohne Text und Schlüssel, falsche
               Wahl nur blass), Belege sofort (erste Antwort bzw. Hilfe davor), Aufstieg nach Können ohne Wartezeit, Elternschranke vor „Zu zweit“,
               Hilfe-Leiter bis H4 samt Zwilling, Ratemuster (Pause, leichte Aufgabe, nichts wird gebucht), fehlende Clips (4b ohne Ü3/H3), Startkarte
               „Allein mit Flo“ / „Zu zweit“, Tagesgrenze, Hinweis ohne freigegebene Aufnahmen, Abbruch, Spiel im Menü der Insel Sprache
   - layout0 … layout6: sieben Größen (375×667 bis 1180×820 und 844×390): nichts ragt seitlich heraus, Ziele ≥ 60 px und erreichbar (nicht unter Flo),
               Silben groß, nichts Endloses
   Bilder zum Ansehen: Umgebungsvariable LESETREPPE_SHOTS=<Ordner> (nur in den Layout-Teilen).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['768×1024', { width: 768, height: 1024 }], ['820×1180', { width: 820, height: 1180 }],
  ['1024×768', { width: 1024, height: 768 }], ['1180×820', { width: 1180, height: 820 }], ['844×390', { width: 844, height: 390 }]];
const STUFEN = ['1', '2', '3', '4a', '4b'];
const SHOTS = process.env.LESETREPPE_SHOTS || '';

/** Läuft im Browser: Zustand der Bühne (jede neue Aufgabe oder Karte bekommt eine Nummer). */
const STATE = () => {
  // Ende: Rundenende der Engine oder (die Lese-Treppe feiert selbst und kehrt dann zurück, engine.js eigenesEnde / ohneRunde) keine laufende Runde mehr
  if (document.querySelector('[data-test="round-end"]') || !(LT.engine && LT.engine.current)) return { end: true };
  window.__ltid = window.__ltid || 0;
  const w = document.querySelector('.lt-wrap');
  if (!w) return { none: true };
  if (!w.__id) w.__id = ++window.__ltid;
  const k = [...w.classList].find((c) => /^lt-(start|pause|hinweis|feier)$/.test(c));
  return { id: w.__id, u: w.dataset.uebung || null, nr: w.dataset.nr || '', karte: k ? k.slice(3) : null };
};
/** Läuft im Browser: Beobachter für Ton, Satz und Gerätestimme. */
const SPY = () => {
  window.__sfx = []; window.__said = []; window.__saidOpts = []; window.__play = 0; window.__dev = 0; window.__klang = 0; window.__start = null;
  const sp = LT.sfx.play.bind(LT.sfx);
  LT.sfx.play = (n, ...r) => { window.__sfx.push(n); return sp(n, ...r); };
  const say = LT.speech.say.bind(LT.speech);
  LT.speech.say = (t, ...r) => { window.__said.push(String(t)); window.__saidOpts.push(r[0] || {}); return say(t, ...r); };
  // jeden Versuch, einen Laut-Clip zu spielen, mitzählen (UI.klang, vor jeder Prüfung), und beim Start jeder Aufgabe den Zählerstand merken
  const UI = LT.leseTreppe.ui;
  const kl = UI.klang.bind(UI);
  UI.klang = (...a) => { window.__klang++; return kl(...a); };
  const lf = UI.laufe.bind(UI);
  UI.laufe = (ctx, a, k) => { window.__start = { klang: window.__klang, play: window.__play, u: a.uebung }; return lf(ctx, a, k); };
  const pl = LT.laut.play.bind(LT.laut);
  LT.laut.play = (...a) => { window.__play++; return pl(...a); };
  if (window.speechSynthesis) { const o = window.speechSynthesis.speak.bind(window.speechSynthesis); window.speechSynthesis.speak = (u) => { window.__dev++; return o(u); }; }
};

/**
 * Läuft im Browser: alle Texte der Kinderansicht, die aus den Daten kommen (Buchstaben, Silben, Wörter, Sätze auf Karten, Blasen und Knöpfen) und die Beschriftungen
 * für Vorlese-Programme („Buchstabe M“). Bei „nur Großbuchstaben“ darf darin KEIN Kleinbuchstabe stehen. Ausnahmen (bewusst, nicht aus den Daten): feste Anweisungen
 * wie „Lies laut!“, „Fertig gelesen“, Hinweise für Erwachsene und die Untertitel der gesprochenen Sätze (nur auf Wunsch der Eltern sichtbar).
 */
const KLEIN_IM_DOM = () => {
  const out = [];
  const nodes = document.querySelectorAll('.lt-wrap .lt-bst, .lt-wrap .lt-v-text, .lt-wrap .lt-wort, .lt-wrap .lt-satz-gross, .lt-wrap .lt-lk-text');
  nodes.forEach((n) => { const t = n.textContent; if (/[a-zäöüß]/.test(t)) out.push(n.className + ': ' + t); });
  document.querySelectorAll('.lt-wrap [aria-label]').forEach((n) => { const l = n.getAttribute('aria-label'); if (/^Buchstabe(nkarte)? /.test(l) && /[a-zäöüß]/.test(l.replace(/^Buchstabe(nkarte)? /, ''))) out.push('aria-label: ' + l); });
  return out;
};

module.exports = (part) => async function lesetreppe(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Lese-Treppe: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' | ')); } };
  const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
  const profil = (extra) => kid(5, Object.assign({ name: 'Mia' }, extra || {}));
  // schrift: 'auto' schaltet die Schrift-Einstellung der Eltern auf „automatisch“ (altes Verhalten: Stufe 1 „M m“, später „Ma“, „ma“); ohne Angabe gilt die Vorgabe „nur Großbuchstaben“
  const oeffne = async (viewport, extra, schrift) => {
    const page = await open(env, { picked: true, local: { profile: profil(extra) }, viewport });
    // „automatisch“ wirkt nur außerhalb von Vorschule/Klasse 1 (LT.schrift): für diesen Weg die Großbuchstaben-Vorgabe der Lernstufe aufheben
    if (schrift === 'auto') await page.evaluate(() => { LT.schrift.nurGross = () => false; LT.progress.setSetting('lesenSchrift', 'auto'); LT.schrift.apply(); });
    return page;
  };
  const START = (page, level, params) => page.evaluate(([l, p]) => { LT.ui.gateReset(); LT.app.screen = null; return LT.test.start('lesetreppe', l, p || undefined); }, [level, params || null]);

  /** Spielt, bis die Runde zu Ende ist. hook(zustand) darf jede neue Aufgabe oder Karte selbst bedienen; 'stop' bricht ab. */
  async function lauf(page, o) {
    const seen = [];
    const t0 = Date.now();
    let last = -1;
    for (;;) {
      if (Date.now() - t0 > (o.maxMs || 90000)) throw new Error('Zeitüberschreitung nach ' + seen.length + ' Aufgaben, zuletzt ' + JSON.stringify(seen.slice(-2)));
      const st = await page.evaluate(STATE);
      if (st.end) break;
      if (st.id && st.id !== last) {
        last = st.id; seen.push(st);
        if (o.hook) { const r = await o.hook(st, seen); if (r === 'stop') return { seen, stopped: true }; }
      }
      await page.evaluate(() => { const c = document.querySelector('[data-test-correct]'); if (c && !c.disabled) c.click(); });
      await page.waitForTimeout(30);
    }
    return { seen };
  }
  const warteAuf = (page, sel, ms) => page.waitForSelector(sel, { timeout: ms || 6000 });
  /** Elternschranke (LT.ui.askPassword) wie ein Erwachsener bedienen: Passwort eintippen, Enter. */
  const eltern = async (page) => {
    await warteAuf(page, '.overlay.gate .gate-input');
    await page.fill('.overlay.gate .gate-input', await page.evaluate(() => document.querySelector('.overlay.gate').dataset.answer));
    await page.press('.overlay.gate .gate-input', 'Enter');
    await page.waitForFunction(() => !document.querySelector('.overlay.gate'));
  };
  /** Die Runde ist zu Ende: das Spiel hat die Engine verlassen (eigenesEnde / ohneRunde) oder die Engine zeigt ihr Rundenende. */
  const warteEnde = (page, ms) => page.waitForFunction(() => !!document.querySelector('[data-test="round-end"]') || !LT.engine.current, null, { timeout: ms || 8000 });
  const sterne = (page) => page.evaluate(() => ({ stars: LT.progress.profile.stars, rounds: ((LT.progress.profile.games || {}).lesetreppe || {}).rounds || 0, rundenende: !!document.querySelector('[data-test="round-end"]') }));
  /** Blasen sind erst nach dem Satz der Aufgabe antippbar (sonst wird ein früher Tipp bewusst verschluckt). */
  const blasenBereit = (page) => page.waitForFunction(() => { const b = document.querySelector('.lt-blase'); return !!b && !b.disabled; }, null, { timeout: 60000 });
  const lesen = (page) => page.evaluate(() => JSON.parse(JSON.stringify(LT.progress.lesen())));

  /* ======================= Quelltext und Eintragung ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const files = ['css/lesen-treppe.css', 'js/games/lesen/treppe-ui.js', 'js/games/lesen/lesetreppe.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/\.css$/.test(f) && /infinite/.test(code)) bad.push(f + ' infinite');
      if (/\.css$/.test(f) && !/touch-action/.test(s)) bad.push(f + ' touch-action fehlt');
      if (/\.css$/.test(f) && /100vh/.test(s) && !/100dvh/.test(s)) bad.push(f + ' vh ohne dvh');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind (ältere Safari-Versionen)');
      if (/\.at\(|replaceAll\(|structuredClone|\?\?=|\|\|=/.test(code)) bad.push(f + ' neue Sprachmittel (.at, replaceAll, structuredClone, ??=)');
      if (/\.js$/.test(f) && /speechSynthesis|SpeechSynthesis|LT\.speech/.test(code)) bad.push(f + ' Gerätestimme oder LT.speech');
    }
    add('Quelltext: kein Hover, nichts Endloses, touch-action, dvh, keine Modellnamen, keine neuen Sprachmittel, keine Gerätestimme', bad.length === 0, bad.join('; '));
    const ui = read('js/games/lesen/treppe-ui.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const sagt = (ui.match(/\bctx\.say\(/g) || []).length;
    add('EIN Sprechweg: ctx.say steht nur in UI.sag (das nur mit Aufnahme spricht), Laute klingen nur über LT.laut.play', sagt === 1 && /LT\.laut\.play\(/.test(ui) && !/ctx\.correct|ctx\.wrong/.test(ui), 'ctx.say ×' + sagt);
    add('lesetreppe.js spricht nur über UI.sag', !/ctx\.say\(/.test(read('js/games/lesen/lesetreppe.js')), '');
    const idx = read('index.html');
    const pos = (s) => idx.indexOf(s);
    add('index.html: Stil, treppe-kern.js (nach laut.js), treppe-ui.js, lesetreppe.js in dieser Reihenfolge', pos('css/lesen-treppe.css') > 0 && pos('js/core/laut.js') > 0 && pos('js/core/laut.js') < pos('js/games/lesen/treppe-kern.js') && pos('js/games/lesen/treppe-kern.js') < pos('js/games/lesen/treppe-ui.js') && pos('js/games/lesen/treppe-ui.js') < pos('js/games/lesen/lesetreppe.js'), '');
  });

  if (only('logik')) await guard('Eintragung', async () => {
    const page = await oeffne();
    const r = await page.evaluate(() => {
      const g = LT.games.lesetreppe, K = LT.leseTreppe.kern, UI = LT.leseTreppe.ui, o = {};
      o.reg = !!g && g.area === 'sprache' && g.type === 'free' && g.kind === 'lern';
      o.levels = g && g.levels; o.soll = K.STUFEN.indexOf(K.GEBAUT_BIS) + 1;
      o.parent = !!(g.parent && g.parent.skill && g.parent.goal && g.parent.levels && g.parent.levels.length === g.levels);
      o.itemMax = g.itemMax;
      o.texte = g.speechTexts().length;
      o.frei = LT.unlock && LT.unlock.GRANT_WITH && LT.unlock.GRANT_WITH.lesetreppe;
      // Sätze: gesprochen nur mit Aufnahme
      o.ja = ['Lies laut!', 'Hör genau hin.', 'Das reicht für heute.'].map((t) => UI.hatAufnahme(t));
      o.nein = ['Fahr mit dem Finger die Rutsche entlang.', 'Du bist eine Stufe höher gestiegen!'].map((t) => UI.hatAufnahme(t));
      let n = 0, wo = 0; const alt = LT.speech.say; LT.speech.say = () => { wo++; return Promise.resolve(); };
      const ctx = { active: true, say: (t) => { n++; return LT.speech.say(t); } };
      UI.fehlend = {};
      const vorher = [UI.sag(ctx, 'Fahr mit dem Finger die Rutsche entlang.'), UI.sag(ctx, 'Lies laut!')];
      return Promise.all(vorher).then((v) => { LT.speech.say = alt; o.sag = v; o.n = n; o.wo = wo; o.fehlend = Object.keys(UI.fehlend); return o; });
    });
    add('Eintragung: Insel Sprache, Typ frei, Stufen = gebaute Stufen, Elterntext je Stufe, Freischaltung mit „buchstaben“', r.reg && r.levels === r.soll && r.parent && r.itemMax === 400 && r.frei === 'buchstaben', JSON.stringify(r));
    add('Sätze: nur mit Aufnahme gesprochen; ein Satz ohne Aufnahme wird vermerkt (UI.fehlend), nie mit der Gerätestimme ersetzt',
      r.ja.every(Boolean) && r.nein.every((x) => x === false) && r.sag[0] === false && r.sag[1] === true && r.n === 1 && r.fehlend.length === 1, JSON.stringify(r));
    const s = await page.evaluate(() => {
      const UI = LT.leseTreppe.ui, K = LT.leseTreppe.kern;
      return { ma: UI.teile('ma', 'Ma'), gross: UI.teile('ma', 'gross'), buch: UI.teile('ma', 'buch'), sch: UI.teile('sche', 'Ma'),
        m1: K.schriftModus('3', { klein: 0 }, 'auto'), m2: K.schriftModus('3', { klein: 5 }, 'auto'), m3: K.schriftModus('3', { klein: 5, kleinVoll: 9 }, 'auto'), m4: K.schriftModus('3', {}, 'buch'), g1: K.schriftModus('1', {}), g2: K.schriftModus('3', { klein: 5, kleinVoll: 9 }), g3: K.schriftModus('6', { klein: 5, kleinVoll: 9 }, 'gross'), e: K.schriftEinst(), z1: UI.teile('ma', 'gross'), z2: K.zeige('Oma', 'gross') };
    });
    add('Schrift automatisch (4.3): MA, Ma, ma; Schreibeinheiten bleiben zusammen („sch“)', JSON.stringify(s.ma) === '["M","a"]' && JSON.stringify(s.gross) === '["M","A"]' && JSON.stringify(s.buch) === '["m","a"]' && JSON.stringify(s.sch) === '["Sch","e"]'
      && s.m1 === 'gross' && s.m2 === 'Ma' && s.m3 === 'buch' && s.m4 === 'buch', JSON.stringify(s));
    add('Nur Großbuchstaben ist die Vorgabe: ohne Einstellung zeigt jede Stufe „gross“ (auch mit klein und kleinVoll), MA, OMA', s.e === 'gross' && s.g1 === 'gross' && s.g2 === 'gross' && s.g3 === 'gross' && JSON.stringify(s.z1) === '["M","A"]' && s.z2 === 'OMA', JSON.stringify(s));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (only('spielen')) {
    // Schrift „automatisch“ (altes Verhalten): in den Stufen ab 2 gehört die Kleinschrift-Probe (Ü2) zum Aufwärmen
    const ERWARTET_AUTO = { 1: ['U1', 'U2', 'U10', 'U11'], 2: ['U2', 'U3', 'HS', 'U6', 'U11'], 3: ['U2', 'U3', 'U5', 'U6', 'U10', 'U11'], 4: ['U2', 'U5', 'U6', 'U7', 'U10'], 5: ['U2', 'U5', 'U6', 'U10'] };
    // Vorgabe „nur Großbuchstaben“: keine Kleinschrift-Probe, also in den Stufen ab 2 keine Ü2 im Aufwärmen (Ü2 kommt dort nur über fällige Buchstaben-Karten im Karteikasten)
    const ERWARTET = { 1: ['U1', 'U2', 'U10', 'U11'], 2: ['U3', 'HS', 'U6', 'U11'], 3: ['U3', 'U5', 'U6', 'U10', 'U11'], 4: ['U5', 'U6', 'U7', 'U10'], 5: ['U5', 'U6', 'U10'] };
    const VERBOTEN_AUTO = { 1: ['U3', 'U4', 'HS', 'U5', 'U6'], 2: ['U5'], 3: [], 4: ['U3', 'U4', 'U11'], 5: ['U3', 'U4', 'U11'] };
    const VERBOTEN = { 1: ['U3', 'U4', 'HS', 'U5', 'U6'], 2: ['U2', 'U5'], 3: ['U2'], 4: ['U2', 'U3', 'U4', 'U11'], 5: ['U2', 'U3', 'U4', 'U11'] };
    await guard('Stufen durchspielen', async () => {
     for (const schrift of ['gross', 'auto']) {
      const gross = schrift === 'gross';
      const tag = gross ? 'nur Großbuchstaben: ' : 'Schrift automatisch: ';
      for (let level = 1; level <= 5; level++) {
        const page = await oeffne(undefined, undefined, schrift);
        await page.evaluate(SPY);
        const kleinGesehen = [];
        const st0 = await sterne(page);
        await START(page, level);
        let win = null, vor = [];
        const { seen } = await lauf(page, { hook: async (st) => {
          // Stufe 1: Laute stehen immer groß UND klein nebeneinander („M m“, 4.3); jede Stufe stellt ihre neuen Grapheme (soweit es welche gibt) zuerst als Laut vor (Ü1)
          if (st.u === 'U1' || (level === 1 && st.u === 'U10')) vor.push({ u: st.u, nr: st.nr, t: await page.evaluate(() => [...document.querySelectorAll('.lt-karte .lt-bst')].map((n) => n.textContent)) });
          if (gross && st.u) { await page.waitForTimeout(40); kleinGesehen.push(...(await page.evaluate(KLEIN_IM_DOM)).map((x) => st.u + ' ' + x)); }
          if (st.karte === 'feier') { await page.waitForTimeout(150); win = await page.evaluate(() => window.__sfx.filter((n) => n === 'win' || n === 'levelup').length); } } });
        const st1 = await sterne(page);
        const formen = [...new Set(seen.map((s) => s.u).filter(Boolean))];
        const info = await page.evaluate(() => {
          const V = LT.leseTreppe.verlauf, P = LT.progress, l = P.lesen(), tag = Object.keys(l.tage)[0], sch = tag && Object.keys(l.tage[tag])[0];
          const z = sch && ((l.nachweis[V.stufe] || {})[tag] || {})[sch];
          return { planFormen: [...new Set(V.plan.eintraege.map((e) => e.uebung))], planN: V.plan.eintraege.length, neu: (V.plan.neueGrapheme || []).length, stufe: V.stufe, n: V.ergebnisse.length, pruef: V.ergebnisse.filter((r) => r.pruef).length, z, tage: l.tage, kasten: Object.keys(P.items('lesetreppe')).length, wrong: window.__sfx.filter((n) => /wrong|error/.test(n)).length,
            dev: window.__dev, play: window.__play,
            said: window.__said.filter((t) => LT.leseTreppe.ui.alleTexte().indexOf(t) < 0), saidOhne: window.__said.filter((t) => LT.leseTreppe.ui.alleTexte().indexOf(t) >= 0 && !LT.leseTreppe.ui.hatAufnahme(t)) };
        });
        const sollStufe = STUFEN[level - 1];
        const erw = (gross ? ERWARTET : ERWARTET_AUTO)[level], verb = (gross ? VERBOTEN : VERBOTEN_AUTO)[level];
        // Die Grenze von 24 Aufgaben verdrängt Füllaufgaben ohne Wertung: eine Form, die der Plan wegen dieser Grenze gar nicht enthält (der Plan ist voll), muss nicht drankommen.
        // Sonst wäre der Test vom Zufall des Plans abhängig (Schrift „automatisch“, Stufe 3: in rund jedem siebten Plan fehlt Ü10, schon vor der Änderung des Tempos).
        const gekappt = (u) => info.planN >= 24 && info.planFormen.indexOf(u) < 0;
        const fehlt = erw.filter((u) => formen.indexOf(u) < 0 && !gekappt(u)), zuviel = verb.filter((u) => formen.indexOf(u) >= 0);
        add(`${tag}Stufe ${sollStufe}: alle Übungsformen kommen dran (${formen.join(' ')}), keine, die es hier nicht gibt`, fehlt.length === 0 && zuviel.length === 0, 'fehlt ' + fehlt + ' zuviel ' + zuviel);
        // Karteikasten: Stufe 2 ohne Kleinschrift-Probe schreibt nichts hinein (Ü3, Ü4, HS und Ü6 führen den Kasten nicht, 4.7), ab Stufe 3 schreibt Ü5
        const kastenSoll = gross && level === 2 ? 0 : 1;
        add(`${tag}Stufe ${sollStufe}: gebucht in profile.lesen (Stufe, ${info.n} Ergebnisse, davon ${info.pruef} Prüfaufgaben, vollständige Sitzung), Karteikasten gefüllt (${info.kasten})`,
          info.stufe === sollStufe && info.n >= 8 && info.pruef >= 8 && info.z && info.z.n >= 8 && info.z.s === 1 && info.kasten >= kastenSoll, JSON.stringify(info).slice(0, 300));
        if (gross) add(`${tag}Stufe ${sollStufe}: in der Kinderansicht (Karten, Antworten, Vergleich, Wort) steht in jeder Aufgabe nie ein Kleinbuchstabe, auch nicht in den Beschriftungen „Buchstabe …“`, kleinGesehen.length === 0 && seen.length >= 8, kleinGesehen.slice(0, 4).join(' | '));
        add(`${tag}Stufe ${sollStufe}: Feier am Ende (eine Karte, ein Signal), kein Fehlerton, nie die Gerätestimme, nur Sätze mit Aufnahme`,
          seen[seen.length - 1].karte === 'feier' && win === 1 && info.wrong === 0 && info.dev === 0 && info.saidOhne.length === 0, JSON.stringify([seen[seen.length - 1], win, info.wrong, info.dev, info.saidOhne]));
        add(`${tag}Stufe ${sollStufe}: eine echte Sitzung zählt als EINE Runde mit einem Stern (keine zweite Feier der Engine, kein Malspiel-Rundenende)`, st1.rounds === st0.rounds + 1 && st1.stars === st0.stars + 1 && !st1.rundenende, JSON.stringify([st0, st1]));
        const doppelt = (t) => t.length === 1 && /^\S+ \S+$/.test(t[0]) && t[0].split(' ')[0] === t[0].split(' ')[0].toUpperCase() && t[0].split(' ')[1] === t[0].split(' ')[1].toLowerCase();
        const ersteU1 = vor.filter((v) => v.u === 'U1');
        const nurGr = (t) => t.length === 1 && /^[A-ZÄÖÜ]+$/.test(t[0]);
        if (gross) add(`${tag}Stufe ${sollStufe}: neue Grapheme werden zuerst als Laut vorgestellt (Ü1, nur die Großform: ${ersteU1.map((v) => v.t[0]).join(', ')})` + (level === 1 ? ' und Ü10 zeigt nur „M“' : ''),
          (info.neu === 0 || ersteU1.length >= 1) && ersteU1.every((v) => nurGr(v.t)) && (level !== 1 || vor.filter((v) => v.u === 'U10').every((v) => nurGr(v.t))), JSON.stringify(vor.slice(0, 6)));
        else add(`${tag}Stufe ${sollStufe}: neue Grapheme werden zuerst als Laut vorgestellt (Ü1, groß und klein: ${ersteU1.map((v) => v.t[0]).join(', ')})` + (level === 1 ? ' und Ü10 zeigt „M m“' : ''),
          (info.neu === 0 || ersteU1.length >= 1) && ersteU1.every((v) => doppelt(v.t)) && (level !== 1 || vor.filter((v) => v.u === 'U10').every((v) => doppelt(v.t))), JSON.stringify(vor.slice(0, 6)));
        add(`${tag}Stufe ${sollStufe}: im Testmodus wird kein Clip wirklich abgespielt (nur vermerkt)`, info.play === 0, 'LT.laut.play ×' + info.play);
        await page.context().close();
      }
     }
    });

    await guard('Ü5 Anti-Raten', async () => {
      const page = await oeffne();
      await page.evaluate(SPY);
      let r = null;
      await START(page, 3);
      await lauf(page, {
        hook: async (st) => {
          if (st.u !== 'U5' || r) return;
          r = {};
          await page.waitForTimeout(300);
          // Zählerstand beim Start der Aufgabe (SPY: UI.laufe) – ein Ton vor dem Lesen wäre hier schon mitgezählt, auch wenn er vor diesem Haken lief
          const pre = await page.evaluate(() => ({ blasen: document.querySelectorAll('.lt-blase, [data-lt=blasen]').length, kl: window.__klang - window.__start.klang, play: window.__play - window.__start.play, u: window.__start.u, fertig: !!document.querySelector('.lt-fertig'), hilfe: !!document.querySelector('.lt-hilfe'),
            html: document.querySelector('.lt-wrap').innerHTML, ziel: LT.leseTreppe.ui.aktuell.ziel.key, text: LT.leseTreppe.ui.aktuell.ziel.text, ants: LT.leseTreppe.ui.aktuell.antworten.map((x) => x.key) }));
          r.vorher = pre;
          r.n0 = await page.evaluate(() => { window.__aU5 = JSON.parse(JSON.stringify(LT.leseTreppe.ui.aktuell)); return LT.leseTreppe.verlauf.ergebnisse.length; });
          // Hilfe-Knopf schon beim Lesen: H1 ist stumm
          await page.click('.lt-hilfe');
          await page.waitForFunction(() => LT.leseTreppe.ui.hilfeLog.length >= 1, null, { timeout: 60000 });
          await page.waitForTimeout(500);
          r.nachH1 = await page.evaluate(() => ({ log: LT.leseTreppe.ui.hilfeLog.slice(), kl: window.__klang - window.__start.klang, blasen: document.querySelectorAll('.lt-blase').length }));
          await page.waitForFunction(() => { const f = document.querySelector('.lt-fertig'); return !!f && !f.disabled; }, null, { timeout: 60000 });
          await page.click('.lt-fertig');
          await warteAuf(page, '.lt-blase', 90000);
          r.verdeckt = await page.evaluate(() => {
            const a = LT.leseTreppe.ui.aktuell, w = document.querySelector('.lt-wrap'), karten = [...w.querySelectorAll('.lt-karte')];
            const texte = [w.textContent].concat([...w.querySelectorAll('*')].flatMap((n) => [...n.attributes].filter((x) => x.name === 'aria-label' || x.name === 'title' || x.name === 'alt').map((x) => x.value))).join(' | ');
            return { soll: a.verdecken === true, karten: karten.length, leer: karten.every((k) => k.textContent === ''), labels: karten.map((k) => k.getAttribute('aria-label')),
              verraet: new RegExp(a.ziel.text, 'i').test(texte.replace(/Das ist meine|Sprechblase|Karte verdeckt|Lies laut!/g, '')) };
          });
          r.danach = await page.evaluate(() => {
            const a = LT.leseTreppe.ui.aktuell, bl = [...document.querySelectorAll('.lt-blase')], box = document.querySelector('[data-lt=blasen]');
            const html = box.outerHTML.replace(/data-test-correct="1"/g, '');
            return { n: bl.length, soll: a.antworten.length, labels: bl.map((b) => b.getAttribute('aria-label')), texte: bl.map((b) => b.textContent.trim()), html,
              verraet: (() => { const vals = []; box.querySelectorAll('*').forEach((n) => { [...n.attributes].forEach((x) => vals.push(x.value)); [...n.childNodes].forEach((c) => { if (c.nodeType === 3 && c.textContent.trim()) vals.push(c.textContent.trim()); }); }); return [a.ziel.text, a.ziel.key].concat(a.antworten.map((x) => x.key)).concat(a.antworten.map((x) => x.text)).filter((t) => vals.indexOf(t) >= 0 || (t.indexOf(':') > 0 && html.indexOf(t) >= 0)); })(), attrs: bl.map((b) => [...b.attributes].map((x) => x.name).filter((n) => n !== 'class' && n !== 'type' && n !== 'aria-label' && n !== 'data-lt' && n !== 'data-pos' && n !== 'data-test-correct' && n !== 'disabled')) };
          });
          // eine falsche Blase wählen und bestätigen: nur blass, Vergleich, kein Fehlerton
          // erst wenn die Blasen antippbar sind (nach dem Satz der Aufgabe); die erste Wahl ist falsch: ihre Position muss gebucht werden
          await page.waitForFunction(() => { const b = document.querySelector('.lt-blase'); return !!b && !b.disabled; }, null, { timeout: 60000 });
          r.j = await page.evaluate(() => { const b = [...document.querySelectorAll('.lt-blase')].find((x) => !x.hasAttribute('data-test-correct')); b.click(); return Number(b.dataset.pos); });
          await page.waitForFunction(() => { const o = document.querySelector('.lt-ok'); return !!o && !o.disabled; }, null, { timeout: 60000 });
          await page.click('.lt-ok');
          await warteAuf(page, '.lt-blase.ist-aus', 90000);
          r.falsch = await page.evaluate(() => ({ aus: document.querySelectorAll('.lt-blase.ist-aus').length, rot: document.querySelectorAll('.is-wrong, .wrong, .ist-falsch').length, sfx: window.__sfx.filter((n) => /wrong|error/.test(n)).length }));
          await warteAuf(page, '.lt-vergleich', 90000); // auf einem ausgelasteten Rechner (vier Seiten parallel) dauert die Sprechblasen-Phase länger: Bedingung abwarten, nicht Zeit schätzen
          r.vergleich = true;
          // nach der (falschen) Antwort zeigt die Hilfe die Schrift wieder
          r.wieder = await page.waitForFunction(() => [...document.querySelectorAll('.lt-rutsche .lt-karte')].map((k) => k.textContent).join('').toLowerCase() === LT.leseTreppe.ui.aktuell.ziel.text.toLowerCase(), null, { timeout: 30000 }).then(() => true, () => false);
        },
      });
      // Fehlerart aus der Oberfläche: die ERSTE Wahl (falsch) wird gebucht, nicht die letzte (richtige)
      if (r && r.j !== undefined) {
        r.buch = await page.evaluate(([n0, a, j]) => {
          const K = LT.leseTreppe.kern, e = LT.leseTreppe.verlauf.ergebnisse[n0];
          const d = K.diagnose(a, j, { hilfe: e && e.hilfe });
          return { e: e && { key: e.key, uebung: e.uebung, position: e.position, erstRichtig: e.erstRichtig, art: e.fehler && e.fehler.art, paar: e.fehler && e.fehler.paar }, soll: d && { art: d.art, paar: d.paar }, loesung: a.loesung };
        }, [r.n0, await page.evaluate(() => window.__aU5), r.j]);
      }
      const v = r && r.vorher, d = r && r.danach;
      add('Ü5 vor „Fertig gelesen“: keine Sprechblasen im Dokument, seit dem Start der Aufgabe kein Clip versucht oder gespielt, der Knopf „Fertig gelesen“ ist da', v && v.blasen === 0 && v.kl === 0 && v.play === 0 && v.fertig, JSON.stringify(v && { b: v.blasen, kl: v.kl, play: v.play }));
      add('Ü5 vor „Fertig gelesen“: die Lösung steht nirgends im Dokument (nur die geschriebene Silbe zum Lesen)', v && v.html.indexOf('lt-blase') < 0 && v.ants.every((k) => k === v.ziel || v.html.indexOf('"' + k + '"') < 0), '');
      add('Ü5 Hilfe schon beim Lesen: H1 ist stumm (kein Clip, keine Sprechblase), danach geht „Fertig gelesen“ wieder', r && r.nachH1 && r.nachH1.log[0] === 'H1' && r.nachH1.kl === 0 && r.nachH1.blasen === 0, JSON.stringify(r && r.nachH1));
      const vd = r && r.verdeckt;
      add('Ü5 als Prüfaufgabe: nach „Fertig gelesen“ ist die Schrift weg (kein Text, keine Beschriftung), erst die Antwort bzw. Hilfe zeigt sie wieder', vd && vd.soll && vd.karten >= 2 && vd.leer && vd.labels.every((l) => l === 'Karte verdeckt') && !vd.verraet && r.wieder, JSON.stringify([vd, r && r.wieder]));
      add('Ü5 nach „Fertig gelesen“: vier Sprechblasen ohne Text und Schlüssel („Sprechblase n“), nichts im Dokument verrät die Lösung', d && d.n === d.soll && d.n === 4 && d.labels.every((l, i) => l === 'Sprechblase ' + (i + 1)) && d.texte.every((t) => !/[A-Za-zÄÖÜäöüß]/.test(t.replace('Das ist meine', ''))) && d.verraet.length === 0 && d.attrs.every((a) => a.length === 0),
        JSON.stringify(d && { n: d.n, labels: d.labels, texte: d.texte, verraet: d.verraet, attrs: d.attrs }));
      const bu = r && r.buch;
      add('Ü5 falsche erste Wahl: gebucht wird die erste Wahl (Position, nicht erstRichtig) samt Fehlerart des gewählten Ablenkers', bu && bu.e && bu.e.key === r.vorher.ziel && bu.e.uebung === 'U5' && bu.e.position === r.j && r.j !== bu.loesung && bu.e.erstRichtig === false
        && (bu.soll ? bu.e.art === bu.soll.art && bu.e.paar === bu.soll.paar : !bu.e.art), JSON.stringify(bu));
      add('Falsche Wahl: die Blase wird nur blass (kein Rot, kein Fehlerton), Gehörtes und Gesuchtes stehen zum Vergleich da', r && r.falsch && r.falsch.aus === 1 && r.falsch.rot === 0 && r.falsch.sfx === 0 && r.vergleich, JSON.stringify(r && r.falsch));
      await page.context().close();
    });

    await guard('Ü10 Reihenfolge', async () => {
      const page = await oeffne();
      await page.evaluate(SPY);
      await START(page, 1);
      let r = null;
      const sicht = (sel) => page.evaluate((q) => { const n = document.querySelector(q); return !!n && n.offsetParent !== null && getComputedStyle(n).display !== 'none'; }, sel);
      await lauf(page, {
        hook: async (st) => {
          if (st.u !== 'U10' || r) return;
          r = {};
          await page.waitForTimeout(300);
          r.vor = { fertig: await sicht('[data-lt=fertig]'), flo: await sicht('[data-lt=flo]'), ja: await sicht('[data-lt=ja]'), anders: await sicht('[data-lt=anders]'), kl: await page.evaluate(() => window.__klang - window.__start.klang) };
          await page.click('[data-lt=fertig]');
          await page.waitForTimeout(150);
          r.mitte = { fertig: await sicht('[data-lt=fertig]'), flo: await sicht('[data-lt=flo]'), ja: await sicht('[data-lt=ja]'), anders: await sicht('[data-lt=anders]'), kl: await page.evaluate(() => window.__klang - window.__start.klang) };
          await page.click('[data-lt=flo]');
          await page.waitForFunction(() => { const n = document.querySelector('[data-lt=ja]'); return !!n && n.offsetParent !== null; }, null, { timeout: 30000 });
          r.nach = { ja: await sicht('[data-lt=ja]'), anders: await sicht('[data-lt=anders]'), kl: await page.evaluate(() => window.__klang - window.__start.klang) };
        },
      });
      const v = r && r.vor, m = r && r.mitte, n = r && r.nach;
      add('Ü10 vor „Fertig gelesen“: nur dieser Knopf ist da, „Hör nach“, „Hab ich auch so gesagt“ und „Anders“ sind unsichtbar, kein Clip', v && v.fertig && !v.flo && !v.ja && !v.anders && v.kl === 0, JSON.stringify(v));
      add('Ü10 nach „Fertig gelesen“: der Knopf verschwindet, „Hör nach“ erscheint, „Ja“ und „Anders“ erst nach dem Hören, vorher kein Clip', m && !m.fertig && m.flo && !m.ja && !m.anders && m.kl === 0 && n && n.ja && n.anders && n.kl >= 1, JSON.stringify([m, n]));
      await page.context().close();
    });

    await guard('Rutsche, gesperrte Knöpfe, Bewegung', async () => {
      const page = await oeffne();
      await page.evaluate(SPY);
      await START(page, 2);
      let r = null;
      await lauf(page, {
        hook: async (st) => {
          if (st.u !== 'U3' || r) return;
          r = {};
          await page.waitForTimeout(200);
          r.vor = await page.evaluate(() => {
            const k = [...document.querySelectorAll('.lt-karte')].map((n) => n.getBoundingClientRect()), w = document.querySelector('[data-lt=weiter]'), cs = getComputedStyle(w);
            const l = document.querySelector('.lt-spur line'), b = document.querySelector('.lt-bahn').getBoundingClientRect(), s = l && l.getBoundingClientRect();
            return { tops: k.map((x) => Math.round(x.top)), bottoms: k.map((x) => Math.round(x.bottom)), gesperrt: w.disabled, rand: cs.borderTopStyle, fuell: cs.backgroundColor, diag: !!l && s.height > 8 && s.width > s.height,
              glimm: document.querySelector('.lt-karte').classList.contains('lt-glimm'), blase: document.querySelector('.stage').textContent };
          });
          await page.click('.lt-karte[data-i="0"]');
          await page.waitForFunction(() => { const w = document.querySelector('[data-lt=weiter]'); return !!w && !w.disabled; }, null, { timeout: 30000 });
          await page.waitForTimeout(1300);
          r.nach = await page.evaluate(() => { const k = [...document.querySelectorAll('.lt-karte')].map((n) => n.getBoundingClientRect()), w = document.querySelector('[data-lt=weiter]'), cs = getComputedStyle(w); return { bottoms: k.map((x) => Math.round(x.bottom)), rand: cs.borderTopStyle }; });
          // Bewegung reduzieren (6.5): keine Übergänge, keine Hinweis-Animation
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await page.evaluate(() => { const k = document.querySelector('.lt-karte'); if (k) k.classList.add('lt-glimm'); });
          r.rm = await page.evaluate(() => { const k = document.querySelector('.lt-karte'); if (!k) return null; const c = getComputedStyle(k); return { tr: c.transitionDuration, an: c.animationName }; });
          await page.emulateMedia({ reducedMotion: 'no-preference' });
        },
      });
      const v = r && r.vor, n = r && r.nach, rm = r && r.rm;
      add('Ü3 Rutsche: die Karten liegen schräg (jede folgende tiefer), die Bahn ist eine schräge Linie, „Weiter“ ist gesperrt (gestrichelt, nicht gefüllt) und die erste Karte leuchtet', v && v.tops.length >= 2 && v.tops[1] > v.tops[0] + 4 && v.diag && v.gesperrt && v.rand === 'dashed' && v.glimm, JSON.stringify(v));
      add('Ü3 Rutsche: der erste Buchstabe gleitet nach dem Antippen auf die Höhe der letzten Karte hinunter, „Weiter“ wird gefüllt', v && n && v.bottoms[0] < v.bottoms[v.bottoms.length - 1] - 4 && Math.abs(n.bottoms[0] - n.bottoms[n.bottoms.length - 1]) <= 2 && n.rand === 'solid', JSON.stringify([v && v.bottoms, n]));
      add('Bewegung reduzieren: keine Übergänge der Karten, keine Hinweis-Animation', rm && rm.tr.split(',').every((x) => parseFloat(x) < 0.001) && rm.an === 'none', JSON.stringify(rm));
      await page.context().close();
    });

    await guard('Treppenbild: Geländer und Podeste', async () => {
      const page = await oeffne();
      const t = await page.evaluate(() => {
        const UI = LT.leseTreppe.ui, K = LT.leseTreppe.kern;
        const lesen = { sicher: { '1': 1, '2': 1 }, teilung: { '3': { z: 2, tag: '2026-01-01' } } };
        const n = UI.treppenBild('3', lesen);
        const g = [...n.querySelectorAll('.lt-gelaender')].map((x) => x.dataset.anteil);
        const st = [...n.querySelectorAll('.lt-st')].map((x) => ({ y: Number(x.getAttribute('y')), h: Number(x.getAttribute('height')) }));
        const pod = [...n.querySelectorAll('.lt-podest')].map((p) => Number(p.getAttribute('y')));
        const podSt = [...new Set(K.STUFEN.filter((id) => LT.lesenDaten.STUFEN_INFO[id].podest).map((id) => LT.lesenDaten.STUFEN_INFO[id].sichtbar))];
        return { g, pod, podSt, halb: pod.map((y, i) => { const s = st[podSt[i] - 1]; return (y + 3 - s.y) / s.h; }) };
      });
      add('Treppenbild: Geländer je Stufe (fertige voll, alle anderen leer; ein früher gespeicherter Teilungszustand füllt nichts), Podeste als Absatz auf halber Stufenhöhe', t.g.length === 10 && t.g[0] === '1.00' && t.g[1] === '1.00' && t.g[2] === '0.00' && t.g.slice(3).every((x) => x === '0.00') && t.pod.length === 4 && t.halb.every((h) => Math.abs(h - 0.5) < 0.08), JSON.stringify(t));
      // Einstieg per Lese-Check (Startstufe 3 bzw. 9 über dem Ausbaustand): die übersprungenen Stufen unter Flo erscheinen erstiegen, nicht offen
      const u = await page.evaluate(() => {
        const UI = LT.leseTreppe.ui;
        const bild = (stufe, lesen) => { const n = UI.treppenBild(stufe, lesen); return { cls: [...n.querySelectorAll('.lt-st')].map((x) => x.getAttribute('class').replace('lt-st ', '')), g: [...n.querySelectorAll('.lt-gelaender')].map((x) => x.dataset.anteil), sterne: n.querySelectorAll('.lt-haken').length, flo: n.dataset.stufe }; };
        return { drei: bild('3', { check: { t: 1, start: '3', maxStart: '3' }, sicher: {} }), vierB: bild('4b', { check: { t: 1, start: '9', maxStart: '9' }, sicher: { '4a': 1 } }), neu: bild('1', {}) };
      });
      const offenAb = (b, i) => b.cls.slice(i).every((c) => c === 'ist-offen');
      add('Treppenbild nach dem Lese-Check: übersprungene Stufen unter Flo sind erstiegen (Stern, volles Geländer), Flos Stufe ist die aktuelle, darüber offen; ohne Check ist nur Stufe 1 aktuell',
        u.drei.cls[0] === 'ist-fertig' && u.drei.cls[1] === 'ist-fertig' && u.drei.cls[2] === 'ist-jetzt' && offenAb(u.drei, 3) && u.drei.g[0] === '1.00' && u.drei.g[1] === '1.00' && u.drei.g[2] === '0.00' && u.drei.sterne === 2 && u.drei.flo === '3'
        && u.vierB.cls.slice(0, 3).every((c) => c === 'ist-fertig') && u.vierB.cls[3] === 'ist-jetzt' && offenAb(u.vierB, 4) && u.vierB.g[3] === '0.50' && u.vierB.sterne === 3
        && u.neu.cls[0] === 'ist-jetzt' && offenAb(u.neu, 1) && u.neu.sterne === 0, JSON.stringify(u));
      await page.context().close();
    });

    await guard('Satz nur mit Aufnahme', async () => {
      const page = await oeffne();
      const r = await page.evaluate(async () => {
        const UI = LT.leseTreppe.ui, opts = [], alt = LT.speech.say;
        LT.speech.say = (t, o) => { opts.push(o || {}); return Promise.resolve(); };
        const ctx = { active: true, say: (t, o) => LT.speech.say(t, o) };
        await UI.sag(ctx, 'Lies laut!');
        LT.speech.say = alt;
        return opts;
      });
      add('Anleitungssätze werden mit „nurAufnahme“ gesprochen: auch bei nicht geladenem Stimmpaket oder Abspielfehler nie die Gerätestimme', r.length === 1 && r[0].nurAufnahme === true, JSON.stringify(r));
      await page.context().close();
    });

    await guard('Hilfe-Leiter und Zwilling', async () => {
      const page = await oeffne();
      await page.evaluate(SPY);
      await START(page, 2);
      let key = null, sofort = null;
      await lauf(page, {
        hook: async (st) => {
          if (st.u !== 'HS' || key) return;
          key = await page.evaluate(() => { LT.leseTreppe.ui.hilfeLog.length = 0; window.__n0 = LT.leseTreppe.verlauf.ergebnisse.length; return LT.leseTreppe.ui.aktuell.ziel.key; });
          for (let i = 1; i <= 4; i++) {
            await page.waitForFunction(() => document.querySelector('.lt-hilfe') && !document.querySelector('.lt-hilfe').disabled, null, { timeout: 8000 });
            await page.click('.lt-hilfe');
            await page.waitForFunction((n) => LT.leseTreppe.ui.hilfeLog.length >= n, i, { timeout: 8000 });
            await page.waitForTimeout(350);
            // schon die erste Hilfe vor der Antwort steht als Fehler im Speicher, bevor die Aufgabe zu Ende ist
            if (i === 1) sofort = await page.evaluate(() => { const b = []; Object.values(LT.progress.lesen().nachweis['2'] || {}).forEach((t) => Object.values(t).forEach((r) => b.push(...Object.values(r.b || {})))); return { n: b.reduce((s, x) => s + x.n, 0), ok: b.reduce((s, x) => s + x.ok, 0), vorher: LT.leseTreppe.verlauf.ergebnisse.length === window.__n0 }; });
          }
        },
      });
      add('Hilfe vor der Antwort: der Beleg ist sofort als Fehler gespeichert (noch während der Aufgabe)', sofort && sofort.vorher && sofort.n >= 1 && sofort.ok === sofort.n - 1, JSON.stringify(sofort));
      const x = await page.evaluate((k) => {
        const V = LT.leseTreppe.verlauf, e = V.ergebnisse.find((r) => r.key === k && r.uebung === 'HS');
        return { log: LT.leseTreppe.ui.hilfeLog.slice(0, 4), e, zw: V.plan.eintraege.some((p) => p.rolle === 'zwilling' && p.aufgabe.ziel.key === k), kasten: (LT.progress.items('lesetreppe')[k] || {}) };
      }, key);
      add('Hilfe-Leiter: Knopf viermal → H1 bis H4 in der Reihenfolge der Leiter', JSON.stringify(x.log) === '["H1","H2","H3","H4"]', JSON.stringify(x.log));
      add('Nach H4: Aufgabe zählt nicht als ohne Hilfe gelöst (Hilfestufe 4, Zwilling), die Zwillingsaufgabe steht im Plan', x.e && x.e.hilfe >= 3 && !x.e.ohneHilfe && x.e.zwilling === true && x.zw, JSON.stringify(x).slice(0, 300));
      await page.context().close();
    });

    await guard('Ratemuster', async () => {
      const page = await oeffne();
      await START(page, 2);
      let falsch = 0, snap = null;
      const { seen } = await lauf(page, {
        hook: async (st) => {
          if (st.karte === 'pause') { snap = await page.evaluate(() => JSON.stringify(LT.progress.items('lesetreppe'))); return; }
          if ((st.u === 'U2' || st.u === 'HS' || st.u === 'U4') && falsch < 3 && !snap) {
            falsch++;
            if (st.u === 'U2' || st.u === 'HS') {
              await page.waitForSelector('.lt-wahl [data-test-correct]');
              await page.evaluate(() => { [...document.querySelectorAll('.lt-wahlkarte')].find((b) => !b.hasAttribute('data-test-correct') && !b.disabled).click(); });
            } else {
              await page.waitForFunction(() => document.querySelector('.lt-blase') && !document.querySelector('.lt-blase').disabled, null, { timeout: 8000 });
              await page.evaluate(() => { [...document.querySelectorAll('.lt-blase')].find((b) => !b.hasAttribute('data-test-correct')).click(); });
              await page.waitForFunction(() => !document.querySelector('.lt-ok').disabled);
              await page.click('.lt-ok');
            }
          }
        },
      });
      const x = await page.evaluate(() => { const l = LT.progress.lesen(), tag = Object.keys(l.tage)[0], sch = Object.keys(l.tage[tag])[0], z = l.nachweis[LT.leseTreppe.verlauf.stufe][tag][sch]; return { z, kasten: JSON.stringify(LT.progress.items('lesetreppe')) }; });
      const pause = seen.findIndex((s) => s.karte === 'pause');
      add('Ratemuster (drei schnelle falsche Antworten in Folge): Pausenkarte, danach eine leichte Aufgabe, dann geht es weiter', pause > 0 && seen.slice(pause + 1).some((s) => s.u), JSON.stringify(seen.map((s) => s.u || s.karte)));
      const belege = Object.values(x.z.b || {});
      add('Ratemuster: die Sitzung zählt nicht als Sitzung (rs = 1, nicht vollständig), ihre ersten Antworten bleiben als Belege samt Fehlern, der Karteikasten ändert sich danach nicht mehr',
        x.z.rs === 1 && x.z.n === 0 && x.z.s === 0 && belege.length === 1 && belege[0].n >= 3 && belege[0].ok < belege[0].n && snap === x.kasten, JSON.stringify(x.z) + (snap === x.kasten ? '' : ' Kasten verändert'));
      await page.context().close();
    });

    await guard('Fehlende Clips', async () => {
      const page = await oeffne();
      await page.evaluate(() => { const o = LT.laut.text; LT.laut.text = (k, art) => (art === 'g' || art === 't' ? null : o(k, art)); });
      await START(page, 5);
      let h = null;
      const { seen } = await lauf(page, {
        hook: async (st) => {
          if (st.u !== 'U5' || h) return;
          h = true;
          await page.evaluate(() => { LT.leseTreppe.ui.hilfeLog.length = 0; });
          for (let i = 1; i <= 4; i++) {
            await page.waitForFunction(() => { const b = document.querySelector('.lt-hilfe'); return b && !b.disabled; }, null, { timeout: 8000 });
            await page.click('.lt-hilfe');
            await page.waitForTimeout(500);
          }
        },
      });
      const x = await page.evaluate(() => ({ log: LT.leseTreppe.ui.hilfeLog.slice(), art: LT.leseTreppe.ui.klaenge.map((k) => k.art), n: LT.leseTreppe.verlauf.ergebnisse.length }));
      add('4b ohne gedehnte Clips: keine Ü3, kein Clip der Art gedehnt oder Teil, die Hilfe H3 entfällt, die Sitzung läuft trotzdem zu Ende', seen.every((s) => s.u !== 'U3') && x.art.every((a) => a !== 'g' && a !== 't') && x.log.indexOf('H3') < 0 && x.log.length >= 1 && x.n >= 8, JSON.stringify(x));
      await page.context().close();
    });

    await guard('Karten', async () => {
      let page = await oeffne();
      await START(page, 1, { karte: true });
      await warteAuf(page, '.lt-start');
      const k = await page.evaluate(() => {
        const R = (s) => { const n = document.querySelector(s); return n && [n.offsetWidth, n.offsetHeight]; };
        return { allein: R('[data-lt=allein]'), zweit: R('[data-lt=zweit]'), st: document.querySelectorAll('.lt-treppe .lt-st').length, podest: document.querySelectorAll('.lt-treppe .lt-podest').length, jetzt: document.querySelectorAll('.lt-st.ist-jetzt').length, flo: !!document.querySelector('.lt-treppe-flo svg'),
          text: document.querySelector('.lt-wrap').textContent };
      });
      add('Startkarte: Treppenbild mit zehn Stufen, vier Podeste, Flo auf der aktuellen Stufe, „Allein mit Flo“ und „Zu zweit“ groß genug', k.st === 10 && k.podest === 4 && k.jetzt === 1 && k.flo && k.allein[0] >= 44 && k.allein[1] >= 44 && k.zweit[0] >= 44 && k.zweit[1] >= 44 && /Allein mit Flo/.test(k.text) && /Zu zweit/.test(k.text), JSON.stringify(k));
      const s0 = await sterne(page);
      // Elternschranke: ohne Passwort kommt niemand zu den Urteilen; Abbrechen führt zur Startkarte
      await page.click('[data-lt=zweit]');
      await warteAuf(page, '.overlay.gate .gate-input');
      const vorPw = await page.evaluate(() => ({ erkl: !!document.querySelector('[data-lt=tandem-erklaerung]'), urteil: !!document.querySelector('[data-lt=gelesen]'), text: document.querySelector('.overlay.gate').textContent }));
      await page.click('.overlay.gate .gate-close');
      await warteAuf(page, '.lt-start');
      add('„Zu zweit“ liegt hinter der Elternschranke (Elternpasswort); Schließen führt zurück zur Startkarte, ohne Erklärseite und ohne Karten', !vorPw.erkl && !vorPw.urteil && /Erwachsene/.test(vorPw.text) && /zählt für die nächste Stufe/.test(vorPw.text), JSON.stringify(vorPw));
      await page.click('[data-lt=zweit]');
      await eltern(page);
      await warteAuf(page, '[data-lt=tandem-erklaerung]');
      await page.click('[data-lt=zurueck]');
      await warteAuf(page, '.lt-start');
      add('„Zu zweit“: Erklärseite für Erwachsene (Tandem, AP6), „Zurück“ führt zur Startkarte (keine Aufgabe, kein Rundenende)', !(await page.evaluate(() => !!document.querySelector('[data-test="round-end"], .lt-wrap[data-uebung]'))), '');
      // Ohne gelaufene Sitzung keine Sterne und keine Runde: „Zu zweit“ und „Zurück“, danach ein Ende ohne Sitzung
      await page.click('[data-lt=zweit]');
      await eltern(page);
      await warteAuf(page, '[data-lt=tandem-erklaerung]');
      await page.click('[data-lt=zurueck]');
      await warteAuf(page, '.lt-start');
      await page.evaluate(() => LT.engine.stop());
      const s1 = await sterne(page);
      add('Ohne Sitzung (Startkarte, „Zu zweit“, „Zurück“) ändern sich Sterne und Runden nicht, es erscheint kein Malspiel-Rundenende', s1.stars === s0.stars && s1.rounds === s0.rounds && !s1.rundenende, JSON.stringify([s0, s1]));
      await page.context().close();
      page = await oeffne();
      await page.evaluate(() => { window.__t = null; LT.leseTreppe.tandem = { start: async (ctx, o) => { window.__t = o; } }; });
      await START(page, 1, { karte: true });
      await warteAuf(page, '[data-lt=zweit]');
      const t0 = await sterne(page);
      await page.click('[data-lt=zweit]');
      await warteEnde(page);
      const t = await page.evaluate(() => window.__t);
      const t1 = await sterne(page);
      add('„Zu zweit“ ruft LT.leseTreppe.tandem.start (Einstieg des Tandems, AP6) mit der Stufe auf, ohne dass die Engine Sterne oder ein Rundenende hinzufügt', t && t.stufe === '1' && t1.stars === t0.stars && t1.rounds === t0.rounds && !t1.rundenende, JSON.stringify([t, t0, t1]));
      await page.context().close();
      page = await oeffne();
      await START(page, 1, { karte: true });
      await warteAuf(page, '[data-lt=allein]');
      await page.click('[data-lt=allein]');
      await warteAuf(page, '.lt-wrap[data-uebung]');
      add('„Allein mit Flo“ startet die erste Aufgabe', true, '');
      await page.context().close();
    });

    await guard('Tagesgrenze, Hinweis, Aufstieg', async () => {
      let page = await oeffne();
      await page.evaluate(() => { const l = LT.progress.lesen(); const tag = LT.util.today(); l.tage[tag] = {}; l.tage[tag][LT.progress.tabId()] = 2; LT.progress.lesenSetzen(l); });
      await START(page, 3, { grenze: true });
      await warteAuf(page, '[data-lt=pause][data-art=heute]');
      const p = await page.evaluate(() => ({ text: document.querySelector('.lt-wrap').textContent, aufgabe: !!document.querySelector('.lt-wrap[data-uebung]') }));
      add('Zwei Sitzungen am Tag sind genug: Pausenkarte „Das reicht für heute.“, keine Aufgabe', /Das reicht für heute/.test(p.text) && /Morgen wachsen die Lese-Muskeln weiter/.test(p.text) && !p.aufgabe, JSON.stringify(p));
      await page.context().close();
      page = await oeffne();
      await page.evaluate(() => { LT.leseTreppe.ui.strictAudio = true; });
      await START(page, 3);
      await warteAuf(page, '[data-lt=ton-hinweis]');
      const h = await page.evaluate(() => ({ text: document.querySelector('.lt-wrap').textContent, aufgabe: !!document.querySelector('.lt-wrap[data-uebung]') }));
      add('Ohne freigegebene Aufnahmen: Hinweis für Erwachsene (Hörprobe), keine stumme Aufgabe', /Hörprobe/.test(h.text) && !h.aufgabe, JSON.stringify(h));
      await page.context().close();
      // Gerätestimme gewählt (natürliche Stimme aus): eigener Hinweis statt stummer Aufgaben (Nachprüfung audio-2, ui-2)
      page = await oeffne();
      await page.evaluate(() => { LT.voice.setEnabled(false); });
      await START(page, 2);
      await warteAuf(page, '[data-lt=ton-hinweis]');
      const hv = await page.evaluate(() => ({ grund: document.querySelector('[data-lt=ton-hinweis]').dataset.grund, text: document.querySelector('.lt-wrap').textContent, aufgabe: !!document.querySelector('.lt-wrap[data-uebung]') }));
      add('Natürliche Stimme aus (Gerätestimme gewählt): Hinweis „Stimme ausgeschaltet“ für Erwachsene, keine stumme Aufgabe', hv.grund === 'aus' && /Stimme/.test(hv.text) && !hv.aufgabe && !/Hörprobe/.test(hv.text), JSON.stringify(hv));
      await page.context().close();
      // Hörprobe gemacht, aber die Silben der Stufe 2 sind gesperrt: eigener Hinweis (zu zweit üben), „Zurück“ führt zur Startkarte (audio-1, ui-6)
      page = await oeffne();
      await page.evaluate(() => {
        LT.leseTreppe.ui.strictAudio = true;
        const A = LT.lesenAudio;
        A.HOERPROBE.forEach((e) => { A.STATUS[e.t] = 'geprueft'; });
        A.HOERPROBE.filter((e) => e.a === 'n' && ['s:ma', 's:mo', 's:la', 's:lo'].indexOf(e.k) >= 0).forEach((e) => { A.STATUS[e.t] = 'falsch'; });
      });
      await START(page, 2, { karte: true });
      await warteAuf(page, '[data-lt=allein]');
      await page.click('[data-lt=allein]');
      await warteAuf(page, '[data-lt=ton-hinweis]');
      const hg = await page.evaluate(() => ({ grund: document.querySelector('[data-lt=ton-hinweis]').dataset.grund, text: document.querySelector('.lt-wrap').textContent, aufgabe: !!document.querySelector('.lt-wrap[data-uebung]') }));
      add('Sind die Silben der Stufe 2 in der Hörprobe gesperrt: Hinweis „nicht genug freigegeben“, zu zweit üben (nicht noch einmal die Hörprobe verlangen)', hg.grund === 'gesperrt' && /Zu zweit/.test(hg.text) && !hg.aufgabe, JSON.stringify(hg));
      await page.click('[data-lt=zurueck]');
      await warteAuf(page, '.lt-start');
      add('„Zurück“ auf der Hinweiskarte führt zur Startkarte (dort ist „Zu zweit“ ohne Hörprobe möglich), nicht zur Insel', true, '');
      await page.context().close();
      page = await oeffne();
      await page.evaluate(SPY);
      await page.evaluate(() => { const f = LT.progress.lesenSitzungBuchen; LT.progress.lesenSitzungBuchen = (s) => { const r = f(s); r.ereignisse.push({ art: 'aufstieg', stufe: s.stufe }); return r; }; });
      await START(page, 2);
      let fe = null;
      await lauf(page, { hook: async (st) => { if (st.karte === 'feier') fe = await page.evaluate(() => { const f = document.querySelector('[data-lt=feier]'); return { auf: f.dataset.aufstieg, cls: document.querySelector('.lt-feier').className, treppe: !!document.querySelector('.lt-treppe-flo svg'), sfx: window.__sfx.filter((n) => n === 'win' || n === 'levelup') }; }); } });
      add('Aufstieg: größere Feier mit Treppenbild und Flo, genau ein Signalton (levelup)', fe && fe.auf === '1' && /ist-aufstieg/.test(fe.cls) && fe.treppe && fe.sfx.length === 1 && fe.sfx[0] === 'levelup', JSON.stringify(fe));
      await page.context().close();
    });

    await guard('Abbruch', async () => {
      let page = await oeffne();
      await START(page, 2);
      await lauf(page, { hook: async (st) => { if (st.nr !== '' && Number(st.nr) >= 18) { await page.evaluate(() => LT.engine.stop()); return 'stop'; } } });
      const a = await lesen(page);
      const z = a.nachweis['2'] && Object.values(Object.values(a.nachweis['2'])[0])[0];
      add('Abbruch nach einer längeren Sitzung: gebucht, aber nie als vollständig', z && z.n >= 6 && z.s === 0, JSON.stringify(z));
      await page.context().close();
      page = await oeffne();
      await START(page, 2);
      await lauf(page, { hook: async (st) => { if (st.nr !== '' && Number(st.nr) >= 2) { await page.evaluate(() => LT.engine.stop()); return 'stop'; } } });
      const b = await lesen(page);
      add('Abbruch nach wenigen Aufgaben: nichts gebucht, keine Tagessitzung verbraucht', Object.keys(b.tage).length === 0, JSON.stringify(b.tage));
      await page.context().close();
    });

    await guard('Schrift in der Aufgabe', async () => {
      const page = await oeffne(undefined, undefined, 'auto');
      await page.evaluate(() => { const l = LT.progress.lesen(); l.klein = Date.now() - 3 * 86400000; LT.progress.lesenSetzen(l); });
      await START(page, 3);
      let t = null;
      await lauf(page, { hook: async (st) => { if ((st.u === 'U5' || st.u === 'U3') && !t) t = await page.evaluate(() => [...document.querySelectorAll('.lt-karte .lt-bst')].map((n) => n.textContent)); } });
      add('Schrift automatisch: nach „klein sicher“ erscheint „Ma“ (großer Anfang, Rest klein)', t && t.length >= 2 && t[0] === t[0].toUpperCase() && t.slice(1).every((x) => x === x.toLowerCase()), JSON.stringify(t));
      await page.context().close();
      // Vorgabe „nur Großbuchstaben“: auch mit gesetztem `klein` (z. B. aus früheren Sitzungen mit „automatisch“) bleibt alles groß
      const page2 = await oeffne();
      await page2.evaluate(() => { const l = LT.progress.lesen(); l.klein = Date.now() - 3 * 86400000; l.kleinVoll = Date.now() - 86400000; LT.progress.lesenSetzen(l); });
      await START(page2, 3);
      const t2 = []; const k2 = [];
      await lauf(page2, { hook: async (st) => { if (st.u) { t2.push(...(await page2.evaluate(() => [...document.querySelectorAll('.lt-karte .lt-bst')].map((n) => n.textContent)))); k2.push(...(await page2.evaluate(KLEIN_IM_DOM))); } } });
      add('Nur Großbuchstaben: auch mit gesetztem `klein` und `kleinVoll` (frühere Einstellung „automatisch“) steht in Stufe 3 alles in Großbuchstaben (MA, nicht Ma oder ma)', t2.length >= 6 && t2.every((x) => x === x.toUpperCase()) && k2.length === 0, JSON.stringify([t2.slice(0, 8), k2.slice(0, 3)]));
      await page2.context().close();
    });

    // Aufstieg nach Können durch die echte Oberfläche (Konzept 4.7): keine Wartezeit, zwei Sitzungen am selben Tag genügen, ein früher gespeichertes Tempo
    // wird nicht beachtet; jede erste Antwort wird sofort gesichert; reichen die Belege schon, steigt das Kind beim nächsten Start auf
    await guard('Aufstieg nach Können', async () => {
      const page = await oeffne();
      await page.evaluate(() => {
        LT.progress.setSetting('lesenTempo', 'langsam');
        const l = LT.progress.lesen(); l.check = { t: 1, start: '2', maxStart: '2' }; LT.progress.lesenSetzen(l);
      });
      const sitzung = async () => {
        await START(page, 2);
        let fe = null;
        await lauf(page, { hook: async (st) => { if (st.karte === 'feier') fe = await page.evaluate(() => ({ auf: document.querySelector('[data-lt=feier]').dataset.aufstieg, ist: /ist-aufstieg/.test(document.querySelector('.lt-feier').className) })); } });
        const l = await lesen(page);
        return { fe, sicher: !!(l.sicher && l.sicher['2']), belege: await page.evaluate(() => LT.leseTreppe.kern.belege(LT.progress.lesen(), '2').map((b) => [b.n, b.ok])), pruef: await page.evaluate(() => LT.leseTreppe.verlauf.ergebnisse.filter((r) => r.pruef).length) };
      };
      const a = await sitzung();
      add('Erste Sitzung, alles richtig: noch kein Aufstieg (zwei Sitzungen), jede erste Antwort auf eine Prüfaufgabe ist genau ein Beleg', !a.sicher && a.fe && a.fe.auf !== '1' && a.belege.length === 1 && a.belege[0][0] === a.pruef && a.belege[0][1] === a.pruef && a.pruef >= 12, JSON.stringify(a));
      const b = await sitzung();
      add('Zweite Sitzung am selben Tag, alles richtig: Aufstieg mit Feier, ohne Wartetage; das früher gespeicherte Tempo „langsam“ ändert nichts', b.sicher && b.fe && b.fe.auf === '1' && b.fe.ist && b.belege.length === 2, JSON.stringify(b));
      await page.context().close();

      // Abbruch nach wenigen Antworten: die Sitzung wird nicht gebucht, die Fehler bleiben trotzdem
      const p2 = await oeffne();
      await START(p2, 2);
      let falsch = 0;
      await lauf(p2, { hook: async (st) => {
        if (st.u !== 'HS') return;
        if (falsch) { await p2.evaluate(() => LT.engine.stop()); return 'stop'; }
        falsch = 1;
        await p2.waitForSelector('.lt-wahl [data-test-correct]');
        await p2.evaluate(() => { [...document.querySelectorAll('.lt-wahlkarte')].find((x) => !x.hasAttribute('data-test-correct')).click(); });
      } });
      const l2 = await lesen(p2);
      const bel = await p2.evaluate(() => LT.leseTreppe.kern.belege(LT.progress.lesen(), '2'));
      add('Abbruch: die erste (falsche) Antwort ist trotzdem gespeichert, obwohl die Sitzung nicht gebucht wird', Object.keys(l2.tage).length === 0 && bel.length === 1 && bel[0].n >= 1 && bel[0].ok === bel[0].n - 1, JSON.stringify([l2.tage, bel]));
      await p2.context().close();

      // App vor dem Ende geschlossen: die Belege reichen schon, der nächste Start stuft auf
      const p3 = await oeffne();
      await p3.evaluate(() => {
        const K = LT.leseTreppe.kern, P = LT.progress, t = Date.now() - 3600000;
        const l = P.lesen(); l.check = { t: 1, start: '2', maxStart: '2' }; P.lesenSetzen(l);
        [0, 1].forEach((i) => P.lesenBeleg({ stufe: '2', sitzung: t + i, ergebnisse: Array.from({ length: 16 }, (_, j) => ({ key: ['s:ma', 's:mo', 's:la', 's:lo'][j % 4], gr: [['m', 'a'], ['m', 'o'], ['l', 'a'], ['l', 'o']][j % 4], pruef: true, ohneHilfe: true })) }));
        LT.leseTreppe.ui.echteStufe = true;
      });
      const vor = await lesen(p3);
      await START(p3, 1, { karte: true });
      await warteAuf(p3, '.lt-start');
      const nach = await p3.evaluate(() => ({ sicher: !!LT.progress.lesen().sicher['2'], flo: document.querySelector('.lt-treppe').dataset.stufe }));
      add('Reichen die gesicherten Belege schon, steigt das Kind beim nächsten Start auf (Flo steht auf Stufe 3)', !(vor.sicher && vor.sicher['2']) && nach.sicher && nach.flo === '3', JSON.stringify([vor.sicher, nach]));
      await p3.context().close();
    });

    await guard('Menü', async () => {
      const page = await oeffne();
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.showArea('sprache'); });
      await page.waitForSelector('.game-card');
      const karte = await page.evaluate(() => { const c = [...document.querySelectorAll('.game-card')].find((n) => /Flos Lese-Treppe/.test(n.textContent)); return c ? { w: c.offsetWidth, h: c.offsetHeight, emoji: c.textContent.indexOf('🪜') >= 0 || !!c.querySelector('.emoji') } : null; });
      add('Spiel erscheint im Menü der Insel Sprache (Karte mit Bild, groß genug zum Antippen)', karte && karte.w >= 44 && karte.h >= 44, JSON.stringify(karte));
      await page.evaluate(() => { [...document.querySelectorAll('.game-card')].find((n) => /Flos Lese-Treppe/.test(n.textContent)).click(); });
      let ok = true;
      try { await page.waitForSelector('.lt-wrap', { timeout: 8000 }); } catch (e) { ok = false; }
      add('Das Spiel startet aus dem Menü der Insel (Startkarte mit zwei Knöpfen oder erste Aufgabe)', ok, '');
      await page.context().close();
    });
  }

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
    const stage = () => $('.stage');
    const reachable = (n, label) => {
      chk(n.offsetWidth >= 59.5 && n.offsetHeight >= 59.5, label + ' unter 60 px: ' + n.offsetWidth + 'x' + n.offsetHeight);
      const sb = R(stage());
      let okPos = false, last = '';
      for (const mode of ['nearest', 'center']) {
        const w = $('.lt-wrap'); if (w) w.scrollTop = 0;
        n.scrollIntoView({ block: mode });
        const r = R(n);
        if (inV(r) && r.top >= sb.top - 1 && r.bottom <= sb.bottom + 1 && !floHit(n)) { okPos = true; break; }
        last = (inV(r) ? 'unter Flo oder aus der Bühne ' : 'nicht im Bild ') + box(n);
      }
      const w = $('.lt-wrap'); if (w) w.scrollTop = 0;
      chk(okPos, label + ' ' + last);
    };
    const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
    const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    /* HS, Ü2, Ü4 und Ü5 (nach „Fertig gelesen“): ALLE Antworten (und der Bestätigungsknopf) liegen ohne Scrollen im sichtbaren Bereich (Bühne und Fenster), die Aufgabe scrollt nicht */
    async function ohneScrollen(label, erwarte, karten) {
      await wait(150);
      const w = $('.lt-wrap');
      if (!w) { bad.push(label + ': keine Aufgabe'); return; }
      w.scrollTop = 0; window.scrollTo(0, 0);
      const sb = R(stage());
      const blasen = $$(karten ? '.lt-wahlkarte' : '.lt-blase').filter((n) => n.offsetWidth > 0), ok = $$('.lt-ok').filter((n) => n.offsetWidth > 0);
      chk(blasen.length === erwarte, label + ': ' + blasen.length + ' statt ' + erwarte + ' Antworten sichtbar');
      chk(karten || ok.length === 1, label + ': Bestätigungsknopf nicht sichtbar (' + ok.length + ')');
      // vier Antworten: 2×2-Raster (flaches Handy quer: eine Reihe)
      if (erwarte === 4) chk(new Set(blasen.map((n) => Math.round(R(n).top))).size === (H <= 440 && W > H ? 1 : 2), label + ': kein 2×2-Raster');
      blasen.concat(ok).forEach((n, i) => {
        const r = R(n);
        if (!inV(r) || r.top < sb.top - 1 || r.bottom > sb.bottom + 1) bad.push(label + ' ohne Scrollen nicht sichtbar: ' + (n.dataset.lt || n.className) + ' ' + i + ' ' + box(n) + ' Bühne ' + Math.round(sb.top) + '-' + Math.round(sb.bottom) + ' Fenster ' + W + 'x' + H);
      });
      chk(w.scrollHeight <= w.clientHeight + 1, label + ': Aufgabe lässt sich scrollen (' + w.scrollHeight + '>' + w.clientHeight + ')');
      chk(document.documentElement.scrollHeight <= H + 1, label + ': Seite lässt sich scrollen (' + document.documentElement.scrollHeight + '>' + H + ')');
    }
    async function check(label) {
      await wait(150);
      const w = $('.lt-wrap');
      if (!w) { bad.push(label + ': keine Aufgabe'); return; }
      chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1, label + ' scrollt seitlich ' + document.documentElement.scrollWidth);
      chk(w.scrollWidth <= w.clientWidth + 1, label + ': Aufgabe ragt seitlich ' + w.scrollWidth + '>' + w.clientWidth);
      $$('.lt-wrap button').forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' Knopf ' + (n.dataset.lt || n.className) + ' ' + i); });
      $$('.lt-wrap *').forEach((n) => { if (n.offsetWidth > 0 && !n.closest('svg')) { const r = R(n); if (r.left < -1 || r.right > W + 1) bad.push(label + ' ' + n.className + ' seitlich ' + box(n)); } });
      const gross = Math.min(W, H) >= 760 ? 90 : 55.5;
      $$('.lt-karte .lt-bst, .lt-wahlkarte .lt-bst, .lt-baukarte .lt-bst, .lt-gelegt .lt-bst, .lt-zelle .lt-bst').forEach((n, i) => { const fs = parseFloat(getComputedStyle(n).fontSize); if (n.offsetWidth > 0 && fs < gross) bad.push(label + ' Silbe ' + i + ' nur ' + fs + 'px'); });
      const b2 = [...w.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' && c.animationIterationCount.split(',').indexOf('infinite') >= 0; });
      chk(!b2.length, label + ' endlose Animation ' + b2.slice(0, 2).map((e) => e.className));
      // gefüllte Knöpfe: Schrift gegen Füllung mindestens 4,5:1 (6.5)
      $$('.lt-fertig, .lt-weiter, .lt-allein, .lt-ok.ist-bereit').forEach((n) => { if (n.offsetWidth > 0 && !n.disabled) { const cs = getComputedStyle(n), k = kontrast(cs.color, cs.backgroundColor); if (k < 4.5) bad.push(label + ' Kontrast ' + (n.dataset.lt || n.className) + ' ' + k.toFixed(2)); } });
      $$('.lt-wrap [data-lt=treppe] svg').forEach((s) => chk(R(s).width <= W + 1, label + ' Treppe zu breit'));
    }
  `;
  for (let vi = 0; vi < VIEWS.length; vi++) {
    if (!only('layout' + vi)) continue;
    const [vname, vp] = VIEWS[vi];
    await guard('Layout ' + vname, async () => {
      if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
      const page = await oeffne(vp);
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vname.replace('×', 'x')}-${n}.png`) }).catch(() => {}); };
      const checkNow = async (label) => { await run(label, `await check(${JSON.stringify(label)});`); await shot(label.replace(/[^A-Za-z0-9]+/g, '-')); };
      // Startkarte und Platzhalter
      await START(page, 3, { karte: true });
      await warteAuf(page, '.lt-start');
      await checkNow('Start');
      await page.click('[data-lt=zweit]');
      await eltern(page);
      await warteAuf(page, '[data-lt=tandem-erklaerung]');
      await checkNow('Zu zweit');
      await page.click('[data-lt=zurueck]');
      await warteAuf(page, '.lt-start');
      await page.evaluate(() => LT.engine.stop());
      for (let level = 1; level <= 5; level++) {
        await START(page, level);
        const gesehen = new Set();
        await lauf(page, {
          hook: async (st) => {
            const key = st.u || st.karte;
            if (!key || gesehen.has(key)) return;
            gesehen.add(key);
            const label = `Stufe ${STUFEN[level - 1]} ${key}`;
            if (st.u === 'U5') {
              await checkNow(label + ' lesen');
              await page.click('.lt-fertig');
              await warteAuf(page, '.lt-blase');
              await blasenBereit(page);
              await checkNow(label + ' Blasen');
              await run(label + ' ohne Scrollen', `await ohneScrollen(${JSON.stringify(label + ' ohne Scrollen')}, 4);`);
              await blasenBereit(page);
              await page.evaluate(() => { const l = LT.leseTreppe.ui.aktuell.loesung; [...document.querySelectorAll('.lt-blase')].find((b) => Number(b.dataset.pos) !== l).click(); });
              await page.waitForFunction(() => !document.querySelector('.lt-ok').disabled);
              await checkNow(label + ' gewählt');
              await page.evaluate(() => { const l = LT.leseTreppe.ui.aktuell.loesung; document.querySelector('.lt-blase[data-pos="' + l + '"]').click(); });
            } else if (st.u === 'U6') {
              await checkNow(label);
              await page.evaluate(() => { const k = document.querySelector('.lt-baukarte:not(:disabled)'); if (k) k.click(); });
              await checkNow(label + ' belegt');
              await page.evaluate(() => { const g = document.querySelector('.lt-gelegt'); if (g) g.click(); });
            } else if (st.u === 'HS') {
              await page.waitForSelector('.lt-wahlkarte[data-test-correct]');
              await checkNow(label);
              await run(label + ' ohne Scrollen', `await ohneScrollen(${JSON.stringify(label + ' ohne Scrollen')}, 4, true);`);
              // falsche Wahl → Vergleich einblenden
              await page.evaluate(() => { [...document.querySelectorAll('.lt-wahlkarte')].find((b) => !b.hasAttribute('data-test-correct')).click(); });
              await warteAuf(page, '.lt-vergleich', 90000);
              await checkNow(label + ' Vergleich');
            } else if (st.u === 'U2') {
              await page.waitForSelector('.lt-wahlkarte[data-test-correct]');
              await checkNow(label);
              await run(label + ' ohne Scrollen', `await ohneScrollen(${JSON.stringify(label + ' ohne Scrollen')}, $$('.lt-wahlkarte').length, true);`);
            } else await checkNow(label);
          },
        });
      }
      // Pause und Hinweis
      await page.evaluate(() => { const l = LT.progress.lesen(); const tag = LT.util.today(); l.tage[tag] = {}; l.tage[tag][LT.progress.tabId()] = 2; LT.progress.lesenSetzen(l); });
      await START(page, 3, { grenze: true });
      await warteAuf(page, '[data-lt=pause]');
      await checkNow('Pause');
      await page.evaluate(() => { LT.leseTreppe.ui.strictAudio = true; LT.progress.lesenSetzen(LT.leseTreppe.kern.leerLesen()); });
      await page.click('[data-lt=pause-weiter]');
      await warteEnde(page);
      await START(page, 3);
      await warteAuf(page, '[data-lt=ton-hinweis]');
      await checkNow('Hinweis');
      add(`Layout ${vname}: Karten und alle Übungsformen aller Stufen: nichts ragt heraus, Ziele ≥ 60 px und erreichbar, Silben groß, nichts Endloses; in Ü2, „Silbe hören, geschriebene wählen“ und Ü5 (nach „Fertig gelesen“) liegen alle Antworten (vier als 2×2-Raster) ohne Scrollen im sichtbaren Bereich`, bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }
  return out;
};
