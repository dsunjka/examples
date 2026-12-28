/* ==========================================================================
   „Suchen“ (js/games/denken1/suchen.js, docs/konzentration/KONZEPT.md 3.1)
   Einzeln: node tests/smoke.js --suite=unit --job=suchen-logik,suchen-spielen,suchen-dauer   und   --suite=layout --job=suchen-layout
   - logik: je Stufe 200 Blätter: Zielzahl, Menge, keine Verwechsler (eigene Regeln, nicht die des Spiels), kein Blatt doppelt; Raster; Sätze ganz aufgenommen
   - spielen: jede Stufe eine ganze Runde; Haken zu früh, zweiter Durchgang, Rest gezeigt, Fehltipp, Quote, Eintrag, Zwischenstand, Vormachen, Drehen
   - dauer: Rundendauer je Stufe gerechnet mit 1,75 s je Fund: Stufe 1 mindestens 3, Stufe 8 höchstens 9 Minuten
   - layout: sechs Bildschirmgrößen, alle Stufen (die Zahl der Dinge hängt von der Größe ab: jede Größe baut jede Stufe neu auf, alles auf einer Seite)
   ========================================================================== */
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const H = require('../lib/station-hilfe');
const res = (name, ok, reason = '') => ({ name: 'Suchen: ' + name, ok: !!ok, reason: ok ? '' : (typeof reason === 'string' ? reason : JSON.stringify(reason)).slice(0, 500) });
const VIEWS = [[320, 568], [375, 667], [390, 664], [667, 320], [820, 1180], [1180, 820]];

async function logik(env, { boot }) {
  const out = [];
  const add = (n, ok, r) => out.push(res(n, ok, r));
  const page = await boot(env, { viewport: { width: 390, height: 664 } });
  for (let lv = 1; lv <= 8; lv++) {
    const r = await page.evaluate((lv) => {
      const S = LT.suchen, cfg = S.STUFEN[lv - 1], f = { zahl: [], menge: [], verwechsler: [], doppelt: 0, karte: [], hilfe: [], dreh: [] }, seen = new Set();
      // eigene Regeln: Was ein Kind zu Recht als die gesuchte Form gelten lassen könnte
      const auch = { quadrat: ['raute'], raute: ['quadrat'], rechteck: ['quadrat'], oval: ['kreis'], kreis: [], dreieck: [], stern: [], herz: [] };
      const lex = (id) => LT.lexikon.words.find((w) => w.id === id);
      const max = (o, x) => { if (o.length < 4) o.push(x); };
      let farbeVerraet = 0;
      for (let i = 0; i < 200; i++) {
        const b = S.blatt(lv, { art: i % 2 ? 'form' : 'bild', platz: 999 });
        const key = JSON.stringify([b.z, b.d]);
        if (seen.has(key)) f.doppelt++; seen.add(key);
        if (b.d.length !== cfg.n) max(f.menge, b.d.length);
        if (b.z.length !== cfg.karten || new Set(b.z.map((z) => z.k)).size !== b.z.length) max(f.karte, b.z);
        const wie = (z) => b.d.filter((x) => x.k === z.k && (!b.farbe || x.c === z.c)).length;
        b.z.forEach((z, j) => { if (wie(z) !== cfg.z || b.w[j] !== cfg.z) max(f.zahl, [z.k, wie(z)]); });
        const formen = new Set(b.d.map((x) => x.k));
        if (b.art === 'form') {
          b.z.forEach((z) => auch[z.k].forEach((k) => { if (formen.has(k)) max(f.verwechsler, z.k + '/' + k); }));
          if (formen.has('raute') && formen.has('quadrat')) max(f.verwechsler, 'raute+quadrat');
          b.d.forEach((x) => { if (x.k === 'quadrat' && Math.abs(x.r) > 15) max(f.dreh, x.r); });
          if (b.farbe) {
            // Farben, die sich auch bei Rot-Grün-Schwäche unterscheiden
            const c = b.z[0].c, eng = [['rot', 'gruen'], ['rot', 'orange'], ['gelb', 'orange'], ['blau', 'lila'], ['gruen', 'orange']];
            b.d.forEach((x) => { if (eng.some((p) => p.includes(c) && p.includes(x.c) && x.c !== c)) max(f.verwechsler, c + '/' + x.c); });
            if (!b.d.some((x) => x.k === b.z[0].k && x.c !== c) || !b.d.some((x) => x.k !== b.z[0].k && x.c === c)) max(f.hilfe, 'Farbe oder Form allein genügt');
          } else if (lv > 1) { if (new Set(b.d.filter((x) => x.k === b.z[0].k).map((x) => x.c)).size < 3) farbeVerraet++; if (b.z[0].c) max(f.hilfe, 'Zielkarte farbig'); }
        } else {
          b.z.forEach((z) => b.d.forEach((x) => {
            if (x.k === z.k) return;
            if (S.MEIDE.some((p) => p.includes(x.k) && p.includes(z.k))) max(f.verwechsler, z.k + '/' + x.k);
            if (lex(x.k).e === lex(z.k).e || lex(x.k).w === lex(z.k).w) max(f.verwechsler, 'gleiches Bild ' + x.k);
          }));
        }
      }
      return Object.assign(f, { farbeVerraet });
    }, lv);
    add(`Stufe ${lv}: 200 Blätter mit genauer Zielzahl und Menge`, !r.zahl.length && !r.menge.length && !r.karte.length, r);
    add(`Stufe ${lv}: keine Verwechsler, Quadrat höchstens 15 Grad gedreht`, !r.verwechsler.length && !r.dreh.length, r);
    add(`Stufe ${lv}: kein Blatt doppelt, Farbe verrät das Ziel nicht`, !r.doppelt && !r.hilfe.length && !r.farbeVerraet, r);
  }
  const g = await page.evaluate(() => {
    const S = LT.suchen, bad = [];
    for (let n = 12; n <= 48; n++) for (const [w, h] of [[290, 312], [345, 411], [360, 408], [465, 224], [774, 858], [893, 690], [560, 200]]) {
      if (S.platz(w, h) < n) continue;
      const r = S.raster(n, w, h);
      if (r.sp * r.zl < n || r.sp * r.fw > w + 0.5 || r.zl * r.fh > h + 0.5) bad.push([n, w, h, r]);
    }
    const klein = [12, 20, 30, 42].map((p) => { const b = S.blatt(8, { platz: p, art: 'form' }); return [b.d.length, b.w.join('+')]; });
    return { bad: bad.slice(0, 3), klein, saetze: S.saetze(), ziele: S.BILDZIELE.filter((k) => !LT.lexikon.words.some((w) => w.id === k)),
      paare: S.MEIDE.flat().filter((k) => !Object.values(S.GRUPPEN).some((x) => x.ziel.includes(k) || x.dazu.includes(k))),
      woerter: LT.lexikon.words.map((w) => `Das ist ${LT.d1.art(w)}.`), gruppen: Object.values(S.GRUPPEN).flatMap((x) => x.ziel.concat(x.dazu)) };
  });
  add('Raster: jedes Ding hat Platz, nichts ragt über das Blatt', !g.bad.length, g.bad);
  add('weniger Platz: weniger Dinge, Ziele im Verhältnis', g.klein.every(([n, w], i) => n === [12, 20, 30, 42][i] && w.split('+').every((x) => x >= 3)), g.klein);
  add('Tabellen: alle Kennungen im Lexikon, nichts doppelt', !g.ziele.length && !g.paare.length && new Set(g.gruppen).size === g.gruppen.length, g);
  const { loadVoice, classify } = require(path.join(ROOT, 'tools', 'voice-check.js'));
  const { V } = loadVoice({ root: ROOT });
  const fehlt = [];
  for (const t of g.saetze.concat(g.woerter, ['Suchen'])) { const c = await classify(V, t); if (c.status !== 'ganz') fehlt.push(t); }
  add(`alle ${g.saetze.length + g.woerter.length} Sätze ganz aufgenommen`, !fehlt.length, fehlt);
  const need = new Set(require('../voice-required.json')), nicht = [];
  g.saetze.forEach((t) => t.match(/[^.!?]+[.!?]/g).map((x) => x.trim()).forEach((x) => { if (!need.has(x) && !need.has(t)) nicht.push(x); }));
  add('alle Sätze stehen in tests/voice-required.json', !nicht.length, nicht);
  return out;
}

async function spielen(env, { boot }) {
  const out = [];
  const add = (n, ok, r) => out.push(res(n, ok, r));
  const errs = [];
  const page = await boot(env, { viewport: { width: 390, height: 664 } });
  page.on('pageerror', (e) => errs.push(e.message));
  await page.evaluate(() => {
    window.__s = {
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      async bis(f, ms = 8000) { const t = Date.now(); while (!f() && Date.now() - t < ms) await this.sleep(5); return !!f(); },
      dinge: () => [...document.querySelectorAll('.su-ding')],
      haken: () => document.querySelector('.su-haken'),
      ziel: () => document.querySelector('.su-ding[data-test-correct]'),
      falsch: () => { const z = window.__s.ziel(), k = [...document.querySelectorAll('.su-karte')].map((x) => x.getAttribute('aria-label').replace('Gesucht: ', '')); return window.__s.dinge().filter((n) => n !== z && !k.some((x) => n.getAttribute('aria-label') === x || n.getAttribute('aria-label').split(' ')[0] === x)); },
      neu: () => { LT.engine.stop(); Object.assign(LT.progress.game('suchen'), { rounds: 5, level: 1, stars: 0 }); LT.progress.game('suchen').history = []; delete LT.progress.profile.fokus; LT.fokus.zwischenstand.verwerfen('suchen'); },
      // Zielplätze: nacheinander markiert
      async alleZiele() { let n = 0; while (this.ziel() && n < 60) { this.ziel().click(); n++; } return n; },
      weiter(alt) { return this.bis(() => document.querySelector('[data-test="round-end"]') || (this.haken() && this.haken() !== alt)); },
    };
    const alt = LT.speech.say; window.__sagt = [];
    LT.speech.say = function (t) { window.__sagt.push(t); return alt.apply(this, arguments); };
  });
  for (let lv = 1; lv <= 8; lv++) {
    const r = await page.evaluate(async (lv) => {
      const s = window.__s; s.neu(); window.__sagt = [];
      LT.test.start('suchen', lv);
      const cfg = LT.suchen.STUFEN[lv - 1], funde = [], total = LT.test.session().total;
      while (!document.querySelector('[data-test="round-end"]') && funde.length < 30) {
        if (!(await s.bis(() => s.haken()))) break;
        const h = s.haken(); funde.push(await s.alleZiele()); h.click(); if (!(await s.weiter(h))) break;
      }
      const e = Object.values((LT.progress.profile.fokus || {}).r || {}).filter((x) => x.g === 'suchen');
      return { lv, total, funde, soll: cfg.z * cfg.karten, blaetter: cfg.blaetter, n: cfg.n, e, sagt: window.__sagt };
    }, lv);
    const e = r.e[0] || {};
    add(`Stufe ${lv}: ganze Runde mit ${r.blaetter} Blättern spielbar`, r.funde.length === r.blaetter && r.total === r.blaetter && r.funde.every((x) => x === r.soll), r.funde);
    add(`Stufe ${lv}: Eintrag für die Eltern mit echter Menge, alles gefunden`, r.e.length === 1 && e.e === 1 && e.q === 100 && e.me === r.n && e.gf === e.gs && e.gs === r.soll * r.blaetter, r.e);
  }

  const a = await page.evaluate(async () => {
    const s = window.__s; s.neu(); window.__sagt = [];
    LT.test.start('suchen', 2);
    await s.bis(() => s.haken());
    const o = {}, h = s.haken();
    // Haken ohne Fund: nur die Aufgabe noch einmal
    h.click(); await s.sleep(30);
    o.leer = !h.classList.contains('su-fertig') && !document.querySelector('.hint-glow');
    // Fehltipp: wackeln und blass, danach wieder normal, zählt gegen den Anteil
    const f = s.falsch()[0]; LT.config.speed = 1; window.__sagt = []; f.click();
    o.daneben = f.classList.contains('ist-daneben') && getComputedStyle(f.querySelector('.su-bild')).animationName === 'su-daneben';
    await s.sleep(500); o.blass = Number(getComputedStyle(f.querySelector('.su-bild')).opacity) < 0.5;
    o.antwort = window.__sagt.slice();
    await s.sleep(1000); o.wieder = !f.classList.contains('ist-daneben'); LT.config.speed = 0.02;
    // 3 finden, Haken: „Was fehlt noch?“
    for (let i = 0; i < 3; i++) s.ziel().click();
    o.haekchen = document.querySelectorAll('.su-ding.ist-gefunden').length;
    window.__sagt = []; h.click(); o.fehlt = window.__sagt.join(' ');
    o.zweit = !h.classList.contains('su-fertig') && document.querySelectorAll('.ist-gefunden').length === 3;
    s.ziel().click(); // ein Nachfund
    h.click(); // zweiter Haken: der Rest leuchtet
    o.rest = document.querySelectorAll('.su-ding.hint-glow').length;
    o.hier = window.__sagt.slice(-1)[0];
    while (s.ziel()) s.ziel().click();
    o.zu = h.classList.contains('su-fertig');
    await s.weiter(h);
    for (let i = 0; i < 20 && !document.querySelector('[data-test="round-end"]'); i++) { const x = s.haken(); await s.alleZiele(); x.click(); await s.weiter(x); }
    o.e = Object.values(LT.progress.profile.fokus.r)[0]; o.n = LT.suchen.STUFEN[1].blaetter;
    return o;
  });
  const soll = Math.round(100 * ((3 + 0.5) / 7 + a.n - 1) / a.n);
  add('Haken ohne Fund wiederholt nur die Aufgabe', a.leer, a);
  add('Fehltipp: wackelt, ist etwa 1 s blass, sagt was es ist und was gesucht ist', a.daneben && a.blass && a.wieder && a.antwort.length === 1 && /^(Das ist .+\.|Schau nochmal)/.test(a.antwort[0]), a);
  add('Haken zu früh: „Was fehlt noch?“, Gefundenes bleibt', a.haekchen === 3 && a.zweit && /Gut gemacht! Was fehlt noch\?/.test(a.fehlt), a);
  add('zweiter Haken zeigt den Rest („Schau, hier!“), danach geht es weiter', a.rest === 2 && a.hier === 'Schau, hier!' && a.zu, a);
  add('Anteil: Nachfund zählt halb, Gezeigtes nicht, Fehltipp mindert; Eltern-Eintrag passt dazu', a.e.q === soll && a.e.x === 1 && a.e.nf === 1 && a.e.gs - a.e.gf === 3, { e: a.e, soll });

  // Zwischenstand mitten im Blatt
  const z = await page.evaluate(async () => {
    const s = window.__s, o = {}; s.neu(); LT.test.start('suchen', 3); await s.bis(() => s.haken());
    const h = s.haken(); await s.alleZiele(); h.click(); await s.weiter(h);
    s.ziel().click(); s.ziel().click();
    const bild = () => s.dinge().map((n) => n.getAttribute('aria-label') + (n.classList.contains('ist-gefunden') ? '+' : '')).join();
    const vor = bild(); LT.engine.stop();
    LT.engine.start('suchen', { level: 3, onExit() {} });
    await s.bis(() => document.querySelector('[data-test="weitermachen"]'));
    o.frage = !!document.querySelector('[data-test="weitermachen"]');
    if (o.frage) document.querySelector('.wm-weiter').click();
    await s.bis(() => document.querySelector('.su-ding'));
    o.gleich = !!document.querySelector('.su-ding') && bild() === vor; o.index = LT.engine.current && LT.engine.current.index;
    return o;
  });
  add('Zwischenstand: dasselbe Blatt samt Funden geht weiter', z.frage && z.gleich, z);

  // Leeres Blatt: nichts merken; Punkte oben in sechs Etappen; „Such weiter!“ einmal nach dem ersten Fund auf einem Bildblatt
  const k = await page.evaluate(async () => {
    const s = window.__s, o = { mehr: [], form: [] }; s.neu(); LT.test.start('suchen', 1); await s.bis(() => s.haken());
    o.punkte = document.querySelectorAll('.topbar .dot').length; LT.engine.stop(); o.leer = LT.fokus.zwischenstand.lesen('suchen');
    LT.test.start('suchen', 1); await s.bis(() => s.haken()); s.ziel().click(); LT.engine.stop(); o.einFund = !!LT.fokus.zwischenstand.lesen('suchen');
    s.neu(); LT.test.start('suchen', 1);
    for (let i = 0; i < 5; i++) {
      await s.bis(() => s.haken()); await s.sleep(40); const h = s.haken(), bild = !!document.querySelector('.su-emoji');
      window.__sagt = []; s.ziel().click(); s.ziel().click(); (bild ? o.mehr : o.form).push(window.__sagt.filter((t) => t === 'Such weiter!').length); await s.alleZiele(); h.click(); await s.weiter(h);
    }
    LT.engine.stop(); return o;
  });
  add('nichts getan: kein Zwischenstand; ein Fund genügt dafür', k.leer === null && k.einFund, k);
  add('13 Blätter, aber nur 6 Punkte oben', k.punkte === 6, k.punkte);
  add('Bildblatt: „Such weiter!“ nach dem ersten Fund, einmal je Runde', k.mehr[0] === 1 && k.mehr.slice(1).concat(k.form).every((x) => x === 0), k);

  // Rückmeldung mit echten Aufnahmen, ohne die Abkürzung des Testmodus
  const t = await page.evaluate(async () => {
    const S = LT.suchen, V = LT.voice, o = { fehlt: [], vorher: null }, da = V.available; LT.engine.stop();
    V.available = () => true; LT.config.test = false;
    try {
      for (let i = 0; i < 24; i++) {
        const b = S.blatt([5, 6, 1, 3, 8][i % 5], { art: i % 5 < 3 ? 'form' : 'bild' });
        await S.lade(b);
        S.vorrat(b).forEach((x) => { if (!S.bereit(x)) o.fehlt.push(x); });
        b.d.filter((x) => S.passt(b, x) < 0).forEach((x) => { const s = S.fehlSatz(b, x); if (!/^Das ist .+\. \S/.test(s)) o.fehlt.push(s); });
      }
      const f = S.blatt(5, { art: 'form' }), x = f.d.find((y) => y.k === f.z[0].k && y.c !== f.z[0].c); o.farbe = S.fehlSatz(f, x);
      const packs = V.packs; V.packs = {}; o.ohne = S.fehlSatz(f, x); V.packs = packs;
    } finally { V.available = da; LT.config.test = true; }
    return o;
  });
  add('Aufnahmen für jeden möglichen Fehltipp liegen bereit (Farben, Formen, Bilder)', !t.fehlt.length, Array.from(new Set(t.fehlt)));
  add('richtige Form, falsche Farbe: „Das ist rot. Wir suchen blau.“; ohne Aufnahme nur der allgemeine Satz', /^Das ist \S+\. Wir suchen \S+\.$/.test(t.farbe) && t.ohne === 'Schau nochmal genau hin.', t);

  // Vormachen beim allerersten Blatt, Antippen beendet es
  const v = await page.evaluate(async () => {
    const s = window.__s, o = {}; s.neu(); LT.progress.game('suchen').rounds = 0; LT.progress.setSetting('demoFirst', true); LT.suchen.zeigenImTest = true; window.__sagt = [];
    LT.config.speed = 0.02; LT.test.start('suchen', 1);
    o.lupe = await s.bis(() => document.querySelector('.su-lupe')); await s.bis(() => document.querySelector('.ist-gefunden'));
    await s.bis(() => /Haken/.test(window.__sagt.join(' ')));
    o.sagt = window.__sagt.join(' '); o.rest = 0; const h = s.haken(); o.rest = await s.alleZiele(); h.click(); await s.sleep(20); o.zu = h.classList.contains('su-fertig');
    s.neu(); LT.progress.game('suchen').rounds = 0; LT.config.speed = 1; LT.test.start('suchen', 1);
    await s.bis(() => document.querySelector('.su-lupe'), 15000);
    document.querySelector('.su-buehne').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); s.ziel().click();
    o.weg = !document.querySelector('.su-lupe'); await s.sleep(1500); o.eins = document.querySelectorAll('.ist-gefunden').length;
    LT.config.speed = 0.02; LT.suchen.zeigenImTest = false; LT.engine.stop(); return o;
  });
  add('Vormachen: Lupe, „Jetzt du!“, Haken erklärt; das gezeigte Ziel zählt nicht mit', v.lupe && /Finde alle .+Schau, ich zeige es dir einmal\. .*Jetzt du! .*Tippe auf den Haken/.test(v.sagt) && v.rest === 4 && v.zu, v);
  add('Vormachen: ein Tipp beendet es sofort', v.weg && v.eins === 1, v);

  // Drehen mitten im Blatt
  await page.evaluate(async () => { const s = window.__s; s.neu(); LT.test.start('suchen', 8); await s.bis(() => s.haken()); s.ziel().click(); });
  const dreh = [];
  for (const [w, h] of [[664, 390], [568, 320], [390, 664]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200);
    dreh.push(await page.evaluate(() => { const f = document.querySelector('.su-feld').getBoundingClientRect(), d = window.__s.dinge().map((n) => n.getBoundingClientRect()); return { n: d.length, min: Math.min(...d.map((x) => Math.min(x.width, x.height))), raus: d.filter((x) => x.left < f.left - 1 || x.right > f.right + 1).length, unten: Math.max(...d.map((x) => x.bottom)) - f.bottom, eng: document.querySelector('.su-eng') !== null, gef: document.querySelectorAll('.ist-gefunden').length }; }));
  }
  add('Drehen: dasselbe Blatt, Felder bleiben mindestens 44 px, seitlich ragt nichts heraus', dreh.every((d) => d.n === 48 && d.min >= 43.9 && !d.raus && d.gef === 1 && (d.eng || d.unten <= 1)), dreh);
  add('keine Seitenfehler', !errs.length, errs.slice(0, 3));
  return out;
}

/** Gerechnete Rundendauer: ein sorgfältig suchendes Kind (1,75 s je Fund). */
async function dauer(env, { boot }) {
  const out = [];
  const page = await boot(env, { viewport: { width: 390, height: 664 } });
  const r = await page.evaluate(() => LT.suchen.STUFEN.map((c, i) => ({ lv: i + 1, blaetter: c.blaetter, ziele: c.z * c.karten, soll: LT.suchen.DAUER[i] })));
  // je Blatt: Zielkarte ansehen (1,5 s), Funde, Prüfblick (2 s), Übergang (0,7 s); Fehltipps und Nachgesuchtes 0,3 s je Ziel. Eingestellt an Läufen in Echtzeit.
  const min = r.map((x) => (x.blaetter * (1.5 + x.ziele * 1.75 + 2 + 0.7 + x.ziele * 0.3)) / 60);
  out.push(res('Dauer: Stufe 1 mindestens 3 Minuten, Stufe 8 höchstens 9', min[0] >= 3 && min[7] <= 9, min.map((x) => x.toFixed(1)).join(' ')));
  out.push(res('Dauer: Angabe für die Eltern weicht höchstens 1 Minute ab', min.every((m, i) => Math.abs(m - r[i].soll) <= 1), r.map((x, i) => `${x.lv}: ${min[i].toFixed(1)}/${x.soll}`).join(' ')));
  return out;
}

async function layout(env, { boot }) {
  const out = [], [w0, h0] = VIEWS[0];
  const page = await boot(env, { viewport: { width: w0, height: h0 } });
  await H.einrichten(page);
  let errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  for (const [w, h] of VIEWS) { errs = []; await eineGroesse(page, w, h, out); out.push(res(`${w}x${h}: keine Seitenfehler`, !errs.length, errs.slice(0, 3))); }
  return out;
}
async function eineGroesse(page, w, h, out) {
  for (const reduced of [false, true]) {
    await H.frisch(page, { viewport: { width: w, height: h } }); // Kind und Einstellungen wie frisch geladen
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    if (reduced) {
      const r = await page.evaluate(async () => {
        LT.test.start('suchen', 5); await new Promise((x) => setTimeout(x, 200)); LT.config.speed = 1;
        const k = document.querySelector('.su-karte').getAttribute('aria-label').replace('Gesucht: ', '');
        const f = [...document.querySelectorAll('.su-ding')].find((n) => n.getAttribute('aria-label') !== k); f.click();
        const a = getComputedStyle(f.querySelector('.su-bild')).animationName, mq = matchMedia('(prefers-reduced-motion: reduce)').matches; LT.config.speed = 0.02; LT.engine.stop(); return { a, mq };
      });
      out.push(res(`${w}x${h}: „Bewegung reduzieren“: Fehltipp nur blass, kein Wackeln`, !r.mq || r.a === 'su-blass', r));
      continue;
    }
    for (let lv = 1; lv <= 8; lv++) {
      const r = await page.evaluate(async (lv) => {
        LT.progress.setSetting('stage', 'vorschule'); LT.progress.setSetting('showText', false);
        LT.test.start('suchen', lv); await new Promise((x) => setTimeout(x, 200));
        const R = (n) => n.getBoundingClientRect(), W = innerWidth, H = innerHeight, bad = [];
        const top = Math.max(0, R(document.querySelector('.topbar')).bottom);
        const stage = R(document.querySelector('.stage'));
        const teile = [...document.querySelectorAll('.su-karte, .su-haken, .su-ding')];
        teile.forEach((n) => { const r = R(n); if (r.left < stage.left - 0.5 || r.top < top - 0.5 || r.right > stage.right + 0.5 || r.bottom > Math.min(H, stage.bottom) + 0.5) bad.push('Rand ' + n.className + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); if (r.width < 43.9 || r.height < 43.9) bad.push('klein ' + n.className + ' ' + r.width.toFixed(1) + 'x' + r.height.toFixed(1)); });
        // jedes Ziel ist in der Mitte wirklich antippbar (nichts liegt darüber)
        teile.forEach((n) => { const r = R(n), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!e || !n.contains(e)) bad.push('verdeckt ' + n.className + ' von ' + (e && e.className)); });
        // das Bild bleibt in seinem Feld
        document.querySelectorAll('.su-ding').forEach((n) => { const a = R(n), b = R(n.querySelector('.su-bild')); if (b.width > a.width + 1 || b.height > a.height + 1) bad.push('Bild größer als Feld'); });
        const flo = document.querySelector('.mascot'); if (flo) { const f = R(flo); teile.forEach((n) => { const r = R(n); if (r.left < f.right - 6 && r.right > f.left + 6 && r.top < f.bottom - 6 && r.bottom > f.top + 6) bad.push('unter Flo ' + n.className); }); }
        const dots = R(document.querySelector('.dots')); [...document.querySelectorAll('.topbar button')].forEach((n) => { const r = R(n); if (r.left < dots.right && r.right > dots.left && r.top < dots.bottom && r.bottom > dots.top) bad.push('Punkte über Knopf'); });
        if (document.documentElement.scrollWidth > W + 1) bad.push('waagerecht scrollbar');
        const f = document.querySelector('.su-feld'), p = R(document.querySelector('.su-papier'));
        const text = [...document.querySelectorAll('.su-buehne *')].flatMap((n) => [...n.childNodes].filter((x) => x.nodeType === 3 && /[a-zäöüß]/i.test(x.data))).length;
        const n = document.querySelectorAll('.su-ding').length, fuell = Math.max(p.width / f.clientWidth, p.height / f.clientHeight);
        return { bad: bad.slice(0, 5), text, n, soll: Math.min(LT.suchen.STUFEN[lv - 1].n, LT.suchen.platz(f.clientWidth - 10, f.clientHeight - 10)), fuell, total: LT.test.session().total, eng: f.classList.contains('su-eng'), sichtbar: document.querySelector('.bubble') && getComputedStyle(document.querySelector('.bubble')).display !== 'none' };
      }, lv);
      out.push(res(`${w}x${h}, Stufe ${lv}: alles sichtbar, antippbar, mindestens 44 px, nichts unter Flo`, !r.bad.length && !r.eng && !r.sichtbar && !r.text, r));
      out.push(res(`${w}x${h}, Stufe ${lv}: Blatt füllt die Bühne (${r.n} Dinge)`, r.n === r.soll && r.fuell > 0.8, r));
      await page.evaluate(() => LT.engine.stop());
    }
  }
}

module.exports = (teil) => (teil === 'logik' ? logik : teil === 'spielen' ? spielen : teil === 'dauer' ? dauer : layout);
