/* ==========================================================================
   Code-Labor – 3D-Darstellung (three.js, wird über LT.w3d geladen: vendor/three.min.js). Gleiche Schnittstelle wie code-view.js:

     const v = LT.k4.codeView3d(host, { skin, onFail });
     v.load(L, skin) · v.reset() · v.run(r, speed) → Promise · v.cheer(speed) · v.setSkin(skin) · v.resize() · v.destroy() · v.kind === '3d'
     v.ready  Promise<boolean>: false, wenn WebGL nicht geht (dann ruft die Oberfläche onFail und nimmt die flache Darstellung)

   Aufbau (wenige Draw-Calls): Boden als EIN InstancedMesh (Farbe je Höhe), Mauern EIN InstancedMesh, Wasser EINE Fläche; Kristalle,
   Tore, Ziel und Schalter sind kleine Meshes mit geteilten Geometrien; der Roboter besteht aus Würfeln und Kugeln (Laufen, Drehen, Springen,
   „Aua“-Wackeln, Jubeln). Kein Schattenwurf: ein weicher Kreis unter dem Roboter genügt. Schräge Parallelansicht (Orthokamera), Bildgröße folgt dem Rahmen.
   Leistung und Sauberkeit: devicePixelRatio ≤ 2 (kleine Bildschirme ≤ 1,5); gezeichnet wird nur bei Bewegung und danach mit ruhiger Leerlauf-Animation (≈ 20 Bilder/s);
   Pause bei document.hidden; Kontextverlust → onFail (flache Darstellung); destroy() gibt Geometrien, Materialien, Renderer und den GL-Kontext frei.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = LT.k4;
  const C = K.code;
  const U = 0.5; // Höhe einer Stufe
  // Mauern sind nur wenig höher als die höchste Bodenstufe (2 × U): mit der schrägen Kamera von Süden verdeckten höhere Mauern den Roboter (Messung: 0 von 1000 Wegfeldern
  // unter der Hälfte sichtbar statt rund jedes dritte); die Regeln kennen die Höhe nicht, eine Mauer ist immer ein Hindernis.
  const WALL_TOP = 1.1;

  const TOP = ['#cfe9bd', '#e4f0b0', '#f6eaa6'];
  const hex = (s) => parseInt(s.slice(1), 16);

  K.codeView3d = function (host, opts) {
    opts = opts || {};
    const W = LT.w3d;
    const T = W && W.THREE;
    let readyResolve;
    const ready = new Promise((r) => { readyResolve = r; });
    const api = { kind: '3d', ready, load() {}, reset() {}, run() { return Promise.resolve(); }, cheer() { return Promise.resolve(); }, setSkin() {}, resize() {}, destroy() {} };
    if (!T) { readyResolve(false); setTimeout(() => opts.onFail && opts.onFail(), 0); return api; }

    host.classList.add('cl-view3d');
    const canvas = document.createElement('canvas');
    canvas.className = 'cl-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Spielfeld in 3D');
    host.appendChild(canvas);
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (e) {
      canvas.remove(); readyResolve(false); setTimeout(() => opts.onFail && opts.onFail(), 0); return api;
    }
    const phone = Math.min(screen.width || 9999, screen.height || 9999) < 600;
    const dprCap = phone ? 1.5 : 2;
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = false;

    const scene = new T.Scene();
    const cam = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
    scene.add(new T.HemisphereLight(0xffffff, 0xc4d2ee, 2.4));
    const sun = new T.DirectionalLight(0xffffff, 1.6);
    sun.position.set(-4, 9, 6);
    scene.add(sun);

    const geos = [], mats = [];
    const G = (g) => { geos.push(g); return g; };
    const M = (m) => { mats.push(m); return m; };
    const gBox = G(new T.BoxGeometry(1, 1, 1));
    const gCry = G(new T.OctahedronGeometry(0.2, 0));
    const gSphere = G(new T.SphereGeometry(0.5, 14, 10));
    const gCyl = G(new T.CylinderGeometry(0.5, 0.5, 1, 14));
    const gDisc = G(new T.CircleGeometry(0.5, 20));
    const gRing = G(new T.RingGeometry(0.4, 0.5, 24));
    const mLam = (c, o) => M(new T.MeshLambertMaterial(Object.assign({ color: c }, o || {})));

    let L = null, skin = null;
    let world = null; // Gruppe der Welt
    let bot = null; // { g, legs[], arms[], body, shadow }
    let cries = [], gateBars = [], swBtn = null;
    let animating = 0, raf = 0, dead = false, hidden = document.hidden, lastIdle = 0, fail = false;
    let dirty = true;
    let bubbleEl = null;
    const st = { x: 0, y: 0, d: 0, deg: 0, z: 0, got: 0, open: 0, gotMask: 0 };
    let size = { w: 0, h: 0 };
    let bounds = null;

    const topY = (h) => Math.max(0, h) * U;
    const heightAt = (x, y) => { const t = L.ter[y * L.w + x]; return t > 0 ? t : 0; };
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    function publish() {
      host.dataset.rx = String(st.x); host.dataset.ry = String(st.y); host.dataset.rd = String(((st.d % 4) + 4) % 4);
      host.dataset.got = String(st.got); host.dataset.open = String(st.open);
    }

    /* ---------------- Roboter ---------------- */
    function buildBot(sk) {
      const g = new T.Group();
      const body = mLam(hex(sk.body)), acc = mLam(hex(sk.accent)), white = mLam(0xffffff), dark = mLam(0x27304d);
      const root = new T.Group();
      g.add(root);
      const torso = new T.Mesh(gBox, body); torso.scale.set(0.46, 0.4, 0.34); torso.position.y = 0.36; root.add(torso);
      const belt = new T.Mesh(gBox, acc); belt.scale.set(0.48, 0.07, 0.36); belt.position.y = 0.3; root.add(belt);
      const head = new T.Group(); head.position.y = 0.72; root.add(head);
      const skull = new T.Mesh(gBox, body); skull.scale.set(0.42, 0.32, 0.36); head.add(skull);
      const face = new T.Mesh(gBox, white); face.scale.set(0.32, 0.18, 0.02); face.position.set(0, 0.02, -0.185); head.add(face);
      [-0.07, 0.07].forEach((x) => { const e = new T.Mesh(gSphere, dark); e.scale.setScalar(0.06); e.position.set(x, 0.03, -0.2); head.add(e); });
      const legs = [], arms = [];
      [-0.12, 0.12].forEach((x) => { const lg = new T.Group(); lg.position.set(x, 0.17, 0); const m = new T.Mesh(gBox, acc); m.scale.set(0.12, 0.2, 0.14); m.position.y = -0.07; lg.add(m); root.add(lg); legs.push(lg); });
      [-0.29, 0.29].forEach((x) => { const ar = new T.Group(); ar.position.set(x, 0.5, 0); const m = new T.Mesh(gBox, acc); m.scale.set(0.09, 0.26, 0.11); m.position.y = -0.1; ar.add(m); root.add(ar); arms.push(ar); });
      const hat = sk.hat;
      const gold = mLam(0xf3c623);
      if (hat === 'antenna') { const m = new T.Mesh(gCyl, acc); m.scale.set(0.03, 0.2, 0.03); m.position.y = 0.26; head.add(m); const b = new T.Mesh(gSphere, acc); b.scale.setScalar(0.1); b.position.y = 0.38; head.add(b); }
      if (hat === 'helmet') { const m = new T.Mesh(gSphere, acc); m.scale.set(0.46, 0.34, 0.4); m.position.y = 0.1; head.add(m); }
      if (hat === 'cap') { const m = new T.Mesh(gBox, acc); m.scale.set(0.44, 0.09, 0.38); m.position.y = 0.2; head.add(m); const v = new T.Mesh(gBox, acc); v.scale.set(0.3, 0.04, 0.16); v.position.set(0, 0.17, -0.25); head.add(v); }
      if (hat === 'top') { const m = new T.Mesh(gCyl, acc); m.scale.set(0.3, 0.28, 0.3); m.position.y = 0.3; head.add(m); const r = new T.Mesh(gCyl, acc); r.scale.set(0.52, 0.04, 0.52); r.position.y = 0.17; head.add(r); }
      if (hat === 'crown') { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const m = new T.Mesh(gBox, gold); m.scale.set(0.07, 0.14, 0.07); m.position.set(Math.cos(a) * 0.14, 0.24, Math.sin(a) * 0.14); head.add(m); } const r = new T.Mesh(gCyl, gold); r.scale.set(0.34, 0.06, 0.34); r.position.y = 0.18; head.add(r); }
      const shadow = new T.Mesh(gDisc, M(new T.MeshBasicMaterial({ color: 0x1e2846, transparent: true, opacity: 0.28, depthWrite: false })));
      shadow.rotation.x = -Math.PI / 2; shadow.scale.setScalar(0.6);
      return { g, root, head, legs, arms, shadow };
    }
    function placeBot(o) {
      if (!bot) return;
      const x = o.x != null ? o.x : st.x, z = o.z != null ? o.z : st.y;
      const y = o.y != null ? o.y : topY(st.z);
      bot.g.position.set(x, y, z);
      bot.g.rotation.y = -((o.deg != null ? o.deg : st.deg) * Math.PI) / 180;
      const lift = Math.max(0, o.lift || 0);
      bot.shadow.position.set(x, (o.gy != null ? o.gy : y - (o.lift || 0)) + 0.012, z);
      bot.shadow.scale.setScalar(0.6 * Math.max(0.3, 1 - lift * 0.5));
      bot.g.scale.setScalar(o.sc == null ? 1 : o.sc);
      bot.root.rotation.z = o.wob || 0;
      const sw = o.swing || 0;
      bot.legs[0].rotation.x = sw; bot.legs[1].rotation.x = -sw;
      bot.arms[0].rotation.x = -sw * 0.8 + (o.armsUp || 0); bot.arms[1].rotation.x = sw * 0.8 + (o.armsUp || 0);
      dirty = true;
    }
    const homePose = () => ({ x: st.x, z: st.y, y: topY(st.z), gy: topY(st.z) });

    /* ---------------- Welt ---------------- */
    function disposeWorld() {
      if (world) { scene.remove(world); world.traverse((n) => { if (n.isInstancedMesh && n.dispose) n.dispose(); }); }
      world = null; cries = []; gateBars = []; swBtn = null; bot = null;
    }
    function build() {
      disposeWorld();
      world = new T.Group();
      scene.add(world);
      const ground = [], walls = [];
      for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
        const t = L.ter[y * L.w + x];
        if (t === C.WATER) continue;
        (t === C.WALL ? walls : ground).push([x, y, t]);
      }
      // Wasser: eine Fläche, tiefer Sockel darunter
      const water = new T.Mesh(G(new T.PlaneGeometry(L.w + 8, L.h + 8)), mLam(0x6db3e8, { transparent: true, opacity: 0.92 }));
      water.rotation.x = -Math.PI / 2; water.position.set((L.w - 1) / 2, -0.32, (L.h - 1) / 2);
      world.add(water);
      const wavePlane = new T.Mesh(G(new T.PlaneGeometry(L.w + 8, L.h + 8)), M(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false })));
      wavePlane.rotation.x = -Math.PI / 2; wavePlane.position.set((L.w - 1) / 2, -0.3, (L.h - 1) / 2);
      world.add(wavePlane);
      if (ground.length) {
        const im = new T.InstancedMesh(gBox, mLam(0xffffff), ground.length);
        const m4 = new T.Matrix4(), col = new T.Color();
        ground.forEach(([x, y, t], i) => {
          const hgt = 0.62 + t * U;
          m4.compose(new T.Vector3(x, t * U - hgt / 2, y), new T.Quaternion(), new T.Vector3(0.98, hgt, 0.98));
          im.setMatrixAt(i, m4);
          im.setColorAt(i, col.set(TOP[t]));
        });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        world.add(im);
      }
      if (walls.length) {
        const im = new T.InstancedMesh(gBox, mLam(0xffffff), walls.length);
        const m4 = new T.Matrix4(), col = new T.Color();
        walls.forEach(([x, y], i) => {
          const hgt = 0.62 + WALL_TOP;
          m4.compose(new T.Vector3(x, WALL_TOP - hgt / 2, y), new T.Quaternion(), new T.Vector3(0.98, hgt, 0.98));
          im.setMatrixAt(i, m4);
          im.setColorAt(i, col.set((x + y) % 2 ? '#7b84a3' : '#6f789a'));
        });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        world.add(im);
      }
      // Ziel, Schalter, Tore, Kristalle
      const mGoal = mLam(0x4fd58a), mPole = mLam(0x27304d), mFlag = mLam(0xe8590c), mSw = mLam(0xfcd34d), mSwTop = mLam(0xe8590c), mGate = mLam(0xb8860b), mCry = mLam(0x5ad6e8, { emissive: 0x1496ad, emissiveIntensity: 0.35 });
      for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
        const p = y * L.w + x, t = L.ter[p];
        if (t < 0) continue;
        const top = t * U;
        if (p === L.goal) {
          const pad = new T.Mesh(gCyl, mGoal); pad.scale.set(0.8, 0.05, 0.8); pad.position.set(x, top + 0.025, y); world.add(pad);
          const pole = new T.Mesh(gCyl, mPole); pole.scale.set(0.04, 0.8, 0.04); pole.position.set(x - 0.15, top + 0.4, y); world.add(pole);
          const flag = new T.Mesh(gBox, mFlag); flag.scale.set(0.34, 0.2, 0.02); flag.position.set(x + 0.04, top + 0.68, y); flag.userData.flag = true; world.add(flag);
        }
        if (L.sw[p]) {
          const base = new T.Mesh(gCyl, mSw); base.scale.set(0.7, 0.06, 0.7); base.position.set(x, top + 0.03, y); world.add(base);
          swBtn = new T.Mesh(gCyl, mSwTop); swBtn.scale.set(0.4, 0.12, 0.4); swBtn.position.set(x, top + 0.11, y); world.add(swBtn);
        }
        if (L.gate[p]) {
          const grp = new T.Group(); grp.position.set(x, top, y);
          for (let b = 0; b < 4; b++) { const bar = new T.Mesh(gBox, mGate); bar.scale.set(0.1, 0.95, 0.1); bar.position.set(-0.33 + b * 0.22, 0.475, 0); grp.add(bar); }
          const rail = new T.Mesh(gBox, mGate); rail.scale.set(0.9, 0.08, 0.1); rail.position.set(0, 0.8, 0); grp.add(rail);
          world.add(grp); gateBars.push(grp);
        }
        const ci = L.cryAt[p];
        if (ci >= 0) {
          const c = new T.Mesh(gCry, mCry); c.scale.set(1, 1.5, 1); c.position.set(x, top + 0.32, y); c.userData = { base: top + 0.32, x, y };
          world.add(c); cries[ci] = c;
        }
      }
      bot = buildBot(skin || C.SKINS[0]);
      world.add(bot.shadow);
      world.add(bot.g);
      // Bildrahmen der Welt (für die Kamera)
      bounds = { x0: -0.6, x1: L.w - 0.4, z0: -0.6, z1: L.h - 0.4, y0: -0.5, y1: 1.9 };
      fit(true);
    }

    /* ---------------- Kamera ---------------- */
    function fit(force) {
      if (!bounds) return;
      const r = host.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      if (!force && w === size.w && h === size.h) return;
      size = { w, h };
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
      renderer.setSize(w, h, false);
      const cx = (bounds.x0 + bounds.x1) / 2, cz = (bounds.z0 + bounds.z1) / 2;
      const tilt = 54 * Math.PI / 180, az = 16 * Math.PI / 180;
      const dir = new T.Vector3(Math.sin(az) * Math.cos(tilt), Math.sin(tilt), Math.cos(az) * Math.cos(tilt));
      cam.position.set(cx, 1, cz).addScaledVector(dir, 30);
      cam.up.set(0, 1, 0);
      cam.lookAt(cx, 1, cz);
      cam.updateMatrixWorld(true);
      cam.updateMatrix();
      const inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      const v = new T.Vector3();
      [bounds.x0, bounds.x1].forEach((x) => [bounds.z0, bounds.z1].forEach((z) => [bounds.y0, bounds.y1].forEach((y) => {
        v.set(x, y, z).applyMatrix4(inv);
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
      })));
      const pad = 0.15;
      let bw = x1 - x0 + pad * 2, bh = y1 - y0 + pad * 2;
      const ax = w / h;
      if (bw / bh < ax) bw = bh * ax; else bh = bw / ax;
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      cam.left = mx - bw / 2; cam.right = mx + bw / 2; cam.top = my + bh / 2; cam.bottom = my - bh / 2;
      cam.near = 0.1; cam.far = 80;
      cam.updateProjectionMatrix();
      dirty = true;
    }
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { if (!dead) fit(false); }); ro.observe(host); }
    const onWin = () => { if (!dead) fit(false); };
    window.addEventListener('resize', onWin);
    window.addEventListener('orientationchange', onWin);

    /* ---------------- Zeichnen (nur wenn nötig) ---------------- */
    function frame(now) {
      raf = 0;
      if (dead || hidden) return;
      const idle = !animating;
      if (!idle || now - lastIdle > 48) {
        lastIdle = now;
        const t = now / 1000;
        cries.forEach((c, i) => { if (c && c.visible && !c.userData.gone) { c.rotation.y = t * 0.9 + i; c.position.y = c.userData.base + Math.sin(t * 1.6 + i) * 0.03; } });
        if (world) world.children.forEach((n) => { if (n.userData && n.userData.flag) n.rotation.y = Math.sin(t * 2) * 0.18; });
        if (bot && idle) bot.head.rotation.y = Math.sin(t * 0.8) * 0.12;
        dirty = true;
      }
      if (dirty) { dirty = false; try { renderer.render(scene, cam); } catch (e) { onLost(); return; } }
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && !dead && !hidden) raf = requestAnimationFrame(frame); }
    const onVis = () => { hidden = document.hidden; if (hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; } else { dirty = true; kick(); } };
    document.addEventListener('visibilitychange', onVis);

    function onLost(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (fail || dead) return;
      fail = true;
      if (opts.onFail) setTimeout(() => opts.onFail(), 0);
    }
    canvas.addEventListener('webglcontextlost', onLost, false);

    /* ---------------- Bewegung ---------------- */
    let token = 0;
    function tween(ms, fn) {
      return new Promise((resolve) => {
        if (dead || ms <= 0) { fn(1); dirty = true; resolve(); return; }
        const my = token;
        const t0 = performance.now();
        animating++;
        const step = (now) => {
          if (dead || my !== token) { animating--; resolve(); return; }
          const t = Math.min(1, (now - t0) / ms);
          fn(t);
          dirty = true;
          if (t < 1) requestAnimationFrame(step); else { animating--; resolve(); }
        };
        requestAnimationFrame(step);
        kick();
      });
    }
    function say(text, wx, wy, wz) {
      unsay();
      const v = new T.Vector3(wx, wy + 0.9, wz).project(cam);
      bubbleEl = document.createElement('div');
      bubbleEl.className = 'cl-bubble3d';
      bubbleEl.textContent = text;
      bubbleEl.style.left = ((v.x * 0.5 + 0.5) * size.w).toFixed(0) + 'px';
      bubbleEl.style.top = ((-v.y * 0.5 + 0.5) * size.h).toFixed(0) + 'px';
      host.appendChild(bubbleEl);
    }
    function unsay() { if (bubbleEl) { bubbleEl.remove(); bubbleEl = null; } }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    Object.assign(api, {
      load(level, sk) {
        L = level; skin = sk || skin || C.SKINS[0];
        build();
        api.reset();
        kick();
        readyResolve(true);
      },
      reset() {
        token++; unsay();
        st.x = L.start.x; st.y = L.start.y; st.d = L.start.d; st.deg = L.start.d * 90; st.z = heightAt(st.x, st.y); st.got = 0; st.open = 0; st.gotMask = 0;
        cries.forEach((c) => { if (c) { c.visible = true; c.userData.gone = false; c.scale.set(1, 1.5, 1); } });
        gateBars.forEach((g) => { g.position.y = heightAt(Math.round(g.position.x), Math.round(g.position.z)) * U; g.visible = true; });
        if (swBtn) swBtn.scale.y = 0.12;
        if (bot) { bot.g.visible = true; placeBot(homePose()); }
        publish();
        kick();
      },
      setSkin(sk) {
        skin = sk;
        if (!L || !bot) return;
        const keepDeg = st.deg;
        world.remove(bot.g, bot.shadow);
        bot = buildBot(skin);
        world.add(bot.shadow, bot.g);
        st.deg = keepDeg;
        placeBot(homePose());
      },
      async run(r, speed) {
        if (dead || !L) return;
        const k = speed == null ? 1 : speed;
        // Halt, Zurück oder ein neuer Lauf (reset zählt token hoch) beendet diesen Lauf sofort: er schreibt danach keinen Zustand mehr
        const my = token;
        const STALE = {};
        const tw = async (ms, fn) => { await tween(ms, fn); if (dead || my !== token) throw STALE; };
        const wt = async (ms) => { await wait(ms); if (dead || my !== token) throw STALE; };
        try {
        for (const ev of r.ev) {
          if (dead) return;
          if (ev.t === 'turn') {
            const a = st.deg, b = a + ev.dir * 90;
            st.d = ev.d;
            await tw(260 * k, (t) => { st.deg = a + (b - a) * ease(t); placeBot(Object.assign(homePose(), { deg: st.deg })); });
            st.deg = b; placeBot(homePose());
          } else if (ev.t === 'move') {
            const fall = r.k === 'fall' && ev === r.ev[0];
            const z0 = heightAt(ev.fx, ev.fy);
            const tz = L.ter[ev.ty * L.w + ev.tx];
            const z1 = tz >= 0 ? tz : 0;
            const dur = (ev.kind === 'hop' ? 540 : ev.kind === 'climb' ? 440 : 380) * k;
            const arc = ev.kind === 'hop' ? 0.65 : ev.kind === 'climb' ? 0.35 : ev.kind === 'down' ? 0.15 : 0.04;
            await tw(dur, (t) => {
              const e = ease(t);
              const y = topY(z0) + (topY(z1) - topY(z0)) * e + Math.sin(Math.PI * t) * arc;
              placeBot({ x: ev.fx + (ev.tx - ev.fx) * e, z: ev.fy + (ev.ty - ev.fy) * e, y: fall ? y - 0.5 * e : y, gy: topY(z0) + (topY(z1) - topY(z0)) * e, lift: Math.sin(Math.PI * t) * arc, swing: Math.sin(t * Math.PI * 4) * 0.7, sc: fall ? 1 - 0.55 * e : 1 });
            });
            st.x = ev.tx; st.y = ev.ty; st.z = Math.max(0, z1);
            if (!fall) placeBot(homePose());
          } else if (ev.t === 'collect') {
            st.got++; st.gotMask |= 1 << ev.i;
            LT.sfx.play('star');
            const c = cries[ev.i];
            if (c) {
              await tw(240 * k, (t) => { c.scale.set(1 + t, 1.5 + t * 1.5, 1 + t); c.position.y = c.userData.base + t * 0.4; });
              c.visible = false; c.userData.gone = true;
            }
            publish();
          } else if (ev.t === 'switch') {
            st.open = 1;
            LT.sfx.play('pop');
            await tw(300 * k, (t) => { gateBars.forEach((g) => { g.position.y = heightAt(Math.round(g.position.x), Math.round(g.position.z)) * U - 1.1 * t; }); if (swBtn) swBtn.scale.y = 0.12 - 0.08 * t; });
            gateBars.forEach((g) => { g.visible = false; });
            publish();
          } else if (ev.t === 'bump') {
            const dx = ev.x - st.x, dz = ev.y - st.y;
            LT.sfx.play('flip');
            await tw(170 * k, (t) => placeBot({ x: st.x + dx * 0.22 * ease(t), z: st.y + dz * 0.22 * ease(t), y: topY(st.z), gy: topY(st.z) }));
            say('Aua!', st.x, topY(st.z), st.y);
            await tw(360 * k, (t) => placeBot({ x: st.x + dx * 0.22 * (1 - ease(t)), z: st.y + dz * 0.22 * (1 - ease(t)), y: topY(st.z), gy: topY(st.z), wob: Math.sin(t * Math.PI * 5) * 0.22 * (1 - t) }));
            placeBot(homePose());
            if (k > 0) await wt(320 * k);
            unsay();
          } else if (ev.t === 'fall') {
            LT.sfx.play('whoosh');
            const ring = new T.Mesh(gRing, M(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, side: T.DoubleSide })));
            ring.rotation.x = -Math.PI / 2; ring.position.set(ev.x, -0.27, ev.y); world.add(ring);
            await tw(420 * k, (t) => { ring.scale.setScalar(0.3 + 1.6 * t); ring.material.opacity = 0.9 * (1 - t); });
            world.remove(ring);
            if (bot) bot.g.visible = false;
            say('Platsch!', ev.x, -0.2, ev.y);
            if (k > 0) await wt(400 * k);
            unsay();
          }
        }
        publish();
        } catch (e) { if (e !== STALE) throw e; }
      },
      async cheer(speed) {
        const k = speed == null ? 1 : speed;
        LT.sfx.play('win');
        const a = st.deg;
        const my = token;
        await tween(950 * k, (t) => { const j = Math.abs(Math.sin(t * Math.PI * 3)); placeBot({ x: st.x, z: st.y, y: topY(st.z) + j * 0.3, gy: topY(st.z), lift: j * 0.3, deg: a - t * 360, armsUp: -2.2 * Math.min(1, t * 6) * (1 - Math.max(0, t - 0.85) / 0.15) }); });
        if (dead || my !== token) return;
        st.deg = a; placeBot(homePose());
      },
      resize() { fit(true); },
      destroy() {
        if (dead) return;
        dead = true; token++;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('resize', onWin);
        window.removeEventListener('orientationchange', onWin);
        if (ro) ro.disconnect();
        canvas.removeEventListener('webglcontextlost', onLost, false);
        unsay();
        disposeWorld();
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        try {
          renderer.dispose();
          // den GL-Kontext freigeben (iOS hält nur wenige gleichzeitig); wo die Erweiterung fehlt, bleibt es beim dispose
          const gl = renderer.getContext();
          if (gl && gl.getExtension && gl.getExtension('WEBGL_lose_context')) renderer.forceContextLoss();
        } catch (e) { /* egal */ }
        canvas.remove();
        host.classList.remove('cl-view3d');
      },
    });
    // Diagnose für Tests: Draw-Calls, Dreiecke, Pixelverhältnis, Zahl der Geometrien
    Object.defineProperty(api, 'stats', { configurable: true, get: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, dpr: renderer.getPixelRatio(), lost: fail, hidden, raf: !!raf, size: { w: size.w, h: size.h } }) });
    return api;
  };
})();
