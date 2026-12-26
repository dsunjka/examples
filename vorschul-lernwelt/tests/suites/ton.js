/* ==========================================================================
   Ton und Stimme freischalten (js/core/sound.js, speech.js, voice.js) – Job „ton-freischalten“ der Suite „unit“:
   node tests/smoke.js --suite=unit --job=ton-freischalten

   Hintergrund (Fehlerbild „beim Öffnen manchmal gar kein Ton“): Auf iPhone/iPad (und in Chrome) zählt ein Tippen erst beim Loslassen
   (touchend/pointerup/click) als Nutzeraktion, pointerdown nie. Die frühere einmalige Freischaltung hing an pointerdown, lief ins Leere und
   markierte die Stimme trotzdem als „freigeschaltet“. Nach Hintergrund/Anruf bleibt der AudioContext „suspended“ oder „interrupted“.
   Geprüft wird ohne Browser mit nachgebauten Schnittstellen (AudioContext lässt sich nur durch eine echte Geste starten):
   - pointerdown schaltet nichts frei, Stimme gilt nicht als freigeschaltet
   - touchend/click schaltet Ton UND Stimme frei, danach hängen keine Wächter mehr am Dokument
   - „interrupted“ nach Rückkehr in die App: beim nächsten Tippen läuft der Ton wieder, die Stimme wird erneut freigeschaltet
   - Aufnahmen-Wiedergabe hängt nicht, wenn der Context nicht startet (Rückfall auf die Gerätestimme)
   - iPhone/iPad: eine unhörbare <audio>-Schleife stellt die eingebettete Seite auf Medienwiedergabe um (sonst stumm bei Stummschalter)
   - meldet der Context „running“, steht aber seine Uhr, übernimmt die Gerätestimme und der Context wird neu aufgebaut
   - Töne lösen resume() bei jedem Zustand außer „running“ aus
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const res = (name, ok, reason = '') => ({ name: 'Ton: ' + name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 300) });

function world(files, opt = {}) {
  const listeners = {};
  const doc = {
    hidden: false,
    addEventListener: (n, f, o) => { (listeners[n] = listeners[n] || []).push({ f, cap: !!(o && (o === true || o.capture)) }); },
    removeEventListener: (n, f, o) => { const cap = !!(o && (o === true || o.capture)); listeners[n] = (listeners[n] || []).filter((x) => !(x.f === f && x.cap === cap)); },
    currentScript: null,
  };
  const st = { activation: false, spoken: [], resumeCalls: 0, hangResume: false, sources: 0 };
  class AC {
    constructor() { this.state = 'suspended'; this.start = Date.now(); this.destination = {}; AC.last = this; AC.anzahl = (AC.anzahl || 0) + 1; }
    get currentTime() { if (st.uhrNull) return 0; return st.uhrSteht === this || st.uhrSteht === 'alle' ? 1 : (Date.now() - this.start) / 1000; }
    suspend() { st.suspendCalls = (st.suspendCalls || 0) + 1; this.state = 'suspended'; if (st.heilbar) st.uhrSteht = null; return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    decodeAudioData(b, ok) { ok({ duration: 2 }); }
    resume() {
      st.resumeCalls++;
      if (st.hangResume) return new Promise(() => {});
      if (st.activation) { this.state = 'running'; if (this.onstatechange) this.onstatechange(); }
      return Promise.resolve();
    }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer() { return {}; }
    createBufferSource() { return { connect() {}, start() { st.sources++; }, stop() { st.gestoppt = (st.gestoppt || 0) + 1; }, disconnect() {} }; }
  }
  const synth = { getVoices: () => [], addEventListener() {}, speak: (u) => st.spoken.push({ text: u.text, volume: u.volume }), cancel() {}, paused: false, resume() {} };
  const win = {
    AudioContext: AC,
    speechSynthesis: synth,
    SpeechSynthesisUtterance: function (t) { this.text = t; },
    addEventListener: (n, f) => { (listeners['w:' + n] = listeners['w:' + n] || []).push({ f }); },
    navigator: Object.assign({ audioSession: {} }, opt.nav),
    Audio: opt.Audio, btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    LT: { config: { test: false }, store: { get: (k, d) => d, set() {} }, progress: null },
  };
  const sandbox = Object.assign(win, { document: doc, window: win, navigator: win.navigator, console, setTimeout, clearTimeout, Promise, atob: (s) => Buffer.from(s, 'base64').toString('binary') });
  vm.createContext(sandbox);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  const fire = (name, ev = {}) => (listeners[name] || []).slice().forEach((x) => x.f(Object.assign({ type: name, isTrusted: true }, ev)));
  const count = (name) => (listeners[name] || []).length;
  return { LT: sandbox.LT, st, AC, doc, fire, count, listeners, sandbox };
}
const tick = () => new Promise((r) => setTimeout(r, 5));

module.exports = async function ton() {
  const out = [];
  const add = (n, ok, why) => out.push(res(n, ok, why));
  try {
    // 1) pointerdown (Touch) zählt nicht
    {
      const w = world(['js/core/sound.js', 'js/core/speech.js']);
      add('Wächter hängt beim Start an touchend, pointerup, click, keydown', ['touchend', 'pointerup', 'click', 'keydown'].every((n) => w.count(n) === 1) && w.count('pointerdown') === 0,
        JSON.stringify(['touchend', 'pointerup', 'click', 'keydown', 'pointerdown'].map((n) => [n, w.count(n)])));
      add('Stimme gilt vor der ersten Geste als nicht freigeschaltet', w.LT.speech.unlocked === false, String(w.LT.speech.unlocked));
      w.LT.speech.unlock({ type: 'pointerdown' });
      w.fire('pointerdown');
      await tick();
      add('pointerdown schaltet weder Ton noch Stimme frei (kein stummer Sprechversuch, Stimme bleibt „nicht freigeschaltet“)',
        w.st.spoken.length === 0 && w.LT.speech.unlocked === false && !(w.AC.last && w.AC.last.state === 'running'), JSON.stringify({ sp: w.st.spoken.length, u: w.LT.speech.unlocked }));
      // 2) echte Geste
      w.st.activation = true;
      w.fire('touchend');
      await tick();
      const c = w.AC.last;
      add('touchend schaltet den Ton frei (AudioContext läuft, stummer Puffer gespielt)', !!c && c.state === 'running' && w.st.sources >= 1, c && c.state);
      add('touchend schaltet die Stimme frei (genau ein stummer Sprechversuch mit Lautstärke 0)', w.st.spoken.length === 1 && w.st.spoken[0].volume === 0 && w.LT.speech.unlocked === true, JSON.stringify(w.st.spoken));
      add('nach erfolgreicher Freischaltung hängen keine Wächter mehr am Dokument', ['touchend', 'pointerup', 'click', 'keydown'].every((n) => w.count(n) === 0), JSON.stringify(['touchend', 'click'].map((n) => w.count(n))));
      // 3) Unterbrechung (iOS: interrupted)
      c.state = 'interrupted';
      w.st.activation = false;
      w.fire('visibilitychange');
      add('Rückkehr in die App bei „interrupted“: Wächter wieder scharf, Stimme neu freischaltbar', w.count('click') === 1 && w.LT.speech.unlocked === false, JSON.stringify({ click: w.count('click'), u: w.LT.speech.unlocked }));
      w.st.activation = true;
      w.fire('click');
      await tick();
      add('nächstes Tippen: Ton läuft wieder und die Stimme ist wieder freigeschaltet', c.state === 'running' && w.LT.speech.unlocked === true && w.count('click') === 0, JSON.stringify({ s: c.state, u: w.LT.speech.unlocked }));
      // 4) Ton bei jedem Zustand außer running
      c.state = 'interrupted';
      const before = w.st.resumeCalls;
      w.LT.sfx.tone(440, 0.1);
      add('ein Ton versucht bei „interrupted“ den Context zu starten (nicht nur bei „suspended“)', w.st.resumeCalls > before, String(w.st.resumeCalls - before));
      // Statechange
      const w2 = world(['js/core/sound.js', 'js/core/speech.js']);
      w2.st.activation = true; w2.fire('click'); await tick();
      const c2 = w2.AC.last; c2.state = 'suspended'; c2.onstatechange && c2.onstatechange();
      add('wechselt der Context von selbst auf „suspended“, wird der Wächter wieder scharf', w2.count('click') === 1, String(w2.count('click')));
      // Von außen erzeugte (nicht echte) Ereignisse zählen nicht
      const w3 = world(['js/core/sound.js', 'js/core/speech.js']);
      w3.st.activation = true; w3.fire('click', { isTrusted: false }); await tick();
      add('nicht vertrauenswürdige Ereignisse (isTrusted false) schalten nichts frei', w3.st.spoken.length === 0 && !(w3.AC.last && w3.AC.last.state === 'running'), '');
    }
    // 5) Aufnahme-Wiedergabe hängt nicht
    {
      const w = world(['js/core/sound.js', 'js/core/speech.js', 'js/core/voice.js']);
      w.LT.sfx.context();
      w.st.hangResume = true;
      const t0 = Date.now();
      const r = await Promise.race([w.LT.voice.play({ h: 'x', b64: '' }, () => true), new Promise((x) => setTimeout(() => x('HÄNGT'), 3000))]);
      add('Wiedergabe einer Aufnahme kehrt bei hängendem resume() schnell mit false zurück (Rückfall auf Gerätestimme)', r === false && Date.now() - t0 < 2000, String(r) + ' ' + (Date.now() - t0) + ' ms');
    }
    // 5b) ein noch ladendes Paket lässt den Start nicht lange stumm
    {
      const w = world(['js/core/sound.js', 'js/core/speech.js', 'js/core/voice.js']);
      const V = w.LT.voice;
      const sentence = 'Hallo, ich bin Flo.';
      V.map = { [V.hash(V.key(sentence))]: 'haengt' };
      V.packs.haengt = { promise: new Promise(() => {}) };
      const t0 = Date.now();
      const r = await Promise.race([V.find(sentence), new Promise((x) => setTimeout(() => x('HÄNGT'), 6000))]);
      add('lädt das Aufnahmepaket noch, wartet die Suche höchstens ca. 3 s und übergibt dann an die Gerätestimme (kein 12-Sekunden-Schweigen)', r === null && Date.now() - t0 < 4500, String(r) + ' ' + (Date.now() - t0) + ' ms');
    }
    // 5c) iPhone/iPad: stumme <audio>-Schleife stellt die Seite auf Medienwiedergabe um (Stummschalter; audioSession wirkt eingebettet nicht)
    {
      const els = [];
      let sperre = 0;
      class Aud {
        constructor(src) { this.src = src; this.paused = true; this.l = {}; this.plays = 0; els.push(this); }
        addEventListener(n, f) { this.l[n] = f; }
        play() { this.plays++; if (sperre > 0) { sperre--; return Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })); } this.paused = false; return Promise.resolve(); }
        pause() { if (this.paused) return; this.paused = true; if (this.l.pause) this.l.pause(); }
      }
      const iphone = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15' };
      const F2 = ['js/core/sound.js', 'js/core/speech.js'];
      const w = world(F2, { Audio: Aud, nav: iphone });
      w.st.activation = true;
      add('iPhone: vor der ersten Geste läuft noch keine Schleife', els.length === 0, String(els.length));
      w.fire('touchend'); await tick(); w.fire('click'); await tick();
      const a = els[0];
      const wav = a ? Buffer.from(a.src.split(',')[1], 'base64') : Buffer.alloc(44);
      add('iPhone: die erste Geste startet genau eine Endlosschleife (WAV, 44,1 kHz, 16 Bit), danach keine Wächter mehr', els.length === 1 && a.loop && !a.paused && !a.muted && w.count('click') === 0
        && /^data:audio\/wav;base64,/.test(a.src) && wav.toString('latin1', 0, 4) === 'RIFF' && wav.readUInt32LE(24) === 44100 && wav.readUInt16LE(34) === 16 && wav.readUInt32LE(40) === wav.length - 44, JSON.stringify({ n: els.length, c: w.count('click') }));
      add('iPhone: die Schleife ist unhörbar (nur Nullen)', a && wav.length > 1000 && wav.subarray(44).every((x) => x === 0), '');
      w.doc.hidden = true; w.fire('visibilitychange');
      add('iPhone: im Hintergrund pausiert die Schleife', a.paused === true, '');
      w.doc.hidden = false; w.fire('visibilitychange'); await tick();
      add('iPhone: nach der Rückkehr läuft sie wieder', a.paused === false && els.length === 1, '');
      a.pause();
      add('iPhone: hält iOS die Schleife an (Anruf, Kontrollzentrum), ist der Wächter wieder scharf', w.count('click') === 1, String(w.count('click')));
      w.fire('click'); await tick();
      add('iPhone: das nächste Tippen startet sie wieder', a.paused === false && w.count('click') === 0, '');
      sperre = 1;
      const w2 = world(F2, { Audio: Aud, nav: iphone });
      w2.st.activation = true; w2.fire('touchend'); await tick();
      const offen = w2.count('click');
      w2.fire('click'); await tick();
      add('iPhone: lehnt Safari den ersten Versuch ab, probiert es das nächste Tippen noch einmal', offen === 1 && els[1] && els[1].paused === false && w2.count('click') === 0, JSON.stringify({ offen }));
      sperre = 1e9;
      const w3 = world(F2, { Audio: Aud, nav: iphone });
      w3.st.activation = true;
      for (let i = 0; i < 12; i++) { w3.fire('click'); await tick(); }
      add('iPhone: nach acht Fehlschlägen gibt der Wächter auf', els[2].plays === 8, String(els[2].plays));
      sperre = 0;
      const n = els.length;
      const w4 = world(F2, { Audio: Aud, nav: { userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 5 } });
      w4.st.activation = true; w4.fire('click'); await tick();
      add('iPad (meldet sich als Mac mit Touch): Schleife läuft', els.length === n + 1 && !els[n].paused, '');
      const w5 = world(F2, { Audio: Aud, nav: { userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 0 } });
      w5.st.activation = true; w5.fire('click'); await tick();
      add('Mac, Windows, Android: keine Schleife', els.length === n + 1 && w5.count('click') === 0, '');
    }
    // 5d) Hänger (nur iPhone/iPad): Context meldet „running“, seine Uhr steht
    {
      const F3 = ['js/core/sound.js', 'js/core/speech.js', 'js/core/voice.js'];
      class Still { constructor() { this.paused = true; } addEventListener() {} play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } }
      const opt = { Audio: Still, nav: { userAgent: 'iPhone' } };
      const start = async (o) => { const w = world(F3, o); w.st.activation = true; w.fire('click'); await tick(); await tick(); return w; };
      const spiel = async (w, h) => { const t0 = Date.now(); const r = await w.LT.voice.play({ h, b64: '' }, () => true); return { r, ms: Date.now() - t0 }; };
      const pause = (ms) => new Promise((x) => setTimeout(x, ms));
      const [w, h, d, n] = await Promise.all([start(opt), start(opt), start({}), start(opt)]);
      // a) Heilung misslingt
      const lief = await w.LT.sfx.pruefe();
      add('läuft die Uhr, wird nichts angefasst', lief === true && !w.st.suspendCalls && w.LT.sfx.haenger === 0, '');
      const c = w.AC.last;
      w.st.uhrSteht = c;
      const a = await spiel(w, 'a');
      add('steht die Uhr, meldet die Aufnahme schnell „nicht gehört“ (Gerätestimme übernimmt) und wird gestoppt', a.r === false && a.ms < 900 && w.st.gestoppt === 1, JSON.stringify([a, w.st.gestoppt]));
      const b = await spiel(w, 'b');
      add('eine Aufnahme während der Heilung meldet sofort „nicht gehört“ und klingt nicht nach', b.r === false && b.ms < 900, JSON.stringify(b));
      await pause(500);
      add('hilft der Neustart nicht, wird der Context geschlossen und der Wächter scharf', w.st.suspendCalls === 1 && c.state === 'closed' && w.count('click') === 1, JSON.stringify([w.st.suspendCalls, c.state, w.count('click')]));
      w.fire('click'); await tick();
      add('das nächste Tippen baut einen neuen auf, der läuft', w.AC.last !== c && w.AC.last.state === 'running' && w.LT.sfx.context() === w.AC.last && w.count('click') === 0, w.AC.last.state);
      // b) Heilung gelingt: keine Doppelstimme
      const ch = h.AC.last;
      h.st.uhrSteht = ch; h.st.heilbar = true;
      const g = await spiel(h, 'g');
      await pause(500);
      add('gelingt der Neustart, bleibt der Context, und die alte Aufnahme ist gestoppt (keine Doppelstimme)', g.r === false && h.st.gestoppt === 1 && h.AC.last === ch && ch.state === 'running' && h.st.suspendCalls === 1, JSON.stringify([g, h.st.gestoppt, ch.state]));
      // c) Gerät läuft noch an (Uhr auf 0): kein Eingriff; d) andere Geräte: nie
      n.st.uhrNull = true;
      add('steht die Uhr noch auf 0 (Kopfhörer wacht auf), wird nicht eingegriffen', (await n.LT.sfx.pruefe()) === true && !n.st.suspendCalls, '');
      d.st.uhrSteht = d.AC.last;
      add('Mac, Windows, Android: keine Hänger-Prüfung', (await d.LT.sfx.pruefe()) === true && !d.st.suspendCalls, '');
    }
    // 6) Quelltext
    {
      const app = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
      add('app.js schaltet nicht mehr über ein einmaliges pointerdown frei', !/addEventListener\('pointerdown',\s*\(\)\s*=>\s*\{\s*LT\.sfx\.unlock/.test(app), '');
      const snd = fs.readFileSync(path.join(ROOT, 'js/core/sound.js'), 'utf8');
      add('Wiedergabe auch bei eingeschaltetem Stummschalter (audioSession „playback“ schon in sound.js)', /audioSession\.type\s*=\s*'playback'/.test(snd), '');
    }
  } catch (e) {
    add('Abschnitt abgebrochen', false, String((e && e.stack) || e).split('\n').slice(0, 3).join(' '));
  }
  return out;
};
