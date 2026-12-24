/* Tastenwerk – Notenzeile im Violinschlüssel (SVG). */
(function () {
  'use strict';
  const TW = window.TW;
  const NS = 'http://www.w3.org/2000/svg';
  const DIA = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 6, 6];
  const E4 = 30; // Stufe der untersten Linie: 4 * 7 + 2
  const stepOf = m => (Math.floor(m / 12) - 1) * 7 + DIA[m % 12];
  const make = (tag, at, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (text) e.textContent = text;
    return e;
  };

  /* line: {notes, len}; opts: names, meter */
  TW.drawStaff = function (host, line, opts) {
    const o = opts || {};
    host.textContent = '';
    const w = Math.max(280, host.clientWidth * 124 / (host.clientHeight || 124), 96 + line.notes.length * 27), h = 124, gap = 11, base = 82;
    const svg = make('svg', { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h, role: 'img', 'aria-label': 'Notenzeile' });
    for (let i = 0; i < 5; i++) svg.appendChild(make('line', { x1: 8, x2: w - 8, y1: base - i * gap, y2: base - i * gap, class: 'ln' }));
    svg.appendChild(make('text', { x: 10, y: base - gap + 1, class: 'clef' }, '\u{1D11E}'));
    const left = 62, span = w - left - 26;
    // Breite nach Dauer, aber kurze Noten bekommen Mindestplatz
    const weights = line.notes.map(n => 0.55 + Math.min(n.d, 4) * 0.5);
    const sum = weights.reduce((a, b) => a + b, 0);
    let x = left;
    let acc = {}, bar = null; // Vorzeichen gelten bis zum Taktende
    const cells = line.notes.map((n, i) => {
      const g = make('g', { class: 'nt' });
      const cx = x + 9;
      x += (weights[i] / sum) * span;
      if (o.meter && i && Math.abs((n.at + (line.start || 0) - (o.pickup || 0)) % o.meter) < 1e-6) {
        svg.appendChild(make('line', { x1: cx - 13, x2: cx - 13, y1: base, y2: base - 4 * gap, class: 'ln' }));
      }
      if (n.m === null) {
        if (n.d >= 2) g.appendChild(make('rect', { x: cx - 7, y: base - 2 * gap - 5, width: 14, height: 5 }));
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
      const b = o.meter ? Math.floor((n.at + (line.start || 0) - (o.pickup || 0)) / o.meter + 1e-6) : 0;
      if (b !== bar) { bar = b; acc = {}; }
      const sign = TW.isBlack(n.m) ? (n.m % 12 === 10 ? '♭' : '♯') : '';
      if (sign || acc[s]) g.appendChild(make('text', { x: cx - 20, y: y + 6, class: 'sharp' }, sign || '♮'));
      acc[s] = sign;
      if (n.d < 4) {
        const up = s < 4, sx = up ? cx + 6.6 : cx - 6.6, ey = up ? y - 34 : y + 34;
        g.appendChild(make('line', { x1: sx, x2: sx, y1: y, y2: ey, class: 'st' }));
        if (n.d < 1) g.appendChild(make('path', { d: 'M' + sx + ' ' + ey + (up ? 'q2 8 9 12 3 6 0 12' : 'q2-8 9-12 3-6 0-12'), class: 'st', fill: 'none' }));
      }
      if (n.d === 1.5 || n.d === 3) g.appendChild(make('circle', { cx: cx + 13, cy: y - 3, r: 2.2 }));
      if (o.names) g.appendChild(make('text', { x: cx, y: h - 4, class: 'nm', 'text-anchor': 'middle' }, TW.nameOf(n.m)));
      svg.appendChild(g);
      return g;
    });
    host.appendChild(svg);
    return cells;
  };
})();
