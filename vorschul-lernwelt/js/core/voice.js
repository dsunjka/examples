/* ==========================================================================
   LT.voice – natürliche, neuronale Vorlesestimme aus vorab erzeugten Aufnahmen.

   Alle Sätze, die Flo sagen kann, wurden mit einem neuronalen Sprachmodell
   (Kyutai Pocket TTS) aufgenommen – siehe tools/. Die Aufnahmen liegen als
   kleine MP3-Schnipsel (Base64) in js/voice/<paket>.js: ein Paket pro Spiel
   plus „common“ für Sätze, die überall vorkommen. Pakete werden erst geladen,
   wenn sie gebraucht werden (per <script>, funktioniert auch per file://).

   LT.speech.say() zerlegt Texte in Sätze und fragt für jeden Satz hier nach.
   Gibt es keine Aufnahme (z. B. ganz neuer Satz), übernimmt die Gerätestimme.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;

  /** Gleiche Satz-Zerlegung wie tools/build-voice.js – NICHT ändern ohne neu zu erzeugen. */
  const SPLIT_RE = /[^.!?…]+[.!?…]+["“”»«)]*|[^.!?…]+$/g;
  function split(text) {
    const t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!t) return [];
    const out = [];
    for (const s of (t.match(SPLIT_RE) || [t]).map((x) => x.trim()).filter(Boolean)) {
      // sehr lange Sätze (meist Aufzählungen) zusätzlich an Kommas/Doppelpunkten teilen → Teile wiederverwendbar
      if (s.length > 80) out.push(...(s.match(/[^,:;]+[,:;]?/g) || [s]).map((x) => x.trim()).filter(Boolean));
      else out.push(s);
    }
    return out;
  }
  const key = (s) => String(s).replace(/\s+/g, ' ').trim().toLowerCase();

  /** cyrb53 – schneller 53-Bit-Hash (Kollisionen praktisch ausgeschlossen). */
  function hash(str) {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  const V = {
    enabled: LT.store ? LT.store.get('naturalVoiceOn', true) !== false : true,
    info: null, // { voice, model, packs: [...], count }
    map: null, // hash → Paketname
    packs: {}, // name → { promise, clips }
    // Ordner der Pakete relativ zu dieser Datei (…/js/core/voice.js → …/js/voice/)
    base: (function () {
      try {
        if (window.LT_VOICE_BASE) return window.LT_VOICE_BASE; // Veröffentlichung: Stimme in eigenem Ordner
        const src = document.currentScript && document.currentScript.getAttribute('src');
        if (src && /core\/voice\.js/.test(src)) return src.replace(/core\/voice\.js.*$/, 'voice/');
      } catch (e) { /* ignore */ }
      return 'js/voice/';
    })(),
    // Diagnose für den Elternbereich
    stats: { rec: 0, dev: 0, missing: [], errors: [] },
    split,
    hash,
    key,
  };

  /** Wird von js/voice/index.js aufgerufen. */
  LT.voiceIndex = function (data) {
    V.info = data.info || {};
    V.map = data.map || {};
    // Startbildschirm und Weltkarte sofort, gemeinsame Sätze gleich danach laden
    // danach im Hintergrund die Satzteile/Wörter zum Zusammensetzen
    if (V.enabled) setTimeout(() => {
      V.preload('app');
      const c = V.preload('common');
      Promise.resolve(c).then(() => { V.preload('fill'); return V.preload('parts'); });
    }, 0);
  };
  /** Wird von js/voice/<paket>.js aufgerufen. */
  LT.voicePack = function (name, clips) {
    const p = V.packs[name] || (V.packs[name] = {});
    p.clips = clips;
    if (p.resolve) p.resolve(true);
  };

  V.available = function () {
    return !!(V.enabled && V.map && LT.sfx && LT.sfx.context && LT.sfx.context());
  };

  /** Kurzer Statustext für den Elternbereich. */
  V.status = function () {
    const st = V.stats;
    const loaded = Object.keys(V.packs).filter((k) => V.packs[k].clips).length;
    const ctx = LT.sfx && LT.sfx.context && LT.sfx.context();
    const parts = [
      `${(V.info && V.info.count) || 0} Aufnahmen`,
      `${loaded}/${(V.info && V.info.packs && V.info.packs.length) || 0} Pakete geladen`,
      `vorgelesen: ${st.rec} Aufnahme (davon ${st.joined || 0} zusammengesetzt), ${st.dev} Gerätestimme`,
      LT.sfx && LT.sfx.status ? LT.sfx.status() : `Audio: ${ctx ? ctx.state : 'nicht verfügbar'}`,
    ];
    if (!V.enabled) parts.unshift('AUS (Gerätestimme gewählt)');
    if (st.errors.length) parts.push('Ladefehler: ' + st.errors.join(', '));
    if (st.missing.length) parts.push('zuletzt ohne Aufnahme: „' + st.missing.slice(-3).join('“, „') + '“');
    return parts.join(' · ');
  };

  V.setEnabled = function (on) {
    V.enabled = !!on;
    if (LT.store) LT.store.set('naturalVoiceOn', V.enabled);
  };

  /** Paket laden (einmalig). Promise<boolean> */
  V.load = function (name) {
    if (!name) return Promise.resolve(false);
    const p = V.packs[name] || (V.packs[name] = {});
    if (p.clips) return Promise.resolve(true);
    if (p.promise) return p.promise;
    p.promise = new Promise((resolve) => {
      p.resolve = resolve;
      const s = document.createElement('script');
      s.src = (window.LT_VOICE_URLS && window.LT_VOICE_URLS[name]) || V.base + name + '.js'; // Veröffentlichung: einzelne Pakete an eigener Adresse
      s.async = true;
      s.charset = 'utf-8';
      s.onerror = () => { p.failed = true; p.promise = null; V.stats.errors.push(name); resolve(false); };
      document.head.appendChild(s);
    });
    return p.promise;
  };

  /** Paket laden, falls es existiert. */
  V.preload = function (name) {
    // große Pakete sind in Teile aufgeteilt („parts“, „parts-2“, …) – nacheinander laden
    const all = (V.info && V.info.packs) || [];
    const names = all.filter((p) => p === name || p.startsWith(name + '-') && /^\d+$/.test(p.slice(name.length + 1)));
    if (!names.length) return Promise.resolve(false);
    return names.reduce((pr, n) => pr.then(() => V.load(n)), Promise.resolve()).then(() => true);
  };

  /**
   * Liegen ALLE Sätze wirklich als ganze Aufnahme bereit? Lädt dafür genau die Pakete, in denen sie stehen (anders als V.preload, das auch nach
   * Ladefehlern true meldet). texte: Text oder Liste; Sätze mit dem Namen des Kindes zählen wie beim Sprechen (ohne Namen).
   * Promise<boolean>: false auch bei ausgeschalteter Aufnahmestimme, einem fehlenden Satz, einem Ladefehler oder nach warteMs. Ein späterer Aufruf versucht es neu.
   */
  V.need = async function (texte, { warteMs = 15000 } = {}) {
    if (!V.map || !V.enabled) return false;
    const saetze = [];
    (Array.isArray(texte) ? texte : [texte]).forEach((t) => split(String(t == null ? '' : t)).forEach((s) => { if (/[\wÄÖÜäöüß]/.test(s)) saetze.push(s); }));
    const orte = saetze.map((s) => variants(s).map((v) => hash(key(v))).filter((h) => V.map[h]).map((h) => ({ h, pack: V.map[h] })));
    if (orte.some((o) => !o.length)) return false; // nicht aufgenommen: gar nichts laden
    const namen = Array.from(new Set(orte.map((o) => o[0].pack)));
    let uhr;
    await Promise.race([Promise.all(namen.map((n) => V.load(n))), new Promise((r) => { uhr = setTimeout(r, warteMs); })]);
    clearTimeout(uhr);
    return orte.every((o) => { const p = V.packs[o[0].pack]; return !!(p && p.clips && p.clips[o[0].h]); });
  };

  /** Beim Start eines Spiels: dessen Aufnahmen schon vorladen. */
  V.preloadGame = function (id) {
    if (!V.map || !V.enabled) return;
    V.preload('common');
    V.preload(id);
  };

  /** Varianten eines Satzes, falls er den Namen des Kindes enthält („Super, Max!“ → „Super!“). */
  function variants(sentence) {
    const out = [sentence];
    const name = LT.progress && LT.progress.name && LT.progress.name();
    if (name && sentence.includes(name)) {
      const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out.push(sentence.replace(new RegExp(',\\s*' + esc, 'g'), '').replace(new RegExp(esc + ',\\s*', 'g'), '').replace(new RegExp('\\s*' + esc, 'g'), '').replace(/\s+([.!?,])/g, '$1').trim());
    }
    return out;
  }

  /** Sucht die Aufnahme zu einem Satz. Promise<{ h, b64 } | null> */
  /* waitMs: so lange darf ein noch ladendes Paket höchstens warten. Lädt es länger (Handynetz, großer Anfang), spricht die Gerätestimme sofort:
     ein stiller Start (bis zu 12 s nichts zu hören) ist schlimmer als eine kurz andere Stimme. */
  V.find = async function (sentence, waitMs = 3000) {
    if (!V.map) return null;
    for (const s of variants(sentence)) {
      const h = hash(key(s));
      const pack = V.map[h];
      if (!pack) continue;
      const p = V.packs[pack];
      if (!p || !p.clips) {
        const ok = await Promise.race([V.load(pack), new Promise((r) => setTimeout(() => r(false), waitMs))]);
        if (!ok) return null;
      }
      const b64 = V.packs[pack].clips && V.packs[pack].clips[h];
      if (b64) return { h, b64 };
    }
    return null;
  };

  /* ---- Zusammensetzen aus Teilaufnahmen ----
     Viele Sätze entstehen erst im Spiel („Die letzte Zahl sagt uns, wie viele
     es sind: fünf Frösche.“). Für sie gibt es keine eigene Aufnahme, wohl aber
     aufgenommene Satzteile und Wörter in derselben natürlichen Stimme.
     findChunks zerlegt den Satz so, dass möglichst wenige und möglichst lange
     Aufnahmen gebraucht werden (bevorzugt an Kommas/Doppelpunkten). */
  const ONES = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
  const TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
  function numWord(n) {
    if (n < 20) return ONES[n];
    if (n < 100) { const o = n % 10, t = TENS[Math.floor(n / 10)]; return o ? (o === 1 ? 'ein' : ONES[o]) + 'und' + t : t; }
    if (n === 100) return 'hundert';
    return String(n);
  }
  V.numWord = numWord;
  const PUNCT_END = /[.!?…,:;]+$/;
  const QUOTES = /^[„“"»«(]+|[“”"»«)]+$/g;
  /** Gibt es eine Aufnahme für dieses Stück (mit beliebigem Satzzeichen am Ende)? */
  function lookup(piece) {
    const p = piece.replace(QUOTES, '').trim();
    if (!p) return null;
    const bare = p.replace(PUNCT_END, '').replace(QUOTES, '').trim();
    for (const c of [p, bare, bare + '.', bare + ',', bare + '!', bare + '?', bare + ':']) {
      if (c && V.map[hash(key(c))]) return c;
    }
    return null;
  }
  V.lookup = lookup;

  /** Promise<[{ clip, gap }] | null> – null nur, wenn ein Wort gar nicht aufgenommen ist. */
  V.findChunks = async function (sentence) {
    if (!V.map) return null;
    let words = [];
    for (const s of variants(sentence)) {
      words = s.replace(/\s+[–-]\s+/g, ', ').replace(/(\d+)/g, (m) => numWord(Number(m))).split(/\s+/).filter((w) => w.replace(/[^\wÄÖÜäöüß]/g, ''));
      if (words.length) break;
    }
    const n = words.length;
    if (!n || n > 60) return null;
    const MAXLEN = 14;
    // best[i] = günstigste Zerlegung der ersten i Wörter
    const best = new Array(n + 1).fill(null);
    best[0] = { cost: 0, prev: -1, text: null };
    for (let i = 1; i <= n; i++) {
      for (let j = Math.max(0, i - MAXLEN); j < i; j++) {
        if (!best[j]) continue;
        const text = lookup(words.slice(j, i).join(' '));
        if (!text) continue;
        // Schnitt mitten im Satzteil (ohne Satzzeichen davor) kostet mehr als an einem Komma
        const cut = j > 0 && !/[,:;.!?…]$/.test(words[j - 1]) ? 0.6 : 0;
        const cost = best[j].cost + 1 + cut;
        if (!best[i] || cost < best[i].cost) best[i] = { cost, prev: j, text };
      }
    }
    if (!best[n]) return null;
    const pieces = [];
    for (let i = n; i > 0; i = best[i].prev) pieces.unshift({ text: best[i].text, end: words[i - 1] });
    const out = [];
    for (let k = 0; k < pieces.length; k++) {
      const pc = pieces[k];
      const clip = await V.find(pc.text);
      if (!clip) return null;
      // kurze Atempause an Satzzeichen, zwischen Wörtern keine
      const last = k === pieces.length - 1;
      out.push({ clip, gap: last ? 0 : /[,:;]$/.test(pc.end) ? 140 : /[.!?…]$/.test(pc.end) ? 220 : 0 });
    }
    return out;
  };

  /** Ältere Schnittstelle: nur die Aufnahmen. */
  V.findParts = async function (sentence) {
    const c = await V.findChunks(sentence);
    return c && c.length > 1 ? c.map((x) => x.clip) : null;
  };

  // ---- Wiedergabe (Web Audio) ----
  const decoded = new Map(); // h → AudioBuffer (kleiner Zwischenspeicher)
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

  /** Spielt eine Aufnahme ab. Promise<boolean> (false = Fehler → Gerätestimme nutzen) */
  V.play = async function (clip, isCurrent) {
    const ctx = LT.sfx.context();
    if (!ctx) return false;
    try {
      // resume() kann auf iOS ohne Geste ewig offen bleiben: nie darauf warten (sonst hängt das Vorlesen), notfalls Gerätestimme
      if (ctx.state !== 'running') {
        await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 700))]);
        if (ctx.state !== 'running') return false;
      }
      let buf = decoded.get(clip.h);
      if (!buf) {
        buf = await decode(ctx, b64ToBuffer(clip.b64));
        decoded.set(clip.h, buf);
        if (decoded.size > 80) decoded.delete(decoded.keys().next().value);
      }
      if (isCurrent && !isCurrent()) return true;
      V.stop();
      return await new Promise((resolve) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        let done = false;
        const finish = (ok) => { if (done) return; done = true; clearTimeout(t); if (current && current.src === src) current = null; resolve(ok !== false); };
        src.onended = () => finish();
        const t = setTimeout(() => finish(), buf.duration * 1000 + 800); // Sicherheitsnetz
        current = { src, finish };
        src.start();
        // Uhr des Contexts steht (iOS-Hänger): nichts zu hören → Gerätestimme übernimmt sofort
        if (LT.sfx.pruefe) LT.sfx.pruefe().then((ok) => {
          if (ok || done) return;
          src.onended = null;
          try { src.stop(); } catch (e) { /* egal */ } // sonst spielt sie nach der Heilung über die Gerätestimme
          try { src.disconnect(); } catch (e) { /* egal */ }
          finish(false);
        });
      });
    } catch (e) {
      return false;
    }
  };

  V.stop = function () {
    if (!current) return;
    const c = current;
    current = null;
    try { c.src.onended = null; c.src.stop(); } catch (e) { /* schon beendet */ }
    c.finish();
  };

  // iOS: Wiedergabe auch bei eingeschaltetem Stummschalter (wie die Gerätestimme)
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }

  LT.voice = V;
})();
