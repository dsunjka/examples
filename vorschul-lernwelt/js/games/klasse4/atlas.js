/* ==========================================================================
   Spiel „Kartenmeister“ 🗺️ (Heimat- und Sachunterricht 3/4, Insel „Forscher-Labor“): Himmelsrichtungen, Karten lesen, Bayern, Deutschland, Europa.

   Fünf Fertigkeiten mit je acht Stufen (js/games/klasse4/atlas-tasks.js, Daten in atlas-daten.js):
     Himmelsrichtungen (Sonne, Kompassrose, Dorfplan, Drehungen, Wege, gedrehter Plan), Karten lesen (Zeichen, Legende, Planquadrate, Maßstab),
     Bayern, Deutschland, Europa und die Welt (Antippen und Benennen von Gebieten, Orten, Flüssen, Meeren; Hauptstädte; Nachbarn).
   Die Karten sind selbst gezeichnete SVG-Flächen aus freien Quellen (BKG, Natural Earth, siehe README). Antippen: Fläche, bei kleinen Gebieten und Orten
   eine unsichtbare Tippfläche (Halo, höchstens 22 pt, höchstens der halbe Abstand zum Nachbarn). Ist das Ziel auf dem Bildschirm zu klein zum sicheren
   Treffen (Telefon quer), erscheint dieselbe Frage als Auswahl (alt). Kein Zoomen, keine Zeiger-Abhängigkeit, nichts blinkt.
   Didaktik wie in den anderen Klasse-4-Spielen: nach dem ersten Fehler ein Tipp (verrät die Lösung nicht), nach dem zweiten die Lösung mit Merksatz.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const A = K.at;

  K.registerSkills('atlas', A.SKILLS);

  const SVGNS = 'http://www.w3.org/2000/svg';
  /** SVG-Element bauen: Attribute als Objekt, danach Kinder (Zeichenketten werden Text) */
  function S(tag, attrs, ...kids) {
    const n = document.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    kids.forEach((k) => { if (k != null) n.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return n;
  }
  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const SRC = {
    bayern: '© GeoBasis-DE / BKG (2026) dl-de/by-2-0 (Daten verändert) · Natural Earth',
    deutschland: '© GeoBasis-DE / BKG (2026) dl-de/by-2-0 (Daten verändert) · Natural Earth',
    europa: 'Natural Earth (gemeinfrei)',
    welt: 'Natural Earth (gemeinfrei)',
  };
  const sig = (t) => t.q + '|' + JSON.stringify(t.p);
  function fresh(gen, recent, avoid = 4) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(sig(t)); i++) t = gen();
    recent.push(sig(t));
    if (recent.length > 12) recent.shift();
    return t;
  }
  const spoken = (s) => String(s).replace(/\b1 : (\d)/g, '1 zu $1').replace(/ km\b/g, ' Kilometer').replace(/ cm\b/g, ' Zentimeter').replace(/ m\b/g, ' Meter');

  /* ======================================================================= Zeichen für den Dorfplan (Zelle 100 × 100) */
  const ICON = {
    kirche: '<rect x="30" y="40" width="40" height="32" fill="#eadfc4"/><path d="M26 42 L50 22 L74 42Z" fill="#b8664a"/><rect x="45" y="8" width="10" height="18" fill="#eadfc4"/><path d="M50 2v12M45 7h10" stroke="#6b5a45" stroke-width="3"/><rect x="45" y="54" width="10" height="18" rx="5" fill="#8a6a50"/>',
    schule: '<rect x="18" y="40" width="64" height="32" fill="#e2b98c"/><rect x="14" y="32" width="72" height="9" fill="#8c6a52"/><g fill="#fff"><rect x="24" y="48" width="9" height="9"/><rect x="38" y="48" width="9" height="9"/><rect x="53" y="48" width="9" height="9"/></g><rect x="68" y="54" width="9" height="18" fill="#7a5a43"/><path d="M82 32V14l10 4-10 4" fill="#d9534f" stroke="#6b5a45" stroke-width="2"/>',
    bahnhof: '<rect x="22" y="40" width="56" height="32" fill="#cdd6e0"/><rect x="18" y="32" width="64" height="10" fill="#5c6b80"/><circle cx="50" cy="26" r="10" fill="#fff" stroke="#5c6b80" stroke-width="3"/><path d="M50 26v-6M50 26l5 3" stroke="#5c6b80" stroke-width="2"/><rect x="42" y="54" width="16" height="18" fill="#7b8aa0"/><path d="M8 78h84M8 86h84" stroke="#8a8fa8" stroke-width="3"/>',
    rathaus: '<rect x="24" y="42" width="52" height="30" fill="#eadfc4"/><path d="M20 44 L50 28 L80 44Z" fill="#b8664a"/><rect x="43" y="10" width="14" height="20" fill="#eadfc4"/><path d="M40 12 L50 2 L60 12Z" fill="#6b8f71"/><g fill="#8a6a50"><rect x="32" y="52" width="8" height="20"/><rect x="46" y="52" width="8" height="20"/><rect x="60" y="52" width="8" height="20"/></g>',
    baeckerei: '<rect x="24" y="42" width="52" height="30" fill="#f0c987"/><path d="M20 44 L50 26 L80 44Z" fill="#b8664a"/><rect x="42" y="54" width="16" height="18" fill="#8a6a50"/><ellipse cx="34" cy="56" rx="8" ry="5" fill="#d9a05a"/><ellipse cx="68" cy="56" rx="7" ry="5" fill="#d9a05a"/>',
    feuerwehr: '<rect x="20" y="38" width="60" height="34" fill="#d9534f"/><rect x="34" y="48" width="32" height="24" fill="#f2d0ce"/><path d="M34 54h32M34 60h32M34 66h32" stroke="#d9534f" stroke-width="2"/><rect x="72" y="22" width="10" height="16" fill="#d9534f"/><circle cx="50" cy="30" r="6" fill="#f2c94c"/>',
    brunnen: '<ellipse cx="50" cy="68" rx="30" ry="10" fill="#9fb8d6" stroke="#6f86a6" stroke-width="3"/><rect x="45" y="36" width="10" height="30" fill="#b9c2cf"/><path d="M50 36 q-14 -2 -18 12M50 36 q14 -2 18 12" fill="none" stroke="#7fb4e0" stroke-width="4" stroke-linecap="round"/>',
    teich: '<ellipse cx="50" cy="56" rx="36" ry="22" fill="#7fb4e0" stroke="#5a8fc0" stroke-width="3"/><path d="M26 52q8-4 16 0M52 62q8-4 16 0" fill="none" stroke="#fff" stroke-width="2"/><path d="M78 36v-18M84 38v-14" stroke="#6b8f4a" stroke-width="4"/>',
    spielplatz: '<rect x="20" y="62" width="60" height="12" fill="#e8d28f"/><path d="M26 62V30l30 32" fill="#e0a44a" stroke="#a8742c" stroke-width="3"/><path d="M62 62V32M82 62V32M62 32h20" fill="none" stroke="#6b5a45" stroke-width="4"/><path d="M68 32v22M76 32v22" stroke="#6b5a45" stroke-width="2"/>',
    bauernhof: '<path d="M18 72V46l26-16 26 16v26Z" fill="#c9503f"/><path d="M18 46l26-16 26 16" fill="none" stroke="#8a2f23" stroke-width="3"/><rect x="34" y="54" width="20" height="18" fill="#f0d7a8"/><rect x="74" y="34" width="14" height="38" fill="#cfd6df" stroke="#8a8fa8" stroke-width="2"/><path d="M74 34a7 6 0 0 1 14 0Z" fill="#8a8fa8"/>',
    schwimmbad: '<rect x="16" y="38" width="68" height="36" rx="4" fill="#7fc4e8" stroke="#4e97bf" stroke-width="3"/><path d="M24 52q6-5 12 0t12 0t12 0t12 0M24 62q6-5 12 0t12 0t12 0t12 0" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M26 38V26M34 38V26M26 26q4-6 8 0" fill="none" stroke="#8a8fa8" stroke-width="3"/>',
    sportplatz: '<rect x="14" y="36" width="72" height="40" rx="3" fill="#8cc084" stroke="#5e9a5a" stroke-width="3"/><path d="M50 36v40" stroke="#fff" stroke-width="2.5"/><circle cx="50" cy="56" r="9" fill="none" stroke="#fff" stroke-width="2.5"/><rect x="14" y="46" width="9" height="20" fill="none" stroke="#fff" stroke-width="2.5"/><rect x="77" y="46" width="9" height="20" fill="none" stroke="#fff" stroke-width="2.5"/>',
  };
  const SYM_COLOR = { rot: '#d9534f', blau: '#4a7fd0', gruen: '#3a9d5d', gelb: '#e8b923', violett: '#8a5bb5', orange: '#f0883e' };
  /** Abstraktes Zeichen der Legende (Mitte bei cx, cy, Größe 2·r) */
  function symbolShape(sym, cx, cy, r) {
    const fill = SYM_COLOR[sym.c], st = { fill, stroke: 'rgba(43,45,66,0.55)', 'stroke-width': 2 };
    switch (sym.s) {
      case 'kreis': return S('circle', Object.assign({ cx, cy, r }, st));
      case 'quadrat': return S('rect', Object.assign({ x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, rx: 2 }, st));
      case 'dreieck': return S('path', Object.assign({ d: `M${cx} ${cy - r} L${cx + r * 1.1} ${cy + r * 0.85} L${cx - r * 1.1} ${cy + r * 0.85}Z` }, st));
      case 'raute': return S('path', Object.assign({ d: `M${cx} ${cy - r * 1.2} L${cx + r} ${cy} L${cx} ${cy + r * 1.2} L${cx - r} ${cy}Z` }, st));
      case 'kreuz': { const a = r * 0.36; return S('path', Object.assign({ d: `M${cx - a} ${cy - r}h${2 * a}v${r - a}h${r - a}v${2 * a}h${-(r - a)}v${r - a}h${-2 * a}v${-(r - a)}h${-(r - a)}v${-2 * a}h${r - a}Z` }, st)); }
      default: { // stern
        let d = '';
        for (let i = 0; i < 10; i++) { const ang = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r * 1.12; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(ang)).toFixed(1) + ' ' + (cy + rr * Math.sin(ang)).toFixed(1); }
        return S('path', Object.assign({ d: d + 'Z' }, st));
      }
    }
  }

  /* ======================================================================= Kompassrose */
  function roseSvg(fig) {
    const svg = S('svg', { viewBox: '0 0 200 200', class: 'at-svg at-rose', role: 'img', 'aria-label': 'Kompassrose mit einem roten Pfeil', preserveAspectRatio: 'xMidYMid meet' });
    svg.appendChild(S('circle', { cx: 100, cy: 100, r: 84, class: 'at-rose-ring' }));
    const dirs = fig.n8 ? A.D8 : A.D8.filter((d) => d.b % 90 === 0);
    dirs.forEach((d) => {
      const len = d.b % 90 === 0 ? 74 : 56, a = (d.b * Math.PI) / 180;
      const x = 100 + len * Math.sin(a), y = 100 - len * Math.cos(a);
      const hi = d.k === fig.hi;
      svg.appendChild(S('line', { x1: 100, y1: 100, x2: x.toFixed(1), y2: y.toFixed(1), class: 'at-rose-arrow' + (hi ? ' is-hi' : ''), 'marker-end': null }));
      const hx = 100 + (len + 0) * Math.sin(a), hy = 100 - len * Math.cos(a);
      svg.appendChild(S('circle', { cx: hx.toFixed(1), cy: hy.toFixed(1), r: hi ? 6 : 4, class: 'at-rose-tip' + (hi ? ' is-hi' : '') }));
    });
    svg.appendChild(S('circle', { cx: 100, cy: 100, r: 5, class: 'at-rose-hub' }));
    svg.appendChild(S('text', { x: 100, y: 15, class: 'at-rose-n', 'text-anchor': 'middle' }, 'N'));
    return { svg };
  }

  /* ======================================================================= Plan (Dorfplan, Planquadrate, Legende, Maßstabsleiste) */
  const C = 100; // Kantenlänge eines Feldes in Zeicheneinheiten
  const HEAD = 74; // Kopfstreifen mit dem Nordpfeil
  const CAP2 = { feuerwehr: ['Feuer-', 'wehr'], schwimmbad: ['Schwimm-', 'bad'], sportplatz: ['Sport-', 'platz'], spielplatz: ['Spiel-', 'platz'], bauernhof: ['Bauern-', 'hof'] };
  function miniSvg(fig, handlers) {
    const labels = fig.grid === 'labels';
    const ml = labels ? 40 : 0, mt = HEAD + (labels ? 40 : 0);
    const barH = fig.bar ? 80 : 0;
    const W = ml + fig.cols * C + (fig.bar ? 0 : 0), H = mt + fig.rows * C + barH;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, class: 'at-svg at-mini', role: 'img', 'aria-label': 'Plan', preserveAspectRatio: 'xMidYMid meet' });
    // Nordpfeil (im Kopfstreifen, rechts)
    const arrow = S('g', { transform: `translate(${W - 40} 46) rotate(${fig.arrow})`, class: 'at-north' },
      S('path', { d: 'M0 -26 L9 8 L0 2 L-9 8Z', class: 'at-north-a' }), S('text', { x: 0, y: -29, 'text-anchor': 'middle', class: 'at-north-t' }, 'N'));
    svg.appendChild(S('rect', { x: W - 80, y: 2, width: 78, height: 70, rx: 12, class: 'at-north-bg' }));
    svg.appendChild(arrow);
    const cells = {};
    for (let y = 0; y < fig.rows; y++) {
      for (let x = 0; x < fig.cols; x++) {
        const r = S('rect', { x: ml + x * C, y: mt + y * C, width: C, height: C, class: 'at-cell' + (fig.grid !== 'none' ? ' is-grid' : '') });
        svg.appendChild(r);
        cells[x + ',' + y] = r;
      }
    }
    if (labels) {
      for (let x = 0; x < fig.cols; x++) svg.appendChild(S('text', { x: ml + x * C + C / 2, y: mt - 12, 'text-anchor': 'middle', class: 'at-axis' }, 'ABCDEFGH'[x]));
      for (let y = 0; y < fig.rows; y++) svg.appendChild(S('text', { x: ml - 12, y: mt + y * C + C / 2 + 8, 'text-anchor': 'middle', class: 'at-axis' }, String(y + 1)));
    }
    const nodes = {};
    fig.items.forEach((it) => {
      const g = S('g', { transform: `translate(${ml + it.x * C} ${mt + it.y * C})`, class: 'at-item', 'data-id': it.id });
      if (fig.sym === 'abs') g.appendChild(symbolShape(it.sym, 50, 50, 24));
      else {
        const ic = S('g', { class: 'at-icon', transform: fig.caps ? 'translate(9 0) scale(0.82)' : null });
        ic.innerHTML = ICON[it.id];
        g.appendChild(ic);
        if (fig.caps) {
          const nm = A.OBJ[it.id].n;
          if (CAP2[it.id]) {
            g.appendChild(S('text', { x: 50, y: 80, 'text-anchor': 'middle', class: 'at-cap', style: 'font-size:18px' }, CAP2[it.id][0]));
            g.appendChild(S('text', { x: 50, y: 97, 'text-anchor': 'middle', class: 'at-cap', style: 'font-size:18px' }, CAP2[it.id][1]));
          } else g.appendChild(S('text', { x: 50, y: 94, 'text-anchor': 'middle', class: 'at-cap', style: `font-size:${Math.min(20, 94 / (nm.length * 0.56)).toFixed(1)}px` }, nm));
        }
      }
      svg.appendChild(g);
      nodes[it.id] = g;
    });
    (fig.hi || []).forEach((id) => {
      const it = fig.items.find((x) => x.id === id);
      if (it) svg.appendChild(S('rect', { x: ml + it.x * C + 3, y: mt + it.y * C + 3, width: C - 6, height: C - 6, rx: 10, class: 'at-start' }));
    });
    if (fig.bar) {
      const y = mt + fig.rows * C + 18, w = fig.bar.cells * C, x0 = ml + 26;
      svg.appendChild(S('rect', { x: x0, y, width: w / 2, height: 14, class: 'at-bar-a' }));
      svg.appendChild(S('rect', { x: x0 + w / 2, y, width: w / 2, height: 14, class: 'at-bar-b' }));
      svg.appendChild(S('rect', { x: x0, y, width: w, height: 14, class: 'at-bar-f' }));
      svg.appendChild(S('text', { x: x0, y: y + 38, 'text-anchor': 'middle', class: 'at-bar-t' }, '0'));
      svg.appendChild(S('text', { x: x0 + w, y: y + 38, 'text-anchor': 'middle', class: 'at-bar-t' }, A.fmtKm ? A.fmtKm(fig.bar.km) : String(fig.bar.km).replace('.', ',') + ' km'));
    }
    const cellAt = (x, y) => {
      const cx = Math.floor((x - ml) / C), cy = Math.floor((y - mt) / C);
      return cx >= 0 && cy >= 0 && cx < fig.cols && cy < fig.rows ? [cx, cy] : null;
    };
    return { svg, cells, nodes, cellAt, ml, mt, W, H };
  }
  A.fmtKm = (v) => String(v).replace('.', ',') + ' km';

  /** Legende zu abstrakten Zeichen (nur Anzeige) */
  function legendView(legend) {
    const box = el('div.at-legend', { role: 'list', 'aria-label': 'Legende' }, el('span.at-legend-t', 'Legende'));
    legend.forEach((l) => {
      const sv = S('svg', { viewBox: '0 0 40 40', class: 'at-legend-sym', 'aria-hidden': 'true' });
      sv.appendChild(symbolShape(l.sym, 20, 20, 14));
      box.appendChild(el('span.at-legend-i', { role: 'listitem' }, sv, el('span', l.n)));
    });
    return box;
  }

  /* ======================================================================= Landkarte */
  function mapSvg(fig, ctxd) {
    const M = A.maps[fig.map];
    const [W, H] = M.vb;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, class: 'at-svg at-map is-' + fig.map, role: 'img', 'aria-label': 'Landkarte', preserveAspectRatio: 'xMidYMid meet' });
    const els = {};
    const hiSet = new Set(fig.hi || []);
    M.reg.forEach((r) => {
      const p = S('path', { d: r.d, 'fill-rule': 'evenodd', class: 'at-r' + (r.sea ? ' is-sea' : '') + (r.ctx ? ' is-ctx' : '') + (hiSet.has(r.id) ? ' is-hi' : ''), 'data-id': r.id });
      svg.appendChild(p);
      els[r.id] = p;
    });
    (M.lak || []).forEach((l) => {
      if ((fig.lk || []).indexOf(l.id) < 0 && fig.map !== 'deutschland') return;
      svg.appendChild(S('path', { d: l.d, class: 'at-lake', 'data-id': l.id }));
    });
    (M.riv || []).forEach((r) => {
      if ((fig.rv || []).indexOf(r.id) < 0) return;
      svg.appendChild(S('path', { d: r.d, class: 'at-riv' + (fig.rvHi === r.id ? ' is-hi' : ''), fill: 'none' }));
    });
    const deco = S('g', { class: 'at-deco' });
    svg.appendChild(deco);
    const ptEls = {};
    /** Markierungen in Bildschirmpunkten (px), s = Bildschirmpunkte je Karteneinheit */
    function draw(s) {
      while (deco.firstChild) deco.removeChild(deco.firstChild);
      Object.keys(ptEls).forEach((k) => delete ptEls[k]);
      (fig.hi || []).forEach((id) => {
        const r = M.reg.find((q) => q.id === id);
        if (r && r.r * s < 8) { // kleine Fläche: Ring, damit man sie findet
          deco.appendChild(S('circle', { cx: r.c[0], cy: r.c[1], r: 15 / s, class: 'at-ring' }));
        }
      });
      (fig.ring || []).forEach((id) => {
        const p = A.point(fig.map, id);
        deco.appendChild(S('circle', { cx: p.x, cy: p.y, r: 15 / s, class: 'at-ring' }));
        deco.appendChild(S('circle', { cx: p.x, cy: p.y, r: 3.5 / s, class: 'at-ring-dot' }));
      });
      (fig.dots || []).forEach((id) => {
        const p = A.point(fig.map, id);
        const c = S('circle', { cx: p.x, cy: p.y, r: 7 / s, class: 'at-dot', 'data-id': id });
        deco.appendChild(c);
        ptEls[id] = c;
      });
      (fig.lab || []).forEach((id) => {
        const r = M.reg.find((q) => q.id === id), p = r ? { x: r.c[0], y: r.c[1] } : A.point(fig.map, id);
        deco.appendChild(S('text', { x: p.x, y: p.y, class: 'at-lab', 'text-anchor': 'middle', style: `font-size:${(13 / s).toFixed(1)}px;stroke-width:${(3 / s).toFixed(2)}px` }, A.nameOf(fig.map, id)));
      });
      if (ctxd && ctxd.testMarks) ctxd.testMarks(deco, s);
    }
    return { svg, els, ptEls, draw, M };
  }

  /* ======================================================================= Auswahl der Fertigkeit */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.at-pick');
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Der Kartenmeister wählt: fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const grid = el('div.k4-skills');
      A.SKILLS.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was möchtest du trainieren?'));
      box.appendChild(mix);
      box.appendChild(grid);
      box.appendChild(el('p.at-source', 'Kartendaten: © GeoBasis-DE / BKG (2026) dl-de/by-2-0 (Daten verändert) für Landesgrenzen und Regierungsbezirke, Lizenztext: www.govdata.de/dl-de/by-2-0. Natural Earth (gemeinfrei, übrige Karten), Wikidata (CC0, Orte). Alle Karten sind stark vereinfacht und selbst gezeichnet.'));
      ctx.stage.classList.add('scroll');
      ctx.stage.appendChild(box);
      ctx.setInstruction('Wähle eine Fertigkeit oder „Gemischt“.');
      ctx.testSolve(() => mix.click());
      ctx.markTest(mix);
      function done(id) {
        if (!ctx.active) return;
        LT.sfx.play('pop');
        box.remove();
        resolve(id);
      }
    });
  }

  function feedback(host) {
    const fb = el('div.k4-fb', { role: 'status', 'aria-live': 'polite' });
    host.appendChild(fb);
    return {
      set(kind, ...kids) { fb.className = 'k4-fb' + (kind ? ' is-' + kind : ''); U.clear(fb); kids.forEach((k) => k && fb.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); },
      el: fb,
    };
  }
  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);

  /* ======================================================================= eine Aufgabe */
  async function task(ctx) {
    const R = ctx.round;
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(A.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill); // fällige Fehlaufgabe von gestern zuerst
    let t0 = null;
    if (due) {
      try { t0 = A.build(skill, due.k, due.p); t0.review = true; } catch (e) { t0 = null; }
      if (t0 && R.recent.slice(-3).includes(sig(t0))) t0 = null;
      if (t0) R.recent.push(sig(t0));
    }
    if (!t0) t0 = fresh(() => A.gen(skill, K.level(skill)), R.recent, 4);
    const def = A.byId(skill);
    const lvBefore = K.level(skill);

    const wrap = el('div.at-wrap');
    const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips(lvBefore),
      t0.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
    const qHost = el('div.at-qhost');
    const figHost = el('div.at-fig');
    const input = el('div.at-in');
    const fb = feedback(wrap);
    const left = el('div.at-left', chip, qHost, fb.el, input);
    ctx.stage.classList.add('scroll');
    wrap.appendChild(left);
    wrap.appendChild(figHost);
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0;

    let busy = false, resolveTask, T = t0, view = null;
    const finished = new Promise((r) => { resolveTask = r; });
    let resizeFn = null;
    const onResize = () => { if (resizeFn) resizeFn(); };
    window.addEventListener('resize', onResize);
    ctx.onCleanup(() => window.removeEventListener('resize', onResize));

    /** Frage und Bild für T aufbauen; liefert { reveal, lock, markWrong, solveFn } */
    function present(t, isAlt) {
      U.clear(qHost); U.clear(figHost); U.clear(input); fb.set('');
      wrap.className = 'at-wrap is-' + t.ui + (isAlt ? ' is-alt' : '');
      const q = el('div.k4-q.at-q' + (t.q.length > 90 ? '.is-xlong' : t.q.length > 55 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q);
      qHost.appendChild(q);
      ctx.instruct(spoken(t.q));
      const v = { q, reveal() {}, lock() {}, markWrong() {}, solve() {}, scale: 1 };
      const fig = t.fig;
      let mapView = null, miniView = null;
      if (fig && fig.t === 'map') {
        const mv = mapSvg(fig, LT.config.test ? { testMarks: (deco, s) => testMarks(deco, s, t) } : null);
        mapView = mv;
        figHost.appendChild(mv.svg);
        figHost.appendChild(el('div.at-src', 'Karte: ' + SRC[fig.map]));
      } else if (fig && fig.t === 'rose') {
        figHost.appendChild(roseSvg(fig).svg);
      } else if (fig && fig.t === 'mini') {
        miniView = miniSvg(fig);
        figHost.appendChild(miniView.svg);
        if (fig.legend) figHost.appendChild(legendView(fig.legend));
      }
      figHost.classList.toggle('is-empty', !fig);
      const svgNode = mapView ? mapView.svg : miniView ? miniView.svg : null;
      if (t.ui === 'tap' && miniView) {
        const mark = t.fig.tapMode === 'cell' ? miniView.cells[t.a.slice(1).split('_').join(',')] : miniView.nodes[t.a];
        if (mark) mark.setAttribute('data-test-correct', '1');
      }
      const scaleNow = () => {
        if (!svgNode) return 1;
        const m = svgNode.getScreenCTM();
        return m && m.a > 0 ? m.a : 0.3;
      };
      if (mapView) { mapView.draw(scaleNow()); resizeFn = () => mapView.draw(scaleNow()); } else resizeFn = null;

      if (t.ui === 'choice') {
        const list = el('div.at-opts', { role: 'group', 'aria-label': 'Antworten' });
        const bs = t.opts.map((o) => {
          const b = btn('.at-opt', o, () => pickOpt(o, b), { 'data-opt': o });
          list.appendChild(b);
          return b;
        });
        const right = bs[t.opts.indexOf(t.a)];
        right.setAttribute('data-test-correct', '1');
        input.appendChild(list);
        const pickOpt = (o, b) => { if (busy || b.disabled) return; if (o !== t.a) { b.classList.add('is-out'); b.disabled = true; } submit(o); };
        v.lock = (on) => { bs.forEach((b) => { if (!b.classList.contains('is-out')) b.disabled = !!on; }); list.classList.toggle('is-locked', !!on); };
        v.reveal = () => { bs.forEach((b) => { b.classList.remove('is-out'); b.disabled = true; }); right.classList.add('is-right'); };
        v.solve = () => right.click();
        return v;
      }
      /* ---- tap ---- */
      const outSet = new Set();
      let locked = false;
      const flash = (id) => {
        const node = mapView ? (mapView.els[id] || mapView.ptEls[id]) : miniView ? (miniView.nodes[id] || miniView.cells[id]) : null;
        return node;
      };
      const tapAt = (x, y) => {
        if (busy || locked || !ctx.active) return;
        if (mapView) {
          const s = scaleNow();
          const h = A.hit(fig.map, t.cands, x, y, s);
          if (!h) return;
          const nm = A.nameOf(fig.map, h.id);
          if (!h.cand) { if (nm) fb.set('info', 'Das ist ' + nm + '.'); return; }
          if (outSet.has(h.id)) { fb.set('info', 'Das ist ' + nm + ' – nicht das gesuchte Gebiet.'); return; }
          if (h.id === t.a) { const n = flash(h.id); if (n) n.classList.add('is-right'); submit(h.id); return; }
          outSet.add(h.id);
          const n = flash(h.id); if (n) n.classList.add('is-out');
          fb.set('info', 'Das ist ' + nm + '.');
          submit(h.id);
          return;
        }
        const c = miniView.cellAt(x, y);
        if (!c) return;
        if (fig.tapMode === 'cell') {
          const id = A.cellId(c[0], c[1]);
          const node = miniView.cells[c[0] + ',' + c[1]];
          if (id === t.a) { node.classList.add('is-right'); submit(id); return; }
          if (outSet.has(id)) return;
          outSet.add(id); node.classList.add('is-out');
          submit(id);
          return;
        }
        const it = fig.items.find((q) => q.x === c[0] && q.y === c[1]);
        if (!it) return;
        if (outSet.has(it.id)) return;
        if (it.id === t.a) { miniView.nodes[it.id].classList.add('is-right'); submit(it.id); return; }
        outSet.add(it.id);
        miniView.nodes[it.id].classList.add('is-out');
        fb.set('info', 'Das ist ' + A.nom(it.id) + '.');
        submit(it.id);
      };
      svgNode.addEventListener('click', (e) => {
        /* Testmodus: der Prüflauf (tests/smoke.js) schickt einen Klick ohne Koordinaten auf die Markierung des Ziels → das Ziel antippen */
        if (LT.config.test && !e.clientX && !e.clientY && e.target && e.target.closest && e.target.closest('[data-test-correct]')) { v.solve(); return; }
        const m = svgNode.getScreenCTM();
        if (!m) return;
        const pt = svgNode.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(m.inverse());
        tapAt(p.x, p.y);
      });
      svgNode.classList.add('is-tappable');
      v.lock = (on) => { locked = !!on; svgNode.classList.toggle('is-locked', !!on); };
      v.reveal = () => {
        const n = flash(t.a);
        if (n) n.classList.add('is-right');
        if (mapView) Object.keys(mapView.els).forEach((id) => { if (id !== t.a) mapView.els[id].classList.remove('is-out'); });
      };
      v.solve = () => {
        if (mapView) {
          const c = isRegionId(fig.map, t.a) ? A.maps[fig.map].reg.find((r) => r.id === t.a).c : (() => { const p = A.point(fig.map, t.a); return [p.x, p.y]; })();
          tapAt(c[0], c[1]);
        } else if (fig.tapMode === 'cell') {
          const [cx, cy] = t.a.slice(1).split('_').map(Number);
          tapAt(miniView.ml + cx * C + C / 2, miniView.mt + cy * C + C / 2);
        } else {
          const it = fig.items.find((q) => q.id === t.a);
          tapAt(miniView.ml + it.x * C + C / 2, miniView.mt + it.y * C + C / 2);
        }
      };
      // sicher antippbar? Sonst gleiche Frage als Auswahl
      v.safe = mapView ? A.tapSafe(t, scaleNow()) : (() => { const px = scaleNow() * C; return px >= 44; })();
      v.scale = scaleNow();
      return v;
    }
    const isRegionId = (mapId, id) => A.maps[mapId].reg.some((r) => r.id === id);
    /** Nur im Testmodus: unsichtbare Markierung auf dem Ziel (data-test-correct), damit Tests es antippen können */
    function testMarks(deco, s, t) {
      if (t.ui !== 'tap' || !t.fig || t.fig.t !== 'map') return;
      const id = t.a;
      const r = A.maps[t.fig.map].reg.find((q) => q.id === id);
      const p = r ? { x: r.c[0], y: r.c[1] } : A.point(t.fig.map, id);
      deco.appendChild(S('circle', { cx: p.x, cy: p.y, r: 3 / s, class: 'at-testpt', 'data-test-correct': '1' }));
    }

    view = present(T, false);
    if (T.ui === 'tap' && view.safe === false && T.alt) {
      T = T.alt;
      view = present(T, true);
      wrap.classList.add('is-fallback');
    }
    ctx.testSolve(() => view.solve());
    K.settle(wrap); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    async function submit(given) {
      if (busy || !ctx.active) return;
      busy = true;
      const ok = A.check(T, given);
      if (ok) {
        view.lock(true);
        fb.set('ok', 'Richtig!');
        await ctx.correct(view.q, { praise: false, say: '' });
        resolveTask();
        return;
      }
      const n = await ctx.wrong(view.q, { say: '', keep: true });
      if (n === 1) {
        wrap.classList.add('is-hint');
        const extra = fb.el.textContent;
        fb.set('tip', extra ? el('span.at-info', extra) : null, extra ? el('br') : null, el('b', 'So geht’s: '), T.tip);
        ctx.timeout(() => { busy = false; }, 500);
        return;
      }
      view.lock(true);
      wrap.classList.add('is-hint', 'is-miss');
      view.reveal();
      fb.set('miss', el('b', 'Die Lösung: '), T.an, el('br'), T.why);
      const next = el('button.k4-next', { type: 'button', on: { click: () => resolveTask() } }, 'Weiter');
      input.appendChild(next);
      ctx.testSolve(() => next.click());
      ctx.markTest(next);
      next.focus({ preventScroll: true });
    }

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill, firstTry, { k: t0.k, p: t0.p, review: !!t0.review });
    ctx.track(skill, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
  }

  LT.registerGame({
    id: 'atlas',
    area: 'sach4',
    title: 'Kartenmeister',
    icon: '🗺️',
    levels: 8,
    rounds: 8,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: A.ids,
    parent: {
      skill: 'Orientierung und Karten: Himmelsrichtungen, Karten lesen (Zeichen, Legende, Planquadrate, Maßstab), Bayern, Deutschland, Europa und die Welt',
      goal: 'Orientierung im Raum nach dem LehrplanPLUS Bayern (Heimat- und Sachunterricht 3/4, Raum und Mobilität): Das Kind benennt die Himmelsrichtungen, orientiert sich auf Plänen und Karten (Zeichen, Legende, Planquadrate, Maßstab) und kennt die politische und geographische Gliederung: die Regierungsbezirke Bayerns, Städte, Flüsse und Gebirge, die Bundesländer mit Hauptstädten und Nachbarn, die Staaten Europas mit Hauptstädten, Kontinente und Ozeane. Kein Wissen über veränderliche Zahlen (Einwohner) wird verlangt.',
      levels: [
        'Stufe 1: Sonnenstand und Kompassrose mit den vier Hauptrichtungen; Farben und Zeichen der Karte; Landeshauptstadt München und große Bundesländer; die großen Kontinente',
        'Stufe 2: acht Himmelsrichtungen; Legende und Kartenarten; Regierungsbezirke Bayerns; Bundesländer und die Meere im Norden; alle Kontinente',
        'Stufe 3: Nachbarorte auf dem Dorfplan; Planquadrate (A–F, 1–5); Städte, Gebirge und Regierungsbezirke Bayerns; Bundesländer und Hauptstädte; Ozeane und große Staaten Europas',
        'Stufe 4: Drehungen (links, rechts, halbe Drehung); Legende mit Planquadraten; Orte, Flüsse und Seen Bayerns, Zugspitze; Küste, Stadtstaaten, Hauptstädte; Staaten Europas und das Mittelmeer',
        'Stufe 5: Richtung zwischen zwei Orten; Maßstabsleiste und 1 : 100 000; Regierungssitze und Flussmündungen; Nachbarländer und Nachbarstaaten; Hauptstädte und Nachbarn in Europa',
        'Stufe 6: Wege beschreiben (Felder zählen); Maßstabsleiste über zwei Kästchen und 1 : 200 000; schwierigere Bezirke, Flüsse und Gebirge; Grenzen zu anderen Staaten; Nachbarn Europas',
        'Stufe 7: Plan mit gedrehtem Nordpfeil; Maßstab 1 : 50 000 und umgekehrt; Sitz der Regierung antippen, Bezirke, die nicht aneinandergrenzen; „grenzt nicht an“-Fragen',
        'Stufe 8: Weg auf gedrehtem Plan; Legende, Planquadrat und Maßstab zusammen; kleine Bundesländer, Regierungssitze und kleinere Orte, Hauptstädte und „grenzt nicht an“ in Europa',
      ],
      tip: 'Lassen Sie Ihr Kind Wege mit Himmelsrichtungen beschreiben (Schulweg, Spaziergang) und beim Wandern oder im Urlaub die Karte mit dem Maßstab lesen. Der Merkspruch „Nie Ohne Seife Waschen“ (Norden, Osten, Süden, Westen) im Uhrzeigersinn hilft vielen Kindern. Bei den Karten zählt das Wiedererkennen der Form: erst die großen Gebiete, dann die Nachbarn.',
    },
    task,
  });
})();
