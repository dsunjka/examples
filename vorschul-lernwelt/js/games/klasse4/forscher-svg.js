/* ==========================================================================
   Forscherwelt (Klasse 4): selbstgezeichnete Abbildungen (SVG als Text) für die Erklärkarten und einzelne Quizfragen.
   LT.k4.fo.svg(name, opts) → SVG-Text. Alle Abbildungen sind auf hellem Grund gedacht (die Hülle .fo-fig setzt ihn selbst) und
   brauchen keine Schrift außerhalb von system-ui. Sie enthalten keine Emojis und keine Animation.
   Ansicht 320 × 190; Beschriftungen mindestens 11 Einheiten hoch (auf dem Handy ≥ 9 px).
   Die Erdbahn-Abbildung nutzt dieselbe Rechnung wie das Experiment (K.fo.sim.earth).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = (LT.k4 = LT.k4 || {});
  const FO = (K.fo = K.fo || {});

  const INK = '#2b2d42', SOFT = '#5c6080', WIRE = '#475569', RED = '#e03131', BLUE = '#1971c2', YEL = '#ffd43b', GRAY = '#adb5bd', GREEN = '#2f9e44';
  const r1 = (n) => Math.round(n * 10) / 10;
  const svg = (inner, label, vb) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb || '0 0 320 190'}" role="img" aria-label="${label}" focusable="false">${inner}</svg>`;
  const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 12}" fill="${o.fill || INK}" text-anchor="${o.anchor || 'middle'}" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif"${o.bold ? ' font-weight="700"' : ''}>${s}</text>`;
  const line = (x1, y1, x2, y2, c = WIRE, w = 4, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
  const rect = (x, y, w, h, f, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx == null ? 3 : o.rx}" fill="${f}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 2}"` : ''}/>`;
  const circ = (x, y, r, f, o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 2}"` : ''}/>`;
  const path = (d, o = {}) => `<path d="${d}" fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 3}" stroke-linecap="round" stroke-linejoin="round"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
  const arrow = (x1, y1, x2, y2, c = INK, w = 3) => {
    const a = Math.atan2(y2 - y1, x2 - x1), h = 8;
    const p1 = [x2 - h * Math.cos(a - 0.5), y2 - h * Math.sin(a - 0.5)], p2 = [x2 - h * Math.cos(a + 0.5), y2 - h * Math.sin(a + 0.5)];
    return line(x1, y1, x2, y2, c, w) + path(`M${r1(p1[0])},${r1(p1[1])} L${x2},${y2} L${r1(p2[0])},${r1(p2[1])}`, { stroke: c, sw: w });
  };

  /* ---------- Bauteile des Stromkreises (Schaltzeichen und Bild zugleich) ---------- */
  const battery = (x, y) => rect(x - 12, y - 24, 24, 48, '#f59f00', { rx: 5 }) + rect(x - 12, y - 24, 24, 11, '#e8590c', { rx: 5 }) + T(x, y + 7, '+', { fill: '#fff', size: 15, bold: true }) + T(x, y + 21, '−', { fill: '#fff', size: 15, bold: true });
  function lamp(x, y, lit, dim) {
    const glow = lit ? circ(x, y, dim ? 21 : 27, dim ? 'rgba(255,212,59,.14)' : 'rgba(255,212,59,.45)') : '';
    const rays = lit ? [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), ri = dim ? 19 : 22, ro = dim ? 22 : 29; return line(r1(x + ri * c), r1(y + ri * s), r1(x + ro * c), r1(y + ro * s), dim ? '#f3c77a' : '#f08c00', 2); }).join('') : '';
    return glow + rays + circ(x, y, 15, lit ? (dim ? '#fff1b8' : YEL) : '#f1f3f5', { stroke: WIRE, sw: 3 }) + line(x - 10, y - 10, x + 10, y + 10, WIRE, 2.5) + line(x - 10, y + 10, x + 10, y - 10, WIRE, 2.5);
  }
  function sw(x, y, closed) {
    return circ(x - 20, y, 4, WIRE) + circ(x + 20, y, 4, WIRE) + (closed ? line(x - 20, y, x + 20, y, '#2f9e44', 5) : line(x - 20, y, x + 14, y - 24, '#e03131', 5));
  }
  /** Stromkreis als Rechteck: Batterie links, Lampe(n) oben, Schalter unten. o: { sw: null|'open'|'closed', lamps: 1|2, lit, dim, labels, gap } */
  function circuit(o = {}) {
    const lamps = o.lamps || 1, lit = !!o.lit, X0 = 50, X1 = 270, Y0 = 58, Y1 = 158;
    let s = '';
    s += path(`M${X0},${Y0} H${X1} V${Y1} H${X0} V${Y0}`, { stroke: WIRE, sw: 4 });
    // Lücken für Bauteile zeichnet das Bauteil selbst über die Leitung
    s += rect(X0 - 16, 80, 32, 62, '#fff', { rx: 0 }) + battery(X0, 110);
    const lx = lamps === 1 ? [160] : [120, 200];
    lx.forEach((x) => { s += rect(x - 20, Y0 - 6, 40, 12, '#fff', { rx: 0 }) + line(x - 20, Y0, x - 14, Y0, WIRE, 4) + line(x + 14, Y0, x + 20, Y0, WIRE, 4) + lamp(x, Y0, lit, o.dim); });
    if (o.sw) s += rect(130, Y1 - 6, 60, 12, '#fff', { rx: 0 }) + sw(160, Y1, o.sw === 'closed');
    if (o.gap) s += rect(130, Y1 - 6, 60, 12, '#fff', { rx: 0 }) + circ(135, Y1, 5, WIRE) + circ(185, Y1, 5, WIRE);
    if (o.bridge) s += rect(135, Y1 - 8, 50, 16, o.bridge, { rx: 5, stroke: WIRE, sw: 2 });
    if (o.labels !== false) {
      s += T(X0 + 20, 114, 'Quelle', { anchor: 'start', size: 12, fill: SOFT });
      s += T(160, 106, lamps === 1 ? 'Verbraucher' : 'zwei Verbraucher', { size: 12, fill: SOFT });
      s += T(160, 186, o.sw ? 'Schalter' : o.gap ? 'Lücke' : 'Leitung', { size: 12, fill: SOFT });
    }
    return s;
  }

  const FIG = {};
  const cap = (o, t) => (o && o.cap === false ? '' : T(160, 18, t, { size: 13, bold: true }));
  FIG.kreis = (o) => svg(circuit({ sw: 'closed', lamps: 1, lit: true, labels: !(o && o.cap === false) }) + cap(o, 'Stromkreis geschlossen: Die Lampe leuchtet'), 'Ein geschlossener Stromkreis mit Batterie, Schalter und leuchtender Lampe', '0 0 320 198');
  FIG['kreis-offen'] = (o) => svg(circuit({ sw: 'open', lamps: 1, lit: false, labels: !(o && o.cap === false) }) + cap(o, 'Stromkreis offen: Die Lampe bleibt dunkel'), 'Ein Stromkreis mit Batterie, Schalter und Lampe; der Schalter ist offen und die Lampe ist dunkel', '0 0 320 198');
  FIG['kreis-luecke'] = (o) => svg(circuit({ gap: true, lamps: 1, lit: false, labels: !(o && o.cap === false) }) + cap(o, 'Eine Lücke in der Leitung'), 'Ein Stromkreis mit Batterie und Lampe und einer Lücke in der Leitung; die Lampe ist dunkel', '0 0 320 198');

  FIG.leiter = () => {
    let s = rect(8, 28, 148, 154, '#e7f5ff', { rx: 10 }) + rect(164, 28, 148, 154, '#fff4e6', { rx: 10 });
    s += T(82, 20, 'Leiter', { size: 13, bold: true, fill: GREEN }) + T(238, 20, 'Nichtleiter', { size: 13, bold: true, fill: '#c2410c' });
    s += rect(36, 46, 8, 50, '#868e96', { rx: 2 }) + rect(29, 40, 22, 8, '#868e96', { rx: 3 }) + T(40, 112, 'Eisennagel', { size: 10 });
    s += rect(72, 56, 56, 8, '#3a3a45', { rx: 3 }) + path('M128,56 L139,60 L128,64 Z', { fill: '#f1d5b0' }) + T(104, 80, 'Graphit', { size: 10 }) + T(104, 92, '(Bleistiftmine)', { size: 9, fill: SOFT });
    s += path('M54,122 H104 V160 Q104,166 98,166 H60 Q54,166 54,160 Z', { fill: '#a5d8ff', stroke: WIRE, sw: 2 }) + path('M58,136 Q69,132 79,136 T100,136', { stroke: '#fff', sw: 2 }) + T(79, 178, 'Salzwasser', { size: 10 });
    s += rect(176, 46, 56, 12, '#c08a4a', { rx: 3 }) + T(204, 74, 'Holz', { size: 10 });
    s += path('M252,44 H284 L280,80 H256 Z', { fill: 'rgba(165,216,255,.5)', stroke: WIRE, sw: 2 }) + T(268, 94, 'Glas', { size: 10 });
    s += circ(194, 128, 17, '#495057') + circ(194, 128, 8, '#e9ecef') + T(194, 160, 'Gummi', { size: 10 });
    s += rect(236, 112, 48, 30, '#ff8787', { rx: 8 }) + circ(250, 127, 4, '#fff') + T(260, 160, 'Kunststoff', { size: 10 });
    return svg(s, 'Leiter wie Eisen, Graphit und Salzwasser links, Nichtleiter wie Holz, Glas, Gummi und Kunststoff rechts');
  };

  FIG.reihe = () => {
    // links: Reihenschaltung (beide Lampen schwächer); rechts: Parallelschaltung (jede hell)
    let s = T(80, 16, 'in Reihe', { size: 13, bold: true }) + T(240, 16, 'parallel', { size: 13, bold: true });
    s += path('M20,62 H140 V152 H20 Z', { stroke: WIRE, sw: 3 }) + rect(10, 94, 20, 40, '#fff', { rx: 0 }) + battery(20, 114).replace(/<text[^>]*>[^<]*<\/text>/g, '');
    s += rect(46, 56, 28, 12, '#fff', { rx: 0 }) + lamp(60, 62, true, true) + rect(96, 56, 28, 12, '#fff', { rx: 0 }) + lamp(110, 62, true, true);
    s += T(80, 108, 'beide leuchten', { size: 11, fill: SOFT }) + T(80, 122, 'nur schwach', { size: 11, fill: SOFT, bold: true });
    s += path('M180,62 H300 V152 H180 Z', { stroke: WIRE, sw: 3 }) + rect(170, 94, 20, 40, '#fff', { rx: 0 }) + battery(180, 114).replace(/<text[^>]*>[^<]*<\/text>/g, '');
    s += line(212, 62, 212, 152, WIRE, 3) + line(268, 62, 268, 152, WIRE, 3);
    s += rect(196, 92, 32, 40, '#fff', { rx: 0 }) + lamp(212, 112, true, false) + rect(252, 92, 32, 40, '#fff', { rx: 0 }) + lamp(268, 112, true, false);
    s += T(80, 174, 'eine fällt aus: alle aus', { size: 11, fill: SOFT }) + T(240, 174, 'jede Lampe hell', { size: 11, fill: SOFT, bold: true });
    return svg(s, 'Zwei Lampen in Reihe leuchten schwächer, zwei Lampen parallel leuchten jede hell');
  };

  FIG.quellen = () => {
    let s = '';
    // Batterie
    s += battery(40, 70).replace(/<text[^>]*>[^<]*<\/text>/g, '') + T(40, 118, 'Batterie', { size: 12, bold: true });
    // Solarzelle
    s += path('M92,50 L148,50 L156,86 L84,86 Z', { fill: '#1c3d7a' }) + [0, 1, 2].map((i) => line(100 + i * 18, 50, 96 + i * 20, 86, '#74c0fc', 1.5)).join('') + line(88, 68, 152, 68, '#74c0fc', 1.5) + circ(120, 28, 9, YEL) + [0, 60, 120, 180].map((a) => line(r1(120 + 13 * Math.cos((a * Math.PI) / 180)), r1(28 + 13 * Math.sin((a * Math.PI) / 180)), r1(120 + 18 * Math.cos((a * Math.PI) / 180)), r1(28 + 18 * Math.sin((a * Math.PI) / 180)), '#f08c00', 2)).join('') + T(120, 118, 'Solarzelle', { size: 12, bold: true });
    // Dynamo am Fahrrad
    s += circ(205, 78, 30, 'none', { stroke: WIRE, sw: 4 }) + circ(205, 78, 4, WIRE) + rect(226, 60, 22, 16, '#868e96', { rx: 4 }) + circ(232, 90, 0.1, WIRE) + T(215, 118, 'Dynamo', { size: 12, bold: true }) + T(215, 132, 'am Fahrrad', { size: 11, fill: SOFT });
    // Steckdose
    s += rect(268, 52, 44, 44, '#f1f3f5', { rx: 8, stroke: WIRE, sw: 2 }) + circ(283, 74, 4, WIRE) + circ(298, 74, 4, WIRE) + T(290, 118, 'Steckdose', { size: 12, bold: true });
    s += T(160, 156, 'Batterie, Solarzelle und Dynamo sind für Kinder ungefährlich.', { size: 11, fill: SOFT }) + T(160, 172, 'Finger weg von der Steckdose!', { size: 11, fill: RED, bold: true });
    return svg(s, 'Stromquellen: Batterie, Solarzelle, Dynamo am Fahrrad und Steckdose');
  };

  FIG.energie = () => {
    let s = T(160, 18, 'Elektrische Energie wird umgewandelt', { size: 13, bold: true });
    s += rect(14, 36, 82, 54, '#e7f5ff', { rx: 10 }) + T(55, 58, 'Lampe', { size: 12, bold: true }) + T(55, 74, 'Licht + Wärme', { size: 11, fill: SOFT });
    s += rect(120, 36, 82, 54, '#fff4e6', { rx: 10 }) + T(161, 58, 'Toaster', { size: 12, bold: true }) + T(161, 74, 'Wärme', { size: 11, fill: SOFT });
    s += rect(226, 36, 82, 54, '#ebfbee', { rx: 10 }) + T(267, 58, 'Motor', { size: 12, bold: true }) + T(267, 74, 'Bewegung', { size: 11, fill: SOFT });
    s += rect(14, 104, 82, 54, '#f3f0ff', { rx: 10 }) + T(55, 126, 'Lautsprecher', { size: 12, bold: true }) + T(55, 142, 'Schall', { size: 11, fill: SOFT });
    s += rect(120, 104, 188, 54, '#fff9db', { rx: 10 }) + T(214, 126, 'Solarzelle (umgekehrt)', { size: 12, bold: true }) + T(214, 142, 'Licht wird zu elektrischer Energie', { size: 11, fill: SOFT });
    s += T(160, 180, 'Energie geht nicht verloren: Sie wird nur umgewandelt.', { size: 11, fill: SOFT });
    return svg(s, 'Energieumwandlung: Lampe macht Licht und Wärme, Toaster Wärme, Motor Bewegung, Lautsprecher Schall');
  };

  FIG.sicher = () => {
    let s = rect(8, 8, 148, 174, '#ebfbee', { rx: 12 }) + rect(164, 8, 148, 174, '#fff5f5', { rx: 12 });
    s += battery(82, 70).replace(/<text[^>]*>[^<]*<\/text>/g, '') + T(82, 124, 'Flachbatterie', { size: 12, bold: true }) + T(82, 140, '4,5 Volt', { size: 12, fill: SOFT }) + T(82, 160, 'zum Experimentieren', { size: 11, fill: GREEN, bold: true });
    s += rect(216, 40, 44, 44, '#f1f3f5', { rx: 8, stroke: WIRE, sw: 2 }) + circ(231, 62, 4, WIRE) + circ(245, 62, 4, WIRE);
    s += circ(238, 62, 40, 'none', { stroke: RED, sw: 6 }) + line(210, 34, 266, 90, RED, 6);
    s += T(238, 124, 'Steckdose', { size: 12, bold: true }) + T(238, 140, '230 Volt', { size: 12, fill: SOFT }) + T(238, 160, 'nie damit experimentieren!', { size: 11, fill: RED, bold: true });
    return svg(s, 'Links die ungefährliche Flachbatterie mit 4,5 Volt, rechts die durchgestrichene Steckdose mit 230 Volt');
  };

  /* ---------- Magnet ---------- */
  const bar = (x, y, w, h, flip) => {
    const a = flip ? [BLUE, RED] : [RED, BLUE], l = flip ? ['S', 'N'] : ['N', 'S'];
    return rect(x, y, w / 2, h, a[0], { rx: 3 }) + rect(x + w / 2, y, w / 2, h, a[1], { rx: 3 }) + T(x + w / 4, y + h / 2 + 6, l[0], { fill: '#fff', size: 17, bold: true }) + T(x + (3 * w) / 4, y + h / 2 + 6, l[1], { fill: '#fff', size: 17, bold: true });
  };
  FIG.pole = () => {
    let s = T(160, 14, 'Ungleiche Pole ziehen sich an', { size: 12, bold: true, fill: GREEN });
    s += bar(60, 26, 80, 28, false) + arrow(143, 40, 154, 40, GREEN, 3) + arrow(177, 40, 166, 40, GREEN, 3) + bar(180, 26, 80, 28, false);
    s += T(160, 74, 'S und N treffen sich: anziehen', { size: 11, fill: SOFT });
    s += T(160, 104, 'Gleiche Pole stoßen sich ab', { size: 12, bold: true, fill: RED });
    s += bar(60, 116, 80, 28, false) + arrow(158, 130, 146, 130, RED, 3) + arrow(162, 130, 174, 130, RED, 3) + bar(180, 116, 80, 28, true);
    s += T(160, 164, 'S und S (oder N und N): abstoßen', { size: 11, fill: SOFT });
    return svg(s, 'Zwei Stabmagnete: Nordpol und Südpol ziehen sich an, zwei gleiche Pole stoßen sich ab');
  };

  FIG.stoffe = () => {
    let s = bar(40, 16, 70, 26, false);
    s += rect(112, 24, 46, 6, '#868e96', { rx: 2 }) + rect(156, 19, 6, 16, '#868e96', { rx: 2 }) + T(134, 54, 'Eisennagel', { size: 11 });
    s += T(75, 58, 'zieht an', { size: 12, bold: true, fill: GREEN });
    s += T(160, 84, 'Angezogen werden Eisen, Nickel und Kobalt (und Stahl).', { size: 11, fill: GREEN, bold: true });
    s += T(160, 112, 'Nicht angezogen werden:', { size: 12, bold: true, fill: RED });
    [[30, 'Alufolie', '#ced4da'], [100, 'Holz', '#c08a4a'], [170, 'Glas', '#a5d8ff'], [240, 'Kupfer', '#d9822b']].forEach(([x, n, c]) => { s += rect(x, 120, 48, 26, c, { rx: 6 }) + T(x + 24, 162, n, { size: 11 }); });
    s += T(160, 182, 'auch Kunststoff und Papier nicht', { size: 11, fill: SOFT });
    return svg(s, 'Ein Magnet zieht einen Eisennagel an, aber keine Alufolie, kein Holz, kein Glas und kein Kupfer');
  };

  FIG.feld = () => {
    let s = bar(120, 78, 80, 34, false);
    // Feldlinien: Ellipsen-Bögen von N (links) nach S (rechts)
    [[26, 20], [42, 34], [58, 48]].forEach(([ry, rx]) => {
      s += path(`M120,${95 - 8} C${120 - rx * 1.2},${95 - ry * 1.4} ${200 + rx * 1.2},${95 - ry * 1.4} 200,${95 - 8}`, { stroke: '#868e96', sw: 1.6, dash: '4 3' });
      s += path(`M120,${95 + 8} C${120 - rx * 1.2},${95 + ry * 1.4} ${200 + rx * 1.2},${95 + ry * 1.4} 200,${95 + 8}`, { stroke: '#868e96', sw: 1.6, dash: '4 3' });
    });
    s += T(160, 14, 'Das Magnetfeld ist unsichtbar. Eisenfeilspäne zeigen es.', { size: 11, fill: SOFT });
    s += T(160, 184, 'Am stärksten ist es an den Polen.', { size: 11, fill: SOFT });
    // Hufeisenmagnet: linker Schenkel Nordpol (rot), rechter Südpol (blau), Bogen unten
    s += path('M240,40 V82 A22,22 0 0 0 262,104', { stroke: RED, sw: 12 }) + path('M262,104 A22,22 0 0 0 284,82 V40', { stroke: BLUE, sw: 12 });
    s += T(262, 132, 'Hufeisenmagnet', { size: 11, bold: true }) + T(240, 32, 'N', { size: 12, bold: true, fill: RED }) + T(284, 32, 'S', { size: 12, bold: true, fill: BLUE });
    return svg(s, 'Ein Stabmagnet mit gestrichelten Magnetfeldlinien und ein Hufeisenmagnet');
  };

  /** Kompass: Nadel zeigt nach Norden (oben); o.rot dreht das Gehäuse (nur die Windrose), die Nadel bleibt nach Norden. */
  function compass(cx, cy, r, needleDeg, roseDeg) {
    let s = circ(cx, cy, r, '#fff', { stroke: WIRE, sw: 4 });
    if (roseDeg === null) { for (let a = 0; a < 360; a += 45) { const t = ((a + needleDeg) * Math.PI) / 180; s += line(r1(cx + (r - 4) * Math.sin(t)), r1(cy - (r - 4) * Math.cos(t)), r1(cx + (r - 15) * Math.sin(t)), r1(cy - (r - 15) * Math.cos(t)), INK, 3); } }
    else [['N', 0], ['O', 90], ['S', 180], ['W', 270]].forEach(([n, a]) => { const t = ((a + roseDeg) * Math.PI) / 180; s += T(r1(cx + (r - 13) * Math.sin(t)), r1(cy - (r - 13) * Math.cos(t) + 5), n, { size: Math.max(11, r / 4.5), bold: true, fill: n === 'N' ? RED : INK }); });
    const t = (needleDeg * Math.PI) / 180, nx = Math.sin(t), ny = -Math.cos(t), L = r - 24, w = 6;
    const px = -ny, py = nx;
    s += path(`M${r1(cx + nx * L)},${r1(cy + ny * L)} L${r1(cx + px * w)},${r1(cy + py * w)} L${r1(cx - px * w)},${r1(cy - py * w)} Z`, { fill: RED });
    s += path(`M${r1(cx - nx * L)},${r1(cy - ny * L)} L${r1(cx + px * w)},${r1(cy + py * w)} L${r1(cx - px * w)},${r1(cy - py * w)} Z`, { fill: '#e9ecef', stroke: GRAY, sw: 1 });
    s += circ(cx, cy, 3.5, INK);
    return s;
  }
  FO.compassSvg = compass;
  FIG.kompass = () => {
    let s = compass(84, 98, 62, 0, 0);
    s += T(84, 14, 'Kompass', { size: 12, bold: true });
    // Erde als Magnet
    s += circ(240, 96, 52, '#74c0fc') + path('M196,80 Q215,64 232,84 Q250,100 226,112 Q205,110 196,80 Z', { fill: '#69db7c' }) + path('M252,60 Q272,72 266,98 Q254,92 252,60 Z', { fill: '#69db7c' });
    s += rect(233, 38, 14, 112, '#495057', { rx: 6 });
    s += T(240, 30, 'Norden', { size: 11, bold: true }) + T(240, 170, 'Süden', { size: 11, bold: true });
    s += T(160, 184, 'Die Erde wirkt wie ein riesiger Magnet.', { size: 11, fill: SOFT });
    return svg(s, 'Ein Kompass, dessen rote Nadelspitze nach Norden zeigt, und die Erde, die wie ein Magnet wirkt');
  };

  /* ---------- Schall ---------- */
  const wave = (x0, x1, y, amp, periods, c = BLUE, w = 3) => {
    const n = 120, pts = [];
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; pts.push(`${i ? 'L' : 'M'}${r1(x)},${r1(y - amp * Math.sin((i / n) * periods * 2 * Math.PI))}`); }
    return path(pts.join(' '), { stroke: c, sw: w });
  };
  FO.waveSvg = wave;
  FIG.schwing = () => {
    let s = T(160, 16, 'Schall entsteht durch Schwingungen', { size: 13, bold: true });
    s += rect(20, 104, 80, 50, '#c08a4a', { rx: 4 }) + rect(24, 96, 76, 8, '#ffd43b', { rx: 2 });
    s += rect(100, 96, 100, 8, '#ffd43b', { rx: 2 }).replace('<rect', '<rect transform="rotate(9 100 100)"') + rect(100, 96, 100, 8, 'rgba(255,212,59,.4)', { rx: 2 }).replace('<rect', '<rect transform="rotate(-9 100 100)"');
    s += T(60, 172, 'Tischkante', { size: 11 }) + T(150, 62, 'Lineal schwingt', { size: 11, fill: SOFT });
    s += path('M262,152 V104 M246,52 V104 Q262,118 278,104 V52', { stroke: GRAY, sw: 6 }) + path('M238,62 Q230,74 238,86 M286,62 Q294,74 286,86', { stroke: BLUE, sw: 2.5 }) + path('M232,54 Q220,74 232,94 M292,54 Q304,74 292,94', { stroke: BLUE, sw: 2.5 });
    s += T(262, 172, 'Stimmgabel', { size: 11 });
    return svg(s, 'Ein schwingendes Lineal an der Tischkante und eine Stimmgabel: Schall entsteht durch Schwingungen');
  };

  FIG.ausbreitung = () => {
    let s = T(160, 16, 'Schall braucht einen Stoff', { size: 13, bold: true });
    s += rect(10, 40, 34, 48, '#495057', { rx: 6 }) + circ(27, 64, 11, '#868e96');
    [14, 24, 34].forEach((r) => { s += path(`M${50},${64 - r} A${r},${r} 0 0 1 ${50},${64 + r}`, { stroke: BLUE, sw: 2.5 }); });
    s += T(34, 106, 'Lautsprecher', { size: 10 });
    s += rect(110, 42, 60, 36, '#e7f5ff', { rx: 6 }) + T(140, 64, 'Luft', { size: 12, bold: true }) + rect(178, 42, 60, 36, '#a5d8ff', { rx: 6 }) + T(208, 64, 'Wasser', { size: 12, bold: true }) + rect(246, 42, 64, 36, '#dee2e6', { rx: 6 }) + T(278, 64, 'Metall', { size: 12, bold: true });
    s += T(140, 98, 'gut', { size: 11, fill: GREEN, bold: true }) + T(208, 98, 'schneller', { size: 11, fill: GREEN, bold: true }) + T(278, 98, 'schneller', { size: 11, fill: GREEN, bold: true });
    s += rect(30, 124, 260, 52, '#212529', { rx: 8 }) + T(160, 146, 'Vakuum (leerer Raum, z. B. Weltall)', { size: 12, fill: '#fff', bold: true }) + T(160, 164, 'kein Stoff: kein Schall', { size: 12, fill: '#ffa8a8', bold: true });
    return svg(s, 'Schall breitet sich in Luft, Wasser und Metall aus, im leeren Raum (Vakuum) nicht');
  };

  FIG.wellen = () => {
    let s = T(80, 14, 'Tonhöhe', { size: 13, bold: true }) + T(240, 14, 'Lautstärke', { size: 13, bold: true });
    s += wave(10, 150, 48, 20, 3, BLUE) + T(80, 84, 'tiefer Ton:', { size: 10, bold: true }) + T(80, 96, 'wenige Schwingungen', { size: 10, fill: SOFT });
    s += wave(10, 150, 132, 20, 9, '#7048e8') + T(80, 168, 'hoher Ton:', { size: 10, bold: true }) + T(80, 180, 'viele Schwingungen', { size: 10, fill: SOFT });
    s += wave(170, 310, 48, 8, 5, BLUE) + T(240, 84, 'leise:', { size: 10, bold: true }) + T(240, 96, 'kleine Schwingung', { size: 10, fill: SOFT });
    s += wave(170, 310, 132, 26, 5, '#d6336c') + T(240, 168, 'laut:', { size: 10, bold: true }) + T(240, 180, 'große Schwingung', { size: 10, fill: SOFT });
    s += line(160, 24, 160, 184, '#dee2e6', 2);
    return svg(s, 'Wellenbilder: viele Schwingungen bedeuten einen hohen Ton, eine große Schwingung bedeutet einen lauten Ton');
  };

  FIG.echo = () => {
    let s = T(160, 14, 'Echo: Der Schall wird zurückgeworfen', { size: 13, bold: true });
    s += circ(40, 108, 11, '#ffd8a8', { stroke: WIRE, sw: 2 }) + rect(31, 120, 18, 32, '#4dabf7', { rx: 5 }) + T(40, 166, 'Rufer', { size: 11 });
    s += rect(264, 54, 24, 100, '#adb5bd', { rx: 3 }) + T(276, 166, 'Felswand', { size: 11 });
    s += arrow(62, 96, 252, 96, BLUE, 3) + arrow(252, 124, 62, 124, '#d6336c', 3);
    s += T(158, 88, 'hin', { size: 11, fill: BLUE, bold: true }) + T(158, 144, 'zurück', { size: 11, fill: '#d6336c', bold: true });
    s += T(160, 185, 'In einer Sekunde läuft Schall in Luft etwa 340 m.', { size: 11, fill: SOFT });
    return svg(s, 'Ein Rufer, ein Schallweg hin zur Felswand und ein Schallweg zurück');
  };

  FIG.hoerschutz = () => {
    let s = T(160, 14, 'Laut ist nicht immer harmlos', { size: 13, bold: true });
    // Ohr (stilisiert)
    s += path('M70,60 Q70,30 96,30 Q124,30 124,62 Q124,84 108,96 Q100,104 102,122 Q104,140 84,140 Q70,140 70,124', { stroke: '#d9822b', sw: 7 }) + path('M96,52 Q112,52 108,70 Q104,80 94,84', { stroke: '#d9822b', sw: 4 });
    // Kopfhörer
    s += path('M40,100 Q40,36 98,36', { stroke: INK, sw: 6 }) + rect(30, 92, 18, 34, '#2b2d42', { rx: 8 });
    // Lautstärkeleiter
    [['Flüstern', 36, '#69db7c'], ['Unterhaltung', 52, '#ffd43b'], ['Straßenlärm', 70, '#ffa94d'], ['Feuerwerk, Disco', 90, '#ff6b6b']].forEach(([n, h, c], i) => { s += rect(172 + i * 36, 150 - h, 30, h, c, { rx: 4 }); s += `<text transform="translate(${190 + i * 36},148) rotate(-90)" font-size="10" fill="${INK}" font-family="system-ui,sans-serif" text-anchor="start" dy="-6">${n}</text>`; });
    s += T(160, 180, 'Dauerlärm kann das Gehör schädigen.', { size: 11, fill: SOFT });
    return svg(s, 'Ein Ohr mit Kopfhörer und Balken, die zeigen, dass Lärm lauter sein kann als eine Unterhaltung');
  };

  /* ---------- Erde, Sonne, Wetter ---------- */
  /** Die Erde mit geneigter Achse (23,4°) und Tag/Nacht-Hälfte; sun = Richtung zur Sonne in Grad (0 = rechts, math. Drehsinn, Bild-Koordinaten y nach unten). */
  function earth(cx, cy, r, sunDeg, o = {}) {
    const tilt = 23.4, a = (tilt * Math.PI) / 180, sd = (sunDeg * Math.PI) / 180;
    const sx = Math.cos(sd), sy = Math.sin(sd); // Richtung zur Sonne
    const px = -sy, py = sx; // senkrecht dazu
    let s = circ(cx, cy, r, '#1f3a68');
    // beleuchtete Halbscheibe: Halbkreis zur Sonne hin
    s += path(`M${r1(cx + px * r)},${r1(cy + py * r)} A${r},${r} 0 0 ${sx * py - sy * px > 0 ? 0 : 1} ${r1(cx - px * r)},${r1(cy - py * r)} Z`, { fill: '#4dabf7' });
    // Kontinent-Flecken
    s += `<g opacity=".85">${circ(cx - r * 0.2, cy - r * 0.3, r * 0.28, '#69db7c')}${circ(cx + r * 0.25, cy + r * 0.2, r * 0.22, '#69db7c')}</g>`;
    s += circ(cx, cy, r, 'none', { stroke: '#0b2545', sw: 1.5 });
    // Achse: Nordpol oben, nach rechts geneigt (immer gleich)
    const ax = Math.sin(a), ay = -Math.cos(a);
    s += line(r1(cx - ax * (r + 11)), r1(cy - ay * (r + 11)), r1(cx + ax * (r + 11)), r1(cy + ay * (r + 11)), '#f03e3e', 2.2);
    if (o.label !== false) s += T(r1(cx + ax * (r + 20)), r1(cy + ay * (r + 20) + 4), 'N', { size: Math.max(10, r * 0.55), bold: true, fill: RED });
    return s;
  }
  FO.earthSvg = earth;

  FIG.tagnacht = () => {
    let s = circ(40, 95, 30, YEL) + [0, 40, 80, 120, 160, 200, 240, 280, 320].map((d) => line(r1(40 + 36 * Math.cos((d * Math.PI) / 180)), r1(95 + 36 * Math.sin((d * Math.PI) / 180)), r1(40 + 46 * Math.cos((d * Math.PI) / 180)), r1(95 + 46 * Math.sin((d * Math.PI) / 180)), '#f08c00', 2.5)).join('');
    s += T(40, 150, 'Sonne', { size: 11, bold: true });
    s += arrow(95, 70, 125, 70, '#f08c00', 3) + arrow(95, 95, 125, 95, '#f08c00', 3) + arrow(95, 120, 125, 120, '#f08c00', 3);
    s += earth(190, 95, 52, 180);
    s += T(150, 168, 'Tag', { size: 12, bold: true, fill: '#1864ab' }) + T(236, 168, 'Nacht', { size: 12, bold: true, fill: '#212529' });
    s += T(282, 90, 'Die Erde', { size: 11, bold: true }) + T(282, 105, 'dreht sich', { size: 11 }) + T(282, 120, 'in 24 Stunden', { size: 11 }) + T(282, 135, 'einmal.', { size: 11 });
    s += T(160, 186, 'Auf der Sonnenseite ist Tag, auf der anderen Seite Nacht.', { size: 11, fill: SOFT });
    return svg(s, 'Die Sonne beleuchtet eine Hälfte der Erde: dort ist Tag, auf der anderen Seite Nacht; die Erde dreht sich in 24 Stunden einmal');
  };

  /** Erdbahn von der Seite (flache Ellipse), Erde an den vier Stellungen. Dieselbe Geometrie wie das Experiment. */
  function orbitScene(ks, opts = {}) {
    const cx = 160, cy = opts.cy || 98, R = opts.R || 118, k = opts.sq || 0.34;
    let s = `<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${r1(R * k)}" fill="none" stroke="#adb5bd" stroke-width="2" stroke-dasharray="5 4"/>`;
    s += circ(cx, cy, 15, YEL) + [0, 45, 90, 135, 180, 225, 270, 315].map((d) => line(r1(cx + 19 * Math.cos((d * Math.PI) / 180)), r1(cy + 19 * Math.sin((d * Math.PI) / 180)), r1(cx + 25 * Math.cos((d * Math.PI) / 180)), r1(cy + 25 * Math.sin((d * Math.PI) / 180)), '#f08c00', 2)).join('');
    (ks || []).forEach((kk) => {
      const p = FO.sim.earth.screen(kk, cx, cy, R, k);
      const sd = (Math.atan2(cy - p.y, cx - p.x) * 180) / Math.PI;
      s += earth(p.x, p.y, opts.er || 13, sd, { label: true });
      if (opts.names) {
        const side = Math.abs(p.x - cx) > R / 2;
        s += side ? T(p.x < cx ? 6 : 314, r1(p.y + 32), opts.names[kk], { size: 11, bold: true, anchor: p.x < cx ? 'start' : 'end' }) : T(p.x + 24, r1(p.y + 4), opts.names[kk], { size: 11, bold: true, anchor: 'start' });
      }
    });
    return s;
  }
  FO.orbitScene = orbitScene;
  FIG.jahreszeiten = () => {
    const s = orbitScene([0, 3, 6, 9], { names: { 0: 'Frühlingsanfang', 3: 'Sommeranfang', 6: 'Herbstanfang', 9: 'Winteranfang' }, cy: 104, er: 14, sq: 0.36 });
    return svg(T(160, 14, 'Die Erde läuft in einem Jahr um die Sonne', { size: 12, bold: true }) + s + T(160, 196, 'Die Achse zeigt immer in dieselbe Richtung.', { size: 11, fill: SOFT }) + T(160, 210, 'Sommer: Die Nordhalbkugel ist zur Sonne geneigt.', { size: 11, fill: SOFT }), 'Die Erde an vier Stellen ihrer Bahn um die Sonne; ihre geneigte Achse zeigt immer in dieselbe Richtung', '0 0 320 218');
  };

  FIG.kreislauf = () => {
    let s = rect(0, 140, 320, 50, '#74c0fc', { rx: 0 }) + path('M0,144 Q40,134 80,144 T160,144 T240,144 T320,144', { stroke: '#fff', sw: 2 });
    s += path('M236,140 L262,104 L320,104 L320,140 Z', { fill: '#8ce99a' }) + path('M236,140 L262,104 L320,104', { stroke: '#2f9e44', sw: 2 });
    s += path('M300,106 Q290,124 272,140', { stroke: '#1971c2', sw: 4 });
    s += circ(34, 32, 17, YEL) + [0, 45, 90, 135, 180, 225, 270, 315].map((d) => line(r1(34 + 22 * Math.cos((d * Math.PI) / 180)), r1(32 + 22 * Math.sin((d * Math.PI) / 180)), r1(34 + 28 * Math.cos((d * Math.PI) / 180)), r1(32 + 28 * Math.sin((d * Math.PI) / 180)), '#f08c00', 2.5)).join('');
    s += `<g stroke="#adb5bd" stroke-width="2">${circ(176, 44, 15, '#e9ecef')}${circ(198, 38, 19, '#e9ecef')}${circ(222, 46, 14, '#e9ecef')}${rect(168, 44, 66, 16, '#e9ecef', { rx: 8 })}</g>`;
    s += arrow(70, 134, 70, 74, '#f08c00', 3) + arrow(78, 66, 160, 52, '#868e96', 3);
    s += [0, 1, 2].map((i) => line(184 + i * 14, 68, 180 + i * 14, 88, '#1c7ed6', 3)).join('');
    s += arrow(262, 160, 200, 160, '#1971c2', 3);
    s += T(80, 106, 'Verdunsten', { size: 11, bold: true, anchor: 'start' }) + T(118, 40, 'aufsteigen', { size: 10, fill: SOFT });
    s += T(198, 18, 'Wolken entstehen', { size: 11, bold: true }) + T(198, 104, 'Regen, Schnee', { size: 11, bold: true });
    s += T(250, 128, 'Fluss', { size: 11, bold: true, fill: '#14532d', anchor: 'start' });
    s += T(60, 176, 'Meer', { size: 12, bold: true, fill: '#0b4a7a' }) + T(232, 180, 'zurück ins Meer', { size: 10, fill: '#0b4a7a', bold: true });
    return svg(s, 'Wasserkreislauf: Sonne, Wasser verdunstet, Wolke bildet sich, Regen fällt, Fluss fließt zurück ins Meer');
  };

  FIG.wolken = () => {
    const cloud = (x, y, s, f = '#f1f3f5') => `<g stroke="#adb5bd" stroke-width="1.5" fill="${f}">${circ(x - 16 * s, y + 4 * s, 11 * s, f)}${circ(x, y - 4 * s, 15 * s, f)}${circ(x + 18 * s, y + 3 * s, 12 * s, f)}${rect(x - 26 * s, y + 2 * s, 56 * s, 14 * s, f, { rx: 6 * s })}</g>`;
    let s = '';
    // Cirrus (hoch): feine Federstreifen
    s += T(52, 14, 'Cirrus', { size: 12, bold: true }) + [0, 1, 2].map((i) => path(`M${14 + i * 6},${38 + i * 9} Q${44},${26 + i * 9} ${88 - i * 8},${38 + i * 6}`, { stroke: '#74c0fc', sw: 2.5 })).join('') + T(52, 80, 'Federwolke', { size: 11 }) + T(52, 93, '(sehr hoch, Eiskristalle)', { size: 9, fill: SOFT });
    // Cumulus
    s += T(160, 14, 'Cumulus', { size: 12, bold: true }) + cloud(160, 52, 1.1) + T(160, 80, 'Haufenwolke', { size: 11 }) + T(160, 93, '(Schönwetter-Wolke)', { size: 9, fill: SOFT });
    // Stratus
    s += T(268, 14, 'Stratus', { size: 12, bold: true }) + rect(222, 40, 92, 12, '#ced4da', { rx: 6 }) + rect(232, 56, 78, 10, '#dee2e6', { rx: 5 }) + T(268, 80, 'Schichtwolke', { size: 11 }) + T(268, 93, '(grau, gleichmäßig)', { size: 9, fill: SOFT });
    // Cumulonimbus
    s += T(160, 112, 'Cumulonimbus: Gewitterwolke', { size: 12, bold: true }) + `<g transform="translate(0,8)">` + path('M110,176 Q96,150 120,144 Q116,126 142,128 Q150,118 166,126 Q192,116 200,140 Q226,138 220,160 Q216,176 200,176 Z', { fill: '#868e96', stroke: '#495057', sw: 2 }) + '</g>';
    s += [0, 1, 2, 3].map((i) => line(132 + i * 18, 186, 128 + i * 18, 198, '#1c7ed6', 2.5)).join('') + path('M246,138 L236,160 L246,160 L238,180', { stroke: '#f08c00', sw: 3 });
    return svg(s, 'Vier Wolkenarten: Cirrus, Cumulus, Stratus und die hohe dunkle Gewitterwolke Cumulonimbus', '0 0 320 204');
  };

  FIG.messen = () => {
    let s = '';
    s += rect(33, 20, 14, 92, '#f1f3f5', { rx: 7, stroke: WIRE, sw: 2 }) + rect(37, 52, 6, 62, RED, { rx: 3 }) + circ(40, 122, 12, RED) + T(40, 150, 'Thermometer', { size: 10, bold: true }) + T(40, 163, '°C', { size: 10, fill: SOFT });
    s += path('M100,40 H136 V116 Q136,124 128,124 H108 Q100,124 100,116 Z', { fill: '#e7f5ff', stroke: WIRE, sw: 2 }) + rect(102, 84, 32, 38, '#74c0fc', { rx: 0 }) + [50, 66, 82, 98].map((y) => line(100, y, 110, y, WIRE, 1.5)).join('') + T(118, 150, 'Regenmesser', { size: 10, bold: true }) + T(118, 163, 'mm', { size: 10, fill: SOFT });
    s += line(200, 124, 200, 50, WIRE, 4) + path('M200,56 L150,56 L160,66 L150,76 L200,76', { fill: '#ffa94d', stroke: WIRE, sw: 2 }) + path('M200,56 L230,66 L200,76 Z', { fill: RED }) + T(200, 150, 'Windfahne', { size: 10, bold: true }) + T(200, 163, 'zeigt, woher', { size: 10, fill: SOFT }) + T(200, 175, 'der Wind kommt', { size: 10, fill: SOFT });
    s += circ(282, 78, 33, '#fff', { stroke: WIRE, sw: 3 }) + T(282, 62, 'Hoch', { size: 10, fill: GREEN, bold: true }) + T(282, 102, 'Tief', { size: 10, fill: BLUE, bold: true }) + line(282, 78, 298, 66, RED, 3) + circ(282, 78, 3, INK) + T(282, 150, 'Barometer', { size: 10, bold: true }) + T(282, 163, 'Luftdruck', { size: 10, fill: SOFT });
    return svg(s, 'Wetterstation: Thermometer, Regenmesser, Windfahne und Barometer');
  };

  FIG.blitz = () => {
    let s = '<g transform="translate(-52,0)">' + path('M96,70 Q84,44 110,40 Q114,20 140,24 Q154,10 174,24 Q204,16 210,46 Q238,46 232,72 Z', { fill: '#868e96', stroke: '#495057', sw: 2 });
    s += path('M150,72 L138,106 L152,106 L140,146 L170,100 L154,100 L164,72 Z', { fill: YEL, stroke: '#f08c00', sw: 2 }) + '</g>';
    s += T(250, 56, 'Blitz: Licht', { size: 11, bold: true, fill: '#c2410c' }) + T(250, 70, 'kommt sofort an', { size: 10, fill: SOFT });
    s += T(250, 100, 'Donner: Schall', { size: 11, bold: true, fill: BLUE }) + T(250, 114, 'braucht länger', { size: 10, fill: SOFT });
    s += rect(40, 160, 240, 22, '#e7f5ff', { rx: 8 }) + T(160, 176, '3 Sekunden zwischen Blitz und Donner  ≈  1 Kilometer', { size: 11, bold: true });
    return svg(s, 'Eine Gewitterwolke mit Blitz: Je 3 Sekunden zwischen Blitz und Donner ist das Gewitter etwa 1 Kilometer entfernt');
  };

  FO.svg = (name, opts) => (FIG[name] ? FIG[name](opts || {}) : '');
  FO.svgNames = Object.keys(FIG);
  FO.circuitSvg = (o) => svg(circuit(o), 'Stromkreis', '0 0 320 198');
  FO.draw = { svg, T, line, rect, circ, path, arrow, lamp, battery, sw, bar, wave, earth, circuit, INK, SOFT, WIRE, RED, BLUE, YEL, GRAY, GREEN, r1 };
})();
