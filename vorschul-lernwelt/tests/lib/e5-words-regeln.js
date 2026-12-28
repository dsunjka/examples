/* Eigene Regeln zur Nachprüfung der Station „Words“ (js/games/gym/e5-words-*.js), ohne Code oder Daten der Station:
   Zahlwörter, Ordnungszahlen, Uhrzeiten (Englisch und Deutsch), Datum, Mehrzahl, Verbformen, a/an, feste Wendungen (welches Verb passt),
   gleich klingende Wörter, ein kleines zweites Wörterbuch und Löser für die englischen Sachaufgaben und Zeiträtsel. */
const E = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const Z = 'ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const X = {};

/** Tabelle 1 … 999: Zahl → Wort, mit Bindestrich und „and“ */
X.WORT = [''];
for (let i = 1; i < 1000; i++) {
  if (i < 20) X.WORT[i] = E[i - 1];
  else if (i < 100) X.WORT[i] = i % 10 ? Z[(i - (i % 10)) / 10 - 1] + '-' + E[(i % 10) - 1] : Z[i / 10 - 1];
  else X.WORT[i] = X.WORT[(i - (i % 100)) / 100] + ' hundred' + (i % 100 ? ' and ' + X.WORT[i % 100] : '');
}
const NACH = new Map(X.WORT.map((w, i) => [w, i]).filter((x) => x[1]));
X.zahl = (w) => (NACH.has(String(w).toLowerCase()) ? NACH.get(String(w).toLowerCase()) : null);
const UNREG = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
X.ordnung = (n) => { const t = X.WORT[n].split('-'), l = t.pop(); t.push(UNREG[l] || (l.endsWith('y') ? l.slice(0, -1) + 'ieth' : l + 'th')); return t.join('-'); };
/** Endung aus den letzten zwei Buchstaben des Worts */
X.kurz = (n) => n + X.ordnung(n).slice(-2);

/* ---- Uhrzeit ---- */
X.uhr = (t) => {
  const m = t % 60;
  const std = (x) => X.WORT[((x + 11) % 12) + 1], hh = Math.floor(t / 60);
  if (!m) return std(hh) + ' o’clock';
  if (m === 15) return 'quarter past ' + std(hh);
  if (m === 30) return 'half past ' + std(hh);
  if (m === 45) return 'quarter to ' + std(hh + 1);
  return m < 30 ? X.WORT[m] + ' past ' + std(hh) : X.WORT[60 - m] + ' to ' + std(hh + 1);
};
/** englische Uhrzeit in Worten → Minuten (alle 144 Fünferzeiten durchsuchen) */
X.liesUhr = (s) => { for (let t = 0; t < 720; t += 5) if (X.uhr(t) === s) return t; return null; };
const DE = 'eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf'.split(' ');
X.deUhr = (s) => {
  let m = /^(\S+) Uhr$/.exec(s);
  const std = (w) => (w === 'ein' ? 1 : DE.indexOf(w) + 1);
  if (m) return (std(m[1]) % 12) * 60;
  m = /^(?:(fünf|zehn|zwanzig|Viertel) (vor|nach) )?(halb )?(\S+)$/.exec(s);
  if (!m || !std(m[4])) return null;
  const d = m[1] ? { fünf: 5, zehn: 10, zwanzig: 20, Viertel: 15 }[m[1]] * (m[2] === 'vor' ? -1 : 1) : 0;
  return ((std(m[4]) % 12) * 60 - (m[3] ? 30 : 0) + d + 720) % 720;
};
/** Uhr aus der Zeichnung ablesen: dicker roter Zeiger = Stunden, dünner blauer = Minuten */
X.zeiger = (svg) => {
  const w = (farbe) => { const m = new RegExp(`<path d="M60 60 L([-\\d.]+) ([-\\d.]+)" stroke="${farbe}"`).exec(svg); return m && ((Math.atan2(Number(m[1]) - 60, 60 - Number(m[2])) * 180) / Math.PI + 360) % 360; };
  const h = w('#c0392b'), m = w('#1c5fa8');
  if (h == null || m == null) return null;
  const min = Math.round(m / 6) % 60, std = Math.round((h - min / 2) / 30 + 12) % 12;
  return Math.abs((((std * 30 + min / 2 - h + 540) % 360) - 180)) < 1.5 ? std * 60 + min : null;
};

/* ---- Kalender ---- */
X.TAGE = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ');
X.MONATE = 'January February March April May June July August September October November December'.split(' ');
X.DE_MONATE = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' ');
X.DE_TAGE = 'Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag'.split(' ');
/** at / in / on nach der Art der Zeitangabe */
X.praep = (ex) => {
  const z = ex.split('___ ')[1].replace(/\.$/, '');
  if (/^(night|midnight|noon|lunchtime)$/.test(z) || /o’clock|past|\bto\b/.test(z)) return 'at';
  if (X.TAGE.some((t) => z.startsWith(t)) || /birthday|\bof\b|\bday\b/.test(z)) return 'on';
  if (/^\d{4}$|^(spring|summer|autumn|winter)$|^the (morning|afternoon|evening)$|holidays$/.test(z) || X.MONATE.includes(z)) return 'in';
  return null;
};

/* ---- Mehrzahl: eigene Liste der Ausnahmen, sonst Regel ---- */
const PL = { man: 'men', woman: 'women', child: 'children', foot: 'feet', tooth: 'teeth', goose: 'geese', mouse: 'mice', snowman: 'snowmen', policeman: 'policemen', grandchild: 'grandchildren', sheep: 'sheep', deer: 'deer', fish: 'fish' };
const FV = 'knife shelf leaf wolf half wife thief scarf calf loaf life'.split(' ');
const OES = 'potato tomato hero'.split(' ');
X.mehrzahl = (w) => PL[w] || (FV.includes(w) ? w.replace(/fe?$/, 'v') + 'es' : /[bcdfghjklmnpqrstvwxz]y$/.test(w) ? w.replace(/y$/, 'ies') : /(s|x|z|ch|sh)$/.test(w) || OES.includes(w) ? w + 'es' : w + 's');

/* ---- Verbformen ---- */
const S = { do: 'does', go: 'goes', have: 'has', be: 'is' };
X.formen = (v) => ({ b: v, s: S[v] || (/(ss|sh|ch|x)$/.test(v) ? v + 'es' : /[bcdfghjklmnpqrstvwxz]y$/.test(v) ? v.replace(/y$/, 'ies') : v + 's'), i: v === 'be' ? 'being' : /[^e]e$/.test(v) ? v.slice(0, -1) + 'ing' : /^(get|put|run)$/.test(v) ? v + v.slice(-1) + 'ing' : v + 'ing' });
/** Welche Form verlangt der Satz vor der Lücke? 'b' | 's' | 'i' */
X.verlangt = (davor) => {
  const d = davor.replace(/\s+$/, '');
  if (/(’re|’m|\bis|\bare|\bam)$/.test(d) || /(’re|’m)$/.test(d)) return 'i';
  if (!d || /[.!?]$|\b(please|Please|don’t|Don’t|now|Now|and|just|or you’ll|to|can|Can you|Can I|Who can|can already|Let’s|we|We|I|you|you can|She can)$/.test(d) || /\bI’ll$|you’ll$/.test(d)) return 'b';
  if (/\b(I|We|we|you|They) (often|always|never|usually)$/.test(d)) return 'b';
  if (/\b(He|She|he|she|it|Dad|Grandpa|Grandma|Ben|My \w+|My little \w+|Our teacher|My aunt)( (never|always|often|already))?$/.test(d)) return 's';
  return null;
};

/* ---- a oder an ---- */
X.an = (w) => { const x = w.toLowerCase(); return /^(hour|honest)/.test(x) || (/^[aeiou]/.test(x) && !/^(uni|use|euro|one\b)/.test(x)); };

/* ---- feste Wendungen: welche Verben gehen (eigene Liste) ---- */
X.WENDUNG = {};
`do: homework, the shopping, the washing-up, judo, an experiment, your best
make: a mistake, breakfast, your bed, friends, a noise, a cake, a wish, fun of him
take: photos, a photo, the bus, the dog for a walk, a break, care of the rabbits, your time, off your shoes, a shower, a look
have: breakfast, a shower, fun, a party, a look, a cold, a picnic, a break
go: swimming, to bed, for a walk, on holiday, by train, home, shopping, skiing
play: the piano, cards, tricks on me, football, hide-and-seek, chess, the guitar
ride: a bike, a horse, a pony, a camel, a donkey, a scooter, the bus
drive: a car
watch: TV, a film
see: a film, friends
listen: to music, to the teacher, to this song
get: up, dressed, on the bus, ready for school, the bus, breakfast, home, to bed, a cold
put: on your coat, on the light
tell: a story, a joke, the time, the truth, a lie, me your name, us a story
say: hello, sorry, goodbye, thank you
ask: a question
pose: a question
brush: your teeth
clean: your teeth, your room
tidy: your room
clean up: your room
tidy up: your room
lay: the table
set: the table
feed: the cat
turn: on the light, off the TV
switch: on the light, off the TV
look: for my glasses, after my hamster, at this photo
search: for my glasses
hunt: for my glasses
have a look: at this photo
take a look: at this photo
wait: for the bus
spend: money
meet: friends
meet up with: friends
learn: by heart
keep: a secret
pay: attention
catch: a cold, the bus
send: a message
write: a message
cross: the road
prepare: breakfast
cook: breakfast
eat: breakfast
bake: a cake
find: friends
practise: judo
practice: judo
carry out: an experiment
conduct: an experiment
run: an experiment
host: a party
meet with: friends
read: the time
fix: breakfast
try: your best
throw: a party
give: a party, your best
hold: a party
go for: a picnic
go on: a picnic
travel: by train
walk: home
jump: on the bus
hop: on the bus
step: on the bus
climb: on the bus`.split('\n').forEach((z) => { const [v, l] = z.split(': '); l.split(', ').forEach((r) => { (X.WENDUNG[r] = X.WENDUNG[r] || []).push(v); }); });

/* ---- ganze Wendung in der Lücke des Beispielsatzes (Stufe 8), eigene Liste: Anfang des Satzes → [muss gelten], [darf nicht gelten] ---- */
X.SATZ = [
  ['I ___ twice a day.', ['brush my teeth', 'clean my teeth'], ['brush your teeth', 'brush the teeth', 'brush teeth', 'brushes my teeth']],
  ['I ___ every morning.', ['make my bed', 'make the bed'], ['make your bed', 'do my bed', 'makes my bed']],
  ['I ___ every Saturday.', ['tidy my room', 'tidy up my room', 'tidy my room up', 'clean my room', 'clean up my room'], ['tidy your room', 'tidies my room', 'tidy my rooms']],
  ['I ___ before dinner.', ['do my homework', 'do homework'], ['do your homework', 'make my homework', 'do my homeworks', 'does my homework']],
  ['I ___ every day.', ['send my grandma a message', 'send a message to my grandma', 'send my grandmother a message', 'send my granny a message', 'send my grandma a text', 'send my grandma a text message', 'text my grandma', 'write my grandma a message'], ['send a message', 'send your grandma a message', 'send my grandma message', 'sends my grandma a message']],
  ['Dad ___ on Saturdays.', ['does the shopping', 'goes shopping'], ['do the shopping', 'go shopping', 'makes the shopping']],
  ['On Saturdays we often ___ in town.', ['go shopping', 'do the shopping'], ['goes shopping', 'make shopping']],
  ['I ___ to school.', ['ride my bike', 'ride a bike', 'ride my bicycle', 'cycle', 'go by bike'], ['drive my bike', 'ride your bike', 'rides my bike']],
  ['I ___ after school.', ['take the dog for a walk', 'take my dog for a walk', 'walk the dog', 'go for a walk with the dog'], ['go the dog for a walk', 'take your dog for a walk', 'walks the dog']],
  ['Our teacher ___ every Friday.', ['tells a joke', 'tells us a joke'], ['tell a joke', 'says a joke']],
  ['Grandma ___ every evening.', ['tells us a story'], ['tells a story', 'tell us a story', 'says us a story']],
  ['I often ___.', ['make the same mistake', 'make the same mistakes'], ['make a mistake', 'do the same mistake', 'makes the same mistake']],
  ['Goodbye, and ___ at the party!', ['have fun', 'have a good time', 'have a great time', 'enjoy yourself'], ['make fun', 'has fun']],
  ['You broke the vase. Now ___!', ['say sorry', 'say you’re sorry', 'say you\'re sorry', 'say you are sorry', 'apologise', 'apologize'], ['tell sorry', 'says sorry']],
  ['On Sundays Dad ___ for us.', ['makes breakfast', 'makes our breakfast', 'prepares breakfast'], ['make breakfast', 'has breakfast']],
  ['In Britain you can ___ when you’re seventeen.', ['drive a car', 'drive'], ['ride a car', 'drives a car']],
  ['Close your eyes and ___!', ['make a wish', 'wish for something'], ['do a wish']],
  ['On Fridays we ___.', ['go swimming', 'go for a swim'], ['make swimming', 'goes swimming']],
  ['In summer we often ___ by the river.', ['have a picnic', 'have picnics', 'go for a picnic'], ['make a picnic', 'has a picnic']],
  ['My brother never ___.', ['does the washing-up', 'does the washing up', 'does the dishes', 'washes the dishes', 'washes up'], ['do the washing-up', 'do the dishes', 'wash the dishes', 'wash up', 'makes the dishes']],
  ['My aunt ___ of clouds.', ['takes photos', 'takes pictures', 'takes photographs'], ['take photos', 'take pictures', 'makes photos']],
  ['Can I ___ at your photos?', ['have a look', 'take a look', 'look'], ['make a look', 'has a look']],
  ['Look left and right before you ___.', ['cross the road', 'cross the street', 'go across the road'], ['go the road', 'crosses the road']],
  ['After school I ___ in the park.', ['meet my friends', 'see my friends', 'meet up with my friends'], ['meet your friends', 'meets my friends', 'make my friends']],
  ['He ___ on comics.', ['spends all his money'], ['spends money', 'spend all his money', 'spends all my money', 'gives all his money']],
];

/* ---- gleich klingende Wörter ---- */
X.GLEICH = 'there their they’re|its it’s|your you’re|to too two|wear where|hear here|know no|buy by bye|sun son|write right|meet meat|see sea|four for|week weak|our hour|whose who’s|piece peace|pair pear|flower flour|eye i|tail tale|eight ate|one won|wood would'.split('|').map((x) => x.split(' '));

/* ---- zweites Wörterbuch (eigene Auswahl) ---- */
X.BUCH = {};
'aunt Tante|uncle Onkel|daughter Tochter|son Sohn|nephew Neffe|niece Nichte|husband Ehemann|wife Ehefrau|twins Zwillinge|neighbour Nachbar|surname Nachname|guest Gast|jacket Jacke|coat Mantel|skirt Rock|shirt Hemd|dress Kleid|trousers Hose|gloves Handschuhe|scarf Schal|belt Gürtel|tie Krawatte|pocket Hosentasche|button Knopf|sleeve Ärmel|zip Reißverschluss|glasses Brille|hat Hut|suit Anzug|umbrella Regenschirm|kitchen Küche|roof Dach|wall Wand|floor Fußboden|key Schlüssel|mirror Spiegel|stairs Treppe|wardrobe Kleiderschrank|shelf Regal|fridge Kühlschrank|cooker Herd|oven Backofen|carpet Teppich|curtains Vorhänge|towel Handtuch|blanket Wolldecke|pillow Kopfkissen|attic Dachboden|cellar Keller|ceiling Zimmerdecke|drawer Schublade|fence Zaun|bin Mülleimer|bread Brot|potato Kartoffel|onion Zwiebel|mushroom Pilz|cherry Kirsche|peas Erbsen|strawberry Erdbeere|raspberries Himbeeren|peach Pfirsich|pumpkin Kürbis|cucumber Gurke|cauliflower Blumenkohl|spinach Spinat|ham Schinken|lettuce Kopfsalat|cream Sahne|fork Gabel|knife Messer|spoon Löffel|plate Teller|bowl Schüssel|bottle Flasche|chips Pommes frites|crisps Kartoffelchips|teacher Lehrer|pupil Schüler|pencil Bleistift|ruler Lineal|scissors Schere|glue Klebstoff|homework Hausaufgaben|break Pause|answer Antwort|question Frage|timetable Stundenplan|rubber Radiergummi|library Bücherei|mistake Fehler|language Sprache|dictionary Wörterbuch|report Zeugnis|paintbrush Pinsel|bike Fahrrad|chess Schach|kite Drachen|tent Zelt|violin Geige|drums Schlagzeug|trumpet Trompete|recorder Blockflöte|choir Chor|helmet Helm|horse Pferd|sheep Schaf|duck Ente|rabbit Kaninchen|snake Schlange|bee Biene|squirrel Eichhörnchen|hedgehog Igel|tortoise Schildkröte|owl Eule|bat Fledermaus|butterfly Schmetterling|snail Schnecke|whale Wal|shark Hai|seal Robbe|donkey Esel|goose Gans|pigeon Taube|fly Fliege|goat Ziege|ladybird Marienkäfer|jellyfish Qualle|lizard Eidechse|mole Maulwurf|eagle Adler|caterpillar Raupe|paw Pfote|feather Feder|wing Flügel|cage Käfig|island Insel|mountain Berg|valley Tal|desert Wüste|border Grenze|coast Küste|passport Reisepass|Germany Deutschland|Austria Österreich|Switzerland Schweiz|Greece Griechenland|Hungary Ungarn|Croatia Kroatien|Bavaria Bayern|spring Frühling|autumn Herbst|week Woche|month Monat|year Jahr|season Jahreszeit|midnight Mitternacht|yesterday gestern|tomorrow morgen|birthday Geburtstag|hour Stunde|Easter Ostern'.split('|').forEach((x) => { const i = x.indexOf(' '); X.BUCH[x.slice(0, i)] = x.slice(i + 1); });
X.MONATE.forEach((m, i) => { X.BUCH[m] = X.DE_MONATE[i]; });
X.TAGE.forEach((m, i) => { X.BUCH[m] = X.DE_TAGE[i]; });

/* ---- Löser für Textaufgaben: Zahlwörter im Text finden, dann nach dem Inhalt rechnen ---- */
const zahlenIm = (s) => { // längste Zahlwörter zuerst
  const out = []; let rest = s.toLowerCase().replace(/[.,?!;:]/g, ' ').split(/\s+/);
  while (rest.length) { let n = 0; for (let k = Math.min(5, rest.length); k; k--) if (NACH.has(rest.slice(0, k).join(' '))) { n = k; break; } if (n) { out.push(NACH.get(rest.slice(0, n).join(' '))); rest = rest.slice(n); } else rest = rest.slice(1); }
  return out;
};
X.zahlenIm = zahlenIm;
X.sach = (s) => {
  const z = zahlenIm(s), [a, b, c] = z;
  if (/girls and .* boys/.test(s)) return a + b - c;
  if (/stickers/.test(s)) return a + c - b;
  if (/ticket/.test(s)) return a + a + b + b + b; // zwei Erwachsene, drei Kinder
  if (/bags/.test(s)) { let n = 0; for (let i = 0; i < a; i++) n += b; return n - c; }
  if (/grandma is ten times/.test(s)) return a * 10 - b * 10;
  if (/pages every day/.test(s)) { let n = a; for (let i = 0; i < c; i++) n -= b; return n; }
  if (/cows/.test(s)) return (a + a + b) * 2;
  if (/pizza/.test(s)) return z[z.length - 1] - a - a - b;
  if (/cinema/.test(s)) { let n = 0; for (let i = 0; i < b; i++) n += a; return n - c; }
  if (/Ben runs/.test(s)) { let n = 0; for (let d = 0; d < b * 7; d++) n += a; return n; }
  if (/together/.test(s)) return a + (a - b);
  if (/two cars/.test(s)) { let n = 0, r = a - b; while (r > 0) { r -= 2; n++; } return r ? null : n; }
  return null;
};
const DAUER = { 'twenty minutes': 20, 'half an hour': 30, 'forty minutes': 40, 'three quarters of an hour': 45, 'an hour': 60, 'an hour and a half': 90, 'two hours': 120, 'an hour and ten minutes': 70 };
/** Zeiträtsel → { uhr } | { tag } | { zahl } | { datum: [Tag, Monat] } */
X.zeitraetsel = (s) => {
  let m = /starts at (.+?)\. It is (.+?) long\. What time does it finish/.exec(s);
  if (m) { let t = X.liesUhr(m[1]); for (let i = 0; i < DAUER[m[2]]; i += 5) t = (t + 5) % 720; return { uhr: t }; }
  m = /leaves at (.+?)\. I need (.+?) to get to the (?:station|bus stop|harbour)\. What time do I have to leave home\?/.exec(s);
  if (m) return { uhr: (X.liesUhr(m[1]) - DAUER[m[2]] + 1440) % 720 };
  m = /watch says (.+?), but it is (\S+) minutes (fast|slow)/.exec(s);
  if (m) return { uhr: (X.liesUhr(m[1]) + (m[3] === 'slow' ? 1 : -1) * X.zahl(m[2]) + 720) % 720 };
  m = /^Today is (\w+day)\. .* in (\w+) days/.exec(s);
  if (m) return { tag: X.TAGE[(X.TAGE.indexOf(m[1]) + X.zahl(m[2])) % 7] };
  m = /^(The day before yesterday was|Yesterday was|Tomorrow is) (\w+)\. What day (?:is|was) (tomorrow|the day after tomorrow|the day before yesterday)\?/.exec(s);
  if (m) { const heute = X.TAGE.indexOf(m[2]) + { 'The day before yesterday was': 2, 'Yesterday was': 1, 'Tomorrow is': -1 }[m[1]]; return { tag: X.TAGE[(heute + { tomorrow: 1, 'the day after tomorrow': 2, 'the day before yesterday': -2 }[m[3]] + 14) % 7] }; }
  m = /birthday is (\w+) months (before|after) (\w+)\./.exec(s);
  if (m) return { tag: X.MONATE[(X.MONATE.indexOf(m[3]) + (m[2] === 'after' ? 1 : -1) * X.zahl(m[1]) + 12) % 12] };
  m = /^Today is the (\S+) of (\w+)\. The test is in (\w+) days/.exec(s);
  if (m) { let d = 1; while (X.ordnung(d) !== m[1]) d++; const x = new Date(Date.UTC(2025, X.MONATE.indexOf(m[2]), d + X.zahl(m[3]))); return { datum: [x.getUTCDate(), X.MONATE[x.getUTCMonth()]] }; }
  m = /^It’s (.+?)\. The bus leaves at (.+?)\. How many minutes/.exec(s);
  if (m) return { zahl: (X.liesUhr(m[2]) - X.liesUhr(m[1]) + 720) % 720 };
  return null;
};
module.exports = X;
