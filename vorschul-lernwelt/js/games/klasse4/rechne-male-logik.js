/* ==========================================================================
   „Rechne & male“ – die Logik (ohne Bildschirm): Ergebnisbereiche, Aufgaben je Fläche, Arbeiten in der Galerie.

   Ablauf einer Arbeit (profile.k4.gallery.rm[Id], Form siehe _mal.js):
     1. Ergebnisbereiche: Aus je 60 Aufgaben der vier Fertigkeiten (mal, geteilt, plusminus, gesetze) auf der AKTUELLEN Stufe des Kindes
        entstehen die Grenzen so, dass jede der 6 Farben etwa gleich oft vorkommt (Quantile, auf „schöne“ Zahlen gerundet, streng steigend).
     2. Jede Fläche des Motivs hat eine Farbe (Feld 0 … 5 = Ergebnisbereich). Ihre Aufgabe kommt aus dem Dojo-Generator
        (LT.k4.dojo): fällige Fehlaufgaben zuerst, dann Aufgaben auf der eigenen Stufe, dann Stufe ±1, ±2 …, zuletzt eine
        Ersatzaufgabe (Einmaleins ohne 2 und 10, Plus und Minus mit Zahlen ab 20). Jede Aufgabe wird mit dem unabhängigen Löser des Dojos geprüft (D.solve(t) === t.a), ihr Ergebnis muss im
        Bereich der Fläche liegen und ihr Text muss in das Textfeld der Fläche passen (layoutLabel).
     3. Richtig (oder nach dem zweiten Fehlversuch die gezeigte Lösung) färbt die Fläche in ihrer Farbe; „f“ wächst nur.
   Die Farbe einer Fläche steht fest im Motiv (nicht in der Aufgabe): so ist das fertige Bild immer dasselbe schöne Bild.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = (LT.k4 = LT.k4 || {});
  const RM = (K.rm = K.rm || {});
  const D = K.dojo;
  const G = K.mal.rm; // Arbeiten im Spielstand
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

  RM.SKILLS = ['mal', 'geteilt', 'plusminus', 'gesetze']; // Fertigkeiten, deren Aufgaben ein reiner Rechenausdruck sind (passen in eine Fläche)
  RM.N = 6; // Farben (= Ergebnisbereiche) je Motiv
  RM.MAX_BOUND = 4000; // größte Grenze (darüber gibt es keine kurzen Aufgaben mehr)
  RM.FS_MIN = 9; // kleinste Schrift im Bild (Einheiten des 200 × 200-Bildes)
  RM.FS_MAX = 14;
  RM.REROLL_TRIES = 40;

  const LABEL_RE = /^[\d.\s·:+−()□=]+$/;
  const CW = 0.62; // mittlere Zeichenbreite (Einheiten je Schriftgröße), bewusst großzügig
  const LH = 1.16; // Zeilenhöhe

  RM.motifs = () => RM.MOTIFS || [];
  RM.motif = (id) => RM.motifs().find((m) => m.id === id) || null;

  /* ---------------- Beschriftung ---------------- */
  /**
   * Passt `text` in ein Textfeld w × h (Einheiten)? → { lines: [Text], fs } mit der größten Schrift (RM.FS_MIN … RM.FS_MAX),
   * erst in einer Zeile, sonst in zwei (Trennung an einem Leerzeichen); null, wenn es nicht passt.
   */
  RM.layoutLabel = function (text, w, h, fsMin = RM.FS_MIN) {
    text = String(text);
    const tw = w - 3, th = h - 2;
    if (tw <= 0 || th <= 0) return null;
    const cands = [[text]];
    const words = text.split(' ');
    // Zeilenumbruch nur außerhalb von Klammern und möglichst VOR einem Rechenzeichen („(8 + 12)“ / „: 4“), nie mitten in der Klammer
    const isOp = (w) => w === '+' || w === '−' || w === '·' || w === ':' || w === '=';
    let depth = 0;
    const open = [];
    words.forEach((w, i) => { if (i > 0 && depth === 0) open.push(i); for (const ch of w) { if (ch === '(') depth++; else if (ch === ')') depth = Math.max(0, depth - 1); } });
    const preferred = open.filter((i) => isOp(words[i]));
    let best = null;
    for (const i of (preferred.length ? preferred : open)) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const m = Math.max(a.length, b.length);
      if (!best || m < best.m) best = { m, lines: [a, b] };
    }
    if (best) cands.push(best.lines);
    for (let fs = RM.FS_MAX; fs >= fsMin - 1e-9; fs -= 0.5) {
      for (const lines of cands) {
        const width = Math.max(...lines.map((l) => l.length)) * CW * fs;
        if (width <= tw && lines.length * fs * LH <= th) return { lines, fs };
      }
    }
    return null;
  };

  /* ---------------- Ergebnisbereiche ---------------- */
  const stepOf = (x) => (x < 20 ? 1 : x < 100 ? 5 : x < 300 ? 10 : x < 1000 ? 50 : x < 3000 ? 100 : 500);
  /** Auf eine „schöne“ Zahl runden (20, 35, 60, 150 …). */
  RM.nice = function (x) {
    const s = stepOf(x);
    return Math.max(1, Math.round(x / s) * s);
  };
  RM.checkBounds = function (b) {
    return Array.isArray(b) && b.length === RM.N - 1 && b.every((v, i) => Number.isInteger(v) && v >= 2 && (i === 0 || v > b[i - 1])) && b[b.length - 1] <= RM.MAX_BOUND + 2000;
  };
  /** Nummer des Ergebnisbereichs (0 … 5) für einen Wert. */
  RM.slotOf = (b, v) => { let i = 0; while (i < b.length && v >= b[i]) i++; return i; };
  /** [von, bis] (bis = Infinity beim letzten Bereich). */
  RM.rangeOf = (b, i) => [i === 0 ? 0 : b[i - 1], i >= b.length ? Infinity : b[i] - 1];
  RM.rangeText = function (b, i) {
    const [lo, hi] = RM.rangeOf(b, i);
    if (hi === Infinity) return `ab ${K.fmt(lo)}`;
    if (lo === hi) return `genau ${K.fmt(lo)}`;
    return `${K.fmt(lo)} bis ${K.fmt(hi)}`;
  };

  const STD_BOX = [34, 20];
  const fitsStd = (q) => LABEL_RE.test(q) && !!RM.layoutLabel(q, STD_BOX[0], STD_BOX[1]);

  /** Aufgabe ist in Ordnung: reiner Ausdruck, Löser stimmt, ganzzahlig. */
  function sound(t) {
    if (!t || typeof t.q !== 'string' || typeof t.a !== 'number' || !Number.isInteger(t.a) || t.a < 0) return false;
    if (!LABEL_RE.test(t.q)) return false;
    try { return D.solve(t) === t.a; } catch (e) { return false; }
  }

  /** Grenzen der Ergebnisbereiche aus dem aktuellen Können des Kindes. */
  RM.makeBounds = function () {
    const pool = [];
    RM.SKILLS.forEach((s) => {
      const lv = K.level(s);
      for (let i = 0; i < 70; i++) {
        let t;
        try { t = D.gen(s, lv); } catch (e) { continue; }
        if (sound(t) && t.a <= RM.MAX_BOUND && fitsStd(t.q)) pool.push(t.a);
      }
    });
    if (pool.length < 30) for (let i = 0; i < 80; i++) pool.push(U.randInt(2, 90)); // Notfall: sehr kleine Zahlen
    pool.sort((x, y) => x - y);
    const b = [];
    for (let i = 1; i < RM.N; i++) {
      let v = RM.nice(pool[Math.min(pool.length - 1, Math.floor((pool.length * i) / RM.N))]);
      const lo = i === 1 ? 5 : b[i - 2] + stepOf(b[i - 2]);
      if (v < lo) v = lo;
      b.push(v);
    }
    return b;
  };

  /* ---------------- Aufgaben ---------------- */
  const pack = (t) => { const a = [t.skill, t.k, t.p]; if (t.review) a.push(1); return a; };
  RM.pack = pack;
  /** Gespeicherte Aufgabe wieder aufbauen (null, wenn sie nicht mehr stimmt). */
  RM.unpack = function (arr) {
    try {
      if (!Array.isArray(arr) || !RM.SKILLS.includes(arr[0]) || typeof arr[1] !== 'string' || !isObj(arr[2])) return null;
      const t = D.build(arr[0], arr[1], arr[2]);
      if (!sound(t)) return null;
      if (arr[3]) t.review = true;
      return t;
    } catch (e) { return null; }
  };

  const okFor = (t, range, box, used, fsMin) => sound(t) && t.a >= range[0] && t.a <= range[1] && !(used && used.has(t.q)) && !!RM.layoutLabel(t.q, box[0], box[1], fsMin);

  /** Ersatzaufgabe, wenn der Generator nichts Passendes liefert: Malnehmen und Teilen ohne 2 und 10, Plus und Minus nur mit Zahlen ab 20. */
  function synthetic(range, box, used) {
    const hi = Math.min(range[1], RM.MAX_BOUND + 4000), lo = Math.max(range[0], 3);
    for (let i = 0; i < 900; i++) {
      let t;
      const r = Math.random();
      try {
        if (r < 0.4) {
          const b = U.randInt(3, 9), a = U.randInt(Math.max(3, Math.ceil(lo / b)), Math.max(3, Math.min(999, Math.floor(hi / b))));
          if (a === 10) continue;
          t = D.build('mal', 'mul', { lv: K.level('mal'), a, b });
        } else if (r < 0.6) {
          const b = U.randInt(3, 9), a = U.randInt(lo, Math.max(lo, Math.min(99, hi)));
          if (a === 10) continue;
          t = D.build('geteilt', 'div', { lv: K.level('geteilt'), a: a * b, b });
        } else {
          const x = U.randInt(lo, Math.max(lo, hi)), a = U.randInt(20, Math.max(79, x - 20));
          t = x - a >= 20 && Math.random() < 0.5 ? D.build('plusminus', 'pm', { lv: K.level('plusminus'), e: `${a}+${x - a}` }) : D.build('plusminus', 'pm', { lv: K.level('plusminus'), e: `${x + a}-${a}` });
        }
      } catch (e) { continue; }
      t.synthetic = true;
      if (okFor(t, range, box, used)) return t;
    }
    return null;
  }

  /**
   * Eine Aufgabe für einen Ergebnisbereich und ein Textfeld.
   * opts: { used: Set von Texten (nicht doppelt), due: [Aufgaben fällig], last: Fertigkeit }
   * → Aufgabe { skill, lv, k, p, q, a, tip, key, [review], [synthetic], [fit:false] }
   */
  RM.makeTask = function (range, box, opts = {}) {
    const used = opts.used || null;
    for (const d of opts.due || []) { // fällige Fehlaufgaben zuerst
      const t = RM.unpack(d);
      if (t && okFor(t, range, box, used)) { t.review = true; return t; }
    }
    const offs = [0, 1, -1, 2, -2, 3, -3];
    let last = opts.last || null;
    for (const off of offs) {
      for (let i = 0; i < RM.REROLL_TRIES; i++) {
        const skill = K.pick(RM.SKILLS, { last });
        const lv = U.clamp(K.level(skill) + off, 1, K.MAX_LEVEL);
        let t;
        try { t = D.gen(skill, lv); } catch (e) { continue; }
        if (okFor(t, range, box, used)) { t.offset = off; return t; }
        last = skill;
      }
    }
    const s = synthetic(range, box, used);
    if (s) return s;
    // letzter Ausweg: ohne Schrift-Prüfung (kommt praktisch nicht vor; der Test zählt es)
    const x = Math.max(range[0], 2);
    const t = D.build('plusminus', 'pm', { lv: 1, e: `${x + 28}-28` });
    t.synthetic = true;
    t.fit = false;
    return t;
  };

  /* ---------------- Arbeiten ---------------- */
  const boxOf = (reg) => [reg[4], reg[5]];

  /** Aufgaben für alle noch nicht gefärbten Flächen (Karte Fläche → Aufgabe). Gespeicherte Aufgaben bleiben, kaputte werden neu gewürfelt. */
  RM.tasksFor = function (w, motif, opts = {}) {
    const out = {};
    const used = new Set();
    if (!RM.checkBounds(w.b)) { w.b = RM.makeBounds(); opts = Object.assign({}, opts, { reroll: true }); } // kaputte Grenzen (Importdatei): neu
    const filled = G.filled(w);
    const a = isObj(w.a) ? w.a : (w.a = {});
    const redo = [];
    motif.regions.forEach((reg, i) => {
      if (filled.has(i)) { delete a[i]; return; }
      const t = a[i] ? RM.unpack(a[i]) : null;
      const range = RM.rangeOf(w.b, reg[0]);
      if (t && !opts.reroll && okFor(t, range, boxOf(reg), used)) { out[i] = t; used.add(t.q); } else redo.push(i);
    });
    // fällige Fehlaufgaben zuerst: je Fertigkeit höchstens eine, in einer Fläche, in die sie passt
    const dues = RM.SKILLS.map((s) => { const d = K.due(s); return d ? [s, d.k, d.p] : null; }).filter(Boolean);
    redo.sort(() => Math.random() - 0.5);
    let last = null;
    redo.forEach((i) => {
      const reg = motif.regions[i];
      const range = RM.rangeOf(w.b, reg[0]);
      const d = dues.findIndex((x) => { const t2 = RM.unpack(x); return !!t2 && okFor(t2, range, boxOf(reg), used); });
      const t = RM.makeTask(range, boxOf(reg), { used, due: d >= 0 ? dues.splice(d, 1) : [], last });
      out[i] = t;
      used.add(t.q);
      last = t.skill;
      a[i] = pack(t);
    });
    return out;
  };

  /** Neue Arbeit anfangen (wird sofort gespeichert). → { id, w } */
  RM.start = function (motifId) {
    const motif = RM.motif(motifId);
    if (!motif) return null;
    const now = Date.now();
    const w = { m: motifId, t: now, b: RM.makeBounds(), a: {}, f: [] };
    const gal = K.mal.gal();
    let id = G.id(motifId, now);
    while (gal.rm[id]) id = G.id(motifId, ++w.t);
    RM.tasksFor(w, motif);
    gal.rm[id] = w;
    K.mal.persist();
    return { id, w };
  };

  /** Fläche i ist gefärbt (richtig, oder Lösung gezeigt): speichern. → true, wenn das Bild damit fertig ist. */
  RM.fill = function (id, i) {
    const w = G.read(id);
    if (!w || G.isDone(w)) return false;
    const f = Array.isArray(w.f) ? w.f.map(Number) : [];
    if (!f.includes(i)) f.push(i);
    w.f = f.sort((x, y) => x - y);
    if (isObj(w.a)) delete w.a[i];
    K.mal.persist();
    const motif = RM.motif(w.m);
    return !!motif && w.f.length >= motif.regions.length;
  };

  /**
   * Bild fertig: d setzen, Aufgaben und Grenzen löschen. Belohnung: das erste Bild eines Motivs → ein Kartenpaket, danach Glanzpunkte.
   * → { first, pack, shine, count } (count = fertige Bilder dieses Motivs)
   */
  RM.finish = function (id) {
    const w = G.read(id);
    if (!w) return null;
    const was = G.isDone(w);
    if (!was) {
      w.d = Date.now();
      delete w.a;
      delete w.b;
      const motif = RM.motif(w.m);
      if (motif) w.f = motif.regions.map((r, i) => i);
    }
    K.mal.persist();
    const res = { first: false, pack: false, shine: 0, count: G.doneCount(w.m), already: was };
    if (was) return res;
    const S = LT.k4s;
    try {
      if (S && S.active()) {
        const motif = RM.motif(w.m);
        if (S.cards.grant('mr:' + w.m, `Dein ${motif ? motif.name.replace(/^(der|die|das) /, '') : 'Bild'}-Bild ist fertig: ein Kartenpaket für dich!`)) res.pack = true;
        else { res.shine = 3; S.shine.add(3); }
        res.first = res.pack;
      }
    } catch (e) { console.error(e); }
    return res;
  };

  /** Nach einer Stufenänderung: noch nicht gefärbte Flächen bekommen neue Aufgaben (gleiche Bereiche). */
  RM.reroll = function (id) {
    const w = G.read(id);
    if (!w || G.isDone(w)) return null;
    const motif = RM.motif(w.m);
    if (!motif) return null;
    const t = RM.tasksFor(w, motif, { reroll: true });
    K.mal.persist();
    return t;
  };
})();
