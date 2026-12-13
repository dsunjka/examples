/* ==========================================================================
   Code-Labor – Spiellogik OHNE Oberfläche (läuft im Browser als LT.k4.code und in Node per require).

   Ein kleiner Roboter steht auf einem Raster aus Blöcken. Das Kind baut ein Programm aus Befehlskarten.

   WELT (Level)
     Gelände je Feld:  0 1 2 = Boden in Höhe 0 / 1 / 2,  ~ = Wasser (Abgrund),  # = Mauer (nie begehbar)
     Dinge je Feld:    c Kristall, G Ziel, k Schalter, d Tor (zu, bis ein Schalter betreten wurde; sonst wie Boden), ^ > v < Start (Blickrichtung)
     Eine Karte steht als Liste von Zeilen mit je ZWEI Zeichen je Feld (Gelände, Ding), z. B. „0> 0. 0c 0G“ (Leerzeichen zur Lesbarkeit erlaubt).

   BEFEHLE (genau diese Regeln gelten überall: Simulator, Lösung, Darstellung)
     F  Vorwärts   Ein Feld nach vorn. Gleiche Höhe oder tiefer: Roboter geht (auch eine Stufe hinunter).
                   Höher (auch nur 1): „Aua“ – Wand, Rand, geschlossenes Tor und zu hohes Feld stoßen an, der Roboter bleibt stehen.
                   Wasser: er fällt hinein (Rücksetzen an den Start).
     L  Links drehen, R  Rechts drehen   Auf der Stelle.
     J  Springen   Ist das Feld vor ihm Boden genau 1 Stufe höher: Er hüpft hinauf (1 Feld).
                   Sonst springt er über das Feld vor ihm (Wasser oder Boden gleicher/tieferer Höhe) und landet auf dem ZWEITEN Feld,
                   wenn das Boden ist und nicht höher als sein Standort. Wasser dort: Absturz. Mauer/Rand/zu hoch: „Aua“.
                   Kristalle und Schalter wirken nur auf dem Feld, auf dem er landet (nicht auf dem übersprungenen).
     Kristall   wird beim Betreten/Landen automatisch eingesammelt.   Schalter: öffnet alle Tore (für den Rest des Laufs).
     Ziel       Sobald der Roboter auf dem Ziel steht und alle Kristalle hat, ist das Level geschafft (der Lauf endet sofort).
   BAUSTEINE
     rep n [ … ]            Wiederhole n-mal (2 bis 9); verschachtelbar (Stufe 4, Tiefe 2)
     if c [ … ] else [ … ]  WENN-Bedingung (Sonst-Teil darf leer sein): wall = „Hindernis voraus“ (F würde anstoßen: Wand, Rand, geschlossenes Tor oder ein zu hohes Feld), gap = „Lücke voraus“ (Wasser direkt voraus),
                            crystal = „Kristall voraus“ (ein noch nicht eingesammelter Kristall auf dem Feld direkt voraus)
     call                   ruft die eigene Funktion auf (Stufe 7); die Funktion enthält keine Aufrufe
   KARTENZAHL (Kosten)  Jede Karte zählt 1 (auch Wiederhole- und Wenn-Karten samt ihren Karten darin); die Funktion zählt mit ihren Karten.
   STERNE  Karten ≤ Optimum: 3, ≤ Optimum + 2: 2, sonst 1.   OPTIMUM  kleinste Kartenzahl, die der Löser im Programmraum seiner Stufe findet
           (siehe solve: exakt, wenn das Optimum höchstens maxItem Karten hat; Funktions-Levels: Referenzprogramm).

   Programm: { main: [Knoten], fn: [Knoten] }   Knoten: { t:'F'|'L'|'R'|'J' } | { t:'rep', n, b:[…] } | { t:'if', c, y:[…], n:[…] } | { t:'call' }
   Zustand:  { x, y, d (0 N,1 O,2 S,3 W), m (Kristall-Maske), o (Tore offen 0/1) }

   Diese Datei braucht kein DOM: node -e "require('./js/games/klasse4/code-core.js')".
   ========================================================================== */
(function (root) {
  'use strict';
  const C = {};

  /* ---------------- Grundlagen ---------------- */
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const WATER = -1, WALL = -2, OUT = -3;
  const CMD = { F: 0, L: 1, R: 2, J: 3 };
  const CMDS = ['F', 'L', 'R', 'J'];
  const DEAD = -2, WIN = -3; // Sonderwerte der Übergangstabelle
  C.DX = DX; C.DY = DY; C.WATER = WATER; C.WALL = WALL; C.OUT = OUT; C.DEAD = DEAD; C.WIN = WIN;
  C.REP_MIN = 2; C.REP_MAX = 9;
  C.COND = {
    wall: { id: 'wall', label: 'Hindernis voraus', short: 'Hindernis' },
    gap: { id: 'gap', label: 'Lücke voraus', short: 'Lücke' },
    crystal: { id: 'crystal', label: 'Kristall voraus', short: 'Kristall' },
  };

  /* ---------------- Stufen (Programmierkonzept und Raumgröße) ---------------- */
  /** Welt 7 ohne Wiederhole: Dort soll die Funktion die Arbeit sparen (mit Schleifen ginge es meist ohne sie billiger); im Meisterlabor (8) sind alle Werkzeuge wieder da.
   *  tools: jump, rep, nest (Wiederholen im Wiederholen), if, fn · conds: erlaubte Bedingungen · skill: Fertigkeit im Skill-Modell (profile.k4.skills) */
  C.STAGES = [
    { id: 1, name: 'Erste Schritte', concept: 'Reihenfolge', skill: 'code-seq', size: [4, 5], tools: { jump: false, rep: false, nest: false, if: false, fn: false }, conds: [] },
    { id: 2, name: 'Sprung und Stufe', concept: 'Springen', skill: 'code-seq', size: [5, 6], tools: { jump: true, rep: false, nest: false, if: false, fn: false }, conds: [] },
    { id: 3, name: 'Schleifen', concept: 'Wiederholen', skill: 'code-loop', size: [5, 7], tools: { jump: true, rep: true, nest: false, if: false, fn: false }, conds: [] },
    { id: 4, name: 'Muster', concept: 'Verschachtelte Schleifen', skill: 'code-loop', size: [6, 9], tools: { jump: true, rep: true, nest: true, if: false, fn: false }, conds: [] },
    { id: 5, name: 'Entscheidungen', concept: 'Wenn-Bedingung', skill: 'code-if', size: [6, 8], tools: { jump: true, rep: true, nest: false, if: true, fn: false }, conds: ['wall', 'gap'] },
    { id: 6, name: 'Schalter und Tore', concept: 'Bedingungen und Tore', skill: 'code-if', size: [7, 9], tools: { jump: true, rep: true, nest: true, if: true, fn: false }, conds: ['wall', 'gap', 'crystal'] },
    { id: 7, name: 'Funktionen', concept: 'Eigene Funktion', skill: 'code-func', size: [7, 9], tools: { jump: true, rep: false, nest: false, if: false, fn: true }, conds: [] },
    { id: 8, name: 'Meisterlabor', concept: 'Alles zusammen', skill: 'code-func', size: [8, 10], tools: { jump: true, rep: true, nest: true, if: true, fn: true }, conds: ['wall', 'gap', 'crystal'] },
  ];
  C.stage = (n) => C.STAGES[Math.max(1, Math.min(8, n | 0)) - 1];
  C.SKILLS = ['code-seq', 'code-loop', 'code-if', 'code-func'];
  C.SKILL_INFO = {
    'code-seq': { id: 'code-seq', icon: '🧭', title: 'Reihenfolge' },
    'code-loop': { id: 'code-loop', icon: '🔁', title: 'Schleifen' },
    'code-if': { id: 'code-if', icon: '🔀', title: 'Bedingungen' },
    'code-func': { id: 'code-func', icon: '🧩', title: 'Funktionen' },
  };

  /* ---------------- Karte lesen ---------------- */
  /** Karte (Zeilen mit 2 Zeichen je Feld) → Level-Objekt. Wirft bei Fehlern (Lint der Kampagne). */
  C.parse = function (def) {
    const rows = (def.map || []).map((r) => String(r).replace(/\s+/g, ''));
    const h = rows.length;
    if (!h) throw new Error('Karte leer');
    const w = rows[0].length / 2;
    if (!Number.isInteger(w) || w < 2) throw new Error('Zeilenlänge ungerade/zu kurz');
    const L = { id: def.id || '?', stage: def.stage || 1, name: def.name || '', w, h, ter: new Int8Array(w * h), cryAt: new Int8Array(w * h).fill(-1), crystals: [], sw: new Uint8Array(w * h), gate: new Uint8Array(w * h), goal: -1, start: null, def };
    rows.forEach((row, y) => {
      if (row.length !== w * 2) throw new Error('Zeile ' + y + ': Länge ' + row.length + ' statt ' + w * 2);
      for (let x = 0; x < w; x++) {
        const t = row[2 * x], o = row[2 * x + 1], p = y * w + x;
        if (t === '~') L.ter[p] = WATER;
        else if (t === '#') L.ter[p] = WALL;
        else if (t >= '0' && t <= '2') L.ter[p] = Number(t);
        else throw new Error('Gelände ? bei ' + x + ',' + y);
        if (o === '.' || o === '_') continue;
        if (L.ter[p] < 0) throw new Error('Ding auf Wasser/Mauer bei ' + x + ',' + y);
        if (o === 'c') { L.cryAt[p] = L.crystals.length; L.crystals.push(p); }
        else if (o === 'G') { if (L.goal >= 0) throw new Error('zwei Ziele'); L.goal = p; }
        else if (o === 'k') L.sw[p] = 1;
        else if (o === 'd') L.gate[p] = 1;
        else if ('^>v<'.indexOf(o) >= 0) { if (L.start) throw new Error('zwei Starts'); L.start = { x, y, d: '^>v<'.indexOf(o) }; }
        else throw new Error('Ding ? bei ' + x + ',' + y);
      }
    });
    if (!L.start) throw new Error('kein Start');
    if (L.goal < 0) throw new Error('kein Ziel');
    if (L.crystals.length > 6) throw new Error('mehr als 6 Kristalle');
    L.full = (1 << L.crystals.length) - 1;
    L.nGate = L.gate.reduce((a, b) => a + b, 0);
    L.nSw = L.sw.reduce((a, b) => a + b, 0);
    if (L.nGate && !L.nSw) throw new Error('Tor ohne Schalter');
    return L;
  };
  /** Zeichen-Karte aus Feldlisten (für den Generator): ter[y][x] Zeichen, obj[y][x] Zeichen. */
  C.mapText = (ter, obj) => ter.map((row, y) => row.map((t, x) => t + (obj[y][x] || '.')).join(''));
  C.startState = (L) => ({ x: L.start.x, y: L.start.y, d: L.start.d, m: 0, o: 0 });

  /* ---------------- Ein Schritt (EINE Stelle für alle Regeln) ---------------- */
  function look(L, o, x, y) {
    if (x < 0 || y < 0 || x >= L.w || y >= L.h) return OUT;
    const p = y * L.w + x, t = L.ter[p];
    if (t === WALL) return WALL;
    if (L.gate[p] && !o) return WALL;
    return t;
  }
  /** Bedingung am Zustand. */
  C.cond = function (L, s, c) {
    const x1 = s.x + DX[s.d], y1 = s.y + DY[s.d];
    const a = look(L, s.o, x1, y1);
    if (c === 'gap') return a === WATER;
    if (c === 'wall') return a === OUT || a === WALL || (a >= 0 && a > L.ter[s.y * L.w + s.x]);
    if (c === 'crystal') {
      if (a < 0) return false;
      const k = L.cryAt[y1 * L.w + x1];
      return k >= 0 && !((s.m >> k) & 1);
    }
    return false;
  };
  /**
   * Befehl auf Zustand anwenden. → { k: 'ok'|'bump'|'fall', s: neuer Zustand (bei 'bump' unverändert, bei 'fall' die Wasserstelle), ev: [Ereignisse], win }
   * Ereignisse: { t:'turn', d } · { t:'move', kind:'walk'|'down'|'climb'|'hop', fx, fy, tx, ty, over? } · { t:'collect', i, x, y } · { t:'switch' } · { t:'bump', x, y (Ziel), why } · { t:'fall', x, y, how }
   */
  C.move = function (L, s, cmd) {
    const { x, y, d, m, o } = s;
    if (cmd === 'L' || cmd === 'R') {
      const nd = cmd === 'L' ? (d + 3) & 3 : (d + 1) & 3;
      return { k: 'ok', s: { x, y, d: nd, m, o }, ev: [{ t: 'turn', d: nd, dir: cmd === 'L' ? -1 : 1 }], win: false };
    }
    const h0 = L.ter[y * L.w + x];
    const x1 = x + DX[d], y1 = y + DY[d];
    const a = look(L, o, x1, y1);
    const bump = (why, bx, by) => ({ k: 'bump', s: { x, y, d, m, o }, ev: [{ t: 'bump', x: bx, y: by, why }], win: false });
    const fall = (fx, fy, how) => ({ k: 'fall', s: { x: fx, y: fy, d, m, o }, ev: [{ t: 'move', kind: how, fx: x, fy: y, tx: fx, ty: fy }, { t: 'fall', x: fx, y: fy, how }], win: false });
    const land = (nx, ny, kind, over) => {
      const p = ny * L.w + nx;
      const ev = [{ t: 'move', kind, fx: x, fy: y, tx: nx, ty: ny, over }];
      let nm = m, no = o;
      if (L.cryAt[p] >= 0 && !((m >> L.cryAt[p]) & 1)) { nm = m | (1 << L.cryAt[p]); ev.push({ t: 'collect', i: L.cryAt[p], x: nx, y: ny }); }
      if (L.sw[p] && !o) { no = 1; ev.push({ t: 'switch', x: nx, y: ny }); }
      const win = p === L.goal && nm === L.full;
      return { k: 'ok', s: { x: nx, y: ny, d, m: nm, o: no }, ev, win };
    };
    if (cmd === 'F') {
      if (a === OUT || a === WALL) return bump(a === OUT ? 'rand' : 'wand', x1, y1);
      if (a === WATER) return fall(x1, y1, 'walk');
      if (a > h0) return bump('hoch', x1, y1);
      return land(x1, y1, a < h0 ? 'down' : 'walk');
    }
    // J
    if (a === OUT || a === WALL) return bump(a === OUT ? 'rand' : 'wand', x1, y1);
    if (a >= 0 && a === h0 + 1) return land(x1, y1, 'climb');
    if (a >= 0 && a > h0 + 1) return bump('hoch', x1, y1);
    const x2 = x + 2 * DX[d], y2 = y + 2 * DY[d];
    const b = look(L, o, x2, y2);
    if (b === OUT || b === WALL) return bump(b === OUT ? 'rand' : 'wand', x2, y2);
    if (b === WATER) return fall(x2, y2, 'hop');
    if (b > h0) return bump('hoch', x2, y2);
    return land(x2, y2, 'hop', { x: x1, y: y1 });
  };
  C.isWin = (L, s) => s.y * L.w + s.x === L.goal && s.m === L.full;

  /* ---------------- Programme: Knoten, Kosten, Text ---------------- */
  const isPrim = (n) => n && (n.t === 'F' || n.t === 'L' || n.t === 'R' || n.t === 'J');
  function costList(list) { let c = 0; for (const n of list || []) c += costNode(n); return c; }
  function costNode(n) {
    if (isPrim(n) || n.t === 'call') return 1;
    if (n.t === 'rep') return 1 + costList(n.b);
    if (n.t === 'if') return 1 + costList(n.y) + costList(n.n);
    return 0;
  }
  /** Kartenzahl eines Programms (Hauptprogramm + Funktion). */
  C.cost = (prog) => costList(prog && prog.main) + costList(prog && prog.fn);
  /** Lesbarer Text: „3×(F J) wenn wall (J | F)“; Funktion: „… ; A: F F L“. */
  function fmtList(list) {
    return (list || []).map((n) => {
      if (isPrim(n)) return n.t;
      if (n.t === 'call') return 'A';
      if (n.t === 'rep') return n.n + '×(' + fmtList(n.b) + ')';
      if (n.t === 'if') return 'wenn ' + n.c + ' (' + fmtList(n.y) + (n.n && n.n.length ? ' | ' + fmtList(n.n) : '') + ')';
      return '?';
    }).join(' ');
  }
  C.fmt = (prog) => fmtList(prog && prog.main) + (prog && prog.fn && prog.fn.length ? ' ; A: ' + fmtList(prog.fn) : '');
  /** Text zurück in ein Programm (für Tests und Kampagnen-Lösungen). Syntax wie fmt. */
  C.parseProg = function (text) {
    const parts = String(text).split(';');
    const main = pl(parts[0]);
    const prog = { main };
    if (parts[1]) prog.fn = pl(parts[1].replace(/^\s*A\s*:/, ''));
    return prog;
    function pl(src) {
      const tok = src.match(/\d+×|wenn|[A-Z]|[a-z]+|\(|\)|\|/g) || [];
      let i = 0;
      function list() {
        const out = [];
        while (i < tok.length && tok[i] !== ')' && tok[i] !== '|') {
          const t = tok[i++];
          if (/^\d+×$/.test(t)) { i++; const b = list(); i++; out.push({ t: 'rep', n: parseInt(t, 10), b }); }
          else if (t === 'wenn') { const c = tok[i++]; i++; const y = list(); let n = []; if (tok[i] === '|') { i++; n = list(); } i++; out.push({ t: 'if', c, y, n }); }
          else if (t === 'A') out.push({ t: 'call' });
          else out.push({ t });
        }
        return out;
      }
      return list();
    }
  };
  /** Knoten tief kopieren (ohne ids). */
  C.clone = (v) => JSON.parse(JSON.stringify(v));

  /* ---------------- Interpreter (mit Spur für die Animation) ---------------- */
  /**
   * Programm ausführen. → { res: 'win'|'end'|'bump'|'fall'|'limit', s: Endzustand, steps: [...], n }
   * steps[i]: { k:'cmd', id, path, cmd, r (move-Ergebnis), s } | { k:'if', id, path, c, v } | { k:'rep', id, path, i, n } | { k:'call', id, path }
   *   path = Kennungen der Knoten vom äußeren bis zum ausgeführten (node.id oder Pfadtext „m0.b1“); ein Schritt = ein Befehl.
   * opts.limit: höchstens so viele Befehle (Standard C.RUN_LIMIT = 300) und höchstens C.OPS_LIMIT (3000) Schleifendurchläufe, Wenn-Prüfungen und Aufrufe
   * zusammen (leere oder tief verschachtelte Schleifen würden sonst Millionen Schritte brauchen und die Seite anhalten) → res 'limit'.
   */
  C.RUN_LIMIT = 300; C.OPS_LIMIT = 3000;
  C.run = function (L, prog, opts) {
    const limit = (opts && opts.limit) || C.RUN_LIMIT;
    const steps = [];
    let s = (opts && opts.from) || C.startState(L);
    let res = 'end', n = 0, ops = 0, stop = false;
    const tick = () => { if (++ops > C.OPS_LIMIT) { res = 'limit'; stop = true; return false; } return true; };
    const idOf = (node, path, i) => (node.id != null ? node.id : path + '.' + i);
    function exec(list, path, anc, inFn) {
      for (let i = 0; i < list.length && !stop; i++) {
        const node = list[i];
        const id = idOf(node, path, i);
        const here = anc.concat(id);
        if (isPrim(node)) {
          if (n >= limit) { res = 'limit'; stop = true; return; }
          n++;
          const r = C.move(L, s, node.t);
          steps.push({ k: 'cmd', id, path: here, cmd: node.t, r, s: r.s });
          s = r.s;
          if (r.k === 'bump' || r.k === 'fall') { res = r.k; stop = true; return; }
          if (r.win) { res = 'win'; stop = true; return; }
        } else if (node.t === 'rep') {
          for (let k = 0; k < node.n && !stop; k++) {
            if (!tick()) return;
            steps.push({ k: 'rep', id, path: here, i: k, n: node.n });
            exec(node.b || [], id + '.b', here, inFn);
          }
        } else if (node.t === 'if') {
          if (!tick()) return;
          const v = C.cond(L, s, node.c);
          steps.push({ k: 'if', id, path: here, c: node.c, v });
          exec(v ? node.y || [] : node.n || [], id + (v ? '.y' : '.n'), here, inFn);
        } else if (node.t === 'call') {
          if (inFn || !prog.fn) continue; // keine Rekursion
          if (!tick()) return;
          steps.push({ k: 'call', id, path: here });
          exec(prog.fn, 'fn', here, true);
        }
      }
    }
    exec((prog && prog.main) || [], 'm', [], false);
    return { res, s, steps, n };
  };

  /* ---------------- Schnelle Übergangstabelle (Löser) ---------------- */
  C.sim = function (L) {
    const M = 1 << L.crystals.length;
    const N = L.w * L.h * 4 * M * 2;
    const tr = new Int32Array(N * 4).fill(-9);
    const cd = new Int8Array(N * 3).fill(-1);
    const encode = (s) => ((((s.y * L.w + s.x) * 4 + s.d) * M + s.m) * 2 + s.o);
    const decode = (id) => { const o = id & 1; let t = id >> 1; const m = t % M; t = (t / M) | 0; const d = t & 3; const p = t >> 2; return { x: p % L.w, y: (p / L.w) | 0, d, m, o }; };
    const sim = {
      L, M, N, encode, decode, start: encode(C.startState(L)),
      trans(id, c) {
        const k = id * 4 + c;
        let v = tr[k];
        if (v !== -9) return v;
        const r = C.move(L, decode(id), CMDS[c]);
        v = r.k !== 'ok' ? DEAD : r.win ? WIN : encode(r.s);
        tr[k] = v;
        return v;
      },
      cond(id, ci) {
        const k = id * 3 + ci;
        let v = cd[k];
        if (v === -1) { v = C.cond(L, decode(id), ['wall', 'gap', 'crystal'][ci]) ? 1 : 0; cd[k] = v; }
        return v === 1;
      },
    };
    return sim;
  };
  const CI = { wall: 0, gap: 1, crystal: 2 };

  /* ---------------- Flacher Löser (nur Befehle F L R J): Breitensuche, exakt ---------------- */
  /** Kürzeste Befehlsfolge bis zum Sieg (ab Zustand `from`, Standard Start). → { cost, prog } oder null. */
  C.flat = function (L, tools, from) {
    const sim = C.sim(L);
    const cmds = [0, 1, 2].concat(tools && tools.jump === false ? [] : [3]);
    const s0 = from ? sim.encode(from) : sim.start;
    const prev = new Int32Array(sim.N).fill(-1), how = new Int8Array(sim.N);
    prev[s0] = s0;
    let q = [s0];
    let depth = 0;
    while (q.length) {
      depth++;
      const nq = [];
      for (const s of q) {
        for (const c of cmds) {
          const t = sim.trans(s, c);
          if (t === DEAD) continue;
          if (t === WIN) {
            const seq = [CMDS[c]];
            let u = s;
            while (u !== s0) { seq.push(CMDS[how[u]]); u = prev[u]; }
            seq.reverse();
            return { cost: depth, prog: { main: seq.map((t2) => ({ t: t2 })) } };
          }
          if (prev[t] === -1) { prev[t] = s; how[t] = c; nq.push(t); }
        }
      }
      q = nq;
    }
    return null;
  };

  /* ---------------- Programmraum und Löser mit Schleifen, Bedingungen, Funktion ---------------- */
  /** Alle nichtleeren Folgen aus Elementen mit Gesamtkosten ≤ max. elems(rem) → Elemente [{cost, ast}] mit Kosten ≤ rem. */
  function seqsUpTo(max, elems) {
    const byCost = [];
    // einfache Rekursion über Kosten: seq(c) = alle Folgen mit genau c Karten
    const memo = new Map();
    function seq(c) {
      if (memo.has(c)) return memo.get(c);
      const out = [];
      for (const e of elems(c)) {
        if (e.cost === c) out.push([e.ast]);
        else if (e.cost < c) for (const rest of seq(c - e.cost)) out.push([e.ast].concat(rest));
      }
      memo.set(c, out);
      return out;
    }
    for (let c = 1; c <= max; c++) byCost[c] = seq(c);
    return byCost;
  }
  /**
   * Bausteine eines Löser-Raums. Rückgabe: { items } – alle Einzelbausteine (oberste Ebene) mit Kosten ≤ maxItem:
   *   Befehle, Wiederhole-Bausteine (n = 2..9, Körper = Folge), Wenn-Bausteine (Dann- und Sonst-Folge), Aufruf (call).
   * Innen: Wiederholen im Wiederholen nur mit tools.nest (Tiefe 2); Wenn im Wenn und Wenn im Wiederholen erlaubt; Wiederholen im Wenn erlaubt.
   */
  function buildItems(tools, conds, maxItem, withCall) {
    const prims = ['F', 'L', 'R'].concat(tools.jump === false ? [] : ['J']);
    const cache = new Map();
    // Elemente (Einzelbausteine) mit Kosten ≤ c, bei Wiederholungstiefe repLeft
    function elems(c, repLeft) {
      const key = c + ':' + repLeft;
      if (cache.has(key)) return cache.get(key);
      const out = prims.map((t) => ({ cost: 1, ast: { t } }));
      if (withCall) out.push({ cost: 1, ast: { t: 'call' } });
      if (c >= 2 && tools.rep && repLeft > 0) {
        const bodies = seqsUpTo(c - 1, (cc) => elems(cc, repLeft - 1));
        for (let bc = 1; bc <= c - 1; bc++) for (const b of bodies[bc] || []) for (let n = C.REP_MIN; n <= C.REP_MAX; n++) out.push({ cost: 1 + bc, ast: { t: 'rep', n, b } });
      }
      if (c >= 2 && tools.if && conds.length) {
        const parts = seqsUpTo(c - 1, (cc) => elems(cc, repLeft));
        for (const cn of conds) {
          for (let yc = 1; yc <= c - 1; yc++) for (const y of parts[yc] || []) {
            out.push({ cost: 1 + yc, ast: { t: 'if', c: cn, y, n: [] } });
            for (let nc = 1; nc + yc <= c - 1; nc++) for (const nn of parts[nc] || []) out.push({ cost: 1 + yc + nc, ast: { t: 'if', c: cn, y, n: nn } });
          }
        }
      }
      cache.set(key, out);
      return out;
    }
    return elems(maxItem, tools.rep ? (tools.nest ? 2 : 1) : 0);
  }
  C._buildItems = buildItems;

  function compileAst(sim, ast, fnApply) {
    // → apply(sid) → neuer Zustand | DEAD | WIN
    if (ast.t === 'F' || ast.t === 'L' || ast.t === 'R' || ast.t === 'J') { const c = CMD[ast.t]; return (s) => sim.trans(s, c); }
    if (ast.t === 'call') return fnApply || ((s) => s);
    if (ast.t === 'rep') {
      const body = compileList(sim, ast.b, fnApply), n = ast.n;
      return (s) => { for (let i = 0; i < n; i++) { s = body(s); if (s < 0) return s; } return s; };
    }
    const ci = CI[ast.c], y = compileList(sim, ast.y, fnApply), no = compileList(sim, ast.n || [], fnApply);
    return (s) => (sim.cond(s, ci) ? y(s) : no(s));
  }
  function compileList(sim, list, fnApply) {
    const fs = list.map((a) => compileAst(sim, a, fnApply));
    if (fs.length === 1) return fs[0];
    return (s) => { for (let i = 0; i < fs.length; i++) { s = fs[i](s); if (s < 0) return s; } return s; };
  }

  /** Dijkstra über Zustände: Kanten = Bausteine der obersten Ebene. → { cost, main } oder null. */
  function dijkstra(sim, items, maxCost, fnApply) {
    const compiled = items.map((it) => ({ cost: it.cost, ast: it.ast, f: compileAst(sim, it.ast, fnApply) }));
    const dist = new Int32Array(sim.N).fill(1 << 28);
    const par = new Int32Array(sim.N).fill(-1), via = new Int32Array(sim.N).fill(-1);
    const buckets = [];
    for (let i = 0; i <= maxCost; i++) buckets.push([]);
    dist[sim.start] = 0;
    buckets[0].push(sim.start);
    let best = maxCost + 1, bestFrom = -1, bestItem = -1;
    for (let c = 0; c <= maxCost && c < best; c++) {
      const bucket = buckets[c];
      for (let bi = 0; bi < bucket.length; bi++) {
        const s = bucket[bi];
        if (dist[s] !== c) continue;
        for (let k = 0; k < compiled.length; k++) {
          const it = compiled[k];
          const nc = c + it.cost;
          if (nc >= best) continue;
          const t = it.f(s);
          if (t === DEAD) continue;
          if (t === WIN) { best = nc; bestFrom = s; bestItem = k; continue; }
          if (t === s || nc >= dist[t] || nc > maxCost) continue;
          dist[t] = nc; par[t] = s; via[t] = k;
          buckets[nc].push(t);
        }
      }
    }
    if (bestFrom < 0) return null;
    const seq = [compiled[bestItem].ast];
    let u = bestFrom;
    while (u !== sim.start) { seq.push(compiled[via[u]].ast); u = par[u]; }
    seq.reverse();
    return { cost: best, main: seq };
  }

  /**
   * Bestes Programm im Programmraum der Stufe. opts: { tools, conds, maxItem (Standard 3: schnell; 4: Tests/Lint; 5: tief), maxCost (Standard 40) }
   * → { cost, prog, flat } oder null. Exakt, wenn das Optimum höchstens maxItem Karten hat; darüber ein gültiger Wert (obere Schranke).
   * Ohne Schleifen und Bedingungen (Stufe 1–2) ist die Breitensuche exakt für jede Länge.
   */
  C.solve = function (L, opts) {
    opts = opts || {};
    const tools = opts.tools || C.stage(L.stage).tools;
    const conds = opts.conds || C.stage(L.stage).conds;
    const flat = C.flat(L, tools);
    if (!flat) return null;
    if (!tools.rep && !tools.if) return { cost: flat.cost, prog: flat.prog, flat: flat.cost };
    const sim = C.sim(L);
    const maxItem = opts.maxItem || 3;
    const items = buildItems(tools, conds, maxItem, false);
    const r = dijkstra(sim, items, Math.min(opts.maxCost || 40, flat.cost), null);
    if (r && r.cost < flat.cost) return { cost: r.cost, prog: { main: C.clone(r.main) }, flat: flat.cost };
    return { cost: flat.cost, prog: flat.prog, flat: flat.cost };
  };

  /**
   * Mit eigener Funktion: probiert als Funktionskörper alle Folgen aus Befehlen bis fnMax Karten (und Wiederholen, wenn erlaubt) und sucht dazu das beste
   * Hauptprogramm mit Aufrufen. → { cost, prog } (kleiner als solve, sonst null). Langsam (Sekunden): nur für Lint und Tests, nicht zur Laufzeit.
   */
  C.solveFn = function (L, opts) {
    opts = opts || {};
    const tools = opts.tools || C.stage(L.stage).tools;
    const conds = opts.conds || C.stage(L.stage).conds;
    const base = opts.base || C.solve(L, { tools, conds, maxItem: opts.maxItem || 3 });
    let bestCost = (opts.bound != null ? opts.bound : base ? base.cost : 40), best = null;
    const sim = C.sim(L);
    const fnMax = opts.fnMax || 3;
    const noCall = Object.assign({}, tools, { fn: false });
    const bodies = seqsUpTo(fnMax, (cc) => buildItems(noCall, conds, cc, false).filter((e) => e.cost <= cc));
    for (let fc = 1; fc <= fnMax; fc++) for (const body of bodies[fc] || []) {
      if (fc + 1 >= bestCost) continue;
      const fnApply = compileList(sim, body, null);
      const items = buildItems(noCall, conds, opts.maxItem || 3, true);
      const r = dijkstra(sim, items, bestCost - fc - 1, fnApply);
      if (r && r.cost + fc < bestCost) {
        // nur zählen, wenn die Funktion wirklich benutzt wird
        const uses = JSON.stringify(r.main).indexOf('"call"') >= 0;
        if (uses) { bestCost = r.cost + fc; best = { cost: bestCost, prog: { main: C.clone(r.main), fn: C.clone(body) } }; }
      }
    }
    return best;
  };

  /* ---------------- Sterne ---------------- */
  /** Sterne nach Kartenzahl und Optimum: ≤ Optimum 3, ≤ Optimum + 2: 2, sonst 1. */
  C.stars = function (cards, par) { return cards <= par ? 3 : cards <= par + 2 ? 2 : 1; };

  /* ---------------- Tipp ---------------- */
  /**
   * Der Tipp nennt genau EINE nächste Karte, nie das ganze Programm; bei einem Block (Wiederhole, Wenn) zuerst nur die Karte (z. B. „Wiederhole 4-mal“),
   * den Inhalt erst, wenn sie liegt. prog = Programm des Kindes (Hauptprogramm, ohne Kennungen), sol = Lösung des Levels.
   * → { node, why, index, path } oder null (das Programm ist schon vollständig):
   *   why 'solution'  Das Programm ist ein Anfang der Lösung (auch ein angefangener Block): node = nächste Karte der Lösung (Blöcke nur als Kopf: leerer Körper),
   *                   path = Weg in den angefangenen Block [Index, 'b'|'y'|'n', …] (leer = oberste Ebene), index = Stelle in dieser Liste.
   *   why 'path'      Anders als die Lösung, aber alle Karten so weit führen noch zum Ziel: „Dein Anfang passt“, node = erster Schritt des kürzesten Wegs von dort.
   *   why 'fix'       Ab Karte index (0-basiert) führt es nicht mehr zum Ziel (Aua, Wasser, Sackgasse): node = erster Schritt des kürzesten Wegs davor.
   */
  const sameNode = (a, b) => JSON.stringify(strip(a)) === JSON.stringify(strip(b));
  const headOf = (n) => (n.t === 'rep' ? { t: 'rep', n: n.n, b: [] } : n.t === 'if' ? { t: 'if', c: n.c, y: [], n: [] } : strip(n));
  /** Liste des Kindes gegen die der Lösung: nächste Karte der Lösung, wenn sie ein Anfang ist (auch in einem angefangenen Block); 'done' = gleich; null = weicht ab. */
  function nextInRef(mine, ref, path) {
    let i = 0;
    while (i < mine.length && i < ref.length && sameNode(mine[i], ref[i])) i++;
    if (i === mine.length) return i < ref.length ? { path, index: i, node: headOf(ref[i]) } : 'done';
    const a = mine[i], b = ref[i];
    if (!b || i !== mine.length - 1 || a.t !== b.t) return null;
    if (a.t === 'rep' && a.n === b.n) return nextInRef(a.b || [], b.b || [], path.concat([i, 'b']));
    if (a.t === 'if' && a.c === b.c) {
      const y = nextInRef(a.y || [], b.y || [], path.concat([i, 'y']));
      if (y === 'done') {
        if ((b.n || []).length === 0 && !(a.n || []).length) return 'done';
        return nextInRef(a.n || [], b.n || [], path.concat([i, 'n']));
      }
      return y;
    }
    return null;
  }
  C.hint = function (L, prog, sol) {
    const mine = (prog && prog.main) || [];
    const ref = (sol && sol.main) || [];
    const tools = C.stage(L.stage).tools;
    const r = nextInRef(mine, ref, []);
    if (r === 'done') return null;
    if (r) return { node: r.node, why: 'solution', index: r.index, path: r.path };
    // Abweichend von der Lösung: hält der Anfang noch zum Ziel? Dazu die Karten von vorn ausführen, bis es nicht mehr weitergeht
    const run = (n) => C.run(L, { main: mine.slice(0, n), fn: prog.fn });
    let bad = -1;
    for (let n = 1; n <= mine.length; n++) {
      const x = run(n);
      if (x.res === 'bump' || x.res === 'fall' || x.res === 'limit' || (x.res !== 'win' && !C.flat(L, tools, x.s))) { bad = n - 1; break; }
      if (x.res === 'win') return null;
    }
    const upto = bad >= 0 ? bad : mine.length;
    const s0 = upto ? run(upto).s : C.startState(L);
    const f = C.flat(L, tools, s0);
    if (f && f.prog.main.length) return { node: f.prog.main[0], why: bad >= 0 ? 'fix' : 'path', index: upto, path: [] };
    return null;
  };
  function strip(n) {
    if (!n) return n;
    const o = { t: n.t };
    if (n.t === 'rep') { o.n = n.n; o.b = (n.b || []).map(strip); }
    if (n.t === 'if') { o.c = n.c; o.y = (n.y || []).map(strip); o.n = (n.n || []).map(strip); }
    return o;
  }
  C.strip = strip;

  /* ---------------- Fast-Hinweis ---------------- */
  /** „Fast!“: der Lauf ist zu Ende, aber höchstens 2 Felder (Manhattan) vom Ziel, oder auf dem Ziel mit fehlendem Kristall. */
  C.near = function (L, s) {
    const gx = L.goal % L.w, gy = (L.goal / L.w) | 0;
    const dist = Math.abs(gx - s.x) + Math.abs(gy - s.y);
    const missing = L.crystals.length - [...Array(L.crystals.length).keys()].filter((i) => (s.m >> i) & 1).length;
    return { dist, missing, near: dist <= 2 && (dist > 0 || missing > 0) };
  };

  /* ---------------- Programm bearbeiten (Modell hinter der Oberfläche: Karten antippen, verschieben, entfernen) ---------------- */
  /**
   * Ein Programm der Oberfläche: { main: [Knoten], fn: [Knoten] }, jeder Knoten hat eine Kennung `id` (für Hervorhebung beim Ablauf).
   * Eine Stelle (Cursor) heißt { o: 'main' | 'fn' | Knotenkennung, b: 'b' | 'y' | 'n' (nur bei Knoten), i: Index in der Liste }.
   * Alle Änderungen laufen über diese Funktionen; sie halten sich an C.MAX_CARDS und die Werkzeuge der Stufe.
   */
  const E = (C.edit = {});
  C.MAX_CARDS = 30;
  let idSeq = 0;
  E.newId = () => 'n' + ++idSeq;
  E.empty = () => ({ main: [], fn: [] });
  /** Knoten mit neuen Kennungen versehen (tief). */
  E.withIds = function (n) {
    const o = Object.assign({}, n, { id: E.newId() });
    if (n.t === 'rep') o.b = (n.b || []).map(E.withIds);
    if (n.t === 'if') { o.y = (n.y || []).map(E.withIds); o.n = (n.n || []).map(E.withIds); }
    return o;
  };
  E.progWithIds = (p) => ({ main: ((p && p.main) || []).map(E.withIds), fn: ((p && p.fn) || []).map(E.withIds) });
  /** Liste der Stelle (o, b) oder null. */
  E.list = function (prog, o, b) {
    if (o === 'main' || o === 'fn') return prog[o];
    const f = E.find(prog, o);
    if (!f) return null;
    const n = f.node;
    if (n.t === 'rep') return n.b;
    if (n.t === 'if') return b === 'n' ? n.n : n.y;
    return null;
  };
  /** Knoten nach Kennung: { node, list, i, o, b } oder null. */
  E.find = function (prog, id) {
    let hit = null;
    const walk = (list, o, b) => {
      for (let i = 0; i < list.length && !hit; i++) {
        const n = list[i];
        if (n.id === id) { hit = { node: n, list, i, o, b }; return; }
        if (n.t === 'rep') walk(n.b, n.id, 'b');
        else if (n.t === 'if') { walk(n.y, n.id, 'y'); walk(n.n, n.id, 'n'); }
      }
    };
    walk(prog.main, 'main', null);
    if (!hit) walk(prog.fn, 'fn', null);
    return hit;
  };
  E.count = (prog) => C.cost(prog);
  /** Gehört die Liste (o) zum Knoten id oder zu dessen Nachfahren? (verhindert „in sich selbst verschieben“) */
  const inside = (prog, id, o) => {
    if (o === id) return true;
    const f = E.find(prog, id);
    if (!f) return false;
    let hit = false;
    const walk = (list) => list.forEach((n) => { if (n.id === o) hit = true; if (n.t === 'rep') walk(n.b); if (n.t === 'if') { walk(n.y); walk(n.n); } });
    if (f.node.t === 'rep') walk(f.node.b);
    if (f.node.t === 'if') { walk(f.node.y); walk(f.node.n); }
    return hit;
  };
  /** Neuen Knoten an die Stelle setzen. → neue Stelle (hinter dem Knoten, bei Schleife/Wenn in dessen erstem Teil) oder null (zu viele Karten / ungültig). */
  E.why = ''; // Grund der letzten Ablehnung: 'full' | 'call' | 'nest' | 'bad'
  /** Wiederholen-Tiefe eines Knotens (Schleifen ineinander, über Wenn-Karten hinweg). */
  const repDepth = (n) => (n.t === 'rep' ? 1 + Math.max(0, ...(n.b || []).map(repDepth)) : n.t === 'if' ? Math.max(0, ...(n.y || []).map(repDepth), ...(n.n || []).map(repDepth)) : 0);
  /** Wie viele Schleifen umschließen die Liste (o, b)? */
  function repAbove(prog, o) {
    let cur = o, k = 0;
    for (let g = 0; g < 30; g++) {
      if (cur === 'main' || cur === 'fn') return k;
      const f = E.find(prog, cur);
      if (!f) return k;
      if (f.node.t === 'rep') k++;
      cur = f.o;
    }
    return k;
  }
  /** Erlaubt die Stufe diese Verschachtelung? tools = Werkzeuge der Stufe (ohne tools: keine Prüfung). */
  E.nestOk = function (prog, o, node, tools) {
    if (!tools) return true;
    const max = tools.rep ? (tools.nest ? 2 : 1) : 0;
    return repAbove(prog, o) + repDepth(node) <= max;
  };
  E.add = function (prog, cur, node, limit, tools) {
    E.why = '';
    const list = E.list(prog, cur.o, cur.b);
    if (!list) { E.why = 'bad'; return null; }
    const add = C.cost({ main: [node] });
    if (E.count(prog) + add > (limit || C.MAX_CARDS)) { E.why = 'full'; return null; }
    if (node.t === 'call' && (cur.o === 'fn' || inFn(prog, cur.o))) { E.why = 'call'; return null; } // keine Aufrufe in der Funktion
    if (!E.nestOk(prog, cur.o, node, tools)) { E.why = 'nest'; return null; } // Wiederhole in Wiederhole nur in Stufen mit „nest“
    if (!node.id) node = Object.assign(node, E.withIds(node));
    const i = Math.max(0, Math.min(list.length, cur.i == null ? list.length : cur.i));
    list.splice(i, 0, node);
    if (node.t === 'rep') return { o: node.id, b: 'b', i: 0, node };
    if (node.t === 'if') return { o: node.id, b: 'y', i: 0, node };
    return { o: cur.o, b: cur.b, i: i + 1, node };
  };
  function inFn(prog, o) {
    if (o === 'fn') return true;
    if (o === 'main') return false;
    let cur = o;
    for (let g = 0; g < 20; g++) {
      const f = E.find(prog, cur);
      if (!f) return false;
      if (f.o === 'fn') return true;
      if (f.o === 'main') return false;
      cur = f.o;
    }
    return false;
  }
  E.inFn = inFn;
  /** Knoten entfernen (samt Inhalt). → Stelle, an der er stand, oder null. */
  E.remove = function (prog, id) {
    const f = E.find(prog, id);
    if (!f) return null;
    f.list.splice(f.i, 1);
    return { o: f.o, b: f.b, i: f.i };
  };
  /** Eine Stelle weiter (dir −1 früher, +1 später) in derselben Liste; an der Kante aus dem Block heraus (vor bzw. hinter den Block). → true, wenn verschoben. */
  E.shift = function (prog, id, dir) {
    const f = E.find(prog, id);
    if (!f) return false;
    const j = f.i + dir;
    if (j >= 0 && j < f.list.length) { const t = f.list[f.i]; f.list[f.i] = f.list[j]; f.list[j] = t; return true; }
    if (f.o === 'main' || f.o === 'fn') return false;
    const owner = E.find(prog, f.o);
    if (!owner) return false;
    f.list.splice(f.i, 1);
    owner.list.splice(dir < 0 ? owner.i : owner.i + 1, 0, f.node);
    return true;
  };
  /** Knoten an die Stelle cur verschieben (Ziehen). → true bei Erfolg; Verschieben in sich selbst und Aufruf-Karten in die Funktion sind ausgeschlossen. */
  const hasCall = (n) => n.t === 'call' || (n.t === 'rep' && n.b.some(hasCall)) || (n.t === 'if' && (n.y.some(hasCall) || n.n.some(hasCall)));
  E.moveTo = function (prog, id, cur, tools) {
    const f = E.find(prog, id);
    const dst = E.list(prog, cur.o, cur.b);
    if (!f || !dst) return false;
    if (inside(prog, id, cur.o)) return false;
    if (!E.nestOk(prog, cur.o, f.node, tools)) { E.why = 'nest'; return false; }
    if (hasCall(f.node) && inFn(prog, cur.o)) return false; // auch ein Block mit Aufruf darf nicht in die Funktion
    let i = cur.i == null ? dst.length : cur.i;
    if (dst === f.list && f.i < i) i--;
    if (dst === f.list && f.i === i) return false;
    f.list.splice(f.i, 1);
    dst.splice(Math.max(0, Math.min(dst.length, i)), 0, f.node);
    return true;
  };
  E.setN = function (prog, id, n) { const f = E.find(prog, id); if (!f || f.node.t !== 'rep') return false; f.node.n = Math.max(C.REP_MIN, Math.min(C.REP_MAX, n | 0)); return true; };
  /** Bedingung des Wenn-Knotens auf die nächste erlaubte weiterschalten. */
  E.nextCond = function (prog, id, conds) {
    const f = E.find(prog, id);
    if (!f || f.node.t !== 'if' || !conds.length) return false;
    const k = conds.indexOf(f.node.c);
    f.node.c = conds[(k + 1) % conds.length];
    return true;
  };
  /** Neuer Knoten aus der Karten-Art: 'F' 'L' 'R' 'J' 'rep' 'if:wall' 'call'. */
  E.make = function (kind) {
    if (kind === 'rep') return { t: 'rep', n: 2, b: [], id: E.newId() };
    if (kind.indexOf('if:') === 0) return { t: 'if', c: kind.slice(3), y: [], n: [], id: E.newId() };
    return { t: kind, id: E.newId() };
  };
  /** Das Programm als Text (ohne Kennungen), z. B. für Tests. */
  E.text = (prog) => C.fmt(prog);

  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  if (root && root.LT) { root.LT.k4 = root.LT.k4 || {}; root.LT.k4.code = C; }
})(typeof window !== 'undefined' ? window : globalThis);
