/* ==========================================================================
   Code-Labor – endloser Level-Erzeuger, Fortschritt je Level und adaptive Auswahl (ohne DOM, auch in Node).

   ERZEUGER  C.generate({ stage, dif, seed }) → { id, stage, dif, name, L (Level), sol (Programm), par, gen: true }
     Konstruktiv: erst ein Referenzprogramm (Schablone je Stufe), dann wird die Welt um seinen Weg gebaut (Boden, Wasser für Sprünge, Stufen,
     Kristalle auf dem Weg, Mauern/Wasser als Füllung); jedes Ergebnis wird SIMULIERT (das Referenzprogramm muss gewinnen) und mit dem Löser
     geprüft: lösbar, Optimum = min(Referenz, Löser), und das Konzept der Stufe lohnt sich (Gütekriterium unten). Deterministisch aus dem Startwert.
     dif 1..8 steuert Weglänge, Zahl der Bausteine und Kristalle.
   GÜTEKRITERIEN (je Stufe, sonst wird neu gewürfelt)
     1 flach, mindestens 3 + dif/2 Befehle · 2 braucht den Sprung (ohne J unlösbar) · 3 Schleife spart ≥ 2 Karten gegenüber der flachen Lösung
     4 Verschachtelung spart ≥ 4 gegenüber flach und ≥ 1 gegenüber nur einfachen Schleifen (maxItem 3) · 5 ohne Wenn ≥ 1 Karte mehr
     6 Tor und Schalter nötig (Lösung benutzt den Schalter), 2 Karten Umweg · 7 ohne Funktion ≥ 1 Karte mehr · 8 wie die Schablone, die gezogen wurde

   FORTSCHRITT profile.k4.code = { v, st: { Level-Id: Sterne }, hi: höchster freier Index, g: gelöste Übungslevel, skins: [Kennungen], sel: gewählter Roboter }
     (st: Maximum, hi/g: Maximum, skins: Vereinigung, sel: spätere Wahl gewinnt – alles ohne eigene Merge-Regel über LT.merge.k4 / deep zusammenführbar)
   ADAPTIV  C.suggest(code, lv) wählt das nächste Level: schwächer als der Stand → Übungslevel leichter, stärker → ein Sprung nach vorn (Level frei).
   ========================================================================== */
(function (root) {
  'use strict';
  const C = (typeof module !== 'undefined' && module.exports) ? require('./code-core.js') : root.LT.k4.code;

  /* ---------------- Zufall ---------------- */
  C.rng = function (seed) {
    let a = (Number(seed) >>> 0) || 1;
    const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.chance = (p) => r() < p;
    return r;
  };

  /* ---------------- Bausteine der Schablonen ---------------- */
  // getippte Züge → Befehl
  const CMD_OF = { walk: 'F', down: 'F', climb: 'J', hop: 'J', L: 'L', R: 'R' };
  const seq = (...types) => ({ ast: types.map((t) => ({ t: CMD_OF[t] })), mv: types.slice() });
  const rep = (n, part) => ({ ast: [{ t: 'rep', n, b: part.ast }], mv: [].concat(...Array(n).fill(part.mv)) });
  const cat = (...parts) => ({ ast: [].concat(...parts.map((p) => p.ast)), mv: [].concat(...parts.map((p) => p.mv)) });
  const turn = (rnd) => seq(rnd.chance(0.5) ? 'L' : 'R');

  /* ---------------- Welt um einen Weg malen ---------------- */
  /** Läuft die getippten Züge auf einem unendlichen Raster ab und malt Boden/Wasser. → { cells: Map, route: [Schlüssel], start, end, ok } */
  function paint(mv, d0, strict) {
    const cells = new Map();
    const key = (x, y) => x + ',' + y;
    let x = 0, y = 0, d = d0, h = 0;
    cells.set(key(0, 0), { t: h });
    const route = [key(0, 0)];
    const need = (nx, ny, hh, mid) => {
      const k = key(nx, ny), c = cells.get(k);
      if (c && c.t >= 0 && c.t !== hh) return false; // anderer Höhenstand
      if (c && c.t >= 0 && strict && !mid) return false; // Feld nicht zweimal betreten
      cells.set(k, { t: hh });
      return true;
    };
    for (const m of mv) {
      if (m === 'L') { d = (d + 3) & 3; continue; }
      if (m === 'R') { d = (d + 1) & 3; continue; }
      const dx = C.DX[d], dy = C.DY[d];
      if (m === 'walk') { if (!need(x + dx, y + dy, h)) return { ok: false }; x += dx; y += dy; }
      else if (m === 'down') { if (h < 1) return { ok: false }; h -= 1; if (!need(x + dx, y + dy, h)) return { ok: false }; x += dx; y += dy; }
      else if (m === 'climb') { if (h > 1) return { ok: false }; h += 1; if (!need(x + dx, y + dy, h)) return { ok: false }; x += dx; y += dy; }
      else if (m === 'hop') {
        const mk = key(x + dx, y + dy), c = cells.get(mk);
        if (!c) cells.set(mk, { t: -1 });
        else if (c.t > h) return { ok: false };
        if (!need(x + 2 * dx, y + 2 * dy, h)) return { ok: false };
        x += 2 * dx; y += 2 * dy;
      }
      route.push(key(x, y));
    }
    return { ok: true, cells, route, end: key(x, y), d0 };
  }

  /** Aus gemalten Zellen eine Karte machen: Passende Größe wählen, Füllung, Start/Ziel/Kristalle/Tor. → Level-Karte (Zeilen) oder null. */
  function build(P, o, rnd) {
    const { stage, fill, wmax, hmax, crystals, gate, extra } = o;
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (const k of P.cells.keys()) { const [x, y] = k.split(',').map(Number); minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
    const bw = maxx - minx + 1, bh = maxy - miny + 1;
    const [smin, smax] = stage.size;
    if (bw > wmax || bh > hmax) return null;
    const W = Math.min(wmax, Math.max(bw, smin, bw + rnd.int(0, 1))), H = Math.min(hmax, Math.max(bh, smin, bh + rnd.int(0, 1)));
    const ox = rnd.int(0, W - bw) - minx, oy = rnd.int(0, H - bh) - miny;
    const ter = Array.from({ length: H }, () => Array(W).fill(null));
    const obj = Array.from({ length: H }, () => Array(W).fill('.'));
    for (const [k, c] of P.cells) { const [x, y] = k.split(',').map(Number); ter[y + oy][x + ox] = c.t < 0 ? '~' : String(c.t); }
    const at = (k) => { const [x, y] = k.split(',').map(Number); return [x + ox, y + oy]; };
    const [sx, sy] = at(P.route[0]);
    const [gx, gy] = at(P.end);
    obj[sy][sx] = '^>v<'[P.d0];
    obj[gy][gx] = 'G';
    // Kristalle auf Landefeldern des Wegs (nicht Start/Ziel, nur Boden)
    const land = [];
    P.route.forEach((k, i) => { if (i > 0 && i < P.route.length - 1) { const [x, y] = at(k); if (ter[y][x] !== '~' && obj[y][x] === '.' && land.indexOf(k) < 0) land.push(k); } });
    const uniq = Array.from(new Set(land));
    for (let i = 0; i < crystals && uniq.length; i++) { const k = uniq.splice(rnd.int(0, uniq.length - 1), 1)[0]; const [x, y] = at(k); obj[y][x] = 'c'; }
    // Tor und Schalter (Stufe 6/8): Tor auf einem Wegfeld im mittleren Teil, Schalter auf einem freien Nachbarfeld eines früheren Wegfelds
    if (gate) {
      const idxs = P.route.map((k, i) => i).filter((i) => i >= 2 && i <= P.route.length - 2);
      const cand = idxs.map((i) => ({ i, k: P.route[i] })).filter((e) => { const [x, y] = at(e.k); return ter[y][x] !== '~' && obj[y][x] === '.'; });
      if (!cand.length) return null;
      const g = cand[rnd.int(Math.floor(cand.length / 3), cand.length - 1)];
      const [tx, ty] = at(g.k);
      obj[ty][tx] = 'd';
      // Schalter: Nachbarfeld (frei) von einem früheren Wegfeld
      let placed = false;
      const before = P.route.slice(0, g.i).filter((k, i, a) => a.indexOf(k) === i);
      for (let tries = 0; tries < 30 && !placed; tries++) {
        const k = rnd.pick(before), [x, y] = at(k), dd = rnd.int(0, 3);
        const nx = x + C.DX[dd], ny = y + C.DY[dd];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || ter[ny][nx] !== null) continue;
        ter[ny][nx] = '0'; obj[ny][nx] = 'k'; placed = true;
      }
      if (!placed) return null;
    }
    // Füllung
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ter[y][x] === null) ter[y][x] = fill(rnd, x, y);
    if (extra) extra(ter, obj, rnd);
    return C.mapText(ter, obj);
  }

  const fillMix = (pWater, pWall, pGround) => (rnd) => { const r = rnd(); return r < pWater ? '~' : r < pWater + pWall ? '#' : r < pWater + pWall + pGround ? '0' : '~'; };

  /* ---------------- Schablonen je Stufe ---------------- */
  const tplSeq1 = (dif, rnd) => {
    const n = 3 + Math.round(dif * 0.9);
    const mv = []; let walks = 0;
    while (walks < n) {
      if (mv.length && mv[mv.length - 1] !== 'L' && mv[mv.length - 1] !== 'R' && rnd.chance(0.4)) mv.push(rnd.chance(0.5) ? 'L' : 'R');
      mv.push('walk'); walks++;
    }
    return { part: seq(...mv), strict: true, cry: dif >= 4 ? rnd.int(0, 1) + (dif >= 7 ? 1 : 0) : 0 };
  };
  const tplSeq2 = (dif, rnd) => {
    const n = 3 + Math.round(dif * 0.8);
    const mv = []; let h = 0, jumps = 0, walks = 0;
    while (walks < n || jumps < 1) {
      const last = mv[mv.length - 1];
      if (last !== 'L' && last !== 'R' && rnd.chance(0.3)) { mv.push(rnd.chance(0.5) ? 'L' : 'R'); continue; }
      const r = rnd();
      if (r < 0.35 && h < 2) { mv.push('climb'); h++; jumps++; }
      else if (r < 0.65) { mv.push('hop'); jumps++; }
      else if (r < 0.8 && h > 0) { mv.push('down'); h--; }
      else mv.push('walk');
      walks++;
      if (walks > n + 6) break;
    }
    return { part: seq(...mv), strict: true, cry: dif >= 3 ? rnd.int(0, 1) + (dif >= 6 ? 1 : 0) : 0 };
  };
  const MOTIFS3 = [['hop', 'walk'], ['walk', 'climb', 'down'], ['climb', 'down'], ['walk', 'R', 'walk', 'L'], ['walk', 'L', 'walk', 'R'], ['walk', 'walk', 'R'], ['hop', 'R'], ['hop', 'L'], ['walk', 'hop', 'R'], ['hop'], ['climb', 'walk', 'down']];
  const tplLoop = (dif, rnd) => {
    const blocks = 1 + (dif >= 4 ? 1 : 0) + (dif >= 7 ? 1 : 0);
    const parts = [];
    for (let b = 0; b < blocks; b++) {
      const m = rnd.pick(MOTIFS3);
      const adv = m.reduce((a, x) => a + (x === 'hop' ? 2 : x === 'L' || x === 'R' ? 0 : 1), 0); // Felder je Durchlauf
      const r = rnd.int(3, Math.max(3, Math.min(8, Math.floor(7 / Math.max(1, adv)) + (blocks === 1 ? 1 : 0))));
      parts.push(rep(r, seq(...m)));
      if (b < blocks - 1) parts.push(turn(rnd));
    }
    return { part: cat(...parts), strict: false, cry: dif >= 3 ? rnd.int(1, 2) : 0 };
  };
  const nestBlock = (dif, rnd, small) => {
    const kind = rnd.int(0, 2);
    const hi = small ? 2 : 3 + (dif > 5 ? 1 : 0);
    let part;
    if (kind === 0) { // Rechteck-Spirale: Wiederhole (Wiederhole F, drehen)
      const t = rnd.chance(0.5) ? 'L' : 'R';
      part = rep(rnd.int(2, hi), cat(rep(rnd.int(2, small ? 2 : 3), seq('walk')), seq(t)));
    } else if (kind === 1) { // Treppe aus Stufen und Wegen
      const t = rnd.chance(0.5) ? 'L' : 'R', u = t === 'L' ? 'R' : 'L';
      part = rep(rnd.int(2, hi + 1), cat(rep(rnd.int(2, small ? 2 : 3), seq('walk')), seq(t), seq('walk'), seq(u)));
    } else { // Sprungreihen in Schleifen
      const t = rnd.chance(0.5) ? 'L' : 'R';
      part = rep(rnd.int(2, small ? 2 : 3), cat(rep(rnd.int(2, small ? 2 : 3), seq('hop')), seq(t), rep(rnd.int(1, 2), seq('walk')), seq(t === 'L' ? 'R' : 'L')));
    }
    return part;
  };
  const tplNest = (dif, rnd) => {
    let part = nestBlock(dif, rnd, dif <= 3);
    if (dif >= 5) part = cat(part, turn(rnd), nestBlock(dif, rnd, true));
    else if (rnd.chance(0.4)) part = cat(part, rep(rnd.int(2, 4), seq('walk')));
    return { part, strict: false, cry: dif >= 4 ? rnd.int(1, 3) : rnd.int(0, 1) };
  };
  /** Wenn-Schablonen: Korridore, in denen ein Wenn-Baustein genau passt. Rückgabe auch die Referenz (Programm) – nicht aus den Zügen ableitbar. */
  const tplIf = (dif, rnd) => {
    const kind = dif >= 4 ? rnd.int(0, 3) : rnd.int(0, 2);
    const n = Math.min(8, 6 + Math.round(dif * 0.35));
    if (kind === 3) { // gemischte Strecke: Lücken UND Stufen → Wenn im Sonst-Teil
      const mv = []; let h = 0, cells = 0;
      while (cells < n) {
        const r = rnd();
        if (r < 0.3) { mv.push('hop'); cells += 2; }
        else if (r < 0.55 && h < 2) { mv.push('climb'); h++; cells++; }
        else if (r < 0.7 && h > 0) { mv.push('down'); h--; cells++; }
        else { mv.push('walk'); cells++; }
      }
      if (!mv.includes('hop') || !mv.includes('climb')) return null;
      return { part: seq(...mv), strict: true, cry: rnd.int(0, 2), corridor: true, fillChar: '~',
        ref: { main: [{ t: 'rep', n: Math.min(9, mv.length), b: [{ t: 'if', c: 'gap', y: [{ t: 'J' }], n: [{ t: 'if', c: 'wall', y: [{ t: 'J' }], n: [{ t: 'F' }] }] }] }] }, order: 'iter' };
    }
    if (kind === 0) { // Wandfolger: Wiederhole { F; wenn Wand voraus: drehen }, Füllung = Mauern (oder Wasser mit „Lücke voraus“)
      const right = rnd.chance(0.5), t = right ? 'R' : 'L';
      const mv = []; let f = 0;
      while (f < n) { mv.push('walk'); f++; if (f < n && rnd.chance(0.35) && mv.filter((m) => m === 'L' || m === 'R').length < 2 + Math.floor(dif / 3)) mv.push(t); }
      const water = rnd.chance(0.4);
      return { part: seq(...mv), strict: true, cry: dif >= 4 ? rnd.int(0, 2) : 0, corridor: true, fillChar: water ? '~' : '#',
        ref: { main: [{ t: 'rep', n, b: [{ t: 'F' }, { t: 'if', c: water ? 'gap' : 'wall', y: [{ t }], n: [] }] }] }, order: 'turn-after' };
    }
    // Läufer: gerade Strecke mit Lücken (Wasser) oder Stufen
    const gaps = kind === 1;
    const mv = []; let h = 0, cells = 0;
    while (cells < n) {
      const r = rnd();
      if (gaps && r < 0.4) { mv.push('hop'); cells += 2; }
      else if (!gaps && r < 0.4 && h < 2) { mv.push('climb'); h++; cells++; }
      else if (!gaps && r < 0.65 && h > 0) { mv.push('down'); h--; cells++; }
      else { mv.push('walk'); cells++; }
    }
    if (!mv.some((m) => m === 'hop' || m === 'climb')) return null;
    const iters = Math.min(9, mv.length);
    return { part: seq(...mv), strict: true, cry: dif >= 4 ? rnd.int(0, 2) : 0, corridor: !gaps, fillChar: gaps ? '~' : '#',
      ref: { main: [{ t: 'rep', n: iters, b: [{ t: 'if', c: gaps ? 'gap' : 'wall', y: [{ t: 'J' }], n: [{ t: 'F' }] }] }] }, order: 'iter' };
  };
  const tplFn = (dif, rnd) => {
    const mlen = rnd.int(2, 3);
    const pool = ['walk', 'hop', 'L', 'R'];
    let m = [];
    for (let i = 0; i < mlen; i++) m.push(rnd.pick(pool));
    if (!m.some((x) => x === 'walk' || x === 'hop')) m.push('walk');
    // Funktion darf nicht mit „aufheben“ enden (zwei Drehungen hintereinander ergeben nichts Neues)
    const fnPart = seq(...m);
    const calls = 3 + (dif >= 5 ? 1 : 0);
    const parts = [];
    const main = [];
    for (let i = 0; i < calls; i++) {
      main.push({ t: 'call' });
      if (i < calls - 1) { const sep = rnd.pick([['L'], ['R'], ['walk'], ['L', 'walk'], ['R', 'walk']]); parts.push(sep); main.push(...seq(...sep).ast); }
    }
    const mv = [];
    for (let i = 0; i < calls; i++) { mv.push(...m); if (i < calls - 1) mv.push(...parts[i]); }
    return { part: { ast: main, mv }, fn: fnPart.ast, strict: false, cry: dif >= 4 ? rnd.int(1, 2) : rnd.int(0, 1) };
  };

  /* ---------------- Erzeuger ---------------- */
  C._author = { paint, build, seq, rep, cat, fillMix }; // nur für Autorenwerkzeuge/Tests
  const NAMES = ['Übungslevel', 'Knobelfeld', 'Testgelände', 'Rätselstrecke'];
  /** Ein Level erzeugen und prüfen. → Eintrag { id, stage, dif, name, L, sol, par, gen } */
  C.generate = function (o) {
    const stageN = Math.max(1, Math.min(8, (o.stage | 0) || 1));
    const dif = Math.max(1, Math.min(8, (o.dif | 0) || 1));
    const seed = (o.seed >>> 0) || 1;
    const st = C.stage(stageN);
    const rnd = C.rng(seed * 2654435761 + stageN * 97 + dif);
    for (let t = 0; t < 120; t++) {
      const e = attempt(st, dif, rnd);
      if (e) { e.id = 'G' + stageN + '-' + dif + '-' + seed; e.stage = stageN; e.dif = dif; e.name = NAMES[seed % NAMES.length]; e.gen = true; e.tries = t + 1; return e; }
    }
    if (dif > 2) return C.generate({ stage: stageN, dif: dif - 2, seed });
    return fallback(st, dif, seed);
  };
  function pickTemplate(st, dif, rnd) {
    switch (st.id) {
      case 1: return { tpl: tplSeq1(dif, rnd), gate: false };
      case 2: return { tpl: tplSeq2(dif, rnd), gate: false };
      case 3: return { tpl: tplLoop(dif, rnd), gate: false };
      case 4: return { tpl: tplNest(dif, rnd), gate: false };
      case 5: return { tpl: tplIf(dif, rnd), gate: false };
      case 6: { const k = rnd.int(0, 1); return { tpl: k ? tplSeq2(Math.min(8, dif + 2), rnd) : tplLoop(Math.min(8, dif + 1), rnd), gate: true, solverRef: true }; }
      case 7: return { tpl: tplFn(dif, rnd), gate: false };
      default: { // 8: Mischung
        const k = rnd.int(0, 3);
        if (k === 0) return { tpl: tplNest(8, rnd), gate: rnd.chance(0.5), solverRef: true };
        if (k === 1) return { tpl: tplIf(Math.min(8, dif + 2), rnd), gate: false };
        if (k === 2) return { tpl: tplFn(Math.min(8, dif + 3), rnd), gate: false };
        return { tpl: tplSeq2(8, rnd), gate: true, solverRef: true };
      }
    }
  }
  const R = (why) => { if (C._rej) C._rej[why] = (C._rej[why] || 0) + 1; return null; };
  function attempt(st, dif, rnd) {
    const { tpl, gate, solverRef } = pickTemplate(st, dif, rnd);
    if (!tpl) return R('r1');
    const d0 = rnd.int(0, 3);
    const P = paint(tpl.part.mv, d0, tpl.strict);
    if (!P.ok) return R('r2');
    const size = st.size;
    const fillWeights = tpl.corridor ? () => tpl.fillChar : st.id <= 2 ? fillMix(0.7, 0.3, 0) : fillMix(0.5, 0.25, 0.2);
    const map = build(P, { stage: st, fill: fillWeights, wmax: size[1], hmax: size[1], crystals: tpl.cry || 0, gate }, rnd);
    if (!map) return R('r3');
    // Korridor-Schablonen: Füllung nur Mauern/Wasser; Wandfolger brauchen vor jeder Kurve ein Hindernis – ergibt sich aus der Füllung
    let L;
    try { L = C.parse({ id: 'gen', stage: st.id, map }); } catch (e) { return R('r4:' + e.message); }
    const ref = tpl.ref || { main: tpl.part.ast, fn: tpl.fn };
    const refCost = C.cost(ref);
    let sol = ref, par = refCost;
    if (!solverRef) {
      const run = C.run(L, ref);
      if (run.res !== 'win') return R('r5');
    }
    // Löser (schnell): lösbar? Optimum? Gütekriterium?
    const tools = st.tools, conds = st.conds;
    const fl = C.flat(L, tools);
    if (!fl) return R('r6');
    const best = C.solve(L, { tools: Object.assign({}, tools, { fn: false }), conds, maxItem: 3 });
    if (!best) return R('r7');
    if (solverRef) { sol = best.prog; par = best.cost; }
    else if (best.cost < par) { sol = best.prog; par = best.cost; }
    if (C.run(L, sol).res !== 'win') return R('r8');
    if (hasTinyRep(sol)) return R('r8b');
    const flat = fl.cost;
    switch (st.id) {
      case 1: if (flat < 3 + Math.floor(dif / 2) || flat > 14) return R('r9'); break;
      case 2: { if (C.flat(L, { jump: false })) return R('r10'); if (flat < 3 + Math.floor(dif / 2)) return R('r11'); break; }
      case 3: if (flat - par < 2 || sol.main.every((n) => n.t !== 'rep')) return R('r12'); break;
      case 4: {
        if (flat - par < 4) return R('r13');
        const simple = C.solve(L, { tools: Object.assign({}, tools, { nest: false }), conds, maxItem: 3 });
        if (!simple || simple.cost < par + 1) return R('r14');
        break;
      }
      case 5: {
        const noIf = C.solve(L, { tools: Object.assign({}, tools, { if: false }), conds: [], maxItem: 3 });
        if (!noIf || noIf.cost < par + 1) return R('r15');
        break;
      }
      case 6: {
        const run = C.run(L, sol);
        if (!L.nGate || run.s.o !== 1 || par < 4) return R('r16');
        break;
      }
      case 7: {
        if (best.cost < par + 1 && !tpl.fn) return R('r17');
        if (tpl.fn && best.cost <= refCost) { return R('r18'); } // Funktion lohnt sich nicht
        break;
      }
      default: {
        if (L.nGate && C.run(L, sol).s.o !== 1) return R('r19');
        if (flat - par < 3 && !tpl.fn && !tpl.ref) return R('r20');
        if (tpl.fn && best.cost <= refCost) return R('r21');
        if (tpl.ref) { const noIf = C.solve(L, { tools: Object.assign({}, tools, { if: false }), conds: [], maxItem: 3 }); if (noIf && noIf.cost <= par) return R('r22'); }
      }
    }
    // Welt 7 (Funktion, ohne Wiederhole): der Löser probiert eigene Funktionen bis 5 Karten (≈ 15 ms); ein besseres Programm ersetzt die Vorlage, sonst wären die Sterne zu locker.
    // Nicht in Welt 8: dort ist die Suche mit Wiederhole und Wenn viele Sekunden lang (die Seite würde beim Erzeugen stehen).
    if (tools.fn && !tools.rep && tpl.fn) {
      const sf = C.solveFn(L, { tools, conds, fnMax: 5, maxItem: 3, bound: par });
      if (sf && sf.cost < par) { const r = C.run(L, sf.prog); if (r.res === 'win' && (!L.nGate || r.s.o === 1)) { sol = sf.prog; par = sf.cost; } }
    }
    // Stufe 6/8: par kommt vom Löser – einmal tiefer suchen (Bausteine bis 4 Karten), damit die Sterne näher am echten Optimum liegen
    if (solverRef && (st.id === 6 || st.id === 8)) {
      const deep = C.solve(L, { tools: Object.assign({}, tools, { fn: false }), conds, maxItem: 4 });
      if (deep && deep.cost < par && !hasTinyRep(deep.prog)) {
        const r = C.run(L, deep.prog);
        if (r.res === 'win' && (!L.nGate || r.s.o === 1)) { sol = deep.prog; par = deep.cost; }
      }
    }
    return { L, map, sol, par, flat };
  }
  /** Eine Schleife mit n < 2 ist keine Schleife (kostet mehr als die Karten allein). */
  function hasTinyRep(prog) {
    const bad = (l) => (l || []).some((n) => (n.t === 'rep' && (n.n < 2 || bad(n.b))) || (n.t === 'if' && (bad(n.y) || bad(n.n))));
    return bad(prog.main) || bad(prog.fn);
  }
  /** Notlösung, falls nach vielen Versuchen nichts passt (kommt praktisch nie vor, aber nie ein kaputtes Level): gerader Weg. */
  function fallback(st, dif, seed) {
    const n = Math.min(st.size[0] + 1, 6);
    const rows = [];
    for (let y = 0; y < n; y++) { const r = []; for (let x = 0; x < n; x++) r.push(y === 0 ? '0' + (x === 0 ? '>' : x === n - 1 ? 'G' : '.') : '~.'); rows.push(r.join('')); }
    const L = C.parse({ id: 'gen', stage: st.id, map: rows });
    const f = C.flat(L, st.tools);
    return { id: 'G' + st.id + '-' + dif + '-' + seed, stage: st.id, dif, name: 'Übungslevel', L, map: rows, sol: f.prog, par: f.cost, flat: f.cost, gen: true, fallback: true };
  }

  /* ---------------- Kampagne ---------------- */
  /** Kampagnen-Level (aus code-levels.js: C.CAMPAIGN) → Eintrag { id, stage, dif, name, L, sol, par }; zwischengespeichert. */
  const campCache = new Map();
  C.campaignLevel = function (i) {
    const def = (C.CAMPAIGN || [])[i];
    if (!def) return null;
    if (campCache.has(i)) return campCache.get(i);
    const L = C.parse(def);
    const e = { id: def.id, index: i, stage: def.stage, dif: def.dif, name: def.name, L, map: def.map, sol: C.parseProg(def.sol), par: def.par, tut: def.tut || null, hint: def.hint || null };
    campCache.set(i, e);
    return e;
  };
  C.campaignIndex = (id) => (C.CAMPAIGN || []).findIndex((l) => l.id === id);

  /* ---------------- Fortschritt (profile.k4.code) ---------------- */
  /** Roboter zum Sammeln: Kennung, Name, Sterne zum Freischalten (Summe aller Level-Sterne + ein Stern je 2 Übungslevel). */
  C.SKINS = [
    { id: 'bot', name: 'Blechi', need: 0, body: '#8fa4c4', accent: '#4a90e2', hat: 'none' },
    { id: 'mint', name: 'Minze', need: 6, body: '#7ed3b8', accent: '#1f9e78', hat: 'antenna' },
    { id: 'sun', name: 'Sunny', need: 15, body: '#f6c85f', accent: '#e8590c', hat: 'helmet' },
    { id: 'rose', name: 'Rosa', need: 30, body: '#f08fb0', accent: '#c2255c', hat: 'cap' },
    { id: 'dusk', name: 'Dämmerung', need: 50, body: '#8f7cd6', accent: '#5f3dc4', hat: 'top' },
    { id: 'copper', name: 'Kupfer', need: 75, body: '#d9894f', accent: '#8a4b1c', hat: 'crown' },
    { id: 'gold', name: 'Goldi', need: 100, body: '#f3c623', accent: '#b8860b', hat: 'crown' },
  ];
  C.skinById = (id) => C.SKINS.find((s) => s.id === id) || C.SKINS[0];
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  /** Datensatz lesen/anlegen (kein Speichern). */
  C.codeOf = function (k4, create) {
    if (!isObj(k4)) return null;
    if (!isObj(k4.code)) { if (!create) return null; k4.code = { v: 1, st: {}, hi: 0, g: 0, skins: ['bot'] }; }
    const c = k4.code;
    if (!isObj(c.st)) c.st = {};
    if (!Number.isFinite(Number(c.hi))) c.hi = 0;
    if (!Number.isFinite(Number(c.g))) c.g = 0;
    if (!Array.isArray(c.skins)) c.skins = ['bot'];
    return c;
  };
  C.starsTotal = (code) => {
    if (!isObj(code)) return 0;
    let s = 0;
    const st = isObj(code.st) ? code.st : {};
    Object.keys(st).forEach((k) => { s += Math.max(0, Math.min(3, Math.round(Number(st[k]) || 0))); });
    return s + Math.floor(Math.max(0, Number(code.g) || 0) / 2);
  };
  C.skinsEarned = (code) => { const t = C.starsTotal(code); return C.SKINS.filter((s) => s.need <= t).map((s) => s.id); };
  C.starsOf = (code, i) => { const d = (C.CAMPAIGN || [])[i]; return d && isObj(code) && isObj(code.st) ? Math.max(0, Math.min(3, Math.round(Number(code.st[d.id]) || 0))) : 0; };
  /** Erster Kampagnenindex ohne Sterne (== Länge, wenn alle gelöst). */
  C.firstOpen = (code) => { const n = (C.CAMPAIGN || []).length; for (let i = 0; i < n; i++) if (!C.starsOf(code, i)) return i; return n; };
  /** Höchster freier Index (0-basiert): bis zum ersten ungelösten und höchstens hi. */
  C.unlockedTo = (code) => { const n = (C.CAMPAIGN || []).length; return Math.min(n - 1, Math.max(Number(code && code.hi) || 0, C.firstOpen(code))); };
  C.isUnlocked = (code, i) => i >= 0 && i <= C.unlockedTo(code);
  C.stageStars = (code, stage) => { let have = 0, max = 0; (C.CAMPAIGN || []).forEach((d, i) => { if (d.stage === stage) { max += 3; have += C.starsOf(code, i); } }); return { have, max }; };
  /**
   * Ergebnis eines Levels eintragen. r = { index (Kampagne) | gen:true, stars, good, lv (Fertigkeits-Stufe der Familie danach) } – verändert `code`.
   * → { newSkins: [Kennungen], unlocked: [Indizes frisch frei], improved }
   * Freischalten: das Folge-Level; bei einer guten Runde und hoher Fertigkeit (lv ≥ Schwierigkeit + 2) zusätzlich zwei weitere (Sprung).
   */
  C.record = function (code, r) {
    const out = { newSkins: [], unlocked: [], improved: false };
    const before = C.unlockedTo(code);
    if (r.gen) code.g = Math.max(0, Number(code.g) || 0) + 1;
    else {
      const d = C.CAMPAIGN[r.index];
      if (!d) return out;
      const old = C.starsOf(code, r.index);
      const stars = Math.max(1, Math.min(3, r.stars | 0));
      if (stars > old) { code.st[d.id] = stars; out.improved = true; }
      const n = C.CAMPAIGN.length;
      let hi = Math.max(Number(code.hi) || 0, Math.min(n - 1, r.index + 1));
      if (r.good && Number(r.lv) >= d.dif + 2) hi = Math.max(hi, Math.min(n - 1, r.index + 3));
      code.hi = hi;
    }
    const after = C.unlockedTo(code);
    for (let i = before + 1; i <= after; i++) out.unlocked.push(i);
    const have = new Set(code.skins);
    C.skinsEarned(code).forEach((id) => { if (!have.has(id)) { code.skins.push(id); out.newSkins.push(id); } });
    return out;
  };
  /** Gewählter Roboter (Standard der erste freigeschaltete). Format von sel: Zeit (8 Zeichen, base36) + Kennung – die spätere Wahl gewinnt beim Zusammenführen. */
  C.selSkin = function (code) {
    const s = isObj(code) && typeof code.sel === 'string' ? code.sel.slice(8) : '';
    const owned = new Set(isObj(code) && Array.isArray(code.skins) ? code.skins : ['bot']);
    return owned.has(s) && C.SKINS.some((k) => k.id === s) ? s : 'bot';
  };
  C.chooseSkin = function (code, id, now) {
    if (!code.skins.includes(id)) return false;
    code.sel = Math.floor(now == null ? Date.now() : now).toString(36).padStart(8, '0') + id;
    return true;
  };

  /* ---------------- Adaptive Auswahl ---------------- */
  /** Familie (Fertigkeit) einer Stufe. */
  C.skillOf = (stage) => C.stage(stage).skill;
  /**
   * Das nächste Level. lv(skillKey) → Stufe der Fertigkeit (1..8). opts: { practiceRun (so viele Übungslevel zuletzt hintereinander), rnd }
   * → { kind: 'campaign', index } | { kind: 'practice', stage, dif, seed } | { kind: 'endless', stage, dif, seed }
   *   campaign nach Regel: erstes ungelöstes Level; Fertigkeit ≥ 2 Stufen schwächer als das Level (Schwierigkeit dif) → Übungslevel (höchstens 2 hintereinander);
   *   Fertigkeit ≥ 2 Stufen stärker → ein Sprung zu einem späteren Level (bis +3), das dabei frei wird; alles gelöst → endlos passend zur schwächsten Fertigkeit.
   */
  C.suggest = function (code, lv, opts) {
    opts = opts || {};
    const rnd = opts.rnd || Math.random;
    const seed = () => Math.floor(rnd() * 4294967295) + 1;
    const n = C.CAMPAIGN.length;
    const cand = C.firstOpen(code);
    if (cand >= n) {
      // alles gelöst: Familie mit der niedrigsten Stufe üben; in der Familie das erste Stufenpaar bis lv 4, danach das zweite
      const fams = [['code-seq', 1], ['code-loop', 3], ['code-if', 5], ['code-func', 7]];
      const sorted = fams.slice().sort((a, b) => lv(a[0]) - lv(b[0]));
      const [key, base] = sorted[0];
      const l = lv(key);
      return { kind: 'endless', stage: base + (l >= 5 ? 1 : 0), dif: Math.max(1, Math.min(8, l)), seed: seed() };
    }
    const d = C.CAMPAIGN[cand];
    const l = lv(C.skillOf(d.stage));
    if (l <= d.dif - 2 && (opts.practiceRun || 0) < 2) return { kind: 'practice', stage: d.stage, dif: Math.max(1, l), seed: seed() };
    if (l >= d.dif + 2) {
      let j = cand;
      for (let k = cand + 1; k <= Math.min(n - 1, cand + 3); k++) if (!C.starsOf(code, k) && C.CAMPAIGN[k].dif <= l + 1) j = k;
      if (j > cand) return { kind: 'campaign', index: j, skipped: true, unlock: j }; // der Aufrufer macht das Level frei (code.hi = max(code.hi, unlock))
    }
    return { kind: 'campaign', index: cand };
  };

  if (root && root.LT && root.LT.k4) root.LT.k4.code = C;
})(typeof window !== 'undefined' ? window : globalThis);
