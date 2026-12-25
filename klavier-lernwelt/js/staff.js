/* Tastenwerk – Notenzeile im Violinschlüssel (SVG). */
(function () {
  'use strict';
  const TW = window.TW;
  const NS = 'http://www.w3.org/2000/svg';
  const DIA = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 6, 6];
  /* Umrisse aus Noto Music (SIL Open Font License 1.1), damit Schlüssel und Vorzeichen auf jedem Gerät richtig sitzen.
     Nullpunkt: unterste Linie beim Schlüssel, 5,7 unter der Notenmitte bei den Vorzeichen. */
  const CLEF = 'M13.8 -35.2Q13.2 -37.6 12.8 -39.9Q12.4 -42.2 12.4 -44.5Q12.4 -46.6 12.7 -48.4Q13 -50.2 13.5 -51.8Q14.1 -53.5 15 -55.1Q15.9 -56.7 17 -57.7Q18 -58.7 18.8 -58.7Q19.8 -58.7 21.7 -55Q22.6 -53.1 23.1 -50.9Q23.5 -48.7 23.5 -46.2Q23.5 -43 22.7 -39.9Q21.8 -36.8 20.2 -34.1Q18.6 -31.4 16.4 -29.3L17.9 -21.9Q18.6 -22 19 -22Q19.4 -22.1 19.7 -22.1Q22.4 -22.1 24.5 -20.6Q26.6 -19.1 27.8 -16.6Q29.1 -14.1 29.1 -11.2Q29.1 -7.8 27.3 -5.1Q25.6 -2.4 22.1 -1.1Q22.4 -0.4 23.4 5.1Q23.7 6.5 23.8 7.2Q23.9 8 24 8.6Q24 9.2 24 9.9Q24 12.1 22.9 13.8Q21.9 15.6 20 16.5Q18.2 17.5 16 17.5Q13.7 17.5 11.9 16.7Q10.2 15.8 9.2 14.3Q8.1 12.8 8.1 10.8Q8.1 8.7 9.3 7.3Q10.5 5.9 12.6 5.9Q14.5 5.9 15.6 7.2Q16.8 8.5 16.8 10.4Q16.8 12 15.7 13.2Q14.6 14.3 12.8 14.3H12.4Q13.6 16.1 16 16.1Q19.1 16.1 20.8 14.1Q22.5 12.1 22.5 9Q22.5 8.3 22.3 7Q22.1 5.8 21.7 4Q21.3 2.2 21 1.1Q20.8 -0 20.7 -0.5Q19.2 -0.1 17.2 -0.1Q13.4 -0.1 9.8 -2.3Q6.2 -4.5 4.2 -8.1Q2.2 -11.7 2.2 -15.9Q2.2 -19.8 4 -23.3Q5.8 -26.8 8.5 -29.7Q11.1 -32.6 13.8 -35.2ZM15 -36.3Q16 -36.9 17.2 -38.3Q18.3 -39.7 19.4 -41.6Q20.4 -43.4 21.1 -45.3Q21.7 -47.2 21.7 -48.7Q21.7 -50.2 21.3 -51.2Q20.8 -52.1 19.6 -52.1Q18.5 -52.1 17.5 -51.1Q16.5 -50.2 15.8 -48.6Q15 -46.9 14.6 -45Q14.1 -43 14.1 -40.9Q14.1 -39.5 14.4 -38.4Q14.7 -37.2 15 -36.3ZM21.8 -2.4Q26.1 -4.3 26.1 -10Q26.1 -11.9 25.1 -13.4Q24.2 -15 22.5 -15.9Q20.9 -16.9 18.9 -16.9ZM17.5 -16.7Q16.3 -16.4 15.3 -15.6Q14.2 -14.7 13.6 -13.5Q12.9 -12.3 12.9 -10.9Q12.9 -9.8 13.5 -8.6Q14.1 -7.5 14.9 -6.8Q15.5 -6.2 16.1 -6Q16.7 -5.7 16.7 -5.4Q16.7 -5.3 16.3 -5.1Q14.6 -5.5 13.3 -6.6Q11.9 -7.7 11.2 -9.3Q10.4 -10.9 10.4 -12.6Q10.4 -14.5 11.2 -16.3Q11.9 -18 13.3 -19.4Q14.7 -20.9 16.5 -21.6L15.2 -28.2Q10.1 -24.1 7.7 -20.1Q5.3 -16.1 5.3 -12.2Q5.3 -9.3 6.8 -6.9Q8.3 -4.4 10.9 -2.9Q13.5 -1.4 16.7 -1.4Q17.6 -1.4 18.5 -1.5Q19.4 -1.7 20.4 -2Z';
  const SIGN = { '♯': 'M4.3 -2V-8.3L2.2 -7.8V-12.2L4.3 -12.8V-21.4H5.6V-13.1L8.6 -13.8V-22.4H9.9V-14.2L12.1 -14.7V-10.3L9.9 -9.7V-3.4L12.1 -3.9V0.6L9.9 1.1V9.4H8.6V1.5L5.6 2.3V10.9H4.3V2.6L2.2 3.1V-1.4ZM8.6 -3.1V-9.4L5.6 -8.7V-2.4Z',
    '♭': 'M2.2 -27.1H3.6V-9.9Q5.2 -11.5 7.3 -11.5Q8.7 -11.5 9.8 -10.6Q11 -9.6 11 -7.8Q11 -6.4 10.1 -5.2Q9.3 -4 7.9 -2.9L4.8 -0.3Q4 0.4 3.3 1.1Q2.7 1.8 2.2 2.4ZM3.6 -0.5Q4.7 -1.8 5.5 -2.8Q6.3 -3.8 6.7 -4.6Q7.2 -5.5 7.5 -6.2Q7.7 -6.9 7.7 -7.5Q7.7 -8.7 7.1 -9.3Q6.6 -9.8 5.9 -9.8Q5.2 -9.8 4.5 -9.3Q3.8 -8.8 3.6 -7.9Z',
    '♮': 'M9.9 -13.9V9.7H8.6V0.4L2.2 2V-21.4H3.7V-12.3ZM8.7 -3.7V-9.3L3.6 -8.1V-2.5Z' };
  const E4 = 30; // Stufe der untersten Linie: 4 * 7 + 2
  const stepOf = m => (Math.floor(m / 12) - 1) * 7 + DIA[m % 12];
  const make = (tag, at, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (text) e.textContent = text;
    return e;
  };

  /* line: {notes, len, start}; opts: names, meter, pickup, last (letzte Zeile des Stücks) */
  TW.drawStaff = function (host, line, opts) {
    const o = opts || {};
    host.textContent = '';
    const h = 124, gap = 11, base = 82;
    const pos = n => n.at + (line.start || 0) - (o.pickup || 0);
    const onBar = t => Math.abs(t / o.meter - Math.round(t / o.meter)) < 1e-6;
    // Erst Vorzeichen und Taktstriche bestimmen, daraus den Platzbedarf. Vorzeichen gelten bis zum Taktende.
    let acc = {}, bar = null;
    const plan = line.notes.map((n, i) => {
      const p = { bar: !!o.meter && i > 0 && onBar(pos(n)), sign: '' };
      if (n.m !== null) {
        const s = stepOf(n.m), b = o.meter ? Math.floor(pos(n) / o.meter + 1e-6) : 0;
        if (b !== bar) { bar = b; acc = {}; }
        const own = TW.isBlack(n.m) ? (n.m % 12 === 10 ? '♭' : '♯') : '';
        p.sign = own || (acc[s] ? '♮' : '');
        acc[s] = own;
      }
      p.pre = (p.bar ? 5 : 0) + (p.sign ? 13 : 0);
      p.min = 27 + (n.d < 1 || n.d === 1.5 || n.d === 3 ? 8 : 0);
      p.weight = 0.55 + Math.min(n.d, 4) * 0.5;
      return p;
    });
    const left = o.meter ? 78 : 62;
    const need = plan.reduce((s, p) => s + p.pre + p.min, 0), sum = plan.reduce((s, p) => s + p.weight, 0);
    const w = Math.max(280, host.clientWidth * 124 / (host.clientHeight || 124), left + 24 + need);
    const spare = w - left - 24 - need;
    const svg = make('svg', { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h, role: 'img', 'aria-label': 'Notenzeile' });
    for (let i = 0; i < 5; i++) svg.appendChild(make('line', { x1: 8, x2: w - 8, y1: base - i * gap, y2: base - i * gap, class: 'ln' }));
    const barline = (at, wide) => svg.appendChild(make('line', { x1: at, x2: at, y1: base, y2: base - 4 * gap, class: wide ? 'ln wide' : 'ln' }));
    svg.appendChild(make('path', { d: CLEF, transform: 'translate(10 ' + base + ')', class: 'clef' }));
    if (o.meter) [[o.meter, base - 2 * gap - 1], [4, base - 1]].forEach(([t, y]) => svg.appendChild(make('text', { x: 54, y, class: 'time', 'text-anchor': 'middle' }, String(t))));
    let x = left;
    const cells = line.notes.map((n, i) => {
      const g = make('g', { class: 'nt' }), p = plan[i];
      if (p.bar) barline(x - 2);
      x += p.pre;
      const cx = x + 9;
      x += p.min + (p.weight / sum) * spare;
      if (n.m === null) {
        const full = n.d === o.meter; // Ganztaktpause hängt an der vierten Linie, die halbe liegt auf der dritten
        if (!full && (n.d === 3 || n.d === 1.5)) g.appendChild(make('circle', { cx: cx + 12, cy: base - 2.5 * gap, r: 2.2 }));
        if (n.d >= 2) g.appendChild(make('rect', { x: cx - 7, y: full ? base - 3 * gap : base - 2 * gap - 5, width: 14, height: 5 }));
        else if (n.d < 1) {
          g.appendChild(make('circle', { cx: cx - 3, cy: base - 27, r: 2.4 }));
          g.appendChild(make('path', { d: 'M' + (cx - 3) + ' ' + (base - 26) + 'q5 3 8-3l-5 17', class: 'st', fill: 'none' }));
        } else g.appendChild(make('path', { d: 'M' + (cx - 4) + ' ' + (base - 33) + 'l7 9-6 7 7 9q-9-3-6 6', class: 'st', fill: 'none' }));
        svg.appendChild(g);
        return g;
      }
      const s = stepOf(n.m) - E4, y = base - (s * gap) / 2;
      for (let l = -2; l >= s; l -= 2) g.appendChild(make('line', { x1: cx - 13, x2: cx + 13, y1: base - (l * gap) / 2, y2: base - (l * gap) / 2, class: 'st' }));
      for (let l = 10; l <= s; l += 2) g.appendChild(make('line', { x1: cx - 13, x2: cx + 13, y1: base - (l * gap) / 2, y2: base - (l * gap) / 2, class: 'st' }));
      g.appendChild(make('ellipse', { cx, cy: y, rx: 7.2, ry: 5, transform: 'rotate(-18 ' + cx + ' ' + y + ')', class: n.d >= 2 ? 'open' : 'full' }));
      if (p.sign) g.appendChild(make('path', { d: SIGN[p.sign], transform: 'translate(' + (cx - 22) + ' ' + (y + 5.7) + ')' }));
      if (n.d < 4) {
        const up = s < 4, sx = up ? cx + 6.6 : cx - 6.6, ey = up ? y - 34 : y + 34;
        g.appendChild(make('line', { x1: sx, x2: sx, y1: y, y2: ey, class: 'st' }));
        if (n.d < 1) g.appendChild(make('path', { d: 'M' + sx + ' ' + ey + (up ? 'q2 8 9 12 3 6 0 12' : 'q2-8 9-12 3-6 0-12'), class: 'st', fill: 'none' }));
      }
      if (n.d === 1.5 || n.d === 3) g.appendChild(make('circle', { cx: cx + 15, cy: s % 2 === 0 ? y - gap / 2 : y, r: 2.2 }));
      if (o.names) g.appendChild(make('text', { x: cx, y: h - 4, class: 'nm', 'text-anchor': 'middle' }, TW.nameOf(n.m)));
      svg.appendChild(g);
      return g;
    });
    if (o.last) { barline(w - 14); barline(w - 9.5, true); }
    else if (o.meter && onBar(line.start + line.len - (o.pickup || 0))) barline(w - 8);
    host.appendChild(svg);
    return cells;
  };
})();
