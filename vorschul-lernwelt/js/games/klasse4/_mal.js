/* ==========================================================================
   LT.k4.mal – gemeinsame Bausteine der beiden Mal-Spiele der Klasse 4
   („Rechne & male“ und „Spiegel-Atelier“, Malwerkstatt).

   1. Galerie im Spielstand: profile.k4.gallery (kein neuer LT.store-Schlüssel, damit Zusammenführen, Konto-Sicherung und
      Export/Import es mitnehmen; die Zusammenführungsregeln stehen in js/core/merge.js, mergeGallery):
        gallery.rm  { Arbeit-Id: { m: Motiv, t: Start (ms), b: [Grenzen], a: { Fläche: [Fertigkeit, Art, Parameter] }, f: [gefärbte Flächen], d: fertig (ms) } }
                    „Rechne & male“: eine Arbeit je angefangenem Bild; f wächst nur (Vereinigung), nach d entfallen a und b (das fertige Bild
                    besteht nur noch aus Motiv + Zeit, die Farben ergeben sich aus dem Motiv)
        gallery.at  { Platz '0'…'7': { s: { Strich-Id: Kurzcode | '' }, c: Löschzeit, p: Papier, pt: Papier-Zeit, t } }
                    „Spiegel-Atelier“: ein Bild je Platz, aus Strichen (nur wachsend; '' = zurückgenommen), Löschen setzt c (alles ≤ c ist weg)
   2. Strich-Kurzcode (encode/decode): Kopf [Stift][Farbe][Größe][Spiegelung] + erster Punkt (2 × 2 Zeichen) + je weiterer Punkt
      ein Schritt (2 Zeichen, −31…+31 je Achse). Punkte sind auf ein 1000 × 1000-Gitter gerundet und mindestens 3 Einheiten
      auseinander; die Spiegelungen werden beim Zeichnen erzeugt, nicht gespeichert (ein Mandala-Strich kostet etwa 100 Byte).
   3. Zeichnen (draw, drawSegment): reine Canvas-Funktionen ohne Bildschirmzugriff; Regenbogen- und Verlaufsstift färben nach Strichlänge.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = (LT.k4 = LT.k4 || {});
  const M = (K.mal = {});

  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  /* ---------------- Galerie im Spielstand ---------------- */
  function k4root() {
    const p = LT.progress.profile;
    if (!isObj(p.k4)) p.k4 = { v: 1, skills: {} };
    if (!isObj(p.k4.skills)) p.k4.skills = {};
    return p.k4;
  }
  /** Wurzel der Galerie (legt sie an). */
  M.gal = function () {
    const k = k4root();
    if (!isObj(k.gallery)) k.gallery = { v: 1 };
    const g = k.gallery;
    if (!isObj(g.rm)) g.rm = {};
    if (!isObj(g.at)) g.at = {};
    return g;
  };
  /** Lesen ohne Anlegen. */
  M.peek = function () {
    const k = LT.progress.profile.k4;
    return isObj(k) && isObj(k.gallery) ? k.gallery : {};
  };
  /** Sofort speichern (localStorage) und die Sicherung (IndexedDB) anstoßen: ein Strich/eine Fläche geht nicht verloren. */
  M.persist = function () {
    try { LT.progress.save(true); } catch (e) { console.error(e); }
    try { LT.progress.flushMirror(); } catch (e) { /* egal */ }
  };

  /* ====================================================================
     Spiegel-Atelier: Striche
     ==================================================================== */
  const A = (M.at = {});
  A.SIZE = 1000; // Zeichenfläche 1000 × 1000 Einheiten
  A.SLOTS = 8; // Bilder (Plätze)
  A.CAP = 32000; // Zeichen je Bild (Striche + Kennungen): etwa 300–600 Striche
  A.MIN_DIST = 3; // Mindestabstand zweier gespeicherter Punkte (Einheiten)
  A.MAX_PTS = 600; // Punkte je Strich (ein sehr langer Strich wird beendet und ein neuer begonnen)

  /** 16 Farben (Reihenfolge = Kennzeichen 0–9, a–f im Kurzcode; nie umsortieren). */
  A.COLORS = [
    { c: '#e53935', n: 'Rot' }, { c: '#fb8c00', n: 'Orange' }, { c: '#fdd835', n: 'Gelb' }, { c: '#9ccc65', n: 'Hellgrün' },
    { c: '#2e9e5b', n: 'Grün' }, { c: '#1ec8c8', n: 'Türkis' }, { c: '#4fc3f7', n: 'Hellblau' }, { c: '#2b5fd9', n: 'Blau' },
    { c: '#7e57c2', n: 'Violett' }, { c: '#d81b9a', n: 'Magenta' }, { c: '#f48fb1', n: 'Rosa' }, { c: '#8d5524', n: 'Braun' },
    { c: '#9e9e9e', n: 'Grau' }, { c: '#222222', n: 'Schwarz' }, { c: '#ffffff', n: 'Weiß' }, { c: '#e9b949', n: 'Gold' },
  ];
  /** Pinselbreiten (Einheiten von 1000): fein … sehr breit. */
  A.SIZES = [5, 11, 20, 34, 56];
  /** Stifte: p = Farbstift, r = Regenbogen, v = Verlauf (die gewählte Farbe wandert sanft durch benachbarte Farbtöne), e = Radierer. */
  A.TOOLS = ['p', 'r', 'v', 'e'];
  /** Papier: Hintergrundfarbe der Zeichenfläche. */
  A.PAPERS = [{ c: '#fffdf7', n: 'Weiß' }, { c: '#16203a', n: 'Nachtblau' }, { c: '#0b0b10', n: 'Schwarz' }, { c: '#f3e6c8', n: 'Sand' }];
  /** Spiegelung: 0 aus, 1 links–rechts, 2 sechs Achsen (12 Teile), 3 acht Achsen (16 Teile), 4 sechsfach drehen, 5 achtfach drehen. */
  A.SYMS = [
    { id: 0, n: 'Aus', n2: 'Ohne Spiegelung' },
    { id: 1, n: 'Links–rechts', n2: 'Spiegel links–rechts' },
    { id: 2, n: '6 Achsen', n2: 'Mandala mit sechs Spiegelachsen' },
    { id: 3, n: '8 Achsen', n2: 'Mandala mit acht Spiegelachsen' },
    { id: 4, n: '6× drehen', n2: 'Sechsfach drehen' },
    { id: 5, n: '8× drehen', n2: 'Achtfach drehen' },
  ];

  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const B64I = {};
  for (let i = 0; i < 64; i++) B64I[B64[i]] = i;
  const HEX = '0123456789abcdef';

  const clampI = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  /** Strich (Objekt) → Kurzcode. st = { tool, col, size, sym, pts: [[x, y], …] } mit ganzzahligen Punkten (siehe A.newStroke / A.addPoint). */
  A.encode = function (st) {
    const pts = st.pts;
    let s = st.tool + HEX[st.col] + st.size + st.sym;
    const x0 = clampI(Math.round(pts[0][0]), 0, A.SIZE), y0 = clampI(Math.round(pts[0][1]), 0, A.SIZE);
    s += B64[x0 >> 6] + B64[x0 & 63] + B64[y0 >> 6] + B64[y0 & 63];
    let cx = x0, cy = y0; // laufende Stelle (nach dem letzten geschriebenen Schritt)
    for (let i = 1; i < pts.length; i++) {
      const x = clampI(Math.round(pts[i][0]), 0, A.SIZE), y = clampI(Math.round(pts[i][1]), 0, A.SIZE);
      const dx = x - cx, dy = y - cy;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 31));
      const sx0 = cx, sy0 = cy;
      for (let k = 1; k <= steps; k++) {
        const nx = k === steps ? x : sx0 + Math.round((dx * k) / steps), ny = k === steps ? y : sy0 + Math.round((dy * k) / steps);
        s += B64[clampI(nx - cx, -31, 31) + 32] + B64[clampI(ny - cy, -31, 31) + 32];
        cx = nx; cy = ny;
      }
    }
    return s;
  };
  /** Kurzcode → Strich oder null (beschädigter Code aus einer Importdatei darf nie die App stören). */
  A.decode = function (code) {
    if (typeof code !== 'string' || code.length < 8 || (code.length - 8) % 2) return null;
    const tool = code[0], col = HEX.indexOf(code[1]), size = code.charCodeAt(2) - 48, sym = code.charCodeAt(3) - 48;
    if (A.TOOLS.indexOf(tool) < 0 || col < 0 || !(size >= 0 && size < A.SIZES.length) || !(sym >= 0 && sym < A.SYMS.length)) return null;
    const v = (i) => B64I[code[i]];
    for (let i = 4; i < code.length; i++) if (B64I[code[i]] === undefined) return null;
    let x = (v(4) << 6) | v(5), y = (v(6) << 6) | v(7);
    if (x > A.SIZE || y > A.SIZE) return null;
    const pts = [[x, y]];
    for (let i = 8; i < code.length; i += 2) {
      x = clampI(x + v(i) - 32, 0, A.SIZE); y = clampI(y + v(i + 1) - 32, 0, A.SIZE);
      pts.push([x, y]);
    }
    return { tool, col, size, sym, pts };
  };

  /** Neuer Strich im Aufbau. */
  A.newStroke = function (tool, col, size, sym) {
    return { tool, col, size, sym, pts: [], arc: [] };
  };
  /**
   * Punkt hinzufügen (rundet, hält den Mindestabstand, teilt große Sprünge in Schritte ≤ 31). → Anzahl neu hinzugekommener Punkte
   * (die neuen Punkte sind pts[pts.length − n …]); 0, wenn der Punkt zu nah am letzten liegt. force = Endpunkt immer aufnehmen.
   */
  A.addPoint = function (st, x, y, force) {
    x = clampI(Math.round(x), 0, A.SIZE); y = clampI(Math.round(y), 0, A.SIZE);
    const p = st.pts;
    if (st.pts.length >= A.MAX_PTS) return 0;
    if (!p.length) { p.push([x, y]); st.arc.push(st.arc0 || 0); return 1; }
    const last = p[p.length - 1];
    const dx = x - last[0], dy = y - last[1];
    const d2 = dx * dx + dy * dy;
    if (d2 < (force ? 1 : A.MIN_DIST * A.MIN_DIST)) return 0;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 31));
    let added = 0;
    for (let k = 1; k <= steps && p.length < A.MAX_PTS; k++) {
      const nx = k === steps ? x : last[0] + Math.round((dx * k) / steps), ny = k === steps ? y : last[1] + Math.round((dy * k) / steps);
      const q = p[p.length - 1];
      p.push([nx, ny]);
      st.arc.push(st.arc[st.arc.length - 1] + Math.hypot(nx - q[0], ny - q[1]));
      added++;
    }
    return added;
  };
  /** Bogenlängen (Gesamtlänge bis zum Punkt) für einen decodierten Strich; off = Länge des Vorstücks (Fortsetzung, siehe A.link). */
  A.withArc = function (st, off) {
    const arc = [off || 0];
    for (let i = 1; i < st.pts.length; i++) arc.push(arc[i - 1] + Math.hypot(st.pts[i][0] - st.pts[i - 1][0], st.pts[i][1] - st.pts[i - 1][1]));
    st.arc = arc;
    return st;
  };

  /**
   * Fortsetzung: Ein sehr langer Zug wird nach A.MAX_PTS Punkten abgelegt und in einem neuen Strich fortgesetzt (gleiche Einstellungen, Start = Ende des
   * vorigen). Nur so ein Strich mit genau A.MAX_PTS Punkten gilt als Vorstück. Das Format der Kurzcodes bleibt gleich; die Fortsetzung wird beim
   * Lesen erkannt: Regenbogen/Verlauf laufen ohne Naht weiter, und „Zurück“ nimmt den ganzen Zug auf einmal zurück.
   */
  A.continues = function (prev, next) {
    if (!prev || !next || !prev.pts || !next.pts || prev.pts.length < A.MAX_PTS || !next.pts.length) return false;
    const a = prev.pts[prev.pts.length - 1], b = next.pts[0];
    return prev.tool === next.tool && prev.col === next.col && prev.size === next.size && prev.sym === next.sym && a[0] === b[0] && a[1] === b[1];
  };
  /** Strich decodiert (oder null) an eine Liste anhängen, Fortsetzung mit Bogenlänge des Vorstücks. */
  A.pushDecoded = function (list, code) {
    const d = A.decode(code);
    if (!d) return null;
    const prev = list[list.length - 1];
    if (A.continues(prev, d)) { d.cont = true; A.withArc(d, prev.arc[prev.arc.length - 1]); } else A.withArc(d);
    list.push(d);
    return d;
  };

  /* ---------------- Spiegelungen ---------------- */
  const TF = {};
  /** Abbildungen [a, b, c, d] um den Mittelpunkt (500, 500): x' = a·x + b·y, y' = c·x + d·y (relativ zur Mitte). */
  A.transforms = function (sym) {
    if (TF[sym]) return TF[sym];
    const rot = (n, mirror) => {
      const out = [];
      for (let k = 0; k < n; k++) {
        const t = (2 * Math.PI * k) / n, c = Math.cos(t), s = Math.sin(t);
        out.push([c, -s, s, c]);
        if (mirror) out.push([-c, -s, -s, c]); // erst an der senkrechten Achse spiegeln (x → −x), dann drehen
      }
      return out;
    };
    const r = { 0: [[1, 0, 0, 1]], 1: [[1, 0, 0, 1], [-1, 0, 0, 1]], 2: rot(6, true), 3: rot(8, true), 4: rot(6, false), 5: rot(8, false) };
    return (TF[sym] = r[sym] || r[0]);
  };

  /* ---------------- Farben ---------------- */
  function hexToHsl(hex) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, s * 100, l * 100];
  }
  A.COLORS.forEach((c) => { c.hsl = hexToHsl(c.c); });
  /** Farbe eines Strichs an der Stelle mit Bogenlänge len. */
  A.colorAt = function (st, len) {
    if (st.tool === 'r') return `hsl(${Math.round((len * 0.8) % 360)},92%,56%)`;
    const col = A.COLORS[st.col];
    if (st.tool === 'v') {
      const [h, s, l] = col.hsl;
      const sat = s < 12 ? 0 : Math.max(55, s); // graue/schwarze/weiße Stifte bleiben unbunt, aber heller und dunkler
      return `hsl(${Math.round((h + 70 * Math.sin(len / 260) + 360) % 360)},${Math.round(sat)}%,${Math.round(clampI(l + 14 * Math.sin(len / 170), 12, 92))}%)`;
    }
    return col.c;
  };

  /* ---------------- Zeichnen ---------------- */
  /** Eine Strecke (Punkt i−1 → i) eines Strichs in allen Spiegelungen. scale = Pixel je Einheit. */
  A.drawSegment = function (ctx, st, i, scale) {
    const T = A.transforms(st.sym), pts = st.pts;
    const w = Math.max(1, A.SIZES[st.size] * scale);
    prep(ctx, st, w, A.colorAt(st, ((st.arc[i - 1] || 0) + (st.arc[i] || 0)) / 2));
    ctx.beginPath();
    const a = pts[i - 1], b = pts[i], C = A.SIZE / 2;
    for (let k = 0; k < T.length; k++) {
      const t = T[k];
      ctx.moveTo((C + t[0] * (a[0] - C) + t[1] * (a[1] - C)) * scale, (C + t[2] * (a[0] - C) + t[3] * (a[1] - C)) * scale);
      ctx.lineTo((C + t[0] * (b[0] - C) + t[1] * (b[1] - C)) * scale, (C + t[2] * (b[0] - C) + t[3] * (b[1] - C)) * scale);
    }
    ctx.stroke();
  };
  function prep(ctx, st, w, color) {
    ctx.globalCompositeOperation = st.tool === 'e' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = st.tool === 'e' ? '#000' : color;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  /** Ein Punkt (Tippen ohne Ziehen): ausgefüllter Kreis in allen Spiegelungen. */
  A.drawDot = function (ctx, st, scale) {
    const T = A.transforms(st.sym), p = st.pts[0], C = A.SIZE / 2;
    const w = Math.max(1, A.SIZES[st.size] * scale);
    prep(ctx, st, w, A.colorAt(st, 0));
    ctx.beginPath();
    for (let k = 0; k < T.length; k++) {
      const t = T[k];
      const x = (C + t[0] * (p[0] - C) + t[1] * (p[1] - C)) * scale, y = (C + t[2] * (p[0] - C) + t[3] * (p[1] - C)) * scale;
      ctx.moveTo(x + w / 2, y);
      ctx.arc(x, y, w / 2, 0, Math.PI * 2);
    }
    ctx.fill();
  };
  /** Ganzen Strich zeichnen (Farbstift: ein Pfad, Regenbogen/Verlauf: Strecke für Strecke). */
  A.draw = function (ctx, st, scale) {
    const pts = st.pts;
    if (!pts.length) return;
    if (!st.arc || st.arc.length !== pts.length) A.withArc(st);
    if (pts.length === 1) { A.drawDot(ctx, st, scale); return; }
    if (st.tool === 'p' || st.tool === 'e') {
      const T = A.transforms(st.sym), C = A.SIZE / 2;
      const w = Math.max(1, A.SIZES[st.size] * scale);
      prep(ctx, st, w, A.COLORS[st.col].c);
      ctx.beginPath();
      for (let k = 0; k < T.length; k++) {
        const t = T[k];
        for (let i = 0; i < pts.length; i++) {
          const x = (C + t[0] * (pts[i][0] - C) + t[1] * (pts[i][1] - C)) * scale, y = (C + t[2] * (pts[i][0] - C) + t[3] * (pts[i][1] - C)) * scale;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
      return;
    }
    for (let i = 1; i < pts.length; i++) A.drawSegment(ctx, st, i, scale);
  };
  /** Alle Striche (decodiert, in Reihenfolge) auf ctx zeichnen; vorher wird gelöscht (transparent). */
  A.drawAll = function (ctx, list, scale, W, H) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < list.length; i++) A.draw(ctx, list[i], scale);
    ctx.restore();
  };

  /* ---------------- Plätze (Bilder) ---------------- */
  const strokeTs = (id) => parseInt(String(id).slice(0, 8), 36) || 0;
  A.strokeTs = strokeTs;
  A.slotKey = (i) => String(clampI(Math.round(Number(i) || 0), 0, A.SLOTS - 1));
  /** Platz lesen (ohne Anlegen) oder null. */
  A.read = function (i) {
    const s = M.peek().at;
    const r = isObj(s) ? s[A.slotKey(i)] : null;
    return isObj(r) ? r : null;
  };
  /** Platz holen und anlegen. */
  A.slot = function (i) {
    const at = M.gal().at, k = A.slotKey(i);
    if (!isObj(at[k])) at[k] = {};
    if (!isObj(at[k].s)) at[k].s = {};
    return at[k];
  };
  /** Lebende Striche eines Platzes in Reihenfolge: [{ id, code }]. */
  A.live = function (slot) {
    if (!isObj(slot) || !isObj(slot.s)) return [];
    const c = Number(slot.c) || 0;
    return Object.keys(slot.s).filter((id) => slot.s[id] && strokeTs(id) > c).sort().map((id) => ({ id, code: slot.s[id] }));
  };
  /** Größe des Bildes (Zeichen). */
  A.bytes = function (slot) {
    if (!isObj(slot) || !isObj(slot.s)) return 0;
    let n = 0;
    for (const id in slot.s) n += id.length + (slot.s[id] || '').length + 4;
    return n;
  };
  A.paperOf = (slot) => (isObj(slot) && A.PAPERS[slot.p] ? Number(slot.p) : 0);
  /** Zeitstempel für einen neuen Strich: größer als alles Bekannte im Platz (auch bei falsch gehender Uhr). */
  function nextTs(slot) {
    let t = Math.max(Date.now(), (Number(slot.c) || 0) + 1);
    if (isObj(slot.s)) for (const id in slot.s) { const x = strokeTs(id) + 1; if (x > t) t = x; }
    return t;
  }
  const rnd2 = () => B64[Math.floor(Math.random() * 64)] + B64[Math.floor(Math.random() * 64)];
  /** Strich ablegen und sofort speichern. → Kennung oder null (Bild voll). */
  A.add = function (i, code, opts = {}) {
    const slot = A.slot(i);
    if (A.bytes(slot) + code.length + 14 > A.CAP) return null;
    const id = nextTs(slot).toString(36).padStart(8, '0') + rnd2();
    slot.s[id] = code;
    slot.t = Date.now();
    if (!opts.later) M.persist();
    return id;
  };
  /**
   * Zuletzt gemalten Zug zurücknehmen (ein sehr langer Zug aus mehreren Strichen auf einmal) → Kurzcodes in der Reihenfolge des Malens, [] wenn nichts da ist.
   * (Eine Marke '' bleibt stehen, damit andere Geräte die Striche nicht zurückbringen.)
   */
  A.undoGroup = function (i) {
    const slot = A.read(i);
    const list = A.live(slot);
    if (!list.length) return [];
    const out = [];
    let k = list.length - 1;
    let cur = A.decode(list[k].code);
    out.unshift(list[k].code);
    slot.s[list[k].id] = '';
    while (k > 0 && cur) {
      const prev = A.decode(list[k - 1].code);
      if (!A.continues(prev, cur)) break;
      k--;
      out.unshift(list[k].code);
      slot.s[list[k].id] = '';
      cur = prev;
    }
    slot.t = Date.now();
    M.persist();
    return out;
  };
  /** Wie A.undoGroup, gibt aber den Kurzcode des letzten Strichs zurück oder null. */
  A.undo = function (i) {
    const g = A.undoGroup(i);
    return g.length ? g[g.length - 1] : null;
  };
  /** Alles löschen (Rückfrage macht die Oberfläche). Das Papier bleibt. */
  A.clear = function (i) {
    const slot = A.slot(i);
    slot.c = nextTs(slot);
    slot.s = {};
    slot.t = Date.now();
    M.persist();
  };
  /** Papier wählen (Gerät mit späterer Wahl gewinnt beim Zusammenführen). */
  A.setPaper = function (i, p) {
    const slot = A.slot(i);
    slot.p = clampI(Math.round(p), 0, A.PAPERS.length - 1);
    slot.pt = Math.max(Date.now(), (Number(slot.pt) || 0) + 1);
    slot.t = Date.now();
    M.persist();
  };
  /** Gibt es etwas zu sehen? */
  A.isEmpty = (slot) => !A.live(slot).length;
  /** Alle Striche eines Platzes decodiert (beschädigte werden übersprungen). */
  A.decoded = function (slot) {
    const out = [];
    A.live(slot).forEach((e) => { A.pushDecoded(out, e.code); });
    return out;
  };
  /**
   * Vorschau (kleine Zeichenfläche) eines Platzes: Papier + Striche. canvas bekommt Breite und Höhe `px`.
   * Der Radierer wirkt auf einer eigenen Ebene (sonst würde er das Papier wegradieren).
   */
  A.thumb = function (slot, canvas, px) {
    canvas.width = px; canvas.height = px;
    const ctx = canvas.getContext('2d');
    const layer = document.createElement('canvas');
    layer.width = px; layer.height = px;
    const lc = layer.getContext('2d');
    A.drawAll(lc, A.decoded(slot), px / A.SIZE, px, px);
    ctx.fillStyle = A.PAPERS[A.paperOf(slot)].c;
    ctx.fillRect(0, 0, px, px);
    ctx.drawImage(layer, 0, 0);
  };

  /* ====================================================================
     Rechne & male: Arbeiten in der Galerie
     ==================================================================== */
  const R = (M.rm = {});
  R.read = (id) => { const r = M.peek().rm; return isObj(r) && isObj(r[id]) ? r[id] : null; };
  R.all = () => { const r = M.peek().rm; return isObj(r) ? Object.keys(r).filter((id) => isObj(r[id])) : []; };
  R.id = (motif, t) => motif + '.' + t.toString(36);
  R.isDone = (w) => isObj(w) && Number(w.d) > 0;
  /** Fertige Arbeiten, neueste zuerst. */
  R.done = () => R.all().map((id) => ({ id, w: M.peek().rm[id] })).filter((e) => R.isDone(e.w)).sort((x, y) => Number(y.w.d) - Number(x.w.d) || (x.id < y.id ? 1 : -1));
  /** Angefangene Arbeit eines Motivs (die jüngste) oder null. */
  R.open = function (motif) {
    const list = R.all().map((id) => ({ id, w: M.peek().rm[id] })).filter((e) => e.w.m === motif && !R.isDone(e.w)).sort((x, y) => Number(y.w.t) - Number(x.w.t) || (x.id < y.id ? 1 : -1));
    return list.length ? list[0] : null;
  };
  R.doneCount = (motif) => R.done().filter((e) => e.w.m === motif).length;
  /** Gefärbte Flächen als Menge. */
  R.filled = (w) => new Set(isObj(w) && Array.isArray(w.f) ? w.f.map(Number) : []);
})();
