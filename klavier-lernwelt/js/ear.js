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

  /* ---------- Ruhe: Kommt das vom Kind oder aus dem Zimmer? ----------
     Maßstab sind die letzten sicher erkannten Griffe. Was viel leiser ist (Fernseher, Summen, Klappern), löst keinen
     Tadel und keine Nachfrage aus. Lob bleibt davon unberührt, darum lernt das Gehör leises Spiel und ein weggelegtes
     Gerät von selbst: Der nächste richtige Griff senkt den Maßstab. Ein Anschlag aus der Stille heraus gilt immer. */
  const LEISER = 10, STILLE = 16, HEBT = 6; // dB
  let griffe = [];
  function pegel(buf, from, to) {
    const a = Math.max(0, Math.round(from)), b = Math.min(buf.length, Math.round(to));
    let e = 0;
    for (let i = a; i < b; i++) e += buf[i] * buf[i];
    return 10 * Math.log10(e / Math.max(1, b - a) + 1e-12);
  }
  /* laut: Pegel des Anschlags, mehr: Anstieg gegen den Moment davor, tief: so viele dB unter den letzten Griffen,
     stumm: kein Tadel, keine Nachfrage, fremd: schwach und leise, erst beim zweiten Mal glauben, hebt: klar neu */
  function woher(buf, rate, at, second) {
    const s = at.start - (second ? 0.12 : 0) * rate, laut = pegel(buf, s + 0.012 * rate, Math.min(at.until == null ? buf.length : at.until, s + 0.212 * rate));
    const mehr = laut - pegel(buf, at.first - 0.13 * rate, at.first - 0.03 * rate), mitte = griffe.slice().sort((a, b) => a - b)[griffe.length >> 1];
    const tief = griffe.length && mehr < STILLE ? mitte - laut : 0, leise = tief > LEISER;
    return { laut, mehr, tief, stumm: at.weak || leise, fremd: at.weak && leise, hebt: !at.weak && !leise && mehr > HEBT };
  }
  const merken = laut => { griffe = griffe.concat(laut).slice(-5); };

  /* ---------- Freies Erkennen: ein Ton nach dem anderen. on.note(m, Zeitpunkt), m = null: nicht sicher ---------- */
  function single(rate) {
    let wait = 0, taub = {};
    return {
      clear() { wait = 0; },
      poll(e, buf, now) {
        const second = !e.ready && wait && e.again && e.again.at === wait, at = e.ready || (second ? e.again : null);
        if (!at || !on.note) return;
        const r = hear.name(buf, rate, at.start, opts(at, { until: at.until }));
        if (!r.sure && !second && at.until == null) { wait = at.at; return; }
        wait = 0;
        if (r.midi == null) return; // Stimme, Klopfen, Rauschen
        const w = woher(buf, rate, at, second);
        if (r.sure ? w.fremd || w.tief > LEISER + 5 : w.stumm) {
          // Zweimal dieselbe Taste, beide Male überhört: Dann spielt das Kind wirklich so leise, ab hier gilt der neue Maßstab
          const nochmal = r.sure && !at.weak && r.midi === taub.m && now - taub.t < 4000;
          taub = { m: r.sure ? r.midi : null, t: now };
          if (!nochmal) return;
          griffe = [w.laut];
        } else if (r.sure && (w.tief < 5 || w.mehr > HEBT)) merken(w.laut);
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
      let i = from || 0, done = -1e9, wait = null, ringing = [], tries = 0, blamed = false, missed = -2, zweifel = -1;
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
        const w = woher(buf, rate, at, second);
        // Schwach und viel leiser als das Kind: vielleicht summt nur jemand. Erst beim zweiten Mal gilt es
        const glaubt = () => { if (!w.fremd || zweifel === i) return true; zweifel = i; wait = null; return false; };
        if (r.state === 'richtig') { if (glaubt()) { merken(w.laut); next('richtig', r, at); } return; }
        if (r.state !== 'falsch' && !second && at.until == null) { wait = { at: at.at, r }; return; } // in 120 ms noch einmal hören
        wait = null;
        if (r.none) { if (w.hebt && ui.lost) ui.lost(); return; }
        if (r.likely) return glaubt() && next('weiter', r, at);
        // Ist das Kind schon beim nächsten Griff? Dann ist das kein falscher Ton
        const n = steps[i + 1];
        if (n && !n.keys.every(m => steps[i].keys.includes(m))) {
          const q = judge(n.keys, steps[i].keys.concat(ringing), null);
          if (q.state === 'richtig') {
            if (blamed || missed === i - 1) return w.stumm ? undefined : ui.back(i);
            if (w.fremd) return;
            missed = i;
            merken(w.laut);
            next('verpasst', r);
            return next('richtig', q, at);
          }
        }
        if (r.state === 'falsch') { blamed = true; return w.stumm ? undefined : ui.wrong(i, r); }
        if (!r.present.some(Boolean)) { if (w.hebt && ui.lost) ui.lost(); return; } // leiser fremder Klang, oft Sprache: nichts behaupten
        if (steps[i].keys.length > 1 && ++tries >= 2 && !r.absent.some(Boolean)) return next('offen', r, at);
        if (!w.stumm) ui.unsure(i, r);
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
          const t = time(at.first), k = near(t), w = woher(buf, rate, at, second);
          if (k < 0) {
            // Das Loslassen der vorigen Taste klappert kurz vor dem Griff: Dann stimmt die Zeit nicht, aber daneben war es auch nicht
            const g = near(time(at.start)), h = g < 0 ? null : hear.judge(buf, rate, at.start, at.until, grips[g].keys, [], opts(at));
            if (h && h.state === 'richtig') return ui.verdict(g, 'unsicher', h, t);
            if (w.stumm) return;
            const r = t > grips[0].t - win ? hear.name(buf, rate, at.start, opts(at, { until: at.until })) : null;
            if (r && r.sure) ui.stray(r.midi);
            return;
          }
          const ring = [...new Set(grips.slice(Math.max(0, k - 2), k).flatMap(g => g.keys))];
          const r = hear.judge(buf, rate, at.start, at.until, grips[k].keys, ring, opts(at, { prev: second ? wait.r : null }));
          if (r.state === 'richtig') merken(w.laut);
          if (r.state !== 'unsicher') { wait = null; if (r.state === 'richtig' || !w.stumm) ui.verdict(k, r.state, r, t); return; }
          if (!second && at.until == null) { wait = { at: at.at, r }; return; }
          wait = null;
          if (!r.none) ui.verdict(k, 'unsicher', r, t); // kein Klavierton: gilt als nicht gespielt
        }
      };
    });
  }

  /* ---------- Einrichten: Lage und Stimmung des Klaviers aus zwei bis vier Tönen ----------
     Ein Geräusch zählt nur, wenn es deutlich lauter ist als der Raum, plötzlich beginnt, klar nach genau einer Klaviertaste
     klingt, eine Drittelsekunde später noch dieselbe Taste ist und zu den bisherigen Tönen passt. Alles andere wird still übergangen.
     poll() liefert null oder { type }: 'raum' (Raum gemessen, es geht los), 'ok' (Taste i gehört), 'andere' (heard: welche),
     'unklar' (mehrmals ein Ton, aber nie eindeutig), 'neu' (von vorn), 'fertig' ({ tuning }), 'fehler' ({ reason }) */
  function learner(rate, keys) {
    const levels = [];
    let quiet = 0, born = 0, ready = false, i = 0, off = null, list = [], ref = null, open = null, odd = null, vague = 0;
    const start = () => { i = 0; off = ref = open = odd = null; list = []; vague = 0; };
    // Ruhepegel: sinkt mit, wenn es leiser wird, steigt aber nicht durch nachklingende Töne
    const room = () => { const x = levels.slice().sort((p, q) => p - q); return (quiet = Math.min(quiet, x[Math.floor(x.length * 0.4)])); };
    /* Welche Taste ist es, und wie klar? z: Stärke, rest: stärkste andere Taste. Auch, wenn das Klavier etwas verstimmt ist */
    function tone(buf, at, first) {
      let best = null;
      for (const cents of [0, -35, 35]) {
        const r = hear.name(buf, rate, at, { first, cents });
        if (r.midi === null) continue;
        const k = r.midi - hear.LO, z = r.z[k], rest = r.z.reduce((x, v, j) => (j !== k && v > x ? v : x), -99);
        if (!best || (r.sure && !best.sure) || (r.sure === best.sure && z > best.z)) best = { z, rest, midi: r.midi, sure: r.sure };
      }
      return best;
    }
    const fits = m => (off === null ? [0, 12, -12] : [off]).includes(m - keys[i]);
    function heard(m, sample, loud) {
      const d = m - keys[i];
      if (!fits(m)) {
        if (i && m === keys[i - 1] + off) return null; // noch einmal die vorige Taste
        odd = odd && odd.d === d ? { d, n: odd.n + 1 } : { d, n: 1 };
        if (odd.n < 2) return { type: 'andere', i, heard: m };
        // Zweimal hintereinander dieselbe Abweichung: Das Klavier ist wirklich verschoben, oder die ersten Töne waren falsch
        if (i) { start(); return { type: 'neu', i }; }
      }
      off = d; odd = null; vague = 0;
      ref = ref === null ? loud : Math.max(ref - 3, loud);
      list.push(Object.assign(sample, { midi: keys[i] }));
      i++;
      if (i > 1) {
        const t = hear.tune(list);
        if (t.ok && (i > 2 || !t.transpose)) {
          // Die Töne vom Einrichten sind der erste Maßstab dafür, wie laut dieses Klavier klingt
          griffe = list.map(x => pegel(x.buf, x.start + 0.012 * x.rate, x.start + 0.212 * x.rate));
          return { type: 'fertig', i, tuning: { transpose: t.transpose, cents: t.cents } };
        }
        if (i === keys.length) { start(); return { type: 'fehler', i, reason: t.reason }; }
      }
      return { type: 'ok', i: i - 1 };
    }
    return {
      clear() { open = null; levels.length = 0; born = quiet = 0; },
      poll(e, buf, now) {
        born = born || now;
        levels.push(e.level);
        if (levels.length > 250) levels.shift();
        if (!ready) { if (now - born < 1200) return null; ready = true; room(); return { type: 'raum', i }; }
        const base = e.total - buf.length;
        if (e.ready && !open && !e.ready.weak) {
          const f = e.ready.first, s = e.ready.start, before = pegel(buf, f - 0.045 * rate, f - 0.005 * rate), loud = pegel(buf, s + 0.01 * rate, s + 0.11 * rate);
          if (loud > room() + 9 && loud > before + 6 && (ref === null || loud > ref - 18)) {
            const t = tone(buf, s, f);
            if (t) open = { first: e.ready.first + base, start: s + base, one: t, loud };
          }
        }
        if (!open || e.total < open.start + 0.36 * rate) return null;
        // Zweiter Blick: Klingt dieselbe Taste noch, und nur sie?
        const o = open, first = o.first - base, u = o.one;
        open = null;
        if (first < 0.1 * rate) return null;
        const t = tone(buf, o.start - base + 0.12 * rate, first);
        if (!t || t.midi !== u.midi) return null;
        // Die erwartete Taste braucht solide Sicherheit in beiden Blicken, eine andere volle
        const solid = (t.z + u.z) / 2 > 1.5 && (t.rest + u.rest) / 2 < -0.5 && (t.sure || u.sure);
        if (!(fits(t.midi) ? solid : t.sure && u.sure)) {
          if (++vague < 4) return null;
          vague = 0;
          return { type: 'unklar', i };
        }
        return heard(t.midi, { buf: buf.slice(), rate, start: o.start - base, first, until: null }, o.loud);
      }
    };
  }
  const learn = (keys, fn) => use(rate => { const l = learner(rate, keys); return { clear: l.clear, poll(e, buf, now) { const r = l.poll(e, buf, now); if (r) fn(r); } }; });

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
    start, stop, isOn, status, report, use, practice, takt, learn, learner,
    on(type, fn) { on[type] = fn; },
    tuning(t) { tuning = t || {}; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
