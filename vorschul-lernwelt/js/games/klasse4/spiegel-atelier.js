/* ==========================================================================
   Spiel „Spiegel-Atelier“ ❄️ (Mal-Atelier, Klasse 4, kreativ).

   Freies Malen mit Spiegelung: Mandala-Modus (6 oder 8 Spiegelachsen, oder sechs-/achtfaches Drehen) und links–rechts. Der Finger malt
   einen Strich, das Bild entsteht gleichzeitig in allen Spiegelbildern. 16 Farben, fünf Pinselbreiten, Farbstift, Regenbogen- und
   Verlaufsstift, Radierer, Papier (hell, nachtblau, schwarz, sand), Zurück/Wiederholen, Löschen (mit Rückfrage). Acht Plätze (Bilder).

   Speichern: Jeder Strich wird am Strichende sofort als Kurzcode abgelegt (profile.k4.gallery.at, LT.k4.mal.at.add: Speichern +
   Sicherung sofort), auch beim Verlassen, Wechsel der App und Ablauf der Zeit (kreativ: sanftes Ende, vorher gespeichert).
   Leistung: gemalt wird nur der neue Streckenabschnitt (kein Neuzeichnen je Bewegung), die Zeichenfläche ist höchstens 1100 Pixel
   groß (devicePixelRatio ≤ 2); neu gezeichnet wird nur bei Zurück, Größenänderung und Öffnen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const M = K.mal;
  const A = M.at;
  const NS = 'http://www.w3.org/2000/svg';

  const MAX_PX = 1100;
  const TOOL_INFO = { p: ['Stift', '🖊️'], r: ['Regenbogen', '🌈'], v: ['Verlauf', '✨'], e: ['Radierer', '🧽'] };
  const prefs = { tool: 'p', col: 7, size: 1, sym: 3, tab: 'color' }; // gemerkt, solange die App offen ist

  /** Kleines Zeichen für eine Spiegelung (SVG). */
  function symIcon(sym) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-16 -16 32 32');
    s.setAttribute('class', 'sa-symicon');
    s.setAttribute('aria-hidden', 'true');
    let h = '';
    const line = (a) => `<line x1="${(-13 * Math.sin(a)).toFixed(2)}" y1="${(13 * Math.cos(a)).toFixed(2)}" x2="${(13 * Math.sin(a)).toFixed(2)}" y2="${(-13 * Math.cos(a)).toFixed(2)}"/>`;
    if (sym === 0) h = '<circle cx="0" cy="0" r="9" fill="none"/><line x1="-9" y1="9" x2="9" y2="-9"/>';
    else if (sym === 1) h = '<line x1="0" y1="-14" x2="0" y2="14" stroke-dasharray="3 2"/><path d="M-3 -8 q-9 8 0 16 M3 -8 q9 8 0 16" fill="none"/>';
    else if (sym === 2 || sym === 3) { const n = sym === 2 ? 6 : 8; for (let k = 0; k < n; k++) h += line((Math.PI * k) / n); }
    else { const n = sym === 4 ? 6 : 8; h = '<circle cx="0" cy="0" r="2.5"/>'; for (let k = 0; k < n; k++) { const a = (2 * Math.PI * k) / n; h += `<circle cx="${(9.5 * Math.sin(a)).toFixed(2)}" cy="${(-9.5 * Math.cos(a)).toFixed(2)}" r="3.2"/>`; } }
    s.innerHTML = `<g stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="currentColor">${h}</g>`;
    return s;
  }
  /** Blasse Hilfslinien der Spiegelachsen über der Zeichenfläche. */
  function guideSVG(sym) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 1000 1000');
    s.setAttribute('class', 'sa-guide');
    s.setAttribute('aria-hidden', 'true');
    let h = '';
    const ax = (a) => `<line x1="${Math.round(500 - 520 * Math.sin(a))}" y1="${Math.round(500 + 520 * Math.cos(a))}" x2="${Math.round(500 + 520 * Math.sin(a))}" y2="${Math.round(500 - 520 * Math.cos(a))}"/>`;
    if (sym === 1) h = ax(0);
    else if (sym === 2 || sym === 3) { const n = sym === 2 ? 6 : 8; for (let k = 0; k < n; k++) h += ax((Math.PI * k) / n); }
    else if (sym === 4 || sym === 5) h = '<circle cx="500" cy="500" r="14"/>';
    s.innerHTML = `<g stroke="currentColor" stroke-width="3" stroke-dasharray="14 12" fill="none">${h}</g>`;
    return s;
  }

  const dpr = () => Math.max(1, Math.min(2, window.devicePixelRatio || 1));

  /* Vorschau-Bilder der Plätze: ein volles Bild kostet beim Zeichnen am meisten (bis 15 000 Strecken in bis zu 16 Spiegelungen). Darum merkt sich die
     App die fertige Vorschau je Platz (Kennzeichen aus Strichen, Papier und Größe) und zeichnet nur, was sich geändert hat – und eine Vorschau nach der
     anderen (zwischen zwei Vorschauen kann die Oberfläche reagieren), nicht alle acht auf einmal. */
  const thumbCache = new Map();
  let thumbQueue = Promise.resolve();
  A.thumbDraws = 0; // Zähler für die Tests: wie oft wirklich neu gezeichnet wurde
  const thumbSig = (slot, px) => { const l = A.live(slot); return [px, l.length, l.length ? l[l.length - 1].id : '', A.bytes(slot), A.paperOf(slot)].join('|'); };
  function fillThumb(canvas, index, slot, px) {
    canvas.width = px; canvas.height = px;
    const g = canvas.getContext('2d');
    const sig = thumbSig(slot, px);
    const hit = thumbCache.get(index);
    if (hit && hit.sig === sig) { g.drawImage(hit.canvas, 0, 0); return; }
    g.fillStyle = A.PAPERS[A.paperOf(slot)].c;
    g.fillRect(0, 0, px, px);
    thumbQueue = thumbQueue.then(() => new Promise((done) => setTimeout(() => {
      try {
        if (!canvas.isConnected) return;
        const again = thumbCache.get(index);
        if (again && again.sig === sig) { g.drawImage(again.canvas, 0, 0); return; }
        A.thumbDraws++;
        const c = document.createElement('canvas');
        A.thumb(slot, c, px);
        thumbCache.set(index, { sig, canvas: c });
        g.drawImage(c, 0, 0);
      } catch (e) { /* egal */ } finally { done(); }
    }, 0)));
  }

  LT.registerGame({
    id: 'spiegel-atelier',
    area: 'werkstatt',
    kind: 'kreativ',
    title: 'Spiegel-Atelier',
    icon: '❄️',
    type: 'free',
    levels: 1,
    grade: 4,
    stages: ['klasse4'],
    noDemo: true,
    parent: {
      skill: 'Kreativität, Symmetrie und Muster',
      goal: 'Ihr Kind malt frei mit Spiegelung: Ein Strich entsteht gleichzeitig in allen Spiegelbildern (Mandala mit 6 oder 8 Achsen, Drehsymmetrie, links–rechts). So erlebt es Achsen- und Drehsymmetrie, wie sie im Mathematik-Lehrplan der 4. Klasse vorkommen (Symmetrie, Muster), und gestaltet selbst Farben und Formen. Es gibt 8 Plätze für Bilder; jeder Strich wird sofort gespeichert.',
      levels: ['Freies Malen: 16 Farben, 5 Pinselbreiten, Stift, Regenbogen, Verlauf, Radierer; Spiegelung aus, links–rechts, 6 oder 8 Achsen, 6- oder 8-faches Drehen; 4 Papierfarben; 8 Bilder'],
      tip: 'Fragen Sie: „Wie viele Spiegelbilder hat dein Strich?“ und „Was passiert, wenn du die Achsen änderst?“ Zählen Sie gemeinsam die Spiegelachsen. Zum Aufbewahren hilft ein Bildschirmfoto der Großansicht.',
    },

    play(ctx) {
      return new Promise((resolve) => {
        let finished = false;
        let ed = null; // aktueller Editor
        const overlays = new Set();
        const flush = () => { if (ed) ed.commit(); };
        ctx.onCleanup(() => { flush(); overlays.forEach((o) => o.remove()); ed = null; });
        ctx.listen(document, 'visibilitychange', () => { if (document.hidden) flush(); });
        ctx.listen(window, 'pagehide', flush);
        // Kein Seitenzoom per Zwei-Finger-Geste im ganzen Atelier (Werkzeugleiste, Rand): iOS meldet gesturestart, sonst sorgt touch-action im Stil dafür
        ['gesturestart', 'gesturechange'].forEach((n) => ctx.listen(ctx.stage, n, (e) => e.preventDefault()));

        function finish() {
          if (finished) return;
          flush();
          finished = true;
          LT.sfx.play('win');
          const any = [...Array(A.SLOTS).keys()].some((i) => !A.isEmpty(A.read(i)));
          ctx.say(any ? 'Wunderschön! Deine Bilder sind gespeichert.' : 'Bis bald! Das Atelier wartet auf dich.').then(() => resolve({}));
        }
        const track = (ov) => { overlays.add(ov); const rm = ov.remove; ov.remove = function () { overlays.delete(ov); rm.call(ov); }; return ov; };
        const screen = (cls, scroll) => {
          flush();
          ed = null;
          U.clear(ctx.stage);
          ctx.stage.className = 'stage sa-stage' + (scroll ? ' scroll' : '') + (cls ? ' ' + cls : '');
          ctx.stage.removeAttribute('style');
        };

        /* ---------- Plätze ---------- */
        function showSlots(first) {
          screen('sa-slots-stage', true);
          const grid = el('div.sa-grid');
          for (let i = 0; i < A.SLOTS; i++) {
            const slot = A.read(i);
            const empty = A.isEmpty(slot);
            let thumb;
            if (empty) thumb = el('span.sa-empty', { style: { background: A.PAPERS[A.paperOf(slot)].c } }, el('b', '＋'));
            else { const c = el('canvas.sa-thumb'); fillThumb(c, i, slot, 240); thumb = c; }
            const n = A.live(slot).length;
            const card = el('button.sa-card' + (empty ? '.is-empty' : ''), { type: 'button', 'data-slot': String(i), 'aria-label': empty ? `Platz ${i + 1}: leer, neues Bild` : `Platz ${i + 1}: Bild mit ${n} Strichen` },
              el('span.sa-thumbwrap', thumb), el('span.sa-card-name', `Bild ${i + 1}`), el('span.sa-card-sub', empty ? 'Neu' : `${n} ${n === 1 ? 'Strich' : 'Striche'}`));
            card.addEventListener('click', () => { LT.sfx.play('click'); openEditor(i); });
            grid.appendChild(card);
          }
          const done = el('button.sa-btn.sa-primary', { type: 'button', 'data-act': 'done', on: { click: () => { LT.sfx.play('click'); finish(); } } }, U.emoji('✅'), el('span', 'Fertig'));
          ctx.stage.append(el('div.sa-pick', el('div.sa-top', el('h2.sa-title', 'Spiegel-Atelier'), el('div.sa-top-btns', done)), grid));
          ctx.instruct(first ? 'Such dir einen Platz zum Malen aus. Dein Strich wird in allen Spiegelbildern gemalt.' : 'Welches Bild möchtest du malen?');
          ctx.testSolve(() => solveTest());
        }

        /* ---------- Malen ---------- */
        function openEditor(index) {
          screen('sa-edit-stage');
          const dp = dpr();
          let slot = A.read(index);
          let paper = A.paperOf(slot);
          const redo = []; // zurückgenommene Züge (je ein Feld aus Kurzcodes; nur in dieser Sitzung)
          let snapCv = null, snap = null; // Bild der Fläche VOR dem letzten Zug (Zurück braucht dann kein Neuzeichnen)
          let tool = prefs.tool, col = prefs.col, size = prefs.size, sym = prefs.sym;
          let cur = null; // Strich im Aufbau { st, pointerId }
          let strokes = A.decoded(slot);
          let px = 0;
          let warned = false;

          const canvas = el('canvas.sa-canvas', { 'aria-label': 'Zeichenfläche. Mit dem Finger malen.', role: 'img' });
          const g2 = canvas.getContext('2d');
          const guide = el('div.sa-guidewrap');
          const wrap = el('div.sa-canvaswrap', canvas, guide);
          const area = el('div.sa-area', wrap);

          const setPaperStyle = () => { wrap.style.background = A.PAPERS[paper].c; wrap.dataset.paper = paper === 0 || paper === 3 ? 'light' : 'dark'; };
          const setGuide = () => { U.clear(guide); if (sym) guide.appendChild(guideSVG(sym)); };

          /* Größe: Fläche quadratisch einpassen, Rückseite höchstens 1100 px, devicePixelRatio ≤ 2 */
          function fit() {
            const w = area.clientWidth, h = area.clientHeight;
            if (!w || !h) return;
            const s = Math.floor(Math.min(w, h, 900));
            wrap.style.width = s + 'px';
            wrap.style.height = s + 'px';
            const want = Math.min(MAX_PX, Math.max(200, Math.round(s * dp)));
            if (want !== px) { px = want; canvas.width = px; canvas.height = px; snap = null; redraw(); }
          }
          function redraw() {
            if (!px) return;
            A.drawAll(g2, strokes, px / A.SIZE, px, px);
            if (cur) A.draw(g2, cur.st, px / A.SIZE);
          }

          /* Zeichnen eines Strichs */
          const toUnits = (ev) => {
            const r = canvas.getBoundingClientRect();
            return [((ev.clientX - r.left) / r.width) * A.SIZE, ((ev.clientY - r.top) / r.height) * A.SIZE];
          };
          function takeSnap() {
            try {
              if (!px) return;
              if (!snapCv) snapCv = document.createElement('canvas');
              if (snapCv.width !== px) { snapCv.width = px; snapCv.height = px; }
              const c = snapCv.getContext('2d');
              c.save(); c.globalCompositeOperation = 'copy'; c.drawImage(canvas, 0, 0); c.restore(); // „copy“ ersetzt den Inhalt ohne Löschen
              snap = { n: strokes.length, px };
            } catch (e) { snap = null; }
          }
          function begin(ev) {
            takeSnap();
            const [x, y] = toUnits(ev);
            const st = A.newStroke(tool, col, size, sym);
            A.addPoint(st, x, y, true);
            cur = { st, pointerId: ev.pointerId };
            A.drawDot(g2, st, px / A.SIZE);
          }
          function extend(x, y, force) {
            const st = cur.st;
            if (st.pts.length >= A.MAX_PTS) { // sehr langer Strich: ablegen und am Ende weiterführen
              const last = st.pts[st.pts.length - 1];
              const arcEnd = st.arc[st.arc.length - 1] || 0;
              store(true);
              cur = { st: A.newStroke(tool, col, size, sym), pointerId: cur ? cur.pointerId : -1 };
              cur.st.arc0 = arcEnd; // Regenbogen/Verlauf laufen ohne Naht weiter
              A.addPoint(cur.st, last[0], last[1], true);
              return extend(x, y, force);
            }
            const before = st.pts.length;
            const added = A.addPoint(st, x, y, force);
            for (let i = Math.max(1, before); i < before + added; i++) A.drawSegment(g2, st, i, px / A.SIZE);
          }
          function store(keepGoing) {
            if (!cur) return;
            const st = cur.st;
            if (!keepGoing) cur = null;
            if (!st.pts.length) return;
            const code = A.encode(st);
            const id = A.add(index, code);
            if (id === null) {
              ctx.say('Das Bild ist voll. Nimm einen Strich zurück oder fang ein neues Bild an.');
              LT.ui.toast('Das Bild ist voll.', 2200, { say: false });
              redraw();
              return;
            }
            slot = A.read(index);
            A.pushDecoded(strokes, code);
            redo.length = 0;
            syncButtons();
            if (!warned && A.bytes(slot) > A.CAP * 0.88) { warned = true; LT.ui.toast('Das Bild ist fast voll.', 2000, { say: false }); }
          }
          canvas.addEventListener('pointerdown', (ev) => {
            if (cur || !ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
            ev.preventDefault();
            try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
            begin(ev);
          });
          canvas.addEventListener('pointermove', (ev) => {
            if (!cur || ev.pointerId !== cur.pointerId) return;
            ev.preventDefault();
            const list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null;
            const evs = list && list.length ? list : [ev];
            for (const e of evs) { if (!cur) break; const [x, y] = toUnits(e); extend(x, y, false); }
          });
          const up = (ev) => {
            if (!cur || ev.pointerId !== cur.pointerId) return;
            ev.preventDefault();
            if (ev.type === 'pointerup') { const [x, y] = toUnits(ev); extend(x, y, true); }
            store(false);
          };
          canvas.addEventListener('pointerup', up);
          canvas.addEventListener('pointercancel', up);
          canvas.addEventListener('lostpointercapture', (ev) => { if (cur && ev.pointerId === cur.pointerId) store(false); });
          // Safari: keine Zoom-Geste und kein Kontextmenü über der Fläche
          ['gesturestart', 'gesturechange', 'contextmenu'].forEach((n) => canvas.addEventListener(n, (e) => e.preventDefault()));


          /* Werkzeuge */
          const colorBtns = A.COLORS.map((c, i) => {
            const b = el('button.sa-sw', { type: 'button', 'data-color': String(i), 'aria-label': c.n, title: c.n, style: { '--sw': c.c }, on: { click: () => { col = i; if (tool === 'e') setTool('p'); prefs.col = i; mark(); LT.sfx.play('tap'); ctx.say(c.n); } } });
            return b;
          });
          const toolBtns = A.TOOLS.map((t) => el('button.sa-tool', { type: 'button', 'data-tool': t, 'aria-label': TOOL_INFO[t][0], on: { click: () => { setTool(t); LT.sfx.play('tap'); ctx.say(TOOL_INFO[t][0]); } } }, U.emoji(TOOL_INFO[t][1]), el('span', TOOL_INFO[t][0])));
          const sizeBtns = A.SIZES.map((s, i) => el('button.sa-size', { type: 'button', 'data-size': String(i), 'aria-label': `Pinselbreite ${i + 1} von ${A.SIZES.length}`, on: { click: () => { size = i; prefs.size = i; mark(); LT.sfx.play('tap'); } } },
            el('i', { style: { width: `${6 + i * 5}px`, height: `${6 + i * 5}px` } })));
          const symLabel = el('div.sa-symlabel', { 'aria-live': 'polite' });
          const symBtns = A.SYMS.map((s) => el('button.sa-sym', { type: 'button', 'data-sym': String(s.id), 'aria-label': s.n2, title: s.n2, on: { click: () => { sym = s.id; prefs.sym = s.id; setGuide(); mark(); LT.sfx.play('tap'); ctx.say(s.n2); } } }, symIcon(s.id)));
          const paperBtns = A.PAPERS.map((p, i) => el('button.sa-paper', { type: 'button', 'data-paper': String(i), 'aria-label': `Papier ${p.n}`, title: `Papier ${p.n}`, style: { '--sw': p.c },
            on: { click: () => { flush(); paper = i; A.setPaper(index, i); setPaperStyle(); mark(); LT.sfx.play('tap'); ctx.say(`Papier ${p.n}`); } } }));
          function setTool(t) { tool = t; prefs.tool = t; mark(); }
          function mark() {
            colorBtns.forEach((b, i) => b.classList.toggle('on', i === col && tool !== 'e'));
            toolBtns.forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
            sizeBtns.forEach((b, i) => b.classList.toggle('on', i === size));
            symBtns.forEach((b, i) => b.classList.toggle('on', i === sym));
            paperBtns.forEach((b, i) => b.classList.toggle('on', i === paper));
            symLabel.textContent = A.SYMS[sym].n2;
            [colorBtns, sizeBtns, symBtns, paperBtns, toolBtns].forEach((list) => list.forEach((b) => b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false')));
          }

          const undoBtn = el('button.sa-act', { type: 'button', 'data-act': 'undo', 'aria-label': 'Zurück: letzten Strich zurücknehmen', on: { click: () => undo() } }, U.emoji('↩️'), el('span', 'Zurück'));
          const redoBtn = el('button.sa-act', { type: 'button', 'data-act': 'redo', 'aria-label': 'Wiederholen: zurückgenommenen Strich wiederholen', on: { click: () => redoStroke() } }, U.emoji('↪️'), el('span', 'Vor'));
          const clearBtn = el('button.sa-act', { type: 'button', 'data-act': 'clear', 'aria-label': 'Bild löschen', on: { click: () => askClear() } }, U.emoji('🗑️'), el('span', 'Löschen'));
          const listBtn = el('button.sa-act', { type: 'button', 'data-act': 'slots', 'aria-label': 'Andere Bilder', on: { click: () => { LT.sfx.play('click'); showSlots(false); } } }, U.emoji('🖼️'), el('span', 'Bilder'));
          const doneBtn = el('button.sa-act.sa-primary', { type: 'button', 'data-act': 'done', 'aria-label': 'Fertig', on: { click: () => { LT.sfx.play('click'); finish(); } } }, U.emoji('✅'), el('span', 'Fertig'));
          function syncButtons() {
            undoBtn.disabled = !strokes.length;
            redoBtn.disabled = !redo.length;
            clearBtn.disabled = !strokes.length;
          }
          function undo() {
            flush();
            const group = A.undoGroup(index);
            if (!group.length) return;
            redo.push(group);
            slot = A.read(index);
            strokes = A.decoded(slot);
            if (snap && snap.px === px && snap.n === strokes.length && snapCv && snapCv.width === px) { // Bild vor dem Zug zurückholen, ohne alles neu zu zeichnen
              g2.save(); g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalCompositeOperation = 'copy'; g2.drawImage(snapCv, 0, 0); g2.restore();
            } else redraw();
            snap = null;
            syncButtons();
            LT.sfx.play('whoosh');
          }
          function redoStroke() {
            flush();
            const group = redo.pop();
            if (!group || !group.length) return;
            const need = group.reduce((n, c) => n + c.length + 14, 0);
            if (A.bytes(A.read(index)) + need > A.CAP) { redo.push(group); LT.ui.toast('Das Bild ist voll.', 2000, { say: false }); return; }
            snap = null;
            group.forEach((code) => {
              if (A.add(index, code) === null) return;
              const d = A.pushDecoded(strokes, code);
              if (d) A.draw(g2, d, px / A.SIZE);
            });
            slot = A.read(index);
            syncButtons();
            LT.sfx.play('pop');
          }
          function askClear() {
            flush();
            const c = el('canvas.sa-thumb');
            A.thumb(A.read(index), c, 200);
            const ov = track(LT.ui.overlay([
              el('h2', 'Bild löschen?'),
              el('div.sa-confirm-pic', c),
              el('div.actions',
                LT.ui.button('Ja, löschen', () => {
                  ov.remove();
                  A.clear(index);
                  slot = A.read(index);
                  strokes = [];
                  redo.length = 0;
                  snap = null;
                  warned = false;
                  redraw();
                  syncButtons();
                  LT.sfx.play('whoosh');
                  ctx.say('Das Bild ist wieder leer.');
                }, { icon: '🗑️', cls: 'btn-primary', big: true }),
                LT.ui.button('Nein', () => ov.remove(), { icon: '❌', big: true })),
            ], { className: 'sa-confirm', cancel: () => ov.remove() }));
            ctx.say('Möchtest du das ganze Bild löschen?');
          }

          const tabs = [['color', 'Farbe'], ['brush', 'Pinsel'], ['sym', 'Spiegeln']];
          const panel = el('div.sa-panel');
          const tabBtns = tabs.map(([id, label]) => el('button.sa-tab', { type: 'button', role: 'tab', 'data-tab': id, on: { click: () => { prefs.tab = id; showTab(); LT.sfx.play('tap'); } } }, label));
          function showTab() {
            panel.dataset.tab = prefs.tab;
            tabBtns.forEach((b) => { const on = b.dataset.tab === prefs.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
          }
          panel.append(
            el('div.sa-tabs', { role: 'tablist' }, ...tabBtns),
            el('div.sa-sects',
              el('div.sa-sect.sa-s-color', { 'data-sect': 'color' }, el('div.sa-sw-grid', ...colorBtns)),
              el('div.sa-sect.sa-s-brush', { 'data-sect': 'brush' }, el('div.sa-tool-row', ...toolBtns), el('div.sa-size-row', ...sizeBtns)),
              el('div.sa-sect.sa-s-sym', { 'data-sect': 'sym' }, el('div.sa-sym-row', ...symBtns), symLabel, el('div.sa-paper-row', el('span.sa-paper-label', 'Papier'), ...paperBtns))),
            el('div.sa-actions', undoBtn, redoBtn, clearBtn, listBtn, doneBtn));

          ctx.stage.appendChild(el('div.sa-edit', area, panel));
          setPaperStyle(); setGuide(); mark(); showTab(); syncButtons();
          fit();
          requestAnimationFrame(fit);
          if (window.ResizeObserver) { const ro = new ResizeObserver(() => fit()); ro.observe(area); ctx.onCleanup(() => ro.disconnect()); }
          ctx.listen(window, 'resize', fit);

          ed = {
            commit() { if (cur) store(false); },
            index,
            draw(codes) { codes.forEach((c) => { if (A.add(index, c) !== null) { const d = A.decode(c); if (d) strokes.push(A.withArc(d)); } }); slot = A.read(index); redraw(); syncButtons(); },
          };
          ctx.instruct(A.isEmpty(slot) ? 'Male mit dem Finger. Dein Strich erscheint in allen Spiegelbildern. Unten wählst du Farbe, Pinsel und Spiegelung.' : 'Du kannst weitermalen. Unten wählst du Farbe, Pinsel und Spiegelung.');
          ctx.testSolve(() => solveTest());
        }

        /* ---------- Testmodus: ein kleines Mandala malen, speichern und beenden ---------- */
        function solveTest() {
          if (finished) return;
          if (!ed) openEditor(0);
          const st = A.newStroke('r', 7, 2, 3);
          for (let i = 0; i < 40; i++) { const a = i * 0.3; A.addPoint(st, 500 + (60 + i * 6) * Math.cos(a), 500 + (60 + i * 6) * Math.sin(a), false); }
          ed.draw([A.encode(st)]);
          finish();
        }

        showSlots(true);
      });
    },
  });
})();
