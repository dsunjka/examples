/* Tastenzoo – 3D-Bühne: Lackklavier, Tiere, Perlen, Konfetti. Mit flachem Ersatz ohne WebGL.
   Schnittstelle: press(i, black) · hint(list, fingers) · group(n) · beads(list) · cheer()
                  wobble(i) · onKey = (i, black) => {} */
(function () {
  'use strict';
  const TZ = (window.TZ = window.TZ || {});
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= 3D ================= */
  function make3D(host, api) {
    const T = window.THREE;
    const { NOTES, BLACKS } = TZ;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-label', '3D-Spielklavier');
    canvas.setAttribute('role', 'img');
    host.appendChild(canvas);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, 1, 0.1, 200);

    function canvasTex(w, h, draw) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      return t;
    }
    scene.background = canvasTex(4, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#5b6fd6');
      gr.addColorStop(0.45, '#a9a4ee');
      gr.addColorStop(0.75, '#ffc9c2');
      gr.addColorStop(1, '#ffe3b8');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });

    // Spiegelungen für den Hochglanz-Lack: kleine Studio-Umgebung
    let env = null;
    try {
      const pm = new T.PMREMGenerator(renderer);
      const room = new T.Scene();
      room.add(new T.Mesh(new T.BoxGeometry(20, 20, 20),
        new T.MeshBasicMaterial({ color: 0x8d86c9, side: T.BackSide })));
      [[0, 9, 0, 10, 0.2, 10, 0xffffff], [-9, 2, 2, 0.2, 7, 4, 0xfff0d8], [9, 3, -2, 0.2, 5, 6, 0xd8ecff], [0, -9, 0, 14, 0.2, 14, 0xffd6a8]]
        .forEach(p => {
          const m = new T.Mesh(new T.BoxGeometry(p[3], p[4], p[5]), new T.MeshBasicMaterial({ color: p[6] }));
          m.position.set(p[0], p[1], p[2]);
          room.add(m);
        });
      env = pm.fromScene(room, 0.04).texture;
      scene.environment = env;
      pm.dispose();
    } catch (e) { env = null; }

    scene.add(new T.HemisphereLight(0xfff6ee, 0x7a6ab0, 0.55));
    const sun = new T.DirectionalLight(0xffffff, 0.75);
    sun.position.set(-4, 11, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
    sun.shadow.radius = 4;
    scene.add(sun);

    const lacquer = (color, extra) => new T.MeshPhysicalMaterial(Object.assign({
      color: new T.Color(color).convertSRGBToLinear(), roughness: 0.22, metalness: 0.0,
      clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: 0.75
    }, extra || {}));

    function roundedBox(w, h, d, r) {
      const s = new T.Shape();
      const x = -w / 2, y = -d / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
      s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      const b = Math.min(r, h / 2) * 0.6;
      const g = new T.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 8 });
      g.rotateX(-Math.PI / 2);
      g.translate(0, -(h - 2 * b) / 2, 0);
      return g;
    }
    function add(parent, geo, mat, x, y, z, noShadow) {
      const m = new T.Mesh(geo, mat);
      m.position.set(x || 0, y || 0, z || 0);
      if (!noShadow) { m.castShadow = true; m.receiveShadow = true; }
      parent.add(m);
      return m;
    }

    const piano = new T.Group();
    scene.add(piano);

    // Gehäuse
    const red = lacquer('#c92a48');
    const gold = lacquer('#ffcc55', { metalness: 0.7, roughness: 0.28 });
    add(piano, roundedBox(9.5, 0.7, 4.7, 0.3), red, 0, -0.55, -0.25);
    add(piano, roundedBox(0.55, 1.0, 4.7, 0.22), red, -4.55, -0.12, -0.25);
    add(piano, roundedBox(0.55, 1.0, 4.7, 0.22), red, 4.55, -0.12, -0.25);
    add(piano, roundedBox(9.5, 1.35, 1.35, 0.3), red, 0, 0.12, -2.15);
    add(piano, roundedBox(8.6, 0.09, 0.09, 0.04), gold, 0, 0.82, -1.55);
    add(piano, roundedBox(8.6, 0.12, 0.14, 0.05), gold, 0, -0.45, 2.12);
    [-4.1, 4.1].forEach(x => add(piano, new T.CylinderGeometry(0.22, 0.14, 1.1, 20), gold, x, -1.4, 1.5));

    // Boden
    const floor = add(scene, new T.CircleGeometry(30, 64), lacquer('#e9b98f', { roughness: 0.55, clearcoat: 0.4 }), 0, -1.95, 0);
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;

    // schwebende Zauberkugeln im Hintergrund
    const bubbles = [];
    for (let i = 0; i < 14; i++) {
      const b = add(scene, new T.SphereGeometry(0.18 + (i % 4) * 0.09, 20, 14),
        lacquer(NOTES[i % 8].color, { transparent: true, opacity: 0.75 }),
        (i - 6.5) * 1.35, 1.5 + ((i * 37) % 11) * 0.36, -6 - (i % 3), true);
      b.userData.y = b.position.y;
      bubbles.push(b);
    }

    function label(text, color, sub) {
      return canvasTex(128, 128, g => {
        g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fillStyle = color; g.fill();
        g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 6;
        g.font = '800 70px "Baloo 2", system-ui, sans-serif';
        g.fillText(text, 64, sub ? 58 : 70);
        if (sub) { g.font = '800 34px "Baloo 2", system-ui, sans-serif'; g.fillText(sub, 64, 102); }
      });
    }

    /* ---------- Tiere ---------- */
    const white = lacquer('#ffffff'), dark = lacquer('#1d1836'), orange = lacquer('#ff9d2e'), pinkD = lacquer('#e0407f');
    function ball(p, r, mat, x, y, z, sx, sy, sz) {
      const m = add(p, new T.SphereGeometry(r, 24, 18), mat, x, y, z);
      if (sx) m.scale.set(sx, sy, sz);
      return m;
    }
    function cone(p, r, h, mat, x, y, z, rx, rz) {
      const m = add(p, new T.ConeGeometry(r, h, 18), mat, x, y, z);
      m.rotation.set(rx || 0, 0, rz || 0);
      return m;
    }
    function eyes(p, y, z, dx) {
      [-1, 1].forEach(s => {
        ball(p, 0.085, white, s * dx, y, z);
        ball(p, 0.048, dark, s * dx, y, z + 0.065);
        ball(p, 0.016, white, s * dx + 0.02, y + 0.022, z + 0.108);
      });
    }
    function animal(i) {
      const g = new T.Group();
      const c = lacquer(NOTES[i].color);
      ball(g, 0.38, c, 0, 0.36, 0, 1, 0.95, 0.9);
      if (i === 0) { // Marienkäfer
        ball(g, 0.2, dark, 0, 0.6, 0.18, 1.35, 0.9, 0.9);
        eyes(g, 0.64, 0.32, 0.11);
        [[-0.2, 0.34, 0.29], [0.2, 0.34, 0.29], [-0.08, 0.16, 0.3], [0.13, 0.5, 0.3]].forEach(q => ball(g, 0.07, dark, q[0], q[1], q[2], 1, 1, 0.5));
        [-1, 1].forEach(s => { cone(g, 0.02, 0.26, dark, s * 0.14, 0.86, 0.14, 0, -s * 0.4); ball(g, 0.045, dark, s * 0.19, 0.98, 0.14); });
      } else if (i === 1) { // Fuchs
        [-1, 1].forEach(s => { cone(g, 0.15, 0.34, c, s * 0.22, 0.76, -0.02, 0, -s * 0.3); cone(g, 0.07, 0.18, dark, s * 0.225, 0.78, 0.07, 0, -s * 0.3); });
        ball(g, 0.2, white, 0, 0.24, 0.28, 1.2, 0.8, 0.8);
        ball(g, 0.055, dark, 0, 0.3, 0.45);
        eyes(g, 0.48, 0.3, 0.14);
      } else if (i === 2) { // Küken
        cone(g, 0.1, 0.2, orange, 0, 0.34, 0.38, Math.PI / 2);
        eyes(g, 0.5, 0.29, 0.14);
        [-0.25, 0, 0.25].forEach(a => cone(g, 0.045, 0.2, c, a * 0.4, 0.76, 0, 0, -a * 1.6));
        [-1, 1].forEach(s => ball(g, 0.15, c, s * 0.37, 0.28, 0.02, 0.5, 0.9, 0.9));
      } else if (i === 3) { // Frosch
        [-1, 1].forEach(s => ball(g, 0.15, c, s * 0.19, 0.68, 0.08));
        eyes(g, 0.72, 0.19, 0.19);
        add(g, new T.TorusGeometry(0.17, 0.022, 8, 24, Math.PI), dark, 0, 0.4, 0.34).rotation.z = Math.PI;
        [-1, 1].forEach(s => ball(g, 0.06, pinkD, s * 0.25, 0.34, 0.29, 1, 0.7, 0.4));
      } else if (i === 4) { // Schildkröte
        ball(g, 0.44, lacquer('#0b7a6f'), 0, 0.42, -0.14, 1, 0.95, 0.8);
        ball(g, 0.25, lacquer('#8ee3a8'), 0, 0.5, 0.27);
        eyes(g, 0.56, 0.47, 0.1);
        [-1, 1].forEach(s => ball(g, 0.13, lacquer('#8ee3a8'), s * 0.33, 0.1, 0.18, 1, 0.6, 1.2));
      } else if (i === 5) { // Wal
        ball(g, 0.28, white, 0, 0.22, 0.17, 1.1, 0.65, 0.8);
        eyes(g, 0.46, 0.3, 0.17);
        const water = lacquer('#bfe8ff', { transparent: true, opacity: 0.85 });
        cone(g, 0.035, 0.26, water, 0, 0.84, 0, Math.PI);
        [-1, 1].forEach(s => { ball(g, 0.07, water, s * 0.12, 1.0, 0); ball(g, 0.15, c, s * 0.4, 0.22, 0, 1, 0.35, 0.6); });
      } else if (i === 6) { // Krake
        ball(g, 0.34, c, 0, 0.55, 0.02);
        for (let k = 0; k < 7; k++) {
          const a = -1.7 + k * 0.57;
          ball(g, 0.11, c, Math.sin(a) * 0.39, 0.1, Math.cos(a) * 0.27, 1, 0.8, 1);
        }
        eyes(g, 0.58, 0.32, 0.13);
        add(g, new T.TorusGeometry(0.07, 0.02, 8, 20), dark, 0, 0.42, 0.33, true);
      } else { // Schweinchen
        [-1, 1].forEach(s => cone(g, 0.14, 0.26, c, s * 0.24, 0.72, 0, 0.2, -s * 0.5));
        ball(g, 0.15, pinkD, 0, 0.32, 0.33, 1.15, 0.85, 0.7);
        [-1, 1].forEach(s => ball(g, 0.03, dark, s * 0.055, 0.32, 0.44));
        eyes(g, 0.53, 0.29, 0.15);
      }
      return g;
    }

    /* ---------- Tasten ---------- */
    const keys = [], blacks = [], animals = [], pickables = [];
    const KX = i => (i - 3.5) * 1.06;
    NOTES.forEach((n, i) => {
      const pivot = new T.Group();
      pivot.position.set(KX(i), 0, -1.45);
      piano.add(pivot);
      const mat = lacquer('#fffaf2', { emissive: new T.Color(n.color).convertSRGBToLinear(), emissiveIntensity: 0 });
      const k = add(pivot, roundedBox(1.0, 0.42, 3.45, 0.14), mat, 0, 0, 1.75);
      k.userData = { i, black: false };
      const dot = add(pivot, new T.CircleGeometry(0.39, 36), new T.MeshBasicMaterial({ map: label(n.name, n.color), transparent: true, toneMapped: false }), 0, 0.225, 2.82, true);
      dot.rotation.x = -Math.PI / 2;
      dot.userData = k.userData;
      keys.push({ pivot, mat, t: 0, hint: false, base: mat.color.clone(), tint: new T.Color(n.color).convertSRGBToLinear() });
      pickables.push(k, dot);

      const a = animal(i);
      a.position.set(KX(i), 0.8, -2.15);
      a.traverse(o => { o.userData = { i, black: false }; if (o.isMesh) pickables.push(o); });
      piano.add(a);
      animals.push({ g: a, jump: 0, wob: 0, depth: 1, size: 1.24 });
    });
    BLACKS.forEach((b, i) => {
      const pivot = new T.Group();
      pivot.position.set((KX(b.after) + KX(b.after + 1)) / 2, 0.32, -1.45);
      piano.add(pivot);
      const mat = lacquer('#2a2350', { emissive: new T.Color('#ffd86b').convertSRGBToLinear(), emissiveIntensity: 0 });
      const k = add(pivot, roundedBox(0.58, 0.46, 2.0, 0.12), mat, 0, 0, 1.0);
      k.userData = { i, black: true };
      blacks.push({ pivot, mat, t: 0, group: b.group });
      pickables.push(k);
    });

    /* ---------- Hinweis: großer Pfeil (mit Fingerzahl) und Ring auf der Taste ---------- */
    const DOT_Z = 1.37; // Farbpunkt auf der Taste
    const arrowTex = {};
    function arrowLabel(i, finger) {
      const id = i + '-' + (finger || 0);
      return arrowTex[id] || (arrowTex[id] = canvasTex(160, 200, g => {
        g.beginPath();
        g.moveTo(55, 12); g.lineTo(105, 12); g.lineTo(105, 100); g.lineTo(146, 100);
        g.lineTo(80, 188); g.lineTo(14, 100); g.lineTo(55, 100); g.closePath();
        g.lineJoin = 'round';
        g.lineWidth = 24; g.strokeStyle = '#2a2350'; g.stroke();
        g.lineWidth = 12; g.strokeStyle = '#fff'; g.stroke();
        g.fillStyle = NOTES[i].color; g.fill();
        if (finger) {
          g.beginPath(); g.arc(80, 82, 40, 0, 7); g.fillStyle = '#fff'; g.fill();
          g.fillStyle = '#2a2350'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '800 58px "Baloo 2", system-ui, sans-serif'; g.fillText(String(finger), 80, 87);
        }
      }));
    }
    const ringGeo = new T.TorusGeometry(0.45, 0.055, 10, 40);
    const arrows = NOTES.map((n, i) => {
      const spr = new T.Sprite(new T.SpriteMaterial({ map: arrowLabel(i), transparent: true, depthTest: false, toneMapped: false }));
      spr.scale.set(0.96, 1.2, 1);
      spr.renderOrder = 5;
      spr.visible = false;
      piano.add(spr);
      const ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0x2a2350, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(KX(i), 0.25, DOT_Z);
      ring.visible = false;
      piano.add(ring);
      return { spr, ring };
    });

    /* ---------- Noten-Perlen, die auf die Tasten fallen ---------- */
    const beadPool = [];
    const beadMats = NOTES.map(n => lacquer(n.color, { emissive: new T.Color(n.color).convertSRGBToLinear(), emissiveIntensity: 0.2 }));
    const beadGeo = new T.SphereGeometry(0.33, 24, 18);
    const tubeGeo = new T.CylinderGeometry(0.2, 0.2, 1, 18);
    function getBead(k) {
      while (beadPool.length <= k) {
        const g = new T.Group();
        const s = new T.Mesh(beadGeo, beadMats[0]);
        const t = new T.Mesh(tubeGeo, beadMats[0]);
        const top = new T.Mesh(beadGeo, beadMats[0]);
        top.scale.set(0.6, 0.6, 0.6);
        g.add(s, t, top);
        piano.add(g);
        beadPool.push({ g, s, t, top });
      }
      return beadPool[k];
    }

    /* ---------- Funken & Konfetti ---------- */
    const bits = [];
    const bitGeo = new T.BoxGeometry(0.14, 0.14, 0.04);
    const bitMats = NOTES.map(n => new T.MeshBasicMaterial({ color: new T.Color(n.color), toneMapped: false }));
    function spark(x, y, z, ci, count, power) {
      if (reduced) count = Math.min(count, 4);
      for (let k = 0; k < count && bits.length < 220; k++) {
        const m = new T.Mesh(bitGeo, bitMats[ci === null ? k % 8 : ci]);
        m.position.set(x, y, z);
        scene.add(m);
        bits.push({ m, vx: (Math.random() - 0.5) * power, vy: Math.random() * power + 1, vz: (Math.random() - 0.3) * power * 0.6, life: 1.2 + Math.random() * 0.6 });
      }
    }

    /* ---------- Kamera passt sich an ---------- */
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const asp = w / h;
      camera.aspect = asp;
      const tall = asp < 1;
      const elev = (tall ? 58 : 36) * Math.PI / 180;
      // Im Hochformat werden die Tasten länger, damit Kinderfinger Platz haben
      piano.scale.z = tall ? Math.min(2.4, 1 + (1.15 - asp) * 2.6) : 1;
      // Tiere nicht mitstrecken
      animals.forEach(a => { a.depth = 1 / piano.scale.z; a.size = tall ? 1.38 : 1.24; });
      const needW = tall ? 9.0 : 9.9, needH = (tall ? 4.4 : 5.0) * piano.scale.z;
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      const dist = Math.max(needW / (2 * tan * asp), needH / (2 * tan)) + (tall ? 1.1 : 1.6);
      const target = new T.Vector3(0, 0.45, -0.05);
      camera.position.set(0, target.y + Math.sin(elev) * dist, target.z + Math.cos(elev) * dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(host);
    resize();

    /* ---------- Berührung ---------- */
    const ray = new T.Raycaster();
    const pt = new T.Vector2();
    const held = new Map();
    function pick(e) {
      const r = canvas.getBoundingClientRect();
      pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(pt, camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      return hit ? hit.object.userData : null;
    }
    function touch(e, glide) {
      const u = pick(e);
      const id = u ? (u.black ? 'b' : 'w') + u.i : '';
      if (glide && held.get(e.pointerId) === id) return;
      held.set(e.pointerId, id);
      if (u && api.onKey) api.onKey(u.i, u.black);
    }
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); touch(e, false); });
    canvas.addEventListener('pointermove', e => { if (held.has(e.pointerId) && api.glide) touch(e, true); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => canvas.addEventListener(t, e => held.delete(e.pointerId)));
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; if (api.onLost) api.onLost(); });

    /* ---------- Schnittstelle ---------- */
    api.press = (i, black) => {
      const k = (black ? blacks : keys)[i];
      k.t = 1;
      if (!black) {
        animals[i].jump = 1;
        spark(KX(i), 1.2, -1.2, i, 9, 2.4);
      }
    };
    api.wobble = i => { animals[i].wob = 1; };
    api.hint = (list, fingers, noArrow) => {
      keys.forEach((k, i) => {
        k.hint = list.includes(i);
        arrows[i].spr.visible = k.hint && !noArrow;
        arrows[i].spr.material.map = arrowLabel(i, fingers && fingers[i]);
      });
    };
    let glowGroup = 0;
    api.group = n => { glowGroup = n; };
    let beads = [];
    api.beads = list => { beads = list; };
    api.cheer = () => {
      animals.forEach((a, i) => { a.jump = 1 + i * 0.12; });
      for (let k = -3; k <= 3; k++) spark(k * 1.2, 3.2, 0, null, 14, 3.5);
    };

    let last = performance.now(), skip = 0, dead = false;
    function frame(now) {
      if (dead) return;
      requestAnimationFrame(frame);
      if (document.querySelector('#overlay.sheet:not([hidden])') && (skip = (skip + 1) % 6)) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      keys.forEach(k => {
        k.t = Math.max(0, k.t - dt * 4);
        k.pivot.rotation.x = k.t * 0.085;
        k.mat.color.copy(k.base).lerp(k.tint, k.hint ? 0.8 + 0.2 * Math.sin(t * 5) : k.t * 0.6);
        k.mat.emissiveIntensity = k.t * 0.55 + (k.hint ? 0.28 + 0.22 * Math.sin(t * 5) : 0);
      });
      blacks.forEach(k => {
        k.t = Math.max(0, k.t - dt * 4);
        k.pivot.rotation.x = k.t * 0.09;
        k.mat.emissiveIntensity = k.t * 0.5 + (glowGroup === k.group ? 0.3 + 0.25 * Math.sin(t * 5) : 0);
      });
      animals.forEach((a, i) => {
        a.jump = Math.max(0, a.jump - dt * 2.2);
        a.wob = Math.max(0, a.wob - dt * 1.6);
        const j = a.jump > 0 && a.jump <= 1 ? Math.sin((1 - a.jump) * Math.PI) : 0;
        a.g.position.y = 0.8 + j * 0.75 + (reduced ? 0 : Math.sin(t * 2 + i) * 0.03);
        a.g.scale.set(a.size - j * 0.1, a.size + j * 0.16, (a.size - j * 0.1) * a.depth);
        a.g.rotation.z = Math.sin(t * 22) * 0.22 * a.wob;
        a.g.rotation.y = reduced ? 0 : Math.sin(t * 0.8 + i * 1.7) * 0.18;
      });
      const list = typeof beads === 'function' ? beads() : beads;
      arrows.forEach((a, i) => {
        a.spr.position.set(KX(i), 1.25 + (reduced ? 0 : Math.abs(Math.sin(t * 3.4)) * 0.55), DOT_Z);
        const landing = list.some(b => b.n === i && Math.abs(b.at) < 0.15);
        a.ring.visible = a.spr.visible || list.length > 0 || keys[i].hint;
        const pulse = landing ? 1.35 : a.spr.visible ? 1.05 + Math.sin(t * 6) * 0.12 : 1;
        a.ring.scale.set(pulse, pulse, 1);
        a.ring.material.color.set(landing ? '#ffffff' : '#2a2350');
      });
      // beads: [{n, at (Schläge bis zum Spielen), len}]
      let used = 0;
      for (const b of list) {
        if (b.at > 3.2 || b.at + b.len < -0.1) continue;
        const o = getBead(used++);
        const UNIT = 0.8;
        const y = 0.5 + Math.max(0, b.at) * UNIT;
        const h = Math.max(0, b.len - 0.7) * UNIT - Math.max(0, -b.at) * UNIT;
        o.g.visible = true;
        o.g.position.set(KX(b.n), y, DOT_Z);
        o.s.material = o.t.material = o.top.material = beadMats[b.n];
        o.t.visible = o.top.visible = h > 0.05;
        if (h > 0.05) { o.t.scale.y = h; o.t.position.y = h / 2; o.top.position.y = h; }
      }
      for (let k = used; k < beadPool.length; k++) beadPool[k].g.visible = false;
      for (let k = bits.length - 1; k >= 0; k--) {
        const p = bits[k];
        p.life -= dt; p.vy -= 6 * dt;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        p.m.rotation.x += dt * 7; p.m.rotation.y += dt * 5;
        if (p.life <= 0 || p.m.position.y < -1.9) { scene.remove(p.m); bits.splice(k, 1); }
      }
      if (!reduced) bubbles.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 0.6 + i) * 0.3; });
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
    api.is3D = true;
    return api;
  }

  /* ================= Flacher Ersatz ohne WebGL ================= */
  function makeFlat(host, api) {
    const { NOTES, BLACKS } = TZ;
    const faces = ['🐞', '🦊', '🐥', '🐸', '🐢', '🐳', '🐙', '🐷'];
    const wrap = document.createElement('div');
    wrap.className = 'flat';
    wrap.innerHTML = '<div class="flat-friends">' + faces.map(f => '<span>' + f + '</span>').join('') +
      '</div><div class="flat-keys"></div>';
    host.appendChild(wrap);
    const bed = wrap.querySelector('.flat-keys');
    const friends = wrap.querySelectorAll('.flat-friends span');
    function key(cls, i, black, html) {
      const b = document.createElement('button');
      b.className = cls;
      b.type = 'button';
      b.innerHTML = html;
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (api.onKey) api.onKey(i, black); });
      bed.appendChild(b);
      return b;
    }
    const keys = NOTES.map((n, i) => {
      const b = key('fk', i, false, '<i></i><b style="background:' + n.color + '">' + n.name + '</b>');
      b.style.setProperty('--c', n.color);
      b.setAttribute('aria-label', 'Taste ' + n.name);
      return b;
    });
    const blacks = BLACKS.map((n, i) => {
      const b = key('bk', i, true, '');
      b.style.left = ((n.after + 1) / 8) * 100 + '%';
      b.setAttribute('aria-label', 'schwarze Taste');
      return b;
    });
    const flash = (el, cls, ms) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
    api.press = (i, black) => { flash((black ? blacks : keys)[i], 'down', 220); if (!black) flash(friends[i], 'jump', 420); };
    api.wobble = i => flash(friends[i], 'wob', 600);
    api.hint = (list, fingers) => keys.forEach((k, i) => {
      k.setAttribute('data-hint', list.includes(i) ? '1' : '');
      k.classList.toggle('hint', list.includes(i));
      k.querySelector('i').textContent = (fingers && fingers[i]) || (list.includes(i) ? '▼' : '');
    });
    api.group = n => blacks.forEach((b, i) => b.classList.toggle('glow', BLACKS[i].group === n));
    api.beads = () => {};
    api.cheer = () => friends.forEach((f, i) => setTimeout(() => flash(f, 'jump', 420), i * 90));
    api.is3D = false;
    return api;
  }

  function remember(api) {
    const hint = api.hint, group = api.group;
    api.last = { hint: [[]], group: 0 };
    api.hint = (...args) => { api.last.hint = args; hint(...args); };
    api.group = n => { api.last.group = n; group(n); };
    return api;
  }
  TZ.makeStage = function (host) {
    const api = { onKey: null, glide: false };
    if (window.THREE) {
      try { return remember(make3D(host, api)); }
      catch (e) { console.warn('3D nicht möglich', e); host.textContent = ''; }
    }
    return remember(makeFlat(host, api));
  };
  TZ.makeFlatStage = function (host, old) {
    host.textContent = '';
    const last = old.last;
    const api = remember(makeFlat(host, old));
    api.hint(...last.hint);
    api.group(last.group);
    return api;
  };
})();
