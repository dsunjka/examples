/* Unabhängiger Prüfer der Station „Geometrie“ (Klasse 4). Benutzt NICHTS aus js/games/klasse4/geo-*.js und rechnet mit anderen Verfahren:
   Netze werden im Raum gefaltet (die App rollt einen Würfel ab), Kippen als Drehung im Raum, Würfelbilder über Strahlen, Achsen über das
   Spiegeln an allen möglichen Geraden, rechte Winkel mit dem Satz des Pythagoras, Flächen mit Gitterpunkten (Satz von Pick), Körper über
   wirklich aufgebaute Ecken, Kanten und Flächen.
   loese(t) liest nur, was das Kind sieht (Frage, Zeichnung, Antworten, Vorgaben im Gitter), nie die gespeicherte Lösung:
     Auswahl und Antippen → Liste der richtigen Schlüssel; Zahl → [Zahl, …]; eigene Typen → Funktion (given) → true | false.
   Benutzt von tests/lib/geo-props.js. */
'use strict';
const X = {};
const sum = (l) => l.reduce((a, b) => a + b, 0);
const k2 = (p) => p.join(',');
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const add = (a, b) => a.map((v, i) => v + b[i]), neg = (a) => a.map((v) => 0 - v), dot = (a, b) => sum(a.map((v, i) => v * b[i]));
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a, b) => a.map((v, i) => v - b[i]);

/* ---------------- Netze falten ---------------- */
X.cells = (s) => s.split('/').flatMap((z, y) => Array.from(z).map((c, x) => (c === '#' ? [x, y] : null)).filter(Boolean));
/** Koordinaten im Raum: x rechts, y oben, z zum Betrachter; gefaltet wird nach hinten, das Gedruckte bleibt außen.
    → je Feld { m: Mitte, r: rechts, t: unten, n: Außenrichtung } */
X.falte = function (c) {
  const f = new Array(c.length).fill(null), q = [0];
  f[0] = { m: [0, 0, 0], r: [1, 0, 0], t: [0, -1, 0], n: [0, 0, 1] };
  while (q.length) {
    const i = q.shift(), a = f[i];
    c.forEach((p, j) => {
      if (f[j]) return;
      const dx = p[0] - c[i][0], dy = p[1] - c[i][1];
      if (Math.abs(dx) + Math.abs(dy) !== 1) return;
      const v = dx ? (dx > 0 ? a.r : neg(a.r)) : dy > 0 ? a.t : neg(a.t), nach = neg(a.n), m = add(add(a.m, v), nach);
      f[j] = { m, r: dx ? (dx > 0 ? nach : neg(nach)) : a.r, t: dy ? (dy > 0 ? nach : neg(nach)) : a.t, n: v };
      q.push(j);
    });
  }
  return f;
};
X.istNetz = (c) => { const f = X.falte(c); return c.length === 6 && f.every(Boolean) && new Set(f.map((x) => k2(x.m))).size === 6; };
X.gegen = (c, i) => { const f = X.falte(c); return f.findIndex((x) => k2(x.n) === k2(neg(f[i].n))); };
/** Feld, dessen Kante nach dem Falten mit der Kante r von Feld i zusammenfällt (Mitte der Kante im Raum) */
X.kante = function (c, i, r) {
  const f = X.falte(c), mitte = (x, v) => k2(add(x.m, v)), v = { O: f[i].r, W: neg(f[i].r), S: f[i].t, N: neg(f[i].t) }[r], ziel = mitte(f[i], v);
  return f.findIndex((x, j) => j !== i && [x.r, neg(x.r), x.t, neg(x.t)].some((w) => mitte(x, w) === ziel));
};
/** Sieht man die Felder o, v, r oben, vorn und rechts zugleich, in dieser Anordnung? */
X.zuSehen = (c, [o, v, r]) => { const f = X.falte(c); return dot(cross3(f[r].n, f[v].n), f[o].n) === -1; };
/** Kippen: Der Würfel dreht sich im Raum (x rechts, y hinten, z oben) */
X.kippe = function (w, schritte) {
  let s = [[[0, 0, 1], w.o], [[0, -1, 0], w.v], [[1, 0, 0], w.r]].flatMap(([p, z]) => [[p, z], [neg(p), 7 - z]]);
  const D = { rechts: ([x, y, z]) => [z, y, -x], links: ([x, y, z]) => [-z, y, x], vorn: ([x, y, z]) => [x, -z, y], hinten: ([x, y, z]) => [x, z, -y] };
  schritte.forEach((d) => { s = s.map(([p, z]) => [D[d](p).map((q) => q + 0), z]); });
  const bei = (p) => s.find((x) => k2(x[0]) === k2(p))[1];
  return { oben: bei([0, 0, 1]), unten: bei([0, 0, -1]), vorn: bei([0, -1, 0]), rechts: bei([1, 0, 0]) };
};

/* ---------------- Würfelbauten: Strahlen vom Auge ---------------- */
/** Bild als Dreiecksraster: für jedes kleine Dreieck der erste Treffer eines Strahls. H: hintere Reihe zuerst. → Map Ort → Würfel + Seite */
X.strahlen = function (H) {
  const W = H[0].length, T = H.length, hoch = Math.max(0, ...H.flat()), voll = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < T && z < H[T - 1 - y][x], out = new Map();
  // Bildkoordinaten u = x + y, v = y − x + 2z; Dreiecksmitten liegen bei u = n + 1/3 oder n + 2/3
  for (let a = 0; a < (W + T) * 3; a++) {
    if (a % 3 === 0) continue;
    for (let b = -W * 3; b < (T + 8) * 3; b++) {
      const u = a / 3, v = b / 3;
      if (!X.mitteGueltig(a, b)) continue;
      // Punkt auf dem Strahl: Start in Höhe der höchsten Säule, Richtung vom Auge weg (−1, 1, −1). Flächen werden nur bei Vielfachen von 1/6
      // durchquert, geprüft wird in der Mitte dazwischen.
      let hit = null;
      for (let i = hoch * 6 - 1; i >= 0 && !hit; i--) {
        const s = i / 6 + 1 / 12, x = (u - v) / 2 + s, y = (u + v) / 2 - s, z = s, q = [x, y, z].map(Math.floor);
        if (voll(q[0], q[1], q[2])) {
          // Austrittsseite zum Auge hin: welche der drei Seiten erreicht der Strahl zuerst?
          const w = [[q[0] + 1 - x, 'rechts'], [y - q[1], 'vorn'], [q[2] + 1 - z, 'oben']].sort((m, n) => m[0] - n[0])[0][1];
          hit = q.join() + w;
        }
      }
      if (!hit) { const x = (u - v) / 2, y = (u + v) / 2; if (x > 0 && y > 0 && x < W && y < T) hit = 'boden'; }
      if (hit) out.set(a + ',' + b, hit);
    }
  }
  return out;
};
/** Mitten der kleinen Dreiecke des Schrägbilds, in Dritteln: u ≡ ±1 (mod 3) und v passend zur Spalte */
X.mitteGueltig = (a, b) => { const n = Math.floor(a / 3); return b % 3 === 0 && ((b / 3 + n) % 2 + 2) % 2 === (a % 3 === 1 ? 0 : 1); };
/** kleinste Sichtbarkeit aller Säulen: Wie viele der zwei Dreiecke jeder Deckfläche (oder jedes leeren Felds) trifft ein Strahl? */
const deckelListe = function (H, strahlen) {
  const n = new Map(), T = H.length;
  (strahlen || X.strahlen(H)).forEach((was, ort) => {
    if (was === 'boden') { const [a, b] = ort.split(',').map((q) => Number(q) / 3); was = Math.floor((a - b) / 2) + ',' + Math.floor((a + b) / 2) + ',-1oben'; }
    if (/oben$/.test(was)) n.set(was, (n.get(was) || 0) + 1);
  });
  return H.flatMap((z, i) => z.map((h, x) => n.get([x, T - 1 - i, h - 1].join() + 'oben') || 0));
};
X.deckel = (H, strahlen) => Math.min(...deckelListe(H, strahlen));
X.halbeDeckel = (H) => deckelListe(H).filter((x) => x < 2).length;
X.sichtbareWuerfel = (H) => new Set(Array.from(X.strahlen(H).values()).filter((x) => x !== 'boden').map((x) => x.replace(/[a-z]+$/, ''))).size;
const wuerfelListe = (H) => H.flatMap((z, i) => z.flatMap((h, x) => Array.from({ length: h }, (_, n) => [x, H.length - 1 - i, n])));
X.vonVorn = (H) => H[0].map((_, x) => new Set(wuerfelListe(H).filter((w) => w[0] === x).map((w) => w[2])).size);
X.vonRechts = (H) => H.map((_, y) => new Set(wuerfelListe(H).filter((w) => w[1] === y).map((w) => w[2])).size);
/** kleinste Würfelzahl zu allen Paaren von Ansichten: einmal alle 262.144 Baupläne durchgehen */
let MIN = null;
X.wenigste = function (vorn, rechts) {
  if (!MIN) {
    MIN = new Map();
    const h = new Array(9).fill(0);
    for (let i = 0; i < 262144; i++) {
      let k = i, s = 0;
      for (let j = 0; j < 9; j++) { h[j] = k & 3; s += h[j]; k >>= 2; }
      const m = Math.max, key = m(h[0], h[3], h[6]) * 1024 + m(h[1], h[4], h[7]) * 256 + m(h[2], h[5], h[8]) * 64 + m(h[6], h[7], h[8]) * 16 + m(h[3], h[4], h[5]) * 4 + m(h[0], h[1], h[2]);
      if (!MIN.has(key) || MIN.get(key) > s) MIN.set(key, s);
    }
  }
  return MIN.get(sum(Array.from(vorn + rechts).map((c, i) => Number(c) * 4 ** (5 - i))));
};

/* ---------------- Ebene ---------------- */
/** Bild von p an der Geraden durch a und b, mal D = |ab|² (ganzzahlig) */
const spiegelD = (p, a, b) => { const d = minus(b, a), D = dot(d, d), s = 2 * dot(minus(p, a), d); return [2 * a[0] * D + s * d[0] - p[0] * D, 2 * a[1] * D + s * d[1] - p[1] * D]; };
X.spiegel = (p, a, b) => { const d = minus(b, a), D = dot(d, d); return spiegelD(p, a, b).map((x) => x / D); };
const ohneZwischen = (P) => P.filter((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return (p[0] - a[0]) * (b[1] - a[1]) !== (p[1] - a[1]) * (b[0] - a[0]); });
/** Symmetrieachsen: alle Geraden durch je zwei Punkte aus Ecken und Seitenmitten probieren. → Liste [Punkt, Punkt] in halben Kästchen */
X.achsen = function (P0) {
  const P = ohneZwischen(P0).map((p) => [2 * p[0], 2 * p[1]]), n = P.length, orte = P.flatMap((p, i) => [p, [(p[0] + P[(i + 1) % n][0]) / 2, (p[1] + P[(i + 1) % n][1]) / 2]]), out = new Map();
  const kante = (a, b) => [k2(a), k2(b)].sort().join('|');
  orte.forEach((a, i) => orte.slice(i + 1).forEach((b) => {
    const d = minus(b, a), D = dot(d, d);
    if (!D) return;
    const soll = new Set(P.map((p, j) => kante(p.map((x) => x * D), P[(j + 1) % n].map((x) => x * D)))), Q = P.map((p) => spiegelD(p, a, b));
    if (Q.every((q, j) => soll.has(kante(q, Q[(j + 1) % n])))) out.set(X.geradeKey(a, b), [a, b]);
  }));
  return Array.from(out.values());
};
/** Kennung einer Geraden über ihre Gleichung ax + by = c */
X.geradeKey = (p, q) => { const a = q[1] - p[1], b = p[0] - q[0], c = a * p[0] + b * p[1], g = gcd(gcd(a, b), c) || 1, s = a < 0 || (a === 0 && b < 0) ? -1 : 1; return [a, b, c].map((x) => (s * x) / g + 0).join(','); };
/** gleiche Gerade? P, Q in Kästchen, a, b in halben Kästchen */
X.gleicheGerade = (s, h) => X.geradeKey(s[0].map((x) => 2 * x), s[1].map((x) => 2 * x)) === X.geradeKey(h[0], h[1]);
const len2 = (a, b) => dot(minus(a, b), minus(a, b));
const drin = (p, P) => { let r = false; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) r = !r; }); return r; };
/** rechte Innenwinkel: Pythagoras, dazu ein Punkt dicht an der Ecke in Richtung der Winkelhalbierenden im Inneren */
X.rechte = (P) => P.map((p, i) => {
  const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
  if (len2(a, p) + len2(b, p) !== len2(a, b)) return -1;
  const u = minus(a, p), v = minus(b, p), lu = Math.hypot(...u), lv = Math.hypot(...v), q = p.map((x, j) => x + 0.01 * (u[j] / lu + v[j] / lv));
  return drin(q, P) ? i : -1;
}).filter((i) => i >= 0);
/** Winkel in Grad (nur zum Prüfen, ob er mit bloßem Auge zu entscheiden ist) */
X.grad = (P, i) => { const p = P[i], u = minus(P[(i + P.length - 1) % P.length], p), v = minus(P[(i + 1) % P.length], p); return (Math.acos(dot(u, v) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI; };
/** Flächeninhalt nach Pick: innere Gitterpunkte + Randpunkte / 2 − 1 */
X.flaeche = function (P) {
  const n = P.length, rand = sum(P.map((p, i) => gcd(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1])));
  const auf = (q) => P.some((a, i) => { const b = P[(i + 1) % n]; return (b[0] - a[0]) * (q[1] - a[1]) === (b[1] - a[1]) * (q[0] - a[0]) && dot(minus(q, a), minus(q, b)) <= 0; });
  let innen = 0;
  for (let x = Math.min(...P.map((p) => p[0])); x <= Math.max(...P.map((p) => p[0])); x++) for (let y = Math.min(...P.map((p) => p[1])); y <= Math.max(...P.map((p) => p[1])); y++) if (!auf([x, y]) && drin([x + 1e-7, y + 1e-7], P)) innen++;
  return innen + rand / 2 - 1;
};
/** ganze und halbe Kästchen einer Figur mit Seiten auf Gitterlinien und Kästchendiagonalen: vier Proben je Kästchen */
X.halbe = function (P) {
  let ganz = 0, halb = 0, sonst = 0;
  for (let x = 0; x < 7; x++) for (let y = 0; y < 7; y++) { const n = [[0.5, 0.2], [0.5, 0.8], [0.2, 0.5], [0.8, 0.5]].filter(([a, b]) => drin([x + a + 1e-6, y + b + 2e-6], P)).length; if (n === 4) ganz++; else if (n === 2) halb++; else if (n) sonst++; }
  return { ganz, halb, sonst };
};
/** Umfang: vier Seiten je Kästchen, je Berührung fallen zwei weg */
X.umfang = (c) => 4 * c.length - 2 * sum(c.map((p, i) => c.slice(i + 1).filter((q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1).length));
X.verbunden = (c) => { const da = [c[0]]; for (let i = 0; i < da.length; i++) c.forEach((p) => { if (!da.includes(p) && Math.abs(p[0] - da[i][0]) + Math.abs(p[1] - da[i][1]) === 1) da.push(p); }); return da.length === c.length; };
/** Kästchenfigur: Achsen über die Mitte des umschließenden Rechtecks */
X.zellSymmetrisch = function (c) {
  const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = new Set(c.map(k2)), quad = x1 - x0 === y1 - y0;
  return [([x, y]) => [x0 + x1 - x, y], ([x, y]) => [x, y0 + y1 - y], quad && (([x, y]) => [x0 + y - y0, y0 + x - x0]), quad && (([x, y]) => [x1 - (y - y0), y1 - (x - x0)])].filter(Boolean).filter((f) => c.every((p) => s.has(k2(f(p))))).length;
};
/** deckungsgleich: gleiche Menge aller Abstände und danach Probe aller 8 Lagen */
X.kongruent = function (a, b) {
  if (a.length !== b.length) return false;
  const lage = (c) => { const x = Math.min(...c.map((p) => p[0])), y = Math.min(...c.map((p) => p[1])); return c.map((p) => k2([p[0] - x, p[1] - y])).sort().join(' '); };
  return [1, -1].some((s) => { let c = a.map(([x, y]) => [x * s, y]); return [0, 1, 2, 3].some(() => { c = c.map(([x, y]) => [0 - y, x]); return lage(c) === lage(b); }); });
};
/** Gerade Strecken → kleinste Stücke, über alle Gitterpunkte auf der Strecke */
X.stuecke = function (l) {
  const s = new Set();
  l.forEach(([a, b]) => {
    const auf = [];
    for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) if ((x - a[0]) * (b[1] - a[1]) === (y - a[1]) * (b[0] - a[0])) auf.push([x, y]);
    auf.sort((p, q) => len2(p, a) - len2(q, a));
    auf.slice(1).forEach((q, i) => s.add([k2(auf[i]), k2(q)].sort().join('-')));
  });
  return s;
};
const punkte = (k) => k.split('-').map((s) => s.split(',').map(Number));
/** Menge von Stücken → Ecken eines einfachen Vielecks oder null (Stücke aneinanderhängen, dann alle Paare auf Schnitt prüfen) */
X.ring = function (s) {
  const l = Array.from(s).map(punkte);
  if (l.length < 3) return null;
  const P = l[0].slice(), rest = l.slice(1);
  while (rest.length) { const e = P[P.length - 1], w = rest.filter((x) => x.some((p) => k2(p) === k2(e))); if (w.length !== 1) return null; rest.splice(rest.indexOf(w[0]), 1); P.push(k2(w[0][0]) === k2(e) ? w[0][1] : w[0][0]); }
  if (k2(P[0]) !== k2(P[P.length - 1])) return null;
  P.pop();
  if (new Set(P.map(k2)).size !== P.length) return null;
  const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  if (l.some(([a, b], i) => l.slice(i + 1).some(([c, d]) => o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0))) return null;
  return ohneZwischen(P);
};
const paralleleSeiten = (P) => [0, 1].filter((i) => { const u = minus(P[i + 1], P[i]), v = minus(P[(i + 3) % 4], P[i + 2]); return u[0] * v[1] === u[1] * v[0]; }).length;
X.paare = paralleleSeiten;

/* ---------------- Körper: wirklich aufgebaut ---------------- */
/** Flächen als Listen von Eckennummern; Kanten sind Nachbarn in einer Fläche */
X.prisma = (n) => { const r = Array.from({ length: n }, (_, i) => i); return [r, r.map((i) => i + n)].concat(r.map((i) => [i, (i + 1) % n, ((i + 1) % n) + n, i + n])); };
X.pyramide = (n) => { const r = Array.from({ length: n }, (_, i) => i); return [r].concat(r.map((i) => [i, (i + 1) % n, n])); };
/** k Ecken (mit je drei Kanten) abschneiden */
X.schneide = function (F, k) {
  let G = F.map((f) => f.map(String));
  for (let i = 0; i < k; i++) {
    const e = String(i), neu = [];
    G = G.map((f) => { const j = f.indexOf(e); if (j < 0) return f; const a = f[(j + f.length - 1) % f.length], b = f[(j + 1) % f.length]; neu.push(e + ':' + a, e + ':' + b); return f.slice(0, j).concat([e + ':' + a, e + ':' + b], f.slice(j + 1)); });
    // die neuen Ecken heißen nach der Kante, auf der sie liegen; Nachbarn wurden beim Schneiden vielleicht schon umbenannt
    G.push(Array.from(new Set(neu)));
  }
  return G;
};
X.zaehle = (F) => { const e = new Set(), k = new Set(); F.forEach((f) => f.forEach((x, i) => { e.add(String(x)); k.add([String(x), String(f[(i + 1) % f.length])].sort().join('|')); })); return { ecken: e.size, kanten: k.size, flaechen: F.length }; };

/* ---------------- Zeichnungen zurücklesen ---------------- */
const U = 40;
const attr = (s, n) => { const m = new RegExp(' ' + n + '="([^"]*)"').exec(s); return m ? m[1] : null; };
const tags = (svg, name) => svg.match(new RegExp('<' + name + '[^>]*>', 'g')) || [];
X.felder = (svg) => tags(svg, 'rect').filter((r) => /geo-feld/.test(r)).map((r) => [Number(attr(r, 'x')) / U, Number(attr(r, 'y')) / U]);
X.vielecke = (svg) => tags(svg, 'polygon').filter((r) => /class="geo-(vorgabe|bild)"/.test(r)).map((r) => attr(r, 'points').split(' ').map((p) => p.split(',').map((x) => Number(x) / U)));
X.linien = (svg, cls) => tags(svg, 'line').filter((r) => new RegExp('class="' + cls + '"').test(r)).map((r) => [[attr(r, 'x1'), attr(r, 'y1')], [attr(r, 'x2'), attr(r, 'y2')]].map((p) => p.map(Number)));
X.texte = (svg, cls) => (svg.match(/<text[^>]*>[^<]*/g) || []).filter((t) => !cls || t.includes(`class="${cls}"`)).map((t) => ({ x: Number(attr(t, 'x')), y: Number(attr(t, 'y')), s: t.replace(/<[^>]*>/, '') }));
/** Beschriftung je Feld */
X.feldTexte = (svg) => { const t = X.texte(svg, 'geo-text'); return X.felder(svg).map(([x, y]) => { const m = t.find((q) => Math.abs(q.x - (x + 0.5) * U) < 2 && q.y > y * U && q.y < (y + 1) * U); return m ? m.s : ''; }); };
/** Größe des gezeichneten Gitters in Kästchen */
X.linienEnde = (svg) => { const l = tags(/<g class="geo-raster".*?<\/g>/.exec(svg)[0], 'line'); return ['x2', 'y2'].map((n) => Math.max(...l.map((r) => Number(attr(r, n)))) / U); };
const zurStrecke = (p, a, b) => { const d = minus(b, a), t = Math.max(0, Math.min(1, dot(minus(p, a), d) / (dot(d, d) || 1))); return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t); };
/** Namen von Ecken, Punkten und Geraden, die in der Figur, zu nah an einer gezeichneten Linie oder an einem anderen Namen stehen */
X.namenFrei = function (svg) {
  const l = X.texte(svg, 'geo-text').filter((t) => /^[A-Hg-hP]$/.test(t.s)), kanten = X.vielecke(svg).flatMap((P) => P.map((p, i) => [p, P[(i + 1) % P.length]].map((q) => q.map((x) => x * U)))).concat(X.linien(svg, 'geo-gerade'));
  if (/geo-feld/.test(svg)) return [];
  const innen = X.vielecke(svg).map((P) => P.map((q) => q.map((x) => x * U)));
  return l.filter((t, i) => innen.some((P) => drin([t.x, t.y - 7], P)) || kanten.some(([a, b]) => zurStrecke([t.x, t.y - 7], a, b) < 11) || l.some((o, j) => j > i && Math.hypot(o.x - t.x, o.y - t.y) < 18)).map((t) => t.s);
};
/** Beschriftungen, die über den Rand der Zeichnung ragen (Breite und Höhe der Buchstaben geschätzt) */
X.abgeschnitten = function (svg) {
  const [x0, y0, b, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number);
  return (svg.match(/<text[^>]*>[^<]*/g) || []).filter((r) => !/rotate|matrix/.test(r)).filter((r) => { const x = Number(attr(r, 'x')), y = Number(attr(r, 'y')), g = Number(attr(r, 'font-size')), s = r.replace(/<[^>]*>/, ''), w = s.length * g * 0.3; return !(x === 0 && /geo-zahl/.test(r)) && (x - w < x0 || x + w > x0 + b || y - g * 0.75 < y0 || y + (/[gpqyj]/.test(s) ? g * 0.22 : 0) > y0 + h); }).map((r) => r.replace(/<[^>]*>/, ''));
};
/** Ecke, neben der ein Name steht */
X.eckenNamen = (svg, P) => { const t = X.texte(svg, 'geo-text').filter((q) => /^[A-H]$/.test(q.s)); const o = {}; t.forEach((q) => { const d = P.map((p) => Math.hypot(p[0] * U - q.x, p[1] * U + 7 - q.y)); o[q.s] = d.indexOf(Math.min(...d)); }); return o; };
/** Schrägbild → Höhen (aus den gezeichneten Flächen) und Prüfung des Bilds gegen die Strahlen; wirft bei Abweichung */
X.bau = function (svg) {
  const l = tags(svg, 'polygon').map((p) => ({ art: (/class="geo-(oben|vorn|rechts|boden)"/.exec(p) || [])[1], w: attr(p, 'data-w'), P: attr(p, 'points').split(' ').map((q) => q.split(',').map(Number)) })).filter((p) => p.art);
  const X0 = 0.866 * U, W = Math.round(Math.max(...l.filter((p) => p.art === 'boden').flatMap((p) => p.P.map((q) => q[0] / X0 + q[1] / 20))) / 2), T = Math.round(Math.max(...l.filter((p) => p.art === 'boden').flatMap((p) => p.P.map((q) => q[0] / X0 - q[1] / 20))) / 2);
  const H = Array.from({ length: T }, () => new Array(W).fill(0));
  l.filter((p) => p.art === 'oben').forEach((p) => { const [x, y, z] = p.w.split(',').map(Number); H[T - 1 - y][x] = Math.max(H[T - 1 - y][x], z + 1); });
  // gemalt wird in der Reihenfolge der Zeichnung: Welche Fläche liegt an jeder Dreiecksmitte zuoberst?
  const soll = X.strahlen(H);
  soll.forEach((was, ort) => {
    const [a, b] = ort.split(',').map(Number), p = [(a / 3) * X0, (-b / 3) * 20];
    let oben = null;
    l.forEach((f) => { if (drin(p, f.P)) oben = f; });
    const ist = oben ? (oben.art === 'boden' ? 'boden' : oben.w + oben.art) : 'nichts';
    if (ist !== was) throw new Error(`Schrägbild ${H.map((z) => z.join('')).join('/')}: bei ${ort} ist ${ist} gemalt, zu sehen wäre ${was}`);
  });
  return H;
};
X.saeulen = (svg) => { const o = {}; tags(svg, 'rect').filter((r) => /geo-saeule/.test(r)).forEach((r) => { const x = Number(attr(r, 'x')) / U; o[x] = (o[x] || 0) + 1; }); const n = Number(X.linien(svg, 'geo-boden')[0][1][0] - 6) / U; return Array.from({ length: n }, (_, x) => o[x] || 0); };
X.plan = function (svg) { const z = X.texte(svg, 'geo-zahl'), H = []; z.forEach((t) => { const x = Math.floor(t.x / U), y = Math.floor(t.y / U); (H[y] = H[y] || [])[x] = Number(t.s); }); const w = X.texte(svg, 'geo-titel'); if (w[0].s !== 'hinten' || w[0].y > 0 || w[1].s !== 'vorn') throw new Error('Bauplan falsch beschriftet'); return H; };
/** Seiten eines gezeichneten Würfels: Zahl oder Zeichen */
X.wuerfel = (svg) => { const o = {}; ['oben', 'vorn', 'rechts'].forEach((s) => { const g = new RegExp(`<g data-seite="${s}">(.*?)</g></g>`).exec(svg + '</g>'); const z = /data-zeichen="(\w+)"/.exec(g[1]), t = />(\d)</.exec(g[1]); o[s] = z ? z[1] : Number(t[1]); }); return o; };
X.netzRechtecke = (svg, u) => tags(svg, 'rect').map((r) => ['x', 'y', 'width', 'height'].map((n) => Math.round(Number(attr(r, n)) / u)));
/** Passt das Netz aus Rechtecken zum Quader a × b × c? */
X.quadernetz = function (r, m) {
  const mass = (l) => l.map((q) => q.slice().sort().join('x')).sort().join(' '), [a, b, c] = m;
  if (r.length !== 6 || mass(r.map((q) => [q[2], q[3]])) !== mass([[a, b], [a, b], [a, c], [a, c], [b, c], [b, c]])) return false;
  // Nachbarn müssen sich mit einer ganzen, gleich langen Kante berühren; daraus entsteht das Netz aus Kästchen
  const ort = [[0, 0]], q = [0], im = (i, j, k) => Math.min(r[i][k] + r[i][k + 2], r[j][k] + r[j][k + 2]) - Math.max(r[i][k], r[j][k]);
  while (q.length) {
    const i = q.shift();
    for (let j = 0; j < 6; j++) {
      if (j === i) continue;
      const dx = im(i, j, 0), dy = im(i, j, 1);
      if (dx > 0 && dy > 0) return false; // Überlappung
      if (!((dx === 0 && dy > 0) || (dy === 0 && dx > 0))) continue;
      if (dx === 0 ? r[i][1] !== r[j][1] || r[i][3] !== r[j][3] : r[i][0] !== r[j][0] || r[i][2] !== r[j][2]) { if (!ort[j]) return false; continue; }
      if (ort[j]) continue;
      ort[j] = dx === 0 ? [ort[i][0] + Math.sign(r[j][0] - r[i][0]), ort[i][1]] : [ort[i][0], ort[i][1] + Math.sign(r[j][1] - r[i][1])];
      q.push(j);
    }
  }
  if (ort.length !== 6 || !X.istNetz(ort)) return false;
  return ort.every((_, i) => { const j = X.gegen(ort, i); return [r[i][2], r[i][3]].sort().join() === [r[j][2], r[j][3]].sort().join(); });
};

/* ======================= Löser ======================= */
const zahlen = (s) => (String(s).match(/\d+/g) || []).map(Number);
const wahl = (t, f) => t.options.filter((o) => f(o)).map((o) => String(o.v));
const EFK = { Ecken: 'ecken', Kanten: 'kanten', Flächen: 'flaechen' };
const BODY = (s) => (/Würfel/.test(s) ? X.prisma(4) : /Quader/.test(s) ? X.prisma(4) : /Pyramide/.test(s) ? X.pyramide(/Dreieck/.test(s) ? 3 : /Fünfeck/.test(s) ? 5 : /Sechseck/.test(s) ? 6 : 4) : /Prisma/.test(s) ? X.prisma(/Fünfeck/.test(s) ? 5 : /Sechseck/.test(s) ? 6 : 3) : null);
/** Eigenschaften der sieben Körper: Kreise, Dreiecke, Rechtecke, Quadrate, gebogene Flächen, Spitze, Ecken, Kanten */
const E7 = {
  Zylinder: { kreis: 2, bogen: 1 }, Kegel: { kreis: 1, bogen: 1, spitze: 1 }, Kugel: { bogen: 1, kugel: 1 }, Würfel: { quadrat: 6, rechteck: 6, gleich: 1, e: 8, k: 12, f: 6 }, Quader: { rechteck: 6, e: 8, k: 12, f: 6 },
  'Pyramide mit Quadrat': { quadrat: 1, rechteck: 1, dreieck: 4, spitze: 1, e: 5, k: 8, f: 5 }, 'Prisma mit Dreieck': { dreieck: 2, rechteck: 3, e: 6, k: 9, f: 5 },
};
const SATZ = {
  'Ich habe eine Spitze.': (b) => b.spitze, 'Ich kann rollen.': (b) => b.bogen, 'Ich habe nur ebene Flächen.': (b) => !b.bogen, 'Ich habe genau zwei Kreise als Flächen.': (b) => b.kreis === 2, 'Genau zwei davon sind Dreiecke.': (b) => b.dreieck === 2, 'Ich habe 12 Kanten.': (b) => b.k === 12,
  'Alle meine Kanten sind gleich lang.': (b) => b.gleich, 'Ich habe 8 Ecken.': (b) => b.e === 8, 'Meine Kanten sind nicht alle gleich lang.': (b) => !b.gleich, 'Ich kann in jede Richtung rollen.': (b) => b.kugel, 'Ich habe keine einzige Kante.': (b) => b.kugel, 'Ich habe 5 Flächen.': (b) => b.f === 5, 'Vier davon sind Dreiecke.': (b) => b.dreieck === 4,
  'Drei davon sind Rechtecke.': (b) => b.rechteck === 3, 'Ich habe eine gebogene Fläche.': (b) => b.bogen, 'Genau eine meiner Flächen ist ein Kreis.': (b) => b.kreis === 1, 'Ich habe gleich viele Ecken und Flächen.': (b) => b.e && b.e === b.f, 'Unten bin ich viereckig.': (b) => b.quadrat || b.rechteck, 'Ich habe 9 Kanten.': (b) => b.k === 9, 'Zwei meiner Flächen sind Dreiecke.': (b) => b.dreieck === 2,
  'Ich habe 6 Flächen.': (b) => b.f === 6, 'Sie sind alle Quadrate.': (b) => b.quadrat === 6, 'Ich habe zwei ebene Flächen.': (b) => b.kreis === 2,
};
/** Rätsel: Die Rückmeldung nennt den ersten Satz, der nicht passt; mindestens ein Körper scheitert erst am zweiten, wenn es einen gibt */
X.raetselGrund = (t) => {
  const s = t.q.replace(' Welcher Körper bin ich?', '').match(/[^.]+\./g).map((x) => x.trim()), zu = Object.keys(E7).filter((n) => SATZ[s[0]](E7[n])), falsch = t.options.filter((o) => o.why);
  return falsch.length === 3 && falsch.every((o) => o.why.endsWith(': ' + s.find((x) => !SATZ[x](E7[o.v])))) && falsch.filter((o) => zu.includes(o.v)).length === Math.min(3, zu.length - 1);
};
const EIGEN = { 'Welche Körper können rollen?': (b) => b.bogen, 'Welche Körper haben nur ebene Flächen?': (b) => !b.bogen, 'Welche Körper haben eine Spitze?': (b) => b.spitze, 'Welche Körper haben mindestens einen Kreis als Fläche?': (b) => b.kreis, 'Welche Körper haben mindestens ein Dreieck als Fläche?': (b) => b.dreieck };
/** Wahrheitswerte der Sätze, von Hand festgelegt */
X.WAHR = ['Jedes Quadrat ist auch ein Rechteck.', 'Ein Rechteck hat immer vier rechte Winkel.', 'In jedem Rechteck sind gegenüberliegende Seiten parallel.', 'Ein Viereck kann genau einen rechten Winkel haben.', 'Ein Dreieck hat höchstens einen rechten Winkel.', 'Benachbarte Seiten eines Quadrats sind senkrecht zueinander.', 'Zwei parallele Geraden haben überall den gleichen Abstand.',
  'Jeder Würfel ist auch ein Quader.', 'Ein Würfel hat genauso viele Kanten wie ein Quader.', 'Beim Würfel sind alle Kanten gleich lang.', 'Eine Pyramide mit quadratischer Grundfläche hat so viele Ecken wie Flächen.', 'Gegenüberliegende Flächen eines Quaders sind gleich groß.', 'An jeder Ecke eines Quaders treffen sich drei Kanten.'];
X.UNWAHR = ['Jedes Rechteck ist auch ein Quadrat.', 'Ein Rechteck kann genau zwei rechte Winkel haben.', 'Zwei parallele Geraden schneiden sich in genau einem Punkt.', 'Ein Dreieck kann zwei rechte Winkel haben.', 'Zwei Geraden sind immer entweder parallel oder senkrecht.', 'Jedes Viereck mit zwei rechten Winkeln ist ein Rechteck.', 'Ein Viereck mit vier gleich langen Seiten hat immer vier rechte Winkel.', 'Ein Viereck kann genau drei rechte Winkel haben.', 'Senkrechte Geraden treffen sich nie.', 'Parallele Geraden müssen waagerecht sein.',
  'Jeder Quader ist auch ein Würfel.', 'Ein Quader hat mehr Kanten als ein Würfel.', 'Beim Quader sind immer alle Kanten gleich lang.', 'Ein Würfel hat mehr Ecken als ein Quader.', 'Eine Pyramide mit quadratischer Grundfläche hat mehr Kanten als ein Würfel.', 'An jeder Ecke eines Würfels treffen sich vier Kanten.', 'Jede Fläche eines Quaders ist ein Quadrat.', 'Bei einer Pyramide mit quadratischer Grundfläche sind alle Flächen Dreiecke.', 'Ein Quader hat vier Flächen.'];
const satzWahr = (s) => { if (X.WAHR.includes(s)) return true; if (X.UNWAHR.includes(s)) return false; throw new Error('Satz unbekannt: ' + s); };
const DINGE = { Zylinder: /Konservendose|Litfaßsäule|Stumpenkerze|Eishockeypuck/, Kegel: /Partyhut|runden Turms|Sandhaufen/, Kugel: /Murmel|Fußball|Orange|Seifenblase/, Quader: /Schuhkarton|Ziegelstein|Streichholzschachtel|Kleiderschrank|Buch/, Würfel: /lauter quadratischen Seiten|gleich langen Kanten/, 'Pyramide mit Quadrat': /Pavillons|viereckigen Turms|quadratischem Boden/, 'Prisma mit Dreieck': /dreieckigem Eingang|Satteldach|dreieckigen Enden/ };
const dingArt = (s) => { const l = Object.keys(DINGE).filter((k) => DINGE[k].test(s)); if (l.length !== 1) throw new Error('Gegenstand unklar: ' + s); return l[0]; };
const richt = ([a, b]) => { const d = minus(b, a); return d; };
const istParallel = (g, h) => { const u = richt(g), v = richt(h); return Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-3 * Math.hypot(...u) * Math.hypot(...v); };
const istSenkrecht = (g, h) => { const u = richt(g), v = richt(h); return Math.abs(dot(u, v)) < 1e-3 * Math.hypot(...u) * Math.hypot(...v); };
const massstab = (q) => { const m = Array.from(q.matchAll(/(\d+):(\d+)/g)); return m.map((x) => [Number(x[1]), Number(x[2])]); };
const nurZellen = (s) => s.split('/').flatMap((z, y) => Array.from(z).map((c, x) => (Number(c) || c === '#' ? [x, y] : null)).filter(Boolean));
const VIERECKFRAGE = [[/zweimal zwei Seiten parallel/, (P) => paralleleSeiten(P) === 2], [/genau ein Paar Seiten parallel/, (P) => paralleleSeiten(P) === 1], [/alle vier Seiten gleich lang/, (P) => new Set(P.map((p, i) => len2(p, P[(i + 1) % 4]))).size === 1], [/vier rechte Winkel/, (P) => X.rechte(P).length === 4], [/mindestens eine Symmetrieachse/, (P) => X.achsen(P).length > 0]];
const poly = (svg) => X.vielecke(svg)[0];

X.loese = function (t) {
  const q = t.q, k = t.k, z = zahlen(q);
  /* ---- eigene Typen: Urteil über eine Eingabe ---- */
  if (t.type === 'geo-zellen') {
    const fest = t.fest ? nurZellen(t.fest) : [];
    const an = (c) => c.length === 1 && fest.some((p) => Math.abs(p[0] - c[0][0]) + Math.abs(p[1] - c[0][1]) === 1);
    if (/Würfelnetz/.test(q)) return (g) => { const c = nurZellen(g); return an(c) && X.istNetz(fest.concat(c)); };
    if (/^Spiegle die Figur/.test(q)) {
      const a = t.achse.art === 's' ? [[t.achse.c, 0], [t.achse.c, 1]] : [[0, t.achse.c], [1, t.achse.c]], soll = fest.map((p) => X.spiegel([p[0] + 0.5, p[1] + 0.5], a[0], a[1]).map((x) => x - 0.5)).map(k2).sort().join(' ');
      return (g) => nurZellen(g).map(k2).sort().join(' ') === soll;
    }
    if (/achsensymmetrisch wird/.test(q)) return (g) => { const c = nurZellen(g); return an(c) && X.zellSymmetrisch(fest.concat(c)) > 0; };
    if (/^Setze ein Kästchen an die Figur\. Der Umfang/.test(q)) { const um = /gleich/.test(q) ? 0 : -z[0]; return (g) => { const c = nurZellen(g); return an(c) && X.umfang(fest.concat(c)) - X.umfang(fest) === um; }; }
    if (/^Zeichne ein Rechteck/.test(q) || /^Lege eine/.test(q)) {
      const n = z[/^Zeichne.*Umfang/.test(q) ? 1 : 0], u = /^Zeichne.*Umfang/.test(q) ? z[0] : /^Lege/.test(q) ? z[1] : null;
      return (g) => { const c = nurZellen(g), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]); return c.length === n && X.verbunden(c) && (u === null || X.umfang(c) === u) && (/^Lege/.test(q) || (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1) === n); };
    }
    if (/^Tippe den Bauplan ein/.test(q)) { const H = X.bau(t.pic).map((r) => r.join('')).join('/'); return (g) => g === H; }
    if (/^Zeichne die Ansicht/.test(q)) { const H = /nur den Bauplan/.test(q) ? X.plan(t.pic) : X.bau(t.pic), von = /Ansicht von (vorn|rechts|links|hinten)/.exec(q)[1], quer = /rechts|links/.test(von), l = quer ? X.vonRechts(H) : X.vonVorn(H), s = (/links|hinten/.test(von) ? Array.from(l).reverse() : l).join(''); return (g) => g === s; }
    if (/beiden Ansichten/.test(q)) {
      const teil = (n) => X.saeulen(t.pic.split('<g class="geo-von-')[n].replace(/^[^>]*>/, '')), v = teil(1).join(''), r = teil(2).join('');
      return (g) => { const H = g.split('/').map((s) => Array.from(s).map(Number)); return X.vonVorn(H).join('') === v && X.vonRechts(H).join('') === r && (!/so wenige/.test(q) || sum(H.flat()) === X.wenigste(v, r)); };
    }
    throw new Error('geo-zellen unbekannt: ' + q);
  }
  if (t.type === 'geo-punkte') {
    const vor = X.stuecke(t.vorgabe || []), gleich = (a, b) => a.size === b.size && Array.from(a).every((x) => b.has(x));
    const achse = (a) => ({ s: [[a.c, 0], [a.c, 1]], w: [[0, a.c], [1, a.c]], d: [[0, a.c], [1, a.c + 1]], e: [[a.c, 0], [a.c - 1, 1]] })[a.art];
    if (/^Zeichne alle Symmetrieachsen/.test(q)) { const l = X.achsen(X.ring(vor)); return (g) => l.every((a) => g.some((s) => X.gleicheGerade(s, a))) && g.every((s) => l.some((a) => X.gleicheGerade(s, a))); }
    if (t.achsen) {
      // jede Spiegelung mitnehmen, bis nichts Neues mehr dazukommt
      let l = t.vorgabe.slice(), n = -1;
      while (X.stuecke(l).size !== n) { n = X.stuecke(l).size; t.achsen.forEach((a) => { const [p, r] = achse(a); l = l.concat(l.map((s) => s.map((x) => X.spiegel(x, p, r)))); }); }
      const ziel = X.stuecke(l), aufAchse = (s) => t.achsen.some((a) => punkte(s).every((x) => k2(X.spiegel(x, ...achse(a))) === k2(x)));
      return (g) => { const ist = X.stuecke((t.vorgabe || []).concat(g)); return Array.from(ziel).every((s) => ist.has(s)) && Array.from(ist).every((s) => ziel.has(s) || aufAchse(s)); };
    }
    if (/durch den Punkt P/.test(q)) {
      const g0 = [t.geraden[0].p, t.geraden[0].q], P = t.punkte[0].p, test = /Parallele zu/.test(q) ? istParallel : istSenkrecht;
      return (g) => g.length > 0 && g.every((s) => test(s, g0) && (P[0] - s[0][0]) * (s[1][1] - s[0][1]) === (P[1] - s[0][1]) * (s[1][0] - s[0][0]));
    }
    if (/zu einem Rechteck/.test(q)) return (g) => { const P = X.ring(X.stuecke((t.vorgabe || []).concat(g))); return !!P && P.length === 4 && X.rechte(P).length === 4 && Array.from(vor).every((s) => X.stuecke(P.map((p, i) => [p, P[(i + 1) % 4]])).has(s)) && t.punkte.every((x) => P.some((p) => k2(p) === k2(x.p))); };
    if (/^Zeichne ein (Drei|Vier)eck/.test(q)) {
      const n = /Dreieck/.test(q) ? 3 : 4, wie = /(einer|zwei) Symmetrie/.exec(q), re = /(einem|zwei) rechten/.exec(q), pa = /genau einem Paar/.test(q);
      return (g) => { const P = X.ring(X.stuecke((t.vorgabe || []).concat(g))); if (!P || P.length !== n) return false; if (wie) return X.achsen(P).length === (wie[1] === 'zwei' ? 2 : 1); if (re) return X.rechte(P).length === (re[1] === 'zwei' ? 2 : 1); if (pa) return paralleleSeiten(P) === 1; throw new Error('unklar: ' + q); };
    }
    if (/im Maßstab/.test(q)) {
      const m = massstab(q), P = poly(t.pic), f = /zum Original/.test(q) ? [m[1][0], m[0][0]] : m[0], i = 0;
      const start = tags(t.pic, 'circle').filter((c) => /geo-punkt/.test(c)).map((c) => [Number(attr(c, 'cx')) / U, Number(attr(c, 'cy')) / U])[0];
      if (k2(start) !== k2(P[i])) throw new Error('Startpunkt der Vorlage');
      const Q = P.map((p) => p.map((x, j) => t.start[j] + ((x - start[j]) * f[0]) / f[1]));
      if (Q.some((p) => p.some((x) => !Number.isInteger(x) || x < 0 || x > 6))) throw new Error('Bild passt nicht ins Gitter');
      const ziel = X.stuecke(Q.map((p, j) => [p, Q[(j + 1) % Q.length]]));
      return (g) => gleich(X.stuecke(g), ziel);
    }
    throw new Error('geo-punkte unbekannt: ' + q);
  }
  switch (k) {
    /* ---- Netze ---- */
    case 'netz-finden-1': case 'netz-finden-2': case 'netz-finden-4': return wahl(t, (o) => X.istNetz(X.felder(o.svg)));
    case 'kein-netz': return wahl(t, (o) => !X.istNetz(X.felder(o.svg)));
    case 'deckungsgleich': return wahl(t, (o) => X.kongruent(X.felder(o.svg), X.felder(t.pic)));
    case 'gegen-reihe': case 'gegen-ecke': case 'gegen-wahl': { const s = t.svg || t.pic, c = X.felder(s), n = X.feldTexte(s), i = n.indexOf(/die ([A-F]) gegen|Fläche liegt ([A-F]) gegen/.exec(q).slice(1).find(Boolean)), j = X.gegen(c, i); return t.type === 'tap' ? ['f' + j] : [n[j]]; }
    case 'kante': {
      const c = X.felder(t.svg), [a, b] = X.linien(t.svg, 'geo-rot')[0].map((p) => p.map((x) => x / U)), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = [];
      c.forEach((p, i) => [['N', 0.5, 0], ['S', 0.5, 1], ['W', 0, 0.5], ['O', 1, 0.5]].forEach(([r, x, y]) => { if (p[0] + x === m[0] && p[1] + y === m[1]) l.push([i, r]); }));
      return l.length === 1 ? ['f' + X.kante(c, l[0][0], l[0][1])] : [];
    }
    case 'kippen-2': case 'kippen-3': case 'kippen-lang': { const w = X.wuerfel(t.pic), l = q.split('.')[1].match(/nach (rechts|links|vorn|hinten)/g).map((x) => x.slice(5)), e = X.kippe({ o: w.oben, v: w.vorn, r: w.rechts }, l); return [e[/jetzt unten/.test(q) ? 'unten' : 'oben']]; }
    case 'augen-netz': { const c = X.felder(t.pic), n = X.feldTexte(t.pic), i = n.indexOf('?'), g = n[X.gegen(c, i)]; if (n.filter((x) => /\d/.test(x)).length !== 3) return []; return [String(7 - Number(g))]; }
    case 'wuerfelbild': { const c = X.felder(t.pic), n = Array.from(t.pic.matchAll(/data-zeichen="(\w+)"/g)).map((m) => m[1]); return wahl(t, (o) => { const w = X.wuerfel(o.svg); return X.zuSehen(c, [w.oben, w.vorn, w.rechts].map((s) => n.indexOf(s))); }); }
    /* ---- Bauten ---- */
    case 'zaehlen-1': case 'zaehlen-2': case 'zaehlen-6': return [sum(X.bau(t.pic).flat())];
    case 'plan-wahl': { const H = X.bau(t.pic).map((r) => r.join('')).join('/'); return wahl(t, (o) => X.plan(o.svg).map((r) => r.join('')).join('/') === H); }
    case 'ansicht-wahl': { const v = X.vonVorn(X.bau(t.pic)).join(''); return wahl(t, (o) => X.saeulen(o.svg).join('') === v); }
    case 'fehlende': { const H = X.bau(t.pic), m = z.slice(0, 3); if (m[0] !== H[0].length || m[1] !== H.length || m[2] !== Math.max(...H.flat())) return []; return [m[0] * m[1] * m[2] - sum(H.flat())]; }
    case 'versteckt': { const H = X.bau(t.pic); return [sum(H.flat()) - X.sichtbareWuerfel(H)]; }
    /* ---- Symmetrie ---- */
    case 'achse-wahl': return wahl(t, (o) => { const s = X.linien(o.svg, 'geo-achse')[0].map((p) => p.map((x) => Math.round((x / U) * 1000) / 1000)); return X.achsen(poly(o.svg)).some((a) => a.every((p) => Math.abs((s[1][0] - s[0][0]) * (p[1] / 2 - s[0][1]) - (s[1][1] - s[0][1]) * (p[0] / 2 - s[0][0])) < 0.05)); });
    case 'achsen-zaehlen-2': case 'achsen-zaehlen-3': case 'achsen-zaehlen-5': case 'rechteck-achsen': return [String(X.achsen(poly(t.pic)).length)];
    case 'kaestchen-weg': { const c = X.felder(t.svg); return c.map((_, i) => i).filter((i) => X.zellSymmetrisch(c.filter((_, j) => j !== i)) > 0).map((i) => 'f' + i); }
    /* ---- Maßstab ---- */
    case 'bild-wahl': { const d = (P) => [Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))], v = d(poly(t.pic)); return wahl(t, (o) => { const w = d(poly(o.svg)); return w[0] === 2 * v[0] && w[1] === 2 * v[1]; }); }
    case 'seite-laenge': return [z[0] * z[1] / z[2]];
    case 'laengen-beide': return [z[0], z[1]].map((x) => (x * z[2]) / z[3]);
    case 'massstab': { const [a, b] = X.vielecke(t.pic), w = (P) => Math.max(...P.map((p) => p[0])), h = (P) => Math.max(...P.map((p) => p[1])); return wahl(t, (o) => { const [m, n] = zahlen(o.v); return w(a) * m === w(b) * n && h(a) * m === h(b) * n; }); }
    case 'grundriss-real': return [(z[2] * z[1]) / 100];
    case 'grundriss-plan': return [(z[2] * 100) / z[1]];
    case 'kaestchen-zahl': return [z[0] * z[2] * z[1] * z[2]];
    case 'falsche-ecke': { const P = poly(t.pic), Q = poly(t.svg); return P.map((_, i) => i).filter((i) => Q[i][0] - Q[0][0] !== 2 * (P[i][0] - P[0][0]) || Q[i][1] - Q[0][1] !== 2 * (P[i][1] - P[0][1])).map((i) => 'e' + i); }
    case 'massstab-laengen': return wahl(t, (o) => zahlen(o.v)[1] * z[1] === z[0] * 100);
    /* ---- Winkel und Geraden ---- */
    case 'rechte-zaehlen': return [String(X.rechte(poly(t.pic)).length)];
    case 'welche-figur': { const n = /zwei/.test(q) ? 2 : 1; return wahl(t, (o) => X.rechte(poly(o.svg)).length === n); }
    case 'winkel-gitter': case 'winkel-alle': case 'winkel-schraeg': return X.rechte(poly(t.svg)).map((i) => 'e' + i);
    case 'parallel-gitter': case 'senkrecht-gitter': case 'parallel-schritte': return wahl(t, (o) => (/parallel zu g/.test(q) ? istParallel : istSenkrecht)(X.linien(o.svg, 'geo-vorgabe')[0], X.linien(o.svg, 'geo-gerade')[0]));
    case 'seiten-lage': { const P = poly(t.pic), n = X.eckenNamen(t.pic, P), [a, b] = /Seiten (\w\w) und (\w\w)/.exec(q).slice(1).map((s) => Array.from(s).map((c) => P[n[c]])); return [istParallel(a, b) ? 'parallel' : istSenkrecht(a, b) ? 'senkrecht' : 'weder parallel noch senkrecht']; }
    case 'vierecke-wahl': { const f = VIERECKFRAGE.find(([re]) => re.test(q))[1]; return wahl(t, (o) => f(poly(o.svg))); }
    case 'satz-vierecke': case 'satz-koerper': return wahl(t, (o) => satzWahr(o.text));
    /* ---- Fläche ---- */
    case 'flaeche-1': case 'flaeche-l': return [X.felder(t.pic).length];
    case 'umfang-rechteck': case 'umfang-l': case 'umfang-bucht': return [X.umfang(X.felder(t.pic))];
    case 'flaeche-umfang': return [X.felder(t.pic).length, X.umfang(X.felder(t.pic))];
    case 'halbe': case 'zerlegen': return [X.flaeche(poly(t.pic))];
    case 'umfang-vergleich': { const c = X.felder(t.pic); return wahl(t, (o) => { const d = X.felder(o.svg); return X.umfang(d) === X.umfang(c) && d.length < c.length; }); }
    case 'umfang-groesster': { const u = t.options.map((o) => X.umfang(X.felder(o.svg))); if (t.options.some((o) => X.felder(o.svg).length !== z[0])) return []; return t.options.filter((_, i) => u[i] === Math.max(...u)).map((o) => o.v); }
    case 'zaun': { let m = 0; for (let a = 1; a < z[0]; a++) for (let b = a; b < z[0]; b++) if (2 * a + 2 * b === z[0]) m = Math.max(m, a * b); return [m]; }
    case 'rand-grenze': { const l = []; for (let a = 1; a <= z[0]; a++) for (let b = a; b <= z[0]; b++) if (a * b === z[0]) l.push(2 * a + 2 * b); return [/mindestens/.test(q) ? Math.min(...l) : Math.max(...l)]; }
    /* ---- Körper ---- */
    case 'benennen': return [dingArt(q)];
    case 'alltag': { const s = /Form (?:eines|einer) (Zylinder|Kegel|Kugel|Quader|Würfel|Pyramide|Prisma)/.exec(q)[1], voll = Object.keys(DINGE).find((x) => x.startsWith(s)); return wahl(t, (o) => dingArt(o.text) === voll); }
    case 'teile-quader': case 'teile-pyramide': case 'teile-prisma': return [X.zaehle(BODY(q.replace(/^.*die Form/, '')))[EFK[/viele (\S+)/.exec(q)[1]]]];
    case 'eigenschaft': return wahl(t, (o) => EIGEN[q](E7[o.text]));
    case 'vergleich': { const [a, b] = q.split(' mehr als ').map((s) => X.zaehle(BODY(s))[EFK[/viele (\S+)/.exec(q)[1]]]); return [a - b]; }
    case 'steckbrief': { const s = Array.from(q.matchAll(/(\d+) (Ecken|Kanten|Flächen)/g)); return wahl(t, (o) => { const c = X.zaehle(BODY(o.text)); return s.every((m) => c[EFK[m[2]]] === Number(m[1])); }); }
    case 'raetsel': { const s = q.replace(' Welcher Körper bin ich?', '').match(/[^.]+\./g).map((x) => x.trim()); return Object.keys(E7).filter((n) => s.every((x) => SATZ[x](E7[n]))); }
    case 'draht-wuerfel': return [X.zaehle(X.prisma(4)).kanten * z[0]];
    case 'draht-rueck': return [z[0] / X.zaehle(X.prisma(4)).kanten];
    case 'draht-quader': { let s = 0; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const d = a ^ b; if (d === 1) s += z[0]; if (d === 2) s += z[1]; if (d === 4) s += z[2]; } return [s]; }
    case 'material': { const c = X.zaehle(BODY(/Körper: ([^.]+)\./.exec(q)[1])); return [c.kanten, c.ecken]; }
    case 'kante-parallel': case 'kante-senkrecht': case 'kante-fern': {
      const alle = tags(t.pic, 'line').map((l) => ({ rot: /geo-rot/.test(l), s: [[attr(l, 'x1'), attr(l, 'y1')], [attr(l, 'x2'), attr(l, 'y2')]].map((p) => p.map(Number)) })), r = alle.find((l) => l.rot), rest = alle.filter((l) => !l.rot);
      if (alle.length !== 12) return [];
      const ber = (l) => l.s.some((p) => r.s.some((x) => k2(p) === k2(x)));
      return [rest.filter((l) => (k === 'kante-parallel' ? istParallel(l.s, r.s) : k === 'kante-senkrecht' ? ber(l) : !ber(l))).length];
    }
    case 'kanten-paar': {
      const l = X.linien(t.pic, 'geo-rot');
      if (l.length !== 2) return [];
      const gemein = l[0].some((p) => l[1].some((x) => k2(p) === k2(x))), par = istParallel(l[0], l[1]);
      return wahl(t, (o) => (/^Sie sind parallel/.test(o.text) ? par : /stoßen aneinander/.test(o.text) ? gemein && !par : /nicht parallel/.test(o.text) ? !gemein && !par : false));
    }
    case 'fehlende-flaeche': { const m = z.slice(0, 3), s = (l) => l.slice().sort().join('x'), soll = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => s([m[i], m[j]])), da = Array.from(q.split('ausgeschnitten')[1].matchAll(/(\d+) cm × (\d+) cm/g)).map((x) => s([Number(x[1]), Number(x[2])])); return wahl(t, (o) => { const w = zahlen(o.v), neu = /zweimal/.test(o.v) ? [w, w] : w.length === 4 ? [w.slice(0, 2), w.slice(2)] : [w], l = da.concat(neu.map(s)); return l.length === 6 && soll.every((x) => l.filter((y) => y === x).length === 2); }); }
    case 'quadernetz': return wahl(t, (o) => X.quadernetz(X.netzRechtecke(o.svg, 26), z.slice(0, 3)));
    case 'rueckwaerts': {
      const F = /^Ein Prisma/.test(q) ? X.prisma : X.pyramide, was = EFK[/\d+ (\S+?)\./.exec(q)[1]], l = [];
      for (let n = 3; n < 40; n++) { const c = X.zaehle(F(n)); if (c[was] === z[0]) l.push(/Grundfläche/.test(q) ? n : c[EFK[/viele (\S+)/.exec(q)[1]]]); }
      return l;
    }
    case 'abgeschnitten': { const F = BODY(q), n = /alle (\d+)/.test(q) ? z[0] : ['eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben'].indexOf(/(?:wird|werden) (\S+) Ecke/.exec(q)[1]) + 1; return [X.zaehle(X.schneide(F, n))[EFK[/viele (\S+) hat der Körper/.exec(q)[1]]]]; }
    default: throw new Error('nicht nachgerechnet: ' + k);
  }
};
X.poly = poly;
module.exports = X;
