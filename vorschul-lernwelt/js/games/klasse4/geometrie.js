/* ==========================================================================
   Station „Geometrie“ (Klasse 4): Oberfläche der zwei eigenen Aufgabentypen und Anmeldung beim Stationsrahmen (js/games/gym/_rahmen.js).
   Rechnen, Zeichnungen, Aufgaben und Texte kommen aus geo-kern.js, geo-svg.js und geo-tasks.js (dort steht auch, was jedes Feld einer Aufgabe
   bedeutet). Aussehen: css/k4-geometrie.css.

   geo-zellen  Kästchen füllen (tippen oder darüberziehen), Höhen im Bauplan hochzählen, Säulen einer Ansicht antippen
   geo-punkte  Strecken von Punkt zu Punkt (der Zug läuft weiter, bis er sich schließt oder das Kind absetzt) oder Geraden durch zwei Punkte
   geo-wahl    Auswahl des Rahmens mit Bildern als Antworten: gleich große Bilder in Spalten
   geo-tippen  „Antippen im Bild“ des Rahmens, so groß gezeichnet, dass jedes Feld mindestens 44 px hat
   Farben wie in den Texten: Vorgabe blau, eigene Zeichnung orange, falsche Teile orange gestrichelt, Lösung grün gestrichelt, Achse violett.
   Alle Zeichnungen tragen ihre Größe in Kästchen (--geo-b, --geo-h); das CSS legt fest, wie groß ein Kästchen ist (--geo-u). So sind Vorlage und
   Zeichenfeld beim Maßstab gleich groß gerastert.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const K = LT.k4.geo.kern;
  const S = LT.k4.geo.svg;
  const A = LT.k4.geo.tasks;

  /* ======================= Gemeinsames ======================= */
  /** Mit dem Tipp nach einem Fehler rutscht das Feld nach unten: Ein doppelter Tipp auf „Fertig“ träfe dann ein Kästchen oder einen Punkt. Kurz nimmt das Feld nichts an, so lange wie der Rahmen. */
  const ruhig = (w) => { const reset = w.reset; w.reset = (res) => { reset.call(w, res); [w.view, w.el].forEach((n) => LT.k4.settle(n, 500)); }; return w; };
  const type = (name, widget) => G.type(name, Object.assign({}, A.types[name], { widget: (t, api) => ruhig(widget(t, api)) }));
  const knopf = (cls, text, act, on) => el('button.' + cls, { type: 'button', 'data-act': act, on: { click: on } }, text);
  /** Maße einer Zeichnung in Kästchen an das svg schreiben */
  const bemasst = (s) => { const v = /viewBox="([^"]+)"/.exec(s)[1].split(' ').map(Number), z = (x) => Math.round(x / S.U * 1000) / 1000; return s.replace('<svg ', `<svg style="--geo-b:${z(v[2])};--geo-h:${z(v[3])}" `); };
  /** Zeichenfeld-Vorlage unten so weit kürzen, wie die Figur leer lässt (spart am Handy Höhe, das Kästchenmaß bleibt) */
  function gekuerzt(s) {
    const P = /<polygon[^>]* points="([^"]+)"/.exec(s), v = /viewBox="([^"]+)"/.exec(s)[1].split(' ').map(Number);
    if (!P) return s;
    const alt = v[3] + 2 * v[1], neu = Math.min(alt, Math.max(...P[1].split(' ').map((p) => Number(p.split(',')[1]))) + S.U);
    return s.replace(/viewBox="[^"]+"/, `viewBox="${v[0]} ${v[1]} ${v[2]} ${neu - 2 * v[1]}"`)
      .replace(/<line x1="(\d+)" y1="(\d+)" x2="(\d+)" y2="(\d+)"\/>/g, (z, x1, y1, x2, y2) => (y1 === y2 ? (Number(y1) > neu ? '' : z) : z.replace(`y2="${alt}"`, `y2="${neu}"`)));
  }
  /** Hinweis statt Fehlversuch, solange die Eingabe nicht fertig ist. „Es geht noch mit weniger Würfeln“ gilt nur beim ersten Mal. */
  function abgeben(t, api) {
    let gesagt = false;
    return (given) => {
      const h = A.hinweis(t, given), wenige = !!(t.regel && t.regel.wenigste);
      if (h && !(wenige && gesagt)) {
        gesagt = true;
        api.hint(h);
        return;
      }
      api.submit(given);
    };
  }
  /** Pfeiltasten wandern im Gitter, nur ein Element ist mit Tab erreichbar. feld(x, y) → Element oder null */
  function wandern(box, breite, hoehe, feld, start) {
    let hier = start;
    const setze = (p) => { const alt = feld(hier[0], hier[1]), neu = feld(p[0], p[1]); if (!neu) return; if (alt) alt.setAttribute('tabindex', '-1'); neu.setAttribute('tabindex', '0'); hier = p; };
    setze(start);
    box.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      for (let x = hier[0] + d[0], y = hier[1] + d[1]; x >= 0 && y >= 0 && x < breite && y < hoehe; x += d[0], y += d[1]) if (feld(x, y)) { setze([x, y]); feld(x, y).focus({ preventScroll: false }); return; }
    });
    return setze;
  }
  const legende = () => el('div.geo-legende', el('span.is-mein', 'deine Zeichnung'), el('span.is-soll', 'Lösung'));
  const eindeutig = (t) => ['genau', 'stuecke', 'geraden'].includes(t.regel.art);

  /* ======================= Kästchen antippen ======================= */
  type('geo-zellen', (t, api) => {
    const T = A.types['geo-zellen'], saeulen = t.darstellung === 'saeulen', reihen = saeulen ? t.max : t.zeilen;
    const menge = (s) => new Set(s ? K.lies(s).map(K.key) : []), vor = menge(t.fest), leer = menge(t.gesperrt), zu = (k) => vor.has(k) || leer.has(k);
    const ziehbar = saeulen || (t.max === 1 && !t.neu); // sonst hieße Ziehen nichts, und die Seite soll sich darüber scrollen lassen
    const wert = new Map(), bad = new Set(), felder = new Map(); // wert: 'x,y' → Zahl; bei Säulen 'x,0' → Höhe
    let reihe = [], locked = false, soll = null;
    const zahl = (k) => wert.get(k) || 0;
    const text = () => Array.from({ length: t.zeilen }, (_, y) => Array.from({ length: t.spalten }, (__, x) => zahl(x + ',' + y)).join('')).join('/');
    const alsMap = (s) => { const m = new Map(); s.split('/').forEach((z, y) => z.split('').forEach((c, x) => { if (Number(c)) m.set(x + ',' + y, Number(c)); })); return m; };

    /* --- Aufbau: data-zelle = 'Spalte,Reihe' (oben links 0,0), bei Säulen 'Spalte,Höhe' (unten 1) --- */
    const gitter = el('div.geo-zellen' + (saeulen ? '.is-saeulen' : '') + (ziehbar ? '.is-ziehbar' : '') + (t.max > 1 && !saeulen ? '.is-plan' : ''), { role: 'group', 'aria-label': saeulen ? 'Ansicht zum Ausfüllen' : 'Kästchenfeld', style: { gridTemplateColumns: `repeat(${t.spalten}, var(--geo-u))` } });
    const name = (x, y) => x + ',' + (saeulen ? t.max - y : y);
    for (let y = 0; y < reihen; y++) for (let x = 0; x < t.spalten; x++) {
      const b = el('button.geo-zelle', { type: 'button', tabindex: '-1', 'data-zelle': name(x, y), on: { click: (e) => { if (gezogen && e.detail) return; gehe([x, y]); tippe(x, y); } } });
      felder.set(x + ',' + y, b);
      gitter.appendChild(b);
    }
    if (t.achse) gitter.appendChild(el('i.geo-achslinie.is-' + t.achse.art, { 'aria-hidden': 'true', style: t.achse.art === 's' ? { left: `calc(${t.achse.c} * var(--geo-u) - 2px)` } : { top: `calc(${t.achse.c} * var(--geo-u) - 2px)` } }));
    const frei = (x, y) => { const b = felder.get(x + ',' + y); return b && (saeulen || !zu(x + ',' + y)) ? b : null; };
    const erstes = () => { for (let y = 0; y < reihen; y++) for (let x = 0; x < t.spalten; x++) if (frei(x, y)) return [x, y]; return [0, 0]; };
    const gehe = wandern(gitter, t.spalten, reihen, frei, saeulen ? [0, reihen - 1] : erstes());

    /* --- Eingabe --- */
    function setze(k, n) {
      reihe = reihe.filter((q) => q !== k);
      if (n) { wert.set(k, n); reihe.push(k); } else wert.delete(k);
      while (t.neu && reihe.length > t.neu) wert.delete(reihe.shift()); // ein weiteres Kästchen: das älteste wandert
      if (t.neu) bad.clear(); else bad.delete(k);
    }
    function tippe(x, y) {
      if (locked) return;
      if (saeulen) { const k = x + ',0', h = t.max - y; setze(k, zahl(k) === h ? h - 1 : h); } else {
        const k = x + ',' + y;
        if (zu(k)) return;
        setze(k, (zahl(k) + 1) % (t.max + 1));
      }
      paint();
    }
    /* Ziehen: Das erste Kästchen entscheidet, ob gefüllt oder geleert wird. Ein Antippen ohne Bewegung läuft über click. */
    let zug = null, gezogen = false;
    const ort = (e) => { const r = gitter.getBoundingClientRect(), g = (v, a, b, n) => Math.floor((v - a) / ((b - a) / n)); return [g(e.clientX, r.left, r.right, t.spalten), g(e.clientY, r.top, r.bottom, reihen)]; };
    const drin = ([x, y]) => x >= 0 && y >= 0 && x < t.spalten && y < reihen;
    if (ziehbar) {
      const male = ([x, y]) => { if (!drin([x, y])) return; if (saeulen) setze(x + ',0', t.max - y); else if (!zu(x + ',' + y) && !!zahl(x + ',' + y) !== zug.an) setze(x + ',' + y, zug.an ? 1 : 0); };
      gitter.addEventListener('pointerdown', (e) => { gezogen = false; if (locked || !e.isPrimary || e.button) return; const p = ort(e); if (drin(p)) zug = { id: e.pointerId, p, an: !zahl(p.join()) }; });
      gitter.addEventListener('pointermove', (e) => {
        if (!zug || e.pointerId !== zug.id || locked) return;
        const p = ort(e), [a, b] = zug.p, n = Math.max(Math.abs(p[0] - a), Math.abs(p[1] - b));
        if (!n) return;
        if (!gezogen) { gezogen = true; try { gitter.setPointerCapture(e.pointerId); } catch (err) { /* ältere Geräte */ } male(zug.p); }
        for (let i = 1; i <= n; i++) male([a + Math.round((p[0] - a) * i / n), b + Math.round((p[1] - b) * i / n)]); // schnelle Bewegungen lassen kein Kästchen aus
        zug.p = p;
        paint();
      });
      ['pointerup', 'pointercancel'].forEach((n) => gitter.addEventListener(n, (e) => { if (zug && e.pointerId === zug.id) zug = null; }));
    }

    /* --- Knöpfe und Anzeige --- */
    const HILFE = saeulen ? 'Tippe die Höhe jeder Säule an.' : t.max > 1 ? 'Antippen zählt hoch: 0 bis 3.' : t.neu ? 'Tippe ein freies Kästchen an.' : 'Tippe Kästchen an oder ziehe darüber.';
    const senden = abgeben(t, api);
    const go = knopf('gy-go', 'Fertig', 'done', () => { if (!locked && reihe.length) senden(text()); });
    const leeren = t.neu ? null : knopf('geo-neben', 'Leeren', 'leeren', () => { if (locked) return; wert.clear(); reihe = []; bad.clear(); paint(); });
    const fuss = el('div.geo-fuss', el('div.geo-hilfe', HILFE), el('div.geo-knoepfe', leeren, go));
    const box = el('div.geo-seite', el('div.geo-zeichenfeld.is-zellen', { style: { '--geo-n': String(t.spalten) } }, t.beschriftung ? el('span.geo-rand', t.beschriftung.oben) : null, gitter, t.beschriftung ? el('span.geo-rand', t.beschriftung.unten) : null), fuss);
    function paint() {
      felder.forEach((b, ort1) => {
        const [x, y] = ort1.split(',').map(Number), k = saeulen ? x + ',0' : ort1, h = t.max - y;
        const n = zahl(k), voll = saeulen ? n >= h : !!n, s = soll ? soll.get(k) || 0 : 0, loesung = !!soll && (saeulen ? s >= h : t.max > 1 ? !zu(k) : !!s);
        const falsch = voll && (soll ? eindeutig(t) || !!t.neu : bad.has(k)) && !loesung;
        b.classList.toggle('geo-vorgabe', vor.has(k));
        b.classList.toggle('is-gesperrt', leer.has(k));
        b.classList.toggle('geo-eingabe', voll && !loesung && (!soll || falsch));
        b.classList.toggle('geo-loesung', loesung);
        b.classList.toggle('is-bad', falsch || (!soll && t.max > 1 && !saeulen && bad.has(k)));
        if (t.max > 1 && !saeulen) {
          U.clear(b);
          b.classList.toggle('is-null', !(soll ? s : n));
          b.appendChild(document.createTextNode(String(soll ? s : n)));
          if (soll && n !== s && eindeutig(t)) b.appendChild(el('s.geo-alt', String(n))); // was das Kind dort hatte
        }
        b.setAttribute('aria-disabled', locked || zu(k) ? 'true' : 'false');
        b.setAttribute('aria-label', saeulen ? `Säule ${x + 1}, Höhe ${h}: ${voll ? 'gefüllt' : 'leer'}` : `Reihe ${y + 1}, Spalte ${x + 1}: ` + (vor.has(k) ? 'gegeben' : leer.has(k) ? 'gesperrt' : t.max > 1 ? 'Höhe ' + n : n ? 'gefüllt' : 'leer'));
      });
      gitter.classList.toggle('is-zu', locked);
      go.disabled = locked || !reihe.length;
      if (leeren) leeren.disabled = locked || !reihe.length;
    }
    paint();
    return {
      el: box,
      reset(res) { bad.clear(); res.wrong.forEach((k) => bad.add(k)); paint(); },
      lock(on) { locked = !!on; zug = null; paint(); },
      reveal() {
        bad.clear();
        soll = alsMap(T.solution(t));
        U.clear(fuss);
        if (t.max === 1 && (eindeutig(t) || t.neu)) fuss.appendChild(legende());
        paint();
      },
      auto(given) {
        if (locked) return;
        wert.clear(); reihe = [];
        alsMap(given === undefined ? T.solution(t) : given).forEach((n, k) => setze(k, n));
        paint();
        go.click();
      },
    };
  });

  /* ======================= Gitterpunkte verbinden ======================= */
  type('geo-punkte', (t, api) => {
    const T = A.types['geo-punkte'], F = S.FARBEN, b = t.breite, h = t.hoehe, geraden = t.modus === 'geraden', einzig = geraden && !!t.geraden;
    const gleich = (p, q) => p[0] === q[0] && p[1] === q[1], mal = (p) => [p[0] * S.U, p[1] * S.U], quer = (p, q) => S.schnitt(p, q, b, h);
    const strich = (s, cls, farbe, w, art) => S.linie(mal(s[0]), mal(s[1]), cls, farbe, w, art);
    const selbe = (s, r) => (geraden ? K.gerade(s[0], s[1]) === K.gerade(r[0], r[1]) : (gleich(s[0], r[0]) && gleich(s[1], r[1])) || (gleich(s[0], r[1]) && gleich(s[1], r[0])));
    let zuege = [], von = null, bad = [], vorher = [], locked = false, soll = null;

    /* --- festes Bild: Gitter, Vorgaben, Namen, Punkte; die eigene Zeichnung liegt in .geo-dyn --- */
    const gegeben = (t.geraden || []).map((g) => quer(g.p, g.q));
    let fest = '', namen = '', punkte = '';
    (t.vorgabe || []).forEach((v) => { fest += strich(v, 'geo-vorgabe', F.vorgabe, 4.5); });
    gegeben.forEach((g) => { fest += strich(g, 'geo-vorgabe', F.vorgabe, 4); });
    (t.achsen || []).forEach((a) => {
      const q = { s: [[a.c, 0], [a.c, h]], w: [[0, a.c], [b, a.c]] }[a.art] || [0, 1].map((x) => [x, a.art === 'd' ? x + a.c : a.c - x]);
      fest += strich(S.schnitt(q[0], q[1], b, h, 0.35), 'geo-achse', F.achse, 3.5, '12 6 2 6');
    });
    (t.geraden || []).forEach((g, i) => { if (g.name) namen += S.geradenName(g, b, h, gegeben.filter((x, j) => j !== i)); });
    (t.punkte || []).forEach((v) => { namen += S.punkt(v.p, v.name, gegeben.concat(t.vorgabe || [])); });
    if (t.start) namen += `<circle class="geo-start" cx="${t.start[0] * S.U}" cy="${t.start[1] * S.U}" r="8" fill="${F.linie}"/>`;
    for (let y = 0; y <= h; y++) for (let x = 0; x <= b; x++) {
      const [cx, cy] = mal([x, y]), n = (t.punkte || []).find((v) => gleich(v.p, [x, y]));
      punkte += `<g data-hit="${x},${y}" role="button" tabindex="-1" aria-label="${n ? `Punkt ${n.name}, ` : t.start && gleich(t.start, [x, y]) ? 'Startpunkt, ' : ''}Reihe ${y + 1}, Spalte ${x + 1}">`
        + `<rect x="${cx - S.U / 2}" y="${cy - S.U / 2}" width="${S.U}" height="${S.U}" fill="transparent"/><circle class="geo-ring" cx="${cx}" cy="${cy}" r="12"/><circle class="geo-gitterpunkt" cx="${cx}" cy="${cy}" r="4"/></g>`;
    }
    // Rand: Platz für überstehende Geraden und für jeden Namen, der außerhalb des Gitters steht
    const luft = geraden || t.achsen ? 23 : 17, rand = { l: luft, o: luft, r: luft, u: luft };
    (namen.match(/<text [^>]*>/g) || []).forEach((x) => { const [px, py] = ['x', 'y'].map((k) => Number(new RegExp(` ${k}="([^"]+)"`).exec(x)[1])); rand.l = Math.max(rand.l, 12 - px); rand.r = Math.max(rand.r, px + 12 - b * S.U); rand.o = Math.max(rand.o, 18 - py); rand.u = Math.max(rand.u, py + 9 - h * S.U); });
    const bild = el('div.geo-zeichenfeld.is-punkte');
    bild.innerHTML = bemasst(S.svg('eingabe', -rand.l, -rand.o, b * S.U + rand.r, h * S.U + rand.u, 'Zeichenfeld', S.gitter(b, h) + fest + '<g class="geo-dyn"></g>' + namen + punkte).replace('role="img"', 'role="group"'));
    const dyn = bild.querySelector('.geo-dyn'), hits = new Map();
    bild.querySelectorAll('[data-hit]').forEach((g) => hits.set(g.getAttribute('data-hit'), g));
    const gehe = wandern(bild, b + 1, h + 1, (x, y) => hits.get(x + ',' + y) || null, t.start || [0, 0]);

    /* --- Eingabe --- */
    const merke = () => { vorher.push({ zuege: zuege.slice(), von }); };
    /** Endet hier schon eine andere Linie? Dann ist der Zug zu Ende und das Kind setzt von selbst ab. */
    const endet = (p, s) => zuege.concat(t.vorgabe || []).some((z) => z !== s && (gleich(z[0], p) || gleich(z[1], p)));
    function tippe(p) {
      if (locked) return;
      merke();
      if (!von) von = p;
      else if (gleich(von, p)) von = null;
      else {
        const s = [von, p], n = zuege.length;
        zuege = zuege.filter((r) => !selbe(r, s)); // dieselbe Linie noch einmal: sie verschwindet
        const neu = zuege.length === n;
        if (neu) { if (einzig) zuege = []; zuege.push(s); }
        von = geraden || !neu || endet(p, s) ? null : p;
      }
      bleibt();
      paint();
    }
    /** Markiert bleibt nur, was noch dasteht */
    function bleibt() {
      const da = geraden ? zuege.map((s) => K.gerade(s[0], s[1])) : Array.from(K.stuecke(zuege));
      bad = bad.filter((k) => da.includes(k));
    }
    const wahl = (g) => { const p = g.getAttribute('data-hit').split(',').map(Number); gehe(p); tippe(p); };
    bild.addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('[data-hit]'); if (g) wahl(g); });
    bild.addEventListener('keydown', (e) => { const g = (e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-hit]'); if (g) { e.preventDefault(); e.stopPropagation(); wahl(g); } });

    /* --- Knöpfe und Anzeige --- */
    const hilfe = () => (geraden
      ? (von ? 'Tippe den zweiten Punkt an.' : !zuege.length ? 'Tippe zwei Punkte an. Die Gerade läuft durch beide.' : einzig ? 'Zwei neue Punkte ersetzen deine Gerade.' : 'Für eine weitere Gerade: wieder zwei Punkte antippen.')
      : von ? (zuege.length ? 'Zeichne weiter. Zum Absetzen tippst du den orangen Punkt noch einmal an.' : 'Tippe den nächsten Punkt an.')
        : zuege.length ? 'Weiter geht es an jedem Punkt.' : 'Tippe von Punkt zu Punkt. So entsteht deine Figur.');
    const sagt = el('div.geo-hilfe');
    const zurueck = knopf('geo-neben', 'Rückgängig', 'zurueck', () => { if (locked || !vorher.length) return; ({ zuege, von } = vorher.pop()); bleibt(); paint(); });
    const leeren = knopf('geo-neben', 'Leeren', 'leeren', () => { if (locked) return; merke(); zuege = []; von = null; bad = []; paint(); });
    const senden = abgeben(t, api);
    const go = knopf('gy-go', 'Fertig', 'done', () => { if (!locked && zuege.length) senden(zuege.map((s) => s.map((p) => p.slice()))); });
    const fuss = el('div.geo-fuss', sagt, el('div.geo-knoepfe', zurueck, leeren, go));
    const box = el('div.geo-seite', bild, fuss);
    /** falsche Teile: weiß unterlegt, orange gestrichelt */
    const falsche = (l) => (geraden ? [] : l.map(K.stueckPunkte).map((P) => [P[0], P[P.length - 1]])).map((s) => strich(s, 'geo-weiss', F.papier, 7) + strich(s, 'geo-eingabe is-bad', F.eingabe, 4.5, '7 8')).join('');
    function paint() {
      let s = '';
      const falsch = (z) => bad.includes(K.gerade(z[0], z[1]));
      if (!soll) zuege.forEach((z) => { const x = geraden && falsch(z); s += strich(geraden ? quer(z[0], z[1]) : z, 'geo-eingabe' + (x ? ' is-bad' : ''), F.eingabe, 4.5, x ? '9 8' : ''); });
      else if (eindeutig(t) && geraden) zuege.filter(falsch).forEach((z) => { s += strich(quer(z[0], z[1]), 'geo-eingabe is-bad', F.eingabe, 3.5, '3 8'); });
      s += falsche(bad);
      if (soll) soll.forEach((z) => { const l = geraden ? quer(z[0], z[1]) : z; s += strich(l, 'geo-weiss', F.papier, 7) + strich(l, 'geo-loesung', F.loesung, 5, '10 7'); });
      dyn.innerHTML = s;
      hits.forEach((g, k) => { const an = !!von && von.join() === k; g.classList.toggle('is-von', an); g.setAttribute('aria-pressed', an ? 'true' : 'false'); });
      bild.classList.toggle('is-zu', locked);
      sagt.textContent = hilfe();
      zurueck.disabled = locked || !vorher.length;
      leeren.disabled = locked || (!zuege.length && !von);
      go.disabled = locked || !zuege.length;
    }
    paint();
    return {
      el: box,
      reset(res) { bad = res.wrong.slice(); von = null; paint(); },
      lock(on) { locked = !!on; if (locked) von = null; paint(); },
      reveal() {
        bad = zuege.length ? T.check(t, zuege).wrong.slice() : [];
        von = null; soll = T.solution(t);
        U.clear(fuss);
        if (bad.length) fuss.appendChild(legende());
        paint();
      },
      auto(given) {
        if (locked) return;
        zuege = (given === undefined ? T.solution(t) : given).map((s) => s.map((p) => p.slice()));
        von = null; bad = [];
        paint();
        go.click();
      },
    };
  });

  /* ======================= Bilder als Antworten, Antippen im Bild: Typen des Rahmens mit eigener Größe ======================= */
  G.type('geo-wahl', Object.assign({}, G.types.choice, {
    widget(t, api) {
      const w = G.types.choice.widget(t, api), v = /viewBox="([^"]+)"/.exec(t.options[0].svg)[1].split(' ').map(Number);
      w.el.classList.add('geo-wahl', 'n' + t.options.length);
      if (t.k === 'quadernetz') w.el.classList.add('is-breit');
      w.el.style.setProperty('--geo-form', String(Math.round(v[2] / v[3] * 100) / 100));
      return ruhig(w);
    },
  }));
  G.type('geo-worte', Object.assign({}, G.types.choice)); // vier oder sechs kurze Antworten: immer zwei Spalten, nie 3 + 1
  G.type('geo-tippen', Object.assign({}, G.types.tap, { widget: (t, api) => ruhig(G.types.tap.widget(t, api)) }));
  const GLEICH = ['bild-wahl', 'deckungsgleich', 'umfang-vergleich']; // hier vergleicht das Kind Größen: Vorlage und Antworten im selben Maß

  /** Aufgabe aus geo-tasks.js für die Oberfläche: Zeichnungen bekommen ihre Maße, Bilder zum Wählen und Antippen den eigenen Typ */
  function anzeigen(t) {
    if (!t) return t;
    if (t.pic) t.pic = bemasst(t.type === 'geo-punkte' || t.svg ? gekuerzt(t.pic) : t.pic);
    if (t.svg) { t.svg = bemasst(t.svg); t.type = 'geo-tippen'; }
    if (t.type === 'input') (t.fields || [t]).forEach((f) => { if (!f.keys && f.form === 'int') f.keys = []; }); // nur Anzahlen und Längen: eine Taste für das Vorzeichen stört
    if (t.type === 'choice') {
      if (t.options.every((o) => o.svg)) {
        t.type = 'geo-wahl';
        const [p, o] = [t.pic, t.options[0].svg].map((x) => x && /viewBox="([^"]+)"/.exec(x)[1].split(' ').map(Number));
        if (GLEICH.includes(t.k)) t.pic = t.pic.replace('style="', `style="--geo-form:${Math.round(o[2] / o[3] * 100) / 100};--geo-teil:${Math.round(p[2] / o[2] * 1000) / 1000};`).replace('class="geo-svg', 'class="geo-svg geo-gleich');
      } else if (t.options.length % 2 === 0 && t.options.every((o) => o.text.length <= 22)) t.type = 'geo-worte';
    }
    return t;
  }
  const karte = (c) => (c.pic ? Object.assign({}, c, { pic: bemasst(c.pic) }) : c);

  /* ======================= Station ======================= */
  G.station({
    id: 'geometrie', title: 'Geometrie', icon: '📐', grade: 4, area: 'mathe4', card: karte(A.card), parent: A.parent,
    skills: A.skills.map((s) => Object.assign({}, s, { card: karte(s.card), gen: (lv, R, fix) => anzeigen(s.gen(lv, R, fix)) })),
  });
  // Die Sprechblase wiederholt beim Vorlesen nur die Frage und läge auf dem Tablet über Tipp und Antworten: css/k4-geometrie.css blendet sie aus
  const spiel = LT.games.geometrie, aufgabe = spiel.task;
  spiel.task = (ctx) => {
    document.body.classList.add('geo-run');
    ctx.onCleanup(() => document.body.classList.remove('geo-run'));
    return aufgabe(ctx);
  };
})();
