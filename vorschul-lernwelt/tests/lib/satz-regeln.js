/* Unabhängige Prüfung der Aufgaben der „Satz-Werkstatt“ (js/games/klasse4/satz-tasks.js).
   Diese Datei benutzt weder satz-daten.js noch den Satzbauer der Aufgabendatei. Sie hat:
     – eine eigene, von Hand getippte Nomenliste (Geschlecht, Mehrzahl, Art) – der Dativ Plural wird nach der Regel gebildet (+n), nicht übernommen,
     – eigene Artikel- und Adjektivtabellen (Form → mögliche Geschlecht/Fall-Paare, nicht „Geschlecht/Fall → Form“ wie die Aufgabendatei),
     – eigene Verbformen (tests/lib/zeit-pruefung.js → verben-regeln.js, getrennt von der Verbtabelle) und eine eigene Stelligkeitstabelle der Verben,
     – einen eigenen Satzanalysator: zerlegt den fertigen Satz NUR aus den Wörtern in Satzglieder, bestimmt Satzart, Prädikat, Fall und Rolle jedes
       Satzglieds und zählt, wie viele Lesarten (Rollenverteilungen) die Formen zulassen.
   Für jede Aufgabe wird die Antwort aus dem Satz neu bestimmt; sie muss die gespeicherte sein und die einzige gültige.
   check(t) → Liste der Fehler (leer = in Ordnung). analyse(words) → Satzanalyse (für Tests). */
const Z = require('./zeit-pruefung');

/* ------------------------------------------------------------------ Wörter ------------------------------------------------------------------ */
/* Geschlecht Singular Plural Art (p Person, t Tier, d Ding); Plural „-“ = es gibt keine Mehrzahl (Stoffnamen) */
const NOUN_SRC = `
m Lehrer Lehrer p | f Lehrerin Lehrerinnen p | f Mutter Mütter p | m Vater Väter p | f Oma Omas p | m Opa Opas p | m Bruder Brüder p
f Schwester Schwestern p | m Freund Freunde p | f Freundin Freundinnen p | n Kind Kinder p | n Mädchen Mädchen p | m Mann Männer p | f Frau Frauen p
m Schüler Schüler p | f Schülerin Schülerinnen p | m Bäcker Bäcker p | m Gärtner Gärtner p | m Onkel Onkel p | f Tante Tanten p | m Trainer Trainer p
f Nachbarin Nachbarinnen p | m Hund Hunde t | f Katze Katzen t | m Vogel Vögel t | n Pferd Pferde t | f Kuh Kühe t | m Fisch Fische t | f Maus Mäuse t
m Igel Igel t | m Esel Esel t | n Schaf Schafe t | m Frosch Frösche t | m Hamster Hamster t
m Ball Bälle d | n Buch Bücher d | m Brief Briefe d | n Bild Bilder d | m Kuchen Kuchen d | m Apfel Äpfel d | n Brot Brote d | f Geschichte Geschichten d
n Lied Lieder d | n Spiel Spiele d | n Geschenk Geschenke d | f Blume Blumen d | f Zeitung Zeitungen d | f Aufgabe Aufgaben d | n Rätsel Rätsel d
m Turm Türme d | n Haus Häuser d | n Schiff Schiffe d | f Suppe Suppen d | f Tasche Taschen d | f Mütze Mützen d | f Tür Türen d | n Fenster Fenster d
n Zimmer Zimmer d | m Knochen Knochen d | m Drachen Drachen d | m Stein Steine d | m Baum Bäume d
n Eis - d | m Tee - d | m Saft - d | f Milch - d | n Wasser - d | n Gras - d
f Hütte Hütten d | f Sandburg Sandburgen d | f Küche Küchen d | m Tisch Tische d
m Garten Gärten o | m Park Parks o | m Wald Wälder o | f Wiese Wiesen o | m Hof Höfe o | m See Seen o | m Spielplatz Spielplätze o | n Wohnzimmer Wohnzimmer o
n Bad Bäder o | f Schule Schulen o | n Klassenzimmer Klassenzimmer o | m Schulhof Schulhöfe o | f Bücherei Büchereien o | f Turnhalle Turnhallen o
n Schwimmbad Schwimmbäder o | m Strand Strände o | f Stadt Städte o | n Dorf Dörfer o | m Stall Ställe o
m Abend Abende z | m Morgen Morgen z | m Nachmittag Nachmittage z | f Pause Pausen z | n Wochenende Wochenenden z | m Sommer Sommer z | m Winter Winter z
m Montag Montage z | m Dienstag Dienstage z | m Mittwoch Mittwoche z | m Donnerstag Donnerstage z | m Freitag Freitage z | m Samstag Samstage z | m Sonntag Sonntage z
n Essen Essen z | n Frühstück Frühstücke z
f Trainerin Trainerinnen p | m Torwart Torwarte p | m Spieler Spieler p | f Spielerin Spielerinnen p | m Schiedsrichter Schiedsrichter p | f Schiedsrichterin Schiedsrichterinnen p
m Forscher Forscher p | f Forscherin Forscherinnen p | m Reporter Reporter p | f Reporterin Reporterinnen p | m Sänger Sänger p | f Sängerin Sängerinnen p | m Zauberer Zauberer p
m Kellner Kellner p | f Verkäuferin Verkäuferinnen p | m Gast Gäste p | f Cousine Cousinen p | f Klassensprecherin Klassensprecherinnen p | f Ärztin Ärztinnen p
m Fuchs Füchse t | m Adler Adler t | m Biber Biber t | f Eidechse Eidechsen t | m Käfer Käfer t
m Pokal Pokale d | f Medaille Medaillen d | n Trikot Trikots d | m Helm Helme d | f Kamera Kameras d | m Rucksack Rucksäcke d | f Fahrkarte Fahrkarten d
f Eintrittskarte Eintrittskarten d | f Gitarre Gitarren d | m Schlüssel Schlüssel d | f Taschenlampe Taschenlampen d | m Kompass Kompasse d | f Landkarte Landkarten d
f Truhe Truhen d | f Münze Münzen d | n Zelt Zelte d | n Fahrrad Fahrräder d | n Floß Flöße d | n Baumhaus Baumhäuser d | n Modell Modelle d | m Roboter Roboter d
f Muschel Muscheln d | f Pflanze Pflanzen d | f Brücke Brücken d | f Burg Burgen d | m Krimi Krimis d | m Bericht Berichte d | f Nachricht Nachrichten d
n Referat Referate d | m Versuch Versuche d | m Vortrag Vorträge d | m Ausflug Ausflüge d | f Reise Reisen d | m Trick Tricks d | f Skizze Skizzen d | m Comic Comics d
m Film Filme d | n Hörspiel Hörspiele d | f Regel Regeln d | m Plan Pläne d | n Foto Fotos d | n Plakat Plakate d | n Paket Pakete d | n Rezept Rezepte d
f Pizza Pizzen d | f Höhle Höhlen d | f Spur Spuren d | m Witz Witze d | n Heft Hefte d | f Regenjacke Regenjacken d | m Schrank Schränke d | m Schreibtisch Schreibtische d
m Sportplatz Sportplätze o | f Sporthalle Sporthallen o | n Stadion Stadien o | m Computerraum Computerräume o | m Musikraum Musikräume o | n Museum Museen o
n Labor Labore o | n Theater Theater o | f Bühne Bühnen o | n Kino Kinos o | n Restaurant Restaurants o | m Bahnhof Bahnhöfe o | m Zug Züge o | m Keller Keller o
m Dachboden Dachböden o | f Werkstatt Werkstätten o | m Berg Berge o | m Campingplatz Campingplätze o | n Lagerfeuer Lagerfeuer o
n Training Trainings z | m Unterricht - z | n Konzert Konzerte z
`;
const LEX = new Map(); // Wort → [{lemma, g, num, cls, mass, dat}]
const LEMMA = new Map();
NOUN_SRC.split(/[|\n]/).map((s) => s.trim()).filter(Boolean).forEach((s) => {
  const [g, sg, pl, cls] = s.split(/\s+/);
  const mass = pl === '-';
  const dpl = mass ? null : /[ns]$/.test(pl) ? pl : pl + 'n'; // Regel: Dativ Plural endet auf -n (oder bleibt bei -s)
  const e = { lemma: sg, g, pl: mass ? null : pl, dpl, cls, mass };
  LEMMA.set(sg, e);
  const add = (w, o) => { if (!LEX.has(w)) LEX.set(w, []); LEX.get(w).push(Object.assign({ lemma: sg, g, cls, mass }, o)); };
  add(sg, { num: 'sg', cases: 'NAD' });
  if (!mass) { add(pl, { num: 'pl', cases: dpl === pl ? 'NAD' : 'NA' }); if (dpl !== pl) add(dpl, { num: 'pl', cases: 'D' }); }
});
LEX.set('Ferien', [{ lemma: 'Ferien', g: 'p', cls: 'z', mass: false, num: 'pl', cases: 'D' }]);
const NAMES = ['Mia', 'Ben', 'Lena', 'Tom', 'Emma', 'Paul', 'Anna', 'Max', 'Lea', 'Finn', 'Nele', 'Jonas', 'Sophie', 'Leon'];
const ADJ_STEMS = ['erfahren', 'streng', 'geduldig', 'ungeduldig', 'mutig', 'ehrgeizig', 'aufmerksam', 'neugierig', 'berühmt', 'nervös', 'geheimnisvoll', 'hilfsbereit', 'älter', 'jünger',
  'selten', 'scheu', 'fleißig', 'flink', 'wertvoll', 'stabil', 'wasserdicht', 'schwer', 'gültig', 'hell', 'zuverlässig', 'genau', 'gemütlich', 'giftig', 'seltsam', 'riesig', 'lang', 'kurz', 'schief',
  'spannend', 'dick', 'ausführlich', 'gruselig', 'wichtig', 'geheim', 'schwierig', 'verblüffend', 'knifflig', 'einfach', 'scharf', 'heiß', 'frisch', 'nett', 'freundlich', 'lustig', 'klug', 'alt', 'jung', 'klein', 'groß', 'braun', 'schnell', 'frech', 'neu', 'bunt', 'schön', 'lecker'];

/* Artikel: Form → mögliche (Geschlecht|Mehrzahl):Fall (N Nominativ, A Akkusativ, D Dativ) */
const DEF = { der: 'm:N f:D', die: 'f:N f:A p:N p:A', das: 'n:N n:A', den: 'm:A p:D', dem: 'm:D n:D' };
const INDEF = { ein: 'm:N n:N n:A', eine: 'f:N f:A', einen: 'm:A', einem: 'm:D n:D', einer: 'f:D' };
const POSS = {}; // mein-/dein-Wörter: wie „ein“, dazu Mehrzahl
['mein', 'dein'].forEach((s) => {
  POSS[s] = INDEF.ein; POSS[s + 'e'] = INDEF.eine + ' p:N p:A'; POSS[s + 'en'] = INDEF.einen + ' p:D'; POSS[s + 'em'] = INDEF.einem; POSS[s + 'er'] = INDEF.einer;
});
const DETS = new Map();
const addDet = (tab, type) => Object.keys(tab).forEach((w) => DETS.set(w, { type, ent: tab[w].split(' ').map((x) => x.split(':')) }));
addDet(DEF, 'def'); addDet(INDEF, 'ind'); addDet(POSS, 'poss');
/* Adjektivendung: nach bestimmtem Artikel (schwach) und nach ein-/mein-Wörtern (gemischt), je [Geschlecht/Mehrzahl][Fall] */
const END_WEAK = { m: { N: 'e', A: 'en', D: 'en' }, f: { N: 'e', A: 'e', D: 'en' }, n: { N: 'e', A: 'e', D: 'en' }, p: { N: 'en', A: 'en', D: 'en' } };
const END_MIX = { m: { N: 'er', A: 'en', D: 'en' }, f: { N: 'e', A: 'e', D: 'en' }, n: { N: 'es', A: 'es', D: 'en' }, p: { N: 'en', A: 'en', D: 'en' } };

/* Fürwörter: Wort → [Fall, Person (1–6)] */
const PRON = {
  ich: [['N', 1]], du: [['N', 2]], er: [['N', 3]], sie: [['N', 3], ['N', 6], ['A', 3], ['A', 6]], wir: [['N', 4]], ihr: [['N', 5], ['D', 3]],
  mich: [['A', 1]], dich: [['A', 2]], ihn: [['A', 3]], mir: [['D', 1]], dir: [['D', 2]], ihm: [['D', 3]],
};
const WORDS_W = { wer: ['S'], wen: ['A'], wem: ['D'], was: ['S', 'A'], wo: ['O'], wann: ['Z'] };

/* Ortsangaben / Zeitangaben: einzelne Wörter und Wortgruppen; Präpositionalgruppen nach Regel (Präposition + Nomen) */
const ADV_ORT = ['draußen', 'hier', 'dort', 'drinnen'];
const ADV_ZEIT = ['heute', 'jetzt', 'gestern', 'vorhin', 'morgen'];
const FIXED = { 'zu Hause': 'O', 'heute Morgen': 'Z', 'heute Abend': 'Z', 'um acht Uhr': 'Z' };
const PLACE_N = ['Garten', 'Park', 'Wald', 'Wiese', 'Hof', 'See', 'Spielplatz', 'Küche', 'Wohnzimmer', 'Zimmer', 'Bad', 'Schule', 'Klassenzimmer', 'Schulhof', 'Bücherei',
  'Turnhalle', 'Schwimmbad', 'Strand', 'Stadt', 'Dorf', 'Stall',
  'Sportplatz', 'Sporthalle', 'Stadion', 'Computerraum', 'Musikraum', 'Museum', 'Labor', 'Theater', 'Bühne', 'Kino', 'Restaurant', 'Bahnhof', 'Zug', 'Keller', 'Dachboden',
  'Werkstatt', 'Berg', 'Campingplatz', 'Lagerfeuer', 'Zelt'];
const TIME_N = ['Abend', 'Morgen', 'Nachmittag', 'Pause', 'Wochenende', 'Ferien', 'Sommer', 'Winter', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag',
  'Samstag', 'Sonntag', 'Essen', 'Frühstück', 'Schule', 'Training', 'Spiel', 'Unterricht', 'Konzert'];
const PREP = { in: 'in', im: 'in dem', auf: 'auf', am: 'an dem', an: 'an', nach: 'nach', vor: 'vor', bei: 'bei', um: 'um', zur: 'zu der', zum: 'zu dem' };
/* Wörter, die zu Nomen der Zeitreihe gehören ohne Ort: Präpositionen, die nur Zeitangaben bilden */
const PREP_TIME_ONLY = ['nach', 'vor', 'um'];
/* Zeitform der Angabe: nur Vergangenheit / nur Zukunft / nur Gegenwart */
const PAST_ONLY = ['gestern', 'vorhin', 'heute Morgen'];
const FUT_ONLY = ['morgen', 'heute Abend'];
const PRES_ONLY = ['jetzt'];

/* ------------------------------------------------------------------ Verben ------------------------------------------------------------------ */
/* Stelligkeit: erlaubte Rollenmuster (S Subjekt, D Dativobjekt, A Akkusativobjekt); von Hand getippt */
const VAL = {};
const val = (s, pats) => s.split(' ').forEach((v) => { VAL[v] = pats.split(' '); });
val('lachen schlafen arbeiten baden tanzen turnen bellen lächeln wachsen mitspielen aufwachen einschlafen aufstehen fernsehen trainieren jubeln pfeifen zelten nachdenken telefonieren', 'S');
val('spielen singen üben', 'S SA');
val('malen zeichnen bauen basteln lesen essen fressen trinken kochen kaufen holen suchen finden sehen hören tragen werfen fangen schneiden nehmen rufen fragen besuchen füttern öffnen putzen rechnen vergessen bekommen aufräumen anrufen abholen anziehen aufmachen zumachen aufschreiben wegwerfen einkaufen gewinnen verlieren loben anfeuern reparieren untersuchen beobachten fotografieren begrüßen ausleihen vorbereiten planen lösen programmieren aufbauen einschalten entdecken bestellen ausprobieren', 'SA');
val('schreiben mitbringen', 'SA SDA');
val('helfen antworten zuhören danken gehören gefallen winken gratulieren vertrauen', 'SD');
val('geben zeigen schenken bringen schicken erzählen leihen reichen erklären vorlesen überreichen zurückgeben empfehlen verkaufen', 'SDA');
const SEP_PREFIX = { mitspielen: 'mit', aufwachen: 'auf', einschlafen: 'ein', aufstehen: 'auf', fernsehen: 'fern', anrufen: 'an', abholen: 'ab', mitbringen: 'mit', anziehen: 'an', aufmachen: 'auf', zumachen: 'zu', aufschreiben: 'auf', wegwerfen: 'weg', einkaufen: 'ein', zuhören: 'zu', vorlesen: 'vor', aufräumen: 'auf',
  nachdenken: 'nach', anfeuern: 'an', ausleihen: 'aus', vorbereiten: 'vor', aufbauen: 'auf', einschalten: 'ein', ausprobieren: 'aus', zurückgeben: 'zurück' };
/* Verben ohne Hilfsverb „haben“ im Perfekt (Perfekt nur mit „haben“ in dieser Werkstatt) */
const MODALS = {
  können: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'], wollen: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'],
  müssen: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'], dürfen: ['darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'],
  sollen: ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'],
};
const THIRD = { // Verben, die in der Verbtabelle der Zeitreise fehlen: nur dritte Person
  danken: { pr: [null, null, 'dankt', null, null, 'danken'], pii: 'gedankt' }, gehören: { pr: [null, null, 'gehört', null, null, 'gehören'], pii: 'gehört' },
  gefallen: { pr: [null, null, 'gefällt', null, null, 'gefallen'], pii: 'gefallen' }, reichen: { pr: [null, null, 'reicht', null, null, 'reichen'], pii: 'gereicht' },
  winken: { pr: [null, null, 'winkt', null, null, 'winken'], pii: 'gewinkt' },
};
/* Neue Verben der Werkstatt: schwache nach dem Regelkonjugator (verben-regeln.js, 'u'/'i' = Partizip ohne ge-), starke hier von Hand */
const R = require('./verben-regeln');
const NEU_SCHWACH = { trainieren: 'i', zelten: '', jubeln: '', üben: '', reparieren: 'i', untersuchen: 'u', beobachten: 'u', fotografieren: 'i', planen: '', programmieren: 'i', bestellen: 'u',
  begrüßen: 'u', loben: '', lösen: '', gratulieren: 'i', vertrauen: 'u', überreichen: 'u', verkaufen: 'u' };
Object.keys(NEU_SCHWACH).forEach((inf) => { const c = R.conj(inf, { kind: NEU_SCHWACH[inf] }); THIRD[inf] = { pr: c.pr, pii: c.pii }; });
THIRD.jubeln.pr[0] = null; // „ich juble“ und „ich jubele“ sind beide richtig: kommt nicht vor
THIRD.pfeifen = { pr: ['pfeife', 'pfeifst', 'pfeift', 'pfeifen', 'pfeift', 'pfeifen'], pii: 'gepfiffen' };
THIRD.empfehlen = { pr: ['empfehle', 'empfiehlst', 'empfiehlt', 'empfehlen', 'empfehlt', 'empfehlen'], pii: 'empfohlen' };
const NEU_TRENN = { anfeuern: [null, 'feuerst', 'feuert', 'feuern', 'feuert', 'feuern', 'angefeuert'], aufbauen: ['baue', 'baust', 'baut', 'bauen', 'baut', 'bauen', 'aufgebaut'],
  ausprobieren: ['probiere', 'probierst', 'probiert', 'probieren', 'probiert', 'probieren', 'ausprobiert'], ausleihen: ['leihe', 'leihst', 'leiht', 'leihen', 'leiht', 'leihen', 'ausgeliehen'],
  zurückgeben: ['gebe', 'gibst', 'gibt', 'geben', 'gebt', 'geben', 'zurückgegeben'] };
Object.keys(NEU_TRENN).forEach((inf) => { THIRD[inf] = { pr: NEU_TRENN[inf].slice(0, 6), pii: NEU_TRENN[inf][6], pre: SEP_PREFIX[inf] }; });
const HABEN = ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'];
const SEIN = ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'];
const WERDEN = ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'];
const VFORMS = new Map(); // gebeugte Form (ohne Vorsilbe) → [{inf, person}]
const INF_FORMS = {}; // inf → {pr, pii}
function vform(inf) {
  if (INF_FORMS[inf]) return INF_FORMS[inf];
  let f;
  if (THIRD[inf]) f = { pr: THIRD[inf].pr, pii: THIRD[inf].pii, pre: THIRD[inf].pre || '' };
  else { const z = Z.forms(inf); f = { pr: z.pr, pii: z.pii, pre: z.pre || '', aux: z.auxCode }; }
  INF_FORMS[inf] = f;
  return f;
}
Object.keys(VAL).forEach((inf) => {
  const f = vform(inf);
  f.pr.forEach((w, i) => { if (w) { if (!VFORMS.has(w)) VFORMS.set(w, []); VFORMS.get(w).push({ inf, person: i + 1 }); } });
});
const AUX_FORMS = new Map();
HABEN.forEach((w, i) => { if (!AUX_FORMS.has(w)) AUX_FORMS.set(w, []); AUX_FORMS.get(w).push({ aux: 'haben', person: i + 1 }); });
SEIN.forEach((w, i) => { if (!AUX_FORMS.has(w)) AUX_FORMS.set(w, []); AUX_FORMS.get(w).push({ aux: 'sein', person: i + 1 }); });
WERDEN.forEach((w, i) => { if (!AUX_FORMS.has(w)) AUX_FORMS.set(w, []); AUX_FORMS.get(w).push({ aux: 'werden', person: i + 1 }); });
Object.keys(MODALS).forEach((m) => MODALS[m].forEach((w, i) => { if (!AUX_FORMS.has(w)) AUX_FORMS.set(w, []); AUX_FORMS.get(w).push({ aux: 'modal', modal: m, person: i + 1 }); }));
const isFinWord = (w) => VFORMS.has(w) || AUX_FORMS.has(w);

/* Du-Befehl: eigene Regel (Stamm; -e nach d/t/chn/ffn/gn und bei -eln/-ern; e-i-Verben von Hand) */
const EI = { lesen: 'lies', essen: 'iss', sehen: 'sieh', geben: 'gib', nehmen: 'nimm', helfen: 'hilf', werfen: 'wirf', fressen: 'friss' };
function imperative(inf) {
  const base = SEP_PREFIX[inf] ? inf.slice(SEP_PREFIX[inf].length) : inf;
  if (EI[base]) return EI[base];
  if (/(eln|ern)$/.test(base)) return base.replace(/eln$/, 'le').replace(/ern$/, 'ere');
  const st = base.replace(/en$/, '');
  return /([dt]|chn|ffn|gn)$/.test(st) ? st + 'e' : st;
}
const IMPS = new Map(); // Befehlsform (klein) → [inf]
Object.keys(VAL).forEach((inf) => {
  if (THIRD[inf] && !THIRD[inf].pr[1]) return; // nur dritte Person
  const w = imperative(inf);
  if (!IMPS.has(w)) IMPS.set(w, []);
  IMPS.get(w).push(inf);
});
const SEPS = Array.from(new Set(Object.values(SEP_PREFIX)));

/* ------------------------------------------------------------------ Satzglieder erkennen ------------------------------------------------------------------ */
const lc = (w) => w.charAt(0).toLowerCase() + w.slice(1);
/** erstes Wort: groß geschrieben wegen des Satzanfangs, außer Nomen und Namen */
const normFirst = (ws) => (ws.length && !LEX.has(ws[0]) && !NAMES.includes(ws[0]) ? [lc(ws[0])].concat(ws.slice(1)) : ws);

/** Nominalgruppe ab Wort i: [Artikel] [Adjektive] Nomen. Rückgabe {end, interps:[{num, g, cases:Set, person}], mass, cls} oder null. */
function parseNP(ws, i) {
  const w0 = ws[i];
  const det = DETS.get(w0);
  if (!det) return null;
  let j = i + 1;
  const adj = [];
  while (j < ws.length && !LEX.has(ws[j]) && /^[a-zäöüß]+$/.test(ws[j])) { adj.push(ws[j]); j++; }
  if (j >= ws.length || !LEX.has(ws[j])) return null;
  const noun = ws[j];
  const out = [];
  LEX.get(noun).forEach((n) => {
    det.ent.forEach(([gp, c]) => {
      if (n.num === 'sg' ? gp !== n.g : gp !== 'p') return;
      if (!n.cases.includes(c)) return;
      if (n.mass && det.type !== 'def') return;
      if (det.type === 'ind' && n.num === 'pl') return;
      const tab = det.type === 'def' ? END_WEAK : END_MIX;
      for (const a of adj) {
        if (!ADJ_STEMS.some((s) => a === s + tab[gp][c])) return;
      }
      out.push({ num: n.num, g: n.g, case: c, person: n.num === 'sg' ? 3 : 6, cls: n.cls });
    });
  });
  return { end: j + 1, interps: out, noun, adj, nounInfo: LEX.get(noun), words: ws.slice(i, j + 1) };
}

/** Ein Satzglied ab Wort i (ohne Verb). Rückgabe {end, kind, ...} oder null. */
function parseChunk(ws, i) {
  const w = ws[i];
  const two = ws.slice(i, i + 3).join(' ');
  for (const f of Object.keys(FIXED)) if (ws.slice(i, i + f.split(' ').length).join(' ').toLowerCase() === f.toLowerCase()) {
    const n = f.split(' ').length;
    return { end: i + n, kind: 'adv', sem: FIXED[f], text: ws.slice(i, i + n).join(' '), words: ws.slice(i, i + n) };
  }
  void two;
  const wl = lc(w);
  if (ADV_ORT.includes(wl)) return { end: i + 1, kind: 'adv', sem: 'O', text: wl, words: [w] };
  if (ADV_ZEIT.includes(wl)) return { end: i + 1, kind: 'adv', sem: 'Z', text: wl, words: [w] };
  if (wl === 'bitte') return { end: i + 1, kind: 'bitte', words: [w] };
  if (PRON[wl] && (i > 0 || true)) return { end: i + 1, kind: 'pron', interps: PRON[wl].map(([c, p]) => ({ case: c, person: p, num: p > 3 || p === 6 ? 'pl' : 'sg', cls: 'p' })), words: [w], pron: wl };
  if (NAMES.includes(w)) return { end: i + 1, kind: 'name', interps: ['N', 'A', 'D'].map((c) => ({ case: c, person: 3, num: 'sg', cls: 'p' })), words: [w] };
  if (PREP[wl]) {
    const base = PREP[wl].split(' ');
    const contracted = base.length === 2;
    let ws2 = ws, k = i + 1;
    if (contracted) { ws2 = ws.slice(0, i + 1).concat([base[1] === 'dem' ? 'dem' : 'der'], ws.slice(i + 1)); k = i + 1; }
    const np = parseNP(ws2, k);
    if (!np || !np.interps.some((x) => x.case === 'D')) return null;
    const head = np.nounInfo[0].lemma;
    const prep = contracted ? base[0] : wl;
    let sem;
    if (PREP_TIME_ONLY.includes(prep)) sem = 'Z';
    else if (TIME_N.includes(head) && !(head === 'Schule' || head === 'Essen')) sem = 'Z';
    else if (PLACE_N.includes(head)) sem = 'O';
    else sem = null;
    if (!sem) return null;
    if (sem === 'Z' && !TIME_N.includes(head)) return null;
    if (sem === 'O' && !['in', 'auf', 'an', 'bei'].includes(prep)) return null;
    const used = np.end - (contracted ? 1 : 0);
    return { end: used, kind: 'adv', sem, text: ws.slice(i, used).join(' '), words: ws.slice(i, used), pp: true, head, prep };
  }
  const np = parseNP(ws, i);
  if (np) return { end: np.end, kind: 'np', interps: np.interps, words: np.words, noun: np.noun, nounInfo: np.nounInfo };
  return null;
}

/** Zerlegt Wörter in Satzglieder. Verbformen werden einzeln als Kette gelesen: ‚V‘-Chunks. */
function chunkify(ws, from) {
  const out = [];
  let i = from || 0;
  while (i < ws.length) {
    const w = ws[i];
    const wl = lc(w);
    const c = parseChunk(ws, i);
    if (c) { c.start = i; out.push(c); i = c.end; continue; }
    if (isFinWord(wl) || SEPS.includes(wl) || /^(ge|[a-zäöü]+)[a-zäöüß]*$/.test(wl) && wl === w) {
      out.push({ kind: 'v', word: wl, words: [w], start: i, end: i + 1 });
      i++; continue;
    }
    return { error: `Wort „${w}“ nicht lesbar (Stelle ${i + 1})`, chunks: out };
  }
  return { chunks: out };
}

/* ------------------------------------------------------------------ Prädikat ------------------------------------------------------------------ */
/** fin = gebeugtes Wort (klein), end = zweiter Teil oder null. Rückgabe Liste möglicher Deutungen {inf, person, tense} */
function readVerb(fin, end) {
  const res = [];
  const aux = AUX_FORMS.get(fin) || [];
  const lex = VFORMS.get(fin) || [];
  if (!end) {
    lex.forEach((l) => { if (!SEP_PREFIX[l.inf]) res.push({ inf: l.inf, person: l.person, tense: 'pres' }); });
    return res;
  }
  lex.forEach((l) => { if (SEP_PREFIX[l.inf] && SEP_PREFIX[l.inf] === end) res.push({ inf: l.inf, person: l.person, tense: 'pres' }); });
  aux.forEach((a) => {
    Object.keys(VAL).forEach((inf) => {
      const f = vform(inf);
      if (a.aux === 'haben' && f.pii === end && f.aux !== 's' && inf !== 'gehören') res.push({ inf, person: a.person, tense: 'perf', aux: f.aux });
      if (a.aux === 'sein' && f.pii === end && f.aux === 's') res.push({ inf, person: a.person, tense: 'perf', aux: f.aux });
      if ((a.aux === 'werden' || a.aux === 'modal') && inf === end) res.push({ inf, person: a.person, tense: a.aux === 'werden' ? 'fut' : 'modal' });
    });
  });
  return res;
}

/* ------------------------------------------------------------------ Satzanalyse ------------------------------------------------------------------ */
/** Sinn: Wer kann Subjekt sein? Personen immer; Tiere nur bei Tätigkeiten von Tieren; Dinge nur bei „gehören, gefallen, wachsen“. */

const THING_V = ['gehören', 'gefallen', 'wachsen'];
/* Tiere können als Subjekt jedes Verbs gelesen werden („Die Katze sucht Tom“ – Tom ist dann Akkusativ): so wird jede Doppeldeutigkeit gezählt */
const subjOK = (inf, cls) => cls === 'p' || cls === 't' || (cls === 'd' && THING_V.includes(inf));
/** Alle Rollenverteilungen der Nominalglieder (np/pron/name) auf ein erlaubtes Muster. */
function roleAssignments(nps, verbs) {
  const out = [];
  verbs.forEach((v) => {
    VAL[v.inf].forEach((pat) => {
      const roles = pat.split('');
      if (roles.length !== nps.length) return;
      const perm = (a) => (a.length <= 1 ? [a] : a.flatMap((x, ix) => perm(a.filter((_, j) => j !== ix)).map((r) => [x].concat(r))));
      perm(roles).forEach((assign) => {
        const ok = nps.every((c, idx) => {
          const r = assign[idx];
          return c.interps.some((it) => {
            if (r === 'S') return it.case === 'N' && it.person === v.person && subjOK(v.inf, it.cls);
            if (r === 'A') return it.case === 'A';
            return it.case === 'D' && (it.cls === 'p' || it.cls === 't');
          });
        });
        if (ok) out.push({ v, assign });
      });
    });
  });
  return out;
}

/** Zeitform und Zeitangabe müssen zueinander passen. */
function timeOk(tense, z) {
  if (PRES_ONLY.includes(z) && tense !== 'pres' && tense !== 'modal') return false;
  if (PAST_ONLY.includes(z) && tense !== 'perf') return false;
  if (FUT_ONLY.includes(z) && tense === 'perf') return false;
  if (tense === 'fut' && PAST_ONLY.includes(z)) return false;
  return true;
}

/** Analyse eines Aussagesatzes oder einer Ja/Nein-Frage / eines Fragewortsatzes. ws = Wörter ohne Satzzeichen. */
function analyse(ws0) {
  const ws = normFirst(ws0);
  const capFirst = ws0.length && ws0[0] === ws0[0][0].toUpperCase() + ws0[0].slice(1);
  const errors = [];
  const r = { errors, ws };
  if (!ws.length) { errors.push('leerer Satz'); return r; }
  const w0 = lc(ws[0]);
  let kind;
  if (WORDS_W[w0] && capFirst) kind = 'frageW';
  else if (IMPS.has(w0) && !AUX_FORMS.has(w0) && !(VFORMS.has(w0) && !IMPS.has(w0))) kind = 'auff';
  else if (isFinWord(w0)) kind = 'frageJN';
  else kind = 'aussage';
  r.kind = kind;
  const ch = chunkify(ws, kind === 'frageW' || kind === 'frageJN' || kind === 'auff' ? 1 : 0);
  if (ch.error) { errors.push(ch.error); return r; }
  let chunks = ch.chunks;
  if (kind === 'frageW') chunks = [{ kind: 'w', words: [ws[0]], word: w0, start: 0, end: 1 }].concat(chunks);
  if (kind === 'frageJN') chunks = [{ kind: 'v', word: w0, words: [ws[0]], start: 0, end: 1 }].concat(chunks);
  if (kind === 'auff') chunks = [{ kind: 'imp', word: w0, words: [ws[0]], start: 0, end: 1 }].concat(chunks);
  r.chunks = chunks;
  const vs = chunks.filter((c) => c.kind === 'v' || c.kind === 'imp');
  /* Prädikat: finites Verb an der richtigen Stelle, zweiter Teil als letztes Glied */
  let finIdx;
  if (kind === 'aussage') finIdx = 1; else if (kind === 'frageW') finIdx = 1; else if (kind === 'frageJN') finIdx = 0; else finIdx = 0;
  const fin = chunks[finIdx];
  if (!fin || (fin.kind !== 'v' && fin.kind !== 'imp')) { errors.push(`Satz hat das Verb nicht an der richtigen Stelle (Satzart ${kind})`); return r; }
  if (vs.length > 2 || vs.length < 1) { errors.push(`Verbteile: ${vs.length}`); return r; }
  let end = null;
  if (vs.length === 2) {
    end = vs[1];
    if (vs[0] !== fin) { errors.push('erstes Verbteil nicht an der finiten Stelle'); return r; }
    if (chunks[chunks.length - 1] !== end) { errors.push('zweiter Prädikatsteil nicht am Satzende'); return r; }
  }
  r.fin = fin; r.endPart = end;
  const nps = chunks.filter((c) => c.kind === 'np' || c.kind === 'pron' || c.kind === 'name');
  r.nps = nps;
  r.advs = chunks.filter((c) => c.kind === 'adv');
  if (kind === 'auff') {
    const infs = IMPS.get(fin.word) || [];
    const cand = infs.filter((inf) => (SEP_PREFIX[inf] ? end && end.word === SEP_PREFIX[inf] : !end));
    if (!cand.length) { errors.push('Befehlsform passt nicht zu den Verbteilen'); return r; }
    r.verbs = cand.map((inf) => ({ inf, person: 2, tense: 'imp' }));
    /* kein eigenes Subjekt: Muster ohne S müssen zur Zahl der Nominalglieder passen */
    const ok = cand.some((inf) => VAL[inf].some((p) => p.replace('S', '').length === nps.length));
    if (!ok) errors.push('Zahl der Ergänzungen passt nicht zum Verb (Befehl)');
    r.roleReadings = [];
    return r;
  }
  const vr = readVerb(fin.word, end ? end.word : null);
  if (!vr.length) { errors.push(`Verbform nicht lesbar: ${fin.word}${end ? ' … ' + end.word : ''}`); return r; }
  r.verbs = vr;
  /* Nominalglieder in Rollen */
  const wc = kind === 'frageW' ? chunks[0] : null;
  let npsR = nps;
  if (wc) {
    const wi = { wer: [['N', 'p']], wen: [['A', 'p']], wem: [['D', 'p']], was: [['N', 'd'], ['A', 'd']] }[wc.word];
    if (wi) {
      wc.interps = wi.map(([c, cls]) => ({ case: c, person: 3, num: 'sg', cls }));
      npsR = [wc].concat(nps);
    } else wc.sem = wc.word === 'wo' ? 'O' : 'Z';
  }
  const asg = roleAssignments(npsR, vr);
  r.npsR = npsR;
  r.roleReadings = asg;
  /* Zeitangaben und Zeitformen */
  asg.forEach(() => {});
  return r;
}

/** Rolle jedes Satzglieds nach der (einzigen) Lesart: Liste [{words, role}] in Satzreihenfolge; sonst null mit Fehlern. */
function roles(ws) {
  const a = analyse(ws);
  if (a.errors.length) return { errors: a.errors, a };
  if (a.kind === 'auff') return { errors: ['Rollenanalyse nicht für Befehle'], a };
  const asg = a.roleReadings;
  const errors = [];
  if (!asg.length) { errors.push(`keine gültige Rollenverteilung (Formen/Verb passen nicht): „${ws.join(' ')}“`); return { errors, a }; }
  /* gleiche Rollenverteilung (Verb egal) zählt einmal */
  const uniq = new Map();
  asg.forEach((x) => { const k = x.assign.join(''); if (!uniq.has(k)) uniq.set(k, x); });
  const list = Array.from(uniq.values());
  const tenses = new Set(asg.map((x) => x.v.tense));
  a.tenses = tenses;
  const out = [];
  let ni = 0;
  const chosen = list[0];
  a.chunks.forEach((c) => {
    if (c.kind === 'w' && !c.sem) out.push({ words: c.words, role: chosen.assign[ni++], chunk: c });
    else if (c.kind === 'w') out.push({ words: c.words, role: c.sem, chunk: c });
    else if (c.kind === 'np' || c.kind === 'pron' || c.kind === 'name') out.push({ words: c.words, role: chosen.assign[ni++], chunk: c });
    else if (c.kind === 'adv') out.push({ words: c.words, role: c.sem, chunk: c });
    else if (c === a.fin) out.push({ words: c.words, role: 'P', part: 'fin', chunk: c });
    else if (c === a.endPart) out.push({ words: c.words, role: 'P', part: 'end', chunk: c });
    else if (c.kind === 'bitte') out.push({ words: c.words, role: 'B', chunk: c });
  });
  return { errors, a, list, out, v: chosen.v };
}

/* ------------------------------------------------------------------ Reihenfolge ------------------------------------------------------------------ */
/** Natürliche Wortstellung (streng): Subjekt steht im Mittelfeld direkt nach dem finiten Verb; Fürwort vor Nomen; Dativ vor Akkusativ (Nomen); Zeit vor Ort. */
function naturalOrder(out) {
  const bad = [];
  const finI = out.findIndex((o) => o.part === 'fin');
  const first = out[0];
  const mid = out.slice(finI + 1).filter((o) => o.part !== 'end');
  const isPron = (o) => o.chunk.kind === 'pron';
  const sIdx = mid.findIndex((o) => o.role === 'S');
  // Fürwörter (mir, ihn …) dürfen vor einem Nomen- oder Namen-Subjekt stehen; ein Fürwort-Subjekt steht vor den Fürwort-Objekten
  if (first.role !== 'S' && sIdx > 0) {
    if (!mid.slice(0, sIdx).every(isPron)) bad.push('Subjekt nicht direkt hinter dem Verb');
    else if (isPron(mid[sIdx])) bad.push('Fürwort-Subjekt steht nach einem Fürwort-Objekt');
  }
  if (first.role !== 'S' && sIdx === 0 && !isPron(mid[0]) && mid.slice(1).some((o) => (o.role === 'D' || o.role === 'A') && isPron(o) && o.role !== first.role)) bad.push('Fürwort steht nach dem Nomen-Subjekt');
  // Orts- oder mehrteilige Zeitangabe direkt hinter einem Nomen-Satzglied: als Zusatz zum Nomen lesbar
  for (let i = 1; i < out.length; i++) {
    const o = out[i], q = out[i - 1];
    if (!(o.role === 'O' || (o.role === 'Z' && o.words.length > 1))) continue;
    if (q.part || !q.chunk || q.chunk.kind !== 'np') continue;
    bad.push('Orts-/Zeitangabe direkt hinter einem Nomen: als Zusatz lesbar');
  }
  // „in der Küche meiner Tante“, „nach dem Spiel der Trainerin“, „in den Ferien am See“: auch als ein einziges Satzglied lesbar
  for (let i = 1; i < out.length; i++) {
    const o = out[i], q = out[i - 1], vor = (q.words || []).join(' ').toLowerCase();
    if (o.role === 'D' && /^(der|einer|meiner|deiner)$/i.test(o.words[0]) && ((q.role === 'O' && / /.test(vor) && vor !== 'zu hause') || (q.role === 'Z' && /^(in den ferien|in der pause|nach |vor )/.test(vor)))) bad.push('Wem-Objekt direkt hinter der Angabe: als Genitiv lesbar');
    if (o.role === 'O' && vor === 'in den ferien') bad.push('„in den Ferien“ direkt vor der Ortsangabe: als Zusatz lesbar');
  }
  const pos = (f) => mid.findIndex(f);
  const nonS = mid.filter((o) => o.role !== 'S');
  nonS.forEach((o, i) => nonS.slice(i + 1).forEach((q) => {
    if (!isPron(o) && isPron(q) && (o.role === 'D' || o.role === 'A')) bad.push('Fürwort steht nach einem Nomen');
    if (o.role === 'A' && q.role === 'D' && !isPron(o) && !isPron(q)) bad.push('Akkusativ vor Dativ');
    if (o.role === 'O' && q.role === 'Z') bad.push('Ort vor Zeit');
  }));
  void pos;
  return bad;
}

/* ------------------------------------------------------------------ Aufgaben prüfen ------------------------------------------------------------------ */
const WORD_RE = /[^\s]+/g;
const splitSentence = (s) => (s.match(WORD_RE) || []).map((w) => w.replace(/[.?!]$/, ''));
const ROLE_NAME = { S: 'Subjekt', D: 'Dativobjekt (Wem?)', A: 'Akkusativobjekt (Wen oder was?)', O: 'Ortsangabe (Wo?)', Z: 'Zeitangabe (Wann?)' };
const ROLE_FRAGE = { S: 'Wer oder was?', A: 'Wen oder was?', D: 'Wem?', O: 'Wo?', Z: 'Wann?', P: 'Was tut …?' };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Satzsinn bei Tieren (eigene Tabelle, getrennt von satz-daten.js): wer kann was tun, wo trifft man das Tier an, kein „zu Hause zu“, kein Nomen doppelt. */
const T_VERB = { spielen: 'Hund Katze Maus Hamster', schlafen: 'Hund Katze Pferd Kuh Schaf Esel Igel Maus Hamster Vogel', einschlafen: 'Hund Katze Pferd Kuh Schaf Esel Igel Maus Hamster Vogel', singen: 'Vogel' };
const T_WO = {
  Hund: 'im Garten|im Park|im Wald|auf der Wiese|auf dem Hof|draußen|hier|dort', Katze: 'im Garten|auf der Wiese|auf dem Hof|draußen|hier|dort', Hamster: 'im Garten|draußen|hier|dort',
  Maus: 'im Garten|auf der Wiese|auf dem Hof|im Stall|draußen|hier|dort', Igel: 'im Garten|im Wald|auf der Wiese|draußen|hier|dort', Vogel: 'im Garten|im Park|im Wald|auf der Wiese|auf dem Hof|draußen|hier|dort',
  Frosch: 'am See|im Garten|auf der Wiese|draußen|hier|dort', Fisch: 'am See|hier|dort', Pferd: 'auf der Wiese|auf dem Hof|im Stall|draußen|hier|dort', Kuh: 'auf der Wiese|auf dem Hof|im Stall|draußen|hier|dort',
  Schaf: 'auf der Wiese|auf dem Hof|im Stall|draußen|hier|dort', Esel: 'auf der Wiese|auf dem Hof|im Stall|draußen|hier|dort',
};
/** Zeit, Ort und Verb müssen zusammenpassen (eigene Regeln, getrennt von den Listen der Satzrahmen): „rechnet im Sommer“, „kocht im Zimmer“ … */
const SCHULORT = /klassenzimmer|schulhof|computerraum|musikraum/i, SPORTORT = /sportplatz|sporthalle|stadion|turnhalle/i, FERIENORT = /campingplatz|see$|strand|bergen|wald$|zelt$|lagerfeuer/i;
const DRAUSSEN_V = 'zelten baden beobachten fotografieren entdecken bauen aufbauen'.split(' ');
const NUR_AN = { kochen: /küche|lagerfeuer|campingplatz/i, bestellen: /restaurant/i, ausleihen: /bücherei/i, programmieren: /computerraum|klassenzimmer|zu hause/i, baden: /see$|strand|bad$/i,
  trainieren: SPORTORT, gewinnen: SPORTORT, anfeuern: SPORTORT, überreichen: SPORTORT, reparieren: /werkstatt|keller|zu hause/i, lösen: /klassenzimmer|bücherei/i, rechnen: /klassenzimmer|schule|zu hause/i };
function passt(inf, ort, zeit) {
  const bad = [];
  if (zeit) {
    if (/sommer|winter/.test(zeit) && !DRAUSSEN_V.includes(inf)) bad.push(`„${inf}“ passt nicht zu „${zeit}“`);
    if (/pause|unterricht/.test(zeit) && ort && !SCHULORT.test(ort) && !/draußen|bücherei/.test(ort)) bad.push(`„${zeit}“ passt nicht zu „${ort}“`);
    if (ort && SCHULORT.test(ort) && /samstag|sonntag|wochenende|ferien|sommer|winter|abend/i.test(zeit)) bad.push(`„${ort}“ passt nicht zu „${zeit}“`);
    if (/ (spiel|training)$/i.test(zeit) && ort && !SPORTORT.test(ort) && !/park|hier|dort/.test(ort)) bad.push(`„${zeit}“ passt nicht zu „${ort}“`);
    if (ort && FERIENORT.test(ort) && /unterricht|pause|schule/i.test(zeit)) bad.push(`„${zeit}“ passt nicht zu „${ort}“`);
  }
  if (ort && NUR_AN[inf] && !NUR_AN[inf].test(ort)) bad.push(`„${inf}“ passt nicht zu „${ort}“`);
  return bad;
}
function senseCheck(R, e, ws) {
  const inf = R.v && R.v.inf;
  const nps = R.out.filter((o) => o.chunk && o.chunk.kind === 'np');
  const subj = R.out.find((o) => o.role === 'S' && o.chunk && o.chunk.kind === 'np');
  const ort = R.out.find((o) => o.role === 'O');
  if (subj && subj.chunk.noun && LEMMA.get(subj.chunk.noun) && LEMMA.get(subj.chunk.noun).cls === 't') {
    const tier = subj.chunk.noun;
    if (T_VERB[inf] && !T_VERB[inf].split(' ').includes(tier)) e.push(`Sinn: ${tier} kann nicht „${inf}“ („${ws.join(' ')}“)`);
    if (ort && T_WO[tier] && !T_WO[tier].split('|').includes(lc(ort.words.join(' ')))) e.push(`Sinn: ${tier} nicht „${ort.words.join(' ')}“ („${ws.join(' ')}“)`);
  }
  if (ort && /^zu Hause$/i.test(ort.words.join(' ')) && R.out.some((o) => o.part === 'end' && o.words[0] === 'zu')) e.push(`„zu Hause“ vor dem Verbteil „zu“ („${ws.join(' ')}“)`);
  passt(inf, ort && lc(ort.words.join(' ')), (R.out.filter((o) => o.role === 'Z').map((o) => lc(o.words.join(' '))))[0]).forEach((x) => e.push(`Sinn: ${x} („${ws.join(' ')}“)`));
  const nouns = nps.map((o) => o.chunk.noun).filter(Boolean);
  if (new Set(nouns).size !== nouns.length) e.push(`dasselbe Nomen in zwei Rollen („${ws.join(' ')}“)`);
}
/** Prüft den Satz hinter einer tok-Aufgabe und vergleicht Gliederung und Rollen mit den Etiketten der Aufgabe. */
function checkTok(t, e) {
  const ws = t.tok.map((x) => x.w);
  const R = roles(ws);
  if (R.errors.length) { R.errors.forEach((x) => e.push('Satz: ' + x)); return null; }
  const a = R.a;
  // Wortstellung und Rollen aus den Formen
  if (R.list.length > 1) {
    const first = R.out[0];
    if (first.role !== 'S') e.push(`mehrdeutig (${R.list.length} Lesarten), Objekt steht vorn: „${ws.join(' ')}“`);
    else if (!R.list.every((x) => x.assign.length)) e.push('mehrdeutig');
    else if (R.list.length > 1) e.push(`mehrdeutig (${R.list.length} Lesarten): „${ws.join(' ')}“`);
  }
  // Etiketten der Aufgabe gegen eigene Gliederung
  const mine = R.out.flatMap((o) => o.words.map(() => o.role));
  const theirs = t.tok.map((x) => x.g);
  if (!eq(mine, theirs)) e.push(`Rollen der Wörter: Prüfer ${mine.join('')} ≠ Aufgabe ${theirs.join('')} in „${ws.join(' ')}“`);
  // Satzgliedgrenzen: gleiche Wörter zusammen
  const full = t.full || '';
  const exp = ws.join(' ');
  const got = full.replace(/[.?!]$/, '');
  if (lc(exp) !== lc(got)) e.push(`full ≠ tok: ${full}`);
  if (!/[.?!]$/.test(full)) e.push('Satzzeichen fehlt');
  // Zeitform + Zeitangabe
  const v = R.v;
  const tenses = Array.from(a.tenses);
  const z = R.out.filter((o) => o.role === 'Z').map((o) => o.words.join(' '));
  z.forEach((zt) => { if (!tenses.some((tn) => timeOk(tn, lc(zt)))) e.push(`Zeitangabe „${zt}“ passt nicht zur Zeitform ${tenses}`); });
  // Reihenfolge
  naturalOrder(R.out).forEach((x) => e.push('Wortstellung: ' + x + ` in „${ws.join(' ')}“`));
  senseCheck(R, e, ws);
  // Dativ: nur Lebewesen; Rollen höchstens einmal
  const cnt = {};
  R.out.forEach((o) => { cnt[o.role] = (cnt[o.role] || 0) + 1; });
  Object.keys(cnt).forEach((k) => { if (cnt[k] > 1 && k !== 'P') e.push(`Rolle ${k} mehrfach`); });
  // Ort: Verb mit Ortsangabe, die zum Verb passt, wird vom Generator gesteuert – Plausibilität: Orts-/Zeitangabe nie ohne passendes Nomen (parseChunk)
  void v;
  return R;
}

const checkers = {};
checkers.tap = (t, e, R) => {
  const role = t.target;
  const present = R.out.filter((o) => o.role === role);
  if (!present.length) { e.push(`Rolle ${role} fehlt im Satz`); return; }
  const idx = R.out.flatMap((o, oi) => o.words.map(() => oi));
  const my = []; let wi = 0;
  R.out.forEach((o) => o.words.forEach(() => { if (o.role === role) my.push(wi); wi++; }));
  void idx;
  if (t.ui === 'blocks') {
    if (t.a !== role) e.push(`Antwort ${t.a} ≠ Rolle ${role}`);
    if (new Set(t.opts).size !== t.opts.length) e.push('Wahlmöglichkeiten doppelt');
    if (!t.opts.includes(role)) e.push('richtige Rolle nicht wählbar');
    const nm = { S: 'Subjekt', P: 'Prädikat', D: 'Dativobjekt', A: 'Akkusativobjekt', O: 'Ortsangabe', Z: 'Zeitangabe' }[role];
    if (t.k === 'tap' && !t.q.includes(nm)) e.push(`Frage nennt ${nm} nicht: ${t.q}`);
  } else if (t.ui === 'words') {
    if (!eq(t.a.slice().sort((x, y) => x - y), my)) e.push(`Wörter ${JSON.stringify(t.a)} ≠ ${JSON.stringify(my)}`);
  }
};
checkers.ant = (t, e, R) => {
  const role = t.target;
  const my = []; let wi = 0;
  R.out.forEach((o) => o.words.forEach(() => { if (o.role === role) my.push(wi); wi++; }));
  if (t.ui === 'blocks') { if (t.a !== role) e.push(`Antwort ${t.a} ≠ ${role}`); } else if (!eq(t.a.slice().sort((x, y) => x - y), my)) e.push(`Wörter ${JSON.stringify(t.a)} ≠ ${JSON.stringify(my)}`);
  checkQuestion(t, e, R);
};
function checkQuestion(t, e, R) {
  const q = t.question || '';
  if (!/\?$/.test(q)) e.push('Frage ohne Fragezeichen');
  const qw = splitSentence(q);
  const role = t.target;
  const fw = { S: ['Wer', 'oder', 'was'], A: ['Wen', 'oder', 'was'], D: ['Wem'], O: ['Wo'], Z: ['Wann'], P: ['Was'] }[role];
  if (!fw || !eq(qw.slice(0, fw.length), fw)) { e.push(`Frage beginnt nicht mit ${fw && fw.join(' ')}: ${q}`); return; }
  const rest = qw.slice(fw.length);
  // Die Frage enthält alle Wörter außer dem erfragten Satzglied; das gebeugte Verb richtet sich nach „wer“ (3. Person Einzahl)
  const finW = R.a.fin.word;
  const rv = R.v;
  const sentenceRest = R.out.filter((o) => o.role !== role && o.part !== 'fin').flatMap((o) => o.words);
  if (role === 'P') {
    const first = rest[0];
    if (!['tut', 'tun', 'tue', 'tust', 'geschieht', 'machen', 'macht', 'machst', 'mache', 'tun'].includes(first)) e.push(`Frage nach dem Prädikat: ${q}`);
    return;
  }
  const bag = (x) => x.map((w) => lc(w)).sort().join(' ');
  // finites Verb in der Frage: Subjekt erfragt → 3. Person Einzahl, sonst unverändert
  const verbInQ = rest[0];
  let wantFin = finW;
  if (role === 'S') {
    const base = R.a.endPart ? R.v : R.v;
    wantFin = third(R.a, base);
  }
  if (lc(verbInQ) !== wantFin) e.push(`Verb in der Frage „${verbInQ}“ – erwartet „${wantFin}“: ${q}`);
  if (bag(rest.slice(1)) !== bag(sentenceRest)) e.push(`Frage enthält nicht genau die übrigen Wörter: ${q} gegen ${sentenceRest.join(' ')}`);
  void rv;
}
/** 3. Person Einzahl des finiten Verbs derselben Deutung (für „Wer …?“) */
function third(a, v) {
  if (v.tense === 'pres' || v.tense === 'imp') return vform(v.inf).pr[2];
  if (v.tense === 'perf') return vform(v.inf).aux === 's' ? 'ist' : 'hat';
  if (v.tense === 'fut') return 'wird';
  const m = (AUX_FORMS.get(a.fin.word) || []).find((x) => x.aux === 'modal');
  return MODALS[m.modal][2];
}
checkers.art = (t, e, R) => {
  const role = t.target;
  const my = []; let wi = 0;
  R.out.forEach((o) => o.words.forEach(() => { if (o.role === role) my.push(wi); wi++; }));
  if (!eq(t.mark, my) && !(role === 'P' && eq(t.mark, my))) e.push(`markiert ${JSON.stringify(t.mark)} ≠ Satzglied ${JSON.stringify(my)}`);
  const names = t.opts.filter((o) => o === ROLE_NAME[role] || (role === 'P' && o === 'Prädikat'));
  if (names.length !== 1) e.push(`richtige Bezeichnung ${names.length}-mal unter den Wahlmöglichkeiten`);
  if (t.a !== ROLE_NAME[role] && !(role === 'P' && t.a === 'Prädikat')) e.push(`Antwort ${t.a} ≠ ${ROLE_NAME[role]}`);
  const wanted = (o) => Object.keys(ROLE_NAME).find((k) => ROLE_NAME[k] === o) || (o === 'Prädikat' ? 'P' : null);
  t.opts.forEach((o) => { if (!wanted(o)) e.push(`unbekannte Wahl ${o}`); });
};
checkers.fw = (t, e, R) => {
  const role = t.target;
  const my = []; let wi = 0;
  R.out.forEach((o) => o.words.forEach(() => { if (o.role === role) my.push(wi); wi++; }));
  if (!eq(t.mark, my)) e.push(`markiert ${JSON.stringify(t.mark)} ≠ ${JSON.stringify(my)}`);
  const exp = ROLE_FRAGE[role].replace('Was tut …?', 'Was tut …?');
  if (t.a !== exp && !(role === 'S' && t.a === 'Wer oder was?')) e.push(`Frage ${t.a} ≠ ${exp}`);
  const k = (f) => Object.keys(ROLE_FRAGE).find((x) => ROLE_FRAGE[x] === f);
  t.opts.forEach((o) => { if (!k(o)) e.push(`unbekannte Frage ${o}`); });
  if (t.opts.filter((o) => o === exp).length !== 1) e.push('richtige Frage nicht genau einmal');
};
checkers.teile = (t, e, R) => {
  const n = R.a.endPart ? 2 : 1;
  if (t.a !== (n === 2 ? '2 Teile' : '1 Teil')) e.push(`Teile ${t.a} ≠ ${n}`);
  const my = []; let wi = 0;
  R.out.forEach((o) => o.words.forEach(() => { if (o.role === 'P' && o.part === 'fin') my.push(wi); wi++; }));
  if (!eq(t.mark, my)) e.push(`markiert ${JSON.stringify(t.mark)} (nur das Verb an zweiter Stelle) ≠ ${JSON.stringify(my)}`);
};
checkers.bilde = (t, e, R) => {
  const fin = R.a.fin.words[0], end = R.a.endPart ? R.a.endPart.words[0] : null;
  if (!end) { e.push('bilde: Prädikat hat nur einen Teil'); return; }
  const want = `${fin} … ${end}`;
  if (t.a !== want) e.push(`Antwort ${t.a} ≠ ${want}`);
  const ws = t.tok.map((x) => x.w);
  t.opts.forEach((o) => {
    if (o === want) return;
    const m = o.match(/^(\S+)(?: … (\S+))?$/);
    if (!m) { e.push(`Wahl „${o}“ nicht lesbar`); return; }
    const parts = [m[1]].concat(m[2] ? [m[2]] : []);
    if (!parts.every((p) => ws.includes(p))) e.push(`Wahl „${o}“ enthält Wörter, die nicht im Satz stehen`);
    if (eq(parts, [fin, end])) e.push(`Wahl „${o}“ ist auch richtig`);
  });
  if (t.opts.filter((o) => o === want).length !== 1) e.push('richtige Antwort nicht genau einmal');
};
checkers.anz = (t, e, R) => {
  const n = R.out.filter((o) => o.part !== 'end').length;
  if (t.a !== String(n)) e.push(`Anzahl ${t.a} ≠ ${n}`);
  if (t.opts.filter((o) => o === String(n)).length !== 1) e.push('Anzahl nicht genau einmal unter den Wahlmöglichkeiten');
  if (new Set(t.opts).size !== t.opts.length) e.push('Wahlmöglichkeiten doppelt');
};
checkers.grenz = (t, e, R) => {
  const own = []; let prev = null;
  R.out.forEach((o) => o.words.forEach((_, i) => {
    if (prev !== null) own.push(i > 0 || false);
    prev = o;
  }));
  // Wörter innerhalb eines Satzglieds sind verbunden (true); Grenzen zwischen Gliedern sind false; die beiden Prädikatsteile bleiben getrennt
  const mine = [];
  const ws = [];
  R.out.forEach((o, oi) => o.words.forEach((w, i) => { ws.push({ oi, o }); void w; void i; }));
  for (let i = 1; i < ws.length; i++) mine.push(ws[i].oi === ws[i - 1].oi);
  if (!eq(mine, t.a)) e.push(`Grenzen ${JSON.stringify(t.a)} ≠ ${JSON.stringify(mine)}`);
  // Prädikatsteile dürfen nicht benachbart sein (sonst ist „zusammen / getrennt“ nicht eindeutig)
  for (let i = 1; i < R.out.length; i++) if (R.out[i].role === 'P' && R.out[i - 1].role === 'P') e.push('Prädikatsteile stehen nebeneinander');
};
checkers.vorn = (t, e, R) => {
  const ans = t.a;
  const cands = R.out.filter((o) => o.role !== 'P').map((o) => o.words.join(' '));
  if (!cands.includes(ans)) e.push(`„${ans}“ ist kein Satzglied`);
  if (t.opts.filter((o) => o === ans).length !== 1) e.push('Antwort nicht genau einmal');
  const text = R.out.map((o) => o.words.join(' '));
  t.opts.forEach((o) => {
    if (o === ans) return;
    if (cands.includes(o)) e.push(`Wahl „${o}“ ist auch ein Satzglied`);
    // Nomen-Satzglied + direkt folgende Orts-/Zeitangabe könnte als ein Satzglied (mit Attribut) gelten
    R.out.forEach((x, i) => {
      if (x.role === 'P') return;
      const nx = R.out[i + 1];
      if (nx && nx.role !== 'P' && (nx.role === 'O' || nx.role === 'Z') && o === x.words.concat(nx.words).join(' ')) e.push(`Wahl „${o}“ könnte als Satzglied mit Zusatz gelten`);
    });
    const ow = o.split(' ');
    // Verbteile allein oder mit Anfang: nie ein Satzglied; einzelnes Verbteil am Satzanfang (Verbvoranstellung) vermeiden
    if (ow.length === 1 && R.out.some((x) => x.role === 'P' && x.words[0] === o)) e.push(`Wahl „${o}“ ist ein Verbteil (Voranstellung möglich?)`);
  });
  void text;
};
/** Mögliche Umstellungen: Satzglieder (Chunks) des Quellsatzes bleiben ganz, V2, Satzklammer. */
checkers.wahl = (t, e, R) => {
  const chunks = R.out.map((o) => ({ words: o.words, role: o.role, part: o.part, chunk: o.chunk }));
  const src = t.src.replace(/[.?!]$/, '');
  if (src !== R.out.flatMap((o) => o.words).join(' ') && lc(src) !== lc(R.out.flatMap((o) => o.words).join(' '))) e.push('src ≠ Satz');
  const validSet = (opt) => {
    const w = splitSentence(opt);
    // zerlegen in ganze Satzglieder des Satzes (jedes genau einmal)
    const left = chunks.slice();
    const seq = [];
    let i = 0;
    const lw = w.map(lc);
    while (i < w.length) {
      const k = left.findIndex((c) => c.words.every((cw, j) => lc(cw) === lw[i + j]));
      if (k < 0) return { valid: false, why: 'Satzglied zerrissen oder Wort vertauscht' };
      seq.push(left[k]);
      i += left[k].words.length;
      left.splice(k, 1);
    }
    if (left.length) return { valid: false, why: 'Wörter fehlen' };
    if (seq[1].part !== 'fin') return { valid: false, why: 'Verb nicht an zweiter Stelle' };
    if (seq[0].part) return { valid: false, why: 'Verbteil vorn' };
    const endIdx = seq.findIndex((c) => c.part === 'end');
    if (endIdx >= 0 && endIdx !== seq.length - 1) return { valid: false, why: 'zweiter Prädikatsteil nicht am Ende' };
    // Rollenlesarten der neuen Reihenfolge: eindeutig und gleich der alten
    const a2 = roles(w);
    if (a2.errors.length) return { valid: false, why: 'Satz nicht lesbar: ' + a2.errors[0] };
    const same = a2.out.every((o) => chunks.some((c) => c.role === o.role && eq(c.words.map(lc), o.words.map(lc))));
    if (!same) return { valid: false, why: 'Rollen ändern sich' };
    if (a2.list.length > 1) return { valid: false, why: 'mehrdeutig', ambiguous: true };
    return { valid: true, nat: naturalOrder(a2.out), seq };
  };
  const ans = validSet(t.a);
  if (!ans.valid) e.push(`richtige Antwort ist keine gültige Umstellung: ${ans.why} („${t.a}“)`);
  else if (ans.nat.length) e.push(`richtige Antwort klingt unnatürlich: ${ans.nat.join(', ')} („${t.a}“)`);
  if (lc(t.a.replace(/[.?!]$/, '')) === lc(src)) e.push('Antwort gleich dem Ausgangssatz');
  t.opts.forEach((o) => {
    if (o === t.a) return;
    const v = validSet(o);
    if (v.valid) e.push(`Wahl „${o}“ ist auch eine gültige Umstellung`);
    else if (v.ambiguous) e.push(`Wahl „${o}“ ist mehrdeutig`);
  });
  if (t.opts.filter((o) => o === t.a).length !== 1) e.push('Antwort nicht genau einmal');
};

/* ---------- Satzarten ---------- */
const ART_NAME = { aussage: 'Aussagesatz', frageW: 'Fragesatz', frageJN: 'Fragesatz', auff: 'Aufforderungssatz' };
const SIGN = { aussage: '.', frageW: '?', frageJN: '?', auff: '!' };
function artOf(words) {
  const a = analyse(words);
  return a;
}
function checkSatz(words, e, label) {
  const a = artOf(words);
  a.errors.forEach((x) => e.push(`${label}: ${x}`));
  if (!a.errors.length && a.kind !== 'auff') {
    const R = roles(words);
    R.errors.forEach((x) => e.push(`${label}: ${x}`));
    if (!R.errors.length) {
      if (R.list.length > 1) e.push(`${label}: mehrdeutig`);
      if (a.kind === 'aussage') naturalOrder(R.out).forEach((x) => e.push(`${label}: Wortstellung ${x}`));
      Array.from(a.tenses || []).length && R.out.filter((o) => o.role === 'Z').forEach((o) => { if (!Array.from(a.tenses).some((tn) => timeOk(tn, lc(o.words.join(' '))))) e.push(`${label}: Zeitangabe passt nicht zur Zeitform`); });
    }
  }
  return a;
}
checkers.zeichen = (t, e) => {
  const ws = t.p.s.words.map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w));
  const a = checkSatz(ws, e, 'Satz');
  if (a.errors.length) return;
  const sign = SIGN[a.kind];
  if (t.a !== sign) e.push(`Satzzeichen ${t.a} ≠ ${sign} (Satzart ${a.kind})`);
  const o = t.opts.slice().sort().join('');
  // Aussage und Frage: genau Punkt und Fragezeichen; Befehl: Ausrufezeichen mit Punkt oder Fragezeichen (der Satz verrät sich nicht durch das Paar)
  const okOpts = a.kind === 'auff' ? ['!.', '!?'] : ['.?'];
  if (!okOpts.includes(o)) e.push(`Wahl ${o} (erwartet ${okOpts.join(' oder ')})`);
  if (t.sentence !== ws.join(' ')) e.push('sentence ≠ Satz');
};
function checkArtZ(t, e) {
  const ws = t.p.s.words.map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w));
  const a = checkSatz(ws, e, 'Satz');
  if (a.errors.length) return;
  const name = ART_NAME[a.kind];
  if (t.a !== name) e.push(`Satzart ${t.a} ≠ ${name}`);
  if (t.opts.filter((o) => o === name).length !== 1) e.push('Satzart nicht genau einmal unter den Wahlmöglichkeiten');
  if (new Set(t.opts).size !== t.opts.length) e.push('Wahlmöglichkeiten doppelt');
  if (t.sentence !== ws.join(' ') + (t.p.sign ? SIGN[a.kind] : '')) e.push('Anzeige: Satz mit/ohne Satzzeichen stimmt nicht');
}
function checkWelcher(t, e) {
  const kinds = t.opts.map((o) => {
    const ws = splitSentence(o);
    const a = checkSatz(ws, e, `Wahl „${o}“`);
    return a.errors.length ? null : ART_NAME[a.kind];
  });
  const want = { aussage: 'Aussagesatz', frage: 'Fragesatz', auff: 'Aufforderungssatz' }[t.p.want];
  if (!t.q.includes(want)) e.push(`Frage nennt ${want} nicht: ${t.q}`);
  const hits = kinds.filter((k) => k === want).length;
  if (hits !== 1) e.push(`${hits} Sätze der Art ${want} unter den Wahlmöglichkeiten`);
  if (kinds[t.p.ai] !== want || t.a !== t.opts[t.p.ai]) e.push('Antwortsatz ist nicht der gesuchte');
  if (new Set(t.opts).size !== t.opts.length) e.push('Wahlmöglichkeiten doppelt');
  if (new Set(kinds).size < 2 && kinds.length > 2) e.push('alle Sätze von derselben Art');
}

/** Hauptfunktion */
function check(t) {
  const e0 = [];
  const out = check0(t, e0);
  return out.map((x) => `${t.skill}${t.lv} ${t.k} „${t.full || t.sentence}“ – ${x}`);
}
/* Aufgaben aus den handgeschriebenen Listen (Satzarten ab Stufe 5): eigene Regeln, die Daten werden nicht gelesen */
const BEFEHL = { nimmst: 'Nimm', liest: 'Lies', gibst: 'Gib', hilfst: 'Hilf', wirfst: 'Wirf', räumt: 'Räumt', sprichst: 'Sprich', vergisst: 'Vergiss', trittst: 'Tritt', stellt: 'Stellt' };
const W_FRAGE = /^(Wer|Wem|Was|Wo|Wohin|Wann|Warum|Woran|Wie|Welche)$/;
const VERB_FRAGE = /^(Hast|Hörst|Ist|Fährst|Habt|Kannst|Bist|Fehlt|Hat|Blinkt|Findet|Kennst|Könntest|Würdest|Dürfte|Würden|Könnt|Könntet|Können|Weiß|Seit|Schaffst|Weißt|Möchtest|Siehst|Sind)$/;
const BEFEHL_VORN = /^(Pack|Kommt|Frag|Schau|Lies|Hol|Haltet|Vergiss|Stellt|Ruf|Leg|Sag|Zieh|Such|Bleibt|Rühr|Probier|Trink|Schalte|Beeilt|Mach|Hört|Schreibt|Setzt|Setz|Schließ|Gebt|Zeig|Sprecht|Warte|Passt|Bring|Nimm|Erzähl|Steck|Rechne|Dreht|Gib|Geh|Faltet|Komm|Bleib|Packt|Rück|Öffne|Stell)$/;
const satzzeichen = (s) => { const w = s.split(' ')[0]; return W_FRAGE.test(w) || VERB_FRAGE.test(w) ? '?' : BEFEHL_VORN.test(w) ? '!' : '.'; };
const beutel = (s) => s.toLowerCase().replace(/[.?!]/g, '').split(' ').sort().join(' ');
/* Höfliche Bitten: Wort aus der Aufforderung → woran man die zweite Frage erkennt, die um das Gegenteil oder etwas anderes bittet */
const ZWEITE_BITTE = {
  Kleber: 'wegräumen', Fenster: 'aufmachen', Wartet: 'ohne mich', Skizze: 'meine Skizze', leiser: 'lauter', Hilf: 'allein weiter', Fahrrad: 'putzen', Ruf: 'abholen', Regel: 'ausdenken',
  Schrank: 'aus dem Schrank', Müll: 'trennen', Platz: 'überlassen', Licht: 'anlassen', Fernrohr: 'zurückgeben', Uhrzeit: 'Haltestelle', Hund: 'spazieren', Namen: 'leer lassen', Ball: 'aufpumpen',
  Schuhe: 'anziehen', Foto: 'löschen',
};
const LISTEN = {
  umform(t, e) {
    const ws = t.src.replace(/[.?!]$/, '').split(' '), end = (s) => s.slice(-1);
    if (/Aufforderungssatz/.test(t.q)) {
      if (!BEFEHL[ws[1]] || !/^(Du|Ihr)$/.test(ws[0])) { e.push('umform: Ausgangssatz unbekannt'); return; }
      const soll = [BEFEHL[ws[1]]].concat(ws.slice(2)).join(' ') + '!';
      if (t.a !== soll) e.push(`umform: „${t.a}“ ≠ „${soll}“`);
      t.opts.forEach((o) => { if (o !== t.a && end(o) === '!' && Object.values(BEFEHL).includes(o.split(' ')[0])) e.push(`umform: „${o}“ ist auch richtig`); });
      return;
    }
    const frage = /Fragesatz ohne Fragewort/.test(t.q), z = frage ? '?' : '.';
    // gleiche Wörter, richtiges Zeichen; Frage: das gebeugte Verb (2. Satzglied der Aussage) vorn, Aussage: nicht mehr das Verb vorn
    const ok = (o) => end(o) === z && beutel(o) === beutel(t.src) && o.split(' ')[0].toLowerCase() !== ws[0].toLowerCase() && (!frage || !W_FRAGE.test(o.split(' ')[0]));
    const gut = t.opts.filter(ok);
    if (gut.length !== 1 || gut[0] !== t.a) e.push(`umform: gültig wären ${JSON.stringify(gut)}`);
  },
  zweck(t, e) {
    const s = t.sentence, z = s.slice(-1);
    const soll = z === '!' ? /^Aufforderungssatz/ : z === '.' ? /^Aussagesatz/ : / bitte /.test(s) ? /^Fragesatz: Er bittet/ : /^Fragesatz: Er will/;
    if (satzzeichen(s.slice(0, -1)) !== z) e.push(`zweck: Zeichen in „${s}“`);
    if (t.opts.filter((o) => soll.test(o)).length !== 1 || !soll.test(t.a)) e.push(`zweck: „${s}“ → „${t.a}“`);
  },
  bitte(t, e) {
    const inhalt = (s) => s.toLowerCase().replace(/[.?!]/g, '').split(' ').filter((w) => w.length > 3 && !/^(bitte|könnt|würde|dürfte|kannst|stellst)/.test(w)).map((w) => w.replace(/(en|e|t|st|est)$/, ''));
    if (!/\?$/.test(t.a) || !/ bitte /.test(t.a) || !/!$/.test(t.src)) e.push(`bitte: „${t.a}“ ist keine höfliche Frage`);
    if (!inhalt(t.src).some((w) => inhalt(t.a).some((x) => x.includes(w)))) e.push(`bitte: „${t.a}“ hat mit „${t.src}“ nichts gemeinsam`);
    const auch = t.opts.filter((o) => /\?$/.test(o) && / bitte /.test(o));
    // neben der richtigen genau eine zweite höfliche Frage: sie bittet um das Gegenteil oder etwas anderes
    if (auch.length !== 2) e.push('bitte: Zahl der höflichen Fragen ' + auch.length);
    const zweite = (o) => Object.entries(ZWEITE_BITTE).some(([sache, was]) => t.src.includes(sache) && o.includes(was));
    if (!auch.some((o) => o !== t.a && zweite(o))) e.push('bitte: zweite Bitte unbekannt');
    if (zweite(t.a)) e.push(`bitte: „${t.a}“ bittet um etwas anderes als „${t.src}“`);
  },
  ztext(t, e) {
    const saetze = t.sentence.split(/ \(\d\) ?/).filter(Boolean), soll = saetze.map(satzzeichen).join(' ');
    if (saetze.length !== (t.lv >= 8 ? 4 : 3)) e.push('ztext: Zahl der Sätze ' + saetze.length);
    if (soll !== t.a) e.push(`ztext: „${t.sentence}“ → ${soll} ≠ ${t.a}`);
    const f = (s) => s.replace(/[.!]/g, 'x'); // Punkt und Ausrufezeichen sind oft beide möglich: falsch ist nur, was beim Fragezeichen abweicht
    t.opts.forEach((o) => { if (o !== t.a && f(o) === f(t.a)) e.push(`ztext: ${o} wäre auch vertretbar`); });
  },
};
function check0(t, e) {
  try {
    if (t.skill === 'sgart') {
      if (t.k === 'zeichen') checkers.zeichen(t, e);
      else if (t.k === 'art') checkArtZ(t, e);
      else if (t.k === 'welcher') checkWelcher(t, e);
      else if (LISTEN[t.k]) LISTEN[t.k](t, e);
      else e.push('unbekannte Art ' + t.k);
      return e;
    }
    const R = checkTok(t, e);
    if (!R) return e;
    const f = checkers[t.k];
    if (!f) { e.push('unbekannte Art ' + t.k); return e; }
    f(t, e, R);
  } catch (x) { e.push('Prüfer-Ausnahme: ' + x.stack.split('\n').slice(0, 3).join(' | ')); }
  return e;
}


/* ------------------------------------------------------------------ Datenprüfung ------------------------------------------------------------------ */
/** Vergleicht die Bausteine der Aufgabendatei (SD = LT.k4.sgd) mit den eigenen Tabellen dieser Datei und sucht Doppelte, Lücken und Widersprüche. */
function checkData(SD, VD) {
  const bad = [];
  const CLS = { P: 'p', T: 't', D: 'd' };
  const seen = new Set();
  SD.NOUNS.forEach((n) => {
    if (seen.has(n.sg)) bad.push(`Nomen doppelt: ${n.sg}`);
    seen.add(n.sg);
    const m = LEMMA.get(n.sg);
    if (!m) { bad.push(`Nomen ${n.sg} fehlt in der Prüferliste`); return; }
    if (m.g !== n.gen) bad.push(`${n.sg}: Geschlecht ${n.gen} ≠ ${m.g}`);
    if ((m.pl || null) !== (n.pl || null)) bad.push(`${n.sg}: Mehrzahl ${n.pl} ≠ ${m.pl}`);
    if ((m.dpl || null) !== (n.dpl || null)) bad.push(`${n.sg}: Dativ Plural ${n.dpl} ≠ ${m.dpl}`);
    if (CLS[n.cls] !== m.cls) bad.push(`${n.sg}: Art ${n.cls} ≠ ${m.cls}`);
  });
  SD.NAMES.forEach((n) => { if (!NAMES.includes(n)) bad.push(`Name ${n} fehlt in der Prüferliste`); });
  if (new Set(SD.NAMES).size !== SD.NAMES.length) bad.push('Namen doppelt');
  /* Artikel- und Adjektivtabellen: jede erzeugte Form muss der Prüfer als genau diese Form (Geschlecht/Fall) lesen */
  const GP = { m: 'm', f: 'f', n: 'n', pl: 'p' };
  const CS = ['N', 'A', 'D'];
  Object.keys(SD.DET).forEach((dt) => Object.keys(SD.DET[dt]).forEach((g) => SD.DET[dt][g].forEach((w, c) => {
    const d = DETS.get(w);
    if (!d || !d.ent.some(([gp, cc]) => gp === GP[g] && cc === CS[c])) bad.push(`Artikel ${dt}/${g}/${CS[c]}: „${w}“ stimmt nicht`);
  })));
  Object.keys(SD.ADJEND).forEach((dt) => Object.keys(SD.ADJEND[dt]).forEach((g) => SD.ADJEND[dt][g].forEach((e, c) => {
    const tab = dt === 'def' ? END_WEAK : END_MIX;
    if (tab[GP[g]][CS[c]] !== e) bad.push(`Adjektivendung ${dt}/${g}/${CS[c]}: -${e} ≠ -${tab[GP[g]][CS[c]]}`);
  })));
  Object.keys(SD.ADJ).forEach((c) => { if (!LEMMA.has(c)) bad.push(`Adjektive für unbekanntes Nomen ${c}`); SD.ADJ[c].forEach((a) => { if (!ADJ_STEMS.includes(a)) bad.push(`Adjektiv ${a} fehlt in der Prüferliste`); }); });
  ['FAMILIE', 'EIGEN', 'NUR_SG'].forEach((l) => SD[l].forEach((x) => { if (!LEMMA.has(x)) bad.push(`${l}: Nomen ${x} unbekannt`); }));
  /* Modalverben, Verben mit nur dritter Person, Du-Befehl */
  Object.keys(SD.MODAL).forEach((m) => { if (!eq(SD.MODAL[m], MODALS[m])) bad.push(`Modalverb ${m}: Formen verschieden`); });
  Object.keys(SD.EXTRA).forEach((k) => { if (!THIRD[k] || !eq(SD.EXTRA[k].pr, THIRD[k].pr) || SD.EXTRA[k].pii !== THIRD[k].pii || (SD.EXTRA[k].pre || '') !== (THIRD[k].pre || '')) bad.push(`Verb ${k}: Formen verschieden`); });
  Object.keys(SD.IMP).forEach((inf) => { if (!VAL[inf]) bad.push(`Befehl: ${inf} nicht in der Stelligkeitstabelle`); else if (imperative(inf) !== SD.IMP[inf]) bad.push(`Befehlsform ${inf}: ${SD.IMP[inf]} ≠ ${imperative(inf)}`); });
  /* Orts- und Zeitangaben */
  const dup = (list, what) => { const t = list.map((x) => x[0]); if (new Set(t).size !== t.length) bad.push(what + ' doppelt'); };
  dup(SD.ORT.map((x) => [x]), 'Ortsangabe'); dup(SD.ZEIT, 'Zeitangabe');
  SD.ORT.forEach((t) => { const ws = t.split(' '); const c = parseChunk(ws, 0); if (!c || c.end !== ws.length || c.sem !== 'O') bad.push(`Ortsangabe „${t}“ wird vom Prüfer nicht als Ortsangabe gelesen`); });
  SD.ZEIT.forEach(([t, fl]) => {
    const ws = t.split(' '); const c = parseChunk(ws, 0);
    if (!c || c.end !== ws.length || c.sem !== 'Z') { bad.push(`Zeitangabe „${t}“ wird vom Prüfer nicht als Zeitangabe gelesen`); return; }
    const own = { p: timeOk('pres', lc(t)) && timeOk('modal', lc(t)), f: timeOk('perf', lc(t)), u: timeOk('fut', lc(t)) };
    fl.split('').forEach((x) => { if (!own[x]) bad.push(`Zeitangabe „${t}“ mit Zeitform ${x} – der Prüfer hält das für falsch`); });
  });
  const zeiten = new Set(SD.ZEIT.map((x) => x[0]));
  Object.keys(SD.WANN).forEach((g) => SD.WANN[g].forEach((t) => { if (!zeiten.has(t)) bad.push(`Zeitgruppe ${g}: „${t}“ fehlt in SD.ZEIT`); }));
  /* Satzrahmen */
  const keys = new Set();
  const vdIdx = new Map((VD.VERBS || []).map((v) => [v.inf, v]));
  SD.FRAMES.forEach((fr, i) => {
    const key = JSON.stringify([!!fr.alt, fr.inf, fr.s, fr.a, fr.d]);
    if (keys.has(key)) bad.push(`Rahmen ${i} (${fr.inf}) doppelt`);
    keys.add(key);
    if (!VAL[fr.inf]) { bad.push(`Rahmen ${fr.inf}: nicht in der Stelligkeitstabelle des Prüfers`); return; }
    const pat = 'S' + (fr.d.length ? 'D' : '') + (fr.a.length ? 'A' : '');
    if (!VAL[fr.inf].includes(pat)) bad.push(`Rahmen ${fr.inf}: Muster ${pat} nicht erlaubt (${VAL[fr.inf]})`);
    if (!vdIdx.has(fr.inf) && !SD.EXTRA[fr.inf]) bad.push(`Rahmen ${fr.inf}: Verb fehlt in der Verbtabelle`);
    fr.s.forEach((x) => { if (x.length > 1 && !LEMMA.has(x)) bad.push(`Rahmen ${fr.inf}: Subjekt ${x} unbekannt`); });
    fr.a.concat(fr.d).forEach((x) => { if (!LEMMA.has(x)) bad.push(`Rahmen ${fr.inf}: Nomen ${x} unbekannt`); });
    fr.d.forEach((x) => { const m = LEMMA.get(x); if (m && m.cls === 'd') bad.push(`Rahmen ${fr.inf}: Dativobjekt ${x} ist kein Lebewesen`); });
    fr.s.filter((x) => x.length === 1).forEach((x) => { if (!'PTD'.includes(x)) bad.push(`Rahmen ${fr.inf}: Subjektklasse ${x}`); });
    if (!fr.alt) {
      fr.wer.forEach((x) => { if (!LEMMA.has(x)) bad.push(`Rahmen ${fr.inf}: Nomen ${x} unbekannt`); });
      fr.wo.forEach((t) => { if (!SD.ORT.includes(t)) bad.push(`Rahmen ${fr.inf}: Ortsangabe „${t}“ gibt es nicht`); });
      if (fr.wann && !SD.WANN[fr.wann]) bad.push(`Rahmen ${fr.inf}: Zeitgruppe ${fr.wann} gibt es nicht`);
      (fr.wo.length ? fr.wo : [null]).forEach((o) => (SD.WANN[fr.wann] || [null]).forEach((z) => passt(fr.inf, o, z).forEach((x) => bad.push(`Rahmen ${i} (${fr.inf}): ${x}`))));
    }
    if (SEP_PREFIX[fr.inf] && !(vform(fr.inf).pre === SEP_PREFIX[fr.inf])) bad.push(`Rahmen ${fr.inf}: Vorsilbe ${vform(fr.inf).pre} ≠ ${SEP_PREFIX[fr.inf]}`);
  });
  /* keine Karteileichen: jede Orts- und Zeitangabe und jedes Nomen wird gebraucht */
  SD.ORT.forEach((t) => { if (!SD.FRAMES.some((fr) => !fr.alt && fr.wo.includes(t))) bad.push(`Ortsangabe „${t}“ wird von keinem Rahmen benutzt`); });
  SD.ZEIT.forEach(([t]) => { if (!Object.values(SD.WANN).some((l) => l.includes(t))) bad.push(`Zeitangabe „${t}“ steht in keiner Zeitgruppe`); });
  const used = new Set(SD.FRAMES.flatMap((fr) => fr.s.concat(fr.a, fr.d, fr.wer || [])));
  SD.NOUNS.forEach((n) => { if (!used.has(n.sg) && !used.has(CLS_LETTER[n.cls])) bad.push(`Nomen ${n.sg} wird in keinem Rahmen gebraucht`); });
  return bad;
}
const CLS_LETTER = { P: 'P', T: 'T', D: 'D' };

module.exports = { checkData, check, analyse, roles, naturalOrder, senseCheck, passt, LEX, LEMMA, VAL, imperative, vform };
