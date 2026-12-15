/* ==========================================================================
   Fahrrad-Profi: alle Bilder (selbst gezeichnete SVG-Grafiken, keine Bilddateien, nichts von den amtlichen Vorlagen kopiert).
   - Verkehrszeichen: 22 Zeichen nach der Beschreibung in Anlage 1 bis 3 der StVO, Formen und Farben mit amtlichen Bildtafeln verglichen (nur zur Sichtprüfung).
   - Kreuzungsszenen von oben (Straßen, Schilder, Ampeln, Fahrzeuge mit Buchstaben, Wege als gestrichelte Pfeile); die Geometrie ist dieselbe wie im Löser.
   - Straßenbilder (Autotür, Lkw, Zebrastreifen, Ampel, Einordnen), Fahrrad von der Seite (mit Teilen als data-part), Handzeichen von hinten.
   Alles gibt Markup (Zeichenkette) zurück; D.mount macht daraus ein svg-Element. Die Bilder tragen data-Attribute, damit Tests sie mit dem Löser vergleichen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = (LT.k4 = LT.k4 || {});
  const D = (K.rad = K.rad || {});

  const RED = '#c8151b', BLUE = '#14488c', YEL = '#f6b800', INK = '#1d1f2a';
  D.COL = { RED, BLUE, YEL, INK };

  /* ------------------------------------------------------------- Strichbilder */
  const person = (c, sc, x, y, walk) => `<g transform="translate(${x} ${y}) scale(${sc})" fill="${c}" stroke="${c}"><circle cx="0" cy="-17" r="5.6" stroke="none"/><path d="M0 -10 L0 6 M0 -7 L-8 3 M0 -7 L${walk === 'run' ? 11 : 9} ${walk === 'run' ? -3 : 1} M0 6 L-7 20 M0 6 L${walk === 'run' ? 13 : 7} 20" stroke-width="4.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const bikeG = (c, sc, x, y, w) => `<g transform="translate(${x} ${y}) scale(${sc})" fill="none" stroke="${c}" stroke-width="${w || 4.4}" stroke-linecap="round" stroke-linejoin="round"><circle cx="-20" cy="8" r="12"/><circle cx="20" cy="8" r="12"/><path d="M-20 8 L-7 -9 L11 -9 L20 8 M-7 -9 L-1 8 L11 -9 M-1 8 L-20 8 M11 -9 L9 -17 M4 -17 H13 M-7 -9 L-10 -15 M-14 -15 H-5"/></g>`;
  const adultChild = (c, sc, x, y) => `<g transform="translate(${x} ${y}) scale(${sc})">${person(c, 1.15, -13, 0)}${person(c, 0.72, 15, 7)}<path d="M-3 -4 L8 2" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/></g>`;

  /* ------------------------------------------------------------- Verkehrszeichen (Fläche 100 × 100) */
  const triUp = (inner) => `<path d="M50 6 L96 88 L4 88Z" fill="#fff" stroke="${RED}" stroke-width="9.5" stroke-linejoin="round"/>${inner}`;
  const circBlue = (inner) => `<circle cx="50" cy="50" r="47" fill="${BLUE}" stroke="#fff" stroke-width="2.5"/>${inner}`;
  const ring = (inner) => `<circle cx="50" cy="50" r="43" fill="#fff" stroke="${RED}" stroke-width="12"/>${inner}`;
  const OCT = (k) => { const a = 4 + k, b = 96 - k, c = 31 + k * 0.4, d = 69 - k * 0.4; return `M${c} ${a} L${d} ${a} L${b} ${c} L${b} ${d} L${d} ${b} L${c} ${b} L${a} ${d} L${a} ${c}Z`; };
  D.SIGNS = {
    '101': () => triUp(`<rect x="46" y="32" width="8" height="28" rx="2.5" fill="${INK}"/><circle cx="50" cy="71" r="5" fill="${INK}"/>`),
    '102': () => triUp(`<path d="M36 46 L64 76 M64 46 L36 76" stroke="${INK}" stroke-width="9" stroke-linecap="butt"/>`),
    '123': () => triUp(`<path d="M52 79 L63 62 L76 79Z" fill="${INK}"/><circle cx="40" cy="43" r="4.8" fill="${INK}"/><path d="M42 49 L37 62 L31 77 M37 62 L45 72 M44 53 L56 70 M45 56 L56 56" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
    '131': () => triUp(`<rect x="41" y="29" width="18" height="49" rx="6" fill="${INK}"/><circle cx="50" cy="38" r="5.8" fill="#d9262c"/><circle cx="50" cy="53" r="5.8" fill="#f2c200"/><circle cx="50" cy="68" r="5.8" fill="#1f9d55"/>`),
    '133': () => triUp(person(INK, 0.95, 50, 58)),
    '136': () => triUp(`${person(INK, 0.68, 41, 66, 'run')}${person(INK, 0.78, 60, 60, 'run')}`),
    '138': () => triUp(bikeG(INK, 0.66, 50, 64, 5)),
    '205': () => `<path d="M5 12 L95 12 L50 93Z" fill="#fff" stroke="${RED}" stroke-width="11" stroke-linejoin="round"/>`,
    '206': () => `<path d="${OCT(0)}" fill="${RED}" stroke="${RED}" stroke-width="2" stroke-linejoin="round"/><path d="${OCT(5)}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><text x="50" y="60.5" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="27" fill="#fff">STOP</text>`,
    '208': () => ring(`<rect x="32" y="22" width="10" height="30" fill="${INK}"/><path d="M23 49 L51 49 L37 72Z" fill="${INK}"/><rect x="58" y="46" width="10" height="30" fill="${RED}"/><path d="M49 50 L77 50 L63 27Z" fill="${RED}"/>`),
    '220': () => `<rect x="3" y="24" width="94" height="52" rx="5" fill="${BLUE}" stroke="#fff" stroke-width="2.4"/><path d="M10 43 H62 V32 L90 50 L62 68 V57 H10Z" fill="#fff"/><text x="12" y="54" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="9.2" fill="${BLUE}" textLength="49" lengthAdjust="spacingAndGlyphs">Einbahnstraße</text>`,
    '237': () => circBlue(bikeG('#fff', 1.2, 50, 49, 4.2)),
    '239': () => circBlue(adultChild('#fff', 1.18, 50, 50)),
    '240': () => circBlue(`<path d="M10 50 H90" stroke="#fff" stroke-width="2.6"/>${adultChild('#fff', 0.62, 50, 27)}${bikeG('#fff', 0.78, 50, 70, 4)}`),
    '241': () => circBlue(`<path d="M50 9 V91" stroke="#fff" stroke-width="2.6"/>${bikeG('#fff', 0.62, 27, 50, 4.6)}${adultChild('#fff', 0.7, 74, 50)}`),
    '244.1': () => `<rect x="3" y="3" width="94" height="94" rx="6" fill="#fff" stroke="${INK}" stroke-width="4.5"/><circle cx="50" cy="39" r="28" fill="${BLUE}"/>${bikeG('#fff', 0.68, 50, 40, 4.6)}<text x="50" y="88" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="12.5" fill="${INK}" textLength="82" lengthAdjust="spacingAndGlyphs">Fahrradstraße</text>`,
    '250': () => ring(''),
    '254': () => ring(bikeG(INK, 0.95, 50, 51, 4.6)),
    '267': () => `<circle cx="50" cy="50" r="47" fill="${RED}"/><rect x="13" y="41" width="74" height="18" fill="#fff"/>`,
    '306': () => `<path d="M50 2 L98 50 L50 98 L2 50Z" fill="#fff" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><path d="M50 17 L83 50 L50 83 L17 50Z" fill="${YEL}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
    '325.1': () => `<rect x="2" y="17" width="96" height="66" rx="4" fill="${BLUE}" stroke="#fff" stroke-width="2.4"/>${person('#fff', 0.8, 20, 52)}<rect x="36" y="25" width="18" height="9" rx="3" fill="#fff"/><circle cx="68" cy="36" r="0" fill="#fff"/><path d="M62 38 V27 L72 21 L82 27 V38Z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><rect x="69" y="31" width="6" height="7" fill="#fff"/><circle cx="40" cy="72" r="3.2" fill="#fff"/>${person('#fff', 0.5, 56, 62, 'run')}<path d="M68 76 Q72 56 94 62" fill="none" stroke="#fff" stroke-width="3"/>`,
    '350': () => `<rect x="3" y="3" width="94" height="94" rx="6" fill="${BLUE}" stroke="#fff" stroke-width="2.4"/><path d="M50 14 L90 84 L10 84Z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>${person(INK, 0.9, 50, 52)}<path d="M22 83 L26 74 H34 L30 83Z M40 83 L43 74 H51 L48 83Z M56 83 L58 74 H66 L64 83Z M72 83 L74 74 H82 L80 83Z" fill="${INK}"/>`,
  };
  /** Zeichen als eigenständiges svg-Markup */
  D.signSvg = (no, cls) => `<svg viewBox="0 0 100 100" class="fr-sign${cls ? ' ' + cls : ''}" data-sign="${no}" role="img" aria-label="Verkehrszeichen" preserveAspectRatio="xMidYMid meet">${D.SIGNS[no]()}</svg>`;

  /* ------------------------------------------------------------- Kreuzungsszene von oben (400 × 400, Mitte 200 | 200, Einheit 60) */
  const C0 = 200, U = 60;
  const ARMS = ['S', 'W', 'N', 'E'];
  const gx = (x) => +(C0 + U * x).toFixed(1), gy = (y) => +(C0 - U * y).toFixed(1);
  const turnPt = (i, x, y) => { const a = (Math.PI / 2) * i, c = Math.cos(a), s = Math.sin(a); const dx = x - C0, dy = y - C0; return [+(C0 + dx * c - dy * s).toFixed(1), +(C0 + dx * s + dy * c).toFixed(1)]; };
  const VCOL = { A: '#d9534f', B: '#4a7fd0', C: '#3a9d5d', D: '#8a5bb5', P: '#8a5bb5' };
  const carG = (col) => `<rect x="-11" y="-21" width="22" height="42" rx="7" fill="${col}" stroke="rgba(29,31,42,.55)" stroke-width="1.5"/><rect x="-8" y="-12" width="16" height="9" rx="2.5" fill="#d6e8f4"/><rect x="-8" y="9" width="16" height="6" rx="2" fill="#d6e8f4"/>`;
  const truckG = (col) => `<rect x="-12" y="-30" width="24" height="60" rx="4" fill="${col}" stroke="rgba(29,31,42,.55)" stroke-width="1.5"/><rect x="-10" y="-28" width="20" height="14" rx="3" fill="#cfd8e3"/><rect x="-10" y="-10" width="20" height="38" rx="2" fill="#e9edf2"/>`;
  const bikeTopG = (col) => `<rect x="-2.5" y="-17" width="5" height="34" rx="2.5" fill="#3a3f4f"/><rect x="-10" y="-12" width="20" height="3.6" rx="1.8" fill="#3a3f4f"/><ellipse cx="0" cy="-1" rx="7.5" ry="6" fill="${col}" stroke="rgba(29,31,42,.6)" stroke-width="1.3"/><circle cx="0" cy="-5" r="4.4" fill="#f2c9a0" stroke="rgba(29,31,42,.6)" stroke-width="1"/>`;
  const vehG = (kind, col) => (kind === 'bike' ? bikeTopG(col) : kind === 'truck' ? truckG(col) : carG(col));
  const blinker = (kind, turn) => {
    if (turn === 'S') return '';
    const x = turn === 'L' ? -11 : 11, y = kind === 'truck' ? -30 : kind === 'bike' ? -12 : -21;
    return `<circle cx="${x}" cy="${y}" r="3.6" fill="#f5a300" stroke="#8a5a00" stroke-width="0.8"/>`;
  };
  /** Weg als gestrichelter Pfeil in Bildpunkten (Weg des Fahrzeugs von vor dem Arm durch die Kreuzung bis hinter die Ausfahrt) */
  function pathMarkup(veh, col) {
    const P = D.path(veh.arm, veh.turn);
    const i = ARMS.indexOf(veh.arm);
    const pre = [0.5, -1.45], post = [0.5, 1.4];
    const preR = (p) => { let [x, y] = p; for (let k = 0; k < i; k++) { const t = x; x = y; y = -t; } return [x, y]; };
    const pts = [preR(pre)].concat(P);
    const last = P[P.length - 1], prev = P[P.length - 2];
    const dx = last[0] - prev[0], dy = last[1] - prev[1], l = Math.hypot(dx, dy) || 1;
    pts.push([last[0] + (dx / l) * 0.45, last[1] + (dy / l) * 0.45]);
    const d = pts.map((p, k) => (k ? 'L' : 'M') + gx(p[0]) + ' ' + gy(p[1])).join(' ');
    const e = pts[pts.length - 1], pp = pts[pts.length - 2];
    const ang = Math.atan2(-(e[1] - pp[1]), e[0] - pp[0]);
    const ah = [[0, 0], [-12, -6], [-12, 6]].map(([a, b]) => [gx(e[0]) + a * Math.cos(ang) - b * Math.sin(ang), gy(e[1]) + a * Math.sin(ang) + b * Math.cos(ang)]);
    void post;
    return `<path d="${d}" fill="none" stroke="${col}" stroke-width="3.2" stroke-dasharray="7 6" stroke-linecap="round" opacity=".85"/><path d="M${ah[0][0].toFixed(1)} ${ah[0][1].toFixed(1)} L${ah[1][0].toFixed(1)} ${ah[1][1].toFixed(1)} L${ah[2][0].toFixed(1)} ${ah[2][1].toFixed(1)}Z" fill="${col}" opacity=".9"/>`;
  }
  /** Szene als svg-Innenmarkup. scene = { arms, signs, light, veh: [{id, arm, turn, kind, me}], ped } */
  D.sceneMarkup = function (scene) {
    const arms = scene.arms;
    let m = `<rect width="400" height="400" fill="#dcebd2"/>`;
    // Fahrbahnen (Arm Süd gezeichnet, je Arm gedreht)
    arms.forEach((a) => {
      const i = ARMS.indexOf(a);
      m += `<g transform="rotate(${90 * i} ${C0} ${C0})" class="fr-arm" data-arm="${a}"><rect x="140" y="258" width="120" height="142" fill="#7d8494"/><path d="M200 266 V400" stroke="#f4efc8" stroke-width="3" stroke-dasharray="14 10"/><path d="M140 258 V400 M260 258 V400" stroke="#c9cfd9" stroke-width="2"/>`;
      const sg = scene.signs && scene.signs[a];
      if (sg === '206') m += `<rect x="202" y="262" width="58" height="5" fill="#fff"/>`;
      if (sg === '205') m += `<path d="M204 262 H258" stroke="#fff" stroke-width="2.4" stroke-dasharray="9 5"/>`;
      if (scene.light) m += `<rect x="202" y="262" width="58" height="5" fill="#fff"/>`;
      m += `</g>`;
    });
    m += `<rect x="140" y="140" width="120" height="120" fill="#7d8494"/>`;
    // Ränder der Kreuzungsfläche (Ecken)
    [['S', 'E'], ['E', 'N'], ['N', 'W'], ['W', 'S']].forEach(([a, b]) => {
      if (arms.indexOf(a) < 0 || arms.indexOf(b) < 0) return;
    });
    // fehlende Arme: Randlinie der Kreuzungsfläche
    ARMS.forEach((a, i) => {
      if (arms.indexOf(a) >= 0) return;
      m += `<g transform="rotate(${90 * i} ${C0} ${C0})"><rect x="132" y="258" width="136" height="8" fill="#dcebd2"/><path d="M140 258 H260" stroke="#c9cfd9" stroke-width="2"/></g>`;
    });
    // Schilder und Ampeln (aufrecht, rechts neben der Einfahrt)
    arms.forEach((a) => {
      const i = ARMS.indexOf(a), sg = scene.signs && scene.signs[a];
      if (sg) {
        const [sx, sy] = turnPt(i, 284, 296);
        m += `<g transform="translate(${sx - 21} ${sy - 21}) scale(.42)" class="fr-scene-sign" data-sign="${sg}" data-arm="${a}"><rect x="-2" y="-2" width="104" height="104" rx="10" fill="rgba(255,255,255,.55)"/>${D.SIGNS[sg]()}</g>`;
      }
      if (scene.light) {
        const [sx, sy] = turnPt(i, 280, 290), st = scene.light[a];
        m += `<g transform="translate(${sx} ${sy})" class="fr-light" data-arm="${a}" data-light="${st}"><rect x="-9" y="-22" width="18" height="44" rx="6" fill="${INK}"/><circle cx="0" cy="-11" r="6" fill="${st === 'rot' ? '#e2272d' : '#4a2326'}"/><circle cx="0" cy="11" r="6" fill="${st === 'gruen' ? '#22b35e' : '#1f3b2b'}"/></g>`;
      }
    });
    // Wege (hinter den Fahrzeugen)
    scene.veh.forEach((v) => { m += pathMarkup(v, v.me ? '#b27a00' : (VCOL[v.id] || '#555')); });
    // Fußgänger (ohne Zebrastreifen-Zeichen: der Übergang an der Einmündung)
    if (scene.ped) {
      const i = ARMS.indexOf(scene.ped.arm), [x1, y1] = turnPt(i, 150, 280), [x2, y2] = turnPt(i, 250, 280), [px, py] = turnPt(i, 222, 282);
      m += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#fff" stroke-width="2.2" stroke-dasharray="3 6" opacity=".8"/><g class="fr-ped" data-ped="${scene.ped.id}" data-arm="${scene.ped.arm}"><circle cx="${px}" cy="${py}" r="9.5" fill="#f0d9b8" stroke="rgba(29,31,42,.55)" stroke-width="1.4"/><ellipse cx="${px}" cy="${py}" rx="13" ry="6" fill="${VCOL.P}" opacity=".9" transform="rotate(${90 * i} ${px} ${py})"/><circle cx="${px}" cy="${py}" r="5.6" fill="#f0d9b8"/></g>`;
    }
    // Fahrzeuge
    scene.veh.forEach((v) => {
      const i = ARMS.indexOf(v.arm), kind = v.kind || 'car';
      const col = v.me ? '#f6c744' : VCOL[v.id] || '#888';
      const [vx, vy] = turnPt(i, 230, 334);
      m += `<g class="fr-veh${v.me ? ' is-me' : ''}" data-veh="${v.id}" data-arm="${v.arm}" data-turn="${v.turn}" data-kind="${kind}"><g transform="translate(${vx} ${vy}) rotate(${90 * i}) scale(1.18)">${vehG(kind, col)}${blinker(kind, v.turn)}</g></g>`;
    });
    // Buchstabenmarken (aufrecht) und Tippflächen
    scene.veh.forEach((v) => {
      const i = ARMS.indexOf(v.arm);
      const [vx, vy] = turnPt(i, 230, 334);
      const bx = vx, by = vy;
      m += `<g class="fr-tag" data-tag="${v.id}"><circle cx="${bx}" cy="${by}" r="11" fill="#fff" stroke="${INK}" stroke-width="1.8"/><text x="${bx}" y="${by + 5.2}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="15" fill="${INK}">${v.id}</text></g>`;
    });
    if (scene.ped) {
      const i = ARMS.indexOf(scene.ped.arm), [px, py] = turnPt(i, 222, 282);
      const [tx, ty] = turnPt(i, 222, 310);
      m += `<g class="fr-tag" data-tag="${scene.ped.id}"><circle cx="${tx}" cy="${ty}" r="11" fill="#fff" stroke="${INK}" stroke-width="1.8"/><text x="${tx}" y="${ty + 5.2}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="15" fill="${INK}">${scene.ped.id}</text></g>`;
      void px; void py;
    }
    scene.veh.forEach((v) => {
      const i = ARMS.indexOf(v.arm); const [vx, vy] = turnPt(i, 230, 334);
      m += `<circle class="fr-hit" data-pick="${v.id}" cx="${vx}" cy="${vy}" r="28" fill="transparent"/>`;
    });
    if (scene.ped) { const i = ARMS.indexOf(scene.ped.arm), [tx, ty] = turnPt(i, 222, 296); m += `<circle class="fr-hit" data-pick="${scene.ped.id}" cx="${tx}" cy="${ty}" r="28" fill="transparent"/>`; }
    return m;
  };
  D.sceneSvg = (scene, cls) => `<svg viewBox="0 0 400 400" class="fr-svg fr-scene${cls ? ' ' + cls : ''}" role="img" aria-label="Kreuzung von oben" preserveAspectRatio="xMidYMid meet">${D.sceneMarkup(scene)}</svg>`;

  /* ------------------------------------------------------------- Fahrrad von der Seite (frrad) */
  /** parts: Menge der vorhandenen Teile: scheinwerfer, ruecklicht, klingel, pedal, seite (Speichenstrahler oder Reifenstreifen) */
  D.PARTS = ['scheinwerfer', 'ruecklicht', 'klingel', 'pedal', 'seite'];
  D.bikeMarkup = function (parts, opt) {
    const has = (p) => parts.indexOf(p) >= 0;
    const wheel = (cx) => `<circle cx="${cx}" cy="128" r="46" fill="none" stroke="#2c2f3a" stroke-width="7"/>${has('seite') ? (opt && opt.streifen ? `<circle data-part="seite" cx="${cx}" cy="128" r="43" fill="none" stroke="#f5f7fa" stroke-width="3"/>` : `<g data-part="seite"><rect x="${cx + 10}" y="103" width="7" height="13" rx="2" fill="${YEL}" stroke="#8a6a00" stroke-width="1.2" transform="rotate(-20 ${cx + 13} 109)"/><rect x="${cx - 17}" y="140" width="7" height="13" rx="2" fill="${YEL}" stroke="#8a6a00" stroke-width="1.2" transform="rotate(-20 ${cx - 13} 146)"/></g>`) : ''}<circle cx="${cx}" cy="128" r="5" fill="#2c2f3a"/><path d="M${cx} 82 V174 M${cx - 46} 128 H${cx + 46} M${cx - 33} 95 L${cx + 33} 161 M${cx + 33} 95 L${cx - 33} 161" stroke="#aeb4c0" stroke-width="1.3"/>${has('seite') && !(opt && opt.streifen) ? `<g data-part="seite" fill="${YEL}" stroke="#8a6a00" stroke-width="1"><rect x="${cx - 4}" y="94" width="8" height="12" rx="2"/><rect x="${cx - 4}" y="150" width="8" height="12" rx="2"/></g>` : ''}`;
    let m = `<rect width="320" height="200" fill="#eef2f6" rx="14"/><path d="M0 176 H320" stroke="#c9cfd9" stroke-width="2"/>`;
    m += wheel(70) + wheel(250);
    // Rahmen, Sattel, Lenker, Kurbel
    m += `<g fill="none" stroke="#3b6fb6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M70 128 L112 66 L212 66 L250 128 M112 66 L140 128 L212 66 M140 128 L70 128"/><path d="M212 66 L204 44" stroke-width="6"/></g>`;
    m += `<path d="M97 56 H132" stroke="#2c2f3a" stroke-width="9" stroke-linecap="round"/><path d="M112 66 L108 57" stroke="#2c2f3a" stroke-width="6"/><path d="M190 44 H224" stroke="#2c2f3a" stroke-width="6" stroke-linecap="round"/><circle cx="140" cy="128" r="9" fill="#2c2f3a"/><path d="M140 128 L128 150" stroke="#2c2f3a" stroke-width="6" stroke-linecap="round"/>`;
    m += `<path d="M205 46 q-14 4 -20 18" stroke="#2c2f3a" stroke-width="3" fill="none"/><path d="M214 44 q4 28 -2 40" stroke="#2c2f3a" stroke-width="3" fill="none"/>`; // Bremszüge
    if (has('pedal')) m += `<g data-part="pedal"><rect x="116" y="148" width="26" height="9" rx="2.5" fill="${YEL}" stroke="#8a6a00" stroke-width="1.4"/></g>`;
    else m += `<rect x="116" y="148" width="26" height="9" rx="2.5" fill="#444a58"/>`;
    if (has('scheinwerfer')) m += `<g data-part="scheinwerfer"><path d="M224 40 q16 0 16 14 q0 8 -10 8 h-6Z" fill="#fff6c4" stroke="#6b6a55" stroke-width="2"/><path d="M243 44 l12 -4 M243 52 h14 M243 60 l12 4" stroke="#e8c840" stroke-width="2.4" stroke-linecap="round"/></g>`;
    if (has('klingel')) m += `<g data-part="klingel"><circle cx="196" cy="35" r="8.5" fill="#cfd5de" stroke="#5c6475" stroke-width="2"/><circle cx="196" cy="35" r="2.6" fill="#5c6475"/></g>`;
    if (has('ruecklicht')) m += `<g data-part="ruecklicht"><rect x="30" y="76" width="14" height="22" rx="4" fill="#d9262c" stroke="#7a1015" stroke-width="2"/></g>`;
    m += `<path d="M24 76 q10 -22 46 -26" fill="none" stroke="#4a5060" stroke-width="3"/>`; // Schutzblech hinten
    return m;
  };
  D.bikeSvg = (parts, opt) => `<svg viewBox="0 0 320 200" class="fr-svg fr-bike" role="img" aria-label="Fahrrad von der Seite" preserveAspectRatio="xMidYMid meet">${D.bikeMarkup(parts, opt)}</svg>`;

  /* ------------------------------------------------------------- Handzeichen von hinten */
  D.handMarkup = function (side) {
    const L = side === 'links';
    const arm = L ? `<path d="M86 66 L28 62" stroke="#3b6fb6" stroke-width="12" stroke-linecap="round"/><circle cx="22" cy="62" r="8" fill="#f2c9a0"/><path d="M96 66 L110 98" stroke="#3b6fb6" stroke-width="12" stroke-linecap="round"/><circle cx="112" cy="104" r="7" fill="#f2c9a0"/>`
      : `<path d="M94 66 L152 62" stroke="#3b6fb6" stroke-width="12" stroke-linecap="round"/><circle cx="158" cy="62" r="8" fill="#f2c9a0"/><path d="M84 66 L70 98" stroke="#3b6fb6" stroke-width="12" stroke-linecap="round"/><circle cx="68" cy="104" r="7" fill="#f2c9a0"/>`;
    return `<rect width="180" height="190" fill="#eef2f6" rx="14"/><path d="M0 182 H180" stroke="#c9cfd9" stroke-width="2"/><ellipse cx="90" cy="156" rx="9" ry="26" fill="#2c2f3a"/><path d="M60 100 H120" stroke="#2c2f3a" stroke-width="6" stroke-linecap="round"/><path d="M80 98 L74 150 M100 98 L106 150" stroke="#4a5060" stroke-width="13" stroke-linecap="round"/><rect x="74" y="52" width="32" height="52" rx="12" fill="#3b6fb6"/>${arm}<circle cx="90" cy="34" r="15" fill="#f2c9a0"/><path d="M75 31 a15 15 0 0 1 30 0 q-15 -7 -30 0Z" fill="#e2602f"/>`;
  };
  D.handSvg = (side) => `<svg viewBox="0 0 180 190" class="fr-svg fr-hand" data-hand="${side}" role="img" aria-label="Radfahrer von hinten mit ausgestrecktem Arm" preserveAspectRatio="xMidYMid meet">${D.handMarkup(side)}</svg>`;

  /* ------------------------------------------------------------- Straßenbilder (360 × 260) */
  const road = (x0, x1) => `<rect x="${x0}" y="0" width="${x1 - x0}" height="260" fill="#7d8494"/><path d="M${x0} 0 V260 M${x1} 0 V260" stroke="#c9cfd9" stroke-width="2"/>`;
  const cyc = (x, y, rot, col) => `<g transform="translate(${x} ${y}) rotate(${rot || 0})">${bikeTopG(col || '#f6c744')}</g>`;
  const carAt = (x, y, rot, col) => `<g transform="translate(${x} ${y}) rotate(${rot || 0})">${carG(col)}</g>`;
  const tag = (x, y, t) => `<g><circle cx="${x}" cy="${y}" r="12" fill="#fff" stroke="${INK}" stroke-width="1.8"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="16" fill="${INK}">${t}</text></g>`;
  D.PICS = {
    /** parkende Autos am rechten Fahrbahnrand, die Fahrertür (Seite zur Fahrbahn, Scharnier vorn) geht auf; Radfahrer fährt dicht daran vorbei */
    tuer: () => `<rect width="360" height="260" fill="#dcebd2"/>${road(90, 270)}<rect x="270" y="0" width="30" height="260" fill="#cfd3da"/><g class="fr-parked" data-x="244">${carAt(244, 62, 0, '#4a7fd0')}${carAt(244, 176, 0, '#3a9d5d')}</g><g class="fr-door" data-hinge="233,162" data-open-x="214" transform="translate(233 162) rotate(150)"><rect x="0" y="-2.5" width="24" height="5" fill="#b8c4d2" stroke="#4a5060" stroke-width="1.2"/></g><path d="M233 184 A22 22 0 0 1 214 173" fill="none" stroke="#e2272d" stroke-width="2" stroke-dasharray="3 3"/><g class="fr-cyc" data-x="222">${cyc(222, 214, 0)}</g><path d="M180 0 V260" stroke="#f4efc8" stroke-width="3" stroke-dasharray="14 10"/>`,
    /** Lkw mit Blinker rechts an der Kreuzung; Radfahrer rechts neben dem Lkw */
    lkw: () => `<rect width="360" height="260" fill="#dcebd2"/>${road(100, 260)}<rect x="260" y="60" width="100" height="120" fill="#7d8494"/><path d="M260 60 H360 M260 180 H360" stroke="#c9cfd9" stroke-width="2"/><path d="M180 0 V260" stroke="#f4efc8" stroke-width="3" stroke-dasharray="14 10"/><g transform="translate(222 150)">${truckG('#d9a21c')}<circle cx="12" cy="-30" r="4.4" fill="#f5a300" stroke="#8a5a00" stroke-width=".9"/><circle cx="12" cy="30" r="4.4" fill="#f5a300" stroke="#8a5a00" stroke-width=".9"/></g>${cyc(253, 188, 0)}`,
    /** Radfahrer hält neben dem Lkw an der roten Ampel */
    lkwAmpel: () => `<rect width="360" height="260" fill="#dcebd2"/>${road(100, 260)}<path d="M180 0 V260" stroke="#f4efc8" stroke-width="3" stroke-dasharray="14 10"/><rect x="182" y="96" width="78" height="5" fill="#fff"/><g transform="translate(222 150)">${truckG('#d9a21c')}</g>${cyc(250, 160, 0)}<g transform="translate(290 70)"><rect x="-10" y="-24" width="20" height="48" rx="7" fill="${INK}"/><circle cx="0" cy="-12" r="6.5" fill="#e2272d"/><circle cx="0" cy="12" r="6.5" fill="#1f3b2b"/></g>`,
    /** Zebrastreifen; Fußgänger wartet am Rand, Radfahrer kommt von links */
    zebra: () => `<rect width="360" height="260" fill="#dcebd2"/><rect x="0" y="70" width="360" height="120" fill="#7d8494"/><path d="M0 70 H360 M0 190 H360" stroke="#c9cfd9" stroke-width="2"/>${[150, 172, 194, 216].map((x) => `<rect x="${x}" y="72" width="14" height="116" fill="#f5f6f8"/>`).join('')}<g transform="translate(212 52)"><circle r="9.5" fill="#f0d9b8" stroke="rgba(29,31,42,.55)" stroke-width="1.4"/><ellipse rx="13" ry="6" fill="#8a5bb5" opacity=".9"/><circle r="5.6" fill="#f0d9b8"/></g>${cyc(60, 160, 90)}${carAt(300, 100, -90, '#4a7fd0')}`,
    /** Ampel mit gewähltem Licht, Radfahrer an der Haltlinie */
    ampel: (p) => `<rect width="360" height="260" fill="#dcebd2"/>${road(120, 240)}<path d="M180 0 V260" stroke="#f4efc8" stroke-width="3" stroke-dasharray="14 10"/><rect x="182" y="120" width="58" height="5" fill="#fff"/>${cyc(210, 190, 0)}<g transform="translate(274 120)"><rect x="-14" y="-38" width="28" height="76" rx="9" fill="${INK}"/><circle cx="0" cy="-22" r="9" fill="${p && p.lamp === 'rot' ? '#e2272d' : '#4a2326'}"/><circle cx="0" cy="0" r="9" fill="${p && p.lamp === 'gelb' ? '#f2c200' : '#4a4320'}"/><circle cx="0" cy="22" r="9" fill="${p && p.lamp === 'gruen' ? '#22b35e' : '#1f3b2b'}"/></g>`,
    /** Gerade Straße vor einer Einmündung links: drei Radfahrer A, B, C (Einordnen zum Linksabbiegen) */
    einordnen: () => `<rect width="360" height="260" fill="#dcebd2"/><rect x="0" y="40" width="130" height="64" fill="#7d8494"/>${road(130, 290)}<rect x="290" y="40" width="70" height="64" fill="#dcebd2"/><path d="M130 40 H0 M130 104 H0" stroke="#c9cfd9" stroke-width="2"/><path d="M210 112 V260" stroke="#f4efc8" stroke-width="3" stroke-dasharray="14 10"/><path d="M210 0 V104" stroke="#f4efc8" stroke-width="3" stroke-dasharray="14 10"/>${cyc(268, 190, 0, '#d9534f')}${tag(300, 190, 'A')}${cyc(228, 190, 0, '#4a7fd0')}${tag(262, 218, 'B')}${cyc(172, 190, 0, '#3a9d5d')}${tag(150, 190, 'C')}`,
    /** Handy am Ohr */
    handy: () => D.handMarkup('rechts'),
  };
  D.picSvg = (pic) => {
    if (!pic) return '';
    if (pic.k === 'bike') return D.bikeSvg(pic.parts, pic.opt);
    if (pic.k === 'hand') return D.handSvg(pic.side);
    if (pic.k === 'scene') return D.sceneSvg(pic.scene);
    if (pic.k === 'sign') return D.signSvg(pic.no);
    return `<svg viewBox="0 0 360 260" class="fr-svg fr-pic is-${pic.k}" data-pic="${pic.k}" role="img" aria-label="Straßenbild von oben" preserveAspectRatio="xMidYMid meet">${D.PICS[pic.k](pic)}</svg>`;
  };
  /** Markup → svg-Element (für Oberfläche und Tests) */
  D.mount = (markup) => {
    const t = document.createElement('template');
    t.innerHTML = markup.trim();
    return t.content.firstChild;
  };
})();
