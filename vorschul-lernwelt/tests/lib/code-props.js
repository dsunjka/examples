/* ==========================================================================
   Code-Labor – Eigenschaftstests der Spiellogik (ohne Browser): Kampagne, Erzeuger (≥ 1000 Level je Stufe), Simulator gegen die unabhängige Umsetzung
   (tests/lib/code-brute.js), Optimum gegen vollständige Suche, Bearbeitungsmodell, Fortschritt, Zusammenführen (Gesetze).
   Aufruf: siehe tests/lint-code.js (Kommandozeile) und tests/suites/code.js (Prüfung in der Suite klasse4).
   ========================================================================== */
'use strict';
const path = require('path');
const R = path.resolve(__dirname, '../../js');
const C = require(R + '/games/klasse4/code-core.js');
require(R + '/games/klasse4/code-gen.js');
require(R + '/games/klasse4/code-levels.js');
const M = require(R + '/core/merge.js');
const B = require('./code-brute');

const res = (name, ok, reason) => ({ name, ok: !!ok, reason: ok ? '' : String(reason || '').slice(0, 400) });
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const STAGE_CNT = [5, 5, 5, 4, 5, 4, 4, 4];

/** Benutzt das Programm nur Werkzeuge der Stufe? → Text mit dem Verstoß oder ''. */
function toolViolation(prog, stage) {
  const st = C.stage(stage), t = st.tools;
  const bad = [];
  const walk = (l, depth, inFn) => (l || []).forEach((n) => {
    if (n.t === 'J' && !t.jump) bad.push('Sprung');
    else if (n.t === 'rep') { if (!t.rep) bad.push('Wiederhole'); if (depth >= 1 && !t.nest) bad.push('Schleife in Schleife'); if (depth >= 2) bad.push('Tiefe 3'); if (n.n < 2 || n.n > 9) bad.push('n=' + n.n); walk(n.b, depth + 1, inFn); }
    else if (n.t === 'if') { if (!t.if) bad.push('Wenn'); if (st.conds.indexOf(n.c) < 0) bad.push('Bedingung ' + n.c); walk(n.y, depth, inFn); walk(n.n, depth, inFn); }
    else if (n.t === 'call') { if (!t.fn || inFn) bad.push('Aufruf'); }
    else if (['F', 'L', 'R', 'J'].indexOf(n.t) < 0) bad.push('Knoten ' + n.t);
  });
  walk(prog.main, 0, false);
  if (prog.fn && prog.fn.length) { if (!t.fn) bad.push('Funktion'); walk(prog.fn, 0, true); }
  return bad.join(', ');
}
const popcount = (m) => { let n = 0; while (m) { n += m & 1; m >>>= 1; } return n; };

/* ======================= Kampagne ======================= */
function campaign() {
  const out = [];
  const add = (n, ok, why) => out.push(res('Kampagne: ' + n, ok, why));
  const camp = C.CAMPAIGN;
  add('36 Level in 8 Stufen (5, 5, 5, 4, 5, 4, 4, 4), Kennungen eindeutig und passend', camp.length === 36 && new Set(camp.map((l) => l.id)).size === 36
    && STAGE_CNT.every((n, i) => camp.filter((l) => l.stage === i + 1).length === n)
    && camp.every((l) => /^[1-8]-[1-9]$/.test(l.id) && l.id.split('-')[0] === String(l.stage)), camp.map((l) => l.id).join());
  const bad = { parse: [], win: [], brute: [], par: [], tools: [], size: [], concept: [], opt: [], text: [], dif: [], dup: [] };
  const seen = new Set();
  let checkedOpt = 0;
  camp.forEach((d, i) => {
    let L;
    try { L = C.parse(d); } catch (e) { bad.parse.push(d.id + ': ' + e.message); return; }
    const st = C.stage(d.stage);
    const sol = C.parseProg(d.sol);
    const r = C.run(L, sol);
    if (r.res !== 'win') bad.win.push(d.id + ' ' + r.res);
    const W = B.load(d.map);
    const b = B.run(W, sol);
    if (b.res !== 'win') bad.brute.push(d.id + ' ' + b.res);
    if (C.cost(sol) !== d.par || B.cost(sol) !== d.par) bad.par.push(`${d.id}: par ${d.par}, Lösung ${C.cost(sol)}/${B.cost(sol)}`);
    const v = toolViolation(sol, d.stage);
    if (v) bad.tools.push(d.id + ': ' + v);
    if (L.w > st.size[1] + 1 || L.h > st.size[1] + 2 || L.crystals.length > 6) bad.size.push(`${d.id}: ${L.w}×${L.h}, ${L.crystals.length} Kristalle`);
    if (d.stage === 2 && C.flat(L, { jump: false })) bad.concept.push(d.id + ': Stufe 2 ohne Sprung lösbar');
    if (d.stage === 3 && !(C.flat(L, st.tools).cost - d.par >= 1)) bad.concept.push(d.id + ': Schleife spart nichts');
    if (d.stage === 6 && !(L.nGate && L.nSw)) bad.concept.push(d.id + ': Stufe 6 ohne Tor und Schalter');
    if (L.nGate && B.run(W, sol).open !== true) bad.concept.push(d.id + ': Schalter wird nicht benutzt');
    if (!d.name || /[?Ã]/.test(d.name + (d.tut || '')) || (d.tut && !/[.!]$/.test(d.tut))) bad.text.push(d.id);
    if (i && camp[i - 1].stage === d.stage && camp[i - 1].dif > d.dif) bad.dif.push(d.id);
    if (d.dif < 1 || d.dif > 8) bad.dif.push(d.id + ' dif ' + d.dif);
    const key = d.map.join('').replace(/\s/g, '');
    if (seen.has(key)) bad.dup.push(d.id); seen.add(key);
    // Optimum: ohne Schleifen/Wenn (Stufe 1–2) vollständig, sonst bei kleinen Werten (par ≤ 5) gegen die vollständige Suche
    if (st.tools.fn && !st.tools.rep && !st.tools.if) {
      // Welt 7 (nur Funktion): keine Funktion mit bis zu 6 Karten und 4 Elementen unterbietet par (und ohne Funktion ist es nie billiger als die gerade Folge)
      const sf = C.solveFn(L, { tools: st.tools, conds: st.conds, fnMax: 6, maxItem: 4, bound: d.par });
      if (sf) bad.opt.push(`${d.id}: Funktion mit ${sf.cost} < par ${d.par}: ${C.fmt(sf.prog)}`);
      checkedOpt++;
    } else if (!st.tools.rep && !st.tools.if) {
      const f = C.flat(L, st.tools);
      const cheap = d.par <= 10 ? B.cheaper(W, st.tools, st.conds, d.par) : null;
      if (f.cost !== d.par || cheap) bad.opt.push(`${d.id}: flat ${f.cost}, par ${d.par}, billiger ${cheap ? B.cost({ main: cheap }) : '–'}`);
      checkedOpt++;
    } else if (d.par <= 5 && !st.tools.fn) {
      const cheap = B.cheaper(W, st.tools, st.conds, d.par);
      if (cheap) bad.opt.push(`${d.id}: billigeres Programm ${JSON.stringify(cheap)}`);
      checkedOpt++;
    } else if (!st.tools.fn) {
      // größere Werte: der Löser (maxItem 4) findet nichts Kleineres
      const s4 = C.solve(L, { tools: st.tools, conds: st.conds, maxItem: d.stage === 3 ? 6 : 5 });
      if (s4 && s4.cost < d.par) bad.opt.push(`${d.id}: Löser findet ${s4.cost} < ${d.par}`);
      checkedOpt++;
    }
  });
  add('alle Karten lesbar (2 Zeichen je Feld, Start, Ziel, höchstens 6 Kristalle, Tor nur mit Schalter)', !bad.parse.length, bad.parse.join('; '));
  add('Lösung gewinnt im Spiel-Simulator UND in der unabhängigen Umsetzung', !bad.win.length && !bad.brute.length, bad.win.concat(bad.brute).join('; '));
  add('par = Kartenzahl der Lösung (zwei unabhängige Zählungen)', !bad.par.length, bad.par.join('; '));
  add('Lösungen benutzen nur die Werkzeuge ihrer Stufe', !bad.tools.length, bad.tools.join('; '));
  add('Größe passt zur Stufe', !bad.size.length, bad.size.join('; '));
  add('Konzept der Stufe wird gebraucht (Stufe 2 Sprung, Stufe 3 Schleife spart, Stufe 6 Schalter und Tor)', !bad.concept.length, bad.concept.join('; '));
  add(`Optimum: Stufe 1–2 exakt (Breitensuche = vollständige Suche), par ≤ 5 gegen vollständige Suche, sonst Löser mit Bausteinen bis 5 Karten (${checkedOpt} Level vollständig geprüft)`, !bad.opt.length && checkedOpt >= 12, bad.opt.join('; ') + ' geprüft ' + checkedOpt);
  add('Texte: Namen, Einführungen mit Satzzeichen, keine kaputten Zeichen', !bad.text.length, bad.text.join(','));
  add('Schwierigkeit 1–8, in einer Stufe nie fallend; keine doppelten Karten', !bad.dif.length && !bad.dup.length, bad.dif.concat(bad.dup).join('; '));
  add('Einführungen: erstes Level jeder Stufe und die ersten Level erklären das Neue', [1, 2, 3, 4, 5, 6, 7, 8].every((s) => camp.find((l) => l.stage === s && l.tut)) && !!camp[0].tut && !!camp[1].tut, '');
  add('Sterne: ≤ par drei, ≤ par+2 zwei, sonst eins', [1, 2, 3, 5, 9].every((p) => C.stars(p, p) === 3 && C.stars(p + 1, p) === 2 && C.stars(p + 2, p) === 2 && C.stars(p + 3, p) === 1 && C.stars(p - 1, p) === 3), '');
  return out;
}

/* ======================= Erzeuger ======================= */
function generated(stage, N) {
  const out = [];
  const add = (n, ok, why) => out.push(res(`Stufe ${stage}: ${n}`, ok, why));
  const st = C.stage(stage);
  const bad = { win: [], brute: [], par: [], tools: [], det: [], size: [], gate: [], conc: [], opt: [], parse: [] };
  let deepN = 0, deepBetter = 0, deepGap = 0, fallbacks = 0, retried = 0, optChecked = 0, optSkipped = 0, ms = 0, maxMs = 0;
  const parBy = {};
  for (let i = 0; i < N; i++) {
    const dif = 1 + (i % 8), seed = 7 + i * 13;
    // Rechenzeit, nicht Wanduhr: Auf einem vollen Rechner zählt sonst das Warten auf den Prozessor mit. Wer nahe an die Grenze kommt, wird noch einmal gemessen
    let e;
    const mess = () => { const c = process.cpuUsage(); e = C.generate({ stage, dif, seed }); const d = process.cpuUsage(c); return Math.round((d.user + d.system) / 1000); };
    let dt = mess(); if (dt > 1500) dt = Math.min(dt, mess());
    ms += dt; maxMs = Math.max(maxMs, dt);
    if (e.fallback) fallbacks++;
    if (e.dif !== dif) retried++;
    const id = `${stage}/${dif}/${seed}`;
    let L;
    try { L = C.parse({ id: 'x', stage, map: e.map }); } catch (x) { bad.parse.push(id + ': ' + x.message); continue; }
    if (L.w > st.size[1] + 1 || L.h > st.size[1] + 1 || L.crystals.length > 6) bad.size.push(`${id}: ${L.w}×${L.h}`);
    const r = C.run(L, e.sol);
    if (r.res !== 'win') bad.win.push(id + ' ' + r.res);
    const W = B.load(e.map);
    const b = B.run(W, e.sol);
    if (b.res !== 'win') bad.brute.push(id + ' ' + b.res);
    if (e.par !== C.cost(e.sol) || e.par !== B.cost(e.sol)) bad.par.push(`${id}: par ${e.par} kosten ${C.cost(e.sol)}`);
    const v = toolViolation(e.sol, stage);
    if (v) bad.tools.push(id + ': ' + v);
    if (L.nGate && !b.open) bad.gate.push(id);
    if (stage === 6 && !L.nGate) bad.gate.push(id + ' kein Tor');
    if (stage === 2 && C.flat(L, { jump: false })) bad.conc.push(id + ' ohne Sprung lösbar');
    if (i % 9 === 0) { const e2 = C.generate({ stage, dif, seed }); if (JSON.stringify([e.map, e.par, C.fmt(e.sol), e.id]) !== JSON.stringify([e2.map, e2.par, C.fmt(e2.sol), e2.id])) bad.det.push(id); }
    (parBy[e.dif] = parBy[e.dif] || []).push(e.par);
    // Optimum gegen vollständige Suche (nur kleine Werte): bei flachen Stufen jedes Level, sonst die ersten 25 mit par ≤ 5
    if (!st.tools.rep && !st.tools.if) {
      if (i % 4 === 0 && e.par <= 9) { const cheap = B.cheaper(W, st.tools, st.conds, e.par); if (cheap) bad.opt.push(`${id}: ${B.cost({ main: cheap })} < ${e.par}`); optChecked++; }
    } else if (!st.tools.fn && e.par <= 5 && optChecked < 25) {
      const cheap = B.cheaper(W, st.tools, st.conds, e.par);
      if (cheap) bad.opt.push(`${id}: ${B.cost({ main: cheap })} < ${e.par}`);
      optChecked++;
    } else optSkipped++;
    // Messung: wie oft ist par nur eine obere Schranke? (tieferer Löser, Bausteine bis 4 Karten, an 40 Stichproben)
    if (st.tools.rep && !st.tools.fn && i % 25 === 0) {
      const s4 = C.solve(L, { tools: st.tools, conds: st.conds, maxItem: 4 });
      deepN++;
      if (s4 && s4.cost < e.par) { deepBetter++; deepGap = Math.max(deepGap, e.par - s4.cost); }
    }
  }
  add(`${N} Level erzeugt: alle lesbar, Größe passt`, !bad.parse.length && !bad.size.length, bad.parse.concat(bad.size).slice(0, 4).join('; '));
  add(`${N} Level lösbar (Spiel-Simulator UND unabhängige Umsetzung stimmen überein)`, !bad.win.length && !bad.brute.length, bad.win.concat(bad.brute).slice(0, 4).join('; '));
  add('par = Kartenzahl der mitgelieferten Lösung (zwei Zählungen); Lösung nutzt nur Werkzeuge der Stufe', !bad.par.length && !bad.tools.length, bad.par.concat(bad.tools).slice(0, 4).join('; '));
  add('deterministisch: gleicher Startwert, gleiches Level (jedes neunte doppelt erzeugt)', !bad.det.length, bad.det.join('; '));
  add('Tor nur mit Schalter benutzt (Stufe 6 immer mit Tor); Stufe 2 braucht den Sprung', !bad.gate.length && !bad.conc.length, bad.gate.concat(bad.conc).slice(0, 4).join('; '));
  add(`Optimum gegen vollständige Suche (${optChecked} Level mit kleinem par; ohne Funktion): nichts Billigeres`, (st.tools.fn && !st.tools.rep ? true : !bad.opt.length && optChecked >= (st.tools.fn || stage >= 6 ? 0 : 10)), bad.opt.join('; ') + ' geprüft ' + optChecked);
  if (deepN) add(`Messung (keine Fehlerprüfung): bei ${deepBetter} von ${deepN} Stichproben findet ein tieferer Löser etwas Billigeres als par (größter Abstand ${deepGap} Karten) – par ist dort nur eine obere Schranke`, deepGap <= 5 && deepBetter <= deepN * 0.7, `${deepBetter}/${deepN} gap ${deepGap}`);
  const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
  const m1 = mean(parBy[1] || []), m8 = mean(parBy[8] || parBy[6] || []);
  add(`Schwierigkeit steigt: mittleres par bei dif 1 = ${m1.toFixed(1)}, bei dif 8 = ${m8.toFixed(1)}`, stage === 5 || stage === 8 || m8 > m1 + 0.8, `${m1} ${m8}`);
  add(`Notlösung höchstens 0,5 % (${fallbacks} von ${N}), mittlere Zeit ${(ms / N).toFixed(1)} ms, höchstens ${maxMs} ms`, fallbacks <= Math.ceil(N * 0.005) && maxMs < 2500, `fallbacks ${fallbacks} max ${maxMs}`);
  out.info = { retried, optSkipped };
  return out;
}

/* ======================= Simulator gegen unabhängige Umsetzung ======================= */
/** Lösung leicht verändern: Karte tauschen, löschen, einfügen, Zahl ändern, Bedingung wechseln. */
function mutate(rnd, sol, st) {
  const prog = JSON.parse(JSON.stringify(sol));
  const lists = [];
  const walk = (l) => { lists.push(l); l.forEach((n) => { if (n.t === 'rep') walk(n.b); if (n.t === 'if') { walk(n.y); walk(n.n); } }); };
  walk(prog.main); if (prog.fn) walk(prog.fn);
  const prims = ['F', 'L', 'R'].concat(st.tools.jump ? ['J'] : []);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const k = 1 + Math.floor(rnd() * 2);
  for (let m = 0; m < k; m++) {
    const l = pick(lists), i = Math.floor(rnd() * (l.length + 1)), r = rnd();
    if (r < 0.3 && l.length) l.splice(Math.min(i, l.length - 1), 1);
    else if (r < 0.55) l.splice(i, 0, { t: pick(prims) });
    else if (r < 0.75 && l.length) { const n = l[Math.min(i, l.length - 1)]; if (n.t === 'rep') n.n = Math.max(2, Math.min(9, n.n + (rnd() < 0.5 ? -1 : 1))); else if (n.t === 'if') n.c = pick(st.conds); else n.t = pick(prims); }
    else if (l.length > 1) { const a = Math.min(i, l.length - 1), b = (a + 1) % l.length; const t = l[a]; l[a] = l[b]; l[b] = t; }
  }
  return prog;
}
function simulator(stage, perLevel) {
  const out = [];
  const st = C.stage(stage);
  const rnd = rng(900 + stage);
  const bad = [];
  let n = 0, wins = 0, ends = 0, bumps = 0, falls = 0, limits = 0;
  const levels = [];
  C.CAMPAIGN.filter((d) => d.stage === stage).forEach((d) => levels.push({ map: d.map, id: d.id, sol: C.parseProg(d.sol) }));
  for (let i = 0; i < 40; i++) { const e = C.generate({ stage, dif: 1 + (i % 8), seed: 5000 + i }); levels.push({ map: e.map, id: e.id, sol: e.sol }); }
  levels.forEach((lv) => {
    const L = C.parse({ id: 'x', stage, map: lv.map });
    const W = B.load(lv.map);
    for (let k = 0; k < perLevel; k++) {
      // die Hälfte: Zufallsprogramm, die andere Hälfte: die Lösung des Levels leicht verändert (so kommt es oft knapp ans Ziel, Tor und Kristalle)
      const prog = k % 2 === 0 || !lv.sol ? B.randomProgram(rnd, st.tools, st.conds, 14) : mutate(rnd, lv.sol, st);
      const a = C.run(L, C.edit.progWithIds(prog));
      const b = B.run(W, prog);
      n++;
      if (a.res === 'win') wins++; else if (a.res === 'end') ends++; else if (a.res === 'bump') bumps++; else if (a.res === 'fall') falls++; else limits++;
      const got = popcount(a.s.m);
      if (a.res !== b.res || a.s.x !== b.x || a.s.y !== b.y || a.s.d !== b.d || got !== b.got || (a.s.o === 1) !== b.open || a.n !== b.n) {
        bad.push(`${lv.id} ${C.fmt(prog)}: Spiel ${a.res} (${a.s.x},${a.s.y},${a.s.d}) ${got}/${a.s.o} n${a.n} – unabhängig ${b.res} (${b.x},${b.y},${b.d}) ${b.got}/${b.open} n${b.n}`);
        if (bad.length > 3) return;
      }
      const a2 = C.run(L, C.edit.progWithIds(prog));
      if (JSON.stringify(a2.s) !== JSON.stringify(a.s) || a2.res !== a.res || a2.steps.length !== a.steps.length) bad.push(lv.id + ': nicht deterministisch');
    }
  });
  out.push(res(`Stufe ${stage}: Simulator stimmt mit der unabhängigen Umsetzung überein (${n} Zufalls- und veränderte Lösungsprogramme: ${wins} gewonnen, ${ends} zu Ende, ${bumps} Aua, ${falls} Wasser, ${limits} Grenze) und ist deterministisch`, !bad.length && n > 0, bad.slice(0, 3).join(' | ')));
  out.push(res(`Stufe ${stage}: Zufalls- und veränderte Lösungsprogramme treffen alle Ausgänge (Gewinn, Ende, Aua, Wasser)`, wins >= 20 && ends > 0 && bumps > 0 && (stage === 1 || falls > 0), `${wins}/${ends}/${bumps}/${falls}`));
  return out;
}

/* ======================= Bearbeitungsmodell ======================= */
function editModel() {
  const out = [];
  const E = C.edit;
  const rnd = rng(42);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const bad = [];
  const all = [];
  (function walk() {})();
  let ops = 0;
  for (const stage of [1, 3, 5, 7, 8]) {
    const st = C.stage(stage);
    const prog = E.empty();
    const kinds = ['F', 'L', 'R'].concat(st.tools.jump ? ['J'] : [], st.tools.rep ? ['rep'] : [], st.tools.if ? st.conds.map((c) => 'if:' + c) : [], st.tools.fn ? ['call'] : []);
    for (let i = 0; i < 1500; i++) {
      const ids = [];
      const collect = (l) => l.forEach((n) => { ids.push(n.id); if (n.t === 'rep') collect(n.b); if (n.t === 'if') { collect(n.y); collect(n.n); } });
      collect(prog.main); collect(prog.fn);
      const k = rnd();
      ops++;
      if (k < 0.45 || !ids.length) {
        const targets = [{ o: 'main', b: null }, { o: 'fn', b: null }].concat(ids.map((id) => { const f = E.find(prog, id); return f.node.t === 'rep' ? { o: id, b: 'b' } : f.node.t === 'if' ? { o: id, b: pick(['y', 'n']) } : null; }).filter(Boolean));
        const t = pick(targets);
        const l = E.list(prog, t.o, t.b);
        E.add(prog, { o: t.o, b: t.b, i: Math.floor(rnd() * (l.length + 1)) }, E.make(pick(kinds)));
      } else if (k < 0.6) E.remove(prog, pick(ids));
      else if (k < 0.75) E.shift(prog, pick(ids), rnd() < 0.5 ? -1 : 1);
      else if (k < 0.9) {
        const id = pick(ids), tid = pick(ids.concat(['main', 'fn']));
        const f = E.find(prog, tid);
        const b = tid === 'main' || tid === 'fn' ? null : f && f.node.t === 'rep' ? 'b' : 'y';
        const l = E.list(prog, tid, b);
        if (l) E.moveTo(prog, id, { o: tid, b, i: Math.floor(rnd() * (l.length + 1)) });
      } else if (k < 0.95) E.setN(prog, pick(ids), Math.floor(rnd() * 14) - 2);
      else E.nextCond(prog, pick(ids), st.conds);
      // Invarianten
      const seen = new Set();
      let dup = false, over = false, callInFn = false;
      const chk = (l, inFn, depth) => l.forEach((n) => {
        if (seen.has(n.id)) dup = true; seen.add(n.id);
        if (n.t === 'call' && inFn) callInFn = true;
        if (n.t === 'rep') { if (!(n.n >= 2 && n.n <= 9)) over = true; chk(n.b, inFn, depth + 1); }
        if (n.t === 'if') { chk(n.y, inFn, depth + 1); chk(n.n, inFn, depth + 1); }
      });
      chk(prog.main, false, 0); chk(prog.fn, true, 0);
      let cyc = false;
      try { JSON.stringify(prog); } catch (e) { cyc = true; }
      if (dup || over || callInFn || cyc || C.cost(prog) > C.MAX_CARDS) { bad.push(`Stufe ${stage} Schritt ${i}: ${dup ? 'doppelte Kennung ' : ''}${over ? 'n außerhalb 2..9 ' : ''}${callInFn ? 'Aufruf in Funktion ' : ''}${cyc ? 'Kreis ' : ''}${C.cost(prog) > C.MAX_CARDS ? 'zu viele Karten' : ''}`); break; }
    }
  }
  out.push(res(`Bearbeitungsmodell: ${ops} Zufallsänderungen (Einfügen, Entfernen, Früher/Später, Ziehen, Anzahl, Bedingung) – Kennungen eindeutig, n in 2..9, kein Aufruf in der Funktion, höchstens ${C.MAX_CARDS} Karten, kein Kreis`, !bad.length, bad[0]));
  // gezielte Fälle
  {
    const p = E.empty();
    let cur = E.add(p, { o: 'main', b: null, i: 0 }, E.make('rep'));
    cur = E.add(p, { o: cur.o, b: cur.b, i: 0 }, E.make('F'));
    const rep = p.main[0];
    const okSelf = E.moveTo(p, rep.id, { o: rep.id, b: 'b', i: 0 }) === false;
    const q = E.empty();
    q.main.push(E.make('F'));
    const call = E.make('call');
    const addedInFn = E.add(q, { o: 'fn', b: null, i: 0 }, call);
    const full = E.empty();
    let added = 0;
    for (let i = 0; i < 40; i++) if (E.add(full, { o: 'main', b: null, i: full.main.length }, E.make('F'))) added++;
    const mv = E.empty();
    ['F', 'L', 'R'].forEach((k) => E.add(mv, { o: 'main', b: null, i: mv.main.length }, E.make(k)));
    const firstId = mv.main[0].id;
    E.shift(mv, firstId, 1);
    const afterShift = C.fmt(mv);
    E.moveTo(mv, firstId, { o: 'main', b: null, i: 3 });
    const afterMove = C.fmt(mv);
    out.push(res('Bearbeiten: nicht in sich selbst verschieben, kein Aufruf in die Funktion, bei 30 Karten ist Schluss, Früher/Später und Ziehen verschieben genau', okSelf && addedInFn === null && added === C.MAX_CARDS && afterShift === 'L F R' && afterMove === 'L R F', JSON.stringify({ okSelf, addedInFn, added, afterShift, afterMove })));
  }
  return out;
}

/* ======================= Fortschritt und adaptive Auswahl ======================= */
function progress() {
  const out = [];
  const bad = [];
  const rnd = rng(77);
  const n = C.CAMPAIGN.length;
  // zufällige Spielverläufe
  for (let run = 0; run < 30; run++) {
    const k4 = { v: 1, skills: {} };
    const code = C.codeOf(k4, true);
    let prevTotal = 0, prevHi = 0, prevSkins = 1, lvs = { 'code-seq': 1, 'code-loop': 1, 'code-if': 1, 'code-func': 1 };
    let practice = 0;
    for (let step = 0; step < 90; step++) {
      const s = C.suggest(code, (k) => lvs[k], { practiceRun: practice, rnd });
      if (s.kind === 'campaign') {
        if (s.index < 0 || s.index >= n) { bad.push('Index ' + s.index); break; }
        if (s.skipped) { if (!(s.unlock > C.firstOpen(code)) || s.unlock - C.firstOpen(code) > 3) bad.push('Sprung zu weit ' + s.unlock); code.hi = Math.max(code.hi, s.unlock); }
        if (!C.isUnlocked(code, s.index)) { bad.push(`gesperrtes Level vorgeschlagen (${s.index}, frei bis ${C.unlockedTo(code)})`); break; }
        practice = 0;
        const stars = 1 + Math.floor(rnd() * 3);
        const good = rnd() < 0.7;
        const lvKey = C.skillOf(C.CAMPAIGN[s.index].stage);
        if (good) lvs[lvKey] = Math.min(8, lvs[lvKey] + (rnd() < 0.4 ? 1 : 0)); else lvs[lvKey] = Math.max(1, lvs[lvKey] - (rnd() < 0.4 ? 1 : 0));
        C.record(code, { index: s.index, stars, good, lv: lvs[lvKey] });
      } else {
        if (s.kind === 'practice') { practice++; if (practice > 2) bad.push('mehr als 2 Übungslevel hintereinander'); }
        const e = C.generate({ stage: s.stage, dif: s.dif, seed: s.seed });
        if (C.run(e.L, e.sol).res !== 'win') bad.push('Übungslevel nicht lösbar');
        if (s.kind === 'endless' && C.firstOpen(code) < n) bad.push('endlos vor Ende der Kampagne');
        C.record(code, { gen: true });
        if (s.kind === 'endless') practice = 0;
      }
      const total = C.starsTotal(code);
      if (total < prevTotal || code.hi < prevHi || code.skins.length < prevSkins) { bad.push('Fortschritt ging zurück'); break; }
      prevTotal = total; prevHi = code.hi; prevSkins = code.skins.length;
      if (!code.skins.includes('bot')) bad.push('Standardroboter fehlt');
      if (!C.skinsEarned(code).every((id) => code.skins.includes(id))) bad.push('verdienter Roboter fehlt');
    }
  }
  out.push(res('Fortschritt: 30 Zufallsverläufe à 90 Schritte – nie ein gesperrtes Level vorgeschlagen, Sterne/Freigabe/Roboter wachsen nur, höchstens 2 Übungslevel in Folge, Sprünge höchstens 3 weit', !bad.length, bad.slice(0, 3).join('; ')));
  // Kurzer Weg (C.nextLevel): nach drei Sternen in 1-3 über 2-1 und 2-2 zur ersten Schleife
  {
    const walk = (o) => { // spielt nach Vorschlag; o.stars(id) Sterne, o.weak(id) mühsam gelöst; o.st: Ausgangsstand, o.n Schritte; → gespielte Kennungen
      const code = C.codeOf({ v: 1, skills: {} }, true), seq = [], streak = {}, bad2 = [];
      Object.assign(code.st, o.st || {}); code.hi = o.hi || 0;
      let pr = 0;
      const lv = () => (Object.keys(code.st).length < 5 ? 2 : 4); // Können wie bei einem Kind, das ohne Fehler durchspielt: nach Welt 1 etwa Stufe 4
      for (let step = 0; step < o.n; step++) {
        const before = JSON.stringify(code.st), hi = code.hi;
        const s = C.nextLevel(code, lv, { practiceRun: pr, rnd, schwach: (k) => streak[k] < 0 });
        if (JSON.stringify(code.st) !== before || code.hi !== hi) bad2.push('Vorschlag verändert den Spielstand');
        if (s.kind !== 'campaign') { seq.push('übung'); pr++; if (s.kind === 'endless') break; continue; }
        pr = 0;
        const d = C.CAMPAIGN[s.index], k = C.skillOf(d.stage), w = !!(o.weak && o.weak(d.id));
        if (s.unlock) code.hi = Math.max(code.hi, s.unlock);
        if (!C.isUnlocked(code, s.index)) bad2.push('gesperrt vorgeschlagen: ' + d.id);
        streak[k] = w ? -1 : 1;
        C.record(code, { index: s.index, stars: o.stars ? o.stars(d.id) : 3, good: !w, lv: lv() });
        seq.push(d.id);
      }
      if (bad2.length) seq.push(...bad2);
      return { seq: seq.join(' '), code };
    };
    const strong = walk({ n: 7 });
    const slow = walk({ n: 6, stars: (id) => (id === '1-3' ? 2 : 3) });
    const hard = walk({ n: 6, weak: (id) => id === '1-3' });
    const mid = walk({ n: 7, stars: (id) => (id === '2-2' ? 1 : 3) });
    const old = walk({ n: 2, st: { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 3 }, hi: 4 });
    const open45 = [3, 4, 7, 8, 9].every((i) => C.isUnlocked(strong.code, i) && !C.starsOf(strong.code, i));
    const all = walk({ n: 110 });
    const want = { strong: '1-1 1-2 1-3 2-1 2-2 3-1', slow: '1-1 1-2 1-3 1-4 1-5 2-1', hard: '1-1 1-2 1-3 1-4 2-1 2-2', mid: '1-1 1-2 1-3 2-1 2-2 2-3 2-4', old: '2-1 2-2' };
    const okAll = !/1-4|1-5|2-[345]/.test(all.seq) && /8-4/.test(all.seq) && all.seq.endsWith('übung') && !/gesperrt|verändert/.test(all.seq);
    out.push(res('Code-Labor kurzer Weg: drei Sterne in 1-3 → 2-1, 2-2, dann 3-1 (ohne Übungslevel davor); mit zwei Sternen in 1-3 oder einem Stern in 2-2 gilt der gewohnte Weg, nach mühsamem Lösen kommt erst 1-4; ausgelassene Level bleiben frei, ohne geschenkte Sterne, und werden später nicht aufgezwungen',
      strong.seq.startsWith(want.strong) && slow.seq === want.slow && hard.seq === want.hard && mid.seq === want.mid && old.seq === want.old && open45 && okAll,
      JSON.stringify({ strong: strong.seq, slow: slow.seq, hard: hard.seq, mid: mid.seq, old: old.seq, open45, all: all.seq })));
  }
  // Adaption an Fällen
  {
    const k4 = { v: 1, skills: {} }; const code = C.codeOf(k4, true);
    code.st['1-1'] = 3; code.st['1-2'] = 3; code.st['1-3'] = 2; code.st['1-4'] = 2; code.st['1-5'] = 2; // Welt 1 fertig
    const sPrac = C.suggest(code, () => 1, { practiceRun: 0 }); // Stufe 4 verlangt Können 4+, hier 1
    const sSkip = C.suggest(code, () => 8, { practiceRun: 0 });
    const sNorm = C.suggest(code, (k) => 4, { practiceRun: 0 });
    const sPracCap = C.suggest(code, () => 1, { practiceRun: 2 });
    out.push(res('Adaptiv: schwach → Übungslevel derselben Welt, stark → Sprung nach vorn, passend → erstes offenes Level, nach 2 Übungslevel wieder Kampagne',
      sPrac.kind === 'practice' && sPrac.stage === 2 && sPrac.dif <= 2 && sSkip.kind === 'campaign' && sSkip.skipped && sSkip.index > 5 && sNorm.kind === 'campaign' && sNorm.index === 5 && !sNorm.skipped && sPracCap.kind === 'campaign' && sPracCap.index === 5,
      JSON.stringify({ sPrac, sSkip, sNorm, sPracCap })));
    for (let i = 0; i < n; i++) code.st[C.CAMPAIGN[i].id] = 1;
    const sEnd = C.suggest(code, (k) => ({ 'code-seq': 5, 'code-loop': 2, 'code-if': 6, 'code-func': 7 }[k]), {});
    out.push(res('Adaptiv: Kampagne geschafft → endlose Level für die schwächste Fertigkeit', sEnd.kind === 'endless' && C.stage(sEnd.stage).skill === 'code-loop' && sEnd.dif === 2, JSON.stringify(sEnd)));
  }
  // Roboter
  {
    const k4 = { v: 1, skills: {} }; const code = C.codeOf(k4, true);
    const sk = C.SKINS.map((s) => s.need);
    const sorted = sk.every((v, i) => !i || v > sk[i - 1]) && sk[0] === 0 && C.SKINS.length >= 4 && C.SKINS.length <= 8 && new Set(C.SKINS.map((s) => s.id)).size === C.SKINS.length;
    const g = JSON.stringify(C.skinsEarned({ st: { a: 3, b: 3 }, g: 0 })) === JSON.stringify(['bot', 'mint']) && JSON.stringify(C.skinsEarned({ st: {}, g: 4 })) === JSON.stringify(['bot']) && C.starsTotal({ st: { a: 3 }, g: 5 }) === 5;
    code.st['1-1'] = 3; code.st['1-2'] = 3; C.record(code, { index: 1, stars: 3, good: true, lv: 1 });
    const chose = C.chooseSkin(code, 'mint', 1000) && C.selSkin(code) === 'mint' && !C.chooseSkin(code, 'gold', 1000);
    out.push(res('Roboter: 4–8 Stück, Sterne-Schwellen steigen, Sterne zählen (Level + ein Stern je 2 Übungslevel), Auswahl nur freigeschaltete', sorted && g && chose, JSON.stringify({ sorted, g, chose, skins: code.skins })));
  }
  return out;
}

/* ======================= Zusammenführen (profile.k4.code) ======================= */
function mergeLaws() {
  const out = [];
  const rnd = rng(2024);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const ids = C.CAMPAIGN.map((l) => l.id);
  const skinIds = C.SKINS.map((s) => s.id);
  const state = () => {
    const k4 = { v: 1, skills: {} };
    if (rnd() < 0.9) {
      const code = { v: 1, st: {}, hi: Math.floor(rnd() * 12), g: Math.floor(rnd() * 9), skins: ['bot'] };
      const nSt = Math.floor(rnd() * 9);
      for (let i = 0; i < nSt; i++) code.st[pick(ids)] = 1 + Math.floor(rnd() * 3);
      skinIds.forEach((s) => { if (rnd() < 0.3 && !code.skins.includes(s)) code.skins.push(s); });
      if (rnd() < 0.6) code.sel = Math.floor(rnd() * 1e9).toString(36).padStart(8, '0') + pick(code.skins);
      k4.code = code;
    }
    if (rnd() < 0.5) k4.skills['code-seq'] = { lv: 1 + Math.floor(rnd() * 8), n: Math.floor(rnd() * 30), ok: Math.floor(rnd() * 20), streak: Math.floor(rnd() * 5) - 2, t: Math.floor(rnd() * 1e6) };
    return k4;
  };
  // Menge: Reihenfolge in Listen und Schlüsseln spielt keine Rolle
  const canon = (x) => JSON.stringify(x, (k, v) => (Array.isArray(v) ? v.slice().sort() : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, key) => { o[key] = v[key]; return o; }, {}) : v));
  const bad = { idem: 0, comm: 0, assoc: 0, lossy: 0, covers: 0 };
  const first = {};
  const N = 300;
  for (let i = 0; i < N; i++) {
    const a = state(), b = state(), c = state();
    const ab = M.k4(a, b), ba = M.k4(b, a);
    if (canon(M.k4(ab, ab)) !== canon(ab) || canon(M.k4(a, a)) !== canon(a)) { bad.idem++; first.idem = first.idem || canon([a, b]); }
    if (canon(ab) !== canon(ba)) { bad.comm++; first.comm = first.comm || canon([a, b]); }
    if (canon(M.k4(M.k4(a, b), c)) !== canon(M.k4(a, M.k4(b, c)))) { bad.assoc++; first.assoc = first.assoc || canon([a, b, c]); }
    const abc = M.k4(ab, c);
    [a, b, c].forEach((s) => { if (s.code && !M.codeCovers(abc.code, s.code)) { bad.lossy++; first.lossy = first.lossy || canon([s, abc]); } });
    // Merge kann die Seite nicht kleiner machen: Sterne, hi, g, Roboter
    [a, b].forEach((s) => {
      if (!s.code) return;
      const m = ab.code;
      const stOk = Object.keys(s.code.st).every((id) => m.st[id] >= s.code.st[id]);
      const skOk = s.code.skins.every((x) => m.skins.includes(x));
      if (!stOk || m.hi < s.code.hi || m.g < s.code.g || !skOk) { bad.covers++; first.covers = first.covers || canon([s, m]); }
    });
  }
  out.push(res(`Zusammenführen profile.k4.code (${N} Zufallsstände): idempotent`, !bad.idem, first.idem));
  out.push(res(`Zusammenführen profile.k4.code (${N} Zufallsstände): vertauschbar`, !bad.comm, first.comm));
  out.push(res(`Zusammenführen profile.k4.code (${N} Zufallsstände): assoziativ`, !bad.assoc, first.assoc));
  out.push(res(`Zusammenführen profile.k4.code (${N} Zufallsstände): nie verlustbehaftet (Sterne je Level Maximum, hi und g Maximum, Roboter Vereinigung, spätere Wahl gewinnt; codeCovers)`, !bad.lossy && !bad.covers, first.lossy || first.covers));
  // Wahl: die spätere gewinnt
  {
    const a = { v: 1, skills: {}, code: { v: 1, st: {}, hi: 0, g: 0, skins: ['bot', 'mint'], sel: '00000010mint' } };
    const b = { v: 1, skills: {}, code: { v: 1, st: {}, hi: 0, g: 0, skins: ['bot', 'sun'], sel: '00000020sun' } };
    out.push(res('Zusammenführen: die spätere Roboter-Wahl gewinnt auf beiden Seiten', M.k4(a, b).code.sel === '00000020sun' && M.k4(b, a).code.sel === '00000020sun' && M.k4(a, b).code.skins.length === 3, canon(M.k4(a, b).code)));
  }
  return out;
}

module.exports = { campaign, generated, simulator, editModel, progress, mergeLaws, C, B, res };
