/* Tastenzoo – „Zauberohr“: erkennt die Tasten des echten Spielklaviers.
   Spielklaviere klingen sehr verschieden (Metallstäbe sind nicht harmonisch,
   Elektro-Klaviere klingen eine Oktave höher oder tiefer). Deshalb merkt sich
   die App beim Einrichten den Klang jeder Taste und vergleicht danach nur noch
   mit diesen Vorlagen. Alles bleibt auf dem Gerät, nichts wird aufgenommen. */
(function (root) {
  'use strict';

  const FFT_N = 16384;
  const PER_SEMI = 4;
  const F_LO = 130;
  const BINS = 12 * PER_SEMI * 6; // 6 Oktaven ab 130 Hz

  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const xr = re[b] * cr - im[b] * ci;
          const xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
          const t = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = t;
        }
      }
    }
  }

  /* Klang-Fingerabdruck: logarithmisches Spektrum, nur die Spitzen, normiert */
  function features(samples, sampleRate) {
    const re = new Float64Array(FFT_N);
    const im = new Float64Array(FFT_N);
    const n = Math.min(samples.length, FFT_N);
    for (let i = 0; i < n; i++) re[i] = samples[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
    fft(re, im);
    const half = FFT_N / 2;
    const mag = new Float64Array(half);
    for (let i = 0; i < half; i++) mag[i] = Math.hypot(re[i], im[i]);
    const hz = sampleRate / FFT_N;
    const raw = new Float64Array(BINS);
    for (let b = 0; b < BINS; b++) {
      const f = F_LO * Math.pow(2, b / (12 * PER_SEMI));
      const x = f / hz;
      const i = Math.floor(x);
      if (i + 1 >= half) break;
      raw[b] = Math.sqrt(mag[i] + (mag[i + 1] - mag[i]) * (x - i));
    }
    const out = new Float32Array(BINS);
    const W = 6 * PER_SEMI;
    let max = 0;
    for (let b = 0; b < BINS; b++) if (raw[b] > max) max = raw[b];
    for (let b = 0; b < BINS; b++) {
      let s = 0, c = 0;
      for (let k = Math.max(0, b - W); k <= Math.min(BINS - 1, b + W); k++) { s += raw[k]; c++; }
      const v = raw[b] - 1.3 * (s / c) - 0.06 * max;
      out[b] = v > 0 ? v : 0;
    }
    return normalize(out);
  }

  function normalize(v) {
    let s = 0;
    for (let i = 0; i < v.length; i++) s += v[i] * v[i];
    s = Math.sqrt(s) || 1;
    for (let i = 0; i < v.length; i++) v[i] /= s;
    return v;
  }

  // Kosinus-Ähnlichkeit, verzeiht eine Verschiebung um ein Viertel Halbton
  function similarity(a, b) {
    let best = 0;
    for (let shift = -1; shift <= 1; shift++) {
      let s = 0;
      for (let i = 1; i < a.length - 1; i++) s += a[i] * b[i + shift];
      if (s > best) best = s;
    }
    return best;
  }

  function classify(feat, templates) {
    let best = -1, bestScore = 0, second = 0;
    const scores = templates.map(t => (t ? similarity(feat, t) : 0));
    scores.forEach((s, i) => {
      if (s > bestScore) { second = bestScore; bestScore = s; best = i; }
      else if (s > second) second = s;
    });
    return { note: best, score: bestScore, margin: bestScore - second, scores };
  }

  function rmsOf(buf, from) {
    let s = 0;
    for (let i = from; i < buf.length; i++) s += buf[i] * buf[i];
    return Math.sqrt(s / (buf.length - from));
  }

  /* Anschlag-Erkennung: merkt sich den Grundpegel und meldet deutliche Anstiege */
  function makeOnset() {
    let floor = 0.004, prev = 0, last = -1e9;
    return function (rms, now) {
      const hit = rms > Math.max(0.012, floor * 3.2) && rms > prev * 1.45 && now - last > 170;
      floor = rms < floor ? floor * 0.9 + rms * 0.1 : floor * 0.995 + Math.min(rms, floor * 3) * 0.005;
      prev = rms;
      if (hit) last = now;
      return hit;
    };
  }

  let stream = null, source = null, analyser = null, timer = 0;
  const listeners = { note: null, raw: null, level: null };
  let templates = null;

  async function start(ctx) {
    if (analyser) return true;
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    });
    source = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 8192;
    source.connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    const onset = makeOnset();
    let pending = 0;
    timer = setInterval(() => {
      if (!analyser) return;
      analyser.getFloatTimeDomainData(buf);
      const now = performance.now();
      const rms = rmsOf(buf, buf.length - 1024);
      if (listeners.level) listeners.level(rms);
      const busy = root.TZ && root.TZ.sound && root.TZ.sound.isBusy();
      const hit = onset(rms, now);
      if (busy) { pending = 0; return; }
      if (hit) pending = now + 130; // Anschlaggeräusch abwarten
      if (pending && now >= pending) {
        pending = 0;
        const len = Math.min(buf.length, Math.round(ctx.sampleRate * 0.12));
        const feat = features(buf.subarray(buf.length - len), ctx.sampleRate);
        if (listeners.raw) listeners.raw(feat);
        if (listeners.note && templates) {
          const r = classify(feat, templates);
          if (r.note >= 0 && r.score >= 0.5) listeners.note(r.note, r);
        }
      }
    }, 16);
    return true;
  }

  function stop() {
    clearInterval(timer);
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (source) source.disconnect();
    stream = source = analyser = null;
  }

  const api = {
    start, stop, features, similarity, classify, normalize, makeOnset,
    isOn: () => !!analyser,
    on(type, fn) { listeners[type] = fn; },
    setTemplates(list) { templates = list ? list.map(t => (t ? Float32Array.from(t) : null)) : null; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.TZ = root.TZ || {}; root.TZ.ear = api; }
})(typeof window !== 'undefined' ? window : globalThis);
