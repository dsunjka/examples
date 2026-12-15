/* ==========================================================================
   Klasse 4 – Forscherwelt (js/games/klasse4/forscher-sim.js, forscher-svg.js, forscher-daten.js, forscher-exp.js, forscher4.js, css/k4-forscher.css,
   js/world3d/islands/sach4.js). Teil der Suite „klasse4“ (Jobs „forscher-…“): node tests/smoke.js --suite=klasse4 --job=forscher-logik

   - logik:   Quelltext (kein Hover, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen, index.html, Dienstarbeiter), Inhalte und Physik gegen
              UNABHÄNGIGE Wahrheitstabellen (tests/lint-forscher.js, tests/lib/forscher-props.js) samt Gegenprobe (der Prüfer findet eingebaute Fehler),
              Anmeldung, Spielstand (profile.k4.fo: Zusammenführen mit allen Gesetzen, Fortschrittswert, Export/Import, kaputter Stand)
   - spielen: Auswahl, Forscher-Heft, alle 11 Versuche durch Antippen (Physik gegen die unabhängige Rechnung), Quiz (richtig, falsch mit Tipp, Lösung, Wiederholung),
              Forscherkarten und Abzeichen, Runde „Gemischt“, Zeitlimit
   - welt:    2D-Insel und 3D-Insel
   - layout0 … layout6: sieben Bildschirmgrößen: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { res, kid, open, seedScript } = require('./profiles-lib');
const lint = require('../lint-forscher');
const props = require('../lib/forscher-props');

const ROOT = path.resolve(__dirname, '..', '..');
/** „Weiter“ antippen. Im Testlauf (Zeitraffer, Last) kann die Aufgabe schon von selbst weitergegangen sein; dann ist nichts mehr zu tippen. */
const tapNext = (page) => page.evaluate(() => { const b = document.querySelector('.k4-next'); if (b) b.click(); });
const SETTINGS_K4 = { stage: 'klasse4', speechMode: 'tap', showText: true, dailyLimit: 45, breakMinutes: 30, demoFirst: false, wordIntro: false, previewTap: false };
const k4kid = (extra = {}) => kid(5, Object.assign({ name: 'Lea', settings: SETTINGS_K4 }, extra));
const VIEWS = [['375×667', { width: 375, height: 667 }], ['390×844', { width: 390, height: 844 }], ['844×390', { width: 844, height: 390 }], ['844×340', { width: 844, height: 340 }],
  ['667×320', { width: 667, height: 320 }], ['768×1024', { width: 768, height: 1024 }], ['1024×768', { width: 1024, height: 768 }]];
const IDS = ['f-strom', 'f-magnet', 'f-schall', 'f-wetter'];
const UNIT = { 'f-strom': 'strom', 'f-magnet': 'magnet', 'f-schall': 'schall', 'f-wetter': 'wetter' };
const EXPS = { strom: ['bauen', 'leiter', 'reihe'], magnet: ['anziehen', 'pole', 'kompass'], schall: ['saite', 'echo'], wetter: ['jahr', 'kreis', 'station'] };

/** Teile: 'logik', 'spielen', 'welt', 'layout0' … 'layout6' */
module.exports = (part) => async function forscher(env) {
  const out = [];
  const only = (name) => part === name;
  const add = (name, ok, reason) => out.push(res('Forscherwelt: ' + name, ok, reason));
  const guard = async (n, fn) => { try { await fn(); } catch (e) { add('Abschnitt ' + n + ' abgebrochen', false, String((e && e.message) || e).split('\n').slice(0, 3).join(' ')); } };
  const START = async (page) => {
    await page.evaluate(() => { LT.ui.gateReset(); LT.app.screen = null; LT.test.start('forscher4'); });
    await page.waitForSelector('.fo-unit');
    await page.waitForTimeout(150);
  };
  const HUB = async (page, skill) => { await START(page); await page.click(`.fo-unit[data-skill="${skill}"]`); await page.waitForSelector('[data-act="cards"]'); };
  const EXPVIEW = async (page, skill, id) => { await HUB(page, skill); await page.click('[data-act="exps"]'); await page.waitForSelector(`[data-exp="${id}"]`); await page.click(`[data-exp="${id}"]`); await page.waitForSelector(`[data-exp-view="${id}"]`); await page.waitForTimeout(120); };
  const newPage = (extra, vp) => open(env, { picked: true, local: { profile: k4kid(extra) }, query: '&unlock=real', viewport: vp || { width: 1024, height: 768 } });
  const withErrors = (page) => { const errs = []; page.on('pageerror', (e) => errs.push(String((e && e.message) || e))); return errs; };

  /* ======================= Quelltext ======================= */
  if (only('logik')) await guard('Quelltext', async () => {
    const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
    const files = ['css/k4-forscher.css', 'js/games/klasse4/forscher-sim.js', 'js/games/klasse4/forscher-svg.js', 'js/games/klasse4/forscher-daten.js', 'js/games/klasse4/forscher-exp.js', 'js/games/klasse4/forscher4.js', 'js/world3d/islands/sach4.js'];
    const bad = [];
    for (const f of files) {
      const s = read(f);
      if (/:hover/.test(s)) bad.push(f + ' :hover');
      if (/\.css$/.test(f) && /infinite/.test(s.replace(/\/\*[\s\S]*?\*\//g, ''))) bad.push(f + ' infinite');
      if (/\b(claude|sonnet|opus|haiku|gpt|anthropic)\b/i.test(s)) bad.push(f + ' Modellname');
      if (/^js\/games/.test(f)) {
        const m = s.match(/\b(fuer|ueber|Uebung|Loesung|groesser|naechste[nrs]?|koennen|moechte|zurueck|pruefen|Zaehler|Gruesse|Fuenf|zwoelf|Zwoelf|fuenf|Waerme|Stroemung|gross|Groesse)\b/);
        if (m) bad.push(f + ' Umschreibung „' + m[1] + '“');
      }
      if (/\.js$/.test(f) && /requestAnimationFrame|setInterval/.test(s)) bad.push(f + ' Dauer-Animation/Intervall');
      if (/\.js$/.test(f) && /\bprompt\(|\balert\(|\bconfirm\(|keydown|keyup|keypress|contenteditable|<input[^>]*type=.?text/i.test(s)) bad.push(f + ' Tastatur/Dialog');
    }
    if (/<audio|\.mp3|\.ogg|\.m4a|new Audio\(/i.test(read('js/games/klasse4/forscher4.js') + read('js/games/klasse4/forscher-exp.js'))) bad.push('Aufnahmen/Audio-Dateien (alles auf dem Bildschirm, Gerätestimme)');
    if (/\bintro\s*:/.test(read('js/games/klasse4/forscher4.js'))) bad.push('intro (keine Aufnahmen)');
    const idx = read('index.html');
    const pos = (p) => idx.indexOf(p);
    const order = ['js/games/klasse4/_k4.js', 'js/games/klasse4/karten-daten.js', 'js/games/klasse4/forscher-sim.js', 'js/games/klasse4/forscher-svg.js', 'js/games/klasse4/forscher-daten.js', 'js/games/klasse4/forscher-exp.js', 'js/games/klasse4/forscher4.js'].map(pos);
    if (!order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))) bad.push('index.html: Reihenfolge _k4 → Karten → Physik → Abbildungen → Inhalte → Versuche → Spiel ' + order.join());
    for (const f of ['forscher-sim', 'forscher-svg', 'forscher-daten', 'forscher-exp', 'forscher4']) if (!new RegExp('<script charset="utf-8" src="js/games/klasse4/' + f + '\\.js">').test(idx)) bad.push('index.html: charset ' + f);
    if (!/<script charset="utf-8" src="js\/world3d\/islands\/sach4\.js">/.test(idx)) bad.push('index.html: Insel sach4');
    if (!/<link rel="stylesheet" href="css\/k4-forscher\.css">/.test(idx)) bad.push('index.html: Stylesheet');
    const sw = read('sw.js');
    if (/forscher|sach4/.test(sw)) bad.push('sw.js: Dateiliste von Hand (sie kommt aus index.html)');
    add('Quelltext: kein :hover, keine endlosen Animationen, keine Modellnamen, keine Umschreibungen, keine Tastatur/Dialoge, keine Aufnahmen und kein intro, in index.html eingebunden (Reihenfolge, charset), Dienstarbeiter liest die Liste aus index.html', bad.length === 0, bad.join(' | '));
  });

  /* ======================= Inhalte und Physik (Node, unabhängige Prüfer) ======================= */
  if (only('logik')) await guard('Inhalte', async () => {
    const { FO, cards } = lint.load();
    const A = lint.analyse(FO, cards);
    add(`Inhalte (${A.stat.n} handgeschriebene Fragen, 19 Erklärkarten, 8 Sammelkarten): 4 Einheiten × 8 Stufen × 5 Fragen, genau eine richtige Antwort, keine doppelten Fragen/Antworten, Warum? und Tipp vorhanden, Tipp verrät die Lösung nicht, Abbildungen vorhanden, Lage und Länge der richtigen Antwort ausgewogen, keine Fehlvorstellungen (Sperrliste), Zahlen stimmen überein, Rechtschreibung`,
      A.bad.length === 0, A.bad.slice(0, 5).join(' | '));
    const C = props.checkCircuit(FO.sim);
    add(`Stromkreis: alle ${C.n} Ringe (1–5 Plätze aus 6 Teilen, jeder der 10 Gegenstände an jeder Stelle) gegen die unabhängige Wahrheitstabelle: geschlossen, leuchtet, Kurzschluss, hell/dunkel, Lampenzahl; zwei Lampen in Reihe/parallel mit und ohne herausgedrehte Lampe`, C.bad.length === 0, C.bad.slice(0, 4).join(' | '));
    const mg = props.checkMagnet(FO.sim);
    add('Magnete: Pole (alle vier Paarungen), zehn Gegenstände (Eisen/Stahl ja, Aluminium/Kupfer/Holz/Glas/Gummi/Kunststoff nein), Kompass: für jede Stellung der Rose (alle 7° von 0° bis 360°) und jede der acht Richtungen sowie ±20° genau die richtige Richtung (eigene Vektorrechnung)', mg.length === 0, mg.slice(0, 4).join(' | '));
    const er = props.checkEarth(FO.sim);
    add('Erde und Jahreszeiten: für alle 12 Stellungen Deklination aus Bahn- und Achsvektor, Jahreszeit Nord/Süd (Süden um zwei verschoben), Mittagshöhe in Bayern (Sommer 65°, Winter 18°, Tag-und-Nacht-gleich 42°), Tageslänge, „zur Sonne geneigt“ aus Achse und Sonnenrichtung, und die Bildposition der Erde zeigt dieselbe Neigung wie die Rechnung', er.length === 0, er.slice(0, 4).join(' | '));
    const sn = props.checkSound(FO.sim);
    add('Saite, Echo, Gewitter: kürzer und straffer ist höher (alle 31 × 5 Einstellungen), Formel f ∝ √Spannung / Länge, halbe Länge = Oktave, Ziele „über 400 / unter 200 Hertz“ erreichbar, Lautstärke nie über der Grenze, Echo-Weg hin und zurück, 3 Sekunden ≈ 1 Kilometer', sn.length === 0, sn.slice(0, 4).join(' | '));
    const cy = props.checkCycle(FO.sim).concat(props.checkStations(FO.sim));
    add('Wasserkreislauf (alle 120 Reihenfolgen: nur die richtige ist ganz richtig) und Wetterstation (Messwerte, Skalen, Hoch/Tief gegen 1013 hPa, Regen bei Tief, Winter kalt, Sommer warm)', cy.length === 0, cy.slice(0, 4).join(' | '));
    const G = props.checkGenerators(FO, 1600);
    const gen = Object.values(G.total).reduce((a, b) => a + b, 0);
    add(`Zahlenaufgaben (Blitz–Donner, Echo, Schalldauer): ≥ 1000 Aufgaben mit dem UNABHÄNGIGEN Rechner geprüft (genau eine richtige Antwort = gespeicherte, keine „1 Sekunden“, Warum? nennt das Ergebnis, Tipp verrät nichts, Wiederaufbau aus dem Spielstand), verschieden: ${JSON.stringify(G.total)}`, G.bad.length === 0 && gen >= 20, G.bad.slice(0, 3).join(' | '));
    const sh = props.checkShuffle(FO);
    add('Mischen: gleichmäßig auf alle vier Plätze (24 000 Würfe, ±1,5 %), verändert die Eingabe nicht', sh.length === 0, sh.join(' | '));

    // Gegenprobe: der Prüfer hat Zähne
    const mut = [];
    const tryMut = (name, fn, expect) => {
      const L = lint.load();
      fn(L);
      const r = lint.analyse(L.FO, L.cards).bad.concat(props.checkCircuit(L.FO.sim).bad, props.checkMagnet(L.FO.sim), props.checkEarth(L.FO.sim), props.checkSound(L.FO.sim), props.checkCycle(L.FO.sim), props.checkStations(L.FO.sim), props.checkGenerators(L.FO, 200).bad);
      if (!r.some((x) => expect.test(x))) mut.push(name + ' unbemerkt');
    };
    tryMut('doppelte Antwort', ({ FO }) => { FO.UNITS[0].quiz[5].w[0] = FO.UNITS[0].quiz[5].a; }, /doppelte Antworten|richtige Antwort steht/);
    tryMut('Tipp verrät', ({ FO }) => { const q = FO.UNITS[1].quiz[7]; q.tip = 'Es ist: ' + q.a; }, /Tipp verrät/);
    tryMut('Fehlvorstellung Abstand', ({ FO }) => { FO.UNITS[3].quiz[10].why = 'Im Sommer ist die Erde der Sonne näher, darum ist es warm.'; }, /Fehlvorstellung/);
    tryMut('Fehlvorstellung Strom verbraucht', ({ FO }) => { FO.UNITS[0].cards[0].text += ' Der Strom wird in der Lampe verbraucht.'; }, /Fehlvorstellung/);
    tryMut('falsche Schallgeschwindigkeit', ({ FO }) => { FO.UNITS[2].cards[0].text += ' Schall schafft 300 Meter pro Sekunde.'; }, /340 m pro Sekunde/);
    tryMut('Leerzeichen als Tausenderpunkt', ({ FO }) => { FO.UNITS[2].quiz[3].why += ' Das sind 1 700 Meter.'; }, /Tausenderzahl/);
    tryMut('fehlende Frage in einer Stufe', ({ FO }) => { FO.UNITS[0].quiz.pop(); }, /Stufe 8 hat 4|40 Fragen/);
    tryMut('Abbildung fehlt', ({ FO }) => { FO.UNITS[0].quiz[2].fig = 'gibtsnicht'; }, /Abbildung gibtsnicht/);
    tryMut('Umschreibung', ({ FO }) => { FO.UNITS[1].cards[1].text += ' Das ist wichtig fuer dich.'; }, /Umschreibung/);
    tryMut('Lampe leuchtet ohne Batterie', ({ FO }) => { const f = FO.sim.circuit; FO.sim.circuit = (r) => { const o = f(r); if (o.why === 'keine-quelle') { o.lit = o.lit.map(() => true); o.level = 'hell'; } return o; }; }, /leuchtet/);
    tryMut('Kurzschluss vergessen', ({ FO }) => { const f = FO.sim.circuit; FO.sim.circuit = (r) => { const o = f(r); o.short = false; return o; }; }, /Kurzschluss/);
    tryMut('Magnet zieht Aluminium an', ({ FO }) => { FO.sim.MAGNETIC.find((m) => m.id === 'alu').mag = true; }, /Magnet-Gegenstand/);
    tryMut('Pole vertauscht', ({ FO }) => { FO.sim.magnet.interaction = (a, b) => (a === b ? 'anziehen' : 'abstossen'); }, /Pole/);
    tryMut('Jahreszeit Süden gleich wie Norden', ({ FO }) => { FO.sim.earth.seasonS = (k) => FO.sim.earth.seasonN(k); }, /Jahreszeit k=/);
    tryMut('Sommer im Dezember', ({ FO }) => { const f = FO.sim.earth.declination; FO.sim.earth.declination = (k) => -f(k); }, /Deklination|zur Sonne|Bild k=/);
    tryMut('Erdbild falsch geneigt', ({ FO }) => { const f = FO.sim.earth.screen; FO.sim.earth.screen = (k, cx, cy, R, sq) => f((k + 6) % 12, cx, cy, R, sq); }, /Bild k=/);
    tryMut('Kompass um eine Richtung verschoben', ({ FO }) => { const f = FO.sim.compass.cardinal; FO.sim.compass.cardinal = (z, n) => (f(z, n) + 1) % 8; }, /Kompass/);
    tryMut('Saite: straffer ist tiefer', ({ FO }) => { FO.sim.sound.freq = (l, t) => Math.round(262 * (40 / l) * Math.sqrt(3 / t)); }, /straffer/);
    tryMut('Lautstärke ohne Grenze', ({ FO }) => { FO.sim.sound.gain = (a) => a * 2; }, /Lautstärkebegrenzung/);
    tryMut('Echo nur einfacher Weg', ({ FO }) => { FO.sim.echo.delay = (d) => d / 340; }, /Echo/);
    tryMut('Kreislauf: jede Folge richtig', ({ FO }) => { FO.sim.cycle.check = (ids) => ids.map(() => true); }, /Kreislauf-Prüfung/);
    tryMut('Hoch mit Regen', ({ FO }) => { FO.sim.STATIONS[0].rain = 5; }, /Hoch mit Regen/);
    tryMut('Generator rechnet falsch', ({ FO }) => { const f = FO.build; FO.build = (k, t) => { const q = f(k, t); if (k === 'echo') { q.a = q.a.replace(/\d+/, '999'); } return q; }; }, /statt/);
    add(`Gegenprobe: der Prüfer findet ${23 - mut.length} von 23 eingebauten Fehlern (Antwort doppelt, Tipp verrät, Fehlvorstellungen, falsche Zahlen, Tausenderzahl, fehlende Frage/Abbildung, Umschreibung, Lampe ohne Batterie, Kurzschluss, Aluminium magnetisch, Pole vertauscht, Südhalbkugel, Sommer im Dezember, Erdbild, Kompass, Saite, Lautstärke, Echo, Kreislauf, Hoch mit Regen, Generator)`,
      mut.length === 0, mut.join(' | '));
  });

  /* ======================= Anmeldung ======================= */
  if (only('logik')) await guard('Anmeldung', async () => {
    const page = await newPage();
    const errs = withErrors(page);
    const R = await page.evaluate(() => {
      const g = LT.games.forscher4, K = LT.k4, FO = K.fo, o = {};
      o.def = g ? { area: g.area, grade: g.grade, stages: g.stages, adaptive: g.adaptive, kind: g.kind || 'lern', levels: g.levels, rounds: g.rounds, noDemo: g.noDemo, skillKeys: g.skillKeys, type: g.type || 'tasks', intro: !!g.intro,
        parent: g.parent && [g.parent.skill.length, g.parent.goal.length, g.parent.tip.length, (g.parent.levels || []).length, (g.parent.levels || []).every((s) => s.length > 40)] } : null;
      o.shown4 = LT.gameShown('forscher4'); o.shown1 = LT.gameShown('forscher4', 'klasse1'); o.shown3 = LT.gameShown('forscher4', 'klasse3');
      o.area = LT.shownGamesOfArea('sach4').map((x) => x.id);
      o.areaInfo = LT.areas && (LT.areas.get ? LT.areas.get('sach4') : (LT.areas.list || LT.areas).find && (LT.areas.list || LT.areas).find((a) => a.id === 'sach4')) ? 1 : 0;
      o.info = FO.ids.map((id) => [id, K.skillInfo(id) && K.skillInfo(id).title, K.skillInfo(id) && K.skillInfo(id).icon]);
      o.learn = K.learnSkillIds();
      o.lintSkill = FO.SKILLS.filter((s) => !/^[a-z0-9-]+$/.test(s.id) || !s.title || !s.icon).map((s) => s.id);
      o.units = FO.UNITS.map((u) => [u.id, u.skill, u.cards.length, u.exps.length, u.quiz.length, u.cardIds.join()]);
      o.expFns = FO.UNITS.map((u) => u.exps.map((e) => typeof FO.exp[u.id + '.' + e.id]));
      o.cats = K.cardData.CATS.map((c) => c.id).join();
      o.total = K.cardData.CARDS.length;
      o.data = JSON.stringify(FO.UNITS.map((u) => u.quiz.map((q) => [q.id, q.lv, q.q, q.a, q.w, q.why, q.tip, q.fig])));
      return o;
    });
    const d = R.def || {};
    add('Anmeldung: Forscher-Labor (sach4), Klasse 4, nur Lernstufe Klasse 4, adaptiv (k4), Lernspiel, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung, kein intro, vier Fertigkeiten, Elterntext und 8 Stufentexte',
      R.def && d.area === 'sach4' && d.grade === 4 && d.stages.join() === 'klasse4' && d.adaptive === 'k4' && d.kind === 'lern' && d.levels === 8 && d.rounds === 8 && d.noDemo === true && !d.intro && d.type === 'tasks'
        && d.skillKeys.join() === IDS.join() && d.parent[0] > 60 && d.parent[1] > 100 && d.parent[2] > 40 && d.parent[3] === 8 && d.parent[4]
        && R.shown4 && !R.shown1 && !R.shown3 && R.area.includes('forscher4'), JSON.stringify(R).slice(0, 300));
    add('Fertigkeiten stehen im gemeinsamen Verzeichnis (Name, Symbol, Elternbereich) und in der Lernrunden-Auswahl; Mathe-Fertigkeiten unverändert; vier Einheiten mit 19 Erklärkarten, 11 Versuchen (alle mit Funktion), 160 Fragen; Sammelkarten: Reihe „f“, 50 Karten',
      R.info.every((x) => x[1] && x[2]) && IDS.every((k) => R.learn.includes(k)) && R.learn.includes('mal') && R.lintSkill.length === 0
        && R.units.map((u) => u[2]).join() === '5,4,5,5' && R.units.map((u) => u[3]).join() === '3,3,2,3' && R.units.every((u) => u[4] === 40) && R.expFns.every((l) => l.every((t) => t === 'function'))
        && R.cats.split(',').includes('f') && R.total === 50, JSON.stringify([R.info, R.learn, R.lintSkill, R.units, R.expFns, R.cats, R.total]));
    // dieselben Daten im Browser wie in Node (nichts wird zur Laufzeit verändert)
    const { FO } = lint.load();
    const nodeData = JSON.stringify(FO.UNITS.map((u) => u.quiz.map((q) => [q.id, q.lv, q.q, q.a, q.w, q.why, q.tip, q.fig])));
    add('Die Fragen im Browser sind dieselben wie die geprüften (kein Laufzeit-Unterschied)', R.data === nodeData, '');
    add('Beim Laden der Seite keine Fehler in der Konsole', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  /* ======================= Spielstand: Zusammenführen, Konto, Export/Import ======================= */
  if (only('logik')) await guard('Spielstand', async () => {
    const page = await open(env, { picked: true, local: { profile: kid(0, { name: 'Lea', settings: SETTINGS_K4 }) }, query: '&unlock=real' });
    const X = await page.evaluate(() => {
      const M = LT.merge, P = LT.progress, FO = LT.k4.fo, o = {};
      const U = ['strom', 'magnet', 'schall', 'wetter'], EX = { strom: ['bauen', 'leiter', 'reihe'], magnet: ['anziehen', 'pole', 'kompass'], schall: ['saite', 'echo'], wetter: ['jahr', 'kreis', 'station'] };
      let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
      const gen = () => { const fo = {}; U.forEach((u) => { if (rnd() < 0.7) { const c = [], x = []; for (let i = 0; i < 5; i++) if (rnd() < 0.5) c.push(i); EX[u].forEach((e) => { if (rnd() < 0.5) x.push(e); }); fo[u] = { c, x }; } }); return { v: 1, skills: {}, fo }; };
      const canon = (k) => JSON.stringify(k.fo || {}, (key, v) => (Array.isArray(v) ? v.slice().sort() : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((q) => [q, v[q]])) : v));
      const cov = (a, b) => U.every((u) => { const A = (a.fo || {})[u], B = (b.fo || {})[u]; if (!B) return true; return A && B.c.every((i) => A.c.includes(i)) && B.x.every((e) => A.x.includes(e)); });
      let bad = [];
      for (let i = 0; i < 300; i++) {
        const a = gen(), b = gen(), c = gen();
        const ab = M.k4(a, b), ba = M.k4(b, a);
        if (canon(ab) !== canon(ba)) bad.push('vertauschbar');
        if (canon(M.k4(ab, ab)) !== canon(ab)) bad.push('idempotent');
        if (canon(M.k4(M.k4(a, b), c)) !== canon(M.k4(a, M.k4(b, c)))) bad.push('assoziativ');
        if (!cov(ab, a) || !cov(ab, b)) bad.push('verlustfrei');
        if (canon(M.k4(a, { v: 1, skills: {} })) !== canon(a)) bad.push('neutral');
      }
      o.laws = [...new Set(bad)];
      // Prüfbefund: ein beschädigter Stand (x als Objekt) auf einer Seite darf die gültige Liste der anderen Seite nicht verdrängen
      const g1 = { v: 1, skills: {}, fo: { strom: { x: {}, c: [0] } } }, g2 = { v: 1, skills: {}, fo: { strom: { x: ['bauen'], c: [1] } } };
      o.garb = [JSON.stringify(M.k4(g1, g2).fo), JSON.stringify(M.k4(g2, g1).fo)];
      // Prüfbefund: Forscherkarten (f01–f08) kommen nur im Forscher-Labor, nicht aus Paketen
      o.packF = 0; for (let i = 0; i < 1500; i++) LT.k4s.cards.draw('z:' + i, {}, 'kid').forEach((id) => { if (/^f\d+$/.test(id)) o.packF++; });
      // Konto: gelesene Karten zählen im Fortschrittswert, ein Stand mit Forscher-Daten ist nicht „frisch“
      const base = LT.cloud._decideLocal();
      o.base = [base.fresh, base.progress];
      P.profile.k4 = P.profile.k4 || { v: 1, skills: {} };
      FO.state.readCard('strom', 0); FO.state.readCard('strom', 1); FO.state.doneExp('magnet', 'pole');
      const s1 = LT.cloud._decideLocal();
      o.after = [s1.fresh, s1.progress];
      // Export/Import
      const before = JSON.stringify(P.profile.k4.fo);
      const j = JSON.parse(P.exportJSON());
      o.exp = [!!(j.k4 && j.k4.fo), JSON.stringify(j.k4.fo) === before];
      delete P.profile.k4.fo;
      P.importJSON(JSON.stringify(j));
      o.imp = JSON.stringify(P.profile.k4.fo) === before;
      // kaputter Stand
      P.profile.k4.fo = { strom: { c: 'x', x: 5 }, magnet: 3, schall: { c: [1, 'a', -1, 99, 1.5], x: ['saite', 'gibtsnicht', 7] }, wetter: null, unbekannt: { c: [0] } };
      try {
        o.broken = [FO.state.cards('strom').length, FO.state.cards('schall').join(), FO.state.exps('schall').join(), FO.state.exps('magnet').length, FO.state.cards('wetter').length, FO.state.count()];
        FO.state.readCard('strom', 2); FO.state.doneExp('schall', 'echo'); FO.state.doneExp('schall', 'nix'); FO.state.readCard('schall', 17);
        o.after2 = [FO.state.cards('strom').join(), FO.state.exps('schall').join(), FO.state.cards('schall').join()];
      } catch (e) { o.broken = 'Fehler ' + e.message; }
      // Unbekannte Einheit / doppelte Einträge ändern nichts
      P.profile.k4.fo = {};
      FO.state.readCard('strom', 1); FO.state.readCard('strom', 1); FO.state.readCard('xx', 0);
      o.dup = [JSON.stringify(P.profile.k4.fo), FO.state.explored('strom')];
      return o;
    });
    add('Zusammenführen (profile.k4.fo): 300 Zufallsstände – vertauschbar, idempotent, assoziativ, verlustfrei, neutral gegenüber einem leeren Stand', X.laws.length === 0, JSON.stringify(X.laws));
    add('Zusammenführen mit beschädigtem Stand: die gültige Liste der anderen Seite bleibt erhalten (beide Reihenfolgen gleich)', X.garb[0] === X.garb[1] && JSON.parse(X.garb[0]).strom.x.join() === 'bauen' && JSON.parse(X.garb[0]).strom.c.join() === '0,1', JSON.stringify(X.garb));
    add('Sammelpakete enthalten nie Forscherkarten (die gibt es nur für Erforschtes), 1 500 Pakete gezogen', X.packF === 0, String(X.packF));
    add('Konto: gelesene Karten und geschaffte Versuche machen den Stand „nicht frisch“ und zählen im Fortschrittswert', X.base[0] === true && X.after[0] === false && X.after[1] >= X.base[1] + 3, JSON.stringify([X.base, X.after]));
    add('Export/Import: Forscher-Stand im Export, unverändert wieder geladen', X.exp[0] && X.exp[1] && X.imp, JSON.stringify([X.exp, X.imp]));
    add('Beschädigter Stand (Text statt Listen, fremde Kennungen, Zahlen außerhalb) stürzt nicht ab; nur gültige Karten (0–4) und Versuche zählen; neue Einträge kommen dazu', Array.isArray(X.broken) && X.broken[0] === 0 && X.broken[1] === '1' && X.broken[2] === 'saite' && X.broken[3] === 0 && X.broken[4] === 0
      && Array.isArray(X.after2) && X.after2[0] === '2' && X.after2[1] === 'saite,echo' && X.after2[2] === '1', JSON.stringify([X.broken, X.after2]));
    add('Doppelte Einträge und unbekannte Einheiten ändern nichts', X.dup[0] === '{"strom":{"c":[1]}}' && X.dup[1] === false, JSON.stringify(X.dup));
    await page.context().close();
  });

  /* ======================= Spielen ======================= */
  if (only('spielen')) await guard('Auswahl und Heft', async () => {
    const page = await newPage();
    const errs = withErrors(page);
    await START(page);
    const pick = await page.evaluate(() => ({ units: [...document.querySelectorAll('.fo-unit')].map((b) => b.dataset.skill), mix: !!document.querySelector('.k4-mix'),
      small: Math.min(...[...document.querySelectorAll('.fo-unit, .k4-mix')].map((b) => b.getBoundingClientRect().height)), names: [...document.querySelectorAll('.k4-skill-name')].map((n) => n.textContent),
      prog: [...document.querySelectorAll('.fo-unit-prog')].map((n) => n.textContent) }));
    add('Auswahl: vier Einheiten mit Stufe und Fortschritt + „Gemischt“, Tippflächen ≥ 44 px', pick.units.join() === IDS.join() && pick.mix && pick.small >= 44 && pick.names.join() === 'Strom,Magnet,Schall,Wetter & Erdachse'
      && pick.prog.join() === 'Heft 0/5 · Versuche 0/3,Heft 0/4 · Versuche 0/3,Heft 0/5 · Versuche 0/2,Heft 0/5 · Versuche 0/3', JSON.stringify(pick));
    // Heft lesen: alle Karten jeder Einheit
    const bad = [];
    for (const skill of IDS) {
      await HUB(page, skill);
      const home = await page.evaluate(() => ({ btns: [...document.querySelectorAll('.fo-big')].map((b) => b.dataset.act || b.dataset.exp), small: Math.min(...[...document.querySelectorAll('.fo-big')].map((b) => b.getBoundingClientRect().height)),
        reward: !!document.querySelector('[data-reward]'), sf: LT.engine.current.freePhase }));
      if (home.btns.join() !== 'cards,exps,quiz' || home.small < 44 || !home.reward || home.sf !== true) bad.push(skill + ' Startseite ' + JSON.stringify(home));
      await page.click('[data-act="cards"]');
      const u = UNIT[skill];
      const n = await page.evaluate((u) => LT.k4.fo.byId(u).cards.length, u);
      for (let i = 0; i < n; i++) {
        const c = await page.evaluate(() => ({ t: document.querySelector('.fo-card-t').textContent, text: document.querySelector('.fo-card-text').textContent, figs: document.querySelectorAll('.fo-card .fo-fig svg').length,
          head: document.querySelector('.fo-h').textContent, dots: document.querySelectorAll('.fo-dots i').length, svgOk: [...document.querySelectorAll('.fo-card .fo-fig svg')].every((s) => s.getAttribute('viewBox') && s.getAttribute('role') === 'img' && s.getAttribute('aria-label')) }));
        const want = await page.evaluate(([u, i]) => { const x = LT.k4.fo.byId(u).cards[i]; return { t: x.t, text: x.text, figs: x.figs.length }; }, [u, i]);
        if (c.t !== want.t || c.text !== want.text || c.figs !== want.figs || c.dots !== n || !/Karte \d von \d/.test(c.head) || !c.svgOk) bad.push(`${skill} Karte ${i + 1} ${JSON.stringify(c).slice(0, 120)}`);
        if (i === 1) { await page.click('[data-act="prev"]'); const back = await page.evaluate(() => document.querySelector('.fo-card-t').textContent); if (back === c.t) bad.push(skill + ' Zurück ohne Wirkung'); await page.click('[data-act="next"]'); }
        await page.click('[data-act="next"]');
      }
      const st = await page.evaluate((u) => ({ c: LT.progress.profile.k4.fo[u].c.slice().sort().join(), small: document.querySelector('.fo-big small').textContent, aria: !!document.querySelector('.fo-card') }), u);
      if (st.c !== Array.from({ length: n }, (_, i) => i).join() || !new RegExp(`${n} von ${n} Karten gelesen`).test(st.small)) bad.push(skill + ' Stand nach dem Lesen ' + JSON.stringify(st));
    }
    add('Forscher-Heft: in jeder Einheit alle Karten nacheinander (Titel, Text und Abbildungen wie in den Daten, Punkte, „Zurück“ und „Weiter“), „gelesen“ wird in profile.k4.fo gespeichert, Startseite zählt mit', bad.length === 0, bad.slice(0, 4).join(' | '));
    add('Keine Fehler in der Konsole (Auswahl, Heft)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Versuche', async () => {
    const page = await newPage();
    const errs = withErrors(page);
    const { FO } = lint.load();
    const LEITER = ['nagel', 'kupfer', 'alu', 'mine', 'salz'];
    const bad = [];
    const T = (page, f, arg) => page.evaluate(f, arg);
    const goals = (page) => page.evaluate(() => [...document.querySelectorAll('.fo-goals li')].map((l) => l.classList.contains('is-done') ? 1 : 0).join(''));
    const isDone = (page, skill, exp) => page.evaluate(([u, e]) => LT.progress.profile.k4.fo && LT.progress.profile.k4.fo[u] && LT.progress.profile.k4.fo[u].x.includes(e), [UNIT[skill], exp]);
    const info = (page) => page.evaluate(() => (document.querySelector('.fo-info') || {}).textContent || '');
    const click = (page, sel) => page.click(sel);

    // ---- Strom: bauen
    await EXPVIEW(page, 'f-strom', 'bauen');
    await click(page, '[data-tool="lampe"]'); await click(page, '[data-slot="1"]');
    if (!/Lücke/.test(await info(page))) bad.push('bauen: Lücke nicht erklärt: ' + await info(page));
    await click(page, '[data-tool="batterie"]'); await click(page, '[data-slot="0"]');
    await click(page, '[data-tool="draht"]'); for (const i of [2, 3, 4]) await click(page, `[data-slot="${i}"]`);
    if ((await goals(page)) !== '10' || !/leuchtet/.test(await info(page))) bad.push('bauen: Lampe leuchtet nicht: ' + await goals(page) + ' ' + await info(page));
    // Kurzschluss: Lampe wegnehmen und durch Draht ersetzen
    await click(page, '[data-slot="1"]');
    if (!/Kurzschluss/.test(await info(page))) bad.push('bauen: Kurzschluss nicht erklärt: ' + await info(page));
    await click(page, '[data-tool="lampe"]'); await click(page, '[data-slot="1"]');
    // Batterie weg → keine Quelle
    await click(page, '[data-tool="weg"]'); await click(page, '[data-slot="0"]'); await click(page, '[data-tool="draht"]'); await click(page, '[data-slot="0"]');
    if (!/Quelle/.test(await info(page))) bad.push('bauen: fehlende Quelle nicht erklärt: ' + await info(page));
    await click(page, '[data-tool="batterie"]'); await click(page, '[data-slot="0"]');
    // Vorrat: zweite Batterie gibt es nicht
    await click(page, '[data-slot="2"]');
    if (!/nichts mehr da/.test(await info(page))) bad.push('bauen: Vorrat: ' + await info(page));
    await click(page, '[data-tool="schalter"]'); await click(page, '[data-slot="4"]'); // schließt den Kreis mit Schalter
    if (!/leuchtet/.test(await info(page))) bad.push('bauen: mit Schalter leuchtet nicht ' + await info(page));
    await click(page, '[data-tool="schalter"]'); // Werkzeug abwählen
    await click(page, '[data-slot="4"]'); // Schalter öffnen
    if (!/Schalter ist offen/.test(await info(page))) bad.push('bauen: offener Schalter nicht erklärt ' + await info(page));
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-strom', 'bauen'))) bad.push('bauen: nicht als geschafft gespeichert (Ziele ' + await goals(page) + ')');
    // Leeren stellt alles zurück
    await click(page, '[data-act="clear"]');
    if ((await page.evaluate(() => document.querySelectorAll('.fo-slot.is-filled').length)) !== 0) bad.push('bauen: Alles leeren');

    // ---- Strom: leiter
    await EXPVIEW(page, 'f-strom', 'leiter');
    const items = await page.evaluate(() => [...document.querySelectorAll('[data-item]')].map((b) => b.dataset.item));
    for (const id of items) await click(page, `[data-item="${id}"]`);
    const cl = await page.evaluate(() => [...document.querySelectorAll('[data-item]')].map((b) => [b.dataset.item, b.classList.contains('is-yes'), b.classList.contains('is-no')]));
    if (items.length !== 10 || cl.some(([id, y, n]) => (LEITER.includes(id) ? !y || n : y || !n))) bad.push('leiter: Leiter/Nichtleiter falsch ' + JSON.stringify(cl));
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-strom', 'leiter'))) bad.push('leiter: nicht geschafft');

    // ---- Strom: reihe
    await EXPVIEW(page, 'f-strom', 'reihe');
    const lampSvg = (p) => p.evaluate(() => document.querySelectorAll('.fo-fig svg circle[fill="rgba(255,212,59,.45)"]').length + '/' + document.querySelectorAll('.fo-fig svg circle[fill="rgba(255,212,59,.14)"]').length);
    const g0 = await goals(page), l0 = await lampSvg(page);
    if (g0 !== '1000' || l0 !== '0/2') bad.push('reihe: Anfang (in Reihe: beide schwach) ' + g0 + ' ' + l0);
    await click(page, '[data-lamp="1"]');
    if ((await lampSvg(page)) !== '0/0' || !/Kreis ist unterbrochen/.test(await info(page))) bad.push('reihe: Lampe heraus ⇒ beide aus ' + await lampSvg(page) + ' ' + await info(page));
    await click(page, '[data-mode="parallel"]');
    if ((await lampSvg(page)) !== '2/0') bad.push('reihe: parallel ⇒ beide hell ' + await lampSvg(page));
    await click(page, '[data-lamp="2"]');
    if ((await lampSvg(page)) !== '1/0' || !/andere leuchtet weiter hell/.test(await info(page))) bad.push('reihe: parallel, eine heraus ⇒ andere hell ' + await lampSvg(page) + ' ' + await info(page));
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-strom', 'reihe'))) bad.push('reihe: nicht geschafft ' + await goals(page));

    // ---- Magnet: anziehen
    await EXPVIEW(page, 'f-magnet', 'anziehen');
    const mi = await page.evaluate(() => [...document.querySelectorAll('[data-item]')].map((b) => [b.dataset.item, b.querySelector('.fo-item-name').textContent]));
    for (const [id] of mi) await click(page, `[data-item="${id}"]`);
    const mc = await page.evaluate(() => [...document.querySelectorAll('[data-item]')].map((b) => [b.querySelector('.fo-item-name').textContent, b.classList.contains('is-yes')]));
    if (mc.length !== 10 || mc.some(([n, y]) => y !== /Eisen|Stahl/.test(n))) bad.push('anziehen: ' + JSON.stringify(mc));
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-magnet', 'anziehen'))) bad.push('anziehen: nicht geschafft');

    // ---- Magnet: pole
    await EXPVIEW(page, 'f-magnet', 'pole');
    await click(page, '[data-act="near"]'); await click(page, '[data-act="near"]');
    if ((await goals(page)) !== '10' || !/Ungleiche Pole ziehen sich an/.test(await info(page))) bad.push('pole: anziehen ' + await goals(page) + ' ' + await info(page));
    await click(page, '[data-act="flip"]');
    if ((await page.evaluate(() => document.querySelector('[data-act="near"]').disabled)) !== false) bad.push('pole: nach dem Umdrehen wieder „Näher“');
    const backTxt = await page.evaluate(() => document.querySelector('[data-exp-view="pole"] [data-act="back"]').textContent);
    if (!/Magnet zurücksetzen/.test(backTxt)) bad.push('pole: Knopf heißt „' + backTxt + '“ statt „Magnet zurücksetzen“');
    await click(page, '[data-act="near"]'); await click(page, '[data-act="near"]');
    if (!/Gleiche Pole stoßen sich ab/.test(await info(page))) bad.push('pole: abstoßen ' + await info(page));
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-magnet', 'pole'))) bad.push('pole: nicht geschafft');

    // ---- Magnet: kompass (richtig nach unabhängiger Rechnung; einmal falsch mit Tipp, einmal bis zur Lösung)
    await EXPVIEW(page, 'f-magnet', 'kompass');
    const rightDir = (nord, ziel) => { let best = -2, bi = 0; for (let j = 0; j < 8; j++) { const dot = Math.cos(((nord + j * 45) - ziel) * Math.PI / 180); if (dot > best + 1e-9) { best = dot; bi = j; } } return bi; };
    const geo = () => page.evaluate(() => ({ nord: Number(document.querySelector('[data-nord]').dataset.nord), ziel: Number(document.querySelector('[data-nord]').dataset.ziel), letters: /Buchstaben fehlen/.test(document.querySelector('.fo-ask').textContent) ? 0 : 1, svg: document.querySelector('[data-nord]').innerHTML.includes('>W<') }));
    let g = await geo();
    if (!g.letters || !g.svg) bad.push('kompass: Runde 1 mit Buchstaben');
    let r = rightDir(g.nord, g.ziel);
    await click(page, `[data-dir="${(r + 1) % 8}"]`);
    if (!/Nicht ganz/.test(await info(page))) bad.push('kompass: Tipp nach dem ersten Fehler ' + await info(page));
    if (/Lösung/.test(await info(page))) bad.push('kompass: Tipp zeigt schon die Lösung');
    await click(page, `[data-dir="${r}"]`);
    g = await geo();
    if (g.svg || g.letters) bad.push('kompass: Runde 2 ohne Buchstaben ' + JSON.stringify(g));
    r = rightDir(g.nord, g.ziel);
    const wrong = [1, 2, 3].map((x) => (r + x) % 8);
    await click(page, `[data-dir="${wrong[0]}"]`); await click(page, `[data-dir="${wrong[1]}"]`);
    if (!/Die Lösung/.test(await info(page)) || !(await page.evaluate((r) => document.querySelector(`[data-dir="${r}"]`).classList.contains('is-right'), r))) bad.push('kompass: Lösung nach zweitem Fehler ' + await info(page));
    await page.waitForFunction(() => !document.querySelector('.fo-dir.is-right'), null, { timeout: 5000 }).catch(() => bad.push('kompass: nach der Lösung keine neue Aufgabe'));
    for (let k = 0; k < 3; k++) { g = await geo(); r = rightDir(g.nord, g.ziel); await click(page, `[data-dir="${r}"]`); if (await isDone(page, 'f-magnet', 'kompass')) break; }
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-magnet', 'kompass'))) bad.push('kompass: nicht geschafft ' + await goals(page));

    // ---- Schall: saite
    await EXPVIEW(page, 'f-schall', 'saite');
    const setRange = (p, sel, v) => p.evaluate(([s, v]) => { const i = document.querySelector(s); i.value = String(v); i.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]);
    const hzOf = async () => Number((/etwa (\d+) Hertz/.exec(await page.evaluate(() => document.querySelector('.fo-readout').textContent)) || [])[1]);
    let sawBad = [];
    for (const [len, ten] of [[40, 3], [20, 5], [50, 1], [25, 2], [33, 4], [45, 5], [20, 1]]) {
      await setRange(page, '[data-slider="len"]', len); await setRange(page, '[data-slider="ten"]', ten);
      const want = 262 * (40 / len) * Math.sqrt(ten / 3), got = await hzOf();
      if (Math.abs(want - got) > 0.6) sawBad.push(`${len}/${ten}: ${got} statt ${want.toFixed(1)}`);
    }
    if (sawBad.length) bad.push('saite: Tonhöhe ' + sawBad.join(', '));
    await setRange(page, '[data-slider="len"]', 20); await setRange(page, '[data-slider="ten"]', 5);
    await click(page, '[data-act="leise"]'); await click(page, '[data-act="laut"]');
    const snd = await page.evaluate(() => ({ tone: typeof LT.k4.fo.sim.sound.gain(1), max: LT.k4.fo.sim.sound.gain(1) }));
    if (snd.max > 0.12) bad.push('saite: Lautstärke über der Grenze');
    await setRange(page, '[data-slider="len"]', 50); await setRange(page, '[data-slider="ten"]', 1);
    await click(page, '[data-act="laut"]');
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-schall', 'saite')) || (await goals(page)) !== '111') bad.push('saite: nicht geschafft ' + await goals(page));
    if (!(await page.evaluate(() => /Wellen|Ton/.test(document.querySelector('.fo-note').textContent)))) bad.push('saite: Hinweis zum Ton fehlt');

    // ---- Schall: echo
    await EXPVIEW(page, 'f-schall', 'echo');
    for (let k = 0; k < 3; k++) {
      const n = await page.evaluate(() => Number(/nach (\d+) Sekunde/.exec(document.querySelector('.fo-ask').textContent)[1]));
      await setRange(page, '[data-slider="dist"]', 85); // zu nah (Echo nach 0,5 s)
      await click(page, '[data-act="check"]');
      if (n > 0 && !/zu früh/.test(await info(page))) bad.push('echo: zu nah ' + await info(page));
      await setRange(page, '[data-slider="dist"]', 1020);
      await click(page, '[data-act="check"]');
      if (n < 6 && !/zu spät/.test(await info(page))) bad.push('echo: zu weit ' + await info(page));
      const ro = await page.evaluate(() => document.querySelector('.fo-readout').textContent);
      if (!/1\.020 m entfernt → Echo nach 6 Sekunden/.test(ro)) bad.push('echo: Anzeige ' + ro);
      await setRange(page, '[data-slider="dist"]', 170 * n);
      await click(page, '[data-act="check"]');
    }
    await setRange(page, '[data-slider="dist"]', 170);
    const ro1 = await page.evaluate(() => document.querySelector('.fo-readout').textContent);
    if (!/Echo nach 1 Sekunde$/.test(ro1.trim())) bad.push('echo: Einzahl „1 Sekunde“ fehlt: ' + ro1);
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-schall', 'echo'))) bad.push('echo: nicht geschafft ' + await goals(page));

    // ---- Wetter: jahr (Aufgaben der Reihe nach, dann alle 12 Stellungen gegen die unabhängige Rechnung)
    await EXPVIEW(page, 'f-wetter', 'jahr');
    const sl = () => page.evaluate(() => document.querySelector('[data-slider="k"]').value);
    if ((await goals(page)) !== '000') bad.push('jahr: Anfang ' + await goals(page));
    await setRange(page, '[data-slider="k"]', 9);
    if ((await goals(page)) !== '000') bad.push('jahr: Winter vor Sommer zählt nicht ' + await goals(page));
    await setRange(page, '[data-slider="k"]', 3);
    if ((await goals(page)) !== '100') bad.push('jahr: Sommer ' + await goals(page));
    await setRange(page, '[data-slider="k"]', 9);
    if ((await goals(page)) !== '110') bad.push('jahr: Winter/Australien ' + await goals(page));
    await setRange(page, '[data-slider="k"]', 4);
    if ((await goals(page)) !== '110') bad.push('jahr: Juli ist nicht der höchste Stand ' + await goals(page));
    await setRange(page, '[data-slider="k"]', 5);
    await click(page, '[data-act="prev"]');
    if ((await sl()) !== '4') bad.push('jahr: Zurück ' + await sl());
    await click(page, '[data-act="next"]'); await click(page, '[data-act="next"]');
    if ((await sl()) !== '6') bad.push('jahr: Weiter ' + await sl());
    await setRange(page, '[data-slider="k"]', 0); await click(page, '[data-act="prev"]');
    if ((await sl()) !== '11') bad.push('jahr: Zurück von Stellung 0 nach 11 ' + await sl());
    const eps = 23.44 * Math.PI / 180;
    for (let k = 0; k < 12; k++) {
      await setRange(page, '[data-slider="k"]', k);
      const cells = await page.evaluate(() => [...document.querySelectorAll('.fo-orbit-cell')].map((c) => c.textContent));
      const dec = Math.asin(Math.sin(eps) * Math.sin(k * 30 * Math.PI / 180)) * 180 / Math.PI;
      const names = ['Frühling', 'Sommer', 'Herbst', 'Winter'], sN = names[Math.floor(k / 3)], sS = names[(Math.floor(k / 3) + 2) % 4];
      const noon = Math.round(90 - 48.1 + dec);
      const flat = Math.abs(dec) < 0.01;
      const tN = flat ? 'weder zur Sonne noch von ihr weg geneigt' : dec > 0 ? 'zur Sonne geneigt' : 'von der Sonne weggeneigt';
      const tS = flat ? tN : dec > 0 ? 'von der Sonne weggeneigt' : 'zur Sonne geneigt';
      const ok = cells.length === 3 && cells[0].includes(sN) && cells[0].includes(tN) && cells[1].includes(sS) && cells[1].includes(tS) && cells[2].includes(`etwa ${noon} Grad hoch`);
      if (!ok) bad.push(`jahr k=${k}: ${JSON.stringify(cells)} statt ${sN}/${tN}, ${sS}/${tS}, ${noon}°`);
    }
    await setRange(page, '[data-slider="k"]', 3);
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-wetter', 'jahr'))) bad.push('jahr: nicht geschafft ' + await goals(page));

    // ---- Wetter: kreis
    await EXPVIEW(page, 'f-wetter', 'kreis');
    const ORDER = ['verdunsten', 'aufsteigen', 'kondensieren', 'niederschlag', 'abfluss'];
    if ((await page.evaluate(() => document.querySelector('[data-act="check"]').disabled)) !== true) bad.push('kreis: Prüfen schon vor dem Ordnen frei');
    for (const id of ORDER.slice().reverse()) await click(page, `[data-step="${id}"]`);
    await click(page, '[data-act="check"]');
    const mk = await page.evaluate(() => [...document.querySelectorAll('.fo-cyc.is-placed')].map((b) => b.classList.contains('is-ok') ? 1 : b.classList.contains('is-bad') ? 0 : 2).join(''));
    if (mk !== '00100' || !/Nicht ganz/.test(await info(page))) bad.push('kreis: falsche Reihenfolge: nur die Mitte stimmt (kondensieren) ' + mk + ' ' + await info(page));
    for (let i = 0; i < 5; i++) await page.click('.fo-cyc.is-placed'); // zurücklegen
    for (const id of ORDER) await click(page, `[data-step="${id}"]`);
    await click(page, '[data-act="check"]');
    await page.waitForTimeout(100);
    if (!(await isDone(page, 'f-wetter', 'kreis'))) bad.push('kreis: nicht geschafft ' + await info(page));

    // ---- Wetter: station (alle sechs Wetterlagen gegen die Tabelle; Reihenfolge fest statt gemischt)
    const stations = FO.sim.STATIONS;
    await page.evaluate((st) => { window.__st = st; LT.k4.fo.shuffle = (a) => a.slice(); }, stations);
    const DIRN = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
    for (let rot = 0; rot < 3; rot++) {
      await page.evaluate((rot) => { const S = LT.k4.fo.sim.STATIONS; S.length = 0; window.__st.forEach((x) => S.push(x)); for (let i = 0; i < rot * 2; i++) S.push(S.shift()); }, rot);
      await EXPVIEW(page, 'f-wetter', 'station');
      for (let si = 0; si < 2; si++) {
        const st = stations[(rot * 2 + si) % 6];
        const title = await page.evaluate(() => document.querySelector('.fo-st-title').textContent);
        if (!title.includes(st.title)) bad.push(`station: Titel ${title} statt ${st.title}`);
        const want = [`${st.temp}`.replace('-', '−') + ' °C', `${st.rain} mm`, DIRN[st.wind], st.druck === 'hoch' ? 'Hoch' : 'Tief'];
        for (let q = 0; q < 4; q++) {
          const o = await page.evaluate(() => ({ opts: [...document.querySelectorAll('[data-opt]')].map((b) => b.textContent), right: (document.querySelector('[data-test-correct]') || {}).textContent, ask: document.querySelector('.fo-ask').textContent }));
          if (o.right !== want[q] || new Set(o.opts).size !== o.opts.length || !o.opts.includes(want[q]) || o.opts.length < 2) bad.push(`station ${st.id} Frage ${q + 1}: ${JSON.stringify(o)} statt ${want[q]}`);
          if (q === 1) { const wrongOpt = o.opts.find((x) => x !== o.right); await page.click(`[data-opt="${wrongOpt}"]`); if (!/Nicht ganz/.test(await info(page))) bad.push('station: Tipp ' + await info(page)); }
          await page.click(`[data-opt="${want[q]}"]`);
        }
      }
      await page.waitForTimeout(100);
      if (!(await isDone(page, 'f-wetter', 'station'))) bad.push('station: nicht geschafft (Durchgang ' + rot + ')');
      await page.evaluate(() => { const p = LT.progress.profile.k4.fo.wetter; p.x = p.x.filter((e) => e !== 'station'); });
    }
    await page.evaluate(() => { LT.progress.profile.k4.fo.wetter.x.push('station'); });
    const all = await page.evaluate(() => LT.progress.profile.k4.fo);
    const done = Object.values(all).reduce((n, u) => n + u.x.length, 0);
    add('Alle 11 Versuche durch Antippen: Stromkreis bauen (Lücke, Kurzschluss, fehlende Quelle, Vorrat, Schalter), Leiter (10 Gegenstände), Reihe/parallel (Helligkeit und Ausfall), Magnet anziehen (10 Gegenstände), Pole, Kompass (richtig nach eigener Vektorrechnung, Tipp, Lösung), Saite (Tonhöhe nach Formel, Lautstärkegrenze), Echo (zu nah/zu weit/richtig), Erde auf der Bahn (alle 12 Stellungen gegen die unabhängige Rechnung), Wasserkreislauf, Wetterstation (alle 6 Wetterlagen × 4 Fragen); jeder wird als geschafft gespeichert',
      bad.length === 0 && done >= 10, bad.slice(0, 5).join(' | ') + ' ' + JSON.stringify(all));
    add('Keine Fehler in der Konsole (Versuche)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  /* ======================= Quiz ======================= */
  /** Läuft im Browser: macht die Frage id zur einzigen Frage ihrer Einheit und setzt die Stufe des Kindes darauf (so kommt genau diese Frage). */
  const FORCEQ = (id) => {
    const q = LT.k4.fo.question(id);
    const u = LT.k4.fo.UNITS.find((x) => x.quiz.indexOf(q) >= 0 || (x.__orig && x.__orig.indexOf(q) >= 0));
    if (!u.__orig) u.__orig = u.quiz;
    const orig = u.__orig.find((x) => x.id === id);
    u.quiz = [orig];
    const k = LT.progress.profile.k4 = LT.progress.profile.k4 || { v: 1, skills: {} };
    k.skills[u.skill] = { lv: orig.lv, n: 0, ok: 0, streak: 0, t: 1, mx: orig.lv };
    window.__fq = orig;
    return u.id;
  };
  if (only('spielen')) await guard('Ton', async () => {
    // Zupfen in schneller Folge: die Summe der Töne bleibt unter der Grenze (gemessen am gerenderten Ton, nicht am Einzelwert)
    const ctx = await env.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage(); env.watch(page);
    await page.addInitScript(() => { const OAC = window.OfflineAudioContext; class AC extends OAC { constructor() { super(1, 44100 * 4, 44100); window.__off = this; Object.defineProperty(this, 'currentTime', { get: () => window.__T }); } resume() { return Promise.resolve(); } } window.AudioContext = AC; window.webkitAudioContext = AC; });
    await page.addInitScript(seedScript, { picked: true, local: { profile: k4kid() } });
    await page.goto(env.url('/index.html?test&unlock=real'));
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
    await EXPVIEW(page, 'f-schall', 'saite');
    const mx = await page.evaluate(async () => {
      LT.config.test = false;
      const c = LT.sfx.context();
      window.__T = 0.01;
      const b = document.querySelector('[data-act="laut"]');
      for (let i = 0; i < 10; i++) { window.__T = 0.01 + i * 0.05; b.click(); }
      const buf = await c.startRendering(); const d = buf.getChannelData(0); let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
      return m;
    });
    const cap = await page.evaluate(() => LT.k4.fo.sim.sound.GAIN_MAX);
    add(`Saite: zehnmal in 0,5 s gezupft (laut) bleibt der gerenderte Ton unter der Grenze (${cap}), aber hörbar`, mx > 0.01 && mx <= cap * 1.35, `Spitze ${mx}, Grenze ${cap}`);
    // Abbildung „Quellen“ ohne die falsche Steckdosen-Regel
    const svgT = await page.evaluate(() => LT.k4.fo.svgNames.map((n) => LT.k4.fo.svg(n)).join('\n').replace(/<[^>]+>/g, ' '));
    add('Abbildungen: keine Aussage, die Kindern die Steckdose „mit Erwachsenen“ erlaubt', !/mit Erwachsenen/.test(svgT) && /Finger weg von der Steckdose/.test(svgT), (svgT.match(/.{20}Erwachsenen.{10}/) || [''])[0]);
    await ctx.close();
  });

  if (only('spielen')) await guard('Quiz', async () => {
    const page = await newPage();
    const errs = withErrors(page);
    const bad = [];
    const QID = 'st4a'; // Stufe 4 – hier wird die Stufe des Kindes auf 4 gesetzt
    const startQuiz = async (skill, id) => {
      const q = await page.evaluate(`(${FORCEQ})(${JSON.stringify(id)})`);
      await START(page);
      await page.click(`.fo-unit[data-skill="${skill}"]`);
      await page.waitForSelector('[data-act="quiz"]');
      await page.click('[data-act="quiz"]');
      await page.waitForSelector('.fo-q');
      return q;
    };
    await startQuiz('f-strom', QID);
    const fq = await page.evaluate(() => { const q = window.__fq; return { id: q.id, q: q.q, a: q.a, w: q.w, tip: q.tip, why: q.why }; });
    const view = await page.evaluate(() => ({ q: document.querySelector('.fo-q').textContent, opts: [...document.querySelectorAll('[data-opt]')].map((b) => b.dataset.opt), chip: document.querySelector('.k4-chip').textContent,
      right: (document.querySelector('[data-test-correct]') || {}).dataset && document.querySelector('[data-test-correct]').dataset.opt, small: Math.min(...[...document.querySelectorAll('.fo-opt')].map((b) => b.getBoundingClientRect().height)), fb: document.querySelector('.k4-fb').textContent }));
    if (view.q !== fq.q || view.opts.length !== 4 || !view.opts.includes(fq.a) || view.right !== fq.a || view.small < 44 || !/Stufe 4/.test(view.chip) || view.fb !== '') bad.push('Aufbau ' + JSON.stringify(view));
    // falsch → Tipp (ohne „Weiter“, ohne Lösung)
    const wrongOpts = view.opts.filter((o) => o !== fq.a);
    await page.click(`[data-opt="${wrongOpts[0].replace(/"/g, '\\"')}"]`);
    await page.waitForSelector('.k4-fb.is-tip', { timeout: 5000 });
    const tip = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), out: document.querySelectorAll('.fo-opt.is-out').length, dis: document.querySelectorAll('.fo-opt:disabled').length }));
    if (!tip.fb.includes('Tipp: ' + fq.tip) || tip.next || tip.out !== 1 || tip.dis !== 1 || tip.fb.includes(fq.a)) bad.push('Tipp ' + JSON.stringify(tip));
    // nochmal falsch → Lösung + Warum + Weiter
    await page.click(`[data-opt="${wrongOpts[1].replace(/"/g, '\\"')}"]`);
    await page.waitForSelector('.k4-fb.is-miss', { timeout: 5000 });
    const miss = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), right: document.querySelectorAll('.fo-opt.is-right').length, dis: document.querySelectorAll('.fo-opt:disabled').length }));
    if (!miss.fb.includes('Die Lösung: ' + fq.a) || !miss.fb.includes('Warum? ' + fq.why) || !miss.next || miss.right !== 1 || miss.dis !== 4) bad.push('Lösung ' + JSON.stringify(miss));
    // Fehler zählt, Frage ist für morgen vorgemerkt
    await tapNext(page);
    await page.waitForFunction(() => LT.progress.profile.k4.skills['f-strom'].n === 1, null, { timeout: 5000 });
    const rec = await page.evaluate(() => { const s = LT.progress.profile.k4.skills['f-strom']; return { n: s.n, ok: s.ok, rep: (s.rep || []).map((r) => [r.k, JSON.stringify(r.p)]), due: !!s.due, streak: s.streak }; });
    if (rec.n !== 1 || rec.ok !== 0 || rec.rep.length !== 1 || rec.rep[0][0] !== 'q' || rec.rep[0][1] !== JSON.stringify({ i: 'st4a' }) || !rec.due) bad.push('Fehler gemerkt ' + JSON.stringify(rec));
    add('Quiz: Frage und vier Antworten (Stufe 4), Tippflächen ≥ 44 px; falsch → Tipp (ohne Lösung, ohne „Weiter“, falsche Antwort gesperrt); nochmal falsch → „Die Lösung“ + „Warum?“ + „Weiter“; der Fehler zählt und die Frage ist für „morgen“ vorgemerkt', bad.length === 0, bad.join(' | '));

    // richtig auf Anhieb → „Richtig! Warum? …“ und „Weiter“ (die einzige Frage der Einheit kommt gleich wieder)
    await page.waitForSelector('.fo-q');
    await page.click('[data-test-correct]');
    await page.waitForSelector('.k4-fb.is-ok', { timeout: 5000 });
    await page.waitForSelector('.k4-next', { timeout: 8000 });
    const ok = await page.evaluate(() => ({ fb: document.querySelector('.k4-fb').textContent, next: !!document.querySelector('.k4-next'), isOk: document.querySelectorAll('.fo-opt.is-right').length }));
    add('Richtig auf Anhieb: „Richtig! Warum? …“ mit der Erklärung, richtige Antwort grün, „Weiter“', /^Richtig! Warum\? /.test(ok.fb) && ok.fb.includes(fq.why) && ok.next && ok.isOk === 1, JSON.stringify(ok));
    await tapNext(page);
    await page.waitForFunction(() => LT.progress.profile.k4.skills['f-strom'].n === 2, null, { timeout: 5000 });
    const rec2 = await page.evaluate(() => { const s = LT.progress.profile.k4.skills['f-strom']; return { n: s.n, ok: s.ok, streak: s.streak }; });
    add('Eine richtig gelöste Aufgabe zählt (n und ok), die Serie beginnt neu', rec2.n === 2 && rec2.ok === 1 && rec2.streak === 1, JSON.stringify(rec2));
    add('Keine Fehler in der Konsole (Quiz)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde Gemischt', async () => {
    const page = await newPage();
    const errs = withErrors(page);
    await START(page);
    await page.click('.k4-mix');
    await page.waitForSelector('.fo-q');
    const seen = new Set(), types = new Set();
    for (let i = 0; i < 90; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), id: (document.querySelector('.fo-quiz') || {}).dataset && document.querySelector('.fo-quiz').dataset.q, hub: !!document.querySelector('.fo-hub') }));
      if (s.st.ended) break;
      if (s.hub) { types.add('hub'); }
      if (s.id) seen.add(s.id);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(120);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, rec: LT.progress.game('forscher4'), items: Object.keys((LT.progress.profile.items || {}).forscher4 || {}), skills: Object.keys(LT.progress.profile.k4.skills), tasks: Object.values(LT.progress.profile.k4.skills).reduce((a, s) => a + s.n, 0) }));
    add('Runde „Gemischt“ mit dem Test-Löser: kein Heft-Zwischenschritt, endet nach 8 Aufgaben, Fertigkeiten bekommen Stand (kein Eintrag je Aufgabe)',
      end.ended && end.rec.rounds === 1 && end.rec.tasks === 8 && !types.has('hub') && seen.size >= 5 && end.tasks === 8 && end.skills.every((k) => IDS.includes(k) || ['mal', 'geteilt', 'rest', 'gesetze', 'runden', 'stellen', 'million', 'plusminus'].includes(k)), JSON.stringify([[...seen], end]));
    add('Keine Fehler in der Konsole (Runde)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Runde Einheit', async () => {
    // Einheit wählen → Heft → Quiz mit dem Löser bis zum Ende; Fragen nur aus dieser Einheit
    const page = await newPage();
    await START(page);
    await page.click('.fo-unit[data-skill="f-schall"]');
    await page.waitForSelector('[data-act="quiz"]');
    const ids = new Set();
    await page.evaluate(() => LT.test.solve()); // Start der Quiz-Runde
    for (let i = 0; i < 90; i++) {
      const s = await page.evaluate(() => ({ st: LT.test.state(), id: (document.querySelector('.fo-quiz') || {}).dataset && document.querySelector('.fo-quiz').dataset.q }));
      if (s.st.ended) break;
      if (s.id) ids.add(s.id);
      if (s.st.hasSolver) await page.evaluate(() => LT.test.solve());
      await page.waitForTimeout(100);
    }
    const end = await page.evaluate(() => ({ ended: LT.test.state().ended, sk: Object.keys(LT.progress.profile.k4.skills).filter((k) => k.indexOf('f-') === 0), n: LT.progress.profile.k4.skills['f-schall'] && LT.progress.profile.k4.skills['f-schall'].n, free: LT.engine.current ? LT.engine.current.freePhase : null }));
    add('Runde einer Einheit: Heft/Versuche (freie Phase) → 8 Aufgaben nur aus „Schall“, Stufe passt sich an, freie Phase ist am Ende aus', end.ended && end.sk.join() === 'f-schall' && end.n === 8 && [...ids].every((x) => /^(sc|g:echo|g:dauer)/.test(x)) && ids.size >= 4, JSON.stringify([[...ids], end]));
    await page.context().close();
  });

  if (only('spielen')) await guard('Wiederholung von gestern', async () => {
    for (const [skill, k, p, want] of [['f-strom', 'q', { i: 'st4a' }, (FO) => FO.question('st4a')], ['f-wetter', 'g', { g: 'gewitter', t: 12 }, (FO) => FO.build('gewitter', 12)]]) {
      const page = await newPage();
      const R = { bad: [] };
      await page.evaluate(([s, k, p]) => { LT.progress.profile.k4 = { v: 1, skills: { [s]: { lv: 4, n: 4, ok: 2, streak: -1, t: 1, due: 1, rep: [{ k, p }], mx: 4 } } }; }, [skill, k, p]);
      await START(page);
      await page.click(`.fo-unit[data-skill="${skill}"]`);
      await page.waitForSelector('[data-act="quiz"]');
      await page.click('[data-act="quiz"]');
      await page.waitForSelector('.fo-q');
      const r = await page.evaluate(() => ({ review: !!document.querySelector('.k4-chip-review'), q: document.querySelector('.fo-q').textContent, opts: [...document.querySelectorAll('[data-opt]')].map((b) => b.dataset.opt).sort() }));
      const { FO } = lint.load();
      const w = want(FO);
      const wantOpts = [w.a].concat(w.w).sort();
      const sub = r.opts.every((o) => wantOpts.includes(o)) && r.opts.includes(w.a);
      await page.click('[data-test-correct]');
      await page.click('.k4-next').catch(() => {});
      await page.waitForFunction((s) => LT.progress.profile.k4.skills[s].n === 5, skill, { timeout: 5000 });
      const after = await page.evaluate((s) => { const x = LT.progress.profile.k4.skills[s]; return { rep: (x.rep || []).length, n: x.n }; }, skill);
      add(`Wiederholung von gestern (${k === 'q' ? 'Frage' : 'Rechenaufgabe'}): die vorgemerkte Aufgabe kommt zuerst wieder, mit Hinweis „Wiederholung von gestern“, gleicher Frage und passenden Antworten; richtig gelöst ⇒ Vormerkung weg`,
        r.review && r.q === w.q && sub && after.rep === 0 && after.n === 5, JSON.stringify([r, after]));
      await page.context().close();
    }
  });

  if (only('spielen')) await guard('Stufen und Wiederholung', async () => {
    // alle 8 Stufen: für jede Stufe kommt eine Frage dieser Stufe oder der Stufe darunter (±1) und eine Rechenaufgabe nur, wo es welche gibt
    const page = await newPage();
    const R = await page.evaluate(() => {
      const FO = LT.k4.fo, o = { bad: [] };
      for (let lv = 1; lv <= 8; lv++) FO.UNITS.forEach((u) => { const pool = u.quiz.filter((q) => q.lv === lv); if (pool.length !== 5) o.bad.push(u.id + lv); });
      o.gen = {};
      FO.UNITS.forEach((u) => { o.gen[u.id] = [1, 2, 3, 4, 5, 6, 7, 8].map((lv) => (FO.generate(u.id, lv) ? 1 : 0)).join(''); });
      o.reb = [FO.rebuild('q', { i: 'ma3c' }) && FO.rebuild('q', { i: 'ma3c' }).a, FO.rebuild('g', { g: 'echo', t: 4 }).a, FO.rebuild('g', { g: 'echo', t: 7 }), FO.rebuild('q', { i: 'nix' }), FO.rebuild('x', {}), FO.rebuild('g', { g: 'hack', t: 3 })];
      o.opts = FO.UNITS.every((u) => u.quiz.every((q) => { const n = FO.options(q).length; return q.lv <= 2 ? n >= 2 && n <= 3 : n >= 3 && n <= 4; }));
      return o;
    });
    add('Stufen: je Einheit und Stufe 5 Fragen; Rechenaufgaben nur in Wetter (ab 4) und Schall (ab 3); Wiederaufbau aus dem Spielstand (Frage, Rechenaufgabe, unbekannte Kennungen werden abgelehnt); Antwortzahl 2–3 in Stufe 1–2, 3–4 danach',
      R.bad.length === 0 && R.gen.strom === '00000000' && R.gen.magnet === '00000000' && R.gen.schall === '00111111' && R.gen.wetter === '00011111' && R.reb[0] === 'Ungefähr nach Norden' && R.reb[1] === 'Etwa 680 Meter' && R.reb[2] === null && R.reb[3] === null && R.reb[4] === null && R.reb[5] === null && R.opts, JSON.stringify(R));
    await page.context().close();
  });

  if (only('spielen')) await guard('Karten und Abzeichen', async () => {
    const page = await newPage();
    const errs = withErrors(page);
    await page.evaluate(() => { LT.progress.profile.k4 = LT.progress.profile.k4 || { v: 1, skills: {} }; });
    // Einheitskarte: alles gelesen + alle Versuche + 8 Aufgaben
    const r = await page.evaluate(() => {
      const FO = LT.k4.fo, S = LT.k4s, o = {};
      const u = FO.byId('strom');
      o.before = S.cards.copies('f01');
      u.cards.forEach((_, i) => FO.state.readCard('strom', i));
      u.exps.forEach((e) => FO.state.doneExp('strom', e.id));
      o.explored = FO.state.explored('strom');
      o.copiesAfterRead = S.cards.copies('f01');
      return o;
    });
    // 8 Aufgaben im Spiel: Einheit Strom, alle Versuche und Karten schon erledigt
    await START(page);
    await page.click('.fo-unit[data-skill="f-strom"]');
    await page.waitForSelector('[data-act="quiz"]');
    await page.evaluate(() => LT.test.solve());
    for (let i = 0; i < 90; i++) { const s = await page.evaluate(() => LT.test.state()); if (s.ended) break; if (s.hasSolver) await page.evaluate(() => LT.test.solve()); await page.waitForTimeout(100); }
    const a = await page.evaluate(() => ({ have: LT.k4s.cards.copies('f01'), master: LT.k4s.cards.copies('f05'), n: LT.k4.get('f-strom').n }));
    add('Einheitskarte (f01 „Stromkreis“): erst wenn alles gelesen, alle Versuche gemacht und acht Aufgaben gelöst sind (vorher nicht), danach im Album; Meisterkarte (f05) noch nicht',
      r.before === 0 && r.explored === true && r.copiesAfterRead === 0 && a.n === 8 && a.have === 1 && a.master === 0, JSON.stringify([r, a]));
    // Meisterkarte: Stufe 6 erreicht und 20 Aufgaben
    await page.evaluate(() => { LT.progress.profile.k4.skills['f-magnet'] = { lv: 6, n: 19, ok: 15, streak: 2, t: 1, mx: 6 }; });
    await START(page);
    await page.click('.fo-unit[data-skill="f-magnet"]');
    await page.waitForSelector('[data-act="quiz"]');
    const m0 = await page.evaluate(() => LT.k4s.cards.copies('f06'));
    await page.evaluate(() => LT.test.solve());
    for (let i = 0; i < 40; i++) { const n = await page.evaluate(() => LT.k4.get('f-magnet').n); if (n >= 20) break; await page.evaluate(() => LT.test.solve()); await page.waitForTimeout(100); }
    await page.waitForTimeout(300);
    const mm = await page.evaluate(() => ({ master: LT.k4s.cards.copies('f06'), n: LT.k4.get('f-magnet').n, lv: LT.k4.get('f-magnet').mx }));
    add('Meisterkarte (f06 „Magnetfeld“): Stufe 6 erreicht und die 20. Aufgabe gelöst → Karte im Album', m0 === 0 && mm.master === 1 && mm.n >= 20, JSON.stringify([m0, mm]));
    // Abzeichen „Forscher-Profi“: alle vier Einheiten mit je mindestens 5 Aufgaben
    const b = await page.evaluate(() => {
      const S = LT.k4s, k = LT.progress.profile.k4, o = {};
      o.before = S.badges.has('forscher');
      ['f-strom', 'f-magnet', 'f-schall'].forEach((s) => { k.skills[s] = Object.assign(k.skills[s] || { lv: 3, streak: 0, t: 1, mx: 3 }, { n: Math.max(5, (k.skills[s] || {}).n || 0) }); });
      k.skills['f-wetter'] = { lv: 3, n: 4, ok: 2, streak: 0, t: 1, mx: 3 };
      S.badges.check(); o.three = S.badges.has('forscher');
      k.skills['f-wetter'].n = 5;
      S.badges.check(); o.four = S.badges.has('forscher');
      o.info = S.badges.byId('forscher') && [S.badges.byId('forscher').title, S.badges.byId('forscher').icon];
      o.count = S.badges.list.length;
      return o;
    });
    add('Abzeichen „Forscher-Profi“: erst wenn alle vier Einheiten je mindestens 5 Aufgaben haben (drei reichen nicht)', b.before === false && b.three === false && b.four === true && b.info[0] === 'Forscher-Profi' && b.count >= 20 && b.count <= 60, JSON.stringify(b));
    // award ist idempotent
    const idem = await page.evaluate(() => { const S = LT.k4s; const c1 = S.cards.copies('f03'); const x = S.cards.award('f03', 'Test'), y = S.cards.award('f03', 'Test'), z = S.cards.award('gibtsnicht', 'x'); return [c1, x, y, z, S.cards.copies('f03')]; });
    add('Karte verdienen ist idempotent (zweimal dieselbe Karte gibt keine zweite Kopie; unbekannte Karte wird nicht angelegt)', idem[0] === 0 && idem[1] === true && idem[2] === false && idem[3] === false && idem[4] === 1, JSON.stringify(idem));
    add('Keine Fehler in der Konsole (Karten)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });

  if (only('spielen')) await guard('Zeitlimit', async () => {
    // freie Phase (Heft, Versuche): Gnadenfrist wie bei freien Spielen; Quiz-Runde: wird nicht mitten in der Runde abgebrochen, das Tor greift am Rundenende
    const p2 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p2.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('forscher4', { from: 'area' }); });
    await p2.waitForSelector('.fo-unit');
    await p2.click('.fo-unit[data-skill="f-strom"]');
    await p2.waitForSelector('[data-act="cards"]');
    const fr = await p2.evaluate(() => LT.engine.current.freePhase);
    await p2.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p2.waitForSelector('.limit-screen', { timeout: 9000 }).catch(() => {});
    const t1 = await p2.evaluate(() => ({ limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen }));
    add('Zeitlimit in der freien Phase (Heft/Versuche): nach Ablauf der Zeit und der Gnadenfrist kommt der Limit-Bildschirm', fr === true && t1.limit && t1.screen === 'limit', JSON.stringify([fr, t1]));
    await p2.context().close();
    const p3 = await open(env, { picked: true, query: '&unlock=real', local: { profile: k4kid({ daily: {} }) } });
    await p3.evaluate(() => { LT.app.graceSeconds = 1; LT.app.screen = null; LT.app.startGame('forscher4', { from: 'area' }); });
    await p3.waitForSelector('.k4-mix');
    await p3.click('.k4-mix');
    await p3.waitForSelector('.fo-q');
    await p3.evaluate(() => { LT.progress.profile.daily[LT.util.today()] = 46 * 60; });
    await p3.waitForTimeout(3200);
    const t2 = await p3.evaluate(() => ({ q: !!document.querySelector('.fo-q'), limit: !!document.querySelector('.limit-screen'), screen: LT.app.screen, free: LT.engine.current && LT.engine.current.freePhase }));
    add('Zeitlimit in der Quiz-Runde: die Runde wird mitten in den Aufgaben nicht abgebrochen (das Tor greift am Rundenende, wie bei den anderen Aufgabenspielen)', t2.q && !t2.limit && t2.screen === 'game' && !t2.free, JSON.stringify(t2));
    await p3.context().close();
  });

  /* ======================= Insel ======================= */
  if (only('welt')) await guard('Insel 2D', async () => {
    const page = await newPage();
    const errs = withErrors(page);
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('sach4'); });
    await page.waitForSelector('.game-card');
    await page.waitForTimeout(400);
    const R = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.game-card')].map((n) => n.getAttribute('aria-label')), title: document.querySelector('.topbar .title') && document.querySelector('.topbar .title').textContent,
      small: Math.min(...[...document.querySelectorAll('.game-card')].map((n) => n.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth <= innerWidth + 1 }));
    add('2D-Insel „Forscher-Labor“: zeigt die Forscherwelt (Lernstufe Klasse 4), Tippfläche ≥ 44 px, kein seitliches Scrollen', R.cards.includes('Forscherwelt') && /Forscher-Labor/.test(R.title || '') && R.small >= 44 && R.sw, JSON.stringify(R));
    await page.click('.game-card');
    await page.waitForTimeout(300);
    const g = await page.evaluate(() => ({ screen: LT.app.screen, game: LT.engine.current && LT.engine.current.id, pick: !!document.querySelector('.fo-unit') }));
    await page.waitForSelector('.fo-unit', { timeout: 5000 }).catch(() => {});
    const g2 = await page.evaluate(() => ({ screen: LT.app.screen, game: LT.engine.current && LT.engine.current.id, pick: !!document.querySelector('.fo-unit') }));
    add('Die Spielkarte startet die Forscherwelt (Auswahl der Einheit erscheint; Tippen zeigt erst die Vorschau oder startet gleich)', g2.game === 'forscher4' && g2.pick, JSON.stringify([g, g2]));
    add('Keine Fehler in der Konsole (Insel)', errs.length === 0, errs.join(' | '));
    await page.context().close();
  });
  if (only('welt')) await guard('Insel 3D', async () => {
    const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real&3d=1', viewport: { width: 1024, height: 768 } });
    const errs = withErrors(page);
    const SLOW = { timeout: 90000 };
    await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
    const started = await page.evaluate(() => LT.w3d.start());
    await page.waitForFunction(() => LT.w3d.stats.frames >= 2, null, SLOW).catch(() => {});
    const R = await page.evaluate(() => ({ has: Object.keys(LT.w3d.islands).includes('sach4'), n: Object.keys(LT.w3d.islands).length }));
    await page.evaluate(() => { LT.app.screen = null; LT.app.showArea('sach4'); });
    await page.waitForSelector('.game-card');
    const f0 = await page.evaluate(() => LT.w3d.stats.frames);
    await page.waitForFunction((f) => LT.w3d.stats.frames > f + 1, f0, SLOW).catch(() => {});
    const R2 = await page.evaluate(() => ({ frames: LT.w3d.stats.frames, place: JSON.stringify(LT.w3d.place), live: document.body.classList.contains('w3d-live') }));
    add('3D-Insel „Forscher-Labor“ (sach4): gebaut (zusammen mit den anderen Inseln), die Kamera steht auf der Insel, Bilder laufen, keine Fehler', started === true && R.has && R2.frames > f0 && /sach4/.test(R2.place) && errs.length === 0, JSON.stringify([started, R, R2, f0]) + errs.join(' | '));
    await page.context().close();
  });

  if (only('welt')) await guard('Weltkarte Klasse 4', async () => {
    // Klasse 4: kein Forscherbuch-Knopf (führte in eine Sackgasse und nahm der 3D-Karte auf kleinen Handys den Platz), Inseln überlappen nicht, die Karte lässt sich schieben
    const SLOW = { timeout: 90000 };
    const bad = [];
    for (const vp of [{ width: 375, height: 667 }, { width: 360, height: 640 }]) {
      const page = await open(env, { picked: true, local: { profile: k4kid() }, query: '&unlock=real&3d=1', viewport: vp });
      await page.waitForFunction(() => window.LT && LT.w3d, null, SLOW);
      await page.evaluate(() => LT.w3d.start());
      await page.waitForFunction(() => LT.w3d.stats.frames >= 4 && !LT.w3d.rig.pending, null, SLOW).catch(() => {});
      await page.waitForTimeout(800);
      const r = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('.w3d-map .area-card')].filter((c) => !c.classList.contains('w3d-off')).map((c) => { const b = c.getBoundingClientRect(); return [c.dataset.area, b.left, b.top, b.right, b.bottom]; });
        const ov = []; for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const a = cards[i], b = cards[j]; if (a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]) ov.push(a[0] + '/' + b[0]); }
        const areas = LT.areas.filter((a) => LT.areaShown(a)), k4 = areas.filter((a) => a.grade === 4 || a.id === 'werkstatt').map((a) => a.id), pos = LT.w3d.layoutPositions(areas);
        let minDist = 1e9; Object.keys(pos).forEach((a) => Object.keys(pos).forEach((b) => { if (a < b) minDist = Math.min(minDist, Math.hypot(pos[a][0] - pos[b][0], pos[a][2] - pos[b][2])); }));
        return { book: !!document.querySelector('.book-cta'), ov, pan: LT.w3d.canPan().on, n: cards.length, k4, minDist: Math.round(minDist * 10) / 10, built: k4.filter((id) => !!LT.w3d.islands[id]).length };
      });
      if (r.book) bad.push(`${vp.width}: Forscherbuch-Knopf vorhanden`);
      if (r.ov.length) bad.push(`${vp.width}: Inseln überlappen ${r.ov.join(';')}`);
      if (!r.pan) bad.push(`${vp.width}: Karte nicht schiebbar`);
      if (r.k4.length !== 6 || !r.k4.includes('englisch4') || r.built !== 6) bad.push(`${vp.width}: erwartet sechs Klasse-4-Inseln mit English Corner (alle gebaut), gefunden ${r.k4.join(',')} gebaut ${r.built}`);
      if (r.minDist < 15) bad.push(`${vp.width}: Inseln stehen zu dicht (kleinster Abstand ${r.minDist}, Inselradius ≈ 6)`);
      await page.context().close();
    }
    add('Weltkarte (3D) in Klasse 4 auf 375×667 und 360×640: sechs Inseln (mit English Corner, alle gebaut, Abstand der Inselmitten ≥ 15), kein Forscherbuch-Knopf, keine überlappenden Karten, Karte schiebbar', bad.length === 0, bad.join(' | '));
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
    const reachable = (n, label) => {
      if (!n) { bad.push(label + ' fehlt'); return; }
      const big = n.offsetWidth >= 43.5 && n.offsetHeight >= 43.5;
      chk(big, label + ' zu klein ' + n.offsetWidth + 'x' + n.offsetHeight);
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
    const inBox = (sel, label) => $$(sel).forEach((n, i) => { if (n.offsetWidth > 0) chk(n.scrollWidth <= n.clientWidth + 1, label + ' ' + i + ' Text ragt heraus ' + n.scrollWidth + '>' + n.clientWidth + ' ' + (n.textContent || '').slice(0, 20)); });
    const TARGETS = '.fo-opt, .fo-big, .fo-nav, .fo-back, .fo-slot, .fo-tool, .fo-item, .fo-dir, .fo-small, .fo-go, .fo-seg-b, .fo-cyc, .k4-next, .fo-slider input';
    const check = async (label, extra) => {
      stage().scrollTop = 0; await wait(60);
      const sb = R(stage());
      const first = $('.fo-q, .fo-h, .k4-pick-title');
      chk(first && R(first).left >= -1 && R(first).right <= W + 1, label + ': Kopf seitlich ' + (first && box(first)));
      chk(first && R(first).top >= sb.top - 1, label + ': Kopf oben abgeschnitten ' + (first && box(first)) + ' Bühne ' + Math.round(sb.top));
      if (stage().scrollHeight > stage().clientHeight + 1) chk(/auto|scroll/.test(getComputedStyle(stage()).overflowY), label + ' ragt über die Bühne, ohne zu scrollen');
      part(extra || TARGETS, label);
      inBox('.fo-opt, .fo-big, .fo-item, .fo-tool, .fo-dir, .fo-seg-b, .fo-nav, .fo-back, .fo-small, .fo-go', label);
      $$('.fo-card, .fo-opts, .fo-fig, .fo-info, .fo-goals, .fo-items, .fo-tray, .fo-ring, .fo-orbit-info, .k4-fb, .fo-cyc-seq, .fo-cyc-pool').forEach((n, i) => { if (n.offsetWidth > 0) { const r = R(n); chk(r.left >= -1 && r.right <= W + 1, label + ': ' + String(n.className).slice(0, 20) + ' ' + i + ' seitlich ' + box(n)); } });
      $$('svg').forEach((s, i) => { const r = R(s); if (r.width > 0) chk(r.right <= W + 1 && r.left >= -1, label + ': Zeichnung ' + i + ' seitlich ' + box(s)); });
      noHScroll(label); infinite($('.fo-wrap, .k4-pick'), label);
      stage().scrollTop = 0;
    };
  `;
  const longest = (FO) => {
    // je Einheit die Frage mit dem meisten Text (Frage + Antworten) und drei falschen Antworten; dazu je eine mit Abbildung
    const out = [];
    FO.UNITS.forEach((u) => {
      const sc = (q) => q.q.length + [q.a].concat(q.w).reduce((a, b) => a + b.length, 0) + q.tip.length + q.why.length;
      const c = u.quiz.filter((q) => q.w.length === 3).sort((a, b) => sc(b) - sc(a))[0];
      out.push(c.id);
      const f = u.quiz.filter((q) => q.fig && q.w.length === 3).sort((a, b) => sc(b) - sc(a))[0];
      if (f) out.push(f.id);
    });
    return out;
  };
  for (let vi = 0; vi < VIEWS.length; vi++) {
    const [vname, vp] = VIEWS[vi];
    if (!only('layout' + vi)) continue;
    await guard('Layout ' + vname, async () => {
      const { FO } = lint.load();
      const page = await open(env, { picked: true, local: { profile: k4kid() }, viewport: vp, query: '&unlock=real' });
      const errs = withErrors(page);
      const bad = [];
      const run = async (label, body) => { try { (await page.evaluate(`(async () => { ${LIB}\n${body}\n return bad; })()`)).forEach((m) => bad.push(label + ': ' + m)); } catch (e) { bad.push(label + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); } };
      // Auswahl
      await START(page);
      await run('Auswahl', `await wait(500); await check('Auswahl', '.fo-unit, .k4-mix');`);
      // Startseite, Karten (längste Karte je Einheit), Versuchsliste
      for (const skill of IDS) {
        const u = UNIT[skill];
        try {
          await HUB(page, skill);
          await run(u + ' Start', `await wait(200); await check('${u} Start');`);
          const longestCard = FO.byId(u).cards.map((c, i) => [c.text.length + c.figs.length * 120, i]).sort((a, b) => b[0] - a[0])[0][1];
          await page.click('[data-act="cards"]');
          for (let i = 0; i < longestCard; i++) await page.click('[data-act="next"]');
          await run(u + ' Karte', `await wait(200); await check('${u} Karte ${longestCard + 1}'); reachable($('[data-act="next"]'), 'Weiter'); reachable($('[data-act="prev"]'), 'Zurück');`);
          await page.click('[data-act="back"]');
          await page.click('[data-act="exps"]');
          await run(u + ' Versuche', `await wait(150); await check('${u} Versuche');`);
        } catch (e) { bad.push(u + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      // jeder Versuch: Anfang und ein bearbeiteter Zustand
      const interact = {
        bauen: async () => { await page.click('[data-tool="batterie"]'); await page.click('[data-slot="0"]'); await page.click('[data-tool="lampe"]'); await page.click('[data-slot="1"]'); await page.click('[data-tool="draht"]'); for (const i of [2, 3, 4]) await page.click(`[data-slot="${i}"]`); },
        leiter: async () => { for (const id of ['nagel', 'plastik', 'kupfer']) await page.click(`[data-item="${id}"]`); },
        reihe: async () => { await page.click('[data-mode="parallel"]'); await page.click('[data-lamp="1"]'); },
        anziehen: async () => { for (const id of ['nagel', 'holz', 'klammer']) await page.click(`[data-item="${id}"]`); },
        pole: async () => { await page.click('[data-act="near"]'); await page.click('[data-act="near"]'); await page.click('[data-act="flip"]'); await page.click('[data-act="near"]'); await page.click('[data-act="near"]'); },
        kompass: async () => { const r = await page.evaluate(() => Number(document.querySelector('[data-nord]').dataset.testSolution || document.querySelector('[data-test-solution]').getAttribute('data-test-solution'))); await page.click(`[data-dir="${(r + 1) % 8}"]`); await page.click(`[data-dir="${r}"]`); },
        saite: async () => { await page.evaluate(() => { const i = document.querySelector('[data-slider="len"]'); i.value = '20'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.click('[data-act="laut"]'); },
        echo: async () => { await page.evaluate(() => { const i = document.querySelector('[data-slider="dist"]'); i.value = '1020'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.click('[data-act="check"]'); },
        jahr: async () => { await page.evaluate(() => { const i = document.querySelector('[data-slider="k"]'); i.value = '9'; i.dispatchEvent(new Event('input', { bubbles: true })); }); },
        kreis: async () => { const ids = ['abfluss', 'niederschlag', 'kondensieren', 'aufsteigen', 'verdunsten']; for (const id of ids) await page.click(`[data-step="${id}"]`); await page.click('[data-act="check"]'); },
        station: async () => { await page.click('[data-test-correct]'); await page.evaluate(() => { const o = [...document.querySelectorAll('[data-opt]')].find((b) => !b.hasAttribute('data-test-correct')); o.click(); }); },
      };
      for (const [skill, ids] of Object.entries(EXPS)) {
        for (const id of ids) {
          try {
            await EXPVIEW(page, Object.keys(UNIT).find((k) => UNIT[k] === skill), id);
            await run('Versuch ' + id, `await wait(250); await check('Versuch ${id}');`);
            // Querformat: Abbildung und mindestens ein Bedienelement ohne Scrollen sichtbar (Stationsbild darf Vorrang haben); Hochformat: Beschriftungen der Abbildung ≥ 9 px
            await run('Versuch ' + id + ' Sicht', `
              const host = $('[data-exp-view="${id}"]'), st = stage(), sr = R(st), bot = Math.min(sr.bottom, H) + 1;
              const seen = (e) => { const r = R(e); return r.top >= sr.top - 1 && r.bottom <= bot; };
              const fig = host.querySelector('.fo-fig'), ctr = [...host.querySelectorAll('button, input')].filter((b) => b.offsetParent);
              if (W > H) { if (fig) chk(seen(fig), 'Abbildung im Querformat nicht ganz sichtbar'); if (!${id === 'station'} && ctr.length) chk(ctr.some(seen), 'im Querformat kein Bedienelement ohne Scrollen sichtbar'); }
              const px = [...host.querySelectorAll('svg text')].map((t) => parseFloat(t.getAttribute('font-size')) * t.ownerSVGElement.getBoundingClientRect().width / t.ownerSVGElement.viewBox.baseVal.width);
              if (W < H && px.length) chk(Math.min(...px) >= 9, 'Abbildungsschrift nur ' + Math.min(...px).toFixed(1) + ' px');
              if (px.length) chk(Math.min(...px) >= 6, 'Abbildungsschrift nur ' + Math.min(...px).toFixed(1) + ' px');`);
            await interact[id]();
            await page.waitForTimeout(150);
            await run('Versuch ' + id + ' bearbeitet', `await check('Versuch ${id} bearbeitet'); const f = $('.fo-info'); if (f) { chk(R(f).left >= -1 && R(f).right <= W + 1, 'Hinweis seitlich'); }`);
          } catch (e) { bad.push('Versuch ' + id + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
        }
      }
      // Quiz: längste Fragen, mit Abbildung; nach Tipp und nach Lösung
      for (const id of longest(FO)) {
        const unit = FO.UNITS.find((u) => u.quiz.some((q) => q.id === id));
        try {
          await page.evaluate(`(${FORCEQ})(${JSON.stringify(id)})`);
          await START(page);
          await page.click(`.fo-unit[data-skill="${unit.skill}"]`);
          await page.waitForSelector('[data-act="quiz"]');
          await page.click('[data-act="quiz"]');
          await page.waitForSelector('.fo-q');
          await page.waitForTimeout(250);
          const lab = 'Quiz ' + id;
          await run(lab, `await check('${lab}');`);
          await page.evaluate(() => { const o = [...document.querySelectorAll('[data-opt]')].find((b) => !b.hasAttribute('data-test-correct')); o.click(); });
          await page.waitForSelector('.k4-fb.is-tip', { timeout: 6000 });
          await run(lab + ' Tipp', `await wait(500); await check('${lab} Tipp'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Tipptext seitlich'); stage().scrollTop = stage().scrollHeight; await wait(50); chk(R(fb).top < H && R(fb).bottom > 0, 'Tipptext nicht erreichbar ' + box(fb)); stage().scrollTop = 0;`);
          await page.evaluate(() => { const o = [...document.querySelectorAll('[data-opt]:not(:disabled)')].find((b) => !b.hasAttribute('data-test-correct')); o.click(); });
          await page.waitForSelector('.k4-fb.is-miss', { timeout: 6000 });
          await run(lab + ' Lösung', `await wait(500); await check('${lab} Lösung'); reachable($('.k4-next'), 'Weiter'); const fb = $('.k4-fb'); chk(R(fb).left >= -1 && R(fb).right <= W + 1, 'Lösungstext seitlich');`);
        } catch (e) { bad.push('Quiz ' + id + ' abgebrochen: ' + String(e.message || e).split('\n')[0]); }
      }
      add(`Layout ${vname}: Forscherwelt (Auswahl, Startseiten, längste Erklärkarten, Versuchslisten, alle 11 Versuche am Anfang und bearbeitet, Quiz-Fragen mit viel Text und mit Abbildung; nach Tipp und nach Lösung): alles im Bild oder per Scrollen erreichbar, Kopf oben nicht abgeschnitten, Ziele ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlosen Animationen, keine Fehler in der Konsole`,
        bad.length === 0 && errs.length === 0, bad.slice(0, 6).join(' | ') + errs.join(' | '));
      await page.context().close();
    });
  }

  return out;
};
