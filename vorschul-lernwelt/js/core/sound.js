/* ==========================================================================
   LT.sfx – Geräusche, komplett synthetisch erzeugt (Web Audio API).
   Keine Audiodateien nötig. Fehler-Geräusch bewusst sanft (kein „Buzzer“),
   damit Fehler nicht als Strafe erlebt werden.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  let ctx = null;
  let master = null;
  const nav = window.navigator || {};
  const IOS = /iP(hone|ad|od)/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);

  const NOTES = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, H4: 493.88, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, H5: 987.77, C6: 1046.5 };

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      ctx.onstatechange = () => { if (ctx && ctx.state !== 'running' && !document.hidden) arm(); };
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  /* ---- Medienkanal (nur iPhone/iPad) ----
     Web Audio zählt auf iOS als Nebengeräusch: Steht der Stummschalter auf „lautlos“, ist die ganze App stumm, Stimme UND Geräusche, obwohl der Context
     „running“ meldet. Der offizielle Weg (navigator.audioSession.type = 'playback', unten) wirkt NUR auf eigenständigen Seiten: In einem eingebetteten Rahmen
     ohne Mikrofonrecht (so läuft das Artefakt) übergeht Safari die Zuweisung ohne Fehler (WebKit, DOMAudioSession::setType).
     Läuft dagegen ein <audio>-Element, stellt iOS die ganze Seite auf Medienwiedergabe um. Darum läuft dort eine unhörbare Schleife mit.
     44,1 kHz: Eine niedrigere Abtastrate der Schleife kann den übrigen Ton mit herunterziehen. Im Hintergrund pausiert sie. */
  const kanal = { el: null, fehler: 0, status: IOS ? 'noch nicht gestartet' : 'nicht nötig' };
  /** Tonspur als data:-Adresse (16 Bit, mono). fn(i, rate) liefert −1 … 1. */
  function wavUrl(sekunden, fn) {
    const rate = 44100, n = Math.round(rate * sekunden), b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer);
    const txt = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
    txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * 2, true);
    if (fn) for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(32767 * Math.max(-1, Math.min(1, fn(i, rate)))), true);
    let bin = '';
    for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return 'data:audio/wav;base64,' + btoa(bin);
  }
  /** Schleife starten (gelingt beim ersten Mal nur in einer echten Geste; danach meist auch ohne). */
  function kanalAn(ev) {
    if (!IOS || LT.config.test || typeof window.Audio !== 'function' || document.hidden || kanal.fehler >= 8) return;
    try {
      if (!kanal.el) {
        const a = new window.Audio(wavUrl(0.5));
        a.loop = true;
        a.preload = 'auto';
        a.disableRemotePlayback = true; // nicht als AirPlay-Quelle anbieten
        a.addEventListener('playing', () => { kanal.status = 'läuft'; kanal.fehler = 0; }); // auch wenn iOS sie nach einem Anruf selbst fortsetzt
        a.addEventListener('pause', () => { kanal.status = 'pausiert'; if (!document.hidden) arm(); });
        kanal.el = a;
      }
      if (!kanal.el.paused) return;
      const pr = kanal.el.play();
      if (pr && pr.then) pr.then(() => { kanal.status = 'läuft'; kanal.fehler = 0; }, (e) => { kanal.status = 'blockiert (' + ((e && e.name) || 'Fehler') + ')'; if (!ev || ev.type === 'click') kanal.fehler++; if (!document.hidden && kanal.fehler < 8) arm(); });
    } catch (e) { kanal.status = 'nicht möglich'; kanal.fehler = 99; }
  }
  /** Muss die nächste Geste den Medienkanal noch starten? (nach vielen Fehlschlägen nicht weiter versuchen) */
  const kanalOffen = () => IOS && !LT.config.test && typeof window.Audio === 'function' && kanal.fehler < 8 && (!kanal.el || kanal.el.paused);

  /* ---- Hänger (nur iPhone/iPad): Nach Hintergrund, Anruf oder Sperre meldet iOS manchmal „running“, die Uhr des Contexts steht aber und nichts ist zu hören ----
     Nach jedem Ton kurz nachsehen: Steht eine Uhr, die schon einmal lief, den Context anhalten und wieder starten; hilft das nicht, schließen (die nächste
     Geste baut einen neuen). Steht die Uhr noch auf 0, läuft nur das Ausgabegerät an (z. B. Bluetooth): nicht eingreifen, der Ton kommt gleich. */
  let pruefLauf = null;
  let heilt = false;
  const warte = (ms) => new Promise((r) => setTimeout(r, ms));
  async function heile(c) {
    heilt = true;
    F.haenger++;
    try {
      try { await Promise.race([Promise.resolve(c.suspend()).then(() => c.resume()), warte(700)]); } catch (e) { /* ignore */ }
      const t1 = c.currentTime;
      await warte(300);
      if (document.hidden || (c.state === 'running' && c.currentTime !== t1)) return;
      c.onstatechange = null;
      ctx = null;
      master = null;
      try { Promise.resolve(c.close()).catch(() => {}); } catch (e) { /* ignore */ }
      arm();
    } finally { heilt = false; }
  }
  /** Promise<boolean>: false = der eben gestartete Ton ist nicht zu hören. Der Aufrufer muss seine Quelle dann stoppen, sonst klingt sie nach der Heilung nach. */
  function pruefe() {
    const c = ctx;
    if (!IOS || !c || c.state !== 'running') return Promise.resolve(true);
    if (heilt) return Promise.resolve(false);
    if (pruefLauf) return pruefLauf;
    const t0 = c.currentTime;
    if (!(t0 > 0)) return Promise.resolve(true);
    pruefLauf = warte(400).then(() => {
      pruefLauf = null;
      if (document.hidden || c.state !== 'running' || c.currentTime !== t0) return true;
      heile(c);
      return false;
    });
    return pruefLauf;
  }

  const F = {
    enabled: true,
    haenger: 0,
    /** Prüft, ob nach dem Start eines Tons die Uhr des Contexts läuft. Promise<boolean>: false = nichts zu hören (Heilung läuft schon). */
    pruefe,
    wavUrl,
    /** Kurzer Zustand für den Elternbereich. */
    status: () => `Ton: ${ctx ? ctx.state : 'noch nicht gestartet'}, Medienkanal: ${kanal.status}${F.haenger ? ', Hänger behoben: ' + F.haenger : ''}, ${window.self === window.top ? 'eigenständig' : 'eingebettet'}`,
    NOTES,
    /** Gemeinsamer AudioContext (auch für die Vorlesestimme). */
    context: () => ensure(),
    /** Läuft der gemeinsame AudioContext? (iOS kennt zusätzlich „interrupted“ nach Anruf/Hintergrund: gilt wie „suspended“) */
    running: () => !!ctx && ctx.state === 'running',
    /** Audio freischalten. MUSS aus einer echten Nutzeraktion kommen (click, touchend, pointerup, keydown): auf iPhone/iPad und in Chrome
        zählt ein Tippen (touch) erst beim Loslassen als Aktivierung, pointerdown nie. Darum hängt unten ein Wächter an diesen Ereignissen. */
    unlock(ev) {
      kanalAn(ev);
      const c = ensure();
      if (!c) return;
      if (c.state !== 'running') c.resume().catch(() => {});
      // iOS-Kniff: ein stummer Puffer innerhalb der Geste schaltet die Ausgabe zuverlässig frei
      try {
        const b = c.createBuffer(1, 1, 22050);
        const s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
      } catch (e) { /* ignore */ }
    },
    /** Hörprobe für den Elternbereich (muss aus einem Tipp kommen): erst vier Töne über Web Audio, dann zwei tiefe Pieptöne über ein <audio>-Element.
        Hört man nur die Pieptöne, liegt es am Web-Audio-Weg; hört man nichts, am Gerät. Die Pieptöne schalten iOS selbst auf Medienwiedergabe und können
        einen fehlenden Medienkanal verdecken: darum kanalFehlt. Promise<{ zustand, kanalFehlt }> */
    hoerprobe() {
      kanal.fehler = 0;
      F.unlock();
      if (LT.config.test) return Promise.resolve({ zustand: F.status(), kanalFehlt: false });
      F.seq([['C5', 0.16], ['E5', 0.16], ['G5', 0.16], ['C6', 0.3]], { type: 'triangle', volume: 0.6 });
      let piep = 'nicht möglich';
      try {
        const a = new window.Audio(wavUrl(2.6, (i, r) => { const t = i / r; return (t > 1.7 && t < 1.95) || (t > 2.15 && t < 2.4) ? 0.5 * Math.sin(2 * Math.PI * 330 * t) : 0; }));
        piep = 'wartet';
        const pr = a.play();
        if (pr && pr.then) pr.then(() => { piep = 'läuft'; }, (e) => { piep = 'blockiert (' + ((e && e.name) || 'Fehler') + ')'; });
      } catch (e) { /* bleibt „nicht möglich“ */ }
      return new Promise((r) => setTimeout(() => r({ zustand: F.status() + ', Pieptöne: ' + piep, kanalFehlt: IOS && (!kanal.el || kanal.el.paused) }), 2700));
    },
    /** Einzelner Ton. freq in Hz oder Notenname ('C5'). */
    tone(freq, dur = 0.18, opts = {}) {
      if (!F.enabled || LT.config.test) return;
      const c = ensure();
      if (!c) return;
      if (c.state !== 'running') c.resume().catch(() => {});
      const f = typeof freq === 'string' ? NOTES[freq] || 440 : freq;
      const t0 = c.currentTime + (opts.delay || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = opts.type || 'sine';
      o.frequency.setValueAtTime(f, t0);
      if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur);
      const vol = opts.volume == null ? 0.6 : opts.volume;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
      pruefe();
    },
    /** Folge von Tönen: [['C5',0.12],['E5',0.12]] */
    seq(list, opts = {}) {
      let d = 0;
      for (const [n, dur] of list) {
        if (n) F.tone(n, dur * 1.3, Object.assign({}, opts, { delay: d }));
        d += dur;
      }
    },
    play(name) {
      if (!F.enabled || LT.config.test) return;
      switch (name) {
        case 'correct':
          F.seq([['C5', 0.09], ['E5', 0.09], ['G5', 0.16]], { type: 'triangle', volume: 0.5 });
          break;
        case 'wrong':
          F.tone(330, 0.22, { type: 'sine', slideTo: 260, volume: 0.35 });
          break;
        case 'click':
        case 'tap':
          F.tone(880, 0.05, { type: 'triangle', volume: 0.25 });
          break;
        case 'pop':
          F.tone(600, 0.08, { type: 'sine', slideTo: 1200, volume: 0.35 });
          break;
        case 'flip':
          F.tone(500, 0.07, { type: 'triangle', slideTo: 700, volume: 0.25 });
          break;
        case 'whoosh':
          F.tone(300, 0.25, { type: 'sine', slideTo: 900, volume: 0.2 });
          break;
        case 'star':
          F.seq([['G5', 0.07], ['C6', 0.14]], { type: 'triangle', volume: 0.45 });
          break;
        case 'levelup':
          F.seq([['C5', 0.1], ['E5', 0.1], ['G5', 0.1], ['C6', 0.25]], { type: 'square', volume: 0.18 });
          break;
        case 'win':
          F.seq([['G4', 0.1], ['C5', 0.1], ['E5', 0.1], ['G5', 0.18], ['E5', 0.1], ['G5', 0.35]], { type: 'triangle', volume: 0.45 });
          break;
        case 'sticker':
          F.seq([['E5', 0.08], ['G5', 0.08], ['C6', 0.08], ['E5', 0.08], ['G5', 0.08], ['C6', 0.3]], { type: 'sine', volume: 0.45 });
          break;
        case 'drum':
          F.tone(150, 0.15, { type: 'sine', slideTo: 60, volume: 0.9 });
          break;
        default:
          break;
      }
    },
  };

  /* ---- Wächter: schaltet Ton und Stimme bei der ersten ECHTEN Nutzeraktion frei und bei jeder späteren Unterbrechung wieder ----
     (Ursache für „beim Öffnen manchmal gar kein Ton“: pointerdown zählt bei Touch nicht als Aktivierung, die einmalige Freischaltung dort lief
     ins Leere, und danach hielt sich die Stimme für freigeschaltet. Nach Hintergrund/Anruf bleibt der Context außerdem „suspended“/„interrupted“.) */
  let armed = false;
  const GESTURES = ['touchend', 'pointerup', 'click', 'keydown'];
  function onGesture(ev) {
    if (ev && ev.isTrusted === false) return;
    F.unlock(ev);
    try { if (LT.speech && LT.speech.unlock) LT.speech.unlock(ev); } catch (e) { /* ignore */ }
    if (F.running() && !kanalOffen() && (!LT.speech || LT.speech.unlocked !== false)) disarm();
  }
  function arm() {
    if (armed) return;
    armed = true;
    GESTURES.forEach((n) => document.addEventListener(n, onGesture, { capture: true, passive: true }));
  }
  function disarm() {
    if (!armed) return;
    armed = false;
    GESTURES.forEach((n) => document.removeEventListener(n, onGesture, { capture: true }));
  }
  F.arm = arm;
  F.disarm = disarm;
  /** Nach Rückkehr in die App (Tab-Wechsel, Anruf, Sperrbildschirm): Context kann „suspended“/„interrupted“ sein, Stimme neu freischalten lassen. */
  function rearm() {
    if (document.hidden) { if (kanal.el && !kanal.el.paused) kanal.el.pause(); return; }
    kanal.fehler = 0;
    if (kanal.el) kanalAn();
    if ((ctx && ctx.state !== 'running') || kanalOffen()) arm();
    try { if (LT.speech && LT.speech.relock) LT.speech.relock(); } catch (e) { /* ignore */ }
    if (LT.speech && LT.speech.unlocked === false) arm();
  }
  if (typeof document !== 'undefined') {
    arm();
    document.addEventListener('visibilitychange', rearm);
    window.addEventListener('pageshow', rearm);
  }
  // iOS: Wiedergabe auch bei eingeschaltetem Stummschalter. Wirkt nur auf eigenständigen Seiten; eingebettet hilft der Medienkanal oben.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }

  LT.sfx = F;
})();
