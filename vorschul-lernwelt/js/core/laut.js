/* ==========================================================================
   LT.laut – Laut-Abspieler der Lese-Treppe (docs/LESEN-LERNEN-KONZEPT.md, 5.3 bis 5.6, AP4)

   Spielt Laute, Silben, Teilverbindungen und gedehnte Wörter NUR aus den vorhandenen Aufnahmen (LT.voice, js/voice/).
   Regeln (5.4):
   - NIE ein Rückfall auf die Gerätestimme: fehlt der Clip oder darf er nicht gespielt werden, liefert play() false
     und es bleibt still. Dieses Modul benutzt keine Sprachausgabe des Geräts (Quelltext-Test).
   - Nichts wird zusammengeklebt: ein Item = ein fertiger Clip (Verbindungen sind eigene Aufnahmen).
   - Kein Tempo-Parameter (kein playbackRate). Langsam gesprochen wird nur über gedehnte Clips.
   - Lautstärke-Ausgleich je Clip über einen Web-Audio-Verstärker (LT.lesenAudio.PEGEL_DB, in dB).
   - Sperrliste: ein Clip mit Prüfstatus „falsch“ (auch „gesperrt“) wird nie gespielt, „unsauber“ nur auf ausdrückliche Einstellung,
     „ungeprueft“ nur, wenn LT.laut.config.ungeprueft eingeschaltet ist (Standard aus, wie 5.5 Stufe 3). Nur die Hörprobe
     (opts.pruef) darf jeden vorhandenen Clip abspielen, auch gesperrte, damit man sie hören und erneut beurteilen kann.

   Prüfstatus eines Clips (status): Eintrag in LT.lesenAudio.STATUS (von Hand aus dem Export der Hörprobe übernommen) und
   Ergebnis der Hörprobe im Eltern-Speicher dieses Geräts (LT.store 'lesenHoerprobe'). Die strengere Aussage gewinnt:
   falsch vor unsauber vor geprueft vor ungeprueft.

   Schnittstelle (alles asynchrone Spielen liefert Promise<boolean>; true = ein Clip wurde (bis zum Ende) gespielt):
     LT.laut.texte(key, art)           alle zugeordneten Texte (Vorzugsreihenfolge), leer wenn keine Zuordnung
     LT.laut.vorhanden(text)           steht der Text im Aufnahme-Verzeichnis?
     LT.laut.status(text)              'geprueft' | 'unsauber' | 'falsch' | 'ungeprueft'
     LT.laut.erlaubt(text)             darf die Lese-Treppe ihn jetzt spielen? (vorhanden und Status laut config)
     LT.laut.text(key, art, opts)      erster spielbarer Text oder null; opts.streng: nur „geprueft“
     LT.laut.bereit(key, art)          „Clip vorhanden und geprüft?“ (streng)
     LT.laut.play(key, art, opts)      Item-Clip spielen; opts.isCurrent() bricht ab, wenn false
     LT.laut.playText(text, opts)      einen bestimmten Text spielen (opts.pruef: Hörprobe, ohne Sperre; opts.onStart(sekunden): beim Start des Clips)
     LT.laut.stop()                    laufenden Clip anhalten
     LT.laut.gainDb(text), gainLinear(text)
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const L = {};
  LT.laut = L;

  const AUDIO = () => LT.lesenAudio || { ZUORDNUNG: {}, PEGEL_DB: {}, STATUS: {}, EINSTELLUNG: {}, helfer: null };
  const STORE_KEY = 'lesenHoerprobe';
  const MIN_DB = -12; // Verstärkung bleibt in diesem Rahmen, egal was in der Tabelle steht
  const MAX_DB = 18;

  /** Einstellungen (Tests dürfen sie ändern). Startwerte aus LT.lesenAudio.EINSTELLUNG. */
  L.config = { ungeprueft: false, unsauber: false };
  (function () { const e = AUDIO().EINSTELLUNG || {}; L.config.ungeprueft = !!e.ungeprueft; L.config.unsauber = !!e.unsauber; })();

  /* ---------------- Verzeichnis, Zuordnung, Status ---------------- */
  L.vorhanden = function (text) {
    const V = LT.voice;
    if (!V || !V.map || !text) return false;
    return !!V.map[V.hash(V.key(text))];
  };

  L.texte = function (key, art) {
    const z = AUDIO().ZUORDNUNG[key];
    return z && z[art] ? z[art].slice() : [];
  };

  /** Ergebnisse der Hörprobe (Eltern-Speicher) als { Text: Status }. Ohne Speicher oder Eintrag leer. */
  function lokal() {
    const out = {};
    try {
      const A = AUDIO();
      const d = LT.store && LT.store.get(STORE_KEY, null);
      const rt = d && d.runden;
      if (!rt || !A.helfer) return out;
      Object.keys(rt).forEach((t) => { out[t] = A.helfer.urteil(rt[t]); });
    } catch (e) { /* ohne lokale Ergebnisse weiter */ }
    return out;
  }
  const RANG = { falsch: 3, unsauber: 2, geprueft: 1, ungeprueft: 0 };

  L.status = function (text) {
    const A = AUDIO();
    const norm = A.helfer ? A.helfer.norm : (s) => s;
    const datei = A.STATUS && A.STATUS[text] ? norm(A.STATUS[text]) : null;
    const lok = lokal()[text] || null;
    const liste = [datei, lok].filter(Boolean);
    if (!liste.length) return 'ungeprueft';
    if (liste.indexOf('falsch') >= 0) return 'falsch';
    if (liste.indexOf('unsauber') >= 0) return 'unsauber';
    return liste.indexOf('geprueft') >= 0 ? 'geprueft' : 'ungeprueft';
  };
  L.RANG = RANG;

  /** Darf dieser Text gespielt werden? Gesperrt („falsch“) nie; sonst nach config. */
  function statusErlaubt(st, streng) {
    if (st === 'falsch') return false;
    if (st === 'geprueft') return true;
    if (streng) return false;
    if (st === 'unsauber') return !!L.config.unsauber;
    return !!L.config.ungeprueft;
  }
  L.erlaubt = function (text, opts) {
    return L.vorhanden(text) && statusErlaubt(L.status(text), !!(opts && opts.streng));
  };

  L.text = function (key, art, opts) {
    const liste = L.texte(key, art);
    for (let i = 0; i < liste.length; i++) if (L.erlaubt(liste[i], opts)) return liste[i];
    return null;
  };
  L.bereit = function (key, art) { return L.text(key, art, { streng: true }) !== null; };

  /* ---------------- Lautstärke-Ausgleich ---------------- */
  L.gainDb = function (text) {
    const v = AUDIO().PEGEL_DB[text];
    return typeof v === 'number' && isFinite(v) ? Math.max(MIN_DB, Math.min(MAX_DB, v)) : 0;
  };
  L.gainLinear = function (text) { return Math.pow(10, L.gainDb(text) / 20); };

  /* ---------------- Wiedergabe (Web Audio, kein playbackRate) ---------------- */
  const decoded = new Map(); // Hash → AudioBuffer
  let current = null;

  function b64ToBuffer(b64) {
    const bin = atob(b64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  function decode(ctx, buf) {
    return new Promise((resolve, reject) => {
      // Safari kennt nur die Callback-Variante zuverlässig
      const pr = ctx.decodeAudioData(buf, resolve, reject);
      if (pr && pr.then) pr.then(resolve, reject);
    });
  }

  L.stop = function () {
    if (!current) return;
    const c = current;
    current = null;
    try { c.src.onended = null; c.src.stop(); } catch (e) { /* schon beendet */ }
    c.finish();
  };

  /** Einen bestimmten Text spielen. Promise<boolean>. */
  L.playText = async function (text, opts) {
    opts = opts || {};
    const V = LT.voice;
    try {
      if (!V || !V.map || !text || !L.vorhanden(text)) return false;
      if (!opts.pruef) {
        if (V.enabled === false) return false; // „Gerätestimme gewählt“: hier bleibt es still, nie die Gerätestimme
        if (!statusErlaubt(L.status(text), !!opts.streng)) return false;
      }
      const ctx = LT.sfx && LT.sfx.context && LT.sfx.context();
      if (!ctx) return false;
      // resume() kann auf iOS ohne Geste offen bleiben: nie lange darauf warten
      if (ctx.state !== 'running') {
        await Promise.race([Promise.resolve(ctx.resume()).catch(() => {}), new Promise((r) => setTimeout(r, 700))]);
        if (ctx.state !== 'running') return false;
      }
      const clip = await V.find(text, opts.waitMs || 4000);
      if (!clip || !clip.b64) return false;
      let buf = decoded.get(clip.h);
      if (!buf) {
        buf = await decode(ctx, b64ToBuffer(clip.b64));
        decoded.set(clip.h, buf);
        if (decoded.size > 80) decoded.delete(decoded.keys().next().value);
      }
      if (opts.isCurrent && !opts.isCurrent()) return false;
      L.stop();
      if (V.stop) V.stop(); // nie zwei Stimmen gleichzeitig
      return await new Promise((resolve) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.value = L.gainLinear(text);
        src.connect(gain);
        gain.connect(ctx.destination);
        let done = false;
        let t = null;
        const finish = () => { if (done) return; done = true; clearTimeout(t); if (current && current.src === src) current = null; resolve(true); };
        src.onended = finish;
        t = setTimeout(finish, buf.duration * 1000 + 800); // Sicherheitsnetz
        current = { src, finish };
        if (opts.onStart) { try { opts.onStart(buf.duration); } catch (e) { /* Aufrufer darf den Ton nicht stören */ } }
        src.start();
        if (LT.sfx.pruefe) LT.sfx.pruefe().then((ok) => { // iOS-Hänger (sound.js): nicht verspätet nachklingen lassen
          if (ok || done) return;
          src.onended = null;
          try { src.stop(); } catch (e) { /* egal */ }
          finish();
        });
      });
    } catch (e) {
      return false;
    }
  };

  /** Den Clip eines Items spielen (art: l laut, n normal, g gedehnt, t Teilverbindung). Promise<boolean>; false = still bleiben. */
  L.play = async function (key, art, opts) {
    const text = L.text(key, art, opts);
    if (!text) return false;
    return L.playText(text, opts);
  };

  LT.laut = L;
})();
