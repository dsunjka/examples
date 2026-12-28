/* Tastenwerk – Bühne: schwarzer Flügel, Notenbahn. 3D (three.js), sonst 2D auf Canvas.
   API: range(lo, hi) · press(m, kind) · hint([{ m, f: Finger, h: Hand }]) · bars(fn) · names(on) · onKey(m) */
(function () {
  'use strict';
  const TW = window.TW;
  const { isBlack, nameOf } = TW;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COL = { note: '#f0b352', dark: '#c77f2a', left: '#6fa8ff', leftDark: '#4576d6', ok: '#3fd0b0', bad: '#ff5f56', ink: '#14161f' };

  const colorOf = b => b.state || (b.h === 'L' ? (isBlack(b.m) ? 'leftDark' : 'left') : isBlack(b.m) ? 'dark' : 'note');
  // Lage der Tasten in Einheiten weißer Tastenbreiten
  function layout(lo, hi) {
    const keys = [];
    let w = 0;
    for (let m = lo; m <= hi; m++) {
      if (isBlack(m)) keys.push({ m, black: true, x: w });
      else { keys.push({ m, black: false, x: w + 0.5 }); w++; }
    }
    return { keys, white: w };
  }

  function make3D(host, api) {
    const T = window.THREE;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '3D-Klaviertastatur');
    host.appendChild(canvas);
    const scene = new T.Scene();
    scene.background = new T.Color(COL.ink).convertSRGBToLinear();
    const camera = new T.PerspectiveCamera(15, 1, 1, 400);
    const lin = c => new T.Color(c).convertSRGBToLinear();

    try {
      const pm = new T.PMREMGenerator(renderer), room = new T.Scene();
      room.add(new T.Mesh(new T.BoxGeometry(30, 30, 30), new T.MeshBasicMaterial({ color: 0x1a1d2b, side: T.BackSide })));
      [[0, 13, 2, 16, 0.2, 3, 0xffffff], [0, 13, -7, 16, 0.2, 2, 0xffe2b0], [-13, 4, 0, 0.2, 9, 5, 0x9fb4ff], [13, 4, 0, 0.2, 9, 5, 0xffc37a]].forEach(p => {
        const m = new T.Mesh(new T.BoxGeometry(p[3], p[4], p[5]), new T.MeshBasicMaterial({ color: p[6] }));
        m.position.set(p[0], p[1], p[2]);
        room.add(m);
      });
      scene.environment = pm.fromScene(room, 0.03).texture;
      pm.dispose();
    } catch (e) { /* ohne Spiegelungen */ }

    scene.add(new T.HemisphereLight(0xfff3e0, 0x30345a, 0.3));
    const sun = new T.DirectionalLight(0xfff1dc, 0.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 1024);
    sun.shadow.radius = 3;
    scene.add(sun, sun.target);

    const gloss = (c, x) => new T.MeshPhysicalMaterial(Object.assign({ color: lin(c), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }, x || {}));
    function box(w, h, d, r) { // abgerundeter Quader, hinten bei z = 0
      const s = new T.Shape(), a = -w / 2;
      s.moveTo(a, 0); s.lineTo(a, d - r); s.quadraticCurveTo(a, d, a + r, d);
      s.lineTo(-a - r, d); s.quadraticCurveTo(-a, d, -a, d - r); s.lineTo(-a, 0); s.closePath();
      const b = 0.035;
      const g = new T.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 5 });
      g.rotateX(Math.PI / 2);
      g.translate(0, -b, 0);
      return g;
    }
    function tex(w, h, draw) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'));
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      t.anisotropy = 4;
      return t;
    }
    const FONT = '"Bricolage Grotesque", system-ui, sans-serif';

    let rig = null, keys = {}, picks = [], boardDir = null, boardTop = 10, W = 8, lo = 60, hi = 72, showNames = true, hinted = [];
    const barMats = {};
    ['note', 'dark', 'left', 'leftDark', 'ok', 'bad'].forEach(k => { barMats[k] = gloss(COL[k], { emissive: lin(COL[k]), emissiveIntensity: 0.3, roughness: 0.45, clearcoat: 0.4, envMapIntensity: 0.25 }); });
    let barPool = [];
    const TILT = 62 * Math.PI / 180;

    const nameTexes = {};
    const nameTex = m => nameTexes[m % 12] || (nameTexes[m % 12] = tex(128, 128, g => {
      g.fillStyle = '#4a4d5e'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 84px ' + FONT; g.fillText(nameOf(m), 64, 70);
    }));

    let unitPx = 40, per = 1.25; // Bahnlänge je Schlag, auf schmalen Tasten entsprechend mehr
    function build() {
      const pw = host.clientWidth, ph = host.clientHeight;
      if (!pw || !ph) return;
      renderer.setSize(pw, ph, false);
      if (rig) {
        scene.remove(rig);
        rings.forEach(r => rig.remove(r));
        rig.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material && !Object.values(barMats).includes(o.material)) { o.material.dispose(); }
        });
      }
      rig = new T.Group();
      scene.add(rig);
      keys = {}; picks = []; barPool = [];
      const lay = layout(lo, hi);
      W = lay.white;
      const unit = pw / W;               // Pixel je weiße Taste
      unitPx = unit;
      per = Math.max(1.25, 54 / unit);
      const elev = 50 * Math.PI / 180;
      // Tastenlänge füllt etwa die halbe Bühne
      const L = Math.max(2.2, Math.min(unit < 16 ? 13 : 9, (ph * 0.52) / (unit * Math.sin(elev))));
      const add = (geo, mat, x, y, z, parent) => {
        const m = new T.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        (parent || rig).add(m);
        return m;
      };
      const X = x => x - W / 2;
      const whiteGeo = box(0.965, 0.5, L, 0.09), blackGeo = box(0.56, 0.62, L * 0.62, 0.1);
      lay.keys.forEach(k => {
        const pivot = new T.Group();
        pivot.position.set(X(k.x), k.black ? 0.38 : 0, 0);
        rig.add(pivot);
        const mat = gloss(k.black ? '#101116' : '#fdf9f0', { envMapIntensity: k.black ? 1 : 0.55, emissive: lin(COL.note), emissiveIntensity: 0 });
        const mesh = add(k.black ? blackGeo : whiteGeo, mat, 0, 0, 0, pivot);
        mesh.userData.m = k.m;
        picks.push(mesh);
        const e = { pivot, mat, t: 0, kind: '', base: mat.color.clone(), black: k.black, x: X(k.x) };
        if (!k.black) {
          const big = unit < 22 ? 0.95 : 0.7, lab = new T.Mesh(new T.PlaneGeometry(big, big), new T.MeshBasicMaterial({ transparent: true, map: nameTex(k.m) }));
          lab.rotation.x = -Math.PI / 2;
          lab.position.set(0, 0.012, L - 0.62);
          e.tiny = unit < 14 && k.m % 12 !== 0; // auf sehr schmalen Tasten steht nur noch das C
          lab.visible = showNames && !e.tiny;
          pivot.add(lab);
          e.lab = lab;
        }
        keys[k.m] = e;
      });
      // Filzstreifen, Lackleiste, Messing: wie am echten Flügel
      add(new T.BoxGeometry(W + 0.2, 0.2, 0.16), new T.MeshStandardMaterial({ color: lin('#8e1f2f'), roughness: 1 }), 0, 0.12, -0.02);
      add(new T.BoxGeometry(W + 3, 0.9, 0.5), gloss('#0b0c11'), 0, 0.1, -0.36);
      add(new T.BoxGeometry(W + 3, 0.05, 0.07), gloss('#e2b25c', { metalness: 0.9, roughness: 0.25 }), 0, 0.57, -0.14);
      add(new T.BoxGeometry(W + 3, 0.5, 0.7), gloss('#0b0c11'), 0, -0.45, L + 0.42);
      [-1, 1].forEach(s => add(new T.BoxGeometry(1.5, 1.1, L + 1.2), gloss('#0b0c11'), s * (W / 2 + 0.78), -0.1, L / 2));

      /* Kamera: Tastatur über volle Breite, Vorderkante am unteren Rand */
      camera.aspect = pw / ph;
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      const front = new T.Vector3(0, 0, L);
      const dist = ((W + 0.25) / 2) / (tan * camera.aspect);
      camera.position.set(0, front.y + Math.sin(elev) * dist, front.z + Math.cos(elev) * dist);
      camera.far = dist * 2 + 150;
      camera.lookAt(front);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const p = new T.Vector3(0, -0.2, L + 0.12).project(camera);
      camera.projectionMatrix.elements[9] = p.y + 0.97; // Bild verschieben statt kippen
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

      /* Notenbahn: Lacktafel, die hinter den Tasten aufsteigt */
      boardDir = new T.Vector3(0, Math.sin(TILT), -Math.cos(TILT));
      boardTop = 3;
      const probe = new T.Vector3();
      while (boardTop < 140) {
        probe.set(0, 0.6, -0.65).addScaledVector(boardDir, boardTop).project(camera);
        if (probe.y > 1.05) break;
        boardTop += 0.5;
      }
      const board = new T.Mesh(new T.PlaneGeometry(W * 3 + 60, boardTop + 6), new T.MeshStandardMaterial({ color: lin('#191c2a'), roughness: 0.55 }));
      board.rotation.x = -(Math.PI / 2 - TILT);
      board.position.set(0, 0.6, -0.65).addScaledVector(boardDir, (boardTop + 6) / 2);
      board.receiveShadow = true;
      rig.add(board);
      const cEdges = new Set(lay.keys.filter(k => k.m % 12 === 0).map(k => k.x - 0.5));
      const laneMat = new T.MeshBasicMaterial({ color: lin('#2b3046') });
      for (let i = 0; i <= W; i++) {
        const oct = cEdges.has(i);
        const ln = new T.Mesh(new T.PlaneGeometry(oct ? 0.045 : 0.018, boardTop + 6), laneMat);
        ln.rotation.x = board.rotation.x;
        ln.position.set(X(i), 0.62, -0.64).addScaledVector(boardDir, (boardTop + 6) / 2);
        rig.add(ln);
      }
      sun.position.set(-W * 0.4, 14, L + 8);
      sun.target.position.set(0, 0, 0);
      const r = W * 0.75 + 3;
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 60 + W });
      sun.shadow.camera.updateProjectionMatrix();
      rings.forEach(r => rig.add(r));
    }

    /* Marker auf der gesuchten Taste, bei Bedarf mit Fingerzahl */
    const markTex = {};
    const mark = (f, h) => markTex[h + f] || (markTex[h + f] = tex(128, 128, g => {
      g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fillStyle = h === 'L' ? COL.left : COL.note; g.fill();
      g.lineWidth = 7; g.strokeStyle = '#14161f'; g.stroke();
      g.fillStyle = '#14161f'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 74px ' + FONT;
      if (f) g.fillText(String(f), 64, 69);
      else { g.beginPath(); g.moveTo(38, 48); g.lineTo(90, 48); g.lineTo(64, 90); g.fill(); }
    }));
    const rings = [];
    function getRing(i) {
      if (!rings[i]) {
        const r = rings[i] = new T.Sprite(new T.SpriteMaterial({ map: mark(0, 'R'), transparent: true, depthTest: false }));
        r.renderOrder = 9;
        r.visible = false;
        if (rig) rig.add(r);
      }
      return rings[i];
    }

    const bits = [], bitGeo = new T.SphereGeometry(0.05, 6, 5), bitMat = new T.MeshBasicMaterial({ color: lin('#ffe3a8') });
    function sparks(x) {
      if (reduced) return;
      for (let k = 0; k < 12 && bits.length < 90; k++) {
        const m = new T.Mesh(bitGeo, bitMat);
        m.position.set(x + (Math.random() - 0.5) * 0.5, 0.7, -0.3);
        scene.add(m);
        bits.push({ m, v: new T.Vector3((Math.random() - 0.5) * 2.4, 2 + Math.random() * 3, Math.random() * 1.5), life: 0.7 });
      }
    }

    function getBar(i) {
      if (!barPool[i]) {
        const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), barMats.note);
        m.rotation.x = -(Math.PI / 2 - TILT);
        rig.add(m);
        barPool[i] = m;
      }
      return barPool[i];
    }

    const ray = new T.Raycaster(), pt = new T.Vector2(), held = new Map();
    function pick(e) {
      const r = canvas.getBoundingClientRect();
      pt.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      ray.setFromCamera(pt, camera);
      const h = ray.intersectObjects(picks, false)[0];
      return h ? h.object.userData.m : null;
    }
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); const m = pick(e); held.set(e.pointerId, m); if (m !== null && api.onKey) api.onKey(m); });
    canvas.addEventListener('pointermove', e => {
      if (!held.has(e.pointerId) || !api.glide) return;
      const m = pick(e);
      if (m !== held.get(e.pointerId)) { held.set(e.pointerId, m); if (m !== null && api.onKey) api.onKey(m); }
    });
    ['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, e => held.delete(e.pointerId)));

    let dead = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; if (api.onLost) api.onLost(); });
    let sizeTimer = 0;
    new ResizeObserver(() => { clearTimeout(sizeTimer); sizeTimer = setTimeout(() => { if (!dead) build(); }, 60); }).observe(host);

    api.range = (a, b) => { if (a === lo && b === hi && rig) return; lo = a; hi = b; build(); };
    api.press = (m, kind) => { const k = keys[m]; if (!k) return; k.t = 1; k.kind = kind || ''; if (kind === 'ok') sparks(k.x); };
    api.hint = list => { hinted = (list || []).map(x => Object.assign({ f: 0, h: 'R' }, x)); };
    api.names = on => { showNames = on; Object.values(keys).forEach(k => { if (k.lab) k.lab.visible = on && !k.tiny; }); };
    let barsFn = null;
    api.bars = fn => { barsFn = fn; };

    const cHint = lin(COL.note), cLeft = lin(COL.left), cOk = lin(COL.ok), cBad = lin(COL.bad);
    let last = performance.now(), skip = 0;
    function frame(now) {
      if (dead) return;
      requestAnimationFrame(frame);
      if (api.covered && (skip = (skip + 1) % 8)) return;
      const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000;
      last = now;
      for (const m in keys) {
        const k = keys[m], on = hinted.find(x => x.m === Number(m)), cOn = on && on.h === 'L' ? cLeft : cHint;
        k.t = Math.max(0, k.t - dt * 3.2);
        k.pivot.rotation.x = k.t * 0.05;
        const c = k.kind === 'ok' ? cOk : k.kind === 'bad' ? cBad : cHint;
        const amt = k.t > 0 ? Math.min(1, k.t * 1.2) * (k.kind ? 0.9 : 0.55) : 0;
        const pulse = on ? 0.72 + 0.18 * Math.sin(t * 5) : 0;
        k.mat.color.copy(k.base).lerp(amt > pulse ? c : cOn, Math.max(amt, pulse));
        k.mat.emissive.copy(amt > pulse ? c : cOn);
        k.mat.emissiveIntensity = Math.max(amt * 0.3, pulse * 0.12);
      }
      hinted.forEach((q, i) => {
        const r = getRing(i), h = keys[q.m];
        r.visible = !!h;
        if (!h) return;
        const map = mark(q.f, q.h);
        if (r.material.map !== map) { r.material.map = map; r.material.needsUpdate = true; }
        const s = (h.black ? 0.62 : 0.78) * Math.max(1, Math.min(1.7, 24 / unitPx));
        r.scale.set(s, s, 1);
        r.position.set(h.x, (h.black ? 0.75 : 0.45) + (reduced ? 0 : Math.abs(Math.sin(t * 3)) * 0.2), h.black ? 2 : h.lab.position.z - 0.95);
      });
      for (let i = hinted.length; i < rings.length; i++) rings[i].visible = false;
      const list = barsFn ? barsFn() : [];
      let n = 0;
      for (const b of list) {
        const k = keys[b.m];
        if (!k) continue;
        const from = Math.max(0, b.at) * per, to = Math.min(boardTop + 4, (b.at + b.len) * per - 0.12);
        if (to <= 0.03 || from > boardTop + 2) continue;
        const o = getBar(n++);
        o.visible = true;
        o.material = barMats[colorOf(b)];
        o.scale.set(k.black ? 0.5 : 0.8, to - from, 0.2);
        o.position.set(k.x, 0.66, -0.56).addScaledVector(boardDir, (from + to) / 2);
      }
      for (; n < barPool.length; n++) barPool[n].visible = false;
      for (let i = bits.length - 1; i >= 0; i--) {
        const p = bits[i];
        p.life -= dt; p.v.y -= 9 * dt;
        p.m.position.addScaledVector(p.v, dt);
        if (p.life <= 0) { scene.remove(p.m); bits.splice(i, 1); }
      }
      renderer.render(scene, camera);
    }
    build();
    requestAnimationFrame(frame);
    return api;
  }

  /* ---------- 2D-Ersatz mit gleicher Notenbahn ---------- */
  function make2D(host, api) {
    const c = document.createElement('canvas');
    host.appendChild(c);
    const g = c.getContext('2d');
    let lo = 60, hi = 72, lay = layout(lo, hi), hinted = [], showNames = true, barsFn = null;
    const lit = {};
    const geo = () => { const w = host.clientWidth, h = host.clientHeight; return { w, h, u: w / lay.white, top: h * 0.46 }; };
    const rect = (k, q) => k.black ? [k.x * q.u - q.u * 0.29, q.top, q.u * 0.58, (q.h - q.top) * 0.62] : [(k.x - 0.5) * q.u + 1, q.top, q.u - 2, q.h - q.top - 4];
    c.addEventListener('pointerdown', e => {
      e.preventDefault();
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, q = geo();
      const hit = [...lay.keys].sort((a, b) => b.black - a.black).find(k => { const [a, b, w, h] = rect(k, q); return x >= a && x <= a + w && y >= b && y <= b + h; });
      if (hit && api.onKey) api.onKey(hit.m);
    });
    api.range = (a, b) => { lo = a; hi = b; lay = layout(lo, hi); };
    api.press = (m, kind) => { lit[m] = { t: performance.now(), kind }; };
    api.hint = list => { hinted = list || []; };
    api.names = on => { showNames = on; };
    api.bars = fn => { barsFn = fn; };
    (function frame() {
      requestAnimationFrame(frame);
      const q = geo(), dpr = devicePixelRatio || 1;
      if (!q.w) return;
      if (c.width !== Math.round(q.w * dpr) || c.height !== Math.round(q.h * dpr)) { c.width = Math.round(q.w * dpr); c.height = Math.round(q.h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#191c2a'; g.fillRect(0, 0, q.w, q.h);
      (barsFn ? barsFn() : []).forEach(b => {
        const k = lay.keys.find(x => x.m === b.m);
        if (!k) return;
        const per = 46, y1 = q.top - Math.max(0, b.at) * per, y0 = q.top - (b.at + b.len) * per + 5;
        if (y1 <= y0 || y1 < 0) return;
        const w = q.u * (k.black ? 0.5 : 0.8);
        g.fillStyle = COL[colorOf(b)];
        g.fillRect(k.x * q.u - w / 2, y0, w, y1 - y0);
      });
      [...lay.keys].sort((a, b) => a.black - b.black).forEach(k => {
        const [x, y, w, h] = rect(k, q), l = lit[k.m], on = l && performance.now() - l.t < 260, tip = hinted.find(z => z.m === k.m);
        g.fillStyle = on ? COL[l.kind || 'note'] : tip ? (tip.h === 'L' ? COL.left : COL.note) : k.black ? '#101116' : '#f7f2e8';
        g.fillRect(x, y, w, h);
        g.fillStyle = '#4a4d5e'; g.textAlign = 'center'; g.font = '700 ' + Math.min(22, q.u * 0.5) + 'px system-ui';
        if (!k.black && showNames && (q.u >= 14 || k.m % 12 === 0)) g.fillText(nameOf(k.m), x + w / 2, y + h - 12);
        if (tip && tip.f) { g.fillStyle = '#14161f'; g.fillText(String(tip.f), x + w / 2, y + h - 44); }
      });
    })();
    return api;
  }

  function remember(api) {
    const wrap = name => { const f = api[name]; api.last[name] = null; api[name] = (...a) => { api.last[name] = a; f(...a); }; };
    api.last = api.last || {};
    const old = Object.assign({}, api.last);
    ['range', 'hint', 'bars', 'names'].forEach(wrap);
    ['range', 'hint', 'bars', 'names'].forEach(n => { if (old[n]) api[n](...old[n]); });
    return api;
  }
  TW.makeStage = function (host) {
    const api = { onKey: null, glide: false, covered: false };
    if (window.THREE) {
      try {
        api.onLost = () => { host.textContent = ''; remember(make2D(host, api)); };
        return remember(make3D(host, api));
      } catch (e) { console.warn('3D nicht möglich', e); host.textContent = ''; }
    }
    return remember(make2D(host, api));
  };
})();
