/* Eigenschaftsprüfung der Bruch-Bäckerei (js/games/klasse4/brueche-tasks.js, brueche-svg.js). Die Funktion läuft IM BROWSER (page.evaluate) und wird von
   tests/lint-brueche.js (Kommandozeile) und tests/suites/brueche.js (Suite klasse4, Job „brueche-logik“) gemeinsam benutzt.
   Prüft je Fertigkeit und Stufe n Aufgaben: Schema/Lint, Verifikation (genau eine richtige Antwort), UNABHÄNGIGER Löser (BigInt-Brüche mit ggT; liest Text,
   Auswahl UND die Zeichenkette der Bilder) = Lösung, Wiederaufbau aus Art + Parametern, richtige Antwort wird angenommen, abgewandelte nicht, Vielfalt,
   Schwierigkeitsmaß steigt (Spearman, größter Rückgang, Spanne), Lücken (jede Art in jeder Stufe liefert), GEOMETRIE der Bilder aus der Zeichenkette
   (Kuchenstücke exakt 360°/n und lückenlos, Streifen gleich breit, Tafel und Brötchen im Raster, ungleiche Bilder nur bei „Gleich groß?“),
   Bruchstrahl (Teilstriche gleich weit, Beschriftung, Pfeil), Auswahlmöglichkeiten ohne gleichwertige Paare, Tipps verraten nichts,
   Rechtschreibung der Texte, von Hand gerechnete Aufgaben, abgelehnte Unsinnstexte, Sprechweise und Bruchnamen. */
module.exports = function brueche(n) {
  const K = window.LT.k4, B = K.br, SV = K.brsvg, bad = [], rows = [], mono = [], total = {}, extra = {};
  const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
  const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return nn / Math.sqrt(d1 * d2); };
  const BV = (x) => BigInt(x);
  const tokOf = (s) => { const m = /^\{(\d+)\/(\d+)\}$/.exec(s); return m ? [BV(m[1]), BV(m[2])] : null; };
  const sameVal = (x, y) => x[0] * y[1] === y[0] * x[1];
  const attr = (s, name) => { const m = new RegExp('\\b' + name + '="([^"]*)"').exec(s); return m ? m[1] : null; };
  const partsOf = (svg) => (svg.match(/<(?:path|rect|ellipse)\b[^>]*\/>/g) || []).filter((e) => /class="bf-part /.test(e));
  const close = (a, b, e) => Math.abs(a - b) <= e;

  /* ---------- Geometrie eines Bildes, nur aus der Zeichenkette ---------- */
  const geometry = (pic, label) => {
    const out = [];
    const svg = SV.render(pic);
    const ps = partsOf(svg);
    const N = pic.s === 'tafel' || pic.s === 'menge' ? pic.rows * pic.cols : pic.n;
    if (ps.length !== N) out.push(`${label}: ${ps.length} Teile statt ${N}`);
    ps.forEach((e, i) => { if (Number(attr(e, 'data-part')) !== i) out.push(`${label}: Teil ${i} falsch nummeriert`); });
    const want = new Set((pic.on || []).concat(pic.lock || []));
    ps.forEach((e, i) => { const on = /class="bf-part on/.test(e); if (on !== want.has(i)) out.push(`${label}: Teil ${i} Färbung`); if (/ lock"/.test(e) !== (pic.lock || []).includes(i)) out.push(`${label}: Teil ${i} Sperre`); });
    const weighted = !!pic.w;
    if (pic.s === 'kreis') {
      let prevEnd = null, sum = 0; const sweeps = [];
      ps.forEach((e, i) => {
        const d = /d="M([\d.]+) ([\d.]+) L([-\d.]+) ([-\d.]+) A([\d.]+) ([\d.]+) 0 (\d) 1 ([-\d.]+) ([-\d.]+) Z"/.exec(e);
        if (!d) { out.push(`${label}: Sektor ${i} nicht lesbar`); return; }
        const cx = Number(d[1]), cy = Number(d[2]), r = Number(d[5]);
        const x0 = Number(d[3]), y0 = Number(d[4]), x1 = Number(d[8]), y1 = Number(d[9]);
        if (!close(Math.hypot(x0 - cx, y0 - cy), r, 0.01) || !close(Math.hypot(x1 - cx, y1 - cy), r, 0.01)) out.push(`${label}: Sektor ${i} Punkte nicht auf dem Kreis`);
        let a0 = Math.atan2(y0 - cy, x0 - cx), a1 = Math.atan2(y1 - cy, x1 - cx);
        let sw = a1 - a0; while (sw < 0) sw += 2 * Math.PI;
        const deg = (sw * 180) / Math.PI;
        sweeps.push(deg); sum += deg;
        if ((deg > 180 + 1e-6 ? 1 : 0) !== Number(d[7])) out.push(`${label}: Sektor ${i} Großbogen-Marke falsch`);
        if (i === 0 && !(close(x0, cx, 0.01) && y0 < cy)) out.push(`${label}: Sektor 0 beginnt nicht oben`);
        if (prevEnd && !(close(prevEnd[0], x0, 0.01) && close(prevEnd[1], y0, 0.01))) out.push(`${label}: Lücke oder Überlappung vor Sektor ${i}`);
        prevEnd = [x1, y1];
      });
      if (!close(sum, 360, 0.05)) out.push(`${label}: Sektoren zusammen ${sum.toFixed(2)}°`);
      if (!weighted && sweeps.some((s) => !close(s, 360 / N, 0.05))) out.push(`${label}: Sektoren nicht gleich: ${sweeps.map((s) => s.toFixed(2))}`);
      if (weighted && sweeps.every((s) => close(s, sweeps[0], 0.05))) out.push(`${label}: Gewichte, aber alle Sektoren gleich`);
    } else if (pic.s === 'streifen') {
      const vb = (/viewBox="0 0 (\d+) (\d+)"/.exec(svg) || []).slice(1).map(Number);
      let x = 0; const ws = [];
      ps.forEach((e, i) => {
        const rx = Number(attr(e, 'x')), w = Number(attr(e, 'width')), h = Number(attr(e, 'height')), y = Number(attr(e, 'y'));
        if (!close(rx, x, 0.01)) out.push(`${label}: Streifen ${i} beginnt bei ${rx}, nicht bei ${x}`);
        if (y !== 0 || h !== vb[1]) out.push(`${label}: Streifen ${i} Höhe`);
        x = rx + w; ws.push(w);
      });
      if (!close(x, vb[0], 0.01)) out.push(`${label}: Streifen zusammen ${x} statt ${vb[0]}`);
      if (!weighted && ws.some((w) => !close(w, vb[0] / N, 0.001))) out.push(`${label}: Streifen nicht gleich breit: ${ws}`);
      if (!weighted && ws.some((w) => Math.abs(w - Math.round(w)) > 1e-9)) out.push(`${label}: Streifenbreite nicht ganzzahlig: ${ws}`);
      if (weighted && ws.every((w) => close(w, ws[0], 0.01))) out.push(`${label}: Gewichte, aber alle Streifen gleich`);
    } else if (pic.s === 'tafel' || pic.s === 'menge') {
      const ell = pic.s === 'menge';
      let cell = null;
      ps.forEach((e, i) => {
        const r = Math.floor(i / pic.cols), c = i % pic.cols;
        if (!ell) {
          const x = Number(attr(e, 'x')), y = Number(attr(e, 'y')), w = Number(attr(e, 'width')), h = Number(attr(e, 'height'));
          if (cell === null) cell = w;
          if (w !== h || w !== cell || x !== c * cell || y !== r * cell) out.push(`${label}: Feld ${i} nicht im Raster (${x},${y},${w},${h})`);
        } else {
          const cx = Number(attr(e, 'cx')), cy = Number(attr(e, 'cy')), rx = Number(attr(e, 'rx')), ry = Number(attr(e, 'ry'));
          if (cell === null) cell = [rx, ry];
          const sz = Number(/viewBox="0 0 (\d+) (\d+)"/.exec(svg)[1]) / pic.cols;
          if (rx !== cell[0] || ry !== cell[1] || !close(cx, c * sz + sz / 2, 0.01) || !close(cy, r * sz + sz / 2, 0.01) || rx * 2 > sz || ry * 2 > sz) out.push(`${label}: Brötchen ${i} nicht im Raster`);
        }
      });
      const vb = (/viewBox="0 0 (\d+) (\d+)"/.exec(svg) || []).slice(1).map(Number);
      if (!ell && (vb[0] !== pic.cols * cell || vb[1] !== pic.rows * cell)) out.push(`${label}: Rahmen passt nicht zum Raster`);
    }
    return out;
  };

  /* ---------- Bruchstrahl aus der Zeichenkette ---------- */
  const lineCheck = (t, label) => {
    const out = [];
    const svg = SV.renderLine(t.line);
    const ticks = svg.match(/<line class="bf-tick[^>]*\/>/g) || [];
    const xs = ticks.map((e) => Number(attr(e, 'x1')));
    const labs = (svg.match(/<text class="bf-lab"[^>]*>(\d+)<\/text>/g) || []).map((e) => Number(/>(\d+)</.exec(e)[1]));
    const N = t.line.span * t.line.n;
    if (xs.length !== N + 1) out.push(`${label}: ${xs.length} Teilstriche statt ${N + 1}`);
    const step = (xs[xs.length - 1] - xs[0]) / N;
    xs.forEach((x, i) => { if (!close(x, xs[0] + i * step, 0.02)) out.push(`${label}: Teilstrich ${i} nicht gleich weit`); });
    ticks.forEach((e, i) => { const major = / major"/.test(e); if (major !== (i % t.line.n === 0)) out.push(`${label}: Teilstrich ${i} Hauptstrich falsch`); });
    if (labs.join() !== Array.from({ length: t.line.span + 1 }, (_, i) => i).join()) out.push(`${label}: Beschriftung ${labs}`);
    if (t.line.arrow !== undefined) {
      const ar = /class="bf-arrow" data-i="(\d+)" d="M([\d.]+) /.exec(svg);
      if (!ar || Number(ar[1]) !== t.line.arrow || !close(Number(ar[2]), xs[t.line.arrow], 0.02)) out.push(`${label}: Pfeil nicht auf dem Teilstrich`);
      if (/class="bf-q"/.test(svg) === false) out.push(`${label}: Fragezeichen fehlt`);
      if (t.line.arrow % t.line.n === 0) out.push(`${label}: Pfeil liegt auf einer Beschriftung`);
    }
    if (t.ui === 'mark') {
      const i = Number(t.a[0]), v = tokOf(t.show);
      if (!v) out.push(`${label}: show kein Bruch`);
      else if (v[0] * BV(t.line.n) !== BV(i) * v[1]) out.push(`${label}: Teilstrich ${i} gehört nicht zu ${t.show}`);
      if (i % t.line.n === 0) out.push(`${label}: Ziel liegt auf einer Beschriftung`);
    }
    return out;
  };

  /* ---------- falsche Antworten, die nie angenommen werden dürfen ---------- */
  const rightOf = (t) => {
    if (t.ui === 'paint') { const lock = t.pics[0].lock || []; return lock.concat(Array.from({ length: SV.count(t.pics[0]) }, (_, i) => i).filter((i) => !lock.includes(i)).slice(0, Number(t.a[0]) - lock.length)); }
    if (t.ui === 'mark') return t.a[0];
    return t.a;
  };
  const wrongOf = (t) => {
    if (t.ui === 'choice') return t.opts.filter((o) => o !== t.a);
    if (t.ui === 'cmp') return ['<', '=', '>'].filter((s) => s !== t.a);
    if (t.ui === 'sort') { const r = t.a.slice().reverse(); const sw = t.a.slice(); [sw[0], sw[1]] = [sw[1], sw[0]]; return [r, sw].filter((x) => JSON.stringify(x) !== JSON.stringify(t.a)); }
    if (t.ui === 'paint') {
      const right = rightOf(t), N = SV.count(t.pics[0]), lock = t.pics[0].lock || [], out = [];
      const free = Array.from({ length: N }, (_, i) => i).filter((i) => !right.includes(i));
      if (right.length - lock.length >= 2) out.push(right.slice(0, -1)); // eins zu wenig
      if (free.length) out.push(right.concat([free[0]])); // eins zu viel
      if (lock.length) out.push(right.filter((i) => !lock.includes(i) || i !== lock[0])); // gesperrtes Teil fehlt
      out.push(right.concat([N])); out.push(right.concat([-1])); out.push(right.map(String)); out.push([]); out.push(right.concat([right[0]]));
      return out;
    }
    if (t.ui === 'mark') { const N = t.line.span * t.line.n, i = Number(t.a[0]); return [i - 1, i + 1, 0, N].filter((x) => x !== i).map(String); }
    const out = [];
    t.a.forEach((x, i) => {
      const up = t.a.slice(), dn = t.a.slice(), ten = t.a.slice();
      up[i] = String(Number(x) + 1); out.push(up);
      if (Number(x) - 1 >= 0) { dn[i] = String(Number(x) - 1); out.push(dn); }
      ten[i] = String(Number(x) * 10); out.push(ten);
    });
    if (t.a.length === 2) out.push([t.a[1], t.a[0]]);
    return out.filter((w) => w.join('|') !== t.a.join('|'));
  };

  /* ---------- Rechtschreibung und Satzbau der Texte ---------- */
  const strings = (t) => [t.q, t.tip, t.note, t.show, typeof t.a === 'string' ? t.a : null].concat(t.opts || [], t.items || [], t.cmp || [], Array.isArray(t.a) ? t.a : []).filter((x) => typeof x === 'string');
  const BADSPELL = /\b(Haelfte|Zaehler|Broetchen|Baeckerei|groesser|Groesse|fuer|ueber|waehle|Faerbe|faerbe|gefaerbt|Stueck|Stuecke|gross|grosse|Bruechen|Bruch(e|es)n)\b/;
  const textBad = (t, label) => {
    const out = [];
    strings(t).forEach((s) => {
      if (BADSPELL.test(s)) out.push(`${label}: Schreibweise „${BADSPELL.exec(s)[0]}“ in ${s.slice(0, 50)}`);
      if (/\b1 Ganze\b(?!s)/.test(s) || /\b([2-9]|\d\d+) Ganzes\b/.test(s)) out.push(`${label}: Ganzes/Ganze falsch: ${s.slice(0, 60)}`);
      if (/\b1 Hälften\b/.test(s) || /\b([2-9]|\d\d+) Hälfte\b/.test(s)) out.push(`${label}: Hälfte/Hälften falsch: ${s.slice(0, 60)}`);
      if (/\b1 Teile\b/.test(s) || /\b([2-9]|\d\d+) Teil\b(?!e)/.test(s)) out.push(`${label}: Teil/Teile falsch: ${s.slice(0, 60)}`);
      if (/[A-Za-zÄÖÜäöüß0-9]\s[.,!;:]/.test(s) || /\w \?$/.test(s)) out.push(`${label}: Leerzeichen vor Satzzeichen: ${s.slice(0, 60)}`);
      if (/ {2}|\t/.test(s)) out.push(`${label}: doppelte Leerzeichen: ${s.slice(0, 60)}`);
      if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s)) out.push(`${label}: Emoji im Text: ${s.slice(0, 40)}`);
    });
    if (!/[.?!“]$/.test(t.q) && t.ui !== 'pad') out.push(`${label}: Frage ohne Satzzeichen am Ende: ${t.q}`);
    if (!/^[A-ZÄÖÜ0-9{]/.test(t.q)) out.push(`${label}: Satz beginnt klein: ${t.q}`);
    if (!/[.?!]$/.test(t.tip)) out.push(`${label}: Tipp ohne Satzzeichen am Ende: ${t.tip}`);
    return out;
  };

  const picsOf = (t) => (t.pics || []);
  for (const s of B.SKILLS) {
    const means = []; total[s.id] = 0;
    if (!s.title || !s.icon || s.levels.length !== 8 || s.levels.some((x) => x.length < 15)) bad.push(s.id + ': Titel/Symbol/8 Stufenbeschreibungen fehlen');
    for (let lv = 1; lv <= 8; lv++) {
      let sum = 0; const seen = new Set(), kinds = {};
      for (let i = 0; i < n; i++) {
        let t;
        try { t = B.gen(s.id, lv); } catch (e) { bad.push(`${s.id}${lv} gen ${e.message}`); continue; }
        total[s.id]++;
        seen.add(JSON.stringify([t.q, t.opts, t.items, t.cmp, t.pics, t.line]));
        kinds[t.k] = (kinds[t.k] || 0) + 1;
        // Altersgemäß: kein Strahl mit nur einem Strich zwischen 0 und Ende, ab Stufe 2 kein bloßes Antippen einer Kreishälfte
        if (t.line && t.line.span * t.line.n <= 2) bad.push(`${s.id}${lv} [Strahl] nur ein Strich: ${t.q}`);
        if (s.id === 'brfaerben' && lv >= 2 && t.pics.some((x) => x.s === 'kreis' && x.n === 2)) bad.push(`${s.id}${lv} [Hälfte] halbierter Kreis: ${t.q}`);
        const L = `${s.id}${lv}/${t.k}`;
        if (t.skill !== s.id || t.lv !== lv || t.key !== s.id) bad.push(`${L} Kopf`);
        const l = B.lint(t); if (l.length) { bad.push(`${L} lint ${l.join()} ${t.q}`); continue; }
        const v = B.verify(t); if (v.length) bad.push(`${L} verify ${v.join()} ${t.q}`);
        let sol; try { sol = B.solve(t); } catch (e) { sol = 'FEHLER ' + e.message; }
        if (JSON.stringify(sol) !== JSON.stringify(t.a)) bad.push(`${L} Lösung ${t.q} → ${JSON.stringify(t.a)} ≠ ${JSON.stringify(sol)}`);
        const b = B.build(s.id, t.k, t.p);
        if (b.q !== t.q || JSON.stringify(b.a) !== JSON.stringify(t.a) || JSON.stringify(b.opts) !== JSON.stringify(t.opts) || JSON.stringify(b.pics) !== JSON.stringify(t.pics) || JSON.stringify(b.line) !== JSON.stringify(t.line) || b.ui !== t.ui) bad.push(`${L} Wiederaufbau weicht ab ${t.q}`);
        if (JSON.stringify(JSON.parse(JSON.stringify(t.p))) !== JSON.stringify(t.p)) bad.push(`${L} p nicht als JSON speicherbar`);
        if (!B.check(t, rightOf(t))) bad.push(`${L} richtige Antwort nicht angenommen ${t.q}`);
        for (const w of wrongOf(t)) if (B.check(t, w)) bad.push(`${L} falsche Antwort angenommen ${t.q} ${JSON.stringify(w)}`);
        // Auswahl: genau eine richtige; bei Brüchen nie zwei gleichwertige (sonst gäbe es zwei richtige Antworten)
        if (t.ui === 'choice') {
          if (t.opts.length < 2 || new Set(t.opts).size !== t.opts.length || t.opts.filter((o) => o === t.a).length !== 1) bad.push(`${L} Auswahl nicht eindeutig ${JSON.stringify(t.opts)}`);
          const tk = t.opts.map(tokOf);
          if (tk.every(Boolean)) for (let i1 = 0; i1 < tk.length; i1++) for (let j = i1 + 1; j < tk.length; j++) if (sameVal(tk[i1], tk[j])) bad.push(`${L} zwei gleichwertige Antworten ${t.opts[i1]} = ${t.opts[j]}: ${t.q}`);
          if (tk.every(Boolean) && tk.some((x) => x[1] < 2n || x[1] > 12n)) bad.push(`${L} Nenner außerhalb ${JSON.stringify(t.opts)}`);
          // der Tipp verrät die Antwort nicht (weder Text noch ein gleichwertiger Bruch)
          if (t.tip.includes(t.a)) bad.push(`${L} Tipp enthält die Antwort ${t.a}`);
          const ta = tokOf(t.a);
          if (ta) (t.tip.match(/\{\d+\/\d+\}/g) || []).forEach((x) => { const y = tokOf(x); if (y && sameVal(y, ta)) bad.push(`${L} Tipp enthält einen Bruch mit dem Wert der Antwort ${x}`); });
        }
        if (t.ui === 'pad' || t.ui === 'paint') {
          const qn = ((t.q + ' ' + (t.note || '')).match(/\d+/g) || []); // Zahlen der Frage (auch Zähler und Nenner der gezeigten Brüche) darf der Tipp nennen
          const tn = (t.tip.match(/\d+/g) || []);
          t.a.forEach((x) => { if (tn.includes(x) && !qn.includes(x)) bad.push(`${L} Tipp enthält die Antwort ${x}: ${t.tip}`); });
        }
        if (t.ui === 'pad' && t.a.length === 2) {
          const f = /weniger als (\d+) stehen/.exec(t.note || '');
          if (!f) bad.push(`${L} Hinweis zu zwei Feldern fehlt oder passt nicht: ${t.note}`);
          else {
            if (Number(t.a[1]) >= Number(f[1])) bad.push(`${L} Rest nicht kleiner als der Nenner`);
            if (Number(t.a[0]) > 0 && B.check(t, [String(Number(t.a[0]) - 1), String(Number(t.a[1]) + Number(f[1]))])) bad.push(`${L} nicht normierte Eingabe gilt: ${t.q}`);
          }
        }
        if (t.ui === 'pad') { const rest = t.q.replace(/\{\d+\/\d+\}/g, ''); if (/,\d/.test(rest)) bad.push(`${L} Dezimalzahl im Text (kommt in diesem Spiel nicht vor): ${t.q}`); if (/%/.test(t.q)) bad.push(`${L} Prozent im Text: ${t.q}`); }
        // Bilder: Geometrie aus der Zeichenkette; ungleiche Teile nur bei „Gleich groß?“ und dann mit eindeutiger Antwort
        picsOf(t).forEach((p, pi) => {
          geometry(p, `${L} Bild ${pi}`).forEach((m) => bad.push(m));
          if (p.w) {
            if (t.k !== 'gleich') bad.push(`${L} ungleiche Teile außerhalb von „Gleich groß?“`);
            else if (t.a !== 'Nein') bad.push(`${L} ungleiche Teile, aber Antwort ${t.a}`);
          }
          if (t.ui === 'paint' && ((p.s === 'kreis' && p.n > 8) || (p.s === 'streifen' && p.n > 6) || (p.s === 'tafel' && (p.cols > 5 || p.rows > 3)) || p.s === 'menge')) bad.push(`${L} zum Antippen zu fein: ${JSON.stringify(p)}`);
          if (t.ui === 'paint' && (p.on || []).length) bad.push(`${L} Färbe-Bild ist schon gefärbt (nur lock erlaubt)`);
        });
        if (t.k === 'gleich' && t.a === 'Ja' && picsOf(t).some((p) => p.w)) bad.push(`${L} Ja bei ungleichen Teilen`);
        if (t.line) lineCheck(t, L).forEach((m) => bad.push(m));
        textBad(t, L).forEach((m) => bad.push(m));
        sum += B.metric(t);
      }
      means.push(sum / n);
      rows.push([s.id, lv, seen.size, Math.round(sum / n * 10) / 10, JSON.stringify(kinds)]);
      if (seen.size < 15) bad.push(`${s.id}${lv} nur ${seen.size} verschiedene Aufgaben`);
      // Lücken: jede Art dieser Stufe liefert in 80 Versuchen mindestens 15 brauchbare Aufgaben
      for (const [f, spec] of B.LV[s.id][lv - 1]) {
        let ok = 0;
        for (let i = 0; i < 80; i++) { let pl = null; try { pl = B.GEN[f](lv, spec); } catch (e) { bad.push(`${s.id}${lv} ${f} wirft ${e.message}`); break; } if (pl) ok++; }
        if (ok < 15) bad.push(`${s.id}${lv} Lücke: ${f} ${JSON.stringify(spec).slice(0, 60)} liefert nur ${ok}/80`);
      }
    }
    mono.push({ id: s.id, rho: Math.round(spear(means) * 100) / 100, drop: Math.round(Math.max(...means.slice(1).map((v, i) => means[i] - v)) * 10) / 10, span: Math.round((means[7] - means[0]) * 10) / 10 });
  }

  /* ---- von Hand gerechnete Aufgaben: der unabhängige Löser muss genau diese Antwort liefern ---- */
  const OPT3 = ['der Zähler', 'der Nenner', 'der Bruchstrich'];
  const H = [
    ['name', { pics: [{ s: 'kreis', n: 8, on: [0, 1, 2] }], opts: ['{3/8}', '{3/5}', '{1/8}', '{3/6}'] }, '{3/8}'],
    ['name', { pics: [{ s: 'streifen', n: 6, on: [2, 3] }], opts: ['{2/6}', '{2/5}', '{1/6}'] }, '{2/6}'],
    ['name', { pics: [{ s: 'tafel', rows: 2, cols: 3, on: [0, 1, 2, 3] }], opts: ['{4/6}', '{4/5}', '{2/6}'] }, '{4/6}'],
    ['name', { pics: [{ s: 'menge', rows: 2, cols: 5, on: [0, 1, 2] }], opts: ['{3/10}', '{3/7}', '{7/10}'] }, '{3/10}'],
    ['nameimp', { pics: [{ s: 'kreis', n: 4, on: [0, 1, 2] }, { s: 'kreis', n: 4, on: [0, 1] }], opts: ['{5/4}', '{5/8}', '{2/4}'] }, '{5/4}'],
    ['wort', { q: 'Eine Torte wird in 6 gleich große Stücke geteilt. Wie heißt ein Stück?', pics: [{ s: 'kreis', n: 6, on: [0] }], opts: ['ein Fünftel', 'ein Sechstel', 'die Hälfte'] }, 'ein Sechstel'],
    ['tw', { q: 'Wie heißt die Zahl über dem Bruchstrich bei {3/5}?', opts: OPT3 }, 'der Zähler'], ['tw', { q: 'Wie heißt die Zahl unter dem Bruchstrich bei {3/5}?', opts: OPT3 }, 'der Nenner'],
    ['tz', { q: 'Welche Zahl ist der Nenner von {5/8}?', opts: ['3', '5', '8', '9'] }, '8'], ['tz', { q: 'Welche Zahl ist der Zähler von {5/8}?', opts: ['3', '5', '8', '9'] }, '5'],
    ['ts', { q: 'Was sagt der Zähler bei {2/8}?', opts: ['2 dieser Teile sind gemeint.', '1 Teil ist gemeint.'] }, '2 dieser Teile sind gemeint.'],
    ['ts', { q: 'Was sagt der Nenner bei {2/8}?', opts: ['Das Ganze ist in 8 gleich große Teile geteilt.', 'Das Ganze ist in 2 gleich große Teile geteilt.'] }, 'Das Ganze ist in 8 gleich große Teile geteilt.'],
    ['gleich', { q: 'Ist hier {1/4} der Pizza gefärbt?', pics: [{ s: 'kreis', n: 4, on: [0] }] }, 'Ja'],
    ['gleich', { q: 'Ist hier {1/3} des Blechkuchens gefärbt?', pics: [{ s: 'streifen', n: 3, on: [0], w: [1, 1, 2] }] }, 'Nein'],
    ['gleich', { q: 'Ist hier {1/4} der Pizza gefärbt?', pics: [{ s: 'kreis', n: 5, on: [0] }] }, 'Nein'],
    ['faerb', { q: 'Färbe {3/4} der Torte.', pics: [{ s: 'kreis', n: 8, on: [] }] }, ['6']],
    ['faerb', { q: 'Färbe {2/3} der Schokoladentafel.', pics: [{ s: 'tafel', rows: 2, cols: 3, on: [] }] }, ['4']],
    ['faerb', { q: 'Die Schokoladentafel soll zu {3/4} gefärbt sein. Färbe die fehlenden Stücke.', pics: [{ s: 'tafel', rows: 3, cols: 4, on: [], lock: [0, 1] }] }, ['9']],
    ['cn', { cmp: ['{3/8}', '{5/8}'], pics: [] }, '<'], ['cn', { cmp: ['{7/4}', '{5/4}'], pics: [] }, '>'], ['cz', { cmp: ['{1/3}', '{1/5}'], pics: [] }, '>'],
    ['chalf', { cmp: ['{3/6}', '{1/2}'], pics: [] }, '='], ['chalf', { cmp: ['{1/2}', '{2/3}'], pics: [] }, '<'],
    ['cg', { cmp: ['{2/4}', '{4/8}'], pics: [{ s: 'kreis', n: 4, on: [0, 1] }, { s: 'kreis', n: 8, on: [0, 1, 2, 3] }] }, '='],
    ['cg', { cmp: ['{5/6}', '{7/8}'], pics: [] }, '<'], ['cg', { cmp: ['{3/10}', '{1/3}'], pics: [] }, '<'],
    ['ord', { q: 'Ordne die Brüche. Beginne mit dem kleinsten Bruch.', items: ['{4/5}', '{3/5}', '{2/5}'] }, ['{2/5}', '{3/5}', '{4/5}']],
    ['ord', { q: 'Ordne die Brüche. Beginne mit dem größten Bruch.', items: ['{1/3}', '{1/5}', '{1/2}', '{1/4}'] }, ['{1/2}', '{1/3}', '{1/4}', '{1/5}']],
    ['ord', { q: 'Ordne die Brüche. Beginne mit dem kleinsten Bruch.', items: ['{5/4}', '{3/4}', '{7/4}', '{1/4}'] }, ['{1/4}', '{3/4}', '{5/4}', '{7/4}']],
    ['gr', { q: 'Wandle um: {1/2} l = ? ml' }, ['500']], ['gr', { q: 'Wandle um: {3/4} l = ? ml' }, ['750']], ['gr', { q: 'Wandle um: {1/4} h = ? min' }, ['15']], ['gr', { q: 'Wandle um: {3/4} h = ? min' }, ['45']],
    ['gr', { q: 'Wandle um: {1/2} min = ? s' }, ['30']], ['gr', { q: 'Wandle um: {3/4} kg = ? g' }, ['750']], ['gr', { q: 'Wandle um: {1/4} km = ? m' }, ['250']], ['gr', { q: 'Wandle um: {1/2} € = ? ct' }, ['50']],
    ['gr', { q: 'Wandle um: {1/4} m = ? cm' }, ['25']], ['gr', { q: 'Wandle um: {1/5} l = ? ml' }, ['200']], ['gr', { q: 'Wandle um: {3/10} kg = ? g' }, ['300']], ['gr', { q: 'Wandle um: {1/3} h = ? min' }, ['20']],
    ['an', { q: 'Berechne: {3/4} von 20 Brötchen = ? Brötchen' }, ['15']], ['an', { q: 'Berechne: {3/5} von 35 m = ? m' }, ['21']], ['an', { q: 'Berechne: {1/2} von 20 = ?' }, ['10']], ['an', { q: 'Berechne: {1/8} von 40 € = ? €' }, ['5']],
    ['anw', { q: 'Eine Torte kostet 72 €. Mia zahlt {3/4} des Preises. Wie viel Euro zahlt sie? Antwort: ? €' }, ['54']],
    ['restm', { q: 'Die Bäckerin backt 65 Muffins. {2/5} davon verkauft sie am Vormittag. Wie viele Muffins bleiben übrig? Antwort: ? Muffins' }, ['39']],
    ['restm', { q: 'Eine Torte kostet 80 €. Mia zahlt {2/5} des Preises. Wie viel Euro muss noch bezahlt werden? Antwort: ? €' }, ['48']],
    ['gesamt', { q: 'Ein Stück macht {3/10} einer Torte aus und wiegt 240 g. Wie viel wiegt die ganze Torte? Antwort: ? g' }, ['800']],
    ['gesamt', { q: 'Mohnbrötchen machen {1/6} aller Brötchen aus. Das sind 12 Brötchen. Wie viele Brötchen sind es insgesamt? Antwort: ? Brötchen' }, ['72']],
    ['gzv', { q: 'Wie viele Drittel sind 3 Ganze? Antwort: ? Drittel' }, ['9']], ['gzv', { q: 'Wie viele Zehntel sind 1 Ganzes? Antwort: ? Zehntel' }, ['10']], ['gzv', { q: 'Wie viele Hälften sind 4 Ganze? Antwort: ? Hälften' }, ['8']],
    ['gganz', { q: 'Wie viele Ganze sind {15/5}? Antwort: ? Ganze' }, ['3']], ['gganz', { q: 'Wie viele Ganze sind {16/8}? Antwort: ? Ganze' }, ['2']],
    ['gmix', { q: '{5/3} sind ? Ganze und ? Drittel.' }, ['1', '2']], ['gmix', { q: '{11/4} sind ? Ganze und ? Viertel.' }, ['2', '3']], ['gmix', { q: '{7/4} sind ? Ganze und ? Viertel.', pics: [{ s: 'kreis', n: 4, on: [0, 1, 2, 3] }, { s: 'kreis', n: 4, on: [0, 1, 2] }] }, ['1', '3']],
    ['gback', { q: '1 Ganzes und 7 Zehntel sind wie viele Zehntel? Antwort: ? Zehntel' }, ['17']], ['gback', { q: '2 Ganze und 3 Viertel sind wie viele Viertel? Antwort: ? Viertel' }, ['11']], ['gback', { q: '1 Ganzes und 1 Hälfte sind wie viele Hälften? Antwort: ? Hälften' }, ['3']],
    ['rg', { q: 'Die gefärbten Stücke sind gegessen. Welcher Bruchteil der Torte ist noch da?', pics: [{ s: 'kreis', n: 8, on: [0, 1, 2] }], opts: ['{5/8}', '{3/8}', '{5/3}', '{3/5}'] }, '{5/8}'],
    ['rg', { q: 'Mia hat {3/10} gegessen. Welcher Bruchteil ist noch da?', pics: [], opts: ['{7/10}', '{3/10}', '{7/3}'] }, '{7/10}'],
    ['lies', { q: 'Welche Bruchzahl zeigt der Pfeil?', line: { span: 2, n: 4, arrow: 5 }, opts: ['{5/4}', '{5/8}', '{6/4}', '{4/5}'] }, '{5/4}'],
    ['lies', { q: 'Welche Bruchzahl zeigt der Pfeil?', line: { span: 1, n: 5, arrow: 3 }, opts: ['{3/5}', '{3/4}', '{2/5}'] }, '{3/5}'],
    ['setze', { q: 'Wo liegt {3/4} auf dem Bruchstrahl?', line: { span: 1, n: 4 } }, ['3']], ['setze', { q: 'Wo liegt {1/2} auf dem Bruchstrahl?', line: { span: 2, n: 4 } }, ['2']], ['setze', { q: 'Wo liegt {5/4} auf dem Bruchstrahl?', line: { span: 2, n: 4 } }, ['5']],
    ['setze', { q: 'Wo liegt {2/8} auf dem Bruchstrahl?', line: { span: 1, n: 4 } }, ['1']], ['setze', { q: 'Wo liegt {6/4} auf dem Bruchstrahl?', line: { span: 2, n: 2 } }, ['3']], ['setze', { q: 'Wo liegt {2/3} auf dem Bruchstrahl?', line: { span: 2, n: 6 } }, ['4']],
  ];
  const hand = [];
  H.forEach(([k, o, a]) => { let sol; try { sol = B.solve(Object.assign({ k }, o)); } catch (e) { sol = 'FEHLER ' + e.message; } if (JSON.stringify(sol) !== JSON.stringify(a)) hand.push(`${k} ${o.q || JSON.stringify(o.cmp || o.pics)} → ${JSON.stringify(sol)} ≠ ${JSON.stringify(a)}`); });
  /* ---- Gegenprobe: unsinnige oder zweideutige Aufgaben muss der Löser ablehnen (nie raten) ---- */
  const REJ = [
    ['gr', { q: 'Wandle um: {1/2} l = ? g' }], ['gr', { q: 'Wandle um: {1/3} l = ? ml' }], ['gr', { q: 'Wandle um: {1/2} kg = ? ml' }], ['gr', { q: 'Wandle um: {1/2} Brötchen = ? g' }], ['gr', { q: 'Wandle um: {1/7} l = ? ml' }],
    ['an', { q: 'Berechne: {1/3} von 10 = ?' }], ['an', { q: 'Berechne: {1/4} von 22 m = ? m' }], ['an', { q: 'Berechne: 3 von 12 = ?' }],
    ['anw', { q: 'Eine Torte kostet 50 €. Mia zahlt {1/3} des Preises. Wie viel Euro zahlt sie? Antwort: ? €' }],
    ['gesamt', { q: 'Ein Stück macht {3/4} einer Torte aus und wiegt 10 g. Wie viel wiegt die ganze Torte? Antwort: ? g' }],
    ['gganz', { q: 'Wie viele Ganze sind {7/3}? Antwort: ? Ganze' }], ['gmix', { q: '{6/3} sind ? Ganze und ? Drittel.' }], ['gzv', { q: 'Wie viele Ecken sind 3 Ganze? Antwort: ? Ecken' }],
    ['gback', { q: '1 Ganzes und 5 Fünftel sind wie viele Fünftel? Antwort: ? Fünftel' }], ['gmix', { q: '{7/4} sind ? Ganze und ? Viertel.', pics: [{ s: 'kreis', n: 4, on: [0, 1, 2, 3] }, { s: 'kreis', n: 4, on: [0, 1] }] }],
    ['cn', { cmp: ['{3/8}', '{5/8}'], pics: [{ s: 'kreis', n: 8, on: [0, 1] }, { s: 'kreis', n: 8, on: [0, 1, 2, 3, 4] }] }], ['cn', { cmp: ['{3/8}'], pics: [] }], ['cg', { cmp: ['{2/4}', '{4/8}'], pics: [{ s: 'kreis', n: 4, on: [0, 1], w: [1, 1, 1, 2] }, { s: 'kreis', n: 8, on: [0, 1, 2, 3] }] }],
    ['name', { pics: [{ s: 'kreis', n: 4, on: [0, 1] }], opts: ['{1/2}', '{2/4}', '{1/4}'] }], ['name', { pics: [{ s: 'streifen', n: 4, on: [0], w: [1, 1, 1, 2] }], opts: ['{1/4}', '{1/3}'] }],
    ['name', { pics: [{ s: 'kreis', n: 8, on: [0, 1] }], opts: ['{2/5}', '{3/8}'] }], ['wort', { q: 'Eine Torte wird in 6 gleich große Stücke geteilt. Wie heißt ein Stück?', pics: [{ s: 'kreis', n: 5, on: [0] }], opts: ['ein Sechstel', 'ein Fünftel'] }],
    ['tw', { q: 'Wie heißt die Zahl bei {3/5}?', opts: OPT3 }], ['tz', { q: 'Welche Zahl ist von {5/8}?', opts: ['5', '8'] }], ['ts', { q: 'Was sagt der Bruchstrich bei {2/8}?', opts: ['2 dieser Teile sind gemeint.'] }],
    ['gleich', { q: 'Ist hier {1/4} der Pizza gefärbt?', pics: [{ s: 'streifen', n: 4, on: [0], w: [20, 21, 21, 21] }] }],
    ['faerb', { q: 'Färbe {1/3} der Torte.', pics: [{ s: 'kreis', n: 8, on: [] }] }], ['faerb', { q: 'Färbe {1/2} der Torte.', pics: [{ s: 'kreis', n: 4, on: [], w: [1, 1, 1, 2] }] }],
    ['faerb', { q: 'Die Schokoladentafel soll zu {1/4} gefärbt sein. Färbe die fehlenden Stücke.', pics: [{ s: 'tafel', rows: 3, cols: 4, on: [], lock: [0, 1, 2] }] }],
    ['ord', { q: 'Ordne die Brüche. Beginne mit dem kleinsten Bruch.', items: ['{1/2}', '{2/4}', '{3/4}'] }], ['ord', { q: 'Ordne die Brüche.', items: ['{1/2}', '{1/4}', '{3/4}'] }],
    ['rg', { q: 'Mia hat {3/10} gegessen. Welcher Bruchteil ist noch da?', pics: [], opts: ['{7/10}', '{3/10}', '{14/20}'] }],
    ['lies', { q: 'Welche Bruchzahl zeigt der Pfeil?', line: { span: 1, n: 4 }, opts: ['{1/4}', '{1/3}'] }], ['lies', { q: 'Welche Bruchzahl zeigt der Pfeil?', line: { span: 1, n: 4, arrow: 2 }, opts: ['{1/2}', '{2/4}'] }],
    ['setze', { q: 'Wo liegt {1/3} auf dem Bruchstrahl?', line: { span: 1, n: 4 } }], ['setze', { q: 'Wo liegt {5/4} auf dem Bruchstrahl?', line: { span: 1, n: 4 } }], ['setze', { q: 'Wo liegt {1/1} auf dem Bruchstrahl?', line: { span: 1, n: 4 } }],
    ['unbekannt', { q: 'Frage ohne Art' }],
  ];
  const rejected = [];
  REJ.forEach(([k, o]) => { let r = 'KEIN FEHLER'; try { r = JSON.stringify(B.solve(Object.assign({ k, opts: [], items: [], cmp: [], pics: [] }, o))); } catch (e) { r = null; } if (r !== null) rejected.push(`${k} ${o.q || JSON.stringify(o.cmp)} wurde nicht abgelehnt: ${r}`); });

  /* ---- Bruchnamen und Sprechweise (von Hand) ---- */
  const facts = [];
  const NAMES = { 2: ['die Hälfte', 'Hälften'], 3: ['ein Drittel', 'Drittel'], 4: ['ein Viertel', 'Viertel'], 5: ['ein Fünftel', 'Fünftel'], 6: ['ein Sechstel', 'Sechstel'], 8: ['ein Achtel', 'Achtel'], 10: ['ein Zehntel', 'Zehntel'] };
  if (JSON.stringify(SV.NAMES) !== JSON.stringify(NAMES)) facts.push('Bruchnamen weichen von der Handliste ab: ' + JSON.stringify(SV.NAMES));
  Object.keys(NAMES).forEach((d) => { if (B.rat.BRNAME[NAMES[d][0]] !== Number(d) || B.rat.PLUR[NAMES[d][1]] !== Number(d)) facts.push(`Löser-Tabelle zu ${d}`); });
  const SAYS = [[1, 2, 'ein halb'], [3, 4, 'drei Viertel'], [1, 4, 'ein Viertel'], [2, 3, 'zwei Drittel'], [1, 3, 'ein Drittel'], [5, 8, 'fünf Achtel'], [7, 10, 'sieben Zehntel'], [1, 5, 'ein Fünftel'], [5, 6, 'fünf Sechstel'], [3, 2, 'drei halbe'], [9, 8, 'neun Achtel'], [1, 10, 'ein Zehntel']];
  SAYS.forEach(([a, b, w]) => { if (SV.say(a, b) !== w) facts.push(`Sprechweise ${a}/${b}: „${SV.say(a, b)}“ statt „${w}“`); });
  if (SV.spoken('Berechne: {3/4} von 20 = ?') !== 'Berechne: drei Viertel von 20 = ?') facts.push('spoken: ' + SV.spoken('Berechne: {3/4} von 20 = ?'));
  if (SV.plain('Ist {1/4} gefärbt?') !== 'Ist 1/4 gefärbt?') facts.push('plain');
  if (SV.tokens('{1/2} und {3/4}').map((x) => x.a + '/' + x.b).join() !== '1/2,3/4') facts.push('tokens');
  extra.say = SAYS.length;
  extra.hand = H.length; extra.rej = REJ.length;
  return { rows, bad, mono, total, hand, rejected, facts, extra };
};
