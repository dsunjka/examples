/* Tastenwerk – Mikrofon: öffnet und überwacht es und verbindet das Gehör (hear.js) mit der App.
   Drei Abläufe: practice (Üben, wartet auf jeden Griff), takt (Vorspielen im Takt) und freies Erkennen einzelner Töne.
   Alles bleibt auf dem Gerät, nichts wird aufgenommen. */
(function (root) {
  'use strict';
  const hear = root.TW.hear;
  const N = 32768, JOIN = 0.16;

  /* ---------- Mikrofon ---------- */
  const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  const pause = ms => new Promise(r => setTimeout(r, ms));
  let stream = null, source = null, analyser = null, audio = null, timer = 0, gen = 0;
  let starting = null, asked = 0, seen = 0, heardAt = 0, plain = false, loudest = -120, floor = -120, attacks = 0, arrived = false, error = '';

  function start() {
    // Eine Anfrage, auf die der Browser nie antwortet, darf den nächsten Versuch nicht blockieren
    if (starting && performance.now() - asked < 8000) return starting;
    asked = performance.now();
    const mine = starting = openStream().finally(() => { if (starting === mine) starting = null; });
    return mine;
  }
  async function openStream() {
    if (analyser && stream.getTracks().every(t => t.readyState === 'live') && !dead()) { wake(); return; }
    stop();
    const g = gen;
    let s;
    try { s = await ask(); }
    catch (e) { // vorübergehend belegt: einmal wiederholen
      error = e.name;
      if (!['InvalidStateError', 'AbortError', 'NotReadableError'].includes(e.name)) throw e;
      await pause(400);
      s = await ask();
    }
    if (g !== gen) { s.getTracks().forEach(t => t.stop()); return; } // inzwischen geschlossen oder neu angefragt
    stream = s;
    await connect();
  }
  const ask = () => navigator.mediaDevices.getUserMedia({ audio: plain ? true : RAW });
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
    analyser.fftSize = N;
    source.connect(analyser);
    seen = heardAt = performance.now();
    listen();
    // Erst „Jetzt du“ sagen, wenn wirklich Schall ankommt: Auf dem iPhone dauert das bis zu einer Sekunde
    for (let i = 0; i < 30 && stream === mine && audio.state === 'running' && !arrived; i++) await pause(50);
  }
  function wake() { if (audio && audio.state !== 'running') audio.resume().catch(e => { error = e.name; }); }
  // Wo der Browser eine Berührung verlangt, weckt sie das Gehör
  if (root.addEventListener) ['pointerup', 'touchend', 'click'].forEach(t => root.addEventListener(t, wake, true));
  // Kommt seit zwei Sekunden exakt null an? Echte Mikrofone rauschen immer
  const dead = () => !!analyser && audio.state === 'running' && performance.now() - heardAt > 2000;

  function stop() {
    gen++;
    clearInterval(timer);
    if (stream) stream.getTracks().forEach(t => { t.onended = null; t.stop(); });
    if (source) source.disconnect();
    if (audio) audio.close().catch(() => {});
    stream = source = analyser = audio = null;
    arrived = false;
  }

  /* ---------- Horchschleife ---------- */
  let tuning = {}, make = null, inst = null, rateNow = 48000;
  const on = { note: null, level: null };
  function listen() {
    clearInterval(timer);
    const buf = new Float32Array(N), rate = rateNow = audio.sampleRate, l = hear.listener(rate, { join: JOIN });
    if (inst) inst = make(rate, inst.step);
    const free = single(rate);
    let retried = false, last = null;
    timer = setInterval(() => {
      if (!analyser) return;
      const now = performance.now();
      if (audio.state !== 'running') { heardAt = now; if (now - seen > 1000) { seen = now; wake(); } return; }
      analyser.getFloatTimeDomainData(buf);
      const cur = inst || free;
      if (cur !== last) { l.reset(); free.clear(); last = cur; } // Anschläge von vorher gehören nicht zur neuen Aufgabe
      l.opts.join = cur.join ? cur.join(now) : JOIN;
      const e = l.push(buf, now);
      if (e.level > -119) { heardAt = now; arrived = true; }
      else if (dead() && !retried && !document.hidden) { retried = true; reopen(); return; }
      loudest = Math.max(loudest, e.level);
      floor = e.floor;
      attacks += e.onsets.length;
      if (on.level) on.level(e.level, e.floor);
      if (root.TW.sound.isBusy()) { l.reset(); cur.clear(); return; } // die App macht gerade selbst Ton
      cur.poll(e, buf, now);
    }, 16);
  }
  /* Offen, aber völlig still: einmal mit den Standardeinstellungen neu öffnen */
  function reopen() {
    if (plain) return;
    plain = true;
    start().catch(e => { error = e.name; });
  }
  const opts = (at, more) => Object.assign({}, tuning, { first: at.first, strong: !at.weak }, more);

  /* ---------- Freies Erkennen: ein Ton nach dem anderen. on.note(m, Zeitpunkt), m = null: nicht sicher ---------- */
  function single(rate) {
    let wait = 0;
    return {
      clear() { wait = 0; },
      poll(e, buf, now) {
        const second = !e.ready && wait && e.again && e.again.at === wait, at = e.ready || (second ? e.again : null);
        if (!at || !on.note) return;
        const r = hear.name(buf, rate, at.start, opts(at, { until: at.until }));
        if (!r.sure && !second && at.until == null) { wait = at.at; return; }
        wait = 0;
        if (r.midi == null) return; // Stimme, Klopfen, Rauschen
        on.note(r.sure ? r.midi : null, now - (buf.length - at.first) / rate * 1000);
      }
    };
  }

  /* ---------- Üben: wartet auf jeden Griff ----------
     steps = [{ keys: [60, 64], gap: 0.4 }], gap = Sekunden zum näheren Nachbargriff im Übetempo
     ui.next(k, wie, r)  'richtig'  loben
                         'weiter'   weitergehen ohne Lob, ein verdeckter Ton war nicht sicher
                         'offen'    zweimal gespielt, nichts Falsches, aber nicht alles gehört (r = null: „Weiter“ getippt)
                         'verpasst' nicht gehört, aber der nächste Griff war schon richtig
     ui.wrong(k, r)      falsche Taste (r.guess: welche, falls sicher)
     ui.back(k)          das Kind ist schon weiter, k ist aber noch falsch. Kein Fehler
     ui.unsure(k, r)     nicht sicher gehört, bitte noch einmal. Weder Lob noch Fehler
     ui.lost()           da war ein Geräusch, aber kein klarer Klavierton */
  function practice(steps, ui) {
    return use((rate, from) => {
      let i = from || 0, done = -1e9, wait = null, ringing = [], tries = 0, blamed = false, missed = -2;
      function next(how, r, at) {
        const k = i++;
        if (at) done = at.at;
        ringing = steps[k].keys.concat(ringing.filter(m => !steps[k].keys.includes(m))).slice(0, 6);
        wait = null; tries = 0; blamed = false;
        ui.next(k, how, r);
      }
      function poll(e, buf) {
        if (i >= steps.length) return;
        const second = !e.ready && wait && e.again && e.again.at === wait.at, at = e.ready || (second ? e.again : null);
        if (!at) return;
        // Gleiche Taste noch einmal verlangt: Ein Nachklang des eben gezählten Anschlags darf nicht als zweiter gelten
        if (i && steps[i].keys.some(m => steps[i - 1].keys.includes(m)) && at.at - done < 0.55 * Math.min(1, steps[i].gap || 1) * rate) { wait = null; return; }
        const judge = (keys, ring, prev) => hear.judge(buf, rate, at.start, at.until, keys, ring, opts(at, { prev }));
        const r = judge(steps[i].keys, ringing, second ? wait.r : null);
        if (r.state === 'richtig') return next('richtig', r, at);
        if (r.state !== 'falsch' && !second && at.until == null) { wait = { at: at.at, r }; return; } // in 120 ms noch einmal hören
        wait = null;
        if (r.none) { if (!at.weak && ui.lost) ui.lost(); return; }
        if (r.likely) return next('weiter', r, at);
        // Ist das Kind schon beim nächsten Griff? Dann ist das kein falscher Ton
        const n = steps[i + 1];
        if (n && !n.keys.every(m => steps[i].keys.includes(m))) {
          const q = judge(n.keys, steps[i].keys.concat(ringing), null);
          if (q.state === 'richtig') {
            if (blamed || missed === i - 1) return ui.back(i);
            missed = i;
            next('verpasst', r);
            return next('richtig', q, at);
          }
        }
        if (r.state === 'falsch') { blamed = true; return ui.wrong(i, r); }
        if (!r.present.some(Boolean)) { if (ui.lost) ui.lost(); return; } // leiser fremder Klang, oft Sprache: nichts behaupten
        if (steps[i].keys.length > 1 && ++tries >= 2 && !r.absent.some(Boolean)) return next('offen', r, at);
        ui.unsure(i, r);
      }
      return { poll, clear() { wait = null; }, join: () => (steps[i] ? Math.min(JOIN, 0.45 * (steps[i].gap || 1)) : JOIN),
        get step() { return i; }, skip() { if (i < steps.length) next('offen', null); } };
    });
  }

  /* ---------- Vorspielen: fester Takt ----------
     grips = [{ t: Zeitpunkt (performance.now), keys }], win = Zeitfenster in ms
     ui.verdict(k, was, r, Zeitpunkt)  was: 'richtig' | 'falsch' | 'unsicher' (Klavierton gehört, aber nicht eindeutig)
     ui.stray(m)                       sicher erkannter Ton, wo keiner hingehört */
  const LATE = 30; // so viel später kommt der Schall durch das Mikrofon an
  function takt(grips, win, ui) {
    const near = t => {
      let k = -1, d = 1e9;
      grips.forEach((g, i) => { const x = Math.abs(g.t - t); if (x < d) { d = x; k = i; } });
      return k >= 0 && d <= Math.min(win, 0.45 * gap(k)) ? k : -1;
    };
    const gap = k => Math.min(k ? grips[k].t - grips[k - 1].t : 1000, k + 1 < grips.length ? grips[k + 1].t - grips[k].t : 1000);
    return use(rate => {
      let wait = null;
      return {
        clear() { wait = null; },
        join: now => { const k = grips.findIndex(g => g.t > now - 200); return k < 0 ? JOIN : Math.min(JOIN, 0.45 * gap(k) / 1000); },
        poll(e, buf, now) {
          const time = i => now - (buf.length - i) / rate * 1000 - LATE;
          const second = !e.ready && wait && e.again && e.again.at === wait.at, at = e.ready || (second ? e.again : null);
          if (!at) return;
          const t = time(at.first), k = near(t);
          if (k < 0) {
            const r = t > grips[0].t - win ? hear.name(buf, rate, at.start, opts(at, { until: at.until })) : null;
            if (r && r.sure) ui.stray(r.midi);
            return;
          }
          const ring = [...new Set(grips.slice(Math.max(0, k - 2), k).flatMap(g => g.keys))];
          const r = hear.judge(buf, rate, at.start, at.until, grips[k].keys, ring, opts(at, { prev: second ? wait.r : null }));
          if (r.state !== 'unsicher') { wait = null; return ui.verdict(k, r.state, r, t); }
          if (!second && at.until == null) { wait = { at: at.at, r }; return; }
          wait = null;
          if (!r.none) ui.verdict(k, 'unsicher', r, t); // kein Klavierton: gilt als nicht gespielt
        }
      };
    });
  }

  /* ---------- Einrichten: jeder Griff als Probe für hear.tune ---------- */
  const probe = fn => use(rate => ({ clear() {}, poll(e, buf) { if (e.ready) fn({ buf: buf.slice(), rate, start: e.ready.start, first: e.ready.first, until: e.ready.until }); } }));

  /* Setzt den Ablauf, der die Anschläge bekommt. Ohne Angabe: freies Erkennen */
  function use(fn) {
    make = fn || null;
    inst = fn ? fn(rateNow) : null;
    return { skip() { if (inst && inst.skip) inst.skip(); } };
  }

  // Hört wirklich: Spur lebt, der Audio-Kontext läuft und es kommt Schall an
  function isOn() {
    return !!analyser && audio.state === 'running' && !dead() && stream.getTracks().every(t => t.readyState === 'live');
  }
  // 'aus', 'tippen' (Browser verlangt eine Berührung), 'stumm' (nur Nullen) oder 'hört'
  const status = () => !analyser ? 'aus' : audio.state !== 'running' ? 'tippen' : dead() ? 'stumm' : isOn() ? 'hört' : 'aus';
  const report = () => ['Gehör ' + status(), 'Kontext ' + (audio ? audio.state + ' ' + audio.sampleRate : 'keiner'), 'lauteste Stelle ' + Math.round(loudest) + ' dB',
    'Raum ' + Math.round(floor) + ' dB', 'Anschläge ' + attacks, 'Einstellung ' + (plain ? 'Standard' : 'roh'),
    'Spur ' + (stream ? stream.getAudioTracks().map(t => t.label + (t.muted ? ' stumm' : '')).join() : 'keine'), 'Fehler ' + (error || 'keiner')].join(' | ');

  root.TW.ear = {
    start, stop, isOn, status, report, use, practice, takt, probe, tune: hear.tune,
    on(type, fn) { on[type] = fn; },
    tuning(t) { tuning = t || {}; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
