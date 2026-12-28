/* Tastenwerk – Klavierklang, Metronom, Tonfreigabe. */
(function () {
  'use strict';
  const TW = window.TW;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let ctx = null, out = null, wet = null, micOn = false, silence = null, busyUntil = 0, trackEnd = 0, meter = null;
  const cache = {}, urls = {};
  // 'web': Web Audio, geringste Verzögerung. 'media': Audio-Elemente, laufen wie Musik oder Video.
  let route = 'web', pool = [], turn = 0, lastError = '', bandTag = null, bandUrl = '';
  let stale = false, stuck = 0, checking = 0, resets = 0;

  function session(mic) {
    if (micOn && !mic && ios) stale = true; // nach dem Mikrofon bleibt der Ton sonst an der Hörmuschel
    micOn = !!mic;
    try { if (navigator.audioSession) navigator.audioSession.type = micOn ? 'play-and-record' : 'playback'; } catch (e) {}
  }
  function wav(data, rate) {
    const n = data.length, v = new DataView(new ArrayBuffer(44 + n * 2));
    const text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32000, true);
    return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }));
  }
  const tryPlay = e => { const p = e.play(); if (p) p.catch(x => { if (x.name !== 'AbortError') lastError = x.name; }); };

  /* iPhone/iPad: Web Audio verstummt mit dem Stummschalter. Eine stille Tonspur schaltet auf Medienwiedergabe.
     navigator.audioSession allein genügt nicht: WebKit ignoriert es in eingebetteten Seiten ohne Mikrofonrecht. */
  function keepAwake() {
    if (route === 'media' && !pool.length) {
      // Elemente bei einer Berührung einmal starten, danach dürfen sie jederzeit spielen
      const quiet = wav(new Float32Array(2205), 22050);
      for (let i = 0; i < 12; i++) { const e = new Audio(quiet); e.preload = 'auto'; tryPlay(e); pool.push(e); }
      bandTag = new Audio(quiet);
      tryPlay(bandTag);
    }
    if (!ios || micOn) { if (silence) silence.pause(); return; }
    if (!silence) {
      // Nicht völlig still, sondern unhörbar leise: Eine reine Nullspur darf iOS als stumm übergehen
      silence = new Audio(wav(new Float32Array(22050).map((_, i) => (i % 2 ? 1 : -1) * 0.0001), 22050));
      silence.loop = true;
      silence.setAttribute('x-webkit-airplay', 'deny');
    }
    if (silence.paused) tryPlay(silence);
  }
  /* Nach App-Wechsel, Bildschirmsperre oder Anruf bleibt die Tonausgabe auf iOS oft hängen, obwohl sie "running" meldet.
     Deshalb wird sie bei der nächsten Berührung neu aufgebaut. */
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (silence) silence.pause(); if (ios) stale = true; } });
  window.addEventListener('pageshow', e => { if (e.persisted) stale = true; });
  function reset() {
    stale = false;
    if (!ctx) return;
    resets++;
    const old = ctx;
    ctx = null;
    old.onstatechange = null;
    old.close().catch(() => {});
  }
  /* Läuft die Uhr der Tonausgabe wirklich? Zweimal hintereinander nicht: anderer Tonweg. */
  function watch() {
    if (checking || route !== 'web' || !ctx) return;
    const c = ctx, from = c.currentTime;
    checking = setTimeout(() => {
      checking = 0;
      if (c !== ctx || document.hidden) return;
      if (c.state === 'running' && c.currentTime > from) { stuck = 0; return; }
      stale = true;
      if (++stuck > 1) { route = 'media'; lastError = 'Web Audio hängt'; }
    }, 700);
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
      meter = ctx.createAnalyser();
      meter.fftSize = 1024;
      comp.connect(meter);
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
    if (stale && !micOn) reset(); // nur innerhalb einer Berührung darf iOS den Ton neu starten
    session(micOn); ac(); keepAwake(); watch();
  }, true));

  const markBusy = ms => { busyUntil = Math.max(busyUntil, performance.now() + ms); };

  /* Klavierton: zehn leicht verstimmte Teiltöne, hohe klingen schneller aus, dazu das Hammergeräusch */
  function samples(m) {
    if (cache[m]) return cache[m];
    const sr = ctx ? ctx.sampleRate : 44100, f0 = TW.freqOf(m), n = Math.round(sr * Math.min(4.5, 2.6 * Math.max(1, Math.pow(261 / f0, 0.45))));
    const d = new Float32Array(n);
    const B = 0.0004;
    for (let k = 1; k <= 10; k++) {
      const f = f0 * k * Math.sqrt(1 + B * k * k);
      if (f > sr * 0.45) break;
      const amp = Math.pow(k, -1.25) * (k === 7 ? 0.4 : 1);
      const tau = 0.95 / (1 + 0.38 * (k - 1)) * Math.pow(261 / f0, 0.45), fall = Math.exp(-1 / (tau * sr));
      // Abklingende Sinustöne als Drehung gerechnet: gleiches Ergebnis wie sin und exp, aber viel schneller
      [[0.6, 1], [0.4, 1.0007]].forEach(([part, detune]) => {
        const w = (2 * Math.PI * f * detune) / sr, c = Math.cos(w) * fall, s = Math.sin(w) * fall, end = Math.min(n, Math.round(7.1 * tau * sr));
        let x = amp * part, y = 0;
        for (let i = 0; i < end; i++) { d[i] += y; const z = x * c - y * s; y = x * s + y * c; x = z; }
      });
    }
    let peak = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      if (t < 0.02) d[i] += (Math.random() * 2 - 1) * 0.14 * Math.exp(-t / 0.005);
      d[i] *= Math.min(1, t / 0.002);
      peak = Math.max(peak, Math.abs(d[i]));
    }
    const out = Math.round(sr * 0.3); // Ende ausblenden, sonst knackt ein lang gehaltener Ton
    for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / out) / peak;
    return (cache[m] = { d, sr });
  }

  function buffer(m) {
    const s = samples(m);
    if (!s.buf) { s.buf = ctx.createBuffer(1, s.d.length, s.sr); s.buf.getChannelData(0).set(s.d); }
    return s.buf;
  }
  function playMedia(url, ms, vol, delay) {
    setTimeout(() => {
      const e = pool[turn++ % pool.length];
      if (!e) return;
      clearTimeout(e.stopper);
      e.src = url;
      e.volume = Math.min(1, vol);
      tryPlay(e);
      e.stopper = setTimeout(() => e.pause(), ms);
    }, (delay || 0) * 1000);
  }

  /* fromPlayer: Ton des Kindes. App-Töne blenden das Mikrofon kurz aus. */
  function note(m, opts) {
    const o = opts || {};
    const busy = () => { if (!o.fromPlayer || micOn) markBusy((o.delay || 0) * 1000 + Math.min(o.len || 1.4, 1) * 1000 + 350); };
    if (route === 'media') {
      keepAwake();
      const s = samples(m);
      urls[m] = urls[m] || wav(s.d, s.sr);
      playMedia(urls[m], (o.len || 1.4) * 1000 + 250, o.vol || 1, o.delay);
      busy();
      return;
    }
    if (!ac()) return;
    const t = ctx.currentTime + (o.delay || 0), len = o.len || 1.4;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer(m);
    g.gain.setValueAtTime((o.vol || 1) * 0.75, t);
    g.gain.setTargetAtTime(0, t + len, 0.09);
    s.connect(g); g.connect(out); g.connect(wet);
    s.start(t); s.stop(t + len + 0.7);
    busy();
  }
  function click(accent) {
    if (route === 'media') {
      const id = accent ? 'tick1' : 'tick0';
      if (!urls[id]) {
        const d = new Float32Array(2205), hz = accent ? 1760 : 1175;
        for (let i = 0; i < d.length; i++) d[i] = 0.5 * Math.sin(2 * Math.PI * hz * i / 22050) * Math.exp(-i / 350);
        urls[id] = wav(d, 22050);
      }
      playMedia(urls[id], 120, 0.6);
      markBusy(170);
      return;
    }
    if (!ac()) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = accent ? 1760 : 1175;
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.06);
    markBusy(170);
  }

  /* Fertige Tonspur (Band) zum Zeitpunkt when (performance.now) starten. Liefert die Stopp-Funktion. */
  function track(t, when, vol = 0.55) {
    trackEnd = when + (t.d.length / t.sr) * 1000;
    const quiet = () => { trackEnd = performance.now() + 350; };
    if (route === 'media') {
      keepAwake();
      if (bandUrl) URL.revokeObjectURL(bandUrl);
      bandUrl = wav(t.d.map(x => x * Math.min(1, vol * 1.33)), t.sr); // eingerechnet, weil iOS die Lautstärke von Elementen nicht regeln lässt
      bandTag.src = bandUrl;
      bandTag.load();
      const timer = setTimeout(() => tryPlay(bandTag), Math.max(0, when - performance.now()));
      return () => { clearTimeout(timer); bandTag.pause(); quiet(); };
    }
    if (!ac()) return () => {};
    const buf = ctx.createBuffer(1, t.d.length, t.sr), s = ctx.createBufferSource(), g = ctx.createGain();
    buf.getChannelData(0).set(t.d);
    s.buffer = buf;
    g.gain.value = vol;
    s.connect(g); g.connect(out);
    const wait = (when - performance.now()) / 1000;
    s.start(ctx.currentTime + Math.max(0, wait), Math.max(0, -wait));
    return () => { g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); s.stop(ctx.currentTime + 0.2); quiet(); };
  }

  /* Für die Hörprobe: Was gibt die App gerade wirklich aus? */
  function level() {
    if (route === 'media') return pool.some(e => !e.paused && !e.ended && e.currentTime > 0) ? 0.3 : 0;
    if (!meter) return 0;
    const f = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(f);
    return Math.sqrt(f.reduce((s, x) => s + x * x, 0) / f.length);
  }
  const report = () => [
    'Weg ' + route, 'Audio ' + (ctx ? ctx.state + ' ' + ctx.sampleRate : 'nicht gestartet'),
    'Sitzung ' + (navigator.audioSession ? navigator.audioSession.type : 'keine'),
    'Stille Spur ' + (silence ? (silence.paused ? 'steht' : 'läuft') : 'keine'),
    'Mikrofon ' + (micOn ? 'an' : 'aus'), 'Neustarts ' + resets,
    'Fehler ' + (lastError || 'keiner'), navigator.userAgent].join(' | ');

  TW.sound = { unlock() { ac(); keepAwake(); }, context: ac, session, note, track, prepare: m => { samples(m); }, samples, click, level, report,
    route(r) { if (r) { route = r; lastError = ''; } return route; },
    blocked: () => route === 'web' && !!ctx && (ctx.state !== 'running' || stuck > 0), ios,
    isBusy: () => performance.now() < Math.max(busyUntil, trackEnd) };
})();
