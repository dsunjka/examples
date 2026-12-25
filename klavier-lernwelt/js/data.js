/* Tastenwerk – Töne und Stücke.
   Notation: Ton mit Oktave, optional ":Schläge" (sonst 1). R = Pause.
   Alle Stücke sind gemeinfrei (traditionell oder Komponist lange verstorben). */
(function () {
  'use strict';
  const STEP = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const NAMES = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
  const LO = 60, HI = 84;
  const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
  const nameOf = m => NAMES[m % 12];
  const freqOf = m => 440 * Math.pow(2, (m - 69) / 12);

  function parse(line) {
    let at = 0;
    const notes = [];
    line.trim().split(/\s+/).forEach(tok => {
      const [p, d] = tok.split(':');
      const len = d ? parseFloat(d) : 1;
      if (p === 'R') notes.push({ m: null, d: len, at });
      else {
        const k = /^([A-G]#?)(\d)$/.exec(p);
        notes.push({ m: STEP[k[1]] + (Number(k[2]) + 1) * 12, d: len, at });
      }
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
  const CATS = [['pop', 'Pop, Rock und Dance'], ['hits', 'Melodien aus Pop-Hits'], ['klassik', 'Klassik'], ['action', 'Spannung und Action'], ['jazz', 'Jazz und Blues'], ['welt', 'Aus aller Welt'], ['volk', 'Volkslieder'], ['fest', 'Feste und Weihnachten']];
  /* Rechnet aus den Notenzeilen alles aus, was Bühne, Notenzeile und Wertung brauchen. */
  function complete(p) {
    p.lines = p.lines.map(parse);
    p.pickup = p.pickup || 0;
    p.len = p.lines.reduce((at, l) => { l.start = at; return at + l.len; }, 0);
    const ms = p.lines.flatMap(l => l.notes).filter(n => n.m !== null).map(n => n.m);
    p.keys = [...new Set(ms)];
    p.max = Math.max(...ms);
    p.count = ms.length;
    p.small = p.max <= 72 && !ms.some(isBlack); // geht auf einem Klavier mit 8 weißen Tasten
    p.fingers = p.max <= 67; // Fünf-Finger-Lage auf C
    return p;
  }
  PIECES.forEach(complete);

  window.TW = { LO, HI, isBlack, nameOf, freqOf, PIECES, CATS, complete };
})();
