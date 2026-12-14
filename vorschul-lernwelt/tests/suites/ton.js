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
   - Töne lösen resume() bei jedem Zustand außer „running“ aus
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const res = (name, ok, reason = '') => ({ name: 'Ton: ' + name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 300) });

function world(files) {
  const listeners = {};
  const doc = {
    hidden: false,
    addEventListener: (n, f, o) => { (listeners[n] = listeners[n] || []).push({ f, cap: !!(o && (o === true || o.capture)) }); },
    removeEventListener: (n, f, o) => { const cap = !!(o && (o === true || o.capture)); listeners[n] = (listeners[n] || []).filter((x) => !(x.f === f && x.cap === cap)); },
    currentScript: null,
  };
  const st = { activation: false, spoken: [], resumeCalls: 0, hangResume: false, sources: 0 };
  class AC {
    constructor() { this.state = 'suspended'; this.currentTime = 0; this.destination = {}; AC.last = this; }
    resume() {
      st.resumeCalls++;
      if (st.hangResume) return new Promise(() => {});
      if (st.activation) { this.state = 'running'; if (this.onstatechange) this.onstatechange(); }
      return Promise.resolve();
    }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    createOscillator() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBuffer() { return {}; }
    createBufferSource() { return { connect() {}, start() { st.sources++; }, stop() {} }; }
  }
  const synth = { getVoices: () => [], addEventListener() {}, speak: (u) => st.spoken.push({ text: u.text, volume: u.volume }), cancel() {}, paused: false, resume() {} };
  const win = {
    AudioContext: AC,
    speechSynthesis: synth,
    SpeechSynthesisUtterance: function (t) { this.text = t; },
    addEventListener: (n, f) => { (listeners['w:' + n] = listeners['w:' + n] || []).push({ f }); },
    navigator: { audioSession: {} },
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
