/* Tastenwerk – Töne und Stücke.
   Notation: Ton mit Oktave, optional ":Schläge" (sonst 1). R = Pause.
   Zweihändige Stücke haben zusätzlich left (linke Hand), key (Vorzeichen) und unit (4 = Viertel, 8 = Achtel zählen).
   Alle Stücke sind gemeinfrei (traditionell oder Komponist lange verstorben). */
(function () {
  'use strict';
  const NAMES = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
  const LO = 60, HI = 84;
  const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
  const FLAT = { 1: 'Des', 3: 'Es', 6: 'Ges', 8: 'As' };
  const nameOf = (m, flat) => (flat && FLAT[m % 12]) || NAMES[m % 12];
  const freqOf = m => 440 * Math.pow(2, (m - 69) / 12);

  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ORDER = 'CDEFGAB';
  /* Ein Ton wie "F#4" oder "Bb3": Taste (m), Stufe im Notensystem (s), Vorzeichen (a), deutscher Name */
  function head(code, plain) {
    const k = /^([A-G])([#b]?)(\d)$/.exec(code);
    let letter = k[1], a = k[2] === '#' ? 1 : k[2] === 'b' ? -1 : 0;
    const m = LETTER[letter] + a + (Number(k[3]) + 1) * 12;
    if (plain && letter === 'A' && a === 1) { letter = 'B'; a = -1; } // einhändige Stücke schreiben B als A#
    const base = letter === 'B' ? 'H' : letter;
    const name = !a ? base : letter === 'B' && a < 0 ? 'B' : a > 0 ? base + 'is' : base + (base === 'E' || base === 'A' ? 's' : 'es');
    return { m, s: Number(k[3]) * 7 + ORDER.indexOf(letter), a, name };
  }
  /* Notenzeile einer Hand. Ton "C4", Akkord "C4+E4", Dauer ":2", "~" hält den vorigen Ton weiter. */
  function parse(line, plain) {
    let at = 0;
    const notes = [];
    line.trim().split(/\s+/).forEach(tok => {
      const tie = tok[0] === '~', [p, d] = tok.slice(tie ? 1 : 0).split(':'), len = d ? parseFloat(d) : 1;
      const sp = p === 'R' ? null : p.split('+').map(c => head(c, plain));
      notes.push({ m: sp ? sp[0].m : null, sp, d: len, at, tie });
      at += len;
    });
    return { notes, len: at };
  }

  const PIECES = [
    /* ---- Übungen ---- */
    { id: 'rhythmus', kind: 'drill', title: 'Rhythmus auf einem Ton', by: 'Viertel, Halbe, Achtel', level: 1, bpm: 84, meter: 4, lines: [
      'C4 C4 C4 C4 C4:2 C4:2',
      'C4 C4 C4:2 C4 C4 C4:2',
      'C4:.5 C4:.5 C4 C4:.5 C4:.5 C4 C4 C4 C4:2',
      'C4:1.5 C4:.5 C4 C4 C4:1.5 C4:.5 C4:2'] },
    { id: 'fuenf', kind: 'drill', title: 'Fünf-Finger-Lauf', by: 'Daumen auf C, jeder Finger eine Taste', level: 1, bpm: 92, meter: 4, lines: [
      'C4 D4 E4 F4 G4 F4 E4 D4',
      'C4 E4 D4 F4 E4 G4 F4 D4',
      'C4:.5 D4:.5 E4:.5 F4:.5 G4:.5 F4:.5 E4:.5 D4:.5 C4:4'] },
    { id: 'leiter', kind: 'drill', title: 'C-Dur-Tonleiter', by: 'Nach dem E den Daumen untersetzen', level: 2, bpm: 96, meter: 4, lines: [
      'C4 D4 E4 F4 G4 A4 B4 C5',
      'C5 B4 A4 G4 F4 E4 D4 C4',
      'C4 E4 D4 F4 E4 G4 F4 A4',
      'G4 B4 A4 C5 B4 D4 C4:2'] },
    /* ---- Stücke ---- */
    { id: 'freude', kind: 'song', cat: 'klassik', title: 'Ode an die Freude', by: 'Ludwig van Beethoven', level: 1, bpm: 112, meter: 4, lines: [
      'E4 E4 F4 G4 G4 F4 E4 D4',
      'C4 C4 D4 E4 E4:1.5 D4:.5 D4:2',
      'E4 E4 F4 G4 G4 F4 E4 D4',
      'C4 C4 D4 E4 D4:1.5 C4:.5 C4:2'] },
    { id: 'jingle', kind: 'song', cat: 'fest', title: 'Jingle Bells', by: 'James Lord Pierpont', level: 1, bpm: 132, meter: 4, lines: [
      'E4 E4 E4:2 E4 E4 E4:2',
      'E4 G4 C4:1.5 D4:.5 E4:4',
      'F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5',
      'E4 D4 D4 E4 D4:2 G4:2',
      'E4 E4 E4:2 E4 E4 E4:2',
      'E4 G4 C4:1.5 D4:.5 E4:4',
      'F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5',
      'G4 G4 F4 D4 C4:4'] },
    { id: 'saints', kind: 'song', cat: 'jazz', title: 'When the Saints', by: 'Traditional, New Orleans', level: 2, bpm: 144, meter: 4, lines: [
      'R C4 E4 F4 G4:4',
      'R C4 E4 F4 G4:4',
      'R C4 E4 F4 G4:2 E4:2 C4:2 E4:2 D4:4',
      'R E4 E4 D4 C4:3 C4 E4:2 G4 G4 G4 F4:3',
      'R:2 E4 F4 G4:2 E4:2 C4:2 D4:2 C4:4'] },
    { id: 'weihnacht', kind: 'song', cat: 'fest', title: 'Morgen kommt der Weihnachtsmann', by: 'Melodie auch bei Mozart (KV 265)', level: 1, bpm: 116, meter: 4, lines: [
      'C4 C4 G4 G4 A4 A4 G4:2',
      'F4 F4 E4 E4 D4:2 C4:2',
      'G4 G4 F4 F4 E4 E4 D4:2',
      'G4 G4 F4 F4 E4 E4 D4:2',
      'C4 C4 G4 G4 A4 A4 G4:2',
      'F4 F4 E4 E4 D4:2 C4:2'] },
    { id: 'sailor', kind: 'song', cat: 'welt', title: 'Drunken Sailor', by: 'Seemannslied, um 1830', level: 2, bpm: 160, meter: 4, lines: [
      'A4 A4:.5 A4:.5 A4 A4:.5 A4:.5 A4 D4 F4 A4',
      'G4 G4:.5 G4:.5 G4 G4:.5 G4:.5 G4 C4 E4 G4',
      'A4 A4:.5 A4:.5 A4 A4:.5 A4:.5 A4 B4 C5 D5',
      'C5 A4 G4 E4 D4:2 D4:2'] },
    { id: 'kanon', kind: 'song', cat: 'klassik', title: 'Kanon', by: 'Johann Pachelbel', level: 2, bpm: 104, meter: 4, lines: [
      'E5:2 D5:2 C5:2 B4:2',
      'A4:2 G4:2 A4:2 B4:2',
      'C5:2 B4:2 A4:2 G4:2',
      'F4:2 E4:2 F4:2 D4:2 C4:4'] },
    { id: 'grace', kind: 'song', cat: 'welt', title: 'Amazing Grace', by: 'Traditional', level: 2, bpm: 92, meter: 3, lines: [
      'R:2 G4 C5:2 E5:.5 C5:.5 E5:2 D5 C5:2 A4 G4:2',
      'G4 C5:2 E5:.5 C5:.5 E5:2 D5 G5:3 R:2',
      'E5 G5:2 E5:.5 C5:.5 E5:2 D5 C5:2 A4 G4:2',
      'G4 C5:2 E5:.5 C5:.5 E5:2 D5 C5:3'] },
    { id: 'stille', kind: 'song', cat: 'fest', title: 'Stille Nacht', by: 'Franz Xaver Gruber', level: 2, bpm: 92, meter: 3, lines: [
      'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3',
      'D5:2 D5 B4:3 C5:2 C5 G4:3',
      'A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3',
      'A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3',
      'D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3',
      'C5 G4 E4 G4:1.5 F4:.5 D4 C4:3'] },
    { id: 'sleeves', kind: 'song', cat: 'welt', title: 'Greensleeves', by: 'England, 16. Jahrhundert', level: 3, bpm: 120, meter: 3, lines: [
      'R:2 A4 C5:2 D5 E5:1.5 F5:.5 E5',
      'D5:2 B4 G4:1.5 A4:.5 B4 C5:2 A4 A4:1.5 G#4:.5 A4',
      'B4:2 G#4 E4:2 A4 C5:2 D5 E5:1.5 F5:.5 E5',
      'D5:2 B4 G4:1.5 A4:.5 B4 C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 A4:3'] },
    { id: 'bergkoenig', kind: 'song', cat: 'action', title: 'In der Halle des Bergkönigs', by: 'Edvard Grieg', level: 3, bpm: 104, meter: 4, lines: [
      'A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5',
      'D#5:.5 B4:.5 D#5 D5:.5 A#4:.5 D5',
      'A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5:.5 A5:.5',
      'G5:.5 E5:.5 C5:.5 E5:.5 G5:2',
      'A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5',
      'D#5:.5 B4:.5 D#5 D5:.5 A#4:.5 D5',
      'A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5:.5 A5:.5',
      'E5:.5 C5:.5 E5:.5 A5:.5 A4:2'] },
    { id: 'elise', kind: 'song', cat: 'klassik', title: 'Für Elise', by: 'Ludwig van Beethoven', level: 3, bpm: 132, meter: 3, pickup: 1, lines: [
      'E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4',
      'R:.5 C4:.5 E4:.5 A4:.5 B4',
      'R:.5 E4:.5 G#4:.5 B4:.5 C5',
      'R:.5 E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4',
      'R:.5 C4:.5 E4:.5 A4:.5 B4',
      'R:.5 E4:.5 C5:.5 B4:.5 A4:2'] }
  ].concat((window.TW_SONGS || []).map(s => Object.assign({ kind: 'song' }, s))); // js/songs.js
  const CATS = [['zwei', 'Beide Hände, mehr Tasten'], ['pop', 'Pop, Rock und Dance'], ['hits', 'Melodien aus Pop-Hits'], ['klassik', 'Klassik'], ['action', 'Spannung und Action'], ['jazz', 'Jazz und Blues'], ['welt', 'Aus aller Welt'], ['volk', 'Volkslieder'], ['fest', 'Feste und Weihnachten']];
  /* Klingende Töne einer Zeile, nach Zeit geordnet. hand: 'R', 'L' oder 'B' (beide).
     h: Hand, i: Stelle in der Notenzeile, d: Dauer samt Haltebögen */
  function tones(line, hand) {
    const out = [];
    [['R', line.notes], ['L', line.left || []]].forEach(([h, list]) => {
      if (hand !== 'B' && hand !== h) return;
      let open = [];
      list.forEach((n, i) => {
        if (n.tie) { open.forEach(t => { t.d += n.d; }); return; }
        open = (n.sp || []).map(x => ({ m: x.m, name: x.name, d: n.d, at: n.at, h, i }));
        out.push(...open);
      });
    });
    return out.sort((x, y) => x.at - y.at || x.m - y.m);
  }

  /* Leichte linke Hand aus den Akkorden der Band: Grundton, dann Quinte, dann Dreiklang, alles zwischen C3 und H3 */
  const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 10], m7: [0, 3, 10], maj7: [0, 4, 11], dim: [0, 3, 6], sus4: [0, 5, 7] };
  const CODE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  function leftFrom(p) {
    const bars = p.chords.trim().split(/\s+/).map(b => b.split('-').map(c => {
      const k = /^([A-G])(#?)(.*)$/.exec(c), root = LETTER[k[1]] + (k[2] ? 1 : 0), all = KIND[k[3]].map(s => (root + s) % 12);
      return (p.level === 1 ? [root] : p.level === 2 ? [root, all[k[3] === 'dim' || /7/.test(k[3]) ? 1 : 2]] : all).sort((x, y) => x - y).map(x => CODE[x] + '3').join('+');
    }));
    return p.lines.map(l => {
      const out = [], end = l.start + l.len;
      let t = l.start;
      while (t < end - 1e-6) {
        const q = t - p.pickup, b = Math.floor(q / p.meter + 1e-6), chord = bars[b];
        const cut = chord && chord.length > 1 ? p.meter / 2 : p.meter, pos = q - b * p.meter, fresh = Math.abs(pos % cut) < 1e-6;
        let d = Math.min(cut - (pos % cut), end - t);
        // nur Dauern, die sich als eine Note schreiben lassen
        d = [4, 3, 2, 1.5, 1, 0.5].find(v => v <= d + 1e-6);
        out.push((chord && fresh ? chord[Math.floor(pos / cut + 1e-6)] : 'R') + ':' + d);
        t += d;
      }
      return parse(out.join(' '), true).notes;
    });
  }

  /* Rechnet aus den Notenzeilen alles aus, was Bühne, Notenzeile und Wertung brauchen. */
  function complete(p) {
    const two = !!p.left; // als zweihändiges Stück gesetzt
    p.lines = p.lines.map(l => parse(l, !two));
    p.pickup = p.pickup || 0;
    p.unit = p.unit || 4;
    p.key = p.key || 0;
    p.two = two;
    p.len = p.lines.reduce((at, l) => { l.start = at; return at + l.len; }, 0);
    if (two) p.left.forEach((l, i) => { p.lines[i].left = parse(l).notes; });
    else if (p.chords) leftFrom(p).forEach((l, i) => { p.lines[i].left = l; });
    p.hands = p.lines[0].left ? ['B', 'R', 'L'] : ['R'];
    p.span = {};
    p.hands.forEach(h => {
      const ts = p.lines.flatMap(l => tones(l, h)), keys = [...new Set(ts.map(t => t.m))];
      p.span[h] = { keys, lo: Math.min(...keys), hi: Math.max(...keys), count: ts.length, short: Math.min(...ts.map(t => t.d)),
        mono: p.lines.every(l => tones(l, h).every((t, i, all) => !i || t.at - all[i - 1].at > 1e-3)) }; // nie zwei Töne zugleich
    });
    p.small = !two && p.span.R.hi <= 72 && !p.span.R.keys.some(isBlack); // geht auf einem Klavier mit 8 weißen Tasten
    p.fingers = !two && p.span.R.hi <= 67; // Fünf-Finger-Lage auf C
    return p;
  }
  PIECES.forEach(complete);

  window.TW = { LO, HI, isBlack, nameOf, freqOf, PIECES, CATS, complete, tones };
})();
