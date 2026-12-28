/* Tastenwerk – Notenzeile (SVG): Violin- oder Bassschlüssel, oder beide als Klaviersystem. */
(function () {
  'use strict';
  const TW = window.TW;
  const NS = 'http://www.w3.org/2000/svg';
  const DIA = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 6, 6];
  /* Umrisse aus Noto Music (SIL Open Font License 1.1), damit Schlüssel und Vorzeichen auf jedem Gerät richtig sitzen.
     Nullpunkt: unterste Linie beim Schlüssel, 5,7 unter der Notenmitte bei den Vorzeichen. */
  const CLEF = 'M13.8 -35.2Q13.2 -37.6 12.8 -39.9Q12.4 -42.2 12.4 -44.5Q12.4 -46.6 12.7 -48.4Q13 -50.2 13.5 -51.8Q14.1 -53.5 15 -55.1Q15.9 -56.7 17 -57.7Q18 -58.7 18.8 -58.7Q19.8 -58.7 21.7 -55Q22.6 -53.1 23.1 -50.9Q23.5 -48.7 23.5 -46.2Q23.5 -43 22.7 -39.9Q21.8 -36.8 20.2 -34.1Q18.6 -31.4 16.4 -29.3L17.9 -21.9Q18.6 -22 19 -22Q19.4 -22.1 19.7 -22.1Q22.4 -22.1 24.5 -20.6Q26.6 -19.1 27.8 -16.6Q29.1 -14.1 29.1 -11.2Q29.1 -7.8 27.3 -5.1Q25.6 -2.4 22.1 -1.1Q22.4 -0.4 23.4 5.1Q23.7 6.5 23.8 7.2Q23.9 8 24 8.6Q24 9.2 24 9.9Q24 12.1 22.9 13.8Q21.9 15.6 20 16.5Q18.2 17.5 16 17.5Q13.7 17.5 11.9 16.7Q10.2 15.8 9.2 14.3Q8.1 12.8 8.1 10.8Q8.1 8.7 9.3 7.3Q10.5 5.9 12.6 5.9Q14.5 5.9 15.6 7.2Q16.8 8.5 16.8 10.4Q16.8 12 15.7 13.2Q14.6 14.3 12.8 14.3H12.4Q13.6 16.1 16 16.1Q19.1 16.1 20.8 14.1Q22.5 12.1 22.5 9Q22.5 8.3 22.3 7Q22.1 5.8 21.7 4Q21.3 2.2 21 1.1Q20.8 -0 20.7 -0.5Q19.2 -0.1 17.2 -0.1Q13.4 -0.1 9.8 -2.3Q6.2 -4.5 4.2 -8.1Q2.2 -11.7 2.2 -15.9Q2.2 -19.8 4 -23.3Q5.8 -26.8 8.5 -29.7Q11.1 -32.6 13.8 -35.2ZM15 -36.3Q16 -36.9 17.2 -38.3Q18.3 -39.7 19.4 -41.6Q20.4 -43.4 21.1 -45.3Q21.7 -47.2 21.7 -48.7Q21.7 -50.2 21.3 -51.2Q20.8 -52.1 19.6 -52.1Q18.5 -52.1 17.5 -51.1Q16.5 -50.2 15.8 -48.6Q15 -46.9 14.6 -45Q14.1 -43 14.1 -40.9Q14.1 -39.5 14.4 -38.4Q14.7 -37.2 15 -36.3ZM21.8 -2.4Q26.1 -4.3 26.1 -10Q26.1 -11.9 25.1 -13.4Q24.2 -15 22.5 -15.9Q20.9 -16.9 18.9 -16.9ZM17.5 -16.7Q16.3 -16.4 15.3 -15.6Q14.2 -14.7 13.6 -13.5Q12.9 -12.3 12.9 -10.9Q12.9 -9.8 13.5 -8.6Q14.1 -7.5 14.9 -6.8Q15.5 -6.2 16.1 -6Q16.7 -5.7 16.7 -5.4Q16.7 -5.3 16.3 -5.1Q14.6 -5.5 13.3 -6.6Q11.9 -7.7 11.2 -9.3Q10.4 -10.9 10.4 -12.6Q10.4 -14.5 11.2 -16.3Q11.9 -18 13.3 -19.4Q14.7 -20.9 16.5 -21.6L15.2 -28.2Q10.1 -24.1 7.7 -20.1Q5.3 -16.1 5.3 -12.2Q5.3 -9.3 6.8 -6.9Q8.3 -4.4 10.9 -2.9Q13.5 -1.4 16.7 -1.4Q17.6 -1.4 18.5 -1.5Q19.4 -1.7 20.4 -2Z';
  const BASS = 'M2.2 -5.4Q9.5 -10.2 12.7 -13.2Q14.8 -15.3 16.4 -18Q18 -20.6 19 -23.6Q19.9 -26.5 19.9 -29.4Q19.9 -32 19.1 -34Q18.3 -36 16.9 -37.2Q15.4 -38.3 13.3 -38.3Q12.5 -38.3 11.6 -38.1Q10.8 -38 9.9 -37.6Q8 -36.9 7 -35.8Q5.9 -34.7 5.9 -33.7Q5.9 -33.3 6.3 -33.1Q6.6 -32.9 7 -32.9Q7.4 -32.9 8.1 -33.1Q8.4 -33.2 8.6 -33.2Q8.9 -33.3 9.2 -33.3Q10.9 -33.3 12 -32.3Q13 -31.3 13 -29.7Q13 -28.1 11.7 -26.9Q10.4 -25.8 8.6 -25.8Q6.4 -25.8 4.9 -27.1Q3.3 -28.5 3.3 -30.7Q3.3 -33.3 4.8 -35.3Q6.2 -37.3 8.7 -38.5Q11.2 -39.6 14.3 -39.6Q17.6 -39.6 20.2 -38.1Q22.9 -36.7 24.4 -34.2Q26 -31.6 26 -28.4Q26 -24.2 23.7 -20.4Q22.5 -18.4 21 -16.7Q19.4 -14.9 17.1 -13.1Q14.8 -11.3 11.3 -9.2Q7.7 -7 2.5 -4.4ZM30.2 -35.6Q31.2 -35.6 31.9 -34.9Q32.6 -34.2 32.6 -33.2Q32.6 -32.2 31.9 -31.5Q31.2 -30.8 30.2 -30.8Q29.2 -30.8 28.5 -31.5Q27.8 -32.2 27.8 -33.2Q27.8 -34.2 28.5 -34.9Q29.2 -35.6 30.2 -35.6ZM30.2 -25.9Q31.2 -25.9 31.9 -25.2Q32.6 -24.5 32.6 -23.5Q32.6 -22.5 31.9 -21.8Q31.2 -21.1 30.2 -21.1Q29.2 -21.1 28.5 -21.8Q27.8 -22.5 27.8 -23.5Q27.8 -24.5 28.5 -25.2Q29.2 -25.9 30.2 -25.9Z';
  const SIGN = { '♯': 'M4.3 -2V-8.3L2.2 -7.8V-12.2L4.3 -12.8V-21.4H5.6V-13.1L8.6 -13.8V-22.4H9.9V-14.2L12.1 -14.7V-10.3L9.9 -9.7V-3.4L12.1 -3.9V0.6L9.9 1.1V9.4H8.6V1.5L5.6 2.3V10.9H4.3V2.6L2.2 3.1V-1.4ZM8.6 -3.1V-9.4L5.6 -8.7V-2.4Z',
    '♭': 'M2.2 -27.1H3.6V-9.9Q5.2 -11.5 7.3 -11.5Q8.7 -11.5 9.8 -10.6Q11 -9.6 11 -7.8Q11 -6.4 10.1 -5.2Q9.3 -4 7.9 -2.9L4.8 -0.3Q4 0.4 3.3 1.1Q2.7 1.8 2.2 2.4ZM3.6 -0.5Q4.7 -1.8 5.5 -2.8Q6.3 -3.8 6.7 -4.6Q7.2 -5.5 7.5 -6.2Q7.7 -6.9 7.7 -7.5Q7.7 -8.7 7.1 -9.3Q6.6 -9.8 5.9 -9.8Q5.2 -9.8 4.5 -9.3Q3.8 -8.8 3.6 -7.9Z',
    '♮': 'M9.9 -13.9V9.7H8.6V0.4L2.2 2V-21.4H3.7V-12.3ZM8.7 -3.7V-9.3L3.6 -8.1V-2.5Z' };
  const GAP = 11, HALF = GAP / 2;
  const BOTTOM = { R: 30, L: 18 }; // Stufe der untersten Linie: E4 und G2
  const SHARPS = [8, 5, 9, 6, 3, 7, 4], FLATS = [4, 7, 3, 6, 2, 5, 1]; // Lage der Tonart-Vorzeichen im Violinschlüssel
  const stepOf = m => (Math.floor(m / 12) - 1) * 7 + DIA[m % 12];
  const make = (tag, at, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (text) e.textContent = text;
    return e;
  };
  /* Köpfe einer Note oder eines Akkords: Stufe, Vorzeichen, Name */
  function headsOf(n) {
    if (n.m === null || n.m === undefined) return [];
    if (n.sp) return n.sp;
    return [{ m: n.m, s: stepOf(n.m), a: TW.isBlack(n.m) ? (n.m % 12 === 10 ? -1 : 1) : 0 }];
  }
  const near = (a, b) => Math.abs(a - b) < 1e-6;

  /* line: { notes, left, len, start }
     opts: hand ('R', 'L', 'B' = beide), names, meter, unit, key, pickup, last (letzte Zeile des Stücks)
     Ergebnis: { R: [...], L: [...] } mit einer SVG-Gruppe je Note oder Pause. */
  TW.drawStaff = function (host, line, opts) {
    const o = Object.assign({ hand: 'R', unit: 4, key: 0, pickup: 0 }, opts), q = 4 / o.unit; // q: Viertel je Schlag
    const hands = o.hand === 'B' ? ['R', 'L'] : [o.hand], grand = hands.length > 1;
    host.textContent = '';
    host.classList.toggle('grand', grand);
    const start = (line.start || 0) - o.pickup;
    const onBar = t => near(t / o.meter, Math.round(t / o.meter));
    const group = o.unit === 8 && o.meter % 3 === 0 ? 3 : 1; // so viele Schläge gehören unter einen Balken

    /* 1. Je Hand planen: Vorzeichen, Halsrichtung, Balken */
    const keySign = {};
    for (let i = 0; i < Math.abs(o.key); i++) keySign[((o.key > 0 ? SHARPS : FLATS)[i] + BOTTOM.R) % 7] = o.key > 0 ? 1 : -1;
    const plan = {};
    hands.forEach(h => {
      let acc = {}, bar = null;
      const src = h === 'L' ? line.left || (grand ? [] : line.notes) : line.notes;
      const list = plan[h] = src.map(n => {
        const p = { n, h, q: n.d * q, heads: headsOf(n).map(x => ({ m: x.m, s: x.s - BOTTOM[h], abs: x.s, a: x.a, name: x.name || TW.nameOf(x.m), sign: '' })), pre: 0 };
        const b = o.meter ? Math.floor((start + n.at) / o.meter + 1e-6) : 0;
        if (b !== bar) { bar = b; acc = {}; }
        p.heads.forEach(x => {
          const was = x.abs in acc ? acc[x.abs] : keySign[x.abs % 7] || 0;
          if (x.a !== was && !n.tie) x.sign = x.a > 0 ? '♯' : x.a < 0 ? '♭' : '♮';
          acc[x.abs] = x.a;
        });
        // Vorzeichen eines Akkords: zu dicht übereinander, dann nach links versetzt
        let col = 0, prev = 99;
        [...p.heads].reverse().filter(x => x.sign).forEach(x => { col = prev - x.s < 6 ? col + 1 : 0; x.col = col % 3; prev = x.s; p.pre = Math.max(p.pre, 13 + x.col * 10); });
        if (p.heads.length) { p.lo = p.heads[0].s; p.hi = p.heads[p.heads.length - 1].s; p.up = p.lo + p.hi < 8; }
        return p;
      });
      let g = null;
      list.forEach(p => {
        const id = Math.floor((start + p.n.at) / group + 1e-6);
        if (p.heads.length && p.q < 1 && o.meter) {
          if (g && g.id === id) g.push(p); else { g = [p]; g.id = id; }
          p.beam = g;
        } else g = null;
      });
      list.forEach(p => {
        if (p.beam && p.beam.length < 2) p.beam = null;
        if (p.beam && p.beam[0] === p) { const sum = p.beam.reduce((s, x) => s + x.lo + x.hi - 8, 0); p.beam.forEach(x => { x.up = sum < 0; }); }
      });
      // Sekunden im Akkord sitzen auf verschiedenen Seiten des Halses
      list.forEach(p => {
        const hs = p.up ? p.heads : [...p.heads].reverse();
        hs.forEach((x, i) => { x.dx = i && Math.abs(x.s - hs[i - 1].s) < 2 && !hs[i - 1].dx ? (p.up ? 13 : -13) : 0; });
        p.wide = p.heads.some(x => x.dx > 0);
        if (p.heads.some(x => x.dx < 0)) p.pre += 13;
      });
    });

    /* 2. Gemeinsame Spalten: Was zusammen klingt, steht untereinander */
    const all = hands.flatMap(h => plan[h]);
    const times = [...new Set(all.map(p => Math.round(p.n.at * 1000) / 1000))].sort((a, b) => a - b);
    const cols = times.map((t, i) => {
      const ps = all.filter(p => Math.abs(p.n.at - t) < 0.002), next = i + 1 < times.length ? times[i + 1] : line.len, d = (next - t) * q;
      const c = { t, ps, bar: !!o.meter && i > 0 && onBar(start + t), min: 24, pre: 0, weight: 0.55 + Math.min(d, 4) * 0.5 };
      ps.forEach(p => {
        p.col = c;
        const dot = [0.75, 1.5, 3].some(v => near(v, p.q)), flag = p.q < 1 && !p.beam && p.heads.length;
        c.pre = Math.max(c.pre, p.pre);
        c.min = Math.max(c.min, (p.beam ? 23 : 27) + (dot || flag ? 8 : 0) + (p.wide ? 12 : 0));
      });
      c.pre += c.bar ? 7 : 0;
      return c;
    });
    const sig = Math.abs(o.key) * 10 + (o.meter > 9 ? 7 : 0), left = 44 + sig + (o.meter ? 34 + (o.meter > 9 ? 5 : 0) : 18); // zweistellige Taktart braucht mehr Platz
    const need = cols.reduce((s, c) => s + c.pre + c.min, 0), sum = cols.reduce((s, c) => s + c.weight, 0);

    /* 3. Höhe: hohe und tiefe Hilfslinien brauchen Platz */
    const nameH = 11, base = {}, rowY = {};
    let H = 0;
    hands.forEach((h, i) => {
      const sounding = plan[h].filter(p => p.heads.length);
      const hi = Math.max(8, ...sounding.map(p => Math.max(p.hi + 1, p.up ? p.hi + 6.6 : 0))), lo = Math.min(0, ...sounding.map(p => Math.min(p.lo - 1, p.up ? 0 : p.lo - 6.6)));
      const rows = o.names ? Math.max(1, ...sounding.map(p => p.heads.length)) : 0;
      base[h] = grand ? H + Math.max(10 + hi * HALF, i ? 0 : 4 * GAP + (o.key > 2 ? 23 : 17)) : Math.max(82, 6 + hi * HALF);
      rowY[h] = base[h] - lo * HALF + (grand ? 13 : 14);
      H = rowY[h] + (rows - 1) * nameH + 5;
      if (!grand) { rowY[h] = Math.max(rowY[h], 120); H = Math.max(124, rowY[h] + (rows - 1) * nameH + 4); }
      else if (!i) H += 2;
    });
    const boxH = host.clientHeight || 124, scale = boxH / H;
    const W = Math.max(280, (host.clientWidth || 320) / scale, left + 24 + need), spare = W - left - 24 - need;
    const svg = make('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W * scale, height: boxH, role: 'img', 'aria-label': 'Notenzeile' });

    const top = base[hands[0]] - 4 * GAP, bottom = base[hands[hands.length - 1]];
    const barline = (x, wide) => svg.appendChild(make('line', { x1: x, x2: x, y1: bottom, y2: top, class: wide ? 'ln wide' : 'ln' }));
    if (grand) barline(8);
    hands.forEach(h => {
      const b = base[h];
      for (let i = 0; i < 5; i++) svg.appendChild(make('line', { x1: 8, x2: W - 8, y1: b - i * GAP, y2: b - i * GAP, class: 'ln' }));
      svg.appendChild(make('path', { d: h === 'L' ? BASS : CLEF, transform: 'translate(10 ' + b + ')', class: 'clef' }));
      (o.key > 0 ? SHARPS : FLATS).slice(0, Math.abs(o.key)).forEach((s, i) => {
        svg.appendChild(make('path', { d: SIGN[o.key > 0 ? '♯' : '♭'], class: 'clef', transform: 'translate(' + (43 + i * 10) + ' ' + (b - (s - (h === 'L' ? 2 : 0)) * HALF + 5.7) + ')' }));
      });
      if (o.meter) [[o.meter, b - 2 * GAP - 1], [o.unit, b - 1]].forEach(([t, y]) => svg.appendChild(make('text', { x: 56 + sig, y, class: 'time', 'text-anchor': 'middle' }, String(t))));
    });
    let x = left;
    cols.forEach(c => {
      if (c.bar) barline(x - 1);
      x += c.pre;
      c.x = x + 9;
      x += c.min + (c.weight / sum) * spare;
    });

    /* 4. Zeichnen */
    const cells = { R: [], L: [] };
    hands.forEach(h => {
      const b = base[h], yOf = s => b - s * HALF;
      let before = null;
      plan[h].forEach(p => {
        const g = p.g = make('g', { class: 'nt' }), cx = p.col.x, dot = [0.75, 1.5, 3].some(v => near(v, p.q));
        svg.appendChild(g);
        cells[h].push(g);
        if (!p.heads.length) {
          const full = near(p.n.d, o.meter || 0); // Ganztaktpause hängt an der vierten Linie, die halbe liegt auf der dritten
          if (!full && dot) g.appendChild(make('circle', { cx: cx + 12, cy: b - 2.5 * GAP, r: 2.2 }));
          if (full || p.q >= 2) g.appendChild(make('rect', { x: cx - 7, y: full || p.q >= 4 ? b - 3 * GAP : b - 2 * GAP - 5, width: 14, height: 5 }));
          else if (p.q < 1) {
            const two = p.q < 0.5;
            g.appendChild(make('circle', { cx: cx - 3, cy: b - 27, r: 2.4 }));
            if (two) g.appendChild(make('circle', { cx: cx - 5, cy: b - 18, r: 2.4 }));
            g.appendChild(make('path', { d: 'M' + (cx - 3) + ' ' + (b - 26) + 'q5 3 8-3l' + (two ? '-7.5 26' : '-5 17') + (two ? 'M' + (cx - 5) + ' ' + (b - 17) + 'q5 3 7.5-3' : ''), class: 'st', fill: 'none' }));
          } else g.appendChild(make('path', { d: 'M' + (cx - 4) + ' ' + (b - 33) + 'l7 9-6 7 7 9q-9-3-6 6', class: 'st', fill: 'none' }));
          before = null;
          return;
        }
        for (let l = -2; l >= p.lo; l -= 2) g.appendChild(make('line', { x1: cx - 13, x2: cx + 13, y1: yOf(l), y2: yOf(l), class: 'st' }));
        for (let l = 10; l <= p.hi; l += 2) g.appendChild(make('line', { x1: cx - 13, x2: cx + 13, y1: yOf(l), y2: yOf(l), class: 'st' }));
        p.heads.forEach(k => {
          const hx = cx + k.dx, y = yOf(k.s);
          g.appendChild(make('ellipse', { cx: hx, cy: y, rx: 7.2, ry: 5, transform: 'rotate(-18 ' + hx + ' ' + y + ')', class: p.q >= 2 ? 'open' : 'full' }));
          if (k.sign) g.appendChild(make('path', { d: SIGN[k.sign], transform: 'translate(' + (cx - 22 - k.col * 10 - (p.heads.some(z => z.dx < 0) ? 13 : 0)) + ' ' + (y + 5.7) + ')' }));
          if (dot) g.appendChild(make('circle', { cx: cx + (p.wide ? 28 : 15), cy: k.s % 2 === 0 ? y - HALF : y, r: 2.2 }));
          if (p.n.tie && before) {
            const x1 = before.col.x + 8, dir = p.up ? 1 : -1, y0 = y + dir * 6, mid = (x1 + cx - 8) / 2;
            g.appendChild(make('path', { d: 'M' + x1 + ' ' + y0 + 'Q' + mid + ' ' + (y0 + dir * 9) + ' ' + (cx - 8) + ' ' + y0, class: 'st', fill: 'none' }));
          }
        });
        if (o.names && !p.n.tie) [...p.heads].reverse().forEach((k, i) => g.appendChild(make('text', { x: cx, y: rowY[h] + i * nameH, class: grand || p.heads.length > 1 ? 'nm sm' : 'nm', 'text-anchor': 'middle' }, k.name)));
        before = p;
        p.sx = p.up ? cx + 6.6 : cx - 6.6;
        if (p.q < 4 && !p.beam) {
          const ey = p.up ? yOf(p.hi) - 34 : yOf(p.lo) + 34;
          g.appendChild(make('line', { x1: p.sx, x2: p.sx, y1: p.up ? yOf(p.lo) : yOf(p.hi), y2: ey, class: 'st' }));
          for (let f = 0; f < (p.q < 0.5 ? 2 : p.q < 1 ? 1 : 0); f++) g.appendChild(make('path', { d: 'M' + p.sx + ' ' + (ey + (p.up ? f * 9 : -f * 9)) + (p.up ? 'q2 8 9 12 3 6 0 12' : 'q2-8 9-12 3-6 0-12'), class: 'st', fill: 'none' }));
        }
      });
      /* Balken: flache Neigung, jeder Hals mindestens 26 lang */
      plan[h].filter(p => p.beam && p.beam[0] === p).forEach(first => {
        const g = first.beam, up = first.up, dir = up ? -1 : 1, last = g[g.length - 1], tip = p => (up ? yOf(p.hi) : yOf(p.lo));
        const span = last.sx - first.sx, slope = Math.max(-0.2, Math.min(0.2, (tip(last) - tip(first)) / span * 0.6));
        const y0 = (up ? Math.min : Math.max)(...g.map(p => tip(p) + dir * 28 - slope * (p.sx - first.sx)));
        const at = sx => y0 + slope * (sx - first.sx);
        const bar = (a, b2, lvl) => svg.insertBefore(make('path', { d: 'M' + a + ' ' + (at(a) - dir * lvl * 7) + 'L' + b2 + ' ' + (at(b2) - dir * lvl * 7) + 'v' + (-dir * 4.5) + 'L' + a + ' ' + (at(a) - dir * lvl * 7 - dir * 4.5) + 'z', class: 'beam' }), first.g);
        bar(first.sx - 0.8, last.sx + 0.8, 0);
        g.forEach((p, i) => {
          p.g.appendChild(make('line', { x1: p.sx, x2: p.sx, y1: up ? yOf(p.lo) : yOf(p.hi), y2: at(p.sx), class: 'st' }));
          if (p.q >= 0.5) return;
          const nx = g[i + 1], pv = g[i - 1];
          if (nx && nx.q < 0.5) bar(p.sx, nx.sx, 1);
          else if (!pv || pv.q >= 0.5) { const s = pv ? -1 : 1; bar(Math.min(p.sx, p.sx + s * 9), Math.max(p.sx, p.sx + s * 9), 1); }
        });
      });
    });
    if (o.last) { barline(W - 14); barline(W - 9.5, true); }
    else if (o.meter && onBar(start + line.len)) barline(W - 8);
    host.appendChild(svg);
    return cells;
  };
})();
