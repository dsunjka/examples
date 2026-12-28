/* ==========================================================================
   Station „Geometrie“ (Klasse 4) – Zeichnungen als Text (kein DOM): LT.k4.geo.svg, in Node module.exports. Braucht geo-kern.js.

   Ein Kästchen ist 40 Einheiten breit (U), der Gitterpunkt (0, 0) liegt immer bei 0/0 der Zeichnung; der Rand steckt in der viewBox.
   Farben stehen als Attribut an jedem Teil, die Klassen geo-… erlauben css/k4-geometrie.css eine Anpassung. Nie nur Farbe:
     geo-vorgabe  blau, durchgezogen        geo-achse   violett, strichpunktiert        geo-rot    dicke rote Kante
     geo-eingabe  orange (Kind)             geo-loesung grün, gestrichelt               geo-hinten verdeckte Kante, gestrichelt
   ========================================================================== */
(function (root) {
  'use strict';
  const K = root ? root.LT.k4.geo.kern : require('./geo-kern');
  const S = {};
  const U = 40;
  const F = { linie: '#2b2d42', gitter: '#b4bad6', vorgabe: '#1c5fb8', vorgabeHell: '#dbe9fb', eingabe: '#c2410c', eingabeHell: '#ffe3cf', loesung: '#1b7f4d', loesungHell: '#d4f6e3',
    achse: '#7048e8', rot: '#c92a2a', oben: '#e3eefc', vorn: '#a9c8ee', rechts: '#6f9bd1', boden: '#f4f5fa', papier: '#ffffff' };
  Object.assign(S, { U, FARBEN: F });

  const r2 = (x) => Math.round(x * 100) / 100 + 0;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /** Zeichnung mit Ausschnitt x0/y0 bis x1/y1 */
  const svg = (art, x0, y0, x1, y1, name, inhalt) => `<svg class="geo-svg geo-${art}" xmlns="http://www.w3.org/2000/svg" viewBox="${r2(x0)} ${r2(y0)} ${r2(x1 - x0)} ${r2(y1 - y0)}" role="img" aria-label="${esc(name)}">${inhalt}</svg>`;
  const rect = (x, y, b, h, cls, fuell, rand, mehr) => `<rect class="${cls}" x="${r2(x)}" y="${r2(y)}" width="${r2(b)}" height="${r2(h)}" fill="${fuell}" stroke="${rand}" stroke-width="${mehr && mehr.w || 2}"${mehr && mehr.attr || ''}/>`;
  const linie = (a, b, cls, farbe, w, strich) => `<line class="${cls}" x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" stroke="${farbe}" stroke-width="${w}" stroke-linecap="round"${strich ? ` stroke-dasharray="${strich}"` : ''}/>`;
  const flaeche = (P, cls, fuell, rand, w, mehr) => `<polygon class="${cls}" points="${P.map((p) => r2(p[0]) + ',' + r2(p[1])).join(' ')}" fill="${fuell}" stroke="${rand}" stroke-width="${w}" stroke-linejoin="round"${mehr || ''}/>`;
  const text = (x, y, s, gr, cls, farbe) => `<text class="${cls || 'geo-text'}" x="${r2(x)}" y="${r2(y)}" font-size="${gr}" font-weight="700" text-anchor="middle" fill="${farbe || F.linie}">${esc(s)}</text>`;
  const mal = (p) => [p[0] * U, p[1] * U];
  Object.assign(S, { svg, linie, flaeche, text, esc });

  /** Gitterlinien 0..b × 0..h */
  function gitter(b, h) {
    let s = '';
    for (let x = 0; x <= b; x++) s += `<line x1="${x * U}" y1="0" x2="${x * U}" y2="${h * U}"/>`;
    for (let y = 0; y <= h; y++) s += `<line x1="0" y1="${y * U}" x2="${b * U}" y2="${y * U}"/>`;
    return `<g class="geo-raster" stroke="${F.gitter}" stroke-width="1.6">${s}</g>`;
  }
  S.gitter = gitter;

  /* ======================= Zeichen auf Würfelflächen (jedes bleibt bei einer Vierteldrehung gleich) ======================= */
  const ZEICHEN = {
    punkt: '<circle r="9"/>',
    ring: '<circle r="10" fill="none" stroke-width="5"/>',
    quadrat: '<rect x="-9" y="-9" width="18" height="18"/>',
    plus: '<path d="M-3-12h6v9h9v6h-9v9h-6v-9h-9v-6h9z"/>',
    vier: '<circle cx="-7" cy="-7" r="4"/><circle cx="7" cy="-7" r="4"/><circle cx="-7" cy="7" r="4"/><circle cx="7" cy="7" r="4"/>',
    stern: '<path d="M0-13V13M-13 0H13M-9-9L9 9M-9 9L9-9" fill="none" stroke-width="3.4" stroke-linecap="round"/>',
  };
  const ZEICHENNAME = { punkt: 'Punkt', ring: 'Ring', quadrat: 'Quadrat', plus: 'Kreuz', vier: 'vier Punkte', stern: 'Stern' };
  const zeichen = (n, wie) => `<g class="geo-zeichen" data-zeichen="${n}" transform="${wie}" fill="${F.linie}" stroke="${F.linie}" stroke-width="0">${ZEICHEN[n]}</g>`;
  S.ZEICHENNAME = ZEICHENNAME;

  /* ======================= Kästchenfiguren und Netze ======================= */
  /** o = { texte: [je Feld], zeichen: [je Feld], hit: true (Felder antippbar, Schlüssel f0, f1 …), rot: [Feld, 'N'|'O'|'S'|'W'], name, raster: true } */
  S.figur = function (c, o) {
    o = o || {};
    const m = K.masse(c), rand = 14;
    let s = o.raster ? gitter(m.b, m.h) : '';
    c.forEach((p, i) => {
      const [x, y] = mal(p);
      const t = rect(x, y, U, U, 'geo-feld geo-vorgabe', F.vorgabeHell, F.vorgabe)
        + (o.texte && o.texte[i] !== '' ? text(x + U / 2, y + U / 2 + 7, o.texte[i], 20) : '') + (o.zeichen ? zeichen(o.zeichen[i], `translate(${x + U / 2} ${y + U / 2})`) : '');
      s += o.hit ? `<g data-hit="f${i}">${t}</g>` : t;
    });
    if (o.rot) {
      const [x, y] = c[o.rot[0]], k = { N: [[x, y], [x + 1, y]], S: [[x, y + 1], [x + 1, y + 1]], W: [[x, y], [x, y + 1]], O: [[x + 1, y], [x + 1, y + 1]] }[o.rot[1]];
      s += linie(mal(k[0]), mal(k[1]), 'geo-rot', F.rot, 8);
    }
    return svg('figur', -rand, -rand, m.b * U + rand, m.h * U + rand, o.name || 'Figur aus Quadraten', s);
  };

  /* ======================= Vielecke, Achsen und Geraden im Gitter ======================= */
  /** Gerade durch zwei Punkte, abgeschnitten am Rand des Felds (halbe Kästchen Überstand) */
  function schnitt(p, q, b, h, ueber) {
    const d = [q[0] - p[0], q[1] - p[1]], u = ueber == null ? 0.5 : ueber;
    let lo = -Infinity, hi = Infinity;
    [[p[0], d[0], -u, b + u], [p[1], d[1], -u, h + u]].forEach(([a, r, x, y]) => { if (!r) return; const t = [(x - a) / r, (y - a) / r].sort((m, n) => m - n); lo = Math.max(lo, t[0]); hi = Math.min(hi, t[1]); });
    return [lo, hi].map((t) => [p[0] + d[0] * t, p[1] + d[1] * t]);
  }
  S.schnitt = schnitt;
  /** Name mit hellem Rand: bleibt auch auf einer Linie lesbar */
  const name = (x, y, s, gr, farbe) => text(x, y, s, gr, 'geo-text', farbe).replace('<text ', `<text stroke="${F.papier}" stroke-width="4" stroke-linejoin="round" paint-order="stroke" `);
  /** Abstand des Punkts p von der Strecke s (Kästchen) */
  function abstand(p, s) {
    const d = K.von(s[0], s[1]), t = Math.max(0, Math.min(1, K.skalar(K.von(s[0], p), d) / (K.skalar(d, d) || 1))), e = [p[0] - s[0][0] - d[0] * t, p[1] - s[0][1] - d[1] * t];
    return Math.sqrt(K.skalar(e, e));
  }
  /** Platz aus der Liste, der am weitesten von allen Strecken entfernt ist; bei Gleichstand (oder ab dem Abstand genug) gewinnt der erste */
  const freiester = (orte, strecken, genug) => { const w = orte.map((o) => Math.min(genug || 9, ...strecken.map((s) => abstand(o, s)))); return orte[w.findIndex((x) => x > Math.max(...w) - 0.05)]; };
  /** Name einer Geraden: außerhalb des Felds am freieren Ende; andere = weitere Strecken im Bild */
  S.geradenName = function (g, b, h, andere, gr, farbe) {
    const [a, e] = schnitt(g.p, g.q, b, h, 0.85), [x, y] = freiester([e, a], andere || []);
    return name(x * U, y * U + (gr || 20) * 0.28, g.name, gr || 20, farbe || F.vorgabe);
  };
  /** Punkt mit Namen; strecken = Linien, denen der Name ausweicht */
  S.punkt = function (p, wort, strecken) {
    const ort = wort && freiester([[0.35, -0.35], [-0.35, -0.35], [0.35, 0.35], [-0.35, 0.35]].map((d) => [p[0] + d[0], p[1] + d[1]]), strecken || []);
    return `<circle class="geo-punkt" cx="${p[0] * U}" cy="${p[1] * U}" r="6" fill="${F.linie}"/>` + (wort ? name(ort[0] * U, ort[1] * U + 7, wort, 20) : '');
  };
  const STIL = { vorgabe: [F.vorgabe, 4, ''], achse: [F.achse, 3.5, '12 6 2 6'], gerade: [F.linie, 3.5, ''], loesung: [F.loesung, 4, '9 7'] };
  const innen = (p, P) => P.filter((a, i) => { const b = P[(i + 1) % P.length]; return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + ((p[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]); }).length % 2 === 1;
  /** Name neben eine Ecke setzen: auf der Winkelhalbierenden nach außen, auch an einspringenden Ecken */
  function beschrifte(P, namen, weit) {
    const n = P.length, eins = (d) => { const l = Math.sqrt(K.skalar(d, d)) || 1; return [d[0] / l, d[1] / l]; }, dreh = K.summe(P.map((p, i) => K.kreuz(p, P[(i + 1) % n])));
    return P.map((p, i) => {
      const a = eins(K.von(p, P[(i + n - 1) % n])), c = eins(K.von(p, P[(i + 1) % n])), vz = K.kreuz(c, a) * dreh > 0 ? 1 : -1, d = eins([a[0] + c[0], a[1] + c[1]]);
      const orte = [[0, 1], [0.6, 1], [-0.6, 1], [1.2, 1], [-1.2, 1], [0, 1.6]].map(([w, f]) => { const c1 = Math.cos(w), s1 = Math.sin(w), z = -vz * f * weit / U; return [p[0] + (d[0] * c1 - d[1] * s1) * z, p[1] + (d[0] * s1 + d[1] * c1) * z]; });
      const ort = freiester(orte.filter((o) => !innen(o, P)).concat(orte.slice(0, 1)), P.map((q, j) => [q, P[(j + 1) % n]]), 0.4);
      return name(ort[0] * U, ort[1] * U + 7, namen[i], 20);
    }).join('');
  }
  /** o = { b, h, vielecke: [{ P, namen?, art? }], geraden: [{ p, q, art, name? }], punkte: [{ p, name? }], gross: true (dicke Geraden, großer Name: für kleine Antwortbilder), hit: true (Ecken des ersten Vielecks: e0, e1 …), ohne: [Ecken, die nicht antippbar sind], name, luft } */
  S.gitterbild = function (o) {
    const namen = (o.vielecke || []).some((v) => v.namen) || (o.punkte || []).some((v) => v.name) || (o.geraden || []).some((g) => g.name);
    const rand = o.luft || (o.gross ? 54 : (o.geraden || []).some((g) => g.name) ? 46 : o.hit ? 34 : namen ? 30 : o.geraden ? 22 : 10);
    let s = gitter(o.b, o.h);
    (o.vielecke || []).forEach((v) => {
      const st = STIL[v.art || 'vorgabe'];
      s += flaeche(v.P.map(mal), 'geo-' + (v.art || 'vorgabe'), F.vorgabeHell, st[0], st[1], ' fill-opacity="0.7"');
    });
    (o.geraden || []).forEach((g) => {
      const st = STIL[g.art || 'gerade'], e = schnitt(g.p, g.q, o.b, o.h);
      s += linie(mal(e[0]), mal(e[1]), 'geo-' + (g.art || 'gerade'), st[0], st[1] + (o.gross ? 2.5 : 0), st[2]);
      if (g.name) s += S.geradenName(g, o.b, o.h, o.geraden.filter((x) => x !== g).map((x) => schnitt(x.p, x.q, o.b, o.h)), o.gross ? 36 : 20, st[0]);
    });
    (o.punkte || []).forEach((v) => { s += S.punkt(v.p, v.name); });
    if (o.hit) {
      o.vielecke[0].P.forEach((p, i) => { if (!(o.ohne || []).includes(i)) s += `<g data-hit="e${i}"><circle class="geo-ecke" cx="${p[0] * U}" cy="${p[1] * U}" r="22" fill="${F.vorgabe}" fill-opacity="0.12" stroke="${F.vorgabe}" stroke-width="1.5"/></g><circle class="geo-punkt" cx="${p[0] * U}" cy="${p[1] * U}" r="5" fill="${F.linie}" pointer-events="none"/>`; });
    }
    (o.vielecke || []).forEach((v) => { if (v.namen) s += beschrifte(v.P, v.namen, o.hit ? 34 : 18); });
    return svg('gitter', -rand - (o.hit ? 14 : 0), -rand - (o.hit ? 10 : 0), o.b * U + rand + (o.hit ? 14 : 0), o.h * U + rand + (o.hit ? 14 : 0), o.name || 'Zeichnung im Kästchengitter', s);
  };
  /** Vorlage und Bild nebeneinander, jedes mit eigenem Gitter; o = { titel: [links, rechts] } */
  S.paar = function (P, Q, o) {
    o = o || {};
    const mass = (A) => ({ b: Math.max(...A.map((p) => p[0])), h: Math.max(...A.map((p) => p[1])) });
    const a = mass(P), b = mass(Q), weit = (Math.max(a.b, 2) + 1) * U;
    const eins = (A, m, art, titel) => text(m.b * U / 2, -12, titel, 20, 'geo-titel') + gitter(m.b, m.h) + flaeche(A.map(mal), 'geo-' + art, art === 'vorgabe' ? F.vorgabeHell : '#efe9ff', art === 'vorgabe' ? F.vorgabe : F.achse, 4, ' fill-opacity="0.7"');
    let s = `<g class="geo-vorlage">${eins(P, a, 'vorgabe', o.titel ? o.titel[0] : 'Vorlage')}<circle class="geo-start" cx="${P[0][0] * U}" cy="${P[0][1] * U}" r="6" fill="${F.linie}"/></g>`;
    s += `<g class="geo-bild" transform="translate(${weit} 0)">${eins(Q, b, 'bild', o.titel ? o.titel[1] : 'Bild')}<circle class="geo-start" cx="${Q[0][0] * U}" cy="${Q[0][1] * U}" r="6" fill="${F.linie}"/></g>`;
    return svg('paar', -24, -34, weit + Math.max(b.b, 1.5) * U + 12, Math.max(a.h, b.h) * U + 12, 'Vorlage und Bild im Kästchengitter', s);
  };

  /* ======================= Würfelbauten ======================= */
  const X = 0.866, Y = 0.5;
  const iso = (x, y, z, u) => [r2((x + y) * X * u), r2((x - y) * Y * u - z * u)];
  /** Schrägbild von vorn rechts oben; Felder und Würfel tragen data-w="x,y,z" und data-art */
  S.bau = function (H) {
    const W = H[0].length, T = H.length, felder = [];
    const p = (x, y, z) => iso(x, y, z, U);
    const seite = (l, art, w) => flaeche(l, 'geo-' + art, F[art], F.linie, art === 'boden' ? 1 : 2, art === 'boden' ? '' : ` data-art="${art}" data-w="${w}"`);
    for (let y = T - 1; y >= 0; y--) for (let x = 0; x < W; x++) felder.push([x, y]);
    felder.sort((a, b) => (a[0] - a[1]) - (b[0] - b[1]));
    let s = '';
    felder.forEach(([x, y]) => { s += seite([p(x, y, 0), p(x + 1, y, 0), p(x + 1, y + 1, 0), p(x, y + 1, 0)], 'boden'); });
    felder.forEach(([x, y]) => {
      for (let z = 0; z < K.hoehe(H, x, y); z++) {
        const w = [x, y, z].join();
        s += seite([p(x, y, z), p(x, y, z + 1), p(x + 1, y, z + 1), p(x + 1, y, z)], 'vorn', w)
          + seite([p(x + 1, y, z), p(x + 1, y + 1, z), p(x + 1, y + 1, z + 1), p(x + 1, y, z + 1)], 'rechts', w)
          + seite([p(x, y, z + 1), p(x + 1, y, z + 1), p(x + 1, y + 1, z + 1), p(x, y + 1, z + 1)], 'oben', w);
      }
    });
    // Pfeile für „vorn“ und „rechts“
    const pfeil = (m, d, wort, dx, dy) => { const a = [m[0] + d[0] * 34, m[1] + d[1] * 34], e = [m[0] + d[0] * 10, m[1] + d[1] * 10], q = [-d[1] * 6, d[0] * 6], k = [e[0] + d[0] * 11, e[1] + d[1] * 11];
      return linie(a, e, 'geo-pfeil', F.linie, 3) + flaeche([e, [k[0] + q[0], k[1] + q[1]], [k[0] - q[0], k[1] - q[1]]], 'geo-pfeil', F.linie, F.linie, 1) + text(a[0] + dx, a[1] + dy, wort, 23, 'geo-titel'); };
    s += pfeil(p(W / 2, 0, 0), [-X, Y], 'vorn', -10, 23) + pfeil(p(W, T / 2, 0), [X, Y], 'rechts', 10, 23);
    const hoch = Math.max(...H.map((z, i) => Math.max(...z.map((h, x) => -p(x, T - i, h)[1]))));
    const tief = Math.max(p(W / 2, 0, 0)[1], p(W, T / 2, 0)[1], p(W, 0, 0)[1] - 34) + 44;
    return svg('bau', Math.min(-6, p(W / 2, 0, 0)[0] - 72), -hoch - 8, Math.max(p(W, T, 0)[0] + 6, p(W, T / 2, 0)[0] + 82), tief, 'Würfelgebäude im Schrägbild, von vorn rechts oben gesehen', s);
  };
  /** Ansicht: Säulen aus Quadraten; h = [Höhen von links nach rechts]; o = { titel } */
  S.saeulen = function (h, o) {
    const n = h.length, top = Math.max(3, ...h);
    let s = '';
    h.forEach((k, x) => { for (let z = 0; z < k; z++) s += rect(x * U, (top - 1 - z) * U, U, U, 'geo-saeule', F.vorn, F.linie); });
    s += linie([-6, top * U], [n * U + 6, top * U], 'geo-boden', F.linie, 4);
    if (o && o.titel) s += text(n * U / 2, top * U + 24, o.titel, 20, 'geo-titel');
    return svg('ansicht', -12, -6, n * U + 12, top * U + (o && o.titel ? 32 : 8), 'Ansicht des Gebäudes', s);
  };
  /** zwei Ansichten nebeneinander */
  S.ansichten = function (vorn, rechts) {
    const a = S.saeulen(vorn, { titel: 'von vorn' }), b = S.saeulen(rechts, { titel: 'von rechts' });
    const innen = (t) => t.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''), weit = (vorn.length + 1) * U + 10;
    return svg('ansichten', -12, -6, weit + rechts.length * U + 12, 3 * U + 32, 'Ansicht von vorn und Ansicht von rechts', `<g class="geo-von-vorn">${innen(a)}</g><g class="geo-von-rechts" transform="translate(${weit} 0)">${innen(b)}</g>`);
  };
  /** Bauplan mit Zahlen; hinten oben, vorn unten */
  S.plan = function (H) {
    const W = H[0].length, T = H.length;
    let s = '';
    H.forEach((z, y) => z.forEach((h, x) => { s += rect(x * U, y * U, U, U, 'geo-planfeld', F.papier, F.linie) + text((x + 0.5) * U, (y + 0.5) * U + 7, h, 20, 'geo-zahl'); }));
    s += text(W * U / 2, -9, 'hinten', 16, 'geo-titel') + text(W * U / 2, T * U + 21, 'vorn', 16, 'geo-titel');
    return svg('plan', -14, -28, W * U + 14, T * U + 30, 'Bauplan', s);
  };
  /** ein Würfel mit Zahlen oder Zeichen auf drei Seiten: { oben, vorn, rechts } */
  S.wuerfel = function (w, alsZeichen) {
    const u = 62, p = (x, y, z) => iso(x, y, z, u);
    const m = { oben: [p(0.5, 0.5, 1), [X, Y, -X, Y]], vorn: [p(0.5, 0, 0.5), [X, Y, 0, 1]], rechts: [p(1, 0.5, 0.5), [X, -Y, 0, 1]] };
    const P = { oben: [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)], vorn: [p(0, 0, 0), p(0, 0, 1), p(1, 0, 1), p(1, 0, 0)], rechts: [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)] };
    const s = Object.keys(P).map((k) => {
      const wie = `matrix(${m[k][1].map(r2).join(' ')} ${m[k][0].map(r2).join(' ')})`;
      return `<g data-seite="${k}">` + flaeche(P[k], 'geo-' + k, F[k], F.linie, 2.5) + (alsZeichen ? zeichen(w[k], wie + ' scale(1.25)') : `<g transform="${wie}">${text(0, 11, w[k], 32, 'geo-zahl')}</g>`) + '</g>';
    }).join('');
    return svg('wuerfel', -6, p(0, 1, 1)[1] - 6, p(1, 1, 0)[0] + 6, p(1, 0, 0)[1] + 6, 'Würfel, zu sehen sind oben, vorn und rechts', s);
  };

  /* ======================= Körper ======================= */
  const ecke = (i, b, h, t) => [(i & 1 ? b : 0) + (i & 4 ? t * 0.62 : 0), -(i & 2 ? h : 0) - (i & 4 ? t * 0.42 : 0)];
  const kante = (a, b, hinten, rot, k) => `<g${k ? ` data-kante="${k}"` : ''}>${linie(a, b, rot ? 'geo-rot' : hinten ? 'geo-hinten' : 'geo-kante', rot ? F.rot : F.linie, rot ? 8 : hinten ? 2 : 3, hinten ? (rot ? '14 15' : '7 6') : '')}</g>`;
  /** Quader im Schrägbild, Kanten nach K.QUADERKANTEN; o = { rot: Nummer einer Kante oder Liste, masse: [Länge, Breite, Höhe] als Text } */
  S.quader = function (b, h, t, o) {
    o = o || {};
    const e = (i) => ecke(i, b, h, t), rot = [].concat(o.rot == null ? [] : o.rot);
    let s = flaeche([e(0), e(1), e(3), e(2)], 'geo-seite', F.vorn, 'none', 0) + flaeche([e(1), e(5), e(7), e(3)], 'geo-seite', F.rechts, 'none', 0) + flaeche([e(2), e(3), e(7), e(6)], 'geo-seite', F.oben, 'none', 0);
    const kanten = K.QUADERKANTEN.map((k, i) => [k, i]).sort((x, y) => rot.includes(x[1]) - rot.includes(y[1]));
    kanten.forEach(([[p, q], i]) => { s += kante(e(p), e(q), p === 4 || q === 4, rot.includes(i), i); });
    if (o.masse) s += text(b / 2, 24, o.masse[0], 20) + text(b + t * 0.31 + 28, -t * 0.21 + 18, o.masse[1], 20) + text(-30, -h / 2 + 7, o.masse[2], 20);
    const l = o.masse ? 62 : 10;
    return svg('koerper', -l, e(6)[1] - 10, e(5)[0] + (o.masse ? 40 : 10), o.masse ? 30 : 10, 'Quader im Schrägbild', s);
  };
  /** art: Schlüssel aus K.KOERPER; b, h, t: Breite, Höhe, Tiefe */
  S.koerper = function (art, b, h, t) {
    if (art === 'wuerfel' || art === 'quader') return S.quader(b, h, t).replace('Quader im Schrägbild', 'Körper im Schrägbild');
    const L = (d, hinten) => `<path class="geo-${hinten ? 'hinten' : 'kante'}" d="${d}" fill="none" stroke="${F.linie}" stroke-width="${hinten ? 2 : 3}" stroke-linejoin="round" stroke-linecap="round"${hinten ? ' stroke-dasharray="7 6"' : ''}/>`;
    const e = (i) => ecke(i, b, h, t).map(r2);
    let s = '', x1 = b, y0 = -h, y1 = 0;
    if (art === 'zylinder') {
      const ry = r2(b * 0.18);
      s = `<path class="geo-seite" d="M0 ${-h}V0A${b / 2} ${ry} 0 0 0 ${b} 0V${-h}" fill="${F.vorn}"/><ellipse cx="${b / 2}" cy="${-h}" rx="${b / 2}" ry="${ry}" fill="${F.oben}" stroke="${F.linie}" stroke-width="3"/>`
        + L(`M0 ${-h}V0A${b / 2} ${ry} 0 0 0 ${b} 0V${-h}`) + L(`M0 0A${b / 2} ${ry} 0 0 1 ${b} 0`, true);
      y0 = -h - ry; y1 = ry;
    } else if (art === 'kegel') {
      const ry = r2(b * 0.18);
      s = `<path class="geo-seite" d="M0 0L${b / 2} ${-h}L${b} 0A${b / 2} ${ry} 0 0 1 0 0" fill="${F.vorn}"/>` + L(`M0 0L${b / 2} ${-h}L${b} 0A${b / 2} ${ry} 0 0 1 0 0`) + L(`M0 0A${b / 2} ${ry} 0 0 1 ${b} 0`, true);
      y1 = ry;
    } else if (art === 'kugel') {
      const r = b / 2;
      s = `<circle cx="${r}" cy="${-r}" r="${r}" fill="${F.vorn}" stroke="${F.linie}" stroke-width="3"/>` + L(`M0 ${-r}A${r} ${r2(r * 0.3)} 0 0 0 ${b} ${-r}`) + L(`M0 ${-r}A${r} ${r2(r * 0.3)} 0 0 1 ${b} ${-r}`, true);
      y0 = -b;
    } else if (art === 'pyramide') {
      const sp = [r2((b + t * 0.62) / 2), r2(-h - t * 0.21)], [a, c, d, f] = [e(0), e(1), e(5), e(4)];
      s = flaeche([a, c, sp], 'geo-seite', F.vorn, 'none', 0) + flaeche([c, d, sp], 'geo-seite', F.rechts, 'none', 0) + L(`M${a}L${f}L${d}M${f}L${sp}`, true) + L(`M${a}L${c}L${d}L${sp}L${a}M${c}L${sp}`);
      x1 = d[0]; y0 = sp[1];
    } else { // Prisma mit Dreieck, liegend wie ein Zelt
      const v = [e(0), e(1), [b / 2, -h]], w = v.map((p) => [r2(p[0] + t * 0.62), r2(p[1] - t * 0.42)]);
      s = flaeche(v, 'geo-seite', F.vorn, 'none', 0) + flaeche([v[1], w[1], w[2], v[2]], 'geo-seite', F.rechts, 'none', 0) + L(`M${v[0]}L${w[0]}L${w[1]}M${w[0]}L${w[2]}`, true) + L(`M${v[0]}L${v[1]}L${v[2]}ZM${v[1]}L${w[1]}L${w[2]}L${v[2]}`);
      x1 = w[1][0]; y0 = w[2][1];
    }
    return svg('koerper', -10, y0 - 10, x1 + 10, y1 + 10, 'Körper im Schrägbild', s);
  };
  /** Netz eines Quaders: r = [{ x, y, b, h }] in cm; massstab Einheiten je cm; o = { texte } */
  S.quadernetz = function (r, massstab, o) {
    const u = massstab || 26, b = Math.max(...r.map((q) => q.x + q.b)) * u, h = Math.max(...r.map((q) => q.y + q.h)) * u;
    let g = '';
    for (let x = 0; x <= b; x += u) g += `<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`;
    for (let y = 0; y <= h; y += u) g += `<line x1="0" y1="${y}" x2="${b}" y2="${y}"/>`;
    const s = `<g class="geo-raster" stroke="${F.gitter}" stroke-width="1.2">${g}</g>`
      + r.map((q, i) => rect(q.x * u, q.y * u, q.b * u, q.h * u, 'geo-feld geo-vorgabe', F.vorgabeHell, F.vorgabe, { w: 2.5, attr: ' fill-opacity="0.8"' }) + (o && o.texte ? text((q.x + q.b / 2) * u, (q.y + q.h / 2) * u + 6, o.texte[i], 16) : '')).join('');
    return svg('quadernetz', -8, -8, b + 8, h + 8, 'Netz eines Quaders', s);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  if (root) root.LT.k4.geo.svg = S;
})(typeof window !== 'undefined' ? window : null);
