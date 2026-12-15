/* ==========================================================================
   Fahrrad-Profi: der Vorfahrts-Löser (Heimat- und Sachunterricht 3/4, Verkehrserziehung).
   Er rechnet für eine Kreuzungsszene aus, wer wem die Vorfahrt lassen muss, und ist UNABHÄNGIG vom Erzeuger in rad-tasks.js: der Erzeuger würfelt nur
   Straßen, Schilder, Fahrzeuge und Richtungen, die Antwort kommt immer von hier. Eine Szene, die dieser Löser nicht eindeutig lösen kann, wird verworfen.
   (tests/lib/rad-props.js rechnet zusätzlich mit einer eigenen, tabellenbasierten Regelprüfung nach und vergleicht.)

   Modell (Rechtsverkehr), Kreuzungsfläche [-1, 1] × [-1, 1], y zeigt nach oben (Norden):
     Arme: 0 = Süd (S), 1 = West (W), 2 = Nord (N), 3 = Ost (E)  (im Uhrzeigersinn). Jeder Arm hat eine Einfahrspur rechts von der Mitte und eine Ausfahrspur links davon.
     Geradeaus aus Süd: (0,5 | -1) → (0,5 | 1); Rechtsabbiegen: Viertelkreis um (1 | -1) mit Radius 0,5 nach (1 | -0,5); Linksabbiegen: Viertelkreis um (-1 | -1)
     mit Radius 1,5 nach (-1 | 0,5). Die Wege der anderen Arme sind um 90° Vielfache im Uhrzeigersinn gedreht.
     Zwei Fahrzeuge „kreuzen sich“, wenn ihre Wege weniger als 0,22 Abstand haben oder in dieselbe Ausfahrt führen.
   Regeln (jede mit zwei Quellen belegt, siehe rad-daten.js, Fakten rechtsVorLinks und vorfahrtZeichen):
     1. Vorrang nach Schildern: Zeichen 306 (Vorfahrtstraße) vor ohne Schild vor Zeichen 205 oder 206 (Vorfahrt gewähren).
     2. Gleicher Rang ohne Schild: rechts vor links, wer vom anderen aus gesehen von rechts kommt, fährt zuerst.
     3. Entgegenkommende (gegenüberliegende Arme, gleicher Rang): wer links abbiegt, lässt entgegenkommende Fahrzeuge, die geradeaus fahren, durch.
        Linksabbieger gegen Rechtsabbieger und zwei Linksabbieger gegeneinander gelten als „nicht eindeutig belegt“ und werden NICHT verwendet (Szene verworfen).
     4. Ampel: wer Rot hat, wartet auf alle, die Grün haben. Bei Grün gilt unter Entgegenkommenden Regel 3 (Ampeln stehen immer an einer ganzen Straße).
     5. Fußgänger: wer abbiegt, lässt Fußgänger, die die Straße, in die er einbiegt, überqueren, zuerst gehen (§ 9 Abs. 3 StVO, Polizei-Merkblatt).
   Zwei Wartepflichtige (beide Zeichen 205 oder 206 an benachbarten Armen, zwei Vorfahrtstraßen) ergeben keine Regel: die Szene wird verworfen. Ebenso ein Kreis
   („Patt“: A wartet auf B, B auf C, C auf A).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = (LT.k4 = LT.k4 || {});
  const D = (K.rad = K.rad || {});
  const ARMS = ['S', 'W', 'N', 'E'];
  D.ARMS = ARMS;

  /* ----------------------------------------------------------------- Wege */
  const rot = (p, k) => { let [x, y] = p; for (let i = 0; i < k; i++) { const t = x; x = y; y = -t; } return [x, y]; };
  function arc(cx, cy, r, a0, a1, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return pts;
  }
  /** Weg aus Arm 0 (Süd): 'S' geradeaus, 'R' rechts, 'L' links */
  function pathSouth(turn) {
    if (turn === 'S') return [[0.5, -1], [0.5, 1]];
    if (turn === 'R') return arc(1, -1, 0.5, Math.PI, Math.PI / 2, 16);
    return arc(-1, -1, 1.5, 0, Math.PI / 2, 24);
  }
  /** Weg aus dem Arm mit dem Index i (0 bis 3) */
  D.path = (arm, turn) => pathSouth(turn).map((p) => rot(p, ARMS.indexOf(arm)));
  D.exitArm = (arm, turn) => {
    const i = ARMS.indexOf(arm);
    return ARMS[turn === 'S' ? (i + 2) % 4 : turn === 'R' ? (i + 3) % 4 : (i + 1) % 4];
  };
  /* kleinster Abstand zweier Linienzüge (Strecke gegen Strecke) */
  const segDist = (a, b, c, d) => {
    const cross = (p, q, r, t) => (q[0] - p[0]) * (t[1] - r[1]) - (q[1] - p[1]) * (t[0] - r[0]);
    const d1 = cross(a, b, c, d); // Richtungsprodukt
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (d1 !== 0 && o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return 0; // sie schneiden sich
    const pt = (p, s0, s1) => {
      const dx = s1[0] - s0[0], dy = s1[1] - s0[1], l2 = dx * dx + dy * dy;
      let t = l2 ? ((p[0] - s0[0]) * dx + (p[1] - s0[1]) * dy) / l2 : 0;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(p[0] - (s0[0] + t * dx), p[1] - (s0[1] + t * dy));
    };
    return Math.min(pt(a, c, d), pt(b, c, d), pt(c, a, b), pt(d, a, b));
  };
  const dist = (P, Q) => {
    let m = 1e9;
    for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < Q.length; j++) { const d = segDist(P[i], P[i + 1], Q[j], Q[j + 1]); if (d < m) m = d; }
    return m;
  };
  const densePath = (arm, turn) => D.path(arm, turn);
  D.conflict = (u, v) => {
    if (u.arm === v.arm) return true;
    if (D.exitArm(u.arm, u.turn) === D.exitArm(v.arm, v.turn)) return true;
    return dist(densePath(u.arm, u.turn), densePath(v.arm, v.turn)) < 0.22;
  };

  /* ----------------------------------------------------------------- Rang und Vorrang */
  const rank = (sign) => (sign === '306' ? 3 : sign === '205' || sign === '206' ? 1 : 2);
  /** Wer hat Vorrang? { w: 'u' | 'v' | null (nicht eindeutig belegt), c: Grund ('sign', 'gegen', 'rvl') } */
  function priority(scene, u, v) {
    const iu = ARMS.indexOf(u.arm), iv = ARMS.indexOf(v.arm);
    const ru = scene.light ? 2 : rank(scene.signs && scene.signs[u.arm]);
    const rv = scene.light ? 2 : rank(scene.signs && scene.signs[v.arm]);
    if (ru !== rv) return { w: ru > rv ? 'u' : 'v', c: 'sign' };
    if ((iu + 2) % 4 === iv) { // Entgegenkommende
      if (u.turn === 'L' && v.turn === 'S') return { w: 'v', c: 'gegen' };
      if (v.turn === 'L' && u.turn === 'S') return { w: 'u', c: 'gegen' };
      return { w: null };
    }
    if (ru !== 2) return { w: null }; // zwei Wartepflichtige oder zwei Vorfahrtstraßen nebeneinander
    if (scene.light) return { w: null }; // an der Ampel stehen nebeneinander liegende Arme nie beide auf Grün
    return { w: iv === (iu + 3) % 4 ? 'v' : 'u', c: 'rvl' }; // rechts vor links: v kommt von rechts
  }

  /** Szene lösen.
      scene = { arms: ['S','W','E'], signs: { S: '306', … }, light: { S: 'rot'|'gruen', … } | null,
                veh: [{ id, arm, turn }], ped: { id, arm } | null }
      Ergebnis: { ok, reason, yields: { id: [ids] }, first: [ids ohne Wartepflicht], orders: [Reihenfolgen als Zeichenketten], conflicts: [[id,id]],
      why: { 'AB': Grund, warum A auf B wartet: sign | gegen | rvl | ampel | fuss } } */
  D.solve = function (scene) {
    const fail = (reason) => ({ ok: false, reason });
    const arms = scene.arms, veh = scene.veh;
    const seen = {};
    for (const v of veh) {
      if (arms.indexOf(v.arm) < 0) return fail('Arm fehlt');
      if (seen[v.arm]) return fail('zwei Fahrzeuge am selben Arm');
      seen[v.arm] = 1;
      if (arms.indexOf(D.exitArm(v.arm, v.turn)) < 0) return fail('Ausfahrt fehlt');
    }
    const yields = {};
    const ids = veh.map((v) => v.id).concat(scene.ped ? [scene.ped.id] : []);
    ids.forEach((id) => { yields[id] = new Set(); });
    const conflicts = [], why = {};
    if (scene.light) {
      if (!veh.some((v) => scene.light[v.arm] === 'gruen')) return fail('niemand hat Grün');
      veh.forEach((u) => { if (scene.light[u.arm] === 'rot') veh.forEach((v) => { if (scene.light[v.arm] === 'gruen') { yields[u.id].add(v.id); why[u.id + v.id] = 'ampel'; } }); });
    }
    for (let i = 0; i < veh.length; i++) {
      for (let j = i + 1; j < veh.length; j++) {
        const u = veh[i], v = veh[j];
        if (scene.light && (scene.light[u.arm] === 'rot' || scene.light[v.arm] === 'rot')) continue; // schon durch die Ampel geregelt
        if (!D.conflict(u, v)) continue;
        conflicts.push([u.id, v.id]);
        const p = priority(scene, u, v);
        if (!p.w) return fail('nicht eindeutig: ' + u.id + v.id);
        if (p.w === 'u') { yields[v.id].add(u.id); why[v.id + u.id] = p.c; } else { yields[u.id].add(v.id); why[u.id + v.id] = p.c; }
      }
    }
    if (scene.ped) {
      const pa = scene.ped.arm;
      for (const v of veh) {
        if (v.arm === pa) return fail('Fahrzeug am Fußgängerarm');
        if (D.exitArm(v.arm, v.turn) === pa) {
          if (v.turn === 'S') return fail('Geradeausfahrer am Fußgängerarm');
          yields[v.id].add(scene.ped.id); why[v.id + scene.ped.id] = 'fuss';
          conflicts.push([v.id, scene.ped.id]);
        }
      }
    }
    // alle Reihenfolgen, in denen jeder nach allen kommt, auf die er wartet (n ≤ 5)
    const orders = [];
    const perm = (rest, cur) => {
      if (!rest.length) { orders.push(cur.join('')); return; }
      rest.forEach((x, i) => {
        if ([...yields[x]].every((y) => cur.indexOf(y) >= 0)) perm(rest.filter((_, k) => k !== i), cur.concat(x));
      });
    };
    perm(ids, []);
    if (!orders.length) return fail('Patt (Kreis)');
    const first = ids.filter((id) => yields[id].size === 0);
    const out = {};
    ids.forEach((id) => { out[id] = [...yields[id]].sort(); });
    return { ok: true, yields: out, first, orders, conflicts, why };
  };
})();
