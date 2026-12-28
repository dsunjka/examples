/* ==========================================================================
   Station „Time Machine 5“ (E5.3, Klasse 5): Verbtabelle, Personen, Wortgruppen und Signalwörter. Alles selbst geschrieben, britisches Englisch.
   LT.gym.e5time = { daten, … }. Weitere Texte: e5-time-saetze.js. Formen, Erklärungen: e5-time-formen.js. Erzeuger: e5-time-tasks.js.
   Prüfung: node tests/lint-e5-time.js (rechnet die Formtabelle mit eigenen Regeln nach, tests/lib/e5-time-regeln.js).
   ========================================================================== */
(function () {
  'use strict';
  const G = window.LT.gym;
  const T = (G.e5time = G.e5time || {});
  const D = (T.daten = T.daten || {});

  /* ---------------- Formtabelle ----------------
     Grundform  he/she/it  -ing-Form  simple past [Partizip, nur wenn anders als simple past] | deutsch
     Zwei gültige Schreibungen oder Formen: mit / getrennt, die erste wird gezeigt. */
  D.regeltext = `
answer answers answering answered|beantworten
arrive arrives arriving arrived|ankommen
ask asks asking asked|fragen
bake bakes baking baked|backen
bark barks barking barked|bellen
believe believes believing believed|glauben
belong belongs belonging belonged|gehören
boil boils boiling boiled|kochen
borrow borrows borrowing borrowed|ausleihen
breathe breathes breathing breathed|atmen
brush brushes brushing brushed|putzen, bürsten
call calls calling called|rufen
camp camps camping camped|zelten
carry carries carrying carried|tragen
change changes changing changed|ändern
chase chases chasing chased|jagen, hinterherlaufen
chat chats chatting chatted|plaudern
chop chops chopping chopped|klein schneiden
clap claps clapping clapped|klatschen
clean cleans cleaning cleaned|putzen
climb climbs climbing climbed|klettern
close closes closing closed|schließen
collect collects collecting collected|sammeln
cook cooks cooking cooked|kochen
copy copies copying copied|nachmachen, abschreiben
crash crashes crashing crashed|abstürzen, zusammenstoßen
cross crosses crossing crossed|überqueren
cry cries crying cried|weinen
cycle cycles cycling cycled|Rad fahren
dance dances dancing danced|tanzen
decorate decorates decorating decorated|schmücken
disappear disappears disappearing disappeared|verschwinden
discover discovers discovering discovered|entdecken
drop drops dropping dropped|fallen lassen
dry dries drying dried|abtrocknen
empty empties emptying emptied|ausräumen
enjoy enjoys enjoying enjoyed|genießen
explore explores exploring explored|erforschen
finish finishes finishing finished|fertig machen
fix fixes fixing fixed|reparieren
flow flows flowing flowed|fließen
follow follows following followed|folgen
guess guesses guessing guessed|raten
hate hates hating hated|hassen, gar nicht mögen
help helps helping helped|helfen
hike hikes hiking hiked|wandern
hop hops hopping hopped|hüpfen
hug hugs hugging hugged|umarmen
hunt hunts hunting hunted|jagen
hurry hurries hurrying hurried|sich beeilen
invite invites inviting invited|einladen
jog jogs jogging jogged|joggen
juggle juggles juggling juggled|jonglieren
jump jumps jumping jumped|springen
kiss kisses kissing kissed|küssen
knock knocks knocking knocked|klopfen
land lands landing landed|landen
laugh laughs laughing laughed|lachen
lick licks licking licked|lecken
like likes liking liked|mögen
listen listens listening listened|zuhören
live lives living lived|leben, wohnen
lock locks locking locked|abschließen
look looks looking looked|schauen
love loves loving loved|lieben
miss misses missing missed|verpassen
mix mixes mixing mixed|mischen
move moves moving moved|bewegen, umziehen
need needs needing needed|brauchen
open opens opening opened|öffnen
order orders ordering ordered|bestellen
pack packs packing packed|packen
paint paints painting painted|malen
peel peels peeling peeled|schälen
phone phones phoning phoned|anrufen
plan plans planning planned|planen
plant plants planting planted|pflanzen
play plays playing played|spielen
practise practises practising practised|üben
prefer prefers preferring preferred|lieber mögen
press presses pressing pressed|drücken
pull pulls pulling pulled|ziehen
push pushes pushing pushed|schieben, drücken
rain rains raining rained|regnen
reach reaches reaching reached|erreichen
record records recording recorded|aufnehmen
relax relaxes relaxing relaxed|sich entspannen
remember remembers remembering remembered|sich erinnern
repair repairs repairing repaired|reparieren
roll rolls rolling rolled|rollen
sail sails sailing sailed|segeln
score scores scoring scored|(ein Tor) schießen
scream screams screaming screamed|schreien
share shares sharing shared|teilen
shop shops shopping shopped|einkaufen
shout shouts shouting shouted|rufen, schreien
show shows showing showed shown|zeigen
skate skates skating skated|skaten
ski skis skiing skied|Ski fahren
skip skips skipping skipped|seilspringen
slip slips slipping slipped|ausrutschen
smile smiles smiling smiled|lächeln
snore snores snoring snored|schnarchen
snow snows snowing snowed|schneien
solve solves solving solved|lösen
start starts starting started|anfangen
stay stays staying stayed|bleiben, übernachten
stop stops stopping stopped|anhalten
study studies studying studied|lernen
surf surfs surfing surfed|surfen
talk talks talking talked|reden
tidy tidies tidying tidied|aufräumen
touch touches touching touched|berühren
train trains training trained|trainieren
travel travels travelling/traveling travelled/traveled|reisen
try tries trying tried|versuchen, ausprobieren
turn turns turning turned|drehen, abbiegen
use uses using used|benutzen
visit visits visiting visited|besuchen
wait waits waiting waited|warten
walk walks walking walked|gehen
want wants wanting wanted|wollen
wash washes washing washed|waschen
watch watches watching watched|anschauen
water waters watering watered|gießen
wave waves waving waved|winken
whisper whispers whispering whispered|flüstern
whistle whistles whistling whistled|pfeifen
work works working worked|arbeiten
worry worries worrying worried|sich Sorgen machen
`;
  /* Unregelmäßige Verben. Vorn mit * = gehört ins Sammelalbum (Fertigkeit „Unregelmäßige Verben“). */
  D.unregeltext = `
*become becomes becoming became become|werden
*begin begins beginning began begun|beginnen
*break breaks breaking broke broken|kaputt machen, brechen
*bring brings bringing brought|mitbringen
*build builds building built|bauen
*burn burns burning burnt/burned|verbrennen
*buy buys buying bought|kaufen
*catch catches catching caught|fangen
*choose chooses choosing chose chosen|aussuchen
*come comes coming came come|kommen
*cost costs costing cost|kosten
*cut cuts cutting cut|schneiden
*do does doing did done|tun, machen
*draw draws drawing drew drawn|zeichnen
*dream dreams dreaming dreamed/dreamt|träumen
*drink drinks drinking drank drunk|trinken
*drive drives driving drove driven|(Auto) fahren
*eat eats eating ate eaten|essen
*fall falls falling fell fallen|fallen
*feed feeds feeding fed|füttern
*feel feels feeling felt|(sich) fühlen
*fight fights fighting fought|kämpfen
*find finds finding found|finden
*fly flies flying flew flown|fliegen
*forget forgets forgetting forgot forgotten|vergessen
*get gets getting got|bekommen
*give gives giving gave given|geben
*go goes going went gone|gehen
*grow grows growing grew grown|wachsen
*have has having had|haben
*hear hears hearing heard|hören
*hide hides hiding hid hidden|(sich) verstecken
*hit hits hitting hit|treffen, schlagen
*hold holds holding held|halten
*hurt hurts hurting hurt|(sich) verletzen, wehtun
*keep keeps keeping kept|behalten
*know knows knowing knew known|wissen, kennen
*learn learns learning learned/learnt|lernen
*leave leaves leaving left|verlassen, abfahren
*lose loses losing lost|verlieren
*make makes making made|machen, herstellen
*meet meets meeting met|treffen
*pay pays paying paid|bezahlen
*put puts putting put|legen, stellen
*read reads reading read|lesen
*ride rides riding rode ridden|reiten, (Rad) fahren
*ring rings ringing rang rung|klingeln
*run runs running ran run|rennen
*say says saying said|sagen
*see sees seeing saw seen|sehen
*sell sells selling sold|verkaufen
*send sends sending sent|schicken
*sing sings singing sang sung|singen
*sit sits sitting sat|sitzen
*sleep sleeps sleeping slept|schlafen
*smell smells smelling smelled/smelt|riechen
*speak speaks speaking spoke spoken|sprechen
*spell spells spelling spelled/spelt|buchstabieren
*spend spends spending spent|(Zeit) verbringen, (Geld) ausgeben
*stand stands standing stood|stehen
*steal steals stealing stole stolen|stehlen
*swim swims swimming swam swum|schwimmen
*take takes taking took taken|nehmen
*teach teaches teaching taught|unterrichten
*tell tells telling told|erzählen
*think thinks thinking thought|denken
*throw throws throwing threw thrown|werfen
*understand understands understanding understood|verstehen
*wake wakes waking woke woken|wecken, aufwachen
*wear wears wearing wore worn|(Kleidung) tragen
*win wins winning won|gewinnen
*write writes writing wrote written|schreiben
dig digs digging dug|graben
freeze freezes freezing froze frozen|gefrieren
lie lies lying lay lain|liegen
mean means meaning meant|bedeuten
rise rises rising rose risen|aufgehen
set sets setting set|untergehen
`;
  /* Verben ohne Verlaufsform (in der Bedeutung, die in den Sätzen vorkommt) */
  D.ohneIng = ['like', 'love', 'hate', 'want', 'need', 'know', 'understand', 'believe', 'remember', 'belong', 'mean', 'prefer', 'have', 'cost'];

  D.verben = {};
  D.album = [];
  (D.regeltext + D.unregeltext).trim().split('\n').filter(Boolean).forEach((zeile) => {
    const [formen, de] = zeile.split('|'), album = formen[0] === '*';
    const f = formen.replace('*', '').split(' '), v = f[0];
    D.verben[v] = { v, s: f[1], ing: f[2].split('/'), past: f[3].split('/'), pp: f[4] || null, de, reg: D.regeltext.includes('\n' + v + ' '), album };
    if (album) D.album.push(v);
  });
  delete D.regeltext;
  delete D.unregeltext;

  /* ---------------- Personen ----------------
     t Satzanfang, p Person (1 ich, 2 du/ihr, 3 er/sie/es, 4 wir, 6 sie), pr Pronomen, poss Begleiter, g: k Kinder, e Erwachsene, * beide */
  const S = (t, p, pr, g) => ({ t, p, pr, g, poss: { I: 'my', you: 'your', he: 'his', she: 'her', it: 'its', we: 'our', they: 'their' }[pr] });
  D.personen = [
    S('I', 1, 'I', '*'), S('We', 4, 'we', '*'), S('My brother and I', 4, 'we', 'k'), S('They', 6, 'they', '*'), S('He', 3, 'he', '*'), S('She', 3, 'she', '*'),
    S('Emma', 3, 'she', 'k'), S('Olivia', 3, 'she', 'k'), S('Zoe', 3, 'she', 'k'), S('Ruby', 3, 'she', 'k'), S('Priya', 3, 'she', 'k'),
    S('Jack', 3, 'he', 'k'), S('Harry', 3, 'he', 'k'), S('Leo', 3, 'he', 'k'), S('Amir', 3, 'he', 'k'), S('Ben', 3, 'he', 'k'),
    S('My sister', 3, 'she', 'k'), S('My brother', 3, 'he', 'k'), S('The twins', 6, 'they', 'k'), S('My cousins', 6, 'they', 'k'), S('Zoe and Ben', 6, 'they', 'k'), S('My sisters', 6, 'they', 'k'),
    S('My mum', 3, 'she', 'e'), S('My dad', 3, 'he', 'e'), S('My uncle', 3, 'he', 'e'), S('My aunt', 3, 'she', 'e'), S('My grandma', 3, 'she', 'e'), S('My grandpa', 3, 'he', 'e'),
    S('Mr Green', 3, 'he', 'e'), S('Mrs Taylor', 3, 'she', 'e'), S('My parents', 6, 'they', 'e'), S('My grandparents', 6, 'they', 'e'), S('Our neighbours', 6, 'they', 'e'),
  ];

  /* ---------------- Signalwörter ---------------- */
  D.zeit = {
    H: { D: ['every day'], M: ['every morning'], E: ['every evening'], S: ['on Saturdays', 'every Saturday'], U: ['on Sundays', 'every Sunday'], F: ['on Fridays', 'every Friday'], W: ['every weekend'], T: ['twice a week'], Y: ['every summer'], I: ['every winter'] },
    P: { y: ['yesterday'], a: ['yesterday afternoon'], v: ['yesterday evening'], n: ['last night'], w: ['last weekend'], k: ['last week'], s: ['last summer'], i: ['last winter'], d: ['two days ago'], t: ['three weeks ago'], h: ['ten minutes ago'], S: ['last Saturday'] },
    N: ['now', 'right now', 'at the moment'],
    adv: ['always', 'usually', 'often', 'sometimes', 'never'],
  };
  /* Signalwörter zum Sortieren nach ihrer Bedeutung: Wie oft? Gerade jetzt? Vorbei? (today, this week … passen zu mehreren und fehlen darum) */
  D.signale = [
    ['every day', 'oft', 'jeden Tag'], ['every morning', 'oft', 'jeden Morgen'], ['every summer', 'oft', 'jeden Sommer'], ['on Sundays', 'oft', 'sonntags'], ['on Fridays', 'oft', 'freitags'], ['always', 'oft', 'immer'],
    ['usually', 'oft', 'normalerweise'], ['often', 'oft', 'oft'], ['sometimes', 'oft', 'manchmal'], ['never', 'oft', 'nie'], ['twice a week', 'oft', 'zweimal pro Woche'], ['once a month', 'oft', 'einmal im Monat'], ['three times a year', 'oft', 'dreimal im Jahr'],
    ['now', 'jetzt', 'jetzt'], ['right now', 'jetzt', 'genau jetzt'], ['at the moment', 'jetzt', 'im Moment'], ['Look!', 'jetzt', 'Schau!'], ['Listen!', 'jetzt', 'Hör mal!'], ['at this moment', 'jetzt', 'in diesem Moment'],
    ['yesterday', 'past', 'gestern'], ['yesterday morning', 'past', 'gestern Morgen'], ['last night', 'past', 'gestern Abend, letzte Nacht'], ['last week', 'past', 'letzte Woche'], ['last summer', 'past', 'letzten Sommer'], ['last Monday', 'past', 'letzten Montag'], ['last year', 'past', 'letztes Jahr'],
    ['two days ago', 'past', 'vor zwei Tagen'], ['an hour ago', 'past', 'vor einer Stunde'], ['five minutes ago', 'past', 'vor fünf Minuten'], ['a long time ago', 'past', 'vor langer Zeit'], ['three years ago', 'past', 'vor drei Jahren'], ['in 1995', 'past', '1995'], ['when I was five', 'past', 'als ich fünf war'],
  ].map(([w, art, de]) => ({ id: w, w, art, de }));
  /* Zeitangaben zum Ordnen: tage = wie lange es her ist (now: 0) */
  D.vorbei = [
    ['a million years ago', 365e6], ['a thousand years ago', 365e3], ['two hundred years ago', 73000], ['fifty years ago', 18250], ['ten years ago', 3650], ['four years ago', 1460], ['two years ago', 730], ['six months ago', 182],
    ['two months ago', 61], ['three weeks ago', 21], ['ten days ago', 10], ['five days ago', 5], ['two days ago', 2], ['yesterday', 1], ['two hours ago', 0.083], ['half an hour ago', 0.02], ['five minutes ago', 0.0035], ['now', 0],
  ].map(([w, tage]) => ({ id: w, w, tage }));

  /* ---------------- Wortgruppen ----------------
     Verb | Rest | deutsch (‚a = b‘, wenn die ganze Wendung gemeint ist) | Personen k, e, * | Gewohnheit (Buchstaben aus zeit.H, A = always, usually …) |
     gerade jetzt (x = now, right now, at the moment; L = Look!; l = Listen!; - = nicht) | vorbei (Buchstaben aus zeit.P, - = nicht)
     {his} richtet sich nach der Person, {eins|viele} nach Einzahl oder Mehrzahl. */
  D.gruppen = `
play|football in the park|spielen|k|D S W A|x L|y w a S
play|the guitar|spielen|*|D E A|x l|y v n
play|chess with {his} grandpa|spielen|k|U S A|x|y w
play|table tennis|spielen|*|S T A|x L|a w S
watch|funny videos|anschauen|k|E A|x|v n
watch|the news|anschauen|e|E A|x|v n
listen|to music|listen to = (an)hören|*|D M A|x|v n
help|in the kitchen|helfen|k|D U A|x|v y
tidy|{his} {room|rooms}|aufräumen|k|S W A|x|y w S
clean|{his} {bike|bikes}|putzen|k|S A|x L|y w
clean|the windows|putzen|e|S A|x L|y w
wash|the car|waschen|e|S A|x L|y w
brush|{his} teeth|putzen|k|M E|x|h
brush|the dog|bürsten|*|D U A|x L|y d
walk|to school|zu Fuß gehen|k|D M A|x L|y
walk|the dog|walk the dog = mit dem Hund Gassi gehen|*|D M E A|x L|v y
cook|dinner for the family|kochen|*|S E A|x|v y w
bake|biscuits|backen|*|U W A|x|y w S
paint|pictures of animals|malen|k|W A|x|y a w
skate|in the park|skaten|k|S W A|x L|a w
climb|the old apple tree|klettern (auf)|k|D A|x L|y a
jump|on the trampoline|springen|k|D W A|x L|y a
dance|in the living room|tanzen|*|E A|x L|v w
practise|the piano|üben|k|D E A|x l|y v
collect|shells on the beach|sammeln|k|Y A|x L|s y
phone|{his} grandma|anrufen|k|U W A|x|v y
chat|with {his} friends|plaudern|*|D E A|x|v n
visit|{his} grandparents|besuchen|k|U W Y A|-|w s k
travel|to Scotland|reisen|*|Y|-|s k t
camp|by the lake|zelten|*|Y A|x|s w
laugh|at Grandpa's jokes|laugh at = lachen über|k|A|x l|v w
water|the flowers|gießen|*|D M E A|x L|y d
carry|the shopping into the house|tragen|*|S A|x L|y
study|new English words|lernen|k|D E A|x|v y
try|a new recipe|ausprobieren|*|W S|x|w y k
empty|the dishwasher|ausräumen|*|D M A|x|y v
hurry|to the bus stop|eilen|*|M A|x L|y
dry|the dishes|abtrocknen|*|E A|x|v y
shop|at the market|einkaufen|e|S A|x|w y
jog|round the lake|joggen|*|M U A|x L|y w
plan|a trip to London|planen|*|Y|x|k y t
chop|vegetables for the soup|klein schneiden|*|A|x|y v
skip|in the playground|seilspringen|k|D A|x L|a y
use|the old laptop|benutzen|*|D A|x|y n
talk|to {his} best {friend|friends}|reden|k|D A|x|v y
look|for {his} keys|look for = suchen|*|M A|x|y v
look|after the neighbours' cat|look after = sich kümmern um|k|Y A|x|s k
wait|for the school bus|wait for = warten auf|k|M D|x L|-
pack|{his} school {bag|bags}|packen|k|E A|x|v n
repair|old bikes|reparieren|*|W S A|x|w y
work|in the garden|arbeiten|e|S W A|x L|w a
finish|{his} homework before dinner|fertig machen|k|D A|-|y d
sail|on the lake|segeln|*|Y S|x L|s w
share|{his} lunch with a friend|teilen|k|D A|x|y
ski|in the mountains|Ski fahren|*|I A|x L|i
surf|at the beach|surfen|*|Y A|x L|s w
juggle|with four balls|jonglieren|k|D A|x L|y w
whistle|a funny tune|pfeifen|*|M A|x l|y
record|a podcast|aufnehmen|k|W|x|k w y
decorate|the classroom|schmücken|k|-|x|k y d
peel|potatoes|schälen|*|U A|x|y
order|pizza|bestellen|*|F A|x|v n w
call|the cat|rufen|k|E A|x l|v y
hike|in the mountains|wandern|*|Y A|x|s w
cycle|to the swimming pool|mit dem Rad fahren|k|S Y A|x L|y w
borrow|books from the library|ausleihen|k|S A|x|y k
answer|emails|beantworten|e|M E A|x|y v
feed|the ducks|füttern|*|D U A|x L|y w a
feed|the rabbits|füttern|k|M E A|x|y v
read|{a comic|comics}|lesen|k|E A|x|v n
ride|{his} {bike|bikes} in the forest|ride a bike = Rad fahren|k|W S A|x L|y w
go|swimming|gehen|*|S T A|-|y w
go|to the library|gehen|k|F S A|-|y k
have|breakfast in the garden|have breakfast = frühstücken|*|U A|x|y w
do|{his} homework|machen|k|D A|x|v y
do|yoga|machen|*|M A|x|y w
make|pancakes|machen|*|U W A|x|y w
write|in {his} {diary|diaries}|schreiben|k|E D A|x|v n
write|{an email|emails} to a cousin in Canada|schreiben|k|W A|x|k v
sing|in the shower|singen|*|M A|x l|y
swim|in the lake|schwimmen|*|Y A|x L|y s w
run|round the park|laufen, rennen|*|M D A|x L|y
draw|funny monsters|zeichnen|k|D A|x|y a
take|photos of the birds|take photos = Fotos machen|*|W A|x L|y w
eat|fruit salad|essen|*|D M A|x|y
drink|hot chocolate|trinken|*|E I A|x|v y
sleep|in a tent|schlafen|k|Y A|x|n s w
wear|{a school uniform|school uniforms}|(Kleidung) tragen|k|D|x|y
wear|{a funny hat|funny hats}|(Kleidung) tragen|*|A|x L|y w
catch|the bus at half past seven|catch the bus = den Bus nehmen|*|D M A|-|y
leave|the house at eight o'clock|verlassen|*|D A|-|y
get|up at six o'clock|get up = aufstehen|*|D A|-|y
meet|{his} friends at the skatepark|(sich) treffen (mit)|k|S W A|-|w y
sit|by the window|sitzen|*|D A|x L|y
build|model planes|bauen|k|W A|x|w y
build|{a sandcastle|sandcastles}|bauen|k|Y|x L|y s w
fly|{a kite|kites}|fly a kite = einen Drachen steigen lassen|k|W A|x L|y w
speak|English with an aunt from Leeds|sprechen|k|A|x l|y w
throw|sticks for the dog|werfen|*|D A|x L|a y
buy|fresh bread|kaufen|*|S M A|x|y
sell|lemonade in front of the house|verkaufen|k|Y|x L|w S
hide|sweets under the bed|verstecken|k|A|x|y d
cut|the grass|cut the grass = den Rasen mähen|*|S A|x L|w y
drive|to work|(Auto) fahren|e|D M A|x|y
lie|on the sofa|liegen|*|E A|x|-
stand|at the bus stop|stehen|*|M|x L|-
tell|funny stories|erzählen|*|E A|x|v n
spend|a week by the sea|verbringen|*|Y|-|s
teach|the dog new tricks|beibringen|*|W A|x|y w
`.trim().split('\n').map((z) => {
    const [v, r, de, g, h, n, p] = z.split('|').reduce((l, x) => { // {eins|viele} nicht zerteilen
      const letzte = l[l.length - 1];
      if (letzte !== undefined && (letzte.match(/\{/g) || []).length > (letzte.match(/\}/g) || []).length) l[l.length - 1] = letzte + '|' + x; else l.push(x);
      return l;
    }, []);
    const codes = (s) => (s === '-' ? [] : s.split(' '));
    return { id: v + ' ' + r, v, r, de, g, h: codes(h), n: codes(n), p: codes(p) };
  });
})();
