/* ==========================================================================
   Spiel „ABC-Entdecker“ (buchstaben) – Buchstabenkenntnis mit Anlauttabelle

   Didaktik:
   - Buchstabe und Laut werden immer über ein festes Bildwort verknüpft
     („M wie Maus“) – genau so arbeiten Anlauttabellen in der Grundschule.
   - Die komplette Anlauttabelle ist jederzeit über den ABC-Knopf erreichbar:
     freies Erkunden (Antippen → „M wie Maus“) und „Alle anhören“.
   - Progression (konkret → symbolisch):
       1  häufige, gut unterscheidbare Großbuchstaben (M, A, L, O …), 3 Optionen
       2  alle Großbuchstaben, 4 Optionen, darunter ein ähnlich aussehender
       3  Groß- und Kleinbuchstaben einander zuordnen (M ↔ m). In Vorschule und
          Klasse 1 sieht das Kind nur Großbuchstaben (LT.schrift.nurGross): statt
          dessen den gehörten Buchstaben unter lauter ähnlich aussehenden finden
          (ohne sichtbare Vorlage)
       4  Anlaut hören: „Mit welchem Buchstaben fängt Mond an?“
          (Hilfe: Vergleich mit dem Bildwort der Anlauttabelle)
       5  der eigene Name (Lücke füllen) – abwechselnd mit leicht
          verwechselbaren Buchstaben (M/W, E/F, I/J … bzw. b/d/p/q) inkl. Formtipps
       6  (angehängt) Silben bauen – echtes Lautieren: zwei Buchstabenkarten
          (M + A); Antippen spielt den gedehnten LAUT („Mmmm.“, „Aaaa.“), nicht den
          Buchstabennamen. Flo schiebt die Karten zusammen und dehnt die Silbe
          („Mmmaaa.“); das Kind wählt die gehörte Silbe unter drei gesprochenen
          („Ma“, „Mo“, „La“ – eine unterscheidet sich im Selbstlaut, eine im
          Mitlaut). Knobel-Aufgabe (ab der 3. Aufgabe bei flow > 0): Flo spielt gar nichts
          vorab, nicht einmal die Einzellaute – das Kind liest die zusammengerückten Karten
          selbst (Karten bleiben antippbar: Laut auf Antippen); die Auflösung folgt nach der Wahl. Nur Dauerlaute
          M L S N und die Selbstlaute A O I E U (Pakete MAOL, SIEU, RNTH);
          T und H (Stopp-/Hauchlaut) lassen sich nicht dehnen und fehlen hier.
          R fehlt vorerst: ein sauberes, gedehntes „rrr“ ließ sich mit der Stimme
          nicht erzeugen (die Stimme sagt „Er“/„Rah“). Mit geprüften Aufnahmen
          („Rrrr.“, „Rrraaa.“ …) genügt es, 'R' in BLEND_CONS aufzunehmen.
   - Hilfe-Leiter: 1. Fehler → gewählten Buchstaben benennen („Das ist das B wie
     Banane. Wir suchen …“), 2. → Denkanstoß (Formtipp bzw. Anlauttabelle),
     3. → Lösung zeigen und benennen. Lerninhalte über ctx.item: Buchstabe
     („M“, „b“), Paar („M – m“), Anlautwort („Mond“), Silbe („MA“).
   - Reise-Pakete: ctx.params.letters (z. B. 'MAOL') begrenzt in Stufe 1–4 und 6 Ziel-
     und Ablenker-Buchstaben auf das Paket; zu kleine Pakete werden mit häufigen,
     NICHT verwechselbaren Buchstaben aufgefüllt. Ohne params unverändert.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const S2 = LT.s2;

  /* ---------------- Daten ---------------- */

  /** Stufe 1: häufige Buchstaben; leicht verwechselbare nicht gemeinsam anbieten. */
  const FREQ = ['M', 'A', 'L', 'O', 'I', 'E', 'U', 'S', 'R', 'N', 'T', 'H'];
  const FREQ_AVOID = { M: ['N'], N: ['M', 'H'], H: ['N'], I: ['L', 'T'], L: ['I', 'E'], T: ['I'], E: ['L'] };

  /** Ähnlich aussehende Buchstaben (für etwas knackigere Ablenker ab Stufe 2). */
  const LOOK_UP = {
    A: ['V', 'H'], B: ['P', 'R', 'D'], C: ['G', 'O'], D: ['O', 'B'], E: ['F'], F: ['E', 'P'], G: ['C'], H: ['N'],
    I: ['L', 'T'], J: ['I', 'T'], K: ['X', 'R'], L: ['I', 'J'], M: ['N', 'W'], N: ['M', 'H'], O: ['Q', 'C', 'D'],
    P: ['R', 'B', 'F'], Q: ['O'], R: ['P', 'B', 'K'], S: ['Z'], T: ['I', 'J'], U: ['V', 'O'], V: ['U', 'W', 'Y'],
    W: ['M', 'V'], X: ['Y', 'K'], Y: ['V', 'X'], Z: ['N', 'S'],
  };
  const LOOK_LOW = {
    a: ['o', 'd'], b: ['d', 'p'], c: ['e', 'o'], d: ['b', 'q'], e: ['c', 'o'], f: ['t'], g: ['q', 'p'], h: ['n', 'b'],
    i: ['j', 'l'], j: ['i'], k: ['h'], l: ['i', 't'], m: ['n', 'w'], n: ['u', 'm', 'h'], o: ['a', 'c'], p: ['q', 'b'],
    q: ['p', 'd'], r: ['n'], s: ['z'], t: ['l', 'f'], u: ['n', 'v'], v: ['y', 'w'], w: ['m', 'v'], x: ['k'], y: ['v'], z: ['s'],
  };

  /** Stufe 4: Wörter mit eindeutigem Anlaut (kein Sch/St/Sp/Pf, kein Au/Ei/Eu am Wortanfang).
      C, Q, V, X und Y fehlen bewusst: Ihr Laut ist nicht „typisch“ (V = f, C = k …). */
  const ANLAUT = {
    A: [['🐒', 'Affe'], ['🐜', 'Ameise'], ['🍍', 'Ananas'], ['⚓', 'Anker'], ['🍎', 'Apfel']],
    B: [['🍌', 'Banane'], ['⚽', 'Ball'], ['🐻', 'Bär'], ['🐝', 'Biene'], ['📖', 'Buch'], ['🚌', 'Bus'], ['🌳', 'Baum'], ['🛏️', 'Bett']],
    D: [['🦕', 'Dino'], ['🐬', 'Delfin'], ['🍩', 'Donut'], ['🪁', 'Drachen']],
    E: [['🐘', 'Elefant'], ['🦆', 'Ente'], ['🍓', 'Erdbeere']],
    F: [['🦊', 'Fuchs'], ['🐟', 'Fisch'], ['🐸', 'Frosch'], ['🔥', 'Feuer'], ['🚲', 'Fahrrad']],
    G: [['🦒', 'Giraffe'], ['🥒', 'Gurke'], ['🎁', 'Geschenk'], ['🎸', 'Gitarre'], ['🎻', 'Geige'], ['🔔', 'Glocke']],
    H: [['🐶', 'Hund'], ['🏠', 'Haus'], ['🐰', 'Hase'], ['🎩', 'Hut'], ['🐓', 'Hahn'], ['❤️', 'Herz'], ['👖', 'Hose'], ['🔨', 'Hammer']],
    I: [['🦔', 'Igel'], ['🏝️', 'Insel']],
    J: [['🧥', 'Jacke']],
    K: [['🐱', 'Katze'], ['🐄', 'Kuh'], ['🧀', 'Käse'], ['👑', 'Krone'], ['🍪', 'Keks'], ['🕯️', 'Kerze'], ['🐫', 'Kamel'], ['🐊', 'Krokodil']],
    L: [['🦁', 'Löwe'], ['🦙', 'Lama'], ['🥄', 'Löffel'], ['🍭', 'Lutscher'], ['🎈', 'Luftballon']],
    M: [['🐭', 'Maus'], ['🌙', 'Mond'], ['🥛', 'Milch'], ['🐚', 'Muschel'], ['🌽', 'Mais'], ['🧁', 'Muffin'], ['🧲', 'Magnet']],
    N: [['👃', 'Nase'], ['🦏', 'Nashorn']],
    O: [['👂', 'Ohr'], ['🍊', 'Orange']],
    P: [['🐧', 'Pinguin'], ['🍄', 'Pilz'], ['🐼', 'Panda'], ['🍕', 'Pizza'], ['🖌️', 'Pinsel'], ['🍿', 'Popcorn'], ['🦜', 'Papagei']],
    R: [['🚀', 'Rakete'], ['🌹', 'Rose'], ['💍', 'Ring'], ['🛴', 'Roller'], ['🌈', 'Regenbogen'], ['🤖', 'Roboter'], ['🎒', 'Rucksack'], ['🐛', 'Raupe']],
    S: [['☀️', 'Sonne'], ['🧼', 'Seife'], ['🧦', 'Socke'], ['🥬', 'Salat'], ['🛋️', 'Sofa']],
    T: [['🐯', 'Tiger'], ['🍅', 'Tomate'], ['🧸', 'Teddy'], ['🎂', 'Torte'], ['🚕', 'Taxi'], ['🥁', 'Trommel'], ['🚪', 'Tür'], ['🌷', 'Tulpe']],
    U: [['🛸', 'Ufo'], ['⌚', 'Uhr']],
    W: [['🐳', 'Wal'], ['☁️', 'Wolke'], ['🐺', 'Wolf'], ['🎲', 'Würfel'], ['🌭', 'Würstchen']],
    Z: [['🦓', 'Zebra'], ['🍋', 'Zitrone'], ['🚂', 'Zug'], ['🐐', 'Ziege'], ['🦷', 'Zahn']],
  };
  const ANLAUT_WORDS = [];
  Object.keys(ANLAUT).forEach((L) => ANLAUT[L].forEach(([e, w]) => ANLAUT_WORDS.push({ L, e, w })));
  const ANLAUT_LETTERS = Object.keys(ANLAUT);

  /* ---------------- Wort-Einführung (LT.vocab) ----------------
     Bildwörter (Anlauttabelle, Anlautwörter) stellt Flo einmal vor („Das ist die Maus.“),
     BEVOR sie in einer Aufgabe gefragt werden – ohne Silben und ohne Anlaut (das ist die Aufgabe).
     Artikel: Lexikon, sprache1-Datenbank oder LT.vocab.ART. Je Aufgabe nur ein Bild (die Kacheln sind Buchstaben). */
  /** Wortobjekt für LT.vocab; SVG-Bilder (Qualle, Xylofon, Yo-Yo) ohne Emoji sind nicht einführbar. */
  const vWord = (w, e, a) => ({ w, e, a });
  const entryWord = (entry) => (entry && entry.e ? vWord(entry.w, entry.e, entry.a) : null);
  /** Einführung ganz am Anfang der Aufgabe (vor dem Aufbau der Bühne). */
  const introduce = (ctx, words) => LT.vocab.introduce(ctx, words.filter(Boolean));
  /** Ähnlich klingende Anlaute nicht gemeinsam anbieten (b/p, d/t, g/k, m/n, s/z, e/i, o/u, f/w). */
  const SOUND_AVOID = { B: ['P'], P: ['B'], D: ['T'], T: ['D'], G: ['K'], K: ['G'], M: ['N'], N: ['M'], S: ['Z'], Z: ['S'], E: ['I'], I: ['E'], O: ['U'], U: ['O'], F: ['W'], W: ['F'] };

  /** Stufe 5 (ohne Namen bzw. im Wechsel): leicht verwechselbare Buchstabengruppen. */
  const CONFUSE = [
    { id: 'bdpq', letters: ['b', 'd', 'p', 'q'] },
    { id: 'mwnv', letters: ['M', 'W', 'N', 'V'] },
    { id: 'efhl', letters: ['E', 'F', 'H', 'L'] },
    { id: 'oqcg', letters: ['O', 'Q', 'C', 'G'] },
    { id: 'numh', letters: ['n', 'u', 'm', 'h'] },
    { id: 'prbd', letters: ['P', 'R', 'B', 'D'] },
    { id: 'ijlt', letters: ['i', 'j', 'l', 't'] },
  ];
  /** Dieselben Gruppen für „nur Großbuchstaben“: Kleinbuchstaben-Gruppen fallen weg, dafür I/J/T/L und K/X/Y/Z. */
  const CONFUSE_GROSS = CONFUSE.filter((set) => set.letters.every((ch) => ch === ch.toUpperCase())).concat([
    { id: 'IJTL', letters: ['I', 'J', 'T', 'L'] },
    { id: 'KXYZ', letters: ['K', 'X', 'Y', 'Z'] },
  ]);
  /** Stufe 3 bei „nur Großbuchstaben“: je Buchstabe drei, die ihm ähnlich sehen. */
  const ALIKE = {
    A: ['V', 'H', 'K'], B: ['P', 'R', 'D'], C: ['G', 'O', 'Q'], D: ['O', 'B', 'P'], E: ['F', 'L', 'H'], F: ['E', 'P', 'T'],
    G: ['C', 'O', 'Q'], H: ['N', 'A', 'K'], I: ['L', 'T', 'J'], J: ['I', 'L', 'U'], K: ['X', 'R', 'Y'], L: ['I', 'J', 'T'],
    M: ['N', 'W', 'V'], N: ['M', 'H', 'Z'], O: ['Q', 'C', 'D'], P: ['R', 'B', 'F'], Q: ['O', 'C', 'G'], R: ['P', 'B', 'K'],
    S: ['Z', 'C', 'G'], T: ['I', 'J', 'F'], U: ['V', 'O', 'J'], V: ['U', 'W', 'Y'], W: ['M', 'V', 'N'], X: ['Y', 'K', 'V'],
    Y: ['V', 'X', 'K'], Z: ['N', 'S', 'M'],
  };
  /** Formtipps (werden nach dem 1. Fehler vorgelesen). */
  const SHAPE = {
    b: 'Beim kleinen B kommt erst der Strich und dann der Bauch.',
    d: 'Beim kleinen D kommt erst der Bauch und dann der Strich.',
    p: 'Beim kleinen P geht der Strich nach unten, und der Bauch ist rechts.',
    q: 'Beim kleinen Q geht der Strich nach unten, und der Bauch ist links.',
    M: 'Das M hat oben zwei Spitzen.',
    W: 'Das W hat unten zwei Spitzen.',
    N: 'Das N hat zwei Striche und dazwischen eine schräge Linie.',
    V: 'Das V hat unten nur eine Spitze.',
    E: 'Das E hat drei Arme.',
    F: 'Das F hat zwei Arme: oben und in der Mitte.',
    H: 'Das H sieht aus wie eine Leiter mit einer Sprosse.',
    L: 'Das L hat einen Strich und unten einen Fuß.',
    O: 'Das O ist rund und ganz geschlossen.',
    Q: 'Das Q ist ein Kreis mit einem kleinen Strich unten.',
    C: 'Das C ist ein Kreis, der rechts offen ist.',
    G: 'Das G sieht aus wie ein C mit einem kleinen Strich.',
    n: 'Das kleine N hat oben nur einen Bogen.',
    u: 'Das kleine U hat unten einen Bogen.',
    m: 'Das kleine M hat zwei Bögen.',
    h: 'Das kleine H hat einen langen Strich und daneben einen Bogen.',
    P: 'Das P hat oben einen Bauch.',
    R: 'Das R hat oben einen Bauch und unten ein Bein.',
    B: 'Das B hat zwei Bäuche.',
    D: 'Das D hat einen großen Bauch.',
    i: 'Das kleine I ist ein kurzer Strich mit einem Punkt.',
    j: 'Das kleine J hat einen Punkt und unten einen Haken.',
    l: 'Das kleine L ist ein langer Strich ohne Punkt.',
    t: 'Das kleine T hat einen Querstrich, wie ein Kreuz.',
    // übrige Großbuchstaben (Denkanstoß in Stufe 1/2: worauf muss ich schauen?)
    A: 'Das A sieht aus wie ein spitzes Dach mit einem Strich in der Mitte.',
    I: 'Das I ist ein gerader Strich.',
    J: 'Das J hat unten einen Haken.',
    K: 'Das K hat einen langen Strich und zwei schräge Arme.',
    S: 'Das S ist eine Schlangenlinie.',
    T: 'Das T hat oben einen Querstrich.',
    U: 'Das U ist unten rund und oben offen.',
    X: 'Das X hat zwei Striche, die sich kreuzen.',
    Y: 'Das Y sieht aus wie ein V mit einem Bein.',
    Z: 'Das Z hat oben und unten einen Strich und dazwischen eine schräge Linie.',
  };
  /** Stufe 6 (Silben bauen): Dauerlaute, die sich dehnen lassen, und Selbstlaute.
      Gesprochen werden eigene Laut-Aufnahmen („Mmmm.“) – NIE der Buchstabenname. */
  const BLEND_CONS = ['M', 'L', 'S', 'N'];
  const BLEND_VOW = ['A', 'O', 'I', 'E', 'U'];
  /** gedehnter Laut eines Buchstabens: 'M' → 'Mmmm.' */
  const soundOf = (L) => L + L.toLowerCase().repeat(3) + '.';
  /** verschliffene, gedehnte Silbe: M + A → 'Mmmaaa.' */
  const blendOf = (c, v) => c + c.toLowerCase().repeat(2) + v.toLowerCase().repeat(3) + '.';
  /** Silbe normal gesprochen: M + A → 'Ma.' */
  const sylOf = (c, v) => c + v.toLowerCase() + '.';

  /** Aufgabenart je Stufe (die Bedienung wechselt innerhalb einer Runde nie, s. S2.lv) */
  const kindOf = (lv) => (lv <= 2 ? 'find' : lv === 3 ? 'case' : lv === 4 ? 'anlaut' : lv === 5 ? 'name' : 'blend');
  /** Alle Buchstaben der Verwechsel-Gruppen (Lerninhalt in Stufe 5, Schlüssel z. B. „b“) */
  const itemsOf = (sets) => sets.flatMap((set) => set.letters.map((ch) => ({ ch, set })));
  const CONFUSE_ITEMS = itemsOf(CONFUSE);
  const CONFUSE_ITEMS_GROSS = itemsOf(CONFUSE_GROSS);

  let abcIntroDone = false; // ABC-Knopf nur einmal pro Sitzung und Kind vorstellen
  window.addEventListener('lt:kind', () => { abcIntroDone = false; });
  let blendIntroDone = false; // „Jeder Buchstabe hat einen Laut“ einmal pro Runde

  /* ---------------- Bausteine ---------------- */

  /** Antwortkachel mit einem Buchstaben. */
  function letterItem(ch, correct) {
    return { content: S2.letter(ch), correct, aria: 'Buchstabe ' + ch, value: ch };
  }

  /** Aufgabenkarte: Platzhalter-Kästchen (?) + Bild der Anlauttabelle. */
  function promptCard(ctx, entry, { slotText = '?', big = null } = {}) {
    const slot = el('div.abc-slot', big ? S2.letter(big, 'abc-slot-letter') : el('span.abc-slot-q', slotText));
    const pic = el('div.abc-pic', S2.pic(entry));
    const card = el('div.prompt-box.abc-prompt', slot, pic);
    ctx.stage.appendChild(card);
    return { card, slot, pic };
  }
  function fillSlot(slot, ch) {
    U.clear(slot);
    slot.appendChild(S2.letter(ch, 'abc-slot-letter'));
    slot.classList.add('filled');
    LT.ui.animate(slot, 'joy');
  }

  /** Name des Kindes aufbereiten: erstes Wort, nur Buchstaben, „Paul“-Schreibweise. */
  function cleanName(raw) {
    const first = String(raw || '').trim().split(/[\s-]+/)[0] || '';
    const letters = Array.from(first).filter((c) => /[A-Za-zÄÖÜäöüß]/.test(c));
    if (letters.length < 2 || letters.length > 12) return null;
    return [S2.upper(letters[0]), ...letters.slice(1).map((c) => S2.lower(c))];
  }

  /* ---------------- Stufen ---------------- */

  /* ---------------- Buchstaben-Pakete (Reise-Parameter) ----------------
     ctx.params.letters = 'MAOL': Ziel- UND Ablenker-Buchstaben nur aus diesem Paket
     (so übt eine Reise-Station genau die eingeführten Buchstaben). Reicht das Paket
     für die Antwortkacheln nicht, werden Ablenker aus den häufigen Buchstaben (FREQ)
     ergänzt – nie ein leicht verwechselbarer Partner des Zielbuchstabens. */
  function paramLetters(ctx) {
    const raw = ctx && ctx.params && ctx.params.letters;
    if (!raw) return null;
    const set = [];
    Array.from(String(raw).toUpperCase()).forEach((c) => { if (S2.LETTERS.includes(c) && !set.includes(c)) set.push(c); });
    return set.length ? set : null;
  }
  /** Alle „verwechselbaren“ Partner eines Buchstabens (Form und Klang). */
  function confusables(L) {
    const U2 = S2.upper(L);
    return [...(FREQ_AVOID[U2] || []), ...(LOOK_UP[U2] || []), ...(SOUND_AVOID[U2] || [])];
  }
  /** n Ablenker aus dem Paket; fehlende aus FREQ ohne verwechselbare Partner.
      avoid/prefer gelten im Paket; map wandelt (z. B. in Kleinbuchstaben). */
  function packDistract(target, pack, n, { avoid = [], prefer = [], map = (x) => x, fillFrom = S2.LETTERS } = {}) {
    const T = S2.upper(target);
    const inPack = pack.filter((x) => x !== T);
    const res = S2.distract(map(T), inPack.map(map), n, { avoid: avoid.map(map), prefer: prefer.map(map) });
    if (res.length < n) {
      // zuerst häufige Buchstaben (FREQ), dann die übrigen – nie ein verwechselbarer Partner
      // des Zielbuchstabens oder eines schon gezeigten Buchstabens (M neben N, I neben L …)
      const shown = () => [T, ...res.map(S2.upper)];
      const bad = () => shown().flatMap(confusables).concat(avoid.map(S2.upper));
      const ok = (x) => !shown().includes(x) && !bad().includes(x) && fillFrom.includes(x);
      const fill = U.shuffle(FREQ).concat(U.shuffle(S2.LETTERS.filter((x) => !FREQ.includes(x))));
      for (const x of fill) {
        if (res.length >= n) break;
        if (ok(x)) res.push(map(x));
      }
    }
    return res;
  }

  // Stufe 1 + 2: „Wo ist das M wie Maus?“ – und Stufe 3 bei „nur Großbuchstaben“ (alike): dieselbe Frage,
  // aber alle Ablenker sehen dem gesuchten Buchstaben ähnlich. Die Vorlage wird nicht gezeigt (sonst reichte
  // Formen vergleichen): Das Kind muss den gehörten Buchstaben selbst erkennen.
  async function findLetter(ctx, level, pre, alike) {
    const pack = paramLetters(ctx);
    const pool = pack || (level === 1 ? FREQ : S2.LETTERS);
    const L = ctx.item(pool, (x) => x, { avoid: Math.min(alike ? 8 : 6, pool.length - 1) });
    const entry = S2.abc(L);
    await introduce(ctx, [entryWord(entry)]);
    if (!ctx.active) return;
    if (pre) await pre();
    if (!ctx.active) return;
    const { slot } = promptCard(ctx, entry);
    let others;
    if (alike) {
      others = pack ? packDistract(L, pack, 3, { prefer: ALIKE[L] }) : ALIKE[L];
    } else if (pack) {
      // Paket: Stufe 1 ohne verwechselbare Ablenker, Stufe 2 darf einen ähnlichen aus dem Paket zeigen
      others = level === 1
        ? packDistract(L, pack, ctx.flow < 0 ? 1 : 2, { avoid: confusables(L) })
        : packDistract(L, pack, 3, { prefer: LOOK_UP[L] || [] });
    } else if (level === 1) {
      // leichter (Anpassung innerhalb der Runde): nur zwei Buchstaben zur Wahl
      others = S2.distract(L, FREQ, ctx.flow < 0 ? 1 : 2, { avoid: FREQ_AVOID[L] || [] });
    } else if (ctx.flow > 0 && level === ctx.level) {
      // Knobel-Aufgabe: zwei ähnlich aussehende Buchstaben
      const sims = U.shuffle(LOOK_UP[L] || []).slice(0, 2);
      others = sims.concat(S2.distract(L, S2.LETTERS, 3 - sims.length, { avoid: sims }));
    } else {
      others = S2.distract(L, S2.LETTERS, 3, { prefer: LOOK_UP[L] || [] });
    }
    ctx.instruct(`Wo ist das ${L} wie ${entry.w}?`);
    await ctx.choices([letterItem(L, true), ...others.map((x) => letterItem(x, false))], {
      hintAfter: 2,
      // Hilfe-Leiter: gewählten Buchstaben benennen → Formtipp → vormachen
      explain: (item) => `Das ist das ${item.value} wie ${S2.abc(item.value).w}. Wir suchen das ${L} wie ${entry.w}.`,
      hintSay: SHAPE[L] || `Schau genau auf die Form. ${L} wie ${entry.w}.`,
      modelSay: `Schau, hier ist das ${L}. ${L} wie ${entry.w}.`,
      correctSay: () => S2.proc(ctx,
        `Richtig! ${L} wie ${entry.w}.`,
        `Richtig, du hast genau auf die Form geschaut: ${L} wie ${entry.w}.`),
      onCorrect: () => fillSlot(slot, L),
    });
  }

  // Stufe 3: Groß- und Kleinbuchstaben zuordnen
  async function matchCase(ctx, pre) {
    if (LT.schrift.nurGross()) return findLetter(ctx, 3, pre, true);
    const pack = paramLetters(ctx);
    const L = ctx.item(pack || S2.LETTERS, (x) => `${x} – ${S2.lower(x)}`, { avoid: pack ? Math.min(8, pack.length - 1) : 8 });
    const entry = S2.abc(L);
    await introduce(ctx, [entryWord(entry)]);
    if (!ctx.active) return;
    if (pre) await pre();
    if (!ctx.active) return;
    const toLower = ctx.index % 2 === 0 ? U.chance(0.75) : U.chance(0.4);
    const shown = toLower ? L : S2.lower(L);
    const target = toLower ? S2.lower(L) : L;
    const pool = toLower ? S2.LETTERS.map(S2.lower) : S2.LETTERS;
    const prefer = toLower ? LOOK_LOW[target] || [] : LOOK_UP[target] || [];
    const others = pack
      ? packDistract(L, pack, 3, { prefer: prefer.map(S2.upper), map: toLower ? S2.lower : (x) => x })
      : S2.distract(target, pool, 3, { prefer });

    const big = el('div.abc-case-given', S2.letter(shown, 'abc-case-letter'));
    const pic = el('div.abc-pic.small', S2.pic(entry));
    const card = el('div.prompt-box.abc-prompt', big, pic);
    ctx.stage.appendChild(card);

    const sizeWord = toLower ? 'kleine' : 'große';
    const shownWord = toLower ? 'große' : 'kleine';
    ctx.instruct(`Das ist das ${shownWord} ${L} wie ${entry.w}. Wo ist das ${sizeWord} ${L}?`);
    await ctx.choices([letterItem(target, true), ...others.map((x) => letterItem(x, false))], {
      hintAfter: 2,
      explain: (item) => `Das ist das ${S2.isLower(item.value) ? 'kleine' : 'große'} ${S2.upper(item.value)}. Wir suchen das ${sizeWord} ${L}.`,
      // Denkanstoß: Formtipp, sonst das ABC als Nachschlage-Werkzeug
      hintSay: SHAPE[target] || 'Schau in dein ABC. Dort steht neben jedem großen Buchstaben der kleine.',
      modelSay: `Schau, hier ist das ${sizeWord} ${L}. Es gehört zum ${shownWord}n ${L}.`,
      correctSay: `Richtig! Das große ${L} und das kleine ${L} gehören zusammen.`,
      onCorrect: () => {
        big.appendChild(S2.letter(target, 'abc-case-letter partner'));
        LT.ui.animate(big, 'joy');
      },
    });
  }

  // Stufe 4: Anlaut hören → Buchstabe
  async function hearAnlaut(ctx, pre) {
    // Paket: nur Wörter, deren Anlaut-Buchstabe im Paket ist (ohne passende Wörter: alle)
    const pack = paramLetters(ctx);
    const packWords = pack ? ANLAUT_WORDS.filter((x) => pack.includes(x.L)) : [];
    const wordPool = packWords.length ? packWords : ANLAUT_WORDS;
    const word = ctx.item(wordPool, (x) => x.w, { avoid: Math.min(10, wordPool.length - 1) });
    const L = word.L;
    const table = S2.abc(L);
    // Das Bild kennenlernen – ohne Anlaut-Hinweis (den Anfangsbuchstaben soll das Kind selbst hören)
    await introduce(ctx, [vWord(word.w, word.e)]);
    if (!ctx.active) return;
    if (pre) await pre();
    if (!ctx.active) return;
    const ear = el('button.btn-round.abc-ear', { type: 'button', 'aria-label': 'Wort nochmal hören', on: { click: () => ctx.say(word.w, { rate: 0.7 }) } }, U.emoji('👂'));
    const helper = el('div.abc-helper');
    const card = el('div.prompt-box.abc-prompt', el('div.abc-pic', U.emoji(word.e)), ear, helper);
    ctx.stage.appendChild(card);
    const others = packWords.length
      ? packDistract(L, pack.filter((x) => ANLAUT_LETTERS.includes(x)), 3, { avoid: SOUND_AVOID[L] || [], fillFrom: ANLAUT_LETTERS })
      : S2.distract(L, ANLAUT_LETTERS, 3, { avoid: SOUND_AVOID[L] || [] });
    ctx.instruct(`Hör gut zu: ${word.w}. Mit welchem Buchstaben fängt ${word.w} an?`);
    await ctx.choices([letterItem(L, true), ...others.map((x) => letterItem(x, false))], {
      hintAfter: 2,
      // Hilfe-Leiter: 1 gewählten Buchstaben benennen + Wort langsam → 2 Denkanstoß (ABC) → 3 Anlauttabelle zeigen
      explain: (item) => `Das ist das ${item.value} wie ${S2.abc(item.value).w}. ${word.w} fängt anders an.`,
      hintSay: `Schau in dein ABC. Welches Bild fängt so an wie ${word.w}?`,
      modelSay: table.w === word.w ? `Schau: ${L} wie ${table.w}!` : `${word.w} fängt an wie ${table.w}. ${L} wie ${table.w}!`,
      correctSay: () => S2.proc(ctx,
        `Richtig! ${word.w} fängt mit ${L} an.`,
        `Genau, du hast gut auf den Anfang gehört: ${word.w} fängt mit ${L} an.`),
      onWrong: async (item, tile, n) => {
        if (n === 1) {
          await ctx.say('Hör ganz genau auf den Anfang:');
          await ctx.say(word.w, { rate: 0.55 });
        } else if (n === 3) {
          // Vormachen mit der Anlauttabelle: gleiches Anfangsgeräusch wie das Tabellenwort
          U.clear(helper);
          helper.appendChild(S2.letter(L, 'abc-helper-letter'));
          helper.appendChild(S2.pic(table, 'abc-helper-pic'));
          helper.classList.add('show');
        }
      },
    });
  }

  // Stufe 5a: Buchstaben des eigenen Namens
  async function nameTask(ctx, nameChars) {
    const upperMode = LT.schrift.nurGross() || ctx.index % 4 === 0;
    const shown = upperMode ? nameChars.map(S2.upper) : nameChars.slice();
    const name = nameChars.join(''); // gesprochen wie geschrieben („Paul“): sonst buchstabiert die Stimme
    const candidates = shown.map((c, i) => i).filter((i) => shown[i] !== 'ß');
    const pos = ctx.index === 0 ? 0 : U.pickFresh('abc-namepos-' + name, candidates, Math.max(0, candidates.length - 2));
    const missing = shown[pos];
    const lowerCase = S2.isLower(missing);
    const inName = new Set(nameChars.map(S2.upper));
    const pool = S2.LETTERS.filter((x) => !inName.has(x)).map((x) => (lowerCase ? S2.lower(x) : x));
    const prefer = (lowerCase ? LOOK_LOW[missing] : LOOK_UP[missing]) || [];
    const others = S2.distract(missing, pool, 3, { prefer: prefer.filter((x) => !inName.has(S2.upper(x))) });

    const boxes = shown.map((c, i) => el('span.abc-name-box' + (i === pos ? '.gap' : ''), i === pos ? '?' : S2.letter(c)));
    const row = el('div.abc-name-row', { style: { '--len': String(shown.length) } }, boxes);
    const card = el('div.prompt-box.abc-name-card', el('div.abc-name-label', U.emoji('🏷️'), ' Dein Name'), row);
    ctx.stage.appendChild(card);

    ctx.track(missing);
    const missingLabel = `das ${lowerCase ? 'kleine ' : ''}${S2.sayLetter(missing)}`;
    ctx.instruct(`Hier steht dein Name: ${name}! Ein Buchstabe fehlt. Welcher Buchstabe fehlt?`);
    await ctx.choices([letterItem(missing, true), ...others.map((x) => letterItem(x, false))], {
      hintAfter: 2,
      // Hilfe-Leiter: gewählten Buchstaben benennen → sagen, welcher fehlt (+ Formtipp) → zeigen
      explain: (item) => `Das ist das ${S2.isLower(item.value) ? 'kleine ' : ''}${S2.sayLetter(item.value)}. Das kommt in deinem Namen nicht vor.`,
      hintSay: `Es fehlt ${missingLabel}. ${SHAPE[missing] || ''}`.trim(),
      modelSay: `Schau, hier ist ${missingLabel}.`,
      praise: false,
      correctSay: 'Richtig!',
      onCorrect: () => {
        const b = boxes[pos];
        U.clear(b);
        b.appendChild(S2.letter(missing));
        b.classList.remove('gap');
        b.classList.add('filled');
      },
    });
    // Namen buchstabieren: jedes Kästchen leuchtet beim Vorlesen
    for (let i = 0; i < boxes.length; i++) {
      if (!ctx.active) return;
      boxes[i].classList.add('on');
      await ctx.say(S2.sayLetter(shown[i]));
      boxes[i].classList.remove('on');
    }
    if (ctx.active) {
      row.classList.add('all-on');
      await ctx.say(`${name}! Das ist dein Name.`);
    }
  }

  // Stufe 5b: leicht verwechselbare Buchstaben
  async function confuseTask(ctx, pre) {
    const { set, ch: target } = ctx.item(LT.schrift.nurGross() ? CONFUSE_ITEMS_GROSS : CONFUSE_ITEMS, (x) => x.ch, { avoid: 6 });
    const L = S2.upper(target);
    const entry = S2.abc(L);
    await introduce(ctx, [entryWord(entry)]);
    if (!ctx.active) return;
    if (pre) await pre();
    if (!ctx.active) return;
    const small = S2.isLower(target);
    const { slot } = promptCard(ctx, entry);
    const label = small ? `das kleine ${L}` : `das ${L}`;
    ctx.instruct(`Wo ist ${label} wie ${entry.w}?`);
    await ctx.choices(set.letters.map((x) => letterItem(x, x === target)), {
      hintAfter: 2,
      // Hilfe-Leiter: gewählten Buchstaben benennen und seine Form beschreiben → Formtipp zum gesuchten → zeigen
      explain: (item) => `Das ist ${S2.isLower(item.value) ? 'das kleine' : 'das'} ${S2.upper(item.value)}. ${SHAPE[item.value] || ''}`.trim(),
      hintSay: SHAPE[target] || `Schau genau auf die Form. ${U.cap(label)} wie ${entry.w}.`,
      modelSay: `Schau, hier ist ${label} wie ${entry.w}.`,
      correctSay: () => S2.proc(ctx,
        `Richtig! ${U.cap(label)} wie ${entry.w}.`,
        `Richtig, du hast genau auf die Form geschaut: ${label} wie ${entry.w}.`),
      onCorrect: () => fillSlot(slot, target),
    });
  }


  /* ---------------- Stufe 6: Silben bauen (Laute verschleifen) ---------------- */

  /** Silben aus Paket (ctx.params.letters) bzw. allen Dauerlauten × Selbstlauten. */
  function blendPool(ctx) {
    const pack = paramLetters(ctx);
    let cons = BLEND_CONS;
    let vows = BLEND_VOW;
    if (pack) {
      const c = BLEND_CONS.filter((x) => pack.includes(x));
      const v = BLEND_VOW.filter((x) => pack.includes(x));
      // genug für eine Silbe mit Selbstlaut- UND Mitlaut-Ablenker? sonst alle Dauerlaute/Selbstlaute
      if (c.length >= 2 && v.length >= 2) { cons = c; vows = v; }
    }
    const out = [];
    cons.forEach((c) => vows.forEach((v) => out.push({ c, v, key: c + v, cons, vows })));
    return out;
  }

  /** Buchstabenkarte: Antippen spielt den gedehnten Laut. */
  function soundCard(ctx, L) {
    const card = el('button.abc-sound-card', { type: 'button', 'aria-label': `Laut von ${L} anhören` },
      S2.letter(L, 'abc-sound-letter'), el('span.abc-sound-ear', U.emoji('👂')));
    card.addEventListener('click', () => {
      if (!ctx.active) return;
      LT.ui.animate(card, 'joy');
      card.classList.add('on');
      Promise.resolve(LT.speech.say(soundOf(L))).then(() => card.classList.remove('on'));
    });
    return card;
  }

  async function blendTask(ctx) {
    const pool = blendPool(ctx);
    const t = ctx.item(pool, (x) => x.key, { avoid: Math.min(4, pool.length - 1) });
    // Knobel-Aufgabe: Flo spielt weder die Einzellaute noch die gedehnte Silbe vorab. Das Kind sieht die
    // zwei Buchstaben (schon zusammengerückt) und liest die Silbe selbst; die Karten bleiben antippbar
    // (Laut auf Antippen, z. B. als Hilfe). Gewählt wird danach unter gesprochenen Silben, die Auflösung
    // („Mmmaaa. Ma.“) kommt wie immer erst nach der Wahl.
    const self = ctx.flow > 0 && ctx.index >= 2;
    const cardC = soundCard(ctx, t.c);
    const cardV = soundCard(ctx, t.v);
    const row = el('div.abc-blend-row', cardC, el('span.abc-blend-arrow', { 'aria-hidden': 'true' }, '⇢'), cardV);
    const box = el('div.prompt-box.abc-blend', row);
    ctx.stage.appendChild(box);

    if (!blendIntroDone || ctx.index === 0) {
      blendIntroDone = true;
      await ctx.say('Jeder Buchstabe hat einen Laut. Tippe auf die Karten und hör gut zu!');
      if (!ctx.active) return;
    }
    if (self) {
      row.classList.add('joined', 'self');
      await ctx.sleep(300);
      if (!ctx.active) return;
      await ctx.instruct('Jetzt schiebst du die Laute zusammen! Welche Silbe ist das?');
    } else {
      // die beiden Laute nacheinander (Karte leuchtet mit)
      for (const [card, L] of [[cardC, t.c], [cardV, t.v]]) {
        card.classList.add('on');
        await ctx.say(soundOf(L));
        card.classList.remove('on');
        if (!ctx.active) return;
        await ctx.sleep(200);
      }
      // zusammenschieben
      row.classList.add('joined');
      await ctx.sleep(450);
      if (!ctx.active) return;
      await ctx.say('Jetzt schiebe ich die Laute zusammen.');
      if (!ctx.active) return;
      row.classList.add('on');
      await ctx.say(blendOf(t.c, t.v));
      row.classList.remove('on');
      if (!ctx.active) return;
      await ctx.instruct('Welche Silbe hast du gehört?');
    }
    if (!ctx.active) return;

    // Ablenker: einer mit anderem Selbstlaut (Ma → Mo), einer mit anderem Mitlaut (Ma → La)
    const otherV = U.pick(t.vows.filter((v) => v !== t.v));
    const otherC = U.pick(t.cons.filter((c) => c !== t.c));
    const dis = [{ c: t.c, v: otherV }, { c: otherC, v: t.v }];
    // nach Fehlern nur zwei Silben (der Selbstlaut-Unterschied ist leichter zu hören)
    const opts = ctx.flow < 0 ? [t, dis[0]] : [t, ...dis];
    const COLORS = ['abc-bubble-a', 'abc-bubble-b', 'abc-bubble-c'];
    const items = U.shuffle(opts).map((x, i) => ({
      content: el('span.abc-bubble.' + COLORS[i], U.emoji('🗣️')),
      correct: x === t,
      say: sylOf(x.c, x.v),
      aria: 'Silbe ' + (i + 1),
      x,
    }));
    const blend = `${blendOf(t.c, t.v)} ${sylOf(t.c, t.v)}`;
    await ctx.choices(items, {
      shuffle: false,
      nameFirst: true,
      sayButton: true,
      hintAfter: 2,
      // Hilfe-Leiter: welcher Laut passt nicht (und ihn nochmal hören) → Strategie → vormachen
      explain: (item) => (item.x.v !== t.v
        ? `Hör genau auf den zweiten Laut. ${soundOf(t.v)}`
        : `Hör genau auf den ersten Laut. ${soundOf(t.c)}`),
      // Knobel-Aufgabe: nichts wurde vorgesprochen, der Hinweis schickt auf die antippbaren Karten (Satz ist ganz aufgenommen)
      hintSay: self ? 'Tippe auf die Karten und hör gut zu!' : 'Sprich die Laute leise nach und schieb sie zusammen.',
      modelSay: `Hör mal genau. ${blend}`,
      praise: false,
      correctSay: () => S2.proc(ctx, `Richtig! ${blend}`, `Super zusammengeschoben! ${blend}`),
    });
  }

  /* ---------------- Registrierung ---------------- */

  LT.registerGame({
    id: 'buchstaben',
    area: 'sprache',
    title: 'ABC-Entdecker',
    icon: '🅰️',
    levels: 6,
    rounds: 5,
    intro: 'Komm, wir entdecken Buchstaben!',
    parent: {
      skill: 'Buchstabenkenntnis & Laut-Buchstaben-Zuordnung',
      goal: 'Ihr Kind lernt die Großbuchstaben in Druckschrift mit Hilfe einer Anlauttabelle kennen („M wie Maus“; in Vorschule und Klasse 1 ohne Kleinbuchstaben), unterscheidet ähnlich aussehende Buchstaben, hört Anfangslaute aus Wörtern heraus, findet die Buchstaben des eigenen Namens und schiebt zum Schluss zwei Laute zu einer Silbe zusammen (M + A = Ma) – der erste Schritt zum Lesen. Über den ABC-Knopf kann es die ganze Anlauttabelle frei erkunden.',
      levels: [
        'Häufige, gut unterscheidbare Großbuchstaben (M, A, L, O, I, E …) – 3 Antworten',
        'Alle Großbuchstaben – 4 Antworten, darunter ein ähnlich aussehender',
        'Den gehörten Buchstaben unter lauter ähnlich aussehenden finden, ohne Vorlage (B zwischen P, R und D)',
        'Anlaut hören: „Mit welchem Buchstaben fängt Mond an?“ (Hilfe über die Anlauttabelle)',
        'Der eigene Name (Lücke füllen, sofern im Elternbereich eingetragen) im Wechsel mit leicht verwechselbaren Buchstaben (M/W, E/F, I/J …) inklusive Formtipps',
        'Silben bauen: Zwei Buchstabenkarten (M + A) klingen als gedehnte Laute („mmm“, „aaa“), Flo schiebt sie zusammen („mmmaaa – Ma“) – welche Silbe war das? Nur Laute, die sich dehnen lassen (M, L, S, N und A, O, I, E, U). Knobel-Aufgabe (nach mehreren Treffern): Flo spielt vorab nichts mehr vor, Ihr Kind liest die zusammengerückten Buchstaben selbst (die Karten bleiben antippbar), danach wählt es und Flo löst auf',
      ],
      tip: 'Gehen Sie auf Buchstabenjagd: Welche Buchstaben aus dem Namen Ihres Kindes finden Sie auf Schildern, Verpackungen oder Nummernschildern? Sprechen Sie dabei den Laut („mmm wie Maus“) statt des Buchstabennamens.',
    },

    /** Sätze der Stufe 6 (Silben bauen): Laute, gedehnte Silben, Silben, Hilfe-Leiter. */
    speechTexts() {
      const out = [
        'Jeder Buchstabe hat einen Laut. Tippe auf die Karten und hör gut zu!',
        'Jetzt schiebe ich die Laute zusammen.',
        'Welche Silbe hast du gehört?',
        'Jetzt schiebst du die Laute zusammen! Welche Silbe ist das?',
        'Hör genau auf den ersten Laut.',
        'Hör genau auf den zweiten Laut.',
        'Sprich die Laute leise nach und schieb sie zusammen.',
        'Hör mal genau.',
        'Super zusammengeschoben!',
      ];
      [...BLEND_CONS, ...BLEND_VOW].forEach((L) => out.push(soundOf(L)));
      BLEND_CONS.forEach((c) => BLEND_VOW.forEach((v) => out.push(blendOf(c, v), sylOf(c, v))));
      // Stufen 1–5: Buchstaben finden, groß/klein, Anlaut, Name (alle Buchstaben × feste Wörter)
      const add = (t) => { if (t && !out.includes(t)) out.push(t); };
      ['Schau genau auf die Form.', 'Schau in dein ABC. Dort steht neben jedem großen Buchstaben der kleine.',
        'Das kommt in deinem Namen nicht vor.'].forEach(add);
      Object.values(SHAPE).forEach(add);
      // Kachel-Ansage „C wie Clown“ für jede Karte der Anlauttabelle
      'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ'.split('').forEach((L) => { const e = S2.abc(L); if (e) add(`${L} wie ${e.w}`); });
      S2.LETTERS.forEach((L) => {
        const e = S2.abc(L);
        if (!e) return;
        const w = e.w;
        const l = S2.lower(L);
        add(`Wo ist das ${L} wie ${w}?`);
        add(`Das ist das ${L} wie ${w}.`);
        add(`Wir suchen das ${L} wie ${w}.`);
        add(`${L} wie ${w}.`);
        add(`${L} wie ${w}!`);
        add(`Schau, hier ist das ${L}.`);
        add(`Richtig! ${L} wie ${w}.`);
        add(`Richtig, du hast genau auf die Form geschaut: ${L} wie ${w}.`);
        add(`Schau: ${L} wie ${w}!`);
        ['große', 'kleine'].forEach((size) => {
          const other = size === 'große' ? 'kleine' : 'große';
          add(`Das ist das ${size} ${L} wie ${w}.`);
          add(`Wo ist das ${size} ${L}?`);
          add(`Das ist das ${size} ${L}.`);
          add(`Wir suchen das ${size} ${L}.`);
          add(`Schau, hier ist das ${size} ${L}.`);
          add(`Es gehört zum ${other}n ${L}.`);
        });
        add(`Richtig! Das große ${L} und das kleine ${L} gehören zusammen.`);
        // Stufe 5 (Buchstabe mit Bild, auch klein)
        [`das ${L}`, `das kleine ${L}`].forEach((label) => {
          add(`Wo ist ${label} wie ${w}?`);
          add(`Schau, hier ist ${label} wie ${w}.`);
          add(`Richtig! ${U.cap(label)} wie ${w}.`);
          add(`Richtig, du hast genau auf die Form geschaut: ${label} wie ${w}.`);
          add(`${U.cap(label)} wie ${w}.`);
        });
        // Name: fehlender Buchstabe
        ['', 'kleine '].forEach((k) => {
          add(`Das ist das ${k}${S2.sayLetter(k ? l : L)}.`);
          add(`Es fehlt das ${k}${S2.sayLetter(k ? l : L)}.`);
          add(`Schau, hier ist das ${k}${S2.sayLetter(k ? l : L)}.`);
        });
      });
      // Wort-Einführung „Das ist die Maus.“ für alle Bildwörter dieses Spiels (Anlauttabelle + Anlautwörter)
      const V = LT.vocab;
      const introTexts = (o) => { const inf = o && V && V.info(o); if (inf) add(V.sentence(inf)); };
      S2.ABC.forEach((x) => introTexts(entryWord(x)));
      ANLAUT_WORDS.forEach((x) => introTexts(vWord(x.w, x.e)));
      ANLAUT_WORDS.forEach((x) => {
        const t = S2.abc(x.L);
        add(`Hör gut zu: ${x.w}.`);
        add(`Mit welchem Buchstaben fängt ${x.w} an?`);
        add(`${x.w} fängt anders an.`);
        add(`Schau in dein ABC. Welches Bild fängt so an wie ${x.w}?`);
        add(`${x.w} fängt mit ${x.L} an.`);
        add(`Richtig! ${x.w} fängt mit ${x.L} an.`);
        add(`Genau, du hast gut auf den Anfang gehört: ${x.w} fängt mit ${x.L} an.`);
        if (t && t.w !== x.w) add(`${x.w} fängt an wie ${t.w}.`);
      });
      return out;
    },

    async task(ctx) {
      U.clear(ctx.stage);
      const abcBtn = S2.abcButton(ctx);
      // Den ABC-Knopf beim ersten Mal kurz vorstellen – aber erst NACH der Wort-Einführung
      // (introduce ist das Allererste der Aufgabe, kein await davor)
      let hintDue = false;
      if (!abcIntroDone && ctx.index === 0) {
        abcIntroDone = true;
        hintDue = true;
        abcBtn.classList.add('pulse');
        ctx.timeout(() => abcBtn.classList.remove('pulse'), 6000);
      }
      const abcHint = async () => {
        if (!hintDue) return;
        hintDue = false;
        await ctx.say('Schau mal, der Knopf, der jetzt leuchtet, ist dein ABC. Da kannst du alle Buchstaben entdecken.');
      };
      const lv = S2.lv(ctx, kindOf);
      if (lv <= 2) return findLetter(ctx, lv, abcHint);
      if (lv === 3) return matchCase(ctx, abcHint);
      if (lv === 4) return hearAnlaut(ctx, abcHint);
      await abcHint();
      if (!ctx.active) return;
      if (lv >= 6) return blendTask(ctx);
      const name = cleanName(ctx.name);
      if (name && ctx.index % 2 === 0) return nameTask(ctx, name);
      return confuseTask(ctx, abcHint);
    },
  });
})();
