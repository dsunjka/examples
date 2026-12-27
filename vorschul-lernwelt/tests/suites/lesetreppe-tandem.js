/* ==========================================================================
   Flos Lese-Treppe, Tandem, Lese-Check und Lesekarten (AP6)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, 4.8 (Lese-Tandem), 4.4 Stufe 0 (Lese-Check), 6.4, Abschnitt 7 „AP6“
   Dateien: js/games/lesen/treppe-tandem.js, js/games/lesen/treppe-check.js, Ergänzungen in lesetreppe.js und css/lesen-treppe.css
   Aufruf:  node tests/smoke.js --suite=games,layout --job=lesetreppe-tandem-logik,lesetreppe-tandem,lesetreppe-check,lesetreppe-tandem-layout0 …

   - logik:   Quelltext (kein Hover, nichts Endloses, keine Gerätestimme, EIN Sprechweg), Reihenfolge in index.html, Texte mit Aufnahme, Startstufen-Tabelle
              gegen eine unabhängige Fassung (alle 64 Kombinationen), Coaching-Sätze aus den Daten, Lesekarten je Stufe
   - tandem:  Elternschranke, Erklärseite einmalig, drei Knöpfe mit echter Sperre von einer Sekunde, kein Ton vor dem Urteil, Wertung (gelesen / mit Hilfe / noch nicht),
              H3 und H4 und Zwilling nach „noch nicht“, 15 Items (12 aus der Stufe), Buchung (tn, tok, s) und Belege (sofort je Urteil, Aufstieg im selben Fenster), Karteikasten, Sterne, Abbruch, Tagesgrenze,
              Stufe 1 mit allen Graphemen groß und klein, Lauf ohne freigegebene Aufnahmen
   - check:   Lese-Check zu zweit und allein (Teile a bis f, Abbruchregel, Startstufe, nie Rückstufung, allein endet nach (d), Startstufe über dem Ausbau),
              Ergebniszeile und Hinweise, Hinweis ohne Ton, Karten (Wahl, Zurück)
   - karten:  Lesekarten je Stufe (Variante ohne Wertung): 12 Karten, Stufenwechsel, Schreibweise, nichts gebucht; Elternbereich mit Stufenwahl
   - layout0 … layout6: sieben Größen: Startkarte mit zweiter Zeile, Erklärseite, Tandem-Karte, Lese-Check, Lesekarten: nichts ragt heraus, Ziele ≥ 60 px und
              erreichbar, nichts Endloses
   Bilder zum Ansehen: Umgebungsvariable LESETREPPE_SHOTS=<Ordner> (nur in den Layout-Teilen).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['768×1024', { width: 768, height: 1024 }], ['820×1180', { width: 820, height: 1180 }],
  ['1024×768', { width: 1024, height: 768 }], ['1180×820', { width: 1180, height: 820 }], ['844×390', { width: 844, height: 390 }]];
const SHOTS = process.env.LESETREPPE_SHOTS || '';

/** Läuft im Browser: Zustand der Bühne (jede neue Aufgabe oder Karte bekommt eine Nummer). */
const STATE = () => {
  if (document.querySelector('[data-test="round-end"]') || !(LT.engine && LT.engine.current)) return { end: true };
  window.__ltid = window.__ltid || 0;
  const w = document.querySelector('.lt-wrap');
  if (!w) return { none: true };
  if (!w.__id) w.__id = ++window.__ltid;
  const k = [...w.classList].find((c) => /^lt-(start|pause|hinweis|feier|lesekarten)$/.test(c));
  return { id: w.__id, u: w.dataset.uebung || null, nr: w.dataset.nr || '', karte: k ? k.slice(3) : null, lt: (w.querySelector('[data-lt^=check-],[data-lt^=tandem-]') || { dataset: {} }).dataset.lt || null };
};
/**
 * Läuft im Browser: alle Texte der Kinderansicht, die aus den Daten kommen (Buchstaben, Silben, Wörter, Sätze auf Karten, Blasen, Lesekarten) und die Beschriftungen
 * „Buchstabe …“. Bei „nur Großbuchstaben“ steht darin kein Kleinbuchstabe. Ausgenommen sind feste Anweisungen („Lies laut!“), Hinweise für Erwachsene und Untertitel.
 */
const KLEIN_IM_DOM = () => {
  const out = [];
  document.querySelectorAll('.lt-wrap .lt-bst, .lt-wrap .lt-v-text, .lt-wrap .lt-wort, .lt-wrap .lt-satz-gross, .lt-wrap .lt-lk-text').forEach((n) => { const t = n.textContent; if (/[a-zäöüß]/.test(t)) out.push(n.className + ': ' + t); });
  document.querySelectorAll('.lt-wrap [aria-label]').forEach((n) => { const l = n.getAttribute('aria-label'); if (/^Buchstabe(nkarte)? /.test(l) && /[a-zäöüß]/.test(l.replace(/^Buchstabe(nkarte)? /, ''))) out.push('aria-label: ' + l); });
  return out;
};
/** Läuft im Browser: Beobachter für Satz, Gerätestimme und Laut-Clips. */
const SPY = () => {
  window.__said = []; window.__play = 0; window.__dev = 0; window.__klang = 0;
  const say = LT.speech.say.bind(LT.speech);
  LT.speech.say = (t, ...r) => { window.__said.push(String(t)); return say(t, ...r); };
  const UI = LT.leseTreppe.ui;
  const kl = UI.klang.bind(UI);
  UI.klang = (...a) => { window.__klang++; return kl(...a); };
  const pl = LT.laut.play.bind(LT.laut);
  LT.laut.play = (...a) => { window.__play++; return pl(...a); };
  if (window.speechSynthesis) { const o = window.speechSynthesis.speak.bind(window.speechSynthesis); window.speechSynthesis.speak = (u) => { if (u && String(u.text || '').trim()) window.__dev++; return o(u); }; } // das stille Aufwecken der Stimme beim ersten Tippen (ein Leerzeichen) zählt nicht
};

module.exports = (part) => async function lesetreppeTandem(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Lese-Treppe Tandem: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' | ')); } };
  const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
  const profil = (extra) => kid(5, Object.assign({ name: 'Mia' }, extra || {}));
  // schrift: 'auto' schaltet die Schrift-Einstellung der Eltern auf „automatisch“ (altes Verhalten); ohne Angabe gilt die Vorgabe „nur Großbuchstaben“
  const oeffne = async (viewport, extra, schrift) => {
    const page = await open(env, { picked: true, local: { profile: profil(extra) }, viewport });
    // „automatisch“ wirkt nur außerhalb von Vorschule/Klasse 1 (LT.schrift): für diesen Weg die Großbuchstaben-Vorgabe der Lernstufe aufheben
    if (schrift === 'auto') await page.evaluate(() => { LT.schrift.nurGross = () => false; LT.progress.setSetting('lesenSchrift', 'auto'); LT.schrift.apply(); });
    return page;
  };
  /** Elternschranke (LT.ui.askPassword) wie ein Erwachsener bedienen: Passwort eintippen, Enter. */
  const eltern = async (page) => {
    await page.waitForSelector('.overlay.gate .gate-input', { timeout: 8000 });
    await page.fill('.overlay.gate .gate-input', await page.evaluate(() => document.querySelector('.overlay.gate').dataset.answer));
    await page.press('.overlay.gate .gate-input', 'Enter');
    await page.waitForFunction(() => !document.querySelector('.overlay.gate'));
  };
  /** Startet das Spiel; bei „zu zweit“ (Tandem) und beim Lese-Check (beide Wege) geht erst der Erwachsene durch die Elternschranke. */
  const START = async (page, level, params) => {
    await page.evaluate(([l, p]) => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('lesetreppe', l, p || undefined); }, [level, params || null]);
    if (params && (params.modus === 'zweit' || params.checkModus)) await eltern(page);
  };
  /** Gespeicherte Belege einer Stufe: [ [n, ok], … ] je Sitzung. */
  const belege = (page, stufe) => page.evaluate((s) => LT.leseTreppe.kern.belege(LT.progress.lesen(), s).map((b) => [b.n, b.ok]), stufe);
  const schnell = (page, ms) => page.evaluate((m) => { LT.leseTreppe.tandem.testVerzoegerungMs = m; }, ms === undefined ? 20 : ms);
  const warteAuf = (page, sel, ms) => page.waitForSelector(sel, { timeout: ms || 8000 });
  const warteEnde = (page, ms) => page.waitForFunction(() => !!document.querySelector('[data-test="round-end"]') || !LT.engine.current, null, { timeout: ms || 8000 });
  const sterne = (page) => page.evaluate(() => ({ stars: LT.progress.profile.stars, rounds: ((LT.progress.profile.games || {}).lesetreppe || {}).rounds || 0, rundenende: !!document.querySelector('[data-test="round-end"]') }));
  const lesen = (page) => page.evaluate(() => JSON.parse(JSON.stringify(LT.progress.lesen())));
  const verlauf = (page) => page.evaluate(() => JSON.parse(JSON.stringify(Object.assign({}, LT.leseTreppe.verlauf, { plan: undefined }))));
  const tab = (page) => page.evaluate(() => ({ tag: LT.util.today(), tab: LT.progress.tabId() }));

  /** Spielt, bis die Runde zu Ende ist. hook(zustand, gesehen) darf jede neue Aufgabe oder Karte selbst bedienen; 'stop' bricht ab. */
  async function lauf(page, o) {
    const seen = [];
    const t0 = Date.now();
    let last = -1;
    for (;;) {
      if (Date.now() - t0 > (o.maxMs || 90000)) throw new Error('Zeitüberschreitung nach ' + seen.length + ' Karten, zuletzt ' + JSON.stringify(seen.slice(-2)));
      const st = await page.evaluate(STATE);
      if (st.end) break;
      if (st.id && st.id !== last) {
        last = st.id; seen.push(st);
        if (o.hook) { const r = await o.hook(st, seen); if (r === 'stop') return { seen, stopped: true }; }
      }
      await page.evaluate(() => { const c = document.querySelector('[data-test-correct]'); if (c && !c.disabled && !document.querySelector('[data-lt=urteil]')) c.click(); }); // Tandem-Karten bedient nur der Haken, sonst drängt sich ein „gelesen“ vor
      await page.waitForTimeout(30);
    }
    return { seen };
  }
  /** Eine Tandem-Karte beurteilen: wartet, bis die Knöpfe freigegeben sind. */
  async function urteil(page, u) {
    await page.waitForFunction(() => { const b = document.querySelector('[data-lt=urteil]'); return !!b && !b.disabled; }, null, { timeout: 8000 });
    await page.click('[data-urteil=' + u + ']');
  }
  /** Tandem-Lauf mit einer Urteilsfolge (Funktion i → Urteil); die Erklärseite wird bestätigt. */
  async function tandemLauf(page, level, urteile, params) {
    await schnell(page);
    await START(page, level, Object.assign({ modus: 'zweit' }, params || {}));
    const erg = await lauf(page, {
      hook: async (st, seen) => {
        if (st.lt === 'tandem-erklaerung') { await page.click('[data-lt=tandem-los]'); return; }
        if (st.u === 'T') { const i = seen.filter((s) => s.u === 'T').length - 1; await urteil(page, typeof urteile === 'function' ? urteile(i) : urteile); }
      },
    });
    return erg;
  }
  /** Check-Lauf: Antworten der Teile gezielt falsch oder richtig. cfg: { tandem: i → Urteil, falschIn: Menge von Übungen/Teilen, ... } */
  async function checkLauf(page, modus, cfg) {
    const c = cfg || {};
    await schnell(page);
    await START(page, 3, { modus: 'check', checkModus: modus });
    let tn = 0;
    const hilfe = [];
    const erg = await lauf(page, {
      maxMs: 120000,
      hook: async (st, seen) => {
        if (st.u) hilfe.push(await page.evaluate(() => !!document.querySelector('.lt-hilfe')));
        if (st.u && c.kleinSammeln) c.kleinSammeln.push(...(await page.evaluate(KLEIN_IM_DOM)).map((x) => st.u + ' ' + x));
        if (st.lt === 'tandem-erklaerung') { await page.click('[data-lt=tandem-los]'); return; }
        if (st.u === 'T') { if (c.zeigt) c.zeigt.push(await page.evaluate(() => document.querySelector('.lt-wrap').querySelector('.lt-bst, .lt-satz-gross').textContent)); await urteil(page, c.tandem ? c.tandem(tn++) : 'gelesen'); return; }
        if (st.u === 'U5' && c.u5Falsch) {
          await page.waitForSelector('.lt-fertig', { timeout: 8000 });
          await page.click('.lt-fertig');
          await page.waitForFunction(() => { const b = document.querySelector('.lt-blase'); return !!b && !b.disabled; }, null, { timeout: 60000 });
          await page.evaluate(() => { const l = LT.leseTreppe.ui.aktuell.loesung; [...document.querySelectorAll('.lt-blase')].find((b) => Number(b.dataset.pos) !== l).click(); });
          await page.waitForFunction(() => !document.querySelector('.lt-ok').disabled);
          await page.click('.lt-ok');
        }
      },
    });
    erg.hilfe = hilfe;
    return erg;
  }

  /* ======================= Quelltext, Daten, Tabelle ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const files = ['js/games/lesen/treppe-tandem.js', 'js/games/lesen/treppe-check.js', 'css/lesen-treppe.css'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/\.css$/.test(f) && /infinite/.test(code)) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      if (/\(\?<[=!]/.test(s)) bad.push(f + ' Lookbehind');
      if (/\.at\(|replaceAll\(|structuredClone|\?\?=|\|\|=/.test(code)) bad.push(f + ' neue Sprachmittel');
      if (/\.js$/.test(f) && /speechSynthesis|SpeechSynthesis|LT\.speech|ctx\.say\(/.test(code)) bad.push(f + ' Gerätestimme, LT.speech oder ctx.say (gesprochen wird nur über UI.sag)');
      if (/\.js$/.test(f) && /LT\.laut\.play\(/.test(code)) bad.push(f + ' spielt Laute am UI vorbei (nur UI.klang)');
    }
    add('Quelltext: kein Hover, nichts Endloses, keine Modellnamen, keine neuen Sprachmittel, keine Gerätestimme, Laute nur über UI.klang, Sätze nur über UI.sag', bad.length === 0, bad.join('; '));
    const idx = read('index.html');
    const pos = (s) => idx.indexOf(s);
    add('index.html: lesetreppe.js, dann treppe-tandem.js, dann treppe-check.js', pos('js/games/lesen/lesetreppe.js') > 0 && pos('js/games/lesen/lesetreppe.js') < pos('js/games/lesen/treppe-tandem.js') && pos('js/games/lesen/treppe-tandem.js') < pos('js/games/lesen/treppe-check.js'), '');
  });

  if (only('logik')) await guard('Daten und Tabelle', async () => {
    const page = await oeffne();
    const r = await page.evaluate(() => {
      const K = LT.leseTreppe.kern, D = LT.lesenDaten, UI = LT.leseTreppe.ui, C = LT.leseTreppe.check, T = LT.leseTreppe.tandem;
      const o = {};
      // unabhängige Fassung der Tabelle aus 4.4: höchster fehlerfreier Teil, die Leseteile bauen aufeinander auf
      const soll = (t) => (t.d && t.e && t.f ? '9' : t.d && t.e ? '5a' : t.d ? '3' : t.c ? '2' : '1');
      const abw = [];
      for (let m = 0; m < 64; m++) { const t = {}; 'abcdef'.split('').forEach((k, i) => { t[k] = !!(m & (1 << i)); }); if (K.startstufeAusCheck(t) !== soll(t)) abw.push(JSON.stringify(t)); }
      o.abw = abw.length;
      // Coaching-Sätze des Tandems stammen aus den Daten
      const alle = D.COACHING.allgemein.concat(D.COACHING.je).map((c) => c.text);
      const rnd = K.rng(5);
      const geliefert = new Set();
      ['1', '2', '3', '4a', '4b'].forEach((s) => { ['g:m', 's:ma', 's:am', 'w:oma'].forEach((k) => { const it = D.helfer.item(k); if (it) for (let i = 0; i < 30; i++) geliefert.add(K.coaching(s, K.itemInfo(it), rnd)); }); });
      o.coach = geliefert.size > 3 && [...geliefert].every((t) => alle.indexOf(t) >= 0);
      o.coachLaute = D.COACHING.allgemein.some((c) => c.text === 'Laute, keine Namen: mmm, nicht Em.');
      // Sätze mit Aufnahme
      o.ja = [UI.TEXTE.liesVor, UI.TEXTE.anlautMond, UI.TEXTE.anlautLama, UI.TEXTE.anlautOma, UI.TEXTE.echo].map((t) => UI.hatAufnahme(t));
      o.speech = UI.alleTexte().indexOf('Lies vor!') >= 0;
      // Lesekarten je Stufe
      o.karten = ['1', '2', '3', '4a', '4b'].map((s) => D.STUFEN_INFO[s].lesekartenListe.length);
      o.zeilen = [{}, { b: true }, { a: true }, { c: true }, { d: true }, { d: true, e: true }, { d: true, e: true, f: true }].map((t) => C.zeile(t));
      // Ergebniszeile: alle Kombinationen von a, c, d, e, f (und der Schriftformen): „Laute sicher“ / „Laute und Silben“ nur, wenn (a) gelang
      const zz = [];
      for (let m = 0; m < 32; m++) for (const form of [null, 'gross']) {
        const t = { a: !!(m & 1), c: !!(m & 2), d: !!(m & 4), e: !!(m & 8), f: !!(m & 16) };
        if (form) { t.aGross = true; t.aKlein = false; t.a = false; }
        zz.push([t, C.zeile(t), C.hinweise(t, { modus: 'zweit' })]);
      }
      o.zeileSchlecht = zz.filter(([t, z, h]) => (/Laute sicher|Laute und Silben|Laute sind sicher/.test(z) && !t.a) || (h.some((x) => /Großbuchstaben sind sicher/.test(x)) && /Laute sicher|Laute und Silben/.test(z))).map(([t, z]) => JSON.stringify(t) + ' ' + z);
      o.zeileLeer = zz.filter(([t, z]) => !z || z.length < 20).length;
      // Texte für Eltern ohne interne Bezeichnungen (Teile a bis f, Podest-Kennungen 4a/4b)
      const elterntexte = Object.values(C.ERGEBNIS).concat(Object.values(C.HINWEIS), T.ERKLAERUNG.punkte.map((p) => p.join(' ')), [C.startText({ check: { start: '5a', maxStart: '9', t: 1 }, sicher: {} })]);
      o.fachwort = elterntexte.filter((x) => /\(?Teile? [a-f]\b|Teile e und f|Stufe 4[ab]\b|Stufe 5[ab]\b|\b[abcdef]\)/.test(x));
      o.stufenNamen = ['1', '4a', '4b', '9'].map((id) => LT.leseTreppe.lesekarten.stufenName(id));
      o.sek = T.URTEILE.map((x) => x[2]).join('|');
      o.verz = D.SCHWELLEN.tandem.knopfVerzoegerungMs;
      return o;
    });
    add('Startstufen-Tabelle (4.4): alle 64 Kombinationen von (a) bis (f) stimmen mit einer unabhängigen Fassung überein', r.abw === 0, r.abw + ' Abweichungen');
    add('Coaching-Sätze: nur Sätze aus den Daten (4.8), wechselnd, der Satz „Laute, keine Namen“ ist enthalten', r.coach && r.coachLaute, JSON.stringify(r));
    add('Sätze: „Lies vor!“, „Womit fängt Mond / Lama / Oma an?“ und „Sag den Laut!“ sind aus aufgenommenen Teilen zusammensetzbar und stehen in speechTexts', r.ja.every(Boolean) && r.speech, JSON.stringify(r.ja));
    add('Lesekarten je Stufe: Stufe 1 und 2 vier Karten, Stufen 3 bis 4b zwölf Karten', JSON.stringify(r.karten) === '[4,4,12,12,12]', JSON.stringify(r.karten));
    add('Ergebniszeile: sieben verschiedene Texte für die Stufen des Checks, alle ohne Wertung des Kindes', new Set(r.zeilen).size >= 6 && r.zeilen.every((z) => z && !/schlecht|falsch|versag|durchgefallen|nicht bestanden|Fehler/i.test(z)), JSON.stringify(r.zeilen));
    add('Ergebniszeile: bei allen 64 Kombinationen (mit und ohne Großbuchstaben-Hinweis) steht „Laute sicher“ nur bei gelungenem (a); nie im Widerspruch zum Hinweis „Großbuchstaben sicher, Kleinbuchstaben noch nicht“', r.zeileSchlecht.length === 0 && r.zeileLeer === 0, JSON.stringify(r.zeileSchlecht.slice(0, 3)));
    add('Elterntexte ohne interne Bezeichnungen: keine „Teile a bis f“, keine Podest-Kennungen 4a/4b; Stufen heißen wie im Treppenbild („Stufe 4 (erster Teil)“)', r.fachwort.length === 0 && r.stufenNamen.join('|') === 'Stufe 1|Stufe 4 (erster Teil)|Stufe 4 (zweiter Teil)|Stufe 9', JSON.stringify([r.fachwort, r.stufenNamen]));
    add('Tandem: drei Knöpfe „gelesen“, „mit Hilfe“, „noch nicht“ und eine Sekunde Sperre in den Daten', r.sek === 'gelesen|mit Hilfe|noch nicht' && r.verz === 1000, r.sek + ' ' + r.verz);
    await page.context().close();
  });

  /* ======================= Tandem ======================= */
  if (only('tandem')) {
    await guard('Erklärseite', async () => {
      let page = await oeffne();
      await START(page, 3, { karte: true });
      await warteAuf(page, '.lt-start');
      const s0 = await sterne(page);
      await page.click('[data-lt=zweit]');
      await eltern(page);
      await warteAuf(page, '[data-lt=tandem-erklaerung]');
      const k = await page.evaluate(() => ({ text: document.querySelector('[data-lt=tandem-erklaerung]').textContent, los: document.querySelector('[data-lt=tandem-los]').offsetHeight, flag: !!(LT.progress.settings() || {}).lesenTandemErklaert }));
      add('„Zu zweit“ zeigt beim ersten Mal die Erklärseite für Erwachsene (drei Knöpfe, Sperre, Hilfe, Frust), noch nichts gemerkt', /gelesen/.test(k.text) && /mit Hilfe/.test(k.text) && /noch nicht/.test(k.text) && /Sekunde/.test(k.text) && /aufhören/.test(k.text) && k.los >= 60 && !k.flag, JSON.stringify(k));
      await page.click('[data-lt=zurueck]');
      await warteAuf(page, '.lt-start');
      const f1 = await page.evaluate(() => !!(LT.progress.settings() || {}).lesenTandemErklaert);
      await page.click('[data-lt=zweit]');
      await eltern(page);
      await warteAuf(page, '[data-lt=tandem-erklaerung]');
      add('„Zurück“ auf der Erklärseite führt zur Startkarte und merkt nichts: sie erscheint wieder', f1 === false, String(f1));
      await schnell(page);
      await page.click('[data-lt=tandem-los]');
      await warteAuf(page, '.lt-wrap[data-uebung=T]');
      const f2 = await page.evaluate(() => !!(LT.progress.settings() || {}).lesenTandemErklaert);
      add('Nach „Verstanden“ läuft das Tandem und die Erklärseite ist gemerkt (Einstellung mit Zeitstempel)', f2 === true && await page.evaluate(() => typeof LT.progress.profile.settingsT.lesenTandemErklaert === 'number'), '');
      await page.evaluate(() => LT.engine.stop());
      await page.context().close();
      page = await oeffne();
      await schnell(page);
      await START(page, 3, { modus: 'zweit' });
      await warteAuf(page, '[data-lt=tandem-erklaerung]');
      await page.click('[data-lt=tandem-los]');
      await warteAuf(page, '.lt-wrap[data-uebung=T]');
      await page.evaluate(() => LT.engine.stop());
      await START(page, 3, { modus: 'zweit' });
      await warteAuf(page, '.lt-wrap[data-uebung=T]');
      add('Beim zweiten Mal gibt es keine Erklärseite mehr, die erste Karte erscheint gleich', true, '');
      const s1 = await sterne(page);
      add('Erklärseite und Abbruch ohne Karten ändern Sterne und Runden nicht', s1.stars === s0.stars && s1.rounds === s0.rounds, JSON.stringify([s0, s1]));
      await page.context().close();
    });

    await guard('Sperre', async () => {
      const page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await page.evaluate(SPY);
      await START(page, 3, { modus: 'zweit' });
      await warteAuf(page, '.lt-wrap[data-uebung=T]');
      const t0 = Date.now();
      const a = await page.evaluate(() => ({
        n: document.querySelectorAll('[data-lt=urteil]').length, aus: [...document.querySelectorAll('[data-lt=urteil]')].every((b) => b.disabled),
        texte: [...document.querySelectorAll('[data-lt=urteil]')].map((b) => b.textContent.trim()).join('|'),
        klang: window.__klang, play: window.__play, text: document.querySelector('.lt-rutsche').textContent.trim(),
        coach: (document.querySelector('[data-lt=coach]') || {}).textContent, coachPx: parseFloat(getComputedStyle(document.querySelector('[data-lt=coach]')).fontSize),
      }));
      add('Tandem-Karte: Item groß in der Mitte, kein Ton vor dem Urteil, drei Knöpfe zunächst gesperrt, Coaching-Satz in kleiner Schrift', a.n === 3 && a.aus && /gelesen/.test(a.texte) && /mit Hilfe/.test(a.texte) && /noch nicht/.test(a.texte) && a.klang === 0 && a.play === 0 && a.text.length >= 2 && a.coach && a.coach.length > 10 && a.coachPx <= 16, JSON.stringify(a));
      await page.waitForTimeout(400);
      const vorher = await page.evaluate(() => { document.querySelector('[data-urteil=gelesen]').click(); document.querySelector('[data-urteil=nochNicht]').click(); return LT.leseTreppe.verlauf.ergebnisse.length; });
      add('Eine Sekunde Sperre: nach 0,4 s lässt sich nichts urteilen (auch kein erzwungener Klick)', vorher === 0 && await page.evaluate(() => [...document.querySelectorAll('[data-lt=urteil]')].every((b) => b.disabled)), String(vorher));
      await page.waitForFunction(() => [...document.querySelectorAll('[data-lt=urteil]')].every((b) => !b.disabled), null, { timeout: 4000 });
      const frei = Date.now() - t0;
      add('Nach einer Sekunde sind die Knöpfe frei (nicht früher als 0,9 s, nicht später als 2,5 s)', frei >= 900 && frei <= 2500, String(frei));
      const g = await page.evaluate(() => ({ h: [...document.querySelectorAll('[data-lt=urteil]')].map((b) => b.offsetHeight), w: [...document.querySelectorAll('[data-lt=urteil]')].map((b) => b.offsetWidth), unten: document.querySelector('.lt-urteile').getBoundingClientRect().bottom <= innerHeight + 1 }));
      add('Die drei Knöpfe sind mindestens 60 px hoch und im Bild', g.h.every((x) => x >= 60) && g.w.every((x) => x >= 60) && g.unten, JSON.stringify(g));
      await page.click('[data-urteil=gelesen]');
      await page.waitForFunction(() => LT.leseTreppe.verlauf.ergebnisse.length === 1);
      const r = await page.evaluate(() => ({ r: LT.leseTreppe.verlauf.ergebnisse[0], dev: window.__dev, said: window.__said.slice() }));
      add('Urteil „gelesen“ wird als Tandem-Ergebnis ohne Hilfe gebucht (H0, Fach richtig), keine Gerätestimme', r.r.tandem === true && r.r.urteil === 'gelesen' && r.r.hilfe === 0 && r.r.ohneHilfe === true && r.r.kasten === 'richtig' && r.dev === 0, JSON.stringify(r));
      await page.evaluate(() => LT.engine.stop());
      await page.context().close();
    });

    await guard('Wertung', async () => {
      const page = await oeffne();
      await page.evaluate(SPY);
      const s0 = await sterne(page);
      await tandemLauf(page, 3, (i) => (i === 0 ? 'mitHilfe' : i === 1 ? 'nochNicht' : 'gelesen'));
      const v = await verlauf(page);
      const R = v.ergebnisse;
      const { tag, tab: schr } = await tab(page);
      const l = await lesen(page);
      const z = ((((l.nachweis || {})['3'] || {})[tag]) || {})[schr] || {};
      const pr = R.filter((r) => r.pruef);
      const items = await page.evaluate(() => JSON.parse(JSON.stringify(LT.progress.items('lesetreppe'))));
      const s1 = await sterne(page);
      const plan = await page.evaluate(() => ({ anzahl: LT.leseTreppe.verlauf.plan.anzahl, akt: LT.leseTreppe.verlauf.plan.ausAktuellerStufe, auswahl: LT.leseTreppe.verlauf.plan.auswahlAufgaben }));
      add('Tandem Stufe 3: 15 Items, mindestens 12 aus der Stufe, keine Auswahlaufgaben; mit dem Zwilling mehr Karten', plan.anzahl === 15 && plan.akt >= 12 && plan.auswahl === 0 && R.length === 16, JSON.stringify([plan, R.length]));
      add('Wertung: „mit Hilfe“ = H2, Fach bleibt (keep), „noch nicht“ = H4, Fach 0; „gelesen“ = H0', R[0].hilfe === 2 && R[0].kasten === 'keep' && !R[0].ohneHilfe && R[1].hilfe === 4 && R[1].kasten === 'falsch' && R.slice(2).every((r) => r.hilfe === 0 || r.zwilling), JSON.stringify(R.slice(0, 3).map((r) => [r.key, r.hilfe, r.kasten])));
      const zw = R.slice(2, 5).find((r) => r.key === R[1].key);
      add('„noch nicht“: das Item kommt nach ein bis zwei anderen Karten wieder (Zwilling, zählt nicht zur Wertung)', !!zw && zw.pruef === false && R.indexOf(zw) - 1 <= 3, JSON.stringify(R.slice(0, 6).map((r) => [r.key, r.hilfe, !!r.zwilling])));
      const tnSoll = pr.length, tokSoll = pr.filter((r) => r.ohneHilfe).length;
      add('Buchung in profile.lesen: tn und tok der Stufe entsprechen den Urteilen (nur Prüfaufgaben, ohne Zwilling), s = 1 vollständige Sitzung', z.tn === tnSoll && z.tok === tokSoll && tnSoll >= 10 && z.s === 1 && z.n === 0, JSON.stringify([z, tnSoll, tokSoll]));
      const b = Object.values(z.b || {});
      add('Belege: die Urteile der Prüfkarten stehen als eine Sitzung im Fenster (n = tn, ok = tok, mit Buchstaben), „mit Hilfe“ und „noch nicht“ sind Fehler, der Zwilling zählt nicht', b.length === 1 && b[0].n === tnSoll && b[0].ok === tokSoll && tokSoll === tnSoll - 2 && Object.keys(b[0].g).length >= 4 && !z.w, JSON.stringify(b));
      add('Karteikasten: jedes Item der Sitzung steht im Kasten (auch nach „mit Hilfe“ und „noch nicht“), mit Zeitstempel', R.every((r) => items[r.key] && typeof items[r.key].b === 'number' && items[r.key].t > 0), JSON.stringify(R.slice(0, 2).map((r) => items[r.key])));
      add('Eine echte Tandem-Sitzung zählt als eine Runde (ein Stern) und feiert selbst: kein zweites Rundenende', s1.rounds === s0.rounds + 1 && s1.stars === s0.stars + 1 && !s1.rundenende, JSON.stringify([s0, s1]));
      add('Nur der Schreiber dieses Geräts wird gebucht (Zähler je Schreiber, 6.4)', Object.keys(((l.nachweis['3'] || {})[tag]) || {}).join() === schr, JSON.stringify(Object.keys(((l.nachweis['3'] || {})[tag]) || {})));
      await page.context().close();

      // alle „gelesen“
      const p2 = await oeffne();
      await tandemLauf(p2, 3, 'gelesen');
      const l2 = await lesen(p2);
      const t2 = await tab(p2);
      const z2 = (((l2.nachweis['3'] || {})[t2.tag]) || {})[t2.tab] || {};
      const e2 = await p2.evaluate(() => LT.leseTreppe.verlauf.ergebnisse.length);
      const b2 = Object.values(z2.b || {});
      add('Alle „gelesen“: 15 Items, tn = tok ≥ 12, ebenso viele Belege ohne Fehler, kein Zwilling', e2 === 15 && z2.tn === z2.tok && z2.tn >= 12 && b2.length === 1 && b2[0].n === z2.tn && b2[0].ok === z2.tn, JSON.stringify([e2, z2]));
      await p2.context().close();

      // zwei Sitzungen „zu zweit“ am selben Tag: dieselbe Aufstiegsregel wie allein
      const p3 = await oeffne();
      await p3.evaluate(() => { const l = LT.progress.lesen(); l.check = { t: 1, start: '2', maxStart: '2' }; LT.progress.lesenSetzen(l); LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await tandemLauf(p3, 2, 'gelesen');
      const nach1 = !!(await lesen(p3)).sicher['2'];
      await tandemLauf(p3, 2, 'gelesen');
      const nach2 = !!(await lesen(p3)).sicher['2'];
      add('Die Urteile zählen im selben Fenster wie beim Üben allein: nach einer Sitzung noch nicht, nach zwei Sitzungen „alles gelesen“ ist die Stufe geschafft', !nach1 && nach2, JSON.stringify([nach1, nach2, await belege(p3, '2')]));
      await p3.context().close();
    });

    await guard('Wertung mit fälligen Karten früherer Stufen', async () => {
      // Der Karteikasten enthält fällige Silben der Stufe 3; geübt wird Stufe 4b. Sie kommen als Auffrischkarten in die Runde, zählen aber nicht als Prüfaufgaben (4.7).
      const page = await oeffne();
      await page.evaluate(() => {
        const D = LT.lesenDaten, alt = Date.now() - 30 * 86400000;
        const mat4b = new Set([].concat.apply([], Object.keys(D.STUFEN_INFO['4b'].items).map((k) => D.STUFEN_INFO['4b'].items[k])));
        D.STUFEN_INFO['3'].items.silben.filter((k) => !mat4b.has(k)).slice(0, 8).forEach((k) => LT.progress.lesenKarte(k, 'falsch', alt));
      });
      const faellig = await page.evaluate(() => LT.leseTreppe.kern.faelligeKarten(LT.progress.items('lesetreppe'), Date.now(), 10).length);
      await page.evaluate(SPY);
      await tandemLauf(page, 5, (i) => (i % 5 === 1 ? 'mitHilfe' : 'gelesen'));
      const v = await verlauf(page);
      const R = v.ergebnisse;
      const { tag, tab: schr } = await tab(page);
      const l = await lesen(page);
      const z = ((((l.nachweis || {})['4b'] || {})[tag]) || {})[schr] || {};
      // Sollwerte unabhängig vom Plan und von r.pruef: nur Items aus dem Material der Stufe (D.STUFEN_INFO), ohne Zwilling
      const mat = await page.evaluate(() => { const D = LT.lesenDaten; return [].concat.apply([], Object.keys(D.STUFEN_INFO['4b'].items).map((k) => D.STUFEN_INFO['4b'].items[k])); });
      const eigene = R.filter((r) => !r.zwilling && mat.indexOf(r.key) >= 0);
      const fremde = R.filter((r) => !r.zwilling && mat.indexOf(r.key) < 0);
      add('Fällige Karten der Stufe 3 sind im Karteikasten, das Tandem auf 4b nimmt sie als Auffrischkarten auf (mindestens eine Auffrischkarte in der Runde)', faellig >= 3 && v.stufe === '4b' && fremde.length >= 1, JSON.stringify([faellig, v.stufe, fremde.map((r) => r.key)]));
      add('Auffrischkarten anderer Stufen sind keine Prüfaufgaben: kein `pruef` an ihrem Ergebnis', fremde.every((r) => r.pruef === false) && eigene.every((r) => r.pruef === true), JSON.stringify([fremde.map((r) => [r.key, r.pruef]), eigene.filter((r) => !r.pruef).map((r) => r.key)]));
      add('Buchung: tn und tok zählen nur Items aus dem Material der Stufe 4b (ohne Auffrischkarten und Zwillinge), unabhängig berechnet', z.tn === eigene.length && z.tok === eigene.filter((r) => r.ohneHilfe).length && z.tn >= 12, JSON.stringify([z, eigene.length, eigene.filter((r) => r.ohneHilfe).length]));
      await page.context().close();
    });

    await guard('Anweisung nie mit der Gerätestimme', async () => {
      // 🔊 und Flo sprechen die Anweisung („Lies vor!“): ohne Stimmpaket (voice.available() = false) und außerhalb des Testmodus-Sprechpfads darf speechSynthesis.speak nie laufen
      const page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await START(page, 3, { modus: 'zweit' });
      await warteAuf(page, '.lt-wrap[data-uebung=T]');
      const r = await page.evaluate(async () => {
        const o = { synth: !!window.speechSynthesis };
        const instr = LT.engine.current.instruction;
        o.instr = instr;
        let n = 0;
        const orig = window.speechSynthesis.speak.bind(window.speechSynthesis);
        window.speechSynthesis.speak = (u) => { if (u && String(u.text || '').trim()) n++; };
        const cfgTest = LT.config.test, avail = LT.voice.available;
        LT.config.test = false; LT.voice.available = () => false;
        const mode0 = LT.speech.mode;
        try {
          // Kontrolle: ein gewöhnlicher Aufruf (ohne nurAufnahme) erreicht die Gerätestimme, sonst beweist der Test nichts
          await LT.speech.say('Kontrolle', { force: true });
          o.kontrolle = n;
          n = 0;
          document.querySelector('.btn-round.replay').click();
          await new Promise((res) => setTimeout(res, 150));
          o.nachSpeaker = n;
          LT.speech.forced(() => LT.ui.onMascotTap());
          await new Promise((res) => setTimeout(res, 150));
          o.nachFlo = n;
        } finally {
          LT.config.test = cfgTest; LT.voice.available = avail; window.speechSynthesis.speak = orig; LT.speech.stop && LT.speech.stop();
        }
        return o;
      });
      add('🔊-Knopf und Antippen von Flo sprechen die Anweisung der Lese-Treppe nie mit der Gerätestimme (Stimmpaket fehlt): speechSynthesis.speak wird nicht aufgerufen', r.instr && r.nachSpeaker === 0 && r.nachFlo === 0 && (!r.synth || r.kontrolle >= 1), JSON.stringify(r));
      await page.evaluate(() => LT.engine.stop());
      await page.context().close();
    });

    await guard('Startstufe über dem Ausbau führt zur Übung auf 4b', async () => {
      for (const [teile, start] of [[{ a: true, d: true, e: true }, '5a'], [{ a: true, d: true, e: true, f: true }, '9']]) {
        const page = await oeffne();
        await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); LT.leseTreppe.ui.echteStufe = true; });
        await page.evaluate((t) => { LT.progress.lesenCheck(t, Date.now()); }, teile);
        const c0 = await page.evaluate(() => JSON.parse(JSON.stringify(LT.progress.lesen().check)));
        const st = await page.evaluate(() => LT.progress.lesenStufe(LT.leseTreppe.kern.GEBAUT_BIS));
        // Tandem: der echte Pfad P.lesenStufe → angezeigt
        await schnell(page);
        await START(page, 1, { modus: 'zweit' });
        const erg = await lauf(page, { hook: async (s2) => { if (s2.u === 'T') await urteil(page, 'gelesen'); } });
        const vT = await verlauf(page);
        let l = await lesen(page);
        const { tag } = await tab(page);
        const gebT = Object.keys(l.nachweis || {});
        add(`Start ${start}: berechnet ${st.berechnet}, angezeigt 4b; das Tandem übt auf 4b (Plan 4b, gebucht in nachweis['4b']), maxStart bleibt ${start}`, c0.start === start && st.berechnet === start && st.angezeigt === '4b' && vT.stufe === '4b' && gebT.join() === '4b' && !!l.nachweis['4b'][tag] && l.check.maxStart === start && l.check.start === start && erg.seen.length > 10, JSON.stringify([c0, st, vT.stufe, gebT, l.check]));
        // Allein: ebenfalls echter Pfad
        await START(page, 1, {});
        await lauf(page, { maxMs: 120000 });
        l = await lesen(page);
        const vA = await verlauf(page);
        add(`Start ${start}: auch die Sitzung allein übt auf 4b (Plan 4b, Buchung in nachweis['4b'], keine andere Stufe), maxStart bleibt ${start}`, vA.stufe === '4b' && Object.keys(l.nachweis).join() === '4b' && l.check.maxStart === start && l.check.start === start, JSON.stringify([vA.stufe, Object.keys(l.nachweis), l.check]));
        await page.context().close();
      }
    });

    await guard('Hilfe nach „noch nicht“', async () => {
      const page = await oeffne();
      await page.evaluate(SPY);
      await schnell(page);
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await START(page, 3, { modus: 'zweit' });
      let h = null;
      await lauf(page, {
        hook: async (st, seen) => {
          if (st.u !== 'T') return;
          const i = seen.filter((s) => s.u === 'T').length - 1;
          if (i === 0) {
            await page.evaluate(() => { LT.leseTreppe.ui.hilfeLog.length = 0; LT.leseTreppe.ui.klaenge.length = 0; window.__sagt0 = LT.leseTreppe.ui.gesagt.length; });
            await urteil(page, 'nochNicht');
            await page.waitForFunction(() => LT.leseTreppe.verlauf.ergebnisse.length >= 1, null, { timeout: 8000 });
            h = await page.evaluate(() => { const key = LT.leseTreppe.verlauf.ergebnisse[0].key; const ged = ['g', 't'].find((a) => LT.laut.text(key, a)); return { log: LT.leseTreppe.ui.hilfeLog.slice(), arten: LT.leseTreppe.ui.klaenge.map((k) => k.art), key: LT.leseTreppe.ui.klaenge.map((k) => k.key), gesagt: LT.leseTreppe.ui.gesagt.slice(window.__sagt0), erwartet: (ged ? [ged] : []).concat(LT.laut.text(key, 'n') ? ['n'] : []), erwH: (ged ? ['H3'] : []).concat(['H4']) }; });
          } else if (i === 1) {
            await page.evaluate(() => { LT.leseTreppe.ui.klaenge.length = 0; });
            await urteil(page, 'mitHilfe');
            await page.waitForTimeout(150);
            h.nachMit = await page.evaluate(() => LT.leseTreppe.ui.klaenge.length);
          } else if (i === 2) {
            await page.evaluate(() => { LT.leseTreppe.ui.klaenge.length = 0; });
            await urteil(page, 'gelesen');
            await page.waitForTimeout(150);
            h.nachGelesen = await page.evaluate(() => LT.leseTreppe.ui.klaenge.length);
            return 'stop';
          } else await urteil(page, 'gelesen');
        },
      });
      add('„noch nicht“: Flo spielt H3 (gedehnt, wenn es den Clip gibt) und H4 (normal) und sagt „Sag es auch!“; die Hilfe-Stufen stehen im Log', h && h.log.join() === h.erwH.join() && h.arten.join() === h.erwartet.join() && h.arten.length >= 1 && h.key.every((k) => k === h.key[0]) && h.gesagt.indexOf('Sag es auch!') >= 0, JSON.stringify(h));
      add('„mit Hilfe“ und „gelesen“ spielen keinen Ton (Flo zeigt nichts vor)', h && h.nachMit === 0 && h.nachGelesen === 0, JSON.stringify(h));
      await page.context().close();
    });

    for (const schrift of ['gross', 'auto']) await guard('Stufe 1 ' + schrift, async () => {
      const gross = schrift === 'gross';
      const tag = (gross ? 'Nur Großbuchstaben: ' : 'Schrift automatisch: ');
      const page = await oeffne(undefined, undefined, schrift);
      // ein früher gespeichertes Lerntempo wird nicht mehr beachtet: M und A von Anfang an
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); LT.progress.setSetting('lesenTempo', 'langsam'); });
      await schnell(page);
      await START(page, 1, { modus: 'zweit' });
      const zeigt = [], klein = [];
      await lauf(page, {
        hook: async (st) => {
          if (st.u !== 'T') return;
          zeigt.push(await page.evaluate(() => document.querySelector('.lt-rutsche .lt-bst').textContent));
          if (gross) klein.push(...(await page.evaluate(KLEIN_IM_DOM)));
          await urteil(page, 'gelesen');
        },
      });
      const gr = zeigt.map((t) => t.toLowerCase());
      const ohneDoppel = gr.every((t, i) => i === 0 || t !== gr[i - 1]);
      const v = await verlauf(page);
      if (gross) {
        add(tag + 'Stufe 1: 15 Karten, jedes Graphem der Sitzung nur in der Großform (nie ein Kleinbuchstabe, auch nicht in den Beschriftungen), nie dasselbe Graphem zweimal hintereinander', zeigt.length === 15 && [...new Set(gr)].sort().join() === 'a,m' && zeigt.every((t) => t === t.toUpperCase()) && klein.length === 0 && ohneDoppel, zeigt.join(' ') + ' ' + klein.slice(0, 2).join(' | '));
        add(tag + 'Stufe 1: die Großform wandert in den Karteikasten (sg), sk bleibt leer, nur nach „gelesen“', await page.evaluate(() => { const it = LT.progress.items('lesetreppe'); return Object.keys(it).some((k) => it[k].sg) && !Object.keys(it).some((k) => it[k].sk); }), JSON.stringify(v.ergebnisse.length));
      } else {
        add(tag + 'Stufe 1: 15 Karten, jedes Graphem der Sitzung (höchstens zwei neue, 4.3) groß und klein, nie dasselbe Graphem zweimal hintereinander', zeigt.length === 15 && new Set(gr).size >= 2 && [...new Set(gr)].every((g) => zeigt.indexOf(g) >= 0 && zeigt.indexOf(g.toUpperCase()) >= 0) && ohneDoppel, zeigt.join(' '));
        add(tag + 'Stufe 1: die Schriftform wandert in den Karteikasten (sg und sk), nur nach „gelesen“', await page.evaluate(() => { const it = LT.progress.items('lesetreppe'); return Object.keys(it).some((k) => it[k].sg) && Object.keys(it).some((k) => it[k].sk); }), JSON.stringify(v.ergebnisse.length));
      }
      await page.context().close();
    });

    await guard('Abbruch und Tagesgrenze', async () => {
      let page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await schnell(page);
      await START(page, 3, { modus: 'zweit' });
      let n = 0;
      await lauf(page, { hook: async (st) => { if (st.u !== 'T') return; if (n === 3) return 'stop'; n++; await urteil(page, 'gelesen'); } });
      await page.evaluate(() => LT.engine.stop());
      await page.waitForTimeout(200);
      let l = await lesen(page);
      const t = await tab(page);
      const z3 = (((l.nachweis['3'] || {})[t.tag]) || {})[t.tab] || {};
      const b3 = await belege(page, '3');
      add('Abbruch nach drei Karten: keine Sitzung gebucht (keine Tagessitzung verbraucht), die drei Urteile bleiben als Belege erhalten', !z3.tn && !z3.s && !((l.tage || {})[t.tag]) && b3.length === 1 && b3[0][0] === 3 && b3[0][1] === 3, JSON.stringify([l.nachweis, b3]));
      await page.context().close();
      page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await schnell(page);
      await START(page, 3, { modus: 'zweit' });
      n = 0;
      await lauf(page, { hook: async (st) => { if (st.u !== 'T') return; if (n === 8) return 'stop'; n++; await urteil(page, 'gelesen'); } });
      await page.evaluate(() => LT.engine.stop());
      await page.waitForFunction(() => { const l = LT.progress.lesen(); return Object.keys(l.nachweis || {}).length > 0; }, null, { timeout: 4000 }).catch(() => {});
      l = await lesen(page);
      const t2 = await tab(page);
      const z = (((l.nachweis['3'] || {})[t2.tag]) || {})[t2.tab] || {};
      const b8 = await belege(page, '3');
      add('Abbruch nach acht Karten bucht die Urteile, aber nie als vollständige Sitzung (s = 0), ohne sie doppelt zu zählen', z.tn >= 6 && z.s === 0 && b8.length === 1 && b8[0][0] === z.tn, JSON.stringify([z, b8]));
      await page.context().close();
      // „noch nicht“ und sofort geschlossen (noch während Flo vorspricht): der Fehler ist schon gespeichert
      page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await schnell(page);
      await START(page, 3, { modus: 'zweit' });
      await warteAuf(page, '.lt-wrap[data-uebung=T]');
      await urteil(page, 'nochNicht');
      await page.evaluate(() => LT.engine.stop());
      const bf = await belege(page, '3');
      add('„noch nicht“ steht sofort im Speicher, auch wenn die App gleich danach geschlossen wird', bf.length === 1 && bf[0][0] === 1 && bf[0][1] === 0, JSON.stringify(bf));
      await page.context().close();
      page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); const l = LT.progress.lesen(); const tag = LT.util.today(); l.tage[tag] = {}; l.tage[tag][LT.progress.tabId()] = 2; LT.progress.lesenSetzen(l); });
      const s0 = await sterne(page);
      await START(page, 3, { modus: 'zweit', grenze: true });
      await warteAuf(page, '[data-lt=pause][data-art=heute]');
      const keine = await page.evaluate(() => !document.querySelector('.lt-wrap[data-uebung]'));
      await page.click('[data-lt=pause-weiter]');
      await warteEnde(page);
      const s1 = await sterne(page);
      add('Tagesgrenze (zwei Sitzungen): „Das reicht für heute.“ statt Tandem, keine Runde, keine Sterne', keine && s1.stars === s0.stars && s1.rounds === s0.rounds, JSON.stringify([s0, s1]));
      await page.context().close();
    });

    await guard('ohne freigegebene Aufnahmen', async () => {
      const page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await page.evaluate(SPY);
      await schnell(page);
      await page.evaluate(() => { LT.leseTreppe.ui.strictAudio = true; });
      await START(page, 3, { modus: 'zweit' });
      await lauf(page, { hook: async (st) => { if (st.u === 'T') await urteil(page, 'nochNicht'); } });
      const r = await page.evaluate(() => ({ n: LT.leseTreppe.verlauf.ergebnisse.length, play: window.__play, dev: window.__dev, hinweis: !!document.querySelector('[data-lt=ton-hinweis]') }));
      add('Das Tandem braucht keine freigegebenen Aufnahmen: es läuft stumm, auch bei „noch nicht“ (kein Clip, keine Gerätestimme, kein Hinweis „Noch kein Ton“)', r.n >= 15 && r.play === 0 && r.dev === 0 && !r.hinweis, JSON.stringify(r));
      await page.context().close();
    });
  }

  /* ======================= Lese-Check ======================= */
  if (only('check')) {
    await guard('Karten des Checks', async () => {
      const page = await oeffne();
      await START(page, 3, { karte: true });
      await warteAuf(page, '.lt-start');
      const k = await page.evaluate(() => ({ check: document.querySelector('[data-lt=check]').offsetHeight, karten: document.querySelector('[data-lt=karten]').offsetHeight, hinweis: !!document.querySelector('[data-lt=check-hinweis]') }));
      add('Startkarte: zweite Zeile „Lese-Check“ und „Lesekarten“ (mindestens 60 px), Hinweis auf den Check, solange keiner gemacht ist', k.check >= 60 && k.karten >= 60 && k.hinweis, JSON.stringify(k));
      const s0 = await sterne(page);
      await page.click('[data-lt=check]');
      await warteAuf(page, '[data-lt=check-wahl]');
      const w = await page.evaluate(() => ({ text: document.querySelector('[data-lt=check-wahl]').textContent, n: ['check-zweit', 'check-allein', 'zurueck'].map((x) => !!document.querySelector('[data-lt=' + x + ']')) }));
      add('„Lese-Check“ fragt die Erwachsenen: zu zweit (empfohlen), allein, zurück; Text ohne Wertung und mit „nie senken“', w.n.every(Boolean) && /kein Bestehen/.test(w.text) && /nie senken/.test(w.text), JSON.stringify(w));
      await page.click('[data-lt=zurueck]');
      await warteAuf(page, '.lt-start');
      // „zu zweit“ fragt nach dem Elternpasswort; Abbrechen führt zur Startkarte zurück
      await page.click('[data-lt=check]');
      await page.click('[data-lt=check-zweit]');
      await warteAuf(page, '.overlay.gate .gate-input');
      const zu = await page.evaluate(() => !!document.querySelector('.lt-wrap[data-uebung], [data-lt=tandem-erklaerung]'));
      await page.click('.overlay.gate .gate-close');
      await warteAuf(page, '.lt-start');
      add('Lese-Check „zu zweit“ liegt hinter der Elternschranke; ohne Passwort gibt es keine Karte und kein Urteil', !zu, String(zu));
      // auch „allein“ hebt die Startstufe an: ohne Passwort keine Aufgabe (ohne Aufnahmen kommt stattdessen der Ton-Hinweis, ebenfalls ohne Aufgabe)
      await page.click('[data-lt=check]');
      await page.click('[data-lt=check-allein]');
      await page.waitForSelector('.overlay.gate .gate-input, .lt-wrap[data-uebung], [data-lt=ton-hinweis]', { timeout: 8000 });
      const al = await page.evaluate(() => ({ schranke: !!document.querySelector('.overlay.gate .gate-input'), aufgabe: !!document.querySelector('.lt-wrap[data-uebung]'), ton: !!document.querySelector('[data-lt=ton-hinweis]') }));
      if (al.schranke) { await page.click('.overlay.gate .gate-close'); await warteAuf(page, '.lt-start'); }
      add('Lese-Check „allein“ liegt hinter der Elternschranke (er hebt die Startstufe an)', al.schranke && !al.aufgabe, JSON.stringify(al));
      const l = await lesen(page);
      await page.evaluate(() => LT.engine.stop());
      const s1 = await sterne(page);
      add('„Zurück“ aus der Wahl führt zur Startkarte und speichert nichts (kein Check, keine Sterne, keine Runde)', !l.check && s1.stars === s0.stars && s1.rounds === s0.rounds && !s1.rundenende, JSON.stringify([l.check, s0, s1]));
      await page.context().close();
    });

    for (const schrift of ['gross', 'auto']) await guard('Check zu zweit, alles gelungen ' + schrift, async () => {
      const gross = schrift === 'gross';
      const tag = gross ? 'Nur Großbuchstaben: ' : 'Schrift automatisch: ';
      const page = await oeffne(undefined, undefined, schrift);
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await page.evaluate(SPY);
      const s0 = await sterne(page);
      const klein = [], zeigt = [];
      const erg = await checkLauf(page, 'zweit', gross ? { kleinSammeln: klein, zeigt } : { zeigt });
      const v = await verlauf(page);
      const l = await lesen(page);
      const info = await page.evaluate(() => ({ st: LT.leseTreppe.kern.stufeAngezeigt(LT.progress.lesen(), LT.leseTreppe.kern.GEBAUT_BIS), zeile: LT.leseTreppe.check.zeile(LT.leseTreppe.verlauf.teile), start: LT.leseTreppe.check.startText(LT.progress.lesen()) }));
      const s1 = await sterne(page);
      const nT = erg.seen.filter((s) => s.u === 'T').length;
      add(tag + 'Zu zweit, alles gelungen: acht Buchstaben, drei Anlaute, drei Hör-Silben, drei Silben, drei Wörter, zwei Sätze', v.teile.a && v.teile.b && v.teile.c && v.teile.d && v.teile.e && v.teile.f && nT === 8 + 3 + 3 + 2, JSON.stringify([v.teile, nT]));
      add(tag + 'Startstufe 9 aus dem Check (Tabelle), check.start = maxStart = 9, check.t gesetzt', l.check && l.check.start === '9' && l.check.maxStart === '9' && l.check.t > 0, JSON.stringify(l.check));
      add(tag + 'Startstufe über dem Ausbau: berechnet 9, angezeigt (geübt) 4b, maxStart bleibt gespeichert', info.st.berechnet === '9' && info.st.angezeigt === '4b' && info.st.ueberGebaut === true, JSON.stringify(info.st));
      add(tag + 'Elterntext: „Lese-Check: Stufe 9 …“ mit Hinweis auf den nächsten Ausbau und „bis dahin übt Ihr Kind auf Stufe 4“', /Lese-Check: Stufe 9/.test(info.start) && /nächsten Ausbau/.test(info.start) && /Stufe 4/.test(info.start), info.start);
      if (gross) {
        add(tag + 'Check: Teil (a) sind acht GROSSBUCHSTABEN (S N I E M A L O), es gibt kein Kriterium „Kleinbuchstaben“; `klein` bleibt leer; in allen Teilen (Buchstaben, Anlaute, Silben, Wörter, Sätze) steht nie ein Kleinbuchstabe',
          !l.klein && v.teile.aGross === true && v.teile.a === true && !('aKlein' in v.teile) && klein.length === 0, JSON.stringify([l.klein, v.teile, klein.slice(0, 3)]));
        const buchst = erg.seen.filter((s) => s.u === 'T').length;
        add(tag + 'Check: Ergebniszeile und Hinweise nennen keine Kleinbuchstaben', await page.evaluate(() => { const C = LT.leseTreppe.check, t = LT.leseTreppe.verlauf.teile; return !/Kleinbuchstaben/.test(C.zeile(t) + ' ' + C.hinweise(t, { modus: 'zweit' }).join(' ')); }) && buchst >= 8, String(buchst));
      } else add(tag + 'Kleinbuchstaben im Check alle richtig: `klein` ist gesetzt (4.3 Kriterium 1)', l.klein > 0 && v.teile.aKlein === true, String(l.klein));
      // Belege: nur die Urteile zu Karten der Stufe, auf der das Kind vor dem Check stand (hier Stufe 1: M A L O unter den acht Buchstaben)
      const sollB = zeigt.slice(0, 8).filter((t) => 'malo'.indexOf(t.trim().toLowerCase()) >= 0).length;
      const bc = await belege(page, '1');
      add(tag + 'Die Urteile zu Karten der aktuellen Stufe sind Belege (eine Sitzung, mit Buchstaben), die übrigen nicht', Object.keys(l.nachweis || {}).join() === '1' && sollB >= 2 && bc.length === 1 && bc[0][0] === sollB && bc[0][1] === sollB, JSON.stringify([zeigt.slice(0, 8), bc, Object.keys(l.nachweis || {})]));
      add(tag + 'Der Check bucht keine Sitzung, keine Tageszähler, keinen Karteikasten und keine Sterne', !Object.keys(l.tage || {}).length && !Object.keys(await page.evaluate(() => LT.progress.items('lesetreppe') || {})).length && s1.stars === s0.stars && s1.rounds === s0.rounds && !s1.rundenende, JSON.stringify([l.nachweis, l.tage, s0, s1]));
      add(tag + 'Keine Gerätestimme im Check', await page.evaluate(() => window.__dev === 0), '');
      await page.context().close();
    });

    await guard('Check zu zweit, Abbruchregel', async () => {
      // (d) scheitert beim ersten Item: kein (e), kein (f), eine leichte Aufgabe; Startstufe 2 (c gelang)
      let page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      let erg = await checkLauf(page, 'zweit', { tandem: (i) => (i < 8 ? 'gelesen' : 'nochNicht') });
      let v = await verlauf(page);
      let l = await lesen(page);
      const nT = erg.seen.filter((s) => s.u === 'T').length;
      const nU2 = erg.seen.filter((s) => s.u === 'U2').length;
      add('Abbruchregel: misslingt (d) beim ersten Silben-Item, endet der Check dort: neun Karten im Tandem (acht Buchstaben, eine Silbe), keine Wörter, keine Sätze', v.teile.d === false && v.teile.e === undefined && v.teile.f === undefined && nT === 9, JSON.stringify([v.teile, nT]));
      add('Abbruchregel: danach folgt eine leichte Aufgabe (Laut-Suche), und der Check wird trotzdem gespeichert (Startstufe 2, weil (c) gelang)', nU2 === 1 && l.check && l.check.start === '2' && l.check.maxStart === '2', JSON.stringify([nU2, l.check]));
      const ergebnis = await page.evaluate(() => LT.leseTreppe.check.hinweise(LT.leseTreppe.verlauf.teile, { modus: 'zweit' }));
      add('Hinweis im Ergebnis: „der Check endet, sobald das Lesen noch nicht klappt. Das ist in Ordnung“', ergebnis.some((t) => /in Ordnung/.test(t)), JSON.stringify(ergebnis));
      await page.context().close();

      // „mit Hilfe“ zählt nicht als fehlerfrei; (e) scheitert: Startstufe 3, (f) entfällt
      page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      erg = await checkLauf(page, 'zweit', { tandem: (i) => (i === 11 ? 'mitHilfe' : 'gelesen') });
      v = await verlauf(page);
      l = await lesen(page);
      add('„mit Hilfe“ gilt im Check nicht als fehlerfrei: (e) misslingt beim ersten Wort, Startstufe 3, kein (f)', v.teile.d === true && v.teile.e === false && v.teile.f === undefined && l.check.start === '3', JSON.stringify([v.teile, l.check]));
      await page.context().close();

      // alles misslingt: Startstufe 1. Schrift „automatisch“: (a) kleine und große Buchstaben getrennt vermerkt; „nur Großbuchstaben“: ein Fehler macht (a) nicht fehlerfrei, kein Kriterium „klein“
      for (const schrift of ['auto', 'gross']) {
        page = await oeffne(undefined, undefined, schrift);
        await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
        erg = await checkLauf(page, 'zweit', { tandem: (i) => (i < 8 ? (i % 2 === 0 ? 'gelesen' : 'nochNicht') : 'nochNicht') });
        v = await verlauf(page);
        l = await lesen(page);
        const hinw = await page.evaluate(() => LT.leseTreppe.check.hinweise(LT.leseTreppe.verlauf.teile, { modus: 'zweit' }));
        if (schrift === 'auto') add('Schrift automatisch: nur die Großbuchstaben gelungen: (a) nicht fehlerfrei, `klein` bleibt leer, Hinweis „Großbuchstaben sicher, Kleinbuchstaben noch nicht“', v.teile.a === false && v.teile.aGross === true && v.teile.aKlein === false && !l.klein && hinw.some((t) => /Großbuchstaben sind sicher/.test(t)), JSON.stringify([v.teile, hinw]));
        else add('Nur Großbuchstaben: ein Fehler unter den acht Buchstaben: (a) nicht fehlerfrei, kein Kriterium „Kleinbuchstaben“, `klein` bleibt leer, kein Hinweis auf Kleinbuchstaben', v.teile.a === false && v.teile.aGross === false && !('aKlein' in v.teile) && !l.klein && !hinw.some((t) => /Kleinbuchstaben/.test(t)), JSON.stringify([v.teile, hinw]));
        add((schrift === 'auto' ? 'Schrift automatisch: ' : 'Nur Großbuchstaben: ') + 'Auch ohne gelungenes (a) und (d) gilt die Tabelle: (c) gelungen ergibt Startstufe 2', v.teile.c === true && v.teile.d === false && l.check.start === '2', JSON.stringify([v.teile, l.check]));
        await page.context().close();
      }
    });

    await guard('nie Rückstufung', async () => {
      const page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await checkLauf(page, 'zweit');
      let l = await lesen(page);
      const st1 = await page.evaluate(() => LT.progress.lesenStufe(LT.leseTreppe.kern.GEBAUT_BIS));
      add('Erster Check (alles gelungen): maxStart 9', l.check.maxStart === '9', JSON.stringify(l.check));
      await page.evaluate(() => LT.engine.stop()).catch(() => {});
      await checkLauf(page, 'zweit', { tandem: () => 'nochNicht' });
      l = await lesen(page);
      const st2 = await page.evaluate(() => LT.progress.lesenStufe(LT.leseTreppe.kern.GEBAUT_BIS));
      const text = await page.evaluate(() => LT.leseTreppe.check.startText(LT.progress.lesen()));
      add('Zweiter, schlechterer Check: check.start sinkt auf 2 oder 1, maxStart bleibt 9, die berechnete Stufe sinkt nie', (l.check.start === '1' || l.check.start === '2') && l.check.maxStart === '9' && st2.berechnet === st1.berechnet && st2.angezeigt === st1.angezeigt, JSON.stringify([l.check, st1, st2]));
      add('Der Elterntext nennt die höhere frühere Startstufe („sinkt nie“)', /sinkt nie/.test(text) && /Stufe 9/.test(text), text);
      // Eigenschaft über alle 64 Kombinationen im Kern: maxStart wächst nur, die berechnete Stufe sinkt nie
      const prop = await page.evaluate(() => {
        const K = LT.leseTreppe.kern; let schlecht = 0, n = 0;
        const folge = [];
        for (let m = 0; m < 64; m++) { const t = {}; 'abcdef'.split('').forEach((k, i) => { t[k] = !!(m & (1 << i)); }); folge.push(t); }
        for (let zug = 0; zug < 200; zug++) {
          let lesen = K.leerLesen();
          let vorher = K.stufeBerechnet(lesen), mx = null;
          for (let i = 0; i < 6; i++) {
            const t = folge[(zug * 7 + i * 13 + zug * i) % 64];
            lesen = K.checkAnwenden(lesen, t, 1000 + i);
            const nach = K.stufeBerechnet(lesen);
            n++;
            if (K.stufeIndex(nach) < K.stufeIndex(vorher)) schlecht++;
            if (mx && K.stufeIndex(lesen.check.maxStart) < K.stufeIndex(mx)) schlecht++;
            vorher = nach; mx = lesen.check.maxStart;
          }
        }
        return { schlecht, n };
      });
      add('Eigenschaft: bei 1 200 aufeinanderfolgenden Checks (200 Folgen à 6, beliebige Ausgänge) sinkt weder maxStart noch die berechnete Stufe', prop.schlecht === 0, JSON.stringify(prop));
      await page.context().close();
    });

    await guard('Check allein', async () => {
      let page = await oeffne();
      await page.evaluate(SPY);
      const erg = await checkLauf(page, 'allein');
      const v = await verlauf(page);
      const l = await lesen(page);
      const nT = erg.seen.filter((s) => s.u === 'T').length;
      const wo = await page.evaluate(() => (LT.leseTreppe.ui.aktuell || {}).uebung);
      const hinw = await page.evaluate(() => LT.leseTreppe.check.hinweise(LT.leseTreppe.verlauf.teile, { modus: 'allein' }));
      const u2 = erg.seen.filter((s) => s.u === 'U2').length, u4 = erg.seen.filter((s) => s.u === 'U4').length, u5 = erg.seen.filter((s) => s.u === 'U5').length;
      add('Allein: (a) als Laut-Suche (8 Aufgaben), (b) als Anlaut-Frage, (c) als Hör-Rutsche (3), (d) als Lese-Probe (3), kein Tandem-Urteil', u2 === 8 && u4 === 3 && u5 === 3 && nT === 0 && erg.seen.filter((s) => s.u === 'CB').length === 3, JSON.stringify([u2, u4, u5, nT]));
      add('Allein endet der Check nach (d): (e) und (f) fehlen, Startstufe 3, Hinweis „Wörter und Sätze gibt es im Check zu zweit“', v.teile.d === true && v.teile.e === undefined && v.teile.f === undefined && l.check.start === '3' && hinw.some((t) => /Wörter und Sätze gibt es im Check zu zweit/.test(t)) && !hinw.some((t) => /Teile e und f/.test(t)), JSON.stringify([v.teile, l.check, hinw]));
      add('Allein: kein Hilfe-Knopf in den Aufgaben des Checks (es wird nur gemessen, nicht geholfen)', erg.hilfe.length >= 17 && erg.hilfe.every((x) => x === false), JSON.stringify(erg.hilfe));
      add('Allein: Töne nur über LT.laut (mehr als zehn Clip-Versuche), keine Gerätestimme', await page.evaluate(() => window.__klang > 10 && window.__dev === 0), '');
      void wo;
      await page.context().close();

      // allein: (d) falsch → Abbruch, Startstufe 2 (c gelang)
      page = await oeffne();
      await checkLauf(page, 'allein', { u5Falsch: true });
      const v2 = await verlauf(page);
      const l2 = await lesen(page);
      add('Allein: eine falsche Wahl in der Lese-Probe (d) beendet den Check, Startstufe 2 (der Hör-Teil (c) gelang)', v2.teile.c === true && v2.teile.d === false && l2.check.start === '2', JSON.stringify([v2.teile, l2.check]));
      await page.context().close();

      // allein ohne freigegebene Aufnahmen: Hinweis, nichts gespeichert
      page = await oeffne();
      await page.evaluate(() => { LT.leseTreppe.ui.strictAudio = true; });
      // der Ton-Hinweis kommt vor der Elternschranke (START würde auf die Schranke warten)
      await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('lesetreppe', 3, { modus: 'check', checkModus: 'allein' }); });
      await warteAuf(page, '[data-lt=ton-hinweis]');
      await page.click('[data-lt=zurueck]');
      await warteAuf(page, '.lt-wrap');
      const l3 = await lesen(page);
      add('Allein ohne freigegebene Aufnahmen: Hinweis „Noch kein Ton freigegeben“, der Check läuft nicht und speichert nichts', !l3.check, JSON.stringify(l3.check));
      await page.evaluate(() => LT.engine.stop());
      await page.context().close();
    });

    await guard('Check: fehlende Clips zählen nicht als Fehler', async () => {
      // Die Eltern haben „Sssiii.“ / `s:si` (Teil c) und `s:li` (Teil d; seit der Nachprüfung liest (d) andere Silben als (c)) abgelehnt: der Teil entfällt und ist „nicht geprüft“, die Startstufe sinkt nicht, es gibt keinen Abbruch-Hinweis
      const sperre = (page, re) => page.evaluate((src) => { const t = LT.laut.text.bind(LT.laut); const r = new RegExp(src); LT.laut.text = (k, a) => (r.test(k + '|' + a) ? null : t(k, a)); }, re);
      let page = await oeffne();
      await sperre(page, '^s:(si|li)\\|');
      let erg = await checkLauf(page, 'allein');
      // manchmal zieht der Zufall „si“/„li“ als Ablenker in alle Aufgaben von (d): dann fehlt (d) ganz und es gibt nichts zu prüfen → neuer Lauf
      for (let n = 0; n < 4 && !erg.seen.some((s) => s.u === 'U5'); n++) {
        await page.context().close();
        page = await oeffne();
        await sperre(page, '^s:(si|li)\\|');
        erg = await checkLauf(page, 'allein');
      }
      const v = await verlauf(page);
      const l = await lesen(page);
      const hinw = await page.evaluate(() => LT.leseTreppe.check.hinweise(LT.leseTreppe.verlauf.teile, { modus: 'allein' }));
      const u4 = erg.seen.filter((s) => s.u === 'U4').length, u5 = erg.seen.filter((s) => s.u === 'U5').length;
      add('Allein, Clips „si“ und „li“ nicht freigegeben: Hör-Rutsche entfällt für „si“, Lese-Probe für „li“ (2 statt 3; eine weitere, wenn ihr „si“ oder „li“ als Ablenker gezogen wird), das Kind besteht, Startstufe 3, kein Fehler, Hinweis „Ein Teil des Checks fehlt“, kein Abbruch-Hinweis', u4 === 2 && u5 >= 1 && u5 <= 2 && v.teile.c === true && v.teile.d === true && l.check.start === '3' && v.teile.offen && v.teile.offen.indexOf('c') >= 0 && v.teile.offen.indexOf('d') >= 0 && hinw.some((t) => /Ein Teil des Checks fehlt/.test(t)) && !hinw.some((t) => /in Ordnung/.test(t)), JSON.stringify([u4, u5, v.teile, l.check, hinw]));
      await page.context().close();
      // Zu zweit, alle Clips der Silben gesperrt (außer den Vorprüfungen): (c) nicht prüfbar, (d) bis (f) laufen im Tandem
      page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await sperre(page, '^s:(lo|si|mo|la|mi)\\|');
      await checkLauf(page, 'zweit');
      const v2 = await verlauf(page);
      const l2 = await lesen(page);
      add('Zu zweit, Silben-Clips fehlen: (c) wird, soweit möglich, geprüft; (d) bis (f) laufen im Tandem und zählen; die Startstufe sinkt nicht (9)', v2.teile.d === true && v2.teile.e === true && v2.teile.f === true && v2.teile.c !== false && l2.check.start === '9', JSON.stringify([v2.teile, l2.check]));
      await page.context().close();
      // Zu zweit ganz ohne freigegebenen Ton: Hör-Teile (b), (c) nicht geprüft, Hinweis, keine falsche Aussage „Laute sicher“ durch (c)
      page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); LT.leseTreppe.ui.strictAudio = true; });
      await checkLauf(page, 'zweit', { tandem: (i) => (i < 8 ? 'gelesen' : 'nochNicht') });
      const v3 = await verlauf(page);
      const h3 = await page.evaluate(() => LT.leseTreppe.check.hinweise(LT.leseTreppe.verlauf.teile, { modus: 'zweit' }));
      add('Zu zweit ohne freigegebenen Ton: (b) und (c) bleiben ungeprüft (nicht „falsch“), Hinweis „Ein Teil des Checks fehlt“, nichts von „Anlaute fallen schwer“', v3.teile.b === undefined && v3.teile.c === undefined && v3.teile.offen && v3.teile.offen.indexOf('b') >= 0 && v3.teile.offen.indexOf('c') >= 0 && h3.some((t) => /Ein Teil des Checks fehlt/.test(t)) && !h3.some((t) => /Anlaute heraushören/.test(t)), JSON.stringify([v3.teile, h3]));
      await page.context().close();
    });

    await guard('Check: Abbruch speichert nichts', async () => {
      const page = await oeffne();
      await page.evaluate(() => { LT.progress.setSetting('lesenTandemErklaert', Date.now()); });
      await schnell(page);
      await START(page, 3, { modus: 'check', checkModus: 'zweit' });
      let n = 0;
      await lauf(page, { hook: async (st) => { if (st.u !== 'T') return; if (n === 5) return 'stop'; n++; await urteil(page, 'gelesen'); } });
      await page.evaluate(() => LT.engine.stop());
      await page.waitForTimeout(200);
      const l = await lesen(page);
      const b = await belege(page, '1');
      add('Abbruch mitten im Check: kein check, kein klein, keine Sitzung; die schon gefällten Urteile zur aktuellen Stufe bleiben als Belege', !l.check && !l.klein && !Object.keys(l.tage || {}).length && b.length === 1 && b[0][0] >= 1 && b[0][0] <= 4, JSON.stringify([l.check, l.klein, b]));
      await page.context().close();
    });
  }

  /* ======================= Lesekarten ======================= */
  if (only('karten')) {
    await guard('Lesekarten im Spiel, nur Großbuchstaben', async () => {
      const page = await oeffne();
      await START(page, 3, { karte: true });
      await warteAuf(page, '.lt-start');
      await page.click('[data-lt=karten]');
      await warteAuf(page, '[data-lt=lesekarten]');
      const g = () => page.evaluate(() => ({ n: document.querySelectorAll('[data-lt=lesekarte]').length, stufe: document.querySelector('[data-lt=lesekarten]').dataset.stufe, texte: [...document.querySelectorAll('.lt-lk-text')].map((t) => t.textContent), tasten: ['schrift-gross', 'schrift-buch'].map((x) => !!document.querySelector('[data-lt=' + x + ']')), vor: !document.querySelector('[data-lt=stufe-vor]').disabled, px: parseFloat(getComputedStyle(document.querySelector('.lt-lk-text')).fontSize) }));
      const alle = [];
      let k = await g();
      alle.push(k);
      add('Nur Großbuchstaben: Lesekarten Stufe 3 (angezeigt): zwölf Karten in Großbuchstaben, kein Schalter für die Schreibweise („GROSS“, „wie im Buch“), große Schrift', k.n === 12 && k.stufe === '3' && k.texte.every((t) => t === t.toUpperCase()) && !k.tasten[0] && !k.tasten[1] && k.px >= 44, JSON.stringify(k));
      await page.click('[data-lt=stufe-vor]'); await warteAuf(page, '[data-lt=lesekarten][data-stufe="4a"]'); alle.push(await g());
      await page.click('[data-lt=stufe-vor]'); await warteAuf(page, '[data-lt=lesekarten][data-stufe="4b"]'); k = await g(); alle.push(k);
      add('Nur Großbuchstaben: Stufe 4b: die umgekehrten Silben stehen als AM, AN, IM …, wieder ohne Schalter', k.texte.indexOf('AM') >= 0 && k.texte.every((t) => t === t.toUpperCase()) && !k.tasten[0] && !k.tasten[1], JSON.stringify(k));
      for (let i = 0; i < 4; i++) await page.click('[data-lt=stufe-rueck]');
      await warteAuf(page, '[data-lt=lesekarten][data-stufe="1"]');
      k = await g(); alle.push(k);
      add('Nur Großbuchstaben: Stufe 1: vier Laute nur als Großbuchstabe (M, A, L, O), nie „M m“', k.n === 4 && k.texte.join('|') === 'M|A|L|O', JSON.stringify(k));
      add('Nur Großbuchstaben: auf allen Lesekarten aller Stufen steht kein Kleinbuchstabe', (await page.evaluate(KLEIN_IM_DOM)).length === 0 && alle.every((x) => x.texte.every((t) => !/[a-zäöüß]/.test(t))), '');
      await page.context().close();
    });

    await guard('Lesekarten im Spiel, Schrift automatisch', async () => {
      const page = await oeffne(undefined, undefined, 'auto');
      await START(page, 3, { karte: true });
      await warteAuf(page, '.lt-start');
      const s0 = await sterne(page);
      await page.click('[data-lt=karten]');
      await warteAuf(page, '[data-lt=lesekarten]');
      const g = () => page.evaluate(() => ({ n: document.querySelectorAll('[data-lt=lesekarte]').length, stufe: document.querySelector('[data-lt=lesekarten]').dataset.stufe, texte: [...document.querySelectorAll('.lt-lk-text')].map((t) => t.textContent), titel: document.querySelector('[data-lt=lesekarten-titel]').textContent, vor: !document.querySelector('[data-lt=stufe-vor]').disabled, rueck: !document.querySelector('[data-lt=stufe-rueck]').disabled, px: parseFloat(getComputedStyle(document.querySelector('.lt-lk-text')).fontSize), text: document.querySelector('.lt-lesekarten').textContent }));
      let k = await g();
      add('Schrift automatisch: Lesekarten: Stufe 3 (höchste gebaute ist 4b, gestartet wird auf der angezeigten Stufe 3), zwölf Karten, große Schrift, Hinweis „ohne Wertung, ohne Punkte, ohne Ton“', k.n === 12 && k.stufe === '3' && k.px >= 44 && /ohne Wertung/i.test(k.text), JSON.stringify(k));
      await page.click('[data-lt=stufe-vor]');
      await warteAuf(page, '[data-lt=lesekarten][data-stufe="4a"]');
      await page.click('[data-lt=stufe-vor]');
      await warteAuf(page, '[data-lt=lesekarten][data-stufe="4b"]');
      k = await g();
      add('Stufenwechsel bis 4b (die letzte gebaute Stufe): „Stufe ›“ ist dort gesperrt; die Karten sind die umgekehrten Silben', !k.vor && k.rueck && k.texte.indexOf('AM') >= 0 && k.n === 12, JSON.stringify(k));
      await page.click('[data-lt=schrift-buch]');
      await page.waitForFunction(() => [...document.querySelectorAll('.lt-lk-text')].some((t) => t.textContent === 'am'));
      add('„wie im Buch“ schaltet auf Kleinbuchstaben um', true, '');
      for (let i = 0; i < 4; i++) await page.click('[data-lt=stufe-rueck]');
      await warteAuf(page, '[data-lt=lesekarten][data-stufe="1"]');
      k = await g();
      add('Stufe 1: vier Laute, jeder groß und klein nebeneinander (M m), keine Schalter für die Schreibweise', k.n === 4 && k.texte.join('|') === 'M m|A a|L l|O o' && !(await page.evaluate(() => !!document.querySelector('[data-lt=schrift-gross]'))) && !k.rueck, JSON.stringify(k));
      const l0 = await lesen(page);
      await page.click('[data-lt=zurueck]');
      await warteAuf(page, '.lt-start');
      await page.evaluate(() => LT.engine.stop());
      const s1 = await sterne(page);
      const l1 = await lesen(page);
      add('Lesekarten sind ohne Wertung: kein Karteikasten, keine Zähler, keine Sterne, keine Runde', JSON.stringify(l0) === JSON.stringify(l1) && !Object.keys(l1.nachweis || {}).length && s1.stars === s0.stars && s1.rounds === s0.rounds && !s1.rundenende, JSON.stringify([s0, s1]));
      await page.context().close();
    });

    for (const schrift of ['gross', 'auto']) await guard('Lesekarten im Elternbereich ' + schrift, async () => {
      const gross = schrift === 'gross';
      const tag = gross ? 'Nur Großbuchstaben: ' : 'Schrift automatisch: ';
      const page = await oeffne(undefined, undefined, schrift);
      await page.evaluate(() => { window.LT.app.screen = null; window.LT.app.showHome(); });
      await page.waitForSelector('button[aria-label="Elternbereich"]');
      await page.click('button[aria-label="Elternbereich"]');
      const answer = await page.getAttribute('.overlay.gate', 'data-answer');
      await page.fill('.gate-input', answer);
      await page.press('.gate-input', 'Enter');
      await page.waitForSelector('.parents');
      await page.click('.parents .tab:has-text("Lesen lernen")');
      await page.waitForSelector('[data-lesen="karten"]');
      const txt = () => page.evaluate(() => document.querySelector('[data-lesen=karte] .lesen-text, .lesen-text').textContent);
      const r0 = await page.evaluate(() => ({ seg: [...document.querySelectorAll('[data-lesen=stufe]')].map((b) => b.textContent.trim()), pressed: (document.querySelector('[data-lesen=stufe][aria-pressed=true]') || {}).textContent, erste: document.querySelector('.lesen-text').textContent, zahl: document.querySelector('.lesen-count').textContent }));
      add(tag + 'Elternbereich: die Lesekarten je Stufe ersetzen die Grundkarten: Stufenwahl mit den sichtbaren Stufen (Stufe 4 in zwei Teilen), zuerst die angezeigte Stufe (hier Stufe 1: ' + (gross ? '„M“' : '„M m“') + ', vier Karten), keine Grundkarten mehr', r0.seg.join('|') === 'Stufe 1|Stufe 2|Stufe 3|Stufe 4 (erster Teil)|Stufe 4 (zweiter Teil)' && r0.erste === (gross ? 'M' : 'M m') && /1 von 4/.test(r0.zahl) && r0.pressed === 'Stufe 1', JSON.stringify(r0));
      await page.click('[data-lesen=stufe][data-stufe="4b"]');
      const r1 = await page.evaluate(() => ({ erste: document.querySelector('.lesen-text').textContent, zahl: document.querySelector('.lesen-count').textContent, ton: !!document.querySelector('.lesen-sound') && document.querySelector('.lesen-face').classList.contains('hearable') }));
      add(tag + 'Stufe 4b: zwölf Karten, die erste ist „AM“, kein Ton (stumm), Zähler „1 von 12“', r1.erste === 'AM' && /1 von 12/.test(r1.zahl) && !r1.ton, JSON.stringify(r1));
      await page.click('[data-lesen=stufe][data-stufe="1"]');
      const r2 = await page.evaluate(() => ({ erste: document.querySelector('.lesen-text').textContent, zahl: document.querySelector('.lesen-count').textContent }));
      add(tag + (gross ? 'Stufe 1: Laute nur groß („M“), vier Karten' : 'Stufe 1: Laute groß und klein („M m“), vier Karten'), r2.erste === (gross ? 'M' : 'M m') && /1 von 4/.test(r2.zahl), JSON.stringify(r2));
      void txt;
      await page.context().close();
    });
  }

  /* ======================= Layout ======================= */
  const LIB = `
    const W = innerWidth, H = innerHeight;
    const bad = [];
    const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const R = (n) => n.getBoundingClientRect();
    const box = (n) => { const r = R(n); return Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.right) + ',' + Math.round(r.bottom); };
    const chk = (c, m) => { if (!c) bad.push(m); };
    const inV = (r) => r.left >= -1 && r.right <= W + 1 && r.top >= -1 && r.bottom <= H + 1;
    const floHit = (n) => { const m = LT.ui.mascot && LT.ui.mascot(); if (!m || !n) return false; const mr = R(m), fr = { left: mr.left + mr.width * 0.08, right: mr.right - mr.width * 0.12, top: mr.top + mr.height * 0.04, bottom: mr.bottom }, r = R(n); return Math.min(r.right, fr.right) - Math.max(r.left, fr.left) > 2 && Math.min(r.bottom, fr.bottom, H) - Math.max(r.top, fr.top) > 2; };
    const reachable = (n, label) => {
      chk(n.offsetWidth >= 59.5 && n.offsetHeight >= 59.5, label + ' unter 60 px: ' + n.offsetWidth + 'x' + n.offsetHeight);
      const sb = R($('.stage'));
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
    // Nichts darf oben aus der Karte ragen (was oberhalb liegt, lässt sich nicht erreichen) und nichts darf abgeschnitten sein (Ränder mit overflow)
    const ohneAbschnitt = (w, label) => {
      w.scrollTop = 0;
      const wr = R(w);
      [...w.children].forEach((k) => { if (k.offsetWidth > 0 && R(k).top < wr.top - 1) bad.push(label + ': ' + (k.className || k.tagName) + ' ragt oben aus der Karte (' + Math.round(wr.top - R(k).top) + ' px)'); });
      [...w.querySelectorAll('*')].forEach((n) => {
        if (n.closest('svg') || n.offsetWidth === 0) return;
        const c = getComputedStyle(n);
        if ((c.overflowY === 'hidden' || c.overflowY === 'clip') && n.scrollHeight > n.clientHeight + 1) bad.push(label + ': ' + (n.className || n.tagName) + ' ist abgeschnitten (' + n.scrollHeight + '>' + n.clientHeight + ')');
        if (n.matches('p, h2, span.lt-txt') && n.children.length === 0) { const r = R(n); if (r.bottom > R($('.stage')).bottom + 1 && w.scrollHeight <= w.clientHeight + 1) bad.push(label + ': ' + (n.className || n.tagName) + ' unter der Bühne'); }
      });
    };
    // Tandem: die drei Urteil-Knöpfe liegen ohne Scrollen vollständig in der Bühne (4.8: unten, zum Erwachsenen hin)
    const urteileSichtbar = (w, label) => {
      const u = $$('[data-lt=urteil]');
      if (!u.length) return;
      w.scrollTop = 0;
      const sb = R($('.stage'));
      u.forEach((b) => { const r = R(b); if (r.bottom > sb.bottom + 1 || r.top < sb.top - 1 || r.bottom > H + 1) bad.push(label + ': Urteil-Knopf ' + b.textContent.trim() + ' ragt ohne Scrollen aus der Bühne (' + Math.round(r.bottom) + ' > ' + Math.round(Math.min(sb.bottom, H)) + ')'); });
    };
    async function check(label) {
      await wait(150);
      const w = $('.lt-wrap');
      if (!w) { bad.push(label + ': keine Karte'); return; }
      ohneAbschnitt(w, label);
      urteileSichtbar(w, label);
      chk(document.documentElement.scrollWidth <= W + 1 && document.body.scrollWidth <= W + 1, label + ' scrollt seitlich ' + document.documentElement.scrollWidth);
      chk(w.scrollWidth <= w.clientWidth + 1, label + ': Karte ragt seitlich ' + w.scrollWidth + '>' + w.clientWidth);
      $$('.lt-wrap button').forEach((n, i) => { if (n.offsetWidth > 0) reachable(n, label + ' Knopf ' + (n.dataset.lt || n.className) + ' ' + i); });
      $$('.lt-wrap *').forEach((n) => { if (n.offsetWidth > 0 && !n.closest('svg')) { const r = R(n); if (r.left < -1 || r.right > W + 1) bad.push(label + ' ' + n.className + ' seitlich ' + box(n)); } });
      const b2 = [...w.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' && c.animationIterationCount.split(',').indexOf('infinite') >= 0; });
      chk(!b2.length, label + ' endlose Animation');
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
      const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `tandem-${vname.replace('×', 'x')}-${n}.png`) }).catch(() => {}); };
      const checkNow = async (label) => { await run(label, `await check(${JSON.stringify(label)});`); await shot(label.replace(/[^A-Za-z0-9]+/g, '-')); };
      await schnell(page, 20);
      await START(page, 3, { karte: true });
      await warteAuf(page, '.lt-start');
      await checkNow('Start');
      await page.click('[data-lt=zweit]');
      await eltern(page);
      await warteAuf(page, '[data-lt=tandem-erklaerung]');
      await checkNow('Erklärseite');
      await page.click('[data-lt=tandem-los]');
      await warteAuf(page, '.lt-wrap[data-uebung=T]');
      await checkNow('Tandem Silbe');
      await page.waitForFunction(() => [...document.querySelectorAll('[data-lt=urteil]')].every((b) => !b.disabled));
      await checkNow('Tandem Silbe frei');
      // der längste Tipp für Erwachsene (kann zweizeilig werden): die Urteil-Knöpfe bleiben trotzdem ohne Scrollen in der Bühne
      await page.evaluate(() => { const D = LT.lesenDaten; const t = D.COACHING.allgemein.concat(D.COACHING.je).map((c) => c.text).sort((a, b) => b.length - a.length)[0]; document.querySelector('[data-lt=coach]').textContent = t; });
      await checkNow('Tandem Silbe langer Tipp');
      await page.evaluate(() => LT.engine.stop());
      await START(page, 1, { modus: 'zweit' });
      await warteAuf(page, '.lt-wrap[data-uebung=T]');
      await checkNow('Tandem Laut');
      await page.evaluate(() => LT.engine.stop());
      // Check zu zweit: Buchstabe, Anlaut, Hör-Silbe, Silbe, Wort, Satz
      await START(page, 3, { modus: 'check', checkModus: 'zweit' });
      const gesehen = new Set();
      let tn = 0;
      await lauf(page, {
        hook: async (st) => {
          const key = st.u === 'T' ? 'T' + (tn < 8 ? 'a' : tn < 11 ? 'd' : tn < 14 ? 'e' : 'f') : st.u || st.lt || st.karte;
          if (st.u === 'T') { await page.waitForFunction(() => [...document.querySelectorAll('[data-lt=urteil]')].every((b) => !b.disabled)); tn++; }
          if (!key || gesehen.has(key)) { if (st.u === 'T') await urteil(page, 'gelesen'); return; }
          gesehen.add(key);
          await checkNow('Check ' + key);
          if (st.u === 'T') await urteil(page, 'gelesen');
        },
      });
      add(`Layout ${vname}: Check-Teile (Buchstabe, Silbe, Wort, Satz) gesehen`, ['Ta', 'Td', 'Te', 'Tf', 'CB', 'U4'].every((k) => gesehen.has(k)), [...gesehen].join(','));
      // Lesekarten
      await START(page, 3, { modus: 'karten' });
      await warteAuf(page, '[data-lt=lesekarten]');
      await checkNow('Lesekarten 3');
      await page.click('[data-lt=stufe-rueck]');
      await page.click('[data-lt=stufe-rueck]');
      await warteAuf(page, '[data-lt=lesekarten][data-stufe="1"]');
      await checkNow('Lesekarten 1');
      await page.evaluate(() => LT.engine.stop());
      // Check: Wahlkarte und Ergebnis
      await START(page, 3, { modus: 'check' });
      await warteAuf(page, '[data-lt=check-wahl]');
      await checkNow('Check Wahl');
      await page.evaluate(() => LT.engine.stop());
      add(`Layout ${vname}: Startkarte, Erklärseite, Tandem, Check, Lesekarten: nichts ragt heraus, Ziele ≥ 60 px und erreichbar, nichts Endloses`, bad.length === 0, bad.slice(0, 6).join(' | '));
      await page.context().close();
    });
  }
  return out;
};
