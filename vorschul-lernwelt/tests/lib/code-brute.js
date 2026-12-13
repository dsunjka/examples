/* ==========================================================================
   Code-Labor – zweite, unabhängige Umsetzung der Regeln (nur für Tests). Teilt KEINEN Code mit js/games/klasse4/code-core.js:
   eigener Kartenleser, eigener Interpreter nach dem Regeltext (Kopf von code-core.js), eigene Aufzählung aller Programme.

   brute.load(mapRows) → Welt        brute.run(world, prog, { limit }) → { res, x, y, d, got, open, n }
   brute.randomProgram(rnd, tools, conds, maxCost) → Programm (Knoten ohne Kennungen)
   brute.enumerate(tools, conds, maxCost, cb)  ruft cb(prog) für JEDES Programm mit 1 bis maxCost Karten; cb → true bricht ab
   brute.cheaper(world, tools, conds, cost) → ein gewinnendes Programm mit weniger als `cost` Karten oder null (vollständige Suche)
   ========================================================================== */
'use strict';

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N O S W

function load(rows) {
  const lines = rows.map((r) => String(r).replace(/\s+/g, ''));
  const h = lines.length, w = lines[0].length / 2;
  const cells = [];
  let start = null, goal = null, nCry = 0, anyGate = false;
  for (let y = 0; y < h; y++) {
    cells.push([]);
    for (let x = 0; x < w; x++) {
      const t = lines[y][2 * x], o = lines[y][2 * x + 1];
      const c = { t, o, h: t === '0' ? 0 : t === '1' ? 1 : t === '2' ? 2 : -1 };
      cells[y].push(c);
      if ('^>v<'.includes(o)) start = { x, y, d: '^>v<'.indexOf(o) };
      if (o === 'G') goal = { x, y };
      if (o === 'c') nCry++;
      if (o === 'd') anyGate = true;
    }
  }
  return { w, h, cells, start, goal, nCry, anyGate };
}
const at = (W, x, y) => (x < 0 || y < 0 || x >= W.w || y >= W.h ? null : W.cells[y][x]);

/** Was liegt auf (x, y) für einen Läufer: 'out' | 'wall' | 'water' | Höhe (Zahl). Ein geschlossenes Tor ist eine Mauer. */
function look(W, S, x, y) {
  const c = at(W, x, y);
  if (!c) return 'out';
  if (c.t === '#') return 'wall';
  if (c.o === 'd' && !S.open) return 'wall';
  if (c.t === '~') return 'water';
  return c.h;
}
function ahead(W, S, k) { return look(W, S, S.x + DIRS[S.d][0] * k, S.y + DIRS[S.d][1] * k); }

function land(W, S, x, y) {
  S.x = x; S.y = y;
  const c = at(W, x, y);
  if (c.o === 'c' && !S.got.has(x + ',' + y)) S.got.add(x + ',' + y);
  if (c.o === 'k') S.open = true;
  if (c.o === 'G' && S.got.size === W.nCry) return 'win';
  return 'ok';
}
/** Ein Befehl: 'ok' | 'bump' | 'fall' | 'win' */
function command(W, S, cmd) {
  if (cmd === 'L') { S.d = (S.d + 3) % 4; return 'ok'; }
  if (cmd === 'R') { S.d = (S.d + 1) % 4; return 'ok'; }
  const here = at(W, S.x, S.y).h;
  const a = ahead(W, S, 1);
  const [dx, dy] = DIRS[S.d];
  if (cmd === 'F') {
    if (a === 'out' || a === 'wall') return 'bump';
    if (a === 'water') { S.x += dx; S.y += dy; return 'fall'; }
    if (a > here) return 'bump';
    return land(W, S, S.x + dx, S.y + dy);
  }
  // J
  if (a === 'out' || a === 'wall') return 'bump';
  if (typeof a === 'number' && a === here + 1) return land(W, S, S.x + dx, S.y + dy);
  if (typeof a === 'number' && a > here + 1) return 'bump';
  const b = ahead(W, S, 2);
  if (b === 'out' || b === 'wall') return 'bump';
  if (b === 'water') { S.x += 2 * dx; S.y += 2 * dy; return 'fall'; }
  if (b > here) return 'bump';
  return land(W, S, S.x + 2 * dx, S.y + 2 * dy);
}
function holds(W, S, c) {
  const a = ahead(W, S, 1), here = at(W, S.x, S.y).h;
  if (c === 'gap') return a === 'water';
  if (c === 'wall') return a === 'out' || a === 'wall' || (typeof a === 'number' && a > here);
  if (c === 'crystal') {
    if (typeof a !== 'number') return false;
    const x = S.x + DIRS[S.d][0], y = S.y + DIRS[S.d][1];
    return at(W, x, y).o === 'c' && !S.got.has(x + ',' + y);
  }
  throw new Error('Bedingung ' + c);
}

function run(W, prog, o) {
  const limit = (o && o.limit) || 300; // Befehle; dazu höchstens 3000 Schleifendurchläufe + Wenn-Prüfungen + Aufrufe (Regel wie im Spiel, unabhängig umgesetzt)
  const S = { x: W.start.x, y: W.start.y, d: W.start.d, got: new Set(), open: false };
  let n = 0, ops = 0, res = 'end';
  const stop = (r) => { res = r; return true; };
  const op = () => (++ops > 3000 ? stop('limit') : false);
  function list(l, inFn) {
    for (const node of l || []) {
      if (item(node, inFn)) return true;
    }
    return false;
  }
  function item(node, inFn) {
    if (node.t === 'F' || node.t === 'L' || node.t === 'R' || node.t === 'J') {
      if (n >= limit) return stop('limit');
      n++;
      const r = command(W, S, node.t);
      return r === 'ok' ? false : stop(r);
    }
    if (node.t === 'rep') { for (let i = 0; i < node.n; i++) { if (op()) return true; if (list(node.b, inFn)) return true; } return false; }
    if (node.t === 'if') { if (op()) return true; return list(holds(W, S, node.c) ? node.y : node.n, inFn); }
    if (node.t === 'call') { if (inFn || !prog.fn) return false; if (op()) return true; return list(prog.fn, true); }
    throw new Error('Knoten ' + node.t);
  }
  list(prog.main, false);
  return { res, x: S.x, y: S.y, d: S.d, got: S.got.size, open: S.open, n };
}

/* ---------------- Zufallsprogramme ---------------- */
function randomProgram(rnd, tools, conds, maxCost) {
  let budget = 1 + Math.floor(rnd() * maxCost);
  const prims = ['F', 'L', 'R'].concat(tools.jump ? ['J'] : []);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  function items(max, depth) {
    const out = [];
    while (budget > 0 && out.length < max) {
      const k = rnd();
      if (k < 0.62 || budget < 2) { out.push({ t: pick(prims) }); budget--; continue; }
      if (k < 0.82 && tools.rep && (depth < 1 || tools.nest) && depth < 2) { budget--; out.push({ t: 'rep', n: 2 + Math.floor(rnd() * 8), b: items(3, depth + 1) }); continue; }
      if (tools.if && conds.length) { budget--; out.push({ t: 'if', c: pick(conds), y: items(2, depth + 1), n: rnd() < 0.4 ? items(2, depth + 1) : [] }); continue; }
      out.push({ t: pick(prims) }); budget--;
    }
    return out;
  }
  const main = items(6, 0);
  const prog = { main };
  if (tools.fn) {
    const b = budget;
    budget = 1 + Math.floor(rnd() * 3);
    prog.fn = items(3, 1);
    budget = b;
    if (rnd() < 0.8) prog.main.splice(Math.floor(rnd() * (prog.main.length + 1)), 0, { t: 'call' });
  }
  return prog;
}

/* ---------------- Vollständige Aufzählung ---------------- */
/** Alle Folgen (Listen) mit höchstens `max` Karten; cb(list, cost) → true bricht ab. Kosten: Befehl 1, Wiederhole 1 + Körper, Wenn 1 + Dann + Sonst. */
function enumerate(tools, conds, maxCost, cb) {
  const prims = ['F', 'L', 'R'].concat(tools.jump ? ['J'] : []);
  let stopped = false;
  // items(cost, depth, emit): alle Bausteine mit genau cost Karten
  function eachItem(cost, depth, emit) {
    if (cost === 1) { for (const p of prims) { if (emit({ t: p })) return true; } }
    if (cost >= 2 && tools.rep && depth < (tools.nest ? 2 : 1)) {
      for (const hit of [0]) {
        if (eachList(cost - 1, depth + 1, (body) => {
          for (let n = 2; n <= 9; n++) if (emit({ t: 'rep', n, b: body })) return true;
          return false;
        }, false)) return true;
      }
    }
    if (cost >= 2 && tools.if && conds.length) {
      for (let a = 1; a <= cost - 1; a++) {
        const bc = cost - 1 - a; // Sonst-Teil darf leer sein
        if (eachList(a, depth + 1, (y) => {
          if (bc === 0) { for (const c of conds) if (emit({ t: 'if', c, y, n: [] })) return true; return false; }
          return eachList(bc, depth + 1, (nn) => { for (const c of conds) if (emit({ t: 'if', c, y, n: nn })) return true; return false; }, false);
        }, false)) return true;
      }
    }
    return false;
  }
  // Folgen mit genau cost Karten (nichtleer)
  function eachList(cost, depth, emit) {
    for (let first = 1; first <= cost; first++) {
      if (eachItem(first, depth, (it) => {
        if (first === cost) return emit([it]);
        return eachList(cost - first, depth, (rest) => emit([it].concat(rest)));
      })) return true;
    }
    return false;
  }
  for (let c = 1; c <= maxCost && !stopped; c++) {
    if (eachList(c, 0, (l) => cb(l, c))) { stopped = true; }
  }
  return stopped;
}
/** Gibt es ein gewinnendes Programm (nur Hauptprogramm, ohne Funktion) mit weniger als `cost` Karten? Vollständige Suche. */
function cheaper(W, tools, conds, cost) {
  let found = null;
  enumerate(Object.assign({}, tools, { fn: false }), conds, cost - 1, (list) => {
    const r = run(W, { main: list });
    if (r.res === 'win') { found = list; return true; }
    return false;
  });
  return found;
}

/** Kosten wie im Spiel (unabhängig gezählt). */
function cost(prog) {
  const c = (l) => (l || []).reduce((s, n) => s + (n.t === 'rep' ? 1 + c(n.b) : n.t === 'if' ? 1 + c(n.y) + c(n.n) : 1), 0);
  return c(prog.main) + c(prog.fn);
}

module.exports = { load, run, randomProgram, enumerate, cheaper, cost, DIRS };
