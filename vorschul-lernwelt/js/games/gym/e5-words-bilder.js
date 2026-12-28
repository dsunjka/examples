/* ==========================================================================
   Station „Words“ (E5.1, Klasse 5): eigene kleine Zeichnungen (SVG, 100 × 100) und Flaggen (90 × 60, Farben und Felder vereinfacht, ohne
   Wappen). LT.gym.e5words.bild(schluessel, beschriftung) → '<svg …>' | null; LT.gym.e5words.uhrbild(stunde, minute) → Zifferblatt.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const W = (LT.gym.e5words = LT.gym.e5words || {});
  const L = '#3b3f58'; // Umriss
  const O = (inner, w) => `<g stroke="${L}" stroke-width="${w || 3}" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
  const p = (d, f, x) => `<path d="${d}" fill="${f || 'none'}"${x ? ' ' + x : ''}/>`;
  const c = (x, y, r, f, e) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${e ? ' ' + e : ''}/>`;
  const el = (x, y, a, b, f, e) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${e ? ' ' + e : ''}/>`;
  const r = (x, y, w, h, f, rx, e) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${rx ? ` rx="${rx}"` : ''}${e ? ' ' + e : ''}/>`;
  const zwei = (inner) => `<g transform="translate(-3 0)">${inner}</g><g transform="translate(103 0) scale(-1 1)">${inner}</g>`; // spiegelgleiches Paar
  const B = {};

  /* ---- Kleidung ---- */
  const rumpf = (f) => p('M34 18 L16 30 L6 66 L20 70 L27 48 L27 88 L73 88 L73 48 L80 70 L94 66 L84 30 L66 18 Q50 28 34 18 Z', f);
  B.jacket = O(rumpf('#4f86c6') + p('M50 24 L50 88') + p('M34 18 L42 34 L50 24 L58 34 L66 18', '#2f5f99') + p('M32 66 L42 66 M58 66 L68 66') + c(50, 40, 1.5, L) + c(50, 56, 1.5, L) + c(50, 72, 1.5, L));
  B.shirt = O(p('M34 14 L14 26 L8 48 L24 52 L28 42 L28 90 L72 90 L72 42 L76 52 L92 48 L86 26 L66 14 Z', '#fff') + p('M34 14 L50 30 L66 14 M50 30 L50 90') + p('M34 14 L38 34 L50 30 L62 34 L66 14 L50 22 Z', '#dbe8ff') + c(50, 44, 1.6, L) + c(50, 58, 1.6, L) + c(50, 72, 1.6, L) + p('M58 48 L68 48 L68 60 L58 60 Z', '#dbe8ff'));
  B.jumper = O(rumpf('#e2574c') + p('M40 20 Q50 28 60 20 L60 14 L40 14 Z', '#b8362c') + p('M27 80 L73 80 M34 80 L34 88 M42 80 L42 88 M50 80 L50 88 M58 80 L58 88 M66 80 L66 88') + p('M28 52 L35 44 L42 52 L50 44 L58 52 L65 44 L72 52', 'none', 'stroke="#fff"'));
  B.hoodie = O(rumpf('#6aa84f') + p('M30 22 Q50 -6 70 22 Q60 34 50 34 Q40 34 30 22 Z', '#4d8536') + p('M39 22 Q50 8 61 22 Q50 32 39 22 Z', '#24401a') + p('M44 32 L43 48 M56 32 L57 48') + p('M36 64 L64 64 L70 78 L30 78 Z', '#4d8536'));
  B.coat = O(p('M36 12 L18 24 L8 62 L21 66 L28 44 L22 94 L78 94 L72 44 L79 66 L92 62 L82 24 L64 12 Z', '#9b6b43') + p('M50 26 L50 94') + p('M36 12 L40 36 L50 26 L60 36 L64 12 L50 20 Z', '#75492a') + c(43, 48, 2, '#f7d774') + c(57, 48, 2, '#f7d774') + c(43, 62, 2, '#f7d774') + c(57, 62, 2, '#f7d774') + p('M29 56 L71 56'));
  B.dress = O(p('M38 10 L36 26 L42 44 L18 90 L82 90 L58 44 L64 26 L62 10 L56 10 Q50 24 44 10 Z', '#e86aa0') + p('M41 44 L59 44', 'none', 'stroke-width="6" stroke="#8c2f5b"') + c(36, 74, 3, '#fff', 'stroke="none"') + c(50, 64, 3, '#fff', 'stroke="none"') + c(63, 76, 3, '#fff', 'stroke="none"'));
  B.skirt = O(p('M34 22 L66 22 L86 82 Q50 92 14 82 Z', '#8e5bd1') + r(33, 16, 34, 9, '#5d3594', 2) + p('M42 28 L34 82 M50 28 L50 86 M58 28 L66 82'));
  B.scarf = O(p('M22 26 Q50 44 78 26 L80 42 Q50 60 20 42 Z', '#f0a73a') + p('M56 46 L74 84 L58 92 L42 50 Z', '#f0a73a') + p('M60 58 L48 64 M66 70 L52 76', 'none', 'stroke="#c0392b" stroke-width="5"') + p('M58 92 L56 98 M64 90 L63 96 M70 87 L70 93'));
  B.hat = O(el(50, 76, 42, 10, '#2f3142') + p('M30 74 L33 24 Q50 16 67 24 L70 74 Q50 82 30 74 Z', '#454863') + p('M31 62 Q50 70 69 62 L70 74 Q50 82 30 74 Z', '#c0392b'));
  B.cap = O(p('M18 58 Q18 24 48 24 Q76 24 76 58 Z', '#e03131') + p('M74 50 Q96 52 96 64 Q84 66 62 58 Z', '#a61e1e') + p('M46 24 Q34 40 34 58 M48 24 Q62 40 62 58') + c(47, 23, 3, '#fff'));
  B.gloves = O(zwei(p('M8 90 L8 62 L4 46 Q4 40 9 42 L13 54 L12 26 Q14 20 18 26 L20 48 L21 20 Q24 14 27 20 L27 48 L30 22 Q34 17 36 23 L34 50 L38 36 Q42 32 44 38 L38 66 L38 90 Z', '#2aa198') + p('M8 80 L38 80')));
  B.socks = O(zwei(p('M20 12 L42 12 L42 58 Q40 70 26 82 Q14 90 8 80 Q6 70 20 58 Z', '#ffd43b') + p('M20 22 L42 22 M20 30 L42 30', 'none', 'stroke="#e8590c" stroke-width="5"') + p('M8 80 Q14 72 22 84', '#e8590c')));
  const schuh = (y, f) => p(`M8 ${y + 26} L10 ${y} L36 ${y} Q44 ${y + 12} 78 ${y + 16} Q92 ${y + 20} 90 ${y + 30} L8 ${y + 30} Z`, f) + p(`M8 ${y + 30} L90 ${y + 30} L90 ${y + 36} L8 ${y + 36} Z`, '#fff') + p(`M38 ${y + 6} L46 ${y + 2} M46 ${y + 12} L54 ${y + 6} M56 ${y + 15} L63 ${y + 9}`);
  B.shoes = O(schuh(10, '#9b6b43') + schuh(54, '#9b6b43'));
  const stiefel = p('M18 8 L46 8 L46 60 Q48 68 60 70 Q74 72 74 84 L74 88 L18 88 Z', '#7a4a21') + p('M18 88 L74 88 L74 94 L18 94 Z', '#2b2d42') + p('M18 20 L46 20', 'none', 'stroke-width="5"') + p('M46 60 L18 64');
  B.boots = O(`<g transform="translate(-10 0) scale(.86 1)">${stiefel}</g><g transform="translate(34 0) scale(.86 1)">${stiefel}</g>`);
  const sandale = p('M27 5 C41 5 46 18 44 36 C43 50 45 60 43 76 C42 90 35 95 27 95 C18 95 13 89 13 76 C13 60 11 50 9 36 C7 18 13 5 27 5 Z', '#8a5a2b') + p('M27 10 C37 10 41 21 39 37 C38 50 40 60 38 75 C37 86 33 90 27 90 C21 90 18 86 18 75 C18 60 16 50 14 37 C12 21 17 10 27 10 Z', '#efcf9c') // Sohle von oben
    + p('M7 40 Q26 22 46 40 L45 27 Q26 10 8 27 Z', '#d9483b') + p('M23 27 L31 27 L30 62 L24 62 Z', '#d9483b') + p('M10 72 Q27 54 46 72 L46 62 Q27 46 10 62 Z', '#d9483b') + r(37, 57, 8, 9, '#f7d774', 1); // Riemen und Schnalle
  B.sandals = O(zwei(sandale));
  B.trousers = O(p('M28 10 L72 10 L80 92 L58 92 L50 38 L42 92 L20 92 Z', '#4a69bd') + p('M27 20 L73 20 M50 20 L50 38 M34 20 L31 34 M66 20 L69 34'));
  B.shorts = O(p('M24 24 L76 24 L86 74 L56 78 L50 50 L44 78 L14 74 Z', '#20a39e') + p('M23 34 L77 34 M50 34 L50 50 M46 34 L43 46 M54 34 L57 46'));
  B.clock = O(c(50, 50, 42, '#fff', 'stroke-width="7" stroke="#c98b4b"') + p('M50 50 L50 24 M50 50 L68 60', 'none', 'stroke-width="5"') + p('M50 14 L50 19 M50 81 L50 86 M14 50 L19 50 M81 50 L86 50') + c(50, 50, 3, L));
  B.glasses = O(c(28, 52, 17, '#e3f2ff') + c(72, 52, 17, '#e3f2ff') + p('M45 50 Q50 44 55 50 M11 48 L4 36 M89 48 L96 36'), 5);
  B.sunglasses = O(p('M8 40 L46 40 Q48 66 28 68 Q10 68 8 40 Z', '#343a52') + p('M54 40 L92 40 Q90 68 72 68 Q52 66 54 40 Z', '#343a52') + p('M46 42 Q50 38 54 42 M8 42 L2 34 M92 42 L98 34') + p('M16 46 L24 58 M62 46 L70 58', 'none', 'stroke="#aab4d4"'), 4);
  B.tie = O(p('M40 8 L60 8 L56 26 L44 26 Z', '#1c5fa8') + p('M44 26 L56 26 L66 76 L50 94 L34 76 Z', '#2f7fd6') + p('M41 46 L61 56 M38 62 L65 74 M46 32 L58 38', 'none', 'stroke="#fff" stroke-width="4"'));
  B.belt = O(p('M4 42 L96 42 L96 60 L4 60 Z', '#7a4a21') + r(30, 34, 32, 34, 'none', 4, 'stroke="#e0a100" stroke-width="7"') + p('M34 51 L62 51', 'none', 'stroke="#e0a100" stroke-width="5"') + c(72, 51, 2, L) + c(80, 51, 2, L) + c(88, 51, 2, L));
  B.button = O(c(50, 50, 38, '#e2574c') + c(50, 50, 28, '#f07a70') + c(41, 41, 5, L) + c(59, 41, 5, L) + c(41, 59, 5, L) + c(59, 59, 5, L));
  B.umbrella = O(p('M50 14 L50 80 Q50 92 40 90 Q34 88 35 80', 'none', 'stroke-width="5"') + p('M6 54 Q10 14 50 14 Q90 14 94 54 Q86 44 78 54 Q70 44 64 54 Q56 44 50 54 Q42 44 36 54 Q28 44 22 54 Q14 44 6 54 Z', '#e03131') + p('M50 14 Q34 30 36 54 M50 14 Q66 30 64 54 M50 6 L50 14'));
  B.watch = O(p('M36 4 L64 4 L62 26 L38 26 Z', '#7a4a21') + p('M38 74 L62 74 L64 96 L36 96 Z', '#7a4a21') + c(50, 50, 26, '#ffd43b') + c(50, 50, 20, '#fff') + p('M50 50 L50 36 M50 50 L60 54') + r(75, 46, 6, 8, '#ffd43b', 2));

  /* ---- Haus ---- */
  B.door = O(r(26, 6, 48, 88, '#b5723c') + r(34, 14, 32, 30, '#d99a62') + r(34, 52, 32, 32, '#d99a62') + c(67, 50, 3.5, '#ffd43b') + p('M10 94 L90 94'));
  B.window = O(r(14, 12, 72, 70, '#bfe3ff') + p('M50 12 L50 82 M14 47 L86 47') + r(8, 82, 84, 8, '#fff') + p('M22 34 L34 20 M58 72 L72 56', 'none', 'stroke="#fff"') + r(14, 12, 72, 70, 'none', 0, 'stroke="#8a5a2b" stroke-width="6"'));
  B.bed = O(p('M8 26 L8 84 M92 46 L92 84', 'none', 'stroke-width="7"') + r(8, 56, 84, 18, '#fff') + p('M34 50 Q64 42 92 52 L92 72 L34 72 Z', '#4f86c6') + r(12, 44, 24, 13, '#fff', 6));
  B.chair = O(p('M28 8 L28 92 M72 58 L72 92', 'none', 'stroke-width="6"') + p('M24 54 L76 54 L80 64 L24 64 Z', '#d99a62') + r(26, 10, 8, 40, '#d99a62', 3) + p('M36 14 L36 50 M44 64 L44 88', 'none'));
  B.table = O(p('M6 38 L94 38 L94 48 L6 48 Z', '#d99a62') + p('M16 48 L16 90 M84 48 L84 90', 'none', 'stroke-width="7"') + p('M44 38 L46 22 L54 22 L56 38 Z', '#4f86c6') + c(50, 14, 7, '#e86aa0'));
  B.lamp = O(p('M34 10 L66 10 L82 46 L18 46 Z', '#ffd43b') + p('M50 46 L50 82', 'none', 'stroke-width="5"') + p('M30 90 Q50 74 70 90 Z', '#8a5a2b') + p('M12 56 L6 66 M88 56 L94 66 M28 56 L25 68 M72 56 L75 68', 'none', 'stroke="#e0a100"'));
  B.mirror = O(el(50, 44, 28, 36, '#d7efff', 'stroke="#c98b2b" stroke-width="7"') + p('M36 52 L56 26 M44 60 L62 38', 'none', 'stroke="#fff" stroke-width="5"') + p('M34 80 L28 94 L72 94 L66 80', '#c98b2b'));
  B.stairs = O(p('M8 92 L8 76 L26 76 L26 60 L44 60 L44 44 L62 44 L62 28 L92 28 L92 92 Z', '#d99a62') + p('M12 56 L66 8 M17 52 L17 76 M35 36 L35 60 M53 20 L53 44', 'none'));
  B.key = O(c(28, 34, 19, '#ffd43b') + c(28, 34, 8, '#fff') + p('M42 46 L84 82 L76 92 L70 86 L64 92 L57 85 L62 79 L34 52 Z', '#ffd43b'));
  B.wardrobe = O(r(14, 6, 72, 82, '#b5723c', 3) + p('M50 6 L50 88') + r(21, 14, 22, 66, '#d99a62') + r(57, 14, 22, 66, '#d99a62') + c(46, 48, 2.5, '#ffd43b') + c(54, 48, 2.5, '#ffd43b') + p('M20 88 L20 95 M80 88 L80 95', 'none', 'stroke-width="6"'));
  B.desk = O(p('M4 42 L96 42 L96 50 L4 50 Z', '#d99a62') + r(60, 50, 30, 42, '#b5723c') + p('M60 64 L90 64 M60 78 L90 78 M72 57 L78 57 M72 71 L78 71 M72 85 L78 85') + p('M12 50 L12 92', 'none', 'stroke-width="6"') + p('M20 42 L24 24 L50 24 L54 42 Z', '#aab4d4') + p('M72 42 L72 26 L62 16', 'none') + p('M54 20 L66 8 L72 18 Z', '#e03131'));
  B.armchair = O(p('M24 14 Q50 4 76 14 L78 60 L22 60 Z', '#6aa84f') + p('M8 42 Q8 34 18 34 Q26 34 26 44 L26 62 L74 62 L74 44 Q74 34 82 34 Q92 34 92 42 L88 84 L12 84 Z', '#4d8536') + r(26, 56, 48, 14, '#8fce73', 5) + p('M20 84 L18 94 M80 84 L82 94', 'none', 'stroke-width="6"'));
  B.shelf = O(r(10, 8, 80, 84, '#f3dcc0') + p('M10 36 L90 36 M10 64 L90 64', 'none', 'stroke-width="5"') + r(16, 16, 8, 18, '#e03131') + r(25, 14, 8, 20, '#1c7ed6') + r(34, 18, 8, 16, '#2f9e44') + r(60, 44, 8, 18, '#8e44ad') + r(69, 42, 9, 20, '#f59f00') + r(20, 48, 24, 14, '#aab4d4') + r(22, 72, 9, 18, '#1c7ed6') + r(32, 74, 8, 16, '#e03131') + c(70, 82, 8, '#ffd43b'), 2.5);
  B.fridge = O(r(24, 6, 52, 86, '#e9eef7', 6) + p('M24 36 L76 36') + p('M32 18 L32 28 M32 46 L32 64', 'none', 'stroke-width="5"') + r(52, 46, 13, 10, '#ffd43b') + p('M32 92 L32 96 M68 92 L68 96', 'none', 'stroke-width="5"'));
  B.cooker = O(r(16, 24, 68, 68, '#e9eef7', 4) + p('M16 42 L84 42') + r(26, 50, 48, 32, '#343a52', 3) + c(28, 33, 4, '#e03131') + c(43, 33, 4, L) + c(58, 33, 4, L) + c(73, 33, 4, L) + p('M34 24 L32 8 L66 8 L64 24 Z', '#4f86c6') + p('M66 12 L78 12 M42 4 Q46 -2 50 3', 'none'));
  B.curtains = O(p('M4 10 L96 10', 'none', 'stroke-width="6"') + r(26, 18, 48, 60, '#bfe3ff') + p('M50 18 L50 78 M26 48 L74 48') + p('M10 12 L42 12 Q40 50 18 56 Q30 72 26 92 L10 92 Z', '#e2574c') + p('M90 12 L58 12 Q60 50 82 56 Q70 72 74 92 L90 92 Z', '#e2574c') + p('M20 14 Q20 40 14 54 M80 14 Q80 40 86 54', 'none', 'stroke-width="2"'));
  B.bath = O(p('M6 48 L94 48 Q92 82 74 84 L26 84 Q8 82 6 48 Z', '#fff') + p('M24 84 L20 94 M76 84 L80 94', 'none', 'stroke-width="6"') + p('M82 48 L82 22 Q82 14 74 14 Q68 14 68 22', 'none', 'stroke-width="5"') + c(20, 42, 8, '#d7efff') + c(34, 38, 10, '#d7efff') + c(49, 42, 8, '#d7efff') + c(60, 43, 6, '#d7efff'));
  B.shower = O(p('M16 94 L16 16 Q16 6 28 6 L52 6 L52 18', 'none', 'stroke-width="6"') + p('M34 30 Q34 18 52 18 Q70 18 70 30 Z', '#aab4d4') + p('M38 40 L34 54 M46 40 L44 56 M54 40 L55 56 M63 40 L67 54 M36 64 L32 78 M45 66 L44 82 M56 66 L57 82 M67 64 L71 78', 'none', 'stroke="#1c7ed6" stroke-width="4"'));
  B.towel = O(p('M10 16 L90 16', 'none', 'stroke-width="6"') + p('M24 14 L76 14 L76 88 L24 88 Z', '#74c0fc') + p('M24 70 L76 70 M24 77 L76 77', 'none', 'stroke="#fff" stroke-width="4"') + p('M28 88 L28 94 M36 88 L36 94 M44 88 L44 94 M52 88 L52 94 M60 88 L60 94 M68 88 L68 94', 'none', 'stroke-width="2"'));
  B.pillow = O(p('M12 26 Q50 36 88 26 Q80 50 88 76 Q50 66 12 76 Q20 50 12 26 Z', '#fff') + p('M26 38 Q34 42 40 40 M74 64 Q66 58 60 62 M30 62 Q36 58 42 60', 'none', 'stroke="#aab4d4"'));
  B.waschmaschine = O(r(14, 8, 72, 84, '#e9eef7', 5) + p('M14 28 L86 28') + c(26, 18, 4, L) + r(54, 13, 24, 9, '#bfe3ff', 2) + c(50, 58, 24, '#aab4d4') + c(50, 58, 17, '#74c0fc') + p('M36 62 Q44 54 50 62 Q56 70 64 60', 'none', 'stroke="#fff"'));

  /* ---- Essen und Geschirr ---- */
  B.cheese = O(p('M8 58 L74 20 Q92 34 92 58 Z', '#ffe066') + p('M8 58 L92 58 L92 84 L8 84 Z', '#ffd43b') + c(30, 71, 6, '#e0a100') + c(56, 68, 4, '#e0a100') + c(74, 75, 6, '#e0a100') + c(66, 42, 5, '#e0a100'));
  B.egg = O(p('M50 10 Q80 34 80 60 Q80 90 50 90 Q20 90 20 60 Q20 34 50 10 Z', '#f8e3c5') + p('M34 46 Q38 32 46 26', 'none', 'stroke="#fff" stroke-width="5"'));
  B.potato = O(p('M18 40 Q26 14 56 20 Q90 26 88 54 Q88 84 54 82 Q34 82 24 72 Q8 60 18 40 Z', '#c99a5b') + el(40, 38, 4, 2, L) + el(64, 44, 4, 2, L) + el(46, 62, 4, 2, L) + el(72, 64, 3, 2, L));
  B.carrot = O(p('M34 34 Q48 26 60 40 Q50 70 14 92 Q18 56 34 34 Z', '#f76707') + p('M36 50 L46 54 M28 64 L36 68 M44 38 L50 46', 'none', 'stroke-width="2"') + p('M52 34 Q48 14 58 6 Q62 16 58 32 Q70 12 82 16 Q78 28 62 36 Q82 30 92 40 Q78 48 60 42 Z', '#2f9e44'));
  B.strawberry = O(p('M50 92 Q14 66 16 40 Q20 26 50 30 Q80 26 84 40 Q86 66 50 92 Z', '#e03131') + p('M50 30 Q36 34 26 24 Q40 22 48 22 L46 8 L54 8 L52 22 Q62 22 74 24 Q64 34 50 30 Z', '#2f9e44') + [[34, 46], [50, 44], [66, 46], [42, 58], [58, 58], [50, 72]].map((q) => el(q[0], q[1], 1.6, 2.6, '#ffe066', 'stroke="none"')).join(''));
  B.lemon = O(p('M8 52 Q14 48 20 40 Q34 20 58 24 Q80 28 84 46 Q92 48 94 54 Q88 58 84 62 Q70 82 46 78 Q24 74 18 60 Q12 58 8 52 Z', '#ffe066') + p('M32 40 Q40 32 52 32', 'none', 'stroke="#fff" stroke-width="5"'));
  B.cake = O(p('M10 48 L10 82 L90 82 L90 48 Z', '#f5c08a') + p('M10 48 Q10 36 50 36 Q90 36 90 48 Q86 60 78 52 Q70 64 60 54 Q50 66 40 54 Q30 64 22 52 Q14 60 10 48 Z', '#e86aa0') + p('M50 36 L50 20', 'none', 'stroke-width="5" stroke="#1c7ed6"') + p('M50 18 Q44 10 50 4 Q56 10 50 18 Z', '#ffd43b') + p('M10 70 L90 70', 'none', 'stroke="#c0392b"'));
  B.biscuit = O(c(50, 50, 38, '#d9a066') + [[36, 34], [58, 30], [70, 50], [48, 52], [30, 58], [60, 70], [42, 74]].map((q) => c(q[0], q[1], 5, '#5a3518')).join(''));
  B.onion = O(p('M50 14 Q50 26 66 34 Q90 46 86 66 Q80 90 50 90 Q20 90 14 66 Q10 46 34 34 Q50 26 50 14 Z', '#d98c4a') + p('M50 28 Q34 50 40 89 M50 28 Q66 50 60 89 M50 14 L46 4 M50 14 L55 5 M44 90 L42 96 M50 90 L50 97 M56 90 L58 96'));
  B.mushroom = O(p('M40 54 L38 84 Q50 94 62 84 L60 54 Z', '#f8e9d2') + p('M10 56 Q12 14 50 14 Q88 14 90 56 Q50 66 10 56 Z', '#b5723c') + p('M26 40 Q32 28 42 26', 'none', 'stroke="#f3dcc0" stroke-width="5"'));
  B.cherry = O(p('M32 62 Q36 30 62 10 Q66 36 68 58', 'none', 'stroke="#2f7a2f" stroke-width="4"') + p('M62 10 Q80 6 90 20 Q74 28 62 10 Z', '#2f9e44') + c(30, 74, 17, '#c92a2a') + c(68, 72, 17, '#e03131') + p('M23 68 Q26 63 31 63 M61 66 Q64 61 69 61', 'none', 'stroke="#fff"'));
  B.peas = O(p('M4 40 Q30 76 96 58 Q80 88 46 80 Q14 72 4 40 Z', '#51a83c') + c(26, 60, 9, '#9be07e') + c(43, 67, 10, '#9be07e') + c(62, 69, 10, '#9be07e') + c(79, 65, 7, '#9be07e') + p('M4 40 L0 30', 'none', 'stroke-width="4"'));
  B.sausage = O(p('M12 34 Q4 48 18 60 Q46 86 80 68 Q96 58 88 44 Q82 34 70 42 Q50 54 32 38 Q20 26 12 34 Z', '#b0492f') + p('M12 34 L4 28 M88 44 L96 38 M30 50 L38 44 M46 60 L52 52 M64 62 L66 54') + p('M24 34 Q20 24 28 16 M46 38 Q42 28 50 20 M66 34 Q62 24 70 16', 'none', 'stroke="#aab4d4"'));
  B.grapes = O(p('M52 22 L56 6', 'none', 'stroke="#7a4a21" stroke-width="5"') + p('M54 16 Q74 4 88 16 Q74 30 54 16 Z', '#2f9e44') + [[30, 32], [48, 30], [66, 34], [36, 48], [54, 48], [72, 50], [44, 64], [62, 65], [52, 80]].map((q) => c(q[0], q[1], 11, '#8e44ad')).join(''));
  B.pineapple = O(p('M50 34 Q36 26 32 8 Q42 14 46 22 Q46 10 50 2 Q54 10 54 22 Q58 14 68 8 Q64 26 50 34 Z', '#2f9e44') + p('M50 32 Q80 34 78 64 Q76 96 50 96 Q24 96 22 64 Q20 34 50 32 Z', '#f0b429') + p('M28 46 L70 88 M24 62 L56 94 M40 34 L77 72 M72 46 L30 88 M76 62 L44 94 M60 34 L23 72', 'none', 'stroke="#a8701a" stroke-width="2"'));
  B.pancakes = O(el(50, 80, 44, 10, '#fff') + el(50, 72, 34, 9, '#d9a066') + el(50, 62, 34, 9, '#e8b87c') + el(50, 52, 34, 9, '#d9a066') + el(50, 42, 34, 9, '#e8b87c') + p('M22 44 Q26 60 32 48 Q38 66 46 50 Q60 60 74 46 Q60 34 40 36 Q24 38 22 44 Z', '#a8561a') + r(43, 34, 14, 9, '#ffe066', 2));
  B.bowl = O(p('M8 46 L92 46 Q88 86 60 86 L40 86 Q12 86 8 46 Z', '#4f86c6') + el(50, 46, 42, 9, '#e3f2ff') + p('M20 62 Q50 72 80 62', 'none', 'stroke="#fff" stroke-width="4"'));
  B.plate = O(c(50, 50, 43, '#fff') + c(50, 50, 28, '#eef3fb') + p('M50 7 A43 43 0 0 1 93 50', 'none', 'stroke="#74c0fc" stroke-width="5"'));
  B.fork = O(p('M34 6 L34 34 Q34 46 45 48 L44 90 Q50 98 56 90 L55 48 Q66 46 66 34 L66 6 L60 6 L60 32 L53 32 L53 6 L47 6 L47 32 L40 32 L40 6 Z', '#ced4e4'));
  B.knife = O(p('M44 8 Q66 20 62 58 L44 58 Z', '#dfe5f2') + r(43, 58, 16, 36, '#7a4a21', 5) + c(51, 68, 1.6, '#fff') + c(51, 82, 1.6, '#fff'));
  B.spoon = O(el(50, 26, 17, 21, '#ced4e4') + p('M46 46 L45 90 Q50 98 55 90 L54 46 Z', '#ced4e4') + p('M42 20 Q44 12 51 11', 'none', 'stroke="#fff" stroke-width="4"'));
  B.cup = O(p('M72 40 Q94 38 92 54 Q90 70 68 68', 'none', 'stroke-width="7"') + p('M14 32 L76 32 Q76 84 56 84 L34 84 Q14 84 14 32 Z', '#e2574c') + p('M6 90 L84 90', 'none', 'stroke-width="5"') + p('M32 22 Q28 14 34 6 M50 22 Q46 14 52 6', 'none', 'stroke="#aab4d4"'));
  B.bottle = O(p('M42 6 L58 6 L58 28 Q72 38 72 50 L72 92 L28 92 L28 50 Q28 38 42 28 Z', '#8fd3b0') + r(40, 4, 20, 9, '#2f7a57', 2) + r(28, 56, 44, 22, '#fff'));
  B.cucumber = O(p('M10 66 Q4 80 18 86 Q60 80 90 34 Q96 18 82 14 Q74 14 66 24 Q46 52 18 60 Q12 62 10 66 Z', '#3f9142') + p('M26 72 L30 68 M42 64 L46 59 M58 50 L61 45 M72 32 L75 28', 'none', 'stroke="#b7e4a7"') + c(24, 32, 15, '#d3f3c4', 'stroke="#3f9142" stroke-width="5"') + [[20, 28], [28, 28], [24, 37]].map((q) => el(q[0], q[1], 1.4, 2.4, '#7fb56a', 'stroke="none"')).join(''));
  B.pumpkin = O(p('M48 24 Q46 12 58 6 L62 12 Q56 16 56 24 Z', '#2f7a2f') + el(24, 58, 18, 28, '#f08c00') + el(76, 58, 18, 28, '#f08c00') + el(36, 58, 18, 32, '#f59f00') + el(64, 58, 18, 32, '#f59f00') + el(50, 58, 14, 34, '#ffa94d'));

  /* ---- Schule und Hobbys ---- */
  B.pencil = O(`<g transform="rotate(45 50 50)">` + r(41, 12, 18, 58, '#ffd43b') + r(41, 4, 18, 10, '#e86aa0', 3) + p('M41 70 L50 94 L59 70 Z', '#f3dcc0') + p('M47 85 L50 94 L53 85 Z', L) + p('M47 14 L47 70 M53 14 L53 70') + '</g>');
  B.pen = O(`<g transform="rotate(45 50 50)">` + r(42, 14, 16, 60, '#1c5fa8', 6) + p('M43 74 L57 74 L52 92 L48 92 Z', '#ced4e4') + r(46, 4, 8, 11, '#ced4e4', 2) + p('M58 20 L64 20 L64 46', 'none', 'stroke-width="4"') + '</g>');
  B.ruler = O(`<g transform="rotate(-25 50 50)">` + r(2, 36, 96, 28, '#ffe066', 2) + p('M12 36 L12 50 M20 36 L20 44 M28 36 L28 44 M36 36 L36 50 M44 36 L44 44 M52 36 L52 44 M60 36 L60 50 M68 36 L68 44 M76 36 L76 44 M84 36 L84 50') + '</g>');
  B.scissors = O(p('M50 54 L24 8 Q18 18 44 60 Z', '#ced4e4') + p('M50 54 L76 8 Q82 18 56 60 Z', '#ced4e4') + `<circle cx="32" cy="76" r="13" fill="none" stroke="#e03131" stroke-width="8"/><circle cx="68" cy="76" r="13" fill="none" stroke="#e03131" stroke-width="8"/>` + c(50, 54, 3, L));
  B.schoolbag = O(p('M34 20 Q34 6 50 6 Q66 6 66 20', 'none', 'stroke-width="6"') + r(14, 18, 72, 74, '#1c7ed6', 12) + p('M14 34 Q50 62 86 34', '#4dabf7') + r(26, 62, 48, 22, '#4dabf7', 5) + r(44, 46, 12, 12, '#ffd43b', 2) + r(4, 58, 10, 26, '#1864ab', 4) + r(86, 58, 10, 26, '#1864ab', 4));
  B.book = O(p('M50 22 Q30 10 6 18 L6 82 Q30 74 50 86 Q70 74 94 82 L94 18 Q70 10 50 22 Z', '#fff') + p('M50 22 L50 86') + p('M14 32 Q28 28 42 34 M14 44 Q28 40 42 46 M14 56 Q28 52 42 58 M58 34 Q72 28 86 32 M58 46 Q72 40 86 44 M58 58 Q72 52 86 56', 'none', 'stroke="#8a90ad" stroke-width="2"'));
  B.glue = O(r(34, 40, 32, 52, '#ffd43b', 4) + r(34, 58, 32, 20, '#fff') + p('M38 40 L38 26 L62 26 L62 40 Z', '#e9eef7') + p('M38 26 Q50 16 62 26', '#fff') + `<g transform="translate(74 62)">` + r(0, 6, 20, 24, '#e03131', 3) + '</g>');
  B.rubber = O(`<g transform="rotate(-18 50 50)">` + r(14, 32, 72, 38, '#fff', 7) + p('M52 32 L79 32 Q86 32 86 39 L86 63 Q86 70 79 70 L52 70 Z', '#1c7ed6') + '</g>' + p('M12 88 Q24 82 34 88 M44 92 L52 90', 'none', 'stroke="#e86aa0"'));
  B.folder = O(p('M22 8 L84 8 L84 92 L22 92 Z', '#2f9e44') + p('M22 8 L34 8 L34 92 L22 92 Z', '#1f6e30') + r(46, 22, 28, 16, '#fff', 2) + c(28, 72, 4, '#fff') + p('M14 24 Q14 18 22 20 M14 78 Q14 72 22 74', 'none'));
  B.sharpener = O(p('M14 40 L70 34 L78 76 L8 76 Z', '#9aa5bd') + p('M26 48 L60 44 L66 66 L22 66 Z', '#dfe5f2') + c(43, 56, 4, L) + `<g transform="rotate(8 76 30)">` + r(66, 48, 32, 11, '#ffd43b') + '</g>' + p('M26 80 Q34 96 44 84 Q52 96 60 84', 'none', 'stroke="#c98b4b" stroke-width="4"'));
  B.calculator = O(r(20, 6, 60, 88, '#454863', 6) + r(28, 14, 44, 18, '#c3f0c8', 2) + [0, 1, 2, 3].map((i) => [0, 1, 2].map((j) => r(28 + j * 16, 40 + i * 12.5, 12, 9, i === 3 && j === 2 ? '#f76707' : '#fff', 2)).join('')).join('') + p('M62 28 L62 19 M62 19 L59 21', 'none', 'stroke-width="2"'));
  B.paintbrush = O(`<g transform="rotate(40 50 50)">` + p('M46 2 L54 2 L57 52 L43 52 Z', '#c98b4b') + r(42, 52, 16, 13, '#ced4e4') + p('M42 65 L58 65 Q60 82 50 96 Q40 82 42 65 Z', '#1c7ed6') + '</g>');
  B.football = O(c(50, 50, 42, '#fff') + p('M50 34 L64 44 L59 61 L41 61 L36 44 Z', L) + p('M50 34 L50 14 M64 44 L84 36 M59 61 L72 78 M41 61 L28 78 M36 44 L16 36') + p('M38 10 L50 15 L62 10 M89 34 L84 36 L90 58 M73 84 L72 78 L82 72 M27 84 L28 78 L18 72 M11 34 L16 36 L10 58', L));
  B.guitar = O(`<g transform="rotate(40 50 50)">` + p('M50 44 Q66 40 66 54 Q64 60 72 70 Q76 98 50 98 Q24 98 28 70 Q36 60 34 54 Q34 40 50 44 Z', '#d9822b') + r(46, 2, 8, 62, '#7a4a21') + c(50, 68, 8, '#3a2412') + r(43, -8, 14, 13, '#5a3518', 2) + p('M42 84 L58 84', 'none', 'stroke-width="5"') + p('M48 4 L48 84 M52 4 L52 84', 'none', 'stroke="#fff" stroke-width="1"') + '</g>');
  B.violin = O(`<g transform="rotate(20 50 50)">` + p('M50 40 Q68 38 66 52 Q58 58 66 66 Q72 88 50 88 Q28 88 34 66 Q42 58 34 52 Q32 38 50 40 Z', '#a8481f') + r(47, 4, 6, 52, '#3a2412') + p('M43 6 Q50 -4 57 6', 'none', 'stroke-width="5"') + p('M43 62 Q40 68 43 74 M57 62 Q60 68 57 74', 'none', 'stroke-width="2"') + r(46, 78, 8, 8, '#3a2412') + '</g>' + p('M8 90 L88 60', 'none', 'stroke="#c98b4b" stroke-width="4"'));
  B.bike = O(c(24, 66, 19, 'none', 'stroke-width="4"') + c(76, 66, 19, 'none', 'stroke-width="4"') + p('M24 66 L38 38 L66 38 L48 66 Z M66 38 L76 66 M48 66 L36 32', 'none', 'stroke="#e03131" stroke-width="5"') + p('M28 31 L44 31 M66 38 L62 24 L76 22', 'none', 'stroke-width="5"') + c(48, 66, 5, '#ffd43b'));
  B.piano = O(p('M8 12 L92 12 L92 60 L8 60 Z', '#454863') + r(8, 50, 84, 24, '#fff') + p('M20 50 L20 74 M32 50 L32 74 M44 50 L44 74 M56 50 L56 74 M68 50 L68 74 M80 50 L80 74', 'none', 'stroke-width="2"') + [17, 29, 53, 65, 77].map((x) => r(x, 50, 6, 13, L, 0, 'stroke="none"')).join('') + p('M14 74 L14 94 M86 74 L86 94', 'none', 'stroke-width="7"') + p('M36 20 L64 20 L64 42 L36 42 Z', '#fff') + p('M41 28 L59 28 M41 34 L59 34', 'none', 'stroke-width="2"'));
  B.drums = O(c(50, 66, 26, '#e03131') + c(50, 66, 19, '#fff') + p('M14 46 L36 46 L34 58 L16 58 Z', '#1c7ed6') + p('M64 46 L86 46 L84 58 L66 58 Z', '#1c7ed6') + el(25, 46, 11, 4, '#fff') + el(75, 46, 11, 4, '#fff') + el(16, 22, 14, 4, '#ffd43b') + el(84, 22, 14, 4, '#ffd43b') + p('M16 24 L16 92 M84 24 L84 92 M38 92 L34 96 M62 92 L66 96', 'none') + p('M36 10 L60 34 M64 10 L42 32', 'none', 'stroke="#c98b4b" stroke-width="4"'));
  B.chess = O(p('M28 92 L72 92 L70 82 L30 82 Z', '#3b3f58') + p('M36 82 Q46 62 34 54 Q26 58 20 52 Q18 44 30 34 Q34 18 50 14 L52 6 L60 16 Q80 32 66 82 Z', '#fff') + c(42, 32, 3, L) + p('M58 20 Q70 40 62 66', 'none', 'stroke-width="4"'));
  B.kite = O(p('M56 4 L86 34 L50 76 L28 28 Z', '#ffd43b') + p('M56 4 L50 76 M28 28 L86 34') + p('M56 4 L86 34 L53 31 Z', '#e03131') + p('M50 76 Q40 84 30 78 Q20 74 10 94', 'none') + p('M38 78 L42 88 L32 88 Z M20 78 L26 86 L14 84 Z', '#1c7ed6'));
  B.tent = O(p('M50 14 L94 84 L6 84 Z', '#f08c00') + p('M50 14 L66 84 L34 84 Z', '#5a3518') + p('M50 14 L34 84 L24 84 Z', '#ffa94d') + p('M50 14 L50 4 M2 90 L98 90', 'none', 'stroke-width="4"'));
  B.tabletennis = O(`<g transform="rotate(-40 45 50)">` + c(45, 38, 27, '#e03131') + p('M26 57 L64 57 L52 70 L52 94 L38 94 L38 70 Z', '#d9a066') + '</g>' + c(82, 74, 10, '#fff'));
  B.trumpet = O(p('M4 38 L10 38 L10 42 L70 42 Q84 40 94 22 L94 74 Q84 56 70 54 L10 54 L10 58 L4 58 Z', '#ffd43b') + p('M28 54 Q22 74 36 74 L58 74 Q70 74 66 54', 'none', 'stroke-width="6"') + r(34, 32, 6, 42, '#e0a100') + r(44, 32, 6, 42, '#e0a100') + r(54, 32, 6, 42, '#e0a100') + c(37, 29, 4, '#fff') + c(47, 29, 4, '#fff') + c(57, 29, 4, '#fff'));
  B.recorder = O(`<g transform="rotate(40 50 50)">` + r(43, 8, 14, 78, '#d9a066', 3) + p('M45 8 L48 -6 L52 -6 L55 8 Z', '#fff') + p('M41 84 L59 84 L62 100 L38 100 Z', '#fff') + r(46, 16, 8, 6, L) + [34, 43, 52, 61, 70, 78].map((y) => c(50, y, 2.4, L)).join('') + '</g>');
  B.helmet = O(p('M10 62 Q8 18 50 18 Q90 20 92 58 Q70 54 60 62 Q34 70 10 62 Z', '#1c7ed6') + p('M30 26 Q38 40 34 58 M50 20 Q58 36 54 56 M70 24 Q78 38 74 52', 'none', 'stroke="#fff" stroke-width="6"') + p('M22 64 Q30 92 46 88 M60 62 Q58 80 46 88', 'none', 'stroke-width="4"'));

  /* ---- Tiere ---- */
  const auge = (x, y) => c(x, y, 3, L);
  B.rabbit = O(p('M36 40 Q22 4 34 4 Q46 6 46 36 Z', '#d3b08c') + p('M64 40 Q78 4 66 4 Q54 6 54 36 Z', '#d3b08c') + c(50, 56, 26, '#e6cba8') + auge(41, 52) + auge(59, 52) + p('M46 62 L54 62 L50 67 Z', '#e86aa0') + p('M50 67 L50 72 M42 74 Q50 80 58 74 M30 62 L14 58 M30 67 L14 70 M70 62 L86 58 M70 67 L86 70') + r(46, 74, 8, 9, '#fff', 1));
  B.snake = O(p('M14 84 Q50 96 82 82 Q96 70 78 64 L40 64 Q22 60 30 48 Q38 40 62 42 Q80 40 76 26 Q70 14 54 18', 'none', 'stroke-width="17"') + p('M14 84 Q50 96 82 82 Q96 70 78 64 L40 64 Q22 60 30 48 Q38 40 62 42 Q80 40 76 26 Q70 14 54 18', 'none', 'stroke="#51a83c" stroke-width="11"') + el(48, 19, 13, 10, '#51a83c') + auge(44, 16) + p('M35 20 L24 22 M24 22 L18 18 M24 22 L19 27', 'none', 'stroke="#e03131"'));
  B.bee = O(el(38, 28, 13, 20, '#e3f2ff', 'transform="rotate(-20 38 28)"') + el(60, 28, 13, 20, '#e3f2ff', 'transform="rotate(20 60 28)"') + el(50, 58, 34, 22, '#ffd43b') + p('M44 37 L44 79 M58 37 L58 79', 'none', 'stroke-width="8"') + p('M84 58 L94 58 M20 46 Q12 38 14 30 M26 41 Q22 32 26 26', 'none') + auge(26, 54) + p('M22 64 Q26 68 31 65', 'none'));
  B.fish = O(p('M66 50 L94 26 L94 74 Z', '#f76707') + p('M6 50 Q30 14 72 50 Q30 86 6 50 Z', '#ffa94d') + p('M38 30 Q48 50 38 70', 'none') + p('M40 26 Q50 10 58 34 Z', '#f76707') + auge(24, 46) + c(84, 14, 3, '#d7efff') + c(74, 8, 2, '#d7efff'));
  B.tortoise = O(p('M20 66 L16 84 L30 84 L34 70 M62 70 L64 84 L78 84 L74 66', '#8fce73') + p('M78 58 Q90 38 96 50 Q96 62 82 66 Z', '#8fce73') + p('M12 66 Q14 24 48 24 Q80 24 82 66 Z', '#8a6a3a') + p('M8 66 L86 66', 'none', 'stroke-width="5"') + p('M48 24 L48 66 M28 34 L34 48 L22 66 M68 34 L62 48 L74 66 M34 48 L62 48', 'none') + c(90, 50, 2, L));
  B.parrot = O(p('M40 60 Q34 86 28 96 L42 94 Q52 82 54 68 Z', '#1c7ed6') + p('M34 34 Q34 10 56 10 Q74 12 72 34 Q74 70 54 74 Q32 72 34 34 Z', '#e03131') + p('M34 40 Q24 56 36 70 Q50 64 46 42 Z', '#2f9e44') + p('M70 24 Q88 24 84 42 Q78 40 68 38 Z', '#ffd43b') + c(60, 26, 6, '#fff') + auge(61, 26) + p('M14 78 L92 78', 'none', 'stroke="#7a4a21" stroke-width="6"') + p('M50 74 L50 80 M58 73 L58 80'));
  B.hedgehog = O(p('M30 80 L10 74 L20 66 L8 56 L22 52 L14 38 L30 40 L28 24 L42 32 L46 16 L56 30 L66 20 L68 36 Q84 46 84 62 L70 80 Z', '#8a5a2b') + p('M66 40 Q84 46 96 66 Q94 74 84 74 L66 80 Q56 60 66 40 Z', '#f3dcc0') + auge(78, 58) + c(95, 67, 3.5, L) + p('M34 82 L34 90 M66 82 L66 90', 'none', 'stroke-width="5"'));
  B.owl = O(p('M24 14 L38 24 Q50 18 62 24 L76 14 Q80 34 76 60 Q72 90 50 90 Q28 90 24 60 Q20 34 24 14 Z', '#a8703f') + c(38, 40, 13, '#fff') + c(62, 40, 13, '#fff') + c(38, 40, 5, L) + c(62, 40, 5, L) + p('M45 50 L55 50 L50 60 Z', '#f59f00') + p('M36 66 Q40 72 44 66 M46 66 Q50 72 54 66 M56 66 Q60 72 64 66 M41 76 Q45 82 49 76 M51 76 Q55 82 59 76', 'none') + p('M42 90 L42 96 M58 90 L58 96', 'none', 'stroke="#f59f00" stroke-width="5"'));
  B.bat = O(p('M40 42 Q24 20 4 28 Q12 38 10 54 Q20 48 26 58 Q34 52 42 64 L58 64 Q66 52 74 58 Q80 48 90 54 Q88 38 96 28 Q76 20 60 42 Z', '#5b5675') + el(50, 54, 13, 20, '#6f698c') + p('M40 38 L38 22 L48 34 M60 38 L62 22 L52 34', '#6f698c') + c(45, 46, 2.6, '#fff') + c(55, 46, 2.6, '#fff') + p('M44 56 L47 61 L50 56 L53 61 L56 56', '#fff', 'stroke-width="2"'));
  B.butterfly = O(p('M48 48 Q34 8 10 16 Q2 40 26 52 Q8 60 16 82 Q36 92 48 58 Z', '#4dabf7') + p('M52 48 Q66 8 90 16 Q98 40 74 52 Q92 60 84 82 Q64 92 52 58 Z', '#4dabf7') + c(24, 32, 7, '#ffd43b') + c(76, 32, 7, '#ffd43b') + c(28, 72, 5, '#ffd43b') + c(72, 72, 5, '#ffd43b') + el(50, 54, 4.5, 24, L) + p('M48 32 Q42 18 36 14 M52 32 Q58 18 64 14', 'none'));
  B.snail = O(p('M6 84 L78 84 Q90 80 88 62 Q88 52 78 54 Q74 72 60 74 L20 76 Q8 78 6 84 Z', '#d9b38c') + c(44, 50, 28, '#c0703a') + p('M44 50 Q50 44 54 50 Q56 60 44 62 Q30 60 32 46 Q36 32 52 34 Q66 40 64 56', 'none') + p('M80 54 L76 36 M86 55 L90 38', 'none') + c(76, 34, 3, L) + c(90, 36, 3, L));
  B.whale = O(p('M4 60 Q6 28 46 30 Q74 32 82 52 Q92 46 90 28 Q96 32 98 24 Q100 44 92 58 Q84 84 44 84 Q8 84 4 60 Z', '#4f86c6') + p('M6 66 Q30 78 62 70 Q50 84 40 84 Q12 84 6 66 Z', '#e3f2ff') + auge(24, 54) + p('M34 26 L34 14 M34 14 Q28 4 22 12 M34 14 Q40 4 46 12', 'none', 'stroke="#1c7ed6"') + p('M52 66 Q58 84 68 80 Q68 70 62 64 Z', '#4f86c6'));
  B.shark = O(p('M2 52 Q30 32 54 34 L62 12 L72 38 Q82 42 86 48 L98 28 L96 72 L84 58 Q62 76 34 70 Q14 66 2 52 Z', '#8d99ae') + p('M2 52 Q30 62 84 58 Q62 76 34 70 Q14 66 2 52 Z', '#fff') + p('M10 55 L14 61 L18 57 L22 63 L27 58', '#fff', 'stroke-width="2"') + auge(24, 46) + p('M38 46 L36 56 M44 46 L42 56 M50 46 L48 56', 'none', 'stroke-width="2"') + p('M44 70 L52 88 L58 68 Z', '#8d99ae'));
  B.ladybird = O(c(50, 26, 15, L) + el(50, 58, 34, 34, '#e03131') + p('M50 25 L50 92') + [[34, 46], [66, 46], [30, 66], [70, 66], [42, 80], [58, 80]].map((q) => c(q[0], q[1], 6, L)).join('') + c(44, 21, 3, '#fff') + c(56, 21, 3, '#fff') + p('M44 12 L38 4 M56 12 L62 4 M18 48 L8 42 M16 62 L6 64 M82 48 L92 42 M84 62 L94 64', 'none'));
  B.jellyfish = O(p('M14 48 Q14 10 50 10 Q86 10 86 48 Q78 56 70 48 Q60 58 50 48 Q40 58 30 48 Q22 56 14 48 Z', '#e5a4f0') + p('M26 54 Q18 68 28 80 Q32 88 26 94 M42 54 Q36 68 44 78 Q50 88 42 96 M58 54 Q64 68 56 78 Q50 88 58 96 M74 54 Q82 68 72 80 Q68 88 74 94', 'none', 'stroke="#a94fbf" stroke-width="4"') + auge(40, 34) + auge(60, 34) + p('M44 40 Q50 45 56 40', 'none'));
  B.crab = O(el(50, 60, 28, 19, '#f03e3e') + p('M26 50 Q10 44 14 26 M74 50 Q90 44 86 26', 'none', 'stroke-width="6"') + p('M14 28 Q2 22 10 8 L15 18 L22 8 Q28 22 14 28 Z', '#f03e3e') + p('M86 28 Q98 22 90 8 L85 18 L78 8 Q72 22 86 28 Z', '#f03e3e') + p('M40 42 L38 32 M60 42 L62 32 M26 68 L10 74 M30 76 L18 88 M74 68 L90 74 M70 76 L82 88', 'none') + c(38, 30, 4, '#fff') + c(62, 30, 4, '#fff') + p('M42 66 Q50 72 58 66', 'none'));
  B.feather = O(p('M78 8 Q96 40 60 66 L36 78 Q26 60 40 38 Q54 14 78 8 Z', '#4dabf7') + p('M78 8 Q50 50 18 94 M50 48 L46 34 M58 38 L56 24 M44 58 L62 56 M54 44 L74 40', 'none') + p('M18 94 L36 70', 'none', 'stroke-width="5"'));

  /* ---- Flaggen ---- */
  const F = {};
  const quer = (l) => l.map((f, i) => `<rect x="0" y="${(60 / l.length) * i}" width="90" height="${60 / l.length}" fill="${f}"/>`).join('');
  const hoch = (l) => l.map((f, i) => `<rect x="${30 * i}" y="0" width="30" height="60" fill="${f}"/>`).join('');
  const kreuz = (g, a, b) => `<rect width="90" height="60" fill="${g}"/><path d="M34 0 V60 M0 30 H90" stroke="${a}" stroke-width="${b ? 15 : 11}"/>` + (b ? `<path d="M34 0 V60 M0 30 H90" stroke="${b}" stroke-width="7"/>` : '');
  F.f_de = quer(['#1d1d1b', '#dd0000', '#ffce00']);
  F.f_at = quer(['#c8102e', '#fff', '#c8102e']);
  F.f_hu = quer(['#cd2a3e', '#fff', '#436f4d']);
  F.f_nl = quer(['#ae1c28', '#fff', '#21468b']);
  F.f_pl = quer(['#fff', '#dc143c']);
  F.f_es = '<rect width="90" height="60" fill="#aa151b"/><rect y="15" width="90" height="30" fill="#f1bf00"/>';
  F.f_fr = hoch(['#0055a4', '#fff', '#ef4135']);
  F.f_it = hoch(['#008c45', '#fff', '#cd212a']);
  F.f_ie = hoch(['#169b62', '#fff', '#ff883e']);
  F.f_be = hoch(['#1d1d1b', '#fae042', '#ed2939']);
  F.f_dk = kreuz('#c8102e', '#fff');
  F.f_se = kreuz('#006aa7', '#fecc02');
  F.f_no = kreuz('#ba0c2f', '#fff', '#00205b');
  F.f_en = '<rect width="90" height="60" fill="#fff"/><path d="M45 0 V60 M0 30 H90" stroke="#ce1124" stroke-width="12"/>';
  F.f_sc = '<rect width="90" height="60" fill="#005eb8"/><path d="M0 0 L90 60 M90 0 L0 60" stroke="#fff" stroke-width="12"/>';
  F.f_ch = '<rect x="15" width="60" height="60" fill="#da291c"/><path d="M45 12 V48 M27 30 H63" stroke="#fff" stroke-width="12"/>';
  F.f_gr = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect y="${i * 6.667}" width="90" height="6.7" fill="${i % 2 ? '#fff' : '#0d5eaf'}"/>`).join('') + '<rect width="33.3" height="33.3" fill="#0d5eaf"/><path d="M16.7 0 V33.3 M0 16.7 H33.3" stroke="#fff" stroke-width="6.7"/>';
  F.f_tr = '<rect width="90" height="60" fill="#e30a17"/><circle cx="34" cy="30" r="15" fill="#fff"/><circle cx="38" cy="30" r="12" fill="#e30a17"/><path d="M46.5 30 L60 25.5 L51.7 37 L51.7 23 L60 34.5 Z" fill="#fff"/>';
  F.f_cz = '<rect width="90" height="30" fill="#fff"/><rect y="30" width="90" height="30" fill="#d7141a"/><path d="M0 0 L45 30 L0 60 Z" fill="#11457e"/>';

  W.bild = function (key, label) {
    const att = label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"';
    if (B[key]) return `<svg viewBox="-4 -4 108 108"${att}>${B[key]}</svg>`;
    if (F[key]) return `<svg viewBox="-2 -2 94 64"${att}>${F[key]}<rect${key === 'f_ch' ? ' x="15" width="60"' : ' width="90"'} height="60" fill="none" stroke="${L}" stroke-width="1.5"/></svg>`;
    return null;
  };
  W.bildNamen = Object.keys(B).concat(Object.keys(F));

  /** Zifferblatt mit Zahlen und zwei Zeigern */
  W.uhrbild = function (h, m, label) {
    const z = (v) => Math.round(v * 10) / 10;
    const pt = (a, l) => `${z(60 + l * Math.sin(a))} ${z(60 - l * Math.cos(a))}`;
    const ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    let s = `<circle cx="60" cy="60" r="56" fill="#fff" stroke="${L}" stroke-width="4"/>`;
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30; s += `<path d="M${pt(a, i % 5 ? 51 : 48)} L${pt(a, 53)}" stroke="${L}" stroke-width="${i % 5 ? 1 : 2.5}"/>`; }
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; s += `<text x="${z(60 + 40 * Math.sin(a))}" y="${z(60 - 40 * Math.cos(a) + 4.2)}" font-size="12" font-weight="700" text-anchor="middle" fill="${L}" font-family="inherit">${i}</text>`; }
    s += `<path d="M60 60 L${pt(ha, 25)}" stroke="#c0392b" stroke-width="6" stroke-linecap="round"/><path d="M60 60 L${pt(ma, 44)}" stroke="#1c5fa8" stroke-width="3.5" stroke-linecap="round"/><circle cx="60" cy="60" r="4" fill="${L}"/>`;
    return `<svg viewBox="0 0 120 120" role="img" aria-label="${label || 'Uhr mit Zeigern'}">${s}</svg>`;
  };
})();
