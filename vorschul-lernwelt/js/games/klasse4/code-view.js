/* ==========================================================================
   Code-Labor – flache Darstellung (Draufsicht als SVG). Gleiche Schnittstelle wie die 3D-Darstellung (code-3d.js):

     const v = LT.k4.codeView2d(host);
     v.load(L, skin)        Welt aufbauen, Roboter am Start (L = LT.k4.code.parse(...), skin = Roboter aus C.SKINS)
     v.reset()              Roboter zurück an den Start, Kristalle und Tore wie am Anfang (ohne Animation)
     v.run(r, speed)        Ergebnis eines Befehls (C.move) animieren → Promise; speed 0 = sofort, 1 = normal, 1.8 = langsam
     v.cheer(speed)         Jubeln → Promise
     v.setSkin(skin)        anderes Aussehen
     v.resize()             Größe neu messen (die flache Ansicht skaliert von selbst)
     v.destroy()            aufräumen
     v.kind                 '2d' | '3d'

   Läuft ohne WebGL, im Testmodus (?test) und überall, wo 3D aus ist. Der Stand steht als data-Attribute am Host
   (data-rx, data-ry, data-rd, data-got, data-open), damit Tests ihn lesen können.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = LT.k4;
  const C = K.code;
  const NS = 'http://www.w3.org/2000/svg';
  const S = 40; // Feldgröße in Zeichen-Einheiten
  const LIFT = 6; // je Höhenstufe nach oben verschoben
  const PAD = 14;

  const TOP = ['#d6ebcb', '#e7f2c4', '#f6eebd'];
  const SIDE = ['#a9c79d', '#c3d393', '#d9cc83'];

  const svgEl = (tag, attrs, ...kids) => {
    const n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
    kids.forEach((c) => c && n.appendChild(c));
    return n;
  };
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  /** Roboter zeichnen (Kopf nach oben = Blickrichtung). → { g, shadow } */
  function drawBot(skin) {
    const sk = skin || C.SKINS[0];
    const g = svgEl('g', { class: 'cl-bot' });
    const shadow = svgEl('ellipse', { cx: 0, cy: 6, rx: 13, ry: 6, fill: 'rgba(30,40,70,0.28)' });
    const body = svgEl('g', { class: 'cl-bot-body' });
    body.appendChild(svgEl('rect', { x: -12, y: -13, width: 24, height: 26, rx: 8, fill: sk.body, stroke: sk.accent, 'stroke-width': 2.2 }));
    body.appendChild(svgEl('rect', { x: -8, y: -11, width: 16, height: 9, rx: 4, fill: '#fff', opacity: 0.92 }));
    body.appendChild(svgEl('circle', { cx: -3.6, cy: -6.5, r: 2.2, fill: '#27304d' }));
    body.appendChild(svgEl('circle', { cx: 3.6, cy: -6.5, r: 2.2, fill: '#27304d' }));
    body.appendChild(svgEl('rect', { x: -6, y: 3, width: 12, height: 4, rx: 2, fill: sk.accent }));
    if (sk.hat === 'antenna') { body.appendChild(svgEl('line', { x1: 0, y1: -13, x2: 0, y2: -19, stroke: sk.accent, 'stroke-width': 2 })); body.appendChild(svgEl('circle', { cx: 0, cy: -20, r: 2.6, fill: sk.accent })); }
    if (sk.hat === 'helmet') body.appendChild(svgEl('path', { d: 'M-12 -8 A12 11 0 0 1 12 -8 Z', fill: sk.accent, opacity: 0.9 }));
    if (sk.hat === 'cap') { body.appendChild(svgEl('path', { d: 'M-11 -10 A11 9 0 0 1 11 -10 Z', fill: sk.accent })); body.appendChild(svgEl('rect', { x: -4, y: -20, width: 12, height: 3, rx: 1.5, fill: sk.accent })); }
    if (sk.hat === 'top') { body.appendChild(svgEl('rect', { x: -9, y: -20, width: 18, height: 8, rx: 2, fill: sk.accent })); body.appendChild(svgEl('rect', { x: -13, y: -13, width: 26, height: 3, rx: 1.5, fill: sk.accent })); }
    if (sk.hat === 'crown') body.appendChild(svgEl('path', { d: 'M-10 -13 L-10 -20 L-5 -16 L0 -22 L5 -16 L10 -20 L10 -13 Z', fill: '#f3c623', stroke: '#b8860b', 'stroke-width': 1.2 }));
    g.appendChild(shadow);
    g.appendChild(body);
    return { g, shadow };
  }

  /** Kleines Bild eines Roboters (für Auswahl und Anzeigen) als SVG-Knoten. */
  K.codeBotSVG = function (skin, size) {
    const v = svgEl('svg', { viewBox: '-22 -28 44 50', width: size || 44, height: Math.round((size || 44) * 50 / 44), class: 'cl-botsvg', 'aria-hidden': 'true' });
    v.appendChild(drawBot(skin).g);
    return v;
  };

  K.codeView2d = function (host) {
    let L = null, skin = null, svg = null, botG = null, shadow = null, bubble = null;
    let cry = [], gates = [], raf = 0, token = 0, dead = false;
    const st = { x: 0, y: 0, d: 0, deg: 0, z: 0, got: 0, open: 0, gotMask: 0 };
    host.classList.add('cl-view2d');

    const cx = (x) => PAD + x * S + S / 2;
    const cy = (y, z) => PAD + LIFT * 2 + y * S + S / 2 - z * LIFT;
    const heightAt = (x, y) => { const t = L.ter[y * L.w + x]; return t > 0 ? t : 0; };

    function publish() {
      host.dataset.rx = String(st.x); host.dataset.ry = String(st.y); host.dataset.rd = String(((st.d % 4) + 4) % 4);
      host.dataset.got = String(st.got); host.dataset.open = String(st.open);
    }

    function robot() {
      const r = drawBot(skin);
      shadow = r.shadow;
      return r.g;
    }
    function put(o) {
      if (!botG) return;
      const x = o.px != null ? o.px : cx(st.x), y = o.py != null ? o.py : cy(st.y, st.z);
      const sc = o.sc == null ? 1 : o.sc;
      botG.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(o.deg == null ? st.deg : o.deg).toFixed(1)}) scale(${sc.toFixed(3)})`);
      botG.style.opacity = o.op == null ? 1 : o.op;
      if (shadow) shadow.setAttribute('transform', `translate(0 ${((o.lift || 0) * 0.6).toFixed(1)}) scale(${(1 - (o.lift || 0) / 60).toFixed(3)})`);
    }
    const home = () => ({ px: cx(st.x), py: cy(st.y, st.z) });

    function stop() { token++; if (raf) cancelAnimationFrame(raf); raf = 0; }
    /** Zeitlauf: fn(t 0..1) je Bild; Ergebnis löst nach der Dauer auf. */
    function tween(ms, fn) {
      return new Promise((resolve) => {
        if (dead || ms <= 0) { fn(1); resolve(); return; }
        const my = token;
        const t0 = performance.now();
        const frame = (now) => {
          if (dead || my !== token) { resolve(); return; }
          const t = Math.min(1, (now - t0) / ms);
          fn(t);
          if (t < 1) raf = requestAnimationFrame(frame); else { raf = 0; resolve(); }
        };
        raf = requestAnimationFrame(frame);
      });
    }
    function say(text, x, y) {
      if (bubble) bubble.remove();
      bubble = svgEl('g', { class: 'cl-bubble', transform: `translate(${x.toFixed(1)} ${(y - 26).toFixed(1)})` });
      const w = text.length * 7 + 14;
      bubble.appendChild(svgEl('rect', { x: -w / 2, y: -11, width: w, height: 20, rx: 9, fill: '#fff', stroke: '#c2255c', 'stroke-width': 1.5 }));
      const t = svgEl('text', { x: 0, y: 3.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 800, fill: '#c2255c' });
      t.textContent = text;
      bubble.appendChild(t);
      svg.appendChild(bubble);
    }
    function unsay() { if (bubble) { bubble.remove(); bubble = null; } }

    /* ---------------- Welt ---------------- */
    function build() {
      host.textContent = '';
      const W = L.w * S + PAD * 2, H = L.h * S + PAD * 2 + LIFT * 2 + 8;
      svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cl-svg', role: 'img', 'aria-label': 'Spielfeld von oben', preserveAspectRatio: 'xMidYMid meet' });
      const defs = svgEl('defs');
      const wave = svgEl('pattern', { id: 'clw' + (++uid), width: 20, height: 10, patternUnits: 'userSpaceOnUse' });
      wave.appendChild(svgEl('path', { d: 'M0 5 q5 -5 10 0 t10 0', fill: 'none', stroke: '#fff', 'stroke-width': 1.3, opacity: 0.55 }));
      defs.appendChild(wave);
      svg.appendChild(defs);
      const waveId = wave.getAttribute('id');
      cry = []; gates = [];
      for (let y = 0; y < L.h; y++) {
        for (let x = 0; x < L.w; x++) {
          const p = y * L.w + x, t = L.ter[p];
          const X = PAD + x * S, Y = PAD + LIFT * 2 + y * S;
          if (t === C.WATER) {
            svg.appendChild(svgEl('rect', { x: X, y: Y, width: S, height: S, fill: '#7fb6e8' }));
            svg.appendChild(svgEl('rect', { x: X, y: Y, width: S, height: S, fill: `url(#${waveId})` }));
            continue;
          }
          if (t === C.WALL) {
            const lift = 3 * LIFT;
            svg.appendChild(svgEl('rect', { x: X, y: Y - lift + S - 2, width: S, height: lift + 2, fill: '#4a5070' }));
            svg.appendChild(svgEl('rect', { x: X, y: Y - lift, width: S, height: S, rx: 3, fill: '#6b7390', stroke: '#565d7c', 'stroke-width': 1.4 }));
            svg.appendChild(svgEl('path', { d: `M${X + 6} ${Y - lift + 14} h${S - 12} M${X + 6} ${Y - lift + 26} h${S - 12} M${X + S / 2} ${Y - lift + 14} v12`, stroke: '#8a92ad', 'stroke-width': 1.2, fill: 'none' }));
            continue;
          }
          const h = t;
          const lift = h * LIFT;
          if (h > 0) svg.appendChild(svgEl('rect', { x: X, y: Y - lift + S - 1, width: S, height: lift + 1, fill: SIDE[h], stroke: 'none' }));
          svg.appendChild(svgEl('rect', { x: X, y: Y - lift, width: S, height: S, rx: 2, fill: TOP[h], stroke: SIDE[h], 'stroke-width': 1 }));
          if (h > 0) { const n = svgEl('text', { x: X + S - 6, y: Y - lift + 13, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 800, fill: '#7d7a4a', opacity: 0.8 }); n.textContent = String(h); svg.appendChild(n); }
          const mx = X + S / 2, my = Y - lift + S / 2;
          if (p === L.goal) {
            svg.appendChild(svgEl('rect', { x: X + 4, y: Y - lift + 4, width: S - 8, height: S - 8, rx: 5, fill: '#b8f0cc', stroke: '#22b26b', 'stroke-width': 2, class: 'cl-goal' }));
            svg.appendChild(svgEl('line', { x1: mx - 5, y1: my + 9, x2: mx - 5, y2: my - 11, stroke: '#27304d', 'stroke-width': 2 }));
            svg.appendChild(svgEl('path', { d: `M${mx - 5} ${my - 11} L${mx + 10} ${my - 6} L${mx - 5} ${my - 1} Z`, fill: '#e8590c' }));
          }
          if (L.sw[p]) {
            svg.appendChild(svgEl('circle', { cx: mx, cy: my, r: 11, fill: '#fcd34d', stroke: '#b8860b', 'stroke-width': 2 }));
            svg.appendChild(svgEl('circle', { cx: mx, cy: my, r: 5.5, fill: '#e8590c' }));
          }
          if (L.gate[p]) {
            const g = svgEl('g', { class: 'cl-gate', 'data-x': x, 'data-y': y });
            g.appendChild(svgEl('rect', { x: X + 2, y: Y - lift + 2, width: S - 4, height: S - 4, rx: 3, fill: '#fde68a', stroke: '#b8860b', 'stroke-width': 1.6, opacity: 0.55 }));
            for (let b = 0; b < 4; b++) g.appendChild(svgEl('rect', { x: X + 6 + b * 9, y: Y - lift + 3, width: 4, height: S - 6, rx: 1.5, fill: '#b8860b' }));
            svg.appendChild(g);
            gates.push(g);
          }
          const ci = L.cryAt[p];
          if (ci >= 0) {
            const g = svgEl('g', { class: 'cl-cry', transform: `translate(${mx} ${my})`, 'data-i': ci });
            g.appendChild(svgEl('path', { d: 'M0 -12 L9 -2 L0 12 L-9 -2 Z', fill: '#5ad6e8', stroke: '#1496ad', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }));
            g.appendChild(svgEl('path', { d: 'M0 -12 L0 12 M-9 -2 L9 -2', stroke: '#e6fcff', 'stroke-width': 1, opacity: 0.9 }));
            svg.appendChild(g);
            cry[ci] = g;
          }
        }
      }
      botG = robot();
      svg.appendChild(botG);
      host.appendChild(svg);
    }
    let uid = 0;

    function setCry(on) { cry.forEach((g) => { if (!g) return; g.style.opacity = on ? 1 : 0; g.setAttribute('transform', g.getAttribute('transform').replace(/ scale\([^)]*\)/, '')); }); }

    const api = {
      kind: '2d',
      ready: Promise.resolve(true),
      load(level, sk) {
        stop();
        L = level; skin = sk || skin || C.SKINS[0];
        build();
        api.reset();
      },
      reset() {
        stop(); unsay();
        st.x = L.start.x; st.y = L.start.y; st.d = L.start.d; st.deg = L.start.d * 90; st.z = heightAt(st.x, st.y); st.got = 0; st.open = 0; st.gotMask = 0;
        setCry(true);
        gates.forEach((g) => { g.style.opacity = 1; });
        put(home());
        publish();
      },
      setSkin(sk) { skin = sk; if (L) { const keep = { x: st.x, y: st.y, deg: st.deg }; build(); put(home()); st.deg = keep.deg; put(home()); gates.forEach((g) => { g.style.opacity = st.open ? 0.15 : 1; }); cry.forEach((g, i) => { if (g && (st.gotMask >> i) & 1) g.style.opacity = 0; }); } },
      async run(r, speed) {
        if (dead || !L) return;
        const k = speed == null ? 1 : speed;
        for (const ev of r.ev) {
          if (dead) return;
          if (ev.t === 'turn') {
            const a = st.deg, b = a + ev.dir * 90;
            st.d = ev.d;
            await tween(260 * k, (t) => { st.deg = a + (b - a) * ease(t); put(Object.assign(home(), { deg: st.deg })); });
            st.deg = b; put(home());
          } else if (ev.t === 'move') {
            const z0 = heightAt(ev.fx, ev.fy), z1 = ev.kind === 'hop' || r.k === 'fall' ? (L.ter[ev.ty * L.w + ev.tx] >= 0 ? L.ter[ev.ty * L.w + ev.tx] : Math.min(z0, 0)) : heightAt(ev.tx, ev.ty);
            const dur = (ev.kind === 'hop' ? 520 : ev.kind === 'climb' ? 440 : 360) * k;
            const arc = ev.kind === 'hop' ? 16 : ev.kind === 'climb' ? 9 : ev.kind === 'down' ? 4 : 2.5;
            const fall = r.k === 'fall' && ev === r.ev[0];
            await tween(dur, (t) => {
              const e = ease(t);
              const px = cx(ev.fx) + (cx(ev.tx) - cx(ev.fx)) * e;
              const lift = Math.sin(Math.PI * t) * arc;
              const sc = 1 + (lift / 60) + (fall ? -0.5 * e : 0);
              put({ px, py: cy(ev.fy, z0) + (cy(ev.ty, z1) - cy(ev.fy, z0)) * e - lift, sc, lift, op: fall ? 1 - 0.8 * e : 1 });
            });
            st.x = ev.tx; st.y = ev.ty; st.z = Math.max(0, z1);
            if (!fall) put(home());
          } else if (ev.t === 'collect') {
            st.got++;
            st.gotMask = (st.gotMask || 0) | (1 << ev.i);
            const g = cry[ev.i];
            LT.sfx.play('star');
            if (g) {
              const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(g.getAttribute('transform'));
              await tween(220 * k, (t) => { g.setAttribute('transform', `translate(${m[1]} ${m[2]}) scale(${(1 + t * 0.8).toFixed(2)})`); g.style.opacity = 1 - t; });
              g.style.opacity = 0;
            }
            publish();
          } else if (ev.t === 'switch') {
            st.open = 1;
            LT.sfx.play('pop');
            await tween(260 * k, (t) => gates.forEach((g) => { g.style.opacity = 1 - 0.85 * t; }));
            publish();
          } else if (ev.t === 'bump') {
            const dx = ev.x - st.x, dy = ev.y - st.y;
            const bx = cx(st.x), by = cy(st.y, st.z);
            LT.sfx.play('flip');
            await tween(160 * k, (t) => put({ px: bx + dx * 9 * ease(t), py: by + dy * 9 * ease(t) }));
            say('Aua!', bx, by);
            await tween(320 * k, (t) => put({ px: bx + dx * 9 * (1 - ease(t)), py: by + dy * 9 * (1 - ease(t)), deg: st.deg + Math.sin(t * Math.PI * 4) * 9 * (1 - t) }));
            put(home());
            if (k > 0) await new Promise((res) => setTimeout(res, 320 * k));
            unsay();
          } else if (ev.t === 'fall') {
            LT.sfx.play('whoosh');
            const px = cx(ev.x), py = cy(ev.y, 0);
            const ring = svgEl('circle', { cx: px, cy: py, r: 4, fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: 0.9 });
            svg.appendChild(ring);
            await tween(380 * k, (t) => { ring.setAttribute('r', String(4 + 16 * t)); ring.setAttribute('opacity', String(0.9 * (1 - t))); });
            ring.remove();
            say('Platsch!', px, py);
            if (k > 0) await new Promise((res) => setTimeout(res, 380 * k));
            unsay();
          }
        }
        publish();
      },
      async cheer(speed) {
        const k = speed == null ? 1 : speed;
        LT.sfx.play('win');
        const a = st.deg;
        await tween(900 * k, (t) => put({ px: cx(st.x), py: cy(st.y, st.z) - Math.abs(Math.sin(t * Math.PI * 3)) * 12, deg: a + t * 360, lift: Math.abs(Math.sin(t * Math.PI * 3)) * 12 }));
        st.deg = a; put(home());
      },
      resize() { /* skaliert über viewBox */ },
      destroy() { dead = true; stop(); host.classList.remove('cl-view2d'); host.textContent = ''; },
    };
    return api;
  };
})();
