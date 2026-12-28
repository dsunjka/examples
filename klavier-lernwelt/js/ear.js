/* Tastenwerk – Gehör: erkennt die Tasten des echten Klaviers über das Mikrofon.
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

  /* Anschlag-Erkennung: Anstieg gegenüber dem leisesten der letzten 5 Messungen,
     damit auch Wiederholungen auf noch klingenden Tasten erkannt werden.
     Die Schwelle richtet sich nach dem Raum: iPhones liefern ohne automatische Verstärkung sehr leise Signale */
  function makeOnset() {
    let floor = 0.003, last = -1e9;
    const h = [];
    return function (rms, now) {
      const low = h.length ? Math.min(...h) : 0;
      const hit = rms > Math.max(0.0009, floor * 3) && rms > low * 1.5 && now - last > 170;
      h.push(rms);
      if (h.length > 5) h.shift();
      floor = rms < floor ? floor * 0.8 + rms * 0.2 : floor * 1.002;
      if (hit) { last = now; h.length = 0; h.push(rms); }
      return hit;
    };
  }

  let stream = null, source = null, analyser = null, timer = 0, audio = null;
  const listeners = { note: null, raw: null, level: null };
  let templates = null;

  let starting = null, seen = 0, heardAt = 0, plain = false, loudest = 0, error = '';
  function start() {
    if (!starting) starting = openStream().finally(() => { starting = null; });
    return starting;
  }
  const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  const pause = ms => new Promise(r => setTimeout(r, ms));

  async function openStream() {
    if (analyser && stream.getTracks().every(t => t.readyState === 'live') && !dead()) { wake(); return true; }
    stop();
    stream = await navigator.mediaDevices.getUserMedia({ audio: plain ? true : RAW });
    await connect();
    return true;
  }
  /* Eigener Audio-Kontext fürs Hören, erst nach der Freigabe erzeugt: Safari hält einen älteren Kontext
     bei der Mikrofonfrage an, und seine Abtastrate passt danach oft nicht mehr zum Mikrofon. */
  async function connect() {
    const mine = stream;
    mine.getTracks().forEach(t => { t.onended = () => { if (stream === mine) stop(); }; });
    const C = root.AudioContext || root.webkitAudioContext;
    for (let go = 0; go < 2; go++) {
      if (audio) audio.close().catch(() => {});
      audio = new C();
      wake();
      for (let i = 0; i < 12 && audio.state !== 'running'; i++) await pause(50);
      if (stream !== mine) return;
      if (audio.state === 'running') break;
    }
    source = audio.createMediaStreamSource(mine);
    analyser = audio.createAnalyser();
    analyser.fftSize = 8192;
    source.connect(analyser);
    seen = heardAt = performance.now();
    listen();
  }
  function wake() { if (audio && audio.state !== 'running') audio.resume().catch(e => { error = e.name; }); }
  // Wo der Browser eine Berührung verlangt, weckt sie das Gehör
  if (root.addEventListener) ['pointerup', 'touchend', 'click'].forEach(t => root.addEventListener(t, wake, true));
  // Kommt seit zwei Sekunden exakt null an? Echte Mikrofone rauschen immer
  const dead = () => !!analyser && audio.state === 'running' && performance.now() - heardAt > 2000;

  function listen() {
    clearInterval(timer);
    const buf = new Float32Array(analyser.fftSize), rate = audio.sampleRate;
    const onset = makeOnset();
    let pending = 0, retried = false, top = 0;
    timer = setInterval(() => {
      if (!analyser) return;
      const now = performance.now();
      if (audio.state !== 'running') { heardAt = now; if (now - seen > 1000) { seen = now; wake(); } return; }
      analyser.getFloatTimeDomainData(buf);
      const rms = rmsOf(buf, buf.length - 3072);
      if (rms > 1e-7) heardAt = now;
      else if (dead() && !retried && !document.hidden) { retried = true; reopen(); return; }
      loudest = Math.max(loudest * 0.9995, rms);
      if (listeners.level) listeners.level(rms);
      const busy = root.TW && root.TW.sound && root.TW.sound.isBusy();
      const hit = onset(rms, now);
      if (busy) { pending = 0; return; }
      if (hit) { pending = now + 130; top = 0; } // Anschlaggeräusch abwarten
      top = Math.max(top, rms);
      if (pending && now >= pending) {
        pending = 0;
        const len = Math.min(buf.length, Math.round(rate * 0.12));
        const feat = features(buf.subarray(buf.length - len), rate);
        if (listeners.raw) listeners.raw(feat, top);
        if (listeners.note && templates) {
          const r = classify(feat, templates);
          // streng genug, damit Stimmen und Klopfen nicht als Taste zählen
          if (r.note >= 0 && r.score >= 0.75) listeners.note(r.note, r);
        }
      }
    }, 16);
  }
  /* Offen, aber völlig still: einmal mit den Standardeinstellungen neu öffnen */
  function reopen() {
    if (plain) return;
    plain = true;
    start().catch(e => { error = e.name; });
  }

  function stop() {
    clearInterval(timer);
    if (stream) stream.getTracks().forEach(t => { t.onended = null; t.stop(); });
    if (source) source.disconnect();
    if (audio) audio.close().catch(() => {});
    stream = source = analyser = audio = null;
  }

  // Hört wirklich: Spur lebt, der Audio-Kontext läuft und es kommt Schall an
  function isOn() {
    return !!analyser && audio.state === 'running' && !dead() && stream.getTracks().every(t => t.readyState === 'live');
  }
  // 'aus', 'tippen' (Browser verlangt eine Berührung), 'stumm' (nur Nullen) oder 'hört'
  const status = () => !analyser ? 'aus' : audio.state !== 'running' ? 'tippen' : dead() ? 'stumm' : isOn() ? 'hört' : 'aus';
  const db = x => (x > 0 ? Math.round(20 * Math.log10(x)) : '-∞') + ' dB';
  const report = () => ['Gehör ' + status(), 'Kontext ' + (audio ? audio.state + ' ' + audio.sampleRate : 'keiner'), 'lauteste Stelle ' + db(loudest),
    'Einstellung ' + (plain ? 'Standard' : 'roh'), 'Spur ' + (stream ? stream.getAudioTracks().map(t => t.label + (t.muted ? ' stumm' : '')).join() : 'keine'), 'Fehler ' + (error || 'keiner')].join(' | ');

  const api = {
    start, stop, features, similarity, classify, normalize, makeOnset,
    isOn, status, report,
    on(type, fn) { listeners[type] = fn; },
    setTemplates(list) { templates = list ? list.map(t => (t ? Float32Array.from(t) : null)) : null; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.TW.ear = api; }
})(typeof window !== 'undefined' ? window : globalThis);
