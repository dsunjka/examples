/* Tastenwerk – Klavierklang, Metronom, Tonfreigabe. */
(function () {
  'use strict';
  const TW = window.TW;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let ctx = null, out = null, wet = null, micOn = false, silence = null, busyUntil = 0;
  const cache = {};

  function session(mic) {
    micOn = !!mic;
    try { if (navigator.audioSession) navigator.audioSession.type = micOn ? 'play-and-record' : 'playback'; } catch (e) {}
  }
  // Ältere iOS-Versionen: stille Tonspur, damit der Stummschalter die App nicht stumm macht
  function keepAwake() {
    if (!ios || navigator.audioSession || micOn) return;
    if (!silence) {
      const n = 4000, v = new DataView(new ArrayBuffer(44 + n));
      const text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true);
      v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
      v.setUint16(32, 1, true); v.setUint16(34, 8, true); text(36, 'data'); v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
      let bin = '';
      new Uint8Array(v.buffer).forEach(b => { bin += String.fromCharCode(b); });
      silence = new Audio('data:audio/wav;base64,' + btoa(bin));
      silence.loop = true;
    }
    if (silence.paused) { const p = silence.play(); if (p) p.catch(() => {}); }
  }

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      const comp = ctx.createDynamicsCompressor();
      out = ctx.createGain();
      out.gain.value = 0.9;
      out.connect(comp);
      comp.connect(ctx.destination);
      // kleiner Konzertsaal
      const len = Math.round(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      const rev = ctx.createConvolver();
      rev.buffer = ir;
      wet = ctx.createGain();
      wet.gain.value = 0.16;
      wet.connect(rev);
      rev.connect(comp);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(t => window.addEventListener(t, () => {
    session(micOn); ac(); keepAwake();
  }, true));

  const markBusy = ms => { busyUntil = Math.max(busyUntil, performance.now() + ms); };

  /* Klavierton: zehn leicht verstimmte Teiltöne, hohe klingen schneller aus, dazu das Hammergeräusch */
  function sample(m) {
    if (cache[m]) return cache[m];
    const sr = ctx.sampleRate, f0 = TW.freqOf(m), n = Math.round(sr * 2.6);
    const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    const B = 0.0004;
    for (let k = 1; k <= 10; k++) {
      const f = f0 * k * Math.sqrt(1 + B * k * k);
      if (f > sr * 0.45) break;
      const amp = Math.pow(k, -1.25) * (k === 7 ? 0.4 : 1);
      const tau = 0.95 / (1 + 0.38 * (k - 1)) * Math.pow(261 / f0, 0.45);
      const w = (2 * Math.PI * f) / sr, w2 = w * 1.0007;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const e = Math.exp(-t / tau);
        if (e < 0.0008) break;
        d[i] += amp * e * (0.6 * Math.sin(w * i) + 0.4 * Math.sin(w2 * i));
      }
    }
    let peak = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      if (t < 0.02) d[i] += (Math.random() * 2 - 1) * 0.14 * Math.exp(-t / 0.005);
      d[i] *= Math.min(1, t / 0.002);
      peak = Math.max(peak, Math.abs(d[i]));
    }
    for (let i = 0; i < n; i++) d[i] /= peak;
    return (cache[m] = buf);
  }

  /* fromPlayer: Ton des Kindes. App-Töne blenden das Mikrofon kurz aus. */
  function note(m, opts) {
    if (!ac()) return;
    const o = opts || {};
    const t = ctx.currentTime + (o.delay || 0), len = o.len || 1.4;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = sample(m);
    g.gain.setValueAtTime((o.vol || 1) * 0.5, t);
    g.gain.setTargetAtTime(0, t + len, 0.09);
    s.connect(g); g.connect(out); g.connect(wet);
    s.start(t); s.stop(t + len + 0.7);
    if (!o.fromPlayer || micOn) markBusy((o.delay || 0) * 1000 + Math.min(len, 1) * 1000 + 350);
  }
  function click(accent) {
    if (!ac()) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = accent ? 1760 : 1175;
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.06);
    markBusy(170);
  }

  TW.sound = { unlock: ac, context: ac, session, note, click,
    blocked: () => !!ctx && ctx.state !== 'running',
    isBusy: () => performance.now() < busyUntil };
})();
