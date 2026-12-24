/* Tastenzoo – Inhalte: Töne, Tiere, Lieder, Lernweg. */
(function () {
  'use strict';

  // Index 0..7 = weiße Tasten C D E F G A H C' (Boomwhacker-Farben)
  const NOTES = [
    { key: 'C', name: 'C', color: '#e8343f', freq: 261.63, animal: 'Marienkäfer', art: 'der', akk: 'den Marienkäfer' },
    { key: 'D', name: 'D', color: '#ff8a1f', freq: 293.66, animal: 'Fuchs', art: 'der', akk: 'den Fuchs' },
    { key: 'E', name: 'E', color: '#ffd21f', freq: 329.63, animal: 'Küken', art: 'das', akk: 'das Küken' },
    { key: 'F', name: 'F', color: '#4fc43a', freq: 349.23, animal: 'Frosch', art: 'der', akk: 'den Frosch' },
    { key: 'G', name: 'G', color: '#10a99a', freq: 392.0, animal: 'Schildkröte', art: 'die', akk: 'die Schildkröte' },
    { key: 'A', name: 'A', color: '#3b72e8', freq: 440.0, animal: 'Wal', art: 'der', akk: 'den Wal' },
    { key: 'H', name: 'H', color: '#8b52d9', freq: 493.88, animal: 'Krake', art: 'die', akk: 'die Krake' },
    { key: 'c', name: 'C', color: '#ff5fa2', freq: 523.25, animal: 'Schweinchen', art: 'das', akk: 'das Schweinchen' }
  ];
  // Schwarze Tasten: nach welcher weißen Taste sie sitzen
  const BLACKS = [
    { after: 0, freq: 277.18, group: 2 },
    { after: 1, freq: 311.13, group: 2 },
    { after: 3, freq: 369.99, group: 3 },
    { after: 4, freq: 415.3, group: 3 },
    { after: 5, freq: 466.16, group: 3 }
  ];

  const IDX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, H: 6, c: 7 };

  /* Liednotation: Phrasen als Liste; Token = Taste[:Schläge]/Silbe.
     Silben mit "-" am Ende werden mit der nächsten verbunden. */
  function phrase(src) {
    return src.trim().split(/\s+/).map(tok => {
      const [head, syl] = tok.split('/');
      const [k, d] = head.split(':');
      return { n: IDX[k], d: d ? parseFloat(d) : 1, s: (syl || '').replace(/_/g, ' ') };
    });
  }

  const SONGS = {
    broetchen: {
      title: 'Warme Brötchen', bpm: 84, fingers: true,
      phrases: [
        'E/Bröt- D/chen C:2/warm',
        'E/Bröt- D/chen C:2/warm',
        'C:.5/eins C:.5/und C:.5/zwei C:.5/und D:.5/drei D:.5/und D:.5/vier D:.5/und',
        'E/Bröt- D/chen C:2/warm'
      ]
    },
    lamm: {
      title: 'Marys kleines Lamm', bpm: 96, fingers: true,
      phrases: [
        'E/Ma- D/ry C/hat D/ein E/klei- E/nes E:2/Lamm',
        'D/klei- D/nes D:2/Lamm E/klei- G/nes G:2/Lamm',
        'E/Ma- D/ry C/hat D/ein E/klei- E/nes E/Lamm, E/sein',
        'D/Fell D/ist E/weiß D/wie C:4/Schnee'
      ]
    },
    kuckuck: {
      title: 'Kuckuck, Kuckuck', bpm: 108, meter: 3, fingers: true,
      phrases: [
        'G/Ku- E:2/ckuck, G/Ku- E:2/ckuck,',
        'D/ruft’s C/aus D/dem C:3/Wald.',
        'D/Las- D/set E/uns F/sin- D:2/gen,',
        'E/tan- E/zen F/und G/sprin- E:2/gen!',
        'G/Früh- E:2/ling, G/Früh- E:2/ling',
        'F/wird E/es D/nun C:3/bald.'
      ]
    },
    entchen: {
      title: 'Alle meine Entchen', bpm: 92, fingers: true,
      phrases: [
        'C/Al- D/le E/mei- F/ne G:2/Ent- G:2/chen',
        'A/schwim- A/men A/auf A/dem G:4/See,',
        'A/schwim- A/men A/auf A/dem G:4/See,',
        'F/Köpf- F/chen F/in F/das E:2/Was- E:2/ser,',
        'G/Schwänz- G/chen G/in G/die C:4/Höh’.'
      ]
    },
    jingle: {
      title: 'Jingle Bells', bpm: 108, fingers: true,
      phrases: [
        'E/Klin- E/ge, E:2/klang! E/klin- E/ge, E:2/klang!',
        'E/Hörst G/du, C:1.5/wie D:.5/es E:4/klingt?',
        'F/O F/wie F:1.5/fein F:.5/saust F/der E/Schlit- E/ten E:.5/durch E:.5/den',
        'E/tie- D/fen D/wei- E/ßen D:2/Schnee, G:2/hei!',
        'E/Klin- E/ge, E:2/klang! E/klin- E/ge, E:2/klang!',
        'E/Hörst G/du, C:1.5/wie D:.5/es E:4/klingt?',
        'F/O F/wie F:1.5/fein F:.5/saust F/der E/Schlit- E/ten E:.5/durch E:.5/den',
        'G/tie- G/fen F/wei- D/ßen C:4/Schnee!'
      ]
    },
    freude: {
      title: 'Freude, schöner Götterfunken', bpm: 92, fingers: true,
      phrases: [
        'E/Freu- E/de, F/schö- G/ner G/Göt- F/ter- E/fun- D/ken,',
        'C/Toch- C/ter D/aus E/E- E:1.5/ly- D:.5/si- D:2/um,',
        'E/wir E/be- F/tre- G/ten G/feu- F/er- E/trun- D/ken,',
        'C/Himm- C/li- D/sche, E/dein D:1.5/Hei- C:.5/lig- C:2/tum!'
      ]
    },
    summ: {
      title: 'Summ, summ, summ', bpm: 100, fingers: true,
      phrases: [
        'G:2/Summ, F:2/summ, E:4/summ!',
        'D/Bien- E/chen F/summ D/he- C:4/rum!',
        'E/Ei, F/wir G/tun E/dir D/nichts E/zu F/lei- D/de,',
        'E/flieg F/nur G/aus E/in D/Wald E/und F/Hei- D/de!',
        'G:2/Summ, F:2/summ, E:4/summ!',
        'D/Bien- E/chen F/summ D/he- C:4/rum!'
      ]
    },
    weihnacht: {
      title: 'Morgen kommt der Weihnachtsmann', bpm: 100, fingers: true,
      phrases: [
        'C/Mor- C/gen G/kommt G/der A/Weih- A/nachts- G:2/mann,',
        'F/bringt F/uns E/vie- E/le D/Ga- D/ben C:2/dann.',
        'G/Ker- G/zen F/hell F/am E/Tan- E/nen- D:2/baum,',
        'G/al- G/les F/fun- F/kelt E/wie E/im D:2/Traum.',
        'C/Mor- C/gen G/kommt G/der A/Weih- A/nachts- G:2/mann,',
        'F/bringt F/uns E/vie- E/le D/Ga- D/ben C:2/dann.'
      ]
    },
    haenschen: {
      title: 'Hänschen klein', bpm: 100, fingers: true,
      phrases: [
        'G/Häns- E/chen E:2/klein F/ging D/al- D:2/lein',
        'C/in D/die E/wei- F/te G/Welt G/hin- G:2/ein.',
        'G/Stock E/und E:2/Hut F/steht D/ihm D:2/gut,',
        'C/ist E/gar G/wohl- G/ge- C:4/mut.',
        'D/A- D/ber D/Mut- D/ter D/wei- E/net F:2/sehr,',
        'E/hat E/ja E/nun E/kein E/Häns- F/chen G:2/mehr.',
        'G/Da E/be- E:2/sinnt F/sich D/das D:2/Kind,',
        'C/läuft E/nach G/Haus G/ge- C:4/schwind.'
      ]
    },
    treppe: {
      title: 'Die Tonleiter-Treppe', bpm: 88, fingers: false,
      phrases: [
        'C/Stu- D/fe E/für F/Stu- G/fe A/klet- H/tern c:2/wir,',
        'c/al- H/le A/Tie- G/re F/sind E/wie- D/der C:2/hier!'
      ]
    }
  };
  Object.keys(SONGS).forEach(id => {
    const s = SONGS[id];
    s.id = id;
    s.phrases = s.phrases.map(phrase);
    // Fünf-Finger-Lage: Daumen auf C; fürs A streckt sich der kleine Finger
    s.fingers = s.fingers && s.phrases.every(p => p.every(x => x.n <= 5));
  });

  /* Lernweg: drei Welten. kind: lesson | song */
  const WORLDS = [
    {
      title: 'Die Entdecker-Wiese',
      sub: 'Klavier kennenlernen',
      stations: [
        { id: 'hochtief', kind: 'lesson', icon: '🐦', title: 'Hoch oder tief?', hint: 'Mit den Ohren lauschen' },
        { id: 'schwarz', kind: 'lesson', icon: '🎹', title: 'Zwillinge und Drillinge', hint: 'Die schwarzen Tasten' },
        { id: 'findec', kind: 'lesson', icon: '🐞', title: 'Wo wohnt das C?', hint: 'Der Marienkäfer' },
        { id: 'cde', kind: 'lesson', icon: '🦊', title: 'Drei Freunde', hint: 'C, D und E' },
        { id: 'finger', kind: 'lesson', icon: '✋', title: 'Deine Zauberfinger', hint: 'Jeder Finger eine Zahl' },
        { id: 'rhythmus', kind: 'lesson', icon: '🥁', title: 'Lang und kurz', hint: 'Der erste Rhythmus' }
      ]
    },
    {
      title: 'Der Lieder-Garten',
      sub: 'Die ersten Lieder',
      stations: [
        { id: 'broetchen', kind: 'song', icon: '🥐' },
        { id: 'fg', kind: 'lesson', icon: '🐸', title: 'Frosch und Schildkröte', hint: 'F und G' },
        { id: 'lamm', kind: 'song', icon: '🐑' },
        { id: 'summ', kind: 'song', icon: '🐝' },
        { id: 'kuckuck', kind: 'song', icon: '🌳' }
      ]
    },
    {
      title: 'Die Konzert-Insel',
      sub: 'Schon richtige Pianisten',
      stations: [
        { id: 'awal', kind: 'lesson', icon: '🐳', title: 'Der große Wal', hint: 'Das A' },
        { id: 'entchen', kind: 'song', icon: '🦆' },
        { id: 'weihnacht', kind: 'song', icon: '🎄' },
        { id: 'haenschen', kind: 'song', icon: '🎒' },
        { id: 'freude', kind: 'song', icon: '☀️' },
        { id: 'jingle', kind: 'song', icon: '🔔' },
        { id: 'hc', kind: 'lesson', icon: '🐙', title: 'Krake und Schweinchen', hint: 'H und das hohe C' },
        { id: 'treppe', kind: 'song', icon: '🪜' }
      ]
    }
  ];

  window.TZ = window.TZ || {};
  Object.assign(window.TZ, { NOTES, BLACKS, IDX, SONGS, WORLDS });
})();
