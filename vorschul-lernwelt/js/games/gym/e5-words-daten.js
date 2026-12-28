/* ==========================================================================
   Station „Words“ (E5.1, Klasse 5): handgeschriebener Wortschatz, Teil 1: Familie und Kleidung, Zuhause und Essen.
   Teil 2 (Schule und Hobbys, Tiere und Länder, Kalender): e5-words-daten2.js. Wortverbindungen, falsche Freunde, Schreibfallen:
   e5-words-daten3.js. Erzeuger: e5-words-tasks.js.

   LT.gym.e5words.daten = { woerter, texte, netze, aeste, glossar, … }. Varietät: britisches Englisch; amerikanische Formen gelten bei der
   Eingabe immer mit (Feld auch). Alle Sätze sind selbst geschrieben, keine Wortlisten aus Lehrwerken.

   WORT (Zeile): [en, de, Satz mit [Lücke], Satz auf Deutsch, Optionen]
     Die Lücke enthält genau die Form en. Optionen:
     auch   weitere richtige Antworten (im Satz und allein)         nur    richtig nur für das einzelne Wort, nicht in der Lücke
     satz   richtig nur in der Lücke                                de2    weitere deutsche Bedeutungen (nie zusammen zur Auswahl)
     art    'n' zählbar (Standard), 'p' Mehrzahl (kein a/an), 'u' nicht zählbar (kein a/an), 'uk' nicht zählbar, a/an im Alltag möglich,
            'x' kein Nomen, 'e' Eigenname                             bild   Schlüssel in e5-words-bilder.js
     g      Gruppe ähnlicher Bilder/Bedeutungen (nie zusammen zur Auswahl)
     h      Umschreibung auf Englisch: [Satz, drei falsche Wörter]
     m      Merkhilfe auf Deutsch (steht bei der Lösung; darf das Wort nennen)
     falsch { 'eingabe': 'Erklärung' } typische Verwechslungen
     legen: 0  nicht aus Buchstaben legen (zu kurz)
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const W = (LT.gym.e5words = LT.gym.e5words || {});
  const D = (W.daten = W.daten || {});
  D.woerter = [];
  D.texte = [];
  D.netze = [];
  D.aeste = [];
  D.glossar = {};
  /** thema (Fertigkeit), feld (Wortfeld), Schwierigkeit 1 bis 3, Zeilen */
  D.neu = function (thema, feld, stufe, zeilen) {
    zeilen.forEach((z) => D.woerter.push(Object.assign({ en: z[0], de: z[1], ex: z[2], exDe: z[3], thema, feld, stufe, art: 'n', id: thema + ':' + z[0] }, z[4] || {})));
  };
  const T = D.neu;

  /* ======================= Familie und Leute ======================= */
  T('menschen', 'familie', 1, [
    ['aunt', 'Tante', 'My [aunt] lives on a farm in Scotland.', 'Meine Tante wohnt auf einem Bauernhof in Schottland.', { auch: ['auntie', 'aunty'], h: ['She is your mother’s or your father’s sister.', ['uncle', 'grandfather', 'son']], m: 'Das u in „aunt“ wird leicht vergessen: a-u-n-t.', falsch: { ant: '„ant“ ist die Ameise. Die Tante hat noch ein u.' } }],
    ['uncle', 'Onkel', 'My [uncle] can play five instruments.', 'Mein Onkel kann fünf Instrumente spielen.', { h: ['He is your mother’s or your father’s brother.', ['aunt', 'daughter', 'cousin']], m: 'Im Englischen mit c und mit u am Anfang: uncle.' }],
    ['cousin', 'Cousin', 'My [cousin] and I are the same age.', 'Mein Cousin und ich sind gleich alt.', { de2: ['Cousine', 'Vetter', 'Kusine'], h: ['This person is your aunt’s or your uncle’s child.', ['sister', 'grandfather', 'son']], m: '„cousin“ gilt für Jungen und Mädchen, also auch für die Cousine.' }],
    ['parents', 'Eltern', 'My [parents] both work in a hospital.', 'Meine Eltern arbeiten beide in einem Krankenhaus.', { art: 'p', h: ['They are your mum and your dad.', ['grandparents', 'cousins', 'friends']], falsch: { parent: '„parent“ ist nur ein Elternteil. Die Eltern sind zwei, also mit s.' } }],
    ['grandparents', 'Großeltern', 'We visit our [grandparents] every Sunday.', 'Wir besuchen jeden Sonntag unsere Großeltern.', { art: 'p', h: ['They are your mum’s or your dad’s parents.', ['parents', 'cousins', 'children']] }],
    ['grandmother', 'Großmutter', 'My [grandmother] tells the best ghost stories.', 'Meine Großmutter erzählt die besten Gespenstergeschichten.', { auch: ['grandma', 'granny', 'gran', 'nan', 'nana', 'grandmum', 'grandmom'], de2: ['Oma'], h: ['She is your mum’s or your dad’s mother.', ['sister', 'aunt', 'uncle']] }],
    ['grandfather', 'Großvater', 'My [grandfather] can still do a handstand.', 'Mein Großvater kann immer noch einen Handstand machen.', { auch: ['grandpa', 'grandad', 'granddad'], de2: ['Opa'], h: ['He is your mum’s or your dad’s father.', ['brother', 'uncle', 'aunt']] }],
    ['son', 'Sohn', 'Mr Baker’s [son] is in my class.', 'Der Sohn von Mr Baker geht in meine Klasse.', { h: ['He is a boy, and you are his mum or his dad.', ['daughter', 'uncle', 'grandfather']], falsch: { sun: '„sun“ ist die Sonne. Der Sohn klingt gleich, schreibt sich aber mit o.' } }],
    ['daughter', 'Tochter', 'Their [daughter] wants to be a pilot.', 'Ihre Tochter möchte Pilotin werden.', { m: 'Das gh in „daughter“ hört man nicht.' }],
    ['brother', 'Bruder', 'My [brother] never knocks on my door.', 'Mein Bruder klopft nie an meine Tür.', { h: ['He has got the same parents as you.', ['sister', 'uncle', 'grandfather']] }],
    ['sister', 'Schwester', 'My [sister] sings in the shower every morning.', 'Meine Schwester singt jeden Morgen unter der Dusche.', { h: ['She has got the same parents as you.', ['brother', 'aunt', 'grandmother']] }],
    ['children', 'Kinder', 'The [children] are building a snowman.', 'Die Kinder bauen einen Schneemann.', { art: 'p', auch: ['kids'], m: 'Unregelmäßige Mehrzahl: one child, two children.', falsch: { childs: '„child“ hat eine besondere Mehrzahl ohne s am Ende.', childrens: '„children“ ist schon die Mehrzahl, da kommt kein s mehr dazu.', child: '„child“ ist die Einzahl: ein Kind.', kinder: 'Das ist das deutsche Wort. (Im Englischen heißt „kinder“ übrigens „netter“.)' } }],
    ['friend', 'Freund', 'My [friend] Tom has got three rabbits.', 'Mein Freund Tom hat drei Kaninchen.', { auch: ['mate', 'pal'], de2: ['Freundin'], m: 'Am Ende von „friend“ steckt das Wort „end“: fri-end.', h: ['You like this person and you often play together.', ['parents', 'aunt', 'surname']] }],
    ['family', 'Familie', 'Our [family] is big and very loud.', 'Unsere Familie ist groß und sehr laut.', {}],
    ['people', 'Leute', 'There are a lot of [people] on the beach today.', 'Heute sind viele Leute am Strand.', { art: 'p', de2: ['Menschen'], m: '„people“ mit eo und le am Ende.', falsch: { peoples: '„people“ ist schon die Mehrzahl, also ohne s.', persons: '„persons“ steht fast nur auf Schildern. Im Alltag gibt es ein eigenes Wort.' } }],
  ]);
  T('menschen', 'familie', 2, [
    ['husband', 'Ehemann', 'Aunt Jane’s [husband] is from Canada.', 'Tante Janes Ehemann kommt aus Kanada.', { de2: ['Mann'], h: ['This man is married to his wife.', ['daughter', 'son', 'grandson']], falsch: { man: '„man“ ist ein Mann. Für den Ehemann gibt es ein eigenes Wort.' } }],
    ['wife', 'Ehefrau', 'Mr Singh’s [wife] is a doctor.', 'Die Ehefrau von Mr Singh ist Ärztin.', { de2: ['Frau'], h: ['This woman is married to her husband.', ['daughter', 'nephew', 'son']], falsch: { woman: '„woman“ ist eine Frau. Für die Ehefrau gibt es ein eigenes Wort.' } }],
    ['twins', 'Zwillinge', 'The [twins] look exactly the same.', 'Die Zwillinge sehen genau gleich aus.', { art: 'p', h: ['They are two children with the same mother and the same birthday.', ['cousins', 'parents', 'neighbours']] }],
    ['grandson', 'Enkel', 'Mrs Hill plays cards with her [grandson].', 'Mrs Hill spielt mit ihrem Enkel Karten.', { auch: ['grandchild'], de2: ['Enkelsohn', 'Enkelkind'], h: ['He is your daughter’s or your son’s son.', ['aunt', 'husband', 'grandfather']] }],
    ['stepfather', 'Stiefvater', 'My [stepfather] makes great pancakes.', 'Mein Stiefvater macht tolle Pfannkuchen.', { auch: ['stepdad'] }],
    ['half-sister', 'Halbschwester', 'My [half-sister] is already eighteen.', 'Meine Halbschwester ist schon achtzehn.', {}],
    ['only child', 'Einzelkind', 'Ben is an [only child].', 'Ben ist ein Einzelkind.', { h: ['This boy or girl has got no brothers or sisters.', ['neighbour', 'grandson', 'best friend']], m: 'Zwei Wörter: only (einzig) und child.', falsch: { 'single child': 'Üblich ist hier nicht „single“, sondern das Wort für „nur, einzig“.' } }],
    ['best friend', 'bester Freund', 'My [best friend] knows all my secrets.', 'Mein bester Freund kennt alle meine Geheimnisse.', { auch: ['best mate'], de2: ['beste Freundin'] }],
    ['first name', 'Vorname', 'My [first name] is very long, so everyone calls me Alex.', 'Mein Vorname ist sehr lang, deshalb nennen mich alle Alex.', { auch: ['given name', 'forename', 'Christian name'], h: ['Emma, Tom or Lily, for example.', ['surname', 'twins', 'guest']] }],
    ['guest', 'Gast', 'Our [guest] is sleeping on the sofa tonight.', 'Unser Gast schläft heute Nacht auf dem Sofa.', { auch: ['visitor'], de2: ['Besucher'], m: 'Mit u, das man nicht hört: g-u-est.' }],
  ]);
  T('menschen', 'familie', 3, [
    ['nephew', 'Neffe', 'Dad’s [nephew] is my cousin.', 'Papas Neffe ist mein Cousin.', { m: 'Das ph spricht man wie f (oder wie w).', h: ['He is your brother’s or your sister’s son.', ['niece', 'granddaughter', 'aunt']] }],
    ['niece', 'Nichte', 'Aunt Emma gives her [niece] a kite.', 'Tante Emma schenkt ihrer Nichte einen Drachen.', { m: 'Erst i, dann e: niece.', h: ['She is your brother’s or your sister’s daughter.', ['nephew', 'grandson', 'uncle']] }],
    ['granddaughter', 'Enkelin', 'Their [granddaughter] is only two weeks old.', 'Ihre Enkelin ist erst zwei Wochen alt.', { auch: ['grandchild'], de2: ['Enkeltochter', 'Enkelkind'], m: 'Mit zwei d in der Mitte: grand + daughter.', h: ['She is your daughter’s or your son’s daughter.', ['grandson', 'aunt', 'grandmother']] }],
    ['neighbour', 'Nachbar', 'Our [neighbour] has got seven cats.', 'Unser Nachbar hat sieben Katzen.', { auch: ['neighbor', 'next-door neighbour'], de2: ['Nachbarin'], m: 'Mit eigh wie in „eight“ und am Ende our.', h: ['This person lives next door to you.', ['nephew', 'only child', 'twins']] }],
    ['adult', 'Erwachsener', 'One [adult] and two children, please.', 'Ein Erwachsener und zwei Kinder, bitte.', { auch: ['grown-up'], de2: ['Erwachsene'], h: ['This person is eighteen or older.', ['baby', 'only child', 'granddaughter']] }],
    ['surname', 'Nachname', 'Her [surname] is Green and she loves green clothes.', 'Ihr Nachname ist Green, und sie liebt grüne Kleidung.', { auch: ['last name', 'family name', 'second name'], de2: ['Familienname'], h: ['Smith, Baker or Taylor, for example.', ['first name', 'adult', 'relatives']] }],
    ['relatives', 'Verwandte', 'All our [relatives] are coming to the party.', 'Alle unsere Verwandten kommen zur Party.', { art: 'p', auch: ['relations'], nur: ['relative'], h: ['Your aunts, uncles, cousins and grandparents.', ['neighbours', 'guests', 'adults']] }],
    ['great-grandmother', 'Urgroßmutter', 'My [great-grandmother] is ninety-six years old.', 'Meine Urgroßmutter ist sechsundneunzig Jahre alt.', { auch: ['great-grandma', 'great-gran', 'great-granny'], de2: ['Uroma'], m: '„great-“ steht im Englischen für „Ur-“.' }],
  ]);

  /* ======================= Kleidung ======================= */
  T('menschen', 'kleidung', 1, [
    ['jacket', 'Jacke', 'Put on your [jacket], it’s windy outside.', 'Zieh deine Jacke an, draußen ist es windig.', { bild: 'jacket', g: 'oben' }],
    ['shoes', 'Schuhe', 'Please take off your [shoes] at the door.', 'Bitte zieh an der Tür deine Schuhe aus.', { art: 'p', bild: 'shoes', g: 'schuh', nur: ['shoe'] }],
    ['socks', 'Socken', 'My [socks] don’t match today.', 'Meine Socken passen heute nicht zusammen.', { art: 'p', bild: 'socks', nur: ['sock'], h: ['You put these on your feet before you put on your shoes.', ['gloves', 'glasses', 'boots']] }],
    ['hat', 'Hut', 'The wizard has got a tall black [hat].', 'Der Zauberer hat einen hohen schwarzen Hut.', { bild: 'hat', g: 'kopf', h: ['A wizard wears this on his head.', ['scarf', 'belt', 'skirt']], falsch: { hut: '„hut“ ist im Englischen eine Hütte.' } }],
    ['cap', 'Kappe', 'He always wears his red [cap].', 'Er trägt immer seine rote Kappe.', { auch: ['baseball cap'], bild: 'cap', g: 'kopf', de2: ['Mütze'] }],
    ['dress', 'Kleid', 'This [dress] has got two big pockets.', 'Dieses Kleid hat zwei große Taschen.', { bild: 'dress', g: 'kleid' }],
    ['skirt', 'Rock', 'My [skirt] has got little stars on it.', 'Auf meinem Rock sind kleine Sterne.', { bild: 'skirt', g: 'kleid', falsch: { rock: '„rock“ ist im Englischen ein Fels oder die Rockmusik.', shirt: '„shirt“ ist das Hemd. Der Rock hat ein k.' } }],
    ['shirt', 'Hemd', 'There is ketchup on your [shirt]!', 'Da ist Ketchup auf deinem Hemd!', { bild: 'shirt', g: 'oben', falsch: { skirt: '„skirt“ ist der Rock. Das Hemd hat ein h.' } }],
    ['scarf', 'Schal', 'Grandma’s [scarf] is three metres long.', 'Omas Schal ist drei Meter lang.', { bild: 'scarf', h: ['You wear this around your neck in winter.', ['belt', 'cap', 'boots']] }],
    ['gloves', 'Handschuhe', 'I can’t find my [gloves] and my fingers are cold.', 'Ich finde meine Handschuhe nicht, und meine Finger sind kalt.', { art: 'p', bild: 'gloves', nur: ['glove'], h: ['They keep your fingers warm.', ['socks', 'boots', 'glasses']], falsch: { handshoes: '„Hand-Schuhe“ gibt es im Englischen nicht. Es ist ein eigenes Wort.', 'hand shoes': '„Hand-Schuhe“ gibt es im Englischen nicht. Es ist ein eigenes Wort.' } }],
    ['boots', 'Stiefel', 'My [boots] are full of snow.', 'Meine Stiefel sind voller Schnee.', { art: 'p', bild: 'boots', g: 'schuh', nur: ['boot'] }],
    ['trousers', 'Hose', 'These [trousers] are too short for me.', 'Diese Hose ist mir zu kurz.', { art: 'p', auch: ['pants'], bild: 'trousers', g: 'hose', m: '„trousers“ steht immer in der Mehrzahl: These trousers are …', falsch: { trouser: 'Dieses Wort steht im Englischen immer in der Mehrzahl.', hose: '„hose“ ist im Englischen ein Gartenschlauch.' } }],
    ['glasses', 'Brille', 'I can’t read the board without my [glasses].', 'Ohne meine Brille kann ich die Tafel nicht lesen.', { art: 'p', auch: ['spectacles', 'specs'], bild: 'glasses', g: 'brille', m: '„glasses“ steht immer in der Mehrzahl; „a glass“ ist ein Trinkglas.', h: ['You wear them on your nose. They help you to see.', ['gloves', 'socks', 'boots']], falsch: { glass: '„glass“ ist das Trinkglas. Die Brille hat zwei Gläser, also Mehrzahl.', brill: 'Das klingt deutsch. Denke an die beiden Gläser.' } }],
    ['clothes', 'Kleidung', 'Your [clothes] are all over the floor!', 'Deine Kleidung liegt überall auf dem Boden!', { art: 'p', nur: ['clothing'], de2: ['Kleider'], m: 'Mit e: clothes. „cloths“ sind Stofftücher.', falsch: { cloths: '„cloths“ sind Putztücher oder Stoffe. Es fehlt ein e.' } }],
    ['coat', 'Mantel', 'This [coat] is really warm.', 'Dieser Mantel ist wirklich warm.', { auch: ['overcoat'], bild: 'coat', g: 'oben' }],
  ]);
  T('menschen', 'kleidung', 2, [
    ['jumper', 'Pullover', 'I’ve got a green [jumper] with a fox on it.', 'Ich habe einen grünen Pullover mit einem Fuchs drauf.', { auch: ['sweater', 'pullover'], de2: ['Pulli'], bild: 'jumper', g: 'oben', m: 'Britisch „jumper“, amerikanisch „sweater“.' }],
    ['shorts', 'kurze Hose', 'He wears [shorts] even in winter.', 'Er trägt sogar im Winter eine kurze Hose.', { art: 'p', auch: ['short trousers', 'short pants'], bild: 'shorts', g: 'hose' }],
    ['tie', 'Krawatte', 'At our school everyone wears a blue [tie].', 'An unserer Schule tragen alle eine blaue Krawatte.', { auch: ['necktie'], bild: 'tie', h: ['You wear it around your neck with a shirt.', ['belt', 'button', 'suit']] }],
    ['belt', 'Gürtel', 'I need a [belt] for these jeans.', 'Ich brauche für diese Jeans einen Gürtel.', { bild: 'belt', h: ['It stops your trousers from falling down.', ['tie', 'necklace', 'blouse']] }],
    ['trainers', 'Turnschuhe', 'You need [trainers] for PE.', 'Für den Sportunterricht brauchst du Turnschuhe.', { art: 'p', auch: ['sneakers', 'gym shoes', 'running shoes', 'sports shoes', 'tennis shoes'], nur: ['trainer'], g: 'schuh', de2: ['Sportschuhe'], m: '„trainer“ kann der Schuh oder der Mensch sein, der trainiert.', h: ['You wear these shoes when you do sport.', ['sandals', 'slippers', 'pyjamas']] }],
    ['sandals', 'Sandalen', 'Wear your [sandals], it’s hot today.', 'Zieh deine Sandalen an, heute ist es heiß.', { art: 'p', bild: 'sandals', g: 'schuh', nur: ['sandal'], h: ['You wear these open shoes in summer.', ['trainers', 'boots', 'slippers']] }],
    ['hoodie', 'Kapuzenpullover', 'Everyone in our team has got a red [hoodie].', 'Alle in unserem Team haben einen roten Kapuzenpullover.', { auch: ['hoody', 'hooded sweatshirt'], de2: ['Kapuzenpulli'], bild: 'hoodie', g: 'oben' }],
    ['pyjamas', 'Schlafanzug', 'It’s ten o’clock and you’re still in your [pyjamas]!', 'Es ist zehn Uhr, und du bist noch im Schlafanzug!', { art: 'p', auch: ['pajamas', 'pjs'], de2: ['Pyjama'], m: 'Mit y und immer in der Mehrzahl: pyjamas.', h: ['You wear them in bed.', ['trainers', 'sunglasses', 'shorts']], falsch: { pyjama: 'Im Englischen steht das Wort immer in der Mehrzahl.', pajama: 'Im Englischen steht das Wort immer in der Mehrzahl.' } }],
    ['sunglasses', 'Sonnenbrille', 'My [sunglasses] are at the bottom of the lake.', 'Meine Sonnenbrille liegt auf dem Grund des Sees.', { art: 'p', bild: 'sunglasses', g: 'brille', h: ['You wear them when the sun is very bright.', ['pyjamas', 'slippers', 'earrings']] }],
    ['slippers', 'Hausschuhe', 'The dog is eating my [slippers]!', 'Der Hund frisst meine Hausschuhe!', { art: 'p', nur: ['slipper'], g: 'schuh', de2: ['Pantoffeln'], h: ['You wear these soft shoes at home.', ['trainers', 'sandals', 'sunglasses']], falsch: { 'house shoes': 'Im Englischen gibt es dafür ein eigenes Wort ohne „house“.' } }],
    ['blouse', 'Bluse', 'She is wearing a white [blouse] and a long skirt.', 'Sie trägt eine weiße Bluse und einen langen Rock.', { g: 'oben' }],
    ['suit', 'Anzug', 'Grandpa wears his old [suit] to every wedding.', 'Opa trägt auf jeder Hochzeit seinen alten Anzug.', { m: 'Mit ui wie in „fruit“.', h: ['A jacket and trousers in the same colour.', ['tie', 'hoodie', 'belt']] }],
    ['raincoat', 'Regenmantel', 'Take your [raincoat], it’s wet outside.', 'Nimm deinen Regenmantel mit, draußen ist es nass.', { auch: ['mac', 'rain jacket'], g: 'oben', de2: ['Regenjacke'] }],
    ['pocket', 'Hosentasche', 'There’s a frog in my [pocket]!', 'In meiner Hosentasche sitzt ein Frosch!', { auch: ['trouser pocket', 'trousers pocket'], m: '„pocket“ ist die Tasche in der Kleidung, „bag“ die zum Tragen.', h: ['You can put your hands in it when you are cold.', ['button', 'tie', 'earrings']], falsch: { bag: '„bag“ ist eine Tasche zum Tragen. Hier ist die Tasche in der Hose gemeint.' } }],
    ['button', 'Knopf', 'There’s a [button] missing on your shirt.', 'An deinem Hemd fehlt ein Knopf.', { bild: 'button' }],
    ['umbrella', 'Regenschirm', 'I always leave my [umbrella] on the bus.', 'Ich lasse meinen Regenschirm immer im Bus liegen.', { bild: 'umbrella', de2: ['Schirm'], h: ['You open it when it rains.', ['pocket', 'watch', 'jumper']] }],
    ['earrings', 'Ohrringe', 'Her [earrings] look like tiny bananas.', 'Ihre Ohrringe sehen aus wie winzige Bananen.', { art: 'p', nur: ['earring'], m: 'Zusammen und mit zwei r: ear + rings.' }],
    ['watch', 'Armbanduhr', 'My [watch] is five minutes fast.', 'Meine Armbanduhr geht fünf Minuten vor.', { auch: ['wristwatch'], bild: 'watch', m: '„watch“ trägt man am Arm, „clock“ hängt an der Wand.', h: ['You wear it on your arm. It tells you the time.', ['earrings', 'button', 'belt']], falsch: { clock: '„clock“ ist die Uhr an der Wand oder am Turm. Am Arm trägt man ein anderes Wort.' } }],
  ]);
  T('menschen', 'kleidung', 3, [
    ['swimsuit', 'Badeanzug', 'Don’t forget your [swimsuit] and a towel.', 'Vergiss deinen Badeanzug und ein Handtuch nicht.', { auch: ['swimming costume', 'bathing suit', 'bathing costume', 'swimming suit'], g: 'bad', h: ['A girl can wear this in the sea.', ['necklace', 'zip', 'tights']] }],
    ['school uniform', 'Schuluniform', 'Pupils in Britain often wear a [school uniform].', 'Schüler in Großbritannien tragen oft eine Schuluniform.', { auch: ['uniform'], m: 'Trotz des u am Anfang: a uniform (gesprochen „ju“).' }],
    ['swimming trunks', 'Badehose', 'Your [swimming trunks] are still wet.', 'Deine Badehose ist noch nass.', { art: 'p', auch: ['swim trunks', 'trunks', 'swimming shorts', 'swim shorts'], g: 'bad' }],
    ['tights', 'Strumpfhose', 'My [tights] have got a hole in them.', 'Meine Strumpfhose hat ein Loch.', { art: 'p', auch: ['pantyhose'], m: 'Mit ght wie in „night“ und immer in der Mehrzahl.' }],
    ['zip', 'Reißverschluss', 'The [zip] on my jacket is broken.', 'Der Reißverschluss an meiner Jacke ist kaputt.', { auch: ['zipper'], h: ['You close your jacket with this.', ['sleeve', 'necklace', 'wellies']] }],
    ['sleeve', 'Ärmel', 'One [sleeve] is longer than the other.', 'Ein Ärmel ist länger als der andere.', { h: ['Your arm goes into this part of a jumper.', ['zip', 'button', 'necklace']] }],
    ['bracelet', 'Armband', 'I’ve got a [bracelet] with my name on it.', 'Ich habe ein Armband mit meinem Namen drauf.', { auch: ['wristband'], g: 'schmuck' }],
    ['necklace', 'Halskette', 'Mum’s [necklace] is made of silver.', 'Mamas Halskette ist aus Silber.', { de2: ['Kette'], g: 'schmuck', h: ['You wear it around your neck because it looks nice.', ['zip', 'bracelet', 'sleeve']] }],
    ['wellies', 'Gummistiefel', 'Put on your [wellies] and jump in the puddles!', 'Zieh deine Gummistiefel an und spring in die Pfützen!', { art: 'p', auch: ['wellington boots', 'wellingtons', 'rubber boots', 'rain boots', 'gumboots'], nur: ['welly'], g: 'schuh', h: ['You wear these boots in the rain. They keep your feet dry.', ['tights', 'sandals', 'slippers']] }],
    ['woolly hat', 'Wollmütze', 'I wear a [woolly hat] when it snows.', 'Ich trage eine Wollmütze, wenn es schneit.', { auch: ['wooly hat', 'wool hat', 'woollen hat', 'woolen hat', 'beanie', 'knitted hat'], de2: ['Mütze'], g: 'kopf' }],
  ]);

  /* ======================= Räume und Möbel ======================= */
  T('haus', 'wohnen', 1, [
    ['kitchen', 'Küche', 'Dad is making pancakes in the [kitchen].', 'Papa macht in der Küche Pfannkuchen.', { g: 'raum', m: 'Mit tch: kitchen. „chicken“ ist das Hähnchen.', h: ['You cook your dinner in this room.', ['bathroom', 'bedroom', 'garden']], falsch: { chicken: '„chicken“ ist das Hähnchen. Bei der Küche steht das tch in der Mitte.' } }],
    ['bathroom', 'Badezimmer', 'The [bathroom] door is locked again!', 'Die Badezimmertür ist schon wieder abgeschlossen!', { de2: ['Bad'], g: 'raum', h: ['You brush your teeth in this room.', ['kitchen', 'bedroom', 'living room']] }],
    ['bedroom', 'Schlafzimmer', 'You can see the sea from my [bedroom].', 'Von meinem Schlafzimmer aus kann man das Meer sehen.', { g: 'raum', h: ['You sleep in this room.', ['kitchen', 'bathroom', 'garden']], falsch: { 'sleeping room': 'Im Englischen heißt der Raum nach dem Bett, nicht nach dem Schlafen.' } }],
    ['living room', 'Wohnzimmer', 'We always watch films in the [living room].', 'Wir schauen Filme immer im Wohnzimmer.', { auch: ['sitting room', 'lounge', 'front room'], g: 'raum', m: 'Zwei Wörter: living room.' }],
    ['garden', 'Garten', 'We grow strawberries in our [garden].', 'Wir bauen in unserem Garten Erdbeeren an.', { auch: ['yard', 'backyard', 'back garden'], g: 'draussen', h: ['You can grow flowers here.', ['kitchen', 'roof', 'floor']] }],
    ['house', 'Haus', 'There’s a blue [house] at the end of the road.', 'Am Ende der Straße steht ein blaues Haus.', {}],
    ['door', 'Tür', 'Can you open the [door], please?', 'Kannst du bitte die Tür öffnen?', { bild: 'door' }],
    ['window', 'Fenster', 'There’s a pigeon at my [window].', 'An meinem Fenster sitzt eine Taube.', { bild: 'window', h: ['You can look out of it. It is made of glass.', ['wall', 'floor', 'key']] }],
    ['bed', 'Bett', 'My cat sleeps under my [bed].', 'Meine Katze schläft unter meinem Bett.', { bild: 'bed' }],
    ['chair', 'Stuhl', 'This [chair] is broken, don’t sit on it!', 'Dieser Stuhl ist kaputt, setz dich nicht drauf!', { bild: 'chair', g: 'sitz', falsch: { stool: '„stool“ ist ein Hocker ohne Lehne.' } }],
    ['table', 'Tisch', 'Dinner is on the [table]!', 'Das Abendessen steht auf dem Tisch!', { bild: 'table', g: 'tisch' }],
    ['lamp', 'Lampe', 'The [lamp] next to my bed looks like the moon.', 'Die Lampe neben meinem Bett sieht aus wie der Mond.', { auch: ['light'], bild: 'lamp' }],
    ['mirror', 'Spiegel', 'The parrot is talking to the [mirror].', 'Der Papagei redet mit dem Spiegel.', { bild: 'mirror', m: 'Mit zwei r und or am Ende: mirror.', h: ['Look at it and you can see yourself.', ['lamp', 'door', 'roof']] }],
    ['roof', 'Dach', 'There’s a football on our [roof].', 'Auf unserem Dach liegt ein Fußball.', { h: ['It is the top of a house.', ['floor', 'garden', 'stairs']] }],
    ['stairs', 'Treppe', 'Don’t run down the [stairs]!', 'Renn nicht die Treppe hinunter!', { art: 'p', auch: ['steps', 'staircase'], bild: 'stairs', de2: ['Treppen'], h: ['You go up and down these in a house.', ['windows', 'walls', 'keys']], falsch: { stair: '„stair“ ist nur eine einzelne Stufe.' } }],
    ['wall', 'Wand', 'I’ve got a map of the world on my [wall].', 'An meiner Wand hängt eine Weltkarte.', { de2: ['Mauer'], falsch: { wand: '„wand“ ist im Englischen ein Zauberstab.' } }],
    ['floor', 'Fußboden', 'The [floor] is cold in the morning.', 'Der Fußboden ist morgens kalt.', { de2: ['Boden', 'Stockwerk'], falsch: { ground: '„ground“ ist der Boden draußen. Im Haus heißt er anders.' } }],
    ['key', 'Schlüssel', 'Where is the [key] to the front door?', 'Wo ist der Schlüssel für die Haustür?', { bild: 'key', legen: 0, h: ['You need this to open a locked door.', ['roof', 'mirror', 'chair']] }],
  ]);
  T('haus', 'wohnen', 2, [
    ['wardrobe', 'Kleiderschrank', 'My [wardrobe] is full of old costumes.', 'Mein Kleiderschrank ist voll mit alten Kostümen.', { auch: ['closet'], bild: 'wardrobe', g: 'schrank', h: ['You put your clothes in it.', ['fridge', 'armchair', 'curtains']], falsch: { cupboard: '„cupboard“ ist ein Schrank für Geschirr oder Vorräte. Für Kleider gibt es ein eigenes Wort.' } }],
    ['desk', 'Schreibtisch', 'There’s no space on my [desk] for my homework.', 'Auf meinem Schreibtisch ist kein Platz für meine Hausaufgaben.', { auch: ['writing desk'], bild: 'desk', g: 'tisch', h: ['You sit at it when you do your homework.', ['bath', 'shower', 'fridge']] }],
    ['armchair', 'Sessel', 'Grandpa often falls asleep in his [armchair].', 'Opa schläft oft in seinem Sessel ein.', { auch: ['easy chair'], bild: 'armchair', g: 'sitz', h: ['One person can sit in it. It is big and soft.', ['shelf', 'desk', 'towel']] }],
    ['shelf', 'Regal', 'The dictionary is on the top [shelf].', 'Das Wörterbuch steht ganz oben im Regal.', { nur: ['shelves', 'bookcase', 'rack'], auch: ['bookshelf'], bild: 'shelf', g: 'schrank', m: 'Mehrzahl: shelves.', falsch: { regal: '„regal“ heißt im Englischen „königlich“.' } }],
    ['cupboard', 'Schrank', 'The plates are in the [cupboard] above the sink.', 'Die Teller sind im Schrank über der Spüle.', { auch: ['cabinet'], nur: ['wardrobe', 'closet'], g: 'schrank', m: 'Das p in cupboard hört man nicht: cup + board.' }],
    ['fridge', 'Kühlschrank', 'Put the milk back in the [fridge], please.', 'Stell bitte die Milch zurück in den Kühlschrank.', { auch: ['refrigerator'], bild: 'fridge', h: ['It keeps your milk cold.', ['cooker', 'wardrobe', 'carpet']] }],
    ['cooker', 'Herd', 'Don’t touch the [cooker], it’s hot!', 'Fass den Herd nicht an, er ist heiß!', { auch: ['stove', 'hob'], bild: 'cooker', g: 'herd', m: '„cooker“ ist das Gerät, „cook“ der Mensch, der kocht.', falsch: { herd: '„herd“ ist im Englischen eine Herde Tiere.', cook: '„cook“ ist der Koch oder „kochen“. Das Gerät hat noch er am Ende.' } }],
    ['oven', 'Backofen', 'The pizza is still in the [oven].', 'Die Pizza ist noch im Backofen.', { g: 'herd', de2: ['Ofen'], h: ['You bake a cake in it.', ['fridge', 'sink', 'bath']] }],
    ['sink', 'Spülbecken', 'The dirty cups are in the [sink].', 'Die schmutzigen Tassen stehen im Spülbecken.', { auch: ['kitchen sink'], nur: ['washbasin', 'wash basin', 'basin'], g: 'wasser', de2: ['Spüle', 'Waschbecken'] }],
    ['carpet', 'Teppich', 'The cat is asleep on the [carpet].', 'Die Katze schläft auf dem Teppich.', { auch: ['rug'] }],
    ['curtains', 'Vorhänge', 'Open the [curtains], the sun is shining!', 'Zieh die Vorhänge auf, die Sonne scheint!', { art: 'p', auch: ['drapes'], nur: ['curtain'], de2: ['Gardinen'], bild: 'curtains', h: ['You close them at night so nobody can look in.', ['shelves', 'towels', 'stairs']] }],
    ['hall', 'Flur', 'Leave your wet shoes in the [hall].', 'Lass deine nassen Schuhe im Flur.', { auch: ['hallway', 'corridor', 'entrance hall'], de2: ['Diele', 'Gang'], g: 'raum' }],
    ['dining room', 'Esszimmer', 'We only eat in the [dining room] at Christmas.', 'Wir essen nur an Weihnachten im Esszimmer.', { g: 'raum', m: '„dining“ mit einem n in der Mitte, „dinner“ mit zwei.', falsch: { 'dinner room': 'Vom Verb „dine“ (speisen) kommt die Form mit ing.', 'eating room': 'Üblich ist hier nicht „eating“, sondern ein anderes Wort mit ing.' } }],
    ['upstairs', 'oben im Haus', 'My room is [upstairs], next to the bathroom.', 'Mein Zimmer ist oben, neben dem Bad.', { art: 'x', de2: ['nach oben'], m: 'up (hinauf) + stairs (Treppe), ein Wort.' }],
    ['downstairs', 'unten im Haus', 'Your breakfast is waiting [downstairs].', 'Dein Frühstück wartet unten auf dich.', { art: 'x', de2: ['nach unten'], m: 'down (hinunter) + stairs (Treppe), ein Wort.' }],
    ['bath', 'Badewanne', 'There’s a plastic duck in the [bath].', 'In der Badewanne schwimmt eine Plastikente.', { auch: ['bathtub', 'tub'], bild: 'bath', g: 'wasser', h: ['You can lie in it. It is full of warm water.', ['wardrobe', 'pillow', 'desk']] }],
    ['shower', 'Dusche', 'Dad sings loudly in the [shower].', 'Papa singt laut unter der Dusche.', { bild: 'shower', g: 'wasser' }],
    ['towel', 'Handtuch', 'I need a dry [towel], please.', 'Ich brauche bitte ein trockenes Handtuch.', { bild: 'towel', h: ['You need it after a shower.', ['carpet', 'cupboard', 'armchair']] }],
    ['blanket', 'Wolldecke', 'It’s cold. Can I have another [blanket]?', 'Mir ist kalt. Kann ich noch eine Wolldecke haben?', { auch: ['woollen blanket', 'wool blanket'], de2: ['Decke'], falsch: { ceiling: '„ceiling“ ist die Zimmerdecke über dir.' } }],
    ['pillow', 'Kopfkissen', 'There’s a letter under my [pillow].', 'Unter meinem Kopfkissen liegt ein Brief.', { de2: ['Kissen'], bild: 'pillow', h: ['You put your head on it when you sleep.', ['shelf', 'desk', 'cooker']], falsch: { cushion: '„cushion“ ist das Kissen auf dem Sofa.' } }],
    ['flat', 'Wohnung', 'Their [flat] is on the fifth floor.', 'Ihre Wohnung ist im fünften Stock.', { auch: ['apartment'], m: 'Britisch „flat“, amerikanisch „apartment“.' }],
    ['clock', 'Wanduhr', 'The [clock] in the kitchen is ten minutes slow.', 'Die Wanduhr in der Küche geht zehn Minuten nach.', { auch: ['wall clock'], de2: ['Uhr'], bild: 'clock', falsch: { watch: '„watch“ trägt man am Arm. An der Wand hängt ein anderes Wort.', clog: '„clog“ ist ein Holzschuh. Am Ende steht ck.' } }],
  ]);
  T('haus', 'wohnen', 3, [
    ['attic', 'Dachboden', 'Grandma’s old toys are in the [attic].', 'Omas altes Spielzeug ist auf dem Dachboden.', { auch: ['loft'], de2: ['Speicher'], g: 'raum', h: ['This room is under the roof.', ['cellar', 'drawer', 'fence']] }],
    ['cellar', 'Keller', 'The [cellar] is dark and full of spiders.', 'Der Keller ist dunkel und voller Spinnen.', { auch: ['basement'], g: 'raum', m: 'Mit c am Anfang, gesprochen wie s.', h: ['This room is under the house.', ['attic', 'balcony', 'ceiling']] }],
    ['ceiling', 'Zimmerdecke', 'There’s a fly on the [ceiling].', 'An der Zimmerdecke sitzt eine Fliege.', { de2: ['Decke'], m: 'Erst e, dann i: ceiling.', h: ['You see it when you lie in bed and look up.', ['cellar', 'fence', 'drawer']], falsch: { blanket: '„blanket“ ist eine Decke zum Zudecken.' } }],
    ['chest of drawers', 'Kommode', 'My T-shirts are in the [chest of drawers].', 'Meine T-Shirts sind in der Kommode.', { auch: ['dresser'], g: 'schrank' }],
    ['drawer', 'Schublade', 'The scissors are in the top [drawer].', 'Die Schere ist in der obersten Schublade.', { m: 'draw (ziehen) + er: Man zieht sie heraus.', h: ['It is part of a desk. You can open and close it.', ['balcony', 'pillow', 'fence']] }],
    ['bunk bed', 'Stockbett', 'We’ve got a [bunk bed], and I sleep at the top.', 'Wir haben ein Stockbett, und ich schlafe oben.', { nur: ['bunk beds'], de2: ['Etagenbett', 'Hochbett'], h: ['Two people can sleep in it, one above the other.', ['washing machine', 'chest of drawers', 'attic']] }],
    ['washing machine', 'Waschmaschine', 'One sock is still in the [washing machine].', 'Eine Socke ist noch in der Waschmaschine.', { auch: ['washer'], bild: 'waschmaschine', h: ['You put dirty clothes in it.', ['dishwasher', 'bunk bed', 'balcony']] }],
    ['dishwasher', 'Spülmaschine', 'It’s your turn to empty the [dishwasher].', 'Du bist dran, die Spülmaschine auszuräumen.', { auch: ['dish washer'], de2: ['Geschirrspüler'], h: ['It cleans your plates and cups.', ['washing machine', 'cooker', 'bin']] }],
    ['balcony', 'Balkon', 'In summer we have breakfast on the [balcony].', 'Im Sommer frühstücken wir auf dem Balkon.', { m: 'Mit c und nur einem l: balcony.' }],
    ['bin', 'Mülleimer', 'This banana is black. Put it in the [bin]!', 'Diese Banane ist schwarz. Wirf sie in den Mülleimer!', { auch: ['rubbish bin', 'dustbin', 'trash can', 'garbage can', 'trash', 'garbage', 'waste bin', 'litter bin', 'wastebasket', 'waste paper bin'], de2: ['Papierkorb'], legen: 0, h: ['You put rubbish in it.', ['dishwasher', 'pillow', 'drawer']] }],
    ['fence', 'Zaun', 'Our dog can jump over the [fence].', 'Unser Hund kann über den Zaun springen.', { h: ['It goes around a garden.', ['ceiling', 'attic', 'drawer']] }],
  ]);

  /* ======================= Essen und Trinken ======================= */
  T('haus', 'essen', 1, [
    ['bread', 'Brot', 'Can you buy some [bread] on your way home?', 'Kannst du auf dem Heimweg Brot kaufen?', { art: 'u' }],
    ['cheese', 'Käse', 'Mice don’t really like [cheese].', 'Mäuse mögen Käse eigentlich gar nicht.', { art: 'uk', bild: 'cheese' }],
    ['egg', 'Ei', 'I’d like a boiled [egg] for breakfast.', 'Ich hätte gern ein gekochtes Ei zum Frühstück.', { bild: 'egg', legen: 0, h: ['A hen makes this.', ['cheese', 'bread', 'carrot']] }],
    ['water', 'Wasser', 'Can I have a glass of [water], please?', 'Kann ich bitte ein Glas Wasser haben?', { art: 'u' }],
    ['potato', 'Kartoffel', 'This [potato] looks like a heart.', 'Diese Kartoffel sieht aus wie ein Herz.', { bild: 'potato', m: 'Einzahl ohne e: potato. Mehrzahl mit es: potatoes.', h: ['You make chips from this vegetable.', ['lemon', 'strawberry', 'cheese']], falsch: { potatoe: 'In der Einzahl steht kein e am Ende.' } }],
    ['carrot', 'Karotte', 'The snowman’s nose is a [carrot].', 'Die Nase des Schneemanns ist eine Karotte.', { bild: 'carrot', de2: ['Möhre'], h: ['This vegetable is long and orange.', ['strawberry', 'lemon', 'egg']], m: 'Mit c, zwei r und einem t: carrot.' }],
    ['strawberry', 'Erdbeere', 'There’s one [strawberry] left. Who wants it?', 'Eine Erdbeere ist noch übrig. Wer will sie?', { bild: 'strawberry', h: ['This fruit is small, red and sweet.', ['carrot', 'potato', 'lemon']] }],
    ['lemon', 'Zitrone', 'Would you like some [lemon] in your tea?', 'Möchtest du etwas Zitrone in deinen Tee?', { bild: 'lemon', h: ['This yellow fruit is very sour.', ['strawberry', 'carrot', 'egg']] }],
    ['soup', 'Suppe', 'The [soup] is too hot. Wait a minute!', 'Die Suppe ist zu heiß. Warte eine Minute!', { art: 'uk', falsch: { soap: '„soap“ ist die Seife. Die Suppe schreibt man mit ou.' }, m: 'Mit ou: soup. „soap“ ist Seife.' }],
    ['rice', 'Reis', 'We often eat [rice] with vegetables.', 'Wir essen oft Reis mit Gemüse.', { art: 'u' }],
    ['meat', 'Fleisch', 'My sister doesn’t eat [meat].', 'Meine Schwester isst kein Fleisch.', { art: 'u', falsch: { flesh: '„flesh“ ist das Fleisch am Körper, nicht das auf dem Teller.', meet: '„meet“ heißt „treffen“. Es klingt gleich, schreibt sich aber anders.' } }],
    ['juice', 'Saft', 'This [juice] is too sweet for me.', 'Dieser Saft ist mir zu süß.', { art: 'uk', m: 'Mit ui wie in „fruit“: juice.' }],
    ['cake', 'Kuchen', 'Who wants the last piece of [cake]?', 'Wer möchte das letzte Stück Kuchen?', { art: 'uk', bild: 'cake' }],
    ['breakfast', 'Frühstück', 'I have cereal and a banana for [breakfast].', 'Zum Frühstück esse ich Frühstücksflocken und eine Banane.', { art: 'uk', g: 'mahl', h: ['You eat this in the morning.', ['lunch', 'dinner', 'cake']], m: 'break + fast: Man bricht das Fasten der Nacht.' }],
    ['lunch', 'Mittagessen', 'We have [lunch] at half past twelve.', 'Wir essen um halb eins zu Mittag.', { art: 'uk', g: 'mahl', h: ['You eat this in the middle of the day.', ['breakfast', 'dinner', 'lemon']] }],
    ['salt', 'Salz', 'These potatoes need some [salt].', 'Diese Kartoffeln brauchen etwas Salz.', { art: 'u' }],
    ['sugar', 'Zucker', 'There’s a lot of [sugar] in lemonade.', 'In Limonade ist viel Zucker.', { art: 'u' }],
  ]);
  T('haus', 'essen', 2, [
    ['biscuit', 'Keks', 'Would you like a [biscuit] with your tea?', 'Möchtest du einen Keks zu deinem Tee?', { auch: ['cookie'], bild: 'biscuit', de2: ['Plätzchen'], m: 'Mit ui, das man nur als i hört: biscuit.' }],
    ['onion', 'Zwiebel', 'I always cry when I cut an [onion].', 'Ich weine immer, wenn ich eine Zwiebel schneide.', { bild: 'onion', h: ['Many people cry when they cut this.', ['mushroom', 'peas', 'sausage']] }],
    ['mushroom', 'Pilz', 'I don’t like this pizza. There’s a [mushroom] on it!', 'Diese Pizza mag ich nicht. Da ist ein Pilz drauf!', { bild: 'mushroom', de2: ['Champignon'] }],
    ['cherry', 'Kirsche', 'There’s a [cherry] on top of the cake.', 'Oben auf dem Kuchen ist eine Kirsche.', { bild: 'cherry', m: 'Mehrzahl: cherries.' }],
    ['peas', 'Erbsen', 'My little brother is throwing [peas] at me!', 'Mein kleiner Bruder wirft Erbsen nach mir!', { art: 'p', nur: ['pea'], bild: 'peas', h: ['They are small, green and round.', ['nuts', 'pancakes', 'crisps']] }],
    ['sausage', 'Würstchen', 'The dog has got my [sausage]!', 'Der Hund hat mein Würstchen!', { bild: 'sausage', de2: ['Wurst'], m: 'Mit au und age: sausage.' }],
    ['chicken', 'Hähnchen', 'We’re having [chicken] and rice tonight.', 'Heute Abend gibt es Hähnchen mit Reis.', { art: 'uk', de2: ['Huhn'], falsch: { kitchen: '„kitchen“ ist die Küche.' } }],
    ['ham', 'Schinken', 'I’d like a sandwich with [ham] and cheese.', 'Ich hätte gern ein Sandwich mit Schinken und Käse.', { art: 'u', legen: 0 }],
    ['grapes', 'Weintrauben', 'These [grapes] are really sweet.', 'Diese Weintrauben sind wirklich süß.', { art: 'p', nur: ['grape'], bild: 'grapes', de2: ['Trauben'] }],
    ['pineapple', 'Ananas', 'Do you like [pineapple] on pizza?', 'Magst du Ananas auf der Pizza?', { art: 'uk', bild: 'pineapple', falsch: { ananas: 'Ananas heißt es in fast allen Sprachen, nur nicht im Englischen.' }, h: ['This fruit is big and yellow and has got green leaves on top.', ['cherry', 'grapes', 'mushroom']] }],
    ['lettuce', 'Kopfsalat', 'The rabbit is eating our [lettuce]!', 'Das Kaninchen frisst unseren Kopfsalat!', { art: 'uk', de2: ['Salat'], falsch: { salad: '„salad“ ist der fertige Salat in der Schüssel. Hier ist die Pflanze gemeint.' } }],
    ['cereal', 'Frühstücksflocken', 'First the [cereal], then the milk!', 'Erst die Frühstücksflocken, dann die Milch!', { art: 'uk', auch: ['cereals', 'breakfast cereal'], de2: ['Müsli'], h: ['Many people eat this with milk in the morning.', ['sausage', 'onion', 'crisps']] }],
    ['jam', 'Marmelade', 'He puts [jam] on everything, even on cheese.', 'Er tut auf alles Marmelade, sogar auf Käse.', { art: 'uk', legen: 0, m: '„marmalade“ ist im Englischen nur die aus Orangen.', falsch: { marmalade: '„marmalade“ ist im Englischen nur die aus Orangen. Für alle anderen gibt es ein kurzes Wort.', marmelade: 'Das ist das deutsche Wort. Das englische ist ganz kurz.' } }],
    ['pancakes', 'Pfannkuchen', 'We eat [pancakes] with lemon and sugar.', 'Wir essen Pfannkuchen mit Zitrone und Zucker.', { art: 'p', nur: ['pancake'], bild: 'pancakes' }],
    ['chips', 'Pommes frites', 'In Britain many people put vinegar on their [chips].', 'In Großbritannien geben viele Leute Essig auf ihre Pommes frites.', { art: 'p', auch: ['fries', 'french fries'], de2: ['Pommes'], g: 'chips', m: 'Britisch: chips = Pommes, crisps = Chips. Amerikanisch: French fries und chips.', falsch: { crisps: '„crisps“ sind Kartoffelchips aus der Tüte.' } }],
    ['crisps', 'Kartoffelchips', 'There are only two [crisps] left in the bag.', 'In der Tüte sind nur noch zwei Kartoffelchips.', { art: 'p', auch: ['potato chips', 'potato crisps', 'chips'], de2: ['Chips'], g: 'chips', h: ['They are thin and salty. You buy them in a bag.', ['pancakes', 'grapes', 'peas']], m: 'Britisch: crisps = Chips, chips = Pommes frites.' }],
    ['beans', 'Bohnen', 'In Britain some people have [beans] on toast for breakfast.', 'In Großbritannien essen manche Leute zum Frühstück Bohnen auf Toast.', { art: 'p', nur: ['bean'] }],
    ['nuts', 'Nüsse', 'I can’t eat [nuts] because I’m allergic to them.', 'Ich darf keine Nüsse essen, weil ich gegen sie allergisch bin.', { art: 'p', nur: ['nut'], h: ['Squirrels love them.', ['crisps', 'pancakes', 'chips']] }],
    ['bowl', 'Schüssel', 'I’d like a big [bowl] of soup.', 'Ich hätte gern eine große Schüssel Suppe.', { bild: 'bowl', g: 'geschirr', de2: ['Schale'], h: ['You put soup or cereal in it.', ['fork', 'knife', 'spoon']] }],
    ['plate', 'Teller', 'Your [plate] is empty. Are you still hungry?', 'Dein Teller ist leer. Hast du noch Hunger?', { bild: 'plate', g: 'geschirr', falsch: { teller: '„teller“ ist im Englischen jemand, der etwas erzählt (storyteller).' } }],
    ['fork', 'Gabel', 'You can’t eat soup with a [fork]!', 'Suppe kann man nicht mit der Gabel essen!', { bild: 'fork' }],
    ['knife', 'Messer', 'Be careful with that [knife], it’s sharp.', 'Sei vorsichtig mit dem Messer, es ist scharf.', { bild: 'knife', m: 'Das k in „knife“ hört man nicht. Mehrzahl: knives.', h: ['You cut your bread with it.', ['spoon', 'fork', 'cup']] }],
    ['spoon', 'Löffel', 'I need a big [spoon] for my ice cream.', 'Ich brauche einen großen Löffel für mein Eis.', { bild: 'spoon', h: ['You eat soup with it.', ['fork', 'knife', 'plate']] }],
    ['cup', 'Tasse', 'Your [cup] is on the piano again!', 'Deine Tasse steht schon wieder auf dem Klavier!', { nur: ['mug'], satz: ['mug'], bild: 'cup', g: 'geschirr', legen: 0 }],
    ['bottle', 'Flasche', 'There’s a message in the [bottle]!', 'In der Flasche ist eine Nachricht!', { bild: 'bottle' }],
  ]);
  T('haus', 'essen', 3, [
    ['vegetables', 'Gemüse', 'Peas and carrots are my favourite [vegetables].', 'Erbsen und Karotten sind mein Lieblingsgemüse.', { art: 'p', auch: ['veg', 'veggies'], nur: ['vegetable'], m: 'Vier Silben sieht man, drei hört man: veg-e-ta-bles.', h: ['Carrots, onions and beans, for example.', ['raspberries', 'mashed potatoes', 'scrambled eggs']] }],
    ['cucumber', 'Gurke', 'Do you want [cucumber] on your sandwich?', 'Möchtest du Gurke auf dein Sandwich?', { art: 'uk', de2: ['Salatgurke'], bild: 'cucumber' }],
    ['peach', 'Pfirsich', 'This [peach] is so juicy!', 'Dieser Pfirsich ist so saftig!', { h: ['This fruit is soft and orange. It has got a big stone in it.', ['cucumber', 'pumpkin', 'cauliflower']] }],
    ['raspberries', 'Himbeeren', 'There are wild [raspberries] in the forest.', 'Im Wald gibt es wilde Himbeeren.', { art: 'p', nur: ['raspberry'], m: 'Das p in „raspberries“ hört man nicht.' }],
    ['cauliflower', 'Blumenkohl', 'My brother calls [cauliflower] “white broccoli”.', 'Mein Bruder nennt Blumenkohl „weißen Brokkoli“.', { art: 'uk', m: 'Am Ende steckt eine Blume drin: cauli + flower.' }],
    ['spinach', 'Spinat', 'My little sister paints pictures with her [spinach].', 'Meine kleine Schwester malt mit ihrem Spinat Bilder.', { art: 'u' }],
    ['cream', 'Sahne', 'Would you like [cream] on your hot chocolate?', 'Möchtest du Sahne auf deine heiße Schokolade?', { art: 'uk', auch: ['whipped cream'], h: ['It is white. You put it on cakes or on strawberries.', ['spinach', 'cucumber', 'pumpkin']] }],
    ['dessert', 'Nachtisch', 'What’s for [dessert]? Ice cream, I hope!', 'Was gibt es zum Nachtisch? Hoffentlich Eis!', { art: 'uk', auch: ['pudding', 'afters'], de2: ['Nachspeise'], m: 'Mit zwei s: dessert. „desert“ ist die Wüste.', h: ['You eat this after your dinner. It is often sweet.', ['spinach', 'cauliflower', 'breakfast']], falsch: { desert: '„desert“ ist die Wüste. Der Nachtisch hat zwei s.' } }],
    ['meal', 'Mahlzeit', 'Breakfast is my favourite [meal] of the day.', 'Das Frühstück ist meine liebste Mahlzeit des Tages.', { h: ['Breakfast, lunch or dinner, for example.', ['peach', 'cream', 'pumpkin']] }],
    ['pumpkin', 'Kürbis', 'This [pumpkin] weighs twenty kilos!', 'Dieser Kürbis wiegt zwanzig Kilo!', { bild: 'pumpkin', h: ['It is big and orange. You often see it at Halloween.', ['peach', 'cucumber', 'cauliflower']] }],
    ['scrambled eggs', 'Rührei', 'On Sundays Dad makes [scrambled eggs].', 'Sonntags macht Papa Rührei.', { art: 'p', auch: ['scrambled egg'], de2: ['Rühreier'] }],
    ['mashed potatoes', 'Kartoffelbrei', 'I love [mashed potatoes] with lots of butter.', 'Ich liebe Kartoffelbrei mit viel Butter.', { art: 'p', auch: ['mashed potato', 'mash'], de2: ['Kartoffelpüree', 'Püree'] }],
  ]);

  /* ======================= Texte mit drei Lücken (Stufe 8): Lücken [en], dazu ein deutsches Wort zu viel ======================= */
  D.text = (thema, zeilen) => zeilen.forEach((z) => D.texte.push({ id: thema + '-t:' + z[0], thema, titel: z[1], text: z[2], zuviel: z[3] }));
  D.text('menschen', [
    ['zoo', 'A family photo', 'This is my family at the zoo. It is raining. The man with the big black [umbrella] is Uncle Jim. The woman next to him is his [wife]. The two girls look exactly the same: They are [twins]!', 'Gürtel'],
    ['schwimmen', 'At the pool', 'It is time to go swimming. Tom has got his [swimming trunks] and Emma has got her [swimsuit]. But where are Grandpa’s [glasses]? He can’t see anything without them!', 'Krawatte'],
    ['morgen', 'Late again', 'It is half past eight and Leo is still in bed in his [pyjamas]! He puts on two different [socks] and ties his [shoes] on the bus.', 'Nachbar'],
    ['schnee', 'In the snow', 'It is very cold today. I am wearing warm [boots] on my feet, [gloves] on my hands and a long [scarf] around my neck.', 'Sonnenbrille'],
    ['hochzeit', 'The wedding', 'My aunt is getting married on Saturday. Her new [husband] is called Sam. He is wearing a dark blue [suit]. My aunt’s long white [dress] is beautiful.', 'Schlafanzug'],
    ['verwandte', 'Who is who?', 'My mother’s brother is my [uncle]. His son is my [cousin]. My mother’s mother is my [grandmother].', 'Tochter'],
    ['regen', 'A wet day', 'It is raining and there is water everywhere. Put on your [wellies], and you can jump in the puddles! Close the [zip] on your jacket. Don’t put that wet frog in your [pocket]!', 'Ohrringe'],
    ['england', 'My English school', 'My name is Oliver, and my [surname] is Smith. At my school all the pupils wear a [school uniform]. I don’t like the [tie], because it is too tight around my neck.', 'Gast'],
    ['sport', 'Sports day', 'It is sports day today. I am wearing my new [trainers], because I want to run fast. It is hot, so I am wearing [shorts]. The sun is in my eyes. Where is my [cap]?', 'Halskette'],
    ['besuch', 'A guest from Spain', 'Pablo from Madrid is our [guest] this week. He has got no brothers or sisters. He is an [only child]. His [parents] both work at a school in Madrid.', 'Ärmel'],
    ['party', 'A birthday party', 'My [great-grandmother] is a hundred years old today! All our [relatives] are here, from my little cousins to my old uncles. The man from the house next door is here too. He is our [neighbour].', 'Turnschuhe'],
    ['strand', 'On the beach', 'It is thirty degrees. Dad is wearing open [sandals]. Mum can’t see the ship because the sun is so bright. She needs her [sunglasses]. My sister wants to know the time. She looks at her [watch].', 'Mantel'],
  ]);
  D.text('haus', [
    ['regentag', 'A rainy Sunday', 'It is raining. Grandpa is asleep in his [armchair]. Mum is taking a hot cake out of the [oven]. The cat is looking out of the [window].', 'Teppich'],
    ['umzug', 'Our new house', 'Our new house is great. The [attic] is under the roof, and the [cellar] is under the house. My dog loves the [garden], because he can run around on the grass there.', 'Zimmerdecke'],
    ['kochen', 'Hungry!', 'I am hungry. There is some cold milk in the [fridge]. I put some cereal in a [bowl]. Now I only need a [spoon]!', 'Messer'],
    ['suchen', 'Where is it?', 'Dad can’t find the [key], so he can’t open the front door. Is it in the top [drawer] of his desk? No! It is under the [carpet] in the hall.', 'Herd'],
    ['nacht', 'Good night', 'It is late. I close the [curtains], because I can see the moon. I put my head on my [pillow]. I am still cold, so I need another [blanket].', 'Spiegel'],
    ['burg', 'Lunch in the garden', 'We are having lunch outside. We have got sausages with [chips], and there is a [salad] with tomatoes. For [dessert] we are having ice cream.', 'Zwiebel'],
    ['zimmer', 'My room', 'I do my homework at my [desk]. My jumpers and trousers are in the [wardrobe]. My brother and I sleep in a [bunk bed]. He sleeps at the top.', 'Badewanne'],
    ['bad', 'After football', 'I am very dirty after football. First I have a hot [shower]. Then I need a dry [towel]. My dirty football clothes go into the [washing machine].', 'Spülmaschine'],
    ['fruehstueck', 'Breakfast', 'We have [breakfast] at seven o’clock in the morning. I have toast with butter and [jam]. My sister doesn’t like toast. She has a boiled [egg].', 'Fleisch'],
    ['suppe', 'Soup for dinner', 'Mum is making soup. She is crying because she is cutting an [onion]. The [knife] is very sharp. There is something orange in the soup too. It is a [carrot].', 'Teller'],
    ['wohnung', 'Our flat', 'Our [flat] is on the ninth floor. We haven’t got a garden, but we have got a small [balcony] with flowers. When the lift is broken, we take the [stairs].', 'Kühlschrank'],
    ['aufraeumen', 'Tidy up!', 'Your room is a mess! Put your books back on the [shelf]. Put that old brown banana in the [bin]. And there is chocolate on the [mirror]. I can’t see my face in it!', 'Stuhl'],
  ]);

  /* ======================= Wortnetze: ja = gehört dazu, nein = gehört sicher nicht dazu ======================= */
  D.netz = (thema, zeilen) => zeilen.forEach((z) => D.netze.push({ id: thema + '-n:' + z[0], thema, stufe: z[1], mitte: z[2], de: z[3], ja: z[4].split(', '), nein: z[5].split(', ') }));
  D.ast = (thema, zeilen) => zeilen.forEach((z) => D.aeste.push({ id: thema + '-a:' + z[0], thema, stufe: z[1], mitte: z[2], de: z[3], aeste: z[4].map((a) => ({ en: a[0], de: a[1], woerter: a[2].split(', ') })) }));
  D.netz('menschen', [
    ['frauen', 1, 'girls and women', 'Mädchen und Frauen', 'aunt, sister, grandmother, daughter, mother, granddaughter', 'uncle, brother, son, grandfather, father, grandson'],
    ['maenner', 1, 'boys and men', 'Jungen und Männer', 'uncle, brother, son, grandfather, father, husband', 'aunt, sister, daughter, grandmother, mother, wife'],
    ['winter', 1, 'warm winter clothes', 'warme Winterkleidung', 'gloves, scarf, coat, boots, woolly hat, jumper', 'swimsuit, sandals, sunglasses, swimming trunks, shorts, T-shirt'],
    ['sommer', 1, 'at the beach', 'am Strand', 'sandals, sunglasses, swimsuit, swimming trunks, towel, shorts', 'gloves, scarf, coat, woolly hat, tights, wellies'],
    ['fuesse', 1, 'on your feet', 'an den Füßen', 'socks, boots, trainers, sandals, slippers, shoes', 'gloves, scarf, cap, belt, tie, glasses'],
    ['paare', 1, 'always plural', 'immer Mehrzahl', 'trousers, glasses, pyjamas, shorts, tights, clothes', 'jacket, dress, skirt, scarf, shirt, coat'],
    ['familie', 1, 'family', 'Familie', 'parents, aunt, cousin, grandparents, brother, sister', 'teacher, neighbour, guest, pilot, doctor, pupil'],
    ['mehr', 1, 'more than one person', 'mehr als eine Person', 'parents, children, twins, people, grandparents, relatives', 'aunt, uncle, son, daughter, neighbour, guest'],
  ]);
  D.netz('haus', [
    ['kueche', 1, 'in the kitchen', 'in der Küche', 'cooker, fridge, sink, knife, plate, spoon', 'bunk bed, shower, bath, roof, wardrobe, pillow'],
    ['moebel', 1, 'furniture', 'Möbel', 'armchair, table, wardrobe, desk, chair, shelf', 'bread, spoon, roof, attic, cheese, bathroom'],
    ['raeume', 1, 'rooms', 'Zimmer', 'kitchen, bathroom, bedroom, living room, dining room, attic', 'garden, fence, table, roof, fridge, mirror'],
    ['obst', 1, 'fruit', 'Obst', 'strawberry, lemon, peach, pineapple, grapes, cherry', 'potato, onion, carrot, cheese, peas, bread'],
    ['gemuese', 1, 'vegetables', 'Gemüse', 'carrot, peas, onion, cauliflower, spinach, potato', 'strawberry, cherry, biscuit, cheese, peach, jam'],
    ['bett', 1, 'sleeping', 'rund ums Schlafen', 'bed, pillow, blanket, bedroom, bunk bed, pyjamas', 'cooker, fork, sink, fridge, onion, dishwasher'],
    ['suess', 1, 'sweet things', 'Süßes', 'cake, sugar, jam, biscuit, honey, chocolate', 'onion, salt, sausage, potato, ham, crisps'],
    ['tisch', 1, 'lay the table', 'den Tisch decken', 'plate, fork, knife, spoon, glass, bowl', 'pillow, curtains, towel, roof, wardrobe, fence'],
  ]);
  D.ast('menschen', [
    ['koerper', 1, 'clothes', 'Kleidung', [['head', 'Kopf', 'hat, cap, woolly hat, helmet'], ['feet', 'Füße', 'socks, boots, sandals, slippers, trainers'], ['hands', 'Hände', 'gloves, ring, mittens']]],
    ['wer', 1, 'people and clothes', 'Menschen und Kleidung', [['family', 'Familie', 'aunt, uncle, cousin, sister, son, daughter'], ['clothes', 'Kleidung', 'jumper, skirt, trousers, shirt, dress, coat'], ['jewellery', 'Schmuck', 'necklace, bracelet, earrings, ring']]],
    ['generation', 1, 'my family', 'meine Familie', [['he', 'er', 'uncle, grandfather, son, nephew, husband, brother'], ['she', 'sie', 'aunt, grandmother, daughter, niece, wife, sister'], ['they', 'sie (Mehrzahl)', 'parents, twins, children, grandparents, relatives']]],
    ['wetter', 1, 'What do you need?', 'Was brauchst du?', [['rain', 'Regen', 'wellies, raincoat, umbrella'], ['snow', 'Schnee', 'gloves, scarf, woolly hat'], ['beach', 'Strand', 'swimsuit, swimming trunks, sandals']]],
  ]);
  D.ast('haus', [
    ['zimmer', 1, 'at home', 'zu Hause', [['kitchen', 'Küche', 'cooker, fridge, oven, dishwasher'], ['bathroom', 'Badezimmer', 'shower, bath, toilet, toothbrush'], ['bedroom', 'Schlafzimmer', 'bed, pillow, blanket, wardrobe, bunk bed']]],
    ['essen', 1, 'food', 'Essen', [['fruit', 'Obst', 'strawberry, lemon, cherry, peach, pineapple, grapes'], ['vegetables', 'Gemüse', 'carrot, onion, peas, cauliflower, spinach'], ['meat', 'Fleisch', 'sausage, ham, chicken']]],
    ['trinken', 1, 'in the kitchen', 'in der Küche', [['food', 'Essen', 'bread, cheese, rice, potato, soup'], ['drinks', 'Getränke', 'juice, water, milk, tea, lemonade'], ['cutlery', 'Besteck', 'knife, fork, spoon']]],
    ['oben', 1, 'house', 'Haus', [['rooms', 'Zimmer', 'kitchen, bathroom, living room, bedroom, dining room'], ['furniture', 'Möbel', 'armchair, desk, table, wardrobe, chair'], ['outside', 'draußen', 'garden, fence, roof, balcony']]],
  ]);

  /* ---- Wörter, die in Netzen, Ablenkern und typischen Fehlern vorkommen, aber keine eigene Karte haben ---- */
  Object.assign(D.glossar, {
    mother: 'Mutter', father: 'Vater', baby: 'Baby', cousins: 'Cousins', friends: 'Freunde', neighbours: 'Nachbarn', guests: 'Gäste', adults: 'Erwachsene', teacher: 'Lehrer', pilot: 'Pilot', doctor: 'Arzt', pupil: 'Schüler', 'T-shirt': 'T-Shirt',
    helmet: 'Helm', ring: 'Ring', mittens: 'Fäustlinge', toilet: 'Toilette', toothbrush: 'Zahnbürste', milk: 'Milch', tea: 'Tee', lemonade: 'Limonade', honey: 'Honig', chocolate: 'Schokolade', glass: 'Trinkglas',
    dinner: 'Abendessen', salad: 'Salat', windows: 'Fenster', walls: 'Wände', keys: 'Schlüssel', shelves: 'Regale', towels: 'Handtücher', head: 'Kopf', feet: 'Füße', hands: 'Hände', hut: 'Hütte', tomato: 'Tomate', coffee: 'Kaffee', butter: 'Butter',
  });
})();
