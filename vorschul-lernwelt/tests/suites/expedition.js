/* ==========================================================================
   Klasse 4 – Lese-Expedition (js/games/klasse4/lese-expedition*.js, css/k4-expedition.css, js/world3d/islands/kompass.js).
   Teil der Suite „klasse4“ (Jobs „expedition-…“): node tests/smoke.js --suite=klasse4 --job=expedition-logik --workers=1

   - logik:   Inhalte und Zusammenstellungen (tests/lint-expedition.js mit dem UNABHÄNGIGEN Prüfer), Gegenproben, Quelltext, Anmeldung, Gelesen-Merker (8 Wochen,
              zusammenführbar), Themenwahl, Stufen (Start, Obergrenze), Meldung an die Lesefertigkeiten, das Lese-Labor übernimmt nur einen Text
   - spielen0, spielen1: jede Stufe einmal ganz durch (Reihenfolge Lesen/Fragen, Zahl der Fragen, keine Frage beim Lesen, Rundenende)
   - ablauf:  Nachschauen, Fehlerführung, Zwischenstand und „Weitermachen?“, nichts Neues mehr da, Texte aus dem Lese-Labor zählen mit
   - welt:    2D-Karte und 3D-Kompass (Grundfläche frei)
   - layout0 … layout6: sieben Größen, alle Bildschirme und Frageformen
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open } = require('./profiles-lib');
const lint = require('../lint-expedition');
const regeln = require('../lib/expedition-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const GAME = 'lese-expedition';
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [[320, 568], [375, 667], [390, 664], [667, 320], [844, 390], [768, 1024], [1024, 768]];
const DATEIEN = ['css/k4-expedition.css', 'js/games/klasse4/lese-expedition-daten.js', 'js/games/klasse4/lese-expedition-tasks.js', 'js/games/klasse4/lese-expedition.js', 'js/world3d/islands/kompass.js'];

const starte = (page, level) => page.evaluate(([g, lv]) => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame(g, lv ? { from: 'area', level: lv } : { from: 'area' }); }, [GAME, level]);
/** Was ist zu sehen? */
const lage = (page) => page.evaluate(() => {
  const $ = (s) => document.querySelector(s), f = $('.lx-frage');
  return {
    ende: LT.test.state().ended, solver: LT.test.state().hasSolver, themen: document.querySelectorAll('.lx-karte[data-thema]').length, plan: document.querySelectorAll('.lx-karte[data-plan]').length,
    lesen: !!$('.lx-lesen'), frage: !!f, zwei: !!$('.lx-reiter'), art: f && f.className.match(/is-(pick|satz|order)/)[1], offen: !!(f && f.classList.contains('is-offen')), weiter: !!$('.lx-frage .k4-next'),
    rueck: !!$('.lx-antwort'), karte: !!$('.lx-abschluss'), kopf: $('.lx-kopf') && $('.lx-kopf').textContent, nr: $('.lx-nr') && $('.lx-nr').textContent, q: f && $('.ls-q').textContent,
    stoert: $('.lx-lesen') ? document.querySelectorAll('.ls-q, .ls-opt, .ls-step, .lx-schau, .ls-go').length : 0,
    runde: LT.engine.current && LT.engine.current.data ? JSON.parse(JSON.stringify(LT.engine.current.data)) : null,
  };
});
const loese = async (page) => { await page.evaluate(() => LT.test.solve()); await page.waitForTimeout(60); };
/** Weiterspielen, bis fn(lage) zutrifft */
async function bis(page, fn, max = 400) {
  for (let i = 0; i < max; i++) {
    const l = await lage(page);
    if (fn(l)) return l;
    if (l.ende) return null;
    if (l.solver) await loese(page); else await page.waitForTimeout(60);
  }
  return null;
}

module.exports = (part) => async function expedition(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Lese-Expedition: ' + name, ok, typeof reason === 'string' ? reason : JSON.stringify(reason)));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' | ')); } };
  const beobachte = (page) => { const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); return errs; };

  /* ======================= Inhalte ======================= */
  if (only('logik')) await guard('Inhalte', async () => {
    const r = lint.pruefe(12);
    add(`Inhalte: ${r.texte} neue Texte mit ${r.fragen} Fragen, ${r.themen} Themen, ${r.links} Verbindungsfragen (jede Antwort in beiden Texten belegt, falsche ausgeschlossen); jede mögliche Zusammenstellung je Stufe dauert 6 bis 18 Minuten`,
      r.bad.length === 0 && r.texte >= 12 && r.links >= 25 && r.zeilen.length === 8, r.bad.slice(0, 5).join(' | '));
    // Gegenproben: der Prüfer findet eingebaute Fehler
    const { LD } = lint.load(), known = lint.loadKnown(), mut = {};
    const probe = (name, fn, check) => { const L = JSON.parse(JSON.stringify(LD)); fn(L); mut[name] = check(L, known).length > 0; };
    const V = (L) => L.LINKS.find((l) => l.id === 'v-igel-storch');
    probe('Beleg fehlt', (L) => { V(L).ba = ['steht nirgends']; }, regeln.checkLinks);
    probe('richtige Antwort nur in einem Text gedeckt', (L) => { V(L).o[0] = '+Der Igel schläft, der Storch fliegt fort.|winterschlaf & quark'; }, regeln.checkLinks);
    probe('falsche Antwort steht im Text', (L) => { V(L).o[3] = '-Beide suchen Futter im Laub.|!laub'; }, regeln.checkLinks);
    probe('„nur Text A“ gilt auch für B', (L) => { V(L).o[2] = '-Beide leben in einem Nest.|a: nest'; }, regeln.checkLinks);
    probe('zwei richtige', (L) => { V(L).o[1] = V(L).o[0].replace('Der Igel', 'Ein Igel'); }, regeln.checkLinks);
    probe('Schreibfehler in der Frage', (L) => { V(L).f = 'Im Winter gibt es für Igel und Storrch wenig zu fressen. Was tun sie?'; }, regeln.checkLinks);
    probe('Text ohne Thema', (L) => { L.THEMEN.forEach((t) => { t.texte = t.texte.filter((x) => x !== 'sach-kakao'); }); }, regeln.checkThemen);
    probe('Schreibfehler im Text', (L) => { L.EXP[0].abs[0][0] = 'Ein Lachs beginnt sein Lehben in einem kühlen, klaren Bach.'; }, regeln.checkTexte);
    probe('Kennung doppelt vergeben', (L) => { L.EXP[0].id = 'sach-biber'; }, regeln.checkTexte);
    add('Der Prüfer hat Zähne: neun eingebaute Fehler werden gefunden', Object.keys(mut).length === 9 && Object.values(mut).every(Boolean), mut);
  });

  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const bad = [];
    DATEIEN.forEach((f) => {
      const s = read(f), code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      if (/:hover|infinite/.test(code)) bad.push(f + ' :hover/infinite');
      if (/100vh/.test(s) && !/100dvh/.test(s)) bad.push(f + ' vh ohne dvh');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      if (/\(\?<[=!]|\.at\(|replaceAll\(|structuredClone|\?\?=|\|\|=/.test(code)) bad.push(f + ' neue Sprachmittel');
      if (/localStorage|setInterval|Date\.now\(\) -/.test(code)) bad.push(f + ' eigener Speicher oder Uhr');
      if (/flyStar|cheer\(|sfx\./.test(code)) bad.push(f + ' Effekte in der ruhigen Übung');
    });
    const idx = read('index.html'), pos = (p) => idx.indexOf(p);
    const folge = ['klasse4/_k4.js', 'klasse4/lese-texte.js', 'klasse4/lese-expedition-daten.js', 'klasse4/lese-tasks.js', 'klasse4/lese-expedition-tasks.js', 'klasse4/lese-labor.js', 'klasse4/lese-expedition.js'].map(pos);
    if (!folge.every((x, i) => x > 0 && (!i || x > folge[i - 1]))) bad.push('index.html: Reihenfolge ' + folge);
    if (pos('css/k4-expedition.css') < pos('css/k4-lese.css') || pos('islands/kompass.js') < pos('islands/leselampe.js')) bad.push('index.html: Stylesheet oder 3D');
    add('Quelltext: kein Hover, keine Dauer-Bewegung, kein eigener Speicher, keine Uhr, keine Effekte, alte Safari-Versionen, Reihenfolge in index.html', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Logik im Browser ======================= */
  if (only('logik')) await guard('Logik', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    const o = await page.evaluate((g) => {
      const d = LT.games[g], K = LT.k4, G = K.lese, X = K.expedition, P = LT.progress.profile, W = 7 * 864e5, r = {};
      r.def = { ok: d.area === 'deutsch4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.levels === 8 && d.type === 'tasks' && d.noDemo && d.ruhig && d.festeStufe && d.weitermachen && !d.adaptive && d.parent.levels.length === 8 && d.parent.skill.length > 40 && d.parent.goal.length > 100 && d.parent.tip.length > 60,
        gezeigt: LT.gameShown(g), klasse1: LT.gameShown(g, 'klasse1'), insel: LT.shownGamesOfArea('deutsch4').map((x) => x.id).includes(g), offen: LT.unlock.isGameOpen(g),
        runden: [1, 2, 3, 4, 5, 6, 7, 8].map((l) => d.roundsFor(l)), dauer: [1, 2, 3, 4, 5, 6, 7, 8].map((l) => d.dauer(l)) };
      // Lese-Labor: eigene Texte; aus der Expedition nur „Der braune Geldbeutel“ auf den obersten Stufen
      const neu = new Set(G.EXP.map((t) => t.id));
      r.labor = { texte: G.TEXTS.length, items: G.items.length, fremd: Array.from(new Set(G.items.concat(...G.ids.map((id) => G.pool(id))).filter((i) => neu.has(i.t)).map((i) => i.t))), tief: G.items.filter((i) => neu.has(i.t) && i.k !== 'wort' && i.lv < 7).length };
      // Gelesen
      const jetzt = Date.now();
      r.frei0 = X.istFrei('sach-igel');
      X.merkeGelesen('sach-igel', jetzt);
      r.frei = [X.istFrei('sach-igel', jetzt), X.istFrei('sach-igel', jetzt + 8 * W - 1000), X.istFrei('sach-igel', jetzt + 8 * W)];
      P.k4.lx.r['sach-storch'] = jetzt + 1e12; // Uhr stand falsch
      r.zukunft = [X.istFrei('sach-storch', jetzt), X.gelesenAm('sach-storch', jetzt) === jetzt];
      const a = { k4: { v: 1, skills: {}, lx: { r: { 'sach-igel': 5, 'sach-lachs': 9 } } } }, b = { k4: { v: 1, skills: {}, lx: { r: { 'sach-igel': 7, 'erz-nebel': 3 } } } };
      const M = LT.merge, x = M.k4(a.k4, b.k4), y = M.k4(b.k4, a.k4), s = (v) => JSON.stringify(Object.keys(v.lx.r).sort().map((k) => [k, v.lx.r[k]]));
      r.merge = [s(x), s(x) === s(y), s(M.k4(x, x)) === s(x), s(M.k4(x, b.k4)) === s(x)];
      P.k4.lx = { r: [] }; r.kaputt = X.istFrei('sach-igel'); P.k4.lx = 'x'; r.kaputt = r.kaputt && X.istFrei('sach-igel'); X.merkeGelesen('sach-igel'); r.kaputt = r.kaputt && !X.istFrei('sach-igel');
      // Zitate: wörtliche Rede im zitierten Satz mit halben Anführungszeichen; Fortschritt, wenn die letzte Frage der Etappe schon beantwortet ist
      r.zitat = [G.zitat('„Weg da“, rief er.')];
      P.k4.lx = { r: {} };
      for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < 15; i++) {
        const e = X.baue(X.angebot(lv).themen[0], lv);
        e.ids.forEach((id) => e.q[id].forEach((q) => { const t = X.frage(id, q); if (/„[^“]*„/.test(t.rule || '')) r.zitat.push(t.rule); }));
        if (!i) r.stand = [d.geschafft({ i: 0, runde: { e }, daten: { l: 1, i: e.q[e.ids[0]].length } }), d.geschafft({ i: 0, runde: { e }, daten: { l: 1, i: 0 } }), d.standText({ i: e.ids.length, runde: { e } })];
      }
      // Themenwahl: drei Themen, nur Ungelesenes
      P.k4.lx = { r: {} };
      r.wahl = [];
      for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < 6; i++) {
        P.k4.lx = { r: {} };
        LT.util.shuffle(G.TEXTS.concat(G.EXP)).slice(0, i * 4).forEach((t) => X.merkeGelesen(t.id));
        const w = X.angebot(lv);
        if (!i && w.themen.length !== 3) r.wahl.push('Stufe ' + lv + ': ' + w.themen.length + ' Themen');
        if (!w.themen.length || new Set(w.themen.map((t) => t.thema)).size !== w.themen.length) r.wahl.push('Stufe ' + lv + ' leer oder doppelt');
        if (!w.bekannt && w.themen.some((t) => t.ids.some((id) => !X.istFrei(id)))) r.wahl.push('Stufe ' + lv + ' Gelesenes angeboten');
        if (w.bekannt !== !X.neuesDa(lv)) r.wahl.push('Stufe ' + lv + ' bekannt falsch');
      }
      // ein halb gelesenes Thema: lieber die nie gelesenen Texte
      P.k4.lx = { r: {} }; r.cap0 = X.levelCap();
      G.TEXTS.concat(G.EXP).forEach((t) => { if (t.ts >= 7) X.merkeGelesen(t.id); });
      r.cap1 = X.levelCap();
      G.TEXTS.concat(G.EXP).forEach((t) => X.merkeGelesen(t.id));
      r.cap2 = X.levelCap(); r.alles = X.angebot(4).bekannt && X.angebot(4).themen.length === 3; r.neu = X.neuesDa(1);
      P.k4.lx = { r: {} };
      // Startstufe
      P.k4.skills = {}; r.start = [X.startLevel()];
      G.ids.forEach((id) => { P.k4.skills[id] = { lv: 8, n: 9, ok: 9, streak: 0, t: 1, mx: 8 }; }); r.start.push(X.startLevel());
      G.ids.forEach((id) => { P.k4.skills[id] = { lv: 1, n: 9, ok: 9, streak: 0, t: 1, mx: 8 }; }); r.start.push(X.startLevel());
      // Meldung: richtig nur ab dem Stand, falsch nur bis zum Stand
      const set = (lv) => { P.k4.skills.lsinfo = { lv, n: 20, ok: 9, streak: 0, t: 1, mx: 8 }; };
      const t = (lv) => { const it = G.items.concat(G.expItems).find((i) => i.skill === 'lsinfo' && i.k === 'info' && i.lv === lv); return G.make(it); };
      r.melde = [];
      [[3, 2, true, false], [3, 3, true, true], [3, 5, true, true], [3, 2, false, true], [3, 3, false, true], [3, 5, false, false]].forEach(([stand, lv, ok, soll]) => { set(stand); const n = K.get('lsinfo').n; const war = X.melde(t(lv), ok); if (war !== soll || (K.get('lsinfo').n > n) !== soll) r.melde.push([stand, lv, ok, war]); });
      r.link = X.melde(X.linkFrage([K.ld.LINKS[0].id, 1]), true);
      // knappe Zeit: weniger Texte, keine Verbindungsfragen; veralteter Stand wird abgelehnt
      const w = X.angebot(6).themen[0], e = X.baue(w, 6, 2), voll = X.baue(w, 6, X.etappen(6));
      r.kurz = [e.ids.length, e.links.length, voll.ids.length, voll.links.length];
      const alt = JSON.parse(JSON.stringify(voll)); alt.ids[0] = 'gibt-es-nicht';
      r.gueltig = [X.gueltig(voll), X.gueltig(alt), X.gueltig(null), d.standOk({ runde: { e: alt } }), d.standOk({ runde: { e: voll } }), d.standOk({ runde: {} })];
      return r;
    }, GAME);
    add('Anmeldung: Sprach-Werkstatt, nur Lernstufe Klasse 4, frei, ruhige Übung mit fester Stufe und Zwischenstand, 8 Stufen, Elterntexte', o.def.ok && o.def.gezeigt && !o.def.klasse1 && o.def.insel && o.def.offen && o.def.runden.join() === '3,3,4,5,5,5,5,6', o.def);
    add('Dauer je Stufe: steigt, mindestens 6 und höchstens 18 Minuten (' + o.def.dauer.join(', ') + ')', o.def.dauer.every((m, i) => m >= 6 && m <= 18 && (!i || m >= o.def.dauer[i - 1])), o.def.dauer);
    add('Das Lese-Labor hat seine eigenen 59 Texte; von den Texten der Expedition kommt dort nur „Der braune Geldbeutel“ vor, und nur auf Stufe 7 und 8', o.labor.texte === 59 && o.labor.fremd.join() === 'erz-geldbeutel' && o.labor.tief === 0, o.labor);
    add('Zitate: wörtliche Rede im Satz steht in halben Anführungszeichen, nie „… „…', o.zitat.length === 1 && o.zitat[0] === '‚Weg da‘, rief er.', o.zitat.slice(0, 3));
    add('Stand: alle Fragen der ersten Etappe beantwortet = 1 fertig, sonst 0', o.stand.join('|') === '1|0|Alle Texte sind fertig, nur das Ende fehlt noch.', o.stand);
    add('Gelesen: gesperrt bis genau 8 Wochen danach; Stempel aus der Zukunft gilt als „jetzt“; beschädigter Merker stört nicht', o.frei0 && o.frei.join() === 'false,false,true' && o.zukunft.join() === 'false,true' && o.kaputt, o);
    add('Gelesen-Merker lässt sich zusammenführen (Vereinigung, spätester Stempel, Reihenfolge egal, wiederholbar)', o.merge[0] === '[["erz-nebel",3],["sach-igel",7],["sach-lachs",9]]' && o.merge.slice(1).every(Boolean), o.merge);
    add('Themenwahl: anfangs drei Themen auf jeder Stufe, Gelesenes nur, wenn es nichts Ungelesenes gibt (dann mit Hinweis)', o.wahl.length === 0 && o.alles && o.neu === false, o.wahl);
    add('Höchste Stufe mit Ungelesenem: sinkt, wenn die langen Texte gelesen sind; ist alles gelesen, bleibt die Stufe', o.cap0 === 8 && o.cap1 >= 1 && o.cap1 < 8 && o.cap2 === 8, [o.cap0, o.cap1, o.cap2]);
    add('Startstufe aus den Lesefertigkeiten (eine tiefer, 1 bis 6)', o.start[0] >= 1 && o.start[0] <= 3 && o.start[1] === 6 && o.start[2] === 1, o.start);
    add('Meldung an die Lesefertigkeit: richtig nur ab dem Stand des Kindes, falsch nur bis zum Stand; Verbindungsfragen gar nicht', o.melde.length === 0 && o.link === false, [o.melde, o.link]);
    add('Knappe Zeit: weniger Texte ohne Verbindungsfragen; ein Zwischenstand mit fehlendem Text wird abgelehnt', o.kurz.join() === '2,0,4,2' && o.gueltig.join() === 'true,false,false,false,true,true', [o.kurz, o.gueltig]);
    await page.context().close();
  });

  /* ======================= jede Stufe einmal ganz ======================= */
  for (const teil of [0, 1]) if (only('spielen' + teil)) for (let lv = 1 + teil * 4; lv <= 4 + teil * 4; lv++) await guard('Stufe ' + lv, async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 664 } });
    const errs = beobachte(page);
    await starte(page, lv);
    await page.waitForSelector('.lx-karte');
    const s = await page.evaluate((l) => LT.k4.expedition.STUFEN[l], lv);
    const spur = [], bad = [];
    let fragen = 0, links = 0, letzte = '', runde = null, hatThemen = 0, hatPlan = 0;
    for (let i = 0; i < 500; i++) {
      const l = await lage(page);
      if (l.ende) break;
      if (l.runde && l.runde.e) runde = l.runde;
      if (l.themen) hatThemen = l.themen;
      if (l.plan) hatPlan = l.plan;
      if (l.stoert) bad.push('beim Lesen steht eine Frage daneben');
      if (l.lesen && !/^Text \d von \d$/.test(l.kopf)) bad.push('beim Lesen steht mehr als „Text 1 von 3“: ' + l.kopf);
      const z = l.lesen ? 'L' + l.kopf : l.frage ? 'F' + l.kopf + l.q : l.rueck ? 'R' : l.karte ? 'K' : '';
      if (z && z !== letzte) {
        letzte = z;
        spur.push(z[0]);
        if (l.frage) { fragen++; if (l.zwei) links++; if (l.offen && l.art !== 'satz') bad.push('Text ist schon offen: ' + l.q); }
      }
      if (l.solver) await loese(page); else await page.waitForTimeout(50);
    }
    const muster = spur.join('');
    const soll = s.danach ? new RegExp(`^L{${s.n}}F+RK$`) : new RegExp(`^(LF+){${s.n}}RK$`);
    const o = await page.evaluate((g) => { const p = LT.progress.profile, f = Object.values((p.fokus && p.fokus.r) || {})[0]; return { g: LT.progress.game(g), f, stand: LT.fokus.zwischenstand.lesen(g), gelesen: Object.keys((p.k4.lx || {}).r || {}), ende: !!document.querySelector('.round-end.ruhig'), rekord: JSON.stringify(p.k4.rec || {}).includes(g) }; }, GAME);
    add(`Stufe ${lv} ganz gespielt: ${s.n} Texte, ${s.fragen}+${s.links} Fragen, ${s.danach ? 'erst alle Texte, dann die Fragen' : 'Fragen nach jedem Text'}, Rückblick, Abschlusskarte, ruhiges Ende; Texte gemerkt, Eintrag für die Eltern, kein Rekord`,
      hatThemen === 3 && hatPlan === 3 && soll.test(muster) && fragen === s.fragen + s.links && links === s.links && bad.length === 0 && errs.length === 0 && o.ende && !o.rekord && o.g.rounds === 1 && o.stand === null
        && o.f && o.f.e === 1 && o.f.gf === fragen && o.f.gs === fragen && o.f.me >= s.w[0] && runde && runde.e.ids.every((id) => o.gelesen.includes(id)) && o.gelesen.length === s.n,
      { muster, fragen, links, bad: bad.slice(0, 3), errs, o, hatThemen, hatPlan });
    await page.context().close();
  });

  /* ======================= Bedienung ======================= */
  if (only('ablauf')) await guard('Nachschauen und Fehler', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 664 } });
    const errs = beobachte(page);
    await starte(page, 3);
    const l0 = await bis(page, (l) => l.frage && l.art === 'pick' && !l.weiter);
    await page.waitForTimeout(450);
    // Leseposition: beim Lesen hinuntergerollt oder nicht – der Text öffnet an der gemerkten Stelle
    const auf = await page.evaluate(() => {
      const R = LT.engine.current.data, id = R.e.ids[0];
      R.pos[id] = 0.5;
      document.querySelector('.lx-schau').click();
      const b = document.querySelector('.ls-text'), max = b.scrollHeight - b.clientHeight;
      const r = { offen: !document.querySelector('.lx-buch').hidden, anteil: max > 4 ? b.scrollTop / max : 0.5, ex: document.querySelector('.lx-schau').getAttribute('aria-expanded') };
      document.querySelector('.lx-schau').click(); r.zu = document.querySelector('.lx-buch').hidden;
      document.querySelector('.lx-schau').click(); document.querySelector('.lx-schau').click();
      r.falsch = LT.engine.current.stats.wrong;
      return r;
    });
    add('Nachschauen: öffnet an der letzten Leseposition, klappt wieder zu, beliebig oft, zählt nie als Fehler', !l0.offen && auf.offen && Math.abs(auf.anteil - 0.5) < 0.05 && auf.ex === 'true' && auf.zu && auf.falsch === 0, auf);
    const falsch = () => page.evaluate(() => document.querySelector('.ls-opt:not([data-test-correct]):not(:disabled)').click());
    await falsch(); await page.waitForTimeout(150);
    const f1 = await page.evaluate(() => ({ offen: !document.querySelector('.lx-buch').hidden, tipp: document.querySelector('.lx-tipp').textContent, marke: document.querySelectorAll('.ls-p.is-hint').length, loesung: !!document.querySelector('.is-right, .is-ev'), frei: document.querySelectorAll('.ls-opt:not(:disabled)').length }));
    add('Erster Fehler: der Text öffnet sich mit markiertem Absatz, die Lösung bleibt offen, noch ein Versuch', f1.offen && /Noch nicht/.test(f1.tipp) && !f1.loesung && f1.frei === 3 && (f1.marke > 0 || !/Absatz|Strophe/.test(f1.tipp)), f1);
    await falsch(); await page.waitForTimeout(150);
    const f2 = await page.evaluate(() => ({ text: document.querySelector('.k4-fb.is-miss') && document.querySelector('.k4-fb.is-miss').textContent, right: document.querySelectorAll('.is-right').length, weiter: !!document.querySelector('.k4-next'), n: LT.engine.current.data.n, ok: LT.engine.current.data.ok }));
    await page.waitForTimeout(1500);
    const steht = await page.evaluate(() => !!document.querySelector('.k4-next'));
    add('Zweiter Fehler: Lösung mit Stelle, „Weiter“ nur auf Tipp (kein Weiterschalten von selbst), Frage zählt als nicht gleich gewusst', /Die Lösung/.test(f2.text) && f2.right === 1 && f2.weiter && steht && f2.n === 1 && f2.ok === 0, [f2, steht]);
    // Verbindungsfrage: zwei Reiter
    await bis(page, (l) => l.zwei && !l.weiter);
    await page.waitForTimeout(450);
    const z = await page.evaluate(() => {
      document.querySelector('.lx-schau').click();
      const sicht = () => [...document.querySelectorAll('.lx-buch .ls-text')].map((b) => b.offsetHeight > 0);
      const a = sicht(); document.querySelectorAll('.lx-reit')[1].click(); const b = sicht();
      document.querySelector('.ls-opt:not([data-test-correct])').click();
      return { a, b };
    });
    await page.waitForTimeout(200);
    const zf = await page.evaluate(() => [...document.querySelectorAll('.lx-buch .ls-text')].map((b) => b.querySelectorAll('.ls-p.is-hint').length));
    add('Verbindungsfrage: beide Texte über Reiter, nach dem Fehler ist in beiden Texten ein Absatz markiert', z.a.join() === 'true,false' && z.b.join() === 'false,true' && zf.length === 2 && zf.every((n) => n > 0), [z, zf]);
    // Rückblick und Karte
    await bis(page, (l) => l.rueck);
    await page.waitForTimeout(450);
    await page.click('.lx-antwort[data-hilft="nein"]');
    await page.waitForSelector('.lx-abschluss');
    const k = await page.evaluate(() => ({ t: document.querySelector('.lx-abschluss').textContent, texte: document.querySelectorAll('.lx-ab-texte li').length, R: LT.engine.current.data }));
    add('Abschlusskarte: Texte, Zahl der gleich richtigen Fragen, Plan mit Rückblick', k.texte === 3 && k.t.includes(`${k.R.ok} von ${k.R.n}`) && k.R.n === 14 && k.R.ok === 12 && /anderen Plan/.test(k.t) && k.R.hilft === 'nein', k);
    add('Keine Fehler in der Konsole (Bedienung)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  if (only('ablauf')) await guard('Zwischenstand', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 664 } });
    const errs = beobachte(page);
    for (const [lv, wo, name, satz] of [[2, (l) => l.lesen && /^Text 2/.test(l.kopf), 'mitten im zweiten Text', 'Einer von 3 Texten ist fertig.'], [5, (l) => l.lesen && /^Text 3/.test(l.kopf), 'Stufe 5: im dritten von vier Texten', '2 von 4 Texten hast du schon gelesen.'], [2, (l) => l.frage && /Frage 3/.test(l.nr) && !l.weiter, 'nach zwei Fragen', 'Den ersten Text hast du gelesen und schon 2 Fragen beantwortet.']]) {
      await starte(page, lv);
      await page.waitForSelector('.lx-karte');
      const vor = await bis(page, wo);
      await page.waitForTimeout(100);
      await page.evaluate(() => { document.querySelector('.topbar .btn-round, .topbar button').click(); });
      await page.waitForFunction(() => !LT.engine.current);
      await starte(page, lv);
      await page.waitForSelector('.wm-weiter');
      const steht = await page.evaluate(() => (document.querySelector('.wm-text') || {}).textContent);
      add(`„Weitermachen?“ sagt, was geschafft ist (${name})`, steht === satz, steht);
      await page.click('.wm-weiter');
      await page.waitForSelector('.lx-lesen, .lx-frage');
      const nach = await lage(page);
      add(`Weitermachen (${name}): gleiche Expedition, gleiche Stelle, gleicher Plan`, vor && nach.kopf === vor.kopf && nach.q === vor.q && JSON.stringify(nach.runde.e) === JSON.stringify(vor.runde.e) && nach.runde.plan === vor.runde.plan && nach.runde.n === vor.runde.n, [vor && vor.kopf, nach.kopf, vor && vor.q, nach.q]);
      const ende = await bis(page, (l) => l.karte);
      const summe = await page.evaluate(() => { const R = LT.engine.current.data; return [R.n, LT.k4.expedition.fragenZahl(R.e), R.ok]; });
      add(`… und bis zum Ende gespielt: jede Frage zählt genau einmal (${name})`, !!ende && summe[0] === summe[1] && summe[2] === summe[1], summe);
      await loese(page);
      await page.waitForFunction(() => LT.test.state().ended);
      await page.evaluate(() => { const b = document.querySelector('.round-end'); if (b) b.remove(); LT.engine.stop && LT.engine.stop(); });
    }
    add('Keine Fehler in der Konsole (Zwischenstand)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  if (only('ablauf')) await guard('Nichts Neues', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 390, height: 664 } });
    await page.evaluate(() => { const G = LT.k4.lese; G.TEXTS.concat(G.EXP).forEach((t) => LT.k4.expedition.merkeGelesen(t.id)); });
    await starte(page, 2);
    await page.waitForSelector('.lx-karte');
    const h = await page.evaluate(() => [document.querySelector('.lx-hinweis') && document.querySelector('.lx-hinweis').textContent, document.querySelectorAll('.lx-karte').length]);
    add('Alles schon gelesen: die Expedition sagt es und bietet Bekanntes zum Wiederlesen', /schon gelesen/.test(h[0] || '') && h[1] === 3, h);
    // das Lese-Labor meldet seine Texte ebenfalls als gelesen
    const p2 = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real' });
    await p2.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.app.startGame('lese-labor', { from: 'area' }); });
    await p2.waitForSelector('.k4-mix');
    for (let i = 0; i < 40; i++) { if (await p2.evaluate(() => Object.keys(((LT.progress.profile.k4 || {}).lx || {}).r || {}).length)) break; await p2.evaluate(() => { if (LT.test.state().hasSolver) LT.test.solve(); }); await p2.waitForTimeout(100); }
    const n = await p2.evaluate(() => Object.keys(((LT.progress.profile.k4 || {}).lx || {}).r || {}).length);
    add('Im Lese-Labor gelesene Texte gelten auch hier als gelesen', n >= 1, n);
    await p2.context().close();
    await page.context().close();
  });

  /* ======================= Insel 2D und 3D ======================= */
  if (only('welt')) await guard('Insel 2D', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width: 844, height: 390 } });
    const errs = beobachte(page);
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('deutsch4'); });
    await page.waitForSelector('.game-card');
    await page.evaluate(() => { [...document.querySelectorAll('.game-card')].find((n) => n.getAttribute('aria-label') === 'Lese-Expedition').click(); });
    await page.waitForSelector('.lx-karte', { timeout: 6000 }).catch(() => {});
    const o = await page.evaluate(() => [LT.engine.current && LT.engine.current.id, document.querySelectorAll('.lx-karte').length]);
    add('2D-Insel: die Karte „Lese-Expedition“ startet die Themenwahl', o[0] === GAME && o[1] === 3 && !errs.length, [o, errs]);
    await page.context().close();
  });
  if (only('welt')) await guard('Insel 3D', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real&3d=1', viewport: { width: 1024, height: 768 } });
    const errs = beobachte(page), SLOW = { timeout: 90000 };
    await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
    const an = await page.evaluate(() => LT.w3d.start());
    await page.waitForFunction(() => LT.w3d.stats.frames >= 2, null, SLOW).catch(() => {});
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('deutsch4'); });
    await page.waitForSelector('.game-card');
    const f0 = await page.evaluate(() => LT.w3d.stats.frames);
    await page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW).catch(() => {});
    const V = await page.evaluate(() => {
      const isl = LT.w3d.islands.deutsch4, root = isl && (isl.group || isl), THREE = LT.w3d.THREE || window.THREE;
      root.updateMatrixWorld(true);
      const alle = root.children.filter((c) => c.name === 'kompass'), me = alle[0];
      if (!me) return { err: 'kein Kompass' };
      const b = new THREE.Box3().setFromObject(me), m = 0.1, treffer = [];
      root.children.forEach((c) => {
        if (c === me || c.name === 'wiese') return;
        let n = 0;
        c.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const pos = o.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (v.x > b.min.x - m && v.x < b.max.x + m && v.z > b.min.z - m && v.z < b.max.z + m && v.y > b.min.y + 0.15) n++; } });
        if (n) treffer.push([c.name, n]);
      });
      return { n: alle.length, w: b.max.x - b.min.x, h: b.max.y - b.min.y, treffer, lampe: root.children.filter((c) => c.name === 'leselampe').length, mesh: me.isMesh || me.children.length };
    });
    await page.waitForFunction(() => LT.w3d.reise && LT.w3d.reise.szene && LT.w3d.reise.szene(), null, SLOW).catch(() => {});
    const St = await page.evaluate((g) => { const S = LT.w3d.reise.szene(); if (!S) return null; const o = S.stationen.find((x) => x.info.game === g); return { da: !!o, zeichen: S.zeichen.includes('🧭'), schild: !!document.querySelector(`.insel3d-schild[data-game="${g}"]`) }; }, GAME);
    add('3D-Weg der Insel: eigene Station mit Kompass (kein Ersatzbild) und Schild', !!St && St.da && St.zeichen && St.schild, St);
    add('3D-Insel: genau ein Kompass, klein, auf freiem Platz (kein Eckpunkt eines anderen Wahrzeichens darüber), Leselampe bleibt, keine Fehler', an === true && !V.err && V.n === 1 && V.w < 1.2 && V.h < 1.6 && !V.treffer.length && V.lampe === 1 && !errs.length, [an, V, errs]);
    await page.context().close();
  });

  /* ======================= Layout ======================= */
  const PRUEFE = (label) => {
    const W = innerWidth, H = innerHeight, bad = [], $$ = (s) => [...document.querySelectorAll(s)], R = (n) => n.getBoundingClientRect(), st = document.querySelector('.stage');
    if (document.documentElement.scrollWidth > W + 1 || st.scrollWidth > st.clientWidth + 1) bad.push('rollt seitlich ' + st.scrollWidth + '>' + st.clientWidth);
    const flo = LT.ui.mascot(); if (flo && !flo.classList.contains('hidden')) bad.push('Flo steht im Bild');
    const alt = st.scrollTop, sb = R(st);
    $$('.stage button').filter((n) => n.offsetWidth > 0).forEach((n) => {
      const nm = n.className + ' „' + n.textContent.slice(0, 24) + '“';
      if (n.offsetWidth < 43.5 || n.offsetHeight < 43.5) bad.push(nm + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight);
      if (n.scrollWidth > n.clientWidth + 1) bad.push(nm + ' Text ragt heraus');
      let gut = false;
      for (const block of ['nearest', 'center']) { n.scrollIntoView({ block }); const r = R(n); if (r.left >= -1 && r.right <= W + 1 && r.top >= sb.top - 1 && r.bottom <= Math.min(H, sb.bottom) + 1) { gut = true; break; } }
      if (!gut) { const r = R(n); bad.push(nm + ' nicht ganz ins Bild zu rollen ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); }
    });
    $$('.stage .ls-p, .stage .ls-q, .stage .ls-opt, .stage .ls-step, .stage .lx-karte-t span, .stage .lx-ab-texte li').forEach((n) => { if (n.offsetWidth > 0 && parseFloat(getComputedStyle(n).fontSize) < 15) bad.push('Schrift zu klein ' + n.className + ' ' + getComputedStyle(n).fontSize); });
    $$('.stage .ls-text, .stage .k4-fb, .stage .ls-side, .stage .lx-kopf, .stage .lx-abschluss, .stage .lx-hinweis').forEach((n) => { if (!n.offsetWidth) return; const r = R(n); if (r.left < -1 || r.right > W + 1) bad.push(n.className + ' seitlich'); });
    $$('.lx-buch .ls-text').forEach((n) => { if (n.offsetWidth && n.clientHeight < 80 && n.scrollHeight > n.clientHeight + 4) bad.push('Text zu niedrig ' + n.clientHeight); });
    $$('.stage *').forEach((n) => { const c = getComputedStyle(n); if (c.animationName !== 'none' && c.animationIterationCount.includes('infinite')) bad.push('Dauer-Bewegung ' + n.className); });
    st.scrollTop = 0; const erste = st.querySelector('.lx-wahl, .ls-wrap'); if (erste && R(erste).top < sb.top - 2) bad.push('oben abgeschnitten');
    st.scrollTop = alt; document.querySelectorAll('.ls-side').forEach((s) => { s.scrollTop = 0; });
    return bad.map((b) => label + ': ' + b);
  };
  for (let vi = 0; vi < VIEWS.length; vi++) if (only('layout' + vi)) await guard('Layout ' + VIEWS[vi].join('×'), async () => {
    const [width, height] = VIEWS[vi];
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real', viewport: { width, height } });
    const errs = beobachte(page), bad = [], gesehen = {};
    const pr = async (label) => { gesehen[label] = 1; await page.waitForTimeout(60); (await page.evaluate(PRUEFE, label)).forEach((b) => bad.push(b)); };
    // längster Text der Verbindungsfragen, damit auch der ungünstigste Fall geprüft ist
    await page.evaluate(() => { const X = LT.k4.expedition, alt = X.linksVon; X.linksVon = (ids) => alt(ids).sort((a, b) => b.f.length - a.f.length); });
    for (const lv of [3, 8]) {
      await starte(page, lv);
      await page.waitForSelector('.lx-karte');
      for (let i = 0; i < 500; i++) {
        const l = await lage(page);
        if (l.ende) break;
        const art = l.themen ? 'Themen' : l.plan ? 'Plan' : l.lesen ? 'Lesen' : l.rueck ? 'Rückblick' : l.karte ? 'Karte' : l.frage && !l.weiter ? (l.zwei ? 'Verbindung' : l.art) : '';
        const name = art && art + ' (Stufe ' + lv + ')';
        if (name && !gesehen[name]) {
          await pr(name);
          if (l.frage) {
            await page.waitForTimeout(400);
            if (l.art !== 'satz') { await page.evaluate(() => document.querySelector('.lx-schau').click()); await pr(name + ' offen'); }
            const falsch = (art2) => page.evaluate((a) => {
              const $ = (s) => document.querySelector(s);
              if (a === 'pick') $('.ls-opt:not([data-test-correct]):not(:disabled)').click();
              else if (a === 'satz') { const u = [...document.querySelectorAll('.ls-u')]; const t = LT.engine.current.data; void t; (u[u.length - 1].classList.contains('is-ev') ? u[0] : u[u.length - 1]).click(); $('.ls-go').click(); }
              else { for (let k = 0; k < 6; k++) { const s = [...document.querySelectorAll('.ls-pool .ls-step')]; if (!s.length) break; s[s.length - 1].click(); } $('.ls-go').click(); }
            }, art2);
            await falsch(l.art); await page.waitForTimeout(80);
            if (!(await lage(page)).weiter) { await pr(name + ' nach Fehler'); await falsch(l.art); await page.waitForTimeout(80); }
            await pr(name + ' Lösung');
          }
        }
        if (l.solver) await loese(page); else await page.waitForTimeout(50);
      }
      await page.evaluate(() => { const b = document.querySelector('.round-end'); if (b) b.remove(); });
    }
    const arten = ['Themen', 'Plan', 'Lesen', 'pick', 'Verbindung', 'Rückblick', 'Karte'].filter((a) => !gesehen[a + ' (Stufe 3)'] || !gesehen[a + ' (Stufe 8)']);
    add(`Layout ${width}×${height}: ${Object.keys(gesehen).length} Bildschirme (Wahl, Lesen, Fragen zu/offen/nach Fehler/Lösung, Rückblick, Karte): alles erreichbar, Ziele ≥ 44 px, nichts seitlich, Flo nicht im Weg, keine Dauer-Bewegung`,
      bad.length === 0 && arten.length === 0 && errs.length === 0, bad.slice(0, 5).join(' | ') + ' fehlt: ' + arten + ' ' + errs.join(' | '));
    await page.context().close();
  });

  return out;
};
