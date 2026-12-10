/* ==========================================================================
   Spiel „Lesedetektiv“ 🕵️ (Leseschule, Klasse 1) – sinnentnehmendes Lesen

   Didaktik (KMK Lesen: Texte verstehen, Anweisungen lesen und umsetzen):
   - Das Kind LIEST selbst. Wort, Satz oder Geschichte werden vor der Antwort
     NICHT vorgelesen. Ein 🔊-Knopf an der Lesekarte liest vor, zählt aber
     als Hilfe (die Aufgabe gilt dann nicht mehr als „auf Anhieb“ gelöst und
     kommt in der Wiederholung früher wieder).
   - Lupe / Leselineal: Antippen eines Wortes lässt es still aufleuchten; nach
     einem Fehlversuch wandert das Leselineal still Wort für Wort (Buchstabe
     für Buchstabe auf Stufe 1) über den Text.
   - Gegen „nur das erste Wort lesen und raten“: Die Bilder unterscheiden sich
     immer nur in EINEM entscheidenden Wort – mal am Anfang, mal am Ende.
     Die Erklärung nach einem Fehler sagt, WO der Unterschied liegt
     („Der Anfang stimmt. Lies weiter bis zum Punkt!“), ohne die Lösung zu
     verraten. Beim Denkanstoß leuchten die entscheidenden Wörter.
   - Stufen:
       1  Wort ↔ Bild mit ähnlichen, lauttreuen Wörtern ohne Lautpakete
          (Hose/Rose/Dose, Hund/Mund/Mond)
       2  Satz ↔ Bild, die Bilder unterscheiden sich in einem Wort
       3  Kleine wichtige Wörter: auf/unter/neben/in, Zahlwörter (zwei bis
          neun) und Lese-Mal-Aufträge („Male den Stern gelb.“)
       4  Mini-Geschichte (drei Sätze) + zwei Fragen
       5  Unsinn-Alarm: „Stimmt das?“ (Ja/Nein) und „Welcher Satz ist Unsinn?“
       6  (angehängt) Wort ↔ Bild mit Lautpaketen ei/au/sch/ch/ie und
          Mitlaut-Häufungen (Maus/Haus/Mais, Biene/Birne, Schaf/Schal) – erst
          nach Silben-Lesen Stufe 4, wo die Lautpakete eingeführt werden
   - Hilfe-Leiter: 1. Fehler → Erklärung, wo der Unterschied steckt + stilles
     Leselineal, 2. → entscheidende Wörter / Antwortsatz leuchten, eine
     falsche Karte verschwindet, 3. → Flo liest vor und zeigt die Lösung.
   - Lerninhalte (ctx.item): Wort ('Maus'), Satz ('Der Hund schläft.'),
     'Katze unter dem Tisch', 'Vier Enten', 'Stern gelb', Geschichte ('Bello'),
     Unsinn-Satz.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;

  /* ======================================================================
     Inhalte
     ====================================================================== */

  /* ---------- Stufe 1 und 6: Gruppen ähnlicher Wörter [Wort, Emoji, Artikel] ----------
     Nach Schwierigkeit gestuft (Brücke aus der Vorschule):
       tier 1 (Stufe 1): lauttreue, kurze Wörter OHNE Lautpakete (kein ei/au/eu/
              sch/ch/ie) – Stufe 1 kommt auf Flos Reise vor der Einführung der
              Lautpakete (Silben-Lesen Stufe 4)
       tier 2 (Stufe 6): Lautpakete au/ei, ch/sch, ie, stummes h
       tier 3 (Stufe 6, später in der Runde): Mitlaut-Häufungen (Tr, Br, Fr, Fl) und Umlaute (ü) */
  const GROUPS = [
    { tier: 1, w: [['Hose', '👖', 'die'], ['Rose', '🌹', 'die'], ['Dose', '🥫', 'die']] },
    { tier: 1, w: [['Nase', '👃', 'die'], ['Hase', '🐰', 'der'], ['Hose', '👖', 'die']] },
    { tier: 1, w: [['Hund', '🐶', 'der'], ['Mund', '👄', 'der'], ['Mond', '🌙', 'der']] },
    { tier: 1, w: [['Wal', '🐳', 'der'], ['Wald', '🌲', 'der'], ['Wind', '🌬️', 'der']] },
    // nur Wörter, deren „Das Bild heißt …“-Satz ganz aufgenommen ist (Hut/Hand, Ball/Bus/Bett nicht)
    { tier: 1, w: [['Lama', '🦙', 'das'], ['Mama', '👩', 'die'], ['Oma', '👵', 'die']] },
    { tier: 1, w: [['Oma', '👵', 'die'], ['Opa', '👴', 'der'], ['Mama', '👩', 'die']] },
    { tier: 2, w: [['Maus', '🐭', 'die'], ['Haus', '🏠', 'das'], ['Mais', '🌽', 'der']] },
    { tier: 2, w: [['Eis', '🍦', 'das'], ['Ei', '🥚', 'das'], ['Reis', '🍚', 'der']] },
    { tier: 2, w: [['Bus', '🚌', 'der'], ['Buch', '📖', 'das'], ['Burg', '🏰', 'die']] },
    { tier: 2, w: [['Kuh', '🐄', 'die'], ['Schuh', '👟', 'der'], ['Kuchen', '🍰', 'der']] },
    { tier: 2, w: [['Biene', '🐝', 'die'], ['Birne', '🍐', 'die'], ['Bein', '🦵', 'das']] },
    { tier: 2, w: [['Tasche', '👜', 'die'], ['Flasche', '🍾', 'die'], ['Tasse', '☕', 'die']] },
    { tier: 2, w: [['Schaf', '🐑', 'das'], ['Schal', '🧣', 'der'], ['Schiff', '🚢', 'das']] },
    { tier: 3, w: [['Raupe', '🐛', 'die'], ['Traube', '🍇', 'die'], ['Taube', '🕊️', 'die']] },
    { tier: 3, w: [['Brot', '🍞', 'das'], ['Boot', '⛵', 'das'], ['Brille', '👓', 'die']] },
    { tier: 3, w: [['Fisch', '🐟', 'der'], ['Frosch', '🐸', 'der'], ['Flasche', '🍾', 'die']] },
    { tier: 3, w: [['Kuchen', '🍰', 'der'], ['Küken', '🐥', 'das'], ['Küche', '🍳', 'die']] },
  ];
  const WORDS = [];
  GROUPS.forEach((g, gi) => g.w.forEach(([w, e, a]) => {
    if (!WORDS.find((x) => x.w === w)) WORDS.push({ w, e, a, groups: [], tier: g.tier });
    const o = WORDS.find((x) => x.w === w);
    o.groups.push(gi);
    o.tier = Math.min(o.tier, g.tier);
  }));
  const wordObj = (w) => WORDS.find((x) => x.w === w);

  /* ---------- Stufe 2: Satz-Gruppen mit genau einem entscheidenden Unterschied ----------
     Echte Minimalpaare: Jeder Ablenker unterscheidet sich vom Zielsatz nur im
     „Wer“ (Artikel + Namenwort gelten als ein Satzteil) ODER in einem Wort danach.
     who = Anzahl Wörter des „Wer“ am Satzanfang, v = Position des Tunworts,
     q = Frage nach dem Tunwort (für die Erklärung, wenn nur das Tunwort anders ist). */
  const SETS = [
    { who: 2, v: 2, q: 'Was macht der Junge?', s: [['Der Junge fährt Fahrrad.', ['👦', '🚲']], ['Der Junge fährt Roller.', ['👦', '🛴']], ['Das Mädchen fährt Fahrrad.', ['👧', '🚲']]] },
    { who: 1, v: 1, q: 'Was macht Mama?', s: [['Mama trinkt Tee.', ['👩', '🍵']], ['Mama trinkt Saft.', ['👩', '🧃']], ['Papa trinkt Tee.', ['👨', '🍵']]] },
    { who: 2, v: 2, q: 'Was macht der Bär?', s: [['Der Bär isst Honig.', ['🐻', '🍯']], ['Der Bär isst Fisch.', ['🐻', '🐟']], ['Der Affe isst Honig.', ['🐒', '🍯']]] },
    { who: 1, v: 1, q: 'Was macht Oma?', s: [['Oma backt Kuchen.', ['👵', '🍰']], ['Oma backt Brot.', ['👵', '🍞']], ['Opa backt Kuchen.', ['👴', '🍰']]] },
    { who: 2, v: 2, q: 'Was macht das Baby?', s: [['Das Baby weint.', ['👶', '😢']], ['Das Baby lacht.', ['👶', '😄']], ['Das Baby schläft.', ['👶', '💤']]] },
    { who: 2, v: 2, q: 'Was macht der Frosch?', s: [['Der Frosch sitzt im Wasser.', ['🐸', '🌊']], ['Der Frosch sitzt im Gras.', ['🐸', '🌿']], ['Die Ente sitzt im Wasser.', ['🦆', '🌊']]] },
    { who: 1, v: 1, q: 'Was macht Lea?', s: [['Lea malt eine Sonne.', ['👧', '🖍️', '☀️']], ['Lea malt eine Blume.', ['👧', '🖍️', '🌸']], ['Lea malt eine Rakete.', ['👧', '🖍️', '🚀']]] },
    { who: 1, v: 1, q: 'Was macht Tim?', s: [['Tim baut eine Burg.', ['👦', '🏰']], ['Tim baut eine Rakete.', ['👦', '🚀']], ['Tim baut eine Brücke.', ['👦', '🌉']]] },
    { who: 2, v: 2, q: 'Was macht die Katze?', s: [['Die Katze trinkt Milch.', ['🐱', '🥛']], ['Die Katze trinkt Wasser.', ['🐱', '💧']], ['Der Hund trinkt Milch.', ['🐶', '🥛']]] },
    { who: 2, v: 2, q: 'Was macht der Vogel?', s: [['Der Vogel sitzt auf dem Baum.', ['🐦', '🌳']], ['Der Vogel sitzt auf dem Dach.', ['🐦', '🏠']], ['Die Katze sitzt auf dem Baum.', ['🐱', '🌳']]] },
    { who: 0, v: 1, q: 'Was passiert draußen?', s: [['Draußen regnet es.', ['🌧️']], ['Draußen schneit es.', ['🌨️']], ['Draußen blitzt es.', ['🌩️']]] },
    { who: 2, v: 2, q: 'Was macht der Hund?', s: [['Der Hund spielt mit dem Ball.', ['🐶', '⚽']], ['Der Hund spielt mit dem Knochen.', ['🐶', '🦴']], ['Das Kind spielt mit dem Ball.', ['🧒', '⚽']]] },
    { who: 1, v: 1, q: 'Was macht Papa?', s: [['Papa kocht Suppe.', ['👨‍🍳', '🍲']], ['Papa kocht Nudeln.', ['👨‍🍳', '🍝']], ['Mama kocht Suppe.', ['👩‍🍳', '🍲']]] },
    { who: 2, v: 2, q: 'Was macht der Igel?', s: [['Der Igel sucht Äpfel.', ['🦔', '🍎']], ['Der Igel sucht Pilze.', ['🦔', '🍄']], ['Das Eichhörnchen sucht Pilze.', ['🐿️', '🍄']]] },
  ];
  const SENTS = [];
  SETS.forEach((set, si) => set.s.forEach(([t, scene]) => SENTS.push({ t, scene, si, words: splitWords(t) })));
  /** Positionen, an denen sich zwei Wortlisten unterscheiden. */
  function diffIdx(a, b) {
    const d = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (clean(a[i] || '') !== clean(b[i] || '')) d.push(i);
    return d;
  }
  /** Minimalpaar: nur das „Wer“ ist anders ODER genau ein anderes Wort. */
  function minimalPair(a, b) {
    const d = diffIdx(a.words, b.words);
    return d.length > 0 && (d.every((i) => i < SETS[a.si].who) || d.length === 1);
  }
  /** Zielsätze: nur solche, zu denen ALLE Geschwister echte Minimalpaare sind. */
  const SENT_TARGETS = SENTS.filter((s) => SENTS.every((o) => o === s || o.si !== s.si || minimalPair(s, o)));

  /* ---------- Stufe 3a: Präpositionen ---------- */
  const ANIMALS = [
    { n: 'Katze', art: 'Die', e: '🐱' },
    { n: 'Hund', art: 'Der', e: '🐶' },
    { n: 'Maus', art: 'Die', e: '🐭' },
    { n: 'Hase', art: 'Der', e: '🐰' },
    { n: 'Ente', art: 'Die', e: '🦆' },
  ];
  const PLACES = {
    tisch: { name: 'dem Tisch', preps: ['auf', 'unter', 'neben'] },
    kiste: { name: 'der Kiste', preps: ['in', 'auf', 'neben'] },
  };
  const PREPS = [];
  ANIMALS.forEach((a) => Object.keys(PLACES).forEach((p) => PLACES[p].preps.forEach((pr) => {
    PREPS.push({ a, place: p, prep: pr, k: `${a.n} ${pr} ${PLACES[p].name}`, t: `${a.art} ${a.n} sitzt ${pr} ${PLACES[p].name}.` });
  })));

  /* ---------- Stufe 3b: Zahlwörter ---------- */
  const THINGS = [
    { pl: 'Enten', e: '🦆', v: 'schwimmen' },
    { pl: 'Äpfel', e: '🍎', v: 'liegen da' },
    { pl: 'Fische', e: '🐟', v: 'schwimmen' },
    { pl: 'Sterne', e: '⭐', v: 'leuchten' },
    { pl: 'Bienen', e: '🐝', v: 'fliegen' },
    { pl: 'Blumen', e: '🌸', v: 'blühen' },
    { pl: 'Ballons', e: '🎈', v: 'fliegen' },
  ];
  const COUNTS = [];
  THINGS.forEach((th) => { for (let n = 2; n <= 9; n++) COUNTS.push({ th, n, k: `${U.cap(U.numberWord(n))} ${th.pl}`, t: `${U.cap(U.numberWord(n))} ${th.pl} ${th.v}.` }); });

  /* ---------- Stufe 3c: Lese-Mal-Auftrag ---------- */
  const COLORS = [
    { w: 'rot', c: '#e63946' },
    { w: 'blau', c: '#2f74d8' },
    { w: 'gelb', c: '#ffd02b' },
    { w: 'grün', c: '#2bb34b' },
  ];
  const SHAPES = [
    { n: 'Ball', acc: 'den Ball', id: 'ball' },
    { n: 'Stern', acc: 'den Stern', id: 'stern' },
    { n: 'Herz', acc: 'das Herz', id: 'herz' },
    { n: 'Fisch', acc: 'den Fisch', id: 'fisch' },
    { n: 'Haus', acc: 'das Haus', id: 'haus' },
    { n: 'Blume', acc: 'die Blume', id: 'blume' },
  ];
  const PAINTS = [];
  SHAPES.forEach((s) => COLORS.forEach((c) => PAINTS.push({ s, c, k: `${s.n} ${c.w}` })));

  /* ---------- Stufe 4: Mini-Geschichten (drei Sätze, zwei Fragen) ----------
     a: Antworten. t = Wort (wird gelesen, nicht vorgesprochen) oder e = Bild (+ say).
     ok = richtig, why = Erklärung zur falschen Wahl (verrät die Lösung nicht).
     s = Index des Satzes, in dem die Antwort steht. x = Zusatz-Ablenker (Knobel). */
  const STORIES = [
    {
      k: 'Bello',
      s: ['Tom hat einen Hund.', 'Der Hund heißt Bello.', 'Bello spielt gern mit dem Ball.'],
      q: [
        { q: 'Wie heißt der Hund?', s: 1, a: [{ t: 'Bello', ok: true }, { t: 'Tom', why: 'Tom ist der Junge. Wie heißt der Hund?' }, { t: 'Bella', why: 'Schau genau auf den letzten Buchstaben.' }], x: { t: 'Ball', why: 'Mit dem Ball spielt der Hund. Aber wie heißt er?' } },
        { q: 'Womit spielt der Hund gern?', s: 2, a: [{ e: '⚽', say: 'Ball', ok: true }, { e: '🦴', say: 'Knochen', why: 'Ein Knochen steht nicht in der Geschichte.' }, { e: '🧸', say: 'Teddy', why: 'Ein Teddy steht nicht in der Geschichte.' }], x: { e: '🪀', say: 'Jojo', why: 'Ein Jo-Jo steht nicht in der Geschichte.' } },
      ],
    },
    {
      k: 'Mia im Garten',
      s: ['Mia ist im Garten.', 'Sie pflückt drei rote Blumen.', 'Die Blumen schenkt sie Oma.'],
      q: [
        { q: 'Wie viele Blumen pflückt Mia?', s: 1, a: [{ t: 'drei', ok: true }, { t: 'zwei', why: 'Lies das Zahlwort im zweiten Satz genau.' }, { t: 'vier', why: 'Lies das Zahlwort im zweiten Satz genau.' }], x: { t: 'neun', why: 'Lies das Zahlwort im zweiten Satz genau.' } },
        { q: 'Wer bekommt die Blumen?', s: 2, a: [{ e: '👵', say: 'Oma', ok: true }, { e: '👴', say: 'Opa', why: 'Opa steht nicht in der Geschichte.' }, { e: '👩', say: 'Mama', why: 'Mama steht nicht in der Geschichte.' }], x: { e: '👧', say: 'Mia', why: 'Mia pflückt die Blumen. Wem schenkt sie die Blumen?' } },
      ],
    },
    {
      k: 'Der Igel',
      s: ['Im Wald lebt ein Igel.', 'Am Tag schläft er unter dem Laub.', 'In der Nacht sucht er Käfer.'],
      q: [
        { q: 'Wo schläft der Igel?', s: 1, a: [{ e: '🍂', say: 'Laub', ok: true }, { e: '🛏️', say: 'Bett', why: 'Ein Igel schläft nicht im Bett. Lies den zweiten Satz.' }, { e: '🌳', say: 'Baum', why: 'Der Igel lebt im Wald. Aber wo schläft er?' }], x: { e: '🏠', say: 'Haus', why: 'Ein Haus steht nicht in der Geschichte.' } },
        { q: 'Was sucht der Igel in der Nacht?', s: 2, a: [{ e: '🪲', say: 'Käfer', ok: true }, { e: '🍎', say: 'Apfel', why: 'Ein Apfel steht nicht in der Geschichte.' }, { e: '🧀', say: 'Käse', why: 'Käse fängt auch mit K an. Lies das Wort ganz bis zum Ende.' }], x: { e: '🍄', say: 'Pilz', why: 'Ein Pilz steht nicht in der Geschichte.' } },
      ],
    },
    {
      k: 'Ben backt',
      s: ['Ben und Papa backen einen Kuchen.', 'Der Kuchen ist rund und braun.', 'Ben darf den Teig rühren.'],
      q: [
        { q: 'Was backen Ben und Papa?', s: 0, a: [{ e: '🎂', say: 'Kuchen', ok: true }, { e: '🍞', say: 'Brot', why: 'Brot steht nicht in der Geschichte.' }, { e: '🍪', say: 'Kekse', why: 'Kekse stehen nicht in der Geschichte.' }], x: { e: '🍕', say: 'Pizza', why: 'Pizza steht nicht in der Geschichte.' } },
        { q: 'Was darf Ben machen?', s: 2, a: [{ t: 'rühren', ok: true }, { t: 'essen', why: 'Lies den letzten Satz. Was darf Ben?' }, { t: 'backen', why: 'Backen tun beide. Was darf Ben alleine?' }], x: { t: 'rufen', why: 'Rufen fängt auch mit R an. Lies das Wort bis zum Ende.' } },
      ],
    },
    {
      k: 'Lotta',
      s: ['Lotta hat eine Katze.', 'Die Katze ist schwarz.', 'Sie schläft gern auf dem Sofa.'],
      q: [
        { q: 'Welche Farbe hat die Katze?', s: 1, a: [{ t: 'schwarz', ok: true }, { t: 'weiß', why: 'Lies den zweiten Satz genau.' }, { t: 'braun', why: 'Lies den zweiten Satz genau.' }], x: { t: 'grün', why: 'Grüne Katzen gibt es nicht. Lies den zweiten Satz.' } },
        { q: 'Wo schläft die Katze gern?', s: 2, a: [{ e: '🛋️', say: 'Sofa', ok: true }, { e: '🛏️', say: 'Bett', why: 'Ein Bett steht nicht in der Geschichte.' }, { e: '📦', say: 'Kiste', why: 'Eine Kiste steht nicht in der Geschichte.' }], x: { e: '🧺', say: 'Korb', why: 'Ein Korb steht nicht in der Geschichte.' } },
      ],
    },
    {
      k: 'Am See',
      s: ['Heute ist es heiß.', 'Emil fährt mit Mama an den See.', 'Dort baden sie und essen ein Eis.'],
      q: [
        { q: 'Wie ist das Wetter?', s: 0, a: [{ e: '☀️', say: 'heiß und sonnig', ok: true }, { e: '🌧️', say: 'Regen', why: 'Lies den ersten Satz noch einmal.' }, { e: '❄️', say: 'Schnee', why: 'Im Schnee baden wir nicht im See. Lies den ersten Satz.' }], x: { e: '🌬️', say: 'Wind', why: 'Lies den ersten Satz noch einmal.' } },
        { q: 'Was essen Emil und Mama?', s: 2, a: [{ e: '🍦', say: 'Eis', ok: true }, { e: '🍉', say: 'Melone', why: 'Eine Melone steht nicht in der Geschichte.' }, { e: '🥨', say: 'Brezel', why: 'Eine Brezel steht nicht in der Geschichte.' }], x: { e: '🍟', say: 'Pommes', why: 'Pommes stehen nicht in der Geschichte.' } },
      ],
    },
    {
      k: 'Der Drache',
      s: ['Paul hat einen Drachen.', 'Der Drachen ist gelb und hat einen langen Schwanz.', 'Im Herbst lässt Paul ihn steigen.'],
      q: [
        { q: 'Welche Farbe hat der Drachen?', s: 1, a: [{ t: 'gelb', ok: true }, { t: 'grün', why: 'Grün fängt auch mit G an. Lies das Wort bis zum Ende.' }, { t: 'blau', why: 'Lies den zweiten Satz genau.' }], x: { t: 'rot', why: 'Lies den zweiten Satz genau.' } },
        { q: 'Wann lässt Paul den Drachen steigen?', s: 2, a: [{ t: 'im Herbst', ok: true }, { t: 'im Winter', why: 'Lies den letzten Satz genau.' }, { t: 'im Sommer', why: 'Lies den letzten Satz genau.' }], x: { t: 'in der Nacht', why: 'Lies den letzten Satz genau.' } },
      ],
    },
    {
      k: 'Fips',
      s: ['Fips ist ein kleiner Vogel.', 'Er wohnt in einem Nest auf dem Baum.', 'Am Morgen singt er ein Lied.'],
      q: [
        { q: 'Wer ist Fips?', s: 0, a: [{ e: '🐦', say: 'ein Vogel', ok: true }, { e: '🐭', say: 'eine Maus', why: 'Lies den ersten Satz noch einmal.' }, { e: '🐿️', say: 'ein Eichhörnchen', why: 'Ein Eichhörnchen wohnt auch auf dem Baum. Aber lies den ersten Satz.' }], x: { e: '🐱', say: 'eine Katze', why: 'Lies den ersten Satz noch einmal.' } },
        { q: 'Wann singt Fips?', s: 2, a: [{ t: 'am Morgen', ok: true }, { t: 'am Abend', why: 'Lies den letzten Satz genau.' }, { t: 'in der Nacht', why: 'Lies den letzten Satz genau.' }], x: { t: 'am Mittag', why: 'Lies den letzten Satz genau.' } },
      ],
    },
    {
      k: 'Schultag',
      s: ['Nina geht in die Schule.', 'In ihrer Tasche sind zwei Hefte und ein Buch.', 'Ihr Stift ist grün.'],
      q: [
        { q: 'Wie viele Hefte hat Nina?', s: 1, a: [{ t: 'zwei', ok: true }, { t: 'eins', why: 'Ein Buch hat sie. Wie viele Hefte?' }, { t: 'drei', why: 'Lies das Zahlwort im zweiten Satz genau.' }], x: { t: 'zehn', why: 'Zehn fängt auch mit Z an. Lies das Wort bis zum Ende.' } },
        { q: 'Welche Farbe hat der Stift?', s: 2, a: [{ t: 'grün', ok: true }, { t: 'gelb', why: 'Gelb fängt auch mit G an. Lies das Wort bis zum Ende.' }, { t: 'rot', why: 'Lies den letzten Satz genau.' }], x: { t: 'blau', why: 'Lies den letzten Satz genau.' } },
      ],
    },
    {
      k: 'Schnee',
      s: ['Es ist Winter.', 'Lukas und Ali bauen einen Schneemann.', 'Er bekommt eine Möhre als Nase.'],
      q: [
        { q: 'Was bauen die Kinder?', s: 1, a: [{ e: '⛄', say: 'Schneemann', ok: true }, { e: '🏰', say: 'Burg', why: 'Eine Burg steht nicht in der Geschichte.' }, { e: '🛷', say: 'Schlitten', why: 'Ein Schlitten steht nicht in der Geschichte.' }], x: { e: '🏠', say: 'Haus', why: 'Ein Haus steht nicht in der Geschichte.' } },
        { q: 'Was ist die Nase?', s: 2, a: [{ e: '🥕', say: 'Möhre', ok: true }, { e: '🍌', say: 'Banane', why: 'Eine Banane steht nicht in der Geschichte.' }, { e: '🪨', say: 'Stein', why: 'Ein Stein steht nicht in der Geschichte.' }], x: { e: '🍎', say: 'Apfel', why: 'Ein Apfel steht nicht in der Geschichte.' } },
      ],
    },
  ];

  /* ---------- Stufe 5: Sinn und Unsinn ----------
     t = Satz, key = entscheidendes Wort (leuchtet als Denkanstoß), fix = Merksatz. */
  const NONSENSE = [
    { t: 'Die Kuh legt ein Ei.', key: 'Ei', fix: 'Eine Kuh gibt Milch. Eier legen Hühner.' },
    { t: 'Der Fisch klettert auf den Baum.', key: 'klettert', fix: 'Ein Fisch schwimmt im Wasser.' },
    { t: 'Im Winter ist der Schnee heiß.', key: 'heiß', fix: 'Schnee ist kalt.' },
    { t: 'Die Banane ist blau.', key: 'blau', fix: 'Eine Banane ist gelb.' },
    { t: 'Mit der Gabel trinke ich Saft.', key: 'Gabel', fix: 'Saft trinke ich aus einem Glas.' },
    { t: 'Der Hund hat zwei Beine.', key: 'zwei', fix: 'Ein Hund hat vier Beine.' },
    { t: 'In der Nacht scheint die Sonne.', key: 'Sonne', fix: 'In der Nacht scheint der Mond.' },
    { t: 'Das Auto fliegt über die Wolken.', key: 'fliegt', fix: 'Ein Auto fährt auf der Straße.' },
    { t: 'Die Katze bellt laut.', key: 'bellt', fix: 'Eine Katze miaut. Ein Hund bellt.' },
    { t: 'Der Stuhl isst eine Suppe.', key: 'isst', fix: 'Ein Stuhl kann nicht essen. Auf einem Stuhl sitzt man.' },
    { t: 'Im Sommer bauen wir einen Schneemann.', key: 'Sommer', fix: 'Einen Schneemann bauen wir im Winter.' },
    { t: 'Der Elefant ist kleiner als eine Maus.', key: 'kleiner', fix: 'Ein Elefant ist viel größer als eine Maus.' },
    { t: 'Die Schnecke ist schneller als ein Auto.', key: 'schneller', fix: 'Eine Schnecke kriecht ganz langsam.' },
    { t: 'Der Apfel wächst unter der Erde.', key: 'unter', fix: 'Ein Apfel wächst am Baum.' },
  ];
  const SENSE = [
    { t: 'Der Igel hat viele Stacheln.' },
    { t: 'Im Winter kann es schneien.' },
    { t: 'Eine Spinne hat acht Beine.' },
    { t: 'Die Ente schwimmt auf dem See.' },
    { t: 'Mit der Schere kann man schneiden.' },
    { t: 'Ein Hund kann bellen.' },
    { t: 'In der Nacht ist es dunkel.' },
    { t: 'Das Gras auf der Wiese ist grün.' },
    { t: 'Ein Vogel hat zwei Flügel.' },
    { t: 'Kinder gehen in die Schule.' },
    { t: 'Im Herbst fallen die Blätter vom Baum.' },
    { t: 'Ein Fahrrad hat zwei Räder.' },
    { t: 'Eis schmilzt in der Sonne.' },
    { t: 'Die Feuerwehr löscht das Feuer.' },
  ];

  /* ======================================================================
     Ablauf-Texte
     ====================================================================== */
  // Stufe 1 (Wort) und 2–3 (Satz) sind getrennte Aufgabenarten: Auf Stufe 1 zieht die
  // Anpassung innerhalb der Runde NICHT in Sätze (die enthalten längst Lautpakete).
  const KIND = (l) => (l === 1 ? 'word' : l <= 3 ? 'pic' : l === 4 ? 'text' : l === 5 ? 'sense' : 'word2');
  const lvOf = (ctx) => (KIND(ctx.taskLevel) === KIND(ctx.level) ? ctx.taskLevel : ctx.level);

  const INTRO = {
    1: 'Lesedetektive lesen ganz genau. Die Wörter sehen sich sehr ähnlich! Lies jeden Buchstaben bis zum Ende.',
    2: 'Jetzt liest du ganze Sätze. Die Bilder sind fast gleich. Lies Wort für Wort, bis zum Punkt!',
    3: 'Jetzt kommen kleine Wörter, die ganz wichtig sind: auf, unter, neben. Und Zahlwörter. Manchmal bekommst du auch einen Malauftrag.',
    4: 'Jetzt liest du eine kleine Geschichte. Danach stelle ich dir zwei Fragen. Du darfst immer wieder in die Geschichte schauen.',
    5: 'Achtung, Alarm! Hier gibt es Unsinn. Manche Sätze können gar nicht stimmen. Lies genau und stell dir alles im Kopf vor.',
    // Stufe 6 (angehängt): nur aufgenommene Sätze (Stufe 1 + Silben-Lesen Stufe 4)
    6: 'Lesedetektive lesen ganz genau. Die Wörter sehen sich sehr ähnlich! Lies jeden Buchstaben bis zum Ende. Achtung: sch, ei, au und ie gehören immer zusammen.',
  };
  const HELP_INFO = 'Wenn du nicht weiterkommst, tippe auf den Lautsprecher an der Karte. Dann lese ich dir vor.';
  let introduced = new Set();
  let l3off = 0;

  /* ======================================================================
     Helfer
     ====================================================================== */
  function splitWords(t) { return t.replace(/[.!?]$/, '').split(' '); }
  function clean(w) { return w.replace(/[.,!?]/g, ''); }
  const vary = (key, list) => U.pickFresh('les-' + key, list, Math.min(2, list.length - 1));
  const proc = (ctx, normal, process) => (ctx.wrongCount === 0 && !ctx._lesHelped && U.chance(0.3) ? process : normal);
  const ORD = ['ersten', 'zweiten', 'dritten'];

  /** Hilfe genutzt (Vorlesen): zählt wie ein Hinweis, aber ohne Fehler-Ton. */
  function countHelp(ctx) {
    if (ctx._lesHelped) return;
    ctx._lesHelped = true;
    const was = LT.sfx.enabled;
    LT.sfx.enabled = false;
    try { ctx.wrong(null, { say: '' }); } finally { LT.sfx.enabled = was; }
  }

  /** Text als Wort-Spans (jedes Wort antippbar: leuchtet still auf – die Lupe). */
  function textNode(ctx, text, cls, tap = true) {
    const box = el('div', { class: 'les-text' + (cls ? ' ' + cls : '') });
    box._words = [];
    text.split(' ').forEach((w, i) => {
      if (i) box.appendChild(document.createTextNode(' '));
      const sp = el('span.les-w', w);
      sp._w = clean(w);
      if (tap) {
        sp.addEventListener('click', (e) => {
          e.stopPropagation();
          sp.classList.add('les-lit');
          ctx.timeout(() => sp.classList.remove('les-lit'), 700);
        });
      }
      box._words.push(sp);
      box.appendChild(sp);
    });
    return box;
  }

  /** Leselineal: Wörter (oder Buchstaben) leuchten still nacheinander auf. */
  async function sweep(ctx, nodes, ms = 520) {
    for (const n of nodes) {
      if (!ctx.active) return;
      n.classList.add('les-lit');
      await ctx.sleep(ms);
      n.classList.remove('les-lit');
    }
  }

  /** Vorlesen mit Lupe: Die Karte leuchtet, Flo liest. */
  async function readAloud(ctx, card, text) {
    card.classList.add('les-reading');
    await ctx.say(text, { rate: 0.85 });
    card.classList.remove('les-reading');
  }

  /** Lesekarte mit Lupe-Symbol und 🔊-Hilfe-Knopf (zählt als Hinweis). */
  function readCard(ctx, content, getText, cls) {
    const help = el('button.les-help', { type: 'button', 'aria-label': 'Vorlesen (Hilfe)', title: 'Vorlesen (Hilfe)' }, U.emoji('🔊'));
    const card = el('div', { class: 'prompt-box les-card' + (cls ? ' ' + cls : '') }, el('span.les-lupe', { 'aria-hidden': 'true' }, '🔍'), content, help);
    let busy = false;
    help.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (busy || !ctx.active) return;
      busy = true;
      LT.sfx.play('click');
      countHelp(ctx);
      help.classList.add('les-used');
      await readAloud(ctx, card, getText());
      busy = false;
    });
    return card;
  }

  /** Emoji-Szene: Hauptfigur groß, Rest kleiner. */
  function emojiScene(list) {
    return el('span.les-scene', { 'aria-hidden': 'true' }, ...list.map((e, i) => U.emoji(e, i === 0 ? 'les-sc-main' : 'les-sc-sub')));
  }

  /* ---------- SVG-Zeichnungen ---------- */
  const TISCH = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="44" width="64" height="8" rx="3" fill="#b07a4a" stroke="#7a4e2a" stroke-width="1.5"/><rect x="9" y="52" width="6" height="40" rx="2" fill="#9a6538"/><rect x="57" y="52" width="6" height="40" rx="2" fill="#9a6538"/><rect x="0" y="92" width="100" height="3" rx="1.5" fill="#d9d2c3"/></svg>';
  const KISTE_BACK = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 52 L16 46 L68 46 L60 52 Z" fill="#8a5a2b"/><rect x="0" y="92" width="100" height="3" rx="1.5" fill="#d9d2c3"/></svg>';
  const KISTE_FRONT = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="52" width="52" height="40" rx="2" fill="#d39b5b" stroke="#8a5a2b" stroke-width="1.5"/><line x1="8" y1="65" x2="60" y2="65" stroke="#a8743d" stroke-width="1.5"/><line x1="8" y1="78" x2="60" y2="78" stroke="#a8743d" stroke-width="1.5"/><path d="M60 52 L68 46 L68 86 L60 92 Z" fill="#b8814a" stroke="#8a5a2b" stroke-width="1.5"/></svg>';

  function prepScene(item) {
    const box = el('span', { class: `les-pscene les-${item.place} les-p-${item.prep}`, 'aria-hidden': 'true' });
    if (item.place === 'tisch') {
      box.appendChild(el('span.les-obj', { html: TISCH }));
      box.appendChild(U.emoji(item.a.e, 'les-animal'));
    } else {
      box.appendChild(el('span.les-obj', { html: KISTE_BACK }));
      box.appendChild(U.emoji(item.a.e, 'les-animal'));
      box.appendChild(el('span.les-obj.les-front', { html: KISTE_FRONT }));
    }
    return box;
  }

  function countScene(item) {
    const g = el('span', { class: 'les-count les-n' + item.n, 'aria-hidden': 'true' });
    for (let i = 0; i < item.n; i++) g.appendChild(U.emoji(item.th.e));
    return g;
  }

  function shapeSVG(id) {
    const st = 'stroke="#2b2d42" stroke-width="3.5" stroke-linejoin="round"';
    switch (id) {
      case 'ball': return `<svg viewBox="0 0 100 100"><circle class="les-fill" cx="50" cy="50" r="40" ${st}/><path d="M14 40 Q50 58 86 40 M14 60 Q50 78 86 60" fill="none" stroke="#2b2d42" stroke-width="2.5" opacity=".55"/></svg>`;
      case 'stern': return `<svg viewBox="0 0 100 100"><path class="les-fill" d="M50 6 L62 37 L95 38 L69 58 L78 91 L50 72 L22 91 L31 58 L5 38 L38 37 Z" ${st}/></svg>`;
      case 'herz': return `<svg viewBox="0 0 100 100"><path class="les-fill" d="M50 88 C20 66 6 50 6 32 C6 18 17 9 30 9 C40 9 46 15 50 23 C54 15 60 9 70 9 C83 9 94 18 94 32 C94 50 80 66 50 88 Z" ${st}/></svg>`;
      case 'fisch': return `<svg viewBox="0 0 100 100"><path class="les-fill" d="M8 50 C20 26 54 22 74 44 L94 28 L90 50 L94 72 L74 56 C54 78 20 74 8 50 Z" ${st}/><circle cx="26" cy="46" r="4.5" fill="#2b2d42"/></svg>`;
      case 'haus': return `<svg viewBox="0 0 100 100"><path class="les-fill" d="M14 46 L50 12 L86 46 L86 92 L14 92 Z" ${st}/><rect x="40" y="62" width="20" height="30" fill="#fff" ${st}/></svg>`;
      case 'blume': return `<svg viewBox="0 0 100 100"><path d="M50 60 L50 96" stroke="#2bb34b" stroke-width="5"/><g class="les-fill" ${st}><circle cx="50" cy="20" r="14"/><circle cx="76" cy="38" r="14"/><circle cx="66" cy="66" r="14"/><circle cx="34" cy="66" r="14"/><circle cx="24" cy="38" r="14"/></g><circle cx="50" cy="44" r="11" fill="#ffb02e" ${st}/></svg>`;
      default: return '';
    }
  }

  /** Entscheidende Wörter: kommen im Zielsatz vor, aber nicht in allen Ablenkern. */
  function keyWords(target, others) {
    return target.filter((w) => others.some((o) => !o.map(clean).includes(clean(w)))).map(clean);
  }

  const ARTICLES = ['der', 'die', 'das', 'dem', 'den', 'ein', 'eine', 'einen', 'im', 'es'];
  /** „Wichtig ist das Wort X.“ / „Wichtig sind die Wörter X und Y.“ (ohne Artikel) */
  function keyPhrase(kw) {
    const w = kw.filter((x) => !ARTICLES.includes(x.toLowerCase()));
    const list = w.length ? w : kw;
    if (list.length === 1) return `Wichtig ist das Wort ${list[0]}.`;
    return `Wichtig sind die Wörter ${list.slice(0, -1).join(', ')} und ${list[list.length - 1]}.`;
  }

  function glowWords(textBox, words) {
    textBox._words.forEach((sp) => { if (words.includes(sp._w)) sp.classList.add('les-key'); });
  }

  /** Begrüßung je Stufe + einmal der Hinweis auf den Hilfe-Knopf. */
  async function levelIntro(ctx, lv) {
    if (!introduced.has(lv)) {
      introduced.add(lv);
      await ctx.say(INTRO[lv]);
      if (!ctx.active) return;
    }
    if (!introduced.has('help')) {
      introduced.add('help');
      await ctx.say(HELP_INFO);
    }
  }

  /* ======================================================================
     Stufe 1: Wort lesen → Bild wählen (ähnliche Wörter)
     ====================================================================== */
  /** Laute/Buchstabengruppen eines Worts (sch, ch, ei, au, ie, Dehnungs-h …) als [start, ende). */
  function graphemes(w) {
    const re = /sch|ch|ck|ei|ai|au|äu|eu|ie|qu|pf|aa|ee|oo|[aeiouäöü]h(?![aeiouäöü])|./gi;
    const out = [];
    let m;
    while ((m = re.exec(w))) out.push([m.index, m.index + m[0].length]);
    return out;
  }

  /** Ist der Satz als Ganzes aufgenommen (nicht nur Wort für Wort)? Ohne geladene Stimme: ja. */
  function recorded(text) {
    const V = LT.voice;
    if (!V || !V.map || !V.split || !V.lookup) return true;
    return V.split(text).every((s) => !!V.lookup(s));
  }

  /** Wo unterscheidet sich das Ablenker-Wort vom Zielwort? (für Flos Vormachen) */
  function wordContrast(target, other) {
    const a = target.w.toLowerCase();
    const b = other.w.toLowerCase();
    if (a[0] !== b[0]) return `Bei ${other.w} ist der Anfang anders.`;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (i >= Math.min(a.length, b.length) - 1) return `Bei ${other.w} ist das Ende anders.`;
    return `Bei ${other.w} ist die Mitte anders.`;
  }
  /** Vergleichssatz fürs Vormachen: ein Ablenker, dessen Satz ganz aufgenommen ist;
      sonst eine aufgenommene allgemeine Formulierung (kein Wort-für-Wort-Satz). */
  function modelContrast(target, sibs) {
    for (const o of sibs) {
      const c = wordContrast(target, o);
      if (recorded(c)) return c;
    }
    // Gleicher Anfang bei einem Ablenker (Mond/Mund, Opa/Oma): bis zum Ende lesen
    return sibs.some((o) => o.w[0] === target.w[0]) ? 'Lies jeden Buchstaben bis zum Ende.' : 'Der Anfang ist anders.';
  }
  /** „Das Bild heißt Mama.“ – ganz aufgenommen? sonst nur das Wort („Mama.“). */
  const picName = (a) => (recorded(`Das Bild heißt ${a}.`) ? `Das Bild heißt ${a}.` : `${a}.`);

  /** Wortwahl (synchron): Zielwort + Auswahlbilder. Mit Wort-Einführung: nie nur das Zielbild neu (sonst verrät die
      Einführung die Lösung) und höchstens 3 neue Bilder (das Zusatzbild bei flow > 0 entfällt sonst). */
  function pickWord(ctx, lv) {
    // Stufe 1: nur lauttreue Wörter ohne Lautpakete (tier 1) – auch bei Knobel-Aufgaben.
    // Stufe 6: zuerst Lautpakete (tier 2), ab der 4. Aufgabe auch Häufungen/Umlaute (3); bei flow < 0 nur 2.
    const minTier = lv === 6 ? 2 : 1;
    const maxTier = lv === 6 ? (ctx.flow < 0 || ctx.index < 3 ? 2 : 3) : 1;
    const okGroup = (g) => GROUPS[g].tier >= minTier && GROUPS[g].tier <= maxTier;
    const pool = WORDS.filter((x) => x.groups.some(okGroup));
    const target = ctx.item(pool, (x) => x.w, { avoid: 6 });
    const V = LT.vocab;
    // Ähnliche Wörter der Gruppe als Ablenker; LT.vocab.steer wählt/ordnet sie: höchstens 3 neue Bilder, das Zielbild nie das
    // einzige neue (nicht passende Gruppe → andere Gruppe). Ohne Einführung unverändert zufällig.
    const tryGroup = (gi) => {
      const gpool = GROUPS[gi].w.map((x) => wordObj(x[0])).filter((x) => x !== target);
      return { sibs: V.steer(target, gpool, gpool.length) };
    };
    const gs = U.shuffle(target.groups.filter(okGroup));
    let sel = V.enabled() ? gs.map(tryGroup).find((r) => r.sibs.length && (!V.unmet(target) || r.sibs.some((x) => V.unmet(x)))) : null;
    if (!sel) sel = tryGroup(gs[0]); // Ausnahme: keine Gruppe gibt es her (Ziel dann evtl. das einzige neue)
    const sibs = sel.sibs;
    const opts = [target, ...sibs];
    if (ctx.flow > 0) {
      // Zusatzbild: aus keiner Gruppe des Zielworts (keine Bedeutungs-Überschneidung), gleiche Stufe
      const extras = WORDS.filter((x) => !opts.includes(x) && x.e !== target.e && x.groups.some(okGroup)
        && !x.groups.some((g) => target.groups.includes(g)));
      const extra = V.steer(target, extras, 1, { fixed: sibs, solution: !sibs.some((x) => V.unmet(x)) })[0];
      if (extra) opts.push(extra);
    }
    return { target, sibs, opts };
  }

  async function wordTask(ctx, lv, pre) {
    const { target, sibs, opts } = pre;
    const letters = el('div.les-word', { 'aria-label': 'Lesewort' }, ...Array.from(target.w).map((ch) => el('span.les-ch', ch)));
    const card = readCard(ctx, letters, () => target.w, 'les-wordcard');
    ctx.stage.appendChild(card);
    const chars = Array.from(letters.children);
    letters.addEventListener('click', () => sweep(ctx, chars, 300));
    /** Leselineal Laut für Laut: Buchstabengruppen (M – au – s) leuchten gemeinsam. */
    async function soundSweep(ms) {
      for (const [a, b] of graphemes(target.w)) {
        if (!ctx.active) return;
        const g = chars.slice(a, b);
        g.forEach((c) => c.classList.add('les-lit'));
        await ctx.sleep(ms);
        g.forEach((c) => c.classList.remove('les-lit'));
      }
    }
    const modelText = () => `${target.w}. ${modelContrast(target, sibs)} Schau, das passende Bild.`;

    ctx.instruct(vary('w-instr', ['Lies das Wort. Welches Bild passt?', 'Was steht hier? Tippe auf das passende Bild.', 'Lies genau bis zum Ende. Welches Bild passt?']));
    const items = opts.map((x) => ({ content: x.e, correct: x === target, say: x.w, x }));
    let localWrong = 0;
    await ctx.choices(items, {
      size: 'large',
      nameFirst: true,
      sayButton: true,
      hintAfter: 2,
      praise: false,
      correctSay: () => proc(ctx,
        vary('w-ok', ['Richtig gelesen!', 'Genau, das passt!', 'Super, Detektiv!']),
        vary('w-proc', ['Du hast jeden Buchstaben gelesen, nicht nur den ersten. Klasse!', 'Du hast genau bis zum Ende gelesen. So machen das Detektive!'])),
      explain: (item) => {
        const a = item.x.w;
        if (a[0] !== target.w[0]) {
          // Lautpaket am Anfang (Schuh, Eis, Ei): NICHT „Eis fängt mit E an“ – der Laut ist ein anderer
          // … und wenn „Mama fängt mit M an.“ nicht ganz aufgenommen ist (sonst Wort für Wort)
          const starts = `${a} fängt mit ${a[0].toUpperCase()} an.`;
          if (/^(sch|ch|ei|ai|au|eu|äu|ie)/i.test(a) || !recorded(starts)) return `${picName(a)} Der Anfang ist anders. Schau auf den ersten Buchstaben.`;
          return `${picName(a)} ${starts} Schau auf den ersten Buchstaben.`;
        }
        return `${picName(a)} Der Anfang stimmt. Lies weiter bis zum Ende!`;
      },
      // Bei 3–4 Bildern bleibt nach dem 2. Fehler nur noch (fast) das richtige Bild übrig.
      // Darum macht Flo hier die Strategie vor (Laut für Laut bis zum Ende + Vergleich mit dem
      // ähnlichen Wort) und zeigt das Bild – statt eines Denkanstoßes, der nichts mehr nützt.
      hintSay: () => (localWrong >= 2 ? '' : 'Die Lupe hilft dir. Lies jeden Buchstaben, ganz langsam.'),
      modelSay: () => modelText(),
      onWrong: async (item, tile) => {
        const n = ++localWrong; // eigene Zählung (Vorlesen zählt in ctx.wrongCount mit)
        if (n === 1) await sweep(ctx, chars, 380);
        else if (n === 2) {
          await ctx.say('Pass auf, ich lese Laut für Laut, ganz bis zum Ende.');
          if (!ctx.active) return;
          await soundSweep(650);
          if (!ctx.active) return;
          await ctx.say(modelText());
        }
      },
    });
    if (!ctx.active) return;
    letters.classList.add('les-done');
    await ctx.sleep(400);
  }

  /* ======================================================================
     Stufe 2 + 3a + 3b: Satz lesen → Bild wählen
     opts: {target, others, scene(item), sentence(item), key, explain(item)}
     ====================================================================== */
  async function sentenceToPicture(ctx, cfg) {
    const { target, others } = cfg;
    const tb = textNode(ctx, target.t, 'les-sent');
    const card = readCard(ctx, tb, () => target.t);
    ctx.stage.appendChild(card);
    const kw = keyWords(splitWords(target.t), others.map((o) => splitWords(o.t)));

    ctx.instruct(cfg.instr || vary('s-instr', ['Lies den Satz. Welches Bild passt?', 'Lies genau bis zum Punkt. Welches Bild passt?', 'Was steht da? Tippe auf das passende Bild.']));
    const items = [target, ...others].map((o) => ({ content: cfg.scene(o), correct: o === target, aria: 'Bild', className: 'les-pictile', o }));
    const ha = items.length <= 3 ? 1 : 2;
    let localWrong = 0;
    await ctx.choices(items, {
      size: 'large',
      className: 'les-pics',
      hintAfter: ha,
      praise: false,
      correctSay: () => proc(ctx,
        vary('s-ok', ['Richtig gelesen!', 'Genau, das passt!', 'Super, Detektiv!']),
        cfg.procSay || vary('s-proc', ['Du hast Wort für Wort gelesen, bis zum Punkt. Klasse!', 'Toll, du hast auch die kleinen Wörter genau gelesen!'])),
      explain: (item) => cfg.explain(item.o),
      hintSay: 'Schau auf die leuchtenden Wörter. Die sind wichtig!',
      modelSay: () => `${keyPhrase(kw)} Darum passt dieses Bild.`,
      onWrong: async (item, tile) => {
        const n = ++localWrong; // eigene Zählung (Vorlesen zählt in ctx.wrongCount mit)
        if (n === 1 && ha > 1) await sweep(ctx, tb._words);
        if (n === ha) glowWords(tb, kw);
        if (n === ha + 1) {
          // Vormachen: Flo liest Wort für Wort bis zum Punkt; danach nennt modelSay die wichtigen Wörter
          await ctx.say('Schau, ich lese Wort für Wort, bis zum Punkt.');
          if (!ctx.active) return;
          await readAloud(ctx, card, target.t);
        }
      },
    });
    if (!ctx.active) return;
    glowWords(tb, kw);
    await ctx.sleep(500);
  }

  /** Erklärung für Satz-Bild: Wo steckt der Unterschied? (ohne Lösung)
      Richtet sich nach der ROLLE des anderen Worts (wer / Tunwort / Rest), nicht nach der Position. */
  function diffExplain(target, wrong) {
    if (wrong.si !== target.si) return 'Dieses Bild passt gar nicht. Lies Wort für Wort, was da steht.';
    const set = SETS[target.si];
    const d = diffIdx(target.words, wrong.words);
    if (d[0] < set.who) return 'Der Anfang ist anders. Schau genau, wer im Satz etwas macht.';
    if (d[0] === set.v) return `Der Anfang stimmt. Aber: ${set.q} Lies das nächste Wort ganz genau.`;
    return 'Der Anfang stimmt. Aber lies weiter, bis zum Punkt!';
  }

  async function sentTask(ctx) {
    const target = ctx.item(SENT_TARGETS, (s) => s.t, { avoid: 8 });
    const others = SENTS.filter((s) => s.si === target.si && s !== target);
    if (ctx.flow > 0) {
      const extra = U.pick(SENTS.filter((s) => s.si !== target.si));
      if (extra) others.push(extra);
    }
    await sentenceToPicture(ctx, {
      target, others,
      scene: (o) => emojiScene(o.scene),
      explain: (o) => diffExplain(target, o),
    });
  }

  async function prepTask(ctx) {
    const target = ctx.item(PREPS, (p) => p.k, { avoid: 6 });
    const others = PREPS.filter((p) => p.a === target.a && p.place === target.place && p !== target);
    if (ctx.flow > 0) {
      const extra = U.pick(PREPS.filter((p) => p.a !== target.a && p.place === target.place && p.prep === target.prep));
      if (extra) others.push(extra);
    }
    await sentenceToPicture(ctx, {
      target, others,
      scene: prepScene,
      procSay: 'Super, du hast auch das kleine Wort genau gelesen!',
      explain: (o) => (o.a !== target.a
        ? 'Der Ort stimmt. Aber welches Tier ist es? Lies den Anfang genau.'
        : `${target.a.art} ${target.a.n} stimmt. Aber wo sitzt ${target.a.art === 'Der' ? 'er' : 'sie'}? Lies das kleine Wort genau.`),
    });
  }

  async function countTask(ctx) {
    const lo = ctx.flow < 0 ? 2 : 3;
    const hi = ctx.flow < 0 ? 5 : 9;
    const pool = COUNTS.filter((c) => c.n >= lo && c.n <= hi);
    const target = ctx.item(pool, (c) => c.k, { avoid: 6 });
    const ns = U.shuffle([target.n - 1, target.n + 1, target.n + 2, target.n - 2].filter((n) => n >= 2 && n <= 9));
    const others = ns.slice(0, 2).map((n) => COUNTS.find((c) => c.th === target.th && c.n === n));
    if (ctx.flow > 0) {
      const extra = U.pick(COUNTS.filter((c) => c.n === target.n && c.th !== target.th));
      if (extra) others.push(extra);
    }
    await sentenceToPicture(ctx, {
      target, others,
      scene: countScene,
      procSay: 'Toll, du hast das Zahlwort gelesen und genau gezählt!',
      explain: (o) => (o.th !== target.th
        ? 'Die Zahl stimmt. Aber was ist auf dem Bild? Lies weiter.'
        : `Auf diesem Bild sind ${U.numberWord(o.n)} ${o.th.pl}. Lies das Zahlwort am Anfang genau.`),
    });
  }

  /* ======================================================================
     Stufe 3c: Lese-Mal-Auftrag (eigene Bedienung: Stift wählen, Bild antippen)
     ====================================================================== */
  async function paintTask(ctx) {
    const first = ctx.item(PAINTS, (p) => p.k, { avoid: 6 });
    const parts = [first];
    if (ctx.flow > 0) {
      const second = U.pick(PAINTS.filter((p) => p.s !== first.s && p.c !== first.c));
      parts.push(second);
    }
    const text = parts.length === 1
      ? `Male ${first.s.acc} ${first.c.w}.`
      : `Male ${first.s.acc} ${first.c.w} und ${parts[1].s.acc} ${parts[1].c.w}.`;
    const nShapes = parts.length === 1 ? (ctx.flow < 0 ? 3 : 4) : 4;
    const shapeList = U.shuffle([...parts.map((p) => p.s), ...U.sample(SHAPES.filter((s) => !parts.some((p) => p.s === s)), nShapes - parts.length)]);

    ctx.stage.classList.add('les-paintstage');
    const tb = textNode(ctx, text, 'les-sent');
    const card = readCard(ctx, tb, () => text);
    ctx.stage.appendChild(card);

    const shapeBtns = shapeList.map((s) => {
      const b = el('button.les-shape', { type: 'button', 'aria-label': s.n, html: shapeSVG(s.id) });
      b._s = s;
      return b;
    });
    const crayons = COLORS.map((c) => {
      const b = el('button.les-crayon', { type: 'button', 'aria-label': 'Farbe ' + c.w, style: { '--c': c.c } }, el('span.les-tip'), el('span.les-cname', c.w));
      b._c = c;
      return b;
    });
    ctx.stage.appendChild(el('div.les-shapes', ...shapeBtns));
    ctx.stage.appendChild(el('div.les-crayons', ...crayons));

    const kw = [];
    parts.forEach((p) => { kw.push(clean(p.s.acc.split(' ')[1]), p.c.w); });
    let sel = null;
    let busy = false;
    let localWrong = 0; // eigene Zählung: Vorlesen (🔊) zählt in ctx.wrongCount/helpStep mit
    const done = new Set();
    let resolveTask;
    const finished = new Promise((r) => { resolveTask = r; });

    const fill = (b, color) => { b.querySelectorAll('.les-fill').forEach((f) => f.setAttribute('fill', color || '#fff')); };
    shapeBtns.forEach((b) => fill(b, null));

    /** Nächster richtiger Schritt (Testmodus und Vormachen): erst die Farbe, dann das Bild. */
    function markNext() {
      crayons.forEach((x) => ctx.markTest(x, false));
      shapeBtns.forEach((x) => ctx.markTest(x, false));
      if (busy) return;
      const next = parts.find((p) => !shapeBtns.some((x) => x._s === p.s && done.has(x)));
      if (!next) return;
      if (sel !== next.c) ctx.markTest(crayons.find((x) => x._c === next.c));
      else ctx.markTest(shapeBtns.find((x) => x._s === next.s && !done.has(x)));
    }

    function choose(c) {
      if (busy) return;
      sel = c;
      LT.sfx.play('click');
      crayons.forEach((x) => x.classList.toggle('les-sel', x._c === c));
      markNext();
    }

    async function paint(b) {
      if (busy || !ctx.active || done.has(b)) return;
      if (!sel) {
        LT.ui.animate(crayons[0].parentNode, 'shake');
        await ctx.say('Nimm zuerst eine Farbe.');
        return;
      }
      busy = true;
      markNext();
      fill(b, sel.c);
      const part = parts.find((p) => p.s === b._s && !done.has(b));
      if (part && part.c === sel) {
        done.add(b);
        b.classList.add('les-ok');
        crayons.forEach((x) => ctx.unhint(x));
        shapeBtns.forEach((x) => ctx.unhint(x));
        if (done.size === parts.length) {
          await ctx.correct(b, {
            say: proc(ctx, vary('p-ok', ['Super gemalt!', 'Genau so steht es da!', 'Toll, Auftrag erledigt!']),
              'Du hast den Auftrag ganz genau gelesen, wie ein echter Detektiv!'),
          });
          resolveTask();
          return;
        }
        LT.sfx.play('pop');
        LT.ui.animate(b, 'joy');
        await ctx.say('Genau! Lies weiter, da steht noch mehr.');
        busy = false;
        markNext();
        return;
      }
      // Fehler: erklären, was nicht passt (ohne die Lösung zu sagen)
      const nom = b._s.acc.replace(/^den /, 'der ');
      const say = !part
        ? `Das ist ${nom}. Lies noch einmal: Was sollst du malen?`
        : `${U.cap(nom)} ist richtig. Aber welche Farbe? ${parts.length > 1 ? 'Lies genau, was dahinter steht.' : 'Lies das letzte Wort genau.'}`;
      await ctx.wrong(b, { keep: true, say });
      if (!ctx.active) return;
      await ctx.sleep(300);
      fill(b, null);
      const step = ++localWrong; // 1 → Leselineal, 2 → Wörter leuchten, 3+ → vormachen
      if (step === 1) await sweep(ctx, tb._words);
      else if (step === 2) {
        glowWords(tb, kw);
        await ctx.say('Schau auf die leuchtenden Wörter: Was sollst du malen, und mit welcher Farbe?');
      } else if (step >= 3) {
        ctx.modelShown = true;
        glowWords(tb, kw);
        await readAloud(ctx, card, text);
        const next = parts.find((p) => !shapeBtns.some((x) => x._s === p.s && done.has(x)));
        if (next) {
          crayons.forEach((x) => { if (x._c === next.c) ctx.hint(x); });
          shapeBtns.forEach((x) => { if (x._s === next.s) ctx.hint(x); });
          await ctx.say('Schau, nimm diese Farbe und male das leuchtende Bild an.');
        }
      }
      busy = false;
      markNext();
    }

    crayons.forEach((c) => c.addEventListener('click', () => choose(c._c)));
    shapeBtns.forEach((b) => b.addEventListener('click', () => paint(b)));

    ctx.testSolve(async () => {
      for (const p of parts) {
        const b = shapeBtns.find((x) => x._s === p.s);
        if (done.has(b)) continue;
        busy = false;
        choose(p.c);
        await paint(b);
      }
    });

    ctx.instruct(introduced.has('paint-instr')
      ? 'Lies den Malauftrag und male!'
      : 'Lies den Malauftrag. Tippe zuerst auf eine Farbe und dann auf das Bild.');
    introduced.add('paint-instr');
    markNext();
    await finished;
    if (!ctx.active) return;
    await ctx.sleep(400);
  }

  /* ======================================================================
     Stufe 4: Mini-Geschichte + zwei Fragen
     ====================================================================== */
  async function storyTask(ctx) {
    const story = ctx.item(STORIES, (s) => s.k, { avoid: 5 });
    ctx.stage.classList.add('les-storystage');
    const lines = story.s.map((t) => {
      const tb = textNode(ctx, t, 'les-line');
      return tb;
    });
    const textBox = el('div.les-story', ...lines);
    const card = readCard(ctx, textBox, () => story.s.join(' '), 'les-storycard');
    ctx.stage.appendChild(card);
    const qBox = el('div.les-q');
    ctx.stage.appendChild(qBox);

    if (!introduced.has('story-instr')) {
      introduced.add('story-instr');
      await ctx.say('Lies die Geschichte ganz in Ruhe. Tippe auf den Haken, wenn du fertig bist.');
    } else {
      await ctx.say(vary('st-instr', ['Lies die Geschichte. Dann tippe auf den Haken.', 'Eine neue Geschichte! Lies sie ganz in Ruhe.']));
    }
    if (!ctx.active) return;
    ctx.setInstruction('Lies die Geschichte. Dann tippe auf den Haken.');
    // „Fertig gelesen“-Knopf – das Kind bestimmt das Lesetempo selbst
    await new Promise((res) => {
      const b = LT.ui.button('Fertig gelesen', () => { LT.sfx.play('click'); b.remove(); res(); }, { icon: '✅', cls: 'btn-primary les-ready' });
      ctx.markTest(b);
      qBox.appendChild(b);
    });
    if (!ctx.active) return;

    for (let qi = 0; qi < story.q.length; qi++) {
      const q = story.q[qi];
      U.clear(qBox);
      lines.forEach((l) => l.classList.remove('les-answerline'));
      qBox.appendChild(el('div.les-qtext', el('span.les-qnum', String(qi + 1)), q.q));
      const answers = q.a.slice();
      if (ctx.flow > 0 && q.x) answers.push(q.x);
      const isPic = !!answers[0].e;
      const items = answers.map((a) => (isPic
        ? { content: a.e, correct: !!a.ok, say: a.say, a }
        : { content: a.t, text: true, correct: !!a.ok, a, className: 'les-wordans', aria: 'Antwort' }));
      const box = el('div.choices.les-answers');
      qBox.appendChild(box);
      ctx.instruct(q.q);
      const ha = items.length <= 3 ? 1 : 2;
      let localWrong = 0;
      await ctx.choices(items, {
        container: box,
        size: isPic ? undefined : 'wide',
        sayButton: isPic,
        hintAfter: ha,
        praise: false,
        correctSay: () => (qi === story.q.length - 1
          ? proc(ctx, vary('st-ok2', ['Richtig! Du bist ein echter Lesedetektiv!', 'Super, beide Fragen geschafft!']),
            'Du hast in der Geschichte nachgeschaut. Genau so machen das Detektive!')
          : vary('st-ok1', ['Richtig!', 'Genau!', 'Stimmt!'])),
        explain: (item) => item.a.why || 'Lies noch einmal in der Geschichte nach.',
        hintSay: `Die Antwort steht im ${ORD[q.s]} Satz. Ich lasse ihn leuchten.`,
        modelSay: `Ich schaue in der Geschichte nach. Im ${ORD[q.s]} Satz steht die Antwort. Darum passt diese hier.`,
        onWrong: async (item, tile) => {
        const n = ++localWrong; // eigene Zählung (Vorlesen zählt in ctx.wrongCount mit)
          if (n === ha) lines[q.s].classList.add('les-answerline');
          if (n > ha) {
            lines[q.s].classList.add('les-answerline');
            await readAloud(ctx, lines[q.s], story.s[q.s]);
          }
        },
      });
      if (!ctx.active) return;
      await ctx.sleep(300);
    }
  }

  /* ======================================================================
     Stufe 5: Unsinn-Alarm
     ====================================================================== */
  async function yesNoTask(ctx) {
    const all = [...NONSENSE.map((x) => Object.assign({ bad: true }, x)), ...SENSE.map((x) => Object.assign({ bad: false }, x))];
    const target = ctx.item(all, (x) => x.t, { avoid: 8 });
    const tb = textNode(ctx, target.t, 'les-sent');
    const card = readCard(ctx, tb, () => target.t);
    ctx.stage.appendChild(card);
    ctx.instruct(introduced.has('yn-instr')
      ? vary('yn', ['Lies den Satz. Stimmt das?', 'Kann das stimmen? Lies genau.'])
      : 'Lies den Satz. Kann das stimmen, oder ist es Unsinn?');
    introduced.add('yn-instr');
    const items = [
      { content: el('span.les-yn', U.emoji('👍'), el('span', 'Stimmt')), correct: !target.bad, aria: 'Stimmt', className: 'les-yntile les-yes', v: 'yes' },
      { content: el('span.les-yn', U.emoji('🤪'), el('span', 'Unsinn')), correct: target.bad, aria: 'Unsinn', className: 'les-yntile les-no', v: 'no' },
    ];
    let localWrong = 0;
    await ctx.choices(items, {
      size: 'wide',
      shuffle: false,
      hintAfter: 2,
      praise: false,
      correctSay: () => {
        const base = target.bad
          ? proc(ctx, vary('yn-bad', ['Genau, das ist Unsinn!', 'Richtig, das kann nicht stimmen!']), 'Du hast dir den Satz im Kopf vorgestellt. Super, das ist Unsinn!')
          : proc(ctx, vary('yn-ok', ['Genau, das stimmt!', 'Richtig, das kann stimmen!']), 'Du hast genau gelesen und nachgedacht. Das stimmt!');
        return target.bad ? `${base} ${target.fix}` : base;
      },
      explain: (item) => (item.v === 'yes'
        ? 'Hmm. Stell dir den Satz wie ein Bild im Kopf vor. Lies jedes Wort genau. Geht das wirklich?'
        : 'Schau noch einmal genau. Stell dir den Satz im Kopf vor. Ist daran wirklich etwas komisch?'),
      onWrong: async () => {
        if (target.bad && target.key) glowWords(tb, [target.key]);
        else await sweep(ctx, tb._words);
      },
    });
    if (!ctx.active) return;
    await ctx.sleep(400);
  }

  async function oddTask(ctx) {
    const target = ctx.item(NONSENSE, (x) => x.t, { avoid: 6 });
    const n = ctx.flow > 0 ? 3 : 2;
    const goods = U.sample(SENSE, n);
    ctx.stage.classList.add('les-oddstage');
    ctx.stage.appendChild(el('div.prompt-box.les-card.les-oddhead', el('span.les-lupe', { 'aria-hidden': 'true' }, '🔍'), el('span.les-oddtitle', 'Welcher Satz ist Unsinn?')));
    ctx.instruct(introduced.has('odd-instr')
      ? 'Welcher Satz ist Unsinn?'
      : 'Hier stehen mehrere Sätze. Einer davon ist Unsinn. Lies alle und finde ihn!');
    introduced.add('odd-instr');
    const items = [target, ...goods].map((s) => {
      const tb = textNode(ctx, s.t, 'les-opttext', false);
      return { content: tb, correct: s === target, aria: 'Satz', className: 'les-senttile', s, tb };
    });
    const ha = items.length <= 3 ? 1 : 2;
    let tItem = items[0];
    let localWrong = 0;
    await ctx.choices(items, {
      columns: 1,
      className: 'les-oddlist',
      hintAfter: ha,
      praise: false,
      correctSay: () => (ctx.modelShown ? 'Genau, das ist der Unsinn-Satz.' : proc(ctx,
        `${vary('odd-ok', ['Genau, das ist Unsinn!', 'Richtig gefunden!'])} ${target.fix}`,
        `Du hast alle Sätze genau gelesen. Super! ${target.fix}`)),
      explain: (item) => 'Dieser Satz kann stimmen. Stell dir jeden Satz wie ein Bild vor. Welcher ist komisch?',
      hintSay: 'Lies die Sätze noch einmal ganz langsam. Ein Satz ist schon weg.',
      modelSay: () => `Ich stelle mir jeden Satz wie ein Bild im Kopf vor. ${target.t} Das geht nicht! ${target.fix}`,
      onWrong: async (item, tile) => {
        const n = ++localWrong; // eigene Zählung (Vorlesen zählt in ctx.wrongCount mit)
        if (n > ha && target.key) glowWords(tItem.tb, [target.key]);
      },
    });
    if (!ctx.active) return;
    if (target.key) glowWords(tItem.tb, [target.key]);
    await ctx.sleep(400);
  }

  /* ======================================================================
     Registrierung
     ====================================================================== */
  LT.registerGame({
    id: 'lesedetektiv',
    area: 'deutsch1',
    title: 'Lesedetektiv',
    icon: '🕵️',
    levels: 6,
    rounds: 5,
    type: 'tasks',
    intro: 'Hallo, Lesedetektiv! Wir lesen ganz genau, wie Detektive mit der Lupe.',
    parent: {
      skill: 'Leseverständnis: Wörter, Sätze und kleine Texte verstehen (Klasse 1)',
      goal: 'Ihr Kind liest selbstständig und zeigt, dass es das Gelesene verstanden hat: Wort und Bild, Satz und Bild, kleine Geschichten mit Fragen und Unsinn-Sätze. Die Bilder unterscheiden sich immer nur in einem entscheidenden Wort, so lohnt sich genaues Lesen bis zum Punkt statt Raten nach dem ersten Wort. Texte werden bewusst nicht vorgelesen; der Lautsprecher-Knopf an der Lesekarte liest vor, zählt aber als Hilfe. Nach Fehlern zeigt Flo, wo der Unterschied steckt, und lässt die wichtigen Wörter leuchten.',
      levels: [
        'Wort und Bild mit sehr ähnlichen, lauttreuen Wörtern ohne Lautpakete (Hose/Rose/Dose, Hund/Mund/Mond)',
        'Satz und Bild: die Bilder unterscheiden sich in einem einzigen Wort',
        'Kleine wichtige Wörter (auf, unter, neben, in), Zahlwörter bis neun und Mal-Aufträge („Male den Stern gelb.“)',
        'Mini-Geschichte mit drei Sätzen lesen und zwei Fragen beantworten',
        'Unsinn-Alarm: „Stimmt das?“ und „Welcher Satz ist Unsinn?“',
        'Wort-Detektiv mit Lautpaketen: ähnliche Wörter mit ei, au, sch, ch, ie (Maus/Haus/Mais, Biene/Birne, Schaf/Schal)',
      ],
      tip: 'Schreiben Sie Ihrem Kind kleine Lese-Aufträge auf Zettel („Hol einen Löffel.“, „Klopf dreimal an die Tür.“) oder lustige Unsinn-Sätze („Die Katze kann bellen.“). Fragen Sie nach dem Lesen: „Was hast du gelesen? Wer kommt vor?“ Nicht vorlesen, sondern auf ein Wort zeigen: „Lies hier noch einmal genau.“',
    },

    /** Lesewörter der Wort-Stufen (1 und 6) für Tests/Messungen: ['Hose', …] */
    wordsFor(level) {
      const lv = Number(level);
      if (lv !== 1 && lv !== 6) return [];
      return WORDS.filter((x) => x.groups.some((g) => (lv === 1 ? GROUPS[g].tier === 1 : GROUPS[g].tier >= 2))).map((x) => x.w);
    },

    /** Alle Sätze, die aus den Listen entstehen (Bildnamen, Anfangsbuchstaben, Vergleiche,
        wichtige Wörter, Vorlese-Texte, Erklärungen) – für die Aufnahmeliste
        (tools/collect-speech.js) und den voice-Test. Feste Sätze stehen im Code. */
    speechTexts() {
      const out = [];
      const add = (t) => { if (t && !out.includes(t)) out.push(t); };
      // Stufe 1 + 6: Wort → Bild
      WORDS.forEach((x) => {
        add(x.w);
        add(`Das Bild heißt ${x.w}.`);
        const inf = LT.vocab && LT.vocab.info(x);
        if (inf) add(LT.vocab.sentence(inf)); // Wort-Einführung
        if (!/^(sch|ch|ei|ai|au|eu|äu|ie)/i.test(x.w)) add(`${x.w} fängt mit ${x.w[0].toUpperCase()} an.`);
      });
      GROUPS.forEach((g) => g.w.forEach(([t]) => g.w.forEach(([o]) => { if (o !== t) add(wordContrast(wordObj(t), wordObj(o))); })));
      // Stufe 2 + 3: Satz → Bild (Vorlesen, wichtige Wörter mit und ohne Zusatzbild, Erklärungen)
      const kwSay = (target, others) => add(keyPhrase(keyWords(splitWords(target), others.map(splitWords))));
      SENTS.forEach((x) => add(x.t));
      SENT_TARGETS.forEach((x) => {
        const sib = SENTS.filter((o) => o.si === x.si && o !== x).map((o) => o.t);
        kwSay(x.t, sib);
        const ext = SENTS.find((o) => o.si !== x.si);
        if (ext) kwSay(x.t, [...sib, ext.t]);
      });
      SETS.forEach((set) => add(`Aber: ${set.q}`));
      PREPS.forEach((x) => {
        add(x.t);
        const sib = PREPS.filter((o) => o.a === x.a && o.place === x.place && o !== x).map((o) => o.t);
        kwSay(x.t, sib);
        const ext = PREPS.find((o) => o.a !== x.a && o.place === x.place && o.prep === x.prep);
        if (ext) kwSay(x.t, [...sib, ext.t]);
      });
      ANIMALS.forEach((a) => { add(`${a.art} ${a.n} stimmt.`); add(`Aber wo sitzt ${a.art === 'Der' ? 'er' : 'sie'}?`); });
      COUNTS.forEach((x) => {
        add(x.t);
        add(`Auf diesem Bild sind ${U.numberWord(x.n)} ${x.th.pl}.`);
        const sib = COUNTS.filter((o) => o.th === x.th && Math.abs(o.n - x.n) <= 2 && o !== x).map((o) => o.t);
        if (sib.length) kwSay(x.t, sib);
        kwSay(x.t, [...sib.slice(0, 1), COUNTS.find((o) => o.n === x.n && o.th !== x.th).t]);
      });
      // Stufe 3c: Mal-Aufträge (Vorlesen) und Erklärungen
      PAINTS.forEach((a) => {
        add(`Male ${a.s.acc} ${a.c.w}.`);
        PAINTS.forEach((b) => { if (b.s !== a.s && b.c !== a.c) add(`Male ${a.s.acc} ${a.c.w} und ${b.s.acc} ${b.c.w}.`); });
      });
      SHAPES.forEach((x) => {
        const nom = x.acc.replace(/^den /, 'der ');
        add(`Das ist ${nom}.`);
        add(`${U.cap(nom)} ist richtig.`);
      });
      // Stufe 1 + 6: Vormachen („Reis. Bei Eis ist der Anfang anders. Schau, das passende Bild.“)
      // und Bildname ohne „Das Bild heißt …“ – das Wort als eigener Satz mit Punkt
      WORDS.forEach((x) => add(`${x.w}.`));
      ['Schau, das passende Bild.', 'Lies jeden Buchstaben bis zum Ende.', 'Der Anfang ist anders.',
        'Der Anfang ist anders. Schau auf den ersten Buchstaben.', 'Schau auf den ersten Buchstaben.',
        'Der Anfang stimmt. Lies weiter bis zum Ende!'].forEach(add);
      // Stufe 2 + 3: feste Teile der Erklärungen (diffExplain, prepTask, countTask, paintTask)
      ['Dieses Bild passt gar nicht. Lies Wort für Wort, was da steht.',
        'Der Anfang ist anders. Schau genau, wer im Satz etwas macht.',
        'Lies das nächste Wort ganz genau.', 'Der Anfang stimmt. Aber lies weiter, bis zum Punkt!',
        'Der Ort stimmt. Aber welches Tier ist es? Lies den Anfang genau.', 'Lies das kleine Wort genau.',
        'Die Zahl stimmt. Aber was ist auf dem Bild? Lies weiter.', 'Lies das Zahlwort am Anfang genau.',
        'Lies noch einmal: Was sollst du malen?', 'Aber welche Farbe?', 'Lies genau, was dahinter steht.',
        'Lies das letzte Wort genau.'].forEach(add);
      // Stufe 4: Geschichten (Vorlesen), Fragen, Erklärungen, Hilfe mit Satznummer
      add('Lies noch einmal in der Geschichte nach.');
      STORIES.forEach((st) => {
        st.s.forEach(add);
        st.q.forEach((q) => {
          add(q.q);
          [...q.a, q.x].forEach((a) => a && add(a.why));
          add(`Die Antwort steht im ${ORD[q.s]} Satz. Ich lasse ihn leuchten.`);
          add(`Ich schaue in der Geschichte nach. Im ${ORD[q.s]} Satz steht die Antwort. Darum passt diese hier.`);
        });
      });
      return out;
    },

    async task(ctx) {
      const lv = lvOf(ctx);
      if (ctx.index === 0) { introduced = new Set(); l3off = U.randInt(0, 2); }
      ctx.stage.classList.add('les-stage');
      // Wort-Einführung als Allererstes (kein await davor): Bildnamen der Auswahl in gemischter Reihenfolge,
      // BEVOR das Lesewort erscheint. Das Lesewort selbst wird nie vorgelesen (Lesen ist die Aufgabe).
      let pre = null;
      if (lv === 1 || lv === 6) {
        pre = pickWord(ctx, lv);
        await LT.vocab.introduce(ctx, LT.vocab.order(pre.opts, pre.target));
        if (!ctx.active) return;
      }
      await levelIntro(ctx, lv);
      if (!ctx.active) return;
      if (pre) return wordTask(ctx, lv, pre);
      if (lv === 2) return sentTask(ctx);
      if (lv === 3) {
        // Mal-Aufträge nur, wenn Stufe 3 die eigentliche Stufe ist (nicht als Knobel-Aufgabe)
        const kinds = ctx.level === 3 ? ['prep', 'count', 'paint'] : ['prep', 'count'];
        const kind = kinds[(ctx.index + l3off) % kinds.length];
        if (kind === 'prep') return prepTask(ctx);
        if (kind === 'count') return countTask(ctx);
        return paintTask(ctx);
      }
      if (lv === 4) return storyTask(ctx);
      const odd = ctx.flow > 0 || ctx.index % 3 === 2;
      return odd ? oddTask(ctx) : yesNoTask(ctx);
    },
  });
})();
