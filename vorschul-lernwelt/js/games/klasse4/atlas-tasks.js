/* ==========================================================================
   Kartenmeister (Atlas) – Aufgaben-Erzeuger (Heimat- und Sachunterricht 3/4, Lernbereich „Raum und Mobilität“: Orientierung, Karten, Bayern, Deutschland, Europa).
   Reine Logik ohne Oberfläche: LT.k4.at (Daten in atlas-daten.js) bekommt SKILLS, byId, ids, gen, build, solve, check, metric, lint, verify, hit, tapSafe.

   Fünf Fertigkeiten mit je acht Stufen (Schlüssel mit Vorsatz „at“, kollidieren nicht mit anderen Spielen):
     atrichtung  Himmelsrichtungen: Sonne und Kompassrose, Dorfplan (Nachbarfelder), Nebenrichtungen, Drehungen, Richtung zwischen zwei Orten,
                 Wege beschreiben, gedrehte Pläne (Nordpfeil)
     atkarte     Karten lesen: Farben und Zeichen, Legende, Planquadrate (A–F, 1–5), Kartenarten, Maßstabsleiste, Maßstab 1 : 100 000
     atbayern    Bayern: Regierungsbezirke, Orte, Flüsse, Gebirge, Seen, Nachbarn, Sitz der Regierung
     atland      Deutschland: Bundesländer, Hauptstädte, Meere, Flüsse, Nachbarländer und Nachbarstaaten
     ateuropa    Welt und Europa: Kontinente, Ozeane, Staaten und Hauptstädte, Meere, Nachbarn

   Eine Aufgabe: { skill, key, lv, k (Art), p ({ s: Startwert, lv }), ui ('choice' | 'tap'), q (Frage), a (richtige Antwort: Text bei choice, Kennung bei tap),
                   an (Antwort als Text, für Tipp-Prüfung und Auflösung), opts (bei choice genau vier), fig (Bild), map + cands (bei tap), alt (Ersatzaufgabe als Auswahl,
                   wenn das Ziel auf dem Bildschirm zu klein zum sicheren Antippen ist), tip („So geht’s“, verrät die Lösung nicht), why (Merksatz zur Lösung),
                   m (Schwierigkeitsbausteine) }.
   Eine Aufgabe ist eine reine Funktion von (Art, Startwert, Stufe): build(skill, lv, k, p) erzeugt sie gleich noch einmal (Wiederholung „morgen“).
   Die Eindeutigkeit (genau eine richtige Antwort) steht in jeder Erzeugungsregel; tests/lib/atlas-props.js rechnet die Lösung UNABHÄNGIG nach
   (eigene Faktentabellen, Geometrie der ausgelieferten Kartenflächen, Winkelrechnung).

   Schwierigkeitsmaß (metric, nur für Tests): Rechenschritte (steps: Ziel suchen, Legende lesen, Maßstab anwenden …) + 0,1 je Auswahlmöglichkeit
   + 0,6 je Bekanntheitsstufe über 1 (d, von Hand eingestuft) + 1 für gedrehte Pläne + 0,5 für Antippen (Fingergenauigkeit).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const A = K.at;

  const TAP_PX = 22; // Ziel: Halbmesser der Tippfläche in Bildschirmpunkten (44 pt Durchmesser)
  const S_DESIGN = 0.3; // Entwurfsmaßstab (Bildschirmpunkte je Karteneinheit) für Mindestabstände beim Antippen von Punkten
  const SMALL_PX = 12; // Gebiete mit kleinerem Innenkreis (Bildschirmpunkte; 12 = 24 Punkte Durchmesser) gelten als klein: Tippfläche (Halo) statt Fläche
  const HALO_OK_REGION = 14; // so groß muss der Halo-Halbmesser mindestens sein, damit ein kleines Gebiet sicher antippbar ist
  const HALO_OK_POINT = 18;

  /* ======================================================================= Geometrie */
  function parsePath(d) {
    const rings = [];
    let cur = null, x = 0, y = 0, mode = '', nums = [];
    const flush = () => {
      if (mode === 'M' && nums.length >= 2) { x = nums[0]; y = nums[1]; cur = [[x, y]]; rings.push(cur); }
      else if (mode === 'l' && cur) for (let i = 0; i + 1 < nums.length; i += 2) { x += nums[i]; y += nums[i + 1]; cur.push([x, y]); }
      nums = [];
    };
    const re = /([MlzZ])|(-?\d+(?:\.\d+)?)/g;
    let m;
    while ((m = re.exec(d))) {
      if (m[1]) { flush(); mode = m[1] === 'Z' ? 'z' : m[1]; } else nums.push(Number(m[2]));
    }
    flush();
    return rings;
  }
  const ringCache = {};
  function rings(mapId, id) {
    const key = mapId + '/' + id;
    if (!ringCache[key]) {
      const r = A.region(mapId, id);
      ringCache[key] = r && r.d ? parsePath(r.d) : [];
    }
    return ringCache[key];
  }
  /** Punkt in Fläche (gerade-ungerade-Regel über alle Ringe) */
  function inRings(rs, x, y) {
    let c = false;
    for (const ring of rs) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
    }
    return c;
  }
  A.parsePath = parsePath;
  A.inRings = inRings;
  A.rings = rings;
  /** Gebiet (reg), See (lak) oder Fluss (riv) einer Karte */
  A.region = (mapId, id) => {
    const M = A.maps[mapId];
    return M.reg.find((r) => r.id === id) || (M.lak || []).find((r) => r.id === id) || (M.riv || []).find((r) => r.id === id) || null;
  };
  A.point = (mapId, id) => {
    const M = A.maps[mapId];
    const p = M.pts.find((q) => q.id === id);
    if (p) return p;
    const l = (M.lak || []).find((q) => q.id === id);
    return l ? { id: l.id, n: l.n, x: l.c[0], y: l.c[1] } : null;
  };
  A.nameOf = (mapId, id) => {
    const r = A.region(mapId, id) || A.point(mapId, id);
    return r ? r.n : '';
  };
  const isRegion = (mapId, id) => A.maps[mapId].reg.some((r) => r.id === id);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const centerOf = (mapId, id) => {
    const r = A.maps[mapId].reg.find((q) => q.id === id);
    if (r) return r.c;
    const p = A.point(mapId, id);
    return [p.x, p.y];
  };
  /** Halbmesser der Tippfläche (in Karteneinheiten) je Kandidat: höchstens 22 Bildschirmpunkte, höchstens die Hälfte des Abstands zum nächsten anderen Kandidaten */
  function halos(mapId, cands, s, only) {
    const out = {};
    const cs = cands.map((id) => centerOf(mapId, id));
    cands.forEach((id, i) => {
      let nearest = Infinity;
      cands.forEach((o, j) => { if (j !== i && (!only || only.indexOf(o) >= 0)) nearest = Math.min(nearest, dist(cs[i], cs[j])); });
      out[id] = Math.min(TAP_PX / s, nearest / 2);
    });
    return out;
  }
  /** Antippen: liefert { id, cand } (cand = ist eine Antwortmöglichkeit) oder null. s = Bildschirmpunkte je Karteneinheit. */
  A.hit = function (mapId, cands, x, y, s) {
    const M = A.maps[mapId];
    if (!cands.length) return null;
    if (!isRegion(mapId, cands[0])) { // Punkte (Orte, Gebirge, Meeresmarken, Seen): nächster Kandidat innerhalb seines Halos
      const h = halos(mapId, cands, s);
      let best = null, bd = Infinity;
      cands.forEach((id) => {
        const d = dist(centerOf(mapId, id), [x, y]);
        if (d <= h[id] && d < bd) { best = id; bd = d; }
      });
      return best ? { id: best, cand: true } : null;
    }
    const small = cands.filter((id) => M.reg.find((r) => r.id === id).r * s < SMALL_PX);
    if (small.length) {
      const h = halos(mapId, cands, s);
      let best = null, bd = Infinity;
      small.forEach((id) => {
        const d = dist(centerOf(mapId, id), [x, y]);
        if (d <= h[id] && d < bd) { best = id; bd = d; }
      });
      if (best) return { id: best, cand: true };
    }
    for (let i = M.reg.length - 1; i >= 0; i--) { // oberste Fläche zuerst (Meere liegen unter dem Land)
      const r = M.reg[i];
      if (inRings(rings(mapId, r.id), x, y)) return { id: r.id, cand: cands.indexOf(r.id) >= 0 };
    }
    return null;
  };
  /** Ist das Ziel einer Tipp-Aufgabe bei Maßstab s sicher mit dem Finger zu treffen? (sonst wird die Ersatzaufgabe gezeigt) */
  A.tapSafe = function (t, s) {
    if (t.ui !== 'tap') return true;
    const f = t.fig;
    if (f.t === 'mini') return false; // Pläne: die Oberfläche prüft die Feldgröße selbst
    const mapId = f.map;
    if (!isRegion(mapId, t.a)) return halos(mapId, t.cands, s)[t.a] * s >= HALO_OK_POINT;
    const r = A.maps[mapId].reg.find((q) => q.id === t.a);
    if (r.r * s >= SMALL_PX) return true;
    return halos(mapId, t.cands, s)[t.a] * s >= HALO_OK_REGION;
  };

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
  /** Eintrag mit Bekanntheit d im Fenster [lo, hi]; ist das Fenster leer, der nächstliegende */
  function pickD(R, items, lo, hi, dOf) {
    const get = dOf || ((x) => x.d);
    let c = items.filter((x) => get(x) >= lo && get(x) <= hi);
    if (!c.length) {
      const best = Math.min(...items.map((x) => Math.min(Math.abs(get(x) - lo), Math.abs(get(x) - hi))));
      c = items.filter((x) => Math.min(Math.abs(get(x) - lo), Math.abs(get(x) - hi)) === best);
    }
    return R.pick(c);
  }
  /** vier Auswahlmöglichkeiten: richtige + drei Ablenker aus dem Pool (ohne Doppelte) */
  function opts4(R, a, pool, n) {
    const rest = R.sample(Array.from(new Set(pool)).filter((x) => x !== a), (n || 4) - 1);
    return R.shuffle([a].concat(rest));
  }
  const ART = { m: 'der', f: 'die', n: 'das' };
  const fmtNum = (v) => String(v).replace('.', ',');

  /* ======================================================================= Aufgaben-Bausteine */
  const mkTask = (skill, lv, k, p, o) => Object.assign({ skill, key: skill, lv, k, p }, o);
  const base = (m) => Object.assign({ steps: 1, n: 4, d: 1, rot: 0, tap: 0 }, m);

  /** Auswahl-Aufgabe */
  function choice(R, o) {
    return { ui: 'choice', q: o.q, a: o.a, an: o.a, opts: o.opts || opts4(R, o.a, o.pool), fig: o.fig || null, tip: o.tip, why: o.why, m: base(o.m) };
  }
  /** Gebiet auf einer Karte benennen („Welches Gebiet ist markiert?“) */
  function nameRegion(R, mapId, id, pool, o) {
    const nm = A.nameOf(mapId, id);
    return choice(R, Object.assign({
      q: o.q || 'Welches Gebiet ist farbig markiert?', a: nm, pool: pool,
      fig: { t: 'map', map: mapId, hi: [id], ring: [], dots: [], lab: [], rv: o.rv || [], lk: o.lk || [] },
      tip: o.clue, why: o.why || nm + ' ist das markierte Gebiet.',
    }, o.extra || {}, { m: o.m }));
  }
  /** Punkt (Ort, Berg, See, Meeresmarke) mit Ring benennen */
  function nameMarker(R, mapId, id, pool, o) {
    const nm = A.nameOf(mapId, id);
    return choice(R, {
      q: o.q || 'Was ist mit dem Ring markiert?', a: nm, pool: pool,
      fig: { t: 'map', map: mapId, hi: [], ring: [id], dots: [], lab: [], rv: o.rv || [], lk: o.lk || [] },
      tip: o.clue, why: o.why || nm + ' liegt an der markierten Stelle.', m: o.m,
    });
  }
  /** Gebiet antippen; alt = dieselbe Frage als Auswahl, wenn das Ziel zu klein ist */
  function tapRegion(R, mapId, id, candAll, o) {
    const nm = A.nameOf(mapId, id);
    // k: so viele Antwortmöglichkeiten sind antippbar (leichte Stufen: wenige, die übrigen Gebiete sind nur Umgebung)
    const candIds = o.k && o.k < candAll.length ? [id].concat(R.sample(candAll.filter((x) => x !== id), o.k - 1)) : candAll;
    const t = {
      ui: 'tap', q: o.q || 'Tippe auf ' + nm + '.', a: id, an: nm, cands: candIds.slice(), map: mapId,
      fig: { t: 'map', map: mapId, hi: [], ring: [], dots: [], lab: o.lab || [], rv: [], lk: [], cands: candIds.slice() },
      tip: o.clue, why: o.why || nm + ' liegt hier.', m: base(Object.assign({ tap: 1, n: candIds.length }, o.m)),
    };
    t.alt = nameRegion(R, mapId, id, o.pool, { clue: o.clue, why: t.why, m: Object.assign({ n: 4 }, o.m) });
    t.alt.q = o.altq || 'Welches Gebiet ist farbig markiert?';
    return t;
  }
  /** Punkte antippen (Orte, Gebirgsmarken, Meeresmarken): Kandidaten mit Mindestabstand */
  function sepCands(R, mapId, target, pool, n, minDist) {
    const tp = centerOf(mapId, target);
    const chosen = [target];
    R.shuffle(pool.filter((x) => x !== target)).forEach((id) => {
      if (chosen.length >= n) return;
      const c = centerOf(mapId, id);
      if (chosen.every((o) => dist(centerOf(mapId, o), c) >= minDist) && dist(tp, c) >= minDist) chosen.push(id);
    });
    return chosen;
  }
  function tapPoint(R, mapId, id, cands, o) {
    const nm = A.nameOf(mapId, id);
    const t = {
      ui: 'tap', q: o.q || 'Tippe auf ' + nm + '.', a: id, an: nm, cands: R.shuffle(cands), map: mapId,
      fig: { t: 'map', map: mapId, hi: [], ring: [], dots: cands.slice(), lab: o.lab || [], rv: o.rv || [], lk: [], cands: cands.slice() },
      tip: o.clue, why: o.why || nm + ' liegt hier.', m: base(Object.assign({ tap: 1, n: cands.length }, o.m)),
    };
    t.alt = o.alt;
    return t;
  }

  /* ======================================================================= Himmelsrichtungen */
  const D8 = [
    { k: 'N', n: 'Norden', dx: 0, dy: -1, b: 0 }, { k: 'NO', n: 'Nordosten', dx: 1, dy: -1, b: 45 }, { k: 'O', n: 'Osten', dx: 1, dy: 0, b: 90 },
    { k: 'SO', n: 'Südosten', dx: 1, dy: 1, b: 135 }, { k: 'S', n: 'Süden', dx: 0, dy: 1, b: 180 }, { k: 'SW', n: 'Südwesten', dx: -1, dy: 1, b: 225 },
    { k: 'W', n: 'Westen', dx: -1, dy: 0, b: 270 }, { k: 'NW', n: 'Nordwesten', dx: -1, dy: -1, b: 315 },
  ];
  const D4 = D8.filter((d) => d.b % 90 === 0);
  const byB = (b) => D8.find((d) => d.b === ((b % 360) + 360) % 360);
  const byK = (k) => D8.find((d) => d.k === k);
  A.D8 = D8;
  const names4 = D4.map((d) => d.n);
  const names8 = D8.map((d) => d.n);
  const OPP = (d) => byB(d.b + 180);

  /** Gegenstände des Dorfplans (Kennung → Name, Geschlecht) */
  const OBJ = {
    kirche: { n: 'Kirche', g: 'f' }, schule: { n: 'Schule', g: 'f' }, bahnhof: { n: 'Bahnhof', g: 'm' }, rathaus: { n: 'Rathaus', g: 'n' },
    baeckerei: { n: 'Bäckerei', g: 'f' }, feuerwehr: { n: 'Feuerwehr', g: 'f' }, brunnen: { n: 'Brunnen', g: 'm' }, teich: { n: 'Teich', g: 'm' },
    spielplatz: { n: 'Spielplatz', g: 'm' }, bauernhof: { n: 'Bauernhof', g: 'm' }, schwimmbad: { n: 'Schwimmbad', g: 'n' }, sportplatz: { n: 'Sportplatz', g: 'm' },
  };
  A.OBJ = OBJ;
  const OBJ_IDS = Object.keys(OBJ);
  const nom = (id) => ART[OBJ[id].g] + ' ' + OBJ[id].n;
  A.nom = nom;
  const akk = (id) => (OBJ[id].g === 'm' ? 'den ' : OBJ[id].g === 'f' ? 'die ' : 'das ') + OBJ[id].n;
  const von = (id) => (OBJ[id].g === 'f' ? 'von der ' : 'vom ') + OBJ[id].n;
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /** Plan: n verschiedene Gegenstände auf n verschiedenen Feldern */
  function layout(R, cols, rows, n) {
    const ids = R.sample(OBJ_IDS, n);
    const cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([x, y]);
    const at = R.sample(cells, n);
    return ids.map((id, i) => ({ id, x: at[i][0], y: at[i][1] }));
  }
  const itemAt = (items, x, y) => items.find((it) => it.x === x && it.y === y) || null;
  /** Plan um th Grad im Uhrzeigersinn gedreht (Anzeige); Norden zeigt dann in Richtung th */
  function rotate(items, cols, rows, th) {
    const out = items.map((it) => {
      if (th === 90) return { id: it.id, x: rows - 1 - it.y, y: it.x };
      if (th === 180) return { id: it.id, x: cols - 1 - it.x, y: rows - 1 - it.y };
      if (th === 270) return { id: it.id, x: it.y, y: cols - 1 - it.x };
      return { id: it.id, x: it.x, y: it.y };
    });
    const sw = th === 90 || th === 270;
    return { items: out, cols: sw ? rows : cols, rows: sw ? cols : rows };
  }
  const miniFig = (o) => Object.assign({ t: 'mini', cols: 5, rows: 4, items: [], arrow: 0, caps: true, grid: 'none', sym: 'ico', legend: null, bar: null, tapMode: 'item', hi: [] }, o);

  const NORD_TIP = 'Auf einem Plan ist oben meistens Nord, unten Süd, rechts Ost und links West.';
  const ROSE_TIP = 'Oben steht das N. Geh im Uhrzeigersinn: Nord, dann Ost, dann Süd, dann West.';

  const SUNS = [
    { q: 'In welcher Himmelsrichtung geht die Sonne auf?', a: 'Osten', d: 1, tip: 'Mittags steht die Sonne im Süden. Wenn du nach Süden schaust, wandert die Sonne am Tag von links nach rechts. Auf welcher Seite fängt sie am Morgen an?', why: 'Im Osten geht die Sonne auf.' },
    { q: 'In welcher Himmelsrichtung geht die Sonne unter?', a: 'Westen', d: 1, tip: 'Mittags steht die Sonne im Süden. Wenn du nach Süden schaust, wandert die Sonne am Tag von links nach rechts. Auf welcher Seite hört sie am Abend auf?', why: 'Im Westen geht die Sonne unter.' },
    { q: 'In welcher Himmelsrichtung steht die Sonne bei uns mittags?', a: 'Süden', d: 1, tip: 'Zwei Richtungen gehören zu Sonnenaufgang und Sonnenuntergang. Bei uns steht die Sonne mittags nie im Norden.', why: 'Mittags steht die Sonne bei uns im Süden.' },
    { q: 'Welche Seite ist auf den meisten Karten oben?', a: 'Norden', d: 1, tip: 'Die Kompassnadel zeigt auf eine bestimmte Seite. Fast alle Karten sind so gezeichnet, dass diese Seite oben liegt.', why: 'Auf den meisten Karten ist oben Norden.' },
    { q: 'Du stellst dich mittags mit dem Gesicht zur Sonne. Wohin schaust du?', a: 'Süden', d: 2, tip: 'Mittags ist die Sonne bei uns nie im Norden, und im Osten und Westen steht sie nur am Morgen und am Abend.', why: 'Mittags steht die Sonne im Süden, du schaust also nach Süden.' },
    { q: 'Du stellst dich abends mit dem Gesicht zur untergehenden Sonne. Wohin schaust du?', a: 'Westen', d: 2, tip: 'Am Abend ist die Sonne auf der Seite, die am Morgen gegenüberliegt. Sie wandert über Süden von einer Seite zur anderen.', why: 'Die Sonne geht im Westen unter, du schaust also nach Westen.' },
  ];

  const KIND_RICHTUNG = {
    sun(R, lv, lo, hi) {
      const s = pickD(R, SUNS, lo, hi);
      return choice(R, { q: s.q, a: s.a, opts: R.shuffle(names4), tip: s.tip, why: s.why, m: { steps: 1, d: s.d } });
    },
    rose4(R) {
      const d = R.pick(D4.filter((x) => x.k !== 'N'));
      return choice(R, {
        q: 'Welche Himmelsrichtung zeigt der rote Pfeil?', a: d.n, opts: R.shuffle(names4), fig: { t: 'rose', n8: false, hi: d.k }, tip: ROSE_TIP,
        why: 'Der rote Pfeil zeigt nach ' + d.n + '.', m: { steps: 1, d: 1 },
      });
    },
    opp4(R) {
      const d = R.pick(D4);
      return choice(R, {
        q: 'Welche Himmelsrichtung liegt genau gegenüber von ' + d.n + '?', a: OPP(d).n, opts: R.shuffle(names4),
        tip: 'Gegenüber heißt: einmal ganz herum, also eine halbe Drehung. Stell dir die vier Himmelsrichtungen wie ein Kreuz vor.', why: OPP(d).n + ' liegt gegenüber von ' + d.n + '.', m: { steps: 1, d: 1 },
      });
    },
    dir8(R) {
      const f = R.int(0, 2);
      const d = R.pick(D8.filter((x) => x.b % 90 !== 0));
      let q, a, fig = null, tip, why;
      if (f === 0) {
        q = 'Welche Himmelsrichtung zeigt der rote Pfeil?'; a = d.n; fig = { t: 'rose', n8: true, hi: d.k };
        tip = 'Oben steht das N für Norden. Die Nebenrichtungen liegen zwischen zwei Hauptrichtungen und heißen nach beiden, zum Beispiel Nord… und …osten.';
        why = 'Der rote Pfeil zeigt nach ' + d.n + '.';
      } else if (f === 1) {
        q = 'Welche Himmelsrichtung liegt genau gegenüber von ' + d.n + '?'; a = OPP(d).n;
        tip = 'Gegenüber heißt: einmal ganz herum. Aus „Nord“ wird „Süd“, aus „West“ wird „Ost“ und umgekehrt.'; why = OPP(d).n + ' liegt gegenüber von ' + d.n + '.';
      } else {
        const l = D4.find((x) => x.b === (d.b === 315 ? 270 : d.b - 45)), r = D4.find((x) => x.b === (d.b === 315 ? 0 : d.b + 45));
        const [first, second] = [l, r].sort((x, y) => (x.k === 'N' || x.k === 'S' ? -1 : 1) - (y.k === 'N' || y.k === 'S' ? -1 : 1));
        q = 'Wie heißt die Himmelsrichtung genau zwischen ' + first.n + ' und ' + second.n + '?'; a = d.n;
        tip = 'Die Nebenrichtung setzt sich aus beiden Namen zusammen. Der Nord- oder Süd-Teil steht vorn.'; why = d.n + ' liegt zwischen ' + first.n + ' und ' + second.n + '.';
      }
      return choice(R, { q, a, pool: names8, fig, tip, why, m: { steps: 2, d: 2 } });
    },
    adj(R) {
      for (let tries = 0; tries < 80; tries++) {
        const items = layout(R, 5, 4, 7);
        const pairs = [];
        items.forEach((it) => D4.forEach((d) => { const o = itemAt(items, it.x + d.dx, it.y + d.dy); if (o) pairs.push([it, d, o]); }));
        if (!pairs.length) continue;
        const [it, d, o] = R.pick(pairs);
        const t = {
          ui: 'tap', q: cap1(von(it.id)) + ' aus gesehen: Welcher Ort liegt direkt ' + dirIn(d) + '?',
          a: o.id, an: OBJ[o.id].n, cands: items.map((x) => x.id), map: null,
          fig: miniFig({ cols: 5, rows: 4, items, arrow: 0, hi: [it.id] }),
          tip: NORD_TIP + ' Geh vom markierten Ort ein Feld in die Richtung.', why: cap1(nom(o.id)) + ' liegt direkt ' + dirIn(d) + ' ' + von(it.id) + '.',
          m: base({ steps: 2, tap: 1, n: items.length }),
        };
        t.alt = choice(R, { q: t.q, a: OBJ[o.id].n, pool: items.map((x) => OBJ[x.id].n), fig: t.fig, tip: t.tip, why: t.why, m: { steps: 2, n: 4 } });
        return t;
      }
      throw new Error('adj: kein Plan');
    },
    turn(R, lv, lo, hi) {
      const two = hi >= 3 && R.f() < 0.5;
      const start = R.pick(D4);
      const TURN = [['eine Vierteldrehung nach rechts', 90], ['eine Vierteldrehung nach links', -90], ['eine halbe Drehung', 180], ['eine Dreivierteldrehung nach rechts', 270]];
      const moves = two ? R.sample(TURN.slice(0, 3), 2) : [R.pick(TURN)];
      let b = start.b;
      moves.forEach((m) => { b += m[1]; });
      const end = byB(b);
      const q = 'Du schaust nach ' + start.n + '. Du drehst dich ' + (two ? moves[0][0] + ' und danach noch ' + moves[1][0] : moves[0][0]) + '. Wohin schaust du jetzt?';
      return choice(R, {
        q, a: end.n, opts: R.shuffle(names4),
        tip: 'Rechtsherum dreht wie der Uhrzeiger, linksherum entgegen. Eine Vierteldrehung bringt dich zur nächsten Himmelsrichtung, eine halbe Drehung zur gegenüberliegenden.',
        why: 'Du schaust danach nach ' + end.n + '.', m: { steps: 1 + moves.length, d: two ? 2 : 1 },
      });
    },
    between(R, lv, lo, hi) {
      const diag = hi >= 3;
      for (let tries = 0; tries < 80; tries++) {
        const items = layout(R, 5, 5, 7);
        const pairs = [];
        items.forEach((a) => items.forEach((b) => {
          if (a === b) return;
          const dx = b.x - a.x, dy = b.y - a.y;
          if (dx === 0 || dy === 0 || (diag && Math.abs(dx) === Math.abs(dy))) pairs.push([a, b, byDelta(dx, dy)]);
        }));
        if (!pairs.length) continue;
        const [a, b, d] = R.pick(pairs);
        return choice(R, {
          q: cap1(von(a.id)) + ' aus gesehen: In welcher Himmelsrichtung liegt ' + nom(b.id) + '?', a: d.n, opts: opts4(R, d.n, diag ? names8 : names4),
          fig: miniFig({ cols: 5, rows: 5, items, arrow: 0, hi: [a.id] }),
          tip: NORD_TIP + ' Prüfe: Liegt der Ort weiter oben oder unten, weiter links oder rechts?', why: cap1(nom(b.id)) + ' liegt ' + dirIn(d) + ' ' + von(a.id) + '.',
          m: { steps: 3, d: d.b % 90 === 0 ? 1 : 2 },
        });
      }
      throw new Error('between: kein Plan');
    },
    rot(R) {
      for (let tries = 0; tries < 80; tries++) {
        const items = layout(R, 5, 4, 7);
        const pairs = [];
        items.forEach((a) => items.forEach((b) => { if (a !== b && ((a.x === b.x) !== (a.y === b.y))) pairs.push([a, b]); }));
        if (!pairs.length) continue;
        const [a, b] = R.pick(pairs);
        const th = R.pick([90, 180, 270]);
        const real = byDelta(Math.sign(b.x - a.x), Math.sign(b.y - a.y));
        const r = rotate(items, 5, 4, th);
        return choice(R, {
          q: 'Achtung, der Nordpfeil! ' + cap1(von(a.id)) + ' aus gesehen: In welcher Himmelsrichtung liegt ' + nom(b.id) + '?', a: real.n, opts: R.shuffle(names4),
          fig: miniFig({ cols: r.cols, rows: r.rows, items: r.items, arrow: th, hi: [a.id] }),
          tip: 'Such den Nordpfeil: Dorthin zeigt Nord, nicht unbedingt nach oben. Drehe den Plan in Gedanken, bis der Pfeil nach oben zeigt.',
          why: cap1(nom(b.id)) + ' liegt ' + dirIn(real) + ' ' + von(a.id) + '.', m: { steps: 4, rot: 1, d: 2 },
        });
      }
      throw new Error('rot: kein Plan');
    },
    route(R, lv, lo, hi) {
      const legsN = hi >= 4 ? 3 : 2;
      const rotated = hi >= 4;
      for (let tries = 0; tries < 200; tries++) {
        const items = layout(R, 5, 4, 8);
        const st = R.pick(items);
        let x = st.x, y = st.y, ok = true, lastDir = null;
        const legs = [];
        for (let i = 0; i < legsN && ok; i++) {
          const opts = D4.filter((d) => !lastDir || (d.b !== lastDir.b && d.b !== OPP(lastDir).b));
          const d = R.pick(opts), n = R.int(1, 3);
          x += d.dx * n; y += d.dy * n;
          if (x < 0 || y < 0 || x > 4 || y > 3) ok = false;
          legs.push([d, n]); lastDir = d;
        }
        if (!ok) continue;
        const end = itemAt(items, x, y);
        if (!end || end === st) continue;
        const th = rotated ? R.pick([90, 180, 270]) : 0;
        const r = rotate(items, 5, 4, th);
        const way = legs.map((l) => l[1] + (l[1] === 1 ? ' Feld' : ' Felder') + ' nach ' + l[0].n).join(', dann ');
        const t = {
          ui: 'tap', q: 'Du stehst ' + bei(st.id) + '. Geh ' + way + '. Wo kommst du an? Tippe auf den Ort.', a: end.id, an: OBJ[end.id].n, cands: items.map((it) => it.id), map: null,
          fig: miniFig({ cols: r.cols, rows: r.rows, items: r.items, arrow: th, hi: [st.id] }),
          tip: 'Beginne beim markierten Ort und geh Schritt für Schritt, ein Feld nach dem anderen.' + (rotated ? ' Der Nordpfeil zeigt dir, wo Norden ist.' : ' ' + NORD_TIP),
          why: 'Am Ende kommst du ' + bei(end.id) + ' an.', m: base({ steps: 1 + legsN + (rotated ? 1 : 0), rot: rotated ? 1 : 0, tap: 1, n: items.length, d: legsN === 3 ? 2 : 1 }),
        };
        t.alt = choice(R, { q: t.q.replace(' Tippe auf den Ort.', ''), a: OBJ[end.id].n, pool: items.map((it) => OBJ[it.id].n), fig: t.fig, tip: t.tip, why: t.why, m: { steps: t.m.steps, rot: t.m.rot, n: 4 } });
        return t;
      }
      throw new Error('route: kein Plan');
    },
  };
  const bei = (id) => (OBJ[id].g === 'f' ? 'bei der ' : 'beim ') + OBJ[id].n;
  const zu = (id) => (OBJ[id].g === 'f' ? 'zur ' : 'zum ') + OBJ[id].n;
  const dirIn = (d) => 'im ' + d.n;
  const byDelta = (dx, dy) => D8.find((d) => d.dx === Math.sign(dx) && d.dy === Math.sign(dy));
  A.dirIn = dirIn;
  A.byDelta = byDelta;

  /* ======================================================================= Karten lesen */
  const SYM_SHAPES = { kreis: { n: 'Kreis', g: 'm' }, quadrat: { n: 'Quadrat', g: 'n' }, dreieck: { n: 'Dreieck', g: 'n' }, stern: { n: 'Stern', g: 'm' }, raute: { n: 'Raute', g: 'f' }, kreuz: { n: 'Kreuz', g: 'n' } };
  const SYM_COL = { rot: 'rote', blau: 'blaue', gruen: 'grüne', gelb: 'gelbe', violett: 'violette', orange: 'orange' };
  const symText = (s) => {
    const col = { rot: 'rot', blau: 'blau', gruen: 'grün', gelb: 'gelb', violett: 'violett', orange: 'orange' }[s.c];
    const end = s.c === 'orange' ? '' : 'e';
    return ART[SYM_SHAPES[s.s].g] + ' ' + col + end + ' ' + SYM_SHAPES[s.s].n;
  };
  A.symText = symText;
  /** Plan mit abstrakten Zeichen und Legende: n Gegenstände, jedem ein eigenes Zeichen (Form und Farbe verschieden) */
  function symLayout(R, cols, rows, n) {
    const items = layout(R, cols, rows, n);
    const shapes = R.sample(Object.keys(SYM_SHAPES), n);
    const cols6 = R.sample(Object.keys(SYM_COL), n);
    items.forEach((it, i) => { it.sym = { s: shapes[i], c: cols6[i] }; });
    return items;
  }
  const legendOf = (R, items) => R.shuffle(items).map((it) => ({ id: it.id, n: OBJ[it.id].n, sym: it.sym }));
  const colName = (i) => 'ABCDEFGH'[i];
  const cellName = (x, y) => colName(x) + ' ' + (y + 1);
  A.cellName = cellName;

  const FARBEN = [
    { f: 'Wasser', c: 'Blau', d: 1, w: 'Meere, Seen und Flüsse sind auf Karten blau.' },
    { f: 'Wald', c: 'Grün', d: 1, w: 'Wald ist auf Karten grün.' },
    { f: 'hohe Berge', c: 'Braun', d: 2, w: 'Gebirge sind auf Karten braun.' },
  ];
  const ZEICHEN = [
    { f: 'ein Fluss', a: 'als blaue Linie', d: 2, w: 'Ein Fluss ist auf Karten eine blaue Linie.' },
    { f: 'ein See', a: 'als blaue Fläche', d: 2, w: 'Ein See ist auf Karten eine blaue Fläche.' },
    { f: 'ein Wald', a: 'als grüne Fläche', d: 2, w: 'Ein Wald ist auf Karten eine grüne Fläche.' },
    { f: 'eine Stadt', a: 'als Punkt oder kleiner Kreis', d: 2, w: 'Eine Stadt ist auf Karten ein Punkt oder ein kleiner Kreis.' },
  ];
  const TYPEN = [
    { q: 'Du suchst in einer fremden Stadt den Weg zum Schwimmbad. Welche Karte hilft dir am besten?', a: 'ein Stadtplan', w: ['eine Weltkarte', 'eine Wetterkarte', 'eine Sternkarte'], d: 1, why: 'Straßen und Gebäude einer Stadt zeigt der Stadtplan.' },
    { q: 'Du willst wissen, wo die Länder der Erde liegen. Welche Karte nimmst du?', a: 'eine Weltkarte', w: ['ein Stadtplan', 'eine Wanderkarte', 'eine Schatzkarte'], d: 1, why: 'Die Länder der Erde zeigt die Weltkarte.' },
    { q: 'Du willst im Gebirge wandern und brauchst die Wanderwege. Welche Karte nimmst du?', a: 'eine Wanderkarte', w: ['eine Weltkarte', 'eine Wetterkarte', 'eine Sternkarte'], d: 2, why: 'Wanderwege sind in der Wanderkarte eingezeichnet.' },
    { q: 'Welche Karte zeigt Gebirge, Tiefland und Meere in verschiedenen Farben?', a: 'eine physische Karte', w: ['ein Stadtplan', 'eine Wetterkarte', 'eine Sternkarte'], d: 3, why: 'Die Landschaft in Farben zeigt die physische Karte.' },
    { q: 'Welche Karte zeigt die Grenzen der Staaten und ihre Hauptstädte?', a: 'eine politische Karte', w: ['ein Stadtplan', 'eine Wetterkarte', 'eine Sternkarte'], d: 3, why: 'Staaten, Grenzen und Hauptstädte zeigt die politische Karte.' },
  ];

  const MASS = [ // Maßstab 1 : N; Zentimeter auf der Karte → Kilometer
    { n: 100000, kmPerCm: 1, d: 2 }, { n: 200000, kmPerCm: 2, d: 3 }, { n: 50000, kmPerCm: 0.5, d: 4 },
  ];

  const KIND_KARTE = {
    farbe(R, lv, lo, hi) {
      const f = R.f() < 0.5;
      if (hi >= 2 && R.f() < 0.5) {
        const z = pickD(R, ZEICHEN, lo, hi);
        return choice(R, {
          q: 'Wie wird ' + z.f + ' auf einer Karte meistens gezeichnet?', a: z.a, opts: R.shuffle(ZEICHEN.map((x) => x.a)),
          tip: 'Denke an die Form: Ist es etwas Langes, etwas Flächiges oder etwas ganz Kleines? Und an die Farbe von Wasser und Wald.', why: z.w, m: { steps: 1, d: z.d },
        });
      }
      const x = pickD(R, FARBEN, lo, hi);
      if (f) {
        return choice(R, { q: (x.f === 'Wasser' ? 'Welche Farbe hat Wasser' : x.f === 'Wald' ? 'Welche Farbe haben Wälder' : 'Welche Farbe haben hohe Berge') + ' meistens auf einer Karte?', a: x.c, pool: ['Blau', 'Grün', 'Braun', 'Rot', 'Violett', 'Schwarz'],
          tip: 'Denke an die Natur: Welche Farbe hat das, was gemeint ist? Die Zeichner haben Farben gewählt, die dazu passen.', why: x.w, m: { steps: 1, d: x.d } });
      }
      return choice(R, { q: 'Was bedeutet die Farbe ' + x.c + ' meistens auf einer Karte?', a: x.f === 'hohe Berge' ? 'Gebirge' : x.f, opts: R.shuffle(['Wasser', 'Wald', 'Gebirge', 'Wolken']),
        tip: 'Stell dir in echt einen See vor, viele Bäume dicht an dicht und hohe, felsige Berge. Welche Farbe hat jedes davon?', why: x.w, m: { steps: 1, d: x.d } });
    },
    legende(R, lv, lo, hi) {
      const items = symLayout(R, 5, 4, R.int(4, 5));
      const tgt = R.pick(items);
      const legend = legendOf(R, items);
      const fig = miniFig({ cols: 5, rows: 4, items, arrow: 0, caps: false, sym: 'abs', legend });
      if (R.f() < 0.5) {
        const t = {
          ui: 'tap', q: 'Lies die Legende. Tippe auf ' + akk(tgt.id) + '.', a: tgt.id, an: OBJ[tgt.id].n, cands: items.map((x) => x.id), map: null, fig,
          tip: 'Such in der Legende das Zeichen für den Ort. Merke dir Form und Farbe und such das Zeichen dann auf dem Plan.',
          why: cap1(nom(tgt.id)) + ' ist ' + symText(tgt.sym) + '.', m: base({ steps: 2, tap: 1, n: items.length, d: 1 }),
        };
        t.alt = choice(R, { q: 'Lies die Legende. Welches Zeichen steht für ' + akk(tgt.id) + '?', a: symText(tgt.sym), opts: opts4(R, symText(tgt.sym), items.map((x) => symText(x.sym))), tip: t.tip, why: t.why, fig, m: { steps: 2, n: 4 } });
        return t;
      }
      const t = choice(R, {
        q: 'Lies die Legende. Was bedeutet das markierte Zeichen?', a: OBJ[tgt.id].n, pool: items.map((x) => OBJ[x.id].n),
        fig: Object.assign({}, fig, { hi: [tgt.id] }), tip: 'Sieh dir Form und Farbe des markierten Zeichens an und suche es in der Legende.',
        why: 'Das markierte Zeichen steht für ' + nom(tgt.id) + '.', m: { steps: 2, n: 4, d: 1 },
      });
      return t;
    },
    raster(R, lv, lo, hi) {
      const items = layout(R, 6, 5, 8);
      const tgt = R.pick(items);
      const fig = miniFig({ cols: 6, rows: 5, items, grid: 'labels', caps: true, hi: [] });
      const cell = cellName(tgt.x, tgt.y);
      const cellPool = [];
      for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) cellPool.push(cellName(x, y));
      const f = R.int(0, 2);
      if (f === 0) {
        return choice(R, {
          q: 'In welchem Feld liegt ' + nom(tgt.id) + '?', a: cell, opts: opts4(R, cell, nearCells(R, tgt, 6, 5).concat(cellPool)), fig,
          tip: 'Die Buchstaben stehen oben, die Zahlen links. Lies erst den Buchstaben der Spalte, dann die Zahl der Zeile.', why: cap1(nom(tgt.id)) + ' liegt in Feld ' + cell + '.', m: { steps: 3, d: 1 },
        });
      }
      if (f === 1) {
        return choice(R, {
          q: 'Was liegt in Feld ' + cell + '?', a: OBJ[tgt.id].n, pool: items.map((x) => OBJ[x.id].n), fig,
          tip: 'Der Buchstabe sagt dir die Spalte, die Zahl die Zeile. Such das Feld, in dem sich beide treffen.', why: 'In Feld ' + cell + ' liegt ' + nom(tgt.id) + '.', m: { steps: 2, d: 1 },
        });
      }
      const t = {
        ui: 'tap', q: 'Tippe auf das Feld ' + cell + '.', a: cellId(tgt.x, tgt.y), an: cell, cands: null, map: null,
        fig: Object.assign({}, fig, { tapMode: 'cell' }),
        tip: 'Der Buchstabe sagt dir die Spalte, die Zahl die Zeile. Such das Feld, in dem sich beide treffen.', why: 'Feld ' + cell + ' liegt hier.', m: base({ steps: 2, tap: 1, n: 30, d: 1 }),
      };
      t.cands = cellPool.map((c) => cellId(c.charCodeAt(0) - 65, Number(c.slice(2)) - 1));
      t.alt = choice(R, { q: 'Was liegt in Feld ' + cell + '?', a: OBJ[tgt.id].n, pool: items.map((x) => OBJ[x.id].n), fig, tip: t.tip, why: 'In Feld ' + cell + ' liegt ' + nom(tgt.id) + '.', m: { steps: 2, n: 4 } });
      return t;
    },
    legraster(R) {
      const items = symLayout(R, 6, 5, 5);
      const tgt = R.pick(items);
      const legend = legendOf(R, items);
      const fig = miniFig({ cols: 6, rows: 5, items, caps: false, grid: 'labels', sym: 'abs', legend });
      const cell = cellName(tgt.x, tgt.y);
      const cellPool = [];
      for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) cellPool.push(cellName(x, y));
      if (R.f() < 0.5) {
        return choice(R, {
          q: 'Was liegt in Feld ' + cell + '? Lies die Legende.', a: OBJ[tgt.id].n, pool: items.map((x) => OBJ[x.id].n), fig,
          tip: 'Suche erst das Feld mit Buchstabe und Zahl. Sieh dir das Zeichen dort an und finde es in der Legende.', why: 'In Feld ' + cell + ' liegt ' + nom(tgt.id) + '.', m: { steps: 3, d: 2 },
        });
      }
      return choice(R, {
        q: 'In welchem Feld liegt ' + nom(tgt.id) + '? Lies die Legende.', a: cell, opts: opts4(R, cell, nearCells(R, tgt, 6, 5).concat(cellPool)), fig,
        tip: 'Suche erst in der Legende das Zeichen, dann auf dem Plan. Lies dann Buchstabe und Zahl des Feldes ab.', why: cap1(nom(tgt.id)) + ' liegt in Feld ' + cell + '.', m: { steps: 4, d: 2 },
      });
    },
    typ(R, lv, lo, hi) {
      const x = pickD(R, TYPEN, lo, hi);
      return choice(R, { q: x.q, a: cap1(x.a), opts: R.shuffle([x.a].concat(x.w).map(cap1)), tip: 'Überlege, was auf der Karte unbedingt zu sehen sein muss, und schließe die Karten aus, die das gar nicht zeigen.', why: x.why, m: { steps: 2, d: x.d } });
    },
    leiste(R, lv, lo, hi) {
      const two = hi >= 3; // Leiste über zwei Felder
      const km = two ? R.pick([5, 10]) : R.pick([1, 2]);
      const perCell = two ? km / 2 : km;
      const cols = 6, rows = 5;
      for (let tries = 0; tries < 100; tries++) {
        const items = layout(R, cols, rows, 7);
        const pairs = [];
        items.forEach((a) => items.forEach((b) => {
          if (a === b) return;
          if ((a.x === b.x) !== (a.y === b.y) && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) >= 2 && (a.id < b.id)) pairs.push([a, b, Math.abs(a.x - b.x) + Math.abs(a.y - b.y)]);
        }));
        if (!pairs.length) continue;
        const [a, b, n] = R.pick(pairs);
        const ans = n * perCell;
        const wrong = [n, (n + 1) * perCell, (n - 1) * perCell, n * perCell * 2, n + perCell].filter((v) => v !== ans && v > 0);
        const w3 = R.sample(Array.from(new Set(wrong)), 3);
        if (w3.length < 3) continue;
        const o = R.shuffle([ans].concat(w3)).map((v) => fmtNum(v) + ' km');
        return choice(R, {
          q: 'Wie weit ist es in Wirklichkeit ' + von(a.id) + ' bis ' + zu(b.id) + ' (Luftlinie)?', a: fmtNum(ans) + ' km', opts: o,
          fig: miniFig({ cols, rows, items, grid: 'lines', caps: true, bar: { cells: two ? 2 : 1, km } }),
          tip: 'Die Maßstabsleiste zeigt, wie viele Kilometer in Wirklichkeit eine bestimmte Länge auf dem Plan sind. Zähle, wie oft diese Länge zwischen die beiden Orte passt (Kästchen zählen).',
          why: 'Der Weg von einem Ort zum anderen ist ' + n + ' Kästchen lang, ein Kästchen sind ' + fmtNum(perCell) + ' km: ' + fmtNum(ans) + ' km.', m: { steps: two ? 5 : 4, d: two ? 3 : 2 },
        });
      }
      throw new Error('leiste: kein Plan');
    },
    massstab(R, lv, lo, hi) {
      const sc = pickD(R, MASS, lo, hi);
      const rev = hi >= 5 && R.f() < 0.5;
      const cm = sc.kmPerCm === 0.5 ? R.pick([3, 5, 7, 9]) : R.int(2, 9);
      const fmtKm = (v) => fmtNum(v) + ' km';
      const nTxt = String(sc.n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
      if (!rev) {
        const ans = cm * sc.kmPerCm;
        const wrong = [cm, cm * 10, cm * sc.kmPerCm * 2, cm * sc.kmPerCm / 2, cm * sc.kmPerCm + 1, cm * sc.kmPerCm - 1].filter((v) => v !== ans && v > 0);
        return choice(R, {
          q: 'Der Maßstab einer Karte ist 1 : ' + nTxt + '. Ein Weg ist auf der Karte ' + cm + ' cm lang. Wie lang ist er in Wirklichkeit?', a: fmtKm(ans), opts: R.shuffle([ans].concat(R.sample(Array.from(new Set(wrong)), 3)).map(fmtKm)),
          tip: '1 : ' + nTxt + ' heißt: 1 cm auf der Karte sind ' + nTxt + ' cm in Wirklichkeit. Rechne diese Länge in Kilometer um und nimm sie mal die Zentimeter auf der Karte.',
          why: 'Bei 1 : ' + nTxt + ' ist 1 cm auf der Karte ' + fmtKm(sc.kmPerCm) + ' in Wirklichkeit: ' + cm + ' · ' + fmtNum(sc.kmPerCm) + ' km = ' + fmtKm(ans) + '.', m: { steps: 4, d: sc.d },
        });
      }
      const km = cm * sc.kmPerCm;
      const ans = cm;
      const wrong = [km, cm * 10, cm * 2, cm + 1, Math.max(1, cm - 1), cm * 100].filter((v) => v !== ans && v > 0);
      return choice(R, {
        q: 'Der Maßstab einer Karte ist 1 : ' + nTxt + '. Zwei Orte sind in Wirklichkeit ' + fmtKm(km) + ' voneinander entfernt. Wie viele Zentimeter sind das auf der Karte?', a: fmtNum(ans) + ' cm',
        opts: R.shuffle([ans].concat(R.sample(Array.from(new Set(wrong)), 3)).map((v) => fmtNum(v) + ' cm')),
        tip: '1 : ' + nTxt + ' heißt: 1 cm auf der Karte sind ' + nTxt + ' cm in Wirklichkeit. Überlege, wie viele Kilometer ein Zentimeter ist, und rechne rückwärts.',
        why: 'Bei 1 : ' + nTxt + ' ist 1 cm auf der Karte ' + fmtKm(sc.kmPerCm) + ' in Wirklichkeit, also sind ' + fmtKm(km) + ' genau ' + ans + ' cm.', m: { steps: 5, d: sc.d + 1 },
      });
    },
    kombi(R) {
      const cols = 6, rows = 5;
      for (let tries = 0; tries < 100; tries++) {
        const items = symLayout(R, cols, rows, 5);
        const pairs = [];
        items.forEach((a) => items.forEach((b) => {
          if (a !== b && a.id < b.id && (a.x === b.x) !== (a.y === b.y) && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) >= 2) pairs.push([a, b, Math.abs(a.x - b.x) + Math.abs(a.y - b.y)]);
        }));
        if (!pairs.length) continue;
        const [a, b, n] = R.pick(pairs);
        const km = R.pick([2, 5]);
        const ans = n * km;
        const wrong = [n, (n + 1) * km, (n - 1) * km, n * km * 2].filter((v) => v !== ans && v > 0);
        const w3 = R.sample(Array.from(new Set(wrong)), 3);
        if (w3.length < 3) continue;
        return choice(R, {
          q: 'Lies die Legende. Wie weit ist es in Wirklichkeit ' + von(a.id) + ' bis ' + zu(b.id) + ' (Luftlinie)?', a: fmtNum(ans) + ' km', opts: R.shuffle([ans].concat(w3)).map((v) => fmtNum(v) + ' km'),
          fig: miniFig({ cols, rows, items, grid: 'lines', caps: false, sym: 'abs', legend: legendOf(R, items), bar: { cells: 1, km } }),
          tip: 'Finde erst beide Orte mit Hilfe der Legende. Zähle dann die Kästchen zwischen ihnen und nimm sie mal die Kilometer eines Kästchens (Maßstabsleiste).',
          why: 'Der Weg von einem Ort zum anderen ist ' + n + ' Kästchen lang, ein Kästchen sind ' + km + ' km: ' + ans + ' km.', m: { steps: 7, d: 3 },
        });
      }
      throw new Error('kombi: kein Plan');
    },
  };
  const cellId = (x, y) => 'c' + x + '_' + y;
  A.cellId = cellId;
  /** Nachbarfelder (Ablenker, die knapp daneben liegen) */
  function nearCells(R, it, cols, rows) {
    const out = [];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      const x = it.x + dx, y = it.y + dy;
      if (x >= 0 && y >= 0 && x < cols && y < rows) out.push(cellName(x, y));
    });
    return out;
  }

  /* ======================================================================= Bayern, Deutschland, Europa */
  const BY = 'bayern', DE = 'deutschland', EU = 'europa', WELT = 'welt';
  const rbzById = (id) => A.RBZ.find((r) => r.id === id);
  const landById = (id) => A.LAENDER.find((l) => l.id === id);
  const euById = (id) => A.EUROPA.find((c) => c.id === id);
  const ortName = (id) => A.nameOf(BY, id);
  const ortRbz = (id) => A.ORTE.find((o) => o[0] === id)[1];
  const ortD = (o) => o[2];
  const flussOf = (id) => A.FLUESSE.find((f) => f.id === id);
  const RBZ_NAMES = A.RBZ.map((r) => r.n);
  const LAND_NAMES = A.LAENDER.map((l) => l.n);
  const capName = (id) => A.nameOf(DE, id) || A.nameOf(EU, id);
  const ORT_CLUE_FALLBACK = 'Überlege, in welchem Teil Bayerns die Stadt liegt, und such dort.';
  const ortClue = (id) => A.ORTCLUE[id] || ORT_CLUE_FALLBACK;
  /** Hinweis, der die Antwort nicht enthält (sonst allgemeiner Hinweis) */
  const safeTip = (clue, ans, generic) => (norm(clue).indexOf(norm(ans)) >= 0 ? generic : clue);
  const norm = (x) => String(x).toLowerCase();
  const FL_ALL = A.FLUESSE.map((f) => f.id);
  const KONT_ALL = A.KONTINENTE.map((k) => k.n);
  const BY_WIDE = 2 * HALO_OK_POINT / S_DESIGN; // Mindestabstand zweier Kandidaten-Punkte (Karteneinheiten)

  const KIND_BAYERN = {
    landesh(R) {
      return choice(R, {
        q: 'Wie heißt die Landeshauptstadt von Bayern?', a: 'München', pool: ['Nürnberg', 'Augsburg', 'Regensburg', 'Würzburg', 'Ingolstadt', 'München'],
        fig: { t: 'map', map: BY, hi: [], ring: [], dots: [], lab: [], rv: [], lk: [] }, tip: 'Die Landeshauptstadt ist die größte Stadt Bayerns und liegt an der Isar.', why: 'München ist die Landeshauptstadt von Bayern.', m: { steps: 1, d: 1 },
      });
    },
    tapRbz(R, lv, lo, hi) {
      const r = pickD(R, A.RBZ, lo, hi);
      return tapRegion(R, BY, r.id, A.RBZ.map((x) => x.id), { k: hi <= 1 ? 3 : hi === 2 ? 4 : hi === 3 ? 5 : 7, clue: r.clue, pool: RBZ_NAMES, why: r.n + ' liegt hier.', altq: 'Welcher Regierungsbezirk ist farbig markiert?', m: { steps: 2, d: r.d } });
    },
    nameRbz(R, lv, lo, hi) {
      const r = pickD(R, A.RBZ, lo, hi);
      return nameRegion(R, BY, r.id, RBZ_NAMES, { q: 'Welcher Regierungsbezirk ist farbig markiert?', clue: r.clue, why: 'Der markierte Regierungsbezirk ist ' + r.n + '.', m: { steps: 2, d: r.d } });
    },
    tapCity(R, lv, lo, hi) {
      const o = pickD(R, A.ORTE, lo, hi, ortD);
      const pool = A.ORTE.map((x) => x[0]);
      const cands = sepCands(R, BY, o[0], pool, 3 + Math.min(3, Math.floor(hi / 2)), BY_WIDE);
      if (cands.length < 3) return KIND_BAYERN.cityRbz(R, lv, lo, hi);
      const rb = rbzById(o[1]);
      const t = tapPoint(R, BY, o[0], cands, { clue: ortClue(o[0]), why: ortName(o[0]) + ' liegt hier, in ' + rb.n + '.', m: { steps: 2, d: o[2] } });
      t.alt = KIND_BAYERN.cityRbz(R, lv, o[2], o[2], o[0]);
      return t;
    },
    cityRbz(R, lv, lo, hi, forced) {
      const o = forced ? A.ORTE.find((x) => x[0] === forced) : pickD(R, A.ORTE, lo, hi, ortD);
      const rb = rbzById(o[1]);
      return choice(R, {
        q: 'In welchem Regierungsbezirk liegt ' + ortName(o[0]) + '?', a: rb.n, pool: RBZ_NAMES,
        fig: { t: 'map', map: BY, hi: [], ring: [o[0]], dots: [], lab: [], rv: [], lk: [] }, tip: safeTip(ortClue(o[0]), rb.n, 'Der Ring zeigt die Stadt. Sieh nach, welche Fläche ihn umgibt, und überlege, in welchem Teil Bayerns sie liegt.'), why: ortName(o[0]) + ' liegt in ' + rb.n + '.', m: { steps: 2, d: o[2] },
      });
    },
    sitz(R, lv, lo, hi) {
      const r = pickD(R, A.RBZ, lo, hi);
      const seat = ortName(r.sitz);
      if (R.f() < 0.5) {
        return choice(R, {
          q: 'Welche Stadt ist der Sitz der Regierung von ' + r.n + '?', a: seat, pool: A.ORTE.filter((o) => o[2] <= 3).map((o) => ortName(o[0])),
          tip: r.clue + ' Die Regierung sitzt nicht immer in der größten Stadt des Bezirks.', why: 'Die Regierung von ' + r.n + ' sitzt in ' + seat + '.', m: { steps: 2, d: r.d },
        });
      }
      return choice(R, {
        q: seat + ' ist der Sitz der Regierung. Für welchen Regierungsbezirk?', a: r.n, pool: RBZ_NAMES,
        fig: { t: 'map', map: BY, hi: [], ring: [r.sitz], dots: [], lab: [], rv: [], lk: [] }, tip: safeTip(ortClue(r.sitz), r.n, 'Der Ring zeigt, wo die Stadt liegt. Sieh nach, in welchem Regierungsbezirk der Ring liegt.'), why: seat + ' ist der Sitz der Regierung von ' + r.n + '.', m: { steps: 2, d: r.d },
      });
    },
    tapSitz(R, lv, lo, hi) {
      const r = pickD(R, A.RBZ, lo, hi);
      const seat = ortName(r.sitz);
      const t = tapRegion(R, BY, r.id, A.RBZ.map((x) => x.id), { k: 7, q: 'In ' + seat + ' sitzt die Regierung. Tippe auf den Regierungsbezirk.', clue: r.clue, pool: RBZ_NAMES, why: seat + ' ist der Sitz der Regierung von ' + r.n + '.', m: { steps: 3, d: r.d } });
      t.alt.q = seat + ' ist der Sitz der Regierung. Welcher Regierungsbezirk ist farbig markiert?';
      return t;
    },
    fluss(R, lv, lo, hi) {
      const f = pickD(R, A.FLUESSE, lo, hi);
      return choice(R, {
        q: 'Welcher Fluss ist markiert?', a: f.n, opts: opts4(R, f.n, A.FLUESSE.map((x) => x.n)),
        fig: { t: 'map', map: BY, hi: [], ring: [], dots: [], lab: [], rv: FL_ALL, rvHi: f.id, lk: [] },
        tip: FLUSS_CLUE[f.id], why: 'Der markierte Fluss ist ' + FL_NOM[f.id] + '.', m: { steps: 2, d: f.d },
      });
    },
    stadtFluss(R, lv, lo, hi) {
      const pairs = [];
      A.FLUESSE.forEach((f) => f.orte.forEach((o) => pairs.push({ f, o, d: Math.max(f.d, ortDOf(o)) })));
      const x = pickD(R, pairs, lo, hi);
      return choice(R, {
        q: 'An welchem Fluss liegt ' + ortName(x.o) + '?', a: x.f.n, opts: opts4(R, x.f.n, A.FLUESSE.map((q) => q.n)),
        fig: { t: 'map', map: BY, hi: [], ring: [x.o], dots: [], lab: [], rv: FL_ALL, lk: [] }, tip: 'Die Stadt ist als Ring markiert. Sieh nach, welche der blauen Linien in ihrer Nähe verläuft.', why: ortName(x.o) + ' liegt an ' + FL_DAT[x.f.id] + '.', m: { steps: 2, d: x.d },
      });
    },
    muend(R, lv, lo, hi) {
      const L = [{ f: 'F_IS', q: 'die Isar', d: 2 }, { f: 'F_IN', q: 'der Inn', d: 3 }, { f: 'F_LE', q: 'der Lech', d: 4 }, { f: 'F_MA', q: 'der Main', d: 3 }];
      const x = pickD(R, L, lo, hi);
      const a = x.f === 'F_MA' ? 'Rhein' : 'Donau';
      return choice(R, {
        q: 'In welchen Fluss mündet ' + x.q + '?', a, opts: R.shuffle(['Donau', 'Rhein', 'Elbe', 'Weser']),
        fig: { t: 'map', map: BY, hi: [], ring: [], dots: [], lab: [], rv: FL_ALL, rvHi: x.f, lk: [] },
        tip: 'Auf der Karte siehst du, in welche Richtung der Fluss fließt. Er mündet in einen größeren Fluss, den du auf der Bayernkarte kennst, oder verlässt Bayern.', why: cap1(x.q) + ' mündet in den Fluss ' + a + '.', m: { steps: 3, d: x.d },
      });
    },
    gebirge(R, lv, lo, hi) {
      const g = pickD(R, A.GEBIRGE, lo, hi);
      return nameMarker(R, BY, g.id, A.GEBIRGE.map((x) => x.n), { q: 'Welches Gebirge liegt an der markierten Stelle?', clue: g.clue, why: 'Die markierte Stelle liegt im Gebirge ' + g.n + '.', m: { steps: 2, d: g.d } });
    },
    tapGebirge(R, lv, lo, hi) {
      const g = pickD(R, A.GEBIRGE, lo, hi);
      const cands = sepCands(R, BY, g.id, A.GEBIRGE.map((x) => x.id), 3, BY_WIDE);
      if (cands.length < 3) return KIND_BAYERN.gebirge(R, lv, lo, hi);
      const t = tapPoint(R, BY, g.id, cands, { q: 'Tippe auf das Gebirge ' + g.n + '. Die Punkte zeigen die Mitte der Gebirge.', clue: g.clue, why: g.n + ' liegt hier.', m: { steps: 2, d: g.d } });
      t.alt = nameMarker(R, BY, g.id, A.GEBIRGE.map((x) => x.n), { q: 'Welches Gebirge liegt an der markierten Stelle?', clue: g.clue, why: t.why, m: { steps: 2, d: g.d } });
      return t;
    },
    see(R, lv, lo, hi) {
      const s = pickD(R, A.SEEN, lo, hi);
      return choice(R, {
        q: 'Welcher See ist markiert?', a: s.n, opts: R.shuffle(A.SEEN.map((x) => x.n)),
        fig: { t: 'map', map: BY, hi: [], ring: [s.id], dots: [], lab: [], rv: [], lk: A.SEEN.map((x) => x.id) }, tip: SEE_CLUE[s.id], why: 'Der markierte See ist der ' + s.n + '.', m: { steps: 2, d: s.d },
      });
    },
    zugspitze(R) {
      const o = R.shuffle(['2962 m', '2692 m', '2296 m', '3962 m']);
      return choice(R, {
        q: 'Wie hoch ist die Zugspitze, der höchste Berg Deutschlands?', a: '2962 m', opts: o,
        tip: 'Sie ist ein Berg in den Alpen und fast dreitausend Meter hoch, aber noch keine dreitausend.', why: 'Die Zugspitze ist 2962 m hoch.', m: { steps: 1, d: 4 },
      });
    },
    nachbar(R, lv, lo, hi) {
      if (R.f() < 0.5) {
        const a = R.pick(['L_BW', 'L_HE', 'L_TH', 'L_SN']);
        const wrong = A.LAENDER.filter((l) => l.id !== 'L_BY' && A.BY_NACHBARN.indexOf(l.id) < 0).map((l) => l.n);
        return choice(R, {
          q: 'Welches Bundesland grenzt an Bayern?', a: landById(a).n, opts: R.shuffle([landById(a).n].concat(R.sample(wrong, 3))), fig: { t: 'map', map: DE, hi: ['L_BY'], ring: [], dots: [], lab: [], rv: [], lk: [] },
          tip: 'Schau auf die Deutschlandkarte: Bayern liegt ganz im Süden. Welche Länder berühren seine Grenze im Westen und im Norden?', why: landById(a).n + ' grenzt an Bayern.', m: { steps: 2, d: 3 },
        });
      }
      const a = R.pick(['C_AT', 'C_CZ']);
      const nm = (id) => euById(id).n;
      return choice(R, {
        q: 'Welcher Staat grenzt an Bayern?', a: nm(a), opts: R.shuffle([nm(a)].concat(R.sample(A.BY_KEINE.map(nm), 3))), fig: { t: 'map', map: BY, hi: [], ring: [], dots: [], lab: [], rv: [], lk: [] },
        tip: 'Auf der Bayernkarte sind die Nachbarländer als graue Flächen zu sehen. Bayern grenzt im Süden und im Osten an andere Staaten.', why: nm(a) + ' grenzt an Bayern.', m: { steps: 2, d: 2 },
      });
    },
    rbzNicht(R, lv, lo, hi) {
      const cand = A.RBZ.filter((r) => r.nb.length >= 3 && r.nb.length < 6);
      const r = pickD(R, cand, lo, hi);
      const non = A.RBZ.filter((x) => x.id !== r.id && r.nb.indexOf(x.id) < 0);
      const a = R.pick(non);
      const ns = R.sample(r.nb.map((id) => rbzById(id)), 3);
      return choice(R, {
        q: 'Welcher Regierungsbezirk grenzt NICHT an ' + r.n + '?', a: a.n, opts: R.shuffle([a.n].concat(ns.map((x) => x.n))),
        fig: { t: 'map', map: BY, hi: [r.id], ring: [], dots: [], lab: [], rv: [], lk: [] },
        tip: 'Suche den markierten Regierungsbezirk und sieh nach, welche Bezirke an seiner Grenze liegen. Drei der vier Möglichkeiten berühren ihn.', why: a.n + ' grenzt nicht an ' + r.n + '.', m: { steps: 4, d: Math.max(r.d, a.d) },
      });
    },
  };
  const FL_NOM = { F_DO: 'die Donau', F_MA: 'der Main', F_IS: 'die Isar', F_IN: 'der Inn', F_LE: 'der Lech', F_RH: 'der Rhein', F_EL: 'die Elbe' };
  const FL_DAT = { F_DO: 'der Donau', F_MA: 'dem Main', F_IS: 'der Isar', F_IN: 'dem Inn', F_LE: 'dem Lech' };
  const ortDOf = (id) => (A.ORTE.find((o) => o[0] === id) || [0, 0, 3])[2];
  const FLUSS_CLUE = {
    F_DO: 'Es ist der längste Fluss Bayerns; er fließt von Westen nach Osten durch den Süden.', F_MA: 'Er fließt durch den Norden Bayerns, in Franken, und verlässt es im Westen.',
    F_IS: 'Er fließt von den Alpen aus nach Norden und durch die Landeshauptstadt.', F_IN: 'Er kommt aus Österreich, fließt durch Oberbayern und verlässt Bayern im Osten.',
    F_LE: 'Er fließt von den Alpen aus nach Norden, im Westen der Isar.',
  };
  const SEE_CLUE = {
    E_CHI: 'Er wird das „Bayerische Meer“ genannt und liegt im Südosten.', E_STA: 'Er liegt südlich der Landeshauptstadt und ist lang und schmal.',
    E_AMM: 'Er liegt westlich von München und ist kleiner als sein Nachbar im Osten.', E_BOD: 'Er liegt ganz im Südwesten und gehört zu mehreren Staaten.',
  };

  const nbOf = (id) => landById(id).nb;
  const lNames = (ids) => ids.map((i) => landById(i).n);
  const KIND_LAND = {
    capDE(R) {
      return choice(R, { q: 'Wie heißt die Hauptstadt von Deutschland?', a: 'Berlin', pool: ['Berlin', 'München', 'Hamburg', 'Köln', 'Frankfurt', 'Stuttgart'], tip: 'Es ist die größte Stadt Deutschlands und zugleich ein eigenes Bundesland im Osten.', why: 'Berlin ist die Hauptstadt von Deutschland.', m: { steps: 1, d: 1 } });
    },
    tapLand(R, lv, lo, hi) {
      const l = pickD(R, A.LAENDER, lo, hi);
      return tapRegion(R, DE, l.id, A.LAENDER.map((x) => x.id), { k: hi <= 1 ? 4 : hi === 2 ? 6 : hi === 3 ? 9 : hi === 4 ? 12 : 16, clue: l.clue, pool: LAND_NAMES, altq: 'Welches Bundesland ist farbig markiert?', why: l.n + ' liegt hier.', m: { steps: 2, d: l.d } });
    },
    nameLand(R, lv, lo, hi) {
      const l = pickD(R, A.LAENDER, lo, hi);
      return nameRegion(R, DE, l.id, LAND_NAMES, { q: 'Welches Bundesland ist farbig markiert?', clue: l.clue, why: 'Das markierte Bundesland ist ' + l.n + '.', m: { steps: 2, d: l.d } });
    },
    capLand(R, lv, lo, hi) {
      const L = A.LAENDER.filter((l) => A.STADTSTAATEN.indexOf(l.id) < 0);
      const l = pickD(R, L, lo, hi);
      const caps = L.map((x) => capName(x.cap));
      if (R.f() < 0.5) {
        return choice(R, {
          q: 'Wie heißt die Hauptstadt von ' + l.n + '?', a: capName(l.cap), pool: caps, fig: { t: 'map', map: DE, hi: [l.id], ring: [], dots: [], lab: [], rv: [], lk: [] },
          tip: l.clue, why: capName(l.cap) + ' ist die Hauptstadt von ' + l.n + '.', m: { steps: 2, d: l.d },
        });
      }
      return choice(R, {
        q: capName(l.cap) + ' ist eine Landeshauptstadt. Von welchem Bundesland?', a: l.n, pool: L.map((x) => x.n), fig: { t: 'map', map: DE, hi: [], ring: [l.cap], dots: [], lab: [], rv: [], lk: [] },
        tip: 'Die Stadt ist als Ring markiert. Sieh nach, in welchem Bundesland der Ring liegt.', why: capName(l.cap) + ' ist die Hauptstadt von ' + l.n + '.', m: { steps: 2, d: l.d },
      });
    },
    tapCap(R, lv, lo, hi) {
      const L = A.LAENDER.filter((l) => A.STADTSTAATEN.indexOf(l.id) < 0);
      const l = pickD(R, L, lo, hi);
      const cands = sepCands(R, DE, l.cap, L.map((x) => x.cap), 4, BY_WIDE);
      if (cands.length < 3) return KIND_LAND.capLand(R, lv, lo, hi);
      const t = tapPoint(R, DE, l.cap, cands, { q: 'Tippe auf die Landeshauptstadt von ' + l.n + '.', clue: l.clue, why: capName(l.cap) + ' ist die Hauptstadt von ' + l.n + '.', m: { steps: 3, d: l.d } });
      t.alt = choice(R, { q: 'Wie heißt die Hauptstadt von ' + l.n + '?', a: capName(l.cap), pool: L.map((x) => capName(x.cap)), fig: { t: 'map', map: DE, hi: [l.id], ring: [], dots: [], lab: [], rv: [], lk: [] }, tip: l.clue, why: t.why, m: { steps: 2, d: l.d } });
      return t;
    },
    tapSea(R) {
      const s = R.pick(['S_NS', 'S_OS']);
      const nm = A.nameOf(DE, s);
      const t = tapRegion(R, DE, s, ['S_NS', 'S_OS'], { q: 'Tippe auf die ' + nm + '.', clue: s === 'S_NS' ? 'Sie liegt im Nordwesten, bei den Niederlanden und Dänemark.' : 'Sie liegt im Nordosten, bei Polen und Mecklenburg-Vorpommern.', pool: ['Nordsee', 'Ostsee', 'Mittelmeer', 'Schwarzes Meer'], altq: 'Welches Meer ist markiert?', why: nm + ' liegt hier.', m: { steps: 2, d: 1 } });
      t.alt.a = nm; t.alt.an = nm;
      t.alt.opts = R.shuffle(['Nordsee', 'Ostsee', 'Mittelmeer', 'Schwarzes Meer']);
      return t;
    },
    meerLand(R) {
      const f = R.int(0, 2);
      let q, a, wrong, tip, why;
      const pool = (pred) => A.LAENDER.filter(pred).map((l) => l.n);
      if (f === 0) { q = 'Welches Bundesland liegt an der Ostsee, aber nicht an der Nordsee?'; a = 'Mecklenburg-Vorpommern'; wrong = pool((l) => !l.meer && A.STADTSTAATEN.indexOf(l.id) < 0); tip = 'Die Ostsee liegt im Nordosten Deutschlands. Ein Bundesland dort liegt an ihr, aber nicht an der Nordsee.'; why = 'Mecklenburg-Vorpommern liegt an der Ostsee.'; }
      else if (f === 1) { q = 'Welches Bundesland liegt an der Nordsee, aber nicht an der Ostsee?'; a = 'Niedersachsen'; wrong = pool((l) => !l.meer && A.STADTSTAATEN.indexOf(l.id) < 0); tip = 'Die Nordsee liegt im Nordwesten Deutschlands. Das Bundesland an ihr hat viele Nachbarn und umschließt ein Stadtbundesland.'; why = 'Niedersachsen liegt an der Nordsee.'; }
      else { q = 'Welches Bundesland liegt an der Nordsee und an der Ostsee?'; a = 'Schleswig-Holstein'; wrong = pool((l) => !l.meer && A.STADTSTAATEN.indexOf(l.id) < 0); tip = 'Es liegt ganz im Norden, zwischen den beiden Meeren, und grenzt an Dänemark.'; why = 'Schleswig-Holstein liegt zwischen Nordsee und Ostsee.'; }
      return choice(R, { q, a, opts: R.shuffle([a].concat(R.sample(wrong, 3))), fig: { t: 'map', map: DE, hi: [], ring: [], dots: [], lab: [], rv: [], lk: [] }, tip, why, m: { steps: 2, d: f === 2 ? 3 : 2 } });
    },
    fluss(R, lv, lo, hi) {
      const f = pickD(R, A.DE_FLUESSE, lo, hi);
      return choice(R, {
        q: 'Welcher Fluss ist markiert?', a: f.n, opts: R.shuffle(A.DE_FLUESSE.map((x) => x.n)),
        fig: { t: 'map', map: DE, hi: [], ring: [], dots: [], lab: [], rv: A.DE_FLUESSE.map((x) => x.id), rvHi: f.id, lk: [] }, tip: DE_FLUSS_CLUE[f.id], why: 'Der markierte Fluss ist ' + FL_NOM[f.id] + '.', m: { steps: 2, d: f.d },
      });
    },
    muendMeer(R) {
      const L = [{ q: 'die Elbe', a: 'Nordsee', d: 3 }, { q: 'der Rhein', a: 'Nordsee', d: 3 }, { q: 'die Donau', a: 'Schwarze Meer', d: 4 }];
      const x = R.pick(L);
      return choice(R, {
        q: 'In welches Meer mündet ' + x.q + '?', a: x.a === 'Nordsee' ? 'in die Nordsee' : 'in das Schwarze Meer', opts: R.shuffle(['in die Nordsee', 'in die Ostsee', 'in das Mittelmeer', 'in das Schwarze Meer']),
        tip: 'Verfolge den Fluss auf der Karte. Ein Fluss fließt immer bergab, bis er in ein Meer mündet.' + (x.q === 'die Donau' ? ' Sie fließt aus Deutschland heraus nach Osten.' : ''),
        fig: x.q === 'die Donau' ? null : { t: 'map', map: DE, hi: [], ring: [], dots: [], lab: [], rv: ['F_RH', 'F_EL', 'F_DO', 'F_MA'], rvHi: x.q === 'der Rhein' ? 'F_RH' : 'F_EL', lk: [] },
        why: cap1(x.q) + ' mündet ' + (x.a === 'Nordsee' ? 'in die Nordsee' : 'in das Schwarze Meer') + '.', m: { steps: 3, d: x.d },
      });
    },
    stadtstaat(R) {
      const a = R.pick(A.STADTSTAATEN);
      const wrong = A.LAENDER.filter((l) => A.STADTSTAATEN.indexOf(l.id) < 0).map((l) => l.n);
      return choice(R, { q: 'Welches Bundesland ist ein Stadtstaat, also eine Stadt, die zugleich ein Bundesland ist?', a: landById(a).n, opts: R.shuffle([landById(a).n].concat(R.sample(wrong, 3))),
        tip: 'Es gibt drei Stadtstaaten: zwei im Norden und einen im Osten. Sie heißen wie ihre Stadt.', why: landById(a).n + ' ist ein Stadtstaat.', m: { steps: 2, d: 2 } });
    },
    nbLand(R, lv, lo, hi) {
      const l = pickD(R, A.LAENDER, lo, hi);
      const nb = l.nb;
      const nonnb = A.LAENDER.filter((x) => x.id !== l.id && nb.indexOf(x.id) < 0);
      const fig = { t: 'map', map: DE, hi: [l.id], ring: [], dots: [], lab: [], rv: [], lk: [] };
      if (nb.length === 1) {
        const a = landById(nb[0]);
        return choice(R, { q: 'Welches Bundesland ist der einzige Nachbar von ' + l.n + '?', a: a.n, opts: R.shuffle([a.n].concat(R.sample(nonnb, 3).map((x) => x.n))), fig,
          tip: 'Das markierte Bundesland liegt ganz in einem anderen. Sieh nach, welches es ist.', why: a.n + ' ist der einzige Nachbar von ' + l.n + '.', m: { steps: 3, d: l.d } });
      }
      const a = landById(R.pick(nb));
      return choice(R, { q: 'Welches Bundesland grenzt an ' + l.n + '?', a: a.n, opts: R.shuffle([a.n].concat(R.sample(nonnb, 3).map((x) => x.n))), fig,
        tip: 'Das Bundesland ist markiert. Sieh nach, welche Länder seine Grenze berühren. Drei der Möglichkeiten sind weit weg.', why: a.n + ' grenzt an ' + l.n + '.', m: { steps: 3, d: l.d } });
    },
    nbNicht(R, lv, lo, hi) {
      const C = A.LAENDER.filter((l) => l.nb.length >= 3 && l.nb.length < 9);
      const l = pickD(R, C, lo, hi);
      const non = A.LAENDER.filter((x) => x.id !== l.id && l.nb.indexOf(x.id) < 0);
      const a = R.pick(non);
      return choice(R, { q: 'Welches Bundesland grenzt NICHT an ' + l.n + '?', a: a.n, opts: R.shuffle([a.n].concat(R.sample(l.nb.map(landById), 3).map((x) => x.n))), fig: { t: 'map', map: DE, hi: [l.id], ring: [], dots: [], lab: [], rv: [], lk: [] },
        tip: 'Sieh dir die Grenzen des markierten Landes an. Drei Länder berühren es, eines liegt woanders.', why: a.n + ' grenzt nicht an ' + l.n + '.', m: { steps: 4, d: Math.max(l.d, a.d) } });
    },
    landStaat(R, lv, lo, hi) {
      const ls = Object.keys(A.LAND_STAAT);
      const l = landById(R.pick(ls));
      const mine = A.LAND_STAAT[l.id];
      const sn = (id) => A.DE_NACHBARN.find((s) => s.id === id).n;
      const a = R.pick(mine);
      const wrong = A.DE_NACHBARN.filter((s) => mine.indexOf(s.id) < 0 && !(l.id === 'L_BW' && s.id === 'C_AT') && !(l.id === 'L_BY' && s.id === 'C_CH')).map((s) => s.n);
      return choice(R, { q: 'An welchen Staat grenzt ' + l.n + '?', a: sn(a), opts: R.shuffle([sn(a)].concat(R.sample(wrong, 3))), fig: { t: 'map', map: DE, hi: [l.id], ring: [], dots: [], lab: [], rv: [], lk: [] },
        tip: 'Das Bundesland ist markiert. Sieh nach, an welcher Seite es an die grau gezeichneten Nachbarstaaten stößt.', why: l.n + ' grenzt an ' + sn(a) + '.', m: { steps: 3, d: Math.max(l.d, A.DE_NACHBARN.find((s) => s.id === a).d) } });
    },
    staatLand(R) {
      // Staaten mit genau einem Bundesland an der Grenze: eindeutig
      const one = A.DE_NACHBARN.filter((s) => Object.keys(A.LAND_STAAT).filter((l) => A.LAND_STAAT[l].indexOf(s.id) >= 0).length === 1);
      const s = R.pick(one);
      const lid = Object.keys(A.LAND_STAAT).find((l) => A.LAND_STAAT[l].indexOf(s.id) >= 0);
      const wrong = A.LAENDER.filter((l) => l.id !== lid && !(s.id === 'C_AT' && l.id === 'L_BW') && !(s.id === 'C_CH' && l.id === 'L_BY')).map((l) => l.n);
      return choice(R, { q: 'Welches Bundesland grenzt an ' + s.n + '?', a: landById(lid).n, opts: R.shuffle([landById(lid).n].concat(R.sample(wrong, 3))),
        tip: 'Sieh dir den Staat auf der Deutschlandkarte an: An welcher Seite Deutschlands liegt er, und welches Bundesland liegt dort ganz außen?', why: landById(lid).n + ' grenzt an ' + s.n + '.', m: { steps: 4, d: Math.max(s.d, landById(lid).d) } });
    },
    tapStaat(R, lv, lo, hi) {
      const s = pickD(R, A.DE_NACHBARN, lo, hi);
      return tapRegion(R, DE, s.id, A.DE_NACHBARN.map((x) => x.id), { k: hi <= 2 ? 5 : 9, q: 'Tippe auf den Nachbarstaat ' + s.n + '.', clue: DE_STAAT_CLUE[s.id], pool: A.DE_NACHBARN.map((x) => x.n), altq: 'Welcher Nachbarstaat Deutschlands ist farbig markiert?', why: s.n + ' liegt hier.', m: { steps: 2, d: s.d } });
    },
  };
  const DE_FLUSS_CLUE = {
    F_RH: 'Er fließt im Westen Deutschlands von Süden nach Norden.', F_EL: 'Er fließt im Osten, an Dresden, Magdeburg und Hamburg vorbei, zur Nordsee.',
    F_DO: 'Er entsteht im Südwesten und fließt dann nach Osten aus Deutschland heraus.', F_MA: 'Er fließt in der Mitte von Osten nach Westen und mündet in den Rhein.',
  };
  const DE_STAAT_CLUE = {
    C_DK: 'Er liegt im Norden, nördlich von Schleswig-Holstein.', C_PL: 'Er liegt im Osten, hinter Brandenburg und Sachsen.', C_CZ: 'Er liegt im Südosten, hinter Sachsen und dem Bayerischen Wald.',
    C_AT: 'Er liegt im Süden, hinter den Bayerischen Alpen.', C_CH: 'Er liegt im Süden, südlich von Baden-Württemberg.', C_FR: 'Er liegt im Westen, westlich von Baden-Württemberg und dem Saarland.',
    C_LU: 'Er ist sehr klein und liegt im Westen, südlich von Belgien.', C_BE: 'Er liegt im Westen, westlich von Nordrhein-Westfalen.', C_NL: 'Er liegt im Nordwesten, westlich von Niedersachsen.',
  };

  /** Meere und Ozeane mit Artikel in den drei Fällen, die in den Texten vorkommen (Wer/Was, Wen/Was, Wo): „der Atlantische Ozean“, „den Atlantischen Ozean“, „im Atlantischen Ozean“ */
  const WASSER = {
    O_AT: ['der Atlantische Ozean', 'den Atlantischen Ozean', 'im Atlantischen Ozean'], O_PA: ['der Pazifische Ozean', 'den Pazifischen Ozean', 'im Pazifischen Ozean'], O_IN: ['der Indische Ozean', 'den Indischen Ozean', 'im Indischen Ozean'],
    S_AT: ['der Atlantische Ozean', 'den Atlantischen Ozean', 'im Atlantischen Ozean'], S_NS: ['die Nordsee', 'die Nordsee', 'in der Nordsee'], S_OS: ['die Ostsee', 'die Ostsee', 'in der Ostsee'], S_MM: ['das Mittelmeer', 'das Mittelmeer', 'im Mittelmeer'],
  };
  A.WASSER = WASSER;
  const seaNear = (a, b) => A.EU_SEA.some((p) => p.indexOf(a) >= 0 && p.indexOf(b) >= 0);
  const euNames = (ids) => ids.map((i) => euById(i).n);
  const EU_NAMES = A.EUROPA.map((c) => c.n);
  const EU_CAPS = A.EUROPA.filter((c) => !c.nocap).map((c) => A.nameOf(EU, c.cap));
  const EU_TAP = A.EUROPA.filter((c) => c.g === 1);
  const WORLD = { t: 'map', map: WELT, hi: [], ring: [], dots: [], lab: [], rv: [], lk: [] };
  const KIND_EUROPA = {
    tapKont(R, lv, lo, hi) {
      const k = pickD(R, A.KONTINENTE, lo, hi);
      const cands = A.KONTINENTE.map((x) => x.id);
      return tapRegion(R, WELT, k.id, cands, { k: hi <= 1 ? 3 : 7, q: 'Tippe auf den Kontinent ' + k.n + '.', clue: A.CLUE[k.id], pool: KONT_ALL, altq: 'Welcher Kontinent ist farbig markiert?', why: k.n + ' liegt hier.', m: { steps: 2, d: k.d } });
    },
    nameKont(R, lv, lo, hi) {
      const k = pickD(R, A.KONTINENTE, lo, hi);
      return nameRegion(R, WELT, k.id, KONT_ALL, { q: 'Welcher Kontinent ist farbig markiert?', clue: A.CLUE[k.id], why: 'Der markierte Kontinent ist ' + k.n + '.', m: { steps: 2, d: k.d } });
    },
    ozean(R, lv, lo, hi) {
      const o = pickD(R, A.OZEANE, lo, hi);
      return choice(R, {
        q: 'Welcher Ozean ist mit dem Ring markiert?', a: o.n, opts: R.shuffle(A.OZEANE.map((x) => x.n).concat(['Mittelmeer'])), fig: { t: 'map', map: WELT, hi: [], ring: [o.id], dots: [], lab: [], rv: [], lk: [] },
        tip: A.CLUE[o.id], why: 'Der markierte Ozean ist ' + WASSER[o.id][0] + '.', m: { steps: 2, d: o.d },
      });
    },
    tapOzean(R, lv, lo, hi) {
      const o = pickD(R, A.OZEANE, lo, hi);
      const t = tapPoint(R, WELT, o.id, A.OZEANE.map((x) => x.id), { q: 'Tippe auf ' + WASSER[o.id][1] + '. Die Punkte liegen mitten in den Ozeanen.', clue: A.CLUE[o.id], why: cap1(WASSER[o.id][0]) + ' liegt hier.', m: { steps: 2, d: o.d } });
      t.alt = KIND_EUROPA.ozean(R, lv, o.d, o.d);
      t.alt.q = 'Welcher Ozean ist mit dem Ring markiert?';
      t.alt.a = o.n; t.alt.an = o.n; t.alt.fig.ring = [o.id]; t.alt.tip = A.CLUE[o.id]; t.alt.why = 'Der Ring liegt ' + WASSER[o.id][2] + '.';
      return t;
    },
    tapLand(R, lv, lo, hi) {
      const c = pickD(R, EU_TAP, lo, hi);
      return tapRegion(R, EU, c.id, EU_TAP.map((x) => x.id), { k: hi <= 1 ? 4 : hi === 2 ? 6 : hi === 3 ? 9 : 15, clue: A.CLUE[c.id], pool: EU_NAMES, altq: 'Welcher Staat ist farbig markiert?', why: c.n + ' liegt hier.', m: { steps: 2, d: c.d } });
    },
    nameLand(R, lv, lo, hi) {
      const c = pickD(R, A.EUROPA, lo, hi);
      return nameRegion(R, EU, c.id, EU_NAMES, { q: 'Welcher Staat ist farbig markiert?', clue: A.CLUE[c.id], why: 'Der markierte Staat ist ' + c.n + '.', m: { steps: 2, d: c.d } });
    },
    capEu(R, lv, lo, hi) {
      const c = pickD(R, A.EUROPA.filter((x) => !x.nocap), lo, hi);
      const cn = A.nameOf(EU, c.cap);
      if (R.f() < 0.5) {
        return choice(R, { q: 'Wie heißt die Hauptstadt von ' + c.n + '?', a: cn, pool: EU_CAPS, fig: { t: 'map', map: EU, hi: [c.id], ring: [], dots: [], lab: [], rv: [], lk: [] }, tip: A.CLUE[c.id], why: cn + ' ist die Hauptstadt von ' + c.n + '.', m: { steps: 2, d: c.d } });
      }
      return choice(R, { q: cn + ' ist eine Hauptstadt. Von welchem Staat?', a: c.n, pool: EU_NAMES, fig: { t: 'map', map: EU, hi: [], ring: [c.cap], dots: [], lab: [], rv: [], lk: [] }, tip: 'Die Stadt ist als Ring markiert. Sieh nach, in welchem Staat der Ring liegt.', why: cn + ' ist die Hauptstadt von ' + c.n + '.', m: { steps: 2, d: c.d } });
    },
    tapCapEu(R, lv, lo, hi) {
      const c = pickD(R, A.EUROPA.filter((x) => !x.nocap), lo, hi);
      const cn = A.nameOf(EU, c.cap);
      const cands = sepCands(R, EU, c.cap, A.EUROPA.filter((x) => !x.nocap).map((x) => x.cap), 4, BY_WIDE);
      if (cands.length < 3) return KIND_EUROPA.capEu(R, lv, lo, hi);
      const t = tapPoint(R, EU, c.cap, cands, { q: 'Tippe auf die Hauptstadt von ' + c.n + '.', clue: A.CLUE[c.id], why: cn + ' ist die Hauptstadt von ' + c.n + '.', m: { steps: 3, d: c.d } });
      t.alt = choice(R, { q: 'Wie heißt die Hauptstadt von ' + c.n + '?', a: cn, pool: EU_CAPS, fig: { t: 'map', map: EU, hi: [c.id], ring: [], dots: [], lab: [], rv: [], lk: [] }, tip: A.CLUE[c.id], why: t.why, m: { steps: 2, d: c.d } });
      return t;
    },
    meer(R, lv, lo, hi) {
      const s = pickD(R, A.MEERE, lo, hi);
      return choice(R, { q: 'Welches Gewässer ist mit dem Ring markiert?', a: s.n, opts: R.shuffle(A.MEERE.map((x) => x.n)), fig: { t: 'map', map: EU, hi: [], ring: [s.id], dots: [], lab: [], rv: [], lk: [] },
        tip: A.CLUE[s.id], why: 'Der Ring liegt ' + WASSER[s.id][2] + '.', m: { steps: 2, d: s.d } });
    },
    tapMeer(R, lv, lo, hi) {
      const s = pickD(R, A.MEERE, lo, hi);
      const t = tapPoint(R, EU, s.id, A.MEERE.map((x) => x.id), { q: 'Tippe auf ' + WASSER[s.id][1] + '. Die Punkte liegen mitten im Wasser.', clue: A.CLUE[s.id], why: cap1(WASSER[s.id][0]) + ' liegt hier.', m: { steps: 2, d: s.d } });
      t.alt = KIND_EUROPA.meer(R, lv, s.d, s.d);
      t.alt.a = s.n; t.alt.an = s.n; t.alt.fig.ring = [s.id]; t.alt.tip = A.CLUE[s.id]; t.alt.why = 'Der Ring liegt ' + WASSER[s.id][2] + '.';
      return t;
    },
    nbEu(R, lv, lo, hi) {
      const C = A.EUROPA.filter((c) => c.id !== 'C_GB' && c.id !== 'C_IE' && A.EU_NB[c.id].length >= 1);
      const c = pickD(R, C, lo, hi);
      const nb = A.EU_NB[c.id];
      const non = A.EUROPA.filter((x) => x.id !== c.id && nb.indexOf(x.id) < 0 && x.id !== 'C_GB' && x.id !== 'C_IE' && !seaNear(c.id, x.id));
      const a = euById(R.pick(nb));
      return choice(R, { q: 'Welcher Staat grenzt an ' + c.n + '?', a: a.n, opts: R.shuffle([a.n].concat(R.sample(non, 3).map((x) => x.n))), fig: { t: 'map', map: EU, hi: [c.id], ring: [], dots: [], lab: [], rv: [], lk: [] },
        tip: 'Der Staat ist markiert. Sieh nach, welche Länder seine Grenze berühren. Drei der Möglichkeiten sind weit weg.', why: a.n + ' grenzt an ' + c.n + '.', m: { steps: 3, d: Math.max(c.d, a.d) } });
    },
    nbEuNicht(R, lv, lo, hi) {
      const C = A.EUROPA.filter((c) => c.id !== 'C_GB' && c.id !== 'C_IE' && A.EU_NB[c.id].length >= 3);
      const c = pickD(R, C, lo, hi);
      const nb = A.EU_NB[c.id];
      const non = A.EUROPA.filter((x) => x.id !== c.id && nb.indexOf(x.id) < 0 && x.id !== 'C_GB' && x.id !== 'C_IE' && !seaNear(c.id, x.id));
      const a = R.pick(non);
      return choice(R, { q: 'Welcher Staat grenzt NICHT an ' + c.n + '?', a: a.n, opts: R.shuffle([a.n].concat(R.sample(nb.map(euById), 3).map((x) => x.n))), fig: { t: 'map', map: EU, hi: [c.id], ring: [], dots: [], lab: [], rv: [], lk: [] },
        tip: 'Sieh dir die Grenzen des markierten Staates an. Drei der Staaten berühren ihn, einer liegt woanders.', why: a.n + ' grenzt nicht an ' + c.n + '.', m: { steps: 4, d: Math.max(c.d, a.d) } });
    },
  };

  /* ======================================================================= Fertigkeiten und Stufen */
  /** Stufentafel: je Stufe eine Liste [Art, kleinste, größte Bekanntheitsstufe]; die Fenster legen fest, wie schwer die Beispiele sind. */
  const LV = {
    atrichtung: [
      [['sun', 1, 1], ['rose4', 1, 1], ['opp4', 1, 1]],
      [['dir8', 1, 2]],
      [['adj', 1, 1]],
      [['turn', 1, 3]],
      [['between', 1, 3]],
      [['route', 1, 3]],
      [['rot', 1, 2]],
      [['route', 4, 4]],
    ],
    atkarte: [
      [['farbe', 1, 1]],
      [['legende', 1, 1], ['typ', 1, 2]],
      [['raster', 1, 1]],
      [['legraster', 1, 1]],
      [['leiste', 1, 2], ['massstab', 2, 2]],
      [['leiste', 3, 3], ['massstab', 3, 3]],
      [['massstab', 4, 5]],
      [['kombi', 1, 1]],
    ],
    atbayern: [
      [['landesh', 1, 1], ['tapRbz', 1, 1], ['tapCity', 1, 1]],
      [['tapRbz', 1, 2], ['nameRbz', 1, 2], ['nachbar', 1, 1]],
      [['tapCity', 1, 2], ['nameRbz', 2, 3], ['gebirge', 1, 3]],
      [['cityRbz', 1, 3], ['stadtFluss', 1, 3], ['see', 1, 3], ['tapRbz', 2, 3], ['zugspitze', 1, 1]],
      [['sitz', 1, 3], ['muend', 2, 3], ['tapCity', 2, 3], ['tapGebirge', 1, 4]],
      [['tapRbz', 3, 4], ['fluss', 3, 4], ['muend', 3, 4], ['gebirge', 4, 5]],
      [['tapSitz', 2, 4], ['cityRbz', 3, 4], ['tapCity', 3, 4], ['rbzNicht', 3, 4]],
      [['tapSitz', 4, 5], ['rbzNicht', 3, 4], ['tapCity', 4, 5]],
    ],
    atland: [
      [['capDE', 1, 1], ['tapLand', 1, 1]],
      [['nameLand', 1, 2], ['tapLand', 1, 2], ['tapSea', 1, 1]],
      [['nameLand', 2, 3], ['capLand', 1, 2], ['fluss', 1, 2], ['tapLand', 2, 3]],
      [['capLand', 2, 3], ['meerLand', 1, 3], ['stadtstaat', 1, 1], ['tapStaat', 1, 2], ['tapLand', 3, 4]],
      [['nbLand', 1, 3], ['muendMeer', 1, 3], ['tapCap', 2, 4], ['tapStaat', 2, 3]],
      [['landStaat', 1, 4], ['nbLand', 3, 4], ['tapLand', 4, 5], ['tapStaat', 3, 5]],
      [['nbNicht', 2, 3], ['staatLand', 1, 4], ['nbLand', 4, 5], ['tapLand', 4, 5]],
      [['nbNicht', 4, 5], ['tapLand', 5, 5], ['tapCap', 4, 4]],
    ],
    ateuropa: [
      [['nameKont', 1, 1], ['nameKont', 1, 1], ['tapKont', 1, 1]],
      [['nameKont', 1, 2], ['tapKont', 1, 2], ['ozean', 1, 1]],
      [['tapOzean', 1, 2], ['tapLand', 1, 2], ['tapMeer', 1, 2], ['ozean', 1, 2]],
      [['tapLand', 2, 3], ['capEu', 1, 2], ['nbEu', 1, 2], ['tapMeer', 1, 2]],
      [['capEu', 2, 3], ['tapCapEu', 1, 3], ['nbEu', 1, 3], ['tapLand', 3, 3]],
      [['capEu', 3, 4], ['nbEu', 2, 4], ['tapCapEu', 2, 4], ['nameLand', 3, 4]],
      [['tapCapEu', 3, 4], ['nbEuNicht', 1, 3], ['nbEu', 3, 4], ['capEu', 4, 4]],
      [['nbEuNicht', 2, 4], ['nbEuNicht', 3, 4], ['tapCapEu', 4, 4]],
    ],
  };
  const KINDS = { atrichtung: KIND_RICHTUNG, atkarte: KIND_KARTE, atbayern: KIND_BAYERN, atland: KIND_LAND, ateuropa: KIND_EUROPA };

  const SKILLS = [
    {
      id: 'atrichtung', title: 'Himmelsrichtungen', icon: '🧭',
      levels: ['Sonne und Kompassrose', 'Nebenrichtungen', 'Nachbarorte auf dem Plan', 'Drehungen', 'Richtung zwischen zwei Orten', 'Wege beschreiben', 'Gedrehter Plan mit Nordpfeil', 'Weg auf gedrehtem Plan'],
      goal: 'Sie benennt die acht Himmelsrichtungen, orientiert sich auf einem Plan und findet auch bei gedrehtem Nordpfeil den richtigen Weg.',
    },
    {
      id: 'atkarte', title: 'Karten lesen', icon: '🗺️',
      levels: ['Farben und Zeichen', 'Legende und Kartenarten', 'Planquadrate (A–F, 1–5)', 'Legende und Planquadrat', 'Maßstabsleiste (ein Kästchen) und 1 : 100 000', 'Maßstabsleiste (zwei Kästchen) und 1 : 200 000', 'Maßstab 1 : 50 000 und umgekehrt', 'Legende, Planquadrat und Maßstab'],
      goal: 'Sie liest Zeichen, Legende, Planquadrate und Maßstab und kann Entfernungen auf der Karte in Kilometer umrechnen.',
    },
    {
      id: 'atbayern', title: 'Bayern', icon: '🥨',
      levels: ['Landeshauptstadt und Oberbayern', 'Regierungsbezirke', 'Orte, Flüsse und Gebirge', 'Orte, Flüsse und Seen', 'Regierungssitze und Mündungen', 'Nachbarbezirke und Zugspitze', 'Sitz der Regierung finden', 'Kleinere Orte und schwierige Fragen'],
      goal: 'Sie kennt die sieben Regierungsbezirke, wichtige Städte, Flüsse, Seen und Gebirge Bayerns und die Nachbarn.',
    },
    {
      id: 'atland', title: 'Deutschland', icon: '🇩🇪',
      levels: ['Hauptstadt und große Länder', 'Bundesländer und Meere', 'Bundesländer und Hauptstädte', 'Küste, Stadtstaaten und kleinere Länder', 'Nachbarländer und Nachbarstaaten', 'Länder und ihre Nachbarn', 'Grenzen genau prüfen', 'Die kleinsten Länder und Nachbarn'],
      goal: 'Sie findet alle sechzehn Bundesländer, nennt ihre Hauptstädte und kennt Meere, Flüsse und Nachbarstaaten Deutschlands.',
    },
    {
      id: 'ateuropa', title: 'Europa und die Welt', icon: '🌍',
      levels: ['Große Kontinente', 'Alle Kontinente', 'Ozeane und große Staaten', 'Staaten Europas und das Mittelmeer', 'Hauptstädte und Meere', 'Hauptstädte und Nachbarn', 'Schwierigere Staaten und Hauptstädte', 'Hauptstädte, Nachbarn und kleine Staaten'],
      goal: 'Sie kennt die Kontinente und Ozeane, die Staaten Europas mit ihren Hauptstädten und deren Nachbarn.',
    },
  ];

  /* ---------------- Erzeugung ---------------- */
  const windowFor = (skill, lv, k) => {
    const e = LV[skill][lv - 1].find((x) => x[0] === k);
    return e ? [e[1], e[2]] : [1, 5];
  };
  /* Artikel und Fälle: Die Namen stehen in den Tabellen ohne Artikel (so sind sie als Antwort richtig). In Fragen, Hinweisen und Begründungen
     braucht „Schweiz“ den Artikel („an die Schweiz“, „der Schweiz“), „Niederlande“ ist ein Plural, das Vereinigte Königreich und das Saarland sind sächlich. */
  const GRAM = [
    // [Name, Nominativ/Akkusativ, Dativ, Genitiv, Plural?]
    ['Schweiz', 'die Schweiz', 'der Schweiz', 'der Schweiz', false],
    ['Niederlande', 'die Niederlande', 'den Niederlanden', 'der Niederlande', true],
    ['Vereinigtes Königreich', 'das Vereinigte Königreich', 'dem Vereinigten Königreich', 'des Vereinigten Königreichs', false],
    ['Saarland', 'das Saarland', 'dem Saarland', 'des Saarlandes', false],
  ];
  const OZ_ADJ = [['Atlantischer', 'Atlantischen', 'Atlantische'], ['Pazifischer', 'Pazifischen', 'Pazifische'], ['Indischer', 'Indischen', 'Indische']];
  function gram(s) {
    if (typeof s !== 'string') return s;
    GRAM.forEach(([n, na, d, g, pl]) => {
      const cap = na.charAt(0).toUpperCase() + na.slice(1);
      s = s.replace(new RegExp('(Hauptstadt|Landeshauptstadt) von ' + n + '\\b', 'g'), '$1 ' + g);
      s = s.replace(new RegExp('\\bvon ' + n + '\\b', 'g'), n === 'Vereinigtes Königreich' || n === 'Saarland' ? 'vom ' + d.replace(/^dem /, '') : 'von ' + d);
      s = s.replace(new RegExp('\\b(an|auf|ist|bei|in|nach|zu) ' + n + '\\b', 'g'), (m, w) => (w === 'ist' && pl ? 'sind ' + na : w === 'in' || w === 'bei' || w === 'nach' || w === 'zu' ? w + ' ' + (w === 'in' || w === 'bei' ? d : na) : w + ' ' + na));
      s = s.replace(new RegExp('^' + n + ' (liegt|grenzt|ist)\\b', 'g'), (m, v) => cap + ' ' + (pl ? { liegt: 'liegen', grenzt: 'grenzen', ist: 'sind' }[v] : v));
      s = s.replace(new RegExp('(\\. |\\? )' + n + ' (liegt|grenzt|ist)\\b', 'g'), (m, pre, v) => pre + cap + ' ' + (pl ? { liegt: 'liegen', grenzt: 'grenzen', ist: 'sind' }[v] : v));
    });
    OZ_ADJ.forEach(([nom, akk, nm]) => {
      s = s.replace(new RegExp('den ' + nom + ' Ozean', 'g'), 'den ' + akk + ' Ozean');
      s = s.replace(new RegExp('der ' + nom + ' Ozean', 'g'), 'der ' + nm + ' Ozean');
    });
    return s;
  }
  function gramTask(t) {
    ['q', 'tip', 'why'].forEach((f) => { if (t[f]) t[f] = gram(t[f]); });
    if (t.alt) gramTask(t.alt);
    return t;
  }
  A.gram = gram;
  function buildTask(skill, lv, k, p) {
    const w = windowFor(skill, lv, k);
    const R = rng(p.s);
    const o = KINDS[skill][k](R, lv, w[0], w[1]);
    if (o.alt) { o.alt.q = o.alt.q || o.q; }
    return gramTask(mkTask(skill, lv, k, { s: p.s, lv }, o));
  }
  const A_ = A;
  A_.SKILLS = SKILLS;
  A_.LV = LV;
  A_.byId = (id) => SKILLS.find((s) => s.id === id);
  A_.ids = SKILLS.map((s) => s.id);
  A_.build = (skill, k, p) => buildTask(skill, U.clamp(Math.round((p && p.lv) || 1), 1, 8), k, { s: (p && p.s) | 0 });
  A_.gen = (skill, lv) => {
    lv = U.clamp(Math.round(lv), 1, 8);
    const e = U.pick(LV[skill][lv - 1]);
    return buildTask(skill, lv, e[0], { s: U.randInt(1, 2147483000) });
  };
  A_.sample = (skill, lv, n) => Array.from({ length: n }, () => A_.gen(skill, lv));
  A_.solve = (t) => t.a;
  A_.check = (t, given) => given === t.a;
  A_.metric = (t) => {
    const m = t.m;
    return m.steps + 0.1 * m.n + 0.6 * (m.d - 1) + m.rot + 0.5 * m.tap;
  };

  /* ---------------- Prüfungen ---------------- */
  const BAD_TRANSLIT = /\b(fuer|ueber|koennen|moechte|muss?t|waehle|waehlt|gruen|groesser|Muenchen|Nuernberg|Wuerzburg|Fuerth|Duesseldorf|Saarbruecken|Bruessel|Oesterreich|Daenemark|Luebeck|Wuerttemberg|Suedwesten|Suedosten|Sueden)\b/;
  A_.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !KINDS[t.skill]) bad.push('skill');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object' || !Number.isInteger(t.p.s) || t.p.lv !== t.lv) bad.push('p');
    if (t.ui !== 'choice' && t.ui !== 'tap') bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 8 || t.q.length > 190) bad.push('q Länge ' + (t.q && t.q.length));
    if (typeof t.tip !== 'string' || t.tip.length < 20 || t.tip.length > 300) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (typeof t.why !== 'string' || t.why.length < 8) bad.push('why');
    const all = [t.q, t.tip, t.why, t.an].concat(t.opts || [], t.alt ? [t.alt.q, t.alt.tip].concat(t.alt.opts || []) : []).join(' | ');
    if (/undefined|NaN|null|\[object/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (BAD_TRANSLIT.test(all)) bad.push('Umlaute fehlen');
    if (/ {2}/.test(t.q) || /\s$/.test(t.q)) bad.push('q Leerraum');
    const m = t.m;
    if (!m || !(m.steps >= 1) || !(m.d >= 1 && m.d <= 6)) bad.push('m ' + JSON.stringify(m));
    const checkChoice = (c, tag) => {
      if (!Array.isArray(c.opts) || c.opts.length !== 4 || new Set(c.opts).size !== 4) bad.push(tag + 'opts');
      else if (c.opts.indexOf(c.a) < 0) bad.push(tag + 'a nicht in opts');
      else if (c.opts.some((o) => typeof o !== 'string' || !o)) bad.push(tag + 'opts Text');
      if (c.tip && norm(c.tip).indexOf(norm(c.a)) >= 0 && c.a.length >= 4) bad.push(tag + 'Tipp verrät die Antwort');
    };
    if (t.ui === 'choice') checkChoice(t, '');
    else {
      if (!Array.isArray(t.cands) || t.cands.length < 2 || t.cands.indexOf(t.a) < 0 && t.fig.tapMode !== 'cell') bad.push('cands');
      if (!t.alt) bad.push('alt fehlt');
      else {
        if (t.alt.ui !== 'choice') bad.push('alt ui');
        checkChoice(t.alt, 'alt ');
      }
      if (t.an && t.an.length >= 4 && norm(t.tip).indexOf(norm(t.an)) >= 0) bad.push('Tipp verrät das Ziel');
    }
    if (!t.fig && t.ui === 'tap') bad.push('fig fehlt');
    return bad;
  };
  /** Inhaltliche Selbstprüfung mit denselben Tabellen (die Eigenschaftstests prüfen dagegen unabhängig mit der Geometrie) */
  A_.verify = function (t) {
    const bad = [];
    if (t.ui === 'choice' && t.opts.filter((o) => o === t.a).length !== 1) bad.push('Antwort nicht genau einmal');
    if (t.ui === 'tap' && t.fig.t === 'map') {
      t.cands.forEach((id) => { if (!A.region(t.fig.map, id) && !A.point(t.fig.map, id)) bad.push('Kandidat ' + id + ' fehlt auf der Karte'); });
      if (t.cands.indexOf(t.a) < 0) bad.push('Ziel nicht unter den Kandidaten');
    }
    if (t.ui === 'tap' && t.alt && t.alt.a === undefined) bad.push('alt ohne Antwort');
    return bad;
  };
})();
