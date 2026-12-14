/* ==========================================================================
   Bruch-Bäckerei – Bilder und Schreibweise (Mathe 4). Reine Logik ohne Oberfläche: LT.k4.brsvg.

   Bilder sind SVG-ZEICHENKETTEN (kein DOM nötig): die Aufgaben-Erzeuger beschreiben ein Bild als kleine Angabe ("pic"), diese Datei zeichnet es,
   und der UNABHÄNGIGE Löser (brueche-tasks.js) liest die Antwort wieder AUS DER ZEICHENKETTE (Teile zählen, Winkel/Breiten messen).
   Die Tests (tests/lib/brueche-props.js) prüfen die Geometrie ebenfalls aus der Zeichenkette (nicht aus der Angabe).

   pic = { s: 'kreis' | 'streifen' | 'tafel' | 'menge',
           n: Zahl der Teile (kreis, streifen) | rows, cols: Gitter (tafel, menge; n = rows · cols),
           on: [Teilnummern, die gefärbt sind], lock: [Teilnummern, die gefärbt und gesperrt sind (zum Dazufärben)],
           w: optionale Gewichte (nur kreis/streifen): UNGLEICHE Teile – nur in der Aufgabenart „Gleich groß?“ }
   Teile sind GLEICH GROSS: Kuchen = exakte Kreissektoren (360°/n, Start oben, im Uhrzeigersinn), Streifen = gleich breite Rechtecke (Breite 240,
   jedes n der Bruchfamilie teilt 240), Tafel = Gitter gleicher Quadrate (Kantenlänge 40), Menge = Gitter gleicher Brötchen.
   Beschreibung der Schreibweise: Bruch im Text als {Zähler/Nenner}; auf dem Schirm wird er gestapelt gesetzt (Zähler, Bruchstrich, Nenner).

   line = { span: 1 | 2, n: Teile je Ganzes, arrow?: Teilstrich } – Bruchstrahl von 0 bis span, Teilstriche bei i/n.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = (LT.k4 = LT.k4 || {});
  const S = (K.brsvg = {});

  /* ---------------- Bruchnamen und Sprechweise ---------------- */
  /** Nenner → [Name des Stücks, Mehrzahl] */
  S.NAMES = { 2: ['die Hälfte', 'Hälften'], 3: ['ein Drittel', 'Drittel'], 4: ['ein Viertel', 'Viertel'], 5: ['ein Fünftel', 'Fünftel'], 6: ['ein Sechstel', 'Sechstel'], 8: ['ein Achtel', 'Achtel'], 10: ['ein Zehntel', 'Zehntel'] };
  const NUM = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'];
  const DEN_SAY = { 2: ['halb', 'halbe'], 3: ['Drittel', 'Drittel'], 4: ['Viertel', 'Viertel'], 5: ['Fünftel', 'Fünftel'], 6: ['Sechstel', 'Sechstel'], 8: ['Achtel', 'Achtel'], 10: ['Zehntel', 'Zehntel'] };
  const TOKEN = /\{(\d+)\/(\d+)\}/g;
  S.TOKEN = TOKEN;
  /** Brüche {a/b} im Text → [{ a, b, s, e }] (Anfang und Ende im Text) */
  S.tokens = (str) => {
    const re = new RegExp(TOKEN.source, 'g'), out = [];
    let m;
    while ((m = re.exec(String(str)))) out.push({ a: Number(m[1]), b: Number(m[2]), s: m.index, e: re.lastIndex });
    return out;
  };
  /** Sprechweise eines Bruchs: ein halb, drei Viertel, fünf Achtel … */
  S.say = (a, b) => {
    const d = DEN_SAY[b];
    if (!d || a < 1 || a > 20) return a + ' von ' + b;
    return NUM[a] + ' ' + (a === 1 ? d[0] : d[1]);
  };
  /** Text fürs Vorlesen: Brüche als Wörter */
  S.spoken = (str) => String(str).replace(new RegExp(TOKEN.source, 'g'), (m, a, b) => S.say(Number(a), Number(b)));
  /** Text ohne Auszeichnung (z. B. für aria-label): „3/8“ */
  S.plain = (str) => String(str).replace(new RegExp(TOKEN.source, 'g'), (m, a, b) => a + '/' + b);

  /** Dinge im Bild: Nenner-Wörter für Fragetexte (Fall: Nominativ, Genitiv) */
  S.OBJ = {
    kreis: [{ nom: 'Kuchen', gen: 'des Kuchens', art: 'der' }, { nom: 'Pizza', gen: 'der Pizza', art: 'die' }, { nom: 'Torte', gen: 'der Torte', art: 'die' }],
    streifen: [{ nom: 'Blechkuchen', gen: 'des Blechkuchens', art: 'der' }, { nom: 'Apfelstrudel', gen: 'des Apfelstrudels', art: 'der' }],
    tafel: [{ nom: 'Schokoladentafel', gen: 'der Schokoladentafel', art: 'die' }],
    menge: [{ nom: 'Brötchen', gen: 'der Brötchen', art: 'die' }],
  };

  /* ---------------- Zahlen für die Zeichnung ---------------- */
  const f3 = (x) => String(Math.round(x * 1000) / 1000);
  const f2 = (x) => String(Math.round(x * 100) / 100);
  const CIRC = { cx: 60, cy: 60, r: 54 };
  const STRIPE = { w: 240, h: 60 };
  const CELL = 40, ICELL = 36;

  /** Teile eines Bildes als Anzahl (n) */
  S.count = (pic) => (pic.s === 'tafel' || pic.s === 'menge' ? pic.rows * pic.cols : pic.n);
  const isOn = (pic, i) => (pic.on || []).indexOf(i) >= 0 || (pic.lock || []).indexOf(i) >= 0;
  const cls = (pic, i) => 'bf-part ' + (isOn(pic, i) ? 'on' : 'off') + ((pic.lock || []).indexOf(i) >= 0 ? ' lock' : '');
  const weights = (pic) => {
    const n = S.count(pic);
    const w = pic.w && pic.w.length === n ? pic.w : new Array(n).fill(1);
    return { w, sum: w.reduce((x, y) => x + y, 0) };
  };

  /** Ein Bild als SVG-Zeichenkette */
  S.render = (pic, o = {}) => {
    const lab = o.label || 'Bild zur Aufgabe';
    const head = (vb, extra) => `<svg class="bf-pic bf-${pic.s}${extra || ''}" viewBox="${vb}" role="img" aria-label="${lab}" focusable="false" preserveAspectRatio="xMidYMid meet">`;
    if (pic.s === 'kreis') {
      const { w, sum } = weights(pic);
      let out = head('0 0 120 120') + `<circle class="bf-plate" cx="${CIRC.cx}" cy="${CIRC.cy}" r="${CIRC.r + 4}"/>`;
      let cum = 0;
      for (let i = 0; i < pic.n; i++) {
        const a0 = -Math.PI / 2 + (2 * Math.PI * cum) / sum;
        cum += w[i];
        const a1 = -Math.PI / 2 + (2 * Math.PI * cum) / sum;
        const x0 = CIRC.cx + CIRC.r * Math.cos(a0), y0 = CIRC.cy + CIRC.r * Math.sin(a0);
        const x1 = CIRC.cx + CIRC.r * Math.cos(a1), y1 = CIRC.cy + CIRC.r * Math.sin(a1);
        const large = a1 - a0 > Math.PI + 1e-9 ? 1 : 0;
        out += `<path class="${cls(pic, i)}" data-part="${i}" d="M${CIRC.cx} ${CIRC.cy} L${f3(x0)} ${f3(y0)} A${CIRC.r} ${CIRC.r} 0 ${large} 1 ${f3(x1)} ${f3(y1)} Z"/>`;
      }
      return out + '</svg>';
    }
    if (pic.s === 'streifen') {
      const { w, sum } = weights(pic);
      let out = head(`0 0 ${STRIPE.w} ${STRIPE.h}`);
      let x = 0;
      for (let i = 0; i < pic.n; i++) {
        const wd = (STRIPE.w * w[i]) / sum;
        out += `<rect class="${cls(pic, i)}" data-part="${i}" x="${f3(x)}" y="0" width="${f3(wd)}" height="${STRIPE.h}"/>`;
        x += wd;
      }
      return out + '</svg>';
    }
    if (pic.s === 'tafel') {
      let out = head(`0 0 ${pic.cols * CELL} ${pic.rows * CELL}`);
      for (let i = 0; i < pic.rows * pic.cols; i++) {
        const r = Math.floor(i / pic.cols), c = i % pic.cols;
        out += `<rect class="${cls(pic, i)}" data-part="${i}" x="${c * CELL}" y="${r * CELL}" width="${CELL}" height="${CELL}"/>`;
      }
      return out + '</svg>';
    }
    if (pic.s === 'menge') {
      let out = head(`0 0 ${pic.cols * ICELL} ${pic.rows * ICELL}`);
      for (let i = 0; i < pic.rows * pic.cols; i++) {
        const r = Math.floor(i / pic.cols), c = i % pic.cols;
        out += `<ellipse class="${cls(pic, i)}" data-part="${i}" cx="${c * ICELL + ICELL / 2}" cy="${r * ICELL + ICELL / 2}" rx="14" ry="11"/>`;
      }
      return out + '</svg>';
    }
    throw new Error('unbekanntes Bild ' + pic.s);
  };

  /** Größe (Breite, Höhe im Koordinatensystem) – fürs Layout */
  S.size = (pic) => (pic.s === 'kreis' ? [120, 120] : pic.s === 'streifen' ? [STRIPE.w, STRIPE.h] : pic.s === 'tafel' ? [pic.cols * CELL, pic.rows * CELL] : [pic.cols * ICELL, pic.rows * ICELL]);

  /* ---------------- Bruchstrahl ---------------- */
  const LINE = { x0: 20, x1: 280, y: 44, w: 300, h: 86 };
  S.LINE = LINE;
  /** x-Koordinate des Teilstrichs i (von N) */
  S.lineX = (i, N) => LINE.x0 + ((LINE.x1 - LINE.x0) * i) / N;
  /** Bruchstrahl 0 bis span; Teilstriche bei i/n. arrow: Pfeil auf dem Teilstrich i (Ablesen) */
  S.renderLine = (line, o = {}) => {
    const N = line.span * line.n;
    let out = `<svg class="bf-line" viewBox="0 0 ${LINE.w} ${LINE.h}" role="img" aria-label="${o.label || 'Bruchstrahl'}" focusable="false" preserveAspectRatio="xMidYMid meet" data-span="${line.span}" data-n="${line.n}">`;
    out += `<line class="bf-base" x1="${LINE.x0 - 8}" y1="${LINE.y}" x2="${LINE.x1 + 8}" y2="${LINE.y}"/>`;
    for (let i = 0; i <= N; i++) {
      const major = i % line.n === 0;
      const x = f2(S.lineX(i, N));
      out += `<line class="bf-tick${major ? ' major' : ''}" data-i="${i}" x1="${x}" y1="${LINE.y - (major ? 11 : 7)}" x2="${x}" y2="${LINE.y + (major ? 11 : 7)}"/>`;
      if (major) out += `<text class="bf-lab" data-i="${i}" x="${x}" y="${LINE.y + 32}" text-anchor="middle">${i / line.n}</text>`;
    }
    if (line.arrow != null) {
      const x = f2(S.lineX(line.arrow, N));
      out += `<path class="bf-arrow" data-i="${line.arrow}" d="M${x} ${LINE.y - 5} l-7 -14 h14 z"/><text class="bf-q" x="${x}" y="${LINE.y - 24}" text-anchor="middle">?</text>`;
    }
    return out + '</svg>';
  };
})();
