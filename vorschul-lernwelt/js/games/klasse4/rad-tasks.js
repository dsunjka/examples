/* ==========================================================================
   Fahrrad-Profi – Aufgaben-Erzeuger (Heimat- und Sachunterricht 3/4, Mobilitäts- und Verkehrserziehung; Radfahrausbildung Klasse 4 in Bayern).
   Reine Logik ohne Oberfläche: LT.k4.rad (Daten in rad-daten.js, Bilder in rad-svg.js, Löser in rad-solver.js) bekommt SKILLS, byId, ids, gen, build, answer, check,
   metric, lint, verify, LV, genScene.

   Sechs Fertigkeiten mit je acht Stufen (Schlüssel mit Vorsatz „fr“):
     frzeichen   Verkehrszeichen: Name, Bild, Gruppe, Bedeutung (22 selbst gezeichnete Zeichen)
     frvorfahrt  Vorfahrt an Kreuzungen: rechts vor links, Schilder 205 / 206 / 306, Ampeln; „Wer fährt zuerst?“ und Reihenfolge (Szenen mit Löser)
     frabbiegen  Abbiegen: Rückschau, Handzeichen, Einordnen, indirektes Linksabbiegen, Gegenverkehr und Fußgänger (Szenen mit Löser)
     frrad       Das verkehrssichere Fahrrad: Was fehlt? und Ausrüstung nach StVZO
     frregeln    Regeln und richtiges Verhalten: Gehweg, Abstand, Handy, Helm, Ampel, Zebrastreifen, toter Winkel …
     frszene     Fahrradprüfung „Ernstfall“: Straßenbilder und Kreuzungen, „Was ist richtig?“

   Eine Aufgabe: { skill, key, lv, k (Art), p ({ s: Startwert, lv }), ui ('choice' | 'first' | 'order'), q, a (richtige Antwort), an (Antwort als Text),
                   opts (Auswahl; bei first die Buchstaben, bei order die Buchstaben zum Antippen), optSigns (Auswahlbilder sind Verkehrszeichen),
                   fig (Bild: { k: 'sign' | 'scene' | 'bike' | 'hand' | … }), tip („So geht’s“, verrät die Lösung nicht), why (Merksatz), f (Fakten, rad-daten.js), m (Schwierigkeit) }.
   Eine Aufgabe ist eine reine Funktion von (Art, Startwert, Stufe): build(skill, k, p) erzeugt sie noch einmal (Wiederholung „morgen“).
   Kreuzungsszenen würfelt der Erzeuger, GELÖST werden sie nur vom Löser (rad-solver.js); mehrdeutige Szenen (Patt, nicht belegte Regeln) werden verworfen.

   Schwierigkeitsmaß (metric, nur für Tests):
     Zeichen       0,8 · Bekanntheit (1 bis 5) + Fragenart (Name 0,5; Gruppe 0,6; Bild zum Namen 0,8; Bedeutung 1,2) + 0,4 je verwechslungsähnlichem Ablenker
     Kreuzung      0,8 · Zahl der Beteiligten + 0,5 · Zahl der Kreuzungen der Wege + 0,6 · Zahl der Abbieger + Schilder (205/206 0,5; mit 306 1; Ampel 0,6) + Reihenfolge 1,0
     Fahrrad       Was fehlt: 0,5 (bei zwei Teilen 3) + 0,9 · (Auffälligkeit des Teils – 1) + 0,5 für das Bild
     von Hand      r + n + 0,5 · x (+ 0,5 mit Bild): Regeln r, genaue Zahl oder Ausnahme n, Verlockung x (rad-daten.js); die Stufe folgt dem Rang nach diesem Maß
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const D = K.rad;
  const ARMS = D.ARMS;

  /* ======================================================================= Zufall und Hilfen */
  function rng(seed) {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const R = {
      f,
      int: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(f() * arr.length)],
      shuffle: (arr) => {
        const x = arr.slice();
        for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
        return x;
      },
      sample: (arr, n) => R.shuffle(arr).slice(0, n),
    };
    return R;
  }
  const mkTask = (skill, lv, k, p, o) => Object.assign({ skill, key: skill, lv, k, p }, o);
  const round2 = (v) => Math.round(v * 100) / 100;

  /* ======================================================================= Fertigkeiten und Stufen */
  const SKILLS = [
    {
      id: 'frzeichen', title: 'Verkehrszeichen', icon: '🛑',
      levels: ['Sehr bekannte Zeichen benennen', 'Mehr Zeichen benennen und finden', 'Gruppen der Zeichen und ähnliche Zeichen', 'Bedeutung der bekannten Zeichen', 'Bedeutung und verwechselbare Zeichen', 'Seltenere Zeichen für Radfahrer', 'Wege für Rad und Fußgänger unterscheiden', 'Alle Zeichen sicher auseinanderhalten'],
      goal: 'Sie erkennt die Verkehrszeichen, die für Radfahrer wichtig sind, kennt ihre Namen und Bedeutung und ordnet sie den Gruppen zu (Gefahr-, Vorschrift-, Richtzeichen).',
    },
    {
      id: 'frvorfahrt', title: 'Vorfahrt', icon: '🚦',
      levels: ['Rechts vor links, zwei Fahrzeuge', 'Einmündung und Vorfahrt gewähren', 'Schilder und Abbiegen', 'Rechts vor links mit drei Fahrzeugen', 'Drei Fahrzeuge mit Schildern', 'Die Reihenfolge bestimmen', 'Ampeln und Entgegenkommende', 'Reihenfolge bei vier Fahrzeugen und Ampeln'],
      goal: 'Sie wendet rechts vor links, die Zeichen 205, 206 und 306 sowie Ampeln an und bestimmt, wer an einer Kreuzung zuerst fährt.',
    },
    {
      id: 'frabbiegen', title: 'Abbiegen', icon: '↪️',
      levels: ['Umsehen und Handzeichen', 'Einordnen, Fußgänger beachten', 'Rechts abbiegen mit Gegenverkehr', 'Links abbiegen, Gegenverkehr durchlassen', 'Fußgänger und andere Fahrzeuge', 'Abbiegen mit Schildern', 'Abbiegen mit Fußgängern und Fahrzeugen', 'Links abbiegen in schwierigen Lagen'],
      goal: 'Sie weiß, wie man sicher abbiegt (Rückschau, Handzeichen, Einordnen, indirektes Linksabbiegen) und wen sie beim Abbiegen durchlassen muss.',
    },
    {
      id: 'frrad', title: 'Verkehrssicheres Rad', icon: '🔧',
      levels: ['Was fehlt? (Licht, Klingel)', 'Bremsen, Klingel, Lichtfarben', 'Pedale und Reflektoren', 'Wann das Licht an sein muss', 'Reflektoren und Rücklicht', 'Zwei Teile fehlen', 'Seitliche Sichtbarkeit und Akkulicht', 'Zwei Teile und Pflicht oder Empfehlung'],
      goal: 'Sie weiß, was ein verkehrssicheres Fahrrad nach der StVZO braucht (Bremsen, Klingel, Licht, Rückstrahler), erkennt fehlende Teile und weiß, dass der Helm empfohlen, aber keine Pflicht ist.',
    },
    {
      id: 'frregeln', title: 'Regeln', icon: '📘',
      levels: ['Einfache Regeln (Rot, Rechtsfahren, Handy)', 'Gehweg und Rücksicht', 'Ampel, Helm und Zebrastreifen', 'Verkehrsberuhigte Bereiche und Zeichen', 'Abstand und Nebeneinanderfahren', 'Vorfahrtszeichen und toter Winkel', 'Altersgrenzen genau', 'Regeln kombinieren'],
      goal: 'Sie kennt die wichtigsten Verhaltensregeln für Radfahrer (Gehweg nach Alter, Rechtsfahren, Abstand, Handy, Kopfhörer, Helm, Ampel, Zebrastreifen, toter Winkel).',
    },
    {
      id: 'frszene', title: 'Fahrradprüfung', icon: '🏁',
      levels: ['Ampel und Zebrastreifen', 'Einfache Kreuzungen', 'Schilder in der Prüfung', 'Lkw, Türen und Kreuzungen', 'Kreuzungen mit drei Fahrzeugen', 'Abbiegen im Ernstfall', 'Schilder und Abbiegen zugleich', 'Prüfung wie im echten Verkehr'],
      goal: 'Sie entscheidet in Straßenbildern und an Kreuzungen wie in der Radfahrprüfung, was richtig ist (Ampel, Zebrastreifen, Lkw, Autotür, Vorfahrt).',
    },
  ];

  /* ======================================================================= Verkehrszeichen (frzeichen) */
  const Z = D.ZEICHEN;
  const zOf = (no) => D.zeichen(no);
  const disp = (z) => (z.alt ? `${z.n} (${z.alt})` : z.n);
  const FAM = { '237': 'rad', '240': 'rad', '241': 'rad', '254': 'rad', '244.1': 'rad', '138': 'rad', '239': 'fuss', '133': 'fuss', '350': 'fuss', '325.1': 'fuss', '136': 'fuss', '205': 'vf', '206': 'vf', '306': 'vf', '102': 'vf', '208': 'vf', '250': 'verbot', '267': 'verbot', '220': 'verbot', '101': 'gen', '123': 'gen', '131': 'gen' };
  D.FAM = FAM;
  const KW = { b2n: 0.5, art: 0.6, n2b: 0.8, bed: 1.2 };
  const SIM = [0, 0, 0, 1, 2, 2, 3, 3]; // höchstens so viele verwechslungsähnliche Ablenker je Stufe
  const ZKIND = {
    b2n(R, lv, d0, d1) {
      const t = pickD(R, Z, d0, d1);
      const dis = distract(R, t, Z.filter((z) => z.no !== t.no && Math.abs(z.d - t.d) <= 2 + (lv > 4 ? 2 : 0)), SIM[lv - 1], 3);
      const opts = R.shuffle([disp(t)].concat(dis.list.map(disp)));
      return { ui: 'choice', q: 'Wie heißt dieses Verkehrszeichen?', a: disp(t), an: disp(t), opts, fig: { k: 'sign', no: t.no }, tip: 'Schau genau auf Form, Farbe und das Bild im Schild.', why: `Zeichen ${t.no} heißt „${t.n}“. ${t.mean}`, f: t.f, m: { z: 1, d: t.d, kw: KW.b2n, sim: dis.sim } };
    },
    n2b(R, lv, d0, d1) {
      const t = pickD(R, Z, d0, d1);
      const dis = distract(R, t, Z.filter((z) => z.no !== t.no && Math.abs(z.d - t.d) <= 2 + (lv > 4 ? 2 : 0)), SIM[lv - 1], 3);
      const opts = R.shuffle([t.no].concat(dis.list.map((z) => z.no)));
      return { ui: 'choice', q: `Welches Zeichen heißt „${disp(t)}“?`, a: t.no, an: `Zeichen ${t.no}: ${t.n}`, opts, optSigns: true, fig: null, tip: 'Vergleiche Form und Farbe der Schilder. Welche passen zum Namen?', why: `Zeichen ${t.no} heißt „${t.n}“. ${t.mean}`, f: t.f, m: { z: 1, d: t.d, kw: KW.n2b, sim: dis.sim } };
    },
    art(R, lv, d0, d1) {
      const t = pickD(R, Z, d0, d1);
      const g = ['g', 'v', 'r'];
      return { ui: 'choice', q: 'Zu welcher Gruppe gehört dieses Verkehrszeichen?', a: D.GRUPPEN[t.g].kid, an: D.GRUPPEN[t.g].n, opts: g.map((x) => D.GRUPPEN[x].kid), letters: false, fig: { k: 'sign', no: t.no }, tip: 'Dreieck, Kreis, Raute oder Rechteck? Form und Farbe des Schildes verraten viel.', why: `Zeichen ${t.no} („${t.n}“) ist ein ${D.GRUPPEN[t.g].n}.`, f: ['zeichenGruppen'], m: { z: 1, d: t.d, kw: KW.art, sim: 0 }, keepOrder: true };
    },
    bed(R, lv, d0, d1) {
      const t = pickD(R, Z, d0, d1);
      const others = Z.filter((z) => z.no !== t.no && FAM[z.no] !== FAM[t.no]);
      const dis = distract(R, t, others, SIM[lv - 1], 3);
      const opts = R.shuffle([t.mean].concat(dis.list.map((z) => z.mean)));
      return { ui: 'choice', q: 'Was bedeutet dieses Verkehrszeichen?', a: t.mean, an: t.mean, opts, fig: { k: 'sign', no: t.no }, tip: 'Überlege, was das Bild im Schild dir sagen will.', why: `Zeichen ${t.no} heißt „${t.n}“. ${t.mean}`, f: t.f, m: { z: 1, d: t.d, kw: KW.bed, sim: dis.sim } };
    },
  };
  /** Zeichen mit Bekanntheit im Fenster; ist es leer, das nächstliegende */
  function pickD(R, items, lo, hi) {
    let c = items.filter((x) => x.d >= lo && x.d <= hi);
    if (!c.length) { const best = Math.min(...items.map((x) => Math.min(Math.abs(x.d - lo), Math.abs(x.d - hi)))); c = items.filter((x) => Math.min(Math.abs(x.d - lo), Math.abs(x.d - hi)) === best); }
    return R.pick(c);
  }
  /** Ablenker: bis zu `sim` verwechslungsähnliche (konf) aus dem Pool, der Rest zufällig */
  function distract(R, t, pool, sim, n) {
    const cand = pool.filter((z) => (t.konf || []).indexOf(z.no) >= 0);
    const near = R.sample(cand, Math.min(sim, cand.length, n));
    const rest = R.sample(pool.filter((z) => near.indexOf(z) < 0), n - near.length);
    return { list: near.concat(rest), sim: near.length };
  }

  /* ======================================================================= Kreuzungsszenen */
  const OPP = (a) => ARMS[(ARMS.indexOf(a) + 2) % 4];
  const KIND_NAME = { car: 'Auto', bike: 'Fahrrad', truck: 'Lkw' };
  const TURN_TEXT = { S: 'geradeaus fahren', R: 'nach rechts abbiegen', L: 'nach links abbiegen' };
  /** Rezepte: need = Art der Frage, n = Fahrzeuge (mit „du“), tee/cross, sign, turns, light, ped, me */
  const RC = {
    f2n: { need: 'first', n: 2, cross: 1, sign: 'none', turns: 'S' },
    f2nT: { need: 'first', n: 2, tee: 'any', sign: 'none', turns: 'SR' },
    f2s: { need: 'first', n: 2, tee: 'any', sign: 'v205', turns: 'SR' },
    f2sL: { need: 'first', n: 2, tee: 'any', sign: 'vmix', turns: 'SRL' },
    f3n: { need: 'first', n: 3, tee: 'any', sign: 'none', turns: 'SR' },
    f3s: { need: 'first', n: 3, tee: 'any', sign: 'vmix', turns: 'SRL' },
    o3: { need: 'order', n: 3, tee: 'any', sign: 'vmix', turns: 'SRL' },
    f3a: { need: 'first', n: 3, tee: 'any', light: 1, turns: 'SRL', minGreen: 2 },
    o4: { need: 'order', n: 4, cross: 1, sign: 'vmix', turns: 'SRL' },
    o3a: { need: 'order', n: 3, tee: 'any', light: 1, turns: 'SRL', minGreen: 2 },
    // Abbiegen (du bist das Fahrrad A am Südarm)
    p1: { need: 'warte', n: 1, ped: 1, me: 1, sign: 'none', meTurns: 'R', cross: 1, truck: 0 },
    w2R: { need: 'warte', n: 2, me: 1, sign: 'vmix', meTurns: 'R', turns: 'SRL', cross: 1 },
    w2L: { need: 'warte', n: 2, me: 1, sign: 'none', meTurns: 'L', turns: 'SR', tee: 'any' },
    p2: { need: 'warte', n: 2, ped: 1, me: 1, sign: 'none', meTurns: 'RL', turns: 'SR', tee: 'any' },
    w3: { need: 'warte', n: 3, me: 1, sign: 'vmix', meTurns: 'RL', turns: 'SRL', cross: 1 },
    p2s: { need: 'warte', n: 2, ped: 1, me: 1, sign: 'vmix', meTurns: 'RL', turns: 'SR', cross: 1 },
    w3L: { need: 'warte', n: 3, me: 1, sign: 'vmix', meTurns: 'L', turns: 'SRL', cross: 1 },
    // Ernstfall: „Was ist richtig?“
    e2: { need: 'ernst', n: 2, me: 1, sign: 'none', meTurns: 'S', turns: 'S', cross: 1 },
    e2R: { need: 'ernst', n: 2, me: 1, sign: 'none', meTurns: 'RS', turns: 'SR', tee: 'any' },
    e2s: { need: 'ernst', n: 2, me: 1, sign: 'vmix', meTurns: 'SRL', turns: 'SR', tee: 'any' },
    e3n: { need: 'ernst', n: 3, me: 1, sign: 'none', meTurns: 'SR', turns: 'SR', cross: 1 },
    e3s: { need: 'ernst', n: 3, me: 1, sign: 'vmix', meTurns: 'SRL', turns: 'SR', cross: 1 },
    e3L: { need: 'ernst', n: 3, me: 1, sign: 'vmix', meTurns: 'L', turns: 'SRL', cross: 1 },
    e3a: { need: 'ernst', n: 3, me: 1, light: 1, meTurns: 'SL', turns: 'SRL', cross: 1, minGreen: 2 },
    e3p: { need: 'ernst', n: 3, me: 1, sign: 'vmix', meTurns: 'RL', turns: 'SRL', cross: 1, ped: 1 },
  };
  D.RECIPES = RC;
  function signsFor(R, mode, arms, main, minor) {
    if (mode === 'vmix') mode = R.pick(['v205', 'v206', 'm306', 'm306', 'none']);
    const s = {};
    if (mode === 'v205') minor.forEach((a) => { s[a] = '205'; });
    else if (mode === 'v206') minor.forEach((a) => { s[a] = '206'; });
    else if (mode === 'm306') { main.forEach((a) => { s[a] = '306'; }); const sg = R.pick(['205', '206']); minor.forEach((a) => { s[a] = sg; }); }
    return { signs: s, mode };
  }
  /** Eine Szene würfeln (kann null liefern, wenn die Würfel nicht passen) */
  function genScene(R, r) {
    const tee = r.cross ? false : r.tee === 'any' ? R.f() < 0.5 : !!r.tee;
    let arms = ARMS.slice();
    if (tee) { const miss = r.me ? R.pick(['W', 'N', 'E']) : R.pick(ARMS); arms = arms.filter((a) => a !== miss); }
    let main;
    if (tee) { const stem = arms.find((a) => arms.indexOf(OPP(a)) < 0); main = arms.filter((a) => a !== stem); } else main = R.pick([['S', 'N'], ['W', 'E']]);
    const minor = arms.filter((a) => main.indexOf(a) < 0);
    const sg = r.light ? { signs: {}, mode: 'ampel' } : signsFor(R, r.sign || 'none', arms, main, minor);
    let light = null;
    if (r.light) {
      const green = tee ? R.pick([main, minor]) : R.pick([['S', 'N'], ['W', 'E']]);
      light = {};
      arms.forEach((a) => { light[a] = green.indexOf(a) >= 0 ? 'gruen' : 'rot'; });
    }
    const ids = ['A', 'B', 'C', 'D'];
    let vArms;
    if (r.me) vArms = ['S'].concat(R.sample(arms.filter((a) => a !== 'S'), r.n - 1));
    else vArms = R.sample(arms, r.n);
    const nVeh = r.n;
    const veh = [];
    for (let i = 0; i < nVeh; i++) {
      const arm = vArms[i], me = !!(r.me && i === 0);
      const allowed = (me ? r.meTurns : r.turns).split('').filter((t) => arms.indexOf(D.exitArm(arm, t)) >= 0);
      if (!allowed.length) return null;
      const kind = me ? 'bike' : R.pick(['car', 'car', 'car', 'bike', 'truck']);
      veh.push({ id: ids[i], arm, turn: R.pick(allowed), kind, me });
    }
    // Buchstaben: bei Szenen ohne „du“ gemischt, damit A nicht immer unten steht
    if (!r.me) { const L = R.shuffle(ids.slice(0, nVeh)); veh.forEach((v, i) => { v.id = L[i]; }); veh.sort((a, b) => (a.id < b.id ? -1 : 1)); }
    let ped = null;
    if (r.ped) ped = { id: 'P', arm: D.exitArm(veh[0].arm, veh[0].turn) };
    return { arms, tee, main, signs: sg.signs, signMode: sg.mode, light, veh, ped };
  }
  D.genScene = genScene;
  const nameOf = (v) => `${KIND_NAME[v.kind]} ${v.id}`;
  const nmId = (scene, id) => { if (scene.ped && scene.ped.id === id) return `Fußgänger ${id}`; const v = scene.veh.find((x) => x.id === id); return v.me ? 'Fahrrad A (du)' : nameOf(v); };
  /** Satz, warum `lo` auf `hi` wartet */
  function reasonText(scene, code, lo, hi) {
    const L = nmId(scene, lo), H = nmId(scene, hi);
    const vh = (id) => scene.veh.find((x) => x.id === id);
    if (code === 'sign') {
      const sh = scene.signs[vh(hi).arm], sl = scene.signs[vh(lo).arm];
      if (sl === '205' || sl === '206') return `${L} hat Zeichen ${sl} und muss ${H} die Vorfahrt lassen.`;
      if (sh === '306') return `${H} fährt auf der Vorfahrtstraße (Zeichen 306), ${L} wartet.`;
      return `${H} hat durch die Schilder Vorrang vor ${L}.`;
    }
    if (code === 'gegen') return `${L} biegt links ab und muss ${H} aus der Gegenrichtung zuerst durchlassen.`;
    if (code === 'rvl') return `Rechts vor links: ${H} kommt von rechts, ${L} wartet.`;
    if (code === 'ampel') return `${H} hat Grün, ${L} hat Rot und wartet.`;
    return `Wer abbiegt, wartet auf Fußgänger: ${L} lässt ${H} zuerst gehen.`;
  }
  const edgeList = (sol) => Object.keys(sol.why).map((k) => [k[0], k[1], sol.why[k]]);
  /** Auf wen wartet `id` – direkt oder über andere (A wartet auf B, B auf C: A wartet auch auf C)? Eine Antwort „auf C“ wäre dann ebenfalls vertretbar. */
  function waitsFor(yields, id) {
    const out = new Set(), todo = [id];
    while (todo.length) { (yields[todo.pop()] || []).forEach((x) => { if (!out.has(x)) { out.add(x); todo.push(x); } }); }
    return out;
  }
  D.waitsFor = waitsFor;

  function sceneMetric(scene, sol, need) {
    const n = scene.veh.length + (scene.ped ? 1 : 0);
    const turns = scene.veh.filter((v) => v.turn !== 'S').length;
    const sgn = Object.values(scene.signs).filter(Boolean);
    const signTerm = scene.light ? 0.6 : sgn.indexOf('306') >= 0 ? 1 : sgn.length ? 0.5 : 0;
    const orderTerm = need === 'order' ? 1 : need === 'ernst' || need === 'warte' ? 0.5 : 0;
    return { n, conf: sol.conflicts.length, turns, signTerm, orderTerm, ped: scene.ped ? 0.5 : 0, val: round2(0.8 * n + 0.5 * sol.conflicts.length + 0.6 * turns + signTerm + orderTerm + (scene.ped ? 0.5 : 0)) };
  }

  const TIP_SCENE = {
    first: 'Gibt es Schilder oder eine Ampel? Wenn nicht, gilt eine Regel mit „rechts“ und „links“. Prüfe Paar für Paar, wer wem im Weg ist.',
    order: 'Finde zuerst den, der auf niemanden warten muss. Dann den, der nur noch auf ihn wartet, und so weiter.',
    warte: 'Prüfe jede Person und jedes Fahrzeug im Bild einzeln: Kreuzt sich der Weg mit deinem? Gibt es Schilder oder Ampeln? Und was gilt für alle, die abbiegen?',
    ernst: 'Welche Wege kreuzen sich mit deinem? Gehe jede Person und jedes Fahrzeug im Bild einzeln durch. Achte auf Schilder, Ampeln und darauf, wer von rechts kommt.',
  };
  function sceneTask(skill, lv, k, p) {
    const r = RC[k];
    const R = rng(p.s);
    let scene = null, sol = null, tries = 0;
    for (; tries < 2000; tries++) {
      const sc = genScene(R, r);
      if (!sc) continue;
      if (r.light && sc.veh.filter((v) => sc.light[v.arm] === 'gruen').length < (r.minGreen || 1)) continue;
      const s = D.solve(sc);
      if (!s.ok) continue;
      if (r.need === 'first' && s.first.length !== 1) continue;
      if (r.need === 'order' && s.orders.length !== 1) continue;
      if (r.need === 'warte' || r.need === 'ernst') {
        if (s.yields.A.length > 1) continue;
        // „Auf wen musst du warten?“ muss genau eine Antwort haben: wartet A auf B und B auf C, wäre „C“ ebenfalls richtig, also verwerfen
        if (D.waitsFor(s.yields, 'A').size !== s.yields.A.length) continue;
        if (r.mustYield && !s.yields.A.length) continue;
        if (!s.yields.A.length && R.f() > 0.3) continue;
        if (r.ped && s.yields.A.indexOf('P') < 0) continue; // Fußgänger-Szene: „du“ muss den Fußgänger durchlassen
      }
      scene = sc; sol = s; break;
    }
    if (!scene) throw new Error('Szene nicht gefunden: ' + k);
    const m = sceneMetric(scene, sol, r.need);
    const base = { fig: { k: 'scene', scene }, f: ['rechtsVorLinks', 'vorfahrtZeichen'], m: Object.assign({ sc: 1, tries }, m) };
    const ids = scene.veh.map((v) => v.id).concat(scene.ped ? ['P'] : []);
    const fl = scene.ped || r.need !== 'first' ? base.f.concat(r.ped ? ['linksGegen'] : r.need === 'warte' || r.need === 'ernst' ? ['linksGegen'] : []) : base.f;
    base.f = scene.light ? ['ampelRad'].concat(r.need === 'first' || r.need === 'order' ? ['linksGegen'] : fl) : fl;
    if (r.need === 'first') {
      const a = sol.first[0];
      const edges = edgeList(sol).filter((e) => e[1] === a);
      const why = `${nmId(scene, a)} darf zuerst fahren. ` + edges.map((e) => reasonText(scene, e[2], e[0], e[1])).join(' ');
      return mkTask(skill, lv, k, p, Object.assign(base, { ui: 'first', q: 'Wer darf zuerst fahren?', a, an: nmId(scene, a), opts: ids, tip: TIP_SCENE.first, why }));
    }
    if (r.need === 'order') {
      const a = sol.orders[0];
      const txt = a.split('').map((c, i) => (i ? 'dann ' : '') + nmId(scene, c)).join(', ');
      // nur die Gründe, die nicht schon aus anderen folgen (A wartet auf C, wenn A auf B und B auf C wartet): so bleibt die Erklärung kurz
      const E = edgeList(sol), direct = E.filter((e) => !E.some((f) => f[0] === e[0] && f[1] !== e[1] && E.some((g) => g[0] === f[1] && g[1] === e[1])));
      const why = `Reihenfolge: ${txt}. ` + direct.map((e) => reasonText(scene, e[2], e[0], e[1])).join(' ');
      return mkTask(skill, lv, k, p, Object.assign(base, { ui: 'order', q: 'In welcher Reihenfolge fahren die Fahrzeuge? Tippe sie nacheinander an.', a, an: txt, opts: ids, tip: TIP_SCENE.order, why }));
    }
    const me = scene.veh[0];
    const others = scene.veh.slice(1).map((v) => nmId(scene, v.id)).concat(scene.ped ? [nmId(scene, 'P')] : []);
    const edgesA = edgeList(sol).filter((e) => e[0] === 'A');
    if (r.need === 'warte') {
      const none = 'Niemanden, ich darf zuerst fahren';
      const a = sol.yields.A.length ? nmId(scene, sol.yields.A[0]) : none;
      const pool = others.concat([none]);
      const filler = ['Den, der zuerst an der Kreuzung war', 'Alle anderen'];
      let opts = pool.slice();
      if (others.length >= 2 && opts.length < 4) opts.push('Alle anderen');
      if (opts.length < 4) opts.push('Den, der zuerst an der Kreuzung war');
      void filler;
      const why = sol.yields.A.length ? `Du wartest auf ${a}. ${edgesA.map((e) => reasonText(scene, e[2], e[0], e[1])).join(' ')}` : `Du darfst zuerst fahren: Dein Weg wird von niemandem gekreuzt, der Vorrang hat.`;
      return mkTask(skill, lv, k, p, Object.assign(base, { ui: 'choice', q: `Du bist das gelbe Fahrrad A und willst ${TURN_TEXT[me.turn]}. Wen musst du zuerst durchlassen?`, a, an: a, opts: R.shuffle(opts), tip: TIP_SCENE.warte, why }));
    }
    // ernst: Was ist richtig?
    const A_ = 'A';
    const cand = [];
    scene.veh.slice(1).concat(scene.ped ? [{ id: 'P' }] : []).forEach((v) => {
      const nm = nmId(scene, v.id);
      // Aussagen, die nur über Umwege wahr sind (X wartet auf Y, Y auf mich), sind weder eindeutig richtig noch eindeutig falsch: weglassen
      const viaA = D.waitsFor(sol.yields, 'A'), viaV = D.waitsFor(sol.yields, v.id);
      const ok1 = sol.yields.A.indexOf(v.id) >= 0, ok2 = (sol.yields[v.id] || []).indexOf(A_) >= 0;
      if (ok1 || !viaA.has(v.id)) cand.push({ t: `Ich muss auf ${nm} warten.`, ok: ok1 });
      if (ok2 || !viaV.has(A_)) cand.push({ t: `${nm} muss auf mich warten.`, ok: ok2 });
    });
    cand.push({ t: 'Ich darf zuerst fahren, ich muss niemanden durchlassen.', ok: sol.yields.A.length === 0 });
    const always = [{ t: 'Fahrräder haben immer Vorfahrt.', ok: false }, { t: 'Wer zuerst an der Kreuzung ist, darf zuerst fahren.', ok: false }, { t: 'Wir müssen beide aufeinander warten.', ok: false }];
    const truth = R.pick(cand.filter((c) => c.ok));
    const falses = R.shuffle(cand.filter((c) => !c.ok)).slice(0, 3);
    const fill = R.shuffle(always);
    while (falses.length < 3) falses.push(fill.shift());
    if (falses.length === 3 && R.f() < 0.5) falses[R.int(0, 2)] = fill.length ? fill[0] : falses[0];
    const uniq = []; falses.forEach((c) => { if (!uniq.some((x) => x.t === c.t) && c.t !== truth.t) uniq.push(c); });
    always.forEach((c) => { if (uniq.length < 3 && !uniq.some((x) => x.t === c.t)) uniq.push(c); });
    const opts = R.shuffle([truth].concat(uniq.slice(0, 3)));
    const why = (sol.yields.A.length ? `Du wartest auf ${nmId(scene, sol.yields.A[0])}. ${edgesA.map((e) => reasonText(scene, e[2], e[0], e[1])).join(' ')}` : 'Du musst niemanden durchlassen.') + (edgeList(sol).filter((e) => e[1] === 'A').length ? ' ' + edgeList(sol).filter((e) => e[1] === 'A').map((e) => reasonText(scene, e[2], e[0], e[1])).join(' ') : '');
    return mkTask(skill, lv, k, p, Object.assign(base, { ui: 'choice', q: `Du bist das gelbe Fahrrad A und willst ${TURN_TEXT[me.turn]}. Was ist richtig?`, a: truth.t, an: truth.t, opts: opts.map((c) => c.t), tip: TIP_SCENE.ernst, why }));
  }

  /* ======================================================================= Fahrrad: Was fehlt? (frrad) */
  const PART_LABEL = { scheinwerfer: 'Der Scheinwerfer vorn', ruecklicht: 'Das rote Rücklicht hinten', klingel: 'Die Klingel', pedal: 'Die gelben Pedalrückstrahler', seite: 'Die Reflektoren an den Rädern' };
  const PART_D = { scheinwerfer: 1, ruecklicht: 1, klingel: 2, pedal: 3, seite: 3 };
  const PART_FACT = { scheinwerfer: 'licht', ruecklicht: 'licht', klingel: 'klingel', pedal: 'pedal', seite: 'seite' };
  const PART_WHY = { scheinwerfer: 'Vorn gehört ein Scheinwerfer mit weißem Licht ans Rad.', ruecklicht: 'Hinten gehört ein rotes Rücklicht ans Rad.', klingel: 'Jedes Fahrrad braucht eine helltönende Klingel.', pedal: 'Die Pedale haben gelbe Rückstrahler, nach vorn und nach hinten.', seite: 'Die Räder brauchen Reflektoren (Speichenstrahler oder Reflexstreifen), damit man dich von der Seite sieht.' };
  const FRAD = {
    fehlt1(R, lv, d0, d1) {
      const cands = D.PARTS.filter((x) => PART_D[x] >= d0 && PART_D[x] <= d1);
      const miss = R.pick(cands.length ? cands : D.PARTS);
      const parts = D.PARTS.filter((x) => x !== miss);
      const decoy = R.sample(parts, 3);
      const opts = R.shuffle([miss].concat(decoy)).map((x) => PART_LABEL[x]);
      return { ui: 'choice', q: 'Was fehlt an diesem Fahrrad?', a: PART_LABEL[miss], an: PART_LABEL[miss], opts, fig: { k: 'bike', parts, opt: { streifen: R.f() < 0.4 } }, tip: 'Gehe das Fahrrad von vorn nach hinten durch: Licht, Klingel, Pedale, Räder.', why: PART_WHY[miss], f: [PART_FACT[miss]], m: { fr: 1, miss: [miss], d: PART_D[miss], val: round2(0.5 + 0.9 * (PART_D[miss] - 1) + 0.5) } };
    },
    fehlt2(R, lv, d0, d1) {
      const cands = D.PARTS.filter((x) => PART_D[x] >= d0 && PART_D[x] <= d1);
      const pool = cands.length >= 2 ? cands : D.PARTS;
      const first = R.pick(pool);
      const second = R.pick(D.PARTS.filter((x) => x !== first));
      const miss = [first, second].sort();
      const parts = D.PARTS.filter((x) => miss.indexOf(x) < 0);
      const pairs = [];
      D.PARTS.forEach((x, i) => D.PARTS.slice(i + 1).forEach((y) => pairs.push([x, y].sort())));
      const key = (pr) => pr.join('+');
      const wrongPairs = R.sample(pairs.filter((pr) => key(pr) !== key(miss)), 3);
      const lab = (pr) => `${PART_LABEL[pr[0]]} und ${PART_LABEL[pr[1]].replace(/^Der |^Die |^Das /, (m) => m.toLowerCase())}`;
      const opts = R.shuffle([miss].concat(wrongPairs)).map(lab);
      const dd = Math.max(PART_D[miss[0]], PART_D[miss[1]]);
      return { ui: 'choice', q: 'Zwei Teile fehlen an diesem Fahrrad. Welche?', a: lab(miss), an: lab(miss), opts, fig: { k: 'bike', parts, opt: { streifen: R.f() < 0.4 } }, tip: 'Gehe das Fahrrad von vorn nach hinten durch und zähle, was du siehst.', why: PART_WHY[miss[0]] + ' ' + PART_WHY[miss[1]], f: Array.from(new Set(miss.map((x) => PART_FACT[x]))), m: { fr: 1, miss, d: dd, val: round2(3 + 0.9 * (dd - 1) + 0.5) } };
    },
  };

  /* ======================================================================= Aufgaben von Hand */
  const score = (it) => it.m.r + it.m.n + 0.5 * it.m.x + (it.pic ? 0.5 : 0);
  D.HAND = {};
  Object.keys(D.ITEMS).forEach((skill) => {
    const list = D.ITEMS[skill].map((it, i) => ({ it, i, s: score(it) })).sort((a, b) => a.s - b.s || a.i - b.i);
    D.HAND[skill] = list.map((e, rank) => Object.assign(e.it, { score: e.s, lv: 1 + Math.floor((rank * 8) / list.length) }));
  });
  const handById = (skill, id) => D.HAND[skill].find((x) => x.id === id);
  /** Handzeichen von hinten: links oder rechts, zwei Fragetexte */
  function hzTask(skill, lv, p) {
    const R = rng(p.s);
    const side = R.pick(['links', 'rechts']);
    const v = R.int(0, 1);
    const a = side === 'links' ? 'Dass er nach links abbiegen will' : 'Dass er nach rechts abbiegen will';
    const opts = R.shuffle(['Dass er nach links abbiegen will', 'Dass er nach rechts abbiegen will', 'Dass er geradeaus weiterfährt', 'Dass er überholen will']);
    const q = v ? 'Was kündigt dieser Radfahrer mit seinem Arm an?' : `Ein Radfahrer streckt den ${side === 'links' ? 'linken' : 'rechten'} Arm zur Seite aus. Was kündigt er an?`;
    return mkTask(skill, lv, 'hz', { s: p.s, lv }, { ui: 'choice', q, a, an: a, opts, fig: { k: 'hand', side }, tip: 'Der Arm zeigt in eine Richtung. Das sagt dir etwas über den Plan des Radfahrers.', why: 'Mit dem ausgestreckten Arm kündigst du das Abbiegen an: den linken Arm für links, den rechten Arm für rechts.', f: ['rueckschau'], m: { hand: 1, hz: 1, val: v ? 1.5 : 1.0 } });
  }
  function handTask(skill, lv, id, p) {
    const it = handById(skill, id);
    const R = rng(p.s);
    const all = [it.a].concat(it.w);
    const letters = all.every((x) => /^[A-D]$/.test(x));
    const opts = letters ? all.slice().sort() : R.shuffle(all);
    return mkTask(skill, lv, 'h:' + id, { s: p.s, lv }, { ui: 'choice', q: it.q, a: it.a, an: letters ? it.a : it.a, opts, letters, fig: it.pic, tip: it.tip, why: it.why, f: it.f, m: { hand: 1, id, r: it.m.r, n: it.m.n, x: it.m.x, pic: it.pic ? 1 : 0, val: round2(it.score) } });
  }

  /* ======================================================================= Stufentabellen: [Art, Bekanntheit von, bis] */
  const LV = {
    frzeichen: [
      [['b2n', 1, 1]],
      [['b2n', 1, 2], ['n2b', 1, 2]],
      [['art', 1, 2], ['n2b', 1, 3], ['b2n', 2, 3]],
      [['b2n', 2, 3], ['bed', 1, 2], ['n2b', 2, 3]],
      [['bed', 2, 3], ['n2b', 3, 3], ['art', 2, 3]],
      [['b2n', 3, 4], ['bed', 3, 3], ['n2b', 3, 4]],
      [['bed', 3, 4], ['art', 3, 4], ['n2b', 4, 4], ['b2n', 4, 4]],
      [['b2n', 4, 5], ['bed', 4, 5], ['n2b', 4, 5], ['art', 4, 5]],
    ],
    frvorfahrt: [
      [['f2n', 0, 0]], [['f2nT', 0, 0], ['f2s', 0, 0]], [['f2s', 0, 0], ['f2sL', 0, 0]], [['f3n', 0, 0]], [['f3s', 0, 0]], [['o3', 0, 0]], [['f3a', 0, 0], ['o3', 0, 0]], [['o4', 0, 0], ['o3a', 0, 0]],
    ],
    frabbiegen: [
      [['hz', 0, 0], ['hand', 0, 0]], [['hz', 0, 0], ['hand', 0, 0]], [['hand', 0, 0], ['p1', 0, 0], ['w2R', 0, 0]], [['hand', 0, 0], ['w2R', 0, 0]], [['hand', 0, 0], ['w2L', 0, 0]], [['hand', 0, 0], ['p2', 0, 0], ['w2L', 0, 0]], [['hand', 0, 0], ['w3', 0, 0]], [['hand', 0, 0], ['w3L', 0, 0], ['p2s', 0, 0]],
    ],
    frrad: [
      [['hand', 0, 0], ['fehlt1', 1, 1]], [['hand', 0, 0], ['fehlt1', 1, 1]], [['hand', 0, 0], ['fehlt1', 1, 2]], [['hand', 0, 0], ['fehlt1', 2, 3], ['fehlt2', 1, 1]], [['hand', 0, 0], ['fehlt1', 3, 3], ['fehlt2', 1, 2]], [['hand', 0, 0], ['fehlt2', 1, 2]], [['hand', 0, 0], ['fehlt2', 1, 3]], [['hand', 0, 0], ['fehlt2', 2, 3]],
    ],
    frregeln: [[['hand', 0, 0]], [['hand', 0, 0]], [['hand', 0, 0]], [['hand', 0, 0]], [['hand', 0, 0]], [['hand', 0, 0]], [['hand', 0, 0]], [['hand', 0, 0]]],
    frszene: [
      [['hand', 0, 0], ['e2', 0, 0]], [['hand', 0, 0], ['e2R', 0, 0]], [['hand', 0, 0], ['e2s', 0, 0]], [['hand', 0, 0], ['e3n', 0, 0]], [['hand', 0, 0], ['e3s', 0, 0]], [['hand', 0, 0], ['e3L', 0, 0], ['e3p', 0, 0]], [['hand', 0, 0], ['e3a', 0, 0], ['e3p', 0, 0]], [['hand', 0, 0], ['e3a', 0, 0], ['e3L', 0, 0], ['e3p', 0, 0], ['e3p', 0, 0]],
    ],
  };
  D.LV = LV;

  /* ======================================================================= Erzeugung */
  function zeichenTask(skill, lv, k, p) {
    const e = LV.frzeichen[lv - 1].find((x) => x[0] === k) || [k, 1, 5];
    const R = rng(p.s);
    const o = ZKIND[k](R, lv, e[1], e[2]);
    const t = mkTask(skill, lv, k, { s: p.s, lv }, o);
    t.m.val = round2(0.8 * t.m.d + t.m.kw + 0.4 * t.m.sim);
    return t;
  }
  function radTask(skill, lv, k, p) {
    const e = LV.frrad[lv - 1].find((x) => x[0] === k) || [k, 1, 3];
    const R = rng(p.s);
    return mkTask(skill, lv, k, { s: p.s, lv }, FRAD[k](R, lv, e[1], e[2]));
  }
  function buildTask(skill, lv, k, p) {
    if (k.indexOf('h:') === 0) return handTask(skill, lv, k.slice(2), p);
    if (k === 'hz') return hzTask(skill, lv, p);
    if (skill === 'frzeichen') return zeichenTask(skill, lv, k, p);
    if (RC[k]) return sceneTask(skill, lv, k, { s: p.s, lv });
    if (skill === 'frrad') return radTask(skill, lv, k, p);
    throw new Error('Unbekannte Art ' + skill + '/' + k);
  }
  const A_ = D;
  A_.SKILLS = SKILLS;
  A_.byId = (id) => SKILLS.find((s) => s.id === id);
  A_.ids = SKILLS.map((s) => s.id);
  A_.build = (skill, k, p) => buildTask(skill, U.clamp(Math.round((p && p.lv) || 1), 1, 8), k, { s: (p && p.s) | 0 });
  /** Handaufgaben, die zu einer Stufe gezogen werden: die der Stufe und, damit sich in einer Runde nichts wiederholt, die der Nachbarstufen (mindestens ein Fünftel aller Aufgaben der Fertigkeit, wenigstens vier);
      was zuletzt gezogen wurde (höchstens der halbe Vorrat, höchstens sechs Fragen), bleibt draußen. */
  const RECENT_N = 4, RECENT_H = 6, recent = {};
  function handPool(skill, lv) {
    const all = D.HAND[skill].slice().sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv) || a.score - b.score);
    let n = all.filter((x) => x.lv === lv).length;
    const want = Math.max(4, Math.round(all.length / 5));
    while (n < all.length && n < want) { const d = Math.abs(all[n].lv - lv); while (n < all.length && Math.abs(all[n].lv - lv) === d) n++; }
    const pool = all.slice(0, Math.max(n, 1)), rec = (recent[skill] || []).slice(-Math.min(RECENT_H, Math.floor(pool.length / 2)));
    const fresh = pool.filter((x) => rec.indexOf(x.id) < 0), use = fresh.length ? fresh : pool;
    return use;
  }
  D.handPool = (skill, lv) => handPool(skill, lv).map((x) => x.id);
  const gen1 = (skill, lv) => {
    lv = U.clamp(Math.round(lv), 1, 8);
    const e = U.pick(LV[skill][lv - 1]);
    const s = U.randInt(1, 2147483000);
    if (e[0] === 'hand') {
      const pl = handPool(skill, lv), wt = pl.map((x) => { const d = Math.abs(x.lv - lv); return d === 0 ? 8 : d === 1 ? 1 : 0.25; });
      let r = Math.random() * wt.reduce((a, b) => a + b, 0), ix = 0;
      while (ix < pl.length - 1 && r >= wt[ix]) { r -= wt[ix]; ix++; }
      const it = pl[ix], rec = recent[skill] || (recent[skill] = []);
      rec.push(it.id); if (rec.length > RECENT_H) rec.shift();
      return handTask(skill, lv, it.id, { s });
    }
    return buildTask(skill, lv, e[0], { s });
  };
  /** Gleiche Aufgabe (Art, Frage, Bild, Antwort) wie in den letzten Aufgaben dieser Fertigkeit: bis zu 8 Mal neu würfeln, danach nehmen, was da ist */
  const lastSig = {};
  A_.gen = (skill, lv) => {
    const rec = lastSig[skill] || (lastSig[skill] = []);
    let t = null, sig = '';
    for (let i = 0; i < 8; i++) {
      t = gen1(skill, lv);
      sig = JSON.stringify([t.k, t.q, t.fig, t.a]);
      if (rec.indexOf(sig) < 0) break;
    }
    rec.push(sig); if (rec.length > RECENT_N) rec.shift();
    return t;
  };
  A_.sample = (skill, lv, n) => Array.from({ length: n }, () => A_.gen(skill, lv));
  A_.answer = (t) => t.a;
  A_.check = (t, given) => given === t.a;
  A_.metric = (t) => t.m.val;
  A_.disp = disp;
  A_.nameOf = nameOf;
  A_.PART_LABEL = PART_LABEL;
  A_.sceneTruth = (t) => D.solve(t.fig.scene);

  /* ======================================================================= Prüfungen */
  const BAD_TRANSLIT = /\b(fuer|ueber|koennen|moechte|waehle|waehlt|gruen|groesser|Fussgaenger|Strasse|Fahrradstrasse|Verkehrsberuhigt|Ruecklicht|Vorfahrtsstrasse|schliesslich)\b/;
  const norm = (x) => String(x).toLowerCase();
  A_.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (A_.ids.indexOf(t.skill) < 0) bad.push('skill');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object' || !Number.isInteger(t.p.s) || t.p.lv !== t.lv) bad.push('p');
    if (['choice', 'first', 'order'].indexOf(t.ui) < 0) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 8 || t.q.length > 200) bad.push('q Länge ' + (t.q && t.q.length));
    if (typeof t.tip !== 'string' || t.tip.length < 20 || t.tip.length > 300) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (typeof t.why !== 'string' || t.why.length < 8) bad.push('why');
    const all = [t.q, t.tip, t.why, t.an].concat(t.optSigns ? [] : t.opts || []).join(' | ');
    if (/undefined|NaN|null|\[object/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (BAD_TRANSLIT.test(all)) bad.push('Umlaute oder ß fehlen');
    if (/ {2}/.test(t.q) || /\s$/.test(t.q)) bad.push('q Leerraum');
    if (!t.m || !(t.m.val > 0)) bad.push('m.val');
    if (!Array.isArray(t.f) || !t.f.length || t.f.some((x) => !D.FAKTEN[x])) bad.push('Fakten ' + JSON.stringify(t.f));
    if (!Array.isArray(t.opts) || new Set(t.opts).size !== t.opts.length) bad.push('opts doppelt');
    else if (t.ui === 'choice') {
      if (t.opts.length < 3 || t.opts.length > 4) bad.push('Zahl der Antworten ' + t.opts.length);
      if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
      if (t.opts.some((o) => typeof o !== 'string' || !o)) bad.push('opts Text');
      if (t.opts.filter((o) => o === t.a).length !== 1) bad.push('Antwort nicht genau einmal');
    } else if (t.ui === 'first') {
      if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
    } else if (t.ui === 'order') {
      if (t.a.length !== t.opts.length || t.a.split('').some((c) => t.opts.indexOf(c) < 0)) bad.push('Reihenfolge');
    }
    if (!t.optSigns && t.an && t.an.length >= 5 && !t.letters && norm(t.tip).indexOf(norm(t.an)) >= 0) bad.push('Tipp verrät die Antwort');
    if (t.ui === 'choice' && !t.optSigns && !t.letters && t.a.length >= 6 && norm(t.tip).indexOf(norm(t.a)) >= 0) bad.push('Tipp enthält die Antwort');
    return bad;
  };
  /** Inhaltliche Selbstprüfung mit denselben Bausteinen (die Eigenschaftstests rechnen unabhängig nach) */
  A_.verify = function (t) {
    const bad = [];
    if (t.fig && t.fig.k === 'scene') {
      const s = D.solve(t.fig.scene);
      if (!s.ok) bad.push('Szene nicht lösbar: ' + s.reason);
      else if (t.ui === 'first' && !(s.first.length === 1 && s.first[0] === t.a)) bad.push('first stimmt nicht');
      else if (t.ui === 'order' && !(s.orders.length === 1 && s.orders[0] === t.a)) bad.push('Reihenfolge stimmt nicht');
      else if (t.ui === 'choice' && s.yields.A.length > 1) bad.push('du musst auf mehrere warten');
    }
    if (t.fig && t.fig.k === 'bike') {
      const miss = D.PARTS.filter((x) => t.fig.parts.indexOf(x) < 0);
      if (!t.m.miss || miss.slice().sort().join() !== t.m.miss.slice().sort().join()) bad.push('fehlende Teile stimmen nicht');
    }
    return bad;
  };
  /** Fakten: jede Regel braucht mindestens zwei verschiedene Quellen, davon bei Rechtsregeln mindestens eine Rechtsquelle oder zwei Quellen anderer Art */
  A_.lintFacts = function () {
    const bad = [];
    Object.keys(D.FAKTEN).forEach((id) => {
      const f = D.FAKTEN[id];
      const s = Array.from(new Set(f.s));
      if (s.length < 2) bad.push(id + ': weniger als zwei Quellen');
      s.forEach((k) => { if (!D.QUELLEN[k]) bad.push(id + ': Quelle ' + k + ' fehlt'); });
      if (s.every((k) => D.QUELLEN[k] && D.QUELLEN[k].k !== 'recht') && s.length < 2) bad.push(id + ': keine Rechtsquelle');
      if (!f.t || f.t.length < 20) bad.push(id + ': Text');
    });
    return bad;
  };
})();
