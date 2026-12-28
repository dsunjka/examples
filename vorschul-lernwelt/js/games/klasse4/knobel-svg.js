/* ==========================================================================
   Knobel-Labor – Zeichnungen (Mathe 4). Reine Zeichenketten-Erzeuger ohne Oberfläche: LT.k4.knsvg = { urn, wheel, tally, bars, tree, figs, fig1, shapes, shape1,
   scales, mauer, magic, glyphs … }. Jede Zeichnung trägt ihre Daten in data-Attributen und in zählbaren Elementen (Kugeln, Felder, Striche, Balken, Kästchen),
   damit die Prüfung des Spiels sie unabhängig vom Erzeuger zurücklesen kann (siehe knobel-tasks.js „Löser“ und tests/lib/knobel-props.js).

   Formen und Farben (immer Form UND Farbe, damit nichts nur an der Farbe hängt):
     Farben der Kugeln: rot, blau, gelb, grün.   Formen: Kreis, Quadrat, Dreieck, Raute (●, ■, ▲, ◆ im Text).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = LT.k4;
  const S = (K.knsvg = K.knsvg || {});

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  S.esc = esc;
  const COL = { rot: '#d9473b', blau: '#3b7fd6', gelb: '#eab308', gruen: '#3fa66a', grau: '#8a8fa8' };
  S.COLORS = COL;
  S.COLORNAME = { rot: 'Rot', blau: 'Blau', gelb: 'Gelb', gruen: 'Grün' };
  S.colorWord = (k) => (S.COLORNAME[k] || k);
  const INK = '#2b2d42', LINE = '#b8bdd4';
  const svg = (cls, w, h, label, body) => `<svg class="kn-svg ${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" data-w="${w}" data-h="${h}">${body}</svg>`;
  const txt = (x, y, s, cls, extra) => `<text class="${cls || 'kn-t'}" x="${x}" y="${y}"${extra || ''}>${esc(s)}</text>`;

  /* ---------------- Glyphen im Text (●, ■, ▲, ◆) ---------------- */
  S.GLYPHS = ['●', '■', '▲', '◆'];
  S.GCOLOR = ['rot', 'blau', 'gelb', 'gruen'];
  /** Text mit Glyphen als HTML (jede Form in ihrer Farbe); alles andere wird maskiert. */
  S.glyphs = (s) => esc(s).replace(/[●■▲◆]/g, (g) => `<span class="kn-g kn-g${S.GLYPHS.indexOf(g)}" aria-hidden="false">${g}</span>`);

  /* ---------------- Formen ---------------- */
  /** Form 'kreis' | 'quadrat' | 'dreieck' | 'raute' mit Mitte (cx, cy) und Größe r (halbe Breite) als SVG-Teil. */
  function shapePart(kind, color, cx, cy, r, cls, data) {
    const f = COL[color] || color, a = `class="${cls || 'kn-sh'}" fill="${f}" stroke="${INK}" stroke-width="1.4" ${data || ''}`;
    if (kind === 'kreis') return `<circle ${a} cx="${cx}" cy="${cy}" r="${r}"/>`;
    if (kind === 'quadrat') return `<rect ${a} x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" rx="2"/>`;
    if (kind === 'dreieck') return `<polygon ${a} points="${cx},${cy - r} ${cx + r * 1.1},${cy + r * 0.9} ${cx - r * 1.1},${cy + r * 0.9}"/>`;
    return `<polygon ${a} points="${cx},${cy - r * 1.15} ${cx + r},${cy} ${cx},${cy + r * 1.15} ${cx - r},${cy}"/>`; // raute
  }
  S.SHAPES = ['kreis', 'quadrat', 'dreieck', 'raute'];
  S.shapeName = { kreis: 'Kreis', quadrat: 'Quadrat', dreieck: 'Dreieck', raute: 'Raute' };
  S.SHAPEGEN = { kreis: 'er', quadrat: 'es', dreieck: 'es', raute: 'e' };   // Endung des Eigenschaftsworts: blauer Kreis, blaues Quadrat, blaue Raute
  S.SHAPEART = { kreis: 'der', quadrat: 'das', dreieck: 'das', raute: 'die' };
  /** „Blauer Kreis“ (Beschriftung) */
  S.shapeWord = (id) => { const [f, c] = id.split('-'); return `${S.colorWord(c)}${S.SHAPEGEN[f]} ${S.shapeName[f]}`; };
  /** „der blaue Kreis“ (im Satz: Nennfall) */
  S.shapeNP = (id) => { const [f, c] = id.split('-'); return `${S.SHAPEART[f]} ${S.colorWord(c).toLowerCase()}${S.SHAPEGEN[f] === 'er' ? 'e' : 'e'} ${S.shapeName[f]}`; };
  /** Einzelne Form als eigene Zeichnung (für Antwortknöpfe): id = 'kreis-rot'. */
  S.shape1 = (id, size) => {
    const [f, c] = id.split('-'), w = size || 44;
    return svg('kn-shape1', 44, 44, S.shapeWord(id), shapePart(f, c, 22, 22, 15, 'kn-sh', `data-id="${id}"`)).replace('class="kn-svg kn-shape1"', `class="kn-svg kn-shape1" style="width:${w}px;height:${w}px"`);
  };
  /** Reihe von Formen (Muster): ids = ['kreis-rot', …], 'Platz n' darunter; hole: Index der verdeckten Stelle (oder -1), Fragezeichen darauf. */
  S.shapes = (ids, opt) => {
    opt = opt || {};
    // Lange Reihen laufen in zwei Zeilen (größer lesbar auf schmalen Bildschirmen); die Nummern laufen durch
    const step = 34, pad = 10, n = ids.length + (opt.more ? 1 : 0), cols = n <= 8 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols), W = pad * 2 + cols * step, H = 8 + rows * 58;
    const pos = (i) => ({ cx: pad + step / 2 + (i % cols) * step, y0: Math.floor(i / cols) * 58 });
    let b = '';
    ids.forEach((id, i) => {
      const [f, c] = id.split('-'), { cx, y0 } = pos(i);
      if (opt.hole === i) b += `<rect class="kn-hole" x="${cx - 13}" y="${y0 + 12}" width="26" height="26" rx="6" fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-dasharray="4 3" data-id=""/>${txt(cx, y0 + 31, '?', 'kn-q')}`;
      else b += shapePart(f, c, cx, y0 + 25, 12, 'kn-sh', `data-i="${i + 1}" data-id="${id}"`);
      b += txt(cx, y0 + 56, String(i + 1), 'kn-num');
    });
    if (opt.more) { const q = pos(ids.length); b += txt(q.cx, q.y0 + 33, '…', 'kn-q'); }
    return svg('kn-shapes', W, H, 'Reihe aus ' + ids.length + ' Formen' + (opt.more ? ' und so weiter' : ''), b);
  };

  /* ---------------- Urne mit Kugeln ---------------- */
  /** colors: Reihenfolge der Kugeln (Farbschlüssel). Aufstellung 6 je Reihe. */
  S.urn = (colors, name) => {
    const cols = 6, st = 26, rows = Math.max(1, Math.ceil(colors.length / cols)), W = cols * st + 24, H = rows * st + 40;
    let b = `<path class="kn-jar" d="M10 14 H${W - 10} V${H - 14} Q${W - 10} ${H - 4} ${W - 20} ${H - 4} H20 Q10 ${H - 4} 10 ${H - 14} Z" fill="#fffdf7" stroke="${INK}" stroke-width="2"/>`;
    const cnt = {};
    colors.forEach((c, i) => {
      const r = Math.floor(i / cols), k = i % cols, cx = 12 + st / 2 + k * st + 2, cy = H - 14 - st / 2 - r * st + 2;
      b += `<circle class="kn-ball" data-c="${c}" cx="${cx}" cy="${cy}" r="10.5" fill="${COL[c]}" stroke="${INK}" stroke-width="1.3"/>`;
      cnt[c] = (cnt[c] || 0) + 1;
    });
    b += txt(W / 2, 11, name || 'Urne', 'kn-cap', ' text-anchor="middle"');
    return svg('kn-urn', W, H, (name || 'Urne') + ': ' + Object.keys(cnt).map((c) => `${cnt[c]} ${S.colorWord(c)}`).join(', '), b);
  };

  /* ---------------- Glücksrad ---------------- */
  /** colors: Farbe je Feld, im Uhrzeigersinn ab oben; alle Felder gleich groß. */
  /** cap: Name sichtbar unter das Rad schreiben (nötig, wenn zwei Räder nebeneinander stehen) */
  S.wheel = (colors, name, cap) => {
    const n = colors.length, cx = 72, cy = 78, R = 58, W = 144, H = cap ? 162 : 146;
    const pt = (deg) => [cx + R * Math.cos((deg * Math.PI) / 180), cy + R * Math.sin((deg * Math.PI) / 180)].map((v) => Math.round(v * 100) / 100);
    let b = '';
    colors.forEach((c, i) => {
      const a0 = -90 + (i * 360) / n, a1 = -90 + ((i + 1) * 360) / n, p0 = pt(a0), p1 = pt(a1);
      b += `<path class="kn-field" data-c="${c}" data-i="${i + 1}" d="M${cx} ${cy} L${p0[0]} ${p0[1]} A${R} ${R} 0 0 1 ${p1[0]} ${p1[1]} Z" fill="${COL[c]}" stroke="#ffffff" stroke-width="2.5"/>`;
    });
    b += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="5" fill="${INK}"/>`;
    b += `<polygon class="kn-ptr" points="${cx - 8},6 ${cx + 8},6 ${cx},22" fill="${INK}"/>`;
    if (cap) b += txt(cx, 156, name, 'kn-cap', ' text-anchor="middle"');
    const cnt = {}; colors.forEach((c) => { cnt[c] = (cnt[c] || 0) + 1; });
    return svg('kn-wheel', W, H, (name || 'Glücksrad') + ' mit ' + n + ' gleich großen Feldern: ' + Object.keys(cnt).map((c) => `${cnt[c]} ${S.colorWord(c)}`).join(', '), b);
  };

  /* ---------------- Strichliste und Säulen ---------------- */
  /** rows: [{ l: Beschriftung, n: Anzahl }]; je Strich ein Element (4 senkrechte + 1 schräger = fünf). */
  S.tally = (rows, head) => {
    const rh = 26, left = 40, W = left + 4 * 46 + 10, H = rows.length * rh + 30;
    let b = txt(8, 16, head || '', 'kn-cap');
    rows.forEach((r, i) => {
      const y = 28 + i * rh;
      b += `<g class="kn-row" data-l="${esc(r.l)}" data-n="${r.n}">` + txt(8, y + 16, r.l, 'kn-cat') + `<line class="kn-base" x1="${left - 4}" y1="${y + rh - 3}" x2="${W - 4}" y2="${y + rh - 3}" stroke="#e1e3ee" stroke-width="1"/>`;
      let done = 0, gx = left;
      while (done < r.n) {
        const m = Math.min(5, r.n - done), v = Math.min(m, 4);
        for (let k = 0; k < v; k++) b += `<line class="tl" x1="${gx + k * 7}" y1="${y + 3}" x2="${gx + k * 7}" y2="${y + 20}" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
        if (m === 5) b += `<line class="tl" x1="${gx - 4}" y1="${y + 18}" x2="${gx + 3 * 7 + 4}" y2="${y + 5}" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
        done += m; gx += 40;
      }
      b += '</g>';
    });
    return svg('kn-tally', W, H, (head || 'Strichliste') + ': ' + rows.map((r) => `${r.l}: ${r.n}`).join(', '), b);
  };
  /** rows: [{ l, n }]; max: höchster Gitterwert, step: Abstand der beschrifteten Linien; Säulen enden genau auf dem Wert. */
  S.bars = (rows, opt) => {
    const max = opt.max, step = opt.step, left = 34, top = 10, ph = 130, W = 300, bw = Math.min(30, Math.floor((W - left - 10) / rows.length) - 8), gap = Math.floor((W - left - 10) / rows.length);
    const yOf = (v) => top + ph - (v * ph) / max, H = top + ph + 34;
    let b = '';
    for (let v = 0; v <= max; v += step) b += `<line class="kn-grid" x1="${left}" y1="${yOf(v)}" x2="${W - 6}" y2="${yOf(v)}" stroke="${v === 0 ? INK : '#d9dcea'}" stroke-width="${v === 0 ? 1.6 : 1}"/>` + txt(left - 6, yOf(v) + 4, String(v), 'kn-ax', ' text-anchor="end"');
    rows.forEach((r, i) => {
      const x = left + 6 + i * gap + (gap - 6 - bw) / 2;
      b += `<rect class="kn-bar c${i % 6}" data-l="${esc(r.l)}" data-n="${r.n}" x="${Math.round(x * 10) / 10}" y="${Math.round(yOf(r.n) * 100) / 100}" width="${bw}" height="${Math.round(((r.n * ph) / max) * 100) / 100}" fill="#5b9bd5" stroke="${INK}" stroke-opacity="0.35"/>`
        + txt(Math.round((x + bw / 2) * 10) / 10, top + ph + 16, r.l, 'kn-cat', ' text-anchor="middle"');
    });
    return svg('kn-bars', W, H, (opt.head || 'Säulendiagramm') + ': ' + rows.map((r) => `${r.l}: ${r.n}`).join(', '), b);
  };

  /* ---------------- Baumdiagramm (zwei Stufen) ---------------- */
  /** spec: { h1, h2 (Kopfzeilen), first: [Beschriftung], second: [[Beschriftung je Ast]], gap: [i, j] oder null } */
  S.tree = (spec) => {
    const rh = 30, W = 300, leaves = spec.second.reduce((s, a) => s + a.length, 0), H = 30 + leaves * rh + 6;
    const xr = 24, x1 = 70, w1 = 78, x2 = 196, w2 = 90;
    let b = txt(x1 + w1 / 2, 14, spec.h1, 'kn-cap', ' text-anchor="middle"') + txt(x2 + w2 / 2, 14, spec.h2, 'kn-cap', ' text-anchor="middle"');
    let row = 0;
    const ys = [];
    spec.first.forEach((f, i) => { const ys0 = []; spec.second[i].forEach(() => { ys0.push(30 + row * rh + rh / 2); row++; }); ys.push(ys0); });
    const ym = ys.map((a) => (a[0] + a[a.length - 1]) / 2), yroot = (ym[0] + ym[ym.length - 1]) / 2;
    b += `<circle class="kn-root" cx="${xr}" cy="${yroot}" r="7" fill="${INK}"/>`;
    spec.first.forEach((f, i) => {
      b += `<g class="kn-br" data-first="${esc(f)}"><line x1="${xr + 7}" y1="${yroot}" x2="${x1}" y2="${ym[i]}" stroke="${INK}" stroke-width="1.6"/>`
        + `<rect class="kn-n1" x="${x1}" y="${ym[i] - 11}" width="${w1}" height="22" rx="7" fill="#e3efff" stroke="${INK}" stroke-width="1.4"/>` + txt(x1 + w1 / 2, ym[i] + 5, f, 'kn-lab', ' text-anchor="middle"');
      spec.second[i].forEach((s, j) => {
        const y = ys[i][j], gap = spec.gap && spec.gap[0] === i && spec.gap[1] === j;
        b += `<line x1="${x1 + w1}" y1="${ym[i]}" x2="${x2}" y2="${y}" stroke="${INK}" stroke-width="1.6"/>`;
        if (gap) b += `<rect class="kn-leaf is-gap" data-t="" x="${x2}" y="${y - 11}" width="${w2}" height="22" rx="7" fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-dasharray="4 3"/>` + txt(x2 + w2 / 2, y + 6, '?', 'kn-q', ' text-anchor="middle"');
        else b += `<rect class="kn-leaf" data-t="${esc(s)}" x="${x2}" y="${y - 11}" width="${w2}" height="22" rx="7" fill="#fff4dc" stroke="${INK}" stroke-width="1.4"/>` + txt(x2 + w2 / 2, y + 5, s, 'kn-lab', ' text-anchor="middle"');
      });
      b += '</g>';
    });
    return svg('kn-tree', W, H, `Baumdiagramm: ${spec.h1} und ${spec.h2}`, b);
  };

  /* ---------------- Figuren aus Kästchen (Muster) ---------------- */
  const bbox = (cells) => { let w = 0, h = 0; cells.forEach(([x, y]) => { w = Math.max(w, x + 1); h = Math.max(h, y + 1); }); return [w, h]; };
  /** figs: [{ n, cells: [[x, y], …] }] (y = 0 oben). */
  S.figs = (figs, opt) => {
    opt = opt || {};
    const boxes = figs.map((f) => bbox(f.cells)), sumW = boxes.reduce((s, b2) => s + b2[0], 0) + (figs.length - 1) * 1.6, maxH = Math.max.apply(null, boxes.map((b2) => b2[1]));
    const u = Math.max(6, Math.min(16, Math.floor(280 / sumW))), H = maxH * u + 38, LAB = 52; // LAB: so breit ist die Beschriftung „Figur 4“ ungefähr
    // Plätze festlegen: Beschriftungen dürfen weder den Rand verlassen noch sich berühren.
    const xs = []; let x = 10, lastC = -1e9;
    figs.forEach((f, i) => {
      const w = boxes[i][0] * u; x = Math.max(x, lastC + LAB - w / 2, LAB / 2 + 2 - w / 2); xs.push(x); lastC = x + w / 2; x += w + 1.6 * u;
    });
    const W = Math.ceil(x - 1.6 * u + Math.max(10, LAB / 2 - boxes[boxes.length - 1][0] * u / 2)) + (opt.more ? 24 : 0);
    let b = '';
    figs.forEach((f, i) => {
      x = xs[i];
      b += `<g class="kn-fig" data-n="${f.n}">`;
      f.cells.forEach(([cx, cy]) => { b += `<rect class="kn-c" x="${x + cx * u}" y="${8 + cy * u}" width="${u - 1.6}" height="${u - 1.6}" rx="1.5" fill="${f.fill || '#5b9bd5'}" stroke="${INK}" stroke-opacity="0.4" stroke-width="0.8"/>`; });
      b += txt(x + (boxes[i][0] * u) / 2, maxH * u + 28, 'Figur ' + f.n, 'kn-cat', ' text-anchor="middle"') + '</g>';
    });
    x = xs[xs.length - 1] + boxes[boxes.length - 1][0] * u + 1.6 * u;
    if (opt.more) b += txt(x - 0.4 * u, 8 + (maxH * u) / 2 + 6, '…', 'kn-q');
    return svg('kn-figs', W, H, 'Figuren aus Kästchen: ' + figs.map((f) => `Figur ${f.n}`).join(', '), b);
  };
  /** Eine Figur als Antwortknopf (Kästchen ohne Beschriftung). */
  S.fig1 = (cells, label) => {
    const [w, h] = bbox(cells), u = Math.max(5, Math.min(14, Math.floor(100 / Math.max(w, h)))), W = w * u + 12, H = h * u + 12;
    let b = '';
    cells.forEach(([cx, cy]) => { b += `<rect class="kn-c" x="${6 + cx * u}" y="${6 + cy * u}" width="${u - 1.4}" height="${u - 1.4}" rx="1.5" fill="#5b9bd5" stroke="${INK}" stroke-opacity="0.4" stroke-width="0.8"/>`; });
    return svg('kn-fig1', W, H, label || 'Figur', b);
  };

  /* ---------------- Waagen ---------------- */
  /** scales: [{ l: [Formindex, …], r: [Formindex, …] oder null (Fragewaage: rechts leer, gestrichelt) }]; Formindex 0..3 = ●■▲◆. */
  const KINDS = ['kreis', 'quadrat', 'dreieck', 'raute'];
  S.scales = (scales, opt) => {
    opt = opt || {};
    const W = 300, sh = 96, H = scales.length * sh + 4, cx = 150;
    let b = '';
    scales.forEach((sc, i) => {
      const y0 = i * sh + 4, by = y0 + 66;
      b += `<g class="kn-scale" data-i="${i + 1}"${sc.q ? ' data-q="1"' : ''}>`;
      b += txt(6, y0 + 14, sc.q ? 'Frage' : 'Waage ' + (i + 1), 'kn-cap');
      b += `<polygon points="${cx},${by + 4} ${cx - 14},${by + 24} ${cx + 14},${by + 24}" fill="#c9c3b0" stroke="${INK}" stroke-width="1.4"/><line x1="${cx - 92}" y1="${by}" x2="${cx + 92}" y2="${by}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
      [['L', sc.l, cx - 92], ['R', sc.r, cx + 92]].forEach(([side, items, px]) => {
        b += `<g class="kn-pan" data-side="${side}"><line x1="${px - 50}" y1="${by}" x2="${px + 50}" y2="${by}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
        if (!items) {
          b += `<rect class="kn-slot" x="${px - 40}" y="${by - 30}" width="80" height="26" rx="6" fill="none" stroke="${INK}" stroke-width="1.5" stroke-dasharray="4 3"/>` + txt(px, by - 12, '?', 'kn-q', ' text-anchor="middle"');
        } else {
          items.forEach((s, k) => {
            const row = Math.floor(k / 5), col = k % 5, n = Math.min(5, items.length - row * 5), x = px - ((n - 1) * 19) / 2 + col * 19, y = by - 12 - row * 22;
            b += shapePart(KINDS[s], S.GCOLOR[s], x, y, 8, 'kn-it', `data-s="${s}"`);
          });
        }
        b += '</g>';
      });
      b += '</g>';
    });
    return svg('kn-scales', W, H, 'Waagen im Gleichgewicht', b);
  };

  /* ---------------- Zahlenmauer und magisches Quadrat ---------------- */
  /** rows: von oben nach unten; jede Zeile eine Liste von Zellen { v: Zahl oder null, t: Marke A/B oder '' }. */
  S.mauer = (rows) => {
    const n = rows.length, cw = Math.min(64, Math.floor(280 / n)), ch = 34, W = n * cw + 20, H = n * ch + 14;
    let b = '';
    rows.forEach((row, r) => {
      const x0 = 10 + ((n - row.length) * cw) / 2;
      row.forEach((c, k) => {
        const x = x0 + k * cw, y = 6 + r * ch, tgt = !!c.t;
        b += `<g class="kn-mc" data-r="${r}" data-c="${k}" data-v="${c.v === null ? '?' : c.v}"${tgt ? ` data-t="${c.t}"` : ''}><rect x="${x}" y="${y}" width="${cw - 3}" height="${ch - 3}" rx="5" fill="${c.v === null ? (tgt ? '#fff1cc' : '#fff') : '#e3efff'}" stroke="${INK}" stroke-width="1.5"${c.v === null ? ' stroke-dasharray="4 3"' : ''}/>`
          + txt(x + (cw - 3) / 2, y + 22, c.v === null ? (tgt ? c.t : '?') : String(c.v), c.v === null ? 'kn-q' : 'kn-num2', ' text-anchor="middle"') + '</g>';
      });
    });
    return svg('kn-mauer', W, H, 'Zahlenmauer mit ' + n + ' Reihen', b);
  };
  /** cells: 9 Zellen (zeilenweise) { v, t }. */
  S.magic = (cells) => {
    const cw = 54, W = cw * 3 + 8, H = cw * 3 + 8;
    let b = '';
    cells.forEach((c, i) => {
      const r = Math.floor(i / 3), k = i % 3, x = 4 + k * cw, y = 4 + r * cw, tgt = !!c.t;
      b += `<g class="kn-mg" data-i="${i}" data-v="${c.v === null ? '?' : c.v}"${tgt ? ` data-t="${c.t}"` : ''}><rect x="${x}" y="${y}" width="${cw - 3}" height="${cw - 3}" rx="6" fill="${c.v === null ? '#fff1cc' : '#e3efff'}" stroke="${INK}" stroke-width="1.6"${c.v === null ? ' stroke-dasharray="4 3"' : ''}/>`
        + txt(x + (cw - 3) / 2, y + 32, c.v === null ? c.t : String(c.v), c.v === null ? 'kn-q' : 'kn-num2', ' text-anchor="middle"') + '</g>';
    });
    return svg('kn-magic', W, H, 'Magisches Quadrat mit 3 mal 3 Feldern', b);
  };
})();
