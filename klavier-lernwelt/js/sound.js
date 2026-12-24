/* Tastenzoo – Klang (Spielklavier-Synth) und Vorlesestimme. */
(function () {
  'use strict';
  const TZ = (window.TZ = window.TZ || {});

  let ctx = null;
  let master = null;

  /* iPhone/iPad: Ohne das bleibt die App bei umgelegtem Stummschalter stumm. */
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let micOn = false;
  let silence = null;
  function session(mic) {
    micOn = !!mic;
    try { if (navigator.audioSession) navigator.audioSession.type = micOn ? 'play-and-record' : 'playback'; } catch (e) {}
  }
  // Eine stille Tonspur schaltet ältere iOS-Versionen auf Medienwiedergabe
  function keepMediaAwake() {
    if (!ios || navigator.audioSession || micOn) return;
    if (!silence) {
      const rate = 8000, n = rate / 2;
      const v = new DataView(new ArrayBuffer(44 + n));
      const text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true);
      v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true);
      v.setUint16(32, 1, true); v.setUint16(34, 8, true); text(36, 'data'); v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
      let bin = '';
      new Uint8Array(v.buffer).forEach(b => { bin += String.fromCharCode(b); });
      silence = new Audio('data:audio/wav;base64,' + btoa(bin));
      silence.loop = true;
    }
    if (silence.paused) { const p = silence.play(); if (p) p.catch(() => {}); }
  }
  // Jede Berührung darf den Ton wieder aufwecken
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(type => window.addEventListener(type, () => {
    session(micOn);
    ac();
    keepMediaAwake();
  }, true));

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = 0.8;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
    return ctx;
  }

  // Solange die App selbst Geräusche macht, hört das Mikrofon nicht zu.
  let busyUntil = 0;
  function markBusy(ms) { busyUntil = Math.max(busyUntil, performance.now() + ms); }

  function partial(t, freq, gain, decay, type) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + decay + 0.05);
  }

  /* Glockiger Spielklavier-Ton */
  function tone(freq, opts) {
    if (!ac()) return;
    const o = opts || {};
    const t = ctx.currentTime + (o.delay || 0);
    const len = o.len || 1.1;
    const v = o.vol || 1;
    partial(t, freq, 0.34 * v, len, 'triangle');
    // Tiefe Töne kann ein kleiner Lautsprecher kaum: kräftige Obertöne machen sie hörbar
    if (freq < 250) {
      partial(t, freq * 2, 0.2 * v, len * 0.9);
      partial(t, freq * 3, 0.18 * v, len * 0.8);
      partial(t, freq * 4, 0.12 * v, len * 0.7);
      partial(t, freq * 5, 0.07 * v, len * 0.5);
    }
    partial(t, freq * 2.0, 0.12 * v, len * 0.6);
    partial(t, freq * 3.01, 0.05 * v, len * 0.35);
    partial(t, freq * 5.4, 0.035 * v, 0.12);
    // Selbstgehörtes ausblenden: nur für App-Vorspiel, nicht für Tastendruck des Kindes
    if (!o.fromChild) markBusy((o.delay || 0) * 1000 + Math.min(len, 0.8) * 1000 + 150);
  }

  function click(accent, delay) {
    if (!ac()) return;
    const t = ctx.currentTime + (delay || 0);
    partial(t, accent ? 1500 : 1000, 0.18, 0.06, 'square');
    markBusy((delay || 0) * 1000 + 200);
  }

  function drum(delay) {
    if (!ac()) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.16);
    g.gain.setValueAtTime(0.7, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + 0.25);
  }

  function fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { delay: i * 0.11, len: 0.9, vol: 0.7 }));
  }
  function soft() { tone(196, { len: 0.35, vol: 0.35 }); }

  /* ---------- Vorlesen ---------- */
  let claudeTts = null;
  let ttsBroken = false;
  if (window.claude && window.claude.use) {
    window.claude.use('tts').then(t => { claudeTts = t; }).catch(() => {});
  }
  let voiceOn = true;
  let sayId = 0;

  function clean(text) {
    return text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F]/gu, '').trim();
  }

  function deviceSay(text, id) {
    const s = window.speechSynthesis;
    if (!s || !window.SpeechSynthesisUtterance) return;
    try {
      s.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE';
      u.rate = 0.95;
      u.pitch = 1.15;
      const v = s.getVoices().find(x => /^de/i.test(x.lang));
      if (v) u.voice = v;
      const done = () => { if (id === sayId) busyUntil = performance.now() + 250; };
      u.onend = done;
      u.onerror = done;
      markBusy(Math.min(8000, 500 + text.length * 70));
      s.speak(u);
      // Bleibt die Stimme stumm (kommt in Safari vor), sofort wieder zuhören
      setTimeout(() => { if (id === sayId && !s.speaking && !s.pending) busyUntil = performance.now(); }, 700);
    } catch (e) { /* ohne Stimme geht es auch */ }
  }

  function say(text) {
    if (!voiceOn) return;
    const t = clean(text);
    if (!t) return;
    const id = ++sayId;
    if (claudeTts && !ttsBroken) {
      markBusy(Math.min(8000, 900 + t.length * 70));
      claudeTts.speak(t, { language: 'de', rate: 0.95 }).then(
        () => { if (id === sayId) busyUntil = performance.now() + 250; },
        err => {
          const code = err && err.code;
          if (id !== sayId || code === 'viewer_stopped' || code === 'cancelled') return;
          if (code !== 'rate_limited' && code !== 'busy') ttsBroken = true;
          deviceSay(t, id);
        }
      );
    } else {
      deviceSay(t, id);
    }
  }

  function hush() {
    sayId++;
    try { if (claudeTts) claudeTts.stop(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    busyUntil = performance.now() + 100;
  }

  // Wartet, bis Pling ausgesprochen hat
  function quiet() {
    return new Promise(resolve => {
      const end = performance.now() + 8000;
      (function check() {
        if (performance.now() >= busyUntil || performance.now() > end) resolve();
        else setTimeout(check, 100);
      })();
    });
  }

  TZ.sound = {
    session,
    quiet,
    blocked: () => !!ctx && ctx.state !== 'running',
    unlock: ac,
    context: ac,
    tone, click, drum, fanfare, soft, say, hush,
    setVoice(v) { voiceOn = v; if (!v) hush(); },
    isBusy() { return performance.now() < busyUntil; }
  };
})();
