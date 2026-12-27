/* ==========================================================================
   LT.speech – Vorlesestimme (Web Speech API, Deutsch).
   Ein Vorschulkind kann (noch) nicht lesen: JEDE Aufgabe wird vorgelesen.
   - wählt automatisch eine deutsche Stimme (Eltern können sie ändern)
   - say() liefert ein Promise, das IMMER aufgelöst wird (auch bei Fehlern,
     fehlender Stimme oder hängender Sprachausgabe → Zeitlimit)
   - lange Texte werden in Sätze zerlegt (Chrome bricht sonst nach ~15 s ab)
   - Lesemodus (settings.speechMode): 'auto' liest alles von selbst vor (Nichtleser),
     'tap' nur auf Wunsch (Flo/🔊/Aufgabentext antippen → S.forced / opts.force),
     'off' nie. In 'tap' und 'off' kehrt say() für Automatik-Aufrufe sofort zurück:
     keine Sprechblase, keine künstliche Sprechpause.
   - Gerätestimme (de-DE) für Texte ohne Aufnahme (Klasse 4): Stimmenliste kommt auf
     iOS asynchron (voiceschanged) → bei leerer Liste vor dem Sprechen neu laden;
     gesprochen wird nur nach einer Nutzeraktion (S.unlock beim ersten Tipp).
   - Englisch (English Corner): S.sayEn() spricht englischen Text NUR mit einer englischen Gerätestimme (en-GB bevorzugt, Spaßstimmen ausgeschlossen), nie mit der
     deutschen und nie aus Aufnahmen; unabhängig vom Lesemodus, aber nur auf Tipp (▶). S.hasEnglish() sagt, ob es eine gibt (sonst zeigt das Spiel Leseaufgaben).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const synth = window.speechSynthesis;

  const PREFERRED = [
    /katja.*(natural|online)/i, /seraphina/i, /amala/i, /conrad.*(natural|online)/i, /google deutsch/i,
    /anna/i, /petra/i, /helena/i, /marlene/i, /vicki/i, /hedda/i, /katja/i, /yannick/i, /markus/i,
  ];

  const S = {
    supported: !!(synth && window.SpeechSynthesisUtterance),
    enabled: true,
    rate: 0.9,
    pitch: 1.05,
    voice: null,
    voices: [],
    enVoices: [],
    enVoice: null,
    enBritish: false,
    speaking: false,
    _listeners: { start: [], end: [] },
    _keep: [],
    _token: 0,
  };

  function loadVoices() {
    if (!S.supported) return;
    let all = [];
    try { all = synth.getVoices() || []; } catch (e) { all = []; }
    S.voices = all.filter((v) => /^de([-_]|$)/i.test(v.lang));
    const saved = LT.store.get('voiceName', '');
    let v = saved ? S.voices.find((x) => x.name === saved) : null;
    if (!v) {
      for (const re of PREFERRED) {
        v = S.voices.find((x) => re.test(x.name) && /de[-_]DE/i.test(x.lang)) || S.voices.find((x) => re.test(x.name));
        if (v) break;
      }
    }
    if (!v) v = S.voices.find((x) => /de[-_]DE/i.test(x.lang)) || S.voices[0] || null;
    S.voice = v;
    loadEnglishVoices(all);
  }
  /* Englische Stimmen für die „English Corner“ (britisch bevorzugt; Spaßstimmen der Apple-Geräte werden nie gewählt). Die deutsche Stimme bleibt unberührt. */
  const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|princess|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
  const EN_PREFERRED = [/daniel/i, /kate/i, /serena/i, /google uk english/i, /libby/i, /sonia/i, /arthur/i, /oliver/i, /martha/i, /stephanie/i, /hazel/i, /susan/i];
  function loadEnglishVoices(all) {
    const en = (all || []).filter((v) => /^en([-_]|$)/i.test(v.lang) && !NOVELTY.test(v.name));
    const rank = (v) => (/en[-_]GB/i.test(v.lang) ? 0 : /en[-_](IE|AU|NZ|ZA)/i.test(v.lang) ? 1 : /en[-_]US/i.test(v.lang) ? 2 : 3);
    en.sort((a, b) => rank(a) - rank(b));
    S.enVoices = en;
    let v = null;
    for (const re of EN_PREFERRED) { v = en.find((x) => rank(x) === 0 && re.test(x.name)); if (v) break; }
    S.enVoice = v || en[0] || null;
    S.enBritish = !!(S.enVoice && /en[-_]GB/i.test(S.enVoice.lang));
  }
  if (S.supported) {
    loadVoices();
    try { synth.addEventListener('voiceschanged', loadVoices); } catch (e) { synth.onvoiceschanged = loadVoices; }
  }

  S.on = (ev, fn) => S._listeners[ev] && S._listeners[ev].push(fn);
  const emit = (ev, data) => S._listeners[ev].forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } });

  S.setVoiceByName = (name) => {
    LT.store.set('voiceName', name || '');
    loadVoices();
  };

  /** Satzweise zerlegen, damit keine Äußerung zu lang wird. */
  function chunks(text) {
    if (text.length < 160) return [text];
    const parts = text.match(/[^.!?…]+[.!?…]*\s*/g) || [text];
    const out = [];
    let cur = '';
    for (const p of parts) {
      if ((cur + p).length > 160 && cur) { out.push(cur.trim()); cur = ''; }
      cur += p;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function speakOne(text, opts, token) {
    return new Promise((resolve) => {
      if (token !== S._token) return resolve(false);
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ok);
      };
      const rate = opts.rate || S.rate;
      // Sicherheitsnetz: manche Browser feuern "end" nie.
      const timer = setTimeout(() => finish(true), 2500 + (text.length * 95) / rate);
      try {
        const u = new SpeechSynthesisUtterance(text);
        if (opts.lang === 'en') {
          u.lang = (S.enVoice && S.enVoice.lang) || 'en-GB';
          if (S.enVoice) u.voice = S.enVoice;
        } else {
          u.lang = (S.voice && S.voice.lang) || 'de-DE';
          if (S.voice) u.voice = S.voice;
        }
        u.rate = rate;
        u.pitch = opts.pitch || S.pitch;
        u.volume = 1;
        u.onend = () => finish(true);
        u.onerror = () => finish(false);
        S._keep.push(u); // gegen Garbage-Collection-Bug in Chrome
        if (S._keep.length > 20) S._keep.shift();
        synth.speak(u);
        // Safari/iOS: hängt manchmal im pausierten Zustand
        if (synth.paused) synth.resume();
      } catch (e) {
        finish(false);
      }
    });
  }

  /** Lesemodus des spielenden Kindes: 'auto' | 'tap' | 'off' */
  const mode = () => (LT.progress && LT.progress.speechMode ? LT.progress.speechMode() : 'auto');
  S.mode = mode;
  /** Während fn() (synchron) laufen, zählt jedes say() als ausdrücklicher Wunsch des Kindes (Tipp auf Flo/🔊/Text). */
  S.forced = function (fn) {
    S._force = (S._force || 0) + 1;
    try { return fn(); } finally { S._force--; }
  };

  /**
   * Text vorlesen. Gibt ein Promise zurück, das nach dem Sprechen aufgelöst wird.
   * opts: { rate, pitch, interrupt (Standard true), silent (nur Sprechblase),
   *         force (ausdrücklicher Wunsch: auch im Lesemodus 'tap'), device (nur Gerätestimme, keine Aufnahmen),
   *         nurAufnahme (nie die Gerätestimme: fehlt das Stimmpaket oder die Aufnahme, bleibt es stumm; Lese-Treppe) }
   * Rückgabe: true, wenn alles bis zum Ende zu hören war; false bei Unterbrechung oder ohne Ton (Erzähler der „Geschichten“).
   */
  S.say = async function (text, opts = {}) {
    text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!text) return;
    const m = mode();
    if (m === 'off' || (m === 'tap' && !opts.force && !S._force)) return;
    if (S.supported && !S.voices.length) loadVoices(); // iOS: Stimmenliste kommt erst spät
    const token = ++S._token;
    S.speaking = true;
    let ganz = true;
    emit('start', text);
    try {
      if (LT.config.test) {
        await new Promise((r) => setTimeout(r, 5));
      } else if (!S.enabled || opts.silent || (!S.supported && !(!opts.device && LT.voice && LT.voice.available()))) {
        ganz = !!opts.silent;
        await new Promise((r) => setTimeout(r, S.enabled && S.supported ? 300 : Math.min(2500, 500 + text.length * 30)));
      } else {
        if (opts.interrupt !== false) {
          if (LT.voice) LT.voice.stop();
          if (LT.laut) LT.laut.stop(); // nie zwei Stimmen gleichzeitig: auch ein laufender Laut- oder Silben-Clip endet
          if (S.supported) { try { synth.cancel(); } catch (e) { /* ignore */ } }
          await new Promise((r) => setTimeout(r, 40));
        }
        const V = opts.device ? null : LT.voice;
        if (V && V.available()) {
          // Natürliche Stimme: Satz für Satz die Aufnahme abspielen, sonst Gerätestimme
          for (const sentence of V.split(text)) {
            if (token !== S._token) break;
            const clip = await V.find(sentence);
            if (token !== S._token) break;
            let ok = clip && (await V.play(clip, () => token === S._token));
            if (!clip && token === S._token) {
              const parts = await V.findChunks(sentence);
              if (parts) {
                ok = true;
                for (const c of parts) {
                  if (token !== S._token || !(await V.play(c.clip, () => token === S._token))) { ok = false; break; }
                  if (c.gap) await new Promise((r) => setTimeout(r, c.gap));
                }
                if (ok) V.stats.joined = (V.stats.joined || 0) + 1;
              }
            }
            if (ok) V.stats.rec++;
            else if (token === S._token) {
              V.stats.dev++;
              V.stats.missing.push(sentence + (clip ? ' (Abspielfehler)' : ''));
              if (V.stats.missing.length > 20) V.stats.missing.shift();
              if (!S.supported || opts.nurAufnahme || !(await speakOne(sentence, opts, token))) ganz = false;
            }
          }
        } else if (S.supported && !opts.nurAufnahme) {
          for (const part of chunks(text)) {
            if (token !== S._token) break;
            if (!(await speakOne(part, opts, token))) ganz = false;
          }
        } else ganz = false;
      }
    } finally {
      if (token === S._token) {
        S.speaking = false;
        emit('end', text);
      } else ganz = false;
    }
    return ganz;
  };

  /** Gibt es eine englische Stimme? (S._enTest: Tests simulieren eine) */
  S.hasEnglish = () => !!S._enTest || (S.supported && S.enabled && S.enVoices.length > 0);
  /**
   * Englischen Text sprechen (nur Gerätestimme, nie Aufnahmen; die deutsche Stimme und der Lesemodus bleiben unberührt).
   * Der Aufruf ist ein ausdrücklicher Wunsch des Kindes (Tipp auf ▶) und beginnt immer mit einem Tipp oder nach einem Tipp (iOS verlangt eine Nutzeraktion).
   * opts: { rate (Standard 0.85, langsam 0.6) }. Gibt true zurück, wenn gesprochen wurde.
   */
  S.sayEn = async function (text, opts = {}) {
    text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!text) return false;
    if (S.supported && !S.enVoices.length) loadVoices();
    const token = ++S._token;
    S.speaking = true;
    emit('start', ''); // ohne Text: die Sprechblase darf die englische Hörübung nicht verraten (Flo bewegt sich nur)
    let spoke = false;
    try {
      if (LT.config.test) {
        await new Promise((r) => setTimeout(r, 5));
        spoke = true;
      } else if (!S.supported || !S.enabled || !S.enVoice) {
        await new Promise((r) => setTimeout(r, 300));
      } else {
        if (LT.voice) LT.voice.stop();
        try { synth.cancel(); } catch (e) { /* ignore */ }
        await new Promise((r) => setTimeout(r, 40));
        const o = Object.assign({ rate: 0.85 }, opts, { lang: 'en' });
        for (const part of chunks(text)) {
          if (token !== S._token) break;
          await speakOne(part, o, token);
        }
        spoke = true;
      }
    } finally {
      if (token === S._token) {
        S.speaking = false;
        emit('end', text);
      }
    }
    return spoke;
  };

  /** Sprechen sofort beenden. */
  S.stop = function () {
    S._token++;
    S.speaking = false;
    if (LT.voice) LT.voice.stop();
    if (LT.laut) LT.laut.stop();
    if (S.supported) {
      try { synth.cancel(); } catch (e) { /* ignore */ }
    }
    emit('end', '');
  };

  /** Stimme freigeschaltet? (ohne Sprachausgabe gibt es nichts freizuschalten) */
  S.unlocked = !S.supported;
  /** Muss durch eine ECHTE Nutzeraktion ausgelöst werden (iOS/Safari: click, touchend; pointerdown zählt bei Touch nicht).
      Wird von LT.sfx bei jeder Geste aufgerufen, bis es geklappt hat – ein früher Fehlversuch darf die Stimme nicht dauerhaft „freigeschaltet“ melden. */
  S.unlock = function (ev) {
    if (!S.supported) return;
    if (ev && ev.type === 'pointerdown') return;
    if (S.unlocked) return;
    S.unlocked = true;
    S._unlocked = true;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
    } catch (e) { S.unlocked = false; }
    loadVoices();
  };
  /** Nach Hintergrund/Anruf: bei der nächsten Geste noch einmal freischalten (kostet nur eine stumme Äußerung). */
  S.relock = function () { if (S.supported && S.unlocked) S.unlocked = false; };

  LT.speech = S;
})();
