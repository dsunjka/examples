/* Tastenwerk – Begleitband: Schlagzeug, Bass und Akkorde, als eine fertige Tonspur berechnet.
   Eine einzige Spur bleibt auf jedem Gerät synchron und braucht nur einen Abspielkanal. */
(function () {
  'use strict';
  const TW = window.TW, SR = 22050;
  const ROOT = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], sus4: [0, 5, 7] };
  /* Muster in Achteln ab Taktbeginn. bass: [Achtel, Stufe (0 Grundton, 1 Quinte)], ch: [Achtel, Länge in Schlägen] */
  const BEAT = {
    pop: { kick: [0, 3, 4], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bass: [[0, 0], [3, 0], [4, 0], [6, 1]], ch: [[0, 1.8], [4, 1.8]] },
    rock: { kick: [0, 4, 5], snare: [2, 6], hat: [0, 2, 4, 6], bass: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i, 0]), ch: [[0, 0.9], [2, 0.4], [3, 0.4], [4, 0.9], [6, 0.9]] },
    dance: { kick: [0, 2, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7], bass: [1, 3, 5, 7].map(i => [i, 0]), ch: [[0, 0.4], [3, 0.4], [6, 0.4]] },
    ballade: { kick: [0], snare: [4], hat: [2, 6], bass: [[0, 0], [4, 1]], ch: [[0, 3.8]] },
    hiphop: { kick: [0, 3, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bass: [[0, 0], [3, 0], [5, 1]], ch: [[0, 1.4], [4, 1.4]] },
    reggae: { kick: [4], snare: [4], hat: [1, 3, 5, 7], bass: [[0, 0], [3, 1], [4, 0]], ch: [[2, 0.3], [6, 0.3]] },
    walzer: { kick: [0], snare: [], hat: [2, 4], bass: [[0, 0]], ch: [[2, 0.6], [4, 0.6]] },
    folk: { kick: [0, 4], snare: [], hat: [2, 6], bass: [[0, 0], [4, 1]], ch: [[2, 0.7], [6, 0.7]] }
  };

  const shots = {};
  function shot(kind) {
    if (shots[kind]) return shots[kind];
    const n = Math.round(SR * { kick: 0.22, snare: 0.18, hat: 0.05 }[kind]), d = new Float32Array(n);
    let seed = 1, prev = 0, ph = 0;
    const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
    for (let i = 0; i < n; i++) {
      const t = i / SR, w = noise(), hp = w - prev;
      prev = w;
      if (kind === 'kick') { ph += (2 * Math.PI * (52 + 130 * Math.exp(-t * 34))) / SR; d[i] = Math.sin(ph) * Math.exp(-t * 17) + hp * 0.12 * Math.exp(-t * 260); }
      else if (kind === 'snare') d[i] = hp * 0.42 * Math.exp(-t * 26) + Math.sin(2 * Math.PI * 190 * t) * 0.4 * Math.exp(-t * 30);
      else d[i] = hp * 0.5 * Math.exp(-t * 95);
    }
    return (shots[kind] = d);
  }
  function add(to, d, at, vol) {
    const s = Math.round(at * SR), n = Math.min(d.length, to.length - s);
    for (let i = 0; i < n; i++) to[s + i] += d[i] * vol;
  }
  /* Ton aus wenigen Teiltönen. Der Bass bekommt mehr Obertöne, damit ihn auch Handylautsprecher zeigen. */
  const tones = {};
  function tone(m, len, bass) {
    const key = m + '/' + len.toFixed(3) + (bass ? 'b' : '');
    if (tones[key]) return tones[key];
    const n = Math.round(SR * (len + 0.09)), d = new Float32Array(n), f = TW.freqOf(m), amp = bass ? [0.8, 0.6, 0.34, 0.16] : [0.7, 0.3, 0.17, 0.06];
    const fall = bass ? 2.4 : 1.6, hold = len * SR;
    amp.forEach((a, k) => {
      const w = (2 * Math.PI * f * (k + 1)) / SR, w2 = w * 1.0035;
      for (let i = 0; i < n; i++) d[i] += a * (bass ? Math.sin(w * i) : 0.5 * (Math.sin(w * i) + Math.sin(w2 * i))) * Math.exp((-i / SR) * (fall + k * 1.5));
    });
    for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / 90) * (i < hold ? 1 : Math.max(0, 1 - (i - hold) / (n - hold)));
    return (tones[key] = d);
  }
  const chord = name => { const m = /^([A-G]#?)(.*)$/.exec(name); return { root: ROOT[m[1]], steps: KIND[m[2]] }; };

  let last = { key: '', d: null };
  /* Zeit 0 ist der erste Ton des Stücks, auch beim Auftakt. */
  function render(p, speed) {
    const key = p.id + speed;
    if (last.key === key) return last;
    const beat = 60 / (p.bpm * speed), to = new Float32Array(Math.ceil((p.len * beat + 1.6) * SR));
    const soft = p.meter === 3 && p.beat === 'ballade'; // ruhige Dreierstücke ohne Schlagzeug
    const style = soft ? Object.assign({}, BEAT.walzer, { kick: [], hat: [] }) : BEAT[p.meter === 3 ? 'walzer' : p.beat] || BEAT.pop, bars = p.chords.trim().split(/\s+/), half = p.meter; // Achtel je Halbtakt
    bars.forEach((bar, b) => {
      const start = p.pickup + b * p.meter, names = bar.split('-').map(chord), end = b === bars.length - 1;
      const at = i => (start + i / 2) * beat, of = i => names[names.length > 1 && i >= half ? 1 : 0];
      const fits = i => i < p.meter * 2 && start + i / 2 < p.len - 1e-6;
      if (end) { // Schlussakkord statt weiterzulaufen
        names.forEach((c, k) => {
          const from = (k * p.meter) / 2, room = Math.min(p.len - start, p.meter) - from, len = Math.min(room, k + 1 < names.length ? p.meter / 2 : 9) * beat;
          if (room <= 0) return;
          if (!soft) add(to, shot('kick'), at(from * 2), 0.5);
          add(to, tone(36 + c.root, len, true), at(from * 2), 0.26);
          c.steps.forEach(s => add(to, tone(52 + ((c.root + s + 8) % 12), len), at(from * 2), 0.12));
        });
        return;
      }
      style.kick.filter(fits).forEach(i => add(to, shot('kick'), at(i), 0.5));
      style.snare.filter(fits).forEach(i => add(to, shot('snare'), at(i), p.beat === 'ballade' ? 0.18 : 0.34));
      style.hat.filter(fits).forEach(i => add(to, shot('hat'), at(i), i % 2 ? 0.11 : 0.17));
      style.bass.filter(([i]) => fits(i)).forEach(([i, fifth], k, l) => {
        const c = of(i), next = k + 1 < l.length ? l[k + 1][0] : p.meter * 2;
        add(to, tone(36 + c.root + (fifth ? (c.root < 5 ? c.steps[2] : c.steps[2] - 12) : 0), Math.min(1.8, ((next - i) / 2) * 0.9) * beat, true), at(i), 0.26);
      });
      const hits = style.ch.concat(names.length > 1 && !style.ch.some(([i]) => i >= half) ? [[half, p.meter / 2 - 0.2]] : []);
      hits.filter(([i]) => fits(i)).forEach(([i, len]) => {
        const c = of(i), room = names.length > 1 && i < half ? (half - i) / 2 : p.meter - i / 2;
        c.steps.forEach(s => add(to, tone(52 + ((c.root + s + 8) % 12), Math.min(len, room) * beat), at(i), 0.1));
      });
    });
    let peak = 0;
    for (let i = 0; i < to.length; i++) peak = Math.max(peak, Math.abs(to[i]));
    if (peak > 0.95) for (let i = 0; i < to.length; i++) to[i] *= 0.95 / peak;
    return (last = { key, d: to, sr: SR });
  }

  /* Klavierspur: alle Töne der gewünschten Hände auf einmal berechnet. Hält auch bei Akkorden exakt den Takt. */
  function piano(p, speed, hand) {
    const beat = 60 / (p.bpm * speed), to = new Float32Array(Math.ceil((p.len * beat + 1.6) * SR));
    p.lines.forEach(l => TW.tones(l, hand).forEach(n => {
      const s = TW.sound.samples(n.m), step = s.sr / SR, from = Math.round((l.start + n.at) * beat * SR), hold = n.d * beat * SR, vol = n.h === 'L' ? 0.26 : 0.36;
      const end = Math.min(to.length - from, Math.floor(s.d.length / step) - 1, Math.round(hold + SR * 0.4));
      for (let i = 0; i < end; i++) {
        const x = i * step, k = x | 0, v = s.d[k] + (s.d[k + 1] - s.d[k]) * (x - k);
        to[from + i] += v * vol * (i < hold ? 1 : Math.exp((hold - i) / (SR * 0.09)));
      }
    }));
    return to;
  }
  /* Mischt Klavier und Band zu einer Spur. hand: welche Hand die App spielt, band: mit Begleitband */
  function mix(p, speed, hand, withBand) {
    const drums = withBand ? render(p, speed).d : null;
    if (!hand) return { d: drums, sr: SR };
    const d = piano(p, speed, hand);
    if (drums) for (let i = 0; i < d.length; i++) d[i] += (drums[i] || 0) * 0.55;
    let peak = 0;
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (peak > 0.95) for (let i = 0; i < d.length; i++) d[i] *= 0.95 / peak;
    return { d, sr: SR };
  }
  TW.band = { render, mix };
})();
